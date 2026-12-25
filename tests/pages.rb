# Integration checks on the actual Pages artifact, including Linux path case.
require "nokogiri"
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
  tree = page.at_css(".docs-menu > nav") or abort "Missing tree on #{path}"
  abort "Duplicate menu above article on #{path}" if page.at_css("article > nav.docs-index ul, article > nav.docs-index details")
  abort "Section links in sidebar on #{path}" if tree.at_css(".docs-sections")
  headings = page.css("article h1[id], article h2[id], article h3[id]")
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
  expected = routes.select { |url| url != "/docs/" && route.start_with?(url) && url != route }
  expected << route if current.first.parent.name == "summary"
  abort "Wrong branches expanded on #{path}" unless expanded.sort == expected.sort &&
    parents.all? { |node| node.key?("open") }
  tree.remove
  page.css('a[href^="/docs/"], img[src^="/docs/"]').each do |node|
    url = (node["href"] || node["src"]).split(/[?#]/).first
    file = "_site" + URI::DEFAULT_PARSER.unescape(url)
    file += "index.html" if file.end_with?("/")
    abort "#{path} links to missing #{file}" unless files.include?(file)
  end
end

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
check("install/", '<pre id="version-info">WeKan ', '<span class="version-number">')
check("commercial-support/", "paypal.HostedButtons", "paypal.com/sdk/js")
check("hall-of-fame/", "Hall of Fame")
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
