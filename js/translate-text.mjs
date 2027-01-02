// Shared by page rendering and the search worker. Guide overrides are
// scoped to the result page, not the page where the search started.
export function translator(dictionary, page) {
  const isGuide = page?.startsWith('/docs/');
  const docs = isGuide ? dictionary.__docs : undefined;
  // The fragment "files." follows an inline .zip in these instructions.
  // Other guides use it for unrelated formats or in different grammatical cases.
  const archive = docs?.['@archive-inputs'];
  const imports = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const archivePage = archive && page.startsWith(imports) && [
    'Businessmap/', 'Rules/', 'Taiga/', 'Teamwork/', 'Wrike/', 'Plane/', 'Vikunja/',
    'ClickUp/', 'Focalboard/', 'Linear/', 'MeisterTask/', 'Microsoft-Planner/',
    'Pivotal-Tracker/', 'TickTick/', 'Todoist/', 'Asana/', 'Kanboard/', 'Nextcloud-Deck/',
    'OpenProject/', 'Trello/', 'ZenKit/', 'CSV/', 'Excel/', 'Forgejo/', 'GitHub/',
    'GitLab/', 'Gitea/', 'Redmine/', 'Super-Productivity/',
    'Kanri/', 'Leo/', 'Markdown/', 'Nullboard/', 'OPML/', 'Obsidian-Kanban/',
    'Org-mode/', 'Tasks-org/', 'Taskwarrior/', 'Todo-txt/',
  ].includes(page.slice(imports.length));
  // These guides also say "choose several of those .zip files." The ending
  // may only disappear when the command already supplies the word for files.
  const mixedArchive = archive && ['Notion/', 'WeKan/', 'Plane/', 'Vikunja/']
    .some(guide => page === imports + guide);
  function commandInput(key, previous, body, start) {
    if (!mixedArchive) return;
    const lead = page === imports + 'WeKan/' ? 'takes files, directories of files, or' :
      'It takes files, directories of files, or';
    if (key === lead) return archive[lead];
    if (key !== 'files.') return;
    // Search reads the English buffer. The browser has translated the lead
    // by the time its tree walker reaches the text after the code element.
    if (typeof body === 'string') {
      if (body.slice(Math.max(0, start - 80), start).trimEnd().endsWith(lead + ' .zip')) {
        return archive[key];
      }
    } else if (previous?.textContent === '.zip' &&
        previous.previousSibling?.textContent.trim() === archive[lead]) {
      return archive[key];
    }
  }

  // The report guides split the same two steps around bold menu labels.
  // Other Problems pages use ", click" for unrelated actions such as starting a scan.
  const reports = '/docs/Features/Admin-Panel/Problems/';
  const reportMenu = docs?.['@report-menu'] && page.startsWith(reports) && [
    'API/', 'Boards-Report/', 'Broken-Cards/', 'CPU-usage/', 'Cards-Report/',
    'Database-problems/', 'Disk-usage/', 'RAM-usage/', 'Recovery/', 'Rules-Report/',
    'Security-Report/', 'Speed/', 'Tests/',
  ].includes(page.slice(reports.length)) && docs['@report-menu'];
  // The menu instructions split a command around two bold action names.
  // Keep the imperative form of "Click" out of labels and unrelated pages.
  const actionSteps = docs?.['@action-steps'] && [
    'Cards/Watch-Star/', 'Cards/QR-Code/', 'Cards/Create-Board-From-Card/',
    'Cards/Link-To-Board/', 'Cards/More/', 'Cards/Move-To-Top-Bottom/', 'Lists/Select-All-Cards/',
    'Lists/Archive-All-Cards/', 'Lists/Sticky-List-Headers/', 'Lists/Star/', 'Swimlanes/Star/',
  ].some(path => page === '/docs/Features/' + path) && docs['@action-steps'];
  // API arguments and access requirements have a specific meaning in reference tables.
  const api = page?.startsWith('/docs/API/') && docs?.['@api'];
  // These three POST examples wrap inline JSON and the board field.
  // Keep the fragment ") as" out of unrelated instructions.
  const fetched = docs?.['@fetched-json'] && page.startsWith(imports) &&
    ['Google-Keep/', 'Google-Tasks/', 'Microsoft-To-Do/'].includes(page.slice(imports.length)) &&
    docs['@fetched-json'];
  // The sync instructions wrap the List Sync menu item and repository path.
  const repositorySync = docs?.['@repository-sync'] && page.startsWith(imports) &&
    ['Forgejo/', 'Gitea/', 'GitLab/'].includes(page.slice(imports.length)) &&
    docs['@repository-sync'];
  // A commit refers to a recorded change in the translation reviews.
  // Keep this wording out of unrelated actions and menu labels.
  const review = page?.startsWith('/docs/Features/Translations/') && docs?.['@translation-reviews'];
  // The homepage table uses nouns for Import and Export. Keep these
  // page-specific labels separate from action verbs in other menus.
  const pageLabels = page === '/' ? dictionary.__docs?.['/'] : docs?.[page];
  const sources = [pageLabels, review, api, archivePage && archive, reportMenu, actionSteps, fetched, repositorySync, docs?.['*'], dictionary].filter(Boolean);

  function lookup(key) {
    const source = sources.find(entries => Object.hasOwn(entries, key));
    const value = source?.[key];
    return typeof value === 'string' && value.trim() ? value : undefined;
  }

  // The audit repeats the same review notes with different historical counts.
  // Match the entire note and preserve the original thousands separator.
  function auditCount(key) {
    if (page !== '/docs/Features/Translations/Audit/') return;
    if (key.startsWith('The existing trigger-variable suite now checks ')) {
      const pair = key.match(/^The existing trigger-variable suite now checks (\d+) recently filled locales .*?\. (\d+) locale paths still need this group\./u);
      if (!pair) return;
      const pattern = key.replace(pair[1], '__filled__').replace(pair[2], '__remaining__');
      return docs?.[page]?.[pattern]?.replace('__filled__', pair[1]).replace('__remaining__', pair[2]);
    }
    if (key.startsWith('inventory counts ')) {
      const match = key.match(/^inventory counts (\d{1,3},\d{3}) remaining values across (\d+) non-English locale files,/u);
      if (!match) return;
      const [, values, files] = match;
      const pattern = key.replace(values, '__values__').replace(files, '__files__');
      return docs?.[page]?.[pattern]?.replace('__values__', values).replace('__files__', files);
    }
    if (key.startsWith('These ten ')) {
      const match = key.match(/^These ten (?:report )?strings remain English in ((\d+|six|seven) locales|Cherokee, Inuktitut and Tigre)\. Ordinary placeholders decrease from (\d{1,3},\d{3}) to (\d{1,3},\d{3}) across /u);
      if (!match) return;
      const [, scope, count, before, after] = match;
      // The final two notes name the locales. Use their native labels.
      const locales = count ? ({six: '6', seven: '7'}[count] ?? count) : 'ᏣᎳᎩ, ᐃᓄᒃᑎᑐᑦ, ትግረ';
      const pattern = key.replace(scope, '__locales__').replace(before, '__before__').replace(after, '__after__');
      return docs?.[page]?.[pattern]?.replace('__locales__', locales)
        .replace('__before__', before).replace('__after__', after);
    }
    if (key.startsWith('Ordinary placeholders decrease from ')) {
      const pair = key.match(/^Ordinary placeholders decrease from (\d{1,3},\d{3}) to (\d{1,3},\d{3}) across /u);
      if (!pair) return;
      const pattern = key.replace(pair[0], 'Ordinary placeholders decrease from __before__ to __after__ across ');
      return docs?.[page]?.[pattern]?.replace('__before__', pair[1]).replace('__after__', pair[2]);
    }
    const count = key.match(/^(?:There remain |Validation: |The combined translation run passes )(\d{1,3}(?:,\d{3})*) /u)?.[1];
    if (!count) return;
    const template = docs?.[page]?.[key.replace(count, '__count__')];
    return template?.replace('__count__', count);
  }

  // Reuse complete labels in documentation menu paths and headings such
  // as "Features / Rules" and "Rules (Automation)". Avoid partial prose.
  function heading(key, menu) {
    const find = text => lookup(text) ?? (menu && Object.hasOwn(menu, text) ? menu[text] : undefined);
    const value = find(key);
    if (value) return value;
    const pair = key.match(/^([^()]+) \(([^()]+)\)$/u);
    if (!pair) return;
    const label = find(pair[1]);
    if (label) return label + ' (' + (find(pair[2]) || pair[2]) + ')';
  }

  function guideLabel(key) {
    const suffix = ' · WeKan Docs';
    const title = key.endsWith(suffix);
    const label = title ? key.slice(0, -suffix.length) : key;
    const separator = label.includes(' → ') ? ' → ' : ' / ';
    if (!title && !label.includes(separator) && !label.endsWith(')')) return;
    let value = heading(label);
    if (!value && label.includes(separator)) {
      // The final item in an import path names the format or product.
      const importSource = label.startsWith('All Boards → Add Board → Import → Import board → ');
      const actionMenu = /^(?:Card|List|Swimlane) menu \/ /u.test(label);
      // A translated board settings path can include an unchanged label such as Bots.
      const boardMenu = /^(?:Right sidebar \/ )?Board Settings \/ /u.test(label);
      const menu = (separator === ' → ' || actionMenu || boardMenu) && docs?.['@menu'];
      const item = name => /^[A-Z]{2,}$/.test(name) ? name : heading(name, menu);
      const parts = label.split(separator).map((part, index, path) => {
        if (importSource && index === 4 && path.length === 5) return part;
        const translated = item(part);
        if (translated) return translated;
        // An unchanged Scrum label must not suppress the rest of the menu path.
        if (part === 'Scrum') return part;
        if (actionMenu && index === 1 && part.includes(', ')) {
          const actions = part.split(', ').map(item);
          if (actions.every(Boolean)) return actions.join(', ');
        }
        if (separator !== ' → ' || !part.includes(' / ')) return;
        const choices = part.split(' / ').map(item);
        if (choices.every(Boolean)) return choices.join(' / ');
      });
      if (parts.every(Boolean)) value = parts.join(separator);
    }
    if (!title) return value;
    return (value || label) + ' · ' + (lookup('WeKan Docs') || 'WeKan ' + (lookup('Docs') || 'Docs'));
  }

  // The advisory's own name also identifies it in links and search results.
  function advisoryTitle(key) {
    const prefix = 'WeKan — Hall of Fame / ';
    if (!page?.startsWith('/hall-of-fame/') || !key.startsWith(prefix)) return;
    const label = lookup('Hall of Fame');
    if (label) return 'WeKan — ' + label + ' / ' + key.slice(prefix.length);
  }

  // The page supplies the adjacent node. Search already has the complete
  // text and the end offset, so read ahead only for these ambiguous words.
  function sourceFileLabel(key, next, offset) {
    const labels = docs?.['@source-file'];
    if (!labels || !next || (key !== 'in' && key !== '), which' && key !== ', through')) return;
    const following = typeof next === 'string' ? next.slice(offset, offset + 160) : next.textContent;
    if (key === ', through') {
      if (/^EXTERNAL_PARSERS\b/u.test(following)) return labels[key];
    } else if (key === '), which') {
      if (following?.startsWith('models/kanboardCreator.js')) return labels[key];
    } else {
      // Match repository paths and bare source filenames. A product name
      // such as Node.js or a longer extension such as .js.map is not a file reference.
      const file = following?.match(/^[\w./-]+/u)?.[0].replace(/\.+$/u, '');
      if (!file || /^node\.js$/iu.test(file)) return;
      if (!/\.(?:[cm]?js|jade|css|sh|py)$/u.test(file)) return;
      if (file.includes('/') && !/^(?:models|server|client|tests|imports|packages|config|releases|snap-src)\//u.test(file)) return;
      return labels[key];
    }
  }

  // The POST examples alternate prose with inline code. Match the next
  // code token in both the DOM and the search index so that short words
  // like "as" keep their usual meaning elsewhere on the same page.
  const zipRequest = page?.startsWith(imports) && docs?.['@zip-request'];
  function zipRequestLabel(key, next, offset) {
    if (!zipRequest || !next || !Object.hasOwn(zipRequest, key)) return;
    const following = typeof next === 'string' ? next.slice(offset, offset + 40) : next.textContent;
    if (!following) return;
    const matches = key === 'as' ? /^\{ "zipBase64": "\.\.\." \}/u :
      key.endsWith("'s") ? /^\.json\b/u : /^\.zip\b/u;
    if (matches.test(following)) return zipRequest[key];
  }

  // The Microsoft guides describe the same request fields. Only use the
  // short connecting words before the matching inline payload or extension.
  const microsoft = page?.startsWith(imports + 'Microsoft-') && docs?.['@microsoft-request'];
  function microsoftLabel(key, next, offset) {
    if (!microsoft || !Object.hasOwn(microsoft, key)) return;
    if (key === 'The fetched JSON can be imported like an export file:') return microsoft[key];
    const following = typeof next === 'string' ? next.slice(offset, offset + 40) : next?.textContent;
    if (!following) return;
    if (key === 'for a' || key === 'for the') {
      if (/^\.(?:tar|msg|zip)\b/u.test(following)) return microsoft[key];
      return;
    }
    const field = key === ', or' || key === 'with the JSON, or' ? 'zipBase64' : 'binaryBase64';
    if (following.startsWith('{ "' + field + '": "..." }')) return microsoft[key];
  }

  // These export instructions wrap a file extension in its own code element.
  // Limit short fragments like "One" to guides with the matching ZIP sentence.
  const exports = docs?.['@board-exports'];
  const format = exports && page.startsWith(imports) ? page.slice(imports.length, -1) : '';
  const selectFile = ['Google-Takeout', 'Microsoft-Outlook', 'monday-com'].includes(format);
  function selectionLabel(key, previous, body, start) {
    // Shared navigation commands must not hide the file noun or the
    // punctuation supplied by a guide's selection step.
    if (key === 'and choose' && ['monday-com', 'Quire', 'Vikunja', 'Taiga'].includes(format)) {
      return lookup(', choose');
    }
    if (!selectFile) {
      if (key === 'Choose the') return exportLabel(key);
      return;
    }
    if (key === 'Choose the') return exports[key];
    if (format === 'Microsoft-Outlook' && key === 'or the') return lookup('or');
    if (key !== 'file.') return;
    // The monday.com introduction also ends in ".xlsx file." Keep its
    // noun separate from the selection step, which may need only a period.
    if (format === 'monday-com') {
      if (typeof body === 'string') {
        if (!/Choose the\s*\.xlsx\s*$/u.test(body.slice(Math.max(0, start - 40), start))) return;
      } else if (previous?.previousSibling?.textContent.trim() !== exports['Choose the']) return;
    }
    return exports[key];
  }
  function exportLabel(key, next, offset) {
    if (key === 'file.') return;
    if (!format) return;
    // The noun can precede or follow the inline extension. Translate both
    // halves only in guides with the corresponding file selection step.
    if (key === 'Choose the' || key === 'file, or paste its text.' || key === 'file and click') {
      const paste = ['Azure-DevOps', 'Evernote', 'Mail', 'Mattermost', 'Microsoft-Lists',
        'Microsoft-Project', 'WhatsApp'].includes(format);
      const click = ['Businessmap', 'Microsoft-Planner', 'Teamwork', 'Wrike'].includes(format);
      if ((paste && key !== 'file and click') || (click && key !== 'file, or paste its text.')) {
        return exports[key];
      }
      return;
    }
    if (key === 'Request body') return docs['@api']?.[key];
    if (key === '. Choose') {
      const action = lookup('Choose');
      if (action) return '. ' + action;
    }
    // The article in “A Map members step” is a separate node before
    // the bold menu label. Other sentences beginning with A are unrelated.
    if (key === '. A') {
      const following = typeof next === 'string' ? next.slice(offset, offset + 16) : next?.textContent;
      if (/^Map members\b/u.test(following)) return exports[key];
      return;
    }
    // Reuse the Excel guide's section preposition only before a menu
    // label. Search supplies a buffer and offset, the page a sibling node.
    if (key === 'Under') {
      const following = typeof next === 'string' ? next.slice(offset, offset + 32) : next?.textContent;
      if (/^(?:Select what to include|JSON|CSV|iCal)\b/u.test(following)) {
        return docs[imports + 'Excel/']?.Under;
      }
      return;
    }
    if (key === 'In' || key === 'Go to') {
      const following = typeof next === 'string' ? next.slice(offset, offset + 20) : next?.textContent;
      if (/^All Boards\b/u.test(following)) return lookup('In WeKan, go to');
      return;
    }
    if (!Object.hasOwn(exports, key)) return;
    if (key === 'One' || key === 'in the' || key.endsWith('one')) {
      const following = typeof next === 'string' ? next.slice(offset, offset + 12) : next?.textContent;
      const extension = key === 'One' || key === 'in the' ? /^\.zip\b/u :
        /^\.(?:csv|enex|jsonl?|mbox|xlsx|xml|zip)\b/u;
      if (!extension.test(following)) return;
    }
    return exports[key];
  }

  // The documentation index also uses these nouns as standalone headings.
  // Match the following words in the browser or in the search text buffer
  // before using the inflected forms from the introductory paragraph.
  const intro = page === '/docs/' && docs?.['@board-intro'];
  function introLabel(key, next, offset) {
    if (!intro || !Object.hasOwn(intro, key)) return;
    const following = typeof next === 'string' ? next.slice(offset, offset + 64) : next?.textContent;
    const lead = {Boards: ', on which', Cards: 'can be moved around between',
      Labels: 'to cards to facilitate grouping'}[key];
    if (lead && following?.trimStart().startsWith(lead)) return intro[key];
  }

  return function translate(original, next, offset = 0, previous) {
    const key = original.trim().replace(/\s+/gu, ' ');
    if (!key) return;
    const value = introLabel(key, next, offset) ??
      selectionLabel(key, previous, next, offset - original.length) ??
      commandInput(key, previous, next, offset - original.length) ?? lookup(key) ?? auditCount(key) ??
      sourceFileLabel(key, next, offset) ??
      zipRequestLabel(key, next, offset) ?? microsoftLabel(key, next, offset) ??
      exportLabel(key, next, offset) ??
      (isGuide ? guideLabel(key) : advisoryTitle(key));
    if (!value || value === key) return;
    if (intro && (key === 'Wekan allows to create' || key === ', on which' ||
        key === 'can be moved around between a number of' ||
        key.startsWith('. Boards can have many members,') || key.startsWith('to cards to facilitate grouping'))) {
      // Supply spaces where the translated prose meets the four bold nouns.
      // Keep suffixes, punctuation and scripts without word spaces attached.
      const compact = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Thai}\p{Script=Khmer}\p{Script=Tibetan}]/u.test(value);
      const left = key !== 'Wekan allows to create' && !compact && !/^[.,،。，]|^[를을] /u.test(value);
      const right = !key.startsWith('to cards') && !compact && !/[’'-]$/u.test(value);
      return (left ? ' ' : '') + value + (right ? ' ' : '');
    }
    // A guide translation may start a new sentence after an inline code
    // element, or add a comma after a link where English had only a space.
    // After an inline extension, the noun may move before it (French
    // "fichiers .zip.") or form a compound (Finnish ".zip-tiedostoja.").
    const followsExtension = (selectFile && key === 'file.') ||
      key === 'file, or paste its text.' || key === 'file and click' ||
      key === 'files.' || key === 'files).' ||
      (format === 'Excel' && (key === 'file downloads.' || key === 'workbook')) ||
      key === 'that holds them, under' ||
      key.startsWith('that is itself one export (');
    const fileEnding = followsExtension && (/^[.។]$/u.test(value) || value === ').' || /^-\p{L}/u.test(value));
    const closingPeriod = value === '.' && ((reportMenu && key === 'tab.') ||
      (key === 'view.' && docs?.[page]?.[key] === value));
    // The short domains in the bookmark table can end a sentence or form
    // a compound like youtu.be-linkit when the noun follows the domain.
    const domainEnding = page === '/docs/Features/Pages/Starred/' && key === 'links' &&
      (value === '.' || /^-\p{L}/u.test(value));
    // The Hall of Fame articles also put the method name in inline code.
    const methodEnding = key === 'Meteor method in' && /^[.,،፣]\s/u.test(value);
    // The compliance links surround a connector with an English trailing space.
    if (page === '/docs/' && key === ', with the') {
      if (/^(?:，|[\p{Script=Hiragana}\p{Script=Katakana}])/u.test(value)) return value;
      if (/[’་]$/u.test(value) || /^[\p{Script=Khmer}\p{Script=Thai}]/u.test(value)) return ' ' + value;
    }
    // The vulnerability reporting instructions wrap the SECURITY.md link.
    // Keep CJK punctuation and the Japanese and Korean particles attached.
    if (page === '/docs/' && key === '. For a vulnerability use' && value.startsWith('。')) {
      return value;
    }
    const disclosureEnding = page === '/docs/' && key === 'instead.' &&
      /^(?:，|に|를|ကို)/u.test(value);
    // The TODO.md link can end a sentence or take a Japanese or Korean particle.
    const todoEnding = page === '/docs/' && key.startsWith('list beside the ChangeLog.') &&
      /^(?:。|を|을)/u.test(value);
    // Some languages put the compliance requirements before the standards
    // link, leaving only punctuation or a suffix after it.
    const standardsEnding = page === '/saas/' && key === 'compliance requirements.' &&
      /^(?:[.።។]|の|的|嘅|个|ৰ |ની |ର )/u.test(value);
    const joinsPrevious = standardsEnding || todoEnding || disclosureEnding || methodEnding ||
      (isGuide && (domainEnding || fileEnding || closingPeriod || /^[.,،፣]\s/u.test(value)));
    // When the translation drops a comma after an inline label, retain
    // the space that separated the next word from the English comma.
    // A Neapolitan sentence can begin with an elided article such as ’O.
    // Some translations attach the rest of the sentence to the MIT link.
    const licenseSuffix = page === '/docs/' && key.startsWith(', allowing anyone to easily work with it') &&
      /^(?:[\p{Script=Han}\p{Script=Hiragana}\p{Script=Thai}\p{Script=Khmer}\p{Script=Tibetan}\p{Script=Myanmar}]|로 )/u.test(value);
    const needsSpace = isGuide && !licenseSuffix && /^,\s/u.test(original) && /^[’']?\p{L}/u.test(value);
    const leading = original.slice(0, original.length - original.trimStart().length);
    const prefix = joinsPrevious ? '' : needsSpace ? ' ' : leading;
    if (format && value === exports[key]) {
      if (value.startsWith(')')) return value + original.slice(original.trimEnd().length);
      if (value.endsWith('(')) return prefix + value;
    }
    return prefix + value + original.slice(original.trimEnd().length);
  };
}
