'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync('_site/' + file, 'utf8');
const script = new vm.Script(read('i18n/translate.js'));

async function render(languages, fetchResult, pathname = '/', texts, settings = {}) {
  const requests = [];
  const root = {lang: 'en'};
  const code = {hasAttribute: () => false};
  const label = {
    closest: () => null,
    getAttribute(name) { return name === 'title' ? 'Cards' : null; },
    setAttribute(name, value) { this[name] = value; },
  };
  const nodes = (texts || [' Home\n', 'Boards', 'Lists', 'Cards', 'Install', 'Home page', 'Status']).map(data => ({
    data, parentElement: {closest: () => null, childElementCount: 0},
  }));
  nodes.at(-1).parentElement.closest = skip => skip.includes('code');
  let i = 0;
  await script.runInNewContext({
    URL, URLSearchParams,
    location: {pathname, origin: 'https://wekan.fi', search: settings.search},
    localStorage: {getItem: () => settings.saved},
    navigator: {languages, language: 'fi-FI'},
    NodeFilter: {SHOW_TEXT: 4},
    document: {
      documentElement: root,
      createTreeWalker: () => ({nextNode: () => nodes[i++]}),
      querySelectorAll: selector => selector.startsWith('a[href') ? settings.links || [] :
        selector.startsWith('pre,') ? [code] : [label],
    },
    fetch: async url => {
      requests.push(url);
      if (fetchResult) return fetchResult();
      return {ok: true, json: () => JSON.parse(read(url.slice(1)))};
    },
  });
  return {requests, nodes, label, root, code};
}

test('the site and a nested guide are English before JavaScript runs', () => {
  for (const path of ['index.html', 'docs/Features/Cards/index.html', 'hall-of-fame/index.html']) {
    const html = read(path);
    assert.match(html, /<script defer src="\/i18n\/translate.js"><\/script>/);
    assert.doesNotMatch(html, />Koti</);
  }
  assert.match(read('index.html'), /<b>Home<\/b>/);
  assert.match(read('docs/Features/Cards/index.html'), />Home<\/a>/);
});

test('one Finnish dictionary translates complete labels and keeps unknown English and code', async () => {
  const {requests, nodes, label} = await render(['xx', 'fi-FI', 'fr']);
  assert.deepEqual(requests, ['/i18n/fi.json']);
  assert.deepEqual(nodes.map(n => n.data), [' Koti\n', 'Taulut', 'Listat', 'Kortit', 'Asenna', 'Home page', 'Status']);
  assert.equal(label.title, 'Kortit');
  assert.equal(nodes[0].parentElement.lang, 'fi');
  assert.equal(nodes[5].parentElement.lang, undefined);
});

test('regional catalogs, browser fallback and RTL metadata', async () => {
  assert.deepEqual((await render(['PT_br'])).requests, ['/i18n/pt-BR.json']);
  assert.deepEqual((await render(['zh-SG'])).requests, ['/i18n/zh_SG.json']);
  assert.deepEqual((await render([])).requests, ['/i18n/fi.json']);
  assert.equal((await render(['pt-BR'])).nodes[4].data, 'Instalar');
  assert.equal((await render(['ja'])).nodes[4].data, 'インストール');
  assert.equal((await render(['sw'])).nodes[4].data, 'Sakinisha');
  const {nodes} = await render(['ar']);
  assert.equal(nodes[0].parentElement.lang, 'ar');
  assert.equal(nodes[5].parentElement.dir, undefined);
});

test('English preference, unknown locales, failed requests and empty values preserve English', async () => {
  for (const langs of [['en-GB', 'fi'], ['xx-YY'], ['constructor']]) {
    assert.deepEqual((await render(langs)).requests, []);
  }
  for (const failure of [
    () => { throw Error('offline'); },
    () => ({ok: false}),
    () => ({ok: true, json: () => { throw Error('malformed'); }}),
    () => ({ok: true, json: () => ({Home: ' ', Cards: 123})}),
  ]) {
    const {nodes} = await render(['fi'], failure);
    assert.equal(nodes[0].data, ' Home\n');
    assert.equal(nodes[3].data, 'Cards');
  }
});

test('documentation uses page-specific meanings, shared headings and English code', async () => {
  const texts = ['Press', 'WIP Limits', 'What it is', 'How to use it', 'How to use it'];
  const {nodes, requests} = await render(['fi'], null, '/docs/index.html', texts);
  assert.deepEqual(requests, ['/i18n/fi.json']);
  assert.deepEqual(nodes.map(n => n.data), [
    'Lehdistölle', 'Keskeneräisen työn rajat (WIP)', 'Mistä on kyse', 'Käyttöohje', 'How to use it',
  ]);
  const cards = '/docs/Features/Cards/';
  assert.match(read('docs/Features/Cards/index.html'), /A card is one task or item/);
  const nested = await render(['fi'], null, cards, texts);
  assert.notEqual(nested.nodes[0].data, 'Lehdistölle');
  assert.equal(nested.nodes[1].data, nodes[1].data);
  assert.notEqual((await render(['fi'], null, '/', texts)).nodes[0].data, 'Lehdistölle');
  for (const [locale, heading] of [['de', 'Importieren'], ['es', 'Cómo importar'], ['ja', 'インポート方法']]) {
    const page = await render([locale], null, cards, ['How to import', 'Status']);
    assert.equal(page.nodes[0].data, heading);
  }
});

test('the document follows the WeKan RTL flag while code stays left-to-right', async () => {
  const locales = JSON.parse(fs.readFileSync('i18n/locales.json', 'utf8'));
  for (const [tag, [, rtl]] of Object.entries(locales)) {
    if (!rtl) continue;
    const {root, code} = await render([tag]);
    assert.deepEqual(root, {lang: tag, dir: 'rtl'}, tag);
    assert.equal(code.dir, 'ltr', tag);
  }
  assert.equal((await render(['ar-SA'])).root.dir, 'rtl');
  for (const result of [await render(['en', 'ar']), await render(['fi', 'ar']),
    await render(['he'], () => ({ok: false}))]) {
    assert.equal(result.root.dir, undefined);
  }
  assert.doesNotMatch(read('docs/index.html'), /<html[^>]+dir="rtl"/);
});

test('feature index exposes each sidebar term as a separate translated link', async () => {
  const page = '/docs/Features/Features/';
  const html = read(page.slice(1) + 'index.html');
  const row = html.split('\n').find(line => line.includes('>Right Sidebar</a>'));
  const links = Array.from(row.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g));
  const terms = links.map(match => match[2]);
  assert.deepEqual(terms, ['Right Sidebar', 'members', 'labels', 'filter', 'archive', 'keyboard shortcuts']);
  assert.equal(links[1][1], '/docs/Features/Board-Sidebar/Members/');
  const {nodes} = await render(['fi-FI'], null, page, [...terms, 'Members', 'and', 'Tests:', 'members']);
  assert.deepEqual(nodes.map(node => node.data), [
    'Oikea sivupalkki', 'Jäsenet', 'Tunnisteet', 'Suodatus', 'Arkisto',
    'Pikanäppäimet', 'Jäsenet', 'ja', 'Testit:', 'members',
  ]);
  const locales = JSON.parse(fs.readFileSync('i18n/locales.json', 'utf8'));
  const catalogs = new Set(Object.values(locales).map(([name]) => name));
  for (const name of catalogs) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const label of [...terms.slice(1), 'Members', 'and']) {
      assert.ok(dictionary[label]?.trim(), name + ' missing ' + label);
    }
  }
});

test('IFTTT instructions, table entries and titles follow the browser language', async () => {
  const page = '/docs/Features/Rules/IFTTT/';
  const html = read(page.slice(1) + 'index.html');
  const title = 'IFTTT / Rules (Automation)';
  const example = 'Rule 1: When a card is added to the board -> Add label yellow';
  const labels = [title, title + ' · WeKan Docs', 'add a rule', example, 'add a rule'];
  assert.ok(html.includes('<title>' + labels[1] + '</title>'));
  assert.ok(html.includes('<td>add a rule</td>'));
  assert.ok(html.includes('alt="Navigation menu for the rule dialog"'));
  for (const [locale, add] of [['fi-FI', 'Lisää sääntö'], ['sv', 'Lägg till en regel'],
    ['fr', 'Ajouter une règle'], ['de', 'Regel hinzufügen'], ['es', 'Añadir una regla']]) {
    const {nodes} = await render([locale], null, page + 'index.html', labels);
    assert.notEqual(nodes[0].data, title);
    assert.ok(nodes[1].data.startsWith(nodes[0].data + ' · '));
    assert.equal(nodes[2].data, add);
    assert.notEqual(nodes[3].data, example);
    assert.equal(nodes[4].data, 'add a rule');
  }
  const other = await render(['fi'], null, '/docs/Features/Rules/', [example, 'Rules · WeKan Docs', 'code']);
  assert.equal(other.nodes[0].data, example);
  assert.equal(other.nodes[1].data, 'Säännöt · WeKanin ohjeet');
});

test('compound guide headings reuse existing labels while leaving unknown paths and code intact', async () => {
  const labels = ['Features / Rules', 'IFTTT / Rules (Automation)', 'Rules / Unknown', 'Rules / Cards'];
  const fetch = () => ({ok: true, json: () => ({
    Features: 'Ominaisuudet', Rules: 'Säännöt', Automation: 'Automaatio', Cards: 'Kortit',
  })});
  const result = await render(['fi'], fetch, '/docs/Features/', labels);
  assert.deepEqual(result.nodes.map(n => n.data), [
    'Ominaisuudet / Säännöt', 'IFTTT / Säännöt (Automaatio)', 'Rules / Unknown', 'Rules / Cards',
  ]);
  assert.deepEqual((await render(['fi'], fetch, '/', labels)).nodes.map(n => n.data), labels);
});

test('all non-English browser catalogs can label the IFTTT guide', async () => {
  const locales = JSON.parse(fs.readFileSync('i18n/locales.json', 'utf8'));
  const checked = new Set();
  const heading = 'IFTTT / Rules (Automation)';
  for (const [tag, [name]] of Object.entries(locales)) {
    if (/^en(?:[-_]|$)/.test(name) || checked.has(name)) continue;
    const {nodes} = await render([tag], null, '/docs/Features/Rules/IFTTT/', [heading, 'code']);
    assert.notEqual(nodes[0].data, heading, tag);
    checked.add(name);
  }
  assert.ok(checked.size > 0);
});

test('documentation translates complete arrow paths, preserving unknown paths', async () => {
  const input = ['Board Settings → Export', 'Board Settings → Unlisted', 'code'];
  const {nodes} = await render(['fi'], null, '/docs/', input);
  assert.notEqual(nodes[0].data, input[0]);
  assert.equal(nodes[1].data, input[1]);
});

test('import paths preserve product names and format punctuation', async () => {
  const prefix = 'All Boards → Add Board → Import → Import board';
  const formats = ['CSV / TSV', 'Mail (mbox, .eml)', 'GitHub'];
  const paths = formats.map(format => prefix + ' → ' + format);
  const unknown = prefix + ' → Unknown → More';
  const {nodes} = await render(['fi'], null, '/docs/', [prefix, ...paths, unknown, prefix]);
  assert.notEqual(nodes[0].data, prefix);
  formats.forEach((format, i) => assert.equal(nodes[i + 1].data, nodes[0].data + ' → ' + format));
  assert.equal(nodes.at(-2).data, unknown);
  assert.equal(nodes.at(-1).data, prefix);
});

test('translation reviews distinguish sentence case and keep Git labels scoped', async () => {
  const page = '/docs/Features/Translations/Audit-Evidence/';
  const labels = ['Commit ', ', local commit ', 'Low confidence:', 'Low confidence', 'low confidence'];
  const {nodes} = await render(['fi'], null, page, [...labels, 'code']);
  assert.deepEqual(nodes.slice(0, labels.length).map(node => node.data), [
    'Muutos ', ', paikallinen muutos ', 'Epävarma käännös:', 'Epävarma käännös', 'epävarma käännös',
  ]);
  const {translator} = await import('../js/translate-text.mjs');
  const dictionary = JSON.parse(read('i18n/fi.json'));
  for (const label of labels) {
    assert.equal(translator(dictionary, '/docs/API/')(label), undefined);
  }
});

test('translation review labels preserve dates and stay within the review guides', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const names = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const review = '/docs/Features/Translations/Audit-Evidence/';
  const fields = ['Commit', ', local commit', 'Low confidence:', 'low confidence', 'Low confidence',
    'Earlier translation fix:', 'Vocabulary references:', 'Vocabulary references', 'Evidence',
    'Dated unflagged repair, 2026-09-14, local commit', 'Dated review, 2026-09-14, local commit'];
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const translate = translator(dictionary, review);
    for (const key of fields) {
      const value = translate(key);
      assert.ok(value && value.trim() !== key, name + ' ' + key);
      if (key.startsWith('Dated ')) assert.ok(value.includes('2026-09-14'), name + ' ' + key);
    }
    assert.equal(translator(dictionary, '/docs/API/')('Commit'), undefined, name);
    const article = translator(dictionary, '/hall-of-fame/adminfieldbleed/');
    const detection = article('Detection');
    const verification = article('Verification');
    assert.ok(detection && verification, name);
    assert.notEqual(detection, verification, name);
    assert.ok(translator(dictionary, '/hall-of-fame/assignedbleed/')('Fix:'), name);
    assert.ok(translator(dictionary, '/docs/Features/Menu-Audit-Results/')(
      'Unresolved; individual reproduction required.'), name);
  }
});

test('guide punctuation attaches to inline code and links in both page and search text', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Asana/';
  const english = JSON.parse(fs.readFileSync('i18n/data/en.i18n.json', 'utf8'));
  const fragments = [' Meteor method in\n', ' ' + english['wekan-fi-text-daa3ffb54670c1a69cee']];
  const {nodes} = await render(['fi'], null, page, [...fragments, 'code']);
  const translate = translator(JSON.parse(read('i18n/fi.json')), page);
  assert.match(nodes[0].data, /^\. Tämä Meteor-menetelmä.*\n$/u);
  assert.match(nodes[1].data, /^, saako käyttäjä/u);
  assert.deepEqual(fragments.map(translate), nodes.slice(0, 2).map(node => node.data));
  assert.match(translate('), and asks'), /^\)\. Jos tuonti on sallittu,/u);
  const ca = JSON.parse(read('i18n/ca.json'));
  assert.ok(translator(ca, page)(fragments[0]).startsWith(', un mètode'));
  const article = '/hall-of-fame/clonebleed/';
  assert.equal(translator(ca, article)(fragments[0]), ', un mètode de Meteor definit a\n');
  const rendered = await render(['ca'], null, article, [fragments[0], 'models/import.js']);
  assert.equal(rendered.nodes[0].data, translator(ca, article)(fragments[0]));
  const fi = JSON.parse(read('i18n/fi.json'));
  assert.equal(translator(fi, article)(fragments[0]), ', Meteor-menetelmä tiedostossa\n');
  assert.equal(translator({word: 'sana'}, page)(' word '), ' sana ');
});

test('bulk import keeps words separated after a translated button label', async () => {
  const page = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Asana/';
  const texts = ['Import many boards', ', choose several Asana JSON files, or one ', 'code'];
  for (const [locale, separator] of [['fi', ' valitse'], ['de', ' wählen'], ['fr', ', sélectionnez']]) {
    const {nodes} = await render([locale], null, page, texts);
    assert.notEqual(nodes[0].data, texts[0]);
    assert.ok(nodes[1].data.startsWith(separator), locale);
    assert.ok(nodes[1].data.endsWith(' '), locale);
    assert.equal(nodes[2].data, 'code');
  }
});

test('archive extensions join translated endings only in the relevant guides', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  for (const [locale, ending] of [['fi', '.zip-tiedostoja.'], ['fr', '.zip.'], ['ru', '.zip файлов.']]) {
    const dictionary = JSON.parse(read('i18n/' + locale + '.json'));
    for (const tool of ['Plane', 'Vikunja', 'Leo', 'Tasks-org']) {
      const page = base + tool + '/';
      const {nodes} = await render([locale], null, page, [' files.', 'code']);
      assert.equal('.zip' + nodes[0].data, ending);
      assert.equal(nodes[0].data, translator(dictionary, page)(' files.'));
    }
    // Notion also mentions unrelated files in its archive format description.
    assert.equal(translator(dictionary, base + 'Notion/')(' files.'), undefined);
  }
});

test('Archive arguments and multi-board ZIP instructions use the right file endings', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const args = 'files, directories of files, or';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const archive = dictionary.__docs['@archive-inputs'];
    for (const guide of ['Notion', 'WeKan', 'Plane', 'Vikunja', 'ClickUp', 'Redmine']) {
      const t = translator(dictionary, base + guide + '/');
      const prefix = ({WeKan: 'takes ', ClickUp: 'The arguments are ', Redmine: '('})[guide] || 'It takes ';
      const lead = prefix + args;
      const ending = guide === 'Redmine' ? ' files).' : ' files.';
      const context = lead + ' .zip' + ending;
      const first = t(lead + ' ', {textContent: '.zip'});
      assert.equal(first, archive[lead] + ' ', name + guide);
      const previous = {textContent: '.zip', previousSibling: {textContent: first}};
      const last = t(ending, null, 0, previous);
      assert.equal(last?.trim(), archive[ending.trim()], name + guide);
      assert.equal(t(ending, context, context.length), last, name + guide);
      const sentence = first + '.zip' + last;
      assert.equal(sentence.split('(').length, sentence.split(')').length, name + guide);
      if (guide === 'ClickUp' || guide === 'Redmine') continue;
      const other = 'choose several of those .zip files.';
      const otherEnd = t(' files.', other, other.length);
      previous.previousSibling.textContent = 'choose several of those ';
      assert.equal(t(' files.', null, 0, previous), otherEnd, name + guide);
      if (guide === 'Notion' || guide === 'WeKan') {
        assert.equal(otherEnd, undefined, name + guide);
      } else {
        const separator = guide === 'Plane' ? ': to' : '. To';
        assert.ok(t('is itself one export, so it is one board' + separator +
          ' import several, choose several of those'), name + guide);
        assert.ok(otherEnd, name + guide);
      }
    }
  }
});

test('bulk import summaries join both inline archive extensions', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/External-Tools/';
  const english = require('../i18n/data/en.i18n.json');
  for (const [locale, ending] of [['fi', '-tiedosto'], ['de', '-Datei'], ['ru', ', ']]) {
    const translate = translator(JSON.parse(read('i18n/' + locale + '.json')), page);
    for (const source of ['that holds them, under', english['wekan-fi-text-a0ac0085511230212843']]) {
      assert.ok(translate(' ' + source).startsWith(ending), locale + ' ' + source);
    }
  }
});

test('Veps and Venetian use distinct import page instructions', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/External-Tools/';
  const english = require('../i18n/data/en.i18n.json');
  const source = english['wekan-fi-text-88d263c2f8f0bba090db'];
  const veps = translator(JSON.parse(read('i18n/ve-PP.json')), page);
  const venetian = translator(JSON.parse(read('i18n/ve-CC.json')), page);
  assert.match(veps(source), /tomižen lehtpol/u);
  assert.match(venetian(source), /pàjina de inportasion/u);
});

test('import navigation distinguishes recovery actions and keeps product names', async () => {
  const page = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const products = ['monday.com', 'Rocket.Chat', 'Tasks.org', 'todo.txt', 'Google Keep', 'Microsoft Outlook'];
  const labels = ['Board Settings / Export and Import', 'Import Run Recovery', 'Scrum Import Recovery',
    'When to repeat an import', ...products, 'code'];
  const {nodes} = await render(['fi'], null, page, labels);
  assert.deepEqual(nodes.map(node => node.data), [
    'Tauluasetukset / Vienti ja tuonti', 'Keskeytyneen taulun tuonnin palauttaminen',
    'Keskeytyneen Scrum-tuonnin palauttaminen', 'Milloin tuonti kannattaa toistaa?', ...products, 'code',
  ]);
});

test('file reference translations use the following path in both HTML and search', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const dictionary = JSON.parse(read('i18n/fi.json'));
  const translate = translator(dictionary, '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Asana/');
  const file = 'models/lib/externalParsers.js';
  const creator = 'models/kanboardCreator.js';
  assert.equal(translate(' in ', {textContent: file}), ' tiedostossa ');
  assert.equal(translate(' in ', 'X in ' + file + ')', 5), ' tiedostossa ');
  assert.equal(translate('), which ', {textContent: creator}), '), jonka ');
  assert.equal(translate('), which ', creator + ' writes'), '), jonka ');
  assert.equal(translate('in', {textContent: 'Sync'}), undefined);
  for (const other of ['models/boards.json', 'Node.js', 'bundle.js.map', 'client/header.jade.html', 'https://example.org/a.js']) {
    assert.equal(translate('in', other), undefined, other);
  }
  assert.equal(translate('), which ', {textContent: 'other text'}), undefined);
  assert.equal(translator(dictionary, '/')(' in ', file), undefined);
});

test('import guides preserve parser links and collection names in every language', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const english = JSON.parse(fs.readFileSync('i18n/data/en.i18n.json', 'utf8'));
  const locales = JSON.parse(fs.readFileSync('i18n/locales.json', 'utf8'));
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const parser = english['wekan-fi-text-a2968a80afe4a5c143cf'];
  const writer = english['wekan-fi-text-088c50495181473063d2'];
  for (const name of new Set(Object.values(locales).map(([name]) => name))) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const guide = translator(dictionary, base + 'Asana/');
    assert.ok(guide(parser)?.endsWith('(') && guide(parser).includes('Kanboard'), name);
    const saved = guide(writer);
    for (const term of ['WeKan', 'Boards', 'Swimlanes', 'Lists', 'Cards', 'Checklists',
      'ChecklistItems', 'CardComments', 'Attachments']) {
      assert.ok(saved?.includes(term), name + ' missing ' + term);
    }
    for (const [key, next] of [['in', 'models/lib/externalParsers.js'],
      ['in', 'client/components/boards/chartPlaceholderViews.jade'], ['in', 'imports/i18n/tap.js'],
      ['in', 'settingBody.jade'], ['in', 'build.sh'], ['in', 'api.py'], ['in', 'client/components/main/popup.css'],
      ['), which', 'models/kanboardCreator.js'], [', through', 'EXTERNAL_PARSERS']]) {
      const translate = key === ', through' ? translator(dictionary, base + 'Markdown/') : guide;
      const value = translate(key, {textContent: next});
      assert.ok(value && value !== key, name + ' ' + key);
      assert.equal(translate(key, key + next, key.length), value, name);
      assert.equal(translate(key, {textContent: 'unrelated'}), undefined, name);
    }
  }
});

test('board exports translate ZIP references and preserve file extension boundaries', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const dictionary = JSON.parse(read('i18n/fi.json'));
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const clickUp = translator(dictionary, base + 'ClickUp/');
  const azure = translator(dictionary, base + 'Azure-DevOps/');
  const asana = translator(dictionary, base + 'Asana/');
  const french = JSON.parse(read('i18n/fr.json'));
  assert.equal(translator(french, base + 'Wrike/')('Choose the'), french.__docs['@board-exports']['Choose the']);
  assert.equal(translator(french, base + 'ClickUp/')('Choose the'), french['Choose the']);
  assert.equal(azure('One ', {textContent: '.zip'}), 'Saat yhden arkiston muodossa ');
  assert.equal(azure('One ', 'owner_username'), undefined);
  assert.equal(clickUp('In ', {textContent: 'All Boards'}), 'Siirry WeKanissa kohtaan ');
  assert.equal(clickUp('In ', {textContent: 'ClickUp'}), undefined);
  assert.equal(clickUp(' and choose ', 'other text'), ' ja valitse ');
  const withStep = { ...dictionary, ', choose': 'valitse sitten' };
  assert.equal(translator(withStep, base + 'Taiga/')(' and choose '), ' valitse sitten ');
  assert.equal(translator(withStep, base + 'ClickUp/')(' and choose '), ' ja valitse ');
  assert.equal(asana(' in the ', '.zip.'), ' arkistossa ');
  assert.equal(asana(' in the ', 'sidebar'), undefined);
  assert.equal(clickUp(' with one ', '.csv') + '.csv' + clickUp(' file per board you can export.'),
    '. Siinä on yksi tiedosto (.csv) kutakin vietävissä olevaa taulua kohti.');
  assert.equal(clickUp(' with one ', 'member'), undefined);
  assert.equal(translator(dictionary, '/docs/')(' with one ', '.csv'), undefined);
});

