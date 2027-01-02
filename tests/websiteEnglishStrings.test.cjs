'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const {translationTokens} = require('../releases/placeholder-tokens.mjs');
const english = require('../i18n/data/en.i18n.json');

test('website navigation uses existing labels and adds English sources for new ones', () => {
  assert.equal(english.home, 'Home');
  assert.equal(english.boards, 'Boards');
  assert.equal(english['wekan-fi-docs'], 'Docs');
  assert.equal(english['wekan-fi-install'], 'Install');
  assert.equal(english['wekan-fi-features-by-menu'], 'Features by menu');
  assert.equal(english['wekan-fi-on-this-page'], 'On this page');
  const seen = new Set(Object.entries(english)
    .filter(([key]) => !key.startsWith('wekan-fi-'))
    .map(([, value]) => value.trim().replace(/\s+/gu, ' ').toLowerCase()));
  for (const [key, value] of Object.entries(english)) {
    if (!key.startsWith('wekan-fi-')) continue;
    const label = value.trim().replace(/\s+/gu, ' ').toLowerCase();
    assert.ok(label && !seen.has(label), key);
    if (!key.startsWith('wekan-fi-text-')) assert.deepEqual(translationTokens(value), [], key);
    seen.add(label);
  }
});

test('all catalogs carry the website keys in English order with matching tokens', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const dir = path.join(__dirname, '../i18n/data');
  const keys = catalog => Object.keys(catalog).filter(key => key.startsWith('wekan-fi-') && !key.startsWith('wekan-fi-text-'));
  const expected = keys(english);
  // A translation must not change download instructions or introduce a domain.
  const literals = text => (text.match(/https?:\/\/[^\s]+|\/(?:var|data|etc|usr|home)\/[a-zA-Z0-9_/-]+|WRITABLE_PATH|[a-zA-Z0-9.-]+\.(?:com|org|io|net|team|fi)(?![a-zA-Z0-9-])/g) || []).sort();
  const sources = new Map(expected.map(key => [key, literals(english[key])]));
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.i18n.json'))) {
    const locale = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    assert.deepEqual(keys(locale), expected, file);
    for (const [key, value] of Object.entries(locale)) {
      if (key.startsWith('import-board-instruction-')) {
        assert.deepEqual(translationTokens(value), translationTokens(english[key]), file + ':' + key);
      }
      if (!key.startsWith('wekan-fi-text-')) continue;
      assert.ok(Object.hasOwn(english, key) && value.trim(), file + ':' + key);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), file + ':' + key);
      assert.deepEqual(literals(value), literals(english[key]), file + ':' + key);
      // The quoted word is evidence of the original language, even when
      // the explanation and its quotation marks are localized.
      if (english[key].startsWith('The full wording matches the same key') ||
          english[key].startsWith('The pulled wording contains')) {
        const sample = english[key].match(/“([^”]+)”/u)[1];
        assert.ok(value.includes(sample), file + ':' + key + ' lost ' + sample);
      }
    }
    for (const key of expected) {
      const value = locale[key];
      assert.ok(typeof value === 'string' && value.trim(), file + ':' + key);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), file + ':' + key);
      assert.deepEqual(literals(value), sources.get(key), file + ':' + key);
    }
    if (!/^en(?:[._-])/.test(file)) {
      for (const heading of ['what-it-is', 'how-to-use-it', 'how-it-works-in-wekan',
        'read-more', 'how-the-numbers-are-calculated', 'commits']) {
        const key = 'wekan-fi-' + heading;
        assert.notEqual(locale[key], english[key], file + ':' + key);
      }
      assert.notEqual(locale['wekan-fi-install'], 'Install', file);
      assert.notEqual(locale['wekan-fi-on-this-page'], 'On this page', file);
    }
  }
});

test('website navigation includes European, American, Asian and African translations', () => {
  const labels = {
    fi: 'Asenna', 'pt-BR': 'Instalar', ja: 'インストール', sw: 'Sakinisha',
  };
  for (const [locale, install] of Object.entries(labels)) {
    const catalog = require('../i18n/data/' + locale + '.i18n.json');
    assert.equal(catalog['wekan-fi-install'], install, locale);
  }
});

test('translated cloud and upgrade guides keep their closing warnings', () => {
  // A truncated paragraph can preserve every URL and placeholder.
  const cloud = 'wekan-fi-admin-panel-cloud-for-its-cloud-admins';
  const migration = 'wekan-fi-on-first-start-after-upgrading-from-old';
  const warnings = {
    de: [/keine REST API/, /MongoDB-Daten werden niemals geändert oder gelöscht/],
    es: [/no hay API REST/, /MongoDB nunca se modifican ni se eliminan/],
    fr: [/Aucune API REST/, /MongoDB ne sont jamais modifiées ni supprimées/],
    it: [/disponibile alcuna API REST/, /MongoDB non vengono mai modificati né eliminati/],
    pt: [/Não há API REST/, /MongoDB nunca são modificados nem excluídos/],
    pl: [/nie ma interfejsu REST API/, /MongoDB nigdy nie są zmieniane ani usuwane/],
    hu: [/nincs REST API/, /MongoDB-adatok soha nem módosulnak és nem törlődnek/],
  };
  for (const [locale, [noApi, originalsPreserved]] of Object.entries(warnings)) {
    const catalog = require('../i18n/data/' + locale + '.i18n.json');
    assert.match(catalog[cloud], noApi, locale);
    assert.match(catalog[migration], originalsPreserved, locale);
  }
});

test('documentation translations preserve formatting tokens in each scope', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const dir = path.join(__dirname, '../i18n/docs');
  const sources = new Set(Object.values(english));
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.json'))) {
    const scopes = require(path.join(dir, file));
    for (const [scope, entries] of Object.entries(scopes)) {
      assert.ok(['/', '*', '@translation-reviews', '@api', '@archive-inputs', '@zip-request', '@microsoft-request', '@fetched-json', '@repository-sync', '@source-file', '@board-exports', '@report-menu', '@action-steps', '@board-intro'].includes(scope) || /^\/docs\/(?:[^/]+\/)*$/.test(scope), file + ':' + scope);
      if (['@api', '@zip-request', '@microsoft-request', '@fetched-json', '@repository-sync'].includes(scope)) {
        for (const key of Object.keys(entries)) assert.ok(sources.has(key), file + ':' + key);
      }
      if (scope === '@translation-reviews') {
        for (const [source, value] of Object.entries(entries)) {
          assert.ok(sources.has(source) || sources.has(source.toLowerCase()), file + ':' + source);
          assert.deepEqual(value.match(/\d{4}-\d{2}-\d{2}/g), source.match(/\d{4}-\d{2}-\d{2}/g), file);
        }
      }
      if (scope === '@action-steps') {
        assert.deepEqual(Object.keys(entries).sort(), [', click', 'Click', 'Under'], file);
      }
      for (const [source, translated] of Object.entries(entries)) {
        assert.ok(source && translated.trim() && !/<\/?\w/.test(translated), file + ':' + source);
        const urls = text => (text.match(/https?:\/\/\S+/g) || []).sort();
        assert.deepEqual(urls(translated), urls(source), file + ':' + source);
        assert.deepEqual(translationTokens(translated), translationTokens(source), file + ':' + source);
      }
    }
  }
});

test('Board view and permission labels keep their punctuation across documentation locales', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const keys = ['Menu and feature switch', ', feature', 'Which cards', 'Read assigned only', 'Where to find it.'];
  const sources = new Set(Object.values(english));
  for (const key of keys) assert.ok(sources.has(key), key);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = {__docs: require('../i18n/docs/' + name + '.json')};
    const view = translator(dictionary, '/docs/Features/Board-Header/Board-Views/Map-View/');
    const card = translator(dictionary, '/docs/Features/Cards/Move-Card/');
    for (const key of keys) {
      const value = key === 'Read assigned only' ? card(key) : view(key);
      assert.ok(value && value !== key, name + ' ' + key);
      assert.equal(translator(dictionary, '/')(key), undefined);
    }
    assert.match(view(', feature '), /^(?:[,،] |，).+ $/u, name);
    assert.match(view('Where to find it.'), /[^.。।።։۔།။។][.。।።։۔།။។]$/u, name);
    if (name === 'fi') assert.equal(view(', feature ') + 'views-map', ', toiminto views-map');
  }
});

test('Documentation history and code references preserve the wiki domain and inline code boundaries', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const keys = [
    'Add the docs from the wekan.wiki, this page among them',
    'From the current code (',
    'What the export writes (',
  ];
  const sources = new Set(Object.values(english));
  for (const key of keys) assert.ok(sources.has(key), key);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = {__docs: require('../i18n/docs/' + name + '.json')};
    const tr = translator(dictionary, '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Kanri/');
    for (const key of keys) {
      const value = tr(key);
      assert.ok(value && value !== key, name + ' ' + key);
      if (key.endsWith('(')) assert.ok(value.endsWith(' (') && value.trim().length > 2, name);
      else assert.equal(value.split('wekan.wiki').length, 2, name);
      assert.equal(translator(dictionary, '/')(key), undefined);
    }
  }
});

test('Single file selection keeps the noun once around inline file extensions', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const entries = require('../i18n/docs/' + name + '.json')['@board-exports'];
    const dictionary = {__docs: {'@board-exports': entries}, 'file.': 'generic', or: 'alternative'};
    const text = guide => translator(dictionary, base + guide + '/');
    const lead = entries['Choose the'];
    const end = entries['file.'];
    assert.ok(end && end !== 'file.', name);
    for (const guide of ['Google-Takeout', 'Microsoft-Outlook', 'monday-com']) {
      const translate = text(guide);
      const ext = guide === 'monday-com' ? '.xlsx' : '.zip';
      const body = 'Choose the ' + ext + ' file.';
      assert.equal(translate('Choose the'), lead, name);
      assert.equal(translate('file.', body, body.length), end, name);
      assert.equal(translate('file.', null, 0, {previousSibling: {textContent: lead + ' '}}), end, name);
    }
    assert.equal(text('Microsoft-Outlook')('or the'), 'alternative');
    assert.equal(text('Google-Takeout')('or the'), undefined);
    assert.equal(text('Discord')('file.'), 'generic');
    const other = 'as an Excel .xlsx file.';
    assert.equal(text('monday-com')('file.', other, other.length), 'generic');
    assert.equal(text('monday-com')('file.', null, 0, {previousSibling: {textContent: 'Excel '}}), 'generic');
    const expected = {fi: 'Valitse .zip-tiedosto.', fr: 'Choisissez le fichier .zip.',
      lt: 'Pasirinkite .zip failą.', gn: 'Eiporavo vore .zip.'};
    const tr = text('Google-Takeout');
    if (expected[name]) assert.equal(tr('Choose the ') + '.zip' + tr(' file.'), expected[name]);
  }
});

test('File selection instructions pair the extension with the correct import step', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const lead = 'Choose the';
  const paste = 'file, or paste its text.';
  const click = 'file and click';
  const sources = new Set(Object.values(english));
  for (const key of [lead, paste, click]) assert.ok(sources.has(key), key);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const entries = require('../i18n/docs/' + name + '.json')['@board-exports'];
    const dictionary = {__docs: {'@board-exports': entries}};
    const text = guide => translator(dictionary, base + guide + '/');
    for (const key of [lead, paste, click]) {
      assert.ok(entries[key] && entries[key] !== key, name + ' ' + key);
      assert.equal(text('Discord')(key), undefined, name);
    }
    for (const guide of ['Azure-DevOps', 'Evernote', 'Mail', 'Mattermost', 'Microsoft-Lists',
      'Microsoft-Project', 'WhatsApp']) {
      const translate = text(guide);
      assert.equal(translate(lead), entries[lead], name);
      assert.equal(translate(paste), entries[paste], name);
      assert.equal(translate(click), undefined, name);
    }
    for (const guide of ['Businessmap', 'Microsoft-Planner', 'Teamwork', 'Wrike']) {
      const translate = text(guide);
      assert.equal(translate(lead), entries[lead], name);
      assert.equal(translate(click), entries[click], name);
      assert.equal(translate(paste), undefined, name);
    }
    if (name === 'fi') {
      const translate = text('WhatsApp');
      assert.equal(translate(lead + ' ') + '.txt' + translate(' ' + paste),
        'Valitse .txt-tiedosto tai liitä sen teksti.');
    }
  }
});

test('Import guides distinguish people, authors, senders, users and Slack users', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const guides = ['Azure-DevOps', 'Discord', 'WhatsApp', 'Mattermost', 'Slack'];
  const roles = ['people', 'authors', 'senders', 'users', 'Slack users'];
  const keys = roles.map(role => 'Map the ' + role + ' to WeKan members, or leave them as they are.');
  const sources = new Set(Object.values(english));
  for (const key of keys) assert.ok(sources.has(key), key);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const original = require('../i18n/data/' + name + '.i18n.json')['wekan-fi-text-b8105be63b3cb51f3c44'];
    const dictionary = {__docs: docs, [keys[0]]: original};
    if (original) assert.ok(!Object.hasOwn(docs['@board-exports'], keys[0]), name);
    const results = keys.map((key, index) => {
      const result = translator(dictionary, base + guides[index] + '/')(key);
      assert.ok(result && result !== key && result.includes('WeKan'), name + ' ' + key);
      assert.equal(result.includes('Slack'), key.includes('Slack'), name);
      if (original && index === 0) assert.equal(result, original, name);
      return result;
    });
    assert.equal(new Set(results).size, keys.length, name);
  }
});

test('Tasks.org and Quire keep the export test title and format name', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const title = 'every external export menu link returns text and refuses an unrelated user';
  const start = '"' + title + '" downloads the';
  const end = 'export from the export menu and checks that another user is refused.';
  const sentence = 'downloads the Quire export from the export menu and checks that another user is refused.';
  const sources = new Set(Object.values(english));
  for (const key of [start, end, sentence]) assert.ok(sources.has(key), key);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const tasks = translator({__docs: docs}, base + 'Tasks-org/');
    const quire = translator({__docs: docs}, base + 'Quire/');
    const first = tasks(start + ' ');
    const last = tasks(' ' + end);
    const full = quire(sentence);
    assert.ok(first.includes(quire(title)), name);
    assert.ok(full.includes('Quire'), name);
    assert.ok((first + 'tasksorg' + last).endsWith(full.replace('Quire', 'tasksorg')), name);
    assert.equal(quire(start), undefined, name);
    assert.equal(tasks(sentence), undefined, name);
  }
});

test('Export implementation and access checks stay in import and export guides', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const page = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Linear/';
  const passages = [
    'collect the board and write the export.',
    'runs the export back through the import.',
    'every external export menu link returns text and refuses an unrelated user',
  ];
  const sources = new Set(Object.values(english));
  for (const key of passages) assert.ok(sources.has(key), key);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const entries = require('../i18n/docs/' + name + '.json')['@board-exports'];
    const docs = {'@board-exports': entries};
    const translate = translator({__docs: docs}, page);
    for (const key of passages) {
      const value = entries[key];
      assert.ok(value && value !== key, name + ' ' + key);
      assert.equal(translate(' ' + key), ' ' + value, name);
      assert.equal(translator({__docs: docs}, '/docs/API/')(key), undefined);
      assert.equal(translator({__docs: {...docs, [page]: {[key]: 'Exact'}}}, page)(key), 'Exact');
    }
  }
});

// In Wolaytta, 7 is also a letter in words such as de7iya and ha77ikka.
function auditNumericText(name, result) {
  return name === 'wal' ? result.replace(/([a-z])7{1,2}(?=[a-z])/gu, '$1') : result;
}

test('Trigger-variable audit reports keep both locale counts and the snapshot totals', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const page = '/docs/Features/Translations/Audit/';
  const notes = Object.values(english).filter(text =>
    /^The existing trigger-variable suite now checks \d+ recently filled locales for source order and exact brace\/underscore\/percent tokens\. Runtime matching, all-locale structural and human-preference checks pass\. Browser scenarios were not run; the app stack was unavailable\. \d+ locale paths still need this group\. The snapshot remains 51,575 ordinary missing values plus 181 pending keys; broader language-quality review remains open\.$/u.test(text));
  assert.ok(notes.length >= 26);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const translate = translator({__docs: docs}, page);
    for (const note of notes) {
      const result = translate(note);
      assert.ok(result && result !== note, name + ' ' + note);
      assert.deepEqual(auditNumericText(name, result).match(/[\d,]*\d/gu), note.match(/[\d,]*\d/gu), name);
      assert.deepEqual(translationTokens(result), [], name);
    }
    const note = notes[0];
    assert.equal(translate(note.replace('51,575', '51,576')), undefined);
    assert.equal(translate(note.replace('unavailable.', 'unavailable. Extra text.')), undefined);
    assert.equal(translator({__docs: docs}, '/')(note), undefined);
    assert.equal(translator({__docs: docs, [note]: 'Exact'}, page)(note), 'Exact');
  }
});

test('Audit placeholder totals retain both counts and the review scope', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const page = '/docs/Features/Translations/Audit/';
  const notes = Object.values(english).filter(text =>
    /^Ordinary placeholders decrease from \d{1,3},\d{3} to \d{1,3},\d{3} across 70 languages\. The 148 pending source keys and broader (?:translation\/)?semantic audit remain open\.$/u.test(text));
  assert.ok(notes.length >= 32);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const translate = translator({__docs: docs}, page);
    for (const note of notes) {
      const result = translate(note);
      assert.ok(result && result !== note, name + ' ' + note);
      assert.deepEqual(result.match(/\d{1,3},\d{3}/gu), note.match(/\d{1,3},\d{3}/gu), name);
      const numericText = auditNumericText(name, result);
      assert.deepEqual(numericText.replace(/\d{1,3},\d{3}/gu, '').match(/\d+/gu)?.sort(), ['148', '70'], name);
      assert.deepEqual(translationTokens(result), [], name);
    }
    const note = notes.find(text => text.includes('translation/'));
    assert.notEqual(translate(note), translate(note.replace('translation/', '')), name);
    assert.equal(translate(note.replace(/\d+,\d+/u, '1,2')), undefined);
    assert.equal(translate(note + ' More text.'), undefined);
    assert.equal(translator({__docs: docs}, '/')(note), undefined);
    assert.equal(translator({__docs: docs, [note]: 'Exact'}, page)(note), 'Exact');
  }
});

test('Audit validation notes preserve totals and distinguish the fixed 21 checks', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const page = '/docs/Features/Translations/Audit/';
  const notes = Object.values(english).filter(text =>
    /^Validation: \d+ tests passed; two existing catalog-wide tests still fail because catalogs lack$/u.test(text) ||
    /^The combined translation run passes \d+ checks\. Two existing catalog checks fail on the missing due-date shortcut key\. All 21 human-preference checks pass\. Browser and screen-reader checks were not run\. The wider audit remains open\.$/u.test(text));
  assert.ok(notes.length >= 58);
  const combined = notes.find(text => text.startsWith('The combined'));
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const translate = translator({__docs: docs}, page);
    for (const note of notes) {
      const result = translate(note);
      assert.ok(result && result !== note, name + ' ' + note);
      const numericText = auditNumericText(name, result);
      assert.deepEqual(numericText.match(/\d+/gu), note.match(/\d+/gu), name);
      assert.deepEqual(translationTokens(result), [], name);
    }
    assert.equal(translate(combined.replace('All 21', 'All 20')), undefined);
    assert.equal(translator({__docs: docs}, '/')(combined), undefined);
    assert.equal(translator({__docs: docs, [combined]: 'Exact'}, page)(combined), 'Exact');
  }
});

test('Latin audit notes preserve counts, scope and exact translations', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const page = '/docs/Features/Translations/Audit/';
  const notes = Object.values(english).filter(text =>
    /^There remain [\d,]+ Latin values containing “Latine:”\. Unprefixed values /u.test(text) &&
    (text.endsWith('linguistic review. All-language translation and semantic verification remain unfinished.') ||
      /semantic review[.;] [Aa]ll-language verification is unfinished\.$/u.test(text)));
  assert.ok(notes.length >= 56);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const translate = translator({__docs: docs}, page);
    for (const note of notes) {
      const result = translate(note);
      assert.ok(result && result.includes('Latine:'), name + ' ' + note);
      const numericText = auditNumericText(name, result);
      assert.deepEqual(numericText.match(/[\d,]*\d/gu), note.match(/[\d,]*\d/gu), name);
      assert.deepEqual(translationTokens(result), [], name);
    }
    const note = notes[0];
    assert.equal(translate(note.replace(/[\d,]+/u, '1,2')), undefined);
    assert.equal(translate(note + ' More text.'), undefined);
    assert.equal(translator({__docs: docs}, '/docs/Features/Translations/')(note), undefined);
    assert.equal(translator({__docs: docs, [note]: 'Exact'}, page)(note), 'Exact');
  }
});

