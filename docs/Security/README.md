# Security

## Protect your account

Open **Member Settings** to add a passkey or turn on two-factor authentication.
If you sign in through an external identity provider, manage your password
and second factor there.

## Configure sign-in as an administrator

1. Open **Admin Panel → People → Login**. Choose the minimum password length
   and whether to enforce it. Without enforcement, short passwords are reported
   under **Problems → Password length**.
2. Choose who must use two-factor authentication for WeKan password sign-ins.
   Set an idle timeout if inactive browser sessions should end automatically.
3. Open **People → Locked Users** and set the number of failed attempts, time window
   and lockout period. To release a lock, open **People → People** and filter by
   **Locked Users Only**. Select the red lock next to the account.

## Review activity and protect files

- Open **Admin Panel → Problems → Security Report** to review blocked activity.
  Use **People → Audit log** to review administrative changes.
- For encrypted backups or local attachments, configure the corresponding
  passphrase before enabling encryption. Keep a separate copy of the passphrase.
  You need it to restore backups or read encrypted files.

## Report a vulnerability

Follow the [private reporting instructions](https://github.com/wekan/wekan/blob/main/SECURITY.md).
Keep sensitive details out of public issues.

## Read more

- [Configuration variables and defaults](Security-Settings.md)
- [Sign-in limits and unlocking](../Features/Admin-Panel/People/Locked-Users.md)
- [Security report](../Features/Admin-Panel/Problems/Security-Report.md)
  and [audit log](../Features/Admin-Panel/People/Audit-Log.md)
- [Download GitHub reports](gh/README.md)

## How it works in WeKan

- [Password policy](https://github.com/wekan/wekan/blob/main/models/lib/passwordPolicy.js)
- [Lockout settings](https://github.com/wekan/wekan/blob/main/client/components/settings/lockedUsersBody.js)
  and [account actions](https://github.com/wekan/wekan/blob/main/client/components/settings/peopleBody.js)
