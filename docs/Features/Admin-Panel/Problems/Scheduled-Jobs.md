# Scheduled Jobs

Open **Admin Panel → Problems → Scheduled Jobs** to change maintenance
times for the whole installation. Each operation has its own checkbox,
frequency, last result and next start. Use **Refresh** to see a new result.
[Calendar](Calendar.md) shows previous runs alongside incidents.

1. Choose **Daily**, **Weekly** and a weekday, or **Monthly** and a date.
   A date beyond the end of a month runs on its last day.
2. Enter a time in **UTC**. Stagger expensive jobs to avoid busy periods.
3. Choose **Save** for that operation. Clear its checkbox and save to pause
   future runs. The schedule stays in place. A running job can still finish.

Every schedule starts checked. A disabled policy appears with its setting
name and no next run. For example, enabling the attachment schedule alone
cannot start deleting files. Configure the retention period separately.
Backup settings remain under **Attachments → Backup**.

| Default start (UTC) | Daily operation |
| --- | --- |
| 01:00 | Remove expired problem events and calendar summaries |
| 01:15 | Remove expired board activities |
| 01:30 | Remove expired workload absences |
| 01:45 | Remove expired sign-in addresses |
| 02:00 | Clean notification trays |
| 02:30 | Check change history integrity |
| 03:00 | Check stored files |
| 03:15 | Apply inactive account policies |
| 03:45 | Apply attachment retention and purge policies |
| 04:15 | Trim position history |
| 04:30 | Verify the administrator audit chain |
| 04:45 | Remove expired administrator audit records |
| 05:00 | Remove expired data access records |
| 05:15 | Scan data health |

When several servers share a database, one claims each slot. Missed slots
produce one catch-up run. Data health, history and file checks and position cleanup can
wait up to 55 minutes for low CPU use. A timeout appears as paused.