test('audit labels preserve native names and identify historical WeKan language codes', () => {
  const fi = require('../i18n/data/fi.i18n.json');
  const keys = new Map(Object.entries(english).map(([key, text]) => [text, key]));
  for (const [label, expected] of [
    ['Spanish (Laos) (Español de América Latina)', 'amerikanespanja (Español de América Latina)'],
    ['Veps (Vepsän kelʹ)', 'vepsä (Vepsän kelʹ)'],
    ['Walloon (RR) (Wáray-Wáray)', 'waray (Wáray-Wáray)'],
    ['Uzbek (Argentina) (O\'zbek (arab))', 'uzbekki (arabialainen) (O\'zbek (arab))'],
  ]) {
    assert.equal(fi[keys.get(label)], expected, label);
  }
});

test('All locales translate homepage task examples and import instructions', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const locales = require('../i18n/locales.json');
  const keys = [
    'wekan-fi-you-can-make-many-boards-for-different',
    'wekan-fi-wekan-uses-lists-on-a-kanban-board',
    'wekan-fi-a-card-represents-a-task-on-a',
    'wekan-fi-one-of-the-biggest-advantages-of-wekan',
    'wekan-fi-wekan-allows-you-to-set-up-access',
    'wekan-fi-wekan-is-an-open-source-project-which',
    'wekan-fi-assessment-was-made-at-2023-11-currently',
    'wekan-fi-wekan-has-several-features-to-protect-your',
    'wekan-fi-at-2024-04-08-trello-will-limit',
    'wekan-fi-experience-efficient-task-management-with-wekan-the',
  ];
  const fragments = [
    /\b(?:Doing|To Do|Add a list|checklists|projects or tasks)\b/iu,
    /\b(?:privacy-focused|customizable|customized|customization|access controls|has several features|an open[ -]source project)\b/iu,
    /\b(?:xet7 recommends|free users|all Trello JSON and attachments)\b/iu,
  ];
  for (const locale of orderedCatalogs(locales)) {
    const catalog = require('../i18n/data/' + locale + '.i18n.json');
    for (const key of keys) {
      const text = catalog[key];
      assert.ok(text && text !== english[key], locale + ':' + key);
      for (const fragment of fragments) assert.doesNotMatch(text, fragment, locale + ':' + key);
      // Lowercase "done" means data in Haitian Creole.
      if (key === keys[0] || key === keys[1]) {
        assert.doesNotMatch(text, /\bDone\b/u, locale + ':' + key);
      }
    }
    const trello = catalog['wekan-fi-at-2024-04-08-trello-will-limit'];
    for (const term of ['Trello', 'JSON', 'xet7']) assert.ok(trello.includes(term), locale + ':' + term);
  }
});

test('All translated audit reports distinguish matches in one or several languages', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const locales = require('../i18n/locales.json');
  const notes = Object.keys(english).filter(key =>
    english[key].startsWith('Only letter case, spacing or punctuation') ||
    english[key].startsWith('董事会 means') ||
    english[key].startsWith('The same foreign Turkic-looking') ||
    english[key].startsWith('The calendar label contains Fars') ||
    english[key].startsWith('The phrase exactly matches the same key in ') ||
    english[key].startsWith('The full wording matches the same key') ||
    english[key].startsWith('The pulled wording contains') ||
    english[key].startsWith('This changed value belongs to the batch') ||
    english[key].startsWith('Persian vocabulary such as') ||
    english[key].startsWith('A legacy English calendar name remains') ||
    english[key].startsWith('This value matches another related-language locale'));
  assert.ok(notes.some(key => english[key].includes('Bosnian') && english[key].includes('Croatian')));
  for (const name of orderedCatalogs(locales)) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    const translations = new Set();
    for (const key of notes) {
      const value = catalog[key];
      assert.ok(value && value !== english[key] && !value.includes('#'), name + ' ' + key);
      assert.ok(!translations.has(value), name + ' indistinguishable language comparison ' + key);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name + ' ' + key);
      for (const example of ['امروز/نشده', '董事会', '看板', 'görünüşü', 'Fars']) {
        if (english[key].includes(example)) {
          assert.equal(value.split(example).length, english[key].split(example).length,
            name + ' lost or repeated ' + example + ' in ' + key);
        }
      }
      translations.add(value);
    }
  }
});

test('Award descriptions, links and donor credits keep the project and reviewer names', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const locales = require('../i18n/locales.json');
  const expected = {
    'wekan-fi-foss-awards-2022-winner-project-management-wekan': 'WeKan',
    'wekan-fi-ngi-ontochain-hackathon-2-2023-2nd-winner': '2023',
    'wekan-fi-ai-donated-by-all-code-and-prs': 'xet7',
    'wekan-fi-20i-foss-awards-winners-announced-press-release': '20i',
    'wekan-fi-interview-of-ngi-ontochain-hackathon-2-2023': '2023',
  };
  for (const name of orderedCatalogs(locales)) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const [key, term] of Object.entries(expected)) {
      assert.notEqual(catalog[key], english[key], name + ':' + key);
      assert.doesNotMatch(catalog[key],
        /\b(?:winner|2nd|Project Management|highly recommended|all code and|donated by|verified by|winners announced)\b/iu,
        name + ':' + key);
      assert.ok(catalog[key]?.includes(term), name + ':' + term);
    }
  }
});

test('sponsorship prices retain the currency, billing interval and distinct platinum placement', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  for (const name of ['en', ...orderedCatalogs(require('../i18n/locales.json'))]) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    const placements = [];
    const amounts = [400, 200, 100, 50];
    const monthly = amounts.map(amount => {
      const key = 'wekan-fi-sponsorship-' + amount;
      const label = catalog[key];
      if (name !== 'en') assert.notEqual(label, english[key], name);
      assert.deepEqual(label.match(/\d+/gu), [String(amount)], name);
      const [price, placement] = label.split(' · ');
      assert.ok(price.includes('€') && placement, name);
      placements.push(placement);
      return price.replace(String(amount), '');
    });
    assert.equal(new Set(monthly).size, 1, name);
    assert.notEqual(placements[0], placements[1], name);
    assert.equal(new Set(placements.slice(1)).size, 1, name);
  }
});

test('Import guides include the cross-board loss warning in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const warning = 'Links (parent cards, dependencies) between cards that end up on different boards are reported in the loss report rather than kept.';
  const passages = Object.entries(english).filter(([, text]) =>
    text.includes(warning) || text === "A swimlane has the project's title, or" ||
    text.startsWith('Parent cards and dependencies between cards that end up on different boards') ||
    (text.startsWith('Links between cards that end up on different boards') &&
      /Kanri|OPML|Markdown|Leo/u.test(text)));
  const [warningKey] = passages.find(([, text]) => text === warning);
  assert.ok(passages.length >= 17);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const [key, source] of passages) {
      const label = catalog[key];
      const id = name + ':' + key;
      assert.ok(label && label !== source, id);
      const product = source.match(/GitHub|GitLab|Forgejo|Gitea|Kanri|OPML|Markdown|Leo|ClickUp|TickTick|Linear/u)?.[0];
      if (product) assert.ok(label.includes(product), id + ' missing ' + product);
      if (source.includes('Swimlane column')) {
        assert.ok(label.includes('Swimlane'), id + ' missing literal column name');
      }
      if (source.startsWith(warning + ' For ')) {
        assert.ok(label.startsWith(catalog[warningKey]), id + ' missing loss warning');
        assert.ok(label.slice(catalog[warningKey].length).includes(product), id + ' missing example');
      }
      if (source.endsWith(warning) && key !== warningKey) {
        if (source !== '. ' + warning) {
          assert.notEqual(label, catalog[warningKey], id + ' missing context');
        }
        assert.ok(label.endsWith(catalog[warningKey]), id + ' missing loss warning');
      }
    }
  }
});

test('Import option notes retain source names and one-file instructions in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const notes = Object.entries(english).filter(([, text]) =>
    /^(?:\(one file is one project\))?, so for [\w ]+ (?:the|this) option makes no difference\.$/u.test(text) ||
    ['. The option makes no difference for it.', ', so it makes no difference here.',
      ', so the option makes no difference for this source.'].includes(text) ||
    (text.startsWith(': each swimlane') &&
      /always puts every card|the swimlanes are/u.test(text)));
  assert.ok(notes.length >= 17);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const [key, source] of notes) {
      const label = catalog[key];
      const id = name + ':' + key;
      assert.ok(label && label !== source, id);
      const product = source.match(/so for (.*?) (?:the|this) option|\. A (.*?) import always|\. For (\w+)/u)
        ?.slice(1).find(Boolean);
      if (product) assert.ok(label.includes(product), id + ' missing ' + product);
      if (source.startsWith('(one file')) assert.match(label, /^\([^)]+\).+/u, id);
    }
  }
});

test('One-board-per-project instructions preserve each import source in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const passages = Object.entries(english).filter(([, text]) =>
    text.startsWith(': each swimlane the import would create') &&
    /(?:board\.|swimlane\.|the swimlane|issue in one swimlane,)$/u.test(text));
  assert.ok(passages.length >= 19);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const [key, source] of passages) {
      const label = catalog[key];
      const id = name + ':' + key;
      assert.ok(label && label !== source, id);
      const product = source.match(/\. An? (.+?) import /u)?.[1];
      if (product) assert.ok(label.includes(product), id + ' missing ' + product);
    }
  }
});

test('Generalized importer guides preserve source names and code delimiters in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const passages = Object.entries(english).filter(([, text]) =>
    / (?:is|are) imported through (?:the|WeKan's) generalized importer(?: \($|, so (?:there is also a checkbox|the page also offers)$)|^\), so the page also has (?:a|the) checkbox$/u.test(text));
  assert.ok(passages.length >= 54);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const [key, source] of passages) {
      const label = catalog[key];
      const id = name + ':' + key;
      assert.ok(label && label !== source, id);
      assert.equal(label.startsWith(')'), source.startsWith(')'), id);
      assert.equal(label.endsWith('('), source.endsWith('('), id);
      const product = source.startsWith('The grains ')
        ? 'Sandstorm'
        : source.split(/ (?:is|are) imported through /u)[0].replace(/ (?:files|backups|outlines|exports)$/u, '');
      if (!source.startsWith(')') && product !== 'Mail') {
        assert.ok(label.includes(product), id + ' missing ' + product);
      }
    }
  }
});

test('Import and export guide titles retain product names and file formats in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const prefix = 'Import and export';
  const titles = Object.entries(english).filter(([, text]) =>
    text.startsWith(prefix + ' boards as ') ||
    [prefix, prefix + ' formats', prefix + ' many boards at once'].includes(text) ||
    /^Import and export (?:mail,|Azure DevOps|Rocket\.Chat|Sandstorm|Leo )/u.test(text));
  assert.ok(titles.length >= 34);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const [key, source] of titles) {
      const label = catalog[key];
      assert.ok(label && label !== source, name + ':' + key);
      const terms = source.slice(prefix.length).match(
        /iCalendar|[A-Z][\w.]*\b|todo\.txt|monday\.com|mbox|\.(?:nbx|eml|leo)\b/gu);
      for (const term of terms || []) {
        assert.ok(label.includes(term), name + ':' + key + ' missing ' + term);
      }
    }
  }
});

test('Webhook delivery limits keep the protocol, response class and numeric values', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const tokens = value => value.match(/2xx|POST|[()]|\d+/gu);
  const ids = ['f9fda8736763c4a8bfd7', '2150238657fedd8129ae', '0bc3f2dce0eb5903bb99', '2f63a1faa5c7d093883e',
    '79faad9425b2902f74ed', '01af9fa7431e621bd83e'];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    assert.match(catalog['wekan-fi-text-2f63a1faa5c7d093883e'], /WeKan/u, name);
    assert.match(catalog['wekan-fi-text-79faad9425b2902f74ed'], /\($/u, name);
    assert.match(catalog['wekan-fi-text-01af9fa7431e621bd83e'], /^\).*1\s*(?:MB|Mo|МБ)/u, name);
    for (const id of ids) {
      const key = 'wekan-fi-text-' + id;
      assert.ok(catalog[key] && catalog[key] !== english[key], name + ':' + key);
      assert.deepEqual(tokens(catalog[key]), tokens(english[key]), name + ':' + key);
    }
  }
});

test('Webhook guides retain protocol names and punctuation around source links', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const shared = ['05345fd7e756d40d72c6', '9fa73ac61f285ec873dd', '0732287d5e5034c39a88', '48343f2e53d1fd8b9635'];
  const storage = ['2a85b77cae64f0a66e62', '7d4ddd9daafbf6298f87'];
  const delivery = ['46a9c0e6a53923eb19fa', 'c79ecf52b131994a5434'];
  const ids = [...shared, ...storage, ...delivery];
  const tokens = value => (value.match(/WeKan|URL|JSON|POST|TLS|CA|[()]/gu) || []).sort();
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    assert.match(catalog['wekan-fi-text-' + delivery[0]], / \($/u, name);
    assert.match(catalog['wekan-fi-text-' + delivery[1]], /^\)/u, name);
    for (const id of ids) {
      const key = 'wekan-fi-text-' + id;
      assert.ok(catalog[key] && catalog[key] !== english[key], name + ':' + key);
      if (storage.includes(id)) assert.ok(catalog[key].endsWith(' ·'), name + ':' + key);
      assert.deepEqual(tokens(catalog[key]), tokens(english[key]), name + ':' + key);
    }
  }
});

test('audit language names keep native labels in every supported catalog', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const keys = new Map(Object.entries(english).map(([key, text]) => [text, key]));
  const labels = require('./audit-names.cjs');
  // These names have the same spelling in English and some of the target languages.
  const shared = new Set(['Esperanto', 'Thai', 'Odia (India)', 'Tok Pisin', 'Venda', 'Wolof',
    'Volapük', 'Inuktitut', 'Klingon', 'Romansh', 'Breton', 'Veps']);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const [prefix, native] of labels) {
      const suffix = native ? ' (' + native + ')' : '';
      const source = prefix + suffix;
      const key = keys.get(source);
      assert.ok(key?.startsWith('wekan-fi-text-'), source);
      const value = catalog[key];
      if (!value && region(name) === 'Europe' && shared.has(prefix)) continue;
      if (!value && ((name === 'wo' && prefix === 'Wolof') ||
          (name === 'tpi' && prefix === 'Tok Pisin') ||
          (name === 'vo' && ['Esperanto', 'Volapük'].includes(prefix)))) continue;
      assert.ok(value && value !== source && value.endsWith(suffix), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name + ' ' + source);
    }
  }
});

test('audit labels respect regional scripts and preserve the native name', () => {
  const key = 'wekan-fi-text-aaaed2ca31cc09825e70';
  for (const locale of ['zh-TW', 'zh-HK', 'zh-Hant']) {
    const labels = require('../i18n/data/' + locale + '.i18n.json');
    assert.match(labels[key], /^簡體.* \(简化字\)$/);
  }
});

test('Ten-string audit notes retain locale names, counts and review scope', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const page = '/docs/Features/Translations/Audit/';
  const notes = Object.values(english).filter(text => /^These ten (?:report )?strings remain English in /u.test(text));
  assert.ok(notes.length >= 17);
  const names = ['chr', 'iu', 'tig'].map(code => require('../i18n/locales.json')[code][2]);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const translate = translator({__docs: docs}, page);
    for (const note of notes) {
      const result = translate(note);
      assert.ok(result && result !== note, name + ' ' + note);
      const expected = note.replace('ten ', '10 ').replace('six locales', '6 locales').replace('seven locales', '7 locales');
      // Some languages put the language count before the change in totals.
      const totals = value => value.match(/\d{1,3},\d{3}/gu);
      const counts = value => value.replace(/\d{1,3},\d{3}/gu, '').match(/\d+/gu);
      assert.deepEqual(totals(result), totals(expected), name);
      assert.deepEqual(counts(auditNumericText(name, result)), counts(expected), name);
      for (const label of names) assert.equal(result.includes(label), note.includes('Cherokee'), name);
      assert.deepEqual(translationTokens(result), [], name);
      if (note.includes('report strings')) assert.notEqual(result, translate(note.replace('report ', '')), name);
    }
    const note = notes[0];
    assert.equal(translate(note.replace('148 pending', '149 pending')), undefined);
    assert.equal(translate(note.replace('70 languages', '71 languages')), undefined);
    assert.equal(translate(note + ' More text.'), undefined);
    assert.equal(translator({__docs: docs}, '/')(note), undefined);
    assert.equal(translator({__docs: docs, [note]: 'Exact'}, page)(note), 'Exact');
  }
});

test('Audit inventories preserve remaining values, locale files and pending Transifex keys', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const page = '/docs/Features/Translations/Audit/';
  const notes = Object.values(english).filter(text => text.startsWith('inventory counts '));
  assert.ok(notes.length >= 7);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const translate = translator({__docs: docs}, page);
    for (const note of notes) {
      const result = translate(note);
      assert.ok(result && result !== note, name + ' ' + note);
      const numbers = value => value.match(/\d{1,3},\d{3}|\d+/gu).sort();
      assert.deepEqual(numbers(auditNumericText(name, result)), numbers(note), name);
      assert.equal(result.split('Transifex').length, 2, name);
      assert.deepEqual(translationTokens(result), [], name);
      const changed = note.replace(/\d+,\d+/u, '12,345').replace(/across \d+/u, 'across 345');
      assert.equal(translate(changed), result.replace(/\d+,\d+/u, '12,345')
        .replace(note.match(/across (\d+)/u)[1], '345'), name);
    }
    const note = notes[0];
    assert.equal(translate(note.replace('non-English', 'English')), undefined);
    assert.equal(translate(note.replace('pending', 'completed')), undefined);
    assert.equal(translate(note + ' Extra text.'), undefined);
    assert.equal(translator({__docs: docs}, '/')(note), undefined);
    assert.equal(translator({__docs: docs, [note]: 'Exact'}, page)(note), 'Exact');
  }
});

test('Full inventory audit paragraphs preserve the test totals and source identifiers', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const keys = Object.keys(english).filter(k => english[k].endsWith('A fresh full per-locale'));
  assert.equal(keys.length, 7);
  const tokens = text => text.match(/WEBHOOKS_ATTRIBUTES|GET \/workflows|Wrike|HTML|ZIP|Blockly|\d+/gu).sort();
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const value = catalog[key];
      assert.ok(value && value !== english[key], name + ' ' + key);
      assert.deepEqual(tokens(value), tokens(english[key]), name + ' ' + key);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    }
    assert.equal(new Set(keys.map(k => catalog[k])).size, keys.length, name);
  }
});

test('Hiragana inventory audit text uses phonetic readings on both sides of --list', () => {
  const page = '/docs/Features/Translations/Audit/';
  const catalog = require('../i18n/data/ja-HI.i18n.json');
  const docs = require('../i18n/docs/ja-HI.json')[page];
  const paragraphs = Object.keys(english).filter(k => english[k].endsWith('A fresh full per-locale'));
  const summary = Object.keys(docs).find(k => k.startsWith('inventory counts __'));
  for (const text of [...paragraphs.map(k => catalog[k]), docs[summary]]) {
    assert.match(text, /\p{Script=Hiragana}/u);
    assert.doesNotMatch(text, /[\p{Script=Han}\p{Script=Katakana}]/u);
  }
});

test('Inventory audit translations distinguish Cyrillic alphabets and Baltic vocabulary', () => {
  const keys = Object.keys(english).filter(k => english[k].endsWith('A fresh full per-locale'));
  const alphabets = {
    bg: 'абвгдежзийклмнопрстуфхцчшщъьюяѝ',
    mk: 'абвгдѓежзѕијклљмнњопрстќуфхцчџшѐѝ',
    sr: 'абвгдђежзијклљмнњопрстћуфхцчџш',
    be: 'абвгдеёжзійклмнопрстуўфхцчшыьэюя',
  };
  for (const [locale, alphabet] of Object.entries(alphabets)) {
    const data = require('../i18n/data/' + locale + '.i18n.json');
    for (const key of keys) {
      const letters = data[key].toLowerCase().match(/\p{Script=Cyrillic}/gu);
      assert.ok(letters?.length, locale);
      for (const letter of new Set(letters)) assert.ok(alphabet.includes(letter), locale + ' ' + letter);
    }
  }
  const key = keys.find(k => english[k].includes('Latvian vocabulary'));
  assert.match(require('../i18n/data/lv.i18n.json')[key], /latviešu.*lietuviešu/u);
  assert.match(require('../i18n/data/lt.i18n.json')[key], /latviški.*lietuviškų/u);
});

