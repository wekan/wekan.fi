# Two-Factor Authentication (TOTP)

## What it is

Two-factor authentication makes signing in ask for a 6-digit code from an authenticator app on your phone after your password, so a stolen password alone is not enough to get into your account.

The code is required only when signing in with a WeKan password.

[\#3058](https://github.com/wekan/wekan/issues/3058)

## Read more

- [Time-based one-time password (TOTP) at Wikipedia](https://en.wikipedia.org/wiki/Time-based_one-time_password)
- [Multi-factor authentication at Wikipedia](https://en.wikipedia.org/wiki/Multi-factor_authentication)
- [Meteor accounts-2fa documentation](https://docs.meteor.com/packages/accounts-2fa.html)
- [Passkeys](Passkeys.md), [Passwordless](Passwordless.md) and
  [Accounts Lockout](Accounts-Lockout.md)

## How to use it

Click your avatar to open **Member Settings** → **Two-Factor Authentication**.

Click Enable Two-Factor Authentication, then scan the QR code with an authenticator app or type the code shown under it into the app. Enter the 6-digit code the app shows and click Confirm and Enable. From then on signing in asks for a code, and the same popup can turn it off again unless your administrator requires it.

1. **Enable Two-Factor Authentication**
2. Scan this QR code with an authenticator app (e.g. Google Authenticator, Authy), then enter the 6-digit code it shows to confirm.
3. **Enter your 6-digit authentication code** → **Confirm and Enable**

> Two-factor authentication is enabled for your account.

**Login**

- **Enter your 6-digit authentication code** → **Verify**
- *Invalid authentication code. Please try again.*

**Disable Two-Factor Authentication**

If your administrator requires two-factor authentication, set it up before continuing. You cannot turn it off while it is required.

**Admin Panel / People / Login**

`REQUIRE_2FA` → `off` (**Default**), `admins`, `all`

> **Set up two-factor authentication**
>
> This site requires two-factor authentication for your account. Set it up to continue.

The menu entry is hidden for Sandstorm and OAuth2/OIDC accounts.

## How the numbers are calculated

- **6 digits**: the code fields accept at most 6 digits; the code is the
  standard TOTP value, computed and checked by `accounts-2fa` from the shared
  secret and the current time.
- **`REQUIRE_2FA`**: `off` unless the value is exactly `admins` or `all`
  (case-insensitive); `admins` covers accounts with `isAdmin: true`
  (`models/lib/twoFactorRequirement.js`).
- An account "has 2FA" when `services.twoFactorAuthentication` has a `secret`
  and `type: 'otp'`, the same test `accounts-2fa` makes.

## How it works in WeKan

Meteor's `accounts-2fa` generates the secret and verifies the code. WeKan
draws the QR code and provides the setup controls. LDAP, SAML and CAS logins
use their own authentication mechanisms.

- [client/components/users/userHeader.jade](https://github.com/wekan/wekan/blob/main/client/components/users/userHeader.jade)
  and `userHeader.js` - the `twoFactorAuthPopup`, calling
  `Accounts.generate2faActivationQrCode`, `Accounts.enableUser2fa` and
  `Accounts.disableUser2fa`.
- [client/components/main/layouts.jade](https://github.com/wekan/wekan/blob/main/client/components/main/layouts.jade) -
  the second sign-in step, shown when a password login answers `no-2fa-code`
  or `invalid-2fa-code`
  ([imports/lib/twoFactorAuthLoginDecision.js](https://github.com/wekan/wekan/blob/main/imports/lib/twoFactorAuthLoginDecision.js),
  wired in [config/accounts.js](https://github.com/wekan/wekan/blob/main/config/accounts.js)).
- [models/lib/twoFactorRequirement.js](https://github.com/wekan/wekan/blob/main/models/lib/twoFactorRequirement.js)
  and [server/requireTwoFactor.js](https://github.com/wekan/wekan/blob/main/server/requireTwoFactor.js) - the
  compulsory mode: until enrolled, every method but signing in/out and the 2FA
  methods is refused, publications but the login page's are empty, HTTP routes
  and the REST API do not accept the login;
  [client/components/users/twoFactorRequired.jade](https://github.com/wekan/wekan/blob/main/client/components/users/twoFactorRequired.jade)
  shows only the set-up.
- Tests: [tests/requireTwoFactor.test.cjs](https://github.com/wekan/wekan/blob/main/tests/requireTwoFactor.test.cjs),
  [tests/twoFactorLoginState.test.cjs](https://github.com/wekan/wekan/blob/main/tests/twoFactorLoginState.test.cjs),
  [tests/twoFactorLockoutErrors.test.cjs](https://github.com/wekan/wekan/blob/main/tests/twoFactorLockoutErrors.test.cjs).

## Integration tests

See [local login protocol tests](Testing.md) for example identities, actual
request/response checks, failure cases and deployment limitations.

## Commits

 - [Every method and publication, the 2FA ones too, pass audit-argument-checks](https://github.com/wekan/wekan/commit/508484ef1e195a1db7a7e795faf1f20d6c5a387a)
 - [Compulsory two-factor authentication with REQUIRE_2FA](https://github.com/wekan/wekan/commit/d7abe9910a3bbb4871b1bb512d60f232556f8b54)
 - [Fix Firefox password login submit replay](https://github.com/wekan/wekan/commit/79cd465585b5d26cae55ea27ec0dea4598b16907)
 - [Hide two-factor challenges nobody asked for](https://github.com/wekan/wekan/commit/cc2833cd0e64fc2defd649811c092d5816d116ac)
 - [Document Two-Factor Authentication](https://github.com/wekan/wekan/commit/191472036028e303b92bec67751101f7c562a2da)
 - [Add native TOTP two-factor authentication via Meteor's accounts-2fa](https://github.com/wekan/wekan/commit/0eaa97230b601ef8ef716c855bd317ab2f1e4362)
