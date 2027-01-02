// Exercise the deployed search engine using one language at a time.
import assert from 'node:assert/strict';
import auditNames from '../tests/audit-names.cjs';
import featureGuides from '../tests/feature-guides.cjs';
import boardViewGuides from '../tests/board-view-guides.cjs';
import administratorGuides from '../tests/administrator-guides.cjs';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import init from '@sqlite.org/sqlite-wasm';
import { localize, openReadOnly, search } from '../js/search-db.mjs';
import { translator } from '../js/translate-text.mjs';
import { orderedCatalogs, region } from '../releases/translation-regions.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const names = orderedCatalogs(read('i18n/locales.json'));
const image = gunzipSync(readFileSync('_site/search/pages.sqlite.gz'));
const db = openReadOnly(await init(), new Uint8Array(image));
const path = '/docs/Features/Board-Header/Board-Views/3D/';
const formats = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
const asana = formats + 'Asana/';
const recovery = formats + 'Import-Run-Recovery/';
const english = read('i18n/data/en.i18n.json');
// These guides share their introductory paragraph with the import dialog.
const fileImports = {
  'Leo': 'leo',
  'OPML': 'opml',
  'Taskwarrior': 'taskwarrior',
  'Microsoft-Lists': 'mslists',
  'Microsoft-Project': 'msproject',
  'Linear': 'linear',
  'Notion': 'notion',
  'Org-mode': 'orgmode',
  'Todo-txt': 'todotxt',
  'Obsidian-Kanban': 'obsidian',
  'Nullboard': 'nullboard',
  'TickTick': 'ticktick',
  'Quire': 'quire',
  'MeisterTask': 'meistertask',
  'Tasks-org': 'tasksorg',
  'Teamwork': 'teamwork',
  'Businessmap': 'businessmap',
  'Super-Productivity': 'superproductivity',
  'Markdown': 'markdown'
};
const exportChanges = [
  ['Asana', 'JSON exports whose cards'],
  ['ClickUp', 'Ten more exports are written'],
  ['Taskwarrior', 'Repeating tasks of other tools repeat'],
  ['Wrike', 'Asana, OpenProject, Obsidian and Wrike exports'],
  ['Excel', 'Defer ZIP and Excel'],
  ['Notion', 'The Markdown, Obsidian, OPML'],
  ['Mail', 'Import page uploads stream'],
  ['Jira', 'Import: attachment files of'],
].map(([format, prefix]) => {
  const source = Object.values(english).find(text => text.startsWith(prefix));
  assert.ok(source, prefix);
  return [formats + format + '/', source];
});
const attachmentSteps = [
  ['Asana', 'In the REST API request, put the export'],
  ['Jira', 'The service address and credentials are used'],
  ['Asana', 'The SSRF guard blocks private addresses'],
  ['Nextcloud-Deck', 'The Nextcloud Deck importer checks'],
  ['GitLab', 'To import the board without files, leave'],
  ['OpenProject', 'Admin Panel → Attachments → Default Save Storage'],
].map(([format, prefix]) => {
  const source = Object.values(english).find(text => text.startsWith(prefix));
  assert.ok(source, prefix);
  return [formats + format + '/', source];
});
const bookmarkPrivacy = Object.values(english).find(text => text.startsWith('The site-wide import and export switches'));
const publicStar = Object.values(english).find(text => text.startsWith('. That board appears in their Bookmarks'));
assert.ok(bookmarkPrivacy && publicStar);
const bookmarkSteps = Object.values(english).filter(text =>
  text.startsWith('. The header star on a board saves') || text.startsWith('. A page bookmark stores') ||
  text.startsWith('The menu counts starred boards') || text.startsWith('Swimlanes, lists and cards are starred by id') ||
  text.startsWith('You can keep several previews') || text.startsWith('A site on another origin') ||
  text.startsWith('requests playback from 65 seconds') || text.startsWith('For other services, use the address') ||
  text.startsWith('Use distinct hostnames for each WeKan') || text.startsWith('Include the port if it is nonstandard') ||
  text.startsWith('. Lines connect folders') || text.startsWith('Drag the selected row by its handle.') ||
  text.startsWith('to highlight one row.') || text.startsWith('Use the pencil to edit a name') ||
  text.startsWith('. Keep internal page addresses relative') || text.startsWith('Use the trash icon to remove a bookmark') ||
  text.startsWith('at the right end of the row. Confirm') || text.startsWith('and choose the file. Keep the page open') ||
  text.startsWith(". Use the browser's HTML bookmark") || text === 'Export bookmarks as an HTML file from the browser.');
assert.equal(bookmarkSteps.length, 20);
// The source links follow these fragments. Translations may reorder numbers or use different group separators.
const normalizeNumbers = text => text.replace(/(\d)[.,\s](?=\d{3}\b)/gu, '$1');
const numbers = text => normalizeNumbers(text).match(/\d+/g).sort();
const sizeWarnings = Object.values(english).filter(text => text.endsWith('More stops the import with an error. (') ||
  text.endsWith('Anything past it is left out. (') || text.startsWith('The unpacked ') && text.endsWith(' MB. ('));
assert.ok(sizeWarnings.length >= 62);
function sizeTokens(text) {
  // Retain every group of three digits, even when the last group is not 000.
  return normalizeNumbers(text)
    .replace(/\b([MG])[ot]\b/gu, '$1B')
    .match(/\d+|\b[MG]B\b|\.(?:tar|zip|msg)|\b(?:JSON|OPML|CSV|API|Plane|Vikunja|Notion|Leo|Project XML|Org|iCalendar|mbox)\b/gu)
    .sort();
}
const importHeadings = [
  [formats, 'Board Settings / Export and Import'],
  [recovery, 'Recover an interrupted board import'],
  [formats + 'Scrum-Import-Recovery/', 'Recover an interrupted Scrum import'],
  [formats + 'Self-Hosted-Imports/', 'Repeating a self-hosted API import'],
];
const importLimits = [
  [formats + 'Vikunja/', english['wekan-fi-text-f13ff71bcc07b50e53db'], 'DAY'],
  [formats + 'Vikunja/', english['wekan-fi-text-e99843215632782150cc'], 'POSITION_STEP'],
  [formats + 'Planka/', english['wekan-fi-text-4d160ac28a4618f45578'], 'MAX_COMMENT_PAGES'],
  [formats + 'Trello/', english['wekan-fi-text-699f4334d235cfe55067'], 'MAX_WARNINGS'],
  [formats + 'Pivotal-Tracker/', english['wekan-fi-text-9726f30fea1b486c03a4'], 'MAX_OWNERS'],
  [formats + 'Vikunja/', english['wekan-fi-text-d402715fe0ee4cf80bc8'], 'MAX_ATTRIBUTES_CHARS'],
  [formats + 'Trello/', english['wekan-fi-text-00f40bc49684ef834c56'], 'DEFAULT_TOTAL_UNCOMPRESSED'],
  [formats + 'Trello/', english['wekan-fi-text-68109e578d12382250f0'], 'MAX_FILE_BYTES'],
  [formats + 'Planka/', english['wekan-fi-text-606b3518b00762580ce0'], 'MAX_COMMENT_CARDS'],
  [formats + 'Planka/', english['wekan-fi-text-286d49eec29542bb7db7'], 'PAGE'],
  [formats + 'Notion/', english['wekan-fi-text-4901b26b3efc52e4e0f5']],
  [formats + 'Discord/', english['wekan-fi-text-5d7d589c72a486d236e0']],
  [formats + 'Discord/', english['wekan-fi-text-a0a5867e6b33af6d926e']],
  [formats + 'Vikunja/', english['wekan-fi-text-1d20a08a3e2a407f90c7']],
  [asana, english['wekan-fi-text-46fc0de6822b622d4822']],
  [asana, english['wekan-fi-text-1d1180473bbccf1d04aa']],
  [asana, english['wekan-fi-text-b950b838e4e2e93d853c']],
  [recovery, english['wekan-fi-text-4f43a1b7259e1778b9bc']],
];
const exportAccess = english['wekan-fi-text-2954aa439fecaf9116bb'];
const bulkFiles = ', choose several Asana JSON files, or one';
const bulkMembers = english['wekan-fi-text-bf8d3f3b6374ee8e1b0b'];
const splitGuides = ('Azure-DevOps Basecamp Businessmap ClickUp Discord Evernote Focalboard Forgejo GitHub GitLab ' +
    'Gitea Google-Takeout KanbanFlow Kanboard Kanri Leo Linear Mail Markdown Mattermost ' +
    'MeisterTask Microsoft-Lists Microsoft-OneNote Microsoft-Outlook Microsoft-Planner ' +
    'Microsoft-Project Microsoft-Teams Notion Nullboard OPML Obsidian-Kanban Org-mode ' +
    'Pivotal-Tracker Plane Quire Redmine Rocket-Chat Slack Super-Productivity Taiga Tasks-org ' +
    'Taskwarrior Teamwork Telegram TickTick Todo-txt Todoist Vikunja WhatsApp Wrike monday-com').split(' ');
const importExplanations = [
  ['d56201bab825474bc2e2', 'External-Tools'],
  ['e6e65512a19b38cc1874', 'External-Tools'],
  ['745d0fd2e575ce7be2a8', 'External-Tools'],
  ['2ee990b2852bbd725d8d', 'External-Tools'],
  ['ff08faa06831c4ef1a92', 'External-Tools'],
];
const exportGuidance = [
  ['d2d801b10e70035208ff', // Exports that also accept a swimlane, list or card.
    'Asana Azure-DevOps Businessmap ClickUp CSV Evernote Forgejo GitHub GitLab Gitea Jira Kanboard ' +
    'Leo Linear Mail Markdown MeisterTask Microsoft-Lists Microsoft-Planner Nextcloud-Deck Notion OPML Obsidian-Kanban OpenProject ' +
    'Org-mode Pivotal-Tracker Quire Redmine Taiga Taskwarrior Teamwork TickTick Todo-txt Todoist ZenKit monday-com'],
  ['c47aa3b1da558cf03c17', 'Dependencies Focalboard HTML Kanri Nullboard iCalendar'],
  ['ac010936d6da378a678f', 'Kanri Leo Markdown Nullboard OPML Obsidian-Kanban Org-mode Taskwarrior Todo-txt'],
];
const archiveCommands = [
  ['The arguments are files, directories of files, or',
    'Kanri Leo Markdown Nullboard OPML Obsidian-Kanban Org-mode Tasks-org Taskwarrior Todo-txt'],
  ['It takes files, directories of files, or', 'Plane Vikunja Businessmap Rules Taiga Teamwork Wrike'],
  ['The arguments are files, directories of files, or',
    'ClickUp Focalboard Linear MeisterTask Microsoft-Planner Pivotal-Tracker TickTick Todoist'],
  ['takes files, directories of files, or', 'Asana Kanboard Nextcloud-Deck OpenProject Trello ZenKit'],
  ['(files, directories of files, or', 'CSV Excel Forgejo GitHub GitLab Gitea Redmine Super-Productivity'],
];
const selectionSteps = [
  ['Asana', 'to import them.'],
  ['OpenProject', english['wekan-fi-text-272ae0c67b5ecdf6b80c']],
  ['Sandstorm', 'On the import page, choose the app under'],
  ['Sandstorm', 'choose several grain backups.'],
  ['Website', 'Choose several files of the same format in'],
  ['Website', ': each file is a board. A'],
  ['Website', 'of a Markdown or HTML site is one site, one board.'],
  ['External-Tools', english['wekan-fi-text-88d263c2f8f0bba090db']],
  ['External-Tools', 'that holds them, under'],
  ['External-Tools', english['wekan-fi-text-5e765ada68b34935620d']],
  ['External-Tools', english['wekan-fi-text-a0ac0085511230212843']],
  ['CSV', english['wekan-fi-text-2d03edd06e6086211070']],
  ['CSV', 'in your language.'],
  ['Excel', english['wekan-fi-text-ef82a8a902a1d8aff97f']],
  ['Rules', english['wekan-fi-text-cb0e7b70c7d1b25d15a5']],
  ['Plane', english['wekan-fi-text-0a31ed2c5fd25306efdb']],
  ['Plane', english['wekan-fi-text-8ffafb7cc0896c368ff2']],
  ['Vikunja', 'A Vikunja data export'],
  ['Vikunja', english['wekan-fi-text-331bddd3f61fc055a00d']],
  ['Azure-DevOps', 'choose several files.'],
  ['Businessmap', 'files, or one'],
  ['ClickUp', 'choose several CSV files, or one'],
  ['Discord', 'choose several files, or one'],
  ['Jira', ', choose several Jira JSON, XML, RSS or CSV files, or one'],
  ['Notion', ', choose several export files, or one'],
  ['Taiga', 'The import reports these in the loss report:'],
  ['Businessmap', 'The import reports these on the loss report, rather than dropping them silently:'],
  ['Excel', 'exports only those boards.'],
  ['Notion', 'To export only some boards: open'],
  ['CSV', 'To export only some boards:'],
  ['Notion', english['wekan-fi-text-6ce18364b50c91e301c5']],
  ['Businessmap', 'to export only those boards.'],
  ['Businessmap', 'To export only some boards, choose'],
  ['ClickUp', 'in the All Boards sidebar, select the boards, then click'],
];
const exportGuide = [
  'See also:', 'format coverage', 'all formats',
  'To export only some boards, use', 'in the All Boards sidebar, select the boards, then',
  'exports only the boards listed.',
  english['wekan-fi-text-889c8c2a2c60ea8c0578'],
  english['wekan-fi-text-8d66ce5befc77b9bf2ad'],
  exportAccess,
];
const importAccess = [
  english['wekan-fi-text-81f45e2e2e74a85155fd'],
  english['wekan-fi-text-3435769e02f757048ace'],
  english['wekan-fi-text-7ffa1216803499737350'],
  english['wekan-fi-text-3904e6eb2d2f0dd9adcb'],
  english['wekan-fi-text-daa3ffb54670c1a69cee'],
];
const importOverview = english['wekan-fi-text-d8389c7f2262ffe29e2c'];
assert.ok(importOverview.startsWith('Each task has its own steps below'));
const languageGuide = '/docs/Features/Translations/Language-Popup/';
const languageTitle = 'Change language popup';
const dragGuide = '/docs/Features/DragDrop/Drag-Drop/';
const dragIntro = Object.values(english).find(text =>
  text.startsWith('Drag and drop is how you reorder things in WeKan'));
assert.ok(dragIntro);
const dragCases = 'The mobile, All Boards, board and search-result cases are described below.';
const dragStep = 'Grab the item (or its drag handle, when handles are shown) and move it.';
const advisory = '/hall-of-fame/adminbleed/';
const advisoryTitle = 'WeKan — Hall of Fame / AdminBleed';
const audit = '/docs/Features/Translations/Audit-Evidence/';
const boardTerminology = english['wekan-fi-text-db64a99d46b55149dc11'];
const evidence = 'Detailed translation audit evidence';
const homeImport = 'Mass Import/Export/Sync';
const timeout = 'How long an import may take';
const exactMatch = 'The phrase exactly matches the same key in French in a locale with an observed seed problem. ' +
  'Equality alone is not proof: verify language and legitimate shared terminology.';
const finding = 'The pulled wording contains Spanish vocabulary (“tarjeta”) in the Esperanto locale. ' +
  'Check the full phrase rather than protecting it solely because it is non-English.';
