# [WeKan website](https://wekan.fi)

Edit the homepage in `index.md` and the main menu pages in each section's
`index.md`. Each has a YAML title. The shared Bootstrap header and footer
live in `_layouts/default.html`. The conversion uses Jekyll's GFM Markdown
converter and Liquid layout engine. Complex HTML such as payment forms,
feature tables and Bootstrap cards can use Kramdown's `{::nomarkdown}`
blocks. The API archive, Hall of Fame, public code assessment, blog redirect
and maintenance page retain their standalone HTML.

## Documentation

The documentation at [/docs/](https://wekan.fi/docs/) combines the website's
`docs/index.md` overview with the English WeKan documentation snapshot.
Update the guides in the WeKan repository first. From this checkout run
`python3 releases/sync-docs.py /path/to/wekan` and review the diff. The path
defaults to the enclosing WeKan checkout under the usual companion layout.
The sync replaces Markdown and media in the mirrored subdirectories and
removes obsolete copies. Keep website downloads and the overview at the
top level of `docs/`.

Each README becomes its directory's index. Each guide gets a directory
with its own index.html, so `docs/Features/Cards/Subtasks.md` becomes
`/docs/Features/Cards/Subtasks/`. A sibling folder's README in this case
goes under `files/`. Missing directory indexes, breadcrumbs and page
contents are generated from the tree. The **Features by menu** link opens
WeKan's own menu guide. Relative links are resolved before publishing.
Files outside the snapshot link back to the WeKan repository.

## Browser translations

Every published page starts in English. On the main site, in the docs and
on standalone reports, the deferred script checks the browser's preferred
languages in order. It tries a regional or script tag before the base
language and stops at English. It requests one local dictionary for a
supported non-English preference. Missing entries and failed requests leave
the original text in place. Code, link destinations and form values stay
unchanged. The versioned Redoc archive and blog redirect are independent.

Keep the full WeKan catalogs under `i18n/data/`. After editing the website,
build it and run `bundle exec ruby releases/sync-i18n.rb --add-english`
from this directory. This appends new website strings and documentation
menu labels to the enclosing WeKan checkout's `imports/i18n/data/en.i18n.json`.
Review those additions in WeKan. Imported articles and advisories can reuse
existing translations without copying their full text into the app catalog.

To refresh just the snapshot and language metadata, run
`bundle exec ruby releases/sync-i18n.rb`. Either command accepts a path to
the WeKan checkout. Review any new URL examples in the catalogs against
the website's path-specific release audit. Rebuild to refresh the compact
dictionaries. Only these dictionaries and the script go into `_site/i18n/`.

## Build and test

With Ruby 4.0, Bundler and Node.js installed, run from the website root

```sh
bundle install
bundle exec ruby releases/build-pages.rb
bundle exec ruby tests/pages.rb
bundle exec ruby tests/pages-incremental.rb
node --test tests/website-i18n.test.cjs
node tests/terms-menu.test.cjs
node tests/brand-spelling.test.cjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory _site
```

Open <http://127.0.0.1:8000/docs/>. The builder replaces `_site/` each run.
GitHub Actions restores `.pages-cache/` across commits and uploads only
`_site/` to Pages. The cache stores Markdown conversions and finished pages
separately. A source change invalidates its conversion. Changes to the
renderer, locked dependencies or Markdown settings invalidate all conversions.
Layout changes reuse the converted Markdown. Rechecking links and indexes
allows a move to update referring pages without converting their Markdown
again. A cold or evicted cache triggers a full build.
