# [WeKan website](https://wekan.fi)

Edit the homepage in `index.md` and the main menu pages in each section's
`index.md`. Each has a YAML title. The shared Bootstrap header and footer
live in `_layouts/default.html`. The conversion uses Jekyll's GFM Markdown
converter and Liquid layout engine. Complex HTML such as payment forms,
feature tables and Bootstrap cards can use Kramdown's `{::nomarkdown}`
blocks. The API archive, Hall of Fame, public code assessment, blog redirect
and maintenance page retain their standalone HTML.

## Documentation

Edit the English guides directly in this repository under `docs/`. The
[documentation home](https://wekan.fi/docs/) combines `docs/index.md` and
`docs/README.md`. WeKan release automation updates the Windows offline
guide here alongside the installation page. Keep downloads and the
overview at the top level of `docs/`.

Each README becomes its directory's index. Each guide gets a directory
with its own index.html, so `docs/Features/Cards/Subtasks.md` becomes
`/docs/Features/Cards/Subtasks/`. A sibling folder's README in this case
goes under `files/`. Missing directory indexes, breadcrumbs and page
contents are generated from the tree. The **Features by menu** link opens
WeKan's own menu guide. Relative links are resolved before publishing.
Scripts and configuration link to their source on GitHub.

## Search

Choose **Search** after Blog in the header. Search matches literal text in
both the English source and the translation selected by your browser.
It uses the same dictionary and page-specific wording as the website.
Code, the API archive and untranslated text remain searchable in English. Results link to the original pages and highlight matches.
Search runs in a browser worker. The query stays in the browser.

Every Pages build regenerates `_site/search/pages.sqlite.gz` from all
rendered HTML files, including cached pages. The build runs on every
branch push and publishes the index with the site on a successful main
deployment. Deleted URLs drop out automatically. The generated database
stays out of Git.

The first query after opening Search revalidates the compressed database.
The worker opens it read-only with the locally hosted SQLite WASM runtime.
Closing Search terminates the worker and releases the database. Serve the
site over HTTP for local testing so module workers and fetch can run.

## Browser translations

Choose a language from the website header to override browser detection.
The menu lists languages by their native names. The choice is stored in
this browser for wekan.fi and applies to search and subsequent visits.
Choose Automatic to remove it. This does not change a WeKan account.
With browser storage disabled, the selection applies to the current
page via its `lang` query parameter.

Every published page starts in English. When there is no saved choice,
the main site, documentation and standalone reports check the browser's
preferred languages in order. The script tries a regional or script tag
before the base language and stops at English. It requests one local dictionary for a
supported non-English preference. Missing entries and failed requests leave
the original text in place. Code, link destinations and form values stay
unchanged. The versioned Redoc archive and blog redirect are independent.

When the selected locale has WeKan's RTL flag, the browser sets the document
direction to right-to-left after loading its dictionary. The navigation,
columns, lists and tables follow that direction. Code remains left-to-right.

This repository owns every `wekan-fi-*` entry in `i18n/data/` and all of
`i18n/docs/`. WeKan Release All refreshes only the application labels and
`i18n/locales.json`. To refresh them locally, run
`bundle exec ruby releases/sync-i18n.rb` with the WeKan checkout path.

After building changed pages, run
`bundle exec ruby releases/sync-i18n.rb --add-english` here. It adds
missing English text to this site's `i18n/data/en.i18n.json`. Translate
new `wekan-fi-text-*` keys in the corresponding language files. Add only
translated entries for this prose, since missing values already display
the original English. See [guide terminology](releases/website-terminology.md)
for page-specific translations. Rebuild to refresh the browser dictionaries.

To fill missing language names in the translation audit, run
`node releases/audit-language-names.mjs Europe` from the website root.
Use `Americas`, `Asia` or `Other` for the other groups. This reads the
[Unicode language names](docs/Features/Translations/Unicode-LICENSE.txt)
bundled with Node and keeps the original native names alongside them.
Review the resulting catalog changes before committing. Existing translations
are preserved. Missing language data requires manual translation.

Run `node releases/translation-coverage.mjs Europe` to check a region,
or `node releases/translation-coverage.mjs fi /docs/ 20` to list the
20 untranslated fragments covering the most words in Finnish guides.
With no arguments it checks Europe, the Americas, Asia and the remaining
catalogs in order. Counts refer to replaced source words in indexed page
bodies, excluding code, navigation and untranslated archives. Identical
spellings and proper names can lower the count.

## Build and test

With Python 3, Ruby 4.0, Bundler and Node.js 22 or newer installed, run from the website root

```sh
bundle install
npm ci --ignore-scripts
bundle exec ruby releases/build-pages.rb
bundle exec ruby tests/pages.rb
bundle exec ruby tests/pages-incremental.rb
node --test tests/website-i18n.test.cjs tests/websiteEnglishStrings.test.cjs
node tests/search-languages.mjs
node tests/terms-menu.test.cjs
node tests/brand-spelling.test.cjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory _site
```

Open <http://127.0.0.1:8000/docs/>. The builder replaces `_site/` each run.
Each branch push builds and checks the website at the pushed tip. Only
`main` publishes to GitHub Pages. Consecutive main builds share a queue.

GitHub Actions restores `.pages-cache/` across commits and uploads only
`_site/` to Pages. The cache stores Markdown conversions and finished pages
separately. A source change invalidates its conversion. Changes to the
renderer, locked dependencies or Markdown settings invalidate all conversions.
Layout changes reuse the converted Markdown. Rechecking links and indexes
allows a move to update referring pages without converting their Markdown
again. A cold or evicted cache triggers a full build.
