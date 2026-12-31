# Hacker News

## What it is

Read a news listing into a single list of cards in page order. Open a card
to read its discussion. Each reply appears under the comment it answers.

## Read more

- [Hacker News](https://news.ycombinator.com/)
- [Request spacing](https://news.ycombinator.com/robots.txt)
- [Import and export formats](../Format-Coverage.md)

## How to use it

### How to import

1. Open **Import board** and choose **Hacker News** under websites.
2. Select **URL** for a public listing or discussion. For example, use
   `https://news.ycombinator.com/` to import the front page.
3. Leave **Comments** selected to fetch discussions. WeKan waits at least
   30 seconds between requests. A whole front page can take 15 minutes.
4. Choose **Import**. You can pause or cancel while the import runs.

If a request fails, check the message, open the page in a browser and save
it as HTML. Choose **File**, select the saved page and import it. File
imports work offline. To include comments, save the discussion page.
A saved front page typically contains just the links to discussions.

### How to import many boards at once

Import one listing or discussion at a time. Set the same workspace name
to keep the boards together.

### How to export

Use WeKan JSON to save the board and its comments.

### How to export all boards at once

Use the all-boards export in WeKan. There is no publishing to Hacker News.

### REST API

The signed-in import form handles the HTML upload and progress controls.

## How the numbers are calculated

One card per distinct story, in first appearance order. The reader accepts
up to 100 stories, 100 additional requests, 32 MiB per page and 128 MiB
of processed comments per import.

## How it works in WeKan

### Format details

The server reads HTML in chunks and temporarily stores discussion rows on
disk. It follows discussion pagination for the same story. It does not
follow the next page of a listing or download external articles.

### What is kept

Story and discussion links, available post text, basic Markdown, comment
authors as text links, timestamps, order and reply relationships.

### What is not kept

Votes, user accounts and page styling stay on Hacker News.

### How it is built and tested

See server/lib/hackerNewsImport.js, tests/hackerNews.test.cjs and
tests/playwright/specs/hacker-news.e2e.js.

## Commits

 - [Stream listings and discussions](https://github.com/wekan/wekan/commit/31a35a00870b7fefa9ad839fca1e628c70bffd61)
