# Outgoing webhooks to Node-RED

## What it is

([#2017](https://github.com/wekan/wekan/issues/2017))

WeKan sends a board's changes to a URL as HTTP POST requests with a JSON body
([Webhook data](Webhook-data.md)). Node-RED receives them with an **http in**
node.

## Read more

- [Wikipedia: Node-RED](https://en.wikipedia.org/wiki/Node-RED)
- [Node-RED: HTTP in node](https://nodered.org/docs/user-guide/nodes#http-in)
- [Webhook data](Webhook-data.md)
- [Proxy](Proxy.md)

## How to use it

### In Node-RED

1. Add an **http in** node: Method `POST`, URL `/wekan`.
2. Connect it to an **http response** node (status 200), so WeKan gets an
   answer, and to a **debug** node to see what arrives. The payload is
   already parsed JSON: `msg.payload.description`, `msg.payload.card`,
   `msg.payload.board` and so on.
3. Click **Deploy**. A change that is not deployed receives nothing.

Test it from the WeKan server, not from your desktop:

```
curl -X POST -H 'Content-Type: application/json' -d '{"text":"test"}' https://nodered.example.com/wekan
```

### In WeKan

Board Settings → Outgoing Webhooks → the Node-RED URL, for example
`https://nodered.example.com/wekan`. Every board has its own webhooks.

1. For one board, open the right sidebar as a board administrator and choose **Board Settings → Outgoing Webhooks**. For all boards, use **Admin Panel → Settings → Global Webhooks**.
2. Give the webhook a name and enter the address supplied by the receiver. (**Webhook Name**, **URL**)
3. Enter a token only if the receiver requires one. (**Token (Optional for Authentication)**)
4. Choose the outgoing webhook type, then create the webhook. (**Outgoing Webhooks** → **Create**)
5. Reopen the saved webhook to choose which activities to send. (**Send this webhook:**)
6. **Every activity** · To send only specific groups, clear this option and select the groups. An empty selection sends all activities.
7. **Disable This Webhook** · Select this option to stop sending without deleting the webhook.
8. **Save** · Save your changes to the webhook.

### Where Node-RED may be

WeKan refuses to send a webhook to a private, loopback or link-local address
(127.0.0.1, 10.x, 172.16-31.x, 192.168.x, fe80::, the Docker bridge, ...), so
that a webhook URL cannot be used to reach the server's own network
(SSRF). This is checked again when each request is sent, after the name is
resolved. So:

- Node-RED on `localhost`, on the same LAN, or in another container on the
  same Docker network is **not** reachable from WeKan's webhooks unless it
  is listed as below, and
  `host.docker.internal` does not help either: it is a private address.
- A site administrator can make an exception for Node-RED, and only for
  it: **Admin Panel → Settings → Global Webhooks → Internal destinations**
  lists hosts on WeKan's own network that webhooks may reach, one per line,
  a name or an address, with a port to allow only that port
  (`nodered.lan:1880`). It is empty by default and only site administrators
  see and change it, so a board member still cannot point a webhook inward
  and every other address stays behind the guard. A listed host is called
  directly, without following redirects.
- Or give Node-RED a public address and name (for example behind the same
  Caddy or nginx as WeKan, with HTTPS), and use that name in WeKan.
- An HTTP proxy ([Proxy](Proxy.md)) does not change this: the destination is
  checked before the proxy is used.

The refusals are listed in Admin Panel → Problems.

### The other direction

To change WeKan from Node-RED - add a card, move it - use the
[REST API](../../../../API/REST-API.md) with an **http request** node and a login
token.

## How the numbers are calculated

The numbers every outgoing webhook has:

- **Timeout**: one request may take 30 seconds (`totalTimeoutMs: 30000`,
  [server/notifications/outgoing.js](https://github.com/wekan/wekan/blob/main/server/notifications/outgoing.js)).
  A 2xx answer is success.
- **At once or queued**: a webhook with the built-in delivery settings is
  POSTed at once. One whose delivery groups or schedules its notifications
  goes through the durable queue
  ([server/lib/webhookOutbox.js](https://github.com/wekan/wekan/blob/main/server/lib/webhookOutbox.js)),
  scanned every 5 seconds: at most 100 jobs a pass, a body of at most 1 MB,
  and a failed job is tried again after `min(60 minutes, 30 seconds x
  2^(attempts - 1))` - 30 s, 1 min, 2 min, 4 min ... - up to 10 attempts.
- **Internal destinations**: Admin Panel can list at most 50 hosts on WeKan's
  own network that webhooks may reach
  ([models/lib/internalWebhookHosts.js](https://github.com/wekan/wekan/blob/main/models/lib/internalWebhookHosts.js)).

## How it works in WeKan

WeKan stores each webhook as a document in the following collection · `Integrations` ([models/integrations.js](https://github.com/wekan/wekan/blob/main/models/integrations.js)).
The document records the board, webhook type, name, URL, optional token and the events to send.
Global webhooks use this board identifier · `_global` (**Admin Panel → Settings → Global Webhooks**).

Only board or site administrators can add, edit or remove a webhook. A webhook cannot be moved to another board. ([server/permissions/integrations.js](https://github.com/wekan/wekan/blob/main/server/permissions/integrations.js))

**Outgoing Webhooks** / **Two-Way Webhooks** · The two types differ in how they handle replies. Only a two-way webhook can change the board based on a reply.

When an event occurs on the board, WeKan builds the JSON request body and sends it by POST through the outgoing request guard.
([server/notifications/outgoing.js](https://github.com/wekan/wekan/blob/main/server/notifications/outgoing.js), [models/lib/webhookPayload.js](https://github.com/wekan/wekan/blob/main/models/lib/webhookPayload.js), [Webhook data](Webhook-data.md), [server/lib/ssrfGuard.js](https://github.com/wekan/wekan/blob/main/server/lib/ssrfGuard.js))
The guard blocks private, loopback and link-local addresses unless the administrator explicitly allows them in the Admin Panel.

- **Trusted CA certificate for TLS** · `WEBHOOK_TLS_CA_CERT`
- **Webhook settings dialog** · `outgoingWebhooksPopup` ([client/components/sidebar/sidebar.jade](https://github.com/wekan/wekan/blob/main/client/components/sidebar/sidebar.jade))

The internal destinations are `webhookInternalHosts` of the Admin Panel's
settings ([models/settings.js](https://github.com/wekan/wekan/blob/main/models/settings.js)), saved by site
admins only ([server/webhookInternalHosts.js](https://github.com/wekan/wekan/blob/main/server/webhookInternalHosts.js)) and read by
[models/lib/internalWebhookHosts.js](https://github.com/wekan/wekan/blob/main/models/lib/internalWebhookHosts.js):
one host per line, a name or an address, optionally with a port.

## Commits

 - [Outgoing webhooks may reach internal hosts a site admin lists](https://github.com/wekan/wekan/commit/b4d2604e6171d337b309210dbfe349c67bfcc843)
 - [Document webhooks to Node-RED and WeKan on Uberspace 7](https://github.com/wekan/wekan/commit/a0de507143b68d9110fa79e6f9ffe5b822978569)