test('Inventory paragraphs use Cantonese and Wu vocabulary and scripts', () => {
  const yue = require('../i18n/data/yue_CN.i18n.json');
  const wuu = require('../i18n/data/wuu-Hans.i18n.json');
  for (const [key, value] of Object.entries(english)) {
    if (!value.endsWith('A fresh full per-locale')) continue;
    assert.match(yue[key], /嘅.*翻譯/u);
    assert.match(wuu[key], /呒没.*翻译/u);
  }
  const audit = require('../i18n/docs/yue_CN.json')['/docs/Features/Translations/Audit/'];
  const summary = Object.keys(audit).find(k => k.startsWith('inventory counts __'));
  assert.match(audit[summary], /所有語言嘅翻譯同意思核對/u);
});

test('Inventory audit paragraphs use local vocabulary for translation and tests', () => {
  const keys = Object.keys(english).filter(k => english[k].endsWith('A fresh full per-locale'));
  const words = {
    bn: /অনুবাদ.*পরীক্ষা/u,
    as: /অনুবাদ.*পৰীক্ষা/u,
    mr: /भाषांतर.*चाचणी/u,
    ne: /अनुवाद.*परीक्षण/u,
    'gu-IN': /અનુવાદ.*પરીક્ષણ/u,
    pa: /ਅਨੁਵਾਦ.*ਟੈਸਟ/u,
    ta: /மொழிபெயர்ப்பு.*சோதனை/u,
    'te-IN': /అనువాదం.*పరీక్ష/u,
    kn: /ಅನುವಾದ.*ಪರೀಕ್ಷ/u,
    ml: /പരിഭാഷ.*പരിശോധന/u,
    si: /පරිවර්තන.*පරීක්ෂණ/u,
    or_IN: /ଅନୁବାଦ.*ପରୀକ୍ଷା/u,
    kk: /Аударма.*сынақ/u,
    ky: /Котормо.*сыноо/u,
    mn: /Орчуулга.*туршилт/u,
    tg: /озмоишҳои тарҷума/u,
    tt: /Тәрҗемә.*сынау/u,
    tk_TM: /Terjime.*synag/u,
    ur: /ترجمے.*آزمائش/u,
    ps: /ژباړې.*ازموینو/u,
    sd: /ترجمي.*آزمائشن/u,
    ckb: /تاقیکردنەوەی وەرگێڕان/u,
    ku: /ceribandinên wergerê/u,
    ary: /ديال اختبارات الترجمة/u,
    hy: /Թարգմանության.*թեստերի/u,
    ka: /თარგმანისა.*ტესტების/u,
    yi: /טעסט־סעריעס פֿאַר איבערזעצונג/u,
    ug: /تەرجىمە.*سىناق/u,
    'uz-AR': /ترجمه.*سیناو/u,
    ks: /ترجمہ تہٕ Blockly ہنزن آزمایشن/u,
    mi: /whakamātautau whakamāori/u,
    haw: /hoʻāʻo unuhi/u,
    sm: /suʻega o faʻaliliuga/u,
    to: /sivi liliu lea/u,
    fj: /veivakatovolei ni vakadewa/u,
    tpi: /tes bilong translesen na Blockly.*tokples/u,
    bi: /tes blong translesen mo Blockly.*lanwis/u,
    xh: /eemvavanyo zoguqulelo/u,
    nd: /emihlolo yokuhumutsha/u,
    ss: /etivivinyo tekuhumusha/u,
    st: /diteko tsa phetolelo/u,
    tn: /diteko tsa thanolo/u,
    nso: /diteko tša phetolelo/u,
    ts: /miringo ya vuhundzuluxeri/u,
    ve: /ndingo dza ṱhalutshedzelo/u,
    rw: /[Ii]mfunguzo.*amagerageza y’ubuhinduzi.*kubarura/u,
    rn: /[Ii]mfunguruzo.*ibigeragezo vy’ubuhinduzi.*guharura/u,
    lg: /ebigezo by’okuvvuunula/u,
    ny: /mayeso a kumasulira/u,
    sn: /emiedzo yeshanduro/u,
    mg: /vondron’andrana.*dikanteny/u,
    so: /tijaabooyinka tarjumaadda/u,
    ha: /gwaje-gwajen fassara/u,
    ig: /nnwale ntụgharị asụsụ/u,
    yo: /àyẹ̀wò ìtumọ̀/u,
    wo: /nattuy tekki/u,
    ak: /Nkyerɛase ne Blockly sɔhwɛ/u,
    ee: /Gɔmeɖeɖe kple Blockly ƒe dodokpɔ/u,
    bm: /Bayɛlɛmani ni Blockly kɔrɔbɔli/u,
    br: /amprouadennoù treiñ/u,
    gv: /prowalyn chyndaays/u,
    kw: /provow treylyans/u,
    se: /jorgalusa ja Blockly geahččalančoahki/u,
    csb: /testów dolmaczeniô/u,
    hsb: /testow přełožkow/u,
    szl: /testōw tōmaczynio/u,
    bho: /अनुवाद आ Blockly के सगरी 306 गो जाँच समूह/u,
    mai: /अनुवाद आ Blockly केर सभ 306 परीक्षण समूह/u,
    kok: /भाशांतर आनी Blockly हांचे सगळे 306 चांचणी संच/u,
    my: /ဘာသာပြန်ခြင်းနှင့် Blockly စမ်းသပ်မှုအစု/u,
    ba: /Тәржемә һәм Blockly өсөн 306 һынау тупланмаһы/u,
    bua: /Оршуулга болон Blockly шалгаха 306 суглуулбари/u,
    cv: /Куҫарупа Blockly тӗрӗслемелли 306 сынав пуххи/u,
    sah: /Тылбаас уонна Blockly 306 тургутуу хомуура/u,
    ay: /Jaqukipañatak ukat Blockly ukatak 306 yant’aw tamanaka/u,
    qu: /Tikraypaq hinaspa Blockly nisqapaq 306 prueba huñukuna/u,
    gn: /ñe’ẽasa ha Blockly jehecha aty/u,
    nah: /tlatlatlaliztli centecpantiliztli ica tlahtolcuepaliztli ihuan Blockly/u,
    rup: /grupe di probe ti traducari/u,
    've-PP': /kändmizen da Blockly kokehiden/u,
    ace: /keulompok uji teureujemahan/u,
    om: /Tuuta qormaataa hiikaa/u,
    ff: /Dente ƴeewndeeji firgol/u,
    am: /የትርጉምና የBlockly ሙከራ ስብስቦች/u,
    ti: /ጉጅለታት ፈተና ትርጉምን Blocklyን/u,
    tig: /ጅማዓት ኢምቲሓን ተርጀመት ወBlockly/u,
    wal: /Birshshethaanna Blockly paacotu/u,
    kl: /Nutserinermut Blockly-mullu misiliutit/u,
    tlh: /mughmeH mIw Blockly je waHmeH ghom/u,
    vo: /eksädas tradutama e Blockly/u,
    zgh: /ⵉⵔⵉⵎⵏ ⵏ ⵓⵙⵓⵖⵍ ⴷ Blockly/u,
    bo: /ཡིག་སྒྱུར་དང་ Blockly ཚོད་ལྟའི་ཚོགས/u,
    dz: /སྐད་སྒྱུར་དང་ Blockly བརྟག་ཞིབ་སྡེ་ཚན/u,
    chr: /ᎠᏁᎶᏗ ᎠᎴ Blockly ᏗᏓᎪᎵᏰᏗ/u,
    iu: /ᓄᒃᑎᕆᓂᕐᒧᑦ Blockly-ᒧᓪᓗ ᖃᐅᔨᓴᐅᑎᑦ/u,
  };
  for (const [locale, pattern] of Object.entries(words)) {
    const data = require('../i18n/data/' + locale + '.i18n.json');
    for (const key of keys) assert.match(data[key], pattern, locale + ' ' + key);
  }
});

test('Audit summaries preserve spacing after --list before words, Arabic commas and Ethiopic commas', () => {
  const {translator} = require('../js/translate-text.mjs');
  const page = '/docs/Features/Translations/Audit/';
  const prefixes = {ti: '፣ ', ary: '، ', ckb: '، ', ur: ' چلانے', ak: ' so no, ', bm: ' ye, ', ee: ' dzi la, '};
  for (const [locale, prefix] of Object.entries(prefixes)) {
    const docs = require('../i18n/docs/' + locale + '.json');
    const template = Object.keys(docs[page]).find(key => key.startsWith('inventory counts __'));
    const input = template.replace('__values__', '63,078').replace('__files__', '153');
    const result = translator({__docs: docs}, page)(' ' + input);
    assert.ok(result.startsWith(prefix), locale);
  }
});

test('Human translation priority notes preserve historical counts after inline code', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const keys = Object.keys(english).filter(k => english[k].startsWith('. Human-preference checks: 21 passed.'));
  assert.equal(keys.length, 9);
  const counts = text => text.match(/\d+(?:,\d{3})*/gu).sort();
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const value = catalog[key];
      assert.ok(value && value !== english[key], name + ' ' + key);
      assert.match(value, /^(?:\. |。)/u, name);
      assert.doesNotMatch(value, /Human-preference checks|Remaining inventory|English-placeholder|#/u, name);
      assert.deepEqual(counts(value), counts(english[key]), name + ' ' + key);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    }
    assert.equal(new Set(keys.map(k => catalog[k])).size, keys.length, name);
  }
});

test('OpenProject custom field sync instructions preserve types and limits', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const keys = ['wekan-fi-text-0a3b242ac8913c7dcc9a', 'wekan-fi-text-3d97198a2e58bc26e3b5'];
  const terms = text => text.replace(/65[ ,]536/gu, '65536')
    .match(/OpenProject|WeKan|String|Formattable|HTTPS?|UTF-16|null|65536/gu).sort();
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const value = catalog[key];
      assert.ok(value && value !== english[key], name + ' ' + key);
      assert.deepEqual(terms(value), terms(english[key]), name);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    }
  }
});

test('Arabic audit evidence keeps both Persian examples in every translation', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const key = 'wekan-fi-text-7b4a4afdd4b40ebb899a';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const value = require('../i18n/data/' + name + '.i18n.json')[key];
    assert.ok(value && value !== english[key], name);
    for (const word of ['امروز', 'نشده']) {
      assert.equal(value.split(word).length, 2, name + ' ' + word);
    }
    assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
  }
});

test('History recovery audit paragraphs retain test and backlog counts', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const keys = Object.keys(english).filter(k => english[k].startsWith('Extended the translation/token regression'));
  assert.equal(keys.length, 20);
  const counts = text => text.replace(/51 575/gu, '51,575').match(/\d+(?:,\d{3})*/gu).sort();
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const value = catalog[key];
      assert.ok(value && value !== english[key], name + ' ' + key);
      assert.match(value, /Playwright/u, name);
      assert.doesNotMatch(value, /Extended the translation|Browser cases|broader backlog|[@#%]/u, name);
      assert.deepEqual(counts(value), counts(english[key]), name + ' ' + key);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    }
    assert.equal(new Set(keys.map(k => catalog[k])).size, keys.length, name);
  }
});

test('Documentation index preserves Node and Playwright counts in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const key = 'wekan-fi-fixes-are-landed-with-regression-tests-207';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const value = require('../i18n/data/' + name + '.i18n.json')[key];
    assert.ok(value && value !== english[key], name);
    assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    assert.deepEqual(value.match(/[0-9]+/gu), ['207', '45'], name);
    assert.deepEqual(value.match(/Node|Playwright/gu), ['Node', 'Playwright'], name);
    assert.doesNotMatch(value, /Fixes are landed|test suites|browser specs/iu, name);
    if (['ay', 'qu', 'gn', 'nah', 'chr'].includes(name)) {
      assert.doesNotMatch(value, /pruebas?|especificación/iu, name);
    }
  }
});

test('Documentation index preserves the security test count and example names in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const key = 'wekan-fi-of-which-24-guard-security-behaviour-including';
  const names = ['ChecklistBleed', 'CloneBleed', 'DnsBleed', 'ProxyBleed'];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const value = require('../i18n/data/' + name + '.i18n.json')[key];
    assert.ok(value && value !== english[key], name);
    assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    assert.deepEqual(value.match(/[0-9]+/gu), ['24'], name);
    for (const id of names) assert.equal(value.split(id).length, 2, name + ' ' + id);
    assert.doesNotMatch(value, /guard security behavio[u]?r|including named ones|come back unnoticed|[@#%]/iu, name);
  }
});

test('Documentation index localizes the fixes table in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const keys = [
    'wekan-fi-a-bug-that-is-not-fixed-yet',
    'wekan-fi-security-fixes',
    'wekan-fi-to-know-a-fix-stays-fixed',
    'wekan-fi-to-report-a-bug',
    'wekan-fi-what-changed-in-a-release',
    'wekan-fi-where-fixes-are-recorded-and-what-happens',
    'wekan-fi-where-to-look',
    'wekan-fi-you-want',
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const value = catalog[key]?.trim();
      assert.ok(value && value.toLowerCase() !== english[key].toLowerCase(), name + ' ' + key);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name + ' ' + key);
    }
    assert.doesNotMatch(catalog['wekan-fi-to-know-a-fix-stays-fixed'], /fix stays fixed/iu, name);
  }
});

test('Documentation index distinguishes public issues from private vulnerability reports', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const parts = ['GitHub issues', '. For a vulnerability use', 'private disclosure', 'instead.'];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = {__docs: require('../i18n/docs/' + name + '.json')};
    const tr = translator(dictionary, '/docs/');
    for (const part of parts) {
      const value = tr(part);
      assert.ok(value && value.toLowerCase() !== part.toLowerCase(), name + ' ' + part);
      assert.doesNotMatch(value, /private disclosure|for a vulnerability use/iu, name);
    }
    assert.match(tr(parts[0]), /GitHub/u, name);
    const sentence = tr(parts[0]) + tr(parts[1] + ' ') + tr(parts[2]) + tr(' ' + parts[3]);
    assert.doesNotMatch(sentence, /\s，|、\s非公開|절차 를|နည်း ကို/u, name);
    if (name === 'es') assert.equal(sentence,
      'Incidencias en GitHub. Si se trata de una vulnerabilidad, comunícala en privado en lugar de abrir una incidencia pública.');
    if (name === 'ja') assert.equal(sentence,
      'GitHub での不具合報告。脆弱性を見つけた場合は、公開の課題を作成せず、非公開の報告手順に従ってください。');
    assert.equal(translator(dictionary, '/docs/API/Cards/')(parts[1]), undefined, name);
  }
  assert.equal(translator({'instead.': 'instead here'}, '/docs/API/Cards/')(' instead.'), ' instead here');
});

test('Documentation index preserves the changelog security heading in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const key = 'wekan-fi-for-named-vulnerabilities-and-the-critical-security';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const value = require('../i18n/data/' + name + '.i18n.json')[key];
    assert.ok(value && value !== english[key], name);
    assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    assert.equal(value.split('CRITICAL SECURITY').length, 2, name);
    assert.doesNotMatch(value, /for named vulnerabilities|at the top of a release|[@#%]/iu, name);
  }
});

test('Documentation index connects the changelog, feed and releases in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const lead = english['wekan-fi-every-release-lists-its-new-features-dependency'];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = {__docs: require('../i18n/docs/' + name + '.json')};
    const tr = translator(dictionary, '/docs/');
    for (const key of ['ChangeLog', lead, 'RSS feed', 'and at', 'Releases']) {
      const value = tr(key);
      assert.ok(value && value !== key, name + ' ' + key);
      assert.deepEqual(translationTokens(value), translationTokens(key), name);
    }
    assert.match(tr('RSS feed'), /RSS/u, name);
    assert.doesNotMatch(tr(lead), /every release lists|also as an/iu, name);
    assert.equal(translator(dictionary, '/docs/API/Cards/')(lead), undefined, name);
  }
});

test('Documentation index explains unresolved issues around the TODO.md link', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const key = 'wekan-fi-list-beside-the-changelog-every-issue-looked';
  const heading = 'wekan-fi-a-bug-that-is-not-fixed-yet';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const dictionary = {
      __docs: require('../i18n/docs/' + name + '.json'),
      [english[key]]: data[key],
      [english[heading]]: data[heading],
    };
    const tr = translator(dictionary, '/docs/');
    assert.notEqual(data[key], english[key], name);
    for (const part of ['The', english[heading], english[key]]) {
      const value = tr(part);
      assert.ok(value && value !== part, name + ' ' + part);
      assert.deepEqual(translationTokens(value), translationTokens(part), name);
    }
    const after = tr(' ' + english[key]);
    assert.doesNotMatch(after, /^ [。を을.]|every issue looked at/iu, name);
    if (name === 'ja') assert.match(after, /^を/u);
    if (name === 'ko') assert.match(after, /^을/u);
    if (name === 'zh') assert.match(after, /^。/u);
    assert.equal(translator(dictionary, '/docs/API/Cards/')('The'), undefined, name);
  }
});

test('Documentation index introduces WeKan and compares spreadsheets with kanban in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const intro = 'wekan-fi-text-63488b76887ff03bcdf3';
  const heading = 'wekan-fi-spreadsheet-vs-kanban';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const page = require('../i18n/docs/' + name + '.json')['/docs/'];
    for (const key of [intro, heading]) {
      const value = page[english[key]] ?? data[key];
      assert.ok(value && value !== english[key], name + ' ' + key);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
      if (key === intro) assert.match(value, /WeKan/u, name);
    }
  }
});

test('Board introduction uses local noun forms only inside the paragraph', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const text = id => english['wekan-fi-text-' + id];
  const parts = [
    text('730b10c7fcade97d8d4b') + ' ', 'Boards',
    text('2b54b4d603c8c1547a18') + ' ', 'Cards',
    ' ' + text('5eb7e7d55d35b6baf01b') + ' ', 'Columns',
    text('668d5bbecabe80dfe9e5') + ' ', 'Labels',
    ' ' + text('0e0302e1803edf151aa9'),
  ];
  const body = parts.join('');
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const tr = translator({__docs: docs}, '/docs/');
    let offset = 0;
    const translated = parts.map((part, i) => {
      offset += part.length;
      const key = part.trim();
      const page = tr(part, {textContent: parts[i + 1] || ''});
      assert.ok(page && page.trim() !== key, name + ' ' + key);
      assert.equal(tr(part, body, offset), page, name);
      assert.equal(page.trim(), docs['@board-intro']?.[key] ?? docs['/docs/'][key], name);
      assert.deepEqual(translationTokens(page), translationTokens(part), name);
      return page;
    }).join('');
    assert.doesNotMatch(translated, / {2}| [,.。，]/u, name);
    if (name === 'ja') assert.match(translated, /ボードを作成し、カードを複数の列/u);
    if (name === 'de') assert.match(translated, /zwischen mehreren Spalten verschieben/u);
    if (name === 'ko') assert.match(translated, /보드를 만들고 카드를/u);
    if (docs['@board-intro']) {
      const menu = {Boards: 'B', Cards: 'C', Labels: 'L'};
      const lookup = translator({...menu, __docs: docs}, '/docs/');
      for (const key of Object.keys(menu)) assert.equal(lookup(key), menu[key], name + key);
    }
  }
});

test('Documentation index explains the MIT license, self-hosting and backups in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const lead = english['wekan-fi-text-f78836f2212024f91d53'];
  const tail = english['wekan-fi-text-391454d70396e8ca0c05'];
  const heading = 'wekan-fi-what-is-special-about-wekan';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    assert.notEqual(data[heading], english[heading], name);
    const dictionary = {__docs: require('../i18n/docs/' + name + '.json')};
    const tr = translator(dictionary, '/docs/');
    for (const key of [lead, 'MIT License', tail]) {
      const value = tr(key);
      assert.ok(value && value !== key, name + ' ' + key);
      assert.deepEqual(translationTokens(value), translationTokens(key), name);
    }
    assert.match(tr('MIT License'), /MIT/u, name);
    const paragraph = tr(lead + ' ') + tr('MIT License') + tr(tail);
    // In Malagasy the product name comes after the license.
    assert.match(paragraph, /WeKan/u, name);
    assert.doesNotMatch(paragraph, / {2}| [,.،，]|third party services/iu, name);
    if (name === 'ja') assert.match(paragraph, /MITライセンスの下/u);
    if (name === 'ko') assert.match(paragraph, /MIT 라이선스로/u);
    if (name === 'az') assert.match(paragraph, /MIT lisenziyası ilə/u);
    assert.equal(translator(dictionary, '/docs/API/Cards/')(tail), undefined, name);
  }
});

