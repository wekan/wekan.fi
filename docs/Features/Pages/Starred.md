# Bookmarks

## What it is

The star group in the first header bar is a **bookmarks menu**: it keeps the
places you come back to one click away. You can star a board, any other page
of WeKan (All Boards / Remaining, a workspace, Admin Panel / Settings /
Version ...), and, from their own menus, a swimlane, a list or a card. The
stars are yours alone. They are listed in the header's dropdown, as tiles in
All Boards / Bookmarks, and on the full **Bookmarks** page (`/starred-items`).

The group reads, in order:

```
▾  7  ☆
```

the **caret** that opens the list, the **count** of what is in it, and the
**star** that says whether the thing you are looking at is among them — inside
one rounded outline, because the three are one control.

Administrators can also enable [personal website bookmarks](#personal-website-bookmarks).
You can search your saved pages even when website bookmarks are disabled.

## Read more

- [Bookmark (digital)](https://en.wikipedia.org/wiki/Bookmark_(digital)) on
  Wikipedia - the browser idea this follows: a saved address with a title.
- [The HTML `<title>` element](https://en.wikipedia.org/wiki/HTML_element#title)
  - what the browser tab, and so the bookmark's name, shows.
- In WeKan: [Home](../All-Boards/Home.md), [All Boards](../All-Boards/README.md),
  [All Boards URLs](../All-Boards/URLs.md), [the header](../Header-Bar/Header.md),
  and the Star entries of the [swimlane](../Swimlanes/Star.md),
  [list](../Lists/Star.md) and [card](../Cards/Watch-Star.md) menus.

## How to use it

**Star a board or a page**

1. Open the board or the page you want to keep.
2. Click the star at the end of the star group in the first header bar. It
   fills in, its title says **Remove this bookmark.**, and the count goes
   up by one.
3. Click it again to unstar.

**Open something you starred**

1. Click the caret (or the count) of the star group. The dropdown lists the
   starred boards, then **Bookmarks**, **Swimlanes**, **Lists** and **Cards**.
2. Click a row to go there, or **Manage bookmarks** for the full
   **Bookmarks** page. The same page is **Bookmarks** in the member menu.

**Manage the bookmark tiles**

1. Open **All Boards / Bookmarks**. Starred pages are tiles in the same grid as
   the starred boards.
2. Click a tile's own unstar button to remove a bookmark without going there.
3. Drag a bookmark tile past another to reorder it.

## Find a bookmark

Open the **Bookmarks** menu. Choose **Manage bookmarks** to open the full
page (`/starred-items`).
Search stays at the top as you scroll in either view. A short menu grows
to fit its bookmarks. When the menu would overflow, it fills the screen
and shows as many columns as fit. Scroll down for more bookmarks.

Type part of a name or
address in **Search** and press **Enter**, just as in Admin Panel → People.
For example, enter `kanban.example.org` to find bookmarks on that server.
The search ignores case and treats punctuation literally. It includes
bookmarks inside closed folders and bookmarks you have yet to scroll to.
Clear the field to return to the previous folder view.

## Personal website bookmarks

In **Admin Panel → Features**, select **Bookmarks – Custom URL, e.g. self-hosted
kanban**. This option is off by default. It applies to all members, and each
member manages their own links. Turning it off hides existing website links
and folders and blocks website changes and bookmark file transfers on the
server. Members can still star, search and open internal WeKan pages.
Turning it back on restores access to the saved folders and links.

### Save and open a site

1. Open **Bookmarks** using the caret next to the header star.
2. Below **Manage bookmarks**, enter a name such as **Team kanban**
   and an address such as `https://kanban.example.org/`. Choose **Save**.
   WeKan accepts HTTP and HTTPS addresses without embedded credentials.
3. Choose the link icon or the site name to open the website inside
   WeKan. Drag the title bar to move the popup, resize it at the edge,
   or choose **×** to close it.

You can keep several previews open. Select a title bar to bring that
window forward. Closing one leaves the others open. Signing out of
WeKan or disabling website bookmarks closes all previews.

A site on another origin can run JavaScript and submit its own sign-in
form. WeKan filters messages from the previews and their nested frames.
Links on the same origin as the main WeKan keep stricter storage and
form restrictions. Browsers can limit cookies in embedded sites. If a
site blocks embedding or sign-in fails, use the link above the preview
to open the site in a separate tab.

### Open videos, maps and shared documents

Save the normal sharing link as a website bookmark. WeKan recognizes
these link formats and loads the provider's embedded viewer.

| Service | Supported links |
| --- | --- |
| YouTube | Watch, Shorts, live, playlist, embed and `youtu.be` links |
| Vimeo, Dailymotion, TikTok | Individual videos, including `dai.ly` links |
| Twitch | Video recordings and clips |
| PeerTube | `/videos/watch/` followed by the full video UUID |
| Loom, TED, Internet Archive | Shared recordings, talks and item details |
| Google Docs, Sheets, Slides, Forms and Drive | Document edit and view links, published form links and file views |
| Figma, Canva | Designs, Figma boards and prototypes, Canva view links |
| CodePen, JSFiddle | Pens and fiddles |
| OpenStreetMap | Map links with `#map=zoom/latitude/longitude` and optional markers |
| Google Maps | Searches with `q` or `query` at the address `www.google.com/maps` |

YouTube uses `www.youtube-nocookie.com`. A time such as `?t=1m5s`
requests playback from 65 seconds when you press Play. Embedded
viewers can receive the origin of your WeKan server without its page
path or query. Sharing permissions and sign-in requirements still apply.

For other services, use the address from the provider's embed code.
Copy only the URL in the iframe's `src` attribute. If the site refuses
embedding, use the original link above the preview to open it in a tab.
The saved bookmark and exported HTML always keep the original address.

### Preview another WeKan server

Use distinct hostnames for each WeKan, for example `home.example.org`,
`team.example.org` and `projects.example.org`. Different ports on one
hostname share cookies, so signing in to one server can replace another
server's session when you reload a preview.

On each **embedded** server, allow the origin of the WeKan that opens
the previews. For a main WeKan at `https://home.example.org`, set

```sh
BROWSER_POLICY_ENABLED=true
TRUSTED_URL=https://home.example.org
```

Include the port if it is nonstandard. Restart the embedded server after
changing these settings. Its reverse proxy must also allow embedding.
With the policy enabled, a missing or incorrect trusted origin prevents
another origin from embedding the page.

### Organize bookmarks

Choose **Manage bookmarks**. Lines connect folders to their contents.
Click the folder icon to expand or collapse a branch. Click the star
to visit a WeKan page. Website bookmarks always show a link icon.
Click it to open the preview without first selecting the row.

Click a **name** to highlight one row. The drag handle appears beside its
name and the actions appear on the right. Selecting another row moves
the controls to it. On a selected WeKan page, the star changes to a
link icon to the left of the drag handle.
The Bookmarks popup stays free of editing controls.

- Use **+ Folder** for a top-level folder or the **+** on the selected
  folder to create a subfolder.
- Drag the selected row by its handle. This works the same regardless of
  the general drag handle setting. Drop at the top or bottom of a row
  to place it before or after that row. Drop on the middle of a folder
  to move it inside.
- Use the pencil to edit a name or address and choose **Save**. Keep
  internal page addresses relative, for example `/allboards`.
- Use the trash icon to remove a bookmark after confirmation. For a folder,
  choose whether to delete the folder and everything in it, delete only
  the folder and move its contents up one level, or cancel. Deleting a
  whole folder includes subfolders and links hidden from view.

### Delete all bookmarks

The bookmark buttons appear beside **Search**. Choose **Delete all** at
the right end of the row. Confirm
to remove all your starred pages, website links and folders, including
those outside the current search. This leaves your starred boards, cards,
lists and swimlanes intact. Export a copy first if you want to keep one.

### Exchange bookmarks with Firefox or Chrome

1. Export bookmarks as an HTML file from the browser.
2. In WeKan, open **Manage bookmarks → Import Bookmarks** and choose
   the file. Keep the page open until the import finishes. Duplicate URLs
   are skipped. If you already have bookmarks, each import creates a folder
   at the top named with the import date and time in UTC. Open it to find the
   new bookmarks and their subfolders. In an empty library, the imported
   tree starts directly at the top level. Folders with the same name under
   the same parent merge.
3. Choose **Export Bookmarks** to download `bookmarks.html`. Use the
   browser's HTML bookmark import command to open it. Export includes
   the whole bookmark tree, even when a search is active.

The site-wide import and export switches can disable either button.
WeKan processes the file in small batches. If interrupted, completed
batches remain saved and you can import the file again. The importer
keeps names, validated addresses, folder relationships and order.
It discards scripts, icons and other markup. Export builds fresh HTML
from those fields and streams it to the browser. Treat the download as
private because addresses can contain private paths and query parameters.

### Two kinds of starred thing

A **board** is starred by id. That is the star that has always existed, it is
shared with the board's other members' stars through the board's own counter,
and on a board page it is the star the group draws.

A logged-in reader can also star a **public board they do not belong to**. That
board appears in their Bookmarks overview and header menu after a reload. Only
the starred public board is added to their board list; other public boards stay
on the Public Boards page. If the owner makes it private, the old star does not
grant access or keep it in Bookmarks.

A **page** is starred as a **bookmark**: a *relative URL* and a *title*. It has
no id to star, and there is nothing on the page itself to hang a count from — a
bookmark belongs to the one person who made it.

Swimlanes, lists and cards are starred by id from their own menus (**Star** /
**Unstar**), each in its own profile array.

The group is one list either way, so the **count is all of them**. A count that
left the bookmarks out would say 2 above a dropdown showing five rows.

## How the numbers are calculated

- **The count** beside the caret is `starredCount()` in
  [models/users.js](https://github.com/wekan/wekan/blob/main/models/users.js): starred boards + starred pages +
  starred swimlanes + starred lists + starred cards. Each part counts only the
  entries that still resolve (an id whose board, swimlane, list or card is
  gone, or a page entry that does not survive a round trip, is not counted).
- **Internal page bookmarks** have no 50-page limit. The menu, Bookmarks
  and All Boards load rows as you scroll. The header includes website links
  when enabled. Folders do not count as links.
- **5 per kind** in the header dropdown for swimlanes, lists and cards, the
  most recently starred first (`DROPDOWN_ITEMS_PER_TYPE` in
  [client/components/main/header.js](https://github.com/wekan/wekan/blob/main/client/components/main/header.js));
  the Bookmarks page shows all.
- **Reordering** moves one entry to the position of the target entry
  (`moveStarredPage`): the moved entry is taken out, and put back in front of
  the target; with no target it goes to the end.

## How it works in WeKan

### What an internal page bookmark stores

**A relative URL.** What is stored has to survive the site moving to another
host, and an absolute URL pins a bookmark to the hostname it was made on. It is
also a safety rule: an absolute or protocol-relative URL is **refused**, not
cleaned up, because the stored value goes into an `href` the reader clicks.
`//host/path` is the one that matters — it leaves the site *and* starts with a
slash, so a naive `startsWith('/')` lets it through.

**The title from the browser tab.** That is what the dropdown lists, and a row
saying `/allboards/remaining` would make the reader parse a path to find out
where it goes. An empty title falls back to the URL, so a row is never blank.

The query string comes with the path. `/allboards/workspaces/engineering` and
the same page with a filter on are two different things to bookmark.

### The browser tab says where you are

```html
<title>Product name - All Boards / Remaining</title>
```

The tab used to say only the product name on every page that was not a board, so
ten open tabs of one WeKan were ten identical tabs, and a bookmark of any of them
— in WeKan or in the browser — was named after the whole app rather than after
the page.

The product name comes **first** because it is the constant: a row of tabs from
one WeKan lines up under one word, and the part that differs is where the eye is
already travelling. A page with nothing to say beyond its own name keeps just
the product name, which is what it had.

The path is the one the header bar already computes for the page title's
tooltip. Rather than work it out twice, the header **publishes** it into
`client/lib/headerPathVar.js` — a leaf module that imports nothing but
`ReactiveVar`, so it cannot be half of an import cycle — and `Utils.setCustomUI`
reads it. Having `Utils` import the header component instead once ran a module
before its own template was registered and threw.

A board page is unchanged: `Board title - Product name`.

### The tiles in All Boards / Bookmarks

Page bookmarks appear as **tiles in the same grid** as the boards you
have bookmarked.

A bookmark tile carries the **white border the template-container tile has**
(`border: 4px solid #fff`) — one signal for "this is not an ordinary board",
rather than a second border that means the same thing in a different way — and
the **theme's own colour** behind it, `var(--theme-accent)`, so it belongs to
this WeKan instead of being a grey box in a coloured page. There is a fallback
colour for the themes that predate the variable.

It shows the **title and the URL**, the way a bookmark bar does: the title says
where it goes, the address says what it is, and two pages of one section can have
titles that differ by a word.

Each tile has its own **unstar** button. The star in the header bar stars the
page you are *on*, so a bookmark for somewhere else would otherwise have no way
off the list except going there to un-star it — a trip for nothing.

### Reordering

Drag a bookmark tile past another to change its place in Bookmarks.
`moveStarredPage()` identifies both pages by URL. Internal tiles follow
the order of the internal pages in the bookmark tree.

The drag carries its own type, `application/x-wekan-bookmark`, so a bookmark and
a board cannot be dropped on each other — a board dropped between two bookmarks
has no meaning to give it. As with the [Home](../All-Boards/Home.md) drag, the type is read
from `dataTransfer.types` rather than with `getData()`, because a target has to
decide whether to accept a drop in `dragover`, where the data store is still in
protected mode.

### Storage and limits

The profile keeps counts and a revision in `profile.bookmarkLibrary`.
Each bookmark or folder has its own `userBookmarks` record with its owner's
ID, name, parent and position. Links also store a URL. An indexed ordering
key lets WeKan retrieve internal pages in tree order separately. Older
profile arrays migrate on first use. Erasing the account removes the records.

The server returns only the requested window of results. An open view keeps
one slice and replaces it on scroll. Folders can be nested 24 levels deep.
Names are limited to 120 characters and addresses to 2,048 characters.

### Swimlanes, lists and cards

`toggleSwimlaneStar`, `toggleListStar` and `toggleCardStar`
([server/models/users.js](https://github.com/wekan/wekan/blob/main/server/models/users.js)) add or remove an id
in `profile.starredSwimlanes`, `profile.starredLists` or `profile.starredCards`.
One function, `starredItemsByType()` in
[client/components/main/header.js](https://github.com/wekan/wekan/blob/main/client/components/main/header.js),
resolves them for both the dropdown and the Bookmarks page
([client/components/main/starredItems.jade](https://github.com/wekan/wekan/blob/main/client/components/main/starredItems.jade)).

### Related files

| File Path | File Type | Description |
| --- | --- | --- |
| `models/lib/starredPages.js` | `.js` module, pure | Internal address validation and browser tab titles. No Meteor, so it runs the same on both sides. |
| `server/bookmarks.js` | Server | Profile migration, permissions, search and download tickets. |
| `server/lib/bookmarkStore.js` | Database | Paged reads, edits and folder order. |
| `models/lib/bookmarkHtml.js` | Import | Streaming HTML tokenizer and field selection. |
| `server/lib/bookmarkFiles.js` | Export | Streaming HTML generation. |
| `models/users.js` | `.js` collection | `starredPages()`, `hasStarredPage()`, `starredCount()`, and the profile schema. |
| `server/models/users.js` | `.js` methods | `toggleStarredPage` and `moveStarredPage`, and the swimlane, list and card star toggles. |
| `client/components/main/header.js` | `.js` client | The group's count, whether this page is starrable, the click that stars it, publishing the path, and `starredItemsByType()`. |
| `client/components/main/header.jade` | `.jade` template | The caret / count / star group, and the dropdown's sections. |
| `client/components/main/starredItems.jade` | `.jade` template | The full Bookmarks page, `/starred-items`. |
| `client/lib/headerPathVar.js` | `.js` client, leaf | The path the header computes, for whoever else needs it. |
| `client/lib/utils.js` | `.js` client | The browser tab's title. |
| `client/components/boards/boardsList.js` | `.js` client | The bookmark tiles, unstarring one, and the reorder drag. |
| `client/components/boards/boardsList.css` | `.css` | The tile: the border, the theme colour, the URL line. |
| `tests/starredPages.test.cjs` | `.cjs` Node test | The rules, the refusals, the tile, the reorder and what the server checks. |
| `tests/starredItems.test.cjs` | `.cjs` Node test | The swimlane, list and card stars and the Bookmarks page. |

### Related

- [Home](../All-Boards/Home.md) — the other mark on a board, and the other drag with a type of its own
- [All Boards](../All-Boards/README.md) — the page the tiles are on
- [All Boards URLs](../All-Boards/URLs.md) — the addresses that made bookmarking possible
- [The header](../Header-Bar/Header.md) — the bar the group sits in

## Commits

 - [Show private starred boards in the header Favorites popup](https://github.com/wekan/wekan/commit/bcf2305448429fdfab5baff29ac24744b12846e7)
 - [Keep public board favorites across reloads](https://github.com/wekan/wekan/commit/a0c14a4c7f6ca19d4ed97d1f5a3bf660dbf11d3d)
 - [Star swimlanes, lists and cards, a Starred page and a header bookmarks section for them](https://github.com/wekan/wekan/commit/c5740e8046e23bf26a31c2b97c563498007dec0e)
 - [Remove the starred header group's border](https://github.com/wekan/wekan/commit/0bf5b7bdae4f90a450fa54e6256b377450b5abcd)
 - [Drag boards from Remaining to Starred](https://github.com/wekan/wekan/commit/3edc723f2d702e4832093aa249297308f1cb9e36)
 - [Starred: bookmarks to any page, not only boards](https://github.com/wekan/wekan/commit/1f2044219a0625a4d8d2de752dd4da2b4c5e5078)
 - [The starred boards popup gets a title and a close button](https://github.com/wekan/wekan/commit/1a4e87c19fe63d6444a65cbd52ddecc81b24ad0f)
 - [One star group in the header bar](https://github.com/wekan/wekan/commit/f62258b5cbcd58c1366ae8e67929e56724385ec9)
