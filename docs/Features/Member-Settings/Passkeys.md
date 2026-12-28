# Member Settings / Passkeys

## What it is

A passkey lets you sign in with this device's fingerprint, face, screen lock or security key instead of your password. The passkey stays on your device and WeKan keeps only its public part.

Sandstorm handles sign-in itself, so WeKan does not offer passkeys there.

[#5847](https://github.com/wekan/wekan/issues/5847)

## Read more

- [WebAuthn](https://en.wikipedia.org/wiki/WebAuthn) on Wikipedia and the
  [Web Authentication API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Authentication_API)
  on MDN.
- [passkeys.dev](https://passkeys.dev/) and
  [FIDO Alliance: Passkeys](https://fidoalliance.org/passkeys/).
- [Login Page / Passkeys](../Login-Page/Passkeys.md) - how passkeys are
  verified, what WeKan stores, the limit per account and how to sign in with one.
- [Log out everywhere](Log-Out-Everywhere.md).

## How to use it

Click your avatar or username at the top right and choose **Passkeys**.

Type a name such as My phone and click Add a passkey on this device, then confirm with your screen lock when the browser asks. Your passkeys are listed with their names and dates, and the trash icon removes one. If the browser cannot make passkeys, the popup says so.

**Name, like "My phone"** → **Add a passkey on this device**

You can add a passkey on each device, up to 20 per account.

The popup shows *No passkeys yet.* for an empty list. If the browser lacks WebAuthn support, the form is replaced by *This browser cannot make passkeys.*

## How the numbers are calculated

- **Up to 20 passkeys** per account (`MAX_PASSKEYS` in
  [models/lib/passkeys.js](https://github.com/wekan/wekan/blob/main/models/lib/passkeys.js)); adding one more
  is refused.
- **Name:** control characters are removed, the rest trimmed and cut to 60
  characters; an empty name becomes *Passkey* (`passkeyName()`). The field
  itself also has `maxlength="60"`.
- The rest - the five-minute challenge, the signature counter and the rate
  limit - is in
  [Login Page / Passkeys](../Login-Page/Passkeys.md#how-the-numbers-are-calculated).

## How it works in WeKan

- **Popup:** `passkeysPopup` in
  [client/components/users/userHeader.jade](https://github.com/wekan/wekan/blob/main/client/components/users/userHeader.jade);
  it calls `passkeyList` and `passkeyRemove`, and adds through
  [client/lib/passkeys.js](https://github.com/wekan/wekan/blob/main/client/lib/passkeys.js).
- **Server:** [server/passkeys.js](https://github.com/wekan/wekan/blob/main/server/passkeys.js) creates the
  registration options for `ROOT_URL`'s host, verifies the answer and pushes
  the passkey onto the user's `passkeys` list only while it has fewer than 20.
- **Tests:** [tests/passkeys.test.cjs](https://github.com/wekan/wekan/blob/main/tests/passkeys.test.cjs).

## Commits

 - [Passkey (WebAuthn) login, and Log out everywhere](https://github.com/wekan/wekan/commit/63ef900d56b97500bae0c1277d98ee3786b3e3c3)
