# Users {#disclaimer}

**Requires Auth** → `Authorization: Bearer <token>`

This page tries to be as up to date as possible. If you see something wrong here, feel free to update the page and help other people like you, that greatly depends on our APIs. If you don't feel comfortable doing this kind of changes, please contact us by creating an [issue](https://github.com/wekan/wekan/issues/new).

# Register {#user-register}

| URL | Requires Auth | HTTP Method |
| :--- | :--- | :--- |
| `/users/register` | No | `POST` |

## Request body {#payload}

| Argument | Example | Required | Description |
| :--- | :--- | :--- | :--- |
| `username` | `myusername` | Required | Username |
| `password` | `my$up3erP@ssw0rd` | Required | Password |
| `email` | `my@email.com` | Required | Email |

## Example request (Form data) {#example-call---as-form-data}
```bash
curl http://localhost:3000/users/register \
     -d "username=myusername&password=mypassword&email=my@email.com"
```


## Example request (JSON) {#example-call---as-json}
```bash
curl -H "Content-type:application/json" \
      http://localhost:3000/users/register \
      -d '{ "username": "myusername", "password": "mypassword", "email": "my@email.com" }'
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

# New User {#user-create}

| URL | Requires Admin Auth | HTTP Method |
| :--- | :--- | :--- |
| `/api/users` | Yes | `POST` |

## Request body {#payload-1}

| Argument | Example | Required | Description |
| :--- | :--- | :--- | :--- |
| `username` | `myusername` | Required | Username |
| `password` | `my$up3erP@ssw0rd` | Required | Password |
| `email` | `my@email.com` | Required | Email |

## Example request (Form data) {#example-call---as-form-data-1}
```bash
curl  -H "Authorization: Bearer $WEKAN_API_TOKEN" \
      -X POST \
      http://localhost:3000/api/users \
      -d "username=myusername&password=mypassword&email=my@email.com"
```

## Example request (JSON) {#example-call---as-json-1}
```bash
curl  -H "Authorization: Bearer $WEKAN_API_TOKEN" \
      -H "Content-type:application/json" \
      -X POST \
      http://localhost:3000/api/users \
      -d '{ "username": "myusername", "password": "mypassword", "email": "my@email.com" }'
```

## New User (Example) {#example-of-all-steps-of-create-user}

**1.** **API Login**

```
curl https://example.com/users/login \
     -H "Content-Type: application/json" \
     -d '{"username":"YOUR-USERNAME-HERE","password":"YOUR-PASSWORD-HERE"}'
```

**Example response**

```
{"id":"YOUR-ID-HERE","token":"YOUR-TOKEN-HERE","tokenExpires":"2017-12-23T21:07:10.395Z"}
```

**2.** **New User** · **Site administrators only.**

```
curl  -H "Authorization: Bearer $WEKAN_API_TOKEN" \
      -H "Content-type:application/json" \
      -X POST \
      https://example.com/api/users \
      -d '{ "username": "tester", "password": "tester", "email": "tester@example.com" }'
```

**Example response**

```
{"_id":"NEW-USER-ID-HERE"}
```

**3.** **User Information**

```
curl -H "Authorization: Bearer $WEKAN_API_TOKEN" \
      https://example.com/api/users/NEW-USER-ID-HERE
```

## Result

**New User** → **User ID**


```json
{
  "_id": "user id"
}
```

## Example response {#result-example-1}
```json
{
  "_id": "EnhMbvxh65Hr7YvtG"
}
```

# Delete Account {#user-delete}

> **Warning**
>
> DELETE removes the account. To block access temporarily, disable sign-in for the other user.
>
> [Disable sign-in](#disable-a-user-the-user-is-not-allowed-to-login-and-his-login-tokens-are-purged) · [#1289](https://github.com/wekan/wekan/issues/1289)

Deleting your own account returns HTTP 403 if self-deletion is disabled or you are the last administrator. An unknown user ID returns HTTP 404.

| URL | Requires Admin Auth | HTTP Method |
| :--- | :--- | :--- |
| `/api/users/:id` | Yes | `DELETE` |

## Parameters

| Argument | Example | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `EnhMbvxh65Hr7YvtG` | Required | User ID |

## Example request {#example-call}
```bash
curl -H "Authorization: Bearer $WEKAN_API_TOKEN" \
      -X DELETE \
      http://localhost:3000/api/users/EnhMbvxh65Hr7YvtG    
