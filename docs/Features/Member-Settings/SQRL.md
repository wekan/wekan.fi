# Member Settings / SQRL

## What it is

SQRL lets you sign in by scanning a QR code with a SQRL app, without a password. Here you add your SQRL identity to your account once, or remove it again.

Secure Quick Reliable Login · [#2460](https://github.com/wekan/wekan/issues/2460)

The entry is shown only when a site administrator has
turned on **Sign in with SQRL** in
[Admin Panel / Settings / Features](../Admin-Panel/Settings/Features.md), and
never on Sandstorm.

## Read more

- [SQRL](https://en.wikipedia.org/wiki/SQRL) on Wikipedia.
- [SQRL at GRC](https://www.grc.com/sqrl/sqrl.htm) - the protocol's own pages.
- [Login Page / SQRL](../Login-Page/SQRL.md) - signing in with SQRL, how it works
  and what the locks mean.

## How to use it

Click your avatar or username at the top right and choose **SQRL**.

Click Add my SQRL identity and a QR code appears. Scan it with a SQRL app, or click Open SQRL client for a client on this computer; the popup tells you when the identity was added, or if the code expired or failed. Remove my SQRL identity takes it off your account.

Before setup the popup shows *No SQRL identity is added.* It also warns you if WeKan is not using `https://`.

**Remove it**

1. Open **SQRL**. With an identity added, the popup shows a check mark, then
   notes when your SQRL client has disabled SQRL, when the account is set to
   sign in with SQRL only, or when it is hardlocked.
2. Click **Remove my SQRL identity**. The identity is removed from your
   account.

While the account is hardlocked, [Edit Profile](Edit-Profile.md) refuses to
change your e-mail address; an administrator can still change it.

## How the numbers are calculated

- **A code lives 10 minutes** (`SESSION_MS = 10 * 60 * 1000` in
  [models/lib/sqrl.js](https://github.com/wekan/wekan/blob/main/models/lib/sqrl.js)); after that the popup says
  it expired.
- **The popup polls every two seconds** until the SQRL client has answered
  ([server/sqrl.js](https://github.com/wekan/wekan/blob/main/server/sqrl.js)).
- Further limits of the protocol are in
  [Login Page / SQRL](../Login-Page/SQRL.md#how-the-numbers-are-calculated).

## How it works in WeKan

- **Popup:** `sqrlPopup` in
  [client/components/users/userHeader.jade](https://github.com/wekan/wekan/blob/main/client/components/users/userHeader.jade);
  it calls `sqrlMine` and `sqrlRemoveMine`
  ([server/sqrl.js](https://github.com/wekan/wekan/blob/main/server/sqrl.js)) and adds through
  [client/lib/sqrl.js](https://github.com/wekan/wekan/blob/main/client/lib/sqrl.js). The menu entry is shown by
  the helper `sqrlOffered`.
- **Server:** the SQRL client posts signed requests to `/sqrl`; the page polls
  until the session is answered. The hardlock check `sqrlHardlocked()` is what
  `setEmail` asks before an e-mail change.
- **Tests:** [tests/sqrl.test.cjs](https://github.com/wekan/wekan/blob/main/tests/sqrl.test.cjs).

## Commits

 - [sqrlonly and hardlock lock an account to SQRL](https://github.com/wekan/wekan/commit/a539429fce594ad3423627a7471a142836a71f8d)
 - [Sign in with SQRL, from a phone or a computer](https://github.com/wekan/wekan/commit/c940b3e30131ed6675c5767468bdab56ab7852eb)
