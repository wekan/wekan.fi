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

## Build and test

With Ruby 4.0, Bundler and Node.js installed, run from the website root

```sh
bundle install
bundle exec ruby releases/build-pages.rb
bundle exec ruby tests/pages.rb
bundle exec ruby tests/pages-incremental.rb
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
