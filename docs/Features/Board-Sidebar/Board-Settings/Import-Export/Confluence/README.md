# Confluence Cloud

## What it is

Import the current pages of a Confluence Cloud space as cards, keep their
titles and descriptions up to date with List Sync, or publish selected
cards as new Confluence pages.

## Read more

- [Atlassian Cloud sign-in with an API token](https://developer.atlassian.com/cloud/confluence/basic-auth-for-rest-apis/)
- [Confluence spaces](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-space/)
- [Confluence pages](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-page/)
- [All formats](../Format-Coverage.md)

## How to use it

### How to import

**Whiteboard** — In **File**, choose a Confluence Whiteboard PDF with
one embedded JPEG. Open the imported card and choose **Open as whiteboard**.
Move a detected note or drag across another area to select it. You can
replace its text or draw over the page. The source picture contains no
editable text. The original image remains available for restoration.
The file limit is 32 MiB, the image limit is 40 megapixels and the longest
side is reduced to at most 4,000 pixels.

**Database cards** — Choose **API**, paste the database link ending in
`/database/65914` (use your own ID) and list the available imports. Select
the database. Each entry becomes one card. The experimental
[database API](https://developer.atlassian.com/cloud/confluence/databases-api-getting-started/)
returns entries across the database regardless of the visible view's filters.
Sync can update card titles and descriptions.

For a filtered view or if the API is unavailable, use **••• → Export**
in Confluence. Choose **CSV** or **HTML**, optionally select **Export with
current view**, then choose **File** in WeKan. Names become titles. When
a name is empty or shown as “Unlicensed user”, the email or row ID is
used. Other columns appear in the description. HTML image links may carry
private access tokens and are skipped. Database PDFs are for reading only.

**Space pages**

1. Open **All Boards → Add Board → Import → Import board**.
2. Under **Atlassian**, choose **Confluence**, then **API**.
3. Paste your HTTPS site, space or page link on an atlassian.net site.
   Enter your Atlassian email and an API token for that site.
4. List the available spaces. Select one space and fetch it. A page URL
   identifies the site. Your selection determines which space to import.
5. Review the data and import. The **Hierarchy** view shows nested pages.

To use the same credentials when setting up List Sync, select the optional
24-hour save checkbox before fetching. It starts unchecked. Editing the
preview detaches it from the API source. With **File**, open or paste a
saved JSON response in the format described below.

**List Sync** runs from Confluence to WeKan. Open it on the imported list
to use the suggested site and space. To connect a different list, choose
Confluence and provide the site, email, token and numeric space ID. Use
the lookup button to find spaces. Select title and description as needed
and save. A saved Sync connection has its own credential. The 24-hour
limit applies to the temporary import sign-in.

### How to import many boards at once

Enter a workspace name, select multiple spaces and use the batch import
button. Each space becomes a board. The default batch workspace is
**Confluence**. For a completed API import, importing the same space again
as its original importer and board administrator adds missing pages and
preserves local card edits. Use Sync to apply later text changes.

### How to export

Open **Export** for the board, swimlane, list or card. Choose
**Confluence API**, enter the site, email and API token, search for
spaces and select the destination. Check the destination permissions
before publishing. Export creates one new page per selected active card.
Select **Description** for body text and **Subtasks** to nest pages
when the parent is also selected. Titles must be unique. Existing pages
are never updated. After a partial result, check the destination before
retrying so you only send missing pages.

### How to export all boards at once

Direct publishing works one selection at a time. Choose a destination
space for each board.

### REST API

Send a saved pages response as JSON to WeKan with an authenticated
`POST /api/boards/import/confluence`. For workspace placement, wrap
the response in `board` and add a sibling `workspaceName`. Direct
publishing uses the signed-in WeKan export form.

## How the numbers are calculated

One visible current page becomes one card. The client requests 25 items
at a time and stops on repeated cursors, duplicate IDs, more than 10,000
items or more than 32 MiB of result data. WeKan's shared transfer limits
also apply. Direct export accepts 1 to 100 cards per operation.

## How it works in WeKan

### Format details

The Cloud client uses REST v2 under `/wiki/api/v2`. It reads `/spaces`,
`/spaces/{id}` and `/spaces/{id}/pages?status=current&body-format=storage`.
The file reader accepts the last response's `results` array inside its
JSON object. Each page needs a string ID, space ID, title and
`body.storage.value`. A saved file contains only the supplied results.
The API follows pagination for you. Export uses `POST /pages`.

### What is kept

Page IDs identify cards within a site and space. The importer keeps
titles, readable body text and parent links between included pages.
Sync leaves a card in place if its page is no longer visible.

### What is not kept

Page history, comments, attachments, permissions, macro behavior and
rich formatting are outside this transfer. List Sync covers text only.
Data Center and native XML backup archives are unsupported.

### How it is built and tested

The API client in `models/lib/apiImport/confluence.js` uses WeKan's
guarded HTTP request. The parser lives in `models/lib/confluenceApiFormat.js`.
Tests in `tests/confluenceApiImport.test.cjs` and the API import browser
suite cover pagination, hierarchy, repeat imports, Sync and export.

## Commits

 - [Import Confluence Whiteboard PDFs](https://github.com/wekan/wekan/commit/65e0adb515d89367397a75e967b15888a0d7ad69)

 - [Read database fields and entries](https://github.com/wekan/wekan/commit/bca918af2807a54f057c5dd1495de849ac67155f)
 - [Read database CSV and HTML](https://github.com/wekan/wekan/commit/4a5a7f28f7f9d9177e0b09e9b3505b5b48cd4594)

 - [Import, sync and export Confluence Cloud pages](https://github.com/wekan/wekan/commit/664c102a8a365de00b7743fa9b4a67eba2808f1f)
