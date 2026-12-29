# Attachments over the REST API

- Stream large attachments and board backgrounds directly to or from storage. This avoids base64 encoding and keeps memory use low.
- Use JSON for small files or existing scripts. Both ends keep the file and its base64 copy in memory.

**Admin Panel** → **Attachments** → **Limits**

- API upload max file size
- API download max file size

**Requires Auth** → `Authorization: Bearer TOKEN`.

## Upload a file to a card

Use the card’s board, swimlane and list IDs. The board must allow attachments and you need permission to edit the card in that list.

`POST /api/attachment/upload`

| `Content-Type` | URL | Request body |
| :--- | :--- | :--- |
| ≠ `application/json` | `/api/attachment/upload?boardId=B&swimlaneId=S&listId=L&cardId=C&fileName=report.pdf&fileType=application/pdf` | File |
| `application/json` | `/api/attachment/upload` | `{ boardId, swimlaneId, listId, cardId, fileName, fileType, fileData }` (`fileData` → `base64`) |

```bash
curl -X POST -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/octet-stream" \
  --data-binary @report.pdf \
  "https://WEKAN/api/attachment/upload?boardId=B&swimlaneId=S&listId=L&cardId=C&fileName=report.pdf&fileType=application/pdf"
```

WeKan checks Content-Length and counts streamed bytes. Uploads over the limit return HTTP 413. Files go to the default storage set in the Admin Panel.

**Result**

`{ success, attachmentId, fileName, fileSize, storageBackend }`.

## Download a card's file

```bash
curl -H "Authorization: Bearer $TOKEN" -o report.pdf \
  "https://WEKAN/api/attachment/download/ATTACHMENT_ID?raw=1"
```

Both formats require board membership and access to the attachment. The same download limit applies.

| URL | Format | Result |
| :--- | :--- | :--- |
| `/api/attachment/download/ATTACHMENT_ID?raw=1` | File | `Content-Disposition: attachment` · `X-Content-Type-Options: nosniff` |
| `/api/attachment/download/ATTACHMENT_ID` | `JSON` | `base64Data` |

## Upload a board background {#board-background}

Board administrators and global administrators can change the background.

- `POST /api/attachment/upload-background?boardId=B&fileName=bg.png` with the
  image as the body (or the JSON `{ boardId, fileData, fileName, fileType }`)
  stores it and makes it the board's background.

## Download a board background

`GET /api/attachment/download-background/BOARD_ID?raw=1`

## From a script

`api.py` uses the raw form for all four:

```bash
python3 api.py uploadattachment BOARDID SWIMLANEID LISTID CARDID ./report.pdf
python3 api.py downloadattachment ATTACHMENTID ./report.pdf
python3 api.py uploadbackground BOARDID ./background.png
python3 api.py downloadbackground BOARDID ./background.png
```

The DDP methods `api.attachment.upload`, `api.attachment.download`,
`api.board.uploadBackground` and `api.board.downloadBackground` carry base64 by
their nature (a Meteor method's arguments and answer are one message); use the
raw REST routes above for large files.

Range requests (resuming, seeking in video) are served by the attachment links
the board itself uses, `/cdn/storage/attachments/...`; see
[Large boards](../Features/Admin-Panel/Problems/Large-Boards.md).