test('Board export instructions keep ZIP and file boundaries in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const root = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const plain = 'downloads, with one file per board you can export: boards you are a member of that are not archived and not templates.';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const t = translator(dictionary, root + 'Markdown/');
    assert.ok(t(plain), name);
    assert.ok(t('One ', {textContent: '.zip'})?.endsWith(' '), name);
    assert.equal(t('One ', {textContent: '.zip'}), t('One ', 'One .zip', 4), name);
    assert.equal(t('One ', 'owner_username'), undefined, name);
    assert.equal(t(' with one ', 'member'), undefined, name);
    for (const [guide, start, middle, extension, end] of [
      ['Redmine', '. It downloads one ', ' with one CSV file per board you can export: boards you are a member of, that are not archived and are not templates.'],
      ['ClickUp', '. This downloads one ', ' with one ', '.csv', ' file per board you can export.'],
      ['Rocket-Chat', 'One ', ' downloads, with one Rocket.Chat ', '.zip', ' per board you can export.'],
      ['Evernote', 'One ', ' downloads, with one ', '.enex', ' file per board you can export.'],
    ]) {
      const translate = translator(dictionary, root + guide + '/');
      const first = translate(start, '.zip');
      const next = translate(middle, extension);
      assert.ok(first?.endsWith(' ') && next, name + guide);
      if (extension) {
        const last = translate(end);
        assert.ok(last, name + guide);
        const sentence = first + '.zip' + next + extension + last;
        assert.equal(sentence.split('(').length, sentence.split(')').length, name + guide);
        assert.ok(!sentence.includes('( ') && !sentence.includes(' )'), name + guide);
      }
    }
    for (const product of ['Forgejo', 'GitLab', 'GitHub', 'Gitea']) {
      const label = 'with one ' + product + ' issues file per board you can export (boards you are a member of, not archived, not templates).';
      assert.ok(translator(dictionary, root + product + '/')(label)?.includes(product), name + product);
    }
  }
});

test('Export notices retain product names and leave filenames in code elements', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const root = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const products = ['Asana', 'Jira', 'Kanboard', 'OpenProject', 'Trello', 'ZenKit',
    'WeKan', 'Nextcloud-Deck', 'Vikunja'];
  const cases = products.map(guide => {
    const path = root + guide + '/';
    const html = read(path.slice(1) + 'index.html');
    const product = ({WeKan: 'WeKan JSON', ZenKit: 'Zenkit', 'Nextcloud-Deck': 'Deck'})[guide] || guide;
    const match = html.match(/>\.zip<\/code>(\s+with\s+one\s+[^<]+?)<code\b[^>]*>([^<]+)<\/code>/u);
    assert.ok(match, guide);
    assert.equal(match[2], guide === 'Vikunja' ? '.zip' : 'skipped.txt', guide);
    return {path, product, text: match[1], filename: match[2]};
  });
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const {path, product, text, filename} of cases) {
      const t = translator(dictionary, path);
      const value = t(text, {textContent: filename});
      assert.ok(value?.includes(product), name + path);
      assert.equal(value.match(/\s+$/u)?.[0], text.match(/\s+$/u)[0], name + path);
      assert.equal(value, t(text, text + filename, text.length), name + path);
      assert.ok(!value.includes(filename), name + path);
    }
    const t = translator(dictionary, root + 'ClickUp/');
    assert.ok(t('. The board downloads as ')?.endsWith(' '), name);
  }
});

test('every import source keeps its name in all translated guides', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const prefix = 'All Boards → Add Board → Import → Import board → ';
  const english = JSON.parse(fs.readFileSync('i18n/data/en.i18n.json', 'utf8'));
  const paths = Object.values(english).filter(label => label.startsWith(prefix));
  assert.ok(paths.some(path => path.endsWith(' → Asana')));
  for (const file of fs.readdirSync('_site/i18n').filter(f => f.endsWith('.json'))) {
    const translate = translator(JSON.parse(read('i18n/' + file)), '/docs/');
    for (const path of paths) {
      const result = translate(path);
      assert.ok(result?.endsWith(' → ' + path.slice(prefix.length)), file + ' ' + path);
    }
  }
});

test('browser matrix keeps page-specific Finnish labels and uses local mode labels elsewhere', async () => {
  const page = '/docs/Browsers/Browser-compatibility-matrix/';
  const labels = ['Browser', 'Mobile', 'Desktop', 'Android Newest', 'Android Yes', 'code'];
  const {nodes} = await render(['fi'], null, page, labels);
  assert.deepEqual(nodes.map(n => n.data), ['Selain', 'Mobiililaitteet', 'Tietokoneet', 'Android, uusin versio', 'Android: Kyllä', 'code']);
  for (const file of fs.readdirSync('_site/i18n').filter(f => f.endsWith('.json'))) {
    const matrix = JSON.parse(read('i18n/' + file)).__docs[page];
    for (const label of labels.slice(0, -1)) assert.ok(matrix[label]?.trim(), file + ' ' + label);
  }
});

test('3D guide and shared import instructions use the selected European catalog', async () => {
  const page = '/docs/Features/Board-Header/Board-Views/3D/';
  const rooms = ['Board View → 3D', 'Check a room before entering', 'Speech bubbles', 'code'];
  const expected = {
    fi: ['Taulunäkymä → 3D', 'Tarkista huoneen tilanne ennen sisäänmenoa', 'Puhekuplat'],
    de: ['Boardansicht → 3D', 'Raum vor dem Betreten prüfen', 'Sprechblasen'],
    sv: ['Tavelvy → 3D', 'Kontrollera ett rum innan du går in', 'Pratbubblor'],
  };
  for (const tag of ['fi-FI', 'de', 'de-DE', 'de-AT', 'de-CH', 'sv-SE']) {
    const result = await render([tag], null, page, rooms);
    assert.deepEqual(result.nodes.map(n => n.data), [...expected[tag.slice(0, 2)], 'code']);
    const label = 'The details of the format, what is kept and how it is tested are below.';
    const other = await render([tag], null, '/docs/Features/', [label, rooms[1], 'code']);
    assert.notEqual(other.nodes[0].data, label);
    assert.equal(other.nodes[1].data, rooms[1]);
  }
});

test('browser language aliases resolve to the intended WeKan catalog', async () => {
  for (const [tag, file] of Object.entries({
    vep: 've-PP', 'vec-IT': 've-CC', vls: 'vl-SS', war: 'wa-RR',
    'uz-Arab': 'uz-AR', 'es-419': 'es-LA', 'zh-MO': 'zh-Hant',
    'ca@valencia': 'ca@valencia', no: 'nb', 'be-BY': 'be',
  })) {
    assert.deepEqual((await render([tag])).requests, ['/i18n/' + file + '.json'], tag);
  }
});

test('website choice overrides browser preferences and accepts only known catalogs', async () => {
  const page = settings => render(['fi'], null, '/', undefined, settings);
  for (const saved of ['lld', 'nap', 'rup', 've-pp']) {
    const file = saved === 've-pp' ? 've-PP' : saved;
    assert.deepEqual((await page({saved})).requests, ['/i18n/' + file + '.json']);
  }
  assert.deepEqual((await page({saved: 'en'})).requests, []);
  assert.deepEqual((await page({saved: 'ar'})).root, {lang: 'ar', dir: 'rtl'});
  assert.deepEqual((await page({saved: 'constructor'})).requests, ['/i18n/fi.json']);
  assert.deepEqual((await page({search: '?lang=../bad'})).requests, ['/i18n/fi.json']);
  assert.deepEqual((await page({search: '?lang=lld'})).requests, ['/i18n/lld.json']);
  assert.deepEqual((await page({saved: 'lld', search: '?lang='})).requests, ['/i18n/fi.json']);
});

test('language guide explains profile preference in the translated instructions', async () => {
  const guide = '/docs/Features/Translations/Language-Popup/';
  const source = 'A saved profile language always wins over the browser\'s preferences.';
  for (const locale of 'fi sv de de-DE de-AT de-CH fr fr-BE fr-CH fr-FR es it pt pt-PT nl nl-NL vl-SS pl pl-PL da nb cs cs-CZ'.split(' ')) {
    const {nodes} = await render([locale], null, guide, ['Change language popup', source, 'code']);
    assert.notEqual(nodes[0].data, 'Change language popup', locale);
    assert.notEqual(nodes[1].data, source, locale);
  }
});

test('shared guide headings and import and export instructions render in every non-English catalog', async () => {
  const locales = require('../i18n/locales.json');
  const english = require('../i18n/data/en.i18n.json');
  const deadline = english['wekan-fi-text-b950b838e4e2e93d853c'];
  const importChecks = english['wekan-fi-text-7ffa1216803499737350'];
  const guard = english['wekan-fi-text-3904e6eb2d2f0dd9adcb'];
  const permissions = english['wekan-fi-text-daa3ffb54670c1a69cee'];
  const exportAccess = english['wekan-fi-text-2954aa439fecaf9116bb'];
  const documentLimit = english['wekan-fi-text-1d1180473bbccf1d04aa'];
  const lossLimit = english['wekan-fi-text-46fc0de6822b622d4822'];
  const labels = [
    english['wekan-fi-text-d8389c7f2262ffe29e2c'],
    english['wekan-fi-text-76405cd9f0df34b22a82'],
    'From a script:', 'Many boards at once', 'In WeKan:',
    'How long an import may take', 'The loss report', deadline,
    importChecks, guard, permissions, exportAccess,
    'The numbers every import has, this one included:', 'Every document',
    ': at most 500 files and 200 MB together (', ': at most 200 boards from one file (',
    documentLimit, lossLimit,
    'Old status reports', 'Technical details and links', 'Related', 'See also',
    'Related files', 'Who sees it', 'Prerequisites', 'Usage', 'Where to find it',
    'Files and tests', 'Verification', 'Result example', 'How to import',
    'How to import many boards at once', 'How to export', 'How to export all boards at once',
    'Format details', 'What is kept', 'What is not kept', 'How it is built and tested',
    'Files', 'Troubleshooting',
  ];
  const guide = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Asana/';
  const tested = new Set();
  for (const [tag, [name]] of Object.entries(locales)) {
    if (/^en(?:[-_]|$)/.test(name) || tested.has(name)) continue;
    tested.add(name);
    const {nodes} = await render([tag], null, guide, [...labels, labels[0]]);
    for (const [i, source] of labels.entries()) {
      // Afrikaans and Volapük use the same preposition as English here.
      if (source === 'In WeKan:' && ['af', 'af_ZA', 'vo'].includes(name)) {
        const dictionary = JSON.parse(read('i18n/' + name + '.json'));
        assert.equal(dictionary.__docs['*'][source], source);
        assert.equal(nodes[i].data, source);
        continue;
      }
      assert.ok(nodes[i].data.trim() && nodes[i].data !== source, name + ' missing ' + source);
      if (source.startsWith(': at most') || source === documentLimit || source === lossLimit) {
        const value = nodes[i].data;
        const numbers = text => text.match(/\d+/g);
        // Some languages describe the character limit before the entry count.
        if (source === lossLimit) {
          assert.deepEqual(numbers(value).sort(), numbers(source).sort(), name);
          assert.match(value, /[0-9][^0-9]*N[^0-9]*$/u, name);
        } else {
          assert.deepEqual(numbers(value), numbers(source), name);
        }
        if (source.includes(' MB')) assert.match(value, /(?:MB|МБ|Mt|Mo)/u, name);
        assert.ok(value.trimEnd().endsWith('('), name);
      }
      if (source === deadline) {
        // Check the settings and link boundary without counting digits in local spellings.
        assert.match(nodes[i].data, /(?<!\d)120[ ,.\u00a0]000 (ms|мс).*?(?<!\d)0(?!\d).*?(?<!\d)500 \1.*\($/u, name);
      }
    }
    // The security module link sits between these two text nodes.
    assert.match(nodes[labels.indexOf(importChecks)].data, /→.*\($/u, name);
    assert.match(nodes[labels.indexOf(guard)].data, /^\)/u, name);
    // The export rules close the route link and introduce the access check link.
    assert.match(nodes[labels.indexOf(exportAccess)].data, /^\).+\($/u, name);
    assert.match(nodes[0].data, /REST/, name);
    assert.match(nodes[4].data, /WeKan/, name);
    assert.equal(nodes.at(-1).data, labels[0]);
    const kept = nodes[labels.indexOf('What is kept')];
    const omitted = nodes[labels.indexOf('What is not kept')];
    assert.notEqual(kept.data, omitted.data, name + ' must distinguish retained and omitted data');
  }
});

test('All non-English guides translate the archive menu and common instructions', async () => {
  const locales = JSON.parse(fs.readFileSync('i18n/locales.json', 'utf8'));
  const headings = [
    'In WeKan, go to', 'In WeKan, open the board, then',
    'On the import page, under', 'How long an import may take', 'The loss report',
    'On the import page, choose', 'On the import page, choose the app under', ', then under',
    ', open the sidebar and choose', 'All Boards → sidebar → Export all boards', 'sidebar',
    'Open the board, its right sidebar, then', 'Open the sidebar and select',
    "Open the board's right sidebar →",
    'On the import page, select', ', open the page sidebar and choose',
    'Open a board, its right sidebar, then', 'Open the right sidebar →',
    'Admin Panel → Problems → Recovery', 'Board Settings → Export',
    'The details of the format, what is kept and how it is tested are below.',
    'Read the loss report on the import page. It is also kept in',
    'The loss report lists:',
    'The import reports these in the loss report:',
    'The import reports these on the loss report:',
    'The import reports these on the loss report, rather than dropping them silently:',
    'Many boards at once', 'From a script:', 'In WeKan:', 'The tests that pin it:',
    'The limits and conversions of this format, from its own code:', 'on Wikipedia.',
  ];
  const guide = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Asana/';
  const tested = new Set();
  for (const [tag, [name]] of Object.entries(locales)) {
    if (/^en(?:[-_]|$)/.test(name) || tested.has(name)) continue;
    tested.add(name);
    const {nodes} = await render([tag], null, guide, [...headings, 'How to import']);
    for (const [i, source] of headings.entries()) {
      // In Afrikaans and Volapük this phrase has the same spelling as in English.
      if (source === 'In WeKan:' && ['af', 'af_ZA', 'vo'].includes(name)) {
        const dictionary = JSON.parse(read('i18n/' + name + '.json'));
        assert.equal(dictionary.__docs['*'][source], source, name);
        assert.equal(nodes[i].data, source, name);
      } else {
        assert.notEqual(nodes[i].data, source, name + ' missing ' + source);
      }
    }
    const rulesPrompt = "Open a board's right sidebar, click";
    const rules = await render([tag], null, '/docs/Features/Rules/', [rulesPrompt, rulesPrompt]);
    assert.notEqual(rules.nodes[0].data, rulesPrompt, name);
    assert.equal(rules.nodes[1].data, rulesPrompt, name);
    const route = nodes[headings.indexOf('All Boards → sidebar → Export all boards')].data;
    assert.equal(route.split('→').filter(part => part.trim()).length, 3, name);
    assert.ok(nodes[headings.indexOf("Open the board's right sidebar →")].data.endsWith('→'), name);
    assert.equal(nodes.at(-1).data, 'How to import');
  }
});

test('file headings use the file management vocabulary', async () => {
  const expected = {
    sv: 'filer', da: 'filer', nb: 'filer', nl: 'bestanden', 'et-EE': 'failid',
    hu: 'fájlok', el: 'αρχεία', uk: 'файли', 've-PP': 'failad', fi: 'Tiedostot',
  };
  for (const [locale, files] of Object.entries(expected)) {
    const {nodes} = await render([locale], null, '/docs/API/Optional-APIs/', ['Files', 'code']);
    assert.equal(nodes[0].data, files, locale);
  }
});

test('European disclosure credits preserve reporter names, advisory IDs and link spacing', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const sources = Object.values(require('../i18n/data/en.i18n.json'));
  const prefix = 'Coordinated disclosure via GitHub Security Advisory';
  const numbered = sources.filter(text => text.startsWith(prefix + ' GHSA-'));
  assert.ok(numbered.length >= 15);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), '/hall-of-fame/');
    for (const source of numbered) {
      const result = t(source);
      assert.ok(result && result !== source, name + ' ' + source);
      assert.deepEqual(result.match(/GHSA-[a-z0-9-]+/gu), source.match(/GHSA-[a-z0-9-]+/gu), name);
    }
    for (const label of [prefix, 'Report received from Char0n1507 through GitHub Security Advisory']) {
      const text = t(label + ' ');
      assert.ok(text && text !== label + ' ' && text.endsWith(' '), name);
      assert.equal(text.includes('Char0n1507'), label.includes('Char0n1507'), name);
    }
    for (const user of ['Morro888', 'kinetics-security', 'cybervuln2077']) {
      const source = user + ' submitted a private security advisory with a reproduction and a suggested fix.';
      assert.ok(t(source) && t(source) !== source, name);
      assert.equal(t(source).split(user).length, 2, name + ' ' + user);
    }
  }
});

test('European private reports retain names and the reviewed version around links', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), '/hall-of-fame/');
    const summary = t('Privately reported 8 issues reviewed against WeKan v9.95.0. Later submitted as GitHub Security Advisory ');
    assert.match(summary, /\b8\b/u, name);
    assert.match(summary, /WeKan v9\.95\.0.*GitHub Security Advisory $/u, name);
    assert.match(t(', with the details, a proof of concept and a suggested fix.'), /^[.,] .+\.$/u, name);
    assert.match(t(', with a suggested fix'), /^, .+/u, name);
    assert.match(t('), who reviewed 8 issues against WeKan '), /^\).*\b8\b.*WeKan $/u, name);
    for (const user of ['meifukun', 'koyokr']) {
      const phrase = t('Reported privately by ' + user + ' (');
      assert.ok(phrase?.endsWith(user + ' ('), name);
    }
    for (const user of ['tsurutanmen', 'Javier García Herrera', 'ccsimplyspolit', 'bhaswanthc', 'zachariah-mithani']) {
      const phrase = t('Reported privately by ' + user + ' through GitHub Security Advisory ');
      assert.equal(phrase.split(user).length, 2, name + ' ' + user);
      assert.ok(phrase.endsWith('GitHub Security Advisory '), name);
    }
  }
});

test('European disclosure reports distinguish release fixes from an earlier OIDC fix', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), '/hall-of-fame/casbleed/');
    const fixed = t('Fixed at the ');
    const release = t('upcoming WeKan release');
    assert.match(t(' (commit '), /^ \(.+ $/u, name);
    assert.equal(t('. Fixed at the '), '. ' + fixed, name);
    assert.equal(t('Fixed at the upcoming WeKan release'), fixed + release, name);
    assert.equal(t('Fixed at the upcoming WeKan release.'), fixed + release + '.', name);
    const local = t(') on local self-hosted instances only. Fixed at the ');
    const later = t(') on local self-hosted instances only, and later submitted as ');
    assert.match(local, /^\) .+ $/u, name);
    assert.ok(local.endsWith(fixed), name);
    assert.match(later, /^\) .+ $/u, name);
    assert.notEqual(local, later, name);
    const earlier = t('. When the report arrived, the race was already fixed by #4897; a source guard keeps it fixed.');
    assert.deepEqual(earlier.match(/#\d+/gu), ['#4897'], name);
  }
});

test('Hall of Fame pages in every non-English catalog keep advisory names and CVE identifiers', async () => {
  const locales = JSON.parse(fs.readFileSync('i18n/locales.json', 'utf8'));
  const page = '/hall-of-fame/adminbleed/';
  const title = 'WeKan — Hall of Fame / AdminBleed';
  const labels = [
    'Back to Hall of Fame Contents', 'Back to WeKan Website', 'CVE requested',
    'upcoming WeKan release', 'Fixed at', 'Responsible Security Disclosure by',
    'More details', 'Vulnerability name', 'Responsible Security Disclosure',
    'CVE Hall of Fame', 'WeKan — CVE Hall of Fame', 'Stars', 'Process', 'Vulnerabilities',
    'Source fix and regression coverage', '(CVE requested) was reported by', 'How the fix works',
    'Moderate severity. Fix prepared for the upcoming release.',
    'Did send detailed report!', 'Did send detailed report with PoC!',
    'Did send detailed report with full PoC!',
  ];
  const tested = new Set();
  for (const [tag, [name]] of Object.entries(locales)) {
    if (/^en(?:[-_]|$)/.test(name) || tested.has(name)) continue;
    tested.add(name);
    const {nodes} = await render([tag], null, page, [...labels, title, 'CVE-2025-1234', title]);
    for (const [i, source] of labels.entries()) {
      assert.notEqual(nodes[i].data, source, name + ' missing ' + source);
      assert.equal(nodes[i].data.includes('PoC'), source.includes('PoC'), name + ' ' + source);
      for (const term of ['WeKan', 'CVE']) {
        if (source.includes(term)) assert.ok(nodes[i].data.includes(term), name + ' ' + source);
      }
    }
    const reports = nodes.slice(labels.length - 3, labels.length).map(node => node.data);
    assert.equal(new Set(reports).size, 3, name + ' must distinguish the three report types');
    assert.equal(nodes.at(-3).data, 'WeKan — ' + JSON.parse(read('i18n/' + name + '.json'))['Hall of Fame'] + ' / AdminBleed');
    assert.equal(nodes.at(-2).data, 'CVE-2025-1234');
    assert.equal(nodes.at(-1).data, title);
  }
  const {nodes} = await render(['fi'], null, '/', [title, 'code']);
  assert.equal(nodes[0].data, title);
});

test('Hall of Fame columns refer to stars and vulnerabilities', async () => {
  for (const [tag, stars, vulnerabilities] of [
    ['se', 'Násttit', 'Sihkarvuođaváilevašvuođat'],
    ['fo', 'Stjørnur', 'Trygdarveikleikar'],
    ['cy', 'Sêr', 'Gwendidau diogelwch'],
    ['fi', 'Tähdet', 'Haavoittuvuudet'],
  ]) {
    const {nodes} = await render([tag], null, '/hall-of-fame/', ['Stars', 'Vulnerabilities', 'code']);
    assert.deepEqual(nodes.map(node => node.data), [stars, vulnerabilities, 'code']);
  }
});

test('documentation menu uses translated UI labels without changing guide URLs', async () => {
  const {region} = await import('../releases/translation-regions.mjs');
  const locales = JSON.parse(fs.readFileSync('i18n/locales.json', 'utf8'));
  const guide = '/docs/Features/DragDrop/Drag-Drop/';
  const menu = read(guide.slice(1) + 'index.html');
  const links = {
    'DeveloperDocs': 'Developer Documentation',
    'FAQ/Press': 'News about WeKan',
    'Features/Admin-Panel/People/E-mail': 'Email',
    'Features/Board-Sidebar/Board-Settings/Import-Export': 'Import / Export',
    'Features/Cards/Cover': 'Cover image',
    'Features/Cards/CustomFields': 'Custom Fields',
    'Features/DragDrop': 'Drag and drop',
    'Features/Lists/WipLimit': 'WIP Limits',
    'Features/Login-Page/Passwordless': 'Passwordless login',
    'Features/Login-Page/Two-Factor-Authentication': 'Two-Factor Authentication',
    'Features/Multi-Selection': 'Multi-Selection',
    'Features/Pages/Starred': 'Bookmarks',
  };
  for (const [path, label] of Object.entries(links)) {
    assert.ok(menu.includes('href="/docs/' + path + '/">' + label + '</a>'), path);
  }
  const texts = [...Object.values(links), 'Linked Cards', 'Touch screen support',
    'Grab the item (or its drag handle, when handles are shown) and move it.',
    'Drop it between two others; a list moved to another swimlane on a touch screen asks for confirmation first.',
    'to undo a move you did not mean.', 'Press'];
  const tested = new Set();
  for (const [tag, [name]] of Object.entries(locales)) {
    if (region(name) !== 'Europe' || tested.has(name)) continue;
    tested.add(name);
    const {nodes} = await render([tag], null, guide, [...texts, 'Ctrl+Z']);
    for (const [i, source] of texts.entries()) {
      assert.notEqual(nodes[i].data, source, name + ' missing ' + source);
    }
    assert.equal(nodes.at(-1).data, 'Ctrl+Z');
    assert.ok(nodes[1].data.includes('WeKan'), name + ' news link');
    if (name === 'de') assert.equal(nodes.at(-2).data, 'Mit');
  }
});

test('drag handle instructions separate the setting label and explain local storage', async () => {
  const guide = '/docs/Features/DragDrop/Drag-Drop/';
  const english = require('../i18n/data/en.i18n.json');
  const storage = Object.values(english).find(text => text.startsWith('method), so it follows the user'));
  assert.ok(storage);
  const label = 'Show desktop drag handles';
  const after = ') in the header bar, or the same entry in the member menu, to enable drag handles';
  for (const locale of ['fi', 'de', 'sv']) {
    const {nodes} = await render([locale], null, guide, [label, after, storage, 'toggleDesktopDragHandles']);
    assert.notEqual(nodes[0].data, label);
    assert.match(nodes[1].data, /^\s+\S/);
    assert.notEqual(nodes[2].data, storage);
    assert.ok(nodes[2].data.includes('localStorage'));
    assert.equal(nodes[3].data, 'toggleDesktopDragHandles');
  }
});

