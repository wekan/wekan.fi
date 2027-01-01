# Problems calendar

Open **Admin Panel → Problems → Calendar**. Choose **Year**, **Month**,
**Week** or **Day**. Use the arrows, date field or **Today** to navigate.
All dates and times use UTC. Weeks begin on Monday.

Select a month name in Year to see its counts. Select any day to inspect
the times and details of recorded problems, scheduled jobs and backup runs.
Red marks security events, orange marks CPU events and blue marks scheduled
jobs. The legend and daily details identify the other streams.

Repeated reports of the same problem share a count and the latest detail
for that day. Earlier versions kept only lifetime summaries. For a summary
spanning multiple days, only its last occurrence can be placed reliably.
Clearing a problem stream removes its calendar entries too. Problem history
follows the event log retention policy, normally 90 days.

CPU measurements cover the whole machine. At the start and end of sustained
high CPU use, the report can include recent public board subscription counts
by board ID on that server. These are clues to investigate alongside
[Scheduled Jobs](Scheduled-Jobs.md). A subscription can be a reconnect,
and the CPU reading alone cannot identify the cause.
