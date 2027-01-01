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

## Find an import or export

Choose **Day** to see a recorded transfer's time, account, operation and
target. Board imports include the source, board ID and run state. Downloads
identify the format and the target, such as a board ID or calendar date
range. Repeated downloads by one account for the same target and format
on one UTC day share a count, first and last time and latest IP address.
Feed reads identify the subscription owner and subscription ID. Anyone with
the credentials can use them from an allowed address. The record cannot
identify the person holding a shared link.

Search download history under **People → Audit log → Data access**.
Its retention follows `ADMIN_AUDIT_RETENTION_DAYS`. Import history depends
on retained import runs and recorded transfers.

## Download the selected period

In Calendar, Multi Board Calendar, Calendar Mode or Problems → Calendar,
choose Day, Week, Month or Year, navigate to the period and select **Export**
beside the format. CSV and Excel (.xlsx) contain event rows. PDF lists the
events for printing. ICS and VCS contain iCalendar and vCalendar events.
The selected period follows the view. File times use UTC. Calendar Mode
contains due dates. The board Calendar also includes dated checklist items.
For more than 10,000 events choose a shorter period.

## Subscribe to a read-only calendar

1. Choose **Calendar feed (iCal)** in the calendar you want to share.
   The subscription covers that calendar across dates, independent of
   temporary filters. It includes the past 365 days and, for board calendars,
   the next 730 days. Multi Board Calendar follows eligible board memberships.
2. Optionally enter IPv4 or IPv6 addresses or CIDR networks separated by
   commas. An empty field accepts any source address with valid credentials.
   With a hosted calendar service, the fetching server's address must qualify.
3. Choose a private URL or separate HTTP Basic credentials. Select **Create**
   and copy the secret immediately. Use HTTPS and protect the URL like a
   password. Problems feeds can contain usernames, IP addresses and incident
   details. Review the recipient and data policy before sharing.
4. In [Google Calendar on the web](https://support.google.com/calendar/answer/37100?hl=en),
   choose **Other calendars → From URL** and paste the reachable private URL.
   Use the separate username and password with clients supporting HTTP Basic.
   The receiving application controls refresh timing.
5. To stop refreshes, reopen the feed controls and revoke the subscription.
   To change addresses or replace a secret, revoke it and create another.
   Previously downloaded copies remain with the recipient.

Site administrators can restrict transfers in
[Settings → Security → Import / Export](../Settings/Security.md).