test('search links keep URL language overrides without copying unrelated parameters', async () => {
  const search = new vm.Script(read('search/search.js'));
  for (const [query, selected, suffix] of [
    ['?lang=fi&other=private', 'fi', '?lang=fi'],
    ['?lang=fr-fr', 'fr', '?lang=fr'],
    ['?lang=', '', '?lang='],
    ['?lang=../bad', '', ''],
    ['?other=private', 'sv', ''],
  ]) {
    const links = [];
    const elements = new Map();
    const get = id => {
      if (!elements.has(id)) elements.set(id, {
        addEventListener(event, callback) { this[event] = callback; },
        replaceChildren() {}, append() {},
      });
      return elements.get(id);
    };
    get('site-search').open = true;
    get('site-language').value = selected;
    get('search-query').value = 'Import';
    let run;
    search.runInNewContext({
      document: {
        getElementById: get,
        createElement(tag) {
          const element = {append() {}};
          if (tag === 'a') links.push(element);
          return element;
        },
      },
      location: {search: query}, URLSearchParams,
      clearTimeout() {}, setTimeout(callback) { run = callback; },
      Worker: class {
        postMessage({id}) {
          const hit = {path: '/docs/Import test/', title: 'Import', snippet: 'Import'};
          this.onmessage({data: {id, hits: Array(21).fill(hit)}});
        }
      },
    });
    get('search-query').input();
    await run();
    get('search-more').click();
    assert.equal(links.length, 21);
    for (const link of links) assert.equal(link.href, '/docs/Import%20test/' + suffix);
  }
});

test('Excel guide places the localized noun before the file extension only on that page', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const dictionary = JSON.parse(read('i18n/fi.json'));
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const excel = translator(dictionary, base + 'Excel/');
  assert.equal(excel('. The ') + '.xlsx' + excel(' file downloads.'), '. Tiedosto ladataan muodossa .xlsx.');
  assert.equal(excel('one ') + '.xlsx' + excel(' workbook'), 'yhden työkirjan muodossa .xlsx.');
  const asana = translator(dictionary, base + 'Asana/');
  assert.equal(asana('Under ', {textContent: 'JSON'}), 'Kohdassa ');
  assert.equal(asana('Under ', 'Under Select what to include:', 6), 'Kohdassa ');
  assert.equal(asana('Under ', {textContent: 'JSONPath'}), undefined);
  assert.equal(asana('Under ', {textContent: 'Options'}), undefined);
  assert.equal(translator(dictionary, '/docs/API/')('Under ', {textContent: 'JSON'}), undefined);
  for (const fragment of ['one', 'workbook', 'Under', 'file downloads.']) {
    assert.equal(asana(fragment), undefined);
  }
});

test('Chuvash Excel worksheet instructions use Cyrillic letters', () => {
  const {__docs, ...dictionary} = JSON.parse(read('i18n/cv.json'));
  for (const prefix of ['Each sheet is named', ', are replaced', 'in which each board']) {
    const text = Object.entries(dictionary).find(([key]) => key.startsWith(prefix))?.[1];
    assert.match(text, /[ӑӗҫ]/u);
    assert.doesNotMatch(text, /[ăĕç]/u);
  }
});

test('data inventory translates column labels, totals and split category lists', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const names = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const page = '/docs/Compliance/Data-Inventory/';
  const columns = ['Collection', 'Categories', 'Subject field', 'Purpose', 'Legal basis hint',
    'Retention', 'Erasure', 'Where', 'Notes'];
  const categories = ['identity', 'contact', 'network', 'usage', 'content', 'health', 'financial', 'auth', 'none'];
  const summary = read(page.slice(1) + 'index.html').match(
    /<strong>(\d+ collections)<\/strong>(, \d+ of them with personal data\.)/u);
  assert.ok(summary, 'Missing data inventory totals');
  const totals = summary.slice(1);
  const lists = ['usage, content', 'identity, contact, network, auth, usage', ', identity, contact', 'usage,'];
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    for (const label of [...columns, ...categories, ...totals, 'Health data', 'Financial data',
      'anonymize', 'consent', 'legal obligation']) {
      const value = translate(label);
      assert.ok(value && value.trim() && value.trim() !== label, name + ' ' + label);
    }
    for (const total of totals) {
      assert.deepEqual(translate(total).match(/\d+/gu), total.match(/\d+/gu), name);
    }
    for (const list of lists) {
      assert.equal(translate(list), list.replace(/[a-z]+/g, part => translate(part)), name + ' ' + list);
    }
  }
  for (const locale of ['ar', 'ja', 'sw']) {
    const labels = [...totals, ...columns, ...lists];
    const {nodes} = await render([locale], null, page, [...labels, 'accessibilitySettings']);
    const translate = translator(JSON.parse(read('i18n/' + locale + '.json')), page);
    assert.deepEqual(nodes.map(node => node.data), [...labels.map(label => translate(label)), 'accessibilitySettings']);
  }
});

test('data inventory keeps attachment settings and billing exceptions distinct', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const names = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const page = '/docs/Compliance/Data-Inventory/';
  const labels = [
    'board lifetime; soft-deleted ones purged after the retention period (0 = keep) (ATTACHMENTS_RETENTION_DAYS (Admin Panel / Attachments / Retention))',
    'until the worker stops or 24 hours of inactivity',
    'valid for 24 hours and cleaned up hourly',
    'body removed when sent/cancelled; metadata compacted after 30 days (EMAIL_RECEIPT_METADATA_DAYS)',
    '1000 newest entries per user and board',
    'until the account is deleted; sign-in address entries 365 days (LOGIN_ADDRESS_RETENTION_DAYS)',
    'as the attachments row (ATTACHMENTS_RETENTION_DAYS (Admin Panel / Attachments / Retention))',
    'card lifetime; invoiced entries kept',
    'until deleted (kept after the board is deleted: invoices are records)',
    'until a board admin changes it',
    'until deleted by the member, or with the board',
    'board lifetime; invoiced ones kept as records after the board is deleted',
  ];
  const tokens = value => (value.match(/[A-Z_]{4,}|\d+/g) || []).sort();
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const messages = labels.map(label => {
      const value = translate(label);
      assert.ok(value && value.trim() && value !== label, name + ' ' + label);
      assert.deepEqual(tokens(value), tokens(label), name + ' ' + label);
      return value;
    });
    assert.equal(new Set(messages).size, labels.length, name);
  }
});

test('data inventory keeps retention intervals, settings and expiry fields intact', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const names = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const page = '/docs/Compliance/Data-Inventory/';
  const labels = [
    'until changed', 'until migrated or deleted', 'card lifetime', 'instance lifetime',
    'attachment lifetime', 'list lifetime', 'until deleted (no TTL by design)', 'TTL at expiresAt',
    'one row, overwritten', 'not stored', 'single document', 'permanent', '1 day',
    '365 days (0 keeps it) (ADMIN_AUDIT_RETENTION_DAYS)', '400 days (HISTORY_DAYS)',
    '2 days (collectionTTL 172800 s)', 'as the audit log: 365 days (0 keeps it) (ADMIN_AUDIT_RETENTION_DAYS)',
    '30 days (TTL on at)', '90 days (EVENTLOG_RETENTION_DAYS)', '30 days (TTL on startedAt)',
    '365 days (LOGIN_ADDRESS_RETENTION_DAYS)', 'compacted after 30 days (EMAIL_RECEIPT_METADATA_DAYS)',
    'until account erasure', 'until the board is deleted', 'until deleted (not removed with the board)',
    'until deleted (no cleanup found)',
  ];
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    for (const label of labels) {
      const value = translate(label);
      assert.ok(value && value.trim() && value !== label, name + ' ' + label);
      for (const token of label.match(/collectionTTL|expiresAt|startedAt|(?<=on )at|[A-Z_]{3,}/g) || []) {
        assert.ok(value.includes(token), name + ' ' + token);
      }
      if (/\d/.test(label)) {
        assert.deepEqual(value.match(/\d+/g).sort(), label.match(/\d+/g).sort(), name + ' ' + label);
      }
    }
    assert.notEqual(translate('until the board is deleted'),
      translate('until deleted (not removed with the board)'), name);
  }
});

test('data inventory preserves the erasure mode, collection and retention setting', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const names = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const page = '/docs/Compliance/Data-Inventory/';
  const compact = english['wekan-fi-text-08771b15adaafab8d9d8'];
  const activity = english['wekan-fi-text-50e726f6537f2c83a6cf'];
  const labels = ['defined:', '; retention:', '; erasure:', '; erasure: n/a', 'keep-pseudonymous',
    'contract', 'legitimate interest', 'board lifetime', 'until deleted', 'until deleted (no retention)',
    compact, activity, 'Retention', 'Erasure', 'n/a'];
  for (const locale of ['ja', 'ar', 'ro']) {
    const {nodes} = await render([locale], null, page, [...labels, 'models/actions.js']);
    const translate = translator(JSON.parse(read('i18n/' + locale + '.json')), page);
    assert.deepEqual(nodes.map(node => node.data), [...labels.map(label => translate(label)), 'models/actions.js']);
  }
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    for (const label of labels) {
      const value = translate(label);
      assert.ok(value && value.trim() && value.trim() !== label, name + ' ' + label);
    }
    assert.notEqual(translate('; erasure:'), translate('; erasure: n/a'), name);
    assert.notEqual(translate('contract'), translate('legitimate interest'), name);
    assert.ok(translate('keep-pseudonymous').includes('keep-pseudonymous'), name);
    assert.ok(translate(activity).includes('activities'), name);
    assert.ok(translate(compact).includes('SYNC_RECEIPT_METADATA_DAYS'), name);
    assert.ok(translate(compact).includes('90'), name);
  }
});

test('the location heading in data inventory does not translate a condition in prose', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const dictionary = JSON.parse(read('i18n/fi.json'));
  const inventory = translator(dictionary, '/docs/Compliance/Data-Inventory/');
  assert.equal(inventory('Where'), 'Missä');
  assert.equal(inventory(' where '), undefined);
  assert.equal(translator(dictionary, '/')('Where'), undefined);
});

test('guide menu paths preserve product names and require every choice to be known', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const dictionary = JSON.parse(read('i18n/fi.json'));
  const translate = translator(dictionary, '/docs/');
  const sprints = 'Board View → Scrum → Sprints';
  assert.equal(translate(sprints), 'Taulunäkymä → Scrum → Sprintit');
  assert.equal(translate('Admin Panel → People → Organizations / Teams'),
    'Hallintapaneeli → Ihmiset → Organisaatiot / Tiimit');
  assert.equal(translate('All Boards → Duplicate'), 'Kaikki taulut → Monista');
  assert.equal(translate('Card → Move / Unknown XYZ'), undefined);
  assert.equal(translator(dictionary, '/')(sprints), undefined);
  dictionary.__docs['/docs/'] = { [sprints]: 'Sprintit taululla' };
  assert.equal(translator(dictionary, '/docs/')(sprints), 'Sprintit taululla');
});

test('report instructions join bold labels without changing unrelated scan controls', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const dictionary = JSON.parse(read('i18n/fi.json'));
  const root = '/docs/Features/Admin-Panel/Problems/';
  const translate = translator(dictionary, root + 'Recovery/');
  const sentence = (...parts) => parts.map(text => translate(text) || text).join('');
  assert.equal(sentence('Click the ', 'Problems', ' tab.'), 'Valitse välilehti Ongelmat.');
  assert.equal(sentence('In the left menu, under ', 'Reports', ', click ', 'API'),
    'Valitse vasemman reunan valikosta kohta Raportit ja napsauta kohtaa API');
  const scan = translator(dictionary, root + 'Data-Health/');
  assert.equal(scan(', click ') + 'Aloita', ', napsauta Aloita');
  assert.equal(scan('Click the '), 'Napsauta ');
});

test('Venetian and Veps use distinct administrator instructions despite the shared ve prefix', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const login = locale => translator(JSON.parse(read('i18n/' + locale + '.json')),
    '/docs/Features/Admin-Panel/Problems/RAM-usage/')('Log in as a site administrator.');
  assert.equal(login('ve-CC'), 'Intra cofà aministrador del sito.');
  assert.equal(login('ve-PP'), 'Kirjutagas sizo saitan administratoran.');
});

test('language links accept every WeKan catalog filename and distinguish vec and vep', async () => {
  const catalogs = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const links = [...catalogs].map(name => [name, name]);
  links.push(['vec', 've-CC'], ['vep', 've-PP']);
  for (const [parameter, name] of links) {
    const search = '?lang=' + encodeURIComponent(parameter);
    const page = await render(['fi'], null, '/', undefined, {search, saved: 'sv'});
    const expected = /^en([-_]|$)/.test(name) ? [] : ['/i18n/' + name + '.json'];
    assert.deepEqual(page.requests, expected, parameter);
  }
});

test('the importer phrase applies only before the EXTERNAL_PARSERS identifier', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const translate = translator(JSON.parse(read('i18n/fi.json')),
    '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Markdown/');
  const phrase = ', through ';
  assert.equal(translate(phrase, {textContent: 'EXTERNAL_PARSERS'}), ', jossa käytetään ');
  assert.equal(translate(phrase, phrase + 'EXTERNAL_PARSERS in models/', phrase.length), ', jossa käytetään ');
  assert.equal(translate(phrase, {textContent: 'EXTERNAL_PARSERS_OTHER'}), undefined);
  assert.equal(translate(phrase, 'the browser'), undefined);
  assert.equal(translate(phrase), undefined);
});

test('the split article before Map members translates only in its import step', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const dictionary = JSON.parse(read('i18n/fi.json'));
  const guide = translator(dictionary, '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Todoist/');
  assert.equal(guide('. A ', {textContent: 'Map members'}), '. Seuraavassa vaiheessa ');
  assert.equal(guide('. A ', '. A Map members step', 4), '. Seuraavassa vaiheessa ');
  assert.equal(guide('. A ', {textContent: 'Map membership'}), undefined);
  assert.equal(guide('. A ', 'new board'), undefined);
  assert.equal(guide('. A '), undefined);
  assert.equal(translator(dictionary, '/docs/')('. A ', 'Map members'), undefined);
});

test('European 3D guides retain direction arrows, localized menu paths and image descriptions', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const en = require('../i18n/data/en.i18n.json');
  const page = '/docs/Features/Board-Header/Board-Views/3D/';
  const headings = [...read(page.slice(1) + 'index.html').matchAll(/<h[23] id="[^"]+">([^<]+)<\/h[23]>/gu)];
  assert.ok(headings.length >= 14);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const room = translator(dictionary, page);
    const alt = room('WeKan 3D board view');
    assert.ok(alt?.includes('3D') && alt.includes('WeKan'), name);
    const directions = room(en['wekan-fi-text-85674813fe12e70c5f4c']);
    assert.deepEqual(directions.match(/[↑↓←→]/gu), ['↑', '↓', '←', '→'], name);
    for (const [, heading] of headings) {
      const scoped = dictionary.__docs[page][heading];
      assert.ok(room(heading) || scoped === heading, name + ' ' + heading);
    }
    assert.equal(translator(dictionary, '/docs/')('Speech bubbles'), undefined, name);
  }
});

test('European guides translate shared link and test labels in their page context', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const admin = '/docs/Features/Admin-Panel/';
  const examples = [
    ['/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Taiga/',
      'See also the', 'format coverage table', 'creates the board.'],
    [admin + 'Problems/Boards-Report/', 'Kanban board'],
    [admin + 'Admin-Panel-URLs/', 'Node test'],
    [admin + 'People/E-mail/', 'and the browser test'],
    [admin + 'People/Login/', 'and the browser tests'],
    ['/hall-of-fame/archivebleed/', 'Unit tests in'],
  ];
  for (const [path, ...labels] of examples) {
    const html = read(path.slice(1) + 'index.html').replace(/\s+/gu, ' ');
    for (const label of labels) assert.ok(html.includes(label), path + ' ' + label);
  }
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const [path, ...labels] of examples) {
      const translate = translator(dictionary, path);
      for (const label of labels) assert.ok(translate(label), name + ' ' + label);
    }
  }
});

test('All non-English guides translate all card, list and swimlane menu headings and titles', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const headings = [];
  for (const section of ['Cards', 'Lists', 'Swimlanes']) {
    const dir = 'docs/Features/' + section;
    for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.md'))) {
      const title = fs.readFileSync(dir + '/' + file, 'utf8').split('\n')[0].slice(2);
      if (title.includes(' menu / ')) headings.push(['/' + dir + '/' + file.slice(0, -3) + '/', title]);
    }
  }
  assert.ok(headings.length >= 19);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const [path, title] of headings) {
      const t = translator(dictionary, path);
      const label = t(title);
      assert.ok(label && t(title + ' · WeKan Docs')?.startsWith(label + ' · '), name + ' ' + title);
      if (title.includes(', ')) {
        const actions = t(title.split(' / ')[1]);
        assert.ok(actions && label.endsWith(' / ' + actions), name + ' ' + title);
      }
    }
    const board = translator(dictionary, '/docs/Features/Board-Sidebar/Board-Settings/Card/');
    const sidebar = board('Board sidebar (hamburger menu) →');
    assert.ok(sidebar?.includes('☰') && sidebar.endsWith('→'), name);
    assert.ok(board('Board sidebar (hamburger menu) → Board Settings → Card')?.startsWith(sidebar), name);
    assert.ok(board('Board Settings →')?.endsWith('→'), name);
    assert.ok(board('Board Settings /')?.endsWith('/'), name);
    for (const label of ['Right sidebar', 'The right sidebar', 'The board sidebar',
      'Board Settings / Bots', 'Right sidebar / Board Settings / Bots',
      'Right sidebar / Board Settings / Rules', 'Right sidebar / Board Settings / Export']) {
      assert.ok(board(label), name + ' ' + label);
    }
    assert.equal(board('Board Settings / Unknown action'), undefined, name);
    const card = translator(dictionary, '/docs/Features/Cards/Copy-Card/');
    assert.ok(card("Card menu (☰ in the opened card's header,")?.includes('☰'), name);
    for (const type of ['List', 'Swimlane']) {
      const t = translator(dictionary, '/docs/Features/' + type + 's/Star/');
      assert.ok(t(type + ' menu (☰ in the ' + type.toLowerCase() + ' header) →')?.endsWith(') →'), name);
    }
  }
});

test('paired actions preserve exact translations and leave unknown actions alone', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Cards/Watch-Star/';
  const dictionary = {'Card menu': 'Kortin valikko', __docs: {'@menu': {Watch: 'Seuraa', Star: 'Merkitse tähdellä'}}};
  const label = 'Card menu / Watch, Star';
  assert.equal(translator(dictionary, page)(label), 'Kortin valikko / Seuraa, Merkitse tähdellä');
  assert.equal(translator(dictionary, page)('Card menu / Watch, Unknown'), undefined);
  assert.equal(translator(dictionary, page)('Watch, Star'), undefined);
  assert.equal(translator(dictionary, '/')(label), undefined);
  dictionary.__docs[page] = {[label]: 'Kortin seuraaminen ja merkitseminen tähdellä'};
  assert.equal(translator(dictionary, page)(label), dictionary.__docs[page][label]);
});

test('Translated action steps preserve the menu icon and scope commands to the relevant guides', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const root = '/docs/Features/';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const card = translator(dictionary, root + 'Cards/Watch-Star/');
    const list = translator(dictionary, root + 'Lists/Star/');
    const lane = translator(dictionary, root + 'Swimlanes/Star/');
    for (const t of [card, list, lane]) {
      assert.ok(t('Click') && t(', click') && t('Under'), name);
    }
    assert.ok(card('Open the card and click ☰ in its header (')?.endsWith(' ('), name);
    assert.ok(card('Open the card and click ☰ in its header.')?.includes('☰'), name);
    assert.ok(card('Star a card:')?.endsWith(':'), name);
    assert.ok(list('Click ☰ (')?.endsWith('☰ ('), name);
    assert.ok(list(') in the list header →')?.endsWith(' →'), name);
    assert.ok(lane(') in the swimlane header.')?.startsWith(') '), name);
    assert.ok(list(') in the list header.')?.startsWith(') '), name);
    assert.ok(card('Watch a card:')?.endsWith(':'), name);
    assert.notEqual(card('Watch a card:'), card('Star a card:'), name);
    for (const path of ['Create-Board-From-Card', 'Link-To-Board', 'More', 'Move-To-Top-Bottom']) {
      const t = translator(dictionary, root + 'Cards/' + path + '/');
      for (const label of ['Under', ', click']) {
        assert.equal(t(label)?.trim(), dictionary.__docs['@action-steps'][label], name + ' ' + path);
      }
    }
    const audit = translator(dictionary, root + 'Accessibility/Audit/');
    const icons = ['Card', 'List', 'Swimlane'].map(type => audit(type + ' menu icon'));
    assert.ok(icons.every(Boolean), name);
    assert.equal(new Set(icons).size, 3, name);
    const stopWatching = card('the same way to stop.');
    const removeBookmark = list('to remove the bookmark.');
    assert.ok(stopWatching && removeBookmark, name);
    assert.notEqual(stopWatching, removeBookmark, name);
    assert.ok(card('. The menu closes; the entry now reads'), name);
    assert.ok(card('; it now reads'), name);
    assert.ok(list('while the list is starred.'), name);
    assert.ok(list('. The icon becomes a filled star and the entry reads'), name);
    assert.ok(lane('. The icon becomes a filled star and the entry now reads'), name);
    assert.ok(lane('To remove the star, open the menu again and click'), name);
    assert.equal(card(' page ('), ' (', name);
    assert.ok(card('), where a starred card opens in place.')?.startsWith('), '), name);
    assert.equal(list(' page ('), ' (', name);
    assert.ok(list('), with starred boards, swimlanes and cards. See')?.startsWith('), '), name);
    assert.notEqual(translator(dictionary, root + 'Lists/')(' page ('), ' (', name);
    assert.ok(card("Find the card again in the header's bookmarks dropdown or on the"), name);
    assert.ok(list("Open the starred list from the header's bookmarks dropdown, or from the"), name);
    const recent = card("Starred cards appear in the header's bookmarks dropdown (the five most recently starred) and on the");
    assert.deepEqual(recent?.match(/\d+/g), ['5'], name);
    const opens = card('), where a starred card opens in place.');
    const linked = card('), where a starred card opens in place. See');
    assert.ok(linked?.startsWith(opens + ' ') && linked.length > opens.length + 1, name);
    assert.equal(lane(' view.'), '.', name);
    assert.equal(lane(' page ('), ' (', name);
    for (const phrase of ['. Choose', 'to open the', '). You can also open', 'from the member menu.']) {
      assert.ok(lane(phrase), name + ' ' + phrase);
    }
    assert.ok(lane('Open the board in the'), name);
    const color = translator(dictionary, root + 'Swimlanes/Select-Color/');
    assert.equal(color('Open the board in the'), lane('Open the board in the'), name);
    assert.equal(color(' view.'), '.', name);
    const findLane = 'To reach the swimlane later, open the caret of the star group in the first header bar and look under';
    assert.ok(lane(findLane), name);
    assert.notEqual(color(' page ('), ' (', name);
  }
  const sample = {Click: 'Napsautus', __docs: {'@action-steps': {Click: 'Napsauta'}}};
  assert.equal(translator(sample, root + 'Cards/QR-Code/')('Click'), 'Napsauta');
  assert.equal(translator(sample, root + 'Cards/')('Click'), 'Napsautus');
});

test('European bookmark headings preserve product names and search instructions keep the menu path', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="find-a-bookmark">')[1].split('<h2 id="personal-website-bookmarks">')[0];
  const text = section.split(/<[^>]+>/u).map(part => part.trim().replace(/\s+/gu, ' '));
  const examples = Array.from(section.matchAll(/<code\b[^>]*>([^<]*)<\/code>/gu), match => match[1]);
  assert.deepEqual(examples, ['/starred-items', 'kanban.example.org']);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const t = translator(dictionary, page);
    for (const heading of ['Find a bookmark', 'Personal website bookmarks', 'Save and open a site',
      'Open videos, maps and shared documents', 'Organize bookmarks', 'Delete all bookmarks']) {
      assert.ok(t(heading), name + ' ' + heading);
    }
    assert.match(t('Preview another WeKan server'), /WeKan/u, name);
    assert.match(t('Exchange bookmarks with Firefox or Chrome'), /Firefox.*Chrome/u, name);
    for (const part of text) {
      if (!part || ['Enter', '/starred-items', 'kanban.example.org'].includes(part)) continue;
      assert.ok(t(part), name + ' ' + part);
    }
    assert.ok(t(', just as in Admin Panel → People. For example, enter').includes(t('Admin Panel → People')), name);
    assert.equal(t(' menu. Choose ').charAt(0), '.', name);
    assert.ok(t('to open the full page (').endsWith('('), name);
  }
});

test('European guides translate the three steps for starring a board and separate the tooltip from the counter', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="how-to-use-it">')[1].split('</ol>')[0];
  const steps = section.split('<li>').slice(1).map(step => step.split('</li>')[0]);
  assert.equal(steps.length, 3);
  const fragments = steps.flatMap(step => step.split(/<[^>]+>/u)).filter(part => part.trim());
  assert.equal(fragments.length, 5);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    for (const part of [...fragments, 'Star a board or a page', 'Open something you starred', 'Manage the bookmark tiles']) {
      assert.ok(t(part), name + ' ' + part);
    }
    assert.ok(t(fragments[1]).endsWith(' '), name);
    assert.equal(t(fragments[2]), t('Remove this bookmark.'), name);
    assert.match(t(fragments[3]), /^ [’']?\p{L}/u, name);
  }
});

