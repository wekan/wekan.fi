## Meteor · REST API {#using-meteor-with-rest-api}

<h3 id="1-adding-api">Meteor</h3>

Meteor handles REST requests through WebApp. Load the API middleware before registering routes.

- [server/apiMiddleware.js](https://github.com/wekan/wekan/blob/main/server/apiMiddleware.js)
- [.meteor/packages](https://github.com/wekan/wekan/blob/main/.meteor/packages)

<h3 id="2-api-code">Source code</h3>

- **Users** → [server/models/users.js](https://github.com/wekan/wekan/blob/main/server/models/users.js)
- **Cards** → [server/models/cards.js](https://github.com/wekan/wekan/blob/main/server/models/cards.js)

<h3 id="3-login-to-api-as-json">Authentication</h3>

Sign in with JSON. Include the Bearer token in each request.

[Example request (JSON)](REST-API.md#example-call---as-json)

<h3 id="4-use-python3-cli-to-login-to-api-and-do-rest-api-action">Python 3</h3>

[api.py](https://github.com/wekan/wekan/blob/main/api.py) · [Add Card to List-Board-Swimlane](New-card-with-Python3-and-REST-API.md#usage)

<h3 id="4-api-docs">Documentation</h3>

[REST API](REST-API.md) · [OpenAPI](/api/) · [rebuild-docs.sh](https://github.com/wekan/wekan/blob/main/releases/rebuild-docs.sh)

```shell
./releases/rebuild-docs.sh VERSION
```
