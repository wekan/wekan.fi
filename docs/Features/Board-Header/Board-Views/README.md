# Board Views

## What it is

[Board View](Overview.md) · [Board Settings](Settings-Popup.md)

## How to use it

### Board {#board}

#### [Swimlanes](../../Swimlanes/README.md)

Swimlanes divide the board into horizontal bands, so each card belongs to both a list and a swimlane. A lane can stand for a team, a person, a customer or a kind of work, while the lists keep showing the stages of the work.

#### [Lists](../../Lists/README.md)

Lists are the columns that hold the cards. On a kanban board each list is a stage of the work, and a card moves from list to list as the work goes on. In Swimlanes view a list can belong to one swimlane.

#### [Hierarchy](Hierarchy.md)

Expand parent cards to see their subtasks across lists, including Jira epics, tasks and subtasks.

#### [Table view](Table-View.md)

The Table view shows the board's cards as a spreadsheet-like table, one row per card, with its list, swimlane, people, labels and dates. It is handy for scanning many cards at once and for adding or moving cards without dragging them across lists.

#### [Group by Assignee](Group-By-Assignee.md)

Group by Assignee lists every card under the person it is assigned to, instead of under its list, so you can see who has what without opening each list. It suits a team meeting.

#### [Column sets](Column-Sets.md)

Column sets let you arrange the same cards in extra ways, such as by priority, milestone or size, without moving any card out of its list. Each set has its own coloured columns.

#### [Map view](Map-View.md)

The Map view shows the board's cards as markers on an image the board admin uploads, such as a floor plan or site map. It suits work that happens in places, like rooms, machines or plots.

#### [Geographic map](Geographic-Map.md)

See the locations of cards on a geographic map. Nearby points form groups. The map service receives requests for the area you view.

#### [3D](3D.md)

Each board is a room and each workspace is a floor. Board members in the room can see one another’s avatars.

### Calendar and time {#calendar-and-time}

#### [Calendar](Calendar.md)

The Calendar view places the board's cards on a calendar by their dates: a card with start and end dates as a bar between them, and its received, due and end dates as their own entries. Dated checklist items appear too.

#### [Calendar Mode](Calendar-Mode.md)

Calendar Mode shows each card on the day of its due date, with its labels and full title, in a month or week grid. It is a read-only overview of what is due when, similar to the Trello calendar.

#### [Multi Board Calendar](Multi-Board-Calendar.md)

Multi Board Calendar shows the dated cards of every board you are a member of in one calendar, so you can see everything due this week no matter which board it is on. Each entry starts with its board's title in brackets.

#### [Time view](Time-View.md)

The Time view gathers the board's time tracking in one place: how much time has been spent, by whom and on which cards, and how much time is left until cards are due. Time is entered on the cards themselves; this view only reports it.

#### [Timeline view](Timeline-View.md)

The Timeline view shows the board as it was at an earlier moment, using the board's history. It helps you see what changed and put a card back the way it was.

#### [Gantt chart](Gantt.md)

The Gantt views draw the board's cards on a calendar so you can see what starts, what is due and what overlaps. Gantt is a table with one row per card and an icon for each of its dates, while Frappe Gantt and DHTMLX Gantt draw each card as a bar from start to end.

#### [Roadmap](Roadmap.md)

The Roadmap groups cards into rows by the value of a custom field, such as a release or an epic, and draws each row's cards on a timeline. It is useful for a release or theme roadmap when that grouping is already kept in a custom field.

### Scrum {#scrum}

#### [Product Backlog](Scrum/Product-Backlog.md)

The Product Backlog is the ordered list of work a Scrum team has not yet taken into a sprint. It shows the board's cards that have no current sprint, ordered by backlog rank, without moving them out of their lists.

#### [Sprints](Scrum/Sprints.md)

A sprint is a short, fixed period in which a Scrum team finishes a chosen set of work toward a goal. The Sprints view is where the board's sprints are planned, started, closed or cancelled, along with its releases and Scrum events.

#### [Sprint Report](Scrum/Sprint-Reports.md)

A sprint report tells what happened in one closed sprint: what was committed, completed, added, removed and left unfinished. Velocity lists those results for every closed sprint, so the next sprint can be planned from what the team really did.

#### [Burndown](Charts/Burndown-and-Velocity-Chart.md)

These Scrum charts show progress over time. Burndown shows how much work is left day by day and Burnup how much is done, Velocity shows how much each closed sprint completed, Release Burndown follows the work left in a release, and Epic Progress shows how far parent cards have come.

### Kanban flow {#flow}

#### [Flow analytics](Charts/Flow-Analytics.md)

The Kanban flow charts show how work moves through the board: cumulative flow, control and cycle time, lead time, flow efficiency, throughput, WIP, aging work, blockers, forecasts of when work will be done, process behavior and whether bigger estimates take longer. They help you find where work piles up and how long it really takes.

#### [Board reports](Charts/Board-Reports.md)

These reports show how work flows through the board week by week: cards created and finished, net flow, how long cards stay in each list, the average age of open cards, the weekly throughput and how often due dates are met.

### Overview {#overview}

#### [Board View / Statistics](Status.md)

Statistics shows the board's status at a glance: how its cards are loaded and how many swimlanes, lists, cards, archived cards, labels, members and custom fields it has.

#### [Dashboard](Charts/Board-Report-Charts.md)

These Overview charts answer how busy the board is and how its work is spread: Dashboard and Pulse summarize the board, Workload shows who has what, Distribution how cards are divided, Dependency Map how cards block or depend on each other, and Activity Heatmap when people work on the board.

#### [Bigboard](Bigboard.md)

Bigboard stacks every board you are a member of on one scrollable page, each with its own lists and cards, so you can work on all your boards at once.

### Communication and code {#communication}

#### [Email view](Email-View.md)

The Email view shows the board as a mailbox: cards are the messages, lists are the folders and labels are the labels. You can write and answer email from the board's own address, so replies come back to the board as cards and comments.

#### [Chat view](Chat-View.md)

The Chat view shows the board as a chat workspace: each card with a conversation is a channel and its comments are the messages. The channel tree covers every board you can see, with the number of messages you have not read.

#### [Version Control view](Version-Control-View.md)

The Version Control view shows the board as a code repository's issue tracker: cards are issues, labels are labels, labels with a due date are milestones, comments are the conversation and attachments are the files. It also imports and syncs issues from GitHub, GitLab, Gitea and Forgejo.

#### [Website](Website.md)

The Website view shows the board as a website built from its own cards and attachments, for example a site imported from WordPress, Ghost, Blogger or a static site. A public board can open in this view, so visitors see the site at the board's address.

#### [Shop](Shop.md)

The Shop view shows the products on the board's cards as a web shop, with pictures, prices, categories, a product page, a cart and a checkout. A card in a list on sale becomes a product when its price field has a number, and its labels become categories.

## Read more

- [Activity rendering](Activity-Rendering.md)
- [Board View Settings popup](Settings-Popup.md)
- [Board-view titles](Title-Rendering.md)
- [Charts](Charts/README.md)
- [Scrum](Scrum/README.md)
- [Board Header](../README.md)
