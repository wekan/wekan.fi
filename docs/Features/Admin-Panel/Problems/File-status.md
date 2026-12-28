# File status checks

## What it is

Lists the attachments stored on this server, with buttons that check what the database says about every attachment and avatar against what is really in storage. The checks find missing, unreferenced or mislabelled files and the history that may explain them.

**Site administrators only.** `/admin/problems/files`

The checks include incomplete upload metadata and mismatches between file types and extensions.

## Read more

- [File format](https://en.wikipedia.org/wiki/File_format) and
  [Media type (MIME type)](https://en.wikipedia.org/wiki/Media_type) - what a
  file type and a MIME type are.
- [file (command)](https://en.wikipedia.org/wiki/File_(command)) - the libmagic
  content detection WeKan uses, see also
  [File type detection](../../../DeveloperDocs/File-type-detection.md).
- [SHA-2](https://en.wikipedia.org/wiki/SHA-2) - the SHA-256 checksums that are
  compared.
- [GridFS](https://www.mongodb.com/docs/manual/core/gridfs/) - how files and
  chunks are kept in the database.
- WeKan: [Filesystem integrity](Filesystem-integrity.md),
  [Recovery](Recovery.md), [Problems](README.md).

## How to use it

The table shows a preview, file name, size, type and the ids of the attachment, board and card, with a search box. Check files and history, Check file types and extensions, or Check missing and untracked files starts a check; Cancel check stops it. Afterwards, read the counts, the coverage and the sample of findings, or use Download status summary. The checks never change, move or delete any file or record.

1. Sign in as a site administrator and open **Admin Panel → Problems**.
2. Open **Files Report**, **Filesystem integrity** or **Recovery**. The same
   buttons are above the pane contents on all three; switching panes shows the
   same progress and result.
3. Press one of:
   - **Check files and history** - compares attachment/avatar metadata with
     storage, inspects local content and looks for recovery evidence. It reads each local file once, calculates its SHA-256 checksum
     in chunks and keeps the header for type detection.
   - **Check file types and extensions** - adds content detection and compares
     detected MIME types/extensions with the original name and version
     metadata. It also performs the inventory/history checks so mismatches have
     context.
   - **Check missing and untracked files** - the metadata, filesystem, history
     and GridFS inventory checks without reading file contents.
4. While a check runs, **Cancel check** stops it.
5. When it has finished, read the counts, **Coverage and limitations**,
   **Storage directories** and **Findings (bounded sample; full counts above)**.
6. **Download status summary** saves the report as JSON, including its
   coverage limits. Review it before sharing: it contains administrator-only
   filenames, paths and identifiers.

Only administrators can start, cancel or read a scan. There is one active scan
per server process. Results stay in server memory until the next scan or
process restart.

The checks never rename, repair, delete or recreate a file, edit metadata,
restore history, move storage, or reset an integrity baseline.

## How the numbers are calculated

The full check also runs in the **Check overall status** ZIP. It continues
past two minutes, 256 MiB of total reads and 32 MiB per file. It scans
metadata and GridFS chunks in batches. The number of records, file versions
and directory entries no longer ends the scan early.

WeKan uses a private, temporary SQLite index for matches between records,
files, history and checksums, including when the main database is MongoDB.
The index can grow on disk. Allow free space in the server's temporary
directory for metadata and paths. SQLite removes the index when the scan
closes. The index contains no copies of the local file payloads.

| Resource | Value |
| --- | --- |
| Local file read buffer | 256 KiB reused across files |
| Type header per file | Up to 64 KiB |
| Temporary index page cache target | 4 MiB |
| Displayed findings | 500 |
| Remote (GridFS/S3/Azure/GCS) read | at most 64 KiB, with a 5-second timeout |
| Cooldown between two scans | 30 seconds |

- Each finding adds 1 to its kind's count in the totals, whether or not it is
  listed. Counts continue beyond the displayed sample.
- The 500 listed rows are shared fairly between kinds: when the list is full,
  a kind with fewer listed rows takes the place of the last row of the kind
  with the most, so one kind cannot fill the whole list and hide the others.
  Every kind still has its whole count in the totals.
- **Files checked** counts successful local reads. **Checksums** counts
  complete local hashes. **Bytes inspected** includes remote samples.
- **Partial** means some checks could not finish. An unreadable directory,
  a changing file or a remote read failure leaves the other checks running.
  Review the error count and the findings. Check storage mounts and access
  permissions, then rerun the scan after active uploads finish.
- **Failed** shows the phase and cause when the database or temporary index
  cannot be read or written. For `ENOSPC` or `EDQUOT`, check free space and
  quotas on the database and temporary volumes before retrying.
- **Cancelled** means an administrator stopped the scan. A retry starts
  from the beginning. An incomplete read never contributes a checksum.

## How it works in WeKan

- [server/methods/fileStatusAudit.js](https://github.com/wekan/wekan/blob/main/server/methods/fileStatusAudit.js)
  has the methods `startFileStatusAudit(mode)` (`all`, `types` or
  `inventory`), `getFileStatusAudit` and `cancelFileStatusAudit`. Each checks
  that the caller `isAdmin`. A start while a scan runs returns the running one;
  a start within 30 seconds of the last one is refused (`scan-cooldown`).
- [server/lib/fileStatusAudit.js](https://github.com/wekan/wekan/blob/main/server/lib/fileStatusAudit.js)
  does the read-only inventory (`auditFiles`).
- Content types are detected with `file-type` and then the shared
  [native and portable libmagic detector](../../../DeveloperDocs/File-type-detection.md)
  ([models/lib/mimeDetection.js](https://github.com/wekan/wekan/blob/main/models/lib/mimeDetection.js)),
  including the bundled engine/database when the system `file` command is
  missing.
- The buttons are the `fileStatusAudit` template in
  [client/components/settings/adminProblems.jade](https://github.com/wekan/wekan/blob/main/client/components/settings/adminProblems.jade),
  shown on the `report-files`, `report-integrity` and `report-recovery` panes.

**Checks and evidence.** The report identifies missing names, extensions, MIME
types, sizes, paths, version entries, storage flags and parent-card/board
references. A file can exist even when its upload metadata is incomplete. That
is reported separately from a missing binary. Such gaps can follow an
interrupted upload, failed MIME inspection, an import, or another failed
finalization step; a gap alone does not prove which operation failed.

Local inventories cover configured attachment/avatar directories, their
temporary upload directory, known legacy collection/upload directories and
recognizable legacy migration files directly under WRITABLE_PATH. The report
records current and canonical directory paths, inaccessible roots,
permissions/read failures, symlinks (not followed), non-regular files and files
changed during inspection. An inaccessible/missing mount remains a possible
cause, not proof of deletion.

Checks compare sizes, MIME types, filename extensions, version extension
fields, recorded SHA-256 values and existing integrity baselines. They detect
duplicate references, duplicate content and files without a live database
reference. Recent untracked files may still be uploading or migrating. Unknown
types stay unknown; extension suggestions are evidence for review, not
automatic renames. ZIP containers whose Office/OpenDocument subtype cannot be
confirmed are reported as inconclusive rather than assigned a supposedly
corrected `.zip` extension.

Undo/change history includes attachment removals, restores, renames and undone
changes when recorded. Activity and recovery events provide additional context.
The report correlates historical names and paths, identifiers in stored names,
and matching hashes with possible moved/renamed files. Matching names alone are
ambiguous. Matching hashes establish matching content, not who moved it or why.
No history entry does not prove that an action never occurred. Filesystem
edits, old imports, disabled/pruned history and failed operations may leave no
history.

GridFS checks cover file-record references, lengths, unreferenced file records,
chunk counts/sequences, and chunks without a file record. Configured
cloud/GridFS objects can also be sampled through the existing read strategy,
with a timeout. Missing configuration never falls back to a local file and
reports remote success.

**Limits and interpretation.** A scan is a changing snapshot, not a
database/filesystem transaction. Repeat checks after uploads or migrations stop
before deciding what happened. Partial inventories can produce candidate
orphans; they are never deletion instructions. Limits, cancellation and
failures are explicit. On multi-process deployments, each process has its own
scan state.

This cannot cover every possible failure: encrypted/unknown formats, files
outside known directories, unavailable mounts, remote bucket objects without
metadata, legacy CollectionFS buckets, backup contents, filesystem journals and
removed history require separate investigation. Remote payload checksums and
GridFS chunk payload integrity are not fully verified. Integrity baseline
signatures are handled by the existing Filesystem integrity scanner; this
read-only comparison does not replace it. No scan can reconstruct evidence
that was never saved or recover bytes absent from accessible storage/backups.

**Tests.**
[tests/fileStatusAudit.test.cjs](https://github.com/wekan/wekan/blob/main/tests/fileStatusAudit.test.cjs),
[tests/fileStatusAuditMethods.test.cjs](https://github.com/wekan/wekan/blob/main/tests/fileStatusAuditMethods.test.cjs),
[tests/portableMimeDetection.test.cjs](https://github.com/wekan/wekan/blob/main/tests/portableMimeDetection.test.cjs)
and the browser test
[tests/playwright/specs/file-status-audit.e2e.js](https://github.com/wekan/wekan/blob/main/tests/playwright/specs/file-status-audit.e2e.js).

## Verification

Five focused Node suites pass, including positive/negative metadata, history,
filesystem/GridFS, header/checksum budget, MIME alias, authorization and
single-scan tests. Two browser scenarios pass sequentially in each of Chromium,
Firefox and WebKit against the source development server: incomplete upload
metadata with summary download/non-admin rejection, and a real PNG with a wrong
extension/MIME type whose file and record remain unchanged. The header-first
content checks were rerun in all three browsers. Verification used Linux arm64;
live cloud credentials, native Windows and a production deployment were not
used.

## Commits

- [One kind of finding no longer fills the whole list and hides the others](https://github.com/wekan/wekan/commit/35ba67ee699e8485fef66d57a5ded89bc3dd75e2)
 - [Clearer file scan wording](https://github.com/wekan/wekan/commit/d43968d888a7f40f9940b318dcd9c4f99edf95bc)
 - [Full MIME detection on every server platform](https://github.com/wekan/wekan/commit/a990e7f2027a4d8063d2ddeea67bdce825717ba0)
 - [The read-only file status checks in Admin Panel / Problems](https://github.com/wekan/wekan/commit/1f5cb0d13476083e7d9cb67481d8d6bfb9bf7095)