test('European bookmark tiles and website instructions use the local command to open a menu', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const html = read(page.slice(1) + 'index.html');
  const tiles = html.split('<strong>Manage the bookmark tiles</strong>')[1].split('</ol>')[0];
  const caret = html.split('id="save-and-open-a-site">')[1].split('<li>')[1].split('</li>')[0];
  const parts = (tiles + caret).split(/<[^>]+>/u).map(part => part.trim().replace(/\s+/gu, ' ')).filter(Boolean);
  assert.equal(parts.length, 8);
  assert.equal(parts[1], 'All Boards / Bookmarks');
  assert.equal(parts[6], 'Bookmarks');
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const dict = JSON.parse(read('i18n/' + name + '.json'));
    const t = translator(dict, page);
    for (const part of parts) assert.ok(t(part), name + ' ' + part);
    assert.equal(t('Open '), dict.__docs[page].Open + ' ', name);
    assert.ok(t(parts[2]).startsWith('. '), name);
    if (name === 'fi' || name === 'el') {
      assert.equal(t('Open'), name === 'fi' ? 'Avaa' : 'Ανοίξτε');
      assert.notEqual(translator(dict, '/docs/')('Open'), t('Open'));
    }
  }
});

test('European site bookmark steps preserve the URL, protocols, controls and preview close button', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="save-and-open-a-site">')[1].split('</ol>')[0];
  const steps = section.split('<li>').slice(1).map(step => step.split('</li>')[0].split(/<[^>]+>/u));
  assert.equal(steps.length, 3);
  const url = 'https://kanban.example.org/';
  assert.equal(steps[1][5], url);
  assert.ok(steps[2].includes('×'));
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const localized = steps.map(parts => parts.map(part => {
      if (part === url || part === '×') return part;
      assert.ok(t(part), name + ' ' + part);
      return t(part);
    }).join('').replace(/\s+/gu, ' '));
    assert.ok(localized[1].includes(url + t('. Choose') + ' ' + t('Save') + '. '), name);
    assert.deepEqual(localized[1].match(/\bHTTPS?\b/gu), ['HTTP', 'HTTPS'], name);
    assert.ok(localized[1].includes('WeKan') && localized[2].includes('WeKan'), name);
    assert.match(localized[2], / ×,? \S/u, name);
  }
});

test('European preview instructions keep WeKan and JavaScript names in the rendered paragraphs', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="save-and-open-a-site">')[1].split('</ol>')[1];
  const [windows, frames] = section.split('<p>').slice(1, 3).map(p => p.split('</p>')[0]);
  assert.ok(windows.startsWith('You can keep several previews'));
  assert.ok(frames.startsWith('A site on another origin'));
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    assert.match(t(windows), /WeKan/u, name);
    assert.match(t(frames), /JavaScript.*WeKan/u, name);
  }
});

test('European video bookmark rows preserve short domains, paths and identifiers', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="open-videos-maps-and-shared-documents">')[1].split('</table>')[0];
  const intro = section.split('<p>')[1].split('</p>')[0];
  const rows = section.split('<tbody>')[1].split('<tr>').slice(1, 6)
    .map(row => row.split('<td>')[2].split('</td>')[0].split(/<[^>]+>/u));
  assert.deepEqual(rows.flatMap(row => row.length === 3 ? [row[1]] : []), ['youtu.be', 'dai.ly', '/videos/watch/']);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    assert.match(t(intro), /WeKan/u, name);
    for (const key of ['Service', 'Supported links']) assert.ok(t(key), name);
    const cells = rows.map(row => row.map((part, i) => {
      if (!part || i === 1) return part;
      assert.ok(t(part), name + ' ' + part);
      return t(part);
    }).join(''));
    assert.match(cells[0], /Shorts.* youtu\.be/u, name);
    assert.match(cells[1], / dai\.ly/u, name);
    assert.match(cells[3], /^\/videos\/watch\/ .*UUID/u, name);
    for (const cell of cells.slice(0, 2)) assert.doesNotMatch(cell, / (?:\.|-\p{L})/u, name);
    if (name === 'fi') assert.ok(cells[0].endsWith('youtu.be-linkit'));
    if (name === 'fr') assert.ok(cells[1].endsWith('liens dai.ly.'));
  }
});

test('European document and map bookmark rows retain service names and map parameters', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="open-videos-maps-and-shared-documents">')[1].split('</table>')[0];
  const rows = section.split('<tbody>')[1].split('<tr>').slice(6)
    .map(row => row.split('<td>').slice(1).map(cell => cell.split('</td>')[0].replaceAll('<wbr>', '').split(/<[^>]+>/u)));
  assert.equal(rows.length, 5);
  const codes = ['#map=zoom/latitude/longitude', 'q', 'query', 'www.google.com/maps'];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    assert.match(t(rows[0][0][0]), /Google Docs, Sheets, Slides, Forms .+ Drive/u, name);
    const cells = rows.map(([, parts]) => parts.map(part => {
      if (!part || codes.includes(part)) return part;
      assert.ok(t(part), name + ' ' + part);
      return t(part);
    }).join(''));
    assert.match(cells[1], /Figma.*Canva/u, name);
    assert.match(cells[2], /CodePen.*JSFiddle/u, name);
    assert.ok(cells[3].includes(' ' + codes[0] + ' '), name);
    assert.ok(cells[4].endsWith(' q ' + t('or') + ' query ' + t('at the address') + ' ' + codes[3]), name);
  }
});

test('European sharing instructions preserve playback time and iframe address syntax', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="open-videos-maps-and-shared-documents">')[1].split('</table>')[1];
  const paragraphs = section.split('<p>').slice(1, 3).map(p => p.split('</p>')[0].split(/<[^>]+>/u));
  assert.deepEqual(paragraphs.flatMap(parts => parts.filter((_, i) => i % 2)), ['www.youtube-nocookie.com', '?t=1m5s', 'src']);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const [play, embed] = paragraphs.map(parts => parts.map((part, i) => {
      if (i % 2) return part;
      assert.ok(t(part), name + ' ' + part);
      return t(part);
    }).join('').replace(/\s+/gu, ' '));
    assert.match(play, /YouTube.* www\.youtube-nocookie\.com\. .* \?t=1m5s,? .*65.*WeKan/u, name);
    assert.match(embed, / src\.? .*HTML/u, name);
    for (const token of ['iframe', 'URL']) assert.ok(embed.includes(token), name + ' ' + token);
  }
});

// Read Rouge's highlighted code as text tokens. Reject unexpected markup
// instead of attempting to sanitize arbitrary HTML with a tag replacement.
function highlightedCode(section) {
  const block = section.match(/<pre\b[^>]*><code>([\s\S]*?)<\/code><\/pre>/u);
  assert.ok(block, 'expected a highlighted code block');
  const tokens = block[1].split(/<\/?span(?: class="[a-zA-Z0-9_-]+")?>/u);
  for (const token of tokens) assert.doesNotMatch(token, /[<>]/u);
  return tokens.join('');
}

test('highlighted examples reject unexpected markup', () => {
  assert.throws(() => highlightedCode('<pre><code><em>unexpected</em></code></pre>'), assert.AssertionError);
});

test('European WeKan preview instructions keep distinct hosts and the trusted origin example', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="preview-another-wekan-server">')[1].split('id="organize-bookmarks">')[0];
  const [hosts, origin, restart] = section.split('<p>').slice(1).map(p => p.split('</p>')[0].split(/<[^>]+>/u));
  assert.deepEqual([hosts[1], hosts[3], hosts[5]], ['home.example.org', 'team.example.org', 'projects.example.org']);
  assert.equal(origin[3], 'https://home.example.org');
  assert.equal(highlightedCode(section), 'BROWSER_POLICY_ENABLED=true\nTRUSTED_URL=https://home.example.org\n');
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    assert.match(t(hosts[0]), /WeKan.* $/u, name);
    assert.match(t(hosts[4]), /^ \S+ $/u, name);
    assert.match(t(hosts[6]), /^\. \S/u, name);
    for (const i of [0, 1, 2, 4]) assert.ok(t(origin[i]), name + ' ' + origin[i]);
    assert.match(t(origin[2]), /WeKan.* $/u, name);
    assert.match(t(origin[4]), /^,? \S/u, name);
    assert.ok(t(restart[0]), name);
  }
});

test('European bookmark guides use the app folder button and explain both drop targets', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="organize-bookmarks">')[1].split('</ul>')[0];
  const intro = section.split('<p>')[1].split('</p>')[0].split(/<[^>]+>/u);
  const [folder, drag] = section.split('<li>').slice(1, 3).map(p => p.split('</li>')[0].split(/<[^>]+>/u));
  assert.equal(folder[3], '+');
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    assert.equal(t(folder[1]), '+ ' + catalog['webdav-folder'], name);
    assert.match(t(intro[2]), /^\. .*WeKan/u, name);
    for (const part of [...intro, ...folder, ...drag]) {
      if (part !== '+') assert.ok(t(part), name + ' ' + part);
    }
  }
});

test('European selection and editing steps preserve spacing, Save and the relative path', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="organize-bookmarks">')[1].split('</ul>')[0];
  const selection = section.split('<p>')[2].split('</p>')[0].split(/<[^>]+>/u);
  const edit = section.split('<li>')[3].split('</li>')[0].split(/<[^>]+>/u);
  assert.deepEqual([selection[1], edit[1], edit[3]], ['name', 'Save', '/allboards']);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const parts = selection.map(part => t(part));
    assert.match(parts[0], /\S $/u, name);
    assert.ok(parts[1], name);
    assert.match(parts[2], /^[.,]? \S.*WeKan/u, name);
    assert.match(t(edit[0]), /\S $/u, name);
    assert.ok(t(edit[1]), name);
    assert.match(t(edit[2]), /^\. \S.* $/u, name);
    assert.equal(t(edit[3]), undefined, name);
    if (name === 'fi') assert.match(parts.join(''), /^Napsauta nimeä korostaaksesi/u);
    if (name === 'de') assert.match(parts.join(''), /^Klicken Sie auf einen Namen, um/u);
    if (name === 'et-EE') assert.match(parts.join(''), /nimel\. Nime/u);
  }
});

test('European guides translate the folder and full bookmark deletion warnings around both controls', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="organize-bookmarks">')[1];
  const folder = section.split('<li>')[4].split('</li>')[0];
  const [title, body] = section.split('id="delete-all-bookmarks">')[1].split('</p>')[0].split('</h3>');
  const parts = body.split('<p>')[1].split(/<[^>]+>/u);
  assert.deepEqual([parts[1], parts[3]], ['Search', 'Delete all']);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    assert.ok(t(title) && t(folder), name);
    const translated = parts.map(part => t(part));
    assert.match(translated[0], /\S $/u, name);
    assert.ok(translated[1], name);
    assert.equal(translated[3], require('../i18n/data/' + name + '.i18n.json')['delete-all'], name);
    assert.match(translated[2], /^\. \S.* $/u, name);
    assert.match(translated[4], /^ \S/u, name);
    if (name === 'fi') {
      assert.match(t(folder), /piilossa olevat alikansiot ja linkit/u);
      assert.match(translated.join(''), /Poista kaikki rivin oikeasta reunasta.*hakutulosten ulkopuolelta.*uimaradat säilyvät/u);
    }
  }
});

test('European browser exchange instructions keep menu paths, UTC, URLs and the download name', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="exchange-bookmarks-with-firefox-or-chrome">')[1].split('</ol>')[0];
  const [browser, upload, download] = section.split('<li>').slice(1).map(li => li.split('</li>')[0].split(/<[^>]+>/u));
  assert.equal(download[3], 'bookmarks.html');
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    assert.match(t(browser[0]), /HTML/u, name);
    assert.match(t(upload[0]), /WeKan.* $/u, name);
    assert.match(t(upload[1]), / → /u, name);
    assert.match(t(upload[2]), /^ .*URL.*UTC/u, name);
    assert.ok(t(download[0]) && t(download[1]), name);
    assert.match(t(download[2]), /^[,]? \S.* $/u, name);
    assert.equal(t(download[3]), undefined, name);
    assert.match(t(download[4]), /^\. .*HTML/u, name);
  }
});

test('European bookmark transfer guides retain the interruption and privacy notice', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="exchange-bookmarks-with-firefox-or-chrome">')[1];
  const warning = section.split('</ol>')[1].split('<p>')[1].split('</p>')[0];
  assert.match(warning, /completed\s+batches remain saved/u);
  assert.match(warning, /private paths and query parameters\.$/u);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const notice = t(warning);
    assert.match(notice, /WeKan.*HTML/u, name);
    if (name === 'fi') assert.match(notice, /valmiit erät säilyvät.*yksityisiä polkuja ja kyselyparametreja/u);
  }
});

test('European guides join public board membership and access text across the bold label', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="two-kinds-of-starred-thing">')[1];
  const title = section.split('</h3>')[0];
  const parts = section.split('<p>')[2].split('</p>')[0].split(/<[^>]+>/u);
  assert.equal(parts[1], 'public board they do not belong to');
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const [reader, board, access] = parts.map(part => t(part));
    assert.ok(t(title) && board, name);
    assert.match(reader, /\S $/u, name);
    assert.match(access, /^\. \S/u, name);
    if (name === 'fi') {
      assert.match(reader + board + access, /myös julkisen taulun, jonka jäsen hän ei ole\. .*ei anna pääsyä/u);
    }
  }
});

test('European guides distinguish board IDs from page URLs and add all starred items', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Pages/Starred/';
  const section = read(page.slice(1) + 'index.html').split('id="two-kinds-of-starred-thing">')[1];
  const [board, , bookmark, menu, count] = section.split('<p>').slice(1, 6).map(p =>
    p.split('</p>')[0].split(/<[^>]+>/u).filter(Boolean));
  assert.deepEqual([board[0], bookmark[0], menu[1], menu[3]], ['Board', 'Page', 'Star', 'Unstar']);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    assert.ok(t(board[0]) && t(bookmark[0]) && t(menu[1]) && t(menu[3]), name);
    assert.match(t(board[1]), /^\. .*ID/u, name);
    assert.match(t(bookmark[1]), /^\. .*URL/u, name);
    assert.match(t(menu[0]), /ID.* \($/u, name);
    assert.match(t(menu[4]), /^\)\. \S/u, name);
    assert.deepEqual(t(count[0]).match(/\d+/gu).sort(), ['2', '3', '5'], name);
  }
});

test('European import guides translate shared commit links and preserve product names', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const root = 'docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const products = {
    f293ae40: ['JSON', 'Trello', 'Jira', 'Asana', 'Zenkit', 'OpenProject', 'GitHub'],
    e2cbbe51: [],
    '24ac6b2b': ['WeKan'],
    c9da13b6: ['Asana', 'OpenProject', 'Obsidian', 'Wrike'],
    '3df146c1': ['ZIP', 'Excel'],
    ce40b56a: ['Markdown', 'Obsidian', 'OPML', 'Org mode', 'Notion', 'CSV'],
    '32c24ed8': [],
    '51238ed8': ['Jira', 'Nextcloud Deck', 'OpenProject', 'Asana', 'GitLab'],
  };
  const links = [];
  for (const entry of fs.readdirSync('_site/' + root, {withFileTypes: true})) {
    const path = root + entry.name + '/';
    if (!entry.isDirectory() || !fs.existsSync('_site/' + path + 'index.html')) continue;
    const pattern = /<a href="https:\/\/github\.com\/wekan\/wekan\/commit\/([a-f0-9]{8})[a-f0-9]{32}">([^<]+)<\/a>/gu;
    for (const [, hash, label] of read(path + 'index.html').matchAll(pattern)) {
      if (products[hash]) links.push({page: '/' + path, hash, label});
    }
  }
  assert.deepEqual(new Set(links.map(link => link.hash)), new Set(Object.keys(products)));
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const {page, hash, label} of links) {
      const value = translator(dictionary, page)(label);
      assert.ok(value, name + ' ' + page + ' ' + hash);
      for (const product of products[hash]) assert.ok(value.includes(product), name + ' ' + product);
    }
  }
});

test('Attachment import guides translate credential handling and distinguish Deck redirects', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const root = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const guides = ['Asana', 'GitLab', 'Jira', 'OpenProject', 'Nextcloud-Deck'].map(format => {
    const page = root + format + '/';
    const html = read(page.slice(1) + 'index.html');
    const start = html.indexOf('<p>The service address and credentials');
    assert.ok(start > 0, page);
    const [credentials, redirects, storage, skip] = html.slice(start).split('<p>').slice(1, 5)
      .map(p => p.split('</p>')[0].split(/<[^>]+>/u));
    const deck = format === 'Nextcloud-Deck';
    assert.match(redirects[0], deck ? /rejects private addresses and all redirects/ : /checks each redirect/u);
    const api = html.slice(start).match(/<p>(In the REST API request,[^<]+)<\/p>([\s\S]*?<\/pre>)/u);
    assert.ok(api, page);
    const source = deck ? 'deck' : format.toLowerCase();
    const endpoint = api[2].match(/<p><code\b[^>]*>([^<]*)<\/code><\/p>/u);
    assert.equal(endpoint?.[1], 'POST /api/boards/import/' + source);
    const body = JSON.parse(highlightedCode(api[2]));
    assert.deepEqual(Object.keys(body), ['board', 'attachmentAuth']);
    const fields = ['token'];
    if (source !== 'asana') fields.push('url');
    if (deck || source === 'jira') fields.push('username');
    assert.deepEqual(Object.keys(body.attachmentAuth).sort(), fields.sort(), page);
    return {page, credentials, redirects, storage, skip, deck, instruction: api[1]};
  });
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const {page, credentials, redirects, storage, skip, deck, instruction} of guides) {
      const t = translator(dictionary, page);
      const notice = t(credentials[0]);
      assert.match(notice, /WeKan/u, name + page);
      assert.notEqual(notice, credentials[0], name + page);
      assert.match(t(redirects[0]), deck ? /Nextcloud Deck/u : /SSRF/u, name);
      const translated = t(instruction);
      assert.ok(translated && translated !== instruction, name);
      assert.deepEqual(translated.match(/attachmentAuth|board/gu), ['board', 'attachmentAuth'], name);
      assert.match(t(storage[0]), /\S $/u, name);
      assert.equal(t(storage[1]).split(' → ').at(-1), catalog['default-save-storage'], name);
      assert.match(t(storage[2]), /^\. \S/u, name);
      assert.equal(t(storage[2]), t(storage[2].replace(/\s+/gu, ' ')), name + page);
      assert.match(t(skip[0]), /\S $/u, name);
      assert.ok(t(skip[1]), name);
    }
  }
});

test('European board overview guides translate the full paragraph and both menu levels', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Board-Header/Board-Views/Overview/';
  const html = read(page.slice(1) + 'index.html');
  const [, menu, body] = html.match(/<p>Choose <strong>([^<]+)<\/strong>([^<]+)<\/p>/u);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const heading = t('Overview');
    assert.ok(heading && t('Choose'), name);
    assert.deepEqual(t(menu).split(' → ').slice(1), [heading, heading], name);
    assert.match(t(body), /^\. .+10 .+/u, name);
    assert.equal(t(body).includes('Reopen the view'), false, name);
    if (name === 'yi') assert.ok(t(menu).startsWith('ברעט־אָנבליק → '));
  }
});

test('European chart and Scrum links use the same labels as the destination guides', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const views = '/docs/Features/Board-Header/Board-Views/';
  const links = [];
  for (const section of ['Charts/', 'Scrum/']) {
    const index = views + section;
    const html = read(index.slice(1) + 'index.html').split('<article class="documentation">')[1];
    const entries = [...html.matchAll(/<li><a href="([^"]+\/)">([^<]+)<\/a>/gu)];
    assert.equal(entries.length, 5, index);
    for (const [, path, label] of entries) {
      assert.ok(path.startsWith(index), path);
      assert.ok(read(path.slice(1) + 'index.html').includes('>' + label + '</h1>'), path);
      links.push({index, path, label});
    }
  }
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const scrum = translator(dictionary, views + 'Scrum/');
    const parent = scrum('Board Header / Board Views');
    assert.ok(parent, name);
    assert.equal(scrum('Board Header / Board Views / Scrum'), parent + ' / Scrum', name);
    assert.equal(scrum('Board Header / Board Views / Scrum · WeKan Docs').split(' · ')[0], parent + ' / Scrum', name);
    for (const {index, path, label} of links) {
      const value = translator(dictionary, index)(label);
      if (label !== 'Sprints') assert.ok(value, name + ' ' + label);
      assert.equal(translator(dictionary, path)(label), value, name + ' ' + path);
      if (label.includes('Scrum')) assert.match(value, /Scrum/u, name);
      if (label === 'Sprint Report and Velocity') {
        assert.ok(value.includes(dictionary['Sprint Report']), name);
        assert.ok(value.toLowerCase().includes(dictionary.Velocity.toLowerCase()), name);
      }
    }
  }
});

test('Scrum guides use the application estimate selector and European sprint report steps', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const root = '/docs/Features/Board-Header/Board-Views/Scrum/';
  const page = root + 'Sprint-Reports/';
  const body = read(page.slice(1) + 'index.html').split('<article class="documentation">')[1];
  const steps = [...body.matchAll(/<li>([^<]*<strong>[^<]+<\/strong>.*?)<\/li>/gsu)]
    .slice(0, 9).map(match => match[1].split(/<\/?strong>/gu));
  assert.equal(steps.length, 9);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const path of [page, root + 'Product-Backlog/']) {
      const t = translator(dictionary, path);
      assert.equal(t('Estimate') || 'Estimate', catalog['scrum-estimate'], name);
    }
    if (region(name) !== 'Europe') continue;
    const t = translator(dictionary, page);
    for (const parts of steps) {
      for (const source of parts) {
        if (source.trim().split(/\s+/u).length < 2) continue;
        const value = t(source);
        assert.ok(value, name + ' ' + source);
        if (source.includes('PDF')) assert.match(value, /PDF.*Excel/u, name);
      }
    }
    assert.ok(t(steps[0][1]).endsWith(' → ' + catalog['board-view-sprint-report']), name);
    assert.ok(t(steps[6][1]).endsWith(' → ' + catalog['board-view-velocity']), name);
  }
});

test('Product backlog fields, multiple releases and page size follow the app catalog', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Board-Header/Board-Views/Scrum/Product-Backlog/';
  const article = read(page.slice(1) + 'index.html').split('<article class="documentation">')[1];
  const instructions = article.split('<strong>Order and plan a card</strong>')[1].split('<h2')[0];
  const help = instructions.match(/<p>(A card can be in several releases[^<]+)<\/p>/u)[1].replace(/\s+/gu, ' ');
  const pagination = instructions.match(/<p>(The table initially shows[^<]+)<\/p>/u)[1];
  const en = require('../i18n/data/en.i18n.json');
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const key of ['card', 'scrum-estimate', 'scrum-sprint', 'scrum-backlog-rank', 'scrum-release',
      'actions', 'scrum-product-backlog', 'scrum-issue-type', 'scrum-acceptance-criteria', 'save']) {
      assert.ok(instructions.includes('<strong>' + en[key] + '</strong>'), key);
      assert.equal(t(en[key]) || en[key], catalog[key], name + ' ' + key);
    }
    assert.equal(t(help) || help, catalog['scrum-releases-select-help'], name);
    const count = t('Show 100 more') || 'Show 100 more';
    assert.equal(count, catalog['scrum-show-more'].replace('__count__', '100'), name);
    assert.ok(!count.includes('__count__'), name);
    if (region(name) !== 'Europe') continue;
    assert.deepEqual(t(pagination).match(/\d+/gu), ['100', '100'], name);
    for (const part of instructions.split(/<[^>]+>/gu)) {
      if (part.trim().split(/\s+/gu).length > 3 && part.trim() !== 'Show 100 more') {
        assert.ok(t(part), name + ' ' + part);
      }
    }
  }
});

