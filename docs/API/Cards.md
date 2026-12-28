# Disclaimer

This page tries to be as up to date as possible. If you see something wrong here, feel free to update the page and help other people like you, that greatly depends on our APIs. If you don't feel comfortable doing this kind of changes, please contact us by creating an [issue](https://github.com/wekan/wekan/issues/new).

# Retrieve cards by swimlane id

| API URL / Code Link | Requires Auth (Board access) | HTTP Method |
| :--- | :--- | :--- |
| [/api/boards/:boardId/swimlanes/:swimlaneId/cards](https://github.com/wekan/wekan/blob/main/server/models/cards.js#L1529) | Yes | `GET` |

```shell
curl -H "Authorization: Bearer $WEKAN_API_TOKEN" \
     -X GET \
     http://localhost:3000/api/boards/YRgy7Ku6uLFv2pYwZ/swimlanes/PgTuf6sFJsaxto5dC/cards
```
## Example response {#result-example}

```shell
[
  {
    "_id": "AzEeHS7KAGeYZCcak",
    "boardId": "YRgy7Ku6uLFv2pYwZ",
    "title": "Create Auth Code",
    "description": "Create Auth Code for application.",
    "listId": "RPRtDTQMKpShpgqoj",
    "dueAt": "2026-11-30T12:00:00.000Z",
    "assignees": ["Ji7nMxZPTcqBDhdNa"],
    "sort": 1,
    "modifiedAt": "2026-11-19T10:00:00.000Z",
    "dateLastActivity": "2026-11-19T10:00:00.000Z",
    "labelIds": ["fHTCkZ"],
    "members": ["Ji7nMxZPTcqBDhdNa"],
    "customFields": [{ "_id": "jN7WWYvD8ywjgcpbM", "value": "Customer A" }]
  },
...
]
```

Only active (not archived) cards, in their sort order. A field the card does
not have is left out.

# Retrieve cards by list id

| API URL / Code Link | Requires Auth (Board access) | HTTP Method |
| :--- | :--- | :--- |
| `/api/boards/:boardId/lists/:listId/cards` | Yes | `GET` |

```shell
curl -H "Authorization: Bearer $WEKAN_API_TOKEN" \
     -X GET \
     http://localhost:3000/api/boards/YRgy7Ku6uLFv2pYwZ/lists/RPRtDTQMKpShpgqoj/cards
```

The same fields as by swimlane, with `swimlaneId` in place of `listId`.

## Fields for syncing

Both card lists carry what a client needs to keep a copy of a board without
a `GET` per card ([#6928](https://github.com/wekan/wekan/issues/6928)):

- `modifiedAt` and `dateLastActivity` - a card whose values did not change
  since the last sync can be skipped;
- `labelIds` - the board's label ids, as in `GET /api/boards/:boardId`;
- `members` - user ids;
- `customFields` - `[{ "_id": "<custom field id>", "value": ... }]`. The value
  of an **admin-only** custom field is `null` unless the caller is an admin of
  the board, exactly as in the single-card `GET`.

Checklists, comments and attachments are still only in the single-card `GET`.

# Add Card to List-Board-Swimlane

| API URL / Code Link | Requires Auth (Board write access) | HTTP Method |
| :--- | :--- | :--- |
| [/api/boards/:boardId/lists/:listId/cards](https://github.com/wekan/wekan/blob/main/server/models/cards.js#L1685) | Yes | `POST` |

```shell
curl -H "Authorization: Bearer $WEKAN_API_TOKEN" \
     -H "Content-type:application/json" \
     -X POST \
     http://localhost:3000/api/boards/YRgy7Ku6uLFv2pYwZ/lists/PgTuf6sFJsaxto5dC/cards \
     -d '{ "title": "Card title text", "description": "Card description text", "swimlaneId": "The destination swimlaneId" }'
```
## Example response {#result-example-1}
The new card's ID is returned in the format:
```json
{
    "_id": "W9m9YxQKT6zZrKzRW"
}
```

# Update a card
You can change (any of) the card's title, list, and description.

| API URL / Code Link | Requires Auth (Board write access) | HTTP Method |
| :--- | :--- | :--- |
| [/api/boards/:boardId/lists/:fromListId/cards/:cardId](https://github.com/wekan/wekan/blob/main/server/models/cards.js#L2350) | Yes | `PUT` |

Read the card first. Send the ETag value, including its quotes, in the If-Match header.

```shell
curl -i -H "Authorization: Bearer $WEKAN_API_TOKEN" \
     http://localhost:3000/api/cards/W9m9YxQKT6zZrKzRW
```

```shell
curl -H "Authorization: Bearer $WEKAN_API_TOKEN" \
     -H "Content-Type: application/json" \
     -H "If-Match: $CARD_ETAG" \
     -X PUT \
     http://localhost:3000/api/boards/YRgy7Ku6uLFv2pYwZ/lists/PgTuf6sFJsaxto5dC/cards/W9m9YxQKT6zZrKzRW \
     -d '{ "title": "New title text", "description": "New description text" }'
```
## Example response {#result-example-2}
The card's ID is returned in the format:
```json
{
    "_id": "W9m9YxQKT6zZrKzRW"
}
```
# Delete a card

| API URL / Code Link | Requires Auth (Board write access) | HTTP Method |
| :--- | :--- | :--- |
| [/api/boards/:boardId/lists/:listId/cards/:cardId](https://github.com/wekan/wekan/blob/main/server/models/cards.js#L2393) | Yes | `DELETE` |

```shell
curl -H "Authorization: Bearer $WEKAN_API_TOKEN" \
     -X DELETE \
     http://localhost:3000/api/boards/YRgy7Ku6uLFv2pYwZ/lists/PgTuf6sFJsaxto5dC/cards/W9m9YxQKT6zZrKzRW
```
## Example response {#result-example-3}
The card's ID is returned in the format:
```json
{
    "_id": "W9m9YxQKT6zZrKzRW"
}
```

# Code {#in-wekan-code}

[server/models/cards.js](https://github.com/wekan/wekan/blob/main/server/models/cards.js)
## Synchronize the cards on a board

`GET /api/boards/:boardId/cards`

The response is an array of active cards. Each card includes listId, swimlaneId, createdAt and userId in addition to the fields returned when querying a list.

To fetch changes, set modifiedSince to an ISO timestamp with a time zone. Changes at that exact time are included.

`GET /api/boards/:boardId/cards?modifiedSince=2026-11-30T12:00:00.000Z`

`{ "cards": [...], "removedIds": [...] }`

The cards array contains changed active cards. The removedIds array lists the IDs of cards archived, deleted or moved to another board. It excludes cards that are active on this board again.

If your last sync predates the oldest activity still stored for this board, fetch all cards again without modifiedSince.

Board, list and swimlane card queries return an ETag. Send its value in If-None-Match when requesting the same URL again. If the response is unchanged, the server returns HTTP 304 without a body.

## Per-assignee effort

When the board uses individual estimates, responses for a card or a list of cards include assigneeEffort. The totals cover all assignees.

```json
{
  "assigneeEffort": {
    "unit": "hours",
    "assignees": [
      { "userId": "user-1", "estimated": 15, "remaining": 4 },
      { "userId": "user-2", "estimated": 8, "remaining": 3 }
    ],
    "totals": { "estimated": 23, "remaining": 7 }
  }
}
```

The person must be assigned to the card. Board settings determine who can save estimates among users with write access to the card.

`PUT /api/boards/:boardId/cards/:cardId/assignee-effort/:assigneeId`

Send the estimated and remaining work in the board’s unit, hours or days. One day equals eight hours.

`{"estimated":15,"remaining":4}`

To clear this person’s estimate, send this instead.

`{"clear":true}`

## Update cards in bulk

Send `PUT /api/boards/:boardId/cards/bulk` with 1 to 500 card updates. Get
each card's `revision` from `GET /api/cards/:cardId`. Use the same names
in `fields` as for single-card updates. Use `customFields` to update
values of fields already attached to the card. Other values are preserved.

```json
{
  "cards": [
    {
      "cardId": "card-id",
      "revision": "123456789",
      "fields": { "title": "New title" },
      "customFields": [{ "_id": "custom-field-id", "value": "New value" }]
    }
  ]
}
```

With `api.py`, save the request body as `updates.json` and run

```sh
python3 api.py request PUT /api/boards/BOARDID/cards/bulk --json-file updates.json
```

Read the `results` array even when the response is HTTP 200. Its entries
follow request order and report each card's `status` and `updated` flag.
A stale revision returns 412 and a missing revision returns 428 for that
entry. Successful cards are updated independently and appear in activity.

### Required fields when moving into a list

If the destination has an entry rule, a single-card update can supply the
required dates or custom field values in the same revision-protected request.
A refusal returns HTTP 422 with `code: "list-entry-requirements"` and a
`missingFields` array. The card stays in its current list. Bulk updates report
the same status and missing fields on the affected card's result.