test('Documentation support options keep issue reports and commercial services at the right URLs', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const options = [
    ['wekan-fi-text-e2c937b84cf4b7929869', 'https://github.com/wekan/wekan/issues'],
    ['wekan-fi-text-e697894c7d5e94fb3679', 'https://wekan.fi/commercial-support/'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const page = require('../i18n/docs/' + name + '.json')['/docs/'];
    for (const [key, url] of options) {
      const value = page[english[key]] ?? data[key];
      assert.ok(value && value !== english[key], name + ' ' + key);
      assert.deepEqual(value.match(/https?:\/\/\S+/gu), [url], name);
      assert.ok(value.slice(0, value.indexOf(url)).trim(), name);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    }
    assert.notEqual(data['wekan-fi-debugging'], 'Debugging', name);
    assert.notEqual(page.Support ?? data.support, 'Support', name);
  }
});

test('Documentation feature and roadmap links keep the right names and versions in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const references = [
    ['wekan-fi-text-d0c271246d0a2d3831d1'],
    ['wekan-fi-text-62e5c079f08273e04398', 'README'],
    ['wekan-fi-deep-dive-into-wekan'],
    ['wekan-fi-text-cffe0ab84ba3da93b4e9', 'Meteor 3.x', 'Node.js 26.x'],
    ['wekan-fi-text-39704f4ec4789a541a52'],
    ['wekan-fi-text-1416c1a7d3209adf7bae'],
    ['wekan-fi-text-610a2a314c7e64ff3752'],
    ['wekan-fi-text-6a24fef61846772d6a85', 'Multiverse'],
    ['wekan-fi-text-b9bff7b86126eeb2c4b3'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const page = require('../i18n/docs/' + name + '.json')['/docs/'];
    for (const [key, ...terms] of references) {
      const value = page[english[key]] ?? data[key];
      assert.ok(value && value !== english[key], name + ' ' + key);
      const names = value.match(/WeKan|README|Meteor 3\.x|Node\.js 26\.x|Multiverse/gu) || [];
      assert.deepEqual(names.sort(), ['WeKan', ...terms].sort(), name + ' ' + key);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    }
  }
});

test('Documentation links identify IRC, the survey and all three compared products', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const references = [
    ['wekan-fi-text-844ef4f3cad75108c2cb', /IRC/u],
    ['wekan-fi-text-aff15d707416f3430b98', /2020/u],
    ['wekan-fi-text-4edd7309763bc595fdaf', /WeKan/u],
    ['wekan-fi-faq'],
    ['wekan-fi-irc-faq', /IRC/u],
    ['wekan-fi-blog'],
    ['wekan-fi-wekan-vs-trello-vs-restyaboard', /WeKan/iu, /Trello/u, /Restyaboard/u],
    ['blockly-SHORTCUTS_GENERAL'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const page = require('../i18n/docs/' + name + '.json')['/docs/'];
    for (const [key, ...terms] of references) {
      const value = page[english[key]] ?? data[key];
      assert.ok(value && value !== english[key], name + ' ' + key);
      for (const term of terms) assert.match(value, term, name);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    }
  }
});

test('Documentation distinguishes fake companies from unrelated names in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const keys = [
    'wekan-fi-fake-not-wekan-kanban',
    'wekan-fi-text-4754cc3312b231b2a634',
    'wekan-fi-text-7cc8db90bb9438ece4f3',
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const page = require('../i18n/docs/' + name + '.json')['/docs/'];
    const values = keys.map(key => page[english[key]] ?? data[key]);
    assert.equal(new Set(values).size, keys.length, name);
    for (const [i, value] of values.entries()) {
      const source = english[keys[i]];
      assert.ok(value && value !== source, name + ' ' + source);
      assert.match(value, /WeKan/u, name);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
    if (['nah', 'qu', 'sq'].includes(name)) {
      assert.doesNotMatch(values[0], /^(Falso: No|False: Not) /u, name);
    }
  }
});

test('Security links on the documentation index are localized', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const keys = [
    'wekan-fi-text-e8a55427ccca5da86373',
    'wekan-fi-text-6f136e16b1146e6e52c6',
    'wekan-fi-password-hashing',
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const page = require('../i18n/docs/' + name + '.json')['/docs/'];
    const values = keys.map(key => page[english[key]] ?? data[key]);
    for (const [i, value] of values.entries()) {
      const source = english[keys[i]];
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
    assert.match(values[1], /WeKan/u, name);
    assert.doesNotMatch(values[2], /Password Hashing|Bẻ khóa mật khẩu|汉代 汉朝|Pagina dioecesis/iu, name);
  }
});

test('Compliance links retain the standards and join correctly on the docs index', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const title = english['wekan-fi-text-4b2a793cefb11cb1da29'];
  const parts = [title, ', with the ', 'official sources'];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const translate = translator({ __docs: docs }, '/docs/');
    const values = parts.map(part => translate(part));
    for (const [i, value] of values.entries()) {
      assert.ok(value && value.trim() !== parts[i].trim(), name + ' ' + parts[i]);
      assert.deepEqual(translationTokens(value), translationTokens(parts[i]), name);
    }
    for (const id of ['GDPR', 'NIS2', 'ISO 27001', 'HIPAA', 'CRA', 'WeKan']) {
      assert.equal(values[0].split(id).length, 2, name + ' ' + id);
    }
    const heading = docs['/docs/Compliance/']['Official sources'];
    assert.ok(heading && heading !== 'Official sources', name);
    assert.deepEqual(translationTokens(heading), [], name);
    if (/^(ja|zh|cmn|wuu|yue)/u.test(name)) assert.equal(values[1], values[1].trim(), name);
    if (name === 'fr') assert.equal(values[1], ' et ');
    if (name === 'lg') assert.equal(values[1], ' n’');
  }
});

