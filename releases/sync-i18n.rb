# Run after building the English site. Only --add-english edits the WeKan checkout.
require "json"
require "digest"
require "set"

add = ARGV.delete("--add-english")
root = File.expand_path(ARGV.first || "../../..")
data = File.join(root, "imports/i18n/data")
source = File.join(data, "en.i18n.json")
english = JSON.parse(File.read(source))

if add
  require "nokogiri"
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

# Use the same one-way export as WeKan Release All.
exec("python3", File.join(root, "releases/translations/sync-website.py"), Dir.pwd)
