# WeKan REST API {#wekan-rest-api}

Use the REST API from any language to manage boards, lists, cards, members and settings. Some browser actions have no API yet. Request missing operations on GitHub.

- [Issues](https://github.com/wekan/wekan/issues/new) · [Pull requests](https://github.com/wekan/wekan/pulls)
- [Rules](Rules.md) · [IFTTT #1160](https://github.com/wekan/wekan/issues/1160) · Huginn · Flogo
- **Example** → `curl` · [Python](New-card-with-Python3-and-REST-API.md) · Java · PHP · Go · Ruby · Swift · Objective-C · Rust · Scala · C#
- **Other** → [RESTHeart](https://restheart.org) · [VulcanJS](http://vulcanjs.org)

## Security {#production-security-concerns}

In production, use HTTPS with a valid certificate. The request contains your password. Grant only the permissions needed and check when the token expires.

**Expires at** → `tokenExpires` · [Revoke token](#logout) → `POST /users/logout`

# Summary

**Requires Auth** → `Authorization: Bearer <token>`

### Authentication

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `POST` | `/users/login` | [API Login](#login) |
| `POST` | `/users/logout` | [Log Out](#logout) |

### Users

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `POST` | `/users/register` | [Register](User.md#user-register) |
| `POST` | `/api/users` | [New User](User.md#user-create) |
| `PUT` | `/api/users/:id` | [Disable sign-in](User.md#disable-a-user-the-user-is-not-allowed-to-login-and-his-login-tokens-are-purged) |
| `PUT` | `/api/users/:id` | [Enable sign-in](User.md#enable-a-user) |
| `PUT` | `/api/users/:id` | [Take ownership of boards](Boards.md#the-admin-takes-the-ownership-of-all-boards-of-the-user-archived-and-not-archived-where-the-user-is-admin-on) |
| `DELETE` | `/api/users/:id` | [Delete Account](User.md#user-delete) ([Warning](User.md#user-delete)) |
| `GET` | `/api/users/:id` | [User Information](User.md#user-information) |
| `GET` | `/api/users` | [All Users](User.md#user-list) |
| `GET` | `/api/user` | [Signed-in user](User.md#user-logged-in) |

### Cards

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `GET` | `/api/boards/:boardId/lists/:listId/cards` | [Retrieve cards by list id](Cards.md#retrieve-cards-by-list-id) · **Active** · [Fields for syncing](Cards.md#fields-for-syncing) |
| `GET` | `/api/boards/:boardId/swimlanes/:swimlaneId/cards` | [Retrieve cards by swimlane id](Cards.md#retrieve-cards-by-swimlane-id) · **Active** · [Fields for syncing](Cards.md#fields-for-syncing) |
| `POST` | `/api/boards/:boardId/lists/:listId/cards` | [Add a card to a list, board, and swimlane.](Cards.md#add-card-to-list-board-swimlane) |
| `PUT` | `/api/boards/:boardId/lists/:fromListId/cards/:cardId` | [Update a card.](Cards.md#update-a-card) |
| `DELETE` | `/api/boards/:boardId/lists/:listId/cards/:cardId` | [Delete a card.](Cards.md#delete-a-card) |
| `GET` | `/api/boards/:boardId/cards` | [Synchronize the cards on a board](Cards.md#synchronize-the-cards-on-a-board) |
| `PUT` | `/api/boards/:boardId/cards/bulk` | [Update cards in bulk](Cards.md#update-cards-in-bulk) |
| `PUT` | `/api/boards/:boardId/cards/:cardId/assignee-effort/:assigneeId` | [Per-assignee effort](Cards.md#per-assignee-effort) |
| `POST` | `/api/boards/:boardId/lists/:listId/cards/:cardId/customFields/:customFieldId` | [Custom Fields](Custom-Fields.md#update-a-card) |

### Lists

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `POST` | `/api/boards/:boardId/lists/:listId/archive` | [Archive](Lists.md#archive-and-restore-a-list) |
| `POST` | `/api/boards/:boardId/lists/:listId/unarchive` | [Restore](Lists.md#archive-and-restore-a-list) |

### Rules (Board Automation / IFTTT)

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `GET` | `/api/boards/:boardId/rules` | [Board rules](Rules.md#list-rules) |
| `GET` | `/api/boards/:boardId/rules/:ruleId` | [View rule](Rules.md#get-one-rule) |
| `POST` | `/api/boards/:boardId/rules` | [Add rule](Rules.md#add-a-rule) |
| `PUT` | `/api/boards/:boardId/rules/:ruleId` | [Edit rule](Rules.md#edit-a-rule) |
| `DELETE` | `/api/boards/:boardId/rules/:ruleId` | [Delete rule](Rules.md#delete-a-rule) |

### Board / Domains {#board-domain-sharing}

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `GET` | `/api/boards/:boardId/domains` | [Board / Domains](#list-board-domains) |
| `POST` | `/api/boards/:boardId/domains` | [Add Domain](#add-a-board-domain) |
| `DELETE` | `/api/boards/:boardId/domains/:domain` | [Remove Domain](#remove-a-board-domain) |

### Admin Panel / Settings {#globaladmin-settings}

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `GET` | `/api/settings` | [Settings / Read](#get-settings) |
| `PUT` | `/api/settings` | [Settings / Update](#update-settings) |

### Attachments

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `GET` | `/api/boards/:boardId/attachments` | Attachments / Active |
| `GET` | `/api/boards/:boardId/attachments/deleted` | [Attachments / Deleted](#list-deleted-attachments) |
| `DELETE` | `/api/boards/:boardId/attachments/:attachmentId` | [Attachments / Delete](#soft-delete-an-attachment) |
| `POST` | `/api/boards/:boardId/attachments/:attachmentId/restore` | [Attachments / Restore](#restore-an-attachment) |
| `POST` | `/api/attachment/upload` | [Upload a file to a card](./Attachments.md#upload-a-file-to-a-card) `application/octet-stream` / `application/json` |
| `GET` | `/api/attachment/download/:attachmentId` | [Download a card's file](./Attachments.md#download-a-cards-file) `?raw=1` |
| `POST` | `/api/attachment/upload-background` | [Upload a board background](./Attachments.md#board-background) `image/png` / `application/json` |
| `GET` | `/api/attachment/download-background/:boardId` | [Download a board background](./Attachments.md#download-a-board-background) `?raw=1` |

### Board Settings / Card field order {#board-settings-card-field-order}

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `GET` | `/api/boards/:boardId/cardFieldOrder` | [Card field order / Read](#get-the-card-field-order) |
| `PUT` | `/api/boards/:boardId/cardFieldOrder` | [Card field order / Update](#set-the-card-field-order) |

### Board Settings / Board View {#board-settings-board-view}

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `GET` | `/api/boards/:boardId/boardViewSettings` | [Board View / Read](#get-the-board-view-settings) · **Visibility** · **Default** · `boardViewOrder` |
| `PUT` | `/api/boards/:boardId/boardViewSettings` | [Board View / Update](#set-the-board-view-settings) · **Visibility** · **Default** · `boardViewOrder` |

### Admin Panel / Problems {#admin-panel-problems}

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/problems` | [Problems / Overview](#problems-overview) · `newProblems` · `count` |
| `GET` | `/api/admin/problems/:stream` | [One page of a problem stream.](#problem-stream) |
| `POST` | `/api/admin/problems/:stream/acknowledge` | [Problems / Acknowledge](#acknowledge-a-stream) · `newProblems` → `0` |

### Admin Panel / OAuth login providers / Passwordless login {#admin-panel-oauth-login-providers-and-passwordless}

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/oauth-providers` | [OAuth login providers / Read](#get-oauth-provider-settings) · `source` |
| `PUT` | `/api/admin/oauth-providers/:providerKey` | [OAuth login providers / Update](#update-an-oauth-provider) |
| `PUT` | `/api/admin/passwordless` | [Passwordless login](#passwordless) · `true` / `false` |


---

# API Login {#login}

| URL | Requires Auth | HTTP Method |
| :--- | :--- | :--- |
| `/users/login` | No | `POST` |

## Request body {#payload}

### Authentication (Username) {#authentication-with-username}

| Argument | Example | Required | Description |
| :--- | :--- | :--- | :--- |
| `username` | `myusername` | Required | Username |
| `password` | `my$up3erP@ssw0rd` | Required | Password |

### Authentication (Email) {#authentication-with-email}

| Argument | Example | Required | Description |
| :--- | :--- | :--- | :--- |
| `email` | `my@email.com` | Required | Email |
| `password` | `my$up3erP@ssw0rd` | Required | Password |

## Example request (Form data) {#example-call---as-form-data}

**Warning** · [#4807](https://github.com/wekan/wekan/issues/4807)

Use JSON for sign-in requests.

```bash
curl http://localhost:3000/users/login \
     -d "username=myusername&password=mypassword"
```

```bash
curl http://localhost:3000/users/login \
     -d "email=my@email.com&password=mypassword"
```


## Example request (JSON) {#example-call---as-json}

[api.py](https://github.com/wekan/wekan/blob/main/api.py)

Usernames and passwords are case-sensitive. If two-factor authentication is enabled, include the code from your authenticator app.

**Two-Factor Authentication** → `"code": "123456"`

```bash
curl -H "Content-type:application/json" \
      http://localhost:3000/users/login \
      -d '{ "username": "myusername", "password": "mypassword" }'
```

```bash
curl -H "Content-type:application/json" \
      http://localhost:3000/users/login \
      -d '{ "email": "my@email.com", "password": "mypassword" }'
```


**Example** · **Two-Factor Authentication**

```json
{
  "username": "myusername",
  "password": "mypassword",
  "code": "123456"
}
```

## Result

```json
{
  "id": "user id",
  "token": "string",
  "tokenExpires": "ISO encoded date string"
}
```

## Example response {#result-example}
```json
{
  "id": "XQMZgynx9M79qTtQc",
  "token": "ExMp2s9ML1JNp_l11sIfINPT3wykZ1SsVwg-cnxKdc8",
  "tokenExpires": "2017-12-15T00:47:26.303Z"
}
```

## Log Out {#logout}

By default, logout revokes only the supplied login token. The second example revokes all login tokens for this user.

```bash
curl -X POST -H "Authorization: Bearer $WEKAN_API_TOKEN" \
     "$WEKAN_URL/users/logout"
```

**Warning** · **All** → `{"all":true}`

```bash
curl -X POST -H "Authorization: Bearer $WEKAN_API_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"all":true}' "$WEKAN_URL/users/logout"
```

---

# Board / Domains {#board-domain-sharing-1}

A board or site administrator can share a board with everyone in an email domain. Domains are stored in lowercase and must contain a dot.

**Email** → `@example.com` · **Domain** → `example.com`

**Invalid domain. Use a domain like example.com (no @ or spaces).**

**Not allowed** → `name@example.com` · `example .com` · `localhost`

## Board / Domains {#list-board-domains}

`python3 api.py boarddomains BOARDID`

| URL | Requires Auth (GlobalAdmin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/boards/:boardId/domains` | Yes | `GET` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     http://localhost:3000/api/boards/abcd1234/domains
```

## Add Domain {#add-a-board-domain}

`python3 api.py addboarddomain BOARDID DOMAIN`

| URL | Requires Auth (Board admin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/boards/:boardId/domains` | Yes | `POST` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -H "Content-type:application/json" \
     -X POST \
     http://localhost:3000/api/boards/abcd1234/domains \
     -d '{ "domain": "example.com" }'
```

## Remove Domain {#remove-a-board-domain}

`python3 api.py removeboarddomain BOARDID DOMAIN`

| URL | Requires Auth (Board admin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/boards/:boardId/domains/:domain` | Yes | `DELETE` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -X DELETE \
     http://localhost:3000/api/boards/abcd1234/domains/example.com
```

---

# Admin Panel / Settings {#globaladmin-settings-1}

Only global administrators can read or update the listed settings. GET omits SMTP credentials and PUT ignores mailServer and unknown fields.

**Parameters** · `REST_SETTINGS_FIELDS`

- `disableRegistration` · `disableForgotPassword` · `productName` · `displayAuthenticationMethod`
- `defaultAuthenticationMethod` · `spinnerName` · `hideLogo` · `hideCardCounterList`
- `hideBoardMemberList` · `showCardAvatarFullNames` · `showMinicardAvatarFullNames` · `customLoginLogoImageUrl`
- `customLoginLogoLinkUrl` · `customHelpLinkUrl` · `textBelowCustomLoginLogo` · `loginBackgroundColor`
- `automaticLinkedUrlSchemes` · `customTopLeftCornerLogoImageUrl` · `customTopLeftCornerLogoLinkUrl` · `customTopLeftCornerLogoHeight`
- `oidcBtnText` · `allowDomainInvitations` · `mailDomainName` · `legalNotice`
- `customHeadEnabled` · `customHeadMetaTags` · `customHeadLinkTags` · `customManifestEnabled`
- `customManifestContent` · `customAssetLinksEnabled` · `customAssetLinksContent` · `accessibilityPageEnabled`
- `accessibilityTitle` · `accessibilityContent` · `supportPopupText` · `supportPageEnabled`
- `supportPagePublic` · `supportTitle` · `supportPageText`

## Settings / Read {#get-settings}

`python3 api.py getsettings`

| URL | Requires Auth (GlobalAdmin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/settings` | Yes | `GET` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     http://localhost:3000/api/settings
```

## Settings / Update {#update-settings}

`python3 api.py editsettings FIELD VALUE`

| URL | Requires Auth (GlobalAdmin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/settings` | Yes | `PUT` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -H "Content-type:application/json" \
     -X PUT \
     http://localhost:3000/api/settings \
     -d '{ "productName": "My WeKan", "disableRegistration": true }'
```

---

# Attachments

The attachment is removed from this card and its file is kept. Anyone who can edit the card can restore it from the card history.

The API uses the same permissions and history as the card. Deleting hides the attachment and clears its cover. Restoring the file does not restore the cover. The API cannot permanently delete a single attachment.

- [History](../Features/History/README.md#12-attachments-soft-delete-history-restore-purge) → **Attachments** → **Restore**
- [Admin Panel / Attachments / Retention](../Features/Admin-Panel/Attachments/README.md#retention) → `ATTACHMENTS_PURGE_DELETED_AFTER_DAYS`
- **Archived** → **Board** · [Admin Panel / Settings / Delete](../Features/Admin-Panel/Settings/Delete.md) → **Enable permanent delete for Global Admin**

## Attachments / Deleted {#list-deleted-attachments}

| URL | Requires Auth (Board access) | HTTP Method |
| :--- | :--- | :--- |
| `/api/boards/:boardId/attachments/deleted` | Yes | `GET` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     http://localhost:3000/api/boards/BOARDID/attachments/deleted
```

**Result**

```json
[
  {
    "attachmentId": "sKHd9a2vLQ7Wq3xPz",
    "attachmentName": "spec.pdf",
    "attachmentType": "application/pdf",
    "boardId": "BOARDID",
    "swimlaneId": "yhY4RJmoZ2P7hFjQm",
    "listId": "vFnjPvQHnKf2EzRfE",
    "cardId": "a2oXL5HGdVTZuTjxi",
    "deletedAt": "2026-09-11T10:12:41.203Z",
    "deletedBy": "USERID",
    "deleteBatchId": "attachment-1789107161203-USERID"
  }
]
```

**Attachments / Active** → `GET /api/boards/:boardId/attachments`

## Attachments / Delete {#soft-delete-an-attachment}

| URL | Requires Auth (May edit the card) | HTTP Method |
| :--- | :--- | :--- |
| `/api/boards/:boardId/attachments/:attachmentId` | Yes | `DELETE` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -X DELETE \
     http://localhost:3000/api/boards/BOARDID/attachments/ATTACHMENTID
```

**Result** → `{ "deleted": true, "batchId": "attachment-1789107161203-USERID" }`

Repeating DELETE leaves the original deletion time unchanged.

## Attachments / Restore {#restore-an-attachment}

| URL | Requires Auth (May edit the card) | HTTP Method |
| :--- | :--- | :--- |
| `/api/boards/:boardId/attachments/:attachmentId/restore` | Yes | `POST` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -X POST \
     http://localhost:3000/api/boards/BOARDID/attachments/ATTACHMENTID/restore
```

**Result**

- **Deleted** → `{ "restored": true }`
- **Active** → `{ "restored": false }`

---

# api.py · REST API {#call-any-rest-route-from-apipy}

`python3 api.py request METHOD /PATH` · **Help** → `python3 api.py request --help`

Set WEKAN_URL and WEKAN_API_TOKEN in your environment. Keep credentials out of api.py.

- **API Login** · `POST /users/login` → `WEKAN_USERNAME` + `WEKAN_PASSWORD` · **Default** → `default_username` + `default_password`
- **Public** → `--no-auth`

```bash
python3 api.py request GET '/api/boards/BOARDID/lists' --show-headers
python3 api.py request PUT '/api/boards/BOARDID/lists/LISTID' \
  --revision-from '/api/boards/BOARDID/lists/LISTID' \
  --json '{"swimlaneId":null}'
python3 api.py request GET '/api/boards/BOARDID/export' -o board.json
```

| Parameters | Description | Example |
| :--- | :--- | :--- |
| `--json-file` | `application/json` | `--json-file card.json` |
| `--data-file` | `application/octet-stream` | `--data-file image.png -H "Content-Type: application/octet-stream"` |
| `--form` | `application/x-www-form-urlencoded` | `--form title=WeKan` |
| `--file` | `multipart/form-data` | `--file file=image.png` |
| `-H` | HTTP | `-H 'Accept: application/json'` |
| `--revision-from` | `GET` → `ETag` → `If-Match` | `--revision-from /api/cards/CARDID` |
| `-o` | File | `-o board.json` |

**HTTP** · `2xx` → `stdout` / `-o` · `exit 0`

**Error** → `HTTP` + **Result** → `stderr` · `exit 1`

## REST API · ETag / If-Match {#revisions-for-rest-writes}

For each write, copy the ETag from the matching GET into If-Match, including the quotes. Never calculate the revision yourself.

**Example response** · `{"revision":"123"}` → `ETag: "123"` → `If-Match: "123"`

| HTTP Method | URL | `GET` → `ETag` |
| :--- | :--- | :--- |
| `PUT` | `/api/boards/:boardId/title` | `/api/boards/:boardId` |
| `DELETE` | `/api/boards/:boardId/labels/:labelId` | `/api/boards/:boardId` |
| `PUT` | `/api/boards/:boardId/boardViewSettings` | `/api/boards/:boardId/boardViewSettings` |
| `PUT` | `/api/boards/:boardId/lists/:listId` | `/api/boards/:boardId/lists/:listId` |
| `PUT` | `/api/boards/:boardId/swimlanes/:swimlaneId` | `/api/boards/:boardId/swimlanes/:swimlaneId` |
| `PUT` | `/api/boards/:boardId/lists/:listId/cards/:cardId` | `/api/cards/:cardId` |
| `POST` | `/api/boards/:boardId/lists/:listId/cards/:cardId/customFields/:customFieldId` | `/api/cards/:cardId` |

- **Active** → `GET /api/boards/:boardId/lists/:listId/cards/:cardId` / `GET /api/cards/:cardId`
- **Archived** → `GET /api/cards/:cardId`

| HTTP | Error | Example |
| :--- | :--- | :--- |
| `428` | `revision-required` | `If-Match` → **Required** |
| `400` | `invalid-revision` | `If-Match: 123` |
| `412` | `revision-conflict` | `If-Match: "123"` ≠ `ETag: "124"` |

Read the card first. Send the ETag value, including its quotes, in the If-Match header.

`GET /api/cards/:cardId` → `ETag: "123"` → `CARD_ETAG='"123"'`

```bash
curl --request PUT \
  --header "Authorization: Bearer $WEKAN_API_TOKEN" \
  --header "If-Match: $CARD_ETAG" \
  --header 'Content-Type: application/json' \
  --data '{"title":"Updated title","description":"Updated description"}' \
  "$WEKAN_URL/api/boards/$BOARD_ID/lists/$LIST_ID/cards/$CARD_ID"
```

WeKan checks the revision and saves all card changes together. After HTTP 412, fetch the card again and merge the changes before retrying. The Python client reports conflicts without retrying.

**Source code** · [Card](https://github.com/wekan/wekan/commit/6969bc2d8f1f3fe1515134d3e63d185ef7ded509) · [Board / List / Swimlane](https://github.com/wekan/wekan/commit/d140a378136d0ac01e1ed88b197e9ca91b798466)

## Board / Label / Delete {#delete-a-board-label}

**Board Admin** → `GET /api/boards/:boardId` → [ETag / If-Match](#revisions-for-rest-writes) → `DELETE /api/boards/:boardId/labels/:labelId`

Deleting a label removes it from all cards. Undo restores it only on cards still on this board.

- **Board** → [History](../Features/History/README.md) → **Signed-in user**
- **Undo** / **Restore** → **Label** · **Redo** → **Delete**

```bash
python3 api.py request DELETE '/api/boards/BOARDID/labels/LABELID' \
  --revision-from '/api/boards/BOARDID'
```

## List / Swimlane {#share-a-list-across-swimlanes}

- **Create** → `POST /api/boards/:boardId/lists`
- **Update** → `PUT /api/boards/:boardId/lists/:listId`

When creating a list, omit swimlaneId to use the default swimlane. Set it to null or an empty string to share the list without moving cards.

`{"swimlaneId": null}` · `{"swimlaneId": ""}`

Changing the list to another active swimlane on this board also moves its cards there.

`{"swimlaneId": "SWIMLANEID"}`

```bash
python3 api.py createlist BOARDID 'Shared tasks' ''
python3 api.py editlistswimlane BOARDID LISTID ''
python3 api.py editlistswimlane BOARDID LISTID SWIMLANEID
```

`api.py editlistswimlane` · **Automatic** → `GET /api/boards/:boardId/lists/:listId` → [ETag / If-Match](#revisions-for-rest-writes) → `PUT`

---

# Board Settings / Card field order {#board-settings-card-field-order-1}

To order card sections or views, list their keys once. WeKan keeps the first occurrence and appends missing items in default order. Unknown card sections are ignored.

**Card** → **Card field order** · `cardFieldOrder`

| Default | `keys` | Description |
| :--- | :--- | :--- |
| 1 | `labels` | Labels |
| 2 | `date` | Dates |
| 3 | `members` | Members |
| 4 | `card` | Card |
| 5 | `time` | Time |
| 6 | `customFields` | Custom Fields |
| 7 | `vote` | Voting |
| 8 | `poker` | Planning Poker |
| 9 | `description` | Description |
| 10 | `scrum` | Scrum |
| 11 | `checklists` | Checklists |
| 12 | `subtasks` | Subtasks |
| 13 | `attachments` | Attachments |
| 14 | `comments` | Comments |

## Card field order / Read {#get-the-card-field-order}

| URL | Requires Auth (Board access) | HTTP Method |
| :--- | :--- | :--- |
| `/api/boards/:boardId/cardFieldOrder` | Yes | `GET` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     http://localhost:3000/api/boards/BOARDID/cardFieldOrder
```

**Result**

```json
{
  "cardFieldOrder": ["labels", "date", "members", "card", "time", "customFields", "vote", "poker", "description", "scrum", "checklists", "subtasks", "attachments", "comments"],
  "keys": ["labels", "date", "members", "card", "time", "customFields", "vote", "poker", "description", "scrum", "checklists", "subtasks", "attachments", "comments"]
}
```

## Card field order / Update {#set-the-card-field-order}

| URL | Requires Auth (Board admin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/boards/:boardId/cardFieldOrder` | Yes | `PUT` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -H "Content-type:application/json" \
     -X PUT \
     http://localhost:3000/api/boards/BOARDID/cardFieldOrder \
     -d '{ "cardFieldOrder": ["description", "labels", "description", "unknown", "date"] }'
```

**Result**

```json
{
  "cardFieldOrder": ["description", "labels", "date", "members", "card", "time", "customFields", "vote", "poker", "scrum", "checklists", "subtasks", "attachments", "comments"],
  "keys": ["labels", "date", "members", "card", "time", "customFields", "vote", "poker", "description", "scrum", "checklists", "subtasks", "attachments", "comments"]
}
```

---

# Board Settings / Board View {#board-settings-board-view-1}

[Board Settings / Board View](../Features/Board-Sidebar/Board-Settings/Board-View.md)

Public and private boards have separate defaults. Choose a new default before hiding the current one or do both in one request. Unknown views or a request without supported settings return HTTP 400 without saving changes.

| Board View | Visibility | Default |
| :--- | :--- | :--- |
| Public | `showOnPublic` → `true` | `defaultPublicBoardView` → `board-view-swimlanes` |
| Private | `showOnPrivate` → `true` | `defaultPrivateBoardView` → `board-view-swimlanes` |

**Menu** → `boardViewOrder` · **Board View** → `keys`

[Board Settings / Card field order](#board-settings-card-field-order-1) · [ETag / If-Match](#revisions-for-rest-writes)

## Board View / Read {#get-the-board-view-settings}

| URL | Requires Auth (Board access) | HTTP Method |
| :--- | :--- | :--- |
| `/api/boards/:boardId/boardViewSettings` | Yes | `GET` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     http://localhost:3000/api/boards/BOARDID/boardViewSettings
```

**Example response**

```json
{
  "boardViewSettings": {
    "board-view-swimlanes": { "showOnPublic": true, "showOnPrivate": true },
    "board-view-lists": { "showOnPublic": true, "showOnPrivate": true },
    "board-view-table": { "showOnPublic": false, "showOnPrivate": true },
    "...": {}
  },
  "autoWidth": false,
  "defaultListWidth": 220,
  "defaultPublicBoardView": "board-view-swimlanes",
  "defaultPrivateBoardView": "board-view-swimlanes",
  "boardViewOrder": ["board-view-swimlanes", "board-view-lists", "board-view-table", "..."],
  "keys": ["board-view-swimlanes", "board-view-lists", "board-view-table", "..."]
}
```

## Board View / Update {#set-the-board-view-settings}

| URL | Requires Auth (Board admin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/boards/:boardId/boardViewSettings` | Yes | `PUT` |

PUT preserves omitted settings, except that selecting a default makes it visible.

**Request body** · **Example**

| Parameters | Description | Example |
| :--- | :--- | :--- |
| `boardViewSettings` | Visibility | `{"board-view-table":{"showOnPublic":false}}` |
| `defaultPublicBoardView` | Public / Default | `"board-view-roadmap"` |
| `defaultPrivateBoardView` | Private / Default | `"board-view-swimlanes"` |
| `boardViewOrder` | Menu | `["board-view-roadmap", "board-view-gantt"]` |
| `autoWidth` | Auto list width | `true` / `false` |
| `defaultListWidth` | List width (pixels) | `220` |

List width must be a whole number of at least 200 pixels

[ETag / If-Match](#revisions-for-rest-writes) → `ETAG`

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -H "Content-type:application/json" \
     -H "If-Match: $ETAG" \
     -X PUT \
     http://localhost:3000/api/boards/BOARDID/boardViewSettings \
     -d '{
       "defaultPublicBoardView": "board-view-roadmap",
       "boardViewSettings": {
         "board-view-swimlanes": { "showOnPublic": false },
         "board-view-table": { "showOnPublic": false, "showOnPrivate": true }
       },
       "boardViewOrder": ["board-view-roadmap", "board-view-gantt"]
     }'
```

**Result** · `HTTP 200` → [Board View / Read](#get-the-board-view-settings)

**Error** · `HTTP 400`

```json
{ "error": "boardViewSettings.board-view-swimlanes.showOnPublic: cannot hide the public default view; set defaultPublicBoardView to another view first" }
```

---

# Admin Panel / Problems {#admin-panel-problems-1}

The **Admin Panel → Problems** pages over the API, **global-admin only** and
read-only apart from acknowledging a stream. Each row of a stream is a
summary that accumulates (`count`, `firstAt`..`at`, `actors`), never a row per
event - see [Problems](../Features/Admin-Panel/Problems/README.md).

## Problems / Overview {#problems-overview}

| URL | Requires Auth (GlobalAdmin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/admin/problems` | Yes | `GET` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     http://localhost:3000/api/admin/problems
```

**Result**

```json
{
  "inProgress": [{ "kind": "board-repair", "active": true, "message": "Board data-repair — 12/146 boards" }],
  "problems": [{ "id": "broken-cards", "severity": "warning", "count": 3, "title": "Broken cards", "detail": "..." }],
  "newProblems": [{ "stream": "security", "count": 2 }, { "stream": "database", "count": 1 }],
  "streams": ["security", "speed", "tests", "cpu", "database", "integrity"]
}
```

## Problem stream

| URL | Requires Auth (GlobalAdmin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/admin/problems/:stream` | Yes | `GET` |

`:stream` is one of `security`, `speed`, `tests`, `cpu`, `database`,
`integrity` or `api` (the REST API usage report). Query parameters: `limit`
(1..200, default 50), `skip` (default 0) and `search` (case-insensitive text
over the columns the page shows).

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     "http://localhost:3000/api/admin/problems/database?limit=20&search=disk"
```

**Result** → `{ "stream": "database", "total": 1, "limit": 20, "skip": 0, "rows": [ ... ] }`.

## Problems / Acknowledge {#acknowledge-a-stream}

| URL | Requires Auth (GlobalAdmin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/admin/problems/:stream/acknowledge` | Yes | `POST` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -X POST \
     http://localhost:3000/api/admin/problems/security/acknowledge
```

**Result** → `{ "acknowledged": "security" }`. The overview then reports zero new
problems for the stream until the next one is recorded.

---

# Admin Panel / OAuth login providers / Passwordless login {#admin-panel-oauth-login-providers-and-passwordless-1}

The **Admin Panel / People / Login** section for Meteor's own accounts-*
login services (Google, GitHub, Facebook, X/Twitter, Meteor Developer, Weibo,
Meetup) and passwordless email codes - see
[OAuth Providers](../Features/Login-Page/OAuth-Providers.md) and
[Passwordless](../Features/Login-Page/Passwordless.md). **Global-admin only.** A
value saved here wins over the `OAUTH_*` / `PASSWORDLESS_ENABLED` environment
variable and takes effect without a restart. **A provider's secret is never
returned**: it is reported only as `{ "source", "hasValue" }`.

## OAuth login providers / Read {#get-oauth-provider-settings}

| URL | Requires Auth (GlobalAdmin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/admin/oauth-providers` | Yes | `GET` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     http://localhost:3000/api/admin/oauth-providers
```

**Result** · `source` → `env` / `admin` / `unset`

```json
{
  "providers": {
    "google": {
      "enabled": { "source": "admin", "value": true },
      "id": { "source": "env", "value": "1234.apps.googleusercontent.com" },
      "secret": { "source": "env", "hasValue": true }
    },
    "github": { "enabled": { "source": "unset", "value": null }, "id": { "source": "unset", "value": null }, "secret": { "source": "unset", "hasValue": false } }
  },
  "loginStyle": { "source": "env", "value": "redirect" },
  "mergeExistingUsers": { "source": "unset", "value": null },
  "passwordless": { "source": "admin", "value": false }
}
```

## OAuth login providers / Update {#update-an-oauth-provider}

| URL | Requires Auth (GlobalAdmin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/admin/oauth-providers/:providerKey` | Yes | `PUT` |

`:providerKey` is one of `google`, `github`, `facebook`, `twitter`,
`meteor-developer`, `weibo`, `meetup`. Body fields, all optional: `enabled`,
`id`, `secret` (an empty or missing secret keeps the stored one), `loginStyle`
(`popup` or `redirect`), and the two settings shared by every provider,
`globalLoginStyle` and `mergeExistingUsers`.

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -H "Content-type:application/json" \
     -X PUT \
     http://localhost:3000/api/admin/oauth-providers/github \
     -d '{ "enabled": true, "id": "Iv1.abc123", "secret": "...", "loginStyle": "redirect" }'
```

Returns the same source report as `GET` - without the secret.

## Passwordless login {#passwordless}

| URL | Requires Auth (GlobalAdmin) | HTTP Method |
| :--- | :--- | :--- |
| `/api/admin/passwordless` | Yes | `PUT` |

```bash
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -H "Content-type:application/json" \
     -X PUT \
     http://localhost:3000/api/admin/passwordless \
     -d '{ "enabled": true }'
```

**Result** → `{ "passwordless": { "source": "admin", "value": true } }`.