test('Scaling links keep the software names and Kubernetes URLs in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const links = [
    ['wekan-fi-text-c040b21c3b1307521c79', /Cron/iu, /WeKan/u],
    ['wekan-fi-text-8ffc7cba735aa8067008', /Node\.js/u],
    ['wekan-fi-text-b6cc5d488308a7a36bba', /AWS/u],
    ['wekan-fi-scaling'],
    ['wekan-fi-text-efe8abfe09374a5aac54'],
    ['wekan-fi-text-58d350ed7c17fe53b505', /Helm/u],
    ['wekan-fi-text-ea1726516c92aa648a98'],
    ['wekan-fi-text-a2c7ef1986c9560d5201'],
    ['wekan-fi-text-f4b84feefef4b53c2421', /Meteor/u],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const page = require('../i18n/docs/' + name + '.json')['/docs/'];
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const [key, ...terms] of links) {
      const source = english[key];
      const value = page[source] ?? data[key];
      assert.ok(value && value !== source, name + ' ' + key);
      for (const term of terms) assert.match(value, term, name);
      if (key === 'wekan-fi-text-8ffc7cba735aa8067008' && name !== 'fi') assert.match(value, /RAM/u, name);
      assert.deepEqual(value.match(/https:\/\/\S+/gu), source.match(/https:\/\/\S+/gu), name);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('Migration links retain source names, formats and tool groups in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const links = [
    ['Migrating'],
    ['From Previous Export, paste big WeKan JSON', 'WeKan', 'JSON'],
    ['Progress: Import/Export/Sync'],
    ['From CSV/TSV', 'CSV', 'TSV'],
    ['From Excel (.xlsx)', 'Excel', '.xlsx'],
    ['From Trello', 'Trello'],
    ['From Jira'],
    ['From / To Kanboard', 'Kanboard'],
    ['From / To NextCloud Deck, OpenProject, GitHub, GitLab, Gitea, Forgejo', 'Nextcloud Deck', 'OpenProject', 'GitHub', 'GitLab', 'Gitea', 'Forgejo'],
    ['From Asana', 'Asana'],
    ['From Zenkit', 'Zenkit'],
    ['From old Wekan manually', 'WeKan'],
    ['From / To 78 other tools, under the same headings as the Import page', '78'],
    [': 37signals, Atlassian, Google, Microsoft, Sandstorm, Kanban and project tools, issue trackers, task apps, spreadsheets, outlines, mail, calendars, chats and notes', '37signals', 'Atlassian', 'Google', 'Microsoft', 'Sandstorm'],
    ['From / To Microsoft: Azure DevOps Boards, Lists, Project, Outlook, Teams, OneNote', 'Microsoft', 'Azure DevOps Boards', 'Lists', 'Project', 'Outlook', 'Teams', 'OneNote'],
    ['From / To a Sandstorm grain backup .zip, including an old Sandstorm WeKan grain', 'Sandstorm', 'WeKan', '.zip'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const data = require('../i18n/data/' + name + '.i18n.json');
    const fallback = {
      Migrating: data['wekan-fi-migrating'],
      'From Jira': data['wekan-fi-text-08b6cbd8018502a2f02f'],
    };
    for (const [source, ...terms] of links) {
      const value = docs['/docs/'][source] ?? docs['*'][source] ?? fallback[source];
      assert.ok(value && value !== source, name + ' ' + source);
      for (const term of terms) {
        assert.ok(value.toLowerCase().includes(term.toLowerCase()), name + ' ' + term);
      }
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('Backup and repair links preserve product names and identify the loading problem', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const links = [
    ['wekan-fi-text-65b842b92b5c1563dcd4', 'Rclone', 'S3', 'MinIO'],
    ['wekan-fi-text-d4bff72efaea566eb8af', 'Meteor', 'MongoDB'],
    ['wekan-fi-repair-mongodb', 'MongoDB'],
    ['wekan-fi-repair-docker', 'Docker'],
    ['wekan-fi-if-board-does-not-open-and-keeps'],
    ['wekan-fi-text-68c4fda3145298453f95'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const page = require('../i18n/docs/' + name + '.json')['/docs/'];
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const [key, ...terms] of links) {
      const source = english[key];
      const value = page[source] ?? data[key];
      assert.ok(value && value !== source, name + ' ' + source);
      for (const term of terms) assert.ok(value.includes(term), name + ' ' + term);
      if (key.startsWith('wekan-fi-repair-')) {
        assert.match(value.replace(terms[0], ''), /\p{L}/u, name);
        assert.doesNotMatch(value, /\bRepair\b|en línea/iu, name);
      }
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
    assert.equal(data['wekan-fi-text-68c4fda3145298453f95'],
      data['wekan-fi-if-board-does-not-open-and-keeps'], name);
  }
});

test('Theme and Markdown guides retain software names and the Mermaid removal version', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const labels = [
    ['wekan-fi-themes'],
    ['wekan-fi-dark-mode'],
    ['wekan-fi-converting-meteor-stylus-to-css', 'Meteor', 'Stylus', 'CSS'],
    ['wekan-fi-markdown-syntax', 'Markdown'],
    ['wekan-fi-text-0e445b07d0705f210e57', 'WeKan', 'Markdown'],
    ['wekan-fi-emoji'],
    ['wekan-fi-mermaid-diagram', 'Mermaid'],
    ['wekan-fi-text-d2d48abcf8d13604e4ad'],
    ['wekan-fi-numbered-text'],
    ['wekan-fi-text-05e98aa4be67a0ea6368', 'Mermaid'],
    ['wekan-fi-text-eb79b0f991b3b5ac3445', 'WeKan v6.76'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const page = require('../i18n/docs/' + name + '.json')['/docs/'];
    for (const [key, ...terms] of labels) {
      const source = english[key];
      const value = page[source] ?? data[key];
      assert.ok(value && value !== source, name + ' ' + source);
      for (const term of terms) assert.ok(value.includes(term), name + ' ' + term);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('Authentication links and headings retain provider and protocol names', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const labels = [
    ['wekan-fi-login-auth'],
    ['wekan-fi-text-a356ff7addecd2907315'],
    ['wekan-fi-ldap-ad-simple-auth', 'LDAP', 'AD'],
    ['wekan-fi-google-login', 'Google'],
    ['wekan-fi-oauth-providers', 'OAuth'],
    ['wekan-fi-passwordless'],
    ['wekan-fi-text-d0f99000f1483cd9cbf5'],
    ['wekan-fi-text-9cfef4881ff0990c200a', 'Oracle OIM', 'OAuth2'],
    ['wekan-fi-text-d61e01352b6b327f7fbe', 'ADFS 4.0', 'OAuth2', 'OpenID'],
    ['wekan-fi-text-670ddaa29632bb2ea061', 'Azure AD B2C', 'OAuth2'],
    ['wekan-fi-text-bc4eee7d28b4ed5116a6'],
    ['wekan-fi-text-10caa8473988d17359a4', 'ADFS 4.0', 'OAuth 2', 'OpenID'],
    ['wekan-fi-text-387388710cf13196fa80', 'Google', 'GitHub', 'Facebook', 'Twitter', 'Meteor', 'Weibo', 'Meetup'],
    ['wekan-fi-text-9bd0061470bdcebc4c91', 'Google', 'OAuth2/OIDC'],
    ['wekan-fi-text-51e83a6efaf57f2dae8e', 'OIDC/OAUTH2'],
    ['wekan-fi-text-9bb00a3744e53dee3d39'],
    ['wekan-fi-text-1dbcee6824432178cc78', 'Google'],
    ['wekan-fi-text-4a06b34afc9a0d0f2b88'],
    ['wekan-fi-text-7b7686b3a60b1104b5e8', 'OAuth2'],
    ['wekan-fi-text-e07eadf1718f9ccfec40', 'Azure AD B2C', 'OAuth2'],
    ['wekan-fi-text-e84bf967e2e825a8d4b9'],
    ['wekan-fi-text-fec0212c68826b1f3a50'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const page = require('../i18n/docs/' + name + '.json')['/docs/'];
    for (const [key, ...terms] of labels) {
      const source = english[key];
      const value = page[source] ?? data[key];
      assert.ok(value && value !== source, name + ' ' + source);
      for (const term of terms) assert.ok(value.includes(term), name + ' ' + term);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('Account guides and administration paths preserve labels and menu depth', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const labels = [
    ['wekan-fi-disable-password-login'],
    ['forgot-password'],
    ['wekan-fi-adding-users'],
    ['wekan-fi-text-059b6e98308bef90f27b'],
    ['wekan-fi-text-6f8c621c4b1c153bf31e'],
    ['wekan-fi-text-a6496031f038a8158d29'],
    ['wekan-fi-text-a6dfe059c61dc6dabcd4'],
    ['wekan-fi-text-3aba7b1ee3000fd89fa4'],
    ['wekan-fi-text-4cd030d9892f4c27d271'],
    ['wekan-fi-text-00eab15c34bed0643a29', 'WeKan'],
    ['wekan-fi-text-f83e629df734f37201fe'],
    ['wekan-fi-text-a8da0449c775fec4ce4b'],
    ['wekan-fi-text-5ea3bbbe79d0694a2fe5'],
    ['wekan-fi-text-affa7aa76b92463899b7'],
  ];
  const menuLabels = new Set(Object.entries(english)
    .filter(([key]) => !key.startsWith('wekan-fi-text-'))
    .map(([, label]) => label.toLowerCase()));
  const paths = Object.entries(english).filter(([key, source]) =>
    key.startsWith('wekan-fi-text-') &&
    /^(Admin Panel|Login Page|People|Problems|Settings|Attachments) \/ /.test(source) &&
    source.split(' / ').every(part =>
      menuLabels.has(part.toLowerCase())),
  );
  assert.ok(paths.length >= 164);
  const names = ['WebDAV', 'Nextcloud', 'S3/MinIO', 'SAML', 'OAuth2', 'SQRL', 'LDAP', 'CAS', 'PWA'];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const page = require('../i18n/docs/' + name + '.json')['/docs/'];
    for (const [key, source] of paths) {
      const value = data[key];
      assert.ok(value && value !== source, name + ' ' + source);
      for (const term of names) {
        if (source.includes(term)) assert.ok(value.includes(term), name + ' ' + source);
      }
      assert.equal(value.split(' / ').length, source.split(' / ').length, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
    for (const [key, ...terms] of labels) {
      const source = english[key];
      const value = page[source] ?? data[key];
      assert.ok(value && value !== source, name + ' ' + source);
      for (const term of terms) assert.ok(value.includes(term), name + ' ' + term);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('Monitoring and integration headings retain tool names', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const labels = [
    ['wekan-fi-metrics-logs-stats'],
    ['wekan-fi-metrics'],
    ['continuous-backup-logs'],
    ['wekan-fi-stats'],
    ['cleanup'],
    ['wekan-fi-integrations'],
    ['wekan-fi-text-2d0fcb7cf2e6324a186b'],
    ['wekan-fi-text-9cf55750a6bc9209c4b5', 'n8n', 'WeKan'],
    ['wekan-fi-text-05be9e156194554693d3', 'Prometheus'],
    ['wekan-fi-text-2e3ea1116905aeeb6b31', 'Docker'],
    ['wekan-fi-text-5428d7fe5929f8027064'],
    ['wekan-fi-text-71709041886f6ddba764'],
    ['wekan-fi-text-7414549f26199c9d8f1b', 'Nextcloud'],
    ['wekan-fi-text-79ba824660efa628dc3b', '#1476'],
    ['wekan-fi-text-7ffe99b1f65d1b85016f'],
    ['wekan-fi-text-8334ed8e9d3ab6404e70', 'localStorage'],
    ['wekan-fi-text-a843996bcca352dc4cee'],
    ['wekan-fi-text-dc890375b8a5f32386df'],
    ['wekan-fi-text-f34186f67a38a5980dc0'],
    ['wekan-fi-text-0fcabfe6e097cd4064a0'],
    ['wekan-fi-text-52b1dc4ff4b743b18bab'],
    ['wekan-fi-text-25b84e4501eb4878434b'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const [key, ...terms] of labels) {
      const value = data[key];
      assert.ok(value && value !== english[key], name + ' ' + english[key]);
      for (const term of terms) assert.ok(value.includes(term), name + ' ' + term);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    }
  }
});

test('time guides name both timers and list localized board reports in order', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const reports = [
    'board-view-dashboard',
    'board-view-burndown',
    'board-view-burnup',
    'board-view-cumulative-flow',
    'wekan-fi-control-chart',
    'board-view-cycle-time',
    'board-view-flow-efficiency',
    'board-view-lead-time',
    'board-view-throughput-histogram',
    'board-view-wip-run',
    'board-view-pulse',
  ];
  const labels = [
    'wekan-fi-time-tracking',
    'wekan-fi-text-d2e9caa9cf71384e9e4b',
    'wekan-fi-text-fa0e9778723364104032',
    'wekan-fi-day-of-week-start',
    'wekan-fi-text-0d3aa494cb4e6f327f1d',
    'wekan-fi-text-06fde0489615a56099a1',
    'wekan-fi-text-c2d8a6711dcc1b677011',
    'wekan-fi-calendar-systems',
    'wekan-fi-board-report-charts',
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of labels) {
      assert.ok(data[key] && data[key] !== english[key], name + ' ' + english[key]);
      assert.deepEqual(translationTokens(data[key]), translationTokens(english[key]), name);
    }
    const timers = data['wekan-fi-text-d2e9caa9cf71384e9e4b'];
    assert.ok(timers.includes('Flowtime') && timers.includes('Pomodoro'), name);
    const index = data['wekan-fi-text-06fde0489615a56099a1'];
    // Finnish combines the two progress charts in one phrase in the guide.
    if (name === 'fi') {
      assert.equal(index, require('../i18n/docs/fi.json')['/docs/'][english['wekan-fi-text-06fde0489615a56099a1']]);
      continue;
    }
    let start = 0;
    for (const key of reports) {
      const term = data[key].trim().replace(' -Diagramm', '-Diagramm');
      const pos = index.indexOf(term, start);
      assert.ok(pos >= start, name + ' ' + key);
      start = pos + term.length;
    }
  }
});

test('feature index and linked guides preserve names and notification levels', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const keys = [
    'wekan-fi-text-aa1c838b37cc6ef98998',
    'wekan-fi-text-f28e6e74456bf8fb1a1c',
    'wekan-fi-text-5f278db3429d0014fd25',
    'wekan-fi-text-859f1d9867faea8a02c0',
    'wekan-fi-text-d98dda9319095834371c',
    'wekan-fi-text-38a14d3160c084c073b1',
    'wekan-fi-text-44181c8f1b2b50d9cbe0',
    'wekan-fi-multiline',
    'wekan-fi-linked-cards',
    'wekan-fi-drag-drop',
    'wekan-fi-text-796df83b20c8fa3c403c',
    'wekan-fi-text-65767f63d6b3deadb7dc',
    'wekan-fi-burndown-and-velocity-chart',
    'wekan-fi-wait-spinners',
    'wekan-fi-translations',
    'wekan-fi-customize-translations',
    'wekan-fi-text-e967bb5c51a295a4aecc',
    'wekan-fi-text-c852fc62f2acccf38128',
    'wekan-fi-text-6815296710d12359b5a5',
    'wekan-fi-text-a17884e418ab3cd9bfb8',
    'wekan-fi-text-099fdcad35477f91aba5',
    'wekan-fi-text-6b219b382397a8a668a9',
    'wekan-fi-text-7ad746cf2f0dc01e9dcd',
    'wekan-fi-text-b8b970391a42bcadea44',
    'wekan-fi-ram-usage',
    'wekan-fi-text-2e095ef3989d5282c2bf',
    'wekan-fi-text-54559c7bf89827a6134c',
    'wekan-fi-text-34d9fb8f0bb23d4a1c03',
    'wekan-fi-text-e8a90baf44b3f254a2a9',
    'wekan-fi-text-4b5167261e1a1c52cf07',
    'wekan-fi-text-e58b6203c115df7b7baa',
    'wekan-fi-text-80fefe913ae81aa5c8cf',
    'wekan-fi-text-49691352acee2de36404',
    'wekan-fi-text-843862b55d66d5970b70',
    'wekan-fi-text-daebe69649f41b9b0e2f',
    'wekan-fi-text-704873136fbb0f9d315a',
    'wekan-fi-text-7c9c9e2c2e5517abd3e2',
    'wekan-fi-text-b03b94ccfd30c139841b',
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      if (source.includes('Scrum')) {
        assert.ok(value.includes('Scrum') || value.includes(data['board-view-group-scrum']), name);
      }
      for (const term of ['WeKan', 'IFTTT', 'Python', 'RTL']) {
        if (source.includes(term)) assert.ok(value.includes(term), name + ' ' + source);
      }
      if (source.startsWith('Notification Settings (')) {
        assert.equal(value.split('→').length, 3, name + ' ' + source);
      }
    }
  }
});

test('email, web server and API guides retain technical names and URLs', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const labels = [
    ['wekan-fi-required-settings'],
    ['wekan-fi-requirements'],
    ['wekan-fi-text-2443606505c2f033d2b4', 'hosts'],
    ['wekan-fi-text-66b73232e555f8388d15', 'ROOT_URL'],
    ['wekan-fi-webservers'],
    ['wekan-fi-local-self-signed-tls', 'TLS'],
    ['wekan-fi-let-s-encrypt-and-google-auth', 'Google'],
    ['wekan-fi-text-47f3d86c5db3ff08c195', 'Node.js', 'TLS'],
    ['wekan-fi-text-0fd12908b99aa6a32a63', 'Traefik', 'SSL'],
    ['wekan-fi-troubleshooting-mail'],
    ['wekan-fi-traefik-and-self-signed-ssl-certs', 'Traefik', 'SSL'],
    ['wekan-fi-text-72b37821c53dd6c7cc0e'],
    ['wekan-fi-text-1ee3d909411939416e40'],
    ['wekan-fi-rest-api-docs'],
    ['wekan-fi-text-35c69da7267a0f2b1778'],
    ['wekan-fi-text-3e961f071b60ec71ce73'],
    ['wekan-fi-text-ac409a83282b36211222', 'Python'],
    ['wekan-fi-text-f1aa1999efccf04c8a38'],
    ['wekan-fi-lets-encrypt-and-google-auth', 'Google'],
    ['wekan-fi-text-70adf5a14899b19d3247', 'https://wekan.fi/docs/'],
    ['wekan-fi-text-9cce02c1a351253890fc', 'https://wekan.fi/install/'],
    ['wekan-fi-text-f168e8b2703c4460c957', 'PHP', 'WeKan', 'Python', 'https://github.com/wekan/webhook/blob/main/public/index.php#L46'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const [key, ...terms] of labels) {
      const source = english[key];
      const value = data[key];
      assert.ok(value, name + ' ' + source);
      if (source !== 'Webservers' || !['nl', 'nl-NL', 'vl-SS'].includes(name)) {
        assert.notEqual(value, source, name + ' ' + source);
      }
      if (source.includes('Encrypt')) assert.match(value, /Let['’]s Encrypt/u, name);
      for (const term of terms) assert.ok(value.includes(term), name + ' ' + term);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('webhook delivery and developer guides preserve status codes and service names', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const labels = [
    ['wekan-fi-text-700ce4ae61a3fa777fc8', 'HTTP 200 OK', 'WeKan'],
    ['wekan-fi-text-8ab50d1ee6927fc987a2'],
    ['wekan-fi-text-66f13b8758a85f9edba2'],
    ['wekan-fi-receiving-webhooks'],
    ['wekan-fi-text-1ace092a1fca7d0e9625', 'Java'],
    ['wekan-fi-text-0a3e27c1b577da1a79a3', 'Discord', 'Slack', 'Rocket', 'Riot'],
    ['wekan-fi-text-92670dab013524035de7', 'Node-RED'],
    ['wekan-fi-text-410fc8b71886054686ea', 'PowerShell'],
    ['wekan-fi-text-df15cfbd0cf0a28908ea', "Let's Encrypt"],
    ['wekan-fi-text-dcd94c9d3886cce005b9'],
    ['wekan-fi-text-a1f83440ca0c2b62d53e', 'Kadira'],
    ['wekan-fi-text-eaeca85628ee89fcfcbb', 'Sandstorm'],
    ['wekan-fi-text-6939085d0e4bf1ea3d8b'],
    ['wekan-fi-text-9172be8121a1d75c5bfe', 'Snap'],
    ['wekan-fi-adding-new-snap-settings-to-code', 'Snap'],
    ['wekan-fi-text-599666c9fd6fe8fd3803', 'Snap'],
    ['wekan-fi-text-abb7367c8bf7219a1c73', 'Java', 'WeKan'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    assert.doesNotMatch(data['wekan-fi-per-board-outgoing-webhooks'], /per-board/i, name);
    for (const [key, ...terms] of labels) {
      const source = english[key];
      const value = data[key];
      assert.ok(value, name + ' ' + source);
      assert.notEqual(value, source, name + ' ' + source);
      for (const term of terms) assert.ok(value.includes(term), name + ' ' + term);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('directory guide and issue links cover every locale and retain key sequences', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const labels = [
    ['wekan-fi-directory-structure'],
    ['wekan-fi-text-f665b27ce34765f5f397'],
    ['wekan-fi-text-49e48fafe4019ce21e80'],
    ['wekan-fi-text-64ec5fe963fbc00621b4', 'Sandstorm'],
    ['wekan-fi-text-c865ebb3052c863b4aea'],
    ['wekan-fi-text-9afd1b0eafdf8ceb90ae'],
    ['wekan-fi-text-ff7c5467ce496637e5ba'],
    ['wekan-fi-text-caf3f69b1dd1e9a90314'],
    ['wekan-fi-text-82f4e719a19ce7e57373'],
    ['wekan-fi-text-7ef1d96bba986e615eaa'],
    ['wekan-fi-text-567c24c1f14445d2a5b0'],
    ['wekan-fi-text-f2d61e28031968587037', 'Ctrl+Z'],
    ['wekan-fi-text-13872ce9d697b032a5fa', 'LDAP'],
    ['wekan-fi-text-1664ccbfcc0efe1505b9', 'xet7', 'WeKan'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    if (name === 'mn') assert.match(data['wekan-fi-directory-structure'], /Хавтас/);
    if (name === 'ha') assert.match(data['wekan-fi-directory-structure'], /fayiloli/);
    for (const [key, ...terms] of labels) {
      const source = english[key];
      const value = data[key];
      assert.ok(value, name + ' ' + source);
      assert.notEqual(value, source, name + ' ' + source);
      for (const term of terms) assert.ok(value.includes(term), name + ' ' + term);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('folder guides translate both sides of inline paths and related page links', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const keys = [
    'wekan-fi-text-fea0bf021ad297053dcb',
    'wekan-fi-text-6b210d7c791b25a1f841',
    'wekan-fi-text-d235f6a409492120a043',
    'wekan-fi-text-e0b0e9c3924dbd96fadf',
    'wekan-fi-text-82bccaa4898dca89eb07',
    'wekan-fi-text-666cc0d398f5f62c072c',
    'wekan-fi-text-2fa97693b70fa87b95b2',
    'wekan-fi-text-734d9c6ef050403d0018',
    'wekan-fi-text-74ba97f812e4521faceb',
    'wekan-fi-text-757d56330c297e773413',
    'wekan-fi-text-8eb0210e80e919652c86',
    'wekan-fi-text-a2324f39abbde253a84f',
    'wekan-fi-text-a3aae40a974e7f328033',
    'wekan-fi-text-d08f4d5f1a0bd65ec72e',
    'wekan-fi-text-e330f955c917b629b537',
    'wekan-fi-text-fe979124e3f6a63d2f97',
    'wekan-fi-text-0d31a97a4d873b939e7e',
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const value = data[key];
      assert.ok(value?.trim(), name + ' ' + english[key]);
      assert.notEqual(value, english[key], name + ' ' + key);
      assert.doesNotMatch(value, /#|docs\/Features\//u, name);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    }
  }
});

test('import limits distinguish a failed import from a partial import in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const limits = Object.keys(english).filter(key =>
    /(?:More stops the import with an error|Anything past it is left out)\. \($/u.test(english[key]) ||
    /^The unpacked .* MB\. \($/u.test(english[key]) ||
    /^At most [\d,]+ (?:API requests|messages|comments|tasks|lists)\. \($/u.test(english[key]) ||
    /^One (?:Notion database CSV|Notion page|attachment of a \.msg file): at most \d+ MB\. \($/u.test(english[key])
  );
  assert.ok(limits.length >= 70);
  const amounts = value => value.replace(/(\d)[.,\s](?=\d{3}\b)/gu, '$1').match(/\d+/gu).sort();
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of limits) {
      const value = data[key];
      assert.ok(value?.endsWith('('), name + ' ' + english[key]);
      assert.notEqual(value, english[key], name + ' ' + key);
      assert.deepEqual(amounts(value), amounts(english[key]), name + ' ' + key);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    }
    // Both guides allow 50,000 items, but only one rejects larger inputs.
    assert.notEqual(data['wekan-fi-text-e8ecd15ba89f6fa14a1f'], data['wekan-fi-text-f390bde55b01621d6370'], name);
  }
});

test('file selection and clipboard steps retain import formats in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const steps = Object.keys(english).filter(key =>
    /^,? ?choose several (?:.* )?files, or one$/iu.test(english[key]) ||
    /^Paste the (?:JSON|text) into the (?:text )?box and click$/u.test(english[key]) ||
    ['Open the CSV file in a text editor and copy all of it.',
      'Paste the JSON into the text box. Tick the parts to import.',
      'Tick the parts to import ('].includes(english[key])
  );
  assert.ok(steps.length >= 20);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of steps) {
      const value = data[key];
      const source = english[key];
      assert.ok(value?.trim(), name + ' ' + source);
      assert.notEqual(value, source, name + ' ' + source);
      assert.doesNotMatch(value, /#|\.zip/iu, name + ' ' + source);
      for (const token of source.match(/CSV|TSV|JSON|XML|RSS|Asana|Jira|Redmine|OpenProject|Trello|Kanboard|Zenkit|Quire/gu) || []) {
        assert.ok(value.includes(token), name + ' ' + token);
      }
      if (source.endsWith('(')) assert.ok(value.endsWith('('), name);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('API import limits preserve the numbers and both source links in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const request = 'wekan-fi-text-9af4c9428edf1b86e728';
  const field = 'wekan-fi-text-37a1d15d1d169171783c';
  const digits = text => text.replace(/(\d)[.,\s](?=\d{3}\b)/gu, '$1').match(/\d+/gu).sort();
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of [request, field]) {
      const value = data[key];
      assert.notEqual(value, english[key], name);
      assert.ok(value?.endsWith('('), name + ' ' + value);
      assert.deepEqual(digits(value), digits(english[key]), name);
      assert.deepEqual(translationTokens(value), translationTokens(english[key]), name);
    }
    assert.ok(data[field].startsWith(')'), name);
  }
});

test('import guide coverage, implementation and test labels are localized in every region', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    'What the current code does (', 'Unit tests:', 'Required import coverage:',
    'The Playwright case is in', 'The HTTP routes:', 'What the import covers:',
    'The Playwright cases are in', 'What the import must cover:',
    'format coverage table', 'creates the board.',
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      for (const token of source.match(/Playwright|HTTP|\(/gu) || []) {
        assert.ok(value.includes(token), name + ' ' + token);
      }
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('API import instructions keep the service names and connection requirements', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const keys = Object.keys(english).filter(key => [
    'f5d345c544b551fcee28', '0785b232d028fc8946bd', '7c6294fee21ca04cb1d0',
    '24cfe1b696a67974134a', 'f4393359590cf809865f', '139e57813305499bd646',
    '3500b23c3ba8bdddbc6f', 'e2768a24c75f0951ceff', '40450aec5c8b28065a28',
    '86cc7328326838502dd7', '6b5d7f4c54fbbb87d49a',
  ].includes(key.slice('wekan-fi-text-'.length)));
  assert.equal(keys.length, 11);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.doesNotMatch(value, /CloudFlare|undefined/iu, name);
      for (const token of source.match(/URL|API|REST|Redmine|Taiga|Nextcloud|Boards|Plane|Planka|Microsoft To Do|KanbanFlow|Basecamp|Google Tasks|Google Keep/gu) || []) {
        assert.ok(value.includes(token), name + ' ' + token);
      }
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('archive request translations apply only beside the corresponding code samples', async () => {
  const { translator } = await import('../js/translate-text.mjs');
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const zip = '{ "zipBase64": "..." }';
  const binary = '{ "binaryBase64": "..." }';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const discord = translator({ __docs: docs }, base + 'Discord/');
    const teams = translator({ __docs: docs }, base + 'Microsoft-Teams/');
    for (const [translate, scope, source, match, other] of [
      [discord, '@zip-request', 'as', zip, binary],
      [discord, '@zip-request', "with the file's text, or a", '.zip', '.msg'],
      [teams, '@microsoft-request', 'with the JSON,', binary, zip],
      [teams, '@microsoft-request', 'for a', '.tar', '.txt'],
    ]) {
      const expected = docs[scope][source];
      assert.ok(expected && expected !== source, name + ' ' + source);
      assert.equal(translate(source, { textContent: match }), expected, name);
      assert.equal(translate(source, { textContent: other }), undefined, name);
    }
    assert.equal(discord('for a', { textContent: '.tar' }), undefined, name);
  }
});

test('fetched JSON instructions stay within their three import guides', async () => {
  const { translator } = await import('../js/translate-text.mjs');
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const docs = require('../i18n/docs/' + name + '.json');
    const dictionary = { __docs: docs };
    const labels = docs['@fetched-json'];
    for (const [guide, key] of [
      ['Google-Keep', 'wekan-fi-text-92facfb8bf38d721d900'],
      ['Google-Tasks', 'wekan-fi-text-f69aa866836442010528'],
      ['Microsoft-To-Do', 'wekan-fi-text-305c6832664dada3728e'],
    ]) {
      const t = translator(dictionary, base + guide + '/');
      for (const source of ['The HTTP route is', 'with the fetched JSON (', ') as', english[key]]) {
        const value = t(source);
        assert.ok(value && value !== source, name + ' ' + source);
        assert.equal(value, labels[source], name);
      }
    }
    assert.equal(translator(dictionary, base + 'Microsoft-Teams/')(') as'), undefined, name);
    assert.equal(translator(dictionary, '/docs/API/')('with the fetched JSON ('), undefined, name);
  }
});

test('repository sync keeps distinct mapping requirements and export terminology', async () => {
  const { translator } = await import('../js/translate-text.mjs');
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const heading = english['wekan-fi-text-c6fab14b72d21a19be1d'];
  const bulk = english['wekan-fi-text-88e43c123d2ede4ef1f3'];
  const gitlab = english['wekan-fi-text-0fe7509419b2b142bf91'];
  const gitea = english['wekan-fi-text-4fa3c5c057132c7afa1b'];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = { __docs: require('../i18n/docs/' + name + '.json') };
    const sync = dictionary.__docs['@repository-sync'];
    assert.notEqual(sync[gitlab], sync[gitea], name);
    for (const term of ['JSON', 'ZIP', 'Git', 'Docker']) {
      assert.ok(sync[bulk].includes(term), name + ' ' + term);
    }
    for (const service of ['Forgejo', 'Gitea', 'GitLab']) {
      const t = translator(dictionary, base + service + '/');
      const details = service === 'GitLab' ? gitlab : gitea;
      for (const phrase of [heading, details, bulk, 'test coverage', 'Use', 'with the server URL, an access token and']) {
        assert.ok(sync[phrase] && sync[phrase] !== phrase, name + ' ' + phrase);
        assert.equal(t(phrase), sync[phrase], name + ' ' + service);
      }
    }
    assert.equal(translator(dictionary, base + 'GitHub/')(heading), undefined, name);
  }
});

test('project labels and swimlane import instructions preserve service names in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    'projects', 'folders and projects', 'Projects and tasks', 'Folders', 'Folders:',
    'List projects', 'Related projects:', 'Top Level Projects', 'Tasks',
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const services = /Wrike|Plane\b|Businessmap|Taiga|monday\.com|Vikunja|Teamwork\.com|Org mode/u;
  const instructions = Object.keys(english).filter(key =>
    services.test(english[key]) && (/^\. .*?each swimlane the import would create/iu.test(english[key]) ||
      english[key].includes('The Org mode import makes no links')));
  assert.equal(instructions.length, 8);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of [...keys, ...instructions]) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      for (const token of source.match(services) || []) {
        assert.ok(value.includes(token), name + ' ' + token);
      }
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('Import guides in every locale distinguish optional reports and Google Takeout omissions', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    'If anything could not be brought over, the import page shows it under',
    'before it opens the board. The same report is kept in',
    'Read the loss report on the import page, if there is one. It is also kept in',
    ', and read the loss report.',
    ', and read the loss report: it lists the products in the zip that have no place on a board.',
  ];
  const keys = phrases.map(phrase => Object.keys(english).find(key => english[key] === phrase));
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      assert.ok(data[key]?.trim() && data[key] !== english[key], name + ' ' + key);
      assert.deepEqual(translationTokens(data[key]), translationTokens(english[key]), name);
    }
    assert.notEqual(data['wekan-fi-click'], english['wekan-fi-click'], name);
    assert.doesNotMatch(data[keys[3]], /ZIP/u, name);
    assert.match(data[keys[4]], /ZIP/u, name);
  }
});

test('issue imports distinguish omitted comments from embedded comments without text', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const services = ['GitHub', 'Gitea', 'Forgejo', 'GitLab'];
  const phrases = [
    ...services.map(service => 'comments that exist on ' + service + ' but were not embedded in the file;'),
    'embedded comments without text.', '(embedded comments),',
    '(embedded comments, shared by the three),', '(added by your script):',
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    assert.equal(new Set(keys.map(key => data[key])).size, keys.length, name);
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.doesNotMatch(value, /[@~]/u, name);
      assert.deepEqual(value.match(/GitHub|Gitea|Forgejo|GitLab/gu), source.match(/GitHub|Gitea|Forgejo|GitLab/gu), name);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      if (source.startsWith('(')) assert.ok(value.startsWith('(') && value.endsWith(source.slice(-2)), name);
    }
  }
});

test('comment mappings distinguish dates, authors and available metadata in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    'Comments, with their date', 'Comments, with author and date', 'Comment text, author and date',
    'Card comments, with their author and date', 'Card comments with available author and date',
    'Issue comments', 'Comments (message, date)', 'Comments keep their author and date.',
    'Jira comments (.rss)', 'Jira comment RSS feed', 'Comments as HTML', 'Comments (',
    ': the comments of an issue', ": an issue's comments",
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      assert.deepEqual(value.match(/Jira|RSS|\.rss|HTML/gu), source.match(/Jira|RSS|\.rss|HTML/gu), name);
      labels.set(source, value);
    }
    assert.equal(new Set(phrases.slice(0, 7).map(source => labels.get(source))).size, 7, name);
    assert.ok(labels.get('Comments (').endsWith('('), name);
  }
});

test('attachment guides keep format names and distinguish the two JSON exclusions', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    'attachments (', 'card attachments', 'Jira attachment API', 'The attachment REST API (',
    'OpenProject attachment API', 'Sandstorm Attachments', 'Trello .zip Attachments',
    'As a Trello .zip, with the attachments', 'attachment storage', 'SVG attachment',
    'Move Attachment (', 'Attachment API', 'Attachments —', 'Issue attachments',
    "The card's attachments", 'WebDAV attachment storage', 'Attachments Import Export',
    'Attachments + avatars', 'attachment limits', 'JSON (without attachments)',
    '.zip (Attachments)', 'Admin Panel / Attachments.', 'Delete attachment',
    'JSON (without archived items)', 'Export / JSON - without attachments',
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /JSON|SVG|\.zip|Trello|WebDAV|Jira|OpenProject|Sandstorm|REST API|API/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens), source.match(tokens), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      if (source.endsWith('(')) assert.ok(value.endsWith('('), name + ' ' + source);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('JSON (without attachments)'), labels.get('JSON (without archived items)'), name);
    assert.doesNotMatch(data['wekan-fi-trello-zip-with-attachments'], /\battachments\b/i, name);
    assert.doesNotMatch(data['export-board-without-attachments'], /\b(?:attachments|wikouka|neout)\b/i, name);
  }
  assert.equal(require('../i18n/data/cmn.i18n.json').attachment, '附件');
});

test('checklist labels retain import names, numbering and technical terms', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
      "Checklist Items",
      "Completion",
      "Progress Bar",
      "Opened card",
      "checklist's title",
      "Checklist - Remove item",
      "Checklist - Add item",
      "SEO Checklist",
      "Add checklist item",
      "Finished checklist item",
      "checklist;",
      "Export and import checklists",
      "Import and Export Checklists",
      "Checklist import and export",
      "Checklists REST API",
      "Checklist deadlines",
      "1.4 Checklists",
      "1.5 Checklist Items",
      "3.3 VERIFICATION CHECKLIST",
      "Checklists (checklists.js) ✅",
      "5. Testing Checklist",
      "🔐 Security Checklist",
      "📋 Implementation Checklist",
      "Checklists on cards.",
      "Items of card checklists.",
      "Checklists and items",
      "checklist + items",
      "checklists and checklist items",
      "Checklist titles and completion",
      "Checklists and completion",
      "Progress bar of checklist",
      "Opened card, Checklists",
      "From description in Checklists",
      "Show on Card → Checklists Due:",
      "Show on Card → Checklists Title:",
      "Checklists (with checklist templates)",
      "Checklist \"Checklist\"",
      "Checklist \"Items\"",
      "Checklist \"Tasks\"",
      "9. Testing Checklist",
      "Testing Checklist",
      "Implementation Checklist",
      "(Verification checklist)",
      "Verification checklist",
      "✅ Checklist",
      "Checklist item"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /"[^"]+"|checklists\.js|REST API|SEO|^[0-9.]+/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens), source.match(tokens), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      if (source.endsWith('(')) assert.ok(value.endsWith('('), name + ' ' + source);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('Checklist - Add item'), labels.get('Checklist - Remove item'), name);
    assert.notEqual(labels.get('Checklists and completion'), labels.get('Checklist titles and completion'), name);
  }
});

test('compatibility and status labels preserve product names, symbols and counts', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "Backward Compatibility",
    "backward compatible",
    "✅ COMPLETED",
    "✅ Backward compatible",
    "✅ Backward compatibility verified",
    "✅ Yes",
    "✅ Complete",
    "✅ Documentation complete",
    "✅ Verified",
    "\"Is this backward compatible?\"",
    "✅ Implementation Status",
    "Completed ✅",
    "❌ Removed",
    "✅ Completed Features",
    "✅ Created",
    "✅ VERIFICATION",
    "✅ Compatible",
    "✅ Full compatibility",
    "Compatibility Status",
    "Test Compatibility",
    "MongoDB Compatibility Guide",
    "Check Compatibility",
    "Version-Specific Compatibility",
    "Is it backward compatible?",
    "✅ None",
    "Compatibility and migration notes",
    "Compatibility and limits",
    "Export compatibility",
    "Attachment backward compatibility",
    "Wikipedia: Backward compatibility",
    "$ Yes",
    "Yes 70",
    "Yes 29",
    "Yes 38",
    "Yes?",
    "Yes, card activities",
    "Yes, for Start/End Date",
    "Yes, at All Boards page",
    "Yes, card and board activities",
    "Yes, move to Archive",
    "Yes, using REST API",
    ". Sandstorm: Yes.",
    ". Sandstorm: Yes",
    "Yes, at Archive",
    "Yes, Hello Epics Power-Up",
    "Yes or No",
    "Yes/No",
    "Yes.",
    "✅ Added",
    "✅ Done",
    "✅ Documentation",
    "Completed Checklist Items"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /MongoDB|Wikipedia|Sandstorm|REST API|Hello Epics Power-Up|✅|❌|\d+|\$/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens), source.match(tokens), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('✅ Compatible'), labels.get('✅ Backward compatible'), name);
    assert.notEqual(labels.get('✅ Full compatibility'), labels.get('✅ Backward compatible'), name);
    assert.doesNotMatch(labels.get('MongoDB Compatibility Guide'), /Windows|Compatibility Guide/i, name);
  }
});

test('prototype, desktop and accessibility translations keep repository links and platform names', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "RAD/Mobile/Desktop App/Accessible/Voice/HTML4 prototypes that use WeKan API",
    "Mobile and Desktop apps",
    "Prototypes",
    "Repo https://github.com/wekan/ferretdb/tree/main/node-deno-bun",
    "Repo https://github.com/leonardoventurini/helene",
    "Repo https://github.com/wekan/hx/tree/main/prototypes/code/webserver/works/freepascal-router",
    "Repo https://github.com/wekan/wami",
    "Repo https://github.com/wekan/hx/blob/main/prototypes/code/hello",
    "Repo https://github.com/wekan/hx/tree/main/prototypes/ui/tinkweb",
    "Repo https://github.com/wekan/php",
    "Repo: https://github.com/wekan/minio-metadata",
    "Repo https://github.com/wekan/hx/tree/main/prototypes/code/webserver/works/fullmoon",
    "Repo https://github.com/wekan/hx/tree/main/prototypes/ui/gambas",
    "Repo https://github.com/jaytaph/gosub-browser",
    "Repo https://github.com/wekan/wedos",
    "Repo https://github.com/SerenityOS/serenity/tree/master/Ladybird",
    "Voice control",
    "Desktop",
    ": 90+ (mobile and desktop)",
    ": 88+ (mobile and desktop)",
    "Web accessibility",
    "♿ Accessibility Features",
    "Accessibility Testing",
    "MDN Accessibility",
    ": 90+ (Windows and mobile)",
    "Repo",
    "Repo: https://github.com/versotile-org/verso",
    "Repo: https://github.com/servo/servo",
    "Repo: https://github.com/LadybirdBrowser/ladybird",
    "Desktop:",
    "apps",
    "(Android apps)",
    "For Electron app?",
    "Drag and Drop on Mobile and Desktop",
    "Drag Drop at Desktop and Mobile:",
    "Windows / macOS desktop:",
    "(GUI apps).",
    "Windows Microsoft Store App",
    "Ubuntu Touch OpenStore App",
    "Apps (Power-ups)",
    "WeKan macOS app",
    "Install app",
    "web/Meteor app",
    "The app",
    ": the app",
    "desktop projects",
    "Accessibility page",
    "Accessibility page (",
    ", accessibility page",
    "Accessibility (",
    "Add accessible HTML4 rules export",
    "Wekan repo",
    "repo →",
    "Wikipedia: Rocket.Chat, the chat app",
    "Wikipedia: Discord, the chat app",
    "Wikipedia: Mattermost, the chat app",
    "Wikipedia: Slack, the chat app"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /https?:\/\/\S+|WeKan API|HTML4|RAD|MDN|Windows|macOS|Android|Electron|Microsoft Store|Ubuntu Touch|OpenStore|Power-ups|GUI|Meteor|Wikipedia|Rocket\.Chat|Discord|Mattermost|Slack|♿|\d+\+/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('Desktop'), labels.get('Voice control'), name);
    assert.notEqual(labels.get('Accessibility Testing'), labels.get('Web accessibility'), name);
    assert.equal(labels.get('Desktop:'), labels.get('Desktop') + ':', name);
  }
});

