# Brute Force Protection in WeKan

WeKan includes a robust brute force login protection system that helps prevent unauthorized access attempts by temporarily locking accounts after multiple failed login attempts.

## Features

- **Configurable Settings**: Administrators can configure lockout settings directly in the Admin Panel
- **Different Rules for Known and Unknown Users**: Separate settings for registered users and unknown login attempts
- **Visual Indicators**: Red lock icons identify locked users in the interface
- **Unlock Capabilities**: Admins can unlock individual users or all locked users at once

## Administration

### Accessing Brute Force Protection Settings

1. Navigate to **Admin Panel** > **People** > **Locked Users**
2. Here you can view and modify all brute force protection settings

### Settings Available

#### Known Users (Registered Users)
- **Failures Before Lockout**: Number of failed attempts before an account is locked (default: 3)
- **Lockout Period**: Duration in seconds that an account remains locked (default: 60)
- **Failure Window**: Time window in seconds during which failed attempts are counted (default: 15)

#### Unknown Users (Non-existent Usernames)
- **Failures Before Lockout**: Number of failed attempts before the IP is blocked (default: 3)
- **Lockout Period**: Duration in seconds that an IP remains blocked (default: 60)
- **Failure Window**: Time window in seconds during which failed attempts are counted (default: 15)

### Managing Locked Users

1. Open **Admin Panel → People → People**.
2. In **Show**, choose **Locked Users Only**.
3. Select the red lock in the **Status** column to unlock one account,
   or choose **Unlock All** and confirm to release all locks.

## Read more

- [Settings and defaults](../Features/Admin-Panel/People/Locked-Users.md)
- [Sign-in behavior](../Features/Login-Page/Accounts-Lockout.md)
- [Account controls](https://github.com/wekan/wekan/blob/main/client/components/settings/peopleBody.js)
