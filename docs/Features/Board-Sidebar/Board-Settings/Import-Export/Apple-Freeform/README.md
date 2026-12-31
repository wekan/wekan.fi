# Apple Freeform

## What it is

Import a Freeform board exported as a single-page PDF. WeKan creates a card
that opens in the shared whiteboard editor.

## Read more

- [Whiteboard](../../../../Cards/Whiteboard.md)
- [Confluence Whiteboard](../Confluence/README.md)
- [All import and export formats](../Format-Coverage.md)

## How to use it

### How to import

1. Export a board from Freeform as a single-page PDF.
2. In WeKan, open **Import board → Apple Freeform**. Choose the PDF.
3. Choose **Import**, open the new card and click **Open as whiteboard**.
4. In **Edit**, drag an outlined area to move it. Select a label, edit its
   text and click **Save**. Drag across an unmarked area to select it.
   **Restore** returns a selection to its original state.
5. Choose **Drawing** to draw over the board. Zoom in with **+** and
   scroll to inspect details. **Save picture** adds a PNG to the card.

### How to import many boards at once

Choose one PDF per board under **Import many boards**. Enter a workspace
name to keep them together.

### How to export

Save a PNG for sharing or export the WeKan board as JSON to keep edits.

### How to export all boards at once

Use WeKan's all-boards export. Native Freeform export is unavailable.

### REST API

Use the signed-in file upload form for PDFs.

## How the numbers are calculated

One PDF becomes one board with one card. The file limit is 32 MiB before
any smaller limit set by the administrator. The longest rendered side is
at most 3,200 pixels. Up to 200 regions are detected automatically.

## How it works in WeKan

### Format details

A separate local PDF.js process renders the page and finds text positions.
WeKan groups nearby marks and matches text to the detected regions.

### What is kept

The page appearance, movable image regions and editable labels where the
PDF includes text. Each edit is saved on the card. Other users who have
the board open can see the changes.

### What is not kept

A PDF does not preserve Freeform collaboration history, object identities,
editable vector paths or spreadsheet semantics. Connected or overlapping
objects can be grouped together. Text embedded in an image remains pixels.
The original page is retained for restoration, so covering or deleting an
area is unsuitable for redacting private information.

### How it is built and tested

See server/lib/appleFreeform.js, models/lib/whiteboardSheet.js,
tests/whiteboardSheet.test.cjs and tests/playwright/specs/apple-freeform.e2e.js.

## Commits

 - [Import Apple Freeform PDF boards](https://github.com/wekan/wekan/commit/f10825aa3ef4aa0d3e64d8325a34967ec358732f)
