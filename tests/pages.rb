# Integration checks on the actual Pages artifact, including Linux path case.
require "nokogiri"
require "json"
require "set"
require "uri"

files = Dir["_site/**/*"].select { |path| File.file?(path) }.to_set
abort "Source leaked into Pages" if files.any? { |file| file.start_with?("_site/docs/") && file.end_with?(".md") }
pages = files.grep(%r{\A_site/docs/(?:.*/)?index.html\z})
abort "Incomplete documentation" if pages.size < Dir["docs/**/*.md"].size - 1
routes = pages.map { |path| path.delete_prefix("_site").delete_suffix("index.html") }.to_set
pages.each do |path|
  page = Nokogiri::HTML5(File.read(path))
  abort "Missing theme on #{path}" unless page.at_css("header [aria-current]")&.text == "Docs" &&
    page.at_css('link[href$="css/bootstrap.min.css"]') && page.at_css("article > nav.docs-index")
  if path.match?(%r{/docs/API/(Checklists|Integrations)/index.html$})
    article = page.at_css("article")
    abort "Wrong API page title on #{path}" unless article.at_css("h1")&.text == File.basename(File.dirname(path))
    note = article.at_css("#in-wekan-code + p")
    abort "Historical example warning hidden on #{path}" unless note && note.ancestors("details").empty? &&
      note.text.include?("older API") && (note <=> article.at_css("pre")) == -1
    if path.include?("/Checklists/")
      %w[1-checklists 2-checklist-items].each do |id|
        abort "Missing checklist anchor #{id}" unless article.at_css(%([id="#{id}"]))
      end
    end
  end
  tree = page.at_css(".docs-menu > nav") or abort "Missing tree on #{path}"
  abort "Duplicate menu above article on #{path}" if page.at_css("article > nav.docs-index ul, article > nav.docs-index details")
  abort "Section links in sidebar on #{path}" if tree.at_css(".docs-sections")
  headings = page.css("article h1[id], article h2[id], article h3[id]")
  headings = headings.reject { |h| h.ancestors.any? { |node| node["class"] == "docs-reference" } }
  if headings.size > 1
    sections = page.css("article > nav.docs-index + details.docs-sections a").map { |link| link["href"] }
    abort "Missing article sections on #{path}" unless sections == headings.map { |heading| "#" + heading["id"] }
  end
  links = tree.css('a[href^="/docs/"]')
  urls = links.map { |link| URI::DEFAULT_PARSER.unescape(link["href"]) }
  abort "Incomplete or duplicate tree on #{path}" unless urls.size == routes.size && urls.to_set == routes
  current = tree.css('a[aria-current="page"]')
  route = path.delete_prefix("_site").delete_suffix("index.html")
  abort "Wrong current page on #{path}" unless current.size == 1 && current.first["href"] == route
  parents = current.first.ancestors("details").reject { |node| node["class"] == "docs-menu" }
  expanded = tree.css("details[open] > summary > a").map { |link| link["href"] }
  crumbs = page.css("article > nav.docs-index a").map { |link| link["href"] }
  expected = crumbs.take_while { |url| url != route }.drop(1)
  expected << route if current.first.parent.name == "summary"
  abort "Wrong branches expanded on #{path}" unless expanded.sort == expected.sort &&
    parents.all? { |node| node.key?("open") }
  abort "Unrelated archive open on #{path}" if tree.css(".docs-archive[open]").any? { |archive| !parents.include?(archive) }
  tree.remove
  page.css('a[href^="/docs/"], img[src^="/docs/"]').each do |node|
    url = (node["href"] || node["src"]).split(/[?#]/).first
    file = "_site" + URI::DEFAULT_PARSER.unescape(url)
    file += "index.html" if file.end_with?("/")
    abort "#{path} links to missing #{file}" unless files.include?(file)
  end
end

# Keep query parameters and example routes intact when translating their descriptions.
formats = "_site/docs/Features/Board-Sidebar/Board-Settings/Import-Export"
tools = Nokogiri::HTML5(File.read("#{formats}/External-Tools/index.html"))
abort "Missing import options" unless tools.at_css("article #people-in-the-file") && tools.at_css("article #one-board-per-project")
split_links = Dir["#{formats}/*/index.html"].count do |file|
  File.read(file).include?('href="/docs/Features/Board-Sidebar/Board-Settings/Import-Export/External-Tools/#one-board-per-project"')
end
abort "Missing links to project split instructions" unless split_links == 51

%w[Todoist Microsoft-Planner].each do |tool|
  article = Nokogiri::HTML5(File.read("#{formats}/#{tool}/index.html")).at_css("article.documentation")
  abort "Missing field mapping in #{tool}" unless article.at_css('a[href="#what-is-kept"]') &&
    article.at_css("h3#what-is-kept + table")
end

# Only the command's ZIP suffix should use the translated plural ending.
%w[Kanri Leo Markdown Nullboard OPML Obsidian-Kanban Org-mode Tasks-org Taskwarrior Todo-txt].each do |tool|
  article = Nokogiri::HTML5(File.read("#{formats}/#{tool}/index.html")).at_css("article.documentation")
  endings = article.xpath('.//text()[normalize-space(.)="files."]')
  abort "Ambiguous archive wording in #{tool}" unless endings.size == 1 && endings.first.previous_sibling&.text == ".zip"
end
%w[ClickUp Focalboard Kanri Leo Linear Markdown MeisterTask Microsoft-Planner Notion
   Nullboard OPML Obsidian-Kanban Org-mode Pivotal-Tracker Quire Redmine Super-Productivity
   Tasks-org Taskwarrior TickTick Todo-txt Todoist monday-com].each do |tool|
  article = Nokogiri::HTML5(File.read("#{formats}/#{tool}/index.html")).at_css("article.documentation")
  code = article.css("code").map(&:text)
  path = code.find { |value| value.start_with?("POST /api/boards/import/") }
  endpoint = path&.split("/")&.last
  abort "Missing import or export route for #{tool}" unless endpoint &&
    code.include?("GET /api/boards/:boardId/export/#{endpoint}?authToken=…") &&
    code.include?("GET /api/export-all-boards/#{endpoint}?authToken=…") &&
    code.include?("&boardIds=ID1,ID2")
end

# The menu groups related guides without moving their published URLs.
tree = Nokogiri::HTML5(File.read("_site/docs/index.html")).at_css(".docs-menu")
# Old migration notes and performance reports still have incoming links.
{
  "Databases/Migrations" => "migrations",
  "Databases/Migrations/CODE_CHANGES_SUMMARY" => "key-code-changes---migration-system-improvements",
  "Databases/Migrations/MIGRATION_SYSTEM_IMPROVEMENTS" => "migration-system-improvements-summary",
  "Databases/Migrations/MIGRATION_SYSTEM_REVIEW_COMPLETE" => "wekan-migration-system---comprehensive-review-complete-",
  "Databases/Migrations/SESSION_SUMMARY" => "-migration-system-comprehensive-review---complete",
  "DeveloperDocs/Optimized-2025-02-07/Priority_2_optimizations" => "priority-2-optimizations---implementation-summary",
  "DeveloperDocs/Optimized-2025-02-07/UI_optimization_complete" => "complete-ui-performance-optimization-summary",
  "Design/LessCode" => "less-code",
  "Databases/FerretDB/1/VersionHistory" => "version-history-in-the-database-dolt-and-terminusdb-and-wekans-undo-and-redo",
  "Upgrade/METEOR3_MIGRATION" => "meteor-30-migration-guide",
  "Design/TeamsOrganizations" => "design-research-organizations-teams-and-managing-many-people",
}.each do |path, fragment|
  url = "/docs/#{path}/"
  label = tree.at_css(%(a[href="#{url}"])).text
  doc = Nokogiri::HTML5(File.read("_site#{url}index.html"))
  heading = doc.at_css("article h1")
  abort "Broken report heading for #{url}" unless heading["id"] == fragment &&
    heading.text.include?(label) && !label.include?("_")
  next unless path.start_with?("Databases/Migrations/")
  warning = doc.at_css("article blockquote strong")
  abort "Missing migration warning for #{url}" unless warning&.text&.start_with?("This system has been removed.")
end

# Report names are translated in the menu and headings. Keep existing deep links.
audit = "/docs/Security/PerUserDataAudit2025-12-23/"
{
  "ARCHITECTURE_IMPROVEMENTS/" => "wekan-persistence-architecture-improvements",
  "COMPLETION_SUMMARY/" => "completion-summary---wekan-data-persistence-architecture-update",
  "CURRENT_STATUS/" => "per-user-data-audit---current-status-summary",
  "DATA_PERSISTENCE_ARCHITECTURE/" => "wekan-data-persistence-architecture---2025-12-23",
  "EXECUTIVE_SUMMARY/" => "executive-summary---per-user-data-architecture-updates",
  "FIXES_CHECKLIST/" => "wekan-persistence-architecture---fixes-applied-checklist",
  "IMPLEMENTATION_GUIDE/" => "implementation-guide---per-board-vs-per-user-data-storage",
  "IMPLEMENTATION_SUMMARY/" => "wekan-architecture-improvements---implementation-summary",
  "PERSISTENCE_AUDIT/" => "wekan-persistence-audit-report",
  "QUICK_REFERENCE/" => "wekan-persistence-improvements---quick-reference",
  "QUICK_START/" => "quick-start---data-persistence-architecture-2025-12-23",
  "" => "per-user-data-audit-2025-12-23---complete-documentation-index",
  "SCHEMA_CHANGES_VERIFICATION/" => "schema-changes-verification-checklist",
}.each do |suffix, fragment|
  url = audit + suffix
  label = tree.at_css(%(a[href="#{url}"])).text
  doc = Nokogiri::HTML5(File.read("_site#{url}index.html"))
  heading = doc.at_css("article h1")
  abort "Broken audit heading for #{url}" unless heading["id"] == fragment &&
    heading.text.end_with?(label) && !label.include?("_") && doc.at_css("title").text.start_with?(heading.text)
end
{
  "monday-com" => "monday.com", "Rocket-Chat" => "Rocket.Chat", "Tasks-org" => "Tasks.org",
  "Teamwork" => "Teamwork.com", "Todo-txt" => "todo.txt", "ZenKit" => "Zenkit"
}.each do |directory, name|
  route = "/docs/Features/Board-Sidebar/Board-Settings/Import-Export/#{directory}/"
  abort "Wrong product name for #{directory}" unless tree.at_css(%(a[href="#{route}"]))&.text == name
end
{
  "/docs/Security/" => ["Features/Admin-Panel/Problems/Security-Report", "Features/Login-Page"],
  "/docs/Features/Accessibility/" => ["Features/Member-Settings/Change-Font", "Features/Keyboard-Shortcuts"],
  "/docs/Features/Notifications/" => ["Features/Member-Settings/Notifications", "Features/Board-Sidebar/Board-Settings/Notifications"]
}.each do |parent, children|
  group = tree.at_css(%(summary > a[href="#{parent}"])).parent.parent
  children.each do |child|
    entry = group.at_css(%(a[href="/docs/#{child}/"]))
    abort "Misplaced #{child}" unless entry && entry.ancestors(".docs-archive").empty?
  end
end
%w[Security/PerUserDataAudit2025-12-23 Features/Accessibility/Audit Features/Translations/Audit].each do |report|
  archive = tree.at_css(%(a[href="/docs/#{report}/"])).ancestors(".docs-archive").first
  abort "Missing archive for #{report}" unless archive && !archive.key?("open") &&
    archive.at_css("summary").text == "Old status reports" && !archive.parent.next_element
end
guide = Nokogiri::HTML5(File.read("_site/docs/Features/Accessibility/index.html")).at_css("article")
reference = guide.element_children.last
abort "Misplaced guide details" unless reference["class"] == "docs-reference" && !reference.key?("open") &&
  reference.at_css("#read-more") && reference.at_css("#how-it-works-in-wekan") &&
  guide.at_css("#how-to-use-it")&.parent == guide && !reference.at_css("#how-to-use-it")

def check(path, *needles)
  html = File.read("_site/#{path}index.html")
  needles.each { |needle| abort "#{path} missing #{needle}" unless html.include?(needle) }
end

abort "Misplaced section menu" unless Nokogiri::HTML5(File.read("_site/docs/index.html")).at_css(
  "article > nav.docs-index + details.docs-sections + h1"
)
check("docs/", 'href="/docs/Features/Features/"', 'id="spreadsheet-vs-kanban"', 'src="/docs/wekan-logo.svg"')
check("docs/Features/Features/", 'href="/docs/Features/Board-Sidebar/Board-Settings/"', 'href="#shared-topics"', "<table>")
check("docs/Features/Cards/Subtasks/", "A subtask is a card", 'src="/docs/Features/Cards/Subtasks/subtask-workaround-part1.png"', 'href="/docs/Features/Cards/Subtasks/files/"')
check("docs/Features/Cards/Subtasks/files/", 'href="/docs/Features/Cards/Subtasks/subtask-workaround-part1.png"')
version = File.read("version.txt").lines.first.chomp
abort "Invalid WeKan version" unless version.match?(/\AWeKan \d+(?:\.\d+)+\z/)
check("install/", %(<pre id="version-info">#{version}\n),
      %(<span class="version-number">v#{version.delete_prefix("WeKan ")}</span>))
check("commercial-support/", "paypal.HostedButtons", "paypal.com/sdk/js")
check("hall-of-fame/", "Hall of Fame")
# A translated credit must include the preposition in the same text node.
Dir["_site/hall-of-fame/**/index.html"].each do |file|
  page = Nokogiri::HTML5(File.read(file))
  page.css('th a[href$="/SECURITY.md"]').each do |link|
    label = link.text.split.join(" ")
    abort "Split disclosure label in #{file}" unless label == "Responsible Security Disclosure by" &&
      link.parent.text.strip == link.text.strip
  end
end
hall = Nokogiri::HTML5(File.read("_site/hall-of-fame/index.html"))
abort "Missing reporting links" unless hall.css(".reporting a").map { |link| link["href"] } == [
  "https://github.com/wekan/wekan/blob/main/SECURITY.md",
  "https://github.com/wekan/wekan.fi/blob/main/hall-of-fame/Audit-Stars.md",
  "https://github.com/wekan/wekan.fi/blob/main/hall-of-fame/Audit-Icons.md",
  "https://github.com/wekan/wekan/security/advisories"
]

check("api/", "WeKan API")
puts "Checked #{pages.size} documentation pages and local links."

# The API menu is generated from a directory without its own Markdown file.
current = Nokogiri::HTML5(File.read("_site/api/index.html")).at_css("h2 a")
api = Nokogiri::HTML5(File.read("_site/docs/API/index.html"))
guide = api.at_css("article > h1 + h2 a")
abort "API link must follow the API title" unless api.at_css("article > h1")&.text == "API" &&
  guide && guide.text == current.text && guide["href"] == "/api/#{current['href']}"
abort "Missing versioned API reference" unless files.include?("_site#{guide['href']}index.html") &&
  files.include?("_site#{guide['href']}wekan.yml")

# Column labels and language names are translatable. The evidence itself
# must stay literal both on the page and in the search translation ranges.
audit = Nokogiri::HTML5(File.read("_site/docs/Features/Translations/Audit-Evidence/index.html"))
rows = audit.css("table").select { |table| table.at_css("th")&.text == "Language file name" }
abort "Missing translation evidence tables" if rows.empty?
rows.each do |table|
  cells = table.css("tbody tr").first.css("td")
  abort "Unexpected translation evidence columns" unless cells.map { |td| td["translate"] } == ["no", nil, "no", "no", "no", nil]
end

meteor = Nokogiri::HTML5(File.read("_site/docs/API/Code/index.html"))
%w[1-adding-api 2-api-code 3-login-to-api-as-json 4-use-python3-cli-to-login-to-api-and-do-rest-api-action 4-api-docs].each do |id|
  abort "Lost Meteor API link #{id}" unless meteor.at_xpath("//h3[@id='#{id}']")
end
python = Nokogiri::HTML5(File.read("_site/docs/API/New-card-with-Python3-and-REST-API/index.html"))
commands = python.css("article pre code").map(&:text).join
abort "Outdated Python setup" unless commands.include?("python -m pip install requests") && !commands.include?("wekan.py")
abort "Missing card example" unless commands.include?("python api.py request POST /api/boards/BOARDID/lists/LISTID/cards --json-file card.json")
abort "Missing swimlane ID" unless commands.include?('"swimlaneId": "SWIMLANEID"')

rfid = Nokogiri::HTML5(File.read("_site/docs/API/RFID/index.html"))
reader = rfid.css("article pre code").map(&:text).join
['os.environ["WEKAN_API_TOKEN"]', 'quote(tag, safe="")', 'if not etag:', '"If-Match": etag'].each do |part|
  abort "Missing RFID example step #{part}" unless reader.include?(part)
end
optional = Nokogiri::HTML5(File.read("_site/docs/API/Optional-APIs/index.html"))
abort "Missing Trello label removal path" unless optional.css("article code").any? { |el| el.text.include?("cards/{id}/idLabels/{labelId}") }

rules = Nokogiri::HTML5(File.read("_site/docs/API/Rules/index.html"))
trigger_rows = rules.css("#trigger-activitytype-values + table tbody tr")
abort "Expected 25 activity triggers" unless trigger_rows.size == 25
trigger_fields = trigger_rows.to_h do |row|
  kind, event, fields = row.css("td")
  abort "Missing trigger label" if event.text.strip.empty?
  [kind.text, fields.css("code").map(&:text)]
end
abort "Duplicate trigger" unless trigger_fields.size == trigger_rows.size
abort "Incorrect move fields" unless trigger_fields["moveCard"] == %w[boardId listName oldListName userId swimlaneName cardTitle]
abort "Incorrect comment fields" unless trigger_fields["addComment"] == %w[boardId userId cardTitle]
%w[joinAssignee unjoinAssignee].each do |kind|
  abort "Incorrect assignee fields" unless trigger_fields[kind] == %w[boardId username userId]
end
%w[a-startAt a-endAt a-dueAt a-receivedAt].each do |kind|
  abort "Incorrect date fields" unless trigger_fields[kind] == %w[boardId userId]
end

{"members" => "removeMember", "assignees" => "removeAssignee"}.each do |section, action|
  rows = rules.css("##{section} + table tbody tr")
  removals = rows.map { |row| row.css("td code").map(&:text) }.select { |pair| pair.last == "*" }
  abort "Wrong wildcard removal for #{section}" unless removals == [[action, "*"]]
end
example = rules.at_css("#full-example-issue-2674-workflow + p + div pre code")
abort "Missing card move rules" unless example && example.text.include?('"listName": "Doing"') &&
  example.text.include?('"oldListName": "Doing"')

# Without a blank line after a heading Kramdown turns the whole table into
# a paragraph and the column names disappear from the translation index.
{"REST-API" => 39, "User" => 11, "Attachments" => 2}.each do |guide, count|
  page = Nokogiri::HTML5(File.read("_site/docs/API/#{guide}/index.html"))
  tables = page.css("article.documentation table")
  abort "Missing API tables in #{guide}" unless tables.size == count
  tables.each do |table|
    columns = table.css("thead th").size
    abort "Malformed table in #{guide}" unless columns >= 3 && table.css("tbody tr").all? { |row| row.css("td").size == columns }
  end
  if guide == "REST-API"
    %w[Cards Admin-Panel].each do |section|
      attachment_page = Nokogiri::HTML5(File.read("_site/docs/Features/#{section}/Attachments/index.html"))
      defaults = attachment_page.css("article tbody tr").filter_map do |row|
        cells = row.css("td").map(&:text)
        [cells.first, cells.last] if cells.first&.start_with?("ATTACHMENTS_RETENTION_", "ATTACHMENTS_PURGE_")
      end.to_h
      expected = {
        "ATTACHMENTS_RETENTION_DAYS" => "0", "ATTACHMENTS_RETENTION_MODE" => "uploaded",
        "ATTACHMENTS_PURGE_DELETED_AFTER_DAYS" => "0", "ATTACHMENTS_RETENTION_DRY_RUN" => "false",
        "ATTACHMENTS_RETENTION_MAX_PER_RUN" => "1000"
      }
      abort "Wrong attachment retention defaults on #{section}" unless defaults == expected
    end
    fields = page.at_css("h1#board-settings-card-field-order-1").at_xpath("following-sibling::table[1]")
    keys = fields.css("tbody tr").map { |row| row.at_css("td code").text }
    expected_keys = %w[labels date members card time customFields vote poker description scrum checklists subtasks attachments comments]
    abort "Wrong card section keys" unless keys == expected_keys
    read, update = fields.xpath("following-sibling::div[contains(@class,'language-json')]").first(2).map do |example|
      JSON.parse(example.at_css("code").text)
    end
    abort "Incorrect card field defaults" unless read == { "keys" => keys, "cardFieldOrder" => keys }
    order = %w[description labels date]
    abort "Incorrect card field update" unless update == { "keys" => keys, "cardFieldOrder" => order + (keys - order) }
    view = page.at_css("h2#set-the-board-view-settings").xpath("following-sibling::table")[1]
    params = view.css("tbody tr").map { |row| row.at_css("td code").text }
    abort "Missing board view parameter" unless params == %w[boardViewSettings defaultPublicBoardView defaultPrivateBoardView boardViewOrder autoWidth defaultListWidth]
    %w[wekan-rest-api production-security-concerns login authentication-with-username
       authentication-with-email example-call---as-json logout].each do |id|
      abort "Missing REST login anchor #{id}" unless page.at_css("article ##{id}")
    end
    login = page.at_css("h2#example-call---as-json").at_xpath("following-sibling::div[contains(@class,'language-json')][1]")
    factor = JSON.parse(login.at_css("code").text)
    abort "Invalid second factor" unless factor.keys.sort == %w[code password username] && factor["code"].match?(/^[0-9]{6}$/)
    logout = page.css("article pre code").map(&:text).select { |code| code.include?("/users/logout") }
    abort "Missing logout examples" unless logout.size == 2 && logout.all? { |cmd| cmd.include?("-X POST") && cmd.include?("Authorization: Bearer $WEKAN_API_TOKEN") }
    abort "Unexpected logout scope" if logout.first.include?('"all"') || !logout.last.include?('{"all":true}')
    abort "Missing api.py examples" unless page.at_css("h1#call-any-rest-route-from-apipy")
    revisions = page.at_css("h2#revisions-for-rest-writes")
    abort "Missing revision instructions" unless revisions
    writes, errors = revisions.xpath("following-sibling::table").first(2)
    routes = writes.css("tbody tr").map { |row| row.css("td").map(&:text) }
    board = "/api/boards/:boardId"
    card = "#{board}/lists/:listId/cards/:cardId"
    expected = [
      ["PUT", "#{board}/title", board],
      ["DELETE", "#{board}/labels/:labelId", board],
      *%w[boardViewSettings lists/:listId swimlanes/:swimlaneId].map { |path| ["PUT", "#{board}/#{path}", "#{board}/#{path}"] },
      ["PUT", card, "/api/cards/:cardId"],
      ["POST", "#{card}/customFields/:customFieldId", "/api/cards/:cardId"]
    ]
    label = page.at_css("h2#delete-a-board-label")
    abort "Missing label deletion section" unless label
    label_routes = label.xpath("following-sibling::p[1]//code").map(&:text)
    abort "Wrong label revision" unless label_routes == ["GET #{board}", "DELETE #{board}/labels/:labelId"]
    lane = page.at_css("h2#share-a-list-across-swimlanes")
    abort "Missing shared lists section" unless lane
    lane_routes = lane.xpath("following-sibling::ul[1]//code").map(&:text)
    abort "Wrong list routes" unless lane_routes == ["POST #{board}/lists", "PUT #{board}/lists/:listId"]
    payloads = [2, 4].flat_map { |n| lane.xpath("following-sibling::p[#{n}]/code").map { |code| JSON.parse(code.text) } }
    abort "Invalid list swimlane examples" unless payloads == [nil, "", "SWIMLANEID"].map { |value| { "swimlaneId" => value } }
    abort "Wrong revision source" unless routes == expected
    codes = errors.css("tbody tr").map { |row| row.css("td").first(2).map(&:text) }
    abort "Incorrect revision errors" unless codes == [%w[428 revision-required], %w[400 invalid-revision], %w[412 revision-conflict]]
    %w[board-domain-sharing globaladmin-settings board-settings-card-field-order
       board-settings-board-view admin-panel-problems admin-panel-oauth-login-providers-and-passwordless].each do |id|
      abort "Lost REST index or section #{id}" unless page.at_css("h3##{id}") && page.at_css("h1##{id}-1")
    end
    summary = page.at_css("h2#problems-overview")
    reports = page.at_css("h2#problem-stream")
    streams = %w[security speed tests cpu ram disk database integrity mail]
    overview = JSON.parse(summary.at_xpath("following-sibling::div[.//pre/code][2]//code").text)
    abort "Wrong problem reports in overview" unless overview["streams"] == streams
    params = reports.xpath("following-sibling::ul[1]/li")
    abort "Wrong report list" unless params.first.css("code").map(&:text) == [":stream", *streams]
    abort "API report must be read only" unless params[1].at_css("code").text == "api" && params[1].text.include?("Read Only")
    abort "Wrong report paging" unless params.drop(2).map { |li| li.css("code").map(&:text) } == [%w[limit 50], %w[skip 0], ["search"]]
    oauth = page.at_css("h2#get-oauth-provider-settings")
    sources = JSON.parse(oauth.at_xpath("following-sibling::div[.//pre/code][2]//code").text)
    abort "OAuth responses may only describe secrets" unless sources.fetch("providers").values.all? { |provider| provider.fetch("secret").keys.sort == %w[hasValue source] }
    %w[list-deleted-attachments soft-delete-an-attachment restore-an-attachment
       list-board-domains add-a-board-domain remove-a-board-domain get-settings update-settings
       get-the-card-field-order set-the-card-field-order get-the-board-view-settings set-the-board-view-settings
       problems-overview problem-stream acknowledge-a-stream get-oauth-provider-settings update-an-oauth-provider passwordless].each do |id|
      link = page.at_css("article table a[href='##{id}']")
      abort "REST summary and heading differ for #{id}" unless link && link.text == page.at_css("h2##{id}")&.text
    end
  end
  if guide == "Attachments"
    upload, download = tables.map { |table| table.css("tbody tr").map { |row| row.css("td").map(&:text) } }
    abort "Missing attachment transfer formats" unless upload.size == 2 && download.size == 2
    abort "Wrong attachment upload parameters" unless upload[0][1].include?("cardId=C") &&
      upload[1][0] == "application/json" && upload[1][2].include?("fileData")
    abort "Wrong attachment download format" unless download[0][0].end_with?("?raw=1") &&
      download[0][2].include?("Content-Disposition: attachment") && download[1][2] == "base64Data"
    next
  end
  if guide == "User"
    examples = page.css("article.documentation pre code").map(&:text).join
    abort "Sensitive user fields in examples" if examples.match?(/"services"|"bcrypt"|"loginTokens"/)
    next
  end
  api_routes = page.css("article.documentation tbody tr").map do |row|
    method, url, link = row.css("td")
    [method.text, url.text, link.at_css("a")&.[]("href")]
  end
  [
    ["GET", "cards", "Cards/#synchronize-the-cards-on-a-board"],
    ["PUT", "cards/bulk", "Cards/#update-cards-in-bulk"],
    ["PUT", "cards/:cardId/assignee-effort/:assigneeId", "Cards/#per-assignee-effort"],
    ["POST", "lists/:listId/cards/:cardId/customFields/:customFieldId", "Custom-Fields/#update-a-card"],
    ["POST", "lists/:listId/archive", "Lists/#archive-and-restore-a-list"],
    ["POST", "lists/:listId/unarchive", "Lists/#archive-and-restore-a-list"],
  ].each do |method, route, target|
    abort "Missing API route #{method} #{route}" unless api_routes.include?([method, "/api/boards/:boardId/#{route}", "/docs/API/#{target}"])
  end
  %w[list swimlane].each do |kind|
    link = page.at_css("td a[href='/docs/API/Cards/#retrieve-cards-by-#{kind}-id']")
    row = link&.ancestors("tr")&.first
    abort "Wrong card query for #{kind}" unless row && row.css("td").first(2).map(&:text) == ["GET", "/api/boards/:boardId/#{kind}s/:#{kind}Id/cards"]
    abort "Missing sync reference for #{kind}" unless row.at_css("a[href='/docs/API/Cards/#fields-for-syncing']")
  end
  %w[User Boards Cards].each do |target|
    guide_page = Nokogiri::HTML5(File.read("_site/docs/API/#{target}/index.html"))
    links = page.css("article.documentation td a[href^='/docs/API/#{target}/#']")
    abort "Missing links to #{target}" if links.empty?
    links.each do |link|
      anchor = link["href"].split("#").last
      abort "Broken API link #{link['href']}" unless guide_page.at_css("##{anchor}")
    end
  end
  anchors = page.css('article.documentation td a[href^="#"]')
  abort "API summary fragment links left the guide" unless anchors.size == 20
  %w[login logout].each do |action|
    link = anchors.find { |item| item["href"] == "##{action}" }
    row = link&.ancestors("tr")&.first
    abort "Wrong API route for #{action}" unless row && row.css("td").first(2).map(&:text) == ["POST", "/users/#{action}"]
  end
  anchors.each do |link|
    abort "Missing API section #{link['href']}" unless page.at_css(link['href'])
  end
  page.css('article.documentation td a[href^="/docs/"]').each do |link|
    path, id = link["href"].split("#", 2)
    next unless id
    destination = Nokogiri::HTML5(File.read("_site#{path}index.html"))
    abort "Missing API target #{link['href']}" unless destination.at_css("##{id}")
  end
end
