# Board Settings / Board announcement

## What it is

A board announcement is a message a board admin writes for everyone on this board, shown in a bar above the board's lists. Use it for notes every member should see, such as a deadline or a change in how the board is used.

Unlike the site-wide [Admin Panel announcement](../../Admin-Panel/Settings/Announcement.md), this message belongs to one board (#1566). Members can dismiss it. Editing it displays it again for everyone.

## Read more

- [Admin Panel / Settings / Announcement](../../Admin-Panel/Settings/Announcement.md)
- [WeKan issue #1566](https://github.com/wekan/wekan/issues/1566), the request

## How to use it

Write the text, up to 2000 characters of plain text, tick Show it to everyone on this board, and click Save. Members see the bar until they close it with its X, which hides it only for them. When the announcement is edited, it is shown again to everyone.

**Write the announcement:**

1. Open the board, its right sidebar, then **Board Settings → Board
   announcement** (`fa-bullhorn`), after **Change color**. It is shown to
   **board admins only**.
2. Write the text in **Board announcement**: up to 2000 characters, plain text
   (it is escaped when shown).
3. Tick **Show it to everyone on this board**.
4. Click **Save**.

**What members see:** above the board's lists (`boardAnnouncement` in
`boardBody.jade`), a bar with the bullhorn, the text and a close **X**, shown
while the announcement is enabled and not empty. The **X** hides it for you.

## How the numbers are calculated

- **Length**: the text is trimmed and may then be at most 2,000 characters
  (`MAX_BOARD_ANNOUNCEMENT` in
  [models/lib/boardAnnouncement.js](https://github.com/wekan/wekan/blob/main/models/lib/boardAnnouncement.js));
  a longer one is refused. Empty text saves the announcement as not enabled.
- **Version**: the time it was last saved (`updatedAt`). A member who closed it
  does not see it again until the version changes; every save sets a new
  version, so an edited announcement is shown again to everyone, including
  those who dismissed the earlier one.

## How it works in WeKan

The popup is `boardAnnouncementPopup` in
[client/components/boards/boardAnnouncement.jade](https://github.com/wekan/wekan/blob/main/client/components/boards/boardAnnouncement.jade).
**Save** stores `announcement: { enabled, body, updatedAt }` on the board
(`cleanBoardAnnouncement()` in
[models/lib/boardAnnouncement.js](https://github.com/wekan/wekan/blob/main/models/lib/boardAnnouncement.js))
through `Boards.updateAsync`, which the server allows for a board admin. The
bar is shown by `showBoardAnnouncement()`: enabled, not empty, and not
dismissed at this version. The **X** calls the `dismissBoardAnnouncement`
method in [models/users.js](https://github.com/wekan/wekan/blob/main/models/users.js), which checks the
user may see the board and records in the user's profile
(`profile.dismissedBoardAnnouncements`) the version they dismissed. Pinned by
[tests/boardAnnouncement.test.cjs](https://github.com/wekan/wekan/blob/main/tests/boardAnnouncement.test.cjs).

## Commits

 - [Give each board an announcement of its own](https://github.com/wekan/wekan/commit/7ccd987eb134f10e021343542fe8fe825dbf128c)
