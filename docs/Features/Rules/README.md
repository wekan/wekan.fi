# Rules

## What it is

Rules automate the board: when something happens, the trigger, WeKan does something, the action. For example, when a card is moved to Done, mark it complete. Rules are made by board admins, and a board can let its members read them.

Open **Board Settings** → **Rules** in the right sidebar (`client/components/rules/rulesMain.jade`). Rules run on the server for their own board (`server/rulesHelper.js`).

## How to use it

After a restart, WeKan checks the last 24 hours for missed scheduled
rules and runs the latest missed occurrence. A rule already in progress
continues from its saved card and action. WeKan records email and creation
actions before dispatch to avoid duplicates. If the server stops at that
instant, verify that the message or new item reached its destination.

Type a title, pick a trigger and fill in its fields, then pick an action; the rule is saved and runs from then on unless disabled. In the Workflow view you can build rules by dragging a trigger and an action. Rules can be renamed, deleted, exported and imported, and a rule can have more triggers and actions in its details.

Open a board's right sidebar, click **Board Settings**, then **Rules** or one
of the Rules page's views right below it (**List view**, **Workflow view**,
**Bots**, **Blocks**, **History**, **Import / Export rules**). Board admins
change rules; a member reads them where the board shows its Rules. The pages:

- [Rules (Automation)](Rules/README.md) — triggers, actions and the rule list
- [Blocks view](Rules/Blocks.md) — building a rule from blocks (`client/components/rules/rulesBlocks.jade`)
- [IFTTT](IFTTT/README.md) — the original IFTTT rules design
- [Rule suggestions](Rule-Suggestions.md) — rules offered from what people keep doing by hand
- [Bots](Bots.md) — external runners the board hands cards to (`client/components/rules/rulesBots.jade`)

See the pages above.

## Commits

 - [Resume cross-board moves, scheduled rules and recurring cards after a restart](https://github.com/wekan/wekan/commit/3a1b84f1034c3a3d1ee91f3cc55151181be04d06)
 - [Rule suggestions from what people on a board keep doing by hand](https://github.com/wekan/wekan/commit/2211b2411931b84ef0ec71c197e5630f71bff3c6)
 - [Board Settings / Bots: hand cards to external runners](https://github.com/wekan/wekan/commit/aa48a2b71dea95842cba4daa908e6e236aaef1dd)
 - [File the Rules pages the way the WeKan menus are](https://github.com/wekan/wekan/commit/b7589737f5730ce1ba83244946e158519528a783)
