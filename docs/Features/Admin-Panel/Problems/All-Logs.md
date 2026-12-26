# Admin Panel → Problems → All logs

## What it is

Open **All logs** from [Summary](Summary.md) or under **Reports**, above
**Security Report**. The address is `/admin/problems/all-logs`. The table
lists the newest runs first. Search by filename, board ID or administrator
username and press Enter. The arrows move through ten runs at a time.

## Choosing the right archive

| ZIP | Contents | Access |
| --- | --- | --- |
| `Kokonaistilanne_YYYY-MM-DD_HH-MM-SS.zip` | Overall check with a manifest and JSON reports | Site administrators |
| `Kaikki_korjattu_logit_YYYY-MM-DD_HH-MM-SS.zip` | Repair outcomes and before and after counts | Site administrators |
| `WeKan_<check>_<time>.zip` | Private originals for an individual repair step | Site administrators |
| `WeKan_<time>.zip` | Private board restore point with both WeKan JSON exports | Site administrators and eligible organization Global Admins |

Filenames use UTC. The table shows the time and administrator who started
the run. Check the time and the board ID before restoring.

**Keep private archives confidential.** Board restore points retain original
names, content, identifiers, attachments and board settings. Repair archives
may contain deleted business data. Keep an independent copy outside this
database before maintenance.

The two diagnostic packages use a separate set of fields. They omit raw
messages, names, credentials, addresses and locations. Matching references
receive the same pseudonym within one package. The key changes for each run.
The manifest lists failed stages. A new check scans data health, runs or
joins a full file audit and reads the latest history audit. Check the file
audit state and limitations before interpreting a partial scan.
The ZIP streams all data health findings, including every card in each
duplicate number group. A failed cursor marks its output as truncated.
Event reports include up to 500 latest events per stream. Use **Details** on
Summary to investigate identifiable records locally.

## Back up and remove marked duplicate cards

1. Stop other edits and scheduled writes to the board. Ensure there is
   space in the database for the compressed archive and working space on
   the server for the temporary index, a downloaded ZIP and restored files.
2. Enter the original board ID in **All logs** and choose **Back up board
   with and without duplicates**. Confirm and wait for the ZIP to appear.
3. Download a copy. The ZIP contains `with-duplicates.json` and
   `without-duplicates.json` for WeKan import. The restore files preserve
   the original IDs. Use the row buttons for in-place recovery.
4. Only archived cards marked by the duplicate repair script
   (`_wekanSalgArchiveRun`) qualify. A shared card number or title does
   not qualify. Review the count and choose **Permanently delete the marked
   archived duplicates**. Confirm the specific board and archive.
   Changed records, missing originals or new references stop cleanup.

The two exports stream to the ZIP. A temporary SQLite index tracks the
marked copies. The ordinary board export still needs its unmarked card IDs
for related data, so the maintenance operation stops if more than 100,000
ordinary cards remain. This threshold does not include the marked copies.

## Restore an earlier state

- **Restore with duplicates** restores the original board including the
  archived copies. **Restore without duplicates** omits the marked copies
  and their creation activities.
- Confirm the selected archive. WeKan first writes and verifies a new
  restore point for the current board. It then replaces the contents of
  that same board, preserving the original IDs. To undo the restore, use
  **Restore with duplicates** on the newly created recovery point.
- Users, organization accounts and definitions shared with other boards
  remain independent. This is a board restore, not an instance restore.
- Individual repair steps that remove records, values or references store
  their originals before applying changes. Click **Restore** on the
  corresponding private row to put them back. If several repairs changed
  the same field, undo them newest first. Conflicting later edits stop the
  restore.

These operations run in batches. They are not a single database transaction.
Keep the board idle until the operation finishes. If a failure interrupts
the write, check the failed stage and recover from the last verified ZIP.
A failed run can appear in the table even when no ZIP could be created.
For ENOSPC or EDQUOT, check free space and quotas on both the WeKan and
database hosts before retrying.

## Downloads and permanent deletion

Click the filename. A private download asks for confirmation that the
administrator, time, IP address and available location will be logged.
**Download history** opens a searchable, paginated list, newest first.
Country flags and cities use the same proxy or CDN location information as
the other admin reports. Without location headers, the address still appears.

A SiteAdmin does not need board membership. Organization Global Admins use
**Attachments → Backup** to access their own organization's board ZIPs.
Access is checked against the organization at backup and download time.
The public REST API can be off. Disabling exports blocks downloads.

With **Permanent Delete** enabled, a SiteAdmin can delete all ZIPs, including
the private restore points. Download the ones to keep first. Confirming
removes the stored files, including GridFS chunks. Download audit records
remain in the database. **Problems → Recovery** records the deletion, user,
time, address and available location. See [Attachments](../Attachments/README.md)
for SQLite compaction after a large cleanup.
