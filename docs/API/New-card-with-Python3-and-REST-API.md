# Python 3 · REST API

[Add Card to List-Board-Swimlane](Cards.md#add-card-to-list-board-swimlane)

## Documentation {#context}

- [REST API](REST-API.md)
- [OpenAPI](/api/)
- [WeKan-Gogs · Node.js](https://github.com/wekan/wekan-gogs)

## Install {#install}

**Download** → [api.py](https://raw.githubusercontent.com/wekan/wekan/main/api.py)

**Windows** · PowerShell

```powershell
choco install python3
```

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install requests
```

**Debian / Ubuntu**

```bash
sudo apt-get install python3 python3-venv
python3 -m venv .venv
. .venv/bin/activate
python -m pip install requests
```

## Authentication

Set WEKAN_URL and WEKAN_API_TOKEN in your environment. Keep credentials out of api.py.

[Example request (JSON)](REST-API.md#example-call---as-json) · [Example request (Form data)](REST-API.md#example-call---as-form-data)

## Usage {#usage}

```shell
python api.py
python api.py request --help
python api.py request GET /api/user
python api.py request GET /api/boards/BOARDID/lists
python api.py request GET /api/boards/BOARDID/swimlanes
```

### Add Card to List-Board-Swimlane

Replace the board and list IDs in the URL. Save the JSON below as card.json with the target swimlane ID.

```json
{
  "title": "Test card",
  "description": "Created with api.py",
  "swimlaneId": "SWIMLANEID"
}
```

```shell
python api.py request POST /api/boards/BOARDID/lists/LISTID/cards --json-file card.json
```

### Export

```shell
python api.py request GET /api/boards/BOARDID/export -o board.json
```
