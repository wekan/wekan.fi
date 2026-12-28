# Mattermost

## What it is

WeKan's outgoing webhooks post to a Mattermost **incoming webhook**: Board
Settings → Outgoing Webhooks, paste the incoming webhook's address, and each
board activity appears in that channel. Optionally, every message about a card
is also sent to its members and assignees as a Mattermost direct message.

## Read more

- [Wikipedia: Mattermost](https://en.wikipedia.org/wiki/Mattermost)
- [Wikipedia: Webhook](https://en.wikipedia.org/wiki/Webhook)
- [Mattermost incoming webhooks](https://developers.mattermost.com/integrate/webhooks/incoming/)
- [Webhook data](../Webhook-data.md)
- WeKan issue [#1297](https://github.com/wekan/wekan/issues/1297), the direct
  messages

## How to use it

**Post a board's activities to a Mattermost channel:**

1. In Mattermost, create an incoming webhook for the channel and copy its
   address.

2. For one board, open the right sidebar as a board administrator and choose **Board Settings → Outgoing Webhooks**. For all boards, use **Admin Panel → Settings → Global Webhooks**.
3. Give the webhook a name and enter the address supplied by the receiver. (**Webhook Name**, **URL**)
4. Enter a token only if the receiver requires one. (**Token (Optional for Authentication)**)
5. Choose the outgoing webhook type, then create the webhook. (**Outgoing Webhooks** → **Create**)
6. Reopen the saved webhook to choose which activities to send. (**Send this webhook:**)
7. **Every activity** · To send only specific groups, clear this option and select the groups. An empty selection sends all activities.
8. **Disable This Webhook** · Select this option to stop sending without deleting the webhook.
9. **Save** · Save your changes to the webhook.

### Direct messages to the card's people

[#1297](https://github.com/wekan/wekan/issues/1297). Tick **Also send a
Mattermost direct message to the card's members and assignees** on a saved
webhook, and every message about a card is also sent to each of its members
and assignees as a direct message, so they see what happened to their cards
even when they do not follow the channel.

- In Mattermost, the incoming webhook must **not** be locked to its channel
  ("Lock to this channel" off), because a direct message is the same webhook
  posting to `@username`.
- A WeKan member is messaged under their WeKan user name, so it should be the
  same as their Mattermost user name; one that is not a valid Mattermost user
  name is skipped.
- The person who made the change is not messaged about it, nobody is messaged
  twice, and a card with very many people stops at 50 messages.
- The channel message still follows the webhook's grouping and schedule; the
  direct messages go at once. Both go through WeKan's SSRF guard, as every
  outgoing webhook does.

## How the numbers are calculated

- **Direct messages**: at most 50 for one message about a card
  (`MAX_MESSAGES` in
  [models/lib/mattermostDirectMessages.js](https://github.com/wekan/wekan/blob/main/models/lib/mattermostDirectMessages.js)):
  the card's members and assignees, each once, without the person who made
  the change.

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
([server/notifications/outgoing.js](https://github.com/wekan/wekan/blob/main/server/notifications/outgoing.js), [models/lib/webhookPayload.js](https://github.com/wekan/wekan/blob/main/models/lib/webhookPayload.js), [Webhook data](../Webhook-data.md), [server/lib/ssrfGuard.js](https://github.com/wekan/wekan/blob/main/server/lib/ssrfGuard.js))
The guard blocks private, loopback and link-local addresses unless the administrator explicitly allows them in the Admin Panel.

- **Trusted CA certificate for TLS** · `WEBHOOK_TLS_CA_CERT`
- **Webhook settings dialog** · `outgoingWebhooksPopup` ([client/components/sidebar/sidebar.jade](https://github.com/wekan/wekan/blob/main/client/components/sidebar/sidebar.jade))

The direct messages are the webhook's own body with `channel` set to
`@username`, one per person, made by
[models/lib/mattermostDirectMessages.js](https://github.com/wekan/wekan/blob/main/models/lib/mattermostDirectMessages.js)
and pinned by [tests/mattermostDirectMessages.test.cjs](https://github.com/wekan/wekan/blob/main/tests/mattermostDirectMessages.test.cjs).

## Commits

 - [Webhooks: also send a Mattermost direct message to the card's people](https://github.com/wekan/wekan/commit/349d6dc5e665f1ec62fe8831b91e2501a81ad3b2)
