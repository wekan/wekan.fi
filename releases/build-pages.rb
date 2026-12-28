# Run from the website root with bundle exec ruby releases/build-pages.rb
require "jekyll"
require_relative "build-i18n"
require_relative "build-search"
require_relative "docs-menu"
require "nokogiri"
require "digest"
require "set"
require "uri"

OUTPUT = "_site"
CACHE = ".pages-cache"
GITHUB = "https://github.com/wekan/wekan"
MENU = {
  "" => "Home", "status" => "Status", "docs" => "Docs", "install" => "Install",
  "upgrade" => "Upgrade", "saas" => "SaaS", "app" => "App", "sponsors" => "Sponsors",
  "sponsor" => "Sponsor", "awards" => "Awards", "success" => "Success",
  GITHUB => "FLOSS Developers Only", "commercial-support" => "Private Paid Commercial Support",
  "terms" => "Terms of Service", "privacy" => "Privacy Policy", "blog" => "Blog"
}

def menu(section, up)
  MENU.map do |path, label|
    current = section == path
    href = path == GITHUB ? path : up + (path.empty? ? "" : "#{path}/")
    if current
      href = section == "docs" ? "/docs/" : "."
      label = "<b>#{label}</b>"
    end
    %(<a class="btn btn-link text-white" #{'aria-current="page" ' if current}href="#{href}">#{label}</a>)
  end.join("\n")
end

def link(url, label)
  %(<a href="#{CGI.escapeHTML(url)}">#{CGI.escapeHTML(label)}</a>)
end

def label(path)
  MENU_LABELS.fetch(path) { File.basename(path).tr("-", " ") }
end

# Mirror the menu directories. A guide and a folder may share a name
# (e.g. Subtasks.md and Subtasks/README.md, an index of illustrations).
guides = Dir["docs/**/*.md"] - ["docs/index.md"]
articles = guides.to_h { |file| [file.downcase, file.delete_suffix(".md")] }
routes = {}
guides.each do |file|
  path = file.delete_suffix(".md")
  if File.basename(path) == "README"
    path = File.dirname(path)
    article = articles["#{path.downcase}.md"]
    path = "#{article}/files" if article
  end
  routes[file] = path
end
abort "Duplicate documentation URL" unless routes.values.map(&:downcase).uniq.size == routes.size
children = Hash.new { |hash, key| hash[key] = Set.new }
routes.values.each do |path|
  until path == "docs"
    parent = File.dirname(path)
    children[parent] << path
    path = parent
  end
end
paths = (routes.values | children.keys).sort
trails = menu_trails(paths, children)
targets = {}
paths.each { |path| targets[path.downcase] = "/#{path}/" }
routes.each { |file, path| targets[file.downcase] = "/#{path}/" }
assets = {}
Dir["docs/**/*"].each do |file|
  next unless File.file?(file) && !file.end_with?(".md")
  # Keep executable examples and configuration in the source repository.
  unless File.dirname(file) == "docs" || file.match?(/\.(png|jpe?g|svg|gif|webm|ods|tsv|pdf)$/i)
    targets[file.downcase] = "#{GITHUB}.fi/blob/main/#{file}"
    next
  end
  parent = File.dirname(file)
  directory = targets.fetch(parent.downcase, "/#{parent}/")
  assets[file] = targets[file.downcase] = directory + File.basename(file)
end

# Older guides used the former website's image paths. Only infer a path
# from a filename when it identifies a single image in the snapshot.
legacy = {}
assets.values.group_by { |url| File.basename(url).downcase }.each do |name, urls|
  legacy[name] = urls.first if urls.one?
end
legacy["rclone/wekan-admin-panel.png"] = targets["docs/backup/rclone/wekan-admin-panel.png"]
legacy["wekan-admin-panel.png"] = targets["docs/features/login-page/wekan-admin-panel.png"]

def destination(url, file, targets)
  return url if url.start_with?("#")
  path, suffix = url.split(/(?=[?#])/, 2)
  return url if path.nil? || path.empty?
  if path.start_with?("#{GITHUB}/blob/main/docs", "#{GITHUB}/tree/main/docs")
    path = path.sub(%r{\A.*/(?:blob|tree)/main/}, "")
  elsif path.match?(%r{\A(?:[a-z][\w+.-]*:|/)}i)
    return url
  else
    path = File.join(File.dirname(file), path)
  end
  key = Pathname.new("/" + URI::DEFAULT_PARSER.unescape(path)).cleanpath.to_s.delete_prefix("/")
  # Some old links used Folder/Folder.md for the folder overview.
  target = targets[key.downcase]
  if !target && File.basename(key, ".md") == File.basename(File.dirname(key))
    target = targets[File.dirname(key).downcase]
  end
  if !target && key.start_with?("docs/") && File.directory?(key)
    target = "#{GITHUB}.fi/tree/main/#{key}"
  end
  target ||= "#{GITHUB}/blob/main/#{key}"
  target + suffix.to_s
end

# Break long addresses and identifiers at natural boundaries without changing
# copied text, link destinations or the words used for translation.
def table_breaks(fragment)
  fragment.css("table").each do |table|
    table.xpath(".//text()").each do |node|
      text = node.text
      next if text.length < 24
      url = text.match?(%r{\Ahttps?://\S+\z})
      if url
        parts = text.split(%r{(?<=[./?&])(?=[[:alnum:]])})
      elsif node.parent.name == "code" && !text.match?(/\s/)
        parts = text.split(%r{(?<=[./_-])|(?<=[a-z])(?=[A-Z])})
      else
        next
      end
      next if parts.size < 2
      html = parts.map { |part| CGI.escapeHTML(part) }.join("<wbr>")
      node.replace(url ? %(<span translate="no">#{html}</span>) : html)
    end
  end
end

# Keep instructions and configuration visible. Move complete reference sections
# with their original anchors, including any subsections, after the guide.
REFERENCE = ["Read more", "How the numbers are calculated", "How it works in WeKan",
             "Commits", "See also", "Related files", "In WeKan code", "Implementation details"].freeze

def fold_reference(fragment)
  details = Nokogiri::XML::Node.new("details", fragment.document)
  details["class"] = "docs-reference"
  details.inner_html = "<summary>Technical details and links</summary>"
  moving = false
  fragment.children.each do |node|
    moving = node.name == "h2" && REFERENCE.include?(node.text.strip) if %w[h1 h2].include?(node.name)
    details.add_child(node) if moving
  end
  fragment.add_child(details) if details.element_children.size > 1
end

# Include generated directory pages in the documentation tree.
def tree_item(path, trail, children)
  name = path == "docs" ? "Docs" : label(path).gsub(/\bwekan\b/i, "WeKan")
  active = path == trail.last ? ' aria-current="page"' : ""
  anchor = %(<a href="/#{CGI.escapeHTML(path)}/"#{active}>#{CGI.escapeHTML(name)}</a>)
  branches = children.fetch(path, [])
  return anchor if branches.empty?

  list = branch_list(path, branches, trail) { |child| tree_item(child, trail, children) }
  return anchor + list if path == "docs"

  expanded = trail.include?(path)
  %(<details#{expanded ? " open" : ""}><summary>#{anchor}</summary>#{list}</details>)
end

def breadcrumbs(trail)
  path = trail.last
  crumbs = trail.map { |parent| link("/#{parent}/", parent == "docs" ? "Docs" : label(parent)) }
  crumbs << link("/docs/Features/Features/", "Features by menu") unless path == "docs/Features/Features"
  %(<nav aria-label="Documentation" class="docs-index">#{crumbs.join(" / ")}</nav>)
end

def page_sections(headings)
  return "" if headings.size < 2

  items = headings.map { |h| "<li>#{link("#" + h['id'], h.text.strip.gsub(/\bWekan\b/, "WeKan"))}</li>" }
  %(<details class="docs-sections"><summary>On this page</summary><ul>#{items.join}</ul></details>)
end

# Cache the Markdown and layout stages separately. Re-resolve links and navigation against today's
# tree even when an unchanged guide gains a sibling or a link target moves.
config = Jekyll.configuration("quiet" => true)
converter = Jekyll::Converters::Markdown.new(config)
template = File.read("_layouts/default.html")
layout = Liquid::Template.parse(template)
salt = File.read("Gemfile.lock") + File.read("_config.yml") + File.read(__FILE__)
used = Set.new
converted = 0
FileUtils.mkdir_p(CACHE)
render = lambda do |file, source|
  key = Digest::SHA256.hexdigest([salt, file, source].join("\0"))
  cached = "#{CACHE}/#{key}.html"
  used << cached
  unless File.file?(cached)
    File.write(cached, converter.convert(source))
    converted += 1
  end
  File.read(cached)
end

# Always assemble a complete artifact. Deleted pages cannot survive cache restores.
FileUtils.rm_rf(OUTPUT)
FileUtils.mkdir_p(OUTPUT)
static = %w[api blog css donated featured font-awesome hall-of-fame standard-for-public-code store CNAME LICENSE]
static += Dir["*.{ico,svg,png,pdf,zip,7z,txt,html}"]
FileUtils.cp_r(static, OUTPUT)
assets.each do |file, url|
  FileUtils.mkdir_p(File.dirname(OUTPUT + url))
  FileUtils.cp(file, OUTPUT + url)
end

assembled = 0
write_page = lambda do |path, title, content|
  key = Digest::SHA256.hexdigest([salt, template, path, title, content].join("\0"))
  cached = "#{CACHE}/page-#{key}.html"
  used << cached
  dir = File.join(OUTPUT, path)
  FileUtils.mkdir_p(dir)
  unless File.file?(cached)
    up = "../" * path.split("/").size
    section = path.split("/").first.to_s
    html = layout.render!("title" => title, "content" => content, "up" => up,
                          "home" => path.empty?, "docs" => section == "docs",
                          "menu" => menu(section, up))
    File.write(cached, html)
    assembled += 1
  end
  FileUtils.cp(cached, File.join(dir, "index.html"))
end

landing = nil
Dir["index.md", "*/index.md"].each do |file|
  _, metadata, source = File.read(file).split(/^---\s*$\n?/, 3)
  title = YAML.safe_load(metadata).fetch("title")
  content = render.call(file, source)
  if file == "docs/index.md"
    landing = content
    next
  end
  write_page.call(file.delete_suffix("index.md").chomp("/"), title, content)
end

by_path = routes.invert
paths.each do |path|
  trail = trails.fetch(path)
  file = by_path[path]
  source = file ? render.call(file, File.read(file)) : ""
  fragment = Nokogiri::HTML5.fragment(source, max_tree_depth: 512)
  # Translation audits quote original translations and keys as evidence.
  # Translating those cells would change the examples being discussed.
  if path.start_with?("docs/Features/Translations/")
    literal = ["Language file name", "Translation key", "Translation local value",
               "Translation Transifex value", "Source key", "Native value", "Key",
               "Current local value", "Entry ID", "Tifinagh", "Native form"]
    fragment.css("table").each do |table|
      table.css("thead th").each_with_index do |heading, i|
        next unless literal.include?(heading.text.strip)
        table.xpath("./tbody/tr/td[#{i + 1}]").each { |cell| cell["translate"] = "no" }
      end
    end
  end
  fragment.css("a[href], img[src], video[src], source[src]").each do |node|
    attr = node.name == "a" ? "href" : "src"
    url = node[attr]
    if url.start_with?("https://wekan.fi/") && !url.start_with?("https://wekan.fi/docs/")
      old_path = url.delete_prefix("https://wekan.fi/").downcase
      node[attr] = legacy[old_path] || legacy[File.basename(old_path)] || url
    else
      node[attr] = destination(url, file, targets)
    end
  end
  if path == "docs"
    # Preserve the website's old anchors when its overview and README
    # both have a Features or Security heading.
    fragment.css("h1, h2").each do |heading|
      heading["id"] = "guide-#{heading['id']}" if %w[security features].include?(heading["id"])
    end
    fragment = Nokogiri::HTML5.fragment(landing + "<!-- WeKan README -->" + fragment.to_html)
  end
  title = path == "docs" ? "WeKan documentation" : (fragment.at_css("h1")&.text || label(path))
  table_breaks(fragment)
  fold_reference(fragment) if file && path != "docs"
  headings = fragment.css("h1[id], h2[id], h3[id]").reject { |h| h.ancestors.any? { |node| node["class"] == "docs-reference" } }
  sections = page_sections(headings)
  intro = path != "docs" && fragment.at_css("h1") ? "" : "<h1>#{CGI.escapeHTML(title)}</h1>"
  if path == "docs/API"
    # Release All maintains the current version on the archive landing page.
    api = Nokogiri::HTML5(File.read("api/index.html")).at_css("h2 a")
    tag = api&.text
    abort "Invalid current API link" unless tag&.match?(/\Av\d+(?:\.\d+){1,2}\z/) && api["href"] == "#{tag}/"
    abort "Missing API archive for #{tag}" unless File.file?("api/#{tag}/index.html")
    intro += "<h2>#{link("/api/#{tag}/", tag)}</h2>"
  end
  # A generated directory still needs content of its own when the menu is closed.
  unless file
    intro += branch_list(path, children[path], trail) { |child| link("/#{child}/", label(child)) }
  end
  content = breadcrumbs(trail) + sections + intro + fragment.to_html
  body = <<~HTML
    <details class="docs-menu" open>
      <summary>Documentation</summary>
      <nav aria-label="Docs">#{tree_item("docs", trail, children)}</nav>
    </details>
    <article class="documentation">#{content}</article>
  HTML
  write_page.call(path, "#{title} · WeKan Docs", body)
end
FileUtils.rm_f(Dir["#{CACHE}/*.html"].reject { |file| used.include?(file) })
build_translations(OUTPUT)
build_search(OUTPUT)
puts "Converted #{converted} Markdown files, rendered #{assembled} pages, assembled #{paths.size} docs pages."
