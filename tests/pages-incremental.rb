# Exercise the real builder in a small standalone site, with a miniature API archive.
require "tmpdir"
require "json"
require "fileutils"
require "open3"

root = File.expand_path("..", __dir__)
Dir.mktmpdir("pages-test-") do |dir|
  Dir.chdir(dir) do
    FileUtils.cp(%w[Gemfile.lock _config.yml CNAME LICENSE].map { |f| File.join(root, f) }, ".")
    FileUtils.cp_r(File.join(root, "_layouts"), ".")
    FileUtils.cp_r(File.join(root, "js"), ".")
    FileUtils.mkdir_p("i18n/data")
    # Keep the real label maps and their catalog keys together in the test site.
    %w[label-variants.json label-lists.json data/en.i18n.json data/fi.i18n.json].each do |file|
      FileUtils.cp(File.join(root, "i18n", file), "i18n/#{file}")
    end
    File.write("i18n/locales.json", '{"fi":["fi",false]}')
    FileUtils.mkdir_p(%w[api blog css donated featured font-awesome hall-of-fame standard-for-public-code store docs/Group])
    File.write("docs/index.md", "---\ntitle: Docs\n---\n\n## Overview\n")
    File.write("docs/README.md", "[Guide](Group/Guide.md#test)\n\n🌍 **Home** and `Example`\n\n`view` in `header.jade` in `Node.js`")
    FileUtils.mkdir_p("i18n/docs")
    File.write("i18n/docs/fi.json", JSON.generate({
      "@source-file" => { "in" => "tiedostossa" },
      "*" => { "Example" => "Esimerkki" },
      "/docs/" => { "Home" => "Kotisivu", "and" => "ja" }
    }))
    file = "docs/Group/Guide.md"
    url = "https://example.org/path/with/a/long/address"
    code = "models/longExampleIdentifier.js"
    File.write(file, "# Test\n\nOriginal\n\nURL | Code\n--- | ---\n#{url} | `#{code}`\n")
    build = lambda do |count, pages|
      output, status = Open3.capture2e(RbConfig.ruby, File.join(root, "releases/build-pages.rb"))
      abort output unless status.success? && output.include?("Converted #{count} Markdown files, rendered #{pages} pages,")
    end
    check_search = lambda do |path, text, removed|
      output, status = Open3.capture2e("node", File.join(root, "tests/search.mjs"), path, text, removed)
      abort output unless status.success?
    end
    build.call(3, 3)
    check_search.call("/docs/Group/Guide/", "Original", "Updated")
    # The same text node introduces a filename and a runtime name.
    # Only the filename should use the Finnish file reference translation.
    output, status = Open3.capture2e("node", File.join(root, "releases/translation-coverage.mjs"), "fi", "/docs/", "100")
    abort output unless status.success?
    gaps = output.lines.drop(2).map { |line| JSON.parse(line) }
    abort "Wrong coverage for file references" unless gaps.find { |gap| gap["key"] == "in" }&.fetch("words") == 1
    require "nokogiri"
    table = Nokogiri::HTML5(File.read("_site/docs/Group/Guide/index.html")).at_css("table")
    abort "Bad table wrapping" unless table.at_css("span[translate=no] wbr") && table.at_css("code wbr") &&
      table.css("td").map(&:text) == [url, code] && !table.at_css("th wbr")
    build.call(0, 0)
    finnish = JSON.parse(File.read("i18n/data/fi.i18n.json"))
    finnish["home"] = "Etusivu"
    File.write("i18n/data/fi.i18n.json", JSON.generate(finnish))
    build.call(0, 0)
    abort "Stale translation" unless JSON.parse(File.read("_site/i18n/fi.json"))["Home"] == "Etusivu"
    File.write(file, "# Test\n\nUpdated")
    build.call(1, 1)
    check_search.call("/docs/Group/Guide/", "Updated", "Original")
    abort "Stale page" unless File.read("_site/docs/Group/Guide/index.html").include?("Updated")
    abort "Missing link" unless File.read("_site/docs/index.html").include?("/docs/Group/Guide/#test")
    File.rename(file, "docs/Group/Renamed.md")
    build.call(1, 3)
    check_search.call("/docs/Group/Renamed/", "Updated", "Original")
    abort "Deleted page retained" if File.exist?("_site/docs/Group/Guide")
    abort "Stale index" unless File.read("_site/docs/Group/index.html").include?("/docs/Group/Renamed/")
    File.open("_layouts/default.html", "a") { |f| f.puts "<!-- updated -->" }
    build.call(0, 3)

    FileUtils.mkdir_p("docs/API")
    File.write("docs/API/Cards.md", "# Cards")
    %w[v9.57 v13.90].each_with_index do |version, i|
      FileUtils.mkdir_p("api/#{version}")
      File.write("api/#{version}/index.html", "API")
      File.write("api/index.html", %(<h2><a href="#{version}/">#{version}</a></h2>))
      # Changing only the API landing link updates one generated page.
      # Adding a category changes the tree on every guide.
      build.call(i.zero? ? 1 : 0, i.zero? ? 5 : 1)
      api = File.read("_site/docs/API/index.html")
      abort "Stale API reference" unless api.include?(%(<h1>API</h1><h2><a href="/api/#{version}/">#{version}</a>))
    end
    File.delete("docs/Group/Renamed.md")
    output, status = Open3.capture2e(RbConfig.ruby, File.join(root, "releases/build-pages.rb"))
    abort output unless status.success?
    check_search.call("/api/v13.90/", "API", "Updated")
  end
end
puts "Incremental builds, updated navigation, deleted URLs and layout changes passed."