test('Sprint instructions match Scrum forms and the close and cancel confirmations', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Board-Header/Board-Views/Scrum/Sprints/';
  const article = read(page.slice(1) + 'index.html').split('<article class="documentation">')[1];
  const steps = article.slice(article.indexOf('Configure the board ('), article.indexOf('<h2', article.indexOf('Close or cancel a sprint')));
  const en = require('../i18n/data/en.i18n.json');
  const fields = [
    'scrum-settings', 'scrum-enabled', 'scrum-working-days', 'scrum-estimate-source',
    'scrum-source-poker', 'scrum-source-customField', 'custom-fields', 'scrum-estimate-unit',
    'scrum-completion-policy', 'scrum-policy-dueComplete', 'scrum-policy-doneLists', 'save',
    'scrum-edit-sprint', 'name', 'scrum-sprint-goal', 'start', 'card-end', 'scrum-capacity',
    'scrum-new-sprint', 'scrum-product-backlog', 'scrum-sprint', 'scrum-start-sprint',
    'scrum-rollover-sprint', 'scrum-close-sprint', 'scrum-confirm-close', 'scrum-cancel-reason',
    'scrum-cancel-sprint', 'scrum-confirm-cancel', 'scrum-resume-close', 'scrum-releases',
    'scrum-release', 'add', 'scrum-product-goal', 'status', 'scrum-released-at', 'scrum-notes',
    'scrum-events', 'scrum-event-kind', 'date', 'scrum-timebox', 'scrum-follow-up-cards', 'history',
  ];
  for (const key of fields) assert.ok(steps.includes('>' + en[key] + '<'), key);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const key of fields) assert.equal(t(en[key]) || en[key], catalog[key], name + ' ' + key);
    if (region(name) !== 'Europe') continue;
    for (const part of steps.split(/<[^>]+>/gu)) {
      const phrase = part.trim();
      if (/[a-z]/iu.test(phrase) && !fields.some(key => en[key] === phrase)) {
        assert.ok(t(phrase), name + ' ' + phrase);
      }
    }
  }
});

test('Login guides keep deployment variables and localize the OAuth2 menu and protocol checks', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const base = '/docs/Features/Login-Page/';
  const oidc = ['ADFS', 'Authelia', 'Apple', 'Azure', 'B2C', 'Keycloak', 'Google-login'];
  const buttons = ['Nextcloud', 'OAuth2', 'Oracle-OIM', 'Oracle-Identity-Cloud', 'Zitadel'];
  const protocols = ['CAS', 'Header-Login', 'LDAP', 'OAuth-Providers', 'Passwordless', 'SAML', 'Two-Factor-Authentication'];
  const en = require('../i18n/data/en.i18n.json');
  const parts = new Map();
  for (const guide of [...oidc, ...buttons, ...protocols]) {
    const page = base + guide + '/';
    const html = read(page.slice(1) + 'index.html').replace(/\s+/gu, ' ');
    const texts = [];
    if (oidc.includes(guide)) {
      const setting = guide === 'Google-login' ? 'root-url' : 'ROOT_URL';
      assert.ok(html.includes('Open WeKan at its <code class="language-plaintext highlighter-rouge">' + setting + '</code>'), guide);
      texts.push('Open WeKan at its', 'Click the OIDC button on the sign-in page.');
      if (guide === 'Google-login') texts.push(en['wekan-fi-text-4dd0d37d08377e6e2a37']);
    } else if (buttons.includes(guide)) {
      assert.ok(html.includes('On the sign-in page, click <strong>Sign in with Oidc</strong>'), guide);
      texts.push('On the sign-in page, click');
      if (guide === 'Nextcloud') texts.push(en['wekan-fi-text-1b0dc24bcd98823a2a9c']);
    } else {
      assert.ok(html.includes('See <a href="' + base + 'Testing/">local login protocol tests</a>'), guide);
      texts.push('See', 'local login protocol tests', en['wekan-fi-text-880aa7243d4f6ab049b9']);
    }
    for (const text of texts) assert.ok(html.includes(text), guide + ' ' + text);
    parts.set(page, texts);
  }
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    const t = translator(dictionary, base + 'ADFS/');
    const menu = 'Admin Panel / People / OAuth2';
    assert.equal(t(menu) || menu, [catalog['admin-panel'], catalog.people, catalog.oauth2].join(' / '), name);
    if (region(name) !== 'Europe') continue;
    for (const [page, texts] of parts) {
      const translate = translator(dictionary, page);
      for (const text of texts) assert.ok(translate(text), name + ' ' + page + ' ' + text);
    }
  }
});

test('European login index translates the instructions, headings and guide links', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Login-Page/';
  const article = read(page.slice(1) + 'index.html').split('<article class="documentation">')[1].split('</article>')[0];
  const body = article.slice(article.indexOf('<h2 id="what-it-is">')).replace(/<code[^>]*>[\s\S]*?<\/code>/gu, '');
  const labels = new Set(body.split(/<[^>]+>/gu).map(s => s.trim().replace(/\s+/gu, ' ')).filter(s => /[a-z]/iu.test(s)));
  const names = new Set(['TOTP', 'Meteor ,', 'OAuth2 / OIDC', 'OAuth2',
    'Google, GitHub, Facebook, Twitter, Meteor, Weibo, Meetup', 'Google Cloud',
    'ADFS', 'Apple', 'Authelia', 'Azure', 'B2C', 'Keycloak', 'Nextcloud', 'Oracle Identity Cloud',
    'Oracle OIM', 'Zitadel', 'LDAP / Active Directory', 'LDAP', 'CAS', 'SAML', 'SQRL',
    'Windows SSO (Kerberos / NTLM)']);
  assert.ok(labels.has('One-time code by email') && labels.has('Accounts and sessions'));
  assert.ok(article.includes('href="' + page + 'Passkeys/#how-to-use-it">Log out everywhere</a>'));
  for (const locale of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(locale) !== 'Europe') continue;
    const dictionary = JSON.parse(read('i18n/' + locale + '.json'));
    const t = translator(dictionary, page);
    for (const label of labels) {
      if (names.has(label)) continue;
      // These translations have the same spelling as English.
      if ((label === 'Guide' && /^fr(?:-|$)/u.test(locale)) ||
          (label === 'Method' && locale === 'lb') ||
          (label === 'Provider' && ['nl', 'nl-NL', 'vl-SS'].includes(locale))) continue;
      assert.ok(t(label), locale + ' ' + label);
    }
    for (const [guide, label] of [['Testing', 'Testing login with local identity servers'],
      ['Accounts-Lockout', 'Brute force protection: accounts lockout']]) {
      assert.equal(t(label), translator(dictionary, page + guide + '/')(label), locale);
    }
  }
});

test('Email reset and one-time sign-in guides use the corresponding form labels', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const en = require('../i18n/data/en.i18n.json');
  const guides = [
    ['Forgot-Password', 'Reset your password by email', '<strong>Without email',
      ['forgot-password', 'login-allow', 'edit', 'password']],
    ['Passwordless', 'Use a one-time sign-in code', '<pre',
      ['passwordless-email', 'passwordless-login', 'passwordless-code-sent',
        'passwordless-enter-code', 'passwordless-sign-in', 'cancel']],
  ].map(([guide, heading, end, fields]) => {
    const page = '/docs/Features/Login-Page/' + guide + '/';
    const html = read(page.slice(1) + 'index.html').split('<article class="documentation">')[1];
    const start = html.indexOf('<strong>' + heading + '</strong>');
    const stop = html.indexOf(end, start);
    assert.ok(start >= 0 && stop > start, guide);
    const steps = html.slice(start, stop);
    for (const key of fields) assert.ok(steps.includes('<strong>' + en[key] + '</strong>'), key);
    return {page, fields, texts: steps.split(/<[^>]+>/gu).map(s => s.trim()).filter(s => /[a-z]/iu.test(s))};
  });
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const {page, fields, texts} of guides) {
      const t = translator(dictionary, page);
      for (const key of fields) assert.equal(t(en[key]) || en[key], catalog[key], name + ' ' + key);
      if (region(name) !== 'Europe') continue;
      for (const text of texts) {
        if (fields.some(key => en[key] === text)) continue;
        assert.ok(t(text), name + ' ' + text);
        if (text.startsWith('. ')) assert.ok(t(text).startsWith('. '), name);
      }
    }
  }
});

test('Passkey guide uses Member Settings help, account limit and sign-out confirmation', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Login-Page/Passkeys/';
  const article = read(page.slice(1) + 'index.html').split('<article class="documentation">')[1];
  const intro = article.split('<h2 id="what-it-is">')[1].split('<h2 id="read-more">')[0];
  const steps = article.split('<h2 id="how-to-use-it">')[1].split('<h2')[0];
  const en = require('../i18n/data/en.i18n.json');
  const fields = ['memberMenuPopup-title', 'passkeysPopup-title', 'passkey-sign-in',
    'help-member-passkeys-how-it-works-description', 'log-out-everywhere', 'log-out-everywhere-confirm'];
  const heading = 'Passkeys / Log out everywhere';
  assert.ok(article.includes('>' + heading + '</h1>'));
  for (const key of fields) assert.ok(steps.includes('>' + en[key] + '<'), key);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const key of fields) assert.equal(t(en[key]) || en[key], catalog[key], name + ' ' + key);
    const title = catalog['passkeysPopup-title'] + ' / ' + catalog['log-out-everywhere'];
    assert.equal(t(heading) || heading, title, name);
    assert.ok(t(heading + ' · WeKan Docs').startsWith(title + ' · '), name);
    if (region(name) !== 'Europe') continue;
    for (const text of (intro + steps).split(/<[^>]+>/gu).map(s => s.trim())) {
      if (!/[a-z]/iu.test(text) || fields.some(key => en[key] === text)) continue;
      assert.ok(t(text), name + ' ' + text);
    }
    const limit = t(en['wekan-fi-text-a96d2d799f18574029b8']);
    assert.deepEqual(limit.match(/\d+/gu), ['20'], name);
  }
});

test('Two-factor setup matches the login forms and identifies password-only enforcement', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const page = '/docs/Features/Login-Page/Two-Factor-Authentication/';
  const article = read(page.slice(1) + 'index.html').split('<article class="documentation">')[1];
  const en = require('../i18n/data/en.i18n.json');
  const fields = [
    'memberMenuPopup-title', 'twoFactorAuthPopup-title', 'help-member-two-factor-what-it-is-description',
    'help-member-two-factor-how-it-works-description', 'twoFactorAuth-enable', 'twoFactorAuth-confirm',
    'twoFactorAuth-enabled', 'twoFactorAuth-disable', 'twoFactorCode-prompt', 'twoFactorCode-submit',
    'twoFactorCode-invalid', 'two-factor-required-title', 'two-factor-required-text', 'login',
    'default', 'twoFactorAuth-scan-instructions',
  ];
  const details = [
    en['wekan-fi-text-9224443b26974d58905a'], en['wekan-fi-text-63b58058c6101652b929'],
    en['wekan-fi-text-3fc36c28e58828ea67b4'], 'Click your avatar to open',
  ];
  for (const key of fields) assert.ok(article.includes('>' + en[key] + '<'), key);
  for (const text of details) assert.ok(article.includes(text), text);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const key of fields) assert.equal(t(en[key]) || en[key], catalog[key], name + ' ' + key);
    if (region(name) !== 'Europe') continue;
    for (const text of details) assert.ok(t(text), name + ' ' + text);
    assert.ok(t(details[0]).includes('WeKan'), name);
    assert.ok(t(details[1]).includes('Sandstorm') && t(details[1]).includes('OAuth2/OIDC'), name);
  }
});

test('Member Settings guides use translated application help and the matching menu entry', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const en = require('../i18n/data/en.i18n.json');
  const menu = {
    '': 'memberMenuPopup-title', 'Change-Avatar': 'change-avatar', 'Change-Font': 'change-font',
    'Change-Language': 'changeLanguagePopup-title', 'Change-Password': 'changePasswordPopup-title',
    'Change-Settings': 'change-settings', 'Edit-Profile': 'edit-profile',
    'Hidden-Boards': 'hiddenBoardsPopup-title', 'Invite-People': 'invite-people',
    Passkeys: 'passkeysPopup-title', SQRL: 'sqrlPopup-title', Date: 'date',
  };
  const action = 'Click your avatar or username at the top right and choose';
  const prompts = [
    ['Member-Settings/Log-Out-Everywhere/', 'Click your username or avatar at the top right, then'],
    ['Member-Settings/Support/', 'Click your username or avatar at the top right.'],
    ['Login-Page/Passkeys/', 'Click your avatar to open'],
    ['Editor/RedStrings/Board-And-My-Dependencies/', 'Click your avatar and open'],
    ['Editor/RedStrings/', 'Click your avatar, open'],
  ];
  const guides = Object.entries(menu).map(([name, label]) => {
    const page = '/docs/Features/Member-Settings/' + (name ? name + '/' : '');
    const article = read(page.slice(1) + 'index.html').split('<article class="documentation">')[1];
    const topic = name.toLowerCase() || 'settings';
    const keys = ['what-it-is', 'how-it-works'].map(part => 'help-member-' + topic + '-' + part + '-description');
    for (const key of keys) assert.ok(article.includes('<p>' + en[key] + '</p>'), key);
    if (name) assert.ok(article.includes(action + ' <strong>' + en[label] + '</strong>'), name);
    return {page, keys, label, name};
  });
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const [path, prompt] of prompts) {
      const t = translator(dictionary, '/docs/Features/' + path);
      assert.ok(t(prompt), name + ' ' + prompt);
      if (!prompt.endsWith('.')) assert.equal(t(prompt + ' '), t(prompt) + ' ', name);
    }
    for (const guide of guides) {
      const t = translator(dictionary, guide.page);
      for (const key of guide.keys) {
        assert.notEqual(catalog[key], en[key], name + ' ' + key);
        assert.equal(t(en[key]), catalog[key], name + ' ' + key);
      }
      if (!guide.name) continue;
      assert.equal(t(en[guide.label]) || en[guide.label], catalog[guide.label], name + ' ' + guide.label);
      assert.ok(t(action), name + ' ' + guide.page);
    }
  }
});

test('Administrator guides use the application help and preserve the direct administrator URLs', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const en = require('../i18n/data/en.i18n.json');
  const guides = require('./administrator-guides.cjs');
  for (const {page, route, keys, labels} of guides) {
    const article = read(page.slice(1) + 'index.html').split('<article class="documentation">')[1];
    assert.ok(article.includes('>' + route + '</code>'), page);
    for (const key of keys) assert.ok(article.includes('<p>' + en[key] + '</p>'), key);
    for (const text of labels) assert.ok(article.includes('>' + text + '<'), page + ' ' + text);
  }
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const {page, keys, labels} of guides) {
      const t = translator(dictionary, page);
      for (const key of keys) {
        assert.notEqual(catalog[key], en[key], name + ' ' + key);
        assert.equal(t(en[key]), catalog[key], name + ' ' + key);
      }
      if (region(name) === 'Europe') {
        for (const text of labels) assert.ok(t(text) && t(text) !== text, name + ' ' + text);
      }
    }
  }
});

test('Board view descriptions link to guides with localized instructions', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const en = require('../i18n/data/en.i18n.json');
  const guides = require('./board-view-guides.cjs');
  const article = page => read(page.slice(1) + 'index.html').split('<article class="documentation">')[1];
  const index = article(guides[0].page);
  assert.equal(guides.length, 58);
  for (const {page, key} of guides) {
    assert.ok(index.includes('href="' + page + '"') || page === guides[0].page, page);
    assert.ok(article(page).includes('<p>' + en[key] + '</p>'), key);
  }
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const {page, key} of guides) {
      assert.notEqual(catalog[key], en[key], name + ' ' + key);
      assert.equal(translator(dictionary, page)(en[key]), catalog[key], name + ' ' + key);
    }
  }
});

test('Board and card guides use the translated application help on the correct page', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const en = require('../i18n/data/en.i18n.json');
  const guides = require('./feature-guides.cjs');
  const linked = {
    'card-actions': ['card-activities', 'card-description', 'card-history', 'card-dependencies',
      'board-settings-subtasks', 'sidebar-custom-fields'],
    'board-settings': ['board-settings-subtasks', 'sidebar-custom-fields'],
  };
  const pages = new Map(guides.map(({id, page}) => [id, page]));
  assert.equal(pages.size, 65);
  assert.equal(new Set(pages.values()).size, pages.size);
  for (const {id, page, keys, detail} of guides) {
    const article = read(page.slice(1) + 'index.html').split('<article class="documentation">')[1];
    for (const key of keys) assert.ok(article.includes('<p>' + en[key] + '</p>'), key);
    if (detail) assert.ok(article.includes('<p>' + detail + '</p>'), page);
    for (const target of linked[id] || []) {
      assert.ok(article.includes('href="' + pages.get(target) + '"'), id + ' → ' + target);
    }
  }
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const {id, page, keys, detail} of guides) {
      const t = translator(dictionary, page);
      for (const key of keys) {
        assert.notEqual(catalog[key], en[key], name + ' ' + key);
        assert.equal(t(en[key]), catalog[key], name + ' ' + key);
      }
      if (region(name) === 'Europe' && detail) {
        const value = t(detail);
        assert.ok(value && value !== detail, name + ' ' + page);
        const tokens = text => (text.match(/__[^_]+__|%(?:\d+\$)?[a-zA-Z]/gu) || []).sort();
        assert.deepEqual(tokens(value), tokens(detail), name + ' ' + page);
      }
      if (region(name) === 'Europe' && linked['card-actions'].includes(id)) {
        const heading = read(page.slice(1) + 'index.html').match(/<h1[^>]*>([^<]+)<\/h1>/u)[1];
        assert.ok(t(heading), name + ' ' + heading);
      }
    }
  }
});

test('Snap examples keep their literal arguments and leave the following documentation translatable', async () => {
  const page = '/docs/Security/Security-Settings/';
  const article = url => read(url.slice(1) + 'index.html').split('<article class="documentation">')[1];
  const security = article(page);
  const developer = article('/docs/DeveloperDocs/Adding-new-Snap-settings-to-code/');
  assert.match(security, />sudo snap set wekan &lt;key&gt;=&lt;value&gt;<\/code>/u);
  assert.match(developer, />snap set wekan &lt;key&gt;='&lt;value&gt;'<\/code>/u);
  assert.doesNotMatch(security + developer, /<(?:key|value)>/iu);
  assert.equal(security.match(/<table>/gu)?.length, 2);
  assert.equal(developer.match(/<h2 /gu)?.length, 5);
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const en = require('../i18n/data/en.i18n.json');
  const keys = ['login', 'locked-users', 'problems-security'].map(id => 'help-admin-' + id + '-what-it-is-description');
  for (const key of keys) assert.ok(security.includes('<p>' + en[key] + '</p>'), key);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const t = translator(JSON.parse(read('i18n/' + name + '.json')), page);
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const key of keys) assert.equal(t(en[key]), catalog[key], name + ' ' + key);
  }
});

test('API correction instructions and the linked issue label translate together', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const pages = ['Boards', 'Cards', 'Role', 'Swimlanes', 'User'].map(guide => '/docs/API/' + guide + '/');
  const link = '<a href="https://github.com/wekan/wekan/issues/new">issue</a>.';
  const introduction = read('docs/API/Boards/index.html').match(/<p>(This page tries [^<]+)/u)[1];
  for (const page of pages) assert.ok(read(page.slice(1) + 'index.html').includes(introduction + link), page);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const api = dictionary.__docs['@api'];
    for (const page of pages) {
      const t = translator(dictionary, page);
      assert.ok(t(introduction) && t('issue'), name + page);
      assert.equal(t(introduction), api[introduction.trim()] + ' ', name + page);
      assert.equal(t('issue'), api.issue, name + page);
    }
  }
});

test('API tables translate permissions and examples without changing routes or other guides', async () => {
  const {orderedCatalogs, region} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const grades = ['Board admin', 'GlobalAdmin', 'Board access', 'May edit the card'];
  const page = '/docs/API/REST-API/';
  const source = read(page.slice(1) + 'index.html');
  for (const role of grades) assert.ok(source.includes('>Requires Auth (' + role + ')</th>'), role);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    if (region(name) !== 'Europe') continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const t = translator(dictionary, page);
    const roles = grades.map(role => t('Requires Auth (' + role + ')'));
    assert.equal(new Set(roles).size, grades.length, name);
    assert.ok(roles.every(Boolean) && roles[1].includes('GlobalAdmin'), name);
    for (const label of ['HTTP Method', 'Example', 'Requires Auth', 'Requires Admin Auth',
      'API URL / Code Link', 'Description', 'Required', 'Username', 'Email', 'Password']) {
      assert.ok(t(label), name + ' ' + label);
    }
    for (const [label, translated] of Object.entries(dictionary.__docs['@api'])) {
      assert.equal(t(label), translated, name + ' ' + label);
      assert.deepEqual(translationTokens(translated), translationTokens(label), name + ' ' + label);
    }
    const user = translator(dictionary, '/docs/API/User/');
    for (const operation of ['Enable sign-in', 'Disable sign-in', 'Signed-in user', 'User Information']) {
      assert.ok(user(operation), name + ' ' + operation);
      assert.equal(user(operation), t(operation), name + ' ' + operation);
    }
    assert.notEqual(user('Enable sign-in'), user('Disable sign-in'), name);
    assert.ok(t('Use JSON for sign-in requests.').includes('JSON'), name);
    assert.equal(t('/api/boards/:boardId/domains'), undefined);
  }
  const sample = {__docs: {'@api': {Argument: 'Argumentti'}}};
  assert.equal(translator(sample, page)('Argument'), 'Argumentti');
  assert.equal(translator(sample, '/docs/API/User/')('Argument'), 'Argumentti');
  assert.equal(translator(sample, '/docs/Features/')('Argument'), undefined);
  assert.equal(translator(sample, '/api/')('Argument'), undefined);
});

test('Administrator notices translate consistently across reports, settings and the user API', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const admin = '/docs/Features/Admin-Panel/';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const report = translator(dictionary, admin + 'Problems/Boards-Report/');
    const security = translator(dictionary, admin + 'Settings/Security/');
    const user = translator(dictionary, '/docs/API/User/');
    const restricted = 'Site administrators only.';
    const notices = [report(restricted), report('Search is case-insensitive.'),
      report('The pane is read-only.'), security('Off by default.')];
    assert.ok(notices.every(Boolean), name);
    assert.equal(new Set(notices).size, notices.length, name);
    assert.equal(security(restricted), report(restricted), name);
    assert.equal(user(restricted), report(restricted), name);
  }
});

test('All advisory labels preserve version ranges, release candidates and scores', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const labels = Object.values(english).filter(text => /^(?:CVSS: [\d.]+ — )?Affected WeKan v\d/u.test(text));
  assert.ok(labels.length >= 42);
  const templates = Object.entries(english).filter(([, text]) => text.startsWith('Affected WeKan __version__'));
  assert.equal(templates.length, 4);
  const versions = text => text.match(/CVSS: [\d.]+|v\d+(?:\.\d+)+(?:-rc\d+)?/gu);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = JSON.parse(fs.readFileSync('i18n/data/' + name + '.i18n.json', 'utf8'));
    for (const [key, source] of templates) {
      assert.notEqual(catalog[key], source, name);
      assert.equal(catalog[key].split('__version__').length, 2, name);
    }
    const dict = JSON.parse(read('i18n/' + name + '.json'));
    for (const source of labels) {
      const value = dict[source];
      assert.ok(value && value.includes('WeKan') && !value.includes('__version__'), name + ' ' + source);
      assert.deepEqual(versions(value), versions(source), name + ' ' + source);
    }
    assert.notEqual(dict['Affected WeKan v8.36 and later'].replace('v8.36', ''),
      dict['Affected WeKan v8.33 and earlier'].replace('v8.33', ''), name);
  }
});

test('All sync journals use translated actions and resolve the action placeholder', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const template = 'wekan-fi-text-c6c12fa14e4c051dd715';
  const journalKeys = new Map(Object.entries(english)
    .filter(([, text]) => text.startsWith('Durable, replay-safe journal of a Sync rule '))
    .map(([key, text]) => [text, key]));
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const catalog = JSON.parse(fs.readFileSync('i18n/data/' + name + '.i18n.json', 'utf8'));
    const dict = JSON.parse(read('i18n/' + name + '.json'));
    const descriptions = [...journalKeys.keys()].map(source => dict[source]);
    assert.equal(new Set(descriptions).size, journalKeys.size, name + ' distinct journal actions');
    assert.deepEqual(translationTokens(catalog[template]), translationTokens(english[template]), name);
    for (const [action, keys] of [
      ['add-swimlane', ['add-swimlane']],
      ['copy-card', ['copyCardPopup-title']],
      ['create-card', ['add-card']],
      ['link-card', ['linkCardPopup-title']],
      ['sort-list', ['listsortPopup-title']],
      ['checklist item', ['wekan-fi-text-f2525fa212f5b81eada3']],
      ['move-card', ['moveCardPopup-title']],
      ['move-card-to-board', ['wekan-fi-text-2c43b5ac07d2244e6545']],
      ['move-all-cards', ['wekan-fi-text-8a3c23af45bd25d9486d']],
      ['move-all-cards-to-board', ['wekan-fi-text-5e90967798d28a63290a']],
      ['checklist add/remove', ['add-checklist', 'r-d-remove-checklist']],
      ['card field (members, assignees, labels, dates)',
        ['card-field-visibility', 'members', 'assignees', 'labels', 'notification-delivery-part-dates']],
    ]) {
      const source = 'Durable, replay-safe journal of a Sync rule ' + action + ' action.';
      const value = dict[source];
      assert.ok(value && !value.includes('__action__'), name + ' ' + source);
      const full = catalog[journalKeys.get(source)];
      if (full && full !== source) assert.equal(value, full);
      else for (const key of keys) assert.ok(value.includes(catalog[key]), name + ' ' + key);
    }
  }
});

