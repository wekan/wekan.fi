# Navigation follows topics, independently of the files and public URLs.
# Each guide has a single parent. Unlisted guides follow their directory.
TOPICS = {
  "docs" => %w[Features/Accessibility],
  "Security" => %w[
    Features/Login-Page
    Features/Admin-Panel/Problems/Security-Report
  ],
  "Security/Security-Settings" => %w[
    Features/Admin-Panel/Settings/Security
    Features/Admin-Panel/People/Login
    Features/Admin-Panel/Problems/Password-length
    Features/Admin-Panel/Attachments/Encrypt
  ],
  "Security/brute-force-protection" => %w[
    Features/Login-Page/Accounts-Lockout
    Features/Admin-Panel/People/Locked-Users
  ],
  "Features/Admin-Panel/Problems/Security-Report" => %w[
    Features/Admin-Panel/People/Audit-Log
    Features/Admin-Panel/Problems/Login-Problems
    Features/Admin-Panel/Problems/Impersonation-Report
    Security/gh
  ],
  "Features/Login-Page" => %w[
    Features/Member-Settings/Change-Password
    Features/Member-Settings/Log-Out-Everywhere
    Features/Member-Settings/Passkeys
    Features/Member-Settings/SQRL
  ],
  "Features/Login-Page/LDAP" => %w[Features/Login-Page/ldap-sync Features/Login-Page/LDAP-AD-Simple-Auth],
  "Features/Login-Page/OAuth2" => %w[
    Features/Login-Page/Apple Features/Login-Page/Authelia Features/Login-Page/Azure
    Features/Login-Page/B2C Features/Login-Page/Keycloak Features/Login-Page/Nextcloud
    Features/Login-Page/Zitadel
  ],
  "Features/Accessibility" => %w[
    Features/Keyboard-Shortcuts
    Features/Member-Settings/Change-Font
    Features/Editor/RTL
    Features/DragDrop/Touch-Screen-support
  ],
  "Features/Translations" => %w[
    Features/Member-Settings/Change-Language
    Features/Admin-Panel/Settings/Translation
  ],
  "Features/Date" => %w[Features/Member-Settings/Date],
  "Features/Stats" => %w[Features/Metrics],
  "Features/Notifications" => %w[
    Features/Member-Settings/Notifications
    Features/Admin-Panel/People/Notifications
    Features/Board-Sidebar/Board-Settings/Notifications
    Features/Admin-Panel/Settings/Activities-and-Notifications
  ]
}.freeze

MENU_LABELS = {
  # Use UI labels instead of folder names so the menu and breadcrumbs
  # share translations with the board controls.
  "docs/DeveloperDocs" => "Developer Documentation",
  "docs/Databases/Migrations" => "Archived migrations",
  "docs/Databases/Migrations/CODE_CHANGES_SUMMARY" => "Code changes",
  "docs/Databases/Migrations/MIGRATION_SYSTEM_IMPROVEMENTS" => "Migration improvements",
  "docs/Databases/Migrations/MIGRATION_SYSTEM_REVIEW_COMPLETE" => "Review results",
  "docs/Databases/Migrations/SESSION_SUMMARY" => "Session summary",
  "docs/DeveloperDocs/Optimized-2025-02-07/Performance_optimization_analysis" => "Performance analysis",
  "docs/DeveloperDocs/Optimized-2025-02-07/Priority_2_optimizations" => "Priority 2 optimizations",
  "docs/DeveloperDocs/Optimized-2025-02-07/UI_optimization_complete" => "Interface performance",
  "docs/Design/LessCode" => "Less Code",
  "docs/Databases/FerretDB/1/VersionHistory" => "Version history",
  "docs/Upgrade/METEOR3_MIGRATION" => "Upgrade to Meteor 3.0",
  "docs/Design/TeamsOrganizations" => "Organizations / Teams",
  "docs/DeveloperDocs/AsyncAwait" => "async / await",
  "docs/DeveloperDocs/Optimized-2025-02-07" => "Performance (2025-02-07)",
  "docs/FAQ/Press" => "News about WeKan",
  "docs/Features/Admin-Panel/People/E-mail" => "Email",
  "docs/Features/Board-Sidebar/Board-Settings/Import-Export" => "Import / Export",
  # Preserve the punctuation of service and file format names in the menu
  # and breadcrumbs. Splitting the directory names turns them into prose.
  "docs/Features/Board-Sidebar/Board-Settings/Import-Export/monday-com" => "monday.com",
  "docs/Features/Board-Sidebar/Board-Settings/Import-Export/Rocket-Chat" => "Rocket.Chat",
  "docs/Features/Board-Sidebar/Board-Settings/Import-Export/Tasks-org" => "Tasks.org",
  "docs/Features/Board-Sidebar/Board-Settings/Import-Export/Teamwork" => "Teamwork.com",
  "docs/Features/Board-Sidebar/Board-Settings/Import-Export/Todo-txt" => "todo.txt",
  "docs/Features/Board-Sidebar/Board-Settings/Import-Export/ZenKit" => "Zenkit",
  "docs/Features/Cards/Subtask-Settings" => "Subtasks settings",
  "docs/Features/Cards/Cover" => "Cover image",
  "docs/Features/Cards/CustomFields" => "Custom Fields",
  "docs/Features/DragDrop" => "Drag and drop",
  "docs/Features/DragDrop/Drag-Drop" => "How to use it",
  "docs/Features/DragDrop/dragdrop" => "Files",
  "docs/Features/Lists/WipLimit" => "WIP Limits",
  "docs/Features/Login-Page/Passwordless" => "Passwordless login",
  "docs/Features/Login-Page/Two-Factor-Authentication" => "Two-Factor Authentication",
  "docs/Features/Multi-Selection" => "Multi-Selection",
  "docs/Features/Pages/Starred" => "Bookmarks",
  "docs/Security/brute-force-protection" => "Sign-in protection",
  "docs/Security/gh" => "GitHub reports",
  # The report filenames remain in the URLs and on disk.
  "docs/Security/PerUserDataAudit2025-12-23" => "User data audit (2025-12-23)",
  "docs/Security/PerUserDataAudit2025-12-23/ARCHITECTURE_IMPROVEMENTS" => "Storage improvements",
  "docs/Security/PerUserDataAudit2025-12-23/COMPLETION_SUMMARY" => "Completed work",
  "docs/Security/PerUserDataAudit2025-12-23/CURRENT_STATUS" => "Audit status",
  "docs/Security/PerUserDataAudit2025-12-23/DATA_PERSISTENCE_ARCHITECTURE" => "Storage architecture",
  "docs/Security/PerUserDataAudit2025-12-23/EXECUTIVE_SUMMARY" => "Key findings",
  "docs/Security/PerUserDataAudit2025-12-23/FIXES_CHECKLIST" => "Applied fixes",
  "docs/Security/PerUserDataAudit2025-12-23/IMPLEMENTATION_GUIDE" => "Implementation guide",
  "docs/Security/PerUserDataAudit2025-12-23/IMPLEMENTATION_SUMMARY" => "Implementation summary",
  "docs/Security/PerUserDataAudit2025-12-23/PERSISTENCE_AUDIT" => "Storage audit",
  "docs/Security/PerUserDataAudit2025-12-23/QUICK_REFERENCE" => "Quick reference",
  "docs/Security/PerUserDataAudit2025-12-23/QUICK_START" => "Quick start",
  "docs/Security/PerUserDataAudit2025-12-23/SCHEMA_CHANGES_VERIFICATION" => "Schema verification",
  "docs/Features/Admin-Panel/Settings/Security" => "Admin Panel / Security",
  "docs/Features/Member-Settings/Passkeys" => "Member Settings / Passkeys",
  "docs/Features/Member-Settings/SQRL" => "Member Settings / SQRL",
  "docs/Features/Member-Settings/Notifications" => "Member Settings",
  "docs/Features/Board-Sidebar/Board-Settings/Notifications" => "Board Settings",
  "docs/Features/Admin-Panel/People/Notifications" => "Admin Panel",
  "docs/Features/Member-Settings/Date" => "Date format",
  "docs/Features/Features" => "Features by menu"
}.freeze

