# Run in the website checkout. Website-only English and translations live here.
require "json"
require "digest"
require "set"

unless ARGV.delete("--add-english")
  root = File.expand_path(ARGV.first || "../../..")
  exec("python3", File.join(root, "releases/translations/sync-website.py"), Dir.pwd)
end

require "nokogiri"
abort "Build the website first" unless File.file?("_site/docs/index.html")
source = "i18n/data/en.i18n.json"
english = JSON.parse(File.read(source))
known = english.values.map { |s| s.gsub(/[[:space:]]+/, " ").strip.downcase }.to_set
added = {}
collect = lambda do |value|
  text = value.gsub(/[[:space:]]+/, " ").strip
  next unless text.match?(/[a-z]{2}/i)
  # Leave URLs, email addresses, file paths and identifiers alone.
  next if text.match?(%r{\A(?:https?://\S+|\S+@\S+|[./]\S+|v?\d[\d.-]*|(?:GHSA|CVE)-\S+|[0-9a-f]{7,}|(?-i:[A-Z0-9_]+)|WeKan[® ]*|xet7)\z}i)
  next if text.match?(%r{\A[\w.-]+\.(?:com|org|team|fi|net|io|png|pdf|svg|zip|json|sh)(?:/\S*)?\z}i)
  next if text.match?(/\A(?:and|of|or|on|at|with|for|by|in|to|is|from|a|an|the)\z/i)
  next unless known.add?(text.downcase)
  # Stable even if an earlier page is inserted or renamed.
  key = "wekan-fi-text-#{Digest::SHA256.hexdigest(text)[0, 20]}"
  abort "Website source key collision: #{key}" if english.key?(key) || added.key?(key)
  added[key] = text
end

Dir["_site/**/*.html"].sort.each do |path|
  next if path.match?(%r{\A_site/api/[^/]+/}) # Standalone Redoc archives
  html = File.read(path)
  next unless html.include?('/i18n/translate.js')
  doc = Nokogiri::HTML5(html)
  doc.css('script,style,noscript,template,code,pre,kbd,samp,textarea,svg,math,[translate="no"],[contenteditable]').remove
  doc.xpath("//text()|//@alt|//@title|//@aria-label|//@placeholder").each { |node| collect.call(node.text) }
end

# Keep existing guide translations addressable even if a guide has moved.
Dir["i18n/docs/*.json"].sort.each do |path|
  JSON.parse(File.read(path)).each_value { |entries| entries.each_key(&collect) }
end
unless added.empty?
  File.write(source, JSON.pretty_generate(english.merge(added.sort.to_h)) + "\n")
end
puts "Added #{added.size} English website strings"
