# Translating wekan.fi documentation

Maintain website translations in this repository. WeKan supplies only
the application labels shared with the website. Use `i18n/data/en.i18n.json`
for English sources and `i18n/docs/<locale>.json` for guide translations
and context-specific meanings. Each entry maps one
complete English text node to plain text. Collapse whitespace and keep links
as separate nodes. Use the rendered page URL including its trailing slash
for a local translation, or `*` for all guides. For example, “Press” on
`/docs/` links to press coverage. Elsewhere it can be a keyboard instruction.

Use `@archive-inputs` for the shared command-line file instructions in the
import guides listed in `js/translate-text.mjs`. Check the text on both sides
of the inline `.zip` before adding another guide to this group.

Use `@source-file` for fragments such as “in” immediately before JavaScript
file paths in the guides. The page and search worker both check the following
text to distinguish file references from ordinary sentences.

Use `@board-exports` for fragments surrounding inline file extensions when
exporting all boards. Keep the two halves of the translated sentence together
in this group. If an extension belongs in parentheses, put the opening and
closing marks on the adjacent translations. The renderer joins them to the
extension in both the article and search results.

The browser looks up the page, then its group, the documentation glossary and the
shared catalog. Unmatched text stays in English. To check a change, build wekan.fi and
run the website translation tests listed in the README.

## Finnish terms

| English | Finnish | Meaning in WeKan |
| --- | --- | --- |
| board | taulu | A collection of work items |
| list | lista | A column shared by all swimlanes on a board |
| swimlane | uimarata | A horizontal grouping of cards |
| card | kortti | An individual work item |
| label | tunniste | A tag used for grouping and filtering |
| WIP limit | keskeneräisen työn raja | Maximum number of started, unfinished items |
| cycle time | työn läpimenoaika | From starting work to finishing it |
| lead time | toimitusaika | From the request to delivery |
| throughput | valmistuneita tehtäviä aikayksikössä | Number of completed items per unit of time |

Check the [WeKan chart definitions](https://wekan.fi/docs/Features/Board-Header/Board-Views/Charts/)
for each metric's exact endpoints. Compare the [Kanban Guide](https://kanbanguides.org/the-kanban-guide/)
and its [translations](https://kanbanguides.org/the-kanban-guide/translations/)
with [Lapland UAS material on Kanban](https://www.tequ.fi/fi/lesson/1-2-tuotekehityksen-prosessi-ja-ketteria-tuotekehitysmenetelmia/).
For examples of labels in context, see [Kanboard](https://github.com/kanboard/kanboard/blob/main/app/Locale/fi_FI/translations.php)
and [Nextcloud Deck](https://github.com/nextcloud/deck/blob/main/l10n/fi.json).
Prefer the existing WeKan label for a control. Check technical vocabulary
in [TEPA](https://termipankki.fi/tepa/fi/) and [Microsoft Terminology](https://learn.microsoft.com/en-us/globalization/reference/microsoft-terminology).
