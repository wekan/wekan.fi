# Produce small, same-origin dictionaries from the checked-in WeKan snapshot.
# The static HTML stays English even if a translation changes.
require "json"
require "nokogiri"
require "fileutils"
require "set"
require "strscan"

def build_translations(output)
  locales = JSON.parse(File.read("i18n/locales.json"))
  script = File.read("js/translate.js").sub("/* generated locales */ {}") { JSON.generate(locales) }
  # Inline the shared helper so translating a page still needs just one script.
  script.sub!("/* shared translator */") { File.read("js/translate-text.mjs").sub("export function", "function") }
  FileUtils.mkdir_p("#{output}/i18n")
  File.write("#{output}/i18n/translate.js", script)

  # Standalone publications don't use the shared Markdown layout. Leave the
  # versioned, externally generated Redoc archive completely untouched.
  standalone = Dir["#{output}/hall-of-fame/**/index.html", "#{output}/standard-for-public-code/index.html",
                   "#{output}/maintenance-index.html", "#{output}/api/index.html"]
  standalone.each do |path|
    html = File.read(path).sub(%r{</head>}i, %(<script defer src="/i18n/translate.js"></script>\n</head>))
    File.write(path, html)
  end

  english = JSON.parse(File.read("i18n/data/en.i18n.json"))
  candidates = Hash.new { |hash, text| hash[text] = [] }
  english.each do |key, value|
    # Prose is sparse. Process only translated keys for each locale below.
    next if key.start_with?("wekan-fi-text-")
    text = value.gsub(/[[:space:]]+/, " ").strip
    # The 3D label also completes translated menu paths in the board guide.
    next unless text.match?(/[a-z]{2}/i) || key == "board-view-3d"
    # Leave ambiguous prepositions alone. The lowercase conjunctions between
    # linked labels have their own translations in the WeKan catalog.
    next if text.match?(/\A(?:of|on|at|with|for|by|in|to|is|from|as|if|do|an|the)\z/i)
    next if text.match?(%r{__\S+__|%(?:\d+\$)?[a-zA-Z]|</?\w|\Ahttps?://})
    candidates[text.downcase] << key
  end
  # Resolve duplicate English labels consistently, preferring "lists" to a
  # context-specific key such as "board-view-lists".
  matches = {}
  menu_parts = Set.new
  ranked_keys = lambda do |text, keys|
    keys.sort_by do |key|
      [english[key] == text ? 0 : 1, key == text.downcase.tr(" ", "-") ? 0 : 1, key.length]
    end
  end
  variants = Hash.new { |hash, text| hash[text] = Set.new }
  pages = Dir["#{output}/index.html", "#{output}/*/index.html", "#{output}/docs/**/index.html"]
  (pages | standalone).each do |path|
    doc = Nokogiri::HTML5(File.read(path))
    doc.css("script, style, pre, code, kbd, samp, textarea, svg, noscript, template, [translate=no]").remove
    doc.xpath("//text()|//@alt|//@title|//@aria-label|//@placeholder").each do |node|
      text = node.text.gsub(/[[:space:]]+/, " ").strip
      next if text.empty?
      folded = text.downcase
      next unless variants[folded].add?(text)
      # Some actions only appear in headings, sometimes as a pair.
      if (actions = text[/\A(?:Card|List|Swimlane) menu \/ (.+)\z/, 1])
        menu_parts.merge(actions.split(", "))
      end
      if text.include?(" → ") && path.start_with?("#{output}/docs/")
        text.split(%r{ → | / }).each do |part|
          menu_parts << part
          pair = part.match(/\A([^()]+) \(([^()]+)\)\z/)
          menu_parts.merge(pair.captures) if pair
        end
      end
      next if %w[and or].include?(folded) && text != folded
      keys = candidates.fetch(folded, nil)
      # A trailing colon is often outside the label in the app catalog.
      keys ||= candidates.fetch(folded.delete_suffix(":"), nil) if text.end_with?(":")
      next unless keys
      matches[text] = ranked_keys.call(text, keys)
    end
  end

  # A menu name may otherwise occur only in lowercase in running text.
  ["Card menu", "List menu", "Swimlane menu"].each { |name| variants[name.downcase] << name }
  menu_keys = {}
  menu_parts.each do |part|
    keys = candidates.fetch(part.downcase, nil)
    next unless keys
    # In a board menu, Duplicate is the command, not the resulting copy.
    menu_keys[part] = ranked_keys.call(part, keys)
    menu_keys[part].sort_by! { |key| key == "blockly-SHORTCUTS_DUPLICATE" ? 0 : 1 } if part == "Duplicate"
  end

  # Match only complete advisory labels. Keep the published spelling of
  # release candidates, ranges and CVSS scores in both the page and search.
  version = /v\d+(?:\.\d+)+(?:-rc\d+)?/
  affected = /\A(?<score>CVSS: [\d.]+ — )?Affected WeKan (?<versions>#{version}(?: ?- ?#{version})?)(?<scope> and earlier through the current release| and earlier| and later)?(?:; (?<fix>fixed at(?: the upcoming WeKan release)?))?\z/
  templates = english.select { |_, value| value.start_with?("Affected WeKan __version__") }.invert
  advisories = {}
  variants.each_value do |spellings|
    spellings.each do |label|
      match = affected.match(label)
      next unless match
      key = templates["Affected WeKan __version__#{match[:scope]}"]
      advisories[label] = [key, match] if key
    end
  end

  # Bold health and financial categories split some comma-separated cells
  # into several text nodes. Keep the separators on their original sides.
  inventory = "/docs/Compliance/Data-Inventory/"
  # Reuse the translated count phrases when the generated inventory grows.
  summary = "#{output}#{inventory}index.html"
  totals = File.file?(summary) && File.read(summary).match(
    %r{<strong>(\d+ collections)</strong>(, \d+ of them with personal data\.)}
  )
  category_lists = {}
  variants.each_value do |spellings|
    spellings.each do |text|
      next unless text.include?(",") && text.match?(/\A(?:, )?(?:identity|contact|network|usage|content|auth)(?:, (?:identity|contact|network|usage|content|auth))*,?\z/)
      category_lists[text] = text.scan(/[a-z]+/)
    end
  end

  # Inline links and emphasis leave punctuation on adjacent label text nodes.
  label_variants = JSON.parse(File.read("i18n/label-variants.json"))
  label_variants.select! { |text, _| variants.fetch(text.downcase, []).include?(text) }

  # Only compose reviewed lists of UI labels. The keys distinguish chart
  # names and dependency verbs from keyboard keys and Blockly blocks.
  label_lists = {}
  JSON.parse(File.read("i18n/label-lists.json")).each do |source, keys|
    # Consume each full label first. In "Drag and drop, collapse", for
    # example, "and" belongs to the first label and only the comma joins them.
    scanner = StringScanner.new(source)
    prefix = scanner.scan(/[:;] /).to_s
    separators = []
    keys.each_with_index do |key, index|
      if index.positive?
        separator = scanner.scan(%r{, |: | / | → | — | and | or | & })
        raise "Missing separator in #{source}" unless separator
        separators << separator
      end
      raise "Unexpected #{key} in #{source}" unless scanner.skip(/#{Regexp.escape(english.fetch(key))}/i)
    end
    suffix = scanner.scan(/[.;]/).to_s
    raise "Unmatched text in #{source}" unless scanner.eos?
    variants.fetch(source.downcase, []).each do |text|
      label_lists[text] = [keys, separators, prefix, suffix]
    end
  end

  locales.values.map(&:first).uniq.each do |name|
    next if name.match?(/\Aen(?:[-_]|$)/)
    catalog = JSON.parse(File.read("i18n/data/#{name}.i18n.json"))
    dictionary = {}
    matches.each do |text, keys|
      keys.each do |key|
        value = catalog[key]
        next unless value.is_a?(String) && !value.strip.empty? && value != english[key]
        next if value.match?(%r{</?\w|__\S+__|%(?:\d+\$)?[a-zA-Z]})
        dictionary[text] = value
        if text.end_with?(":") && !english[key].end_with?(":") && !value.end_with?(":", "：")
          dictionary[text] += ":"
        end
        break
      end
    end
    catalog.each do |key, translation|
      next unless key.start_with?("wekan-fi-text-")
      source = english.fetch(key)
      next if translation.strip.empty? || translation == source
      variants.fetch(source.downcase, []).each { |text| dictionary[text] ||= translation }
    end
    comma = case name
            when /\A(?:zh|cmn|yue|wuu|ja)/ then "、"
            when /\A(?:ar|fa|ur|ps|ckb|sd|ks|ug|uz-AR)/ then "، "
            else ", "
            end
    # Menu labels need a coordinating conjunction. Some locales use a
    # different word for logical AND, or attach the conjunction to a label.
    language = name.split(/[-_]/).first
    conjunction = " #{catalog.fetch('blockly-LOGIC_OPERATION_AND')} "
    alternative = " #{catalog.fetch('or')} "
    case language
    when "zh", "cmn" then conjunction, alternative = "和", "或"
    when "yue" then conjunction, alternative = "同", "或者"
    when "wuu" then conjunction, alternative = "搭", "或者"
    when "ja" then conjunction, alternative = "と", "または"
    when "th" then conjunction, alternative = "และ", "หรือ"
    when "ar", "ary" then conjunction = " و"
    when "he" then conjunction = " ו"
    when "hi" then conjunction = " और "
    when "br" then conjunction, alternative = " ha ", " pe "
    when "bo", "dz" then conjunction, alternative = "་དང་", "་ཡང་ན་"
    end
    joiners = { ", " => comma, " and " => conjunction, " & " => conjunction, " or " => alternative }
    period = case language
             when "zh", "cmn", "yue", "wuu", "ja" then "。"
             when "hi", "bn", "ne", "mr" then "।"
             when "bo", "dz" then "།"
             when "ur" then "۔"
             else "."
             end
    label_lists.each do |text, (keys, separators, prefix, suffix)|
      next if dictionary.key?(text)
      labels = catalog.values_at(*keys).map do |value|
        label = value.to_s.strip.squeeze(" ")
        # A standalone Tibetan or Dzongkha label may already end a sentence.
        period == "།" ? label.sub(/[་།]+\z/, "") : label
      end
      next if labels.any?(&:empty?)
      body = labels.zip(separators).map do |label, separator|
        label + joiners.fetch(separator, separator.to_s)
      end.join
      ending = suffix == "." ? period : suffix
      ending = "" if suffix == "." && body.match?(/[.。।།۔!?]\z/)
      dictionary[text] = prefix + body + ending
    end
    # Reuse the board's action labels when a whole sync journal description
    # has no translation. Only emit complete descriptions found on the site.
    journal = catalog["wekan-fi-text-c6c12fa14e4c051dd715"]
    if journal && journal.scan("__action__").one?
      actions = {
        "add-swimlane" => catalog["add-swimlane"],
        "copy-card" => catalog["copyCardPopup-title"],
        "create-card" => catalog["add-card"],
        "link-card" => catalog["linkCardPopup-title"],
        "move-card" => catalog["moveCardPopup-title"],
        "move-card-to-board" => catalog["wekan-fi-text-2c43b5ac07d2244e6545"],
        "move-all-cards" => catalog["wekan-fi-text-8a3c23af45bd25d9486d"],
        "move-all-cards-to-board" => catalog["wekan-fi-text-5e90967798d28a63290a"],
        "sort-list" => catalog["listsortPopup-title"],
        "checklist item" => catalog["wekan-fi-text-f2525fa212f5b81eada3"],
      }
      checklist = catalog.values_at("add-checklist", "r-d-remove-checklist")
      actions["checklist add/remove"] = checklist.join(" / ") if checklist.all? { |part| !part.to_s.strip.empty? }
      fields = catalog.values_at("card-field-visibility", "members", "assignees", "labels", "notification-delivery-part-dates")
      if fields.all? { |part| !part.to_s.strip.empty? }
        actions["card field (members, assignees, labels, dates)"] = "#{fields.first} (#{fields.drop(1).join(', ')})"
      end
      actions.each do |action, label|
        next if label.to_s.strip.empty?
        source = "Durable, replay-safe journal of a Sync rule #{action} action."
        dictionary[source] ||= journal.sub("__action__") { label } if variants.key?(source.downcase)
      end
    end
    # Full hand-translated labels take precedence over a template.
    advisories.each do |label, (key, match)|
      next if dictionary.key?(label)
      pattern = catalog[key]
      next unless pattern && pattern != english[key] && pattern.scan("__version__").one?
      text = match[:score].to_s + pattern.sub("__version__", match[:versions])
      if match[:fix]
        fix = dictionary[match[:fix].sub(/\Af/, "F")]
        next unless fix
        text += ". " + fix
      end
      dictionary[label] = text
    end
    if variants.key?("fixed for the") && dictionary["Fixed at the"]
      dictionary["Fixed for the"] ||= dictionary["Fixed at the"]
    end
    # A linked menu name can split a sentence before “choose”. Prefer the
    # translator's mid-sentence wording when case folding copied “Choose”.
    if dictionary["choose"] == dictionary["Choose"] && dictionary["choose"] &&
       dictionary[", choose"]&.start_with?(", ")
      dictionary["choose"] = dictionary[", choose"].delete_prefix(", ")
    end
    guide = "i18n/docs/#{name}.json"
    if File.file?(guide)
      dictionary["__docs"] = JSON.parse(File.read(guide))
      if (fields = dictionary["__docs"][inventory])
        if totals
          totals.captures.each do |text|
            next if fields.key?(text)
            template = fields.keys.find { |label| label.sub(/\d+/, "#") == text.sub(/\d+/, "#") }
            fields[text] = fields[template].sub(template[/\d+/], text[/\d+/]) if template
          end
        end
        category_lists.each do |text, parts|
          next unless parts.all? { |part| fields.key?(part) }
          fields[text] ||= text.gsub(/[a-z]+/) { |part| fields.fetch(part) }
        end
      end
      # Match capitalization for shared multiword documentation labels. Never
      # choose between conflicting translations or replace an exact match.
      if (entries = dictionary["__docs"]["*"])
        entries.group_by { |text, _| text.downcase }.each do |folded, pairs|
          next unless folded.include?(" ")
          values = pairs.map(&:last).uniq
          next unless values.one?
          variants.fetch(folded, []).each { |text| entries[text] ||= values.first }
        end
      end
    end
    # Use the same retention controls as the attachment settings form.
    %w[/docs/API/REST-API/ /docs/Features/Cards/Attachments/ /docs/Features/Admin-Panel/Attachments/].each do |page|
      next unless File.file?("#{output}#{page}index.html")
      entries = ((dictionary["__docs"] ||= {})[page] ||= {})
      keys = %w[attachment-retention attachment-soft-delete-pop]
      if page == "/docs/API/REST-API/"
        keys << "enable-permanent-delete"
      else
        keys.concat(%w[attachment-retention-days attachment-retention-mode attachment-retention-purge
                       attachment-retention-dry-run attachment-retention-max-per-run
                       export-card-attachment-uploaded-at last-activity])
      end
      keys.each do |key|
        value = catalog[key]
        entries[english.fetch(key)] ||= value if value.is_a?(String) && !value.strip.empty?
      end
    end
    # REST index links and their destination headings share the app's labels.
    # Scope ambiguous terms to the index and keep any guide-specific wording.
    rest = "/docs/API/REST-API/"
    if File.file?("#{output}#{rest}index.html")
      entries = ((dictionary["__docs"] ||= {})[rest] ||= {})
      %w[board domains invalid-domain visibility addBoardDomainPopup-title removeBoardDomainPopup-title
         boardMenuPopup-title card-field-order board-view admin-panel settings
         notification-delivery-part-dates voting poker-question board-view-group-scrum
         set-list-width-value auto-list-width list-width-error-message
         personal-api-token-expiry personal-api-token-revoke log-out twoFactorAuthPopup-title
         problems reports acknowledge read-only oauth-providers-title passwordless-title
         optional oauth-provider-client-id oauth-provider-secret oauth-providers-login-style
         oauth-providers-merge-existing-users].each do |key|
        value = catalog[key]
        entries[english.fetch(key)] ||= value if value.is_a?(String) && !value.strip.empty?
      end
    end
    # Match the actual Scrum fields. Other views use the same English
    # labels for different concepts, such as a size instead of an estimate.
    %w[Product-Backlog Sprint-Reports Sprints].each do |guide_name|
      page = "/docs/Features/Board-Header/Board-Views/Scrum/#{guide_name}/"
      next unless File.file?("#{output}#{page}index.html")
      entries = ((dictionary["__docs"] ||= {})[page] ||= {})
      fields = %w[scrum-estimate scrum-sprint]
      if guide_name == "Sprints"
        fields += %w[scrum-sprints scrum-settings scrum-enabled scrum-working-days scrum-estimate-source
                     scrum-source-poker scrum-source-customField custom-fields scrum-estimate-unit
                     scrum-completion-policy scrum-policy-dueComplete scrum-policy-doneLists save
                     scrum-edit-sprint name scrum-sprint-goal start card-end scrum-capacity scrum-new-sprint
                     scrum-product-backlog scrum-start-sprint scrum-rollover-sprint scrum-close-sprint
                     scrum-cancel-reason scrum-cancel-sprint scrum-resume-close scrum-releases add
                     scrum-confirm-close scrum-confirm-cancel scrum-product-goal
                     scrum-release status scrum-released-at scrum-notes scrum-events scrum-event-kind
                     date scrum-timebox scrum-follow-up-cards history]
      elsif guide_name == "Product-Backlog"
        fields += %w[card scrum-backlog-rank scrum-release actions scrum-product-backlog
                     scrum-issue-type scrum-acceptance-criteria save]
        # Render the example count in the same position as the live button.
        more = catalog["scrum-show-more"]
        entries["Show 100 more"] ||= more.sub("__count__", "100") if more.is_a?(String) && more.scan("__count__").one?
        help = english["wekan-fi-text-3f6db64df9aea22710b9"]
        selection = catalog["scrum-releases-select-help"]
        entries[help] ||= selection if help && selection.is_a?(String) && !selection.strip.empty?
      end
      fields.each do |key|
        value = catalog[key]
        entries[english.fetch(key)] ||= value if value.is_a?(String) && !value.strip.empty?
      end
    end
    # Keep path-only labels (including unchanged names like Scrum) separate
    # so they never translate ordinary prose outside a menu path.
    menu = {}
    menu_keys.each do |text, keys|
      keys.each do |key|
        value = catalog[key]
        next unless value.is_a?(String) && !value.strip.empty?
        next if value.match?(%r{</?\w|__\S+__|%(?:\d+\$)?[a-zA-Z]})
        menu[text] = value
        break
      end
    end
    (dictionary["__docs"] ||= {})["@menu"] = menu
    # Some labels occur only inside menu paths, never as standalone nodes.
    # Include the app's wording even when it coincides with English.
    %w[all-boards add-board import chooseBoardSourcePopup-title boardMenuPopup-title
       export admin-panel problems recoveryReportTitle].each do |key|
      label = english[key]
      value = catalog[key]
      next unless label && value.is_a?(String) && !value.strip.empty?
      scopes = dictionary["__docs"] ||= {}
      shared = scopes["*"] ||= {}
      shared[label] ||= dictionary[label] || value
    end
    # OAuth2 is usually unchanged. Keep it in the path so the two
    # translated menu labels can still be displayed on the login guides.
    path_keys = %w[admin-panel people oauth2]
    labels = path_keys.map { |key| catalog[key] }
    if labels.all? { |label| label.is_a?(String) && !label.strip.empty? }
      path = path_keys.map { |key| english.fetch(key) }.join(" / ")
      shared = (dictionary["__docs"] ||= {})["*"] ||= {}
      shared[path] ||= labels.join(" / ")
    end
    # Bind ambiguous labels such as Font and Default to the member menu
    # and its popups. Full help paragraphs use the exact-text matcher above.
    {
      "Change-Avatar" => %w[change-avatar],
      "Change-Font" => %w[change-font font-default font-size font-size-smaller font-size-small
                          font-size-default font-size-large font-size-larger font-size-largest text-color],
      "Change-Language" => %w[changeLanguagePopup-title],
      "Change-Password" => %w[changePasswordPopup-title],
      "Change-Settings" => %w[change-settings],
      "Date" => %w[date],
      "Edit-Profile" => %w[edit-profile],
      "Hidden-Boards" => %w[hiddenBoardsPopup-title hidden-boards-none],
      "Invite-People" => %w[invite-people],
      "Passkeys" => %w[passkeysPopup-title passkey-add passkeys-none passkeys-unsupported],
      "SQRL" => %w[sqrlPopup-title],
    }.each do |guide_name, fields|
      page = "/docs/Features/Member-Settings/#{guide_name}/"
      next unless File.file?("#{output}#{page}index.html")
      entries = ((dictionary["__docs"] ||= {})[page] ||= {})
      fields.each do |key|
        value = catalog[key]
        entries[english.fetch(key)] ||= value if value.is_a?(String) && !value.strip.empty?
      end
    end
    # Keep form labels, help text and confirmations in sync with the app.
    {
      "Two-Factor-Authentication" => %w[memberMenuPopup-title twoFactorAuthPopup-title
                                      help-member-two-factor-what-it-is-description
                                      help-member-two-factor-how-it-works-description
                                      twoFactorAuth-scan-instructions
                                      twoFactorAuth-enable twoFactorAuth-confirm
                                      twoFactorAuth-enabled twoFactorAuth-disable
                                      twoFactorCode-prompt twoFactorCode-submit
                                      twoFactorCode-invalid two-factor-required-title
                                      two-factor-required-text login default],
      "Passkeys" => %w[memberMenuPopup-title passkeysPopup-title passkey-sign-in
                       help-member-passkeys-how-it-works-description log-out-everywhere
                       log-out-everywhere-confirm],
      "Forgot-Password" => %w[forgot-password login-allow edit password],
      "Passwordless" => %w[passwordless-email passwordless-login passwordless-code-sent
                           passwordless-enter-code passwordless-sign-in cancel],
    }.each do |guide_name, fields|
      page = "/docs/Features/Login-Page/#{guide_name}/"
      next unless File.file?("#{output}#{page}index.html")
      entries = ((dictionary["__docs"] ||= {})[page] ||= {})
      fields.each do |key|
        value = catalog[key]
        entries[english.fetch(key)] ||= value if value.is_a?(String) && !value.strip.empty?
      end
      if guide_name == "Forgot-Password" && catalog["admin-panel"] && catalog["people"]
        entries["Admin Panel / People / People"] ||= [catalog["admin-panel"], catalog["people"], catalog["people"]].join(" / ")
      end
    end
    # The recovery guide refers to the interrupted import dialog. Other
    # Discard actions can mean moving an item to the trash.
    recovery = "/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Import-Run-Recovery/"
    if File.file?("#{output}#{recovery}index.html")
      entries = ((dictionary["__docs"] ||= {})[recovery] ||= {})
      %w[interrupted-import-keep interrupted-import-discard].each do |key|
        label = catalog[key]
        entries[english.fetch(key)] ||= label unless label.to_s.strip.empty?
      end
    end
    # Use the same label as the folder button in favoriteBookmarks.
    if (folder = catalog["webdav-folder"]) && !folder.empty?
      scopes = dictionary["__docs"] ||= {}
      bookmarks = scopes["/docs/Features/Pages/Starred/"] ||= {}
      bookmarks["+ Folder"] ||= "+ #{folder}"
    end
    # The board settings guide uses title case for the app's export menu.
    if catalog["menu-group-export"]
      scopes = dictionary["__docs"] ||= {}
      shared = scopes["*"] ||= {}
      shared["Export and Import"] ||= dictionary["Export and Import"] || catalog["menu-group-export"]
    end
    # These short labels describe the mobile and desktop columns only here.
    # Prefer the guide's wording over the corresponding WeKan mode labels.
    if catalog["mobile-mode"] && catalog["desktop-mode"]
      scopes = dictionary["__docs"] ||= {}
      matrix = scopes["/docs/Browsers/Browser-compatibility-matrix/"] ||= {}
      { "Browser" => "wekan-fi-browsers", "Mobile" => "mobile-mode", "Desktop" => "desktop-mode" }.each do |label, key|
        matrix[label] ||= scopes.dig("*", label) || dictionary[label] || catalog[key] if catalog[key]
      end
      %w[Android iOS].product(%w[Yes Newest]).each do |system, status|
        matrix["#{system} #{status}"] ||= "#{system}: #{dictionary[status]}" if dictionary[status]
      end
    end
    # Reuse only reviewed label variants. Never strip punctuation from arbitrary
    # page text or override an existing translation of the exact fragment.
    label_variants.each do |text, (key, pattern)|
      next if dictionary.key?(text)
      label = catalog[key]&.strip
      next if !label || label.empty? || label.casecmp?(english.fetch(key))
      next if label.match?(%r{</?\w|__\S+__|%(?:\d+\$)?[a-zA-Z]})
      # Some source labels end in a colon, period or opening parenthesis
      # where the guide instead uses a link or a different separator.
      label = label.sub(/\s*[:：.。।።۔(（]\z/, "") if english[key].rstrip.end_with?(":", ".", "(") &&
        !text.end_with?(".", '."', '(')
      if pattern.end_with?(".") && label.match?(/[.。।።۔།။។!?]\z/)
        pattern = pattern.delete_suffix(".")
      elsif pattern.end_with?(":", "!") && label.match?(/[:：!！།]\z/)
        label = label.chop
      end
      dictionary[text] = pattern.sub("%s") { label }
    end
    File.write("#{output}/i18n/#{name}.json", JSON.generate(dictionary))
  end
end
