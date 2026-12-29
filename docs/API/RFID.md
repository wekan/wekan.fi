# RFID · REST API {#rfid-tags-with-wekans-rest-api}

Scan an RFID tag to move matching cards. Give the reader a separate WeKan account with write access only to the boards it needs.

[REST API](REST-API.md) · [#1126](https://github.com/wekan/wekan/issues/1126)

## Requirements {#what-you-need}

- [REST API](REST-API.md#example-call---as-json) → `WITH_API=true`
- [Custom Fields](../Features/Cards/CustomFields) → **Text** → `RFID`

Store each tag number as text in the RFID field. A USB reader types the number and presses Enter. For a serial reader, use its library instead of standard input.

**USB** → `stdin` · **Raspberry Pi** → `RC522` / `PN532`

**Authentication** → `WEKAN_URL` · `WEKAN_API_TOKEN`

| Python | WeKan | URL |
| :--- | :--- | :--- |
| `BOARD` | Board | `/b/{board}/` |
| `RFID_FIELD` | Custom Fields | `GET /api/boards/{board}/custom-fields` |
| `TARGET_LIST` | List | `GET /api/boards/{board}/lists` |

## Move Card {#find-a-card-by-its-tag-move-it}

Read the card first. Send the ETag value, including its quotes, in the If-Match header.

```python
#!/usr/bin/env python3
import json
import os
import sys
from urllib.parse import quote
from urllib.request import Request, urlopen

WEKAN = os.environ["WEKAN_URL"].rstrip("/")
TOKEN = os.environ["WEKAN_API_TOKEN"]
BOARD, RFID_FIELD, TARGET_LIST = "BOARDID", "FIELDID", "LISTID"

def call(path, body=None, etag=None):
    headers = {"Authorization": "Bearer " + TOKEN}
    data = None
    if body is not None:
        if not etag:
            raise ValueError("Missing card ETag")
        headers.update({"Content-Type": "application/json", "If-Match": etag})
        data = json.dumps(body).encode()
    req = Request(WEKAN + path, data=data, headers=headers,
                  method="GET" if body is None else "PUT")
    with urlopen(req, timeout=30) as response:
        return json.load(response), response.headers.get("ETag")

for line in sys.stdin:
    tag = line.strip()
    if not tag or tag in (".", ".."):
        continue
    path = f"/api/boards/{BOARD}/cardsByCustomField/{RFID_FIELD}/"
    cards, _ = call(path + quote(tag, safe=""))
    if not cards:
        print("No matching card")
    for match in cards:
        card, etag = call("/api/cards/" + match["_id"])
        if card["boardId"] != BOARD or card.get("archived") or card["listId"] == TARGET_LIST:
            continue
        if not any(f["_id"] == RFID_FIELD and f.get("value") == tag
                   for f in card.get("customFields", [])):
            continue
        call(f"/api/boards/{BOARD}/lists/{card['listId']}/cards/{card['_id']}",
             {"listId": TARGET_LIST}, etag)
        print("Moved", card["_id"])
```

When moving a card, include any dates and custom fields required by the destination list in the same revision-protected request.

## Actions {#other-actions}

- **Add comment** → `POST /api/boards/{board}/cards/{card}/comments` → `{"comment": "Checked in at the workshop"}`
- [Create new card](Cards.md#add-card-to-list-board-swimlane) → `POST /api/boards/{board}/lists/{list}/cards` → `{"title": "TAG", "swimlaneId": "SWIMLANEID"}`
- [Custom Fields](Custom-Fields.md) → `POST /api/boards/{board}/lists/{list}/cards/{card}/customFields/{field}` → `{"value": "TAG"}`
- [Rule](../Features/Rules/Rules/README.md) → **Moved to** → `In use` → **Due date** → +7 **day(s)**