test('JSON audit instructions and transfer labels keep format and source names', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "The card-copy example is not valid JSON. Translate the sample prose while preserving JSON syntax and property names.",
    "ZIP/JSON/CSV/Jira/Kanboard/ICS imports",
    "GitLab issues JSON, with milestones",
    "\"Download my data\" as JSON",
    "Project export (dump) JSON",
    "Backup JSON",
    "Tasks.org backup JSON",
    "Super Productivity backup JSON",
    "Telegram Desktop's JSON export",
    "Trello board JSON",
    "Issue-search JSON (",
    "Jira issues JSON",
    "Tasks export JSON",
    "Asana tasks JSON",
    "List export JSON",
    "Zenkit list JSON",
    "Deck board JSON",
    "Kanri board JSON",
    "GitHub issues JSON",
    "Gitea issues JSON",
    "Forgejo issues JSON",
    "Project JSON",
    "WeKan JSON or .zip export",
    "\"Download my data\" as JSON (",
    "Export as JSON",
    "REST issue-search JSON",
    "Import JSON into Wekan",
    "JSON and ZIP export",
    "As a Trello JSON file",
    "WeKan JSON export / import",
    "Import from Wekan JSON.",
    "Export JSON card",
    "The JSON file",
    "Dependencies JSON / SVG",
    "WeKan rules JSON",
    "JSONL import",
    "JSON file",
    "Board JSON",
    "Generate JSON",
    ": Generate JSON"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /JSONL?|ZIP|\.zip|CSV|Jira|Kanboard|ICS|GitLab|Tasks\.org|Super Productivity|Telegram Desktop|REST|Trello|Asana|Zenkit|Deck|Kanri|GitHub|Gitea|Forgejo|SVG/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('Project JSON'), labels.get('Board JSON'), name);
    assert.notEqual(labels.get('Project export (dump) JSON'), labels.get('Project JSON'), name);
    assert.equal(labels.get(': Generate JSON'), ': ' + labels.get('Generate JSON'), name);
  }
});

test('spreadsheet guides keep formats, application names and transfer directions distinct', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "Export board to Excel",
    "Export board to CSV",
    "Export CSV card",
    "Export plan to Excel",
    "Export as Excel",
    "monday.com Excel import table (",
    "Wrike Excel import template (",
    "Planner Excel workbook (",
    "Businessmap Excel workbook (",
    "Issues CSV export",
    "Notion database CSV",
    "Redmine issues CSV",
    "Quire Import CSV",
    "Project template CSV",
    "TickTick backup CSV",
    "Project CSV",
    "Backup CSV",
    "Export from monday to Excel",
    "Import files from Excel",
    "Export a plan to Excel",
    "Import CSV",
    "The columns",
    "Add: export board/cards/lists to CSV/TSV",
    "Add: import board/cards/lists using CSV/TSV",
    "Import columns",
    "Export columns",
    ": the CSV format",
    "CSV / TSV column",
    "the CSV import",
    "Use the Spreadsheets importer",
    ": the importer's columns",
    "Spreadsheets importer",
    "Spreadsheet",
    "CSV import and export",
    "Export to Excel from SharePoint or Lists",
    "CSV / TSV import",
    "Export Card to Excel. Part 2",
    "Excel Workbook (.xlsx)",
    "CSV page",
    "Excel column",
    "Excel export",
    "CSV/TSV import",
    "Importing an Excel (.xlsx) board",
    "CSV/TSV Import/Export",
    "spreadsheet:",
    "Teamwork.com: Importing tasks from Excel",
    "Excel task import template",
    "Export as CSV",
    "the 14 columns",
    "Columns",
    "the Board column",
    "the Description column",
    "Comment columns",
    "WeKan rules CSV",
    "WeKan CSV row",
    "Table columns",
    "Tasks, from Wrike's Excel export",
    "Export this table to Excel",
    "Export project to Excel",
    "3. IPv4 and IPv6 columns",
    "Export issues as CSV…",
    "CSV export",
    "CSV importer",
    "Notion's Markdown & CSV export",
    "Yes/No column",
    "Notion CSV column",
    "Swimlane column",
    "Number column",
    "⋯ → Export to CSV",
    "Board Column",
    "label/value columns",
    "CSV export options",
    "Redmine's issues CSV (",
    "All Columns",
    "Date columns"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /CSV|TSV|Excel|\.xlsx|IPv4|IPv6|Teamwork\.com|monday(?:\.com)?|Notion|Markdown|SharePoint|Wrike|Planner|Businessmap|TickTick|Quire|Redmine|WeKan/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('Import columns'), labels.get('Export columns'), name);
    assert.notEqual(labels.get('Import CSV'), labels.get('Export as CSV'), name);
    assert.notEqual(labels.get('Number column'), labels.get('Swimlane column'), name);
    assert.notEqual(labels.get('Export board to Excel'), labels.get('Export plan to Excel'), name);
  }
});

test('PDF instructions retain format names, font units and separate print targets', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    ". PDF is export only.",
    "There is nothing to import: PDF has no import.",
    ". The PDF downloads.",
    "Open it in any PDF reader, or print it.",
    "Layout and fonts",
    "The font size, 10 points. (",
    "Images and attachments",
    "Description, comments, checklist items, custom fields",
    "Board name, members, created and modified dates",
    "Export Card to PDF. In Progress",
    "Print card",
    "Print board",
    "PDF export",
    "Export/Print",
    "PDF page",
    "Font, font size and text color",
    "Font sizes",
    "Images in the PDF",
    "attachments that are images",
    "Drag and drop / paste images",
    "Sharp (images):",
    "Exporting and Printing Table View"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /PDF|Sharp|10/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('Print card'), labels.get('Print board'), name);
    assert.notEqual(labels.get('. The PDF downloads.'), labels.get('. PDF is export only.'), name);
    assert.match(labels.get('The font size, 10 points. ('), /10 pt\. \($/u, name);
  }
});

test('Docker image names stay separate from accessibility images and container actions', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const phrases = [
    "Images",
    "Docker Containers",
    "Docker Backup and Restore",
    "MongoDB, Snap, Docker or Sandstorm backup",
    "Docker MongoDB export",
    "Wekan Docker Upgrade",
    "Backup Docker",
    "Restore Docker",
    "Docker verification",
    "Edit docker-compose.yml-arm64",
    "Update docker-compose.yml:",
    "Install Docker for Windows",
    "Backup/Restore Snap/Docker",
    "Repair Docker WeKan",
    "Docker restore settings",
    "List containers",
    "2) New LXC container",
    "New Ubuntu container",
    "New Debian container",
    "New CentOS 7 container",
    "Stop and delete container",
    "Start new lxc container",
    "Removing containers:",
    "Removing images:",
    "Seeing what Docker containers are running:",
    "2) Install Ubuntu Container",
    "Shutdown Ubuntu container:",
    "5) Restart Docker container:",
    "Install Docker",
    "Install Docker-Compose",
    "Docker website",
    "1) Install docker-compose.",
    "Adding SVG image",
    "Attachments: images and files",
    "Your profile image",
    "Color and image",
    "Background image from flickr",
    "Board color, background image",
    ", background image",
    "The map image.",
    "(S3/GridFS), board background images",
    "docker-compose.yml mongodb profile",
    "docker-compose.yml ferretdb2 profile",
    "docker-compose.yml postgresql profile",
    "docker-compose.yml mysql profile",
    "docker-compose.yml mariadb profile"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /docker-compose\.yml(?:-arm64)?|mongodb|mysql|postgresql|ferretdb2|mariadb|CentOS 7|Debian|Ubuntu|SVG|Windows|GridFS|S3/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.set(source, value);
    }
    const dictionary = { Images: labels.get('Images'), __docs: require('../i18n/docs/' + name + '.json') };
    const pictures = translator(dictionary, '/docs/Features/Accessibility/')('Images');
    const images = translator(dictionary, '/docs/Platforms/FOSS/Container/Docker/')('Images');
    assert.equal(pictures, labels.get('Images'), name);
    assert.ok(images?.includes('Docker'), name);
    assert.notEqual(images, pictures, name);
    assert.notEqual(labels.get('Removing images:'), labels.get('Removing containers:'), name);
    assert.notEqual(labels.get('Backup Docker'), labels.get('Restore Docker'), name);
    for (const value of labels.values()) assert.doesNotMatch(value, /Azure/, name);
  }
});

test('backup guidance distinguishes making, downloading and restoring copies', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "(Download backup)",
    "Import backup",
    "Tasks.org's backup documentation",
    "Tasks.org: Backups",
    "Generate backup",
    "Backup & Import",
    "Archive and restore a board",
    "Restore a board",
    "Restore an archived board",
    "Admin Panel backup and schedules",
    "Backup and Restore, issue #6683",
    "Admin Panel continuous backup",
    "Snap backup and restore",
    "Backup Snap",
    "Snap backup-restore v2",
    "Snap backup-restore v1",
    "Cloudron's backup documentation",
    "Backup Sandstorm",
    "Restore Snap",
    "And restore:",
    "Snap Backup",
    "Sandstorm Backup",
    "Restore Card/List/Swimlane from Archive",
    "Take backup before runnning this.",
    "Please backup first.",
    "Restart, upgrade, backup and restore",
    "Restore your backup",
    "Backup page",
    "Sync & Backup",
    "Restore Data From Backup",
    "The backup file",
    "backup.",
    "Take a backup now:",
    "Problems / Backup status",
    "Continuous backup encrypted",
    "Problems -> Recovery",
    "to Admin Panel -> Problems -> Recovery.",
    "1) Create Backups first",
    "Backup and Upgrade",
    "Backup before upgrade",
    "20. Backup and cleanup",
    "15. Restore",
    ": Restore from backup",
    ": Backup MongoDB",
    "Backup Data",
    "1) Backup first",
    "make backup",
    "; continuous backup:",
    "Backup/restore",
    "Data recovery",
    "Restore a card.",
    "Backup Integration",
    "Download backup",
    "archive/restore",
    "8. Restore",
    "3) Restore database",
    "Restore backup",
    "2) Create Backup",
    "2.1 Backup settings:",
    "backups,",
    "Backups",
    "Recovery (",
    "Backup (",
    "Continuous backup (",
    "; Restore",
    "- Restore and Data health.",
    "Restore your MongoDB data"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /Tasks\.org|Cloudron|Sandstorm|Snap|MongoDB|#6683|v[12]|^\d+(?:\.1)?[.)]/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('Restore backup'), labels.get('Download backup'), name);
    assert.notEqual(labels.get('Generate backup'), labels.get('Restore backup'), name);
    assert.notEqual(labels.get('Backup Snap'), labels.get('Restore Snap'), name);
    assert.equal(labels.get('(Download backup)'), '(' + labels.get('Download backup') + ')', name);
    assert.doesNotMatch(data['wekan-fi-backup-and-restore'], /\brestore\b/i, name);
  }
});