test('documentation navigation carries only an explicit valid language override', async () => {
  for (const [search, expected] of [
    ['?lang=fi&other=private', '&lang=fi'], ['?lang=', '&lang='], ['?lang=en', '&lang=en'],
    ['?lang=../bad', ''], ['?other=private', ''],
  ]) {
    const urls = [
      'https://wekan.fi/docs/API/Role/?mode=full#admin',
      'https://wekan.fi/docs/API/?lang=sv',
      'https://wekan.fi/docs/API/example.json',
      'https://wekan.fi/elsewhere/',
      'https://example.org/docs/API/',
    ];
    const links = urls.map(href => ({href}));
    await render(['fi'], null, '/docs/', undefined, {search, saved: 'de', links});
    assert.equal(links[0].href, urls[0].replace('#admin', expected + '#admin'));
    assert.deepEqual(links.slice(1).map(link => link.href), urls.slice(1));
  }
});

test('swimlane removal targets the example lane and board creation uses the signed-in owner', () => {
  const lanes = fs.readFileSync('docs/API/Swimlanes.md', 'utf8');
  const id = lanes.match(/"_id": "([^"]+)"/)[1];
  const deletion = lanes.split('# Delete a swimlane')[1];
  assert.ok(deletion.includes('Deleting a swimlane also removes its cards.'));
  assert.match(deletion, /-X DELETE/);
  assert.ok(deletion.includes('/swimlanes/' + id));
  assert.doesNotMatch(deletion, /\/cards\//);
  assert.equal(lanes.match(/Requires Auth \(Board write access\)/g).length, 2);
  const create = fs.readFileSync('docs/API/Boards.md', 'utf8').split('## Create board')[1];
  assert.ok(create.includes('The signed-in user becomes the board owner.'));
  assert.doesNotMatch(create, /"(owner|isAdmin|isActive|isNoComments|isCommentOnly)"/);
  assert.match(create, /-X POST/);
});

test('card API examples use matching IDs and the update sends the revision', () => {
  const guide = fs.readFileSync('docs/API/Cards.md', 'utf8');
  const create = guide.split('# Add Card to List-Board-Swimlane')[1].split('# Update a card')[0];
  const id = create.match(/"_id": "([^"]+)"/)[1];
  const edit = guide.split('# Update a card')[1].split('# Delete a card')[0];
  const remove = guide.split('# Delete a card')[1].split('# Code')[0];
  assert.ok(edit.includes('/api/cards/' + id));
  assert.match(edit, /curl -i [\s\S]+If-Match: \$CARD_ETAG[\s\S]+-X PUT/);
  assert.match(remove, /-X DELETE/);
  for (const section of [edit, remove]) {
    assert.ok(section.includes('/cards/' + id));
    assert.ok(section.includes('"_id": "' + id + '"'));
    assert.doesNotMatch(section, /Requires Admin Auth/);
  }
  assert.doesNotMatch(create + remove, /"authorId"/);
  const index = read('docs/API/REST-API/index.html');
  for (const action of ['update', 'delete']) {
    assert.ok(index.toLowerCase().includes('#' + action + '-a-card">' + action + ' a card.</a>'));
  }
});

test('multi-file imports keep the Plane export, rule and import button instructions distinct', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const names = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const examples = [
    ['Plane', '0a31ed2c5fd25306efdb'],
    ['Asana', 'bf8d3f3b6374ee8e1b0b'],
    ['Rules', 'cb0e7b70c7d1b25d15a5'],
    ['Vikunja', 'da1fa0d265b959dea25c'],
    ['Azure-DevOps', 'bee4c256c89459837d7f'],
    ['Azure-DevOps', 'd1e016b14ae2dcfa4707'],
    ['Discord', 'd7b42fb8ddccfca83b6a'],
    ['Asana', 'f6119b38490e62b10b84'],
    ['Businessmap', '214f0c4892bf353d8cf3'],
    ['ClickUp', '9536d69e5a75087618be'],
  ];
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const messages = examples.map(([format, key]) => {
      const source = english['wekan-fi-text-' + key];
      const value = translator(dictionary, base + format + '/')(source);
      assert.ok(value && value.trim() !== source, name + ' ' + source);
      return value.trim();
    });
    const [plane, button, rules] = messages;
    assert.ok(plane.includes('Plane'), name);
    for (const archive of messages.slice(-2)) {
      assert.equal(new Set([button, rules, archive]).size, 3, name);
    }
  }
});

test('export guides translate the scope, selection steps and URL instructions', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const names = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const base = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/';
  const sidebar = ' in the All Boards\nsidebar, select the boards, then ';
  const steps = [
    ['Asana', 'To export only some boards, use ', sidebar],
    ['Notion', 'To export only some boards: open ', sidebar + 'click '],
    ['Excel', 'To export only some boards: ', sidebar],
    ['Businessmap', 'To export only some boards, choose ', sidebar],
  ];
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    function translated(format, source) {
      const value = translator(dictionary, base + format + '/')(source);
      assert.ok(value && value.trim() && value.trim() !== source.trim(), name + ' ' + source);
      return value.trim();
    }
    for (const [format, start, middle] of steps) {
      translated(format, start);
      translated(format, middle);
      assert.notEqual(translated(format, 'Multi-Selection'), translated(format, 'Export'), name);
    }
    translated('Asana', 'You can export a board, a swimlane, a list or a single card.');
    translated('Redmine', 'To export only the selected boards, add this parameter to the URL.');
    translated('Taiga', ' to export only those boards.');
  }
});

test('format guides translate the import method, code heading and history links', async () => {
  const {translator} = await import('../js/translate-text.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const names = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const guide = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Businessmap/';
  const history = ['633eb106d7e222616863', '9b547f99f167f463c541'].map(id => english['wekan-fi-text-' + id]);
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const page of ['/hall-of-fame/clonebleed/', '/hall-of-fame/webhookbleed/']) {
      const method = translator(dictionary, page)(' Meteor method in ').trim();
      assert.notEqual(method, 'Meteor method in', name + page);
      assert.ok(method.includes('Meteor'), name + page);
    }
    const translate = translator(dictionary, guide);
    const messages = ['An import is sent to the ', ' Meteor method in\n',
      "This format's own code:", ...history].map(source => {
      const value = translate(source);
      assert.ok(value && value.trim() && value.trim() !== source.trim(), name + ' ' + source);
      return value.trim();
    });
    assert.equal(new Set(messages).size, messages.length, name);
    assert.ok(messages[1].includes('Meteor'), name);
  }
});

test('shared import guides distinguish bulk transfers and retained data', async () => {
  const guide = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Asana/';
  const headings = ['How to import', 'How to import many boards at once',
    'How to export', 'How to export all boards at once', 'Format details',
    'What is kept', 'What is not kept', 'See also', 'Related files'];
  const english = JSON.parse(fs.readFileSync('i18n/data/en.i18n.json', 'utf8'));
  const routes = [english['wekan-fi-text-889c8c2a2c60ea8c0578'], english['wekan-fi-text-8d66ce5befc77b9bf2ad']];
  const locales = JSON.parse(fs.readFileSync('i18n/locales.json', 'utf8'));
  const tested = new Set();
  for (const [tag, [name]] of Object.entries(locales)) {
    if (/^en(?:[-_]|$)/.test(name) || tested.has(name)) continue;
    const file = 'i18n/docs/' + name + '.json';
    const shared = JSON.parse(fs.readFileSync(file, 'utf8'))['*'];
    tested.add(name);
    const {nodes} = await render([tag], null, guide, [...headings, ...routes, 'How to import']);
    const translated = nodes.slice(0, headings.length).map(node => node.data);
    for (const [i, key] of headings.entries()) {
      assert.notEqual(translated[i], key, name + ' ' + key);
      if (shared[key]) assert.equal(translated[i], shared[key], name + ' ' + key);
    }
    const [single, bulk] = nodes.slice(headings.length).map(node => node.data);
    assert.notEqual(single, routes[0], name + ' single board export');
    assert.notEqual(bulk, routes[1], name + ' bulk export');
    assert.ok(single.includes('GET'), name);
    // The opening parenthesis precedes the inline route for a single board.
    assert.ok(bulk.includes(')'), name);
    assert.equal(nodes.at(-1).data, 'How to import');
    assert.equal(new Set(translated).size, headings.length, name);
  }
  for (const name of ['ht', 'az-LA', 'fa', 'kn', 'sw', 'yue_CN']) assert.ok(tested.has(name), name);
});

test('the footer translates the Finnish trademark link and the following sentence', async () => {
  const locales = JSON.parse(fs.readFileSync('i18n/locales.json', 'utf8'));
  const keys = ['Registered trademark in Finland', '. Other countries usually honor trademarks of one country.'];
  const expected = {
    eo: 'Registrita varmarko en Finnlando',
    fa: 'علامت تجاری ثبت‌شده در فنلاند',
    he: 'סימן מסחר רשום בפינלנד',
    hi: 'फ़िनलैंड में पंजीकृत ट्रेडमार्क',
    id: 'Merek dagang terdaftar di Finlandia',
    sr: 'Жиг регистрован у Финској',
  };
  const tested = new Set();
  for (const [tag, [name]] of Object.entries(locales)) {
    if (/^en(?:[-_]|$)/.test(name) || tested.has(name)) continue;
    tested.add(name);
    const {nodes} = await render([tag], null, '/', [keys[0], keys[1].replace('. ', '.\n    '), keys[0]]);
    const catalog = JSON.parse(fs.readFileSync('i18n/data/' + name + '.i18n.json', 'utf8'));
    const label = catalog['wekan-fi-registered-trademark-in-finland'];
    const notice = catalog['wekan-fi-text-b25636ceda5917ce5457'];
    assert.equal(nodes[0].data, expected[name] || label, name);
    assert.equal(nodes[1].data, notice, name);
    assert.notEqual(label.toLowerCase(), keys[0].toLowerCase(), name);
    assert.notEqual(notice, keys[1], name);
    assert.equal(nodes[2].data, keys[0]);
  }
});

test('the homepage compares programs in import menu groups', () => {
  const page = read('index.html');
  assert.doesNotMatch(page, /Trello Attachments Downloader/);
  assert.match(page, /id="mass-import-export-sync"/);
  assert.equal((page.match(/data-group="/g) || []).length, 13);
  assert.equal((page.match(/data-program="/g) || []).length, 88);
  assert.match(page, /data-program="trello".*?>Trello<.*?✓.*?✓.*?✓/);
  assert.match(page, /data-program="slack".*?>Slack<.*?✓.*?—.*?—/);
});

test('home page feature headings, security link and license are localized', () => {
  const names = new Set(Object.values(JSON.parse(fs.readFileSync('i18n/locales.json', 'utf8'))).map(([name]) => name));
  const labels = ['Access controls', 'Self-hosted option', 'Standard for Public Code',
    'More about security', 'Trello Attachments Downloader', 'WeKan is MIT License (MIT)',
    'Hall of Shame of fake non-WeKan companies'];
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const label of labels) {
      assert.ok(dictionary[label]?.trim() && dictionary[label] !== label, name + ' ' + label);
    }
    assert.match(dictionary['Hall of Shame of fake non-WeKan companies'], /WeKan/, name);
    assert.doesNotMatch(dictionary['Trello Attachments Downloader'], /Laitteistovaatimukset|Najnowsza wersja|Versão mais recente/);
  }
});

test('the public code assessment keeps the year and both criterion counts after the link', async () => {
  const locales = JSON.parse(fs.readFileSync('i18n/locales.json', 'utf8'));
  const key = 'wekan-fi-assessment-was-made-at-2023-11-currently';
  const source = JSON.parse(fs.readFileSync('i18n/data/en.i18n.json', 'utf8'))[key];
  const tested = new Set();
  for (const [tag, [name]] of Object.entries(locales)) {
    if (/^en(?:[-_]|$)/.test(name) || tested.has(name)) continue;
    tested.add(name);
    const {nodes} = await render([tag], null, '/', [' ' + source.replace('. Currently', '.\nCurrently'), source]);
    const sentence = nodes[0].data;
    assert.notEqual(sentence.trim().replace(/\s+/g, ' '), source, name);
    assert.ok(sentence.startsWith(' '), name);
    assert.match(sentence, /WeKan/, name);
    // Some translations spell out the month.
    for (const number of ['2023', '8', '16']) assert.ok(sentence.match(/\d+/g)?.includes(number), name);
    assert.equal(nodes[1].data, source);
  }
});

test('Finnish program table headings use nouns only on the homepage', async () => {
  const { translator } = await import('../js/translate-text.mjs');
  const dictionary = JSON.parse(read('i18n/fi.json'));
  const home = translator(dictionary, '/');
  assert.deepEqual(['Program', 'Import', 'Export', 'Sync'].map(label => home(label) ?? label),
    ['Ohjelma', 'Tuonti', 'Vienti', 'Sync']);
  assert.equal(translator(dictionary, '/install/')('Import'), dictionary.Import);
  assert.equal(home('IFTTT Rules'), 'IFTTT-säännöt');
});

test('the Boards overview is translated in every non-English browser catalog', async () => {
  const locales = JSON.parse(fs.readFileSync('i18n/locales.json', 'utf8'));
  const key = 'wekan-fi-you-can-make-many-boards-for-different';
  const source = JSON.parse(fs.readFileSync('i18n/data/en.i18n.json', 'utf8'))[key];
  const tested = new Set();
  for (const [tag, [name]] of Object.entries(locales)) {
    if (/^en(?:[-_]|$)/.test(name) || tested.has(name)) continue;
    tested.add(name);
    const expected = JSON.parse(fs.readFileSync('i18n/data/' + name + '.i18n.json', 'utf8'))[key];
    assert.ok(expected?.includes('WeKan') && expected !== source, name);
    const {nodes} = await render([tag], null, '/', [source, source]);
    assert.equal(nodes[0].data, expected, name);
    assert.equal(nodes[1].data, source, name);
  }
});

test('audit warnings distinguish exact English matches and unexpected scripts', () => {
  const names = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const english = require('../i18n/data/en.i18n.json');
  const match = english['wekan-fi-text-67459c0b4eaeb2b39f70'];
  const latin = english['wekan-fi-text-ce05ab8f293013019e17'];
  const scripts = Object.values(english).filter(text => text.startsWith('The existing wrong-script scan found '));
  assert.deepEqual(scripts.map(text => text.split(' found ')[1].split(' ')[0]).sort(),
    ['armenian', 'cjk', 'kana', 'telugu']);
  const warnings = [match, latin, ...scripts];
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    assert.equal(new Set(warnings.map(source => dictionary[source])).size, warnings.length, name);
    for (const source of warnings) {
      const message = dictionary[source];
      assert.ok(message && message !== source, name + ' ' + source);
      assert.equal(message.includes('fill-translations'), source === match, name + ' ' + source);
      if (scripts.includes(source)) {
        assert.equal(message.includes('CJK'), source.includes(' cjk '), name + ' ' + source);
      }
    }
  }
});

test('audit messages retain literal JSON names and distinguish Zulu and Bulgarian matches', () => {
  const names = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const english = require('../i18n/data/en.i18n.json');
  const example = english['wekan-fi-text-1073c6df410e05391d7b'];
  const warnings = [example, example + ' ' + english['wekan-fi-text-fdca4f22e9abde3b8cbf'],
    example + ' ' + english['wekan-fi-text-bed162c9fcdee42a2585']];
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const source of [...warnings, 'Local commit', english['wekan-fi-text-975352cc23a899fc05e9']]) {
      assert.ok(dictionary[source] && dictionary[source] !== source, name + ' ' + source);
    }
    const translated = warnings.map(source => dictionary[source]);
    assert.equal(new Set(translated).size, 3, name);
    for (const message of translated) {
      for (const literal of ['JSON', 'title', 'description']) {
        assert.ok(message.includes(literal), name + ' missing ' + literal);
      }
    }
    if (name === 'ks') {
      assert.equal(dictionary['Bulgarian (Български)'], 'بلغٲری (Български)');
      assert.ok(translated[2].includes('بلغٲری'));
    }
  }
});

test('all browser catalogs distinguish language matches and replacement batches in audit evidence', () => {
  const names = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const english = Object.values(require('../i18n/data/en.i18n.json'));
  const sources = english.filter(text => text.startsWith('The phrase exactly matches the same key in '));
  const batches = english.filter(text => text.startsWith('This changed value belongs to the batch'));
  const quoted = english.filter(text =>
    text.startsWith('The full wording matches the same key') ||
    text.startsWith('The pulled wording contains'));
  const tarjeta = quoted.filter(text => text.includes('“tarjeta”'));
  assert.equal(tarjeta.length, 3);
  assert.ok(quoted.some(text => text.includes('“pièce jointe”')));
  const galician = batches.find(text => text.includes('Portuguese replacements in Galician'));
  assert.ok(galician);
  const triple = sources.find(text => ['Indonesian', 'Malay', 'Vietnamese'].every(lang => text.includes(lang)));
  assert.ok(triple);
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const messages = new Set();
    for (const source of sources) {
      const value = dictionary[source];
      assert.ok(value?.trim() && !value.includes('The phrase exactly matches'), name + ' ' + source);
      assert.ok(!messages.has(value), name + ' repeated translation for ' + source);
      messages.add(value);
    }
    for (const source of batches) {
      const value = dictionary[source];
      assert.ok(value?.trim() && !value.includes('This changed value belongs'), name + ' ' + source);
      assert.ok(!messages.has(value), name + ' indistinguishable replacement batch ' + source);
      messages.add(value);
    }
    for (const source of quoted) {
      const sample = source.match(/“([^”]+)”/u)[1];
      const value = dictionary[source];
      assert.ok(value?.includes(sample) && !/^The (full wording matches|pulled wording contains)/.test(value),
        name + ' ' + source);
      assert.ok(!messages.has(value), name + ' repeated explanation for ' + sample);
      messages.add(value);
    }
    // The same quoted Spanish word occurs in three different target languages.
    if (name === 'tpi') {
      const targets = { Esperanto: 'Esperanto', Basque: 'Euskara', 'Catalan (Valencian)': 'Català (Valencià)' };
      for (const source of tarjeta) {
        const target = source.match(/in the (.+?) locale/)[1];
        assert.ok(dictionary[source].includes(targets[target]), source);
        assert.ok(dictionary[source].includes('Español'), source);
      }
    }
    // Both word orders occur. Check which language replaced which.
    if (name === 'tpi') assert.match(dictionary[galician], /Português long ples bilong ol tok long Galego/);
    if (name === 'ja-HI') assert.match(dictionary[galician], /がりしあごのぶんをぽるとがるごのぶんに/);
    const examples = {
      tpi: ['Bahasa Indonesia', 'Bahasa Melayu', 'Tiếng Việt'],
      'ja-HI': ['いんどねしあご', 'まれえご', 'べとなむご'],
      cmn: ['印度尼西亚语', '马来语', '越南语'],
    };
    for (const language of examples[name] || []) {
      assert.ok(dictionary[triple].includes(language), name + ' missing ' + language);
    }
  }
});

test('browser dictionaries distinguish calendar names from related-language vocabulary', () => {
  const names = new Set(Object.values(require('../i18n/locales.json')).map(([name]) => name));
  const english = require('../i18n/data/en.i18n.json');
  const calendar = english['wekan-fi-text-bff8af6a23b6629c2784'];
  const vocabulary = english['wekan-fi-text-d424225f4697cbbf973d'];
  for (const name of names) {
    if (/^en(?:[-_]|$)/.test(name)) continue;
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const source of [calendar, vocabulary]) {
      const value = dictionary[source];
      assert.ok(value?.trim() && value !== source, name + ' ' + source);
      if (name === 'ja-HI') assert.doesNotMatch(value, /\p{Script=Han}/u);
    }
    assert.notEqual(dictionary[calendar], dictionary[vocabulary], name);
  }
});

test('menu paths retain import names and translate Problems outside guides', async () => {
  const { translator } = await import('../js/translate-text.mjs');
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const prefix = 'All Boards → Add Board → Import → Import board → ';
  const routes = Object.values(require('../i18n/data/en.i18n.json'))
    .filter(source => source.startsWith(prefix));
  assert.ok(routes.length >= 66);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const advisory = translator(dictionary, '/hall-of-fame/jambleed/');
    assert.ok(advisory('Admin Panel → Problems'), name);
    const translate = translator(dictionary, '/docs/');
    for (const source of routes) {
      const steps = translate(source)?.split(' → ');
      assert.equal(steps?.length, 5, name + ' ' + source);
      assert.equal(steps[4], source.slice(prefix.length), name + ' ' + source);
      assert.notEqual(steps.slice(0, 4).join(' → ') + ' → ', prefix, name);
    }
  }
});

test('site fragments reuse matching catalog labels and retain menu separators', async () => {
  const { translator } = await import('../js/translate-text.mjs');
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const labels = require('../i18n/label-variants.json');
  const words = text => text.toLowerCase().match(/[\p{L}\p{N}]+/gu);
  for (const [source, [key, pattern]] of Object.entries(labels)) {
    // Numbered steps, issue links and dated headings keep their literal
    // numbers outside the label. Only the label itself can change wording.
    assert.deepEqual(pattern.match(/%s/g), ['%s'], source);
    assert.doesNotMatch(pattern.replace('%s', ''), /\p{L}/u, source);
    assert.deepEqual(words(source), words(pattern.replace('%s', () => english[key])), source);
  }
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const catalog = JSON.parse(fs.readFileSync('i18n/data/' + name + '.i18n.json', 'utf8'));
    const translate = translator(dictionary, '/docs/');
    for (const [source, [key, pattern]] of Object.entries(labels)) {
      const label = catalog[key]?.trim();
      assert.ok(label, name + ' ' + key);
      if (label.toLowerCase() === english[key].toLowerCase()) continue;
      const translated = translate(source);
      assert.ok(translated && translated !== source, name + ' ' + source);
      if (/\d/u.test(pattern)) {
        const [prefix, suffix] = pattern.split('%s');
        assert.ok(translated.startsWith(prefix) && translated.endsWith(suffix), name + ' ' + source);
      }
      assert.doesNotMatch(translated, /%s|[།。।።۔.][.:!]$/u, name + ' ' + source);
    }
    const advisory = translator(dictionary, '/hall-of-fame/');
    assert.equal(advisory('Normal, assigned only'), catalog[labels['Normal, assigned only'][0]], name);
    const override = translator({...dictionary, __docs: {'/docs/': {'Files (': 'Fichiers ('}}}, '/docs/');
    assert.equal(override('Files ('), 'Fichiers (');
    assert.equal(translate('Board => ☰ =>'), catalog.board + ' => ☰ =>', name);
    assert.equal(translate('Export all boards…'), catalog['export-all-boards'] + '…', name);
    assert.equal(translate('Board => ☰ => example'), undefined, name);
  }
});

test('Tagalog checklist messages preserve placeholders and avoid duplicated endings', async () => {
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const en = require('../i18n/data/en.i18n.json');
  const tl = require('../i18n/data/tl.i18n.json');
  const messages = Object.entries(tl).filter(([, value]) => /tseklist/iu.test(value));
  assert.ok(messages.length >= 64);
  for (const [key, value] of messages) {
    assert.deepEqual(translationTokens(value), translationTokens(en[key]), key);
  }
  assert.doesNotMatch(JSON.stringify(tl), /tsek-listahanahan/iu);
});