```

## Example response {#example-result}

**Delete Account** → **User ID**

```json
{
  "_id": "EnhMbvxh65Hr7YvtG"
}
```

# User Information

| URL | Requires Admin Auth | HTTP Method |
| :--- | :--- | :--- |
| `/api/users/:id` | Yes | `GET` |

**Site administrators only.**

## Example request {#example-call-1}
```bash
curl -H "Authorization: Bearer $WEKAN_API_TOKEN" \
      http://localhost:3000/api/users/XQMZgynx9M79qTtQc
```

## Example response {#result-example-2}
```json
{
  "_id": "XQMZgynx9M79qTtQc",
  "createdAt": "2017-09-13T06:45:53.127Z",
  "username": "john",
  "emails": [
    {
      "address": "my@email.com",
      "verified": false
    }
  ],
  "isAdmin": true,
  "profile": {}
}
```
# All Users {#user-list}

| URL | Requires Admin Auth | HTTP Method |
| :--- | :--- | :--- |
| `/api/users` | Yes | `GET` |

**Site administrators only.**

## Example request {#example-call-2}
```bash
curl -H "Authorization: Bearer $WEKAN_API_TOKEN" \
      http://localhost:3000/api/users
```

## Result
```json
[
  {
    "_id": "user id",
    "username": "string"
  }
]
```

## Example response {#result-example-3}
```json
[
  {
    "_id": "XQMZgynx9M79qTtQc",
    "username": "admin"
  },
  {
    "_id": "vy4WYj7k7NBhf3AFc",
    "username": "john"
  }
]
```

# Signed-in user {#user-logged-in}

| URL | Requires Auth | HTTP Method |
| :--- | :--- | :--- |
| `/api/user` | Yes | `GET` |

## Example request {#example-call-3}
```bash
curl -H "Authorization: Bearer $WEKAN_API_TOKEN" \
      http://localhost:3000/api/user
```

## Example response {#result-example-4}
```json
{
  "_id": "vy4WYj7k7NBhf3AFc",
  "createdAt": "2017-09-16T05:51:30.339Z",
  "username": "john",
  "emails": [
    {
      "address": "me@mail.com",
      "verified": false
    }
  ],
  "profile": {}
}
```

# Disable sign-in {#disable-a-user-the-user-is-not-allowed-to-login-and-his-login-tokens-are-purged}

Disabling sign-in revokes the user’s login tokens.

| URL | Requires Admin Auth | HTTP Method |
| :--- | :--- | :--- |
| `/api/users/:id` | Yes | `PUT` |

```shell
curl -H "Authorization: Bearer $WEKAN_API_TOKEN" \
     -H "Content-type:application/json" \
     -X PUT \
     http://localhost:3000/api/users/ztKvBTzCqmyJ77on8 \
     -d '{ "action": "disableLogin" }'
```

# Enable sign-in {#enable-a-user}

| URL | Requires Admin Auth | HTTP Method |
| :--- | :--- | :--- |
| `/api/users/:id` | Yes | `PUT` |

```shell
curl -H "Authorization: Bearer $WEKAN_API_TOKEN" \
     -H "Content-type:application/json" \
     -X PUT \
     http://localhost:3000/api/users/ztKvBTzCqmyJ77on8 \
     -d '{ "action": "enableLogin" }'
```

# Code {#in-wekan-code}

[server/models/users.js](https://github.com/wekan/wekan/blob/main/server/models/users.js)
