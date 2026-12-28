# Admin Panel / Settings / Activities and notifications

## What it is

Three server-wide switches for sites that must limit activity tracking: stop recording who did what, stop sending notifications about activities, or stop users from watching boards, lists and cards.

**Site administrators only.** `/admin/settings/activities`

Off by default.

[#5820](https://github.com/wekan/wekan/issues/5820)

Until 2026-11-19 this pane was Admin Panel / Problems / Notifications;
`/admin/problems/notifications` redirects here. It is not Admin Panel / People /
Notifications, which is about email notifications.

## Read more

- [Activity stream](https://en.wikipedia.org/wiki/Activity_stream) on
  Wikipedia - the "who did what" feed that **Disable all activities** stops.
- [General Data Protection Regulation](https://en.wikipedia.org/wiki/General_Data_Protection_Regulation)
  on Wikipedia - one reason a deployment limits tracking.
- [Notification delivery](../../Notifications/Notification-Delivery.md)
  and [Admin Panel / People / Notifications](../People/Notifications.md) - how
  notifications are sent when they are on.

## How to use it

Tick a switch and it is saved at once. With activities off, nothing new is recorded and existing entries are no longer shown. With notifications off, no in-app, email or other notifications are sent. With watch off, nobody can change a watch level. Untick to turn it back on; activities not recorded meanwhile do not come back.

1. Open **Admin Panel / Settings / Activities and notifications**.
2. Tick the switch you need; it is saved at once:
   - **Disable all activities** - activity-feed entries are never recorded and
     never shown anywhere (the board sidebar and a card's activity tab). No
     history of who did what is kept.
   - **Disable all notifications** - WeKan never sends watch notifications
     (in-app, email or other services) for any activity. Activities can still
     be recorded, unless also disabled above; only the notifications are
     suppressed.
   - **Disable watch** - nobody can watch boards, lists or cards to receive
     notifications, and any attempt to change a watch level is refused.
3. Untick it to turn the feature back on. Activities that were not recorded
   while it was on do not come back.

## How the numbers are calculated

This pane has no numbers of its own. Its only defaults are that all three
switches are off (`false` in [models/settings.js](https://github.com/wekan/wekan/blob/main/models/settings.js)
and [models/lib/featureFlags.js](https://github.com/wekan/wekan/blob/main/models/lib/featureFlags.js)).

## How it works in WeKan

- **Fields** `disableActivities`, `disableNotifications` and `disableWatch` on
  the settings document. The pane is template `featuresNotifications` in
  [client/components/settings/adminProblems.jade](https://github.com/wekan/wekan/blob/main/client/components/settings/adminProblems.jade);
  its ticks call `toggleSettingField()` in
  [adminProblems.js](https://github.com/wekan/wekan/blob/main/client/components/settings/adminProblems.js),
  a client update that only a site administrator may make.
- **Cache**: [models/lib/featureFlags.js](https://github.com/wekan/wekan/blob/main/models/lib/featureFlags.js)
  keeps the three values in memory on the server through a settings observer,
  because the activity insert hook runs synchronously and cannot wait for a
  database read. On the client they stay `false`; the server enforces them.
- **Disable all activities**: the `before.insert` hook in
  [models/activities.js](https://github.com/wekan/wekan/blob/main/models/activities.js) cancels the insert;
  the `activities` publication in
  [server/publications/activities.js](https://github.com/wekan/wekan/blob/main/server/publications/activities.js)
  and [server/activityFeed.js](https://github.com/wekan/wekan/blob/main/server/activityFeed.js) return
  nothing, so existing entries are hidden too.
- **Disable all notifications**: `prepareActivityNotification()` in
  [server/models/activities.js](https://github.com/wekan/wekan/blob/main/server/models/activities.js)
  returns nothing and no notification intent is captured;
  [server/notifications/activityPlans.js](https://github.com/wekan/wekan/blob/main/server/notifications/activityPlans.js)
  refuses to plan one.
- **Disable watch**: the `watch` method in
  [server/notifications/watch.js](https://github.com/wekan/wekan/blob/main/server/notifications/watch.js)
  throws `error-watch-disabled`.
- **Tests**: [tests/activityFeed.test.cjs](https://github.com/wekan/wekan/blob/main/tests/activityFeed.test.cjs),
  [tests/syncEffects.test.cjs](https://github.com/wekan/wekan/blob/main/tests/syncEffects.test.cjs) and
  [server/lib/tests/activityNotificationIntent.tests.js](https://github.com/wekan/wekan/blob/main/server/lib/tests/activityNotificationIntent.tests.js).

## Related

- [Admin Panel / People / Notifications](../People/Notifications.md) - email
  notifications.
- [Security](Security.md)

## Commits

 - [The pane moves from Problems to Settings](https://github.com/wekan/wekan/commit/e1a053d059191640a63a22ab553c0b0c6b833d8d)
 - [The wording no longer names GDPR only](https://github.com/wekan/wekan/commit/592d8039249ae8fe9a3b4d636aaadc9ce48c2dc8)
 - [Switches to disable activities, notifications and watch (#5820)](https://github.com/wekan/wekan/commit/f1cc8daebf1d2c926f81f3a7e22beb7ffbbbe8ca)