test('Guide lists use the correct UI labels in order and prefer complete translations', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const lists = require('../i18n/label-lists.json');
  const sourceKeys = new Map(Object.entries(english).map(([key, text]) => [text, key]));
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const patterns = new Map();
  for (const [source, keys] of Object.entries(lists)) {
    const prefix = source.match(/^[:;] /u)?.[0] || '';
    let rest = source.slice(prefix.length);
    const separators = [];
    for (const key of keys) {
      const label = english[key];
      assert.equal(rest.slice(0, label.length).toLowerCase(), label.toLowerCase(), source);
      rest = rest.slice(label.length);
      const separator = rest.match(/^(?:, |: | \/ | → | — | and | or | & |[.;]$)/u)?.[0] || '';
      separators.push(separator);
      rest = rest.slice(separator.length);
    }
    assert.equal(rest, '', source);
    patterns.set(source, {prefix, separators});
  }
  assert.ok(lists[Object.keys(lists).find(s => s.includes('Cumulative Flow, Control,'))]
    .includes('board-view-control-chart'));
  assert.ok(lists[Object.keys(lists).find(s => s.includes('Cumulative Flow, Control Chart,'))]
    .includes('wekan-fi-control-chart'));
  assert.ok(lists[Object.keys(lists).find(s => s.startsWith('Dependencies: is blocked by'))]
    .includes('dependency-type-blocks'));
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const catalog = JSON.parse(fs.readFileSync('i18n/data/' + name + '.i18n.json', 'utf8'));
    const labelFor = key => {
      const label = catalog[key].trim().replace(/ +/gu, ' ');
      return ['bo', 'dz'].includes(name) ? label.replace(/[་།]+$/u, '') : label;
    };
    const connector = source => {
      const [first, last] = lists[source].map(labelFor);
      const value = dictionary[source];
      assert.ok(value.startsWith(first) && value.endsWith(last), name + ' ' + source);
      return value.slice(first.length, -last.length);
    };
    const and = connector('Title and description');
    const or = connector('Keep or discard');
    assert.ok(and.trim() && or.trim() && and !== or, name);
    assert.doesNotMatch(and + or, /\b(?:and|or)\b/iu, name);
    for (const [source, keys] of Object.entries(lists)) {
      const value = dictionary[source];
      const message = name + ' ' + source;
      assert.ok(value && value !== source, message);
      assert.doesNotMatch(value, /__\w+__|%(?:\d+\$)?[a-zA-Z]|<\/?\w/u, message);
      const full = catalog[sourceKeys.get(source)];
      if (full && full !== source) {
        assert.equal(value, full, message);
        continue;
      }
      const labels = keys.map(labelFor);
      assert.ok(labels.every(Boolean), message);
      const comma = value.includes('、') ? '、' : value.includes('، ') ? '، ' : ', ';
      const {prefix, separators} = patterns.get(source);
      const joins = new Map([[' and ', and], [' & ', and], [' or ', or], [', ', comma]]);
      const expected = prefix + labels.map((label, i) => {
        const after = separators[i];
        if (after === '.') {
          assert.match(value, /[.。।།۔!?]$/u, message);
          return /[.。।།۔!?]$/u.test(label) ? label : label + value.at(-1);
        }
        return label + (joins.get(after) ?? after);
      }).join('');
      assert.deepEqual(translationTokens(value), translationTokens(source), message);
      assert.equal(value, expected, message);
    }
    if (['bo', 'dz'].includes(name)) {
      assert.match(dictionary['Undo and redo.'], /།$/u);
      for (const source of Object.keys(lists)) {
        assert.doesNotMatch(dictionary[source], /[་།]་(?:དང་|ཡང་ན་)|།[།.]$/u);
      }
    }
    assert.doesNotMatch(dictionary['Drag and drop, collapse'], /崩溃|坍塌|انهيار/u);
  }
  assert.match(JSON.parse(read('i18n/zh.json'))['Watch, Star'], /、/u);
  assert.match(JSON.parse(read('i18n/ar.json'))['Watch, Star'], /، /u);
});

test('Storage labels retain S3/MinIO as one product label in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const data = JSON.parse(fs.readFileSync('i18n/data/' + name + '.i18n.json', 'utf8'));
    assert.ok(data['s3-minio-storage'].includes('S3/MinIO'), name);
    for (const key of ['attachment', 'checklists', 'attachment-limits', 'export-board-without-archive',
      'export-board-without-attachments', 'impersonate-user', 's3-minio-storage',
      'admin-people-currently-online', 'avatars', 'storage', 'collapse', 'board-view-collapse']) {
      assert.deepEqual(translationTokens(data[key]), translationTokens(english[key]), name + ' ' + key);
    }
  }
});

test('Hindi discard and Admin Panel labels use Hindi throughout the guides', async () => {
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  for (const name of ['hi', 'hi-IN']) {
    const data = require('../i18n/data/' + name + '.i18n.json');
    assert.equal(data.discard, 'छोड़ें');
    assert.equal(data['admin-panel'], 'व्यवस्थापक पैनल');
    for (const [key, value] of Object.entries(data)) {
      if (value.includes(data['admin-panel']) || key === 'discard') {
        assert.deepEqual(translationTokens(value), translationTokens(english[key]), key);
      }
    }
    assert.doesNotMatch(read('i18n/' + name + '.json'), /व्यवस्थापक Panel|Disकार्ड/u);
  }
});

test('Database guides keep both minimum versions and the FerretDB alternative in every locale', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const fragments = [
    'Historical guide.',
    'For current WeKan, use',
    'The SAP HANA Express Docker test is opt-in. Direct connections require',
    'MongoDB 4.4 or newer',
    'FerretDB or MongoDB 4.4 or newer',
    'WeKan 14.20 or later',
    'WeKan 14.20 and later require MongoDB 4.4 or newer for direct connections.',
    'Direct connections require'
  ];
  const names = value => value.match(/WeKan 14\.20|WeKan|MongoDB 4\.4|FerretDB|SAP HANA Express|Docker/gu)?.sort();
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const source of fragments) {
      const value = dictionary[source];
      const message = name + ' ' + source;
      assert.ok(value && value !== source, message);
      assert.deepEqual(names(value), names(source), message);
      assert.deepEqual(translationTokens(value), translationTokens(source), message);
    }
    const mongo = dictionary['MongoDB 4.4 or newer'];
    for (const path of ['/install/', '/upgrade/', '/docs/', '/docs/Databases/', '/docs/Databases/MongoDB/']) {
      assert.equal(translator(dictionary, path)('MongoDB 4.4 or newer'), mongo, name + ' ' + path);
    }
    for (const guide of ['Compatibility-Guide', 'Driver-System', 'Version-Management']) {
      const translate = translator(dictionary, '/docs/Databases/MongoDB/' + guide + '/');
      const choice = translate('FerretDB or MongoDB 4.4 or newer');
      assert.ok(choice.includes('FerretDB') && choice.includes(mongo), name + ' ' + guide);
    }
  }
});

test('Migration warnings distinguish old servers from supported targets across database and upgrade guides', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const [history, sources, before, move, destination, exemption, warning, check] = [
    '. Older MongoDB versions are migration sources only. The driver and version information below describes earlier WeKan releases.',
    'Migration sources only',
    'Before upgrading to',
    '. Older versions are migration sources only. Migrate your data to a newer MongoDB server or to a',
    'supported database through FerretDB',
    '. If you already use FerretDB, this change requires no migration.',
    '. Older MongoDB versions can only serve as migration sources. Before upgrading WeKan, migrate the data to a newer MongoDB server or to a supported database through FerretDB. Installations already using FerretDB need no migration for this change.',
    ', check your external MongoDB server. Both the application and the optional oplog require'
  ];
  const products = text => (text.match(/MongoDB|FerretDB|WeKan|oplog/gu) || []).sort();
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const verify = (path, source, expected = products(source)) => {
      const value = translator(dictionary, path)(source);
      const message = name + ' ' + path + ' ' + source;
      assert.ok(value && value !== source, message);
      assert.deepEqual(products(value), expected, message);
      assert.deepEqual(translationTokens(value), translationTokens(source), message);
      assert.doesNotMatch(value, /[#$@]|  |[.。]{2}/u, message);
      return value;
    };
    for (const guide of ['Compatibility-Guide', 'Driver-System', 'Version-Management']) {
      verify('/docs/Databases/MongoDB/' + guide + '/', history);
    }
    const supported = '/docs/Databases/Supported/';
    verify(supported, sources);
    verify(supported, warning);
    const upgrade = '/upgrade/';
    for (const source of [before, 'WeKan 14.20 or later', check, 'MongoDB 4.4 or newer', destination, exemption]) {
      verify(upgrade, source);
    }
    // The upgrade page explicitly names MongoDB in both the warning and the destination.
    verify(upgrade, move, ['MongoDB', 'MongoDB']);
  }
});

test('Installation and database guides preserve the tested versions and separate FerretDB results', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const pages = {
    '/docs/Backup/Backup/': [
      'Alternative',
    ],
    '/docs/Databases/MongoDB/': [
      'WeKan requires',
      'for direct application and oplog connections. Use older MongoDB versions only as migration sources. See',
      'supported databases',
      'for the versions tested.',
      'runs MongoDB 7. Alternatively, use',
    ],
    '/docs/Databases/Supported/': [
      'Supported databases',
      'database supported by FerretDB v1',
      'FerretDB v1 versions tested with WeKan',
      'Quick check passed',
      'Separate FerretDB 2 comparison',
    ],
    '/docs/Databases/': [
      'Supported databases',
      'FerretDB 2 — PostgreSQL with the DocumentDB extension',
      'for the application and the optional oplog. Use older servers only as migration sources. You can migrate to a newer MongoDB server or a supported database through FerretDB.',
      '— database checks for MongoDB 6, 7, 8 and 9',
    ],
    '/docs/Features/Admin-Panel/Problems/Database-problems/': [
      'Supported databases',
    ],
    '/docs/Design/Multiverse/Alternative-Architectures/': [
      'Comparison',
    ],
    '/docs/': [
      'WeKan database checks',
      '. Use older servers only as migration sources. Alternatively, use a supported database through FerretDB. Database checks passed for MongoDB 6, 7, 8 and 9. FerretDB v2 with PostgreSQL 17/DocumentDB passed a separate check.',
    ],
    '/install/': [
      'WeKan database checks',
      'for both the application and the optional oplog. Use older servers only as',
      'migration sources',
      '. Alternatively, use one of the databases supported by FerretDB v1.',
      'MongoDB 6, 7, 8 and 9',
    ],
  };
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const [path, sources] of Object.entries(pages)) {
      const translate = translator(dictionary, path);
      for (const source of sources) {
        const value = translate(source);
        const message = name + ' ' + path + ' ' + source;
        assert.ok(value && value.toLowerCase() !== source.toLowerCase(), message);
        assert.deepEqual(translationTokens(value), translationTokens(source), message);
        for (const term of source.match(/FerretDB(?: v?[12])?|PostgreSQL(?: 17)?|DocumentDB|oplog|WeKan|MongoDB(?: 7)?/gu) || []) {
          assert.ok(value.includes(term), message + ' missing ' + term);
        }
        if (source.includes('MongoDB 6')) {
          assert.match(value, /6.*7.*8.*9/u, message);
          assert.doesNotMatch(value, /サポート終了/u, message);
        }
      }
    }
  }
});

test('Translation audit status notes identify the reviewed language in every catalog', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const locales = require('../i18n/locales.json');
  const notes = [
    ['Malagasy and all-language semantic review remain unfinished.', 'mg'],
    ['Irish and all-language semantic review remain unfinished.', 'ga'],
    ['Full semantic and all-language verification remain unfinished.', ''],
    ['Haitian semantic review and the all-language objective remain unfinished.', 'ht'],
    ['Further Malagasy translations and all-language semantic review remain unfinished.', 'mg'],
    ['Scottish Gaelic and all-language translation and semantic review are unfinished.', 'gd'],
    ['Malagasy semantic review and the all-language objective remain unfinished.', 'mg'],
    ['Remaining Irish feature text and all-language semantic review are unfinished.', 'ga'],
  ];
  for (const name of orderedCatalogs(locales)) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const translate = translator(dictionary, '/docs/Features/Translations/Audit/');
    const results = new Set();
    for (const [source, language] of notes) {
      const value = translate(source);
      const message = name + ' ' + source;
      assert.ok(value && value !== source, message);
      assert.deepEqual(translationTokens(value), translationTokens(source), message);
      if (language) assert.ok(value.includes(locales[language][2]), message);
      results.add(value);
    }
    assert.equal(results.size, notes.length, name);
    if (name === 'mn') assert.equal(translate('Translations'), 'Орчуулгууд');
  }
});

test('Import and notification audit headings retain dates, language names and group order', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const locales = require('../i18n/locales.json');
  const headings = Object.values(require('../i18n/data/en.i18n.json')).filter(text =>
    /(?:notification preferences|import instructions(?:, (?:first|middle|final|remaining|second) (?:group|batch))?) — 2026-10-(?:07|08|09|13)$/iu.test(text)
    && !/^(?:Xhosa|Southern Sotho) /u.test(text));
  assert.equal(headings.length, 98);
  const groups = {first: 1, remaining: 2, middle: 2, final: 3};
  for (const name of orderedCatalogs(locales)) {
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), '/docs/Features/Translations/Audit/');
    const results = new Set();
    for (const source of headings) {
      const value = translate(source);
      const message = name + ' ' + source;
      assert.ok(value && value !== source, message);
      assert.ok(value.endsWith(source.slice(-10)), message);
      assert.deepEqual(translationTokens(value), translationTokens(source), message);
      const group = source.match(/, (\w+) group —/u)?.[1];
      if (group) {
        const total = /^(Zulu|Afrikaans|Galician) /u.test(source) ? 3 : 2;
        assert.ok(value.includes(groups[group] + '/' + total), message);
      }
      if (source.startsWith('Hiragana ')) assert.ok(value.includes(locales['ja-hira'][2]), message);
      if (source.startsWith('Catalan and Valencian ')) assert.ok(value.includes(locales['ca-valencia'][2]), message);
      if (source.startsWith('Tasks.org ')) assert.match(value, /Tasks\.org.*monday\.com/u, message);
      results.add(value);
    }
    assert.equal(results.size, headings.length, name);
  }
});

test('Planning, import recovery and translation audit headings retain dates and regional variants', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const locales = require('../i18n/locales.json');
  const topics = [
    'current fills', 'planning and recovery', 'planning and reports', 'List Sync recovery',
    'interrupted board imports', 'planning and settings', 'settings and planning',
    'archiving/date filters', 'interrupted import recovery', 'planning and import recovery messages',
    'planning and recovery messages', 'planning and import recovery', 'planning imports and history recovery',
    'interrupted imports and history recovery', 'interrupted-import and history recovery',
    'Scrum planning, import and recovery', 'imports and Scrum planning', 'Scrum import and recovery',
    'planning settings', 'import guidance, first batch', 'import guidance, second batch',
    'planning sync and recovery',
  ];
  const headings = Object.values(require('../i18n/data/en.i18n.json')).filter(text =>
    / — 2026-10-(07|08|09|10|13|14)$/u.test(text) &&
    topics.some(topic => text.slice(0, -13).endsWith(' ' + topic)));
  assert.equal(headings.length, 139);
  for (const name of orderedCatalogs(locales)) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const audit = translator(dictionary, '/docs/Features/Translations/Audit/');
    const guide = translator(dictionary, '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Import-Run-Recovery/');
    const seen = new Set();
    for (const source of [...headings, 'Recover an interrupted board import', 'Recover an interrupted Scrum import']) {
      const isGuide = source.startsWith('Recover an interrupted');
      const value = (isGuide ? guide : audit)(source);
      const message = name + ' ' + source;
      assert.ok(value && value !== source, message);
      assert.deepEqual(translationTokens(value), translationTokens(source), message);
      if (!isGuide) assert.ok(value.endsWith(source.slice(-10)), message);
      if (source.startsWith('German base and regional')) assert.match(value, /de-AT.*de-CH.*de_DE/u, message);
      if (source.startsWith('Scottish Gaelic ')) assert.ok(value.includes(locales.gd[2]), message);
      assert.ok(!seen.has(value), message);
      seen.add(value);
    }
  }
});

test('The recovery guide uses the interrupted import actions and warns about later additions', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const page = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Import-Run-Recovery/';
  const sources = [
    'Discarding removes everything on the board, including anything somebody added to it after the import stopped. The board id is the run\'s own, so nothing of another board can be selected, but the import cannot tell its own cards from a card a person added later. If the board has been used since, keep it.',
    'leaves the board exactly as it is and closes the run. Use it when the partial board is useful, or when people have started working on it.',
    'removes the board the run created and everything on it, then closes the run. Then import the file again.',
    'discard the partial board and import the file again',
    'an administrator\'s keep or discard',
    'Keep or discard',
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const catalog = JSON.parse(fs.readFileSync('i18n/data/' + name + '.i18n.json', 'utf8'));
    const translate = translator(dictionary, page);
    const keep = catalog['interrupted-import-keep'];
    const discard = catalog['interrupted-import-discard'];
    assert.equal(translate('Keep'), keep, name);
    assert.equal(translate('Discard'), discard, name);
    assert.notEqual(keep, discard, name);
    const [warning, kept, discarded, retry, decision, heading] = sources.map(source => {
      const value = translate(source);
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      return value;
    });
    for (const label of [keep, discard]) {
      const stem = label.replace(/[་།]+$/u, '');
      assert.ok(heading.includes(stem) && decision.includes(stem), name);
    }
    assert.ok(retry.includes(discard.replace(/[་།]+$/u, '')), name);
    assert.notEqual(kept, discarded, name);
    assert.doesNotMatch(kept, /[?？؟]/u, name);
    const description = catalog['interrupted-import-description'];
    const deletion = name === 'th' ? description.slice(description.indexOf('การละทิ้งจะ'))
      : name === 'bo' ? description.slice(description.indexOf('འདོར་ན་ནང་'))
        : description.trim().split(/(?<=[.。։۔။।።។།!?？！؟])/u).at(-1).trim();
    assert.ok(deletion.length > 10 && warning.startsWith(deletion), name);
    assert.ok(discarded.includes(deletion) && !kept.includes(deletion), name);
    if (name === 'fr') {
      assert.match(warning, /ajoutés depuis/u);
      assert.equal(discard, 'Supprimer');
      assert.equal(translator(dictionary, '/')('Discard'), dictionary.Discard);
    }
  }
});

test('Guide examples use localized labels with literal counts, package names and SMTP codes', async () => {
  const {orderedCatalogs} = await import('../releases/translation-regions.mjs');
  const {translator} = await import('../js/translate-text.mjs');
  const {translationTokens} = await import('../releases/placeholder-tokens.mjs');
  const pages = {
    '/docs/Design/Wekan-vs-Trello-vs-Restyaboard/': [
      'Notifications settings',
    ],
    '/docs/Features/Admin-Panel/People/Notifications/': [
      'Member Settings notifications',
    ],
    '/docs/Features/Admin-Panel/People/': [
      'The number of people is',
    ],
    '/docs/Features/Admin-Panel/Problems/Compliance/': [
      'Idle sessions signed out',
      'Sign-in addresses kept a limited time',
    ],
    '/docs/Features/Admin-Panel/Settings/Feature-Profiles/': [
      'Your feature profile Newcomers hides 3 features. Ask an administrator if you need one of them.',
    ],
    '/docs/Features/Board-Header/Visibility/': [
      '. Signed-in users who are not members can then add, edit, move and comment on cards, and become Normal members when they do.',
    ],
    '/docs/Features/Board-Header/Watch/': [
      'You will be notified of changes to the cards you are involved in as creator or member.',
    ],
    '/docs/Features/Board-Header/': [
      'Burndown-and-Velocity-Chart',
    ],
    '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Asana/': [
      'not in the file',
    ],
    '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Jira/': [
      'not in the file',
    ],
    '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/HTML/': [
      'There is nothing to import: HTML has no import.',
    ],
    '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/': [
      'Import into the board:',
    ],
    '/docs/Features/Board-Sidebar/Board-Settings/Shop/': [
      'The shop is closed',
    ],
    '/docs/Features/Board-Sidebar/Board-Settings/': [
      'Import into the board',
    ],
    '/docs/Features/Cards/Dates/Due-Date/': [
      '"Due date changed N times"',
    ],
    '/docs/Features/Editor/Markdown/': [
      'Always show all code as plain text option',
    ],
    '/docs/Features/Email/Bounces/': [
      'The address does not exist (SMTP 5.x.x): a typo, a deleted account, an unknown domain',
      'Not delivered for now (SMTP 4.x.x): mailbox full, server busy',
    ],
    '/docs/Features/Login-Page/OAuth-Providers/': [
      'Meteor accounts documentation',
    ],
    '/docs/Features/Login-Page/Password-Hashing/': [
      'Meteor accounts documentation',
    ],
    '/docs/Features/Login-Page/Session-Cookies/': [
      'Meteor accounts-base documentation',
    ],
    '/docs/Features/Member-Settings/Notifications/': [
      'untick a kind of card activity to stop its notifications in the bell and by e-mail. Due-date reminders and @mentions always arrive.',
    ],
    '/docs/Features/Member-Settings/': [
      'Your feature profile … hides N features. Ask an administrator if you need one of them.',
    ],
    '/docs/Features/Rules/Rule-Suggestions/': [
      'Done by hand on N cards in the last 30 days',
    ],
    '/docs/Features/Rules/Rules/Blocks/': [
      'Edit trigger and action',
    ],
  };
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const [page, sources] of Object.entries(pages)) {
      const translate = translator(dictionary, page);
      for (const source of sources) {
        const value = translate(source);
        const message = name + ' ' + source;
        assert.ok(value && value !== source, message);
        assert.deepEqual(translationTokens(value), translationTokens(source), message);
        for (const literal of source.match(/SMTP [45]\.x\.x|Meteor accounts(?:-base)?|HTML|Newcomers|30?|\bN\b|@/gu) || []) {
          assert.ok(value.includes(literal), message + ' missing ' + literal);
        }
        assert.doesNotMatch(value, /accounts-2fa|\bPDF\b|\bnotified\b|\btimes\b/u, message);
      }
    }
    const support = translator(dictionary, '/commercial-support/');
    const author = support('Lauri Ojansivu (') || 'Lauri Ojansivu (';
    assert.match(author, /^(?:I-)?(?:Lauri Ojansivu|Ojansivu Lauri|Лаури Оянсиву|લારી ઓજાન્સિવુ|ลาริ โอยานสิวู|ላሪ ኦጃንሲቭ) \($/u, name);
  }
});

test('File guides distinguish files from rows and preserve LDAP and sprint terminology', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const imports = 'Board-Sidebar/Board-Settings/Import-Export/';
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    function translated(page, source) {
      const value = translator(dictionary, '/docs/Features/' + page)(source);
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      return value;
    }
    const limit = translated(imports + 'Sandstorm/', 'At most 5,000 files. Anything past it is left out. (');
    const excel = translated(imports + 'monday-com/', 'Import files from Excel');
    assert.match(limit, /5[.,\s]?000/u, name);
    assert.match(excel, /Excel/iu, name);
    const files = [
      limit, excel, translated('Cards/', 'Attachments: images and files'),
      translated('Cards/Attachments/', 'Admin Panel / Files'),
      translated('Email/Troubleshooting-Mail/', 'Log Files'),
    ];
    const word = { zh: /文件/u, 'zh-Hant': /檔案/u, 'fr-CA': /fichiers/iu };
    if (word[name]) {
      for (const value of files) assert.match(value, word[name], name + ' ' + value);
    }
    for (const source of ['ldap sync', 'Login Page / ldap sync']) {
      assert.match(translated('Login-Page/ldap-sync/', source), /LDAP/iu, name);
    }
    const sprint = translated('Board-Header/Board-Views/Scrum/Sprint-Reports/', 'Sprint Reports');
    assert.doesNotMatch(sprint, /短跑|Springfield/iu, name);
  }
});

test('Login guides translate full-page redirects and keep each provider name', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const heading = 'Log in by full-page redirect by default';
  const pages = {
    'Admin-Panel/Settings/Version': ['Redirect'],
    'Admin-Panel/People/Login': [heading],
    'Login-Page/SAML': [heading, 'full-page redirect'],
    'Login-Page/CAS': [heading + ', CAS included'],
    'Login-Page/Google-login': [heading + ' with OAuth2/OIDC and Google'],
    'Login-Page/Zitadel': [heading + ' with OAuth2/OIDC'],
  };
  const providers = text => text.match(/CAS|OAuth2\/OIDC|Google/gu) || [];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const [path, sources] of Object.entries(pages)) {
      const translate = translator(dictionary, '/docs/Features/' + path + '/');
      for (const source of sources) {
        const value = translate(source);
        const message = name + ' ' + source;
        assert.ok(value && value !== source, message);
        assert.deepEqual(providers(value).sort(), providers(source).sort(), message);
        assert.deepEqual(translationTokens(value), translationTokens(source), message);
        assert.doesNotMatch(value, /full-page redirect|by default/iu, message);
      }
    }
  }
});

test('Historical guides distinguish the removed migration system from older API examples', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const notices = [
    {
      text: 'This system has been removed. These notes describe how it used to work.',
      root: '/docs/Databases/Migrations/',
      pages: ['CODE_CHANGES_SUMMARY', 'MIGRATION_SYSTEM_IMPROVEMENTS', 'MIGRATION_SYSTEM_REVIEW_COMPLETE', 'SESSION_SUMMARY'],
    },
    {
      text: 'These examples show an older API. See the current implementation below.',
      root: '/docs/API/',
      pages: ['Checklists', 'Custom-Fields', 'Integrations', 'Lists'],
    },
  ];
  for (const { text, root, pages } of notices) {
    for (const page of pages) assert.ok(read(root.slice(1) + page + '/index.html').includes(text), page);
  }
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const { text, root, pages } of notices) {
      for (const page of pages) {
        const value = translator(dictionary, root + page + '/')(text);
        const message = name + ' ' + page;
        assert.ok(value && value !== text, message);
        assert.deepEqual(value.match(/API/g), text.match(/API/g), message);
        assert.deepEqual(translationTokens(value), translationTokens(text), message);
        assert.doesNotMatch(value, /This system has been removed|These notes describe|These examples show|See the current implementation/iu, message);
      }
    }
  }
});

