# Disclaimer

This page tries to be as up to date as possible. If you see something wrong here, feel free to update the page and help other people like you, that greatly depends on our APIs. If you don't feel comfortable doing this kind of changes, please contact us by creating an [issue](https://github.com/wekan/wekan/issues/new).

# Retrieve cards by swimlane id

[Example request](Cards.md#retrieve-cards-by-swimlane-id) · [Example response](Cards.md#result-example)

# Add Swimlane to Board

| API URL / Code Link | Requires Auth (Board write access) | HTTP Method |
| :--- | :--- | :--- |
| [/api/boards/:boardId/swimlanes](https://github.com/wekan/wekan/blob/main/server/models/swimlanes.js#L199) | Yes | `POST` |

```shell
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -H "Content-type:application/json" \
     -X POST \
     http://localhost:3000/api/boards/YRgy7Ku6uLFv2pYwZ/swimlanes \
     -d '{ "title": "Swimlane title text" }'
```
## Example response {#result-example}
The response contains the new swimlane ID.
```json
{
    "_id": "W9m9YxQKT6zZrKzRW"
}
```

# Delete a swimlane

**Deleting a swimlane also removes its cards.**

| API URL / Code Link | Requires Auth (Board write access) | HTTP Method |
| :--- | :--- | :--- |
| [/api/boards/:boardId/swimlanes/:swimlaneId](https://github.com/wekan/wekan/blob/main/server/models/swimlanes.js#L257) | Yes | `DELETE` |

```shell
curl -H "Authorization: Bearer t7iYB86mXoLfP_XsMegxF41oKT7iiA9lDYiKVtXcctl" \
     -H "Content-type:application/json" \
     -X DELETE \
     http://localhost:3000/api/boards/YRgy7Ku6uLFv2pYwZ/swimlanes/W9m9YxQKT6zZrKzRW
```
## Example response {#result-example-1}
The response contains the deleted swimlane ID.
```json
{
    "_id": "W9m9YxQKT6zZrKzRW"
}
```

# Code {#in-wekan-code}

[server/models/swimlanes.js](https://github.com/wekan/wekan/blob/main/server/models/swimlanes.js)
