# Member Settings / Hidden boards

## What it is

Hidden boards lists the boards you left that you could still reach through a team, an organization or your email domain, so WeKan hid them for you instead. Leaving such a board does not change your team or organization membership.

[#4265](https://github.com/wekan/wekan/issues/4265)

## Read more

There is no outside standard for this; it is WeKan's own way of leaving a board
that a group gives you. Related WeKan pages:

- [All Boards](../All-Boards/README.md)
- [Admin Panel / People / Teams](../Admin-Panel/People/Teams.md)
- [Admin Panel / People / Organizations](../Admin-Panel/People/Organizations.md)
- [Activity on all my boards](Activity-Feed.md)

## How to use it

**How a board becomes hidden**

Some boards are reached not only as a board member but also through one of your
teams, organizations or your e-mail domain. Leaving such a board with **Leave
Board** cannot take it out of All Boards by removing your member entry alone,
because the team, organization or domain would still show it. WeKan therefore
**hides** it for you: the board id goes into your own hidden list
(`profile.hiddenBoards`, at most 1000 boards). Your team or organization
membership is not changed.

A hidden board is left out of All Boards and out of
[Activity on all my boards](Activity-Feed.md).

**Restore a hidden board**

Click your avatar or username at the top right and choose **Hidden boards**.

The popup shows one row per hidden board, or says there are none. Click Restore beside a board to bring it back to All Boards. This only takes it off your own hidden list; whether you may open the board is still decided by the board itself.

When the board is unavailable in this browser, the row shows its ID instead of its title. An empty list shows *No hidden boards.*

## How the numbers are calculated

- **At most 1000 hidden boards.** `hiddenBoardsAfter()` in
  [models/lib/boardInvites.js](https://github.com/wekan/wekan/blob/main/models/lib/boardInvites.js) first drops
  the board's id from the list (so each id is there once), then on hide adds it
  at the end and keeps the last 1000 (`slice(-1000)`): when a 1001st board is
  hidden, the one hidden longest ago drops off the list and shows again.
- **"Reaches the board otherwise"** (`reachesBoardOtherwise()`): true when the
  board lists one of your teams or organizations as an active entry
  (`isActive !== false`), or one of your e-mail domains.

## How it works in WeKan

- **Popup:** `hiddenBoardsPopup` in
  [client/components/users/userHeader.jade](https://github.com/wekan/wekan/blob/main/client/components/users/userHeader.jade)
  and [userHeader.js](https://github.com/wekan/wekan/blob/main/client/components/users/userHeader.js).
- **Methods** in [server/models/boards.js](https://github.com/wekan/wekan/blob/main/server/models/boards.js):
  leaving is `quitBoard`, restoring is `restoreHiddenBoard`.
- **Decisions** in [models/lib/boardInvites.js](https://github.com/wekan/wekan/blob/main/models/lib/boardInvites.js):
  `planQuitBoard()` says whether to remove the member entry, pull an invitation
  and hide the board; `reachesBoardOtherwise()` and `hiddenBoardsAfter()` as
  above.
- **Tests:** [tests/hiddenBoards.test.cjs](https://github.com/wekan/wekan/blob/main/tests/hiddenBoards.test.cjs)
  and [tests/boardInvites.test.cjs](https://github.com/wekan/wekan/blob/main/tests/boardInvites.test.cjs).

## Commits

 - [leaving a board that came through a team hides it, restorably](https://github.com/wekan/wekan/commit/1acc9f2b9f0dba0ec131c9fdd267a171e51fe691)