test('Translation audit headings preserve dates and distinguish the language groups', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const path = '/docs/Features/Translations/Audit/';
  const topics = [
    'Rule-builder instructions', 'Due reminders', 'History recovery', 'Map view',
    'Signed-in board visibility', 'Import warning report', 'Saved filter labels',
    'Rule email report labels', 'Board drag-permission label', 'Duplicate-card relationship labels',
    'Multiple-parent controls', 'SAML browser-tab error', 'Leo import instruction',
    'Move-position labels', 'Custom URL scheme hint', 'URL scheme hint',
    'Blockly movement announcements', 'Blockly comment and accessibility controls',
    'Blockly field-type labels', 'String Template context hint', 'Rule variable picker',
    'Missing due-date shortcut', 'Due-date shortcut inventory repair',
  ];
  const headings = Object.values(english).filter(text =>
    topics.some(topic => text.startsWith(topic + ': ') || text.startsWith(topic + ' \u2014 '))
  );
  assert.ok(headings.length >= 288);
  const counts = {
    three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fifteen: 15, eighteen: 18, nineteen: 19,
    twenty: 20, 'twenty-three': 23,
  };
  const dates = text => text.match(/\d{4}-\d\d-\d\d/gu) || [];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const translate = translator(dictionary, path);
    const seen = new Set();
    for (const heading of headings) {
      const value = translate(heading);
      const message = name + ' ' + heading;
      assert.ok(value && value !== heading, message);
      assert.deepEqual(dates(value), dates(heading), message);
      assert.deepEqual(translationTokens(value), translationTokens(heading), message);
      const count = heading.match(/(?:^|: | \u2014 )(?:(?:first|final) )?([\w-]+) (?:further|additional|more|placeholder|locales|southern|Pacific|African|Asian|American|languages|regional)\b/u)?.[1];
      const expected = counts[count] || Number(count);
      if (expected) assert.match(value, new RegExp('\\b' + expected + '\\b'), message);
      if (/all-locale|catalog coverage|complete placeholder|reconciliation/u.test(heading)) {
        // The historical audit counted 234 locale files, including aliases.
        assert.ok(value.includes('234/234'), message);
      }
      if (heading.includes('five menu repairs')) assert.match(value, /\b5\b/u, message);
      for (const token of ['SAML', 'Leo', 'URL', 'Blockly']) {
        if (heading.includes(token)) assert.ok(value.includes(token), message);
      }
      if (heading.includes('ten southern African locale files')) assert.match(value, /zu-ZA/u, message);
      assert.ok(!seen.has(value), message);
      seen.add(value);
    }
    const appearance = translator(dictionary, '/docs/Features/Admin-Panel/Settings/Appearance/');
    const schemes = appearance('URL schemes');
    assert.ok(schemes && schemes !== 'URL schemes' && schemes.includes('URL'), name);
    if (name === 'fi') {
      assert.match(translate('History recovery: Tigre'), /tigre$/iu);
      assert.match(translate('Signed-in board visibility: Tigrinya and Klingon'), /tigrinja.*klingon/iu);
    }
  }
});

test('Commercial support preserves euro prices, the contact prompt and the contribution history', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const dates = {
    fi: 'joulukuusta 2016 lähtien',
    de: 'seit Dezember 2016',
    fr: 'depuis décembre 2016',
    es: 'desde diciembre de 2016',
    mi: 'mai i te Hakihea 2016',
    rw: 'kuva mu Kuboza 2016',
    sm: 'talu mai Tesema 2016',
    zh: '自2016年12月起',
  };
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const translate = translator(dictionary, '/commercial-support/');
    function localized(source) {
      const value = translate(source);
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      return value;
    }
    for (const amount of [10, 100, 1000]) {
      const price = localized(amount + ' euro');
      assert.match(price, /€/u, name);
      assert.equal(price.replace(/\D/gu, ''), String(amount), name);
    }
    const price = localized('.- 1 Support Case: 100 euro');
    assert.ok(price.includes(localized('100 euro')), name);
    const instructions = localized('One Support Case: What to do in that support case, and total euro');
    assert.doesNotMatch(instructions, /support case|and total euro|դոլար|\$/iu, name);
    if (name === 'hy') assert.match(instructions, /եվրո/u);
    assert.match(localized('For any WeKan questions, please send email to'), /WeKan/u, name);
    const changes = localized('over 9 million code changes');
    assert.match(changes, /9/u, name);
    assert.doesNotMatch(changes, /code changes/iu, name);
    const since = localized('since December 2016');
    assert.match(since, /2016/u, name);
    assert.doesNotMatch(since, /member since|miembro desde|membre depuis|mitglied seit|jäsen /iu, name);
    if (dates[name]) assert.equal(since, dates[name], name);
  }
});

test('Commercial support identifies the Finnish business and describes its funding and services', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const passages = [
    '7ab6f617dc2a0772a133', 'd26dad8ecf69c35e25a0', '4e797ace9c95215d4c0c',
    '61f6c6b9745d4c9a81ee', '012e6284f88615d04e44',
  ].map(id => english['wekan-fi-text-' + id]);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const translate = translator(dictionary, '/commercial-support/');
    const lead = translate(') is a Finnish');
    const business = translate('Sole Proprietorship');
    assert.match(lead, /^\).+/u, name);
    assert.ok(business && business !== 'Sole Proprietorship', name);
    assert.doesNotMatch(lead + ' ' + business,
      /is a Finnish|acteur|actrice|escritor|futbolaria|glumac|herec|skuespiller|aktorem|forfatter|музыкант|音乐家|芬[兰蘭]人|음악가|単身|单身/iu, name);
    if (name === 'fi') assert.equal(lead + ' ' + business, ') on suomalainen toiminimi');
    const license = translate('MIT license');
    const status = translate('Status page');
    assert.ok(license && status, name);
    assert.doesNotMatch(license, /^MIT license$|Msimbo wa posta/iu, name);
    assert.doesNotMatch(status, /^(?:status page|page)$/iu, name);
    const values = passages.map(source => {
      const value = translate(source);
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      if (source.includes('WeKan')) assert.match(value, /WeKan/u, name);
      if (source.includes('200+')) assert.match(value, /200/u, name);
      return value;
    });
    assert.equal(new Set(values).size, passages.length, name);
    const saas = translator(dictionary, '/saas/');
    const label = saas('Translated to 200+ languages');
    assert.match(label, /200/u, name);
    assert.doesNotMatch(label, /languages|фәнни хеҙмәт|dinaga|lyver|focklyn/iu, name);
  }
});

test('SaaS identifies the .FI registrar and the Snap Candidate channel in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), '/saas/');
    function localized(source) {
      const value = translate(source);
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      return value;
    }
    assert.doesNotMatch(localized('is also'), /is also/iu, name);
    const registrar = localized('.FI domain registrar');
    assert.match(registrar, /\.FI/u, name);
    assert.doesNotMatch(registrar, /domain registrar/iu, name);
    const channel = localized('WeKan Snap Candidate channel');
    for (const term of ['WeKan', 'Snap', 'Candidate']) assert.ok(channel.includes(term), name);
    assert.doesNotMatch(channel, /президенты|候选人|候選人|Sljedeći Članak/iu, name);
  }
});

test('SaaS TLS defaults and linked compliance standards form a sentence in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const parts = ['SSL/TLS provided by ', ". Caddy's TLS defaults are secure and pass ",
    'PCI, HIPAA, and NIST', ' compliance requirements. '];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), '/saas/');
    const [provider, defaults, standards, ending] = parts.map(source => {
      const value = translate(source);
      assert.ok(value && value.trim() !== source.trim(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      return value;
    });
    assert.match(provider, /SSL\/TLS/u, name);
    assert.ok(defaults.includes('Caddy') && defaults.includes('TLS'), name);
    assert.match(standards, /PCI.*HIPAA.*NIST/u, name);
    assert.doesNotMatch(standards + ending, /\s[.።។。]/u, name);
    assert.ok(ending.endsWith(' '), name);
    if (name === 'de') assert.equal(standards + ending, 'PCI, HIPAA und NIST. ');
    if (name === 'ja') assert.match(standards + ending, /NISTの準拠要件を満たしています。 $/u);
  }
});

test('SaaS cloud headings, Finnish server location and FAQ kanban link are localized', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const saas = translator(dictionary, '/saas/');
    function localized(source, translate = saas) {
      const value = translate(source);
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      return value;
    }
    assert.match(localized('SaaS Hosting'), /SaaS/u, name);
    const about = localized('About WeKan Cloud');
    const status = localized('WeKan Cloud Status');
    assert.match(about, /WeKan Cloud/u, name);
    assert.match(status, /WeKan Cloud/u, name);
    assert.notEqual(about, status, name);
    assert.equal(translator(dictionary, '/status/')('About WeKan Cloud'), about, name);
    const location = localized('Servers at EU Finland');
    assert.doesNotMatch(location, /Danmark|भारत में वायुसेना|Wikipedia|Wikimedia/iu, name);
    if (name === 'fi') assert.equal(location, 'Palvelimet Suomessa (EU)');
    if (name === 'hi') assert.match(location, /फ़िनलैंड.*यूरोपीय संघ/u);
    if (name === 'kl') assert.match(location, /Finlandimi/u);
    const product = localized('WeKan FLOSS kanban.');
    assert.ok(product.includes('WeKan') && product.includes('FLOSS'), name);
    localized('kanban board', translator(dictionary, '/docs/FAQ/FAQ/'));
  }
});

test('SaaS warnings distinguish third-party providers from WeKan maintenance', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const sources = [
    'wekan-fi-warning-about-3rd-party-wekan-saas',
    'wekan-fi-using-3rd-party-wekan-saas-does-not',
    'wekan-fi-3rd-party-saas-is-not-from-wekan',
  ].map(key => english[key]);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), '/saas/');
    const values = sources.map(source => {
      const value = translate(source);
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      assert.ok(value.includes('WeKan') && value.includes('SaaS'), name);
      assert.doesNotMatch(value, /3rd|party SaaS|WeKan maintainer|development of WeKan/iu, name);
      return value;
    });
    assert.equal(new Set(values).size, sources.length, name);
    if (name === 'es') assert.match(values[1], /no contribuye/u);
    if (name === 'kn') assert.match(values[1], /ಸಿಗುವುದಿಲ್ಲ/u);
    if (name === 'sv') assert.match(values[2], /kan finnas utanför EU/u);
  }
});

test('official hosting heading identifies WeKan Cloud and the maintainer in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const source = require('../i18n/data/en.i18n.json')['wekan-fi-the-only-official-wekan-saas-at-wekan'];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), '/saas/');
    const heading = translate(source);
    assert.ok(heading && heading !== source, name);
    assert.deepEqual(translationTokens(heading), translationTokens(source), name);
    for (const term of ['WeKan Cloud', 'WeKan SaaS', 'xet7']) {
      assert.ok(heading.includes(term), name + ' ' + term);
    }
    assert.doesNotMatch(heading, /Could|Maintaintainer|The Only Official|with Admin Panel/iu, name);
    if (name === 'fi') assert.match(heading, /hallintapaneel.*Suomessa/u);
    if (name === 'ja-HI') assert.match(heading, /ふぃんらんど.*かんりぱねる/u);
  }
});

test('WeKan Cloud platform and worldwide SaaS availability are localized in every catalog', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const platform = english['wekan-fi-wekan-cloud-is-floss-platform-that-is'];
  const customers = english['wekan-fi-saas-customers-can-be-anyone-at-any'];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), '/saas/');
    for (const source of [platform, customers]) {
      const value = translate(source);
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      assert.doesNotMatch(value, /customers can be|country of the world|developed and maintained|[.。][:：]/iu, name);
    }
    assert.match(translate(platform), /WeKan Cloud/u, name);
    assert.match(translate(platform), /Lauri Ojansivu|Лаури Оянсиву|Լաուրի Օջանսիվու/u, name);
    assert.match(translate(customers), /SaaS/u, name);
    if (name === 'ja-HI') assert.doesNotMatch(translate(platform) + translate(customers), /\p{Script=Han}/u);
    if (name === 'ar') assert.match(translate(customers), /أي شخص في أي بلد/u);
  }
});

test('SaaS plans and sponsor payment links retain their price and destination in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const free = english['wekan-fi-free-wekan-app-no-admin-panel'];
  const paid = english['wekan-fi-wekan-with-admin-panel-and-unlimited-everything'];
  const support = english['wekan-fi-supports-maintaining-and-developing-wekan-floss-kanban'];
  const link = english['wekan-fi-commercial-support-page'];
  const methods = english['wekan-fi-payment-methods-are-at'];
  assert.ok(read('saas/index.html').includes(paid + ' <a href="https://wekan.fi/commercial-support/#paypal">' + link));
  assert.ok(read('commercial-support/index.html').includes('id="paypal"'));
  assert.ok(read('sponsor/index.html').includes(methods + ' <a href="/commercial-support/">' + link));
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dict = JSON.parse(read('i18n/' + name + '.json'));
    const saas = translator(dict, '/saas/');
    const sponsor = translator(dict, '/sponsor/');
    for (const [translate, sources] of [[saas, [free, paid, support, link]], [sponsor, [methods, link]]]) {
      for (const source of sources) {
        const value = translate(source);
        assert.ok(value && value !== source, name + ' ' + source);
        assert.deepEqual(translationTokens(value), translationTokens(source), name);
        assert.doesNotMatch(value, /no admin panel|payment at|commercial support page|payment methods are at|Amnesty International|dobírku|dobierku/iu, name);
      }
    }
    for (const source of [free, paid, support]) assert.match(saas(source), /WeKan/u, name);
    assert.deepEqual(saas(paid).match(/[0-9]+/gu), ['50'], name);
    assert.doesNotMatch(saas(free), /50/u, name);
    assert.match(saas(support), /FLOSS/u, name);
    if (name === 'fi') assert.match(saas(free), /ilman hallintapaneelia/u);
  }
});

test('SaaS comparisons, server locations and deployment links are translated in every locale', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const sources = [
    'wekan-fi-there-are-many-outdated-comparison-webpages-at',
    'wekan-fi-compliant-with-gdpr-and-many-other-requlations',
    'wekan-fi-strict-security-sandbox-container',
    'wekan-fi-parallel-install',
    'wekan-fi-used-for-website-etc-hosting',
    'wekan-fi-8m-lines-of-code',
    'wekan-fi-changed',
  ].map(key => english[key]);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), '/saas/');
    const values = sources.map(source => {
      const value = translate(source);
      assert.ok(value && value.toLowerCase() !== source.toLowerCase(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      assert.doesNotMatch(value, /requlat|servers only|etc hosting|lines of code|strict security|�/iu, name);
      return value;
    });
    const [comparison, location, , , , count] = values;
    assert.match(comparison, /WeKan/u, name);
    assert.match(count, /8/u, name);
    if (name === 'el') assert.match(count, /εκατομμύρια/u);
    if (name === 'bua') assert.match(location, /гансал Финляндада/u);
    if (name === 'ti') assert.match(location, /ፊንላንድ/u);
    if (name === 'vi') assert.match(location, /GDPR.*Phần Lan/u);
    if (name === 'ar') assert.match(location, /الخوادم في فنلندا/u);
  }
});

test('SaaS Snap links can be translated independently without English connecting words', () => {
  const item = read('saas/index.html').split('<li>').find(line => line.includes('>Parallel Install</a>'));
  const labels = item.split('</li>')[0].replace(/<[^>]+>/gu, '');
  assert.equal(labels, 'Snap. Parallel Install. Strict Security Sandbox Container. WeKan Snap Candidate channel. Source Code');
});

test('sponsor tiers, signup links and logo instructions stay distinct in each language', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const levels = ['Platinum', 'Gold', 'Silver', 'Bronze'];
  const prices = [400, 200, 100, 50];
  const html = read('sponsor/index.html');
  for (const [i, level] of levels.entries()) {
    const section = html.split('>' + level + ' Sponsor</h3>')[1].split('</p>')[0];
    assert.ok(section.includes(english['wekan-fi-sponsorship-' + prices[i]]), level);
  }
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const page = JSON.parse(read('i18n/' + name + '.json'));
    const sponsor = translator(page, '/sponsor/');
    const sponsors = translator(page, '/sponsors/');
    const localized = (translate, source) => {
      const value = translate(source);
      assert.ok(value && value.toLowerCase() !== source.toLowerCase(), name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      return value;
    };
    const singular = levels.map(level => localized(sponsor, level + ' Sponsor'));
    const plural = levels.map(level => localized(sponsors, level + ' Sponsors'));
    const links = levels.slice(0, 3).map(level => localized(sponsors, 'Become a ' + level + ' Sponsor'));
    for (const group of [singular, plural, links]) {
      assert.equal(new Set(group.map(value => value.toLowerCase())).size, group.length, name);
    }
    for (const price of prices) {
      const value = localized(sponsor, english['wekan-fi-sponsorship-' + price]);
      assert.deepEqual(value.match(/[0-9]+/gu), [String(price)], name);
      assert.ok(value.includes('€'), name);
    }
    assert.match(localized(sponsor, 'Sponsor Development of WeKan'), /WeKan/u, name);
    localized(sponsor, 'Your company logo');
    const tooltip = localized(sponsor, 'Logo text tooltip alt text when mouse pointer is over logo');
    assert.equal(sponsor('Logo Text tooltip alt text when mouse pointer is over logo'), tooltip, name);
    assert.doesNotMatch(tooltip, /when mouse pointer|tooltip alt text/iu, name);
    if (name === 'kn') assert.match(singular[2], /ಬೆಳ್ಳಿ/u);
    if (name === 'th') assert.match(links[1], /ทอง/u);
    if (name === 'yue_CN') assert.match(plural[3], /銅/u);
  }
});

test('sponsor meeting invitations preserve the Finnish time window', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const invite = english['wekan-fi-optionally-send-meeting-calendar-invitation-mon-or'];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), '/sponsor/');
    const value = translate(invite);
    assert.notEqual(value, invite, name);
    assert.deepEqual(translationTokens(value), translationTokens(invite), name);
    assert.match(value, /16.*20|4.*8/u, name);
    assert.doesNotMatch(value, /Wed-Fri|meeting calendar|Finland time/iu, name);
    if (name === 'sl') assert.match(value, /po finskem času/u);
    if (name === 'am') assert.match(value, /ፊንላንድ/u);
    if (name === 'vi') assert.match(value, /thứ Tư đến thứ Sáu/u);
  }
});

test('sponsor logo links and joint video instructions are localized', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const sources = [
    english['wekan-fi-logo-link-to-your-website-wekan-install-d6ea854e8e'],
    english['wekan-fi-logo-link-to-your-website-wekan-install'],
    english['wekan-fi-about-planning-of-recording-co-marketing-video'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), '/sponsor/');
    for (const source of sources) {
      const value = translate(source);
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      assert.equal(value.match(/WeKan/g)?.length, source.match(/WeKan/g).length, name);
      assert.doesNotMatch(value, /your website|install page|how to use|for example|at your platform|optional co-marketing/iu, name);
    }
  }
});

test('sponsor credits distinguish grants and services and retain technical names', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const sources = [
    english['wekan-fi-docker-container-registry-hosting-donated-by'],
    english['wekan-fi-foss-dev-grants-by'],
    english['wekan-fi-foss-dev-servers-donated-by'],
    english['wekan-fi-browser-testing-donated-by'],
    english['wekan-fi-git-repo-ci-cd-and-downloads-hosting'],
    english['wekan-fi-success-stories'],
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), '/sponsors/');
    const values = sources.map(source => translate(source));
    assert.equal(new Set(values).size, sources.length, name);
    for (const [i, source] of sources.entries()) {
      const value = values[i];
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      for (const term of ['Docker', 'Git', 'CI/CD']) {
        if (source.includes(term)) assert.ok(value.includes(term), name + ' ' + value);
      }
      assert.doesNotMatch(value, /donated by|dev grants|dev servers|registry hosting|维基共享资源|Aruba/iu, name);
    }
  }
});

test('Wu Chinese, Papiamento and Tigrinya keep website subjects and locations', async () => {
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const unrelated = {
    'wuu-Hans': /维基共享资源|电路板/u,
    pap: /\bAruba(?:anse)?\b/iu,
    ti: /ኤርትራ/u,
  };
  for (const [name, pattern] of Object.entries(unrelated)) {
    const catalog = require('../i18n/data/' + name + '.i18n.json');
    for (const [key, value] of Object.entries(catalog)) {
      if (!key.startsWith('wekan-fi-') || /Wikimedia Commons|circuit board|Aruba|Eritrea/i.test(english[key])) continue;
      assert.doesNotMatch(value, pattern, name + ' ' + key);
    }
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const [key, term] of [
      ['install-windows', /Windows/u],
      ['wekan-cloud-status-at-finland-time', /芬兰|Finlandia|ፊንላንድ/u],
      ['turso-database-go-bindings', /Go/u],
      ['webm-video-104-mb', /104 MB/u],
      ['webm-video-591-mb', /591 MB/u],
    ]) {
      const source = english['wekan-fi-' + key];
      const value = dictionary[source];
      assert.notEqual(value, source, name);
      assert.match(value, term, name);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
    }
  }
});

test('sponsor payment, receipts and annual support are translated across inline links', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const english = require('../i18n/data/en.i18n.json');
  const sources = [
    'payment', 'after-payment-please-send-email-to', 'with-these-included',
    'receipt-of-payment', 'b-yearly-commercial-support', 'if-you-have-already-paid-for',
    'it-already-includes-possibility-to-be-added', 'for-any-questions-please-email',
  ].map(key => english['wekan-fi-' + key]);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), '/sponsor/');
    const values = sources.map(source => translate(source));
    for (const [i, source] of sources.entries()) {
      const value = values[i];
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      assert.doesNotMatch(value, /commercial support|please send email|paid amount|\u00e2\u0080/iu, name);
    }
    assert.notEqual(values[0], values[3], name);
    if (name === 'ja') assert.match(values[3], /領収書/u);
    if (name === 'de') assert.match(values[3], /Zahlungsbeleg/u);
    if (name === 'fr') assert.match(values[3], /Justificatif/u);
  }
});

test('homepage transfer links and program filter have localized labels in every catalog', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const sources = [
    'Explore recent features', 'Import, export and sync', 'Mass Import/Export/Sync',
    'Find a program or group', 'No matching programs', 'Program', 'Rule transfers',
  ];
  const home = read('index.html');
  for (const source of sources) assert.ok(home.includes('>' + source + '<'), source);
  assert.ok(read('docs/Features/index.html').includes('>Compare programs<'));
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    const labels = new Set();
    for (const source of [...sources, 'Compare programs']) {
      const path = source === 'Compare programs' ? '/docs/Features/' : '/';
      const value = translator(dictionary, path)(source);
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      assert.ok(!labels.has(value), name + ' ' + value);
      labels.add(value);
    }
  }
});

test('feature headings and workflow directions are translated without losing product names', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const workflow = 'Import Trello Butler, n8n and Node-RED workflows. Import and export WeKan rules and Wrike workflows.';
  const home = read('index.html');
  assert.ok(home.includes('Rule transfers</a> · <span>' + workflow + '</span>'));
  const sources = [
    'Working on a board', 'Views and planning', 'Finding and sharing information',
    'Reports and time', 'Connections and publishing', 'Everyday tools',
    'Hosting and administration', 'IFTTT Rules', workflow, 'What you can do',
  ];
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const dictionary = JSON.parse(read('i18n/' + name + '.json'));
    for (const source of sources) {
      const path = source === 'What you can do' ? '/docs/Features/Newest-Features/' : '/';
      const value = translator(dictionary, path)(source);
      assert.ok(value && value !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(value), translationTokens(source), name);
      for (const term of ['IFTTT', 'Trello Butler', 'n8n', 'Node-RED', 'WeKan', 'Wrike']) {
        if (source.includes(term)) assert.equal(value.split(term).length, 2, name + ' ' + term);
      }
    }
  }
});

test('homepage feature links have distinct localized titles in every catalog', async () => {
  const { orderedCatalogs } = await import('../releases/translation-regions.mjs');
  const { translator } = await import('../js/translate-text.mjs');
  const { translationTokens } = await import('../releases/placeholder-tokens.mjs');
  const sources = [
    'Timelines and dependencies', 'Maps and routes', 'Search and filters',
    'Drawing and whiteboards', 'Chat and email', 'Dashboards and reports',
    'Flow and forecasts', 'Feeds and podcasts', 'REST API and webhooks',
    'Suggestions', 'Help and accessibility', 'People and permissions',
    'Storage and backups', 'Maintenance and monitoring', 'Installation and desktop',
    'Cloud administration',
  ];
  const home = read('index.html');
  for (const source of sources) assert.ok(home.includes('>' + source + '</a>'), source);
  for (const name of orderedCatalogs(require('../i18n/locales.json'))) {
    const translate = translator(JSON.parse(read('i18n/' + name + '.json')), '/');
    const titles = new Set();
    for (const source of sources) {
      const title = translate(source);
      assert.ok(title && title !== source, name + ' ' + source);
      assert.deepEqual(translationTokens(title), translationTokens(source), name);
      if (source.includes('REST')) assert.match(title, /REST/u, name);
      assert.ok(!titles.has(title), name + ' ' + title);
      titles.add(title);
    }
  }
});
