# Receiving webhooks

## What it is

How to receive what WeKan's outgoing webhooks send: any web service that
accepts an HTTP POST with a JSON body. It must answer quickly.

REQUIRED: Your webhook should reply 200 OK immediately after receiving webhook, so that WeKan continues working:

https://github.com/wekan/wekan/issues/5077#event-10054506387

https://github.com/wekan/webhook/blob/main/public/index.php#L48C1-L48C1

## Read more

- [Wikipedia: Webhook](https://en.wikipedia.org/wiki/Webhook)
- [Webhook data](Webhook-data.md), what WeKan sends
- [wekan/webhook](https://github.com/wekan/webhook), an example receiver in PHP

## How to use it

For receiving webhooks on local network, you could use:

1) Some web form with PHP/Python/other backend, Google search for example code
how to receive webhook.

2) [NodeRED](https://github.com/wekan/wekan/issues/2017)

3) [Huginn or Flogo etc](https://github.com/wekan/wekan/issues/1160)

4) [Java](https://github.com/wekan/wekan/issues/2961#issuecomment-601599745)

At Internet you could use for example Zapier.

**Point a webhook at your receiver:**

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

 - [Add the docs from the wekan.wiki, this page among them](https://github.com/wekan/wekan/commit/73ae73d4c38640e9daedbe8ef9e5b25b877ee804)