def menu_trails(paths, children)
  parents = paths.to_h { |path| [path, File.dirname(path)] }
  TOPICS.each do |topic, entries|
    parent = topic == "docs" ? topic : "docs/#{topic}"
    next unless parents.key?(parent)
    entries.each do |entry|
      path = "docs/#{entry}"
      next unless parents.key?(path)
      children[parents.fetch(path)].delete(path)
      children[parent] << path
      parents[path] = parent
    end
  end
  paths.to_h do |path|
    trail = [path]
    until trail.first == "docs"
      parent = parents.fetch(trail.first)
      abort "Circular documentation menu for #{path}" if trail.include?(parent)
      trail.unshift(parent)
    end
    [path, trail]
  end
end

# Group historical material where it was published, keeping its URL and
# breadcrumbs. Match only report collections, never live admin reports.
REPORTS = {
  "docs/Security" => /(?:-20\d\d-\d\d-\d\d$|\AFixes20|\APerUserDataAudit|\A(?:Skills|WeKanSec20|Remediation)$)/,
  "docs/Features/Accessibility" => /\A(?:Audit|Accessibility-Improvements)$/,
  "docs/Features" => /\AMenu-(?:Implementation-Audit|Audit-Results)$/,
  "docs/Features/Translations" => /(?:-Review$|\AAudit(?:-Evidence)?$|^Shared-Labels-2026-|^Transifex-2026-)/,
  "docs/Features/Board-Header/Board-Views/Charts" => /\ATime-Issue-Audit$/,
  "docs/DeveloperDocs" => /(?:-Audit$|-Audit-2026-|^Optimized-2025-|^Issues-Already-Implemented-2026-)/,
  "docs/Databases" => /\AMigrations$/,
  "docs/Design" => /\APass$/,
  "docs/Tests" => /\A\d+_2026-/
}.freeze

def branch_list(path, branches, trail)
  pattern = REPORTS[path]
  live, reports = branches.sort_by { |item| label(item).downcase }.partition { |item| !pattern || !pattern.match?(File.basename(item)) }
  items = live.map { |item| "<li>#{yield item}</li>" }
  unless reports.empty?
    expanded = reports.any? { |item| trail.include?(item) }
    links = reports.map { |item| "<li>#{yield item}</li>" }
    items << %(<li><details class="docs-archive"#{expanded ? " open" : ""}><summary>Old status reports</summary><ul>#{links.join}</ul></details></li>)
  end
  "<ul>#{items.join}</ul>"
end
