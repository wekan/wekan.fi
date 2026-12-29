# Optional APIs {#optional-apis-trello-jira-github-and-gitea-compatible}

**Admin Panel** → **Settings** → **Features** → **Optional APIs** → **Save**

REST APIs in the shape of other trackers' APIs, so that their apps and scripts can use this WeKan as their backend: what they save is stored in WeKan, on WeKan boards. Each one is off until ticked here. None has rights of its own: a client signs in with a WeKan API token and can see and change only what that person can see and change in WeKan. All of them need the WeKan REST API to be on (WITH_API=true). The address under each is what a client uses as its server.

[REST API](REST-API.md#example-call---as-json) · [#4930](https://github.com/wekan/wekan/issues/4930)

`POST /users/login` → `token` → `Authorization: Bearer <token>`

| API | URL | Authentication |
| :--- | :--- | :--- |
| Trello-compatible API | `https://<wekan>/api/compat/trello/1` | `Bearer` · `?token=<token>` · `Authorization: OAuth oauth_token="<token>"` |
| Jira-compatible API | `https://<wekan>/api/compat/jira/rest/api/2` | `Bearer` · `Basic base64(username:token)` |
| GitHub-compatible API | `https://<wekan>/api/compat/github` | `Bearer` · `Authorization: token <token>` |
| Gitea-compatible API | `https://<wekan>/api/compat/gitea/api/v1` | `Bearer` · `Authorization: token <token>` · `?token=<token>` · `?access_token=<token>` |

- Trello → **Ignore** → `?key=`
- Jira → **Username** → `*` · **Password** → `token`

## Permissions {#what-they-may-do-exactly-what-the-person-may-do}

WeKan forwards each request to its own REST API with the caller’s token. Board roles and list permissions still apply. Disabled APIs return HTTP 404.

**Roles** → **Read Only** · **Comment only** · **Assigned only**

## WeKan · Trello · Jira · GitHub · Gitea {#what-maps-to-what}

| WeKan | Trello | Jira | GitHub / Gitea |
| :--- | :--- | :--- | :--- |
| Board | `board` | **Project** · [Board key](../Features/Header-Bar/Board-Title/Board-Key.md) | **Repository** · `owner/{boardKey}` · `owner/{boardId}` |
| List | `list` | **Status** · `transitions` | **Open** / **Closed** |
| Card | `card` | `issue KEY-7` | `issue #7` · [Version Control](../Features/Board-Header/Board-Views/Version-Control-View.md) |
| Labels | `labels` · `idLabels` | `labels` | `labels` + **Due date** → `milestones` |
| Comments | `commentCard` | `/issue/{key}/comment` | `/issues/{n}/comments` |
| Checklists | `checklists` | — | — |
| Delete | **Archive** → **Restore** | Archive | — |

### Trello-compatible API

Apps and scripts written for Trello's REST API (for example Trellinator) work with WeKan: boards, lists, cards, labels, members, comments and checklists. The Trello token is a WeKan API token. Deleting a card archives it in WeKan.

| HTTP Method | URL |
| :--- | :--- |
| `GET` | `members/me` · `members/me/boards` · `boards/{id}` |
| `GET` | `boards/{id}/lists` · `boards/{id}/cards` · `boards/{id}/labels` · `boards/{id}/members` |
| `POST` | `boards/{id}/labels` · `lists` · `cards` · `checklists` |
| `GET` | `lists/{id}/cards?idBoard={boardId}` |
| `PUT` | `lists/{id}` |
| `GET` · `PUT` · `DELETE` | `cards/{id}` |
| `GET` | `cards/{id}/actions` · `cards/{id}/checklists` |
| `POST` | `cards/{id}/actions/comments` · `cards/{id}/idLabels` |
| `DELETE` | `cards/{id}/idLabels/{labelId}` |

### Jira-compatible API

Clients of Jira's REST API v2 work with WeKan: a project is a board (its key is the board key), an issue is a card (DEV-7), a status is a list, and a transition moves the card. Search takes simple JQL: project, status, assignee = currentUser(), text and ORDER BY. Sign in with a WeKan API token as the password. Deleting an issue archives it.

| HTTP Method | URL |
| :--- | :--- |
| `GET` | `myself` · `project` · `project/{key}` · `project/{key}/statuses` |
| `GET` · `POST` | `search` · `issue/{key}/comment` · `issue/{key}/transitions` |
| `POST` | `issue` |
| `GET` · `PUT` · `DELETE` | `issue/{key}` |

**Search** · JQL → `project`, `status`, `assignee = currentUser()`, `text ~`, `key`, `AND`, `ORDER BY created|updated|key`

**Error** · JQL → `HTTP 400`

### GitHub-compatible API

Clients of GitHub's REST API for issues work with WeKan: a repository is a board, an issue is a card, with labels, milestones (labels with a due date), comments, and open or closed as in Board View / Version Control. The token is a WeKan API token.

### Gitea-compatible API

Clients of Gitea's and Forgejo's REST API for issues work with WeKan, the same way as the GitHub-compatible API: a repository is a board and an issue is a card. The token is a WeKan API token.

### GitHub / Gitea

Close synced issues in their original tracker.

| HTTP Method | URL | Parameters |
| :--- | :--- | :--- |
| `GET` | `user` · `user/repos` · `repos/{owner}/{repo}` | — |
| `GET` | `repos/{owner}/{repo}/issues` | `state`, `labels`, `page`, `per_page` → `Link`, `X-Total-Count` |
| `POST` | `repos/{owner}/{repo}/issues` | — |
| `GET` · `PATCH` | `repos/{owner}/{repo}/issues/{n}` | `PATCH` → `title`, `body`, `state`, `labels` |
| `GET` · `POST` | `repos/{owner}/{repo}/issues/{n}/comments` | — |
| `GET` | `repos/{owner}/{repo}/labels` · `repos/{owner}/{repo}/milestones` | — |

## Files

| File | Description |
| :--- | :--- |
| `models/lib/optionalApis.js` | **Settings** · **Authentication** |
| `models/lib/trelloCompatApi.js`, `jiraCompatApi.js`, `githubCompatApi.js` | `JSON` ↔ `WeKan` |
| `server/compatApi/core.js` | **Permissions** · `127.0.0.1` → `REST API` |
| `server/compatApi/trello.js`, `jira.js`, `githubLike.js` | URL |
| `tests/optionalApis.test.cjs` | **Tests** · `server/compatApi/` → `127.0.0.1` |
| `server/lib/tests/compatApi.tests.js` | **Tests** · HTTP |
