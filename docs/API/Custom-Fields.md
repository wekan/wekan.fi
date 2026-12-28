## [Login to API](REST-API.md#example-call---as-json)

Sign in with JSON. Include the Bearer token in each request.

`Authorization: Bearer $WEKAN_API_TOKEN`

List the fields on the board. The same field has the same _id on the card. Use the second query to check its type and settings.

`GET /api/boards/:boardId/custom-fields`

`GET /api/boards/:boardId/custom-fields/:customFieldId`

## Update a card

Read the card first. Send the ETag value, including its quotes, in the If-Match header.

`GET /api/cards/:cardId`

In customFields, only board administrators can see administrator-only values. Others receive null.

To change one value, use POST. If the field is not attached to the card, the server returns HTTP 409.

```text
POST /api/boards/:boardId/lists/:listId/cards/:cardId/customFields/:customFieldId
Authorization: Bearer $WEKAN_API_TOKEN
Content-Type: application/json
If-Match: $CARD_ETAG

{"value":"foobar"}
```

A card update with PUT replaces the entire customFields array. Include every entry you want to keep.

```text
PUT /api/boards/:boardId/lists/:listId/cards/:cardId
Authorization: Bearer $WEKAN_API_TOKEN
Content-Type: application/json
If-Match: $CARD_ETAG

{"customFields":[{"_id":"oZHkpcaxDHnbkbqGo","value":"foobar"}]}
```

## In WeKan code {#in-wekan-code-old}

These examples show an older API. See the current implementation below.

[server/models/customFields.js](https://github.com/wekan/wekan/blob/main/server/models/customFields.js)

```
//CUSTOM FIELD REST API
if (Meteor.isServer) {
  JsonRoutes.add('GET', '/api/boards/:boardId/custom-fields', function (req, res) {
    Authentication.checkUserId( req.userId);
    const paramBoardId = req.params.boardId;
    JsonRoutes.sendResult(res, {
      code: 200,
      data: CustomFields.find({ boardId: paramBoardId }),
    });
  });

  JsonRoutes.add('GET', '/api/boards/:boardId/custom-fields/:customFieldId', function (req, res) {
    Authentication.checkUserId( req.userId);
    const paramBoardId = req.params.boardId;
    const paramCustomFieldId = req.params.customFieldId;
    JsonRoutes.sendResult(res, {
      code: 200,
      data: CustomFields.findOne({ _id: paramCustomFieldId, boardId: paramBoardId }),
    });
  });

  JsonRoutes.add('POST', '/api/boards/:boardId/custom-fields', function (req, res) {
    Authentication.checkUserId( req.userId);
    const paramBoardId = req.params.boardId;
    const id = CustomFields.direct.insert({
      name: req.body.name,
      type: req.body.type,
      settings: req.body.settings,
      showOnCard: req.body.showOnCard,
      boardId: paramBoardId,
    });

    const customField = CustomFields.findOne({_id: id, boardId: paramBoardId });
    customFieldCreation(req.body.authorId, customField);

    JsonRoutes.sendResult(res, {
      code: 200,
      data: {
        _id: id,
      },
    });
  });

  JsonRoutes.add('DELETE', '/api/boards/:boardId/custom-fields/:customFieldId', function (req, res) {
    Authentication.checkUserId( req.userId);
    const paramBoardId = req.params.boardId;
    const id = req.params.customFieldId;
    CustomFields.remove({ _id: id, boardId: paramBoardId });
    JsonRoutes.sendResult(res, {
      code: 200,
      data: {
        _id: id,
      },
    });
  });
}
```