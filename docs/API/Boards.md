# Boards {#disclaimer}

This page tries to be as up to date as possible. If you see something wrong here, feel free to update the page and help other people like you, that greatly depends on our APIs. If you don't feel comfortable doing this kind of changes, please contact us by creating an [issue](https://github.com/wekan/wekan/issues/new).

## Information about boards of user
```
curl -H "Authorization: Bearer a6DM_gOPRwBdynfXaGBaiiEwTiAuigR_Fj_81QmNpnf" \
      http://localhost:3000/api/users/XQMZgynx9M79qTtQc/boards
```

## Add/Remove Board Member and Change Role

[Board roles](Role.md).

## Take ownership of boards {#the-admin-takes-the-ownership-of-all-boards-of-the-user-archived-and-not-archived-where-the-user-is-admin-on}

The administrator takes ownership of all boards the user administers, including archived boards.

| URL | Requires Admin Auth | HTTP Method |
| :--- | :--- | :--- |
| `/api/users/:id` | Yes | `PUT` |

```shell
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -H "Content-type:application/json" \
     -X PUT \
     http://localhost:3000/api/users/ztKvBTzCqmyJ77on8 \
     -d '{ "action": "takeOwnership" }'
```

## Create board

The signed-in user becomes the board owner.

Boards are private by default. The site may require all boards to stay private.

| Argument | Required | Default | Example |
| :--- | :--- | :--- | :--- |
| `title` | Yes | — | `"Board title here"` |
| `permission` | No | `"private"` | `"public"` |
| `color` | No | `"belize"` | `"nephritis"`, `"pomegranate"`, `"pumpkin"`, `"wisteria"`, `"midnight"` |

<img src="https://wekan.fi/board-colors.png" width="40%" alt="Board colors" />

### Example request
```
curl  -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
      -H "Content-type:application/json" \
      -X POST \
      http://localhost:3000/api/boards \
      -d '{"title":"Board title here","permission":"private","color":"nephritis"}'
```

## Code {#in-wekan-code}

[server/models/boards.js](https://github.com/wekan/wekan/blob/main/server/models/boards.js)
