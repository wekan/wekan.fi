# Using WeKan from Java

## What it is

This page is about using Wekan from Java code.

Wekan is made with Javascript and uses MongoDB database.

Java code can call WeKan's REST API, and can receive WeKan's webhooks - a
board's Outgoing Webhooks or the Admin Panel's Global Webhooks - and act on
them.

## Read more

- [Wikipedia: Jython](https://en.wikipedia.org/wiki/Jython)
- [Wikipedia: Webhook](https://en.wikipedia.org/wiki/Webhook)
- [Esri webhook samples, Java](https://github.com/Esri/webhooks-samples/tree/master/Developer/java)
- [Webhook data](./Webhook-data.md)
- [REST API](../../../../API/REST-API.md)

## How to use it

### Using Wekan REST API

With Jython, you can use Wekan REST API [like with Python](../../../../API/New-card-with-Python3-and-REST-API.md)

### Global Webhooks

For Global Webhooks in Admin Panel, Wekan sends all events in all boards to webhook URL, like add card. Although, sending some messages for some events is not yet implemented, more could be added later.

Data is sent in [this kind of JSON format](./Webhook-data.md).

[You can receive webhook data in Java like this](https://github.com/Esri/webhooks-samples/tree/master/Developer/java).

Then for each received data, your code can read content and based on incoming data call Wekan REST API, some Java interface, etc.

Outgoing Webhooks can also go to Slack, RocketChat, NodeRED, PowerShell etc. See right menu webhook links when scrolling down wiki page [Wekan documentation](../../../../README.md)

If you call some Java interface that returns some data, you can then write that data to Wekan card with Wekan REST API.

**Point a webhook at your Java receiver:**

1. For one board, open the right sidebar as a board administrator and choose **Board Settings → Outgoing Webhooks**. For all boards, use **Admin Panel → Settings → Global Webhooks**.
2. Give the webhook a name and enter the address supplied by the receiver. (**Webhook Name**, **URL**)
3. Enter a token only if the receiver requires one. (**Token (Optional for Authentication)**)
4. Choose the outgoing webhook type, then create the webhook. (**Outgoing Webhooks** → **Create**)
5. Reopen the saved webhook to choose which activities to send. (**Send this webhook:**)
6. **Every activity** · To send only specific groups, clear this option and select the groups. An empty selection sends all activities.
7. **Disable This Webhook** · Select this option to stop sending without deleting the webhook.
8. **Save** · Save your changes to the webhook.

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

## Commits

 - [Fix bare wiki-style links to relative paths of existing docs pages](https://github.com/wekan/wekan/commit/7b66884ba3e1206aea6e0cf57507cceffa5c91bf)
 - [Add the docs from the wekan.wiki, this page among them](https://github.com/wekan/wekan/commit/73ae73d4c38640e9daedbe8ef9e5b25b877ee804)
