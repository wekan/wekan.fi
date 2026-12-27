# Index the final artifact, including standalone reports and old API versions.
require "json"
require "set"
require "nokogiri"
require "fileutils"

def searchable_content(html)
  # Keep inline text together (including code split with <wbr>) but
  # separate paragraphs, headings and cells even in minified pages.
  html = html.gsub(%r{</(?:p|div|li|h[1-6]|pre|section|tr|th|td|summary)>|<br\s*/?>}i) { |tag| "#{tag} " }
  doc = Nokogiri::HTML5(html)
  title = doc.at_css("title")&.text.to_s.strip
  body = doc.at_css("article.documentation") || doc.at_css("body")
  body.css("script,style,svg,noscript,template,[data-search-ignore],.docs-sections,[hidden]").remove
  unless doc.at_css('script[src="/i18n/translate.js"]')
    return [title, body.text.gsub(/[[:space:]]+/, " ").strip, nil]
  end

  # Preserve complete translatable text nodes. Offsets are UTF-16 code units
  # because the worker slices JavaScript strings, including after emoji.
  skipped = body.xpath('.//*[self::code or self::pre or self::kbd or self::samp or self::textarea or self::math or @translate="no" or @contenteditable]//text()').to_set
  # Delta lengths keep repeated short labels compact in the compressed index.
  ranges = []
  text = +""
  skip = 0
  body.xpath(".//text()").each do |node|
    value = node.text.gsub(/[[:space:]]+/, " ")
    value.delete_prefix!(" ") if text.empty? || text.end_with?(" ")
    next if value.empty?
    length = value.encode("UTF-16LE").bytesize / 2
    if value == " " || skipped.include?(node)
      skip += length
    else
      ranges.push(skip, length)
      skip = 0
    end
    text << value
  end
  [title, text, ranges]
end

def build_search(output)
  dist = File.expand_path("../node_modules/@sqlite.org/sqlite-wasm/dist", __dir__)
  abort "Run npm ci --ignore-scripts before building" unless File.directory?(dist)
  texts = {}
  pages = Dir["#{output}/**/*.{html,htm}"].sort.map do |file|
    path = file.delete_prefix(output).sub(%r{/index\.html\z}, "/")
    title, text, ranges = searchable_content(File.read(file))
    # Many archived API pages differ only by a version string. Share their
    # common text across links and keep every version directly searchable.
    parts = !ranges && path.start_with?("/api/") && !text.empty? ? text.split(/(v\d+\.\d+)/) : [text]
    [path, title.empty? ? path : title, parts.map { |part| texts[part] ||= texts.size }, ranges]
  end
  dir = "#{output}/search"
  FileUtils.mkdir_p(dir)
  IO.popen(["python3", File.join(__dir__, "search-db.py"), "#{dir}/pages.sqlite.gz"], "w") do |pipe|
    JSON.dump({ pages: pages, texts: texts.keys }, pipe)
  end
  abort "Could not create search database" unless $?.success?
  FileUtils.cp(Dir["#{dist}/*.mjs", "#{dist}/sqlite3.wasm", "#{dist}/LICENSE.md"].reject { |f| f.end_with?("/node.mjs") }, dir)
  FileUtils.cp(%w[js/search.js js/search-worker.js js/search-db.mjs js/translate-text.mjs], dir)
end