test('sign-in guides retain providers, URLs, steps and distinct account actions', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "Navigate to login page of Wekan",
    "Navigate to login page of Wekan.",
    "Sign in with Oidc",
    "OAuth2 login",
    "Login with Nextcloud",
    "On the sign-in page, click",
    "Login with OIDC button",
    "Click Oidc button. Then:",
    "5) Login to Wekan",
    "Apple (Sign in with Apple)",
    "Login to Rocket.Chat at https://chat.yourdomain.com .",
    "OIDC button text",
    "Zitadel login using OAuth2.",
    "login.",
    "The OIDC button",
    "— the \"forgot password\" link on the sign-in page.",
    "Keycloak login using OAuth2/OIDC",
    "Debugging, if Docker OIDC login does not work",
    "Debugging, if Snap OIDC login does not work",
    "Click the OIDC button on the sign-in page.",
    "On the sign-in page click",
    "on the sign-in page,",
    "- its login page",
    "Login style.",
    "password login",
    "TOTP second factor for password login",
    "Login (",
    "Header login (",
    "Passwordless (",
    "LDAP login",
    "Login with username or email",
    "GitHub login",
    "SAML login",
    "Passwordless email login",
    "Register / Invite",
    "CAS login",
    "12.4 Login",
    "OAuth2 Login Docs",
    "Sign in (",
    "6. Sign in and register",
    "OAuth2, LDAP and SAML logins:",
    "Google/GitHub/LDAP/SAML/Passwordless email login.",
    "Login to snapcraft",
    "Google login (OAuth2/OIDC):",
    "SQRL sign-in",
    "Sign in with SQRL (#2460)",
    "Sign in with Apple using OAuth2/OIDC",
    "Azure Active Directory (Microsoft Entra ID) login",
    "5) Logout, and login",
    "Add passwordless login",
    "Passkey login, and Log out everywhere",
    "Passkey (WebAuthn) login, and Log out everywhere",
    "Passkeys / Log out everywhere",
    "- the sign-in button.",
    "Member Settings / Passkeys",
    "FIDO Alliance: Passkeys",
    "OAuth2 page",
    "People / Login:",
    "Add Header Login",
    "register and login",
    "Login at http://localhost/sign-in",
    "Admin Panel → Problems: login-page problems",
    "Login code",
    "Passwordless login and two-factor authentication",
    "Login page and Member Settings",
    "The login and registration webhook (",
    "#5061: OIDC logout",
    "Authelia login using OAuth2/OIDC",
    "Log out.",
    "Bitbucket login",
    "Member Settings / SQRL",
    "Two-Factor Authentication (TOTP)",
    "Meteor accounts-2fa documentation",
    "Passwordless codes"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /https?:\/\/\S+|OIDC|Oidc|OAuth2|LDAP|CAS|SAML|TOTP|SQRL|Apple|Google|GitHub|Bitbucket|Zitadel|Keycloak|Authelia|Nextcloud|WebAuthn|Docker|Snap|Azure Active Directory|Microsoft Entra ID|Meteor accounts-2fa|FIDO Alliance|Rocket\.Chat|#\d+|^\d+[.)]/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.doesNotMatch(value, / {2}|AND \(तथा\)|ha\(g\)/u, name + ' ' + source);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('login.'), labels.get('Log out.'), name);
    assert.notEqual(labels.get('The OIDC button'), labels.get('OIDC button text'), name);
    assert.ok(labels.get('Navigate to login page of Wekan.').includes('WeKan'), name);
    assert.ok(labels.get('Sign in with Oidc').includes('Oidc'), name);
    assert.doesNotMatch(data['wekan-fi-sign-in'], /^sign in$/i, name);
    assert.doesNotMatch(data['wekan-fi-sign-in-5bbbe53187'], /^sign-in$/i, name);
    assert.doesNotMatch(data['wekan-fi-login-problems'], /^(?:login problems)$|Google/i, name);
  }
});

test('password guides distinguish email submission, reset links and login settings', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "Reset your password by email",
    "This requires working outgoing email.",
    "Enter your email address and submit the form.",
    "Open the link in the email and set a new password.",
    "Then login to Wekan and change any users passwords at",
    "Forgot password disabled",
    "Password login disabled",
    "People / Login: Forgot password unticked",
    "Set password",
    "To require a minimum length for new passwords, set",
    ", password",
    "Password and TOTP",
    "forgot your password?",
    "Admin Panel → Problems → Password length",
    "Problems → Password length",
    "People → Locked Users",
    "Password length (",
    "Email (",
    "Locked Users (",
    "REST password/LDAP",
    "Password DDP",
    "Password Security",
    "Password Updates",
    "Member Settings / Change Password",
    "Forgotten your current password? See",
    "Accounts Password",
    "Change a WeKan password",
    "It will ask you to change your password at first login.",
    "Password wekan",
    "Password ubuntu",
    "Password: ubuntu",
    "( password: wekan )",
    "password: wekan",
    "Password: securefassword",
    "Enable below email settings",
    "4) send email:",
    "SMTP settings in Admin Panel",
    "- email notifications.",
    "Email attachment",
    "Email → Once a day",
    "Rules → Send email",
    "Email integration",
    "Email to card settings",
    "Email from Wekan",
    "Email.",
    "send an email.",
    "Change Email address",
    "email domains",
    "Email domain",
    "Managing Locked Users"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /SMTP|LDAP|REST|DDP|TOTP|wekan|ubuntu|securefassword|^4\)/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('Enter your email address and submit the form.'),
      labels.get('Open the link in the email and set a new password.'), name);
    assert.notEqual(labels.get('Forgot password disabled'), labels.get('Password login disabled'), name);
    assert.doesNotMatch(labels.get('This requires working outgoing email.'), /MAIL_URL|PASSWORDLESS_ENABLED/, name);
  }
});

test('registration, role permissions and invitation actions stay distinct', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "12.2 Create new user to Standalone Wekan",
    "Invitations",
    "Changing the role",
    "Which role a member has",
    "Deleting the role",
    "Board roles — what each one may and may not do",
    "Setting a role",
    "Board settings, members, roles",
    "Admin Panel → People → Roles",
    "Admin Panel → People → Roles → Custom roles",
    "Member Settings / Invite People",
    "Send invitations",
    "(registration disabled,",
    "The invitation code",
    "- which board roles may invite.",
    "A login and registration webhook, off by default (#2290)",
    "People / Login: Self delete user account unticked",
    "People / Login: Self-Registration unticked",
    "People / Login: Username Change unticked",
    "Which board roles may invite members.",
    "Custom board roles and their capabilities.",
    "Here is how to add users:",
    "Which board roles may invite people to a board, and custom roles.",
    "Register new user for administrator",
    "Email of a new account",
    "Sign up",
    "Sign up (",
    "3) Create new user:",
    "Username wekan",
    "Username ubuntu",
    "Username: ubuntu",
    "General sign-in and registration controls.",
    "Roles (",
    "Invite people while self-registration is off",
    "Invite people by e-mail",
    "First user is admin",
    "(Login: Allow, Invite People)",
    "Click on top right your username /",
    "Which board roles may invite people to a board.",
    "Board role",
    "Custom board roles",
    "role.",
    "Who may invite to a board",
    "Everything a role may do",
    "Build a custom role",
    "Click a username to open the Edit user popup for that account.",
    "Register at /sign-up",
    "Add user",
    "— edit user /",
    "auto add users with domain name",
    "Change Role with API",
    "Change Role at Web UI",
    "Add New Board Member with Role",
    "REST API Role",
    "Members and assignees",
    "User Profile / localStorage",
    "User Profile / Cookie",
    "Add a member by username (",
    "The members panel",
    "Open your username at the top right, then",
    "Permissions.",
    "Organizations - Remove members",
    "Roles management",
    "Board - Remove members",
    "Card - Remove members",
    "Username menu",
    "User id check:",
    "the WeKan user id",
    "the WeKan username",
    "Add/Remove Board Member and Change Role",
    "Click your username at the top right, then",
    "\"Add board members only from the same Organization\"",
    "Boards, members, lists, swimlanes",
    "Cards, custom fields, descriptions, members",
    "Check Permissions",
    "Roles in an organization",
    "User management",
    "Add/remove team members",
    "roles per board",
    "Dashboard permissions",
    "Permissions for lists",
    "Card members & description",
    "Assignees, Members, Labels",
    "Members, Assignee",
    "your username / All Boards / Add Board / Import / From CSV/TSV",
    "Chat Username",
    "GitHub Username",
    "Comment permissions",
    "Permissions: the board roles",
    "Click your username/avatar in the top right corner to open your member settings.",
    "Username: fadmin",
    "Card → Members / Rules",
    "Admin Panel → Permissions",
    "Board Settings → Members",
    "Card → Members",
    "Username: root",
    "username: wekan",
    "The username",
    "User profile",
    "Modify permissions",
    "Board admin, Normal",
    "Meteor Roles:",
    "🔒 Security & Permissions",
    "History and permissions",
    "At top right username menu:",
    "Members / Assignees",
    "member menu",
    "Open your member menu (top right) and choose",
    "from the member menu.",
    "in the member menu.",
    "Open the member menu (your avatar in the header bar) and choose",
    "Open your member menu (top right) →",
    "Click top right menu",
    "at the top right, choose",
    "The member menu",
    ": Member menu →",
    "in the member menu, and",
    "Member menu / Workload and capacity, Budget and billing",
    "A: Yes. Click right top your username / My Cards.",
    "Open your member menu (your avatar at the top right) and click"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /REST API|API|Web UI|localStorage|Cookie|GitHub|Meteor|#2290|\/sign-up|CSV\/TSV|wekan|ubuntu|fadmin|root|^3\)|^12\.2/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('Send invitations'), labels.get('The invitation code'), name);
    assert.notEqual(labels.get('Invitations'), labels.get('Who may invite to a board'), name);
    assert.notEqual(labels.get('Changing the role'), labels.get('Deleting the role'), name);
    assert.notEqual(labels.get('Board - Remove members'), labels.get('Card - Remove members'), name);
    assert.equal(labels.get('Sign up ('), labels.get('Sign up') + ' (', name);
    assert.ok(labels.get('Admin Panel → People → Roles → Custom roles')
      .startsWith(labels.get('Admin Panel → People → Roles') + ' → '), name);
  }
});

test('board import and export instructions cover all locales', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "Archived cards and archived lists are not exported.",
    "Every card goes to the swimlane Default.",
    "all formats",
    "Choose what to include, then under",
    "This format is available only for whole boards.",
    "Creation date",
    "Card title, description",
    "WeKan imports boards from",
    ", tick the parts to export.",
    "Select what to include",
    ", choose what to export, then click",
    "In WeKan, open the menu of what to export:",
    ", tick the sections you want. Keep",
    ", tick the parts you want. Description, labels and dates are the parts this format has a place for.",
    ", tick the parts to export. Tick"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /WeKan/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const docs = require('../i18n/docs/' + name + '.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key] || docs['@board-exports']?.[source] || docs['*']?.[source];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('Creation date'), labels.get('Card title, description'), name);
  }
});

test('API examples and permissions retain protocol names and distinguish access levels', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "Requires Auth (Board admin)",
    "Requires Auth (GlobalAdmin)",
    "Example request (JSON)",
    "Request body",
    "Example",
    "Required",
    "HTTP Method",
    "Result",
    "Example request (Form data)",
    "Example response",
    "Requires Auth",
    "Requires Auth (Board access)",
    "Requires Auth (May edit the card)",
    "Example request",
    "Requires Admin Auth",
    "Example:",
    "Result:",
    "Required.",
    "Requires Auth (Board write access)"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  const tokens = /HTTP|JSON|GlobalAdmin/gu;
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const docs = require('../i18n/docs/' + name + '.json');
    const labels = new Map();
    for (const key of keys) {
      const source = english[key];
      const value = data[key] || docs['@api']?.[source] || docs['*']?.[source];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.set(source, value);
    }
    assert.notEqual(labels.get('Example request'), labels.get('Example response'), name);
    const permissions = phrases.filter(source => source.startsWith('Requires'));
    assert.equal(new Set(permissions.map(source => labels.get(source))).size, permissions.length, name);
  }
});

test('outgoing webhook instructions retain their list separators and inline control boundaries', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "· To send only specific groups, clear this option and select the groups. An empty selection sends all activities.",
    "For one board, open the right sidebar as a board administrator and choose",
    "Give the webhook a name and enter the address supplied by the receiver. (",
    "Reopen the saved webhook to choose which activities to send. (",
    "· Select this option to stop sending without deleting the webhook.",
    "Choose the outgoing webhook type, then create the webhook. (",
    "The numbers every outgoing webhook has:",
    "Enter a token only if the receiver requires one. (",
    "· Save your changes to the webhook.",
    "At once or queued"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Set();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.equal(value.startsWith('·'), source.startsWith('·'), name + ' ' + source);
      assert.equal(value.endsWith('('), source.endsWith('('), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.add(value);
    }
    assert.equal(labels.size, phrases.length, name);
  }
});

test('translation audit columns and review statuses remain distinct in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "Rows per page",
    "Language file name",
    "Language full name",
    "Translation local value",
    "Translation Transifex value",
    "Translation key",
    "Problem description",
    "Detailed translation audit evidence",
    "Reviewed",
    "Reviewed; retained unchanged",
    "Pending review or repair",
    "Wrong language used",
    "Wrong word or meaning used",
    "Wrong writing script used",
    "Wrong writing script — review required",
    "Possible wrong language — review required",
    "Empty translation"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const labels = new Set();
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      assert.equal(value.includes('Transifex'), source.includes('Transifex'), name + ' ' + source);
      if (source === 'Possible wrong language — review required') {
        assert.match(value, /[?؟？]/u, name);
      }
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      labels.add(value);
    }
    assert.equal(labels.size, phrases.length, name);
  }
});

