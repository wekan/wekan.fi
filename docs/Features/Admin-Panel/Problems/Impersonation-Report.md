# Admin Panel / Problems / Impersonation Report

## What it is

The audit trail of administrators acting as other users. Impersonation lets an administrator see WeKan the way one user sees it, for example to export a private board, and this report keeps that power visible afterwards.

**Site administrators only.** `/admin/problems/impersonation`

The publication and count method check `isAdmin`.

## Read more

- [Audit trail](https://en.wikipedia.org/wiki/Audit_trail) - a record of who
  did what, and when.
- WeKan: [People](../People/README.md) - where impersonation starts;
  [table page](../../Table.md); [REST API](../../../API/REST-API.md).

## How to use it

A row is written when an administrator chooses Impersonate user in Admin Panel / People, creates a login token for another user through the REST API, or exports a board, card or attachment while impersonating. Each row shows the date, the administrator, the impersonated user, the board and the reason, newest first. Click a name to open that user, and search with Enter. Nothing here changes or deletes a row.

**Export CSV** downloads event timestamps, account and resource IDs,
and reason codes across all pages. Emergency access notes stay in the
on-screen report.

**Impersonate a user (what makes a row)**

1. Open **Admin Panel → People**.
2. On the user's row press `⋯` and choose **Impersonate user**.

**Read the report**

1. Open **Admin Panel → Problems → Impersonation Report**.
2. Read the table, newest first, 10 rows a page; use the previous/next page
   buttons for older rows.
3. Click an Admin or Impersonated user name for the **Edit user** popup.
4. Type in the search box and press Enter to search.

Nothing in this pane deletes or changes a row.

## How the numbers are calculated

- **Rows per page:** 10 (`TABLE_PAGE_ROWS_PER_PAGE` in
  [models/lib/tablePage.js](https://github.com/wekan/wekan/blob/main/models/lib/tablePage.js)). The page is
  fetched from the server with `limit` = 10 and `skip` = (page - 1) × 10,
  sorted by `createdAt` descending.
- **Total:** `getImpersonationReportCount(searchTerm)` counts every row that
  matches the search, and the page count is that total divided by 10, rounded
  up, and at least 1 (`pageInfo` in the same file). A page that no longer
  exists resolves to the last real page.
- **REST token reasons** are kept up to 500 characters
  (`reason.slice(0, 500)` in
  [server/models/users.js](https://github.com/wekan/wekan/blob/main/server/models/users.js)).

## How it works in WeKan

The rows are the `impersonatedUsers` collection
([models/impersonatedUsers.js](https://github.com/wekan/wekan/blob/main/models/impersonatedUsers.js)). A row
is written when:

| Reason | Written when |
| --- | --- |
| `clickedImpersonate` | an administrator impersonates a user from Admin Panel / People (the `impersonate` method) |
| `emergency: <note>` | an administrator ticked **Emergency access** before Impersonate in Admin Panel / People; the note says why, and every other administrator got an e-mail at that moment (`models/lib/emergencyAccess.js`) |
| `restCreateToken: <reason>` | an administrator creates a login token for another user through the REST API; the reason is required and kept, up to 500 characters |
| `exportJSON`, `exportJSONattachment`, `exportExcel`, `exportExcelCard`, `exportCardPDF`, or the export type | a board, card or attachment is exported while impersonating, with the board it was exported from |

The export rows are written by [models/export.js](https://github.com/wekan/wekan/blob/main/models/export.js),
[models/exportExcel.js](https://github.com/wekan/wekan/blob/main/models/exportExcel.js),
[models/exportExcelCard.js](https://github.com/wekan/wekan/blob/main/models/exportExcelCard.js) and
[models/exportPDF.js](https://github.com/wekan/wekan/blob/main/models/exportPDF.js); the other two by
[server/models/users.js](https://github.com/wekan/wekan/blob/main/server/models/users.js).

The table is the shared [table page](../../Table.md), fetched one page
at a time from the server
([server/publications/impersonationReport.js](https://github.com/wekan/wekan/blob/main/server/publications/impersonationReport.js):
the `impersonationReport` publication and the `getImpersonationReportCount`
method). The publication publishes the page by hand (fetch, `added`, `ready`)
rather than returning a live limited cursor, which would hang on FerretDB. It
also publishes the referenced admin and user documents, never the current
user, so the names can be shown and clicked:

| Column | Holds |
| --- | --- |
| Date | when it happened |
| Admin | the administrator; click the name for the Edit user popup |
| Impersonated user | the user acted as, when there was one; click for Edit user |
| Board | the board id, for exports |
| Reason | one of the reasons above |

The search box applies when Enter is pressed
([client/components/settings/adminProblems.js](https://github.com/wekan/wekan/blob/main/client/components/settings/adminProblems.js)).
It matches, case-insensitively and literally (regex characters escaped), the
admin, user, board and attachment ids and the reason
([models/lib/impersonationReportQuery.js](https://github.com/wekan/wekan/blob/main/models/lib/impersonationReportQuery.js)) -
ids, not user names.

Tests: [server/lib/tests/impersonationReportQuery.tests.js](https://github.com/wekan/wekan/blob/main/server/lib/tests/impersonationReportQuery.tests.js),
[tests/adminPageRows.test.cjs](https://github.com/wekan/wekan/blob/main/tests/adminPageRows.test.cjs) and the
browser tests
[tests/playwright/specs/38-impersonation.e2e.js](https://github.com/wekan/wekan/blob/main/tests/playwright/specs/38-impersonation.e2e.js)
and [tests/playwright/specs/admin-impersonation-avatar.e2e.js](https://github.com/wekan/wekan/blob/main/tests/playwright/specs/admin-impersonation-avatar.e2e.js).

## Commits

- [Impersonation status stays private behind the REST API gate](https://github.com/wekan/wekan/commit/bb4c892254764d787a85d7b1a46e2e1f6683ec7a)
 - [Initials for impersonated users that no longer exist](https://github.com/wekan/wekan/commit/ba4637e5587429c42278d5b9ac90500cab07b234)
 - [The admin lists show one page of ten, index-backed](https://github.com/wekan/wekan/commit/c1add5bc5e5537e3cc8f96076164ebdf4328b0e8)
 - [The report is published by hand so it loads on FerretDB](https://github.com/wekan/wekan/commit/dded8ed47695092a698ab3e34a8abc5c6f567607)
 - [Positive and negative tests for the report](https://github.com/wekan/wekan/commit/339729fd9599ec93b5f1a4a4c3b81bc8f0ab74ad)
 - [The paginated Impersonation report](https://github.com/wekan/wekan/commit/a13ce5ef092d69c6cc83a061a2437ae6dcb6b11d)
 - [Exports while impersonating are logged into impersonatedUsers](https://github.com/wekan/wekan/commit/3908cd5413b775d1ee549f0a95304cf9998d3855)
