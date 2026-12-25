# Run after building the English site. Only --add-english edits the WeKan checkout.
require "fileutils"
require "json"
require "nokogiri"
require "digest"
require "set"

add = ARGV.delete("--add-english")
root = File.expand_path(ARGV.first || "../../..")
data = File.join(root, "imports/i18n/data")
source = File.join(data, "en.i18n.json")
english = JSON.parse(File.read(source))

if add
  abort "Build the website first" unless File.file?("_site/docs/index.html")
  known = english.values.map { |s| s.gsub(/[[:space:]]+/, " ").strip.downcase }.to_set
  added = {}
  pages = Dir["_site/index.html", "_site/*/index.html", "_site/maintenance-index.html"]
  # Include the directory entries that the builder generates for nested menus.
  pages.concat(Dir["_site/docs/*/**/index.html"])
  pages.sort.each do |path|
    doc = Nokogiri::HTML5(File.read(path))
    if path.start_with?("_site/docs/") && path != "_site/docs/index.html"
      doc = doc.at_css("nav.docs-index")
      doc.css("details").remove
    end
    doc.css("script, style, pre, code, kbd, samp, textarea, svg, noscript, template, [translate=no]").remove
    # The copied guides and individual advisories are publications. Collect
    # their website controls here, without importing their bodies into WeKan.
    marker = doc.xpath(".//comment()").find { |node| node.text.include?("WeKan README") }
    marker&.xpath("following-sibling::node()")&.remove
    doc.css("td").remove if path.include?("/hall-of-fame/")
    doc.xpath(".//text()|.//@alt|.//@title|.//@aria-label|.//@placeholder").each do |node|
      text = node.text.gsub(/[[:space:]]+/, " ").strip
      next unless text.match?(/[a-z]{2}/i)
      next if text.match?(%r{\A(?:https?://|[^ ]+@|[./=]|v\d|GHSA-|CVE-|\d{4}-\d\d-\d\d|WeKan[® ]*\z|xet7\z|FI\d+\z)}i)
      next if text.match?(%r{\A[\w.-]+\.(?:com|org|team|fi|net|io|png|pdf|svg|zip|json|sh)(?:/\S*)?\z}i)
      next if text.match?(/\A(?:and|of|or|on|at|with|for|by|in|to|is|from|a|an|the)\z/i)
      next unless known.add?(text.downcase)
      slug = text.downcase.scan(/[a-z0-9]+/).take(7).join("-")
      key = "wekan-fi-#{slug}"
      key += "-#{Digest::SHA256.hexdigest(text)[0, 10]}" if english.key?(key) || added.key?(key)
      added[key] = text
    end
  end
  unless added.empty?
    File.write(source, JSON.pretty_generate(english.merge(added.sort.to_h)) + "\n")
  end
  puts "Added #{added.size} English website strings"
end

FileUtils.mkdir_p("i18n/data")
files = Dir[File.join(data, "*.i18n.json")].sort
files.each { |file| FileUtils.cp(file, "i18n/data") }
stale = Dir["i18n/data/*.i18n.json"] - files.map { |file| "i18n/data/#{File.basename(file)}" }
FileUtils.rm_f(stale)
puts "Copied #{files.size} catalogs"

# Use WeKan's actual loader filenames (e.g. ca@valencia and zh_SG).
registry = File.read(File.join(root, "imports/i18n/languages.js"))
loaders = registry.scan(/"([^"]+)": \(\) => import\("\.\/data\/([^"]+)\.i18n\.json"\)/).to_h
metadata = JSON.parse(registry[/const languageMetadata = (\[.*?\n\]);/m, 1].sub(/,\s*\]\z/, "]"))
locales = {}
metadata.each do |key, code, tag, _, rtl|
  name = loaders.fetch(key)
  abort "Missing #{name} catalog" unless File.file?("i18n/data/#{name}.i18n.json")
  # Prefer the hyphenated registration when both spellings exist.
  [key, tag].each { |id| locales[id.tr("_", "-").downcase] ||= [name, rtl] }
  locales[code] ||= [name, rtl] if metadata.count { |entry| entry[1] == code } == 1
end
File.write("i18n/locales.json", JSON.pretty_generate(locales.sort.to_h) + "\n")