test('Hall of Fame disclosures preserve reporters, versions and advisory identifiers', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "Reported through",
    "with a reproduction and a suggested fix.",
    "Regression tests are in",
    "Reported privately by tsurutanmen through GitHub Security Advisory",
    "Coordinated disclosure via GitHub Security Advisory GHSA-j9p2-jm73-p549.",
    "Reported privately by Hama1cco through GitHub Security Advisory GHSA-m8gh-2h78-f57x; validated and fixed by xet7.",
    "Coordinated disclosure via GitHub Security Advisory GHSA-8cqr-x6m5-v4w6.",
    "Coordinated disclosure via GitHub Security Advisory GHSA-phm4-4v26-j2vq.",
    "Source fix",
    ", with details, a proof of concept and a suggested fix; validated and fixed by xet7.",
    "Reported privately by Javier García Herrera through GitHub Security Advisory",
    "Privately reported 8 issues reviewed against WeKan v9.95.0. Later submitted as GitHub Security Advisory",
    "Coordinated disclosure via GitHub Security Advisory GHSA-c5xr-mg26-vq5w.",
    "Fix and verification",
    "Coordinated disclosure via GitHub Security Advisory GHSA-pqr4-rxgp-hv2m.",
    "Coordinated disclosure via GitHub Security Advisory",
    "Reported privately by ccsimplyspolit through GitHub Security Advisory",
    "Reported privately by bhaswanthc through GitHub Security Advisory",
    "Coordinated disclosure via GitHub Security Advisory GHSA-whxm-pxgj-7wqv.",
    "Coordinated disclosure via GitHub Security Advisory GHSA-3gcg-g6rf-w2rx.",
    "Coordinated disclosure via GitHub Security Advisory GHSA-4mxf-m8pq-xc9p.",
    "Reported privately by zachariah-mithani through GitHub Security Advisory",
    "Coordinated disclosure via GitHub Security Advisory GHSA-r8r3-23vr-8jh6.",
    "Coordinated disclosure via GitHub Security Advisory GHSA-2g94-9x3m-hv37.",
    "Coordinated disclosure via GitHub Security Advisory GHSA-6qpx-x7vr-p9w6.",
    "Coordinated disclosure via GitHub Security Advisory GHSA-6jr3-42jf-vhm5.",
    "Privately reported via GitHub Security Advisory GHSA-8r5p-4q9j-f5jx.",
    "Reported privately by alham-rizvi through GitHub Security Advisory GHSA-5q84-p3vr-f3xv, with details, a proof of concept and a suggested fix; validated and fixed by xet7.",
    "Reported privately by alham-rizvi through GitHub Security Advisory GHSA-w3qg-pf27-g68r, with details, a proof of concept and a suggested fix; validated and fixed by xet7.",
    "Coordinated disclosure through",
    "with a reproduction on v13.57.0 and a suggested fix.",
    "Reported privately by koyokr (",
    "Morro888 submitted a private security advisory with a reproduction and a suggested fix.",
    "Coordinated disclosure via GitHub Security Advisory GHSA-6p5m-f9p2-wqm5.",
    "Coordinated disclosure via GitHub Security Advisory GHSA-gwc4-fw7p-gw58.",
    "Did send detailed report and suggested fix!",
    "Coordinated disclosure via GitHub Security Advisory GHSA-jvv9-498p-hxrg.",
    "Reported privately by meifukun (",
    "Did send detailed report and fix!",
    ", with the details, a proof of concept and a suggested fix.",
    "kinetics-security submitted a private security advisory with a reproduction and a suggested fix.",
    "Reported with a reproduction and a suggested fix through",
    "cybervuln2077 submitted a private security advisory with a reproduction and a suggested fix.",
    "Reported privately by",
    "via GitHub Security Advisory",
    "Source fix and regression tests",
    "Unit tests in",
    "Follow-up fixes (2026-10-02)",
    "Report received at",
    "Coordinated disclosure with a working reproduction and suggested remediation.",
    "Report received from Char0n1507 through GitHub Security Advisory",
    "Report received from Jan Kahmen (CVE-2026-52890 GHSA-g6vm-7757-pr88).",
    "Report received.",
    "), who reviewed 8 issues against WeKan",
    ", with a suggested fix",
    "Report received from 5ud0 / Tarmo Technologies (coordinated disclosure, GHSA-xm8x-c8wg-jhmf).",
    "Report received from alexwaira (coordinated disclosure).",
    "Coordinated disclosure through a GitHub security advisory.",
    "Report received from Wernerina (coordinated disclosure).",
    "Security regression tests",
    "Report received from dizconnectz (CVE-2026-53447 GHSA-qfqv-42qw-vvwh).",
    "Regression tests",
    "Report received from HNUfwj (coordinated disclosure, GHSA-jhph-whx8-wq6p).",
    "Report received from rz1027 (coordinated disclosure, GHSA-jggc-qvfc-jr6x, CVE-2026-55652).",
    "Report received from laijunyue via GitHub Security Advisory.",
    "Coordinated disclosure via GitHub Security Advisory.",
    "Report received from senti-man through GitHub Security Advisory",
    "Report received from DavidCarliez (coordinated disclosure, CVE-2026-59154 GHSA-gv8h-5p3p-6hx7).",
    "Report received from 0xzap (coordinated disclosure, CVE-2026-55234 GHSA-gm7v-pc38-53jr).",
    "Report received from DavidCarliez."
  ];
  const identifiers = text => (text.match(/GHSA-[a-z0-9-]+|CVE-[0-9-]+|GitHub|xet7|WeKan|2026-10-02|v\d+\.\d+\.\d+|Char0n1507|Morro888|Javier García Herrera|alham-rizvi|meifukun|koyokr|tsurutanmen|ccsimplyspolit|bhaswanthc|zachariah-mithani|cybervuln2077|kinetics-security|5ud0 \/ Tarmo Technologies|0xzap|rz1027|DavidCarliez|HNUfwj|dizconnectz|Jan Kahmen|senti-man|laijunyue|alexwaira|Wernerina|Hama1cco/gu) || []).sort();
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      // These locales use the same preposition before the GitHub product name.
      const shared = source === 'via GitHub Security Advisory' &&
        ['da', 'fr', 'fr-FR', 'fr-BE', 'fr-CH', 'nb', 'nl', 'nl-NL', 'vl-SS', 'oc', 'rm', 'sv'].includes(name);
      assert.ok(value?.trim() && (shared || value !== source), name + ' ' + source);
      assert.deepEqual(identifiers(value), identifiers(source), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('browser and integration test labels preserve timings, counts and identifiers in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "Browser",
    "4 tests pass (Chromium)",
    "43 tests pass (Chromium)",
    "7 tests pass",
    "Browser test.",
    "Browser test",
    "The tests",
    "The browser test is",
    "Browser verification",
    "1 passed (4.1s)",
    "1 passed (3.5s)",
    "1 passed (3.8s)",
    "1 passed (3.6s)",
    "1 passed (3.1s)",
    "Integration tests",
    "Integration Tests Status",
    "Unit Tests Status",
    "Integration Tests Needed:",
    "Unit Tests Needed:",
    "Node tests",
    "Node tests.",
    "Tests.",
    "and the browser test",
    "; SMTP tests",
    "UI tests:",
    "RTL tests:",
    "Unit and UI Tests (PF-2209)",
    "GitLab integration",
    ". Tests:",
    "). Tests:",
    "5. Tests",
    "11. Tests",
    "7. Test",
    "Unit tests for userPositionHistory",
    "Integration tests with UI",
    "Browser UI",
    "Node regression suites",
    "10 tests passed",
    "527 tests passed",
    "Regression suites:",
    "Passed:",
    "Passed",
    "(CVE requested)",
    "(CVE requested) and",
    "(CVE requested), reported by",
    "TokenBleed CVE requested",
    "Matomo Web Analytics integration",
    "Sandstorm integration",
    "Meteor Integration",
    "Magento integration",
    "Nextcloud integration",
    "Gogs Integration",
    "CDN Integration",
    "Node test"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      const tokens = /Chromium|CVE|TokenBleed|PF-2209|userPositionHistory|GitLab|Gogs|Nextcloud|Matomo|Sandstorm|Meteor|Magento|CDN|SMTP|RTL|Node|[0-9]+(?:[.][0-9]+s)?/gu;
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('translation audit reports preserve counts and distinguish totals from per-language figures', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const numbers = { two: 2, three: 3, five: 5, six: 6, seven: 7, nine: 9, twelve: 12, fifteen: 15 };
  const reports = [
    "Filled 10 English placeholders in",
    "Filled 104 English placeholders across Kurmanji (",
    "Filled 12 English placeholders for",
    "Filled 13 English Blockly accessibility labels in",
    "Filled 13 English placeholders each in Akan (",
    "Filled 13 English placeholders each in Bhojpuri (",
    "Filled 13 English placeholders each in Buryat (",
    "Filled 13 English placeholders each in Kinyarwanda (",
    "Filled 13 English placeholders each in Konkani (",
    "Filled 13 English placeholders each in Kurmanji (",
    "Filled 13 English placeholders each in Manx (",
    "Filled 13 English placeholders each in Māori (",
    "Filled 13 English placeholders each in Northern Sotho (",
    "Filled 13 English placeholders each in Oromo (",
    "Filled 13 English placeholders each in Quechua (",
    "Filled 13 English placeholders each in Turkmen (",
    "Filled 13 English placeholders each in Venda (",
    "Filled 13 English placeholders each in Wolof (",
    "Filled 13 English placeholders each in Yiddish (",
    "Filled 13 English placeholders in Acehnese (",
    "Filled 13 English placeholders in Aromanian (",
    "Filled 13 English placeholders in Dzongkha (",
    "Filled 13 English placeholders in Fulfulde (",
    "Filled 13 English placeholders in Guaraní (",
    "Filled 13 English placeholders in Kashmiri (",
    "Filled 13 English placeholders in Northern Sámi (",
    "Filled 13 English placeholders in Tibetan (",
    "Filled 13 English placeholders in Tigrinya (",
    "Filled 13 English placeholders in Volapük (",
    "Filled 15 English placeholders in",
    "Filled 18 English placeholders in Acehnese (",
    "Filled 20 English placeholders in",
    "Filled 23 English placeholders each in Acehnese (",
    "Filled 23 English placeholders each in Akan (",
    "Filled 23 English placeholders each in Aymara (",
    "Filled 23 English placeholders each in Guaraní (",
    "Filled 23 English placeholders each in Tibetan (",
    "Filled 23 English placeholders in Cherokee (",
    "Filled 23 English placeholders in Dzongkha (",
    "Filled 23 English placeholders in Greenlandic (",
    "Filled 23 English placeholders in Inuktitut (",
    "Filled 23 English placeholders in Nahuatl (",
    "Filled 23 English placeholders in Sakha (",
    "Filled 23 English placeholders in Standard Moroccan Tamazight (",
    "Filled 23 English placeholders in Tigre (",
    "Filled 23 English placeholders in Volapük (",
    "Filled 23 English placeholders in Wolaytta (",
    "Filled 24 English placeholders in Akan (",
    "Filled 24 English placeholders in Bislama (",
    "Filled 25 English placeholders in",
    "Filled 30 English placeholders in",
    "Filled 32 English placeholders in",
    "Filled 33 English field-type placeholders in",
    "Filled 44 English field-type placeholders across",
    "Filled 46 English placeholders in",
    "Filled 55 English field-type placeholders across",
    "Filled 55 English field-type placeholders in",
    "Filled 61 English placeholders in",
    "Filled 63 English placeholders in",
    "Filled 66 English placeholders across",
    "Filled 71 English placeholders in",
    "Filled 84 English placeholders in",
    "Filled 88 English field-type placeholders across",
    "Filled 88 English placeholders across Buryat (",
    "Filled 88 English placeholders in Akan (",
    "Filled all six English reminder placeholders in",
    "Filled fifteen English placeholders each in Bislama (",
    "Filled fifteen English placeholders each in Walloon (",
    "Filled fifteen English placeholders each in Wu Chinese (",
    "Filled fifteen English placeholders in",
    "Filled fifteen English placeholders in each of Sesotho (",
    "Filled five English placeholders for",
    "Filled five English placeholders in",
    "Filled nine English placeholders in",
    "Filled seven English map-view placeholders in each of",
    "Filled seven English placeholders for",
    "Filled seven English placeholders in",
    "Filled seven English placeholders in each of",
    "Filled six English placeholders for",
    "Filled six English placeholders in",
    "Filled six reminder placeholders each in",
    "Filled six reminder strings in",
    "Filled six reminder strings in each of",
    "Filled the six due-reminder strings in",
    "Filled three English placeholders in",
    "Filled three English placeholders in each of",
    "Filled twelve English placeholders in",
    "Filled two English placeholders for"
  ];
  const keys = Object.keys(english).filter(key => reports.includes(english[key]));
  assert.equal(keys.length, reports.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      const count = source.match(/\d+|two|three|five|six|seven|nine|twelve|fifteen/)[0];
      assert.deepEqual(value.match(/\d+/g), [String(numbers[count] || count)], name + ' ' + source);
      assert.equal(value.endsWith('('), source.endsWith('('), name + ' ' + source);
      assert.equal(value.includes('Blockly'), source.includes('Blockly'), name + ' ' + source);
      if (source.endsWith('in each of')) {
        const total = keys.find(k => english[k] === source.replace(' in each of', ' in'));
        if (total) assert.notEqual(value, data[total], name + ' ' + source);
      }
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('admin instructions preserve menu paths and navigation actions in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    ", and choose",
    ", and choose the",
    ", and click",
    ", choose a",
    ", choose the",
    ", click",
    ", click:",
    ", open",
    ", open the",
    ", or click",
    ", select",
    ". Choose",
    ". Click",
    "; or click",
    "Admin Panel / People — People, Organizations, Teams, Domains",
    "Admin Panel / Teams /",
    "Admin Panel / Translation.",
    "Admin Panel → Reports →",
    "Admin Panel → Version →",
    "Admin Panel: Translation",
    "Choose the",
    "Click a",
    "Click the",
    "In the left menu, under",
    "Log in as a site administrator.",
    "Open Admin Panel / Settings /",
    "Open Admin Panel / Settings / Feature profiles.",
    "Open Admin Panel →",
    "Open Problems →",
    "Open a",
    "Select",
    "Sign in as a site administrator and open",
    "Sign in as a site administrator.",
    "Site admin",
    "Site admin (Admin Panel)",
    "Site administrators",
    "What it does",
    "What it does:",
    "and choose",
    "and click",
    "and select",
    "in the left menu (",
    "in the left menu."
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      const pathMarkers = /[→/()]/gu;
      assert.deepEqual(value.match(pathMarkers), source.match(pathMarkers), name + ' ' + source);
      if (source.includes('Admin Panel')) assert.ok(value.includes(data['admin-panel']), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('board and card instructions retain menu paths and distinguish their targets', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "(the board's hamburger menu) →",
    "(the menu entry).",
    ", the menu entry",
    "- Board Settings / Notifications /",
    ": the opened card's menu →",
    "Attachments menu",
    "Board Settings / Change Color —",
    "Board Settings / Swimlane or List",
    "Board Settings / Swimlane, List, Card",
    "Board View menu (top bar) →",
    "Board header →",
    "Board menu (hamburger)",
    "Board menu →",
    "Board menu → Rules",
    "Board menu → Since your last visit",
    "Board menu → Summary",
    "Card / hamburger menu / History",
    "Card hamburger menu → Drawing",
    "Click a board to open it.",
    "Click a card to open it.",
    "Click a card's title to open it.",
    "Click any card title to open that card.",
    "Custom Fields in the card menu",
    "Member settings menu",
    "Menu entry",
    "Menu entry:",
    "Open a board by its title.",
    "Open a board, click",
    "Open a board.",
    "Open a card to its detail view.",
    "Open a card's labels.",
    "Open a card, click",
    "Open a card, open its menu and choose",
    "Open a card.",
    "Open a card. In its comments, click",
    "Open a list's menu, select",
    "Open any board.",
    "Open the board and choose",
    "Open the board's cog menu,",
    "Open the card and click",
    "Open the card's hamburger menu (",
    "Open the card. In its dates, click the",
    "Open the list's menu, select",
    "People menu",
    "Settings menu",
    "Subtasks heading menu",
    "The Board View menu",
    "The board menu",
    "The menu",
    "The menu: build.sh",
    "The view menu",
    "User menu / Budget and billing",
    "WeKan: Board Settings → Swimlane →",
    "card menu's Watch and Star",
    "list menu's Star",
    "menu entry.",
    "menu. Choose",
    "the list menu",
    "the menu entry,",
    "three-dot menu",
    "→ the view menu → Table"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const label = phrase => data[keys.find(key => english[key] === phrase)];
    assert.notEqual(label('Open a board.'), label('Open a card.'), name);
    assert.notEqual(label('Click a board to open it.'), label('Click a card to open it.'), name);
    for (const [source, target] of [['Summary', 'summary'], ['Rules', 'rules'], ['Since your last visit', 'since-last-visit']]) {
      const hiragana = {summary: 'がいよう', rules: 'るーる', 'since-last-visit': 'ぜんかいのほうもんいこう'};
      const text = name === 'ja-HI' ? hiragana[target] : data[target];
      assert.equal(label('Board menu → ' + source), label('Board menu →') + ' ' + text, name);
    }
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      const markers = /WeKan|build\.sh|→|\//gu;
      for (const token of source.match(markers) || []) assert.ok(value.includes(token), name + ' ' + source);
      assert.doesNotMatch(value, /Header Bar/i, name);
      if (name === 'ja-HI') assert.doesNotMatch(value, /[ァ-ヶ一-龠]/u, source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('import-only guides preserve destination names and calendar identifiers in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "Discord has no import of its own for a file WeKan could write, so WeKan does not export to it. Export the board in another format, for example",
    "Google Takeout has no import of its own for a file WeKan could write, so WeKan does not export to it. Export the board in another format, for example",
    "ICS / Google Calendar Import (MVP, import-only)",
    "Slack has no import of its own for a file WeKan could write, so WeKan does not export to it. Export the board in another format, for example",
    "Telegram has no import of its own for a file WeKan could write, so WeKan does not export to it. Export the board in another format, for example",
    "WhatsApp has no import of its own for a file WeKan could write, so WeKan does not export to it. Export the board in another format, for example",
    "import-only",
    "— (import only)"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      const tokens = /WeKan|Discord|Google Takeout|Slack|Telegram|WhatsApp|ICS|Google Calendar|MVP/gu;
      assert.doesNotMatch(value, /@|has no import of its own/u, name);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('API import instructions distinguish credentials and preserve service names', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "API and List Sync",
    "API import and List Sync",
    "API token",
    "Businessmap API import and List Sync",
    "Choose a board using its account URL and access token",
    "Choose a board with an API key",
    "Choose a list with an API token",
    "Choose a project with an API key",
    "Choose a project with an API token",
    "Choose a project with an access token",
    "Choose a team with a personal API key",
    "For Asana, select",
    "For Basecamp, select",
    "For ClickUp, Asana, Linear and Planka, select",
    "For Jira Service Management, select",
    "For Jira and OpenProject, select",
    "For Jira, Linear and OpenProject, select",
    "For Jira, OpenProject, ClickUp, Linear and Todoist, select",
    "For Jira, select",
    "For KanbanFlow, select",
    "For Linear and Redmine, select",
    "For Nextcloud Deck, select",
    "For OpenProject, select",
    "For Redmine, select",
    "For Taiga and Kanboard, select",
    "For Todoist, select",
    "For Trello, select",
    "Import from the API",
    "Personal access tokens",
    "personal access token"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    const label = phrase => data[keys.find(key => english[key] === phrase)];
    const project = ['an API key', 'an API token', 'an access token'].map(type => label('Choose a project with ' + type));
    assert.equal(new Set(project).size, 3, name);
    assert.ok(project[1].includes(label('API token')), name);
    assert.ok(label('Choose a list with an API token').includes(label('API token')), name);
    assert.notEqual(label('Choose a list with an API token'), project[1], name);
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      for (const token of source.match(/API|URL|Businessmap/g) || []) assert.ok(value.includes(token), name + ' ' + source);
      if (source.startsWith('For ')) {
        const services = source.slice(4, -8).split(/, | and /);
        for (const service of services) assert.ok(value.includes(service), name + ' ' + source);
      }
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('paged export notes preserve products, formats and the number of additional exports', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "JSON exports whose cards are one array are written a page at a time: Trello, Jira, Asana, Zenkit, OpenProject, GitHub",
    "Ten more exports are written a page of cards at a time, their references read in a light first pass",
    "The Markdown, Obsidian, OPML and Org mode outlines and the Notion CSV are written a page of cards at a time",
    "Focalboard and Mattermost exports are written a page of cards at a time",
    "Super Productivity export is written a page of cards at a time",
    "Leo outlines are written a page of cards at a time too",
    "Taiga export is written a page of cards at a time; every export is now paged"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      const tokens = /JSON|Trello|Jira|Asana|Zenkit|OpenProject|GitHub|Markdown|Obsidian|OPML|Org mode|Notion|CSV|Focalboard|Mattermost|Super Productivity|Leo|Taiga/gu;
      if (source.startsWith('Ten more exports')) assert.match(value, /(^|\D)10(\D|$)/u, name);
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('Hall of Fame headings and guide menu paths retain identifiers in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "Board Settings / Export; Add Board / Import",
    "Add Board / Import; Board Settings / Export",
    "Board Settings / Card; Admin Panel / Settings / Features / Card fields",
    "Board Settings / List and Scrum; Admin Panel / Settings / Features",
    "Board header / Board View / Website; Board Settings / Board View",
    "Board header / Board View / Shop; Board Settings / Shop",
    "Add Board / Import, Sandstorm; Board Settings / Export, Sandstorm",
    "Add Board / Import, Website; Board Settings / Export, Website",
    "Add Board / Import, Microsoft; Board Settings / Export, Microsoft",
    "Board Settings / Card: Attachments off",
    "Settings / Features: SQRL, ActivityPub",
    "Member Settings / Notifications /",
    "Admin: Admin Panel → People → Notification Settings →",
    "Board → View →",
    "Import → GitHub →",
    "Admin Panel / People (People, Organizations, Teams, Domains, Locked users, Roles, Templates)."
  ];
  const headings = Object.values(english).filter(text => text.startsWith('Contents / '));
  assert.ok(headings.length >= 100);
  phrases.push(...headings);
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      const tokens = /[A-Za-z0-9]+[Bb]leed|GitHub|Sandstorm|Microsoft|SQRL|ActivityPub|→|\//gu;
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('severity and release notes preserve CVE and CWE identifiers, scores and versions in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "CWE-863. Moderate severity. CVE requested. Fix prepared for the Upcoming release.",
    "CWE-367. Moderate severity. CVE requested. Fix prepared for the Upcoming release.",
    "CWE-863. Low severity. CVE requested. Fix prepared for the Upcoming release.",
    "CWE-863. Low severity. No CVE assigned yet. Fix prepared for the Upcoming release.",
    "CWE-863. High severity. No CVE assigned. Fix prepared for the Upcoming release.",
    "CWE-639. High severity. No CVE assigned. Fix prepared locally for the Upcoming release; not yet released.",
    "CWE-915. High severity. No CVE assigned. Fix prepared locally for the Upcoming release; not yet released.",
    "CWE-863. High severity. CVE requested. Fix prepared locally for the Upcoming release; not yet released.",
    "CWE-918, CWE-284. High severity. Fix prepared locally for the Upcoming release; not yet released.",
    "CWE-346. Medium severity (CVSS 4.3). CVE requested. Fix prepared locally for the Upcoming release; not yet released.",
    "Moderate severity (CVSS 6.5). CWE-862, CWE-863. Fix prepared for the upcoming release.",
    "CWE-639 and CWE-863. Moderate severity. CVE-2026-136622. Fix prepared for the Upcoming release.",
    "CVE requested. CWE-287 and CWE-613. Fix prepared for the Upcoming release.",
    "High severity. Fixed in WeKan v13.52.",
    "Medium (CWE-862) severity. Fixed in WeKan v13.52.",
    ", severity Medium",
    "(coordinated disclosure) and",
    "Fix prepared for the Upcoming release.",
    ", severity High",
    "Fixed in WeKan 13.91.",
    "Severity: Medium",
    ", severity High.",
    ", severity",
    "and severity"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      const tokens = /CWE-[0-9]+|CVE(?:-[0-9]+-[0-9]+)?|CVSS|WeKan|v?[0-9]+[.][0-9]+/gu;
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('recurrence guides preserve tool names, import columns and schedule options in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "Recurrence",
    "Recurrence rules (",
    "repeats (",
    "Repeating tasks of other tools repeat in WeKan: daily, weekly and monthly as the card's recurrence",
    "Recurring Tasks",
    "Repeating tasks of other tools become the card's recurrence",
    "Repeating tasks of other tools become the card's recurrence when the rule is exactly daily, weekly or monthly (",
    "Tasks.org, Vikunja and Super Productivity repeats become the card's recurrence",
    "Repeating tasks",
    "Tasks.org, Vikunja and Super Productivity repeats become the card's recurrence too",
    "Recurring work",
    "Daily / weekly / monthly recurrence",
    "repeat rules: a repeating task is imported once;",
    "repeats: a repeating task is imported once;",
    "a recurring task's repeat (Is Recurring): the task is imported once;",
    "Also:"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      const tokens = /Tasks[.]org|Vikunja|Super Productivity|WeKan|Is Recurring/gu;
      if (source.endsWith('(')) assert.ok(value.endsWith('('), name + ' ' + source);
      if (source.includes('(Is Recurring)')) assert.ok(value.includes('(Is Recurring)'), name);
      if (source === 'Daily / weekly / monthly recurrence') {
        const intervals = name === 'ja-HI'
          ? ['まいにち', 'まいしゅう', 'まいつき']
          : ['daily', 'weekly', 'monthly'].map(period => data['card-recurrence-interval-' + period]);
        for (const interval of intervals) assert.ok(value.includes(interval.trim()), name + ' ' + interval);
      }
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('file and table limits preserve sizes, counts and product names in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "At most",
    ": at most",
    ": PNG, JPEG, GIF or WebP, at most",
    "; at most",
    "at most 1000",
    ", at most 100).",
    "may be at most 256 MB (",
    "Import size",
    "Up to 64 KiB",
    "and at most",
    "Up to",
    ": up to",
    "rows",
    "rows per page (",
    "… up to",
    "and up to",
    "up to 100",
    "ms, at most 32 s).",
    "Large files",
    "Large files and background images",
    "large attachments",
    "Attachment file size",
    ": at most 60 characters.",
    "512 characters at most",
    "6 characters",
    "At most 600 characters",
    ": at most 1000 characters (",
    ": at most 2000 characters (",
    "is at most 2,000 characters.",
    "(up to 40 characters).",
    ": 10 characters (",
    "30 characters",
    ": 2 to 10 characters.",
    "Rows.",
    ": 10 rows (",
    "Rows per page:",
    "Rows per page.",
    ". 25 rows per page.",
    "25 rows a page",
    "25 rows a page (",
    "Upload size",
    "Import: attachment files of Jira, Nextcloud Deck, OpenProject, Asana and GitLab",
    "Importing attachments from Trello",
    "Migrated attachment files",
    ": migrated attachment files.",
    "(default 256 MiB)",
    ": Navigate to Settings → Attachment Settings",
    "Export board to Wekan JSON, includes attachments",
    "Export and import attachments as base64 encoded files",
    "Storage Limits",
    "at most 200 accounts (",
    "At most 1000 hidden boards.",
    "At most 20,000 rows.",
    "One exported attachment: at most 256 MB. (",
    "At most 5,000 projects. (",
    "A file may hold at most 20,000 rows.",
    "background images"
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      const tokens = /MiB|MB|KiB|PNG|JPEG|GIF|WebP|Wekan|JSON|base64|Trello|Jira|Nextcloud Deck|Asana|GitLab|OpenProject|[0-9]+/gu;
      const normalize = text => text.replace(/(\d)[ ,.\u00a0\u202f](?=\d{3}(?!\d))/gu, '$1')
        .replace(/256\s*(?:Mo|Mt)\b/gu, '256 MB');
      assert.deepEqual(normalize(value).match(tokens)?.sort(), normalize(source).match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('source review and browser verification notes preserve CVE and WeKan references in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const phrases = [
    "The first listed regression suite entered the repository in",
    "; the present source was rechecked, rather than assuming that old coverage still proves the current behavior.",
    "Found and fixed during an internal security review.",
    "Found and fixed during an internal security review, confirmed against the current source. Fixed at the",
    "the upcoming WeKan release",
    "; fixed at the upcoming WeKan release",
    ". Targeted tests pass; live browser execution remains pending. CVE requested.",
    "Fixed at the",
    ". Fixed at the",
    "Fixed at the upcoming WeKan release",
    "Fixed at the upcoming WeKan release."
  ];
  const keys = Object.keys(english).filter(key => phrases.includes(english[key]));
  assert.equal(keys.length, phrases.length);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) {
      const source = english[key];
      const value = data[key];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      const tokens = /CVE|WeKan/gu;
      assert.deepEqual(value.match(tokens)?.sort(), source.match(tokens)?.sort(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});
