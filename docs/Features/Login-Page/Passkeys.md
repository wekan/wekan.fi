# Passkeys / Log out everywhere

## What it is

Sign in with a fingerprint, face recognition, a screen lock or a security key. WeKan stores only the public key.

If you lose a device, remove its passkey and sign out everywhere.

[\#5847](https://github.com/wekan/wekan/issues/5847)

## Read more

- [WebAuthn at Wikipedia](https://en.wikipedia.org/wiki/WebAuthn), the
  standard passkeys are built on
- [SimpleWebAuthn](https://simplewebauthn.dev/), the library WeKan verifies
  passkeys with ([source](https://github.com/MasterKale/SimpleWebAuthn))
- [Session cookies](Session-Cookies.md) and
  [Two-Factor Authentication](Two-Factor-Authentication.md)

## How to use it

**Add a passkey**

Click your avatar to open **Member Settings** → **Passkeys**.

Type a name such as My phone and click Add a passkey on this device, then confirm with your screen lock when the browser asks. Your passkeys are listed with their names and dates, and the trash icon removes one. If the browser cannot make passkeys, the popup says so.

You can add a passkey on each device, up to 20 per account.

**Sign in with a passkey**

1. On the sign-in page, click **Sign in with a passkey**.
2. Choose a passkey for this site in your browser. You can sign in without a username.

**Log out everywhere**

1. **Member Settings** → **Log out everywhere**.
2. Confirm to end all sessions. Your passkeys, password and settings stay the same.

> This logs you out on every browser, phone and app where you are logged in, including this one.

Sandstorm handles sign-in itself, so WeKan does not offer passkeys there.

## How the numbers are calculated

- **Up to 20 passkeys** per account (`MAX_PASSKEYS` in
  `models/lib/passkeys.js`); the add is refused with "You have the most
  passkeys an account can have" beyond that.
- **Challenge lifetime: five minutes** (`CHALLENGE_MS = 5 * 60 * 1000` in
  `server/passkeys.js`), used once; a TTL index removes expired ones.
- **Signature counter**: each sign-in must report a counter higher than the
  stored one, and the stored one is updated, so a copied passkey is refused.
- **Name**: control characters removed, trimmed, at most 60 characters;
  empty becomes "Passkey".
- **Rate limit**: each passkey method allows 10 calls per 10 seconds per
  connection.

## How it works in WeKan

How it is kept safe:

- A passkey belongs to WeKan's own address, `ROOT_URL`: it cannot sign in to
  another site, nor to this WeKan through another address. WeKan must be at an
  `https://` address (or `http://localhost` for testing); otherwise the popup
  says "Passkeys need WeKan at an https:// address."
- Each sign-in signs a fresh challenge that is used once and expires in five
  minutes, and the passkey's signature counter must move forward, so a copied
  passkey is refused.
- Your passkeys are never sent to other members' browsers. A disabled account
  cannot sign in with one.
- Verification is done by [SimpleWebAuthn](https://github.com/MasterKale/SimpleWebAuthn)
  (`@simplewebauthn/server`, MIT), pinned in `package.json`.

Files:

- [models/lib/passkeys.js](https://github.com/wekan/wekan/blob/main/models/lib/passkeys.js) - pure: the
  relying party from `ROOT_URL`, base64url, the browser option conversion,
  `passkeyName`, `MAX_PASSKEYS`.
- [server/passkeys.js](https://github.com/wekan/wekan/blob/main/server/passkeys.js) - the methods
  `passkeyRegistrationOptions`, `passkeyRegister`, `passkeyRemove`,
  `passkeyLoginOptions`, `passkeyList`, the `passkey` login handler, the
  `passkeyChallenges` collection, and the passkeys stored in the user's
  top-level `passkeys` field (never published).
- [client/lib/passkeys.js](https://github.com/wekan/wekan/blob/main/client/lib/passkeys.js) - the browser's
  `navigator.credentials` calls.
- [client/components/users/userHeader.jade](https://github.com/wekan/wekan/blob/main/client/components/users/userHeader.jade) -
  the `passkeysPopup` and `logoutEverywherePopup`;
  [client/components/main/layouts.jade](https://github.com/wekan/wekan/blob/main/client/components/main/layouts.jade) -
  the sign-in button.
- [server/models/users.js](https://github.com/wekan/wekan/blob/main/server/models/users.js) -
  `logoutEverywhere` empties `services.resume.loginTokens`, so Meteor ends
  every session.
- Test: [tests/passkeys.test.cjs](https://github.com/wekan/wekan/blob/main/tests/passkeys.test.cjs).

## Commits

 - [Passkey (WebAuthn) login, and Log out everywhere](https://github.com/wekan/wekan/commit/63ef900d56b97500bae0c1277d98ee3786b3e3c3)
