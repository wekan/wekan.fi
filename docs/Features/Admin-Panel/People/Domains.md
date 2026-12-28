# Admin Panel / People / Domains

## What it is

Domains lists every email domain used by accounts on this WeKan, with how many users each has. It is a quick way to see which organizations are on the instance and to spot an unexpected domain without reading the whole user list.

**Site administrators only.** `/admin/people/domains`

[Table page](../../Table.md) · **The pane is read-only.**

## Read more

- [Domain name](https://en.wikipedia.org/wiki/Domain_name) and
  [Email address](https://en.wikipedia.org/wiki/Email_address) on Wikipedia -
  the domain is the part of an address after the `@`.
- Related, but different: the invite-domain field in [E-mail](E-mail.md), and
  per-organization automatic membership by domain (Organizations / *auto add
  users with domain name*, see [Organizations](Organizations.md)).

## How to use it

1. Sign in as a site administrator.
2. Open **Admin Panel**, **People**, then **Domains** in the left menu
   (`/admin/people/domains`). It sits beside **E-mail** and **Notifications**.

Read the table, one row per domain with its user count. Type part of a domain in the search box and press Enter to find it, and move between pages with the previous and next buttons. Nothing is stored; the table is counted fresh each time it is shown.

`page X / N`

## How the numbers are calculated

From `getDomainsWithUserCountsPage` in
[server/models/users.js](https://github.com/wekan/wekan/blob/main/server/models/users.js) and
[models/lib/domainTablePage.js](https://github.com/wekan/wekan/blob/main/models/lib/domainTablePage.js):

- **A user's domain**: the text after the LAST `@` of the user's FIRST e-mail
  address, trimmed and lower-cased. A user without an address, or without an
  `@` in it, is not counted. Other addresses of the same user are not counted.
- **Count per domain**: the number of users whose first address has that
  domain. Every user is counted, active or not.
- **Search**: a case-insensitive substring match on the domain.
- **Order**: by domain, ascending, compared case-insensitively and with
  numbers in natural order (`a2` before `a10`). Clicking a column header does
  not sort.
- **Rows per page**: 10 (`PER_PAGE_DEFAULT`, the same number as every other
  table page); the server accepts at most 200.
- **Total**: the number of domains that match the search; **pages** is the
  total divided by the rows per page, rounded up, at least 1. A page number
  past the end is moved to the last page, so a stale page is never empty.

## How it works in WeKan

- The pane is the `domainGeneral` template in
  [peopleBody.jade](https://github.com/wekan/wekan/blob/main/client/components/settings/peopleBody.jade),
  drawn by the shared table page; its data comes from the
  `getDomainsWithUserCountsPage` method, called from
  [peopleBody.js](https://github.com/wekan/wekan/blob/main/client/components/settings/peopleBody.js).
- The method is for site administrators only (`isAdmin`); anybody else gets
  `not-authorized`. It reads the `emails` of every user, groups them by
  domain and hands the rows to `paginateDomains`, a pure function that
  filters, sorts and returns one page plus the total.
- Nothing is stored: the table is computed on every request.
- Pinned by [tests/domainTablePage.test.cjs](https://github.com/wekan/wekan/blob/main/tests/domainTablePage.test.cjs)
  and [tests/tablePage.test.cjs](https://github.com/wekan/wekan/blob/main/tests/tablePage.test.cjs), which
  keeps the 10 rows per page the same as the shared table page.

## Commits

 - [Paginate the admin lists honestly: one page of ten](https://github.com/wekan/wekan/commit/c1add5bc5e5537e3cc8f96076164ebdf4328b0e8)
 - [Render the Domains pane through the shared table page](https://github.com/wekan/wekan/commit/4eab5ffe9f41433ae3ad268eb22395673a1407d4)
 - [Remove clickable column-header sorting from the Domains table](https://github.com/wekan/wekan/commit/6d3c550d8d462fa92984fd6dee644642706569b1)
 - [Server-side pagination and search for the Domains table](https://github.com/wekan/wekan/commit/b2da9ac8d47e7986198ba4be34c5fdccce45526e)
 - [REST API for the Domains list](https://github.com/wekan/wekan/commit/dbaa27dd67d88e87db9cdac286029bd208bbc008)
 - [Add the Domains pane: e-mail domains with a user count each](https://github.com/wekan/wekan/commit/8849b015dd3debdca4445fbf097e289c5be08128)
