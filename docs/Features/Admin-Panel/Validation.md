# Admin Panel implementation validation

Audit against the September 2026 source, which then had 48 pane routes. The
pane routes are defined by [adminUrls.js](https://github.com/wekan/wekan/blob/main/models/lib/adminUrls.js),
and the tables below follow its current list in menu order -
[tests/adminPanelDocsMatchMenu.test.cjs](https://github.com/wekan/wekan/blob/main/tests/adminPanelDocsMatchMenu.test.cjs)
fails when a pane is missing from them or in a different order. A visible menu
entry alone is not proof that its action works: the table identifies its
implementation and the boundaries of this validation.

## Findings and fixes

Scheduled backups registered jobs but the shared scheduler was never started.
The daily expression was also rejected by the bundled scheduler parser and
produced a partial first-of-month schedule; daily backups now use its supported
time expression and refuse parser errors.
The old whole-instance archive excluded attachment/avatar metadata and GridFS
collections; restore also suppressed database write failures. The repair starts
the scheduler, includes all application collections with BSON types and indexes,
and streams selected attachment/avatar versions through their storage readers.
Export and restore use Meteor's own BSON driver to avoid incompatible BSON
objects between driver versions. A versioned manifest verifies payload hashes before restore and file metadata
is rebased to the destination storage path. Failed jobs report errors.

The Backup form now reloads its saved file selections and destination, validates
schedules and displays save/list errors. A complete backup requires all three
content selections and Whole instance scope. Organization backups deliberately
exclude global accounts/settings and are not full-instance backups.

## Evidence and limits

- Source inspection follows menu templates, event handlers, server methods,
  publications and permissions. No active pane is an empty placeholder.
- All 70 focused Node regression suites pass and exercise settings, administration,
  permissions, storage policy, reports and backup scheduling.
- Nine real FerretDB round-trip and failure checks pass, covering accounts, BSON values, dotted GridFS
  collections, indexes, empty collections, relocated file bytes, add-missing
  behavior and rejected corrupt/incomplete backups.
- The browser suite exercises the actual timer, backup/restore controls and
  file downloads, rejects non-admin backup operations, and visits every pane.
  Visiting a pane proves rendering; it does not prove every possible action.
- Another 21 Chromium checks pass for user management, report filters, mail
  setting persistence and secret masking, instrumentation and office locations.
- External LDAP/OAuth/SMTP accounts, S3/Azure/GCS endpoints, device PWA installation,
  MongoDB compaction and a two-database migration require their own live-service
  tests. Their implementations exist; this audit does not claim those
  deployments were exercised.

The old unused `attachmentSettings` template and its obsolete S3 handler names
are not reachable from the current Admin Panel menu. Current storage panes use
`testAttachmentCloudConnection` and `updateAttachmentStorageSettings`.

## Settings

| Pane / URL slug | Implementation | Behavior and limits |
| --- | --- | --- |
| Version (`version`) | [informationBody.js](https://github.com/wekan/wekan/blob/main/client/components/settings/informationBody.js) | Live version/runtime information; read-only. |
| Appearance (`appearance`) | [tableVisibilityModeSettings.js](https://github.com/wekan/wekan/blob/main/models/tableVisibilityModeSettings.js) | Saved All Boards visibility, branding and date defaults; server permissions apply. Was Visibility (2026-11-19). |
| Accessibility (`accessibility`) | [accessibilitySettings.js](https://github.com/wekan/wekan/blob/main/models/accessibilitySettings.js) | Saved accessibility content and configuration. |
| Translation (`translation`) | [translation.js](https://github.com/wekan/wekan/blob/main/server/models/translation.js) | Add/edit/delete custom translation records with administrator checks. |
| PWA (`pwa`) | [settingBody.js](https://github.com/wekan/wekan/blob/main/client/components/settings/settingBody.js) | Saved head/manifest/assetlinks configuration; device installation requires a device check. |
| Features (`features`) | [instanceFeatures.js](https://github.com/wekan/wekan/blob/main/server/methods/instanceFeatures.js) | Instance features, card fields, pilot users, SQRL, ActivityPub, Rules and Optional APIs; site-admin-only methods. |
| Feature profiles (`feature-profiles`) | [featureProfiles.js](https://github.com/wekan/wekan/blob/main/models/lib/featureProfiles.js) | Opt-in profiles hiding features from users, teams and organizations; saved by the site-admin-only saveFeatureProfiles. |
| Shared labels (`labels`) | [sharedLabels.js](https://github.com/wekan/wekan/blob/main/server/sharedLabels.js) | Site-admin catalog edits reach every board copy; `tests/sharedLabels.test.cjs` and its runtime suite. |
| Security (`security`) | [settings.js](https://github.com/wekan/wekan/blob/main/models/settings.js) | Rich-text and import/export policies, enforced by renderers and server guards. Was Problems / Security. |
| Delete (`delete`) | [settings.js](https://github.com/wekan/wekan/blob/main/server/models/settings.js) | Explicit administrator permanent-delete setting; purge remains a separate action. Was Problems / Delete. |
| Legal pages (`privacy`) | [legalPages.js](https://github.com/wekan/wekan/blob/main/server/methods/legalPages.js) | Published pages and contacts, saved only by a site administrator, audited. |
| Activities and notifications (`activities`) | [settings.js](https://github.com/wekan/wekan/blob/main/models/settings.js) | Activity, notification and watching switches; separate from delivery preferences. Was Problems / Notifications. |
| Announcement (`announcement`) | [announcements.js](https://github.com/wekan/wekan/blob/main/models/announcements.js) | Saved banner content and visibility; rendered through announcement controls. |
| Global Webhooks (`global-webhooks`) | [outgoing.js](https://github.com/wekan/wekan/blob/main/server/notifications/outgoing.js) | Global integration configuration and event delivery; endpoint delivery requires a configured receiver. |

## People

| Pane / URL slug | Implementation | Behavior and limits |
| --- | --- | --- |
| E-mail (`email`) | [settings.js](https://github.com/wekan/wekan/blob/main/server/models/settings.js) | Mail service settings, secret masking and test-email method; delivery needs a configured SMTP/provider account. |
| Notifications (`notifications`) | [settings.js](https://github.com/wekan/wekan/blob/main/server/models/settings.js) | Site defaults through setAdminNotifyDefault; used by notification resolution. |
| Domains (`domains`) | [peopleBody.js](https://github.com/wekan/wekan/blob/main/client/components/settings/peopleBody.js) | Server-backed domain membership counts, search and pagination. |
| Organizations (`organizations`) | [tenant.js](https://github.com/wekan/wekan/blob/main/server/methods/tenant.js) | Organization membership, tenant fields and administrator scope. |
| Teams (`teams`) | [team.js](https://github.com/wekan/wekan/blob/main/models/team.js) | Team records and membership operations; scoped server permissions. |
| People (`people`) | [users.js](https://github.com/wekan/wekan/blob/main/server/models/users.js) | Create/edit, roles, password/email operations, impersonation and removal. |
| Locked Users (`locked-users`) | [lockedUsers.js](https://github.com/wekan/wekan/blob/main/server/methods/lockedUsers.js) | Locked-account listing and administrator unlock methods. |
| Audit log (`audit-log`) | [adminAudit.js](https://github.com/wekan/wekan/blob/main/server/adminAudit.js) | New: every administrative method a site administrator calls, one document each for a year, secrets redacted; site administrators only. Real wrapper in [adminAudit.test.cjs](https://github.com/wekan/wekan/blob/main/tests/adminAudit.test.cjs). |
| Roles (`roles`) | [inviteToBoardRolesSettings.js](https://github.com/wekan/wekan/blob/main/models/inviteToBoardRolesSettings.js) | Invitation-role defaults and per-role settings. |
| Shared Templates (`shared-templates`) | [users.js](https://github.com/wekan/wekan/blob/main/server/models/users.js) | Shared-template administration with tenant boundaries. |
| Login (`login`) | [settings.js](https://github.com/wekan/wekan/blob/main/server/models/settings.js) | General sign-in and registration controls. |
| SAML (`saml`) | [saml.js](https://github.com/wekan/wekan/blob/main/server/saml.js) | Provider overrides and configuration-source/service-URL reporting; external IdP sign-in needs a configured provider. |
| LDAP (`ldap`) | [authConfig.js](https://github.com/wekan/wekan/blob/main/server/lib/authConfig.js) | Every LDAP_* setting from the login settings catalog, Admin Panel value first; secret never sent to the browser; connection test. Directory integration needs a test directory. |
| OAuth2 (`oidc`) | [authConfig.js](https://github.com/wekan/wekan/blob/main/server/lib/authConfig.js) | Every OAUTH2_* setting (OpenID Connect, Oracle OIM); the service configuration is rewritten on save. Live-provider flows need credentials. |
| CAS (`cas`) | [authConfig.js](https://github.com/wekan/wekan/blob/main/server/lib/authConfig.js) | Every CAS_* setting; the service configuration is rewritten on save. Live CAS sign-in needs a CAS server. |
| Header login (`header-login`) | [authConfig.js](https://github.com/wekan/wekan/blob/main/server/lib/authConfig.js) | Every HEADER_LOGIN_* setting, read per request; still fails closed without trusted IPs. Needs a trusted reverse proxy to exercise. |
| OAuth (`oauth`) | [peopleBody.js](https://github.com/wekan/wekan/blob/main/client/components/settings/peopleBody.js) | OAuth provider settings; live-provider flows need credentials. |
| Passwordless (`passwordless`) | [peopleBody.js](https://github.com/wekan/wekan/blob/main/client/components/settings/peopleBody.js) | Passwordless authentication settings, separate from the Login pane. |

## Attachments

| Pane / URL slug | Implementation | Behavior and limits |
| --- | --- | --- |
| Backup (`backup`) | [backup.js](https://github.com/wekan/wekan/blob/main/server/methods/backup.js) | Repaired: scheduler startup, full database/file archive, checksums, portable paths and error handling. See Backup.md. |
| Continuous backup (`continuous-backup`) | [continuousBackup.js](https://github.com/wekan/wekan/blob/main/server/continuousBackup.js) | New: streams database (oplog or SQLite pages, optional Litestream), attachments, avatars and logs; point-in-time restore verified before writing. Unit, real-database integration, server-method and Chromium/WebKit UI tests. See Continuous-Backup.md. |
| Move Attachment (`move`) | [attachmentBulkMove.js](https://github.com/wekan/wekan/blob/main/server/attachmentBulkMove.js) | Persisted move jobs, progress, pause/resume/cancel and location repair. Cloud endpoints require live-service tests. |
| Default Save Storage (`default-save-storage`) | [attachmentStorageSettings.js](https://github.com/wekan/wekan/blob/main/server/models/attachmentStorageSettings.js) | Validates backend and persists default for new files. |
| Limits (`limits`) | [attachmentStorageSettings.js](https://github.com/wekan/wekan/blob/main/server/models/attachmentStorageSettings.js) | Saves size/blocking policies used by upload/download routes. |
| Retention (`retention`) | [attachmentRetention.js](https://github.com/wekan/wekan/blob/main/server/attachmentRetention.js) | New (#6789): the shared override form on the catalog's attachmentRetention section; the nightly job soft-deletes through the card's Delete and purges through Attachments.removeAsync. Rules in [attachmentRetention.test.cjs](https://github.com/wekan/wekan/blob/main/tests/attachmentRetention.test.cjs); the pane in a Chromium/Firefox/WebKit UI spec. |
| Encrypt (`encrypt`) | [attachmentEncryptionRun.js](https://github.com/wekan/wekan/blob/main/server/lib/attachmentEncryptionRun.js) | New: only while ATTACHMENTS_PASSPHRASE is set. Encrypts or decrypts every attachment on this server's disk in the background, and new ones after validation; read back plain, ranges included, through the filesystem strategy, so addresses stay the same. [attachmentEncryption.test.cjs](https://github.com/wekan/wekan/blob/main/tests/attachmentEncryption.test.cjs). |
| MongoDB GridFS Storage (`gridfs`) | [fileStoreStrategy.js](https://github.com/wekan/wekan/blob/main/models/lib/fileStoreStrategy.js) | Native GridFS read/write and metadata statistics; compaction requires actual MongoDB, not SQLite. |
| Filesystem Storage (`filesystem`) | [fileStoreStrategy.js](https://github.com/wekan/wekan/blob/main/models/lib/fileStoreStrategy.js) | Filesystem read/write strategies and metadata statistics. |
| S3/MinIO Storage (`s3`) | [cloudStorage.js](https://github.com/wekan/wekan/blob/main/models/lib/cloudStorage.js) | Real S3 adapter, connection test and secret-preserving settings; configured live storage not exercised here. |
| Azure Blob Storage (`azure`) | [cloudStorage.js](https://github.com/wekan/wekan/blob/main/models/lib/cloudStorage.js) | Real Azure adapter and connection test; configured live storage not exercised here. |
| Google Cloud Storage (`gcs`) | [cloudStorage.js](https://github.com/wekan/wekan/blob/main/models/lib/cloudStorage.js) | Real GCS adapter and connection test; configured live storage not exercised here. |
| WebDAV (Nextcloud Files) (`webdav`) | [webdavAdapter.js](https://github.com/wekan/wekan/blob/main/server/lib/webdavAdapter.js) | WebDAV adapter (PUT, GET, DELETE, PROPFIND, MKCOL) and its address rules in [webdavStorage.test.cjs](https://github.com/wekan/wekan/blob/main/tests/webdavStorage.test.cjs); a live Nextcloud not exercised here. |
| Database migration (`database-migration`) | [migrateTextDatabase.js](https://github.com/wekan/wekan/blob/main/server/methods/migrateTextDatabase.js) | Migration process/status and verification; needs source and destination databases for an end-to-end migration. |

## Problems

| Pane / URL slug | Implementation | Behavior and limits |
| --- | --- | --- |
| Summary (`summary`) | [systemStatus.js](https://github.com/wekan/wekan/blob/main/server/methods/systemStatus.js) | Actual startup/login checks, active migrations and problem streams. |
| Scheduled Jobs (`maintenance`) | [maintenance.js](https://github.com/wekan/wekan/blob/main/server/lib/maintenance.js) | Admin-only schedules, next starts and results. |
| Calendar (`calendar`) | [problemCalendar.js](https://github.com/wekan/wekan/blob/main/server/lib/problemCalendar.js) | UTC event counts and day details, including maintenance and backups. |
| Backup (`backup`) | [backup.js](https://github.com/wekan/wekan/blob/main/server/methods/backup.js) | Recorded backup runs, health of the instance backup and its history (backupHistory method); settings stay in Attachments / Backup. |
| Compliance (`compliance`) | [complianceChecks.js](https://github.com/wekan/wekan/blob/main/server/methods/complianceChecks.js) | Read-only checklist of the settings GDPR, HIPAA, NIS2, ISO 27001 and SOC 2 look for, each linking to its pane; changes nothing. |
| Security Report (`security-report`) | [eventLog.js](https://github.com/wekan/wekan/blob/main/models/eventLog.js) | Recorded security events, search, detail and acknowledgement. |
| Impersonation Report (`impersonation`) | [impersonationReport.js](https://github.com/wekan/wekan/blob/main/server/publications/impersonationReport.js) | Scoped event publication and counts. |
| Password length (`password-length`) | [shortPasswordLogins.js](https://github.com/wekan/wekan/blob/main/server/lib/shortPasswordLogins.js) | The minimum password length and whether it is enforced, saved as Login settings; one row per account that signed in with a shorter password, reported by its browser, with the Too short / Fixed / All filter. |
| Offices (`office`) | [loginOffices.js](https://github.com/wekan/wekan/blob/main/server/methods/loginOffices.js) | People/address counts, location summaries and IPv4/IPv6 evidence. |
| Performance (`performance`) | [adminProblems.js](https://github.com/wekan/wekan/blob/main/client/components/settings/adminProblems.js) | Persisted performance options; card loading uses the active loading policy. |
| Speed (`speed`) | [eventLog.js](https://github.com/wekan/wekan/blob/main/models/eventLog.js) | Recorded speed events; no events is a valid empty report. |
| Tests (`tests`) | [eventLog.js](https://github.com/wekan/wekan/blob/main/models/eventLog.js) | Recorded test results; opening the pane does not run every repository test. |
| CPU usage (`cpu`) | [systemStatus.js](https://github.com/wekan/wekan/blob/main/server/methods/systemStatus.js) | CPU detail and recorded governor events. |
| Memory usage (`ram`) | [ramMonitor.js](https://github.com/wekan/wekan/blob/main/server/lib/ramMonitor.js) | Live RAM and swap, and recorded high-memory periods. |
| Disk usage (`disk`) | [diskMonitor.js](https://github.com/wekan/wekan/blob/main/server/lib/diskMonitor.js) | Live use of each filesystem WeKan writes to, and recorded high-usage periods. |
| Instrumentation (`instrumentation`) | [instrumentationReport.js](https://github.com/wekan/wekan/blob/main/server/methods/instrumentationReport.js) | Local Meteor operation counters; no external telemetry upload. |
| Database problems (`database`) | [databaseProblems.js](https://github.com/wekan/wekan/blob/main/server/lib/databaseProblems.js) | Database event ingestion/classification and problem reporting. |
| Filesystem integrity (`integrity`) | [fileIntegrityScan.js](https://github.com/wekan/wekan/blob/main/server/lib/fileIntegrityScan.js) | Integrity scans/baselines plus file-status audit; scans report their coverage limits. |
| Broken Cards (`broken-cards`) | [repairBrokenCards.js](https://github.com/wekan/wekan/blob/main/server/methods/repairBrokenCards.js) | Broken-card repair and reports, with administrator checks. |
| Files (`files`) | [fileStatusAudit.js](https://github.com/wekan/wekan/blob/main/server/methods/fileStatusAudit.js) | Read-only file/status/type/history scans and report data. |
| Recovery (`recovery`) | [recovery.js](https://github.com/wekan/wekan/blob/main/server/recovery.js) | Recorded maintenance/recovery events and actions; actual corruption recovery is a separate destructive scenario. |
| Boards without BoardAdmin (`boards-without-admin`) | [Summary](Problems/Summary.md) | Lists boards that need an administrator. |
| Boards (`boards`) | [boards.js](https://github.com/wekan/wekan/blob/main/server/publications/boards.js) | Board report with server-side visibility filtering. |
| Cards (`cards`) | [cards.js](https://github.com/wekan/wekan/blob/main/server/publications/cards.js) | Card report with server-side counts and pagination. |
| Rules (`rules`) | [rules.js](https://github.com/wekan/wekan/blob/main/server/publications/rules.js) | Rules report subscriptions, search and pagination. |
| All webhooks (`webhooks`) | [webhooksSwitch.js](https://github.com/wekan/wekan/blob/main/server/webhooksSwitch.js) | Every integration through the site-admin method webhooksReportPage: board or Global, owner, type, status, activities, whether a token is set (never the token), with the On / Off filter, search and pagination. |
| API (`api`) | [eventLog.js](https://github.com/wekan/wekan/blob/main/models/eventLog.js) | Recorded REST endpoint usage and actors. |
| Email (`mail`) | [mailProblems.js](https://github.com/wekan/wekan/blob/main/models/lib/mailProblems.js) | Sends the mail server refused, IMAP mailboxes that cannot be read, unreadable email and email for a board that no longer takes it - one folded row per kind; runtime-tested against local SMTP and IMAP servers. |
| All logs (`all-logs`) | [All logs](Problems/All-Logs.md) | Download problem reports. |

## Cloud

Admin Panel / Cloud exists only where the server has `CLOUD`; it is not one
of the four pages this audit follows. [cloudPanel.js](https://github.com/wekan/wekan/blob/main/server/cloudPanel.js)
refuses every method without `CLOUD` and records the attempt; the real methods,
the customer login, the support boards and the allowed addresses are in
[cloudPanelAccess.test.cjs](https://github.com/wekan/wekan/blob/main/tests/cloudPanelAccess.test.cjs), the gate
in [cloudPanelGate.test.cjs](https://github.com/wekan/wekan/blob/main/tests/cloudPanelGate.test.cjs)
([Cloud Panel](Cloud-Panel.md)).

## Reproduce the checks

Run the focused Node suites with `node tests/run-node-suites.cjs` and the
relevant suite-name filters. The database integration test is
[fullBackup.test.cjs](https://github.com/wekan/wekan/blob/main/tests/integration/fullBackup.test.cjs): set
`WEKAN_BACKUP_TEST_MONGO_URL` to an isolated MongoDB/FerretDB instance. It creates
and deletes only fresh randomly named test databases.

The browser checks are in
[admin-full-backup.e2e.js](https://github.com/wekan/wekan/blob/main/tests/playwright/specs/admin-full-backup.e2e.js).
Use an isolated app and database, set `WEKAN_BASE_URL`, `WEKAN_MONGO_URL` and
`WEKAN_BACKUP_TEST_FILES_ROOT` to that app's local `files` directory, then run
that spec with the repository Playwright configuration. The backup test restores
all collections in that test instance; never point it at a working installation.

See [Backup](Attachments/Backup.md) for supported procedures and limitations.

## Commits

 - [The audit lists the Cloud pane of People](https://github.com/wekan/wekan/commit/240f0dad935cba56618346fa0781ac1e72159af6)
 - [The audit lists Password length](https://github.com/wekan/wekan/commit/c99aa7f845ea41fe3a108d9c55abaa28298cdbf9)
 - [The audit lists the Audit log](https://github.com/wekan/wekan/commit/f165a2419219abcc847e5b4adb036be58d1b5bf4)
 - [The audit lists the Retention pane](https://github.com/wekan/wekan/commit/4d8df83fdd719a3a72f81f50d53459937cdc6d09)
 - [The audit lists the Problems / Backup status pane](https://github.com/wekan/wekan/commit/06b7ce994ad193357a20fc6a036060ea04c83947)
 - [The audit lists Memory usage and Disk usage](https://github.com/wekan/wekan/commit/b6a3d98736ebf58ef3905613e303d091ef89f65a)
 - [The audit lists WebDAV storage](https://github.com/wekan/wekan/commit/42340817523e2e62cc55cbd31982bc2eada1a858)
 - [The audit lists Shared labels](https://github.com/wekan/wekan/commit/7595727917d436ea71969d6d74d166b42b38ed4e)
 - [The audit lists Problems / Email](https://github.com/wekan/wekan/commit/79ac3016751a4633f9efb1eda2102dcb798378b4)
 - [The audit covers every LDAP, OAuth2, CAS and Header login setting](https://github.com/wekan/wekan/commit/eb49a4b1b6853650823434e924f5d0dc47a4fe5b)
 - [The audit lists Continuous backup](https://github.com/wekan/wekan/commit/6b9bc496b1b56a54b40f5403341272c33770561a)
 - [Every People authentication pane documented in menu order](https://github.com/wekan/wekan/commit/dd30cd052217cdac7687a3ee220175b979418100)
 - [Scheduled full-instance backups fixed and the Admin Panel validated](https://github.com/wekan/wekan/commit/58d8563637d1a9badcf2ff5cf0ea6793d7b7d1eb)