// Shared headings, table columns and link text on representative pages.
const sharedGuides = [
  ['/docs/Features/Admin-Panel/Problems/Boards-Report/', 'Kanban (development)'],
  ['/docs/Features/Admin-Panel/People/Login/', 'Log in by full-page redirect by default'],
  ['/docs/Databases/MongoDB/Version-Management/', 'Backward Compatibility'],
  ['/docs/Features/Admin-Panel/Admin-Panel-Allowed-Addresses/', 'Settings enforced on the server'],
  ['/docs/Features/Assistants/', 'Helpers that need no AI'],
  ['/docs/Databases/FerretDB/1/Conformance/', 'What is in it'],
  ['/docs/FAQ/IRC-FAQ/', 'Troubleshooting Email'],
  ['/docs/Features/Admin-Panel/People/Audit-Log/', 'Audit trail'],
  ['/docs/Features/Admin-Panel/Problems/Data-Health/', 'What it shows'],
  ['/docs/Features/Login-Page/CAS/', 'local login protocol tests'],
  ['/docs/API/Role/', 'Board roles'],
  ['/docs/Features/Admin-Panel/People/Roles/', 'Role-based access control'],
  ['/docs/Features/Admin-Panel/People/', 'Table page'],
  ['/docs/Features/Board-Header/Board-Views/Scrum/Product-Backlog/', 'The Scrum Guide'],
];
function check(query, localized, locale, target = path) {
  const input = query.trim().replace(/\s+/gu, ' ');
  // Each assertion checks one page. Avoid rebuilding every archived API
  // document for every query in every language.
  const results = search(db, input, localized, target);
  assert.equal(results.length, 1, locale + ' ' + query);
  assert.ok(results[0].snippet.toLowerCase().includes(input.toLowerCase()), locale + ' ' + query);
}
try {
  check('What it is', undefined, 'en');
  check(homeImport, undefined, 'en', '/');
  const menu = 'All Boards → Add Board → Import → Import board → Asana';
  check(menu, undefined, 'en', asana);
  const bulkImport = 'How to import many boards at once';
  check(bulkImport, undefined, 'en', asana);
  const security = '/docs/Security/Security-Settings/';
  const lockout = english['help-admin-locked-users-what-it-is-description'];
  check(lockout, undefined, 'en', security);
  check('Minimum password length, in characters', undefined, 'en', security);
  check('A plain setting is read from the environment', undefined, 'en',
    '/docs/DeveloperDocs/Adding-new-Snap-settings-to-code/');
  const inventory = '/docs/Compliance/Data-Inventory/';
  const inventoryHtml = readFileSync('_site' + inventory + 'index.html', 'utf8');
  const inventoryHeaders = [...inventoryHtml.matchAll(/<th>([^<]+)<\/th>/gu)].map(match => match[1]);
  assert.equal(inventoryHeaders.length, 9);
  const inventoryRows = [...inventoryHtml.matchAll(/<tr>([\s\S]*?)<\/tr>/gu)]
    .map(row => [...row[1].matchAll(/<td>(.*?)<\/td>/gu)].map(cell => cell[1]))
    .filter(row => row.length);
  for (const row of inventoryRows) assert.equal(row.length, inventoryHeaders.length);
  const collectionCount = inventoryRows.length;
  const personalCount = inventoryRows.filter(row => row[1] !== 'none').length;
  const total = `${collectionCount} collections`;
  const personal = `, ${personalCount} of them with personal data.`;
  assert.ok(inventoryHtml.includes(`<strong>${total}</strong>${personal}`));
  const categories = new Set(inventoryRows.map(row => row[1].replace(/<\/?strong>/gu, '')));
  assert.ok(categories.has('financial, identity, contact') && categories.has('usage, financial'));
  const numericRetention = new Set(inventoryRows.map(row => row[5]).filter(text => /\d/u.test(text)));
  assert.ok(numericRetention.has('2 days (collectionTTL 172800 s)'));
  assert.ok(numericRetention.has('365 days (0 keeps it) (ADMIN_AUDIT_RETENTION_DAYS)'));
  const journals = Object.values(english).filter(text => text.startsWith('Durable, replay-safe journal of a Sync rule '));
  assert.equal(journals.length, 12);
  const storageNotes = [
    ...journals.map(text => [text, []]),
    ['keep-pseudonymous', ['keep-pseudonymous']],
    [english['wekan-fi-text-08771b15adaafab8d9d8'], ['90', 'SYNC_RECEIPT_METADATA_DAYS']],
    [english['wekan-fi-text-50e726f6537f2c83a6cf'], ['activities']],
  ].map(([label, literals]) => {
    const cells = inventoryHtml.split('<td>' + label + '</td>').length - 1;
    assert.ok(cells > 0, label);
    return { label, literals, cells };
  });
  for (const name of names) {
    const dictionary = read('_site/i18n/' + name + '.json');
    const translated = translator(dictionary, path)('What it is');
    assert.ok(translated, 'Missing heading in ' + name);
    for (const source of sizeWarnings) {
      const warning = dictionary[source];
      assert.ok(warning?.endsWith('(') && warning !== source, name + ' missing ' + source);
      assert.deepEqual(sizeTokens(warning), sizeTokens(source), name + ' ' + source);
    }
    const localized = localize(db, dictionary);
    const folderPage = '/docs/Features/Date/';
    const folder = translator(dictionary, folderPage);
    const start = folder('The main page of the ');
    const end = folder(' folder: it lists what the folder holds.');
    assert.ok(start && end, name + ' folder introduction');
    check(start + 'docs/Features/Date' + end, localized, name, folderPage);
    check('The main page of the docs/Features/Date folder', localized, name, folderPage);
    for (const prompt of ['Open a page:', 'Files used by these pages:', 'This folder is part of']) {
      const label = folder(prompt);
      assert.ok(label, name + ' ' + prompt);
      check(label, localized, name, folderPage);
    }
    check(translator(dictionary, security)(lockout), localized, name, security);
    for (const [tool, key] of Object.entries(fileImports)) {
      const target = formats + tool + '/';
      const source = english['import-board-instruction-' + key];
      const instruction = translator(dictionary, target)(source);
      assert.ok(instruction && instruction !== source, name + ' ' + tool);
      assert.ok(localized.get(target).body.includes(instruction.replace(/\s+/gu, ' ')), name + ' ' + tool);
      check(instruction, localized, name, target);
      check(source, localized, name, target);
    }
    const importGuide = formats + 'External-Tools/';
    const importLabel = translator(dictionary, importGuide);
    for (const key of ['import-one-board-per-project', 'import-one-board-per-project-hint',
      'import-members-mode-heading',
      'import-members-mode-map', 'import-members-mode-placeholder', 'import-members-mode-me',
      'map-to-existing-user-desc', 'map-to-existing-user', 'inactive-member', 'export-all-boards-hint']) {
      const source = english[key];
      const value = importLabel(source);
      assert.ok(value, name + ' ' + key);
      check(value, localized, name, importGuide);
      check(source, localized, name, importGuide);
      if (key === 'import-one-board-per-project') {
        for (const tool of splitGuides) {
          const target = formats + tool + '/';
          assert.ok(localized.get(target).body.includes(value.replace(/\s+/gu, ' ')), name + ' ' + tool);
        }
      }
    }
    const memberGuides = '/docs/Features/Member-Settings/';
    for (const guide of ['', 'Change-Avatar', 'Change-Font', 'Change-Language', 'Change-Password',
      'Change-Settings', 'Date', 'Edit-Profile', 'Hidden-Boards', 'Invite-People', 'Passkeys', 'SQRL']) {
      const target = memberGuides + (guide ? guide + '/' : '');
      const t = translator(dictionary, target);
      for (const part of ['what-it-is', 'how-it-works']) {
        const key = 'help-member-' + (guide.toLowerCase() || 'settings') + '-' + part + '-description';
        const source = english[key];
        const value = t(source);
        assert.ok(value && localized.get(target).body.includes(value.replace(/\s+/gu, ' ')), name + ' ' + key);
        if (guide === 'Change-Language' && part === 'how-it-works') {
          check(value, localized, name, target);
          check(source, localized, name, target);
        }
      }
    }
    for (const {page, keys, id, detail} of featureGuides) {
      const t = translator(dictionary, page);
      const body = localized.get(page).body;
      if (detail && region(name) === 'Europe') {
        const value = t(detail);
        assert.ok(value && body.includes(value.replace(/\s+/gu, ' ')), name + ' ' + id);
        check(value, localized, name, page);
        check(detail, localized, name, page);
      }
      for (const key of keys) {
        const source = english[key];
        const value = t(source);
        assert.ok(value && body.includes(value.replace(/\s+/gu, ' ')), name + ' ' + key);
        if (key === keys[1] && ['card-description', 'sidebar-filter', 'board-settings-subtasks'].includes(id)) {
          check(value, localized, name, page);
          check(source, localized, name, page);
        }
      }
    }
    for (const {page, key} of boardViewGuides) {
      const source = english[key];
      const value = translator(dictionary, page)(source);
      assert.ok(value && localized.get(page).body.includes(value.replace(/\s+/gu, ' ')), name + ' ' + key);
      if (key === 'help-board-view-website-how-it-works-description') {
        check(value, localized, name, page);
        check(source, localized, name, page);
      }
    }
    for (const {page, keys, labels, id} of administratorGuides) {
      const t = translator(dictionary, page);
      const body = localized.get(page).body;
      for (const key of keys) {
        const source = english[key];
        const value = t(source);
        assert.ok(value && body.includes(value.replace(/\s+/gu, ' ')), name + ' ' + key);
        if (['problems-broken-cards', 'feature-profiles', 'domains', 'ldap', 'backup'].includes(id) && key === keys[0]) {
          check(value, localized, name, page);
          check(source, localized, name, page);
        }
      }
      if (region(name) === 'Europe') {
        for (const label of labels) {
          const value = t(label);
          assert.ok(value && body.includes(value.replace(/\s+/gu, ' ')), name + ' ' + page + ' ' + label);
          if (label.startsWith('Leave enough free space')) {
            check(value, localized, name, page);
            check(label, localized, name, page);
          }
        }
      }
    }
    const sponsorship = '/sponsor/';
    const prices = translator(dictionary, sponsorship);
    const platinum = english['wekan-fi-sponsorship-400'];
    check(prices(platinum), localized, name, sponsorship);
    check(platinum, localized, name, sponsorship);
    for (const amount of [200, 100, 50]) {
      const offer = prices(english['wekan-fi-sponsorship-' + amount]);
      assert.ok(offer && localized.get(sponsorship).body.includes(offer), name + ' ' + amount);
    }
    check(translated, localized, name);
    check('What it is', localized, name);
    const guide = translator(dictionary, asana);
    const paste = 'Paste the JSON into the text box. Tick the parts to import.';
    const kanboard = formats + 'Kanboard/';
    const translatedPaste = translator(dictionary, kanboard)(paste);
    assert.ok(translatedPaste?.includes('JSON'), name);
    check(translatedPaste, localized, name, kanboard);
    check(paste, localized, name, kanboard);
    const csv = 'Open the CSV file in a text editor and copy all of it.';
    const csvPage = formats + 'Todoist/';
    const csvText = translator(dictionary, csvPage)(csv);
    assert.ok(csvText?.includes('CSV') && localized.get(csvPage).body.includes(csvText), name + ' CSV');
    const files = guide(bulkFiles);
    assert.ok(files?.includes('Asana') && files.includes('JSON'), name);
    assert.match(files, /^(?:, | )/u, name);
    assert.ok(localized.get(asana).body.includes((guide('Import many boards') + files + ' .zip').replace(/\s+/gu, ' ')), name);
    for (const tool of ['Basecamp', 'Google-Keep', 'Google-Tasks', 'KanbanFlow',
      'Microsoft-OneNote', 'Microsoft-Teams', 'Microsoft-To-Do', 'Planka']) {
      const page = formats + tool + '/';
      const api = translator(dictionary, page);
      const title = tool === 'Planka' ? 'Reading API metadata' : "Reading from the service's API";
      const request = english['wekan-fi-text-9af4c9428edf1b86e728'];
      const field = english['wekan-fi-text-37a1d15d1d169171783c'];
      const body = localized.get(page).body;
      assert.ok(api(title)?.includes('API') && body.includes(api(title) + api(request)), name + ' ' + page);
      assert.ok(body.includes(api(field)), name + ' ' + page);
      assert.deepEqual(sizeTokens(api(request)), sizeTokens(request), name);
      assert.deepEqual(sizeTokens(api(field)), sizeTokens(field), name);
    }
    const taiga = formats + 'Taiga/';
    const taigaLabel = translator(dictionary, taiga);
    for (const phrase of ['format coverage table', 'creates the board.']) {
      const label = taigaLabel(phrase);
      assert.ok(label && localized.get(taiga).body.includes(label), name + ' ' + phrase);
      check(label, localized, name, taiga);
      check(phrase, localized, name, taiga);
    }
    for (const [service, phrase, file] of [
      ['ClickUp', 'The Playwright case is in', 'import-export-format-audit.e2e.js'],
      ['Leo', 'The Playwright cases are in', 'leo-outline-import.e2e.js'],
    ]) {
      const target = formats + service + '/';
      const label = translator(dictionary, target)(phrase);
      assert.ok(label?.includes('Playwright'), name + ' ' + service);
      const reference = label.replace(/\s+/gu, ' ') + ' tests/playwright/specs/' + file;
      assert.ok(localized.get(target).body.includes(reference), name + ' ' + reference);
      check(reference, localized, name, target);
    }
    const batchHeading = english['wekan-fi-text-6b8d13b6bbcd52ca2358'];
    const batchAction = english['wekan-fi-text-6b5d7f4c54fbbb87d49a'];
    for (const [service, id] of [
      ['Fizzy', 'f5d345c544b551fcee28'], ['Focalboard', '0785b232d028fc8946bd'],
      ['Nextcloud-Deck', '7c6294fee21ca04cb1d0'], ['OpenProject', '24cfe1b696a67974134a'],
      ['Plane', 'f4393359590cf809865f'], ['Redmine', '139e57813305499bd646'],
      ['Taiga', '3500b23c3ba8bdddbc6f'], ['Vikunja', 'e2768a24c75f0951ceff'],
    ]) {
      const target = formats + service + '/';
      const t = translator(dictionary, target);
      const body = localized.get(target).body;
      assert.ok(t(batchHeading) && body.includes(t(batchHeading)), name + ' ' + service);
      assert.ok(t(batchAction) && /^[, ،，、፣]/u.test(t(batchAction)), name);
      const instruction = t('Import from API') + t(batchAction);
      check(instruction, localized, name, target);
      check('Import from API' + batchAction, localized, name, target);
      const setup = english['wekan-fi-text-' + id];
      const connection = t(setup);
      assert.ok(connection && body.includes(connection + ' ' + instruction), name + ' ' + service);
      for (const token of setup.match(/URL|API|REST|Redmine|Taiga|Nextcloud|Boards|Plane/gu)) {
        assert.ok(connection.includes(token), name + ' ' + service + ' ' + token);
      }
      check(connection, localized, name, target);
      check(setup, localized, name, target);
    }
    const zipSuffix = english['wekan-fi-text-c9603a1adbac4e48a847'];
    const zipBody = '{ "zipBase64": "..." }';
    const zipWords = dictionary.__docs['@zip-request'];
    for (const service of ['Discord', 'Evernote', 'Google-Takeout', 'Mail', 'Mattermost', 'Slack',
      'Telegram', 'WhatsApp', 'Fizzy', 'Rocket-Chat', 'Website']) {
      const target = formats + service + '/';
      const t = translator(dictionary, target);
      const item = service === 'Fizzy' ? "with one card's" : service === 'Rocket-Chat' ? "with one room's" : null;
      const file = service === 'Website' ? "with the file's text, the JSON, or a" : "with the file's text, or a";
      const lead = item ? item + ' .json text, or a' : file;
      const translated = item ? zipWords[item] + ' .json ' + zipWords['text, or a'] : zipWords[file];
      assert.ok(translated && translated !== lead, name + ' ' + service);
      assert.equal(t(' as ', { textContent: zipBody }), ' ' + zipWords.as + ' ', name);
      assert.equal(t(' as ', { textContent: '{ "binaryBase64": "..." }' }), undefined, name);
      check(translated + ' .zip ' + zipWords.as + ' ' + zipBody, localized, name, target);
      check(lead + ' .zip as ' + zipBody, localized, name, target);
      if (!item && service !== 'Website') {
        const suffix = t(zipSuffix);
        assert.ok(suffix && /^(?:[,،፣]\s|，)/u.test(suffix), name);
        check(suffix, localized, name, target);
        check(zipSuffix, localized, name, target);
      }
    }
    const microsoft = dictionary.__docs['@microsoft-request'];
    const binaryBody = '{ "binaryBase64": "..." }';
    for (const [service, first, ext] of [
      ['OneNote', 'with the JSON, or', null],
      ['Outlook', 'with', '.msg'],
      ['Teams', 'with the JSON,', '.tar'],
    ]) {
      const target = formats + 'Microsoft-' + service + '/';
      const t = translator(dictionary, target);
      const route = 'POST /api/boards/import/' + service.toLowerCase();
      const original = ext ? first + ' ' + binaryBody + ' for a ' + ext + ', or ' + zipBody + ' for a .zip' :
        first + ' ' + zipBody + ' for the .zip';
      const localizedRequest = ext ?
        [microsoft[first], binaryBody, microsoft['for a'], ext, microsoft[', or'], zipBody, microsoft['for a'], '.zip'] :
        [microsoft[first], zipBody, microsoft['for the'], '.zip'];
      check(route + ' ' + original, localized, name, target);
      check(route + ' ' + localizedRequest.join(' '), localized, name, target);
      assert.equal(t('with', {textContent: zipBody}), undefined, name);
      assert.equal(t('for a', {textContent: '.txt'}), undefined, name);
    }
    const todoImport = formats + 'Microsoft-To-Do/';
    const fetched = english['wekan-fi-text-f11c35cf733608905955'];
    check(fetched, localized, name, todoImport);
    check(microsoft[fetched], localized, name, todoImport);
    const fetchLabels = dictionary.__docs['@fetched-json'];
    assert.equal(translator(dictionary, formats + 'Mail/')(') as'), undefined, name);
    for (const [service, source, field, id] of [
      ['Google-Keep', 'googlekeep', 'notes', '92facfb8bf38d721d900'],
      ['Google-Tasks', 'googletasks', 'lists', 'f69aa866836442010528'],
      ['Microsoft-To-Do', 'mstodo', 'lists', '305c6832664dada3728e'],
    ]) {
      const target = formats + service + '/';
      const post = 'POST /api/boards/import/' + source;
      const payload = '{ "' + source + '": true, "' + field + '": [...] }';
      const help = english['wekan-fi-text-' + id];
      const sentence = lookup => lookup('The HTTP route is') + ' ' + post + ' ' +
        lookup('with the fetched JSON (') + payload + lookup(') as') + ' board' + lookup(help);
      const translated = sentence(key => fetchLabels[key]);
      assert.ok(translated.includes('HTTP') && translated.includes('JSON'), name);
      assert.ok(fetchLabels[help].includes(service === 'Google-Tasks' ? 'API' : 'REST'), name);
      check(translated, localized, name, target);
      check(sentence(key => key), localized, name, target);
    }
    for (const service of ['Forgejo', 'Gitea', 'GitLab']) {
      const page = formats + service + '/';
      const translate = translator(dictionary, page);
      const route = service === 'GitLab' ? 'namespace/project' : 'owner/repository';
      const details = english['wekan-fi-text-' + (service === 'GitLab' ? '0fe7509419b2b142bf91' : '4fa3c5c057132c7afa1b')];
      const heading = english['wekan-fi-text-c6fab14b72d21a19be1d'];
      const bulk = english['wekan-fi-text-88e43c123d2ede4ef1f3'];
      assert.ok(translate(heading) && translate(heading) !== heading, name + ' ' + service);
      for (const t of [translate, text => text]) {
        const setup = [t('Use'), t('List Sync'), t('with the server URL, an access token and'), route].join(' ');
        check(setup + t(details), localized, name, page);
        check(t(bulk) + ' ' + t('test coverage'), localized, name, page);
      }
    }
    for (const service of ['Forgejo', 'Gitea', 'GitHub', 'GitLab']) {
      const page = formats + service + '/';
      const translate = translator(dictionary, page);
      const unit = service === 'GitLab' ? 'project' : 'repository';
      const split = ': each swimlane the import would create becomes its own board, named after that swimlane.' +
        ' A ' + service + ' import always puts every issue in one swimlane,';
      const files = ', so for ' + service + ' this option makes no difference. To get one board per ' +
        unit + ', save each ' + unit + "'s issues to its own file and choose all the files. " +
        'Links (parent cards, dependencies) between cards that end up on different boards are reported in the loss report rather than kept.';
      assert.ok(translate(split)?.includes(service) && translate(files)?.includes(service), name + ' ' + service);
      const instructions = translate(split) + ' ' + translate('Default') + translate(files);
      assert.ok(localized.get(page).body.includes(instructions.replace(/\s+/gu, ' ')), name + ' ' + unit);
    }
    for (const [service, key] of [
      ['Wrike', 'wekan-fi-text-1e305fa8ee00ed493110'],
      ['Plane', 'wekan-fi-text-39c78fe17ad03cc6551e'],
      ['Taiga', 'wekan-fi-text-71e55fb42ab4bd3149ad'],
      ['Businessmap', 'wekan-fi-text-c9011aca2638f43e9534'],
      ['monday-com', 'wekan-fi-text-d9a43c642ce67ca8f33d'],
      ['Vikunja', 'wekan-fi-text-5137645fa40319ba2414'],
      ['Teamwork', 'wekan-fi-text-b75e4b8179878b076f4d'],
      ['Org-mode', 'wekan-fi-text-4cd969cf99acef568db5'],
    ]) {
      const target = formats + service + '/';
      const source = english[key];
      const instruction = translator(dictionary, target)(source);
      assert.ok(instruction && localized.get(target).body.includes(instruction), name + ' ' + service);
      check(instruction, localized, name, target);
      check(source, localized, name, target);
    }
    const menuLabel = guide(menu);
    assert.ok(menuLabel?.endsWith(' → Asana'), 'Import path in ' + name);
    check(menuLabel, localized, name, asana);
    check(menu, localized, name, asana);
    const heading = guide(timeout);
    if (region(name) === 'Europe') {
      assert.ok(heading && heading !== timeout, 'Missing import timeout heading in ' + name);
    }
    if (heading) {
      check(heading, localized, name, asana);
      check(timeout, localized, name, asana);
    }
    for (const service of ['GitHub', 'Gitea', 'Forgejo', 'GitLab']) {
      const target = formats + service + '/';
      const translate = translator(dictionary, target);
      const omitted = 'comments that exist on ' + service + ' but were not embedded in the file;';
      const lost = translate(omitted);
      assert.ok(lost?.includes(service), name + ' ' + service);
      check(lost, localized, name, target);
      check(omitted, localized, name, target);
      if (service === 'GitLab') continue;
      const embedded = translate('embedded comments without text.');
      const field = 'comments_data ' + translate('(added by your script):') + ' body';
      const testNote = service === 'GitHub' ? '(embedded comments),' : '(embedded comments, shared by the three),';
      const reference = 'tests/kanboardLinksGithubComments.test.cjs ' + translate(testNote);
      for (const part of [embedded, field, reference]) {
        assert.ok(localized.get(target).body.includes(part), name + ' ' + service + ' ' + part);
      }
    }
    for (const [service, commentField] of [
      ['Kanboard', 'Comment text, author and date'],
      ['Focalboard', 'Comments, with their date'],
      ['Jira', 'Card comments with available author and date'],
      ['Tasks-org', 'Comments (message, date)'],
      ['KanbanFlow', 'Comments keep their author and date.'],
      ['Vikunja', 'Comments as HTML'],
      ['External-Tools', 'Jira comments (.rss)'],
      ['Basecamp', 'Comments ('],
    ]) {
      const target = formats + service + '/';
      const label = translator(dictionary, target)(commentField);
      assert.ok(label, name + ' ' + service + ' ' + commentField);
      const query = service === 'Basecamp' ? label + 'content, creator, created_at)' : label;
      assert.ok(localized.get(target).body.includes(query), name + ' ' + query);
      check(query, localized, name, target);
    }
    for (const [service, attachmentFields] of [
      ['WeKan', ['JSON (without attachments)', 'JSON (without archived items)', '.zip (Attachments)']],
      ['Trello', ['Trello .zip Attachments', 'As a Trello .zip, with the attachments']],
      ['Sync', ['Jira attachment API', 'OpenProject attachment API', 'Sandstorm Attachments']],
      ['Jira', ['Issue attachments']],
      ['Kanboard', ['attachment limits']],
    ]) {
      const target = formats + service + '/';
      const translate = translator(dictionary, target);
      for (const field of attachmentFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check(label, localized, name, target);
      }
    }
    for (const [service, checklistFields] of [
      ['Markdown', ['Checklist item']],
      ['Leo', ['Finished checklist item']],
      ['Trello', ['Checklists and items']],
      ['Planka', ['Checklists and completion']],
      ['Kanboard', ['Checklist titles and completion']],
      ['Kanri', ['Checklist "Tasks"']],
      ['Obsidian-Kanban', ['Checklist "Checklist"']],
      ['Google-Keep', ['Checklist "Items"']],
    ]) {
      const target = formats + service + '/';
      const translate = translator(dictionary, target);
      for (const field of checklistFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check(label, localized, name, target);
      }
    }
    for (const [target, statusFields] of [
      ['/docs/Databases/MongoDB/Compatibility-Guide/', ['MongoDB Compatibility Guide', '✅ Full compatibility', 'Compatibility Status']],
      ['/docs/Security/PerUserDataAudit2025-12-23/QUICK_START/', ['Is it backward compatible?', '✅ Backward compatible']],
      ['/docs/Design/Wekan-vs-Trello-vs-Restyaboard/', ['Yes, card activities', 'Yes, at All Boards page']],
      [formats + 'Microsoft-Planner/', ['Completed Checklist Items']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of statusFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check(label, localized, name, target);
      }
    }
    for (const [target, platformFields] of [
      ['/docs/DeveloperDocs/Roadmap-Export-Audit/', ['RAD/Mobile/Desktop App/Accessible/Voice/HTML4 prototypes that use WeKan API', 'Mobile and Desktop apps']],
      ['/docs/Design/Multiverse/WeKan-Multiverse-Roadmap/', ['Prototypes']],
      ['/docs/Features/Accessibility/Accessibility-Improvements/', ['Voice control', '♿ Accessibility Features', 'Accessibility Testing']],
      [formats + 'Slack/', ['Wikipedia: Slack, the chat app']],
      [formats + 'Discord/', ['Wikipedia: Discord, the chat app']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of platformFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check(label, localized, name, target);
      }
    }
    for (const [target, jsonFields] of [
      ['/docs/Features/Translations/Audit-Evidence/', ['The card-copy example is not valid JSON. Translate the sample prose while preserving JSON syntax and property names.']],
      [formats + 'External-Tools/', ['GitLab issues JSON, with milestones', 'Trello board JSON', 'Project export (dump) JSON']],
      [formats + 'Jira/', ['REST issue-search JSON']],
      [formats + 'Kanboard/', ['JSON and ZIP export']],
      [formats + 'Sync/', ['Board JSON']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of jsonFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, spreadsheetFields] of [
      [formats + 'CSV/', ['Import columns', 'Export columns', 'CSV / TSV column']],
      [formats + 'Microsoft-Planner/', ['Export plan to Excel']],
      [formats + 'Excel/', ['Excel Workbook (.xlsx)', 'Excel column']],
      [formats + 'Redmine/', ['CSV export options', 'All Columns']],
      [formats + 'Notion/', ['Yes/No column', 'Swimlane column', 'Number column']],
      [formats + 'Rules/', ['WeKan CSV row']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of spreadsheetFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check(label, localized, name, target);
      }
    }
    for (const [target, printFields] of [
      [formats + 'PDF/', ['. PDF is export only.', 'There is nothing to import: PDF has no import.', '. The PDF downloads.', 'Open it in any PDF reader, or print it.']],
      [formats + 'Excel/One-Card-Layout/', ['Images in the PDF', 'attachments that are images']],
      [formats + 'Wrike/', ['Exporting and Printing Table View']],
      ['/docs/Design/Wekan-vs-Trello-vs-Restyaboard/', ['Print card', 'Print board']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of printFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, containerFields] of [
      ['/docs/Features/Accessibility/', ['Images']],
      ['/docs/Platforms/FOSS/Container/Docker/', ['Images', 'Docker Containers']],
      ['/docs/Platforms/FOSS/Container/Snap/Many-Snaps-on-LXC/', ['New Debian container', 'Start new lxc container']],
      ['/docs/Platforms/Propietary/Cloud/AWS/', ['Removing images:', 'Removing containers:']],
      ['/docs/Databases/FerretDB/1/SpeedTest/', ['docker-compose.yml mysql profile', 'docker-compose.yml postgresql profile']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of containerFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check(label, localized, name, target);
      }
    }
    for (const [target, backupFields] of [
      [formats + 'Tasks-org/', ['Import backup', 'Tasks.org: Backups']],
      [formats + 'TickTick/', ['Generate backup', 'Backup & Import']],
      [formats + 'Super-Productivity/', ['Sync & Backup', 'Restore Data From Backup']],
      ['/docs/Platforms/FOSS/Container/Docker/', ['Backup before upgrade']],
      ['/docs/Platforms/FOSS/Container/Sandstorm/', ['Please backup first.']],
      ['/docs/Backup/Backup/', ['Snap backup-restore v1', 'Snap backup-restore v2']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of backupFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, loginFields] of [
      ['/docs/Browsers/PWA/', ['Navigate to login page of Wekan.']],
      ['/docs/Features/Login-Page/Nextcloud/', ['Sign in with Oidc', 'Login with Nextcloud']],
      ['/docs/Features/Login-Page/OAuth2/', ['OIDC button text', 'Login with OIDC button']],
      ['/docs/Features/Login-Page/Keycloak/', ['Click the OIDC button on the sign-in page.', 'Keycloak login using OAuth2/OIDC']],
      ['/docs/Features/Member-Settings/Passkeys/', ['Member Settings / Passkeys']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of loginFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, passwordFields] of [
      ['/docs/Features/Login-Page/Forgot-Password/', [
        'Reset your password by email', 'This requires working outgoing email.',
        'Enter your email address and submit the form.',
        'Open the link in the email and set a new password.',
      ]],
      ['/docs/Features/Member-Settings/Change-Password/', ['Member Settings / Change Password']],
      ['/docs/Features/Email/Troubleshooting-Mail/', ['Enable below email settings']],
      ['/docs/Features/Admin-Panel/Problems/Password-length/', ['Admin Panel → Problems → Password length']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of passwordFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, invitationFields] of [
      ['/docs/Features/Member-Settings/Invite-People/', [
        'Member Settings / Invite People', 'Send invitations', 'The invitation code',
      ]],
      ['/docs/Features/Admin-Panel/People/Roles/', ['Who may invite to a board', 'Build a custom role']],
      ['/docs/Features/Board-Sidebar/Members/Roles/', ['Invitations', 'Changing the role']],
      ['/docs/Features/Login-Page/Adding-users/', ['First user is admin']],
      ['/docs/Features/Admin-Panel/Problems/API/', ['Open your member menu (your avatar at the top right) and click']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of invitationFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, scopeFields] of [
      [formats + 'CSV/', ['Select what to include']],
      [formats + 'Focalboard/', ['This format is available only for whole boards.']],
      [formats + 'Asana/', ['all formats']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of scopeFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, apiFields] of [
      ['/docs/API/Boards/', ['HTTP Method', 'Example request']],
      ['/docs/API/REST-API/', ['Example request (JSON)', 'Requires Auth (Board admin)']],
      ['/docs/API/Cards/', ['Requires Auth (Board write access)', 'Example response']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of apiFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, guideFields] of [
      ['/docs/Features/Admin-Panel/Validation/', ['Files (', 'Global Webhooks (']],
      [formats + 'Google-Tasks/', ['subtasks (']],
      [formats + 'Nullboard/', ['Export all boards…']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of guideFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, webhookFields] of [
      ['/docs/Features/Board-Sidebar/Board-Settings/Outgoing-Webhooks/Chat/Mattermost/',
        ['· Select this option to stop sending without deleting the webhook.', 'At once or queued']],
      ['/docs/Features/Board-Sidebar/Board-Settings/Outgoing-Webhooks/Receiving-Webhooks/',
        ['Enter a token only if the receiver requires one. (', '· Save your changes to the webhook.']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of webhookFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, auditFields] of [
      ['/docs/Features/Translations/Audit-Evidence/',
        ['Translation local value', 'Translation Transifex value', 'Wrong writing script used']],
      ['/docs/Features/Translations/Audit/', ['Pending review or repair']],
      ['/docs/Features/Admin-Panel/People/Audit-Log/', ['Rows per page']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of auditFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, advisoryFields] of [
      ['/hall-of-fame/', ['Source fix', 'Fix and verification',
        'Reported privately by Javier García Herrera through GitHub Security Advisory']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of advisoryFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, testFields] of [
      ['/docs/Features/Accessibility/Audit/', ['4 tests pass (Chromium)', '7 tests pass']],
      ['/docs/Features/Translations/Audit-Evidence/', ['Browser verification', '1 passed (3.8s)']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of testFields) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, fillReports] of [
      ['/docs/Features/Translations/Audit/',
        ['Filled three English placeholders in each of', 'Filled 23 English placeholders in Cherokee (']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of fillReports) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, adminInstructions] of [
      ['/docs/Features/Admin-Panel/Problems/Speed/',
        ['Log in as a site administrator.', 'In the left menu, under']],
      ['/docs/Features/Admin-Panel/Problems/Compliance/', ['Sign in as a site administrator and open']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of adminInstructions) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, boardSteps] of [
      ['/docs/Features/Board-Header/Board-Views/Calendar-Mode/',
        ['Open a board.', 'Click a card to open it.']],
      ['/docs/Features/Assistants/', ['Board menu → Summary', 'Board menu → Rules']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of boardSteps) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const service of ['Discord', 'Google Takeout', 'Slack', 'Telegram', 'WhatsApp']) {
      const target = formats + service.replace(' ', '-') + '/';
      const source = service + ' has no import of its own for a file WeKan could write, so WeKan does not export to it. ' +
        'Export the board in another format, for example';
      const notice = translator(dictionary, target)(source);
      assert.ok(notice && notice !== source, name + ' ' + service);
      assert.equal(localized.get(target).body.split(notice).length - 1, 2, name + ' ' + service);
      check([...notice].slice(0, 60).join(''), localized, name, target);
    }
    for (const [target, importSteps] of [
      [formats + 'External-Tools/', ['Choose a project with an API key', 'Choose a list with an API token']],
      [formats + 'Sync/', ['For Jira, Linear and OpenProject, select', 'For KanbanFlow, select']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of importSteps) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, exportNotes] of [
      [formats + 'Asana/', ["JSON exports whose cards are one array are written a page at a time: Trello, Jira, Asana, Zenkit, OpenProject, GitHub"]],
      [formats + 'Quire/', ["Ten more exports are written a page of cards at a time, their references read in a light first pass"]],
      [formats + 'Notion/', ["The Markdown, Obsidian, OPML and Org mode outlines and the Notion CSV are written a page of cards at a time"]],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of exportNotes) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, navigationLabels] of [
      ['/hall-of-fame/tokenbleed/', ['Contents / TokenBleed']],
      ['/docs/Features/Newest-Features/', ['Board Settings / Export; Add Board / Import']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of navigationLabels) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, severityNotes] of [
      ['/hall-of-fame/', [
        'CWE-863. Moderate severity. CVE requested. Fix prepared for the Upcoming release.',
        'High severity. Fixed in WeKan v13.52.',
      ]],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of severityNotes) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, recurrenceNotes] of [
      ['/docs/Features/Cards/Card-Recurrence/', ['Recurring Tasks']],
      ['/docs/Features/Board-Sidebar/Board-Settings/Import-Export/TickTick/', [
        'repeat rules: a repeating task is imported once;',
      ]],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of recurrenceNotes) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, limitLabels] of [
      ['/docs/Platforms/Webserver/Nginx/', ['Attachment file size']],
      ['/docs/Features/Help-Button/', ['At most 600 characters']],
      ['/docs/Features/Admin-Panel/Problems/Impersonation-Report/', ['Rows per page:']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of limitLabels) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, sourceReviewNotes] of [
      ['/docs/DeveloperDocs/Open-Issue-Completion-Audit-2026-09/', [
        'The first listed regression suite entered the repository in',
        '; the present source was rechecked, rather than assuming that old coverage still proves the current behavior.',
      ]],
      ['/hall-of-fame/', ['. Targeted tests pass; live browser execution remains pending. CVE requested.']],
    ]) {
      const translate = translator(dictionary, target);
      for (const field of sourceReviewNotes) {
        const label = translate(field);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + field);
        check([...label].slice(0, 60).join(''), localized, name, target);
      }
    }
    for (const [target, versionLabels] of [
      ['/hall-of-fame/userbleed/', ['Affected WeKan v0.11.1-rc2 - v1.03']],
      ['/hall-of-fame/bflableed/', ['Affected WeKan v9.20-v9.22']],
      ['/hall-of-fame/adminbleed/', ['Affected WeKan v6.85 and earlier']],
      ['/hall-of-fame/snowbleed/', ['Affected WeKan v8.19']],
      ['/hall-of-fame/dnsbleed/', ['Affected WeKan v8.36 and later']],
      ['/hall-of-fame/scannerbleed/', ['Affected WeKan v9.06 and earlier through the current release']],
      ['/docs/Features/Rules/Rules/', ['Move all cards in a list', 'move all cards']],
      ['/docs/Features/Cards/', ['Move Card to Archive / Restore']],
      ['/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Sync/', [
        'WeKan → Google Tasks (Move Card to Archive, Restore)',
        'WeKan → GitLab (Move Card to Archive, Restore)',
        'WeKan → Todoist (Archive card, Restore)',
      ]],
      [inventory, journals],
    ]) {
      const translate = translator(dictionary, target);
      const labels = versionLabels.map(text => translate(text));
      assert.equal(new Set(labels).size, labels.length, name + ' distinct translations in ' + target);
      for (const [index, label] of labels.entries()) {
        const source = versionLabels[index];
        assert.ok(label && label !== source && localized.get(target).body.includes(label.replace(/\s+/gu, ' ')),
          name + ' ' + source);
        if (target !== inventory || index === 0) {
          check(label, localized, name, target);
          check(source, localized, name, target);
        }
      }
    }
    const reportLocation = 'Admin Panel → Problems → Recovery';
    for (const service of ['GitHub', 'GitLab', 'Forgejo', 'Gitea', 'WeKan', 'Mail', 'Google-Takeout']) {
      const target = formats + service + '/';
      const translate = translator(dictionary, target);
      let instruction;
      if (service === 'Mail' || service === 'Google-Takeout') {
        const suffix = service === 'Mail' ? ', and read the loss report.' :
          ', and read the loss report: it lists the products in the zip that have no place on a board.';
        const ending = translate(suffix);
        assert.match(ending, /^(?: |[,،] |[，、])/u, name + ' ' + service);
        const click = translate('Click ');
        assert.ok(click?.trim(), name + ' ' + service);
        instruction = click + translate('Import') + ending;
      } else {
        const parts = service === 'WeKan' ? [
          'Read the loss report on the import page, if there is one. It is also kept in',
        ] : [
          'If anything could not be brought over, the import page shows it under',
          'Imported with warnings',
          'before it opens the board. The same report is kept in',
        ];
        instruction = [...parts, reportLocation].map(part => translate(part)).join(' ');
      }
      assert.ok(localized.get(target).body.includes(instruction), name + ' ' + service + ' ' + instruction);
      check(instruction, localized, name, target);
    }
    if (region(name) === 'Europe') {
      for (const [guide, keys] of [
        ['Change-Avatar', ['204f6cebed059d772645', '20816510f76bec1e1fb3']],
        ['Change-Settings', ['c7910120a00de5f6b4fa', '039ed49cb53d57f63a20']],
      ]) {
        const target = memberGuides + guide + '/';
        for (const key of keys) {
          const label = english['wekan-fi-text-' + key];
          const value = translator(dictionary, target)(label);
          assert.ok(value && localized.get(target).body.includes(value), name + ' ' + label);
        }
      }
      const loginIndex = '/docs/Features/Login-Page/';
      const loginLabel = translator(dictionary, loginIndex);
      for (const key of ['00666ed2531a8b9fb4ff', 'b5b3991de7d1c9faa47a', '02f865a6cf7af20d2ee1',
        '0bb872b5e6833785cbb7', 'a6dfe059c61dc6dabcd4']) {
        const text = english['wekan-fi-text-' + key];
        const value = loginLabel(text);
        assert.ok(value, name + ' ' + text);
        check(text, localized, name, loginIndex);
        check(value, localized, name, loginIndex);
      }
      for (const [provider, text] of [
        ['Two-Factor-Authentication', english['wekan-fi-text-9224443b26974d58905a']],
        ['Two-Factor-Authentication', english['wekan-fi-text-63b58058c6101652b929']],
        ['Two-Factor-Authentication', english['twoFactorAuth-enabled']],
        ['Passkeys', 'Passkeys / Log out everywhere'],
        ['Passkeys', english['wekan-fi-text-1ab16279868f58e41aec']],
        ['Passkeys', english['wekan-fi-text-a96d2d799f18574029b8']],
        ['Passkeys', english['log-out-everywhere-confirm']],
        ['Forgot-Password', 'Reset your password by email'],
        ['Forgot-Password', 'Open the link in the email and set a new password.'],
        ['Passwordless', 'Use a one-time sign-in code'],
        ['Passwordless', 'Enter your email address and request a code.'],
        ['Keycloak', 'Click the OIDC button on the sign-in page.'],
        ['Google-login', english['wekan-fi-text-4dd0d37d08377e6e2a37']],
        ['Nextcloud', english['wekan-fi-text-1b0dc24bcd98823a2a9c']],
        ['LDAP', english['wekan-fi-text-880aa7243d4f6ab049b9']],
      ]) {
        const target = '/docs/Features/Login-Page/' + provider + '/';
        const translated = translator(dictionary, target)(text);
        assert.ok(translated, name + ' ' + provider);
        check(text, localized, name, target);
        check(translated, localized, name, target);
      }
      for (const [target, label] of sharedGuides) {
        const value = translator(dictionary, target)(label);
        assert.ok(value && localized.get(target).body.includes(value), name + ' ' + label);
        check(label, localized, name, target);
        check(value, localized, name, target);
      }
      for (const [guide, title] of [
        ['Cards/Watch-Star/', 'Card menu / Watch, Star'],
        ['Lists/Select-All-Cards/', 'List menu / Select all cards in this list'],
        ['Swimlanes/Select-Color/', 'Swimlane menu / Select Color'],
      ]) {
        const target = '/docs/Features/' + guide;
        const translated = translator(dictionary, target)(title);
        assert.ok(translated, name + ' ' + title);
        check(translated, localized, name, target);
        check(title, localized, name, target);
      }
      for (const [guide, phrase] of [
        ['Lists/Star/', "Open the starred list from the header's bookmarks dropdown, or from the"],
        ['Swimlanes/Star/', 'To remove the star, open the menu again and click'],
        ['Swimlanes/Star/', 'from the member menu.'],
      ]) {
        const target = '/docs/Features/' + guide;
        const text = translator(dictionary, target)(phrase);
        assert.ok(text && localized.get(target).body.includes(text), name + ' ' + phrase);
        check(text, localized, name, target);
        check(phrase, localized, name, target);
      }
      for (const [target, source] of [...exportChanges, ...attachmentSteps]) {
        const label = translator(dictionary, target)(source);
        assert.ok(label && localized.get(target).body.includes(label), name + ' ' + target);
        for (const text of [source, label]) {
          check(text.split(' ').slice(0, 5).join(' '), localized, name, target);
        }
      }
      const bookmarks = '/docs/Features/Pages/Starred/';
      const bookmarkText = translator(dictionary, bookmarks);
      for (const phrase of ['Two kinds of starred thing', 'public board they do not belong to',
        'Find a bookmark', 'Exchange bookmarks with Firefox or Chrome',
        'Type part of a name or address in', 'Star a board or a page', 'Open something you starred',
        'Manage the bookmark tiles', 'Drag a bookmark tile past another to reorder it.',
        'using the caret next to the header star.', 'Team kanban', 'Save and open a site',
        'Supported links', 'Video recordings and clips', 'Shared recordings, talks and item details',
        'Document edit and view links, published form links and file views',
        'Designs, Figma boards and prototypes, Canva view links', 'Pens and fiddles', 'Map links with']) {
        const label = bookmarkText(phrase);
        assert.ok(label && localized.get(bookmarks).body.includes(label), name + ' ' + phrase);
        check(label, localized, name, bookmarks);
        check(phrase, localized, name, bookmarks);
      }
      check('bookmarks.html', localized, name, bookmarks);
      // Both the download warning and the effect of making a board private come last.
      for (const warning of [bookmarkPrivacy, bookmarkText(bookmarkPrivacy), publicStar, bookmarkText(publicStar)]) {
        check(warning.split(' ').slice(-6).join(' '), localized, name, bookmarks);
      }
      for (const step of bookmarkSteps) {
        const label = bookmarkText(step);
        assert.ok(label && localized.get(bookmarks).body.includes(label), name + ' ' + step);
        for (const text of [step, label]) {
          check(text.replace(/^[.,] /u, '').split(' ').slice(0, 5).join(' '), localized, name, bookmarks);
        }
      }
      const watch = '/docs/Features/Cards/Watch-Star/';
      const cardStep = translator(dictionary, watch);
      for (const phrase of ['Watch a card:', 'Watchers of a card receive notifications of its activities.']) {
        const text = cardStep(phrase);
        assert.ok(text && localized.get(watch).body.includes(text), name + ' ' + phrase);
        check(text, localized, name, watch);
        check(phrase, localized, name, watch);
      }
      const views = '/docs/Features/Board-Header/Board-Views/';
      const overviewPage = views + 'Overview/';
      const overviewLabel = translator(dictionary, overviewPage);
      const overviewSource = english['wekan-fi-text-b801cdea0cc36e3c999c'];
      const overviewIntro = overviewLabel('Choose ') + overviewLabel('Board View → Overview → Overview') +
        overviewLabel(' ' + overviewSource);
      assert.ok(localized.get(overviewPage).body.includes(overviewIntro), name + ' board overview');
      for (const phrase of [overviewSource, overviewLabel(' ' + overviewSource).slice(2)]) {
        check(phrase.split(' ').slice(0, 8).join(' '), localized, name, overviewPage);
      }
      for (const [guidePath, label] of [
        ['Scrum/', 'Board Header / Board Views / Scrum'],
        ['Charts/Flow-Analytics/', 'Flow analytics'],
        ['Charts/Time-Issue-Audit/', 'Time and time-tracking issue audit'],
        ['Scrum/Scrum-Design/', 'Scrum support: source audit and implementation design'],
        ['Scrum/Scrum-History-Recovery/', 'Resolve a Scrum History undo or redo that stopped on a conflict'],
        ['Scrum/Sprint-Reports/', 'Sprint Report and Velocity'],
      ]) {
        const target = views + guidePath;
        const translated = translator(dictionary, target)(label);
        assert.ok(translated && localized.get(target).title.includes(translated), name + ' ' + target);
        check(label, localized, name, target);
        check(translated, localized, name, target);
      }
      const sprints = views + 'Scrum/Sprints/';
      const setup = translator(dictionary, sprints);
      for (const source of ['Open the settings at the top of the view or in the board menu.',
        'Plan and start a sprint', 'Select the planned sprint and start it.',
        'Close or cancel a sprint', 'To cancel a planned or active sprint, enter a reason.',
        'If closing was interrupted, select the sprint and resume.',
        'Select a sprint, then edit an existing event or add one.']) {
        const value = setup(source);
        assert.ok(value && localized.get(sprints).body.includes(value), name + ' ' + source);
        check(source, localized, name, sprints);
        check(value, localized, name, sprints);
      }
      const backlog = views + 'Scrum/Product-Backlog/';
      const plan = translator(dictionary, backlog);
      for (const key of ['d1f67bfd6e957e8766d8', '1440fae3599601ff09fb', '32e70930e1ed57f60ce0', '3f6db64df9aea22710b9']) {
        const source = english['wekan-fi-text-' + key];
        const value = plan(source);
        assert.ok(value && localized.get(backlog).body.includes(value), name + ' ' + source);
        check(source, localized, name, backlog);
        check(value, localized, name, backlog);
      }
      const sprintPage = views + 'Scrum/Sprint-Reports/';
      const sprint = translator(dictionary, sprintPage);
      for (const key of ['65693fb8728442516945', '07bcb7e153ef6d0d317b', '0adee78a2e7f1548e577']) {
        const source = english['wekan-fi-text-' + key];
        const value = sprint(source);
        assert.ok(value && localized.get(sprintPage).body.includes(value), name + ' ' + source);
        check(source, localized, name, sprintPage);
        check(value, localized, name, sprintPage);
      }
      const indexLabel = translator(dictionary, views);
      for (const label of ['Gantt chart', 'Board View Settings popup', 'Board-view titles', 'Board View / Statistics']) {
        const value = indexLabel(label);
        assert.ok(value && localized.get(views).body.includes(value), name + ' ' + label);
      }
      const room = translator(dictionary, path);
      const roomText = localized.get(path).body;
      const menu3D = 'Board View → 3D';
      assert.ok(room(menu3D)?.endsWith(' → 3D'), name + ' ' + menu3D);
      assert.ok(room('Admin Panel → Settings → Features → 3D')?.endsWith(' → 3D'), name + ' features');
      const start = room('Choose') + ' ' + room(menu3D) + room(' ' + english['wekan-fi-text-698d97bd649222c25781']);
      assert.ok(roomText.includes(start), name + ' 3D introduction');
      for (const key of ['8e9799dbbbb64c7deea7', '85674813fe12e70c5f4c']) {
        const value = room(english['wekan-fi-text-' + key]);
        assert.ok(value && roomText.includes(value), name + ' ' + key);
      }
      check(room(menu3D), localized, name);
      check(menu3D, localized, name);
      check(room('Speech bubbles'), localized, name);
      const retry = english['room-retry'];
      const instruction = room(english['wekan-fi-text-a2d71f730581c62d370c']);
      assert.ok(instruction && roomText.includes(instruction + ' ' + room(retry)), name + ' 3D retry');
      check(room(retry), localized, name);
      check(retry, localized, name);
      const hooks = '/docs/Features/Board-Sidebar/Board-Settings/Outgoing-Webhooks/';
      const hookHeading = 'The numbers every outgoing webhook has:';
      const hookPages = [
        'Chat/Mattermost', 'Chat/RocketChat', 'Discord/Outgoing-Webhook-to-Discord', 'Java',
        'Matrix/Outgoing-Webhook-to-Matrix', 'Node-RED', 'Proxy', 'Receiving-Webhooks',
        'WebHook-And-CA', 'Webhook-data',
      ];
      for (const suffix of hookPages) {
        const page = hooks + suffix + '/';
        const text = translator(dictionary, page);
        const limit = text('Timeout') + text(': one request may take 30 seconds (');
        const sentence = limit + 'totalTimeoutMs: 30000, server/notifications/outgoing.js' +
          text('). A 2xx answer is success.');
        const body = localized.get(page).body;
        assert.ok(body.includes(text(hookHeading) + ' ' + sentence), name + ' ' + page);
        assert.ok(body.includes(text('At once or queued') + text(english['wekan-fi-text-79faad9425b2902f74ed']) +
          'server/lib/webhookOutbox.js' + text(english['wekan-fi-text-01af9fa7431e621bd83e'])), name + ' queue');
        assert.ok(body.includes('min(60 minutes, 30 seconds x 2^(attempts - 1)) ' +
          text(english['wekan-fi-text-0bc3f2dce0eb5903bb99'])), name + ' retry');
        assert.ok(body.includes(text('Internal destinations') + text(english['wekan-fi-text-2f63a1faa5c7d093883e']) +
          'models/lib/internalWebhookHosts.js'), name + ' hosts');
        // The proxy guide documents proxy configuration instead of webhook storage.
        if (suffix === 'Proxy') continue;
        const fragments = ['2a85b77cae64f0a66e62', '7d4ddd9daafbf6298f87', '05345fd7e756d40d72c6',
          '9fa73ac61f285ec873dd', '46a9c0e6a53923eb19fa', 'c79ecf52b131994a5434',
          '0732287d5e5034c39a88', '48343f2e53d1fd8b9635'];
        for (const id of fragments) {
          const label = text(english['wekan-fi-text-' + id]);
          assert.ok(label && body.includes(label), name + ' ' + page + ' ' + id);
        }
        const globalMenu = text('Admin Panel → Settings → Global Webhooks');
        assert.ok(globalMenu && body.includes('_global (' + globalMenu + ')'), name + ' global webhooks');
        assert.ok(body.includes(text('Trusted CA certificate for TLS') + ' · WEBHOOK_TLS_CA_CERT'), name);
        assert.ok(body.includes(text('Webhook settings dialog') + ' · outgoingWebhooksPopup'), name);
        if (suffix === 'WebHook-And-CA' || suffix === 'Matrix/Outgoing-Webhook-to-Matrix') continue;
        const step = id => {
          const label = text(english['wekan-fi-text-' + id]);
          assert.ok(label, name + ' webhook setup ' + id);
          return label;
        };
        const steps = [
          step('2b214a06f9fea9d88aeb') + ' ' + text('Board Settings → Outgoing Webhooks') +
            step('aa54c3a346890b87f0be') + ' ' + globalMenu + '.',
          step('e4321ac67dbfea58eb85') + text('Webhook Name') + ', ' + (text('URL') || 'URL') + ')',
          step('0b869c228890b0b09f1f') + text('Token (Optional for Authentication)') + ')',
          step('a19201a3e5f16684d7b4') + text('Outgoing Webhooks') + ' → ' + text('Create') + ')',
          step('44391f271c77f6d3c9c7') + text('Send this webhook:') + ')',
          text('Every activity') + ' ' + step('8d182ba24d46e25ed92b'),
          text('Disable This Webhook') + ' ' + step('c590817c7f50c066d598'),
          text('Save') + ' ' + step('a1ba4becfbdb23d40b80'),
        ];
        let position = 0;
        for (const instruction of steps) {
          const index = body.indexOf(instruction, position);
          assert.ok(index >= 0, name + ' ' + page + ' ' + instruction);
          position = index + instruction.length;
        }

      }
      const mattermost = hooks + 'Chat/Mattermost/';
      check(translator(dictionary, mattermost)(hookHeading), localized, name, mattermost);
      check(hookHeading, localized, name, mattermost);
      const dialog = 'Webhook settings dialog';
      check(translator(dictionary, mattermost)(dialog), localized, name, mattermost);
      check(dialog, localized, name, mattermost);
      const selection = english['wekan-fi-text-8d182ba24d46e25ed92b'];
      check(translator(dictionary, mattermost)(selection), localized, name, mattermost);
      check(selection, localized, name, mattermost);
      const todoist = formats + 'Todoist/';
      const memberStep = translator(dictionary, todoist);
      const parts = ['Paste the text into the box and click ', 'Import', '. A ', 'Map members',
        ' step follows with nobody to map: click ', 'Done', '. (',
        'Import without mapping members (map later)', ' skips that step.)'];
      const translatedMemberStep = parts.map((part, i) => memberStep(part, parts[i + 1]) || part).join('');
      assert.ok(memberStep('. A ', 'Map members') && memberStep(parts[4]) && memberStep(parts[8]), name);
      assert.ok(localized.get(todoist).body.includes(translatedMemberStep.replace(/\s+/gu, ' ')), name + ' member step');
      const awards = '/awards/';
      const prize = english['wekan-fi-20i-foss-awards-winners-announced-press-release'];
      const localizedPrize = translator(dictionary, awards)(prize);
      assert.ok(localizedPrize?.includes('20i FOSS Awards') && localizedPrize.includes('PDF'), name);
      check(localizedPrize, localized, name, awards);
      check(prize, localized, name, awards);
      const sponsorGuide = '/sponsor/';
      const sponsorTitle = english['wekan-fi-sponsor-development-of-wekan'];
      const translatedSponsorTitle = translator(dictionary, sponsorGuide)(sponsorTitle);
      assert.ok(translatedSponsorTitle?.includes('WeKan'), name + ' sponsorship');
      check(translatedSponsorTitle, localized, name, sponsorGuide);
      check(sponsorTitle, localized, name, sponsorGuide);
      const sponsors = '/sponsors/';
      const translateTier = translator(dictionary, sponsors);
      const tiers = ['Platinum Sponsors', 'Gold Sponsors', 'Silver Sponsors', 'Bronze Sponsors'].map(s => translateTier(s));
      assert.equal(new Set(tiers).size, 4, name);
      for (const tier of tiers) {
        assert.ok(tier && localized.get(sponsors).body.includes(tier.replace(/\s+/gu, ' ')), name + ' sponsor tier');
      }
      const markdownPage = formats + 'Markdown/';
      const markdown = translator(dictionary, markdownPage);
      const swimlane = english['wekan-fi-text-061f0e152891a96a452c'];
      const effect = ', so for Markdown the option makes no difference.';
      const defaultLane = markdown('Default');
      const splitStep = markdown(swimlane) + ' ' + defaultLane + markdown(effect);
      assert.ok(markdown(swimlane)?.includes('Markdown') && markdown(effect)?.includes('Markdown'), name);
      assert.ok(localized.get(markdownPage).body.includes(splitStep.replace(/\s+/gu, ' ')), name + ' split step');
      const archived = 'Archived cards and archived lists are not exported.';
      assert.ok(markdown(archived), name + ' missing archive exclusion');
      check(markdown(archived), localized, name, markdownPage);
      check(archived, localized, name, markdownPage);
      assert.equal(guide('choose'), guide(', choose').replace(/^, /u, ''), name);
      assert.ok(localized.get(formats + 'Kanri/').body.includes('JSON ' + guide('choose') + ' Kanri'), name);
      const problems = '/docs/Features/Admin-Panel/Problems/';
      for (const [page, label] of [
        [problems + 'Boards-Report/', 'Rows per page'],
        [problems + 'RAM-usage/', 'How it is computed'],
        [problems + 'CPU-usage/', 'What it does'],
        [asana, 'Card title, description'],
        [asana, 'Creation date'],
        ['/docs/Platforms/FOSS/OS/OS-future-alternatives/AIX/', 'Auto/Internet mechanism'],
      ]) {
        const value = translator(dictionary, page)(label);
        assert.ok(value && localized.get(page)?.body.includes(value), name + ' ' + label);
        if (label === 'Rows per page' || label === 'Card title, description') {
          check(value, localized, name, page);
          check(label, localized, name, page);
        }
      }
      for (const [tool, label, literals] of [
        ['Wrike', 'Import and export boards as Teamwork.com Excel task import templates', ['Teamwork.com', 'Excel']],
        ['ClickUp', 'Import and export boards as ClickUp task CSV', ['ClickUp', 'CSV']],
        ['Discord', english['wekan-fi-text-2b90ede887cca7594773'], ['mbox/.eml', 'iCalendar', 'Google Takeout', 'Slack', 'Mattermost', 'Telegram']],
        ['Azure-DevOps', english['wekan-fi-text-74018230deaa52a99d04'], ['Azure DevOps Boards', 'Microsoft Lists', 'Project', 'Outlook', 'Teams', 'OneNote']],
      ]) {
        const page = formats + tool + '/';
        const translatedLink = translator(dictionary, page)(label);
        assert.ok(translatedLink && localized.get(page)?.body.includes(translatedLink), name + ' ' + label);
        for (const literal of literals) assert.ok(translatedLink.includes(literal), name + ' ' + literal);
        if (tool === 'Wrike' || tool === 'Discord') {
          check(translatedLink, localized, name, page);
          check(label, localized, name, page);
        }
      }
      for (const [page, label] of [
        ['/docs/Features/Email/Email-To-Card/', 'Board → hamburger menu → Notification Settings → Email to card'],
        ['/docs/Features/All-Boards/Templates/', 'Admin Panel → People → Organizations / Teams'],
        ['/docs/Features/Cards/Scrum/', 'Board View → Scrum → Sprints'],
      ]) {
        const menuPath = translator(dictionary, page)(label);
        assert.ok(menuPath && localized.get(page)?.body.includes(menuPath.replace(/\s+/gu, ' ')), name + ' ' + label);
        check(menuPath, localized, name, page);
        check(label, localized, name, page);
      }
      const reportGuide = '/docs/Features/Admin-Panel/Problems/API/';
      const step = translator(dictionary, reportGuide);
      const englishStep = 'In the left menu, under Reports, click API.';
      const reportStep = ['In the left menu, under ', 'Reports', ', click ', 'API', '.']
        .map(part => step(part) || part).join('');
      assert.notEqual(reportStep, englishStep, name);
      check(reportStep, localized, name, reportGuide);
      check(englishStep, localized, name, reportGuide);
      const field = translator(dictionary, inventory);
      const inventoryText = localized.get(inventory).body;
      for (const source of numericRetention) {
        const value = field(source);
        assert.ok(value && inventoryText.includes(value), name + ' ' + source);
        assert.deepEqual(value.match(/\d+/gu), source.match(/\d+/gu), name + ' ' + source);
        for (const token of source.match(/\b(?:[A-Z_]{3,}|collectionTTL|startedAt|at)\b/gu) || []) {
          assert.ok(value.includes(token), name + ' ' + token);
        }
        check(value, localized, name, inventory);
        check(source, localized, name, inventory);
      }
      for (const key of ['until account erasure', english['wekan-fi-text-51d850f407960c6f6fda']]) {
        assert.ok(field(key) && inventoryText.includes(field(key)), name + ' ' + key);
      }
      const deletionConditions = [
        'until the board is deleted',
        'until deleted (not removed with the board)',
        'card lifetime; invoiced entries kept',
        'until deleted (kept after the board is deleted: invoices are records)',
        'until deleted (no cleanup found)',
        'until a board admin changes it',
        'until deleted by the member, or with the board',
        'board lifetime; invoiced ones kept as records after the board is deleted',
      ];
      assert.equal(new Set(deletionConditions.map(field)).size, deletionConditions.length, name);
      for (const source of deletionConditions) {
        const value = field(source);
        assert.ok(value && inventoryText.includes(value), name + ' ' + source);
        // A generic heading translation can leave the entire qualifier in English.
        const qualifier = source.match(/\((.+)\)$/u);
        if (qualifier) assert.ok(!value.includes(qualifier[1]), name + ' ' + source);
        check(value, localized, name, inventory);
        check(source, localized, name, inventory);
      }
      const lifetimes = ['card lifetime', 'instance lifetime', 'attachment lifetime', 'list lifetime'];
      assert.equal(new Set(lifetimes.map(field)).size, lifetimes.length, name + ' distinct lifetimes');
      const noExpiry = 'until deleted (no TTL by design)';
      const expiry = 'TTL at expiresAt';
      assert.ok(field(noExpiry).includes('TTL') && !field(noExpiry).includes('no TTL by design'), name);
      assert.ok(field(expiry).includes('TTL') && field(expiry).includes('expiresAt'), name);
      for (const term of [...lifetimes, noExpiry, expiry, 'until changed', 'until migrated or deleted',
        'one row, overwritten', 'not stored', 'single document', 'permanent', '1 day']) {
        assert.ok(field(term) && inventoryText.includes(field(term)), name + ' ' + term);
        check(field(term), localized, name, inventory);
        check(term, localized, name, inventory);
      }
      const inventoryStart = english['wekan-fi-text-951a20bf48774e54499e'];
      const processingRecord = english['wekan-fi-text-16dcd802b51accab693f'];
      const operatorRole = english['wekan-fi-text-ec94a57c2c8dffb49c3f'];
      const introduction = t => t(inventoryStart) + ' ' + t('Compliance') +
        t(processingRecord) + 'GDPR ' + t(operatorRole);
      assert.ok(field(inventoryStart).includes('MongoDB') && field(processingRecord), name);
      // Some languages cite the paragraph before the article.
      assert.deepEqual(field(operatorRole).match(/\d+/gu).sort(), ['1', '30'], name);
      check(introduction(field), localized, name, inventory);
      check(introduction(text => text), localized, name, inventory);
      const inventoryTitle = 'Personal-data inventory';
      assert.ok(localized.get(inventory).title.includes(field(inventoryTitle)), name + ' inventory title');
      check(field(inventoryTitle), localized, name, inventory);
      check(inventoryTitle, localized, name, inventory);
      const gaps = 'Erasure gaps';
      const noGaps = english['wekan-fi-text-50abe7e3047526b30166'];
      const healthRef = 'Art. 9 special category):';
      assert.deepEqual(field(noGaps).match(/\d+/gu), ['0'], name);
      assert.deepEqual(field(healthRef).match(/\d+/gu), ['9'], name);
      check(field(gaps) + ' ' + field(noGaps), localized, name, inventory);
      check(gaps + ' ' + noGaps, localized, name, inventory);
      check(field(healthRef) + ' workloadAbsences', localized, name, inventory);
      check(healthRef + ' workloadAbsences', localized, name, inventory);
      const categoryIntro = english['wekan-fi-text-1b49e3af76763df4e7f4'];
      const erasureOptions = english['wekan-fi-text-a6bb722903a467f0dc60'];
      const legend = translate => translate(categoryIntro) + ' ' + translate('health') + ', ' +
        translate('financial') + translate(erasureOptions);
      assert.ok(field(categoryIntro).includes('IP') && field(erasureOptions).includes('keep-pseudonymous'), name);
      for (const key of ['Health data', 'Financial data']) {
        assert.ok(field(key) && inventoryText.includes(field(key)), name + ' ' + key);
      }
      assert.deepEqual(field(total)?.match(/\d+/gu), [String(collectionCount)], name);
      assert.deepEqual(field(personal)?.match(/\d+/gu), [String(personalCount)], name);
      check(field(total) + field(personal), localized, name, inventory);
      check(total + personal, localized, name, inventory);
      check(legend(field), localized, name, inventory);
      check(legend(text => text), localized, name, inventory);
      for (const key of [...inventoryHeaders, 'consent', 'legal obligation', 'n/a', 'anonymize']) {
        assert.ok(field(key) && inventoryText.includes(field(key)), name + ' inventory ' + key);
      }
      for (const list of categories) {
        const labels = list.split(', ').map(key => field(key));
        assert.ok(labels.every(Boolean), name + ' ' + list);
        const combined = labels.join(', ');
        assert.ok(inventoryText.includes(combined), name + ' ' + combined);
        if (list.includes('financial') || list.includes('health')) {
          check(combined, localized, name, inventory);
          check(list, localized, name, inventory);
        }
      }
      for (const { label, literals, cells } of storageNotes) {
        const note = field(label);
        assert.ok(note && note !== label, name + ' ' + label);
        for (const literal of literals) assert.ok(note.includes(literal), name + ' ' + literal);
        assert.equal(inventoryText.split(note).length - 1, cells, name + ' ' + label);
        check(note, localized, name, inventory);
        check(label, localized, name, inventory);
      }
      for (const label of ['defined:', '; retention:', '; erasure:', '; erasure: n/a',
        'legitimate interest', 'board lifetime', 'until deleted', 'until deleted (no retention)']) {
        assert.ok(field(label) && inventoryText.includes(field(label)), name + ' ' + label);
      }
      // The Romanian and Romansh word for "contract" has the English spelling.
      assert.ok(inventoryText.includes(field('contract') || 'contract'), name);
      check(field('until deleted (no retention)'), localized, name, inventory);
      check('until deleted (no retention)', localized, name, inventory);
      check(field('defined:') + ' models/actions.js', localized, name, inventory);
      const hall = '/hall-of-fame/';
      {
        const target = hall + 'loginmetadatableed/';
        for (const token of ['WeKan', 'Remap User', 'GitHub', 'ch-ammar-abid', 'tests/loginMetadataBleed.test.cjs']) {
          assert.ok(localized.get(target).body.includes(token), name + ' ' + token);
        }
        const report = translator(dictionary, target);
        for (const id of ['0512eb07761bdfc13fdb', '408c2fdedcc8eee72e7b', '52fc2d67842f05dc38ee',
          '5869cffb9fd3551ab03c', 'e2736ded910929e65061', 'e79f741634352d38ff7a']) {
          const original = english['wekan-fi-text-' + id];
          assert.ok(report(original) && localized.get(target).body.includes(report(original)), name + ' ' + id);
          check(report(original), localized, name, target);
          check(original, localized, name, target);
        }
      }
      const menuAuditPath = '/docs/Features/Menu-Audit-Results/';
      const unresolved = english['wekan-fi-text-42dc7a6a6d12e02c12dc'];
      const status = translator(dictionary, menuAuditPath)(unresolved);
      assert.ok(status, name);
      assert.ok(localized.get(menuAuditPath).body.includes(status), name);
      check(status, localized, name, menuAuditPath);
      check(unresolved, localized, name, menuAuditPath);
      const disclosures = new Set();
      for (const [id, slugs] of [
        ['c4d481d55fff3f0c18f7', ['assigned', 'checklistwrite', 'commentwrite', 'error', 'owner', 'role', 'tokenaudit']],
        ['28b6bd8166fb473696f9', ['calendar']],
        ['1b8443265a5fdb381e39', ['import']],
        ['fc3ae291ae06019b9502', ['tenant']],
      ]) {
        const original = english['wekan-fi-text-' + id];
        for (const slug of slugs) {
          const target = hall + slug + 'bleed/';
          const translated = translator(dictionary, target)(original);
          assert.ok(translated && localized.get(target).body.includes(translated), name + ' ' + slug);
          disclosures.add(translated);
          check(translated, localized, name, target);
          check(original, localized, name, target);
        }
      }
      assert.equal(disclosures.size, 4, name);
      const credit = translator(dictionary, hall);
      const hallText = localized.get(hall).body;
      const rating = [
        english['wekan-fi-text-d61792c9372d54784ee7'],
        english['wekan-fi-text-8e2c92e9b840cb948736'],
        english['wekan-fi-text-7622da8916378ebbce1e'],
        english['wekan-fi-text-fdcf6105926181b46b3f'],
        english['wekan-fi-text-6066b6c15625ddfa0f53'],
      ];
      for (const source of rating) {
        const value = credit(source);
        assert.ok(value, name + ' ' + source);
        const tokens = text => (text.match(/security@wekan\.fi|GitHub|GHSA|WeKan|CVE|\d+/gu) || []).sort();
        assert.deepEqual(tokens(value), tokens(source), name + ' ' + source);
        check(value, localized, name, hall);
        check(source, localized, name, hall);
      }
      for (const page of [hall, hall + 'adminbleed/', hall + 'framebleed/']) {
        check(credit('Responsible Security Disclosure by'), localized, name, page);
      }
      const avatarNotice = english['wekan-fi-text-de0e7579048021bf07ba'];
      for (const page of [hall, hall + 'importavatarbleed/']) {
        check(credit(avatarNotice), localized, name, page);
        check(avatarNotice, localized, name, page);
      }
      const reportsById = [
        ['GHSA-jw3p-pffx-r44m', 'with a reproduction and a suggested fix.'],
        ['GHSA-f3jc-rx74-57pg', 'with a local reproduction and a suggested fix.'],
        ['GHSA-mprq-vg65-wjvw', 'with a code review and a suggested fix.'],
      ];
      assert.equal(new Set(reportsById.map(([, detail]) => credit(detail))).size, 3, name);
      for (const [id, detail] of reportsById) {
        const sentence = [credit('Reported through'), id, credit(detail)].join(' ');
        check(sentence, localized, name, hall);
        check('Reported through ' + id + ' ' + detail, localized, name, hall);
      }
      for (const label of ['Fix and verification', 'Source fix', 'Did send detailed report and fix!',
        '(coordinated disclosure) and', 'Coordinated disclosure through', '. Fixed by xet7.']) {
        assert.ok(credit(label) && hallText.includes(credit(label).replace(/\s+/gu, ' ')), name + ' ' + label);
      }
      assert.ok(credit('. Fixed by xet7.').includes('xet7'), name);
      const reportPage = '/hall-of-fame/adminfieldbleed/';
      const report = translator(dictionary, reportPage);
      const sourceLink = 'Source fix and regression tests';
      for (const label of ['Detection', 'Verification', sourceLink]) {
        assert.ok(report(label) && localized.get(reportPage).body.includes(report(label)), name + ' ' + label);
      }
      check(report(sourceLink), localized, name, reportPage);
      check(sourceLink, localized, name, reportPage);
      for (const [slug, source] of [
        ['subtaskdepositbleed', english['wekan-fi-text-5e390ae4cad8b1d23ecf']],
        ['subtaskdepositbleed', english['wekan-fi-text-a1f58b9c95aa83193dc3']],
        ['oidcinvitebleed', 'Regression tests are in'],
        ['tokenauditbleed', 'Fixed for the'],
        ['casbleed', 'Privately reported 8 issues reviewed against WeKan v9.95.0. Later submitted as GitHub Security Advisory'],
        ['casbleed', ', with the details, a proof of concept and a suggested fix.'],
        ['casbleed', ') on local self-hosted instances only. Fixed at the'],
        ['oidcracebleed', ') on local self-hosted instances only, and later submitted as'],
        ['oidcracebleed', '. When the report arrived, the race was already fixed by #4897; a source guard keeps it fixed.'],
        ['scannerbleed', 'Fixed at the upcoming WeKan release.'],
        ['oidcracebleed', '), who reviewed 8 issues against WeKan'],
        ['casbleed', 'Reported privately by meifukun ('],
        ['unassignedattachbleed', 'Reported privately by Javier García Herrera through GitHub Security Advisory'],
        ['avatarmimebleed', '(CVE requested) was reported by'],
        ['templatepointerbleed', 'How the fix works'],
        ['templatepointerbleed', 'Moderate severity. Fix prepared for the upcoming release.'],
        ['readonlybleed', 'Did send detailed report!'],
        ['tokenbleed', 'Did send detailed report with PoC!'],
        ['clonebleed', 'Did send detailed report with full PoC!'],
        ['authorbleed', 'Coordinated disclosure via GitHub Security Advisory GHSA-6jr3-42jf-vhm5.'],
        ['jambleed', 'Coordinated disclosure through a GitHub security advisory.'],
        ['listlockmovebleed', 'Coordinated disclosure via GitHub Security Advisory'],
        ['assignedbleed', 'Report received from Char0n1507 through GitHub Security Advisory'],
        ['groupgrantbleed', 'Morro888 submitted a private security advisory with a reproduction and a suggested fix.'],
        ['samlreturnbleed', 'kinetics-security submitted a private security advisory with a reproduction and a suggested fix.'],
        ['peoplebleed', 'cybervuln2077 submitted a private security advisory with a reproduction and a suggested fix.'],
      ]) {
        const path = '/hall-of-fame/' + slug + '/';
        const translated = translator(dictionary, path)(source);
        assert.ok(translated && localized.get(path).body.includes(translated), name + ' ' + source);
        check(translated, localized, name, path);
        check(source, localized, name, path);
      }
      const followUp = 'Follow-up fixes (2026-10-02)';
      const assigned = '/hall-of-fame/assignedbleed/';
      const followUpHeading = translator(dictionary, assigned)(followUp);
      assert.ok(followUpHeading?.endsWith('(2026-10-02)') && localized.get(assigned).body.includes(followUpHeading), name);
      for (const [page, source] of importHeadings) {
        const heading = translator(dictionary, page)(source);
        assert.ok(heading && heading !== source, name + ' missing ' + source);
        assert.ok(localized.get(page)?.body.includes(heading), name + ' missing heading in ' + page);
        assert.ok(localized.get(page).title.includes(heading), name + ' missing title in ' + page);
        if (page === recovery) {
          check(heading, localized, name, page);
          check(source, localized, name, page);
        }
      }
      for (const service of ['Vikunja', 'Businessmap', 'Teamwork', 'Rules', 'Wrike']) {
        const target = formats + service + '/';
        const t = translator(dictionary, target);
        const slug = service === 'Rules' ? 'wekan' : service.toLowerCase();
        const command = (...parts) => {
          const translated = parts.map((part, i) => i % 2 ? t(part) : part);
          assert.ok(translated.every(Boolean), name + ' ' + service);
          check(translated.join(''), localized, name, target);
          check(parts.join(''), localized, name, target);
        };
        if (service === 'Vikunja') {
          command('POST /api/boards/import/vikunja ', 'imports one board. The', ' .zip ',
            'is sent as', ' { "zipBase64": "…" }', ', a', ' data.json ', 'as its text.');
        } else if (service !== 'Rules') {
          command('POST /api/boards/import/' + slug + ' ', 'imports one file.');
        }
        if (service !== 'Rules' && service !== 'Wrike') {
          command('GET /api/boards/:boardId/export/' + slug + '?authToken=… ', 'exports one board.');
        }
        if (service !== 'Wrike') {
          const vikunja = service === 'Vikunja';
          command('GET /api/export-all-boards/' + slug + '?authToken=… ',
            vikunja ? 'exports all boards, with an optional' : 'exports all boards you can export; add',
            ' &boardIds=ID1,ID2 ', vikunja ? 'for selected boards.' : 'to export only those boards.');
        }
      }
      for (const [page, source, constant = ''] of importLimits) {
        const limit = translator(dictionary, page)(source);
        assert.ok(limit && limit !== source, name + ' missing import limit on ' + page);
        assert.deepEqual(numbers(limit), numbers(source), name + ' import limits');
        if (source.startsWith('One Notion database CSV')) assert.deepEqual(sizeTokens(limit), sizeTokens(source), name);
        if (source.includes('N more')) assert.ok(limit.includes('N'), name + ' remaining count');
        assert.ok(limit.endsWith('('), name + ' missing opening parenthesis before source link');
        if (constant === 'DAY') {
          assert.match(limit, /^86 400 s = .+, 7 × 86 400 s = .+\. \($/u, name);
        }
        if (constant === 'POSITION_STEP') assert.ok(limit.includes('Vikunja'), name);
        if (constant) {
          for (const token of source.match(/Trello|API|\.zip|GB|MB/gu) || []) {
            assert.ok(limit.includes(token), name + ' missing ' + token);
          }
        }
        check(limit + constant, localized, name, page);
        check(source + constant, localized, name, page);
      }
      const access = importAccess.map(source => guide(source));
      const body = localized.get(asana).body;
      const exportMenu = 'All Boards → sidebar → Export all boards';
      const menuText = guide(exportMenu);
      assert.equal(menuText?.split(' → ').length, 3, name + ' export menu');
      assert.ok(body.includes(menuText), name + ' export menu in Asana');
      const archive = dictionary.__docs['@board-exports'];
      for (const [id, tools] of [...exportGuidance, ...importExplanations]) {
        const source = english['wekan-fi-text-' + id];
        const value = archive[source];
        assert.ok(value && value !== source, name + ' ' + source);
        for (const tool of tools.split(' ')) {
          const page = formats + tool + '/';
          assert.equal(translator(dictionary, page)(source), value, name + ' ' + tool);
          check(source, localized, name, page);
          check(value, localized, name, page);
        }
      }
      const filterNote = english['wekan-fi-text-6ce18364b50c91e301c5'];
      const markdownText = localized.get(markdownPage).body;
      for (const key of ['Request body', 'File contents', 'Choose what to include, then under',
        '. The board downloads as']) {
        const value = markdown(key);
        assert.ok(value && markdownText.includes(value.replace(/\s+/gu, ' ')), name + ' ' + key);
      }
      assert.equal(markdown('Request body'), dictionary.__docs['@api']['Request body'], name);
      for (const [tool, filename] of [['Markdown', '<board>.md'], ['ClickUp', '<board>.csv']]) {
        const target = formats + tool + '/';
        const text = localized.get(target).body;
        assert.ok(text.includes(filename) && text.includes('&boardIds=ID1,ID2'), name + ' ' + tool);
        check(archive[filterNote], localized, name, target);
        check(filterNote, localized, name, target);
      }
      const section = dictionary.__docs[formats + 'Excel/'].Under || 'Under';
      for (const [tool, key] of [
        ['Asana', 'wekan-fi-text-9b16897c49243d02a153'],
        ['OpenProject', 'wekan-fi-text-7f338977c456aa8eccab'],
        ['ClickUp', 'wekan-fi-text-30ea7e00e0ca8dc45478'],
        ['GitHub', 'wekan-fi-text-b44b1853b50f3c7c9ebc'],
      ]) {
        const target = formats + tool + '/';
        const source = english[key];
        const label = tool === 'Asana' || tool === 'OpenProject' ? 'Select what to include:' : 'Select what to include';
        const translated = translator(dictionary, target);
        const instruction = [section, translated(label) || label, archive[source]].join(' ');
        check(instruction, localized, name, target);
        check(source, localized, name, target);
      }
      assert.ok(body.includes('skipped.txt ' + archive['in the'] + ' .zip'), name + ' skipped boards');
      for (const [tool, extension] of [['ClickUp', '.csv'], ['Azure-DevOps', '.csv'],
        ['Focalboard', '.jsonl'], ['monday-com', '.xlsx'], ['Microsoft-Project', '.xml']]) {
        const article = localized.get(formats + tool + '/').body;
        assert.ok(article.includes(archive.One + ' .zip' + archive['with one'] + extension + ')'),
          name + ' broken extension in ' + tool);
      }
      check(menuText, localized, name, asana);
      check(exportMenu, localized, name, asana);
      const parser = english['wekan-fi-text-a2968a80afe4a5c143cf'];
      const writer = english['wekan-fi-text-088c50495181473063d2'];
      const file = 'models/lib/externalParsers.js';
      const creator = 'models/kanboardCreator.js';
      const references = dictionary.__docs['@source-file'];
      const reference = 'EXTERNAL_PARSERS ' + references.in + ' ' + file +
        references['), which'] + ' ' + creator;
      assert.ok(guide(parser)?.endsWith('(') && guide(parser).includes('Kanboard'), name);
      assert.ok(guide(writer)?.includes('WeKan'), name);
      for (const collection of ['Boards', 'Swimlanes', 'Lists', 'Cards', 'Checklists',
        'ChecklistItems', 'CardComments', 'Attachments']) {
        assert.ok(guide(writer).includes(collection), name + ' lost ' + collection);
      }
      assert.ok(body.includes(guide(parser) + reference + ' ' + guide(writer)), name + ' file references');
      check(reference, localized, name, asana);
      check('EXTERNAL_PARSERS in ' + file + '), which ' + creator, localized, name, asana);
      let offset = 0;
      for (const [i, fragment] of access.entries()) {
        assert.ok(fragment && fragment !== importAccess[i], name + ' missing import access text ' + i);
        const text = fragment.replace(/\s+/gu, ' ');
        const start = body.indexOf(text, offset);
        assert.ok(start >= 0, name + ' misplaced import access text ' + i);
        offset = start + text.length;
      }
      assert.ok(access[2].includes('→') && access[2].endsWith('(') && access[3].startsWith(')'), name);
      assert.doesNotMatch(body, /importBoard [.,]|boardCreationGuard\.js [.,]/u, name);
      check(access[4], localized, name, asana);
      check(importAccess[4], localized, name, asana);
      const members = guide(bulkMembers);
      assert.ok(members && members !== bulkMembers, name);
      check(members, localized, name, asana);
      check(bulkMembers, localized, name, asana);
      for (const [format, source] of selectionSteps) {
        const page = formats + format + '/';
        const value = translator(dictionary, page)(source);
        assert.ok(value && value !== source, name + ' missing ' + source);
        assert.ok(localized.get(page).body.includes(value.replace(/\s+/gu, ' ')), name + ' ' + page);
      }
      for (const [command, formatsList] of archiveCommands) {
        const suffix = command.startsWith('(') ? ' files).' : ' files.';
        for (const format of formatsList.split(' ')) {
          const page = formats + format + '/';
          const translate = translator(dictionary, page);
          const ending = translate(suffix);
          assert.ok(translate(command) && ending && ending.trim() !== suffix.trim(), name + ' ' + page);
          const query = translate(command) + ' .zip' + ending;
          assert.ok(localized.get(page).body.includes(query), name + ' ' + page + ' ' + query);
          if (format === 'Plane' || format === 'Leo') {
            check(query, localized, name, page);
            check(command + ' .zip files.', localized, name, page);
          }
        }
      }
      const excelPage = formats + 'Excel/';
      const excel = translator(dictionary, excelPage);
      const article = localized.get(excelPage).body;
      const naming = english['wekan-fi-text-369fb01d8146c5023ac5'];
      const layout = english['wekan-fi-text-9492d51cd262dfd0a6b2'];
      const workbook = excel('one ') + '.xlsx' + excel(' workbook') + ' ' + excel(layout) + ' .zip';
      assert.ok(article.includes(workbook.replace(/\s+/gu, ' ')), name + ' ' + workbook);
      assert.ok(excel(naming).includes('31') && excel(naming).includes('Excel'), name);
      assert.ok(article.includes(excel('. The ') + '.xlsx.'), name);
      check(excel(naming), localized, name, excelPage);
      check(naming, localized, name, excelPage);
      for (const source of exportGuide) {
        const value = guide(source);
        assert.ok(value && value !== source, name + ' missing ' + source);
        assert.ok(body.includes(value.replace(/\s+/gu, ' ')), name + ' export guide ' + source);
      }
      assert.ok(body.includes('/api/boards/:boardId/export/<format>'), name);
      assert.ok(body.includes('/api/export-all-boards/<format>'), name);
      assert.ok(guide(exportAccess).startsWith(')') && guide(exportAccess).endsWith('('), name);
      check(guide(exportAccess), localized, name, asana);
      check(exportAccess, localized, name, asana);
      const overview = guide(importOverview);
      assert.ok(overview?.includes('REST') && (overview.includes('API') || (name === 'fi' && overview.includes('REST-rajapinnan'))), name);
      assert.ok(localized.get(asana).body.includes(overview.replace(/\s+/gu, ' ')), name);
      check(overview, localized, name, asana);
      check(importOverview, localized, name, asana);
      const drag = translator(dictionary, dragGuide);
      const intro = drag(dragIntro);
      assert.ok(intro?.includes('WeKan'), 'Missing drag overview in ' + name);
      assert.ok(localized.get(dragGuide).body.includes(intro.replace(/\s+/gu, ' ')), name);
      const cases = drag(dragCases);
      assert.ok(cases, 'Missing drag examples introduction in ' + name);
      check(cases, localized, name, dragGuide);
      check(dragCases, localized, name, dragGuide);
      const translatedStep = drag(dragStep);
      assert.ok(translatedStep, 'Missing drag instructions in ' + name);
      check(translatedStep, localized, name, dragGuide);
      check(dragStep, localized, name, dragGuide);
      const translatedTitle = translator(dictionary, advisory)(advisoryTitle);
      assert.ok(translatedTitle?.endsWith(' / AdminBleed'), name);
      for (const title of [advisoryTitle, translatedTitle]) {
        const [hit] = search(db, title, localized, advisory);
        assert.equal(hit?.title, title, name + ' ' + title);
      }
      const bulkHeading = translator(dictionary, asana)(bulkImport);
      assert.ok(bulkHeading, 'Missing bulk import heading in ' + name);
      check(bulkHeading, localized, name, asana);
      const translatedImport = translator(dictionary, '/')(homeImport);
      assert.ok(translatedImport && translatedImport !== homeImport,
        name + ' missing homepage translation for ' + homeImport);
      check(translatedImport, localized, name, '/');
      check(homeImport, localized, name, '/');
      for (const section of ['Checklists', 'Integrations', 'Custom-Fields', 'Lists']) {
        const url = '/docs/API/' + section + '/';
        const label = translator(dictionary, url);
        const examples = [
          ['180898cbdf9d76e70c69', ['API']],
          ['67ee3c7b4ef767b8c401', ['WeKan']],
        ];
        if (section === 'Custom-Fields') examples.push(
          ['cd2d00c203464cd534d9', ['JSON', 'Bearer']],
          ['eafc82e97c9426f048cd', ['_id']],
          ['a44a52015d6f89ffbff4', ['ETag', 'If-Match']],
          ['73fad5faa5b5369cfd74', ['customFields', 'null']],
          ['c3c6272c0d66312d6df0', ['POST', 'HTTP 409']],
          ['79cc544a866af096d7b4', ['PUT', 'customFields']],
        );
        if (section === 'Lists') examples.push(
          ['120f959376b6710dcdaf', []],
          ['8cb61d6ffe88ed348197', ['archive', 'unarchive', 'HTTP 404']],
        );
        if (section === 'Checklists') examples.push(
          ['f999521ccfa864a3a04d', []],
          ['4a6b7c251fd13917d501', []],
          ['f15b6fb4b0140e3cb9d4', ['GET', 'sort', 'startAt', 'dueAt', 'null']],
          ['77dbfbfb6e0d91f5e901', ['POST', 'PUT', 'ISO 8601', 'null']],
          ['9d3e7cf837eba2cd88ae', ['HTTP 400']],
          ['bd3663539efbd71e9796', ['POST', 'sort', 'PUT', '1', '2']],
        );
        for (const [id, literals] of examples) {
          const source = english['wekan-fi-text-' + id];
          const value = label(source);
          assert.ok(value && literals.every(token => value.includes(token)), name + ' ' + source);
          check(source, localized, name, url);
          check(value, localized, name, url);
        }
      }
      const pythonGuide = '/docs/API/New-card-with-Python3-and-REST-API/';
      const pythonTitle = english['wekan-fi-new-card-with-python3-and-rest-api'];
      const translatedPythonTitle = translator(dictionary, pythonGuide)(pythonTitle);
      assert.ok(translatedPythonTitle && translatedPythonTitle !== pythonTitle, name + ' Python guide title');
      check(pythonTitle, localized, name, pythonGuide);
      check(translatedPythonTitle, localized, name, pythonGuide);
      for (const [url, id, terms] of [
        ['/docs/API/REST-API/', '03140f586ac214a98042', ['REST', 'API', 'GitHub']],
        ['/docs/API/REST-API/', 'bbeb10d8740a597eb9c7', ['HTTPS']],
        ['/docs/API/REST-API/', '05133997a7cc19da4f02', []],
        ['/docs/API/REST-API/', '2b4d77fe68130360b669', ['API']],
        ['/docs/API/REST-API/', '9bfd926ac36744482820', ['secret']],
        ['/docs/API/REST-API/', '7556fb9448d860e8fefc', []],
        ['/docs/API/REST-API/', 'f59becd0fd4dc432082a', ['swimlaneId', 'null']],
        ['/docs/API/REST-API/', '069671806aa537df1284', []],
        ['/docs/API/REST-API/', '1fe2dee3c692bca351c4', []],
        ['/docs/API/REST-API/', 'fff942515c208211e6b6', []],
        ['/docs/API/REST-API/', 'ba4dedc7a2afa45e655c', ['WeKan']],
        ['/docs/API/REST-API/', '0ff47724961f1155b22c', ['HTTP 400']],
        ['/docs/API/REST-API/', '4667e0bdd43e36ca3c10', ['PUT']],
        ['/docs/API/REST-API/', '3d310d459e86661a861c', ['ETag', 'GET', 'If-Match']],
        ['/docs/API/REST-API/', '04331dd4190923c4b5d8', ['WeKan', 'HTTP 412', 'Python']],
        ['/docs/API/REST-API/', 'a44a52015d6f89ffbff4', ['ETag', 'If-Match']],
        ['/docs/API/REST-API/', '6f9c35a22044eb76fdbd', ['WEKAN_URL', 'WEKAN_API_TOKEN', 'api.py']],
        ['/docs/API/RFID/', 'cb71ee3c42285cabd5a9', ['RFID', 'WeKan']],
        ['/docs/API/RFID/', '92fca25bdb17e9049ced', ['RFID', 'USB', 'Enter']],
        ['/docs/API/Optional-APIs/', '08c1949fd5d3057674c7', ['WeKan', 'REST', 'HTTP 404']],
        ['/docs/API/Optional-APIs/', '9f8e4835499483591314', []],
        [pythonGuide, '6f9c35a22044eb76fdbd', ['WEKAN_URL', 'WEKAN_API_TOKEN', 'api.py']],
        [pythonGuide, 'f1bf6f5c64aeeec4fb64', ['URL', 'JSON', 'card.json']],
        ['/docs/API/Code/', 'af33970d8eed0dc96502', ['Meteor', 'REST', 'WebApp', 'API']],
      ]) {
        const source = english['wekan-fi-text-' + id];
        const value = translator(dictionary, url)(source);
        assert.ok(value && value !== source && terms.every(term => value.includes(term)), name + ' ' + source);
        check(source, localized, name, url);
        check(value, localized, name, url);
      }
      const rulesGuide = '/docs/API/Rules/';
      const ruleText = translator(dictionary, rulesGuide);
      const rulesIndex = '/docs/API/REST-API/';
      const ruleLink = translator(dictionary, rulesIndex);
      for (const key of ['r-board-rules', 'r-view-rule', 'r-add-rule', 'r-edit-rule', 'r-delete-rule']) {
        const source = english[key];
        const value = ruleText(source);
        assert.ok(value && value !== source, name + ' ' + source);
        assert.equal(ruleLink(source), value, name + ' ' + source);
        for (const url of [rulesGuide, rulesIndex]) {
          check(source, localized, name, url);
          check(value, localized, name, url);
        }
      }
      for (const [source, tokens] of [
        [english['wekan-fi-text-7f5c9a6fc1a2409e46c2'], ['REST']],
        [english['wekan-fi-text-bdcbd594a14d815d8aa0'], ['Doing']],
        [english['r-remove-all'], []],
        [english['r-remove-all-assignees'], []],
        [english['wekan-fi-text-0d05741a91820a64e1ec'], ['*', 'activityType', 'POST', 'PUT', 'WeKan']],
        [english['wekan-fi-text-bbef252248a3cde079dd'], ['listName', 'oldListName', '*']],
        [english['r-w-assignee-added'], []],
        [english['r-w-assignee-removed'], []],
        [english['r-when-a-due-date-changed'], []],
        [english['r-set-scheduled-triggers'], []],
        [english['wekan-fi-text-f488db4f84b8e1969608'], ['PUT', 'activityType']],
        [english['wekan-fi-text-f9bcf32f00cfbd646081'], ['GET', 'enabled']],
        [english['wekan-fi-text-e26c01dcbff15fbaeb88'], []],
        [english['wekan-fi-text-6375f0aa0caa703f3cab'], ['IFTTT', 'REST API']],
        [english['r-toggle-rule-enabled'], []],
      ]) {
        const value = ruleText(source);
        assert.ok(value && tokens.every(token => value.includes(token)), name + ' ' + source);
        if (tokens.includes('Doing')) assert.equal(value.split('Doing').length, 3, name + ' ' + source);
        check(source, localized, name, rulesGuide);
        check(value, localized, name, rulesGuide);
      }
      const attachmentGuide = '/docs/API/Attachments/';
      const fileLabel = translator(dictionary, attachmentGuide);
      const fileIndex = '/docs/API/REST-API/';
      const fileIndexLabel = translator(dictionary, fileIndex);
      for (const [id, linked] of [
        ['d55471c2abee34c9d11e', false],
        ['2d2df49b96b587f802e5', true],
        ['5cbb0630a4a7a22b6524', true],
        ['3525bff21b5e6e5dc978', true],
        ['5db27afaa82b79257809', true],
        ['d3ae1a0ed7e04b39d91a', false],
        ['8e7e628dc35af9194632', false],
      ]) {
        const source = english['wekan-fi-text-' + id];
        const value = fileLabel(source);
        assert.ok(value && value !== source, name + ' ' + source);
        if (linked) assert.equal(fileIndexLabel(source), value, name + ' ' + source);
        for (const query of [source, value]) {
          check(query, localized, name, attachmentGuide);
          if (linked) check(query, localized, name, fileIndex);
        }
      }
      for (const [source, tokens] of [
        [english['wekan-fi-text-18812ec1d78e0dc72540'], ['Range']],
        [english['wekan-fi-text-4dee23ccd8fab9df1a1c'], ['REST', 'api.py', 'DDP', 'base64']],
        [english['wekan-fi-text-59d04d102024aed6cf47'], ['WeKan', 'JSON']],
        ['Large boards', []],
        [english['wekan-fi-text-05fcaac9fb935acabe1a'], []],
        [english['wekan-fi-text-1a3f9f081f1ca70833b9'], ['WeKan', 'Content-Length', 'HTTP 413']],
        [english['wekan-fi-text-dbdc8a349d8c3ba869d8'], []],
        [english['wekan-fi-text-55711b9307a89c335605'], ['base64']],
        [english['wekan-fi-text-fdc7f53899c0a301d9da'], ['JSON', 'base64']],
        [english['api-upload-limit-label'], []],
        [english['api-download-limit-label'], []],
      ]) {
        const value = fileLabel(source);
        assert.ok(value && tokens.every(token => value.includes(token)), name + ' ' + source);
        check(source, localized, name, attachmentGuide);
        check(value, localized, name, attachmentGuide);
      }
      const cardsApi = '/docs/API/Cards/';
      const cardLabel = translator(dictionary, cardsApi);
      for (const [id, literals] of [
        ['0ee2a4f388f49ac0f535', ['swimlaneId', 'listId']],
        ['6abb0d1c14a53bcdd427', ['labelIds', 'members', 'modifiedAt', 'dateLastActivity']],
        ['73fad5faa5b5369cfd74', ['customFields', 'null']],
        ['316006ac8f5d4a11011e', ['422', 'missingFields']],
        ['c09f518938f0e5e3e55a', ['1', '500', 'revision']],
        ['00088611a004135b194e', ['fields', 'customFields']],
        ['171ac9a33bc0d0ba4f59', ['api.py', 'updates.json']],
        ['7eb212861a7e8d53dfcf', ['HTTP 200', 'results', 'status', 'updated']],
        ['237dfd208263372c6b61', ['412', 'revision', '428']],
        ['795789f010f6aa6de7ff', ['assigneeEffort']],
        ['056e3a98254528a86d7c', ['listId', 'swimlaneId', 'createdAt', 'userId']],
        ['4dd8a361364b974c6bc4', ['modifiedSince', 'ISO']],
        ['b4a196d303c05e9894e6', ['cards', 'removedIds']],
        ['917d5bf283f9f9693a82', ['modifiedSince']],
        ['a536e23696a73dba5ad2', ['ETag', 'If-None-Match', 'URL', 'HTTP 304']],
      ]) {
        const source = english['wekan-fi-text-' + id];
        const value = cardLabel(source);
        assert.ok(literals.every(token => value?.includes(token)), name + ' ' + source);
        check(source, localized, name, cardsApi);
        check(value, localized, name, cardsApi);
      }
      const cardRevision = english['wekan-fi-text-a44a52015d6f89ffbff4'];
      for (const token of ['ETag', 'If-Match']) {
        assert.ok(cardLabel(cardRevision)?.includes(token), name + ' ' + token);
      }
      for (const id of [
        '628a18836f5bb2238cf3', 'abf9782c0bed2cc6eeb3',
        '5c708309ce20064adba7', '74c25e06694472834a60', 'bdc6c4b30b1153b11db7',
        '76b61966ca16d60978f3', '0946686c1767134ed962', '0b3f517db4aa37b3df25', '25854d60829e3b2f6beb',
        'f0758a78516ee46ab785', '5a3a50cf5480402e645a', '74ca24fcaf096c36cafb', '4bdc422009c8bfd778c9',
        'ab2885f3d988ada07f30', 'a44a52015d6f89ffbff4',
      ]) {
        const key = english['wekan-fi-text-' + id];
        assert.ok(cardLabel(key), name + ' ' + key);
        check(cardLabel(key), localized, name, cardsApi);
        check(key, localized, name, cardsApi);
      }
      const byLane = 'Retrieve cards by swimlane id';
      const writeAccess = 'Requires Auth (Board write access)';
      for (const [guide, keys] of [
        ['Boards', ['f96b1f3e792982511ca7', '29fad27872605cdac7f3', '416c920167463496e81a']],
        ['Cards', [byLane, 'Retrieve cards by list id', 'Fields for syncing', 'Requires Auth (Board access)']],
        ['REST-API', [byLane, 'Retrieve cards by list id', 'Fields for syncing']],
        ['Swimlanes', [byLane, 'Add Swimlane to Board', 'Delete a swimlane', writeAccess,
          'f723ce3e874098d642f6', 'b9a388813cbb558dfd66', '166f9c35ca6cbd6c85e5']],
      ]) {
        const page = '/docs/API/' + guide + '/';
        const label = translator(dictionary, page);
        for (const key of keys) {
          const text = english['wekan-fi-text-' + key] || key;
          const value = label(text);
          assert.ok(value && !value.includes('Board write access'), name + ' ' + text);
          check(value, localized, name, page);
          check(text, localized, name, page);
        }
      }
      const roleApi = '/docs/API/Role/';
      const roleGuide = '/docs/Features/Board-Sidebar/Members/Roles/';
      const roleText = translator(dictionary, roleApi);
      const instructions = english['wekan-fi-text-820b50fb6ac95fcef58a'];
      const example = english['wekan-fi-text-bb38f8b10ed185525c7b'];
      for (const role of ['Admin', 'Normal']) {
        assert.ok(roleText(instructions)?.includes(roleText(role) || role), name + ' ' + role);
      }
      assert.ok(roleText(example)?.includes(roleText('Normal') || 'Normal'), name);
      for (const [page, labels] of [
        [roleApi, ['Change Role at Web UI', 'Change Role with API', 'Change Role of Existing Board Member',
          'Login to API', instructions, example, 'Disclaimer', 'For example', 'Known gaps',
          english['wekan-fi-text-5f8ba3d29287e64b1ac0'], english['wekan-fi-text-35c7f431aa2ad59314a7']]],
        [roleGuide, ['Change Role at Web UI and API', 'Known gaps']],
      ]) {
        const label = translator(dictionary, page);
        for (const key of labels) {
          assert.ok(label(key), name + ' ' + key);
          check(label(key), localized, name, page);
          check(key, localized, name, page);
        }
      }
      for (const [id, link] of [['c32c00c9c9a69b8c6ebe', 'Board roles'], ['a6a5285c7a69ff6dc64d', 'Known gaps']]) {
        const intro = english['wekan-fi-text-' + id];
        assert.equal(roleText(link), translator(dictionary, roleGuide)(link), name + ' ' + link);
        check(roleText(intro) + ' ' + roleText(link), localized, name, roleApi);
        check(intro + ' ' + link, localized, name, roleApi);
      }
      const apiNotice = english['wekan-fi-text-df0ff0047ed8b874bd19'];
      for (const guide of ['Boards', 'Cards', 'Role', 'Swimlanes', 'User']) {
        const page = '/docs/API/' + guide + '/';
        const label = translator(dictionary, page);
        assert.ok(label(apiNotice) && label('issue'), name + ' ' + page);
        check(label(apiNotice) + ' ' + label('issue'), localized, name, page);
        check(apiNotice + ' issue', localized, name, page);
      }
      for (const [guide, headings] of [
        ['Boards', ['Information about boards of user', 'Add/Remove Board Member and Change Role']],
        ['Cards', ['Fields for syncing', 'Synchronize the cards on a board', 'Per-assignee effort', 'Update cards in bulk']],
        ['Role', ['Add New Board Member with Role', 'Remove Member from Board']],
      ]) {
        const page = '/docs/API/' + guide + '/';
        const label = translator(dictionary, page);
        for (const title of headings) {
          assert.ok(label(title), name + ' ' + title);
          check(label(title), localized, name, page);
          check(title, localized, name, page);
        }
      }
      const restGuide = '/docs/API/REST-API/';
      const apiLabels = translator(dictionary, restGuide);
      const cardFiles = '/docs/Features/Cards/Attachments/';
      const adminFiles = '/docs/Features/Admin-Panel/Attachments/';
      const removal = ['attachment-soft-delete-pop', 'wekan-fi-text-994612bb4d0f880e4ff4'];
      const retention = [
        'attachment-retention-days', 'attachment-retention-mode', 'attachment-retention-purge',
        'attachment-retention-dry-run', 'attachment-retention-max-per-run',
        'wekan-fi-text-b424267ff8b7d23c1675', 'wekan-fi-text-c458542f2a0798085353',
      ];
      for (const [url, keys] of [
        [restGuide, [...removal, 'wekan-fi-text-bce199d83c348c29a883']],
        [cardFiles, [...removal, ...retention]],
        [adminFiles, retention],
      ]) {
        const label = translator(dictionary, url);
        for (const key of keys) {
          const source = english[key];
          const value = label(source);
          assert.ok(value && value !== source, name + ' ' + url + ' ' + key);
          if (source.includes('DELETE')) assert.ok(value.includes('DELETE'), name + ' DELETE');
          check(source, localized, name, url);
          check(value, localized, name, url);
        }
      }
      for (const label of [
        'Board / Domains', 'Add Domain', 'Remove Domain', 'Admin Panel / Settings',
        'Settings / Read', 'Settings / Update', 'Board Settings / Card field order',
        'Card field order / Read', 'Card field order / Update', 'Board Settings / Board View',
        'Board View / Read', 'Board View / Update', 'Admin Panel / Problems',
        'Problems / Overview', 'Problems / Reports', 'Problems / Acknowledge',
        english['read-only'], english['optional'], english['oauth-provider-client-id'],
        english['oauth-providers-login-style'], english['oauth-providers-merge-existing-users'],
        'Admin Panel / OAuth login providers / Passwordless login',
        'OAuth login providers / Read', 'OAuth login providers / Update', 'Passwordless login',
        'Board / Label / Delete', 'List / Swimlane',
        english['personal-api-token-expiry'], english['personal-api-token-revoke'],
        english['log-out'], english['twoFactorAuthPopup-title'],
        english['list-width-error-message'], english['auto-list-width'], english['set-list-width-value'],
        english['voting'], 'Public / Default', 'Private / Default',
        english['invalid-domain'], english['wekan-fi-text-78f2d7ccef51d5ff4a4f'],
        english['wekan-fi-text-19f2f3118e884293ba3d'],
      ]) {
        const value = apiLabels(label);
        assert.ok(value && value !== label, name + ' REST ' + label);
        if (label.includes('mailServer')) {
          for (const term of ['GET', 'SMTP', 'PUT', 'mailServer']) assert.ok(value.includes(term), name + ' ' + term);
        }
        check(label, localized, name, restGuide);
        check(value, localized, name, restGuide);
      }
      for (const [heading, link] of [
        ['Add Card to List-Board-Swimlane', 'Add a card to a list, board, and swimlane.'],
        ['Update a card', 'Update a card.'], ['Delete a card', 'Delete a card.'],
      ]) {
        assert.equal(apiLabels(link), cardLabel(heading) + '.', name + ' ' + link);
        check(apiLabels(link), localized, name, restGuide);
        check(link, localized, name, restGuide);
      }
      for (const label of ['Requires Auth (Board access)', 'Requires Auth (May edit the card)']) {
        const value = apiLabels(label);
        assert.ok(value && localized.get(restGuide).body.includes(value), name + ' ' + label);
      }
      check(apiLabels('Requires Auth (May edit the card)'), localized, name, restGuide);
      check('Requires Auth (May edit the card)', localized, name, restGuide);
      check(apiLabels('Requires Admin Auth'), localized, name, '/docs/API/User/');
      const userGuide = '/docs/API/User/';
      const userLabels = translator(dictionary, userGuide);
      if (name === 've-PP') {
        assert.equal(userLabels('Delete Account'), 'Heitä akkaunt');
        check('Heitä akkaunt', localized, name, userGuide);
        check('Heitä akkaunt', localized, name, restGuide);
      }
      for (const [id, literals] of [
        ['66675ea5dc167cec5101', ['DELETE']],
        ['c83e034bd3dca23410cd', ['HTTP 403', 'HTTP 404']],
      ]) {
        const source = english['wekan-fi-text-' + id];
        const value = userLabels(source);
        assert.ok(value && literals.every(token => value.includes(token)), name + ' ' + source);
        check(source, localized, name, userGuide);
        check(value, localized, name, userGuide);
      }
      for (const label of ['Synchronize the cards on a board', 'Update cards in bulk',
        'Per-assignee effort', 'Custom Fields', 'Archive', 'Restore']) {
        assert.ok(apiLabels(label), name + ' ' + label);
        check(label, localized, name, restGuide);
        check(apiLabels(label), localized, name, restGuide);
      }
      for (const label of ['Disable sign-in', 'Enable sign-in', 'User Information', 'Signed-in user',
        'Example request (Form data)', 'Example response', 'Request body']) {
        const value = userLabels(label);
        assert.ok(value && localized.get(userGuide).body.includes(value.replace(/\s+/gu, ' ')), name + ' ' + label);
      }
      const warning = 'Disabling sign-in revokes the user’s login tokens.';
      check(userLabels(warning), localized, name, userGuide);
      check(warning, localized, name, userGuide);
      check(apiLabels('Take ownership of boards'), localized, name, restGuide);
      const translate = translator(dictionary, audit);
      for (const [id, literals] of [
        ['67459c0b4eaeb2b39f70', ['fill-translations']],
        ['ce05ab8f293013019e17', []],
        ['975352cc23a899fc05e9', []],
        ['1073c6df410e05391d7b', ['JSON', 'title', 'description']],
        ['3952a00ca1db1b4105c6', ['JSON', 'title', 'description']],
        ['d6819fe6d10e3f08ccf5', ['JSON', 'title', 'description']],
        ['a271aebbd5b235f3c97d', []],
        ['08bcf702e338e4883c34', []],
      ]) {
        const source = english['wekan-fi-text-' + id];
        const page = source === 'Source commit' ? '/docs/Features/Translations/Aromanian-Review/' : audit;
        const text = translator(dictionary, page)(source);
        assert.ok(text && localized.get(page)?.body.includes(text.replace(/\s+/gu, ' ')), name + ' ' + source);
        for (const literal of literals) assert.ok(text.includes(literal), name + ' ' + literal);
        if (id === '1073c6df410e05391d7b') {
          check(text, localized, name, page);
          check(source, localized, name, page);
        }
      }
      const translatedMatch = translate(exactMatch);
      assert.ok(translatedMatch, 'Missing explanation of identical translations in ' + name);
      check(translatedMatch, localized, name, audit);
      check(exactMatch, localized, name, audit);
      const terminology = translate(boardTerminology);
      assert.ok(terminology && terminology !== boardTerminology, name + ' missing board terminology');
      check(terminology, localized, name, audit);
      check(boardTerminology, localized, name, audit);
      const note = translate(finding);
      assert.ok(note?.includes('tarjeta'), 'Missing audit example in ' + name);
      check(note, localized, name, audit);
      check(finding, localized, name, audit);
      const title = translate(evidence);
      assert.ok(title, 'Missing translation audit heading in ' + name);
      check(title, localized, name, audit);
      check(evidence, localized, name, audit);
      const columns = ['Language file name', 'Language full name', 'Translation key',
        'Translation local value', 'Translation Transifex value', 'Problem description'];
      for (const column of columns) {
        assert.ok(translate(column), name + ' missing ' + column);
      }
      check(translate(columns[1]), localized, name, audit);
      check(columns[1], localized, name, audit);
      const archiveLabel = translator(dictionary, '/docs/');
      const obsolete = 'This system has been removed. These notes describe how it used to work.';
      const lists = 'Lists belong to the board and appear in every swimlane.';
      for (const [file, label] of [
        ['Databases/Migrations', 'Archived migrations'],
        ['Databases/Migrations/CODE_CHANGES_SUMMARY', 'Code changes'],
        ['Databases/Migrations/MIGRATION_SYSTEM_IMPROVEMENTS', 'Migration improvements'],
        ['Databases/Migrations/MIGRATION_SYSTEM_REVIEW_COMPLETE', 'Review results'],
        ['Databases/Migrations/SESSION_SUMMARY', 'Session summary'],
        ['DeveloperDocs/Optimized-2025-02-07/Performance_optimization_analysis', 'Performance analysis'],
        ['DeveloperDocs/Optimized-2025-02-07/Priority_2_optimizations', 'Priority 2 optimizations'],
        ['DeveloperDocs/Optimized-2025-02-07/UI_optimization_complete', 'Interface performance'],
        ['Design/LessCode', 'Less Code'],
        ['Databases/FerretDB/1/VersionHistory', 'Version history'],
        ['Upgrade/METEOR3_MIGRATION', 'Upgrade to Meteor 3.0'],
      ]) {
        const page = '/docs/' + file + '/';
        const translated = archiveLabel(label);
        assert.ok(translated && localized.get(page).title.includes(translated), name + ' ' + page);
        check(translated, localized, name, page);
        check(label, localized, name, page);
        if (file.startsWith('Databases/Migrations/')) {
          for (const message of [obsolete, lists]) {
            check(archiveLabel(message), localized, name, page);
            check(message, localized, name, page);
          }
        }
      }
      assert.ok(archiveLabel('Priority 2 optimizations').includes('2'), name);
      assert.ok(archiveLabel('Upgrade to Meteor 3.0').includes('Meteor 3.0'), name);
      const auditPath = '/docs/Security/PerUserDataAudit2025-12-23/';
      const auditName = 'User data audit (2025-12-23)';
      const auditMenu = translator(dictionary, '/docs/');
      const reports = {
        ARCHITECTURE_IMPROVEMENTS: 'Storage improvements',
        COMPLETION_SUMMARY: 'Completed work',
        CURRENT_STATUS: 'Audit status',
        DATA_PERSISTENCE_ARCHITECTURE: 'Storage architecture',
        EXECUTIVE_SUMMARY: 'Key findings',
        FIXES_CHECKLIST: 'Applied fixes',
        IMPLEMENTATION_GUIDE: 'Implementation guide',
        IMPLEMENTATION_SUMMARY: 'Implementation summary',
        PERSISTENCE_AUDIT: 'Storage audit',
        QUICK_REFERENCE: 'Quick reference',
        QUICK_START: 'Quick start',
        SCHEMA_CHANGES_VERIFICATION: 'Schema verification',
      };
      assert.ok(auditMenu(auditName)?.endsWith('(2025-12-23)'), name);
      for (const [file, label] of Object.entries(reports)) {
        const page = auditPath + file + '/';
        const translated = auditMenu(label);
        assert.ok(translated, name + ' ' + label);
        const heading = auditMenu(auditName) + ' / ' + translated;
        assert.ok(localized.get(page).title.startsWith(heading), name + ' ' + page);
        assert.ok(localized.get(page).body.includes(heading), name + ' ' + heading);
        check(translated, localized, name, page);
        check(label, localized, name, page);
      }
      const auditText = localized.get(audit).body;
      const reviews = '/docs/Features/Translations/';
      const labels = dictionary.__docs['@translation-reviews'];
      assert.equal(Object.keys(labels).length, 11, name);
      for (const [source, value] of Object.entries(labels)) {
        const page = reviews + (source === 'Vocabulary references' ? 'Domain-Request-Translation-Review/' :
          ['Earlier translation fix:', 'Vocabulary references:'].includes(source) ? 'Audit/' : 'Audit-Evidence/');
        assert.equal(translator(dictionary, page)(source), value, name + ' ' + source);
        assert.ok(localized.get(page).body.includes(value), name + ' ' + source);
        check(source, localized, name, page);
        check(value, localized, name, page);
      }
      for (const [source, hash] of [
        ['Dated review, 2026-09-14, local commit', '69b8202ed'],
        ['Dated unflagged repair, 2026-09-14, local commit', 'f52ab6adf'],
      ]) {
        assert.ok(auditText.includes(labels[source] + ' ' + hash), name + ' ' + hash);
      }
      for (const [prefix, native] of auditNames) {
        const source = native ? prefix + ' (' + native + ')' : prefix;
        const value = translate(source) || source;
        assert.ok(auditText.includes(value), name + ' ' + source);
        if (['Asturian (Spain)', 'lld', 'nah'].includes(prefix)) {
          check(value, localized, name, audit);
          check(source, localized, name, audit);
        }
      }
    }
    const guideTitle = translator(dictionary, languageGuide)(languageTitle);
    if (guideTitle) {
      check(guideTitle, localized, name, languageGuide);
      check(languageTitle, localized, name, languageGuide);
    }
    console.log(region(name), name, 'OK');
  }
  console.log('Search passed in English and', names.length, 'translated catalogs');
} finally {
  db.close();
}
