// Exercise the deployed search engine using one language at a time.
import assert from 'node:assert/strict';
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
const asana = '/docs/Features/Board-Sidebar/Board-Settings/Import-Export/Asana/';
const languageGuide = '/docs/Features/Translations/Language-Popup/';
const languageTitle = 'Change language popup';
const audit = '/docs/Features/Translations/Audit-Evidence/';
const evidence = 'Detailed translation audit evidence';
const homeImport = '. xet7 is adding a way to import from those files to WeKan.';
const timeout = 'How long an import may take';
const required = new Set('fi de de_DE de-AT de-CH sv es fr fr-BE fr-CH fr-FR it nl nl-NL vl-SS pl pl-PL pt pt-PT'.split(' '));
const auditLocales = new Set([
  ...required, 'ca', 'ca_ES', 'ca@valencia', 'cs', 'cs-CZ', 'da', 'nb', 'ro', 'ro-RO',
  'ru', 'ru-RU', 'ru-UA', 'uk', 'uk-UA', 'be', 'bg', 'mk', 'sr', 'hr', 'bs', 'sl',
  'sl_SI', 'sk', 'hu', 'el', 'el-GR', 'et-EE', 'lv', 'lt',
]);
const exactMatch = 'The phrase exactly matches the same key in French in a locale with an observed seed problem. ' +
  'Equality alone is not proof: verify language and legitimate shared terminology.';
const finding = 'The pulled wording contains Spanish vocabulary (“tarjeta”) in the Esperanto locale. ' +
  'Check the full phrase rather than protecting it solely because it is non-English.';
function check(query, localized, locale, target = path) {
  const input = query.trim().replace(/\s+/gu, ' ');
  const results = search(db, input, localized).filter(hit => hit.path === target);
  assert.equal(results.length, 1, locale + ' ' + query);
  assert.ok(results[0].snippet.toLowerCase().includes(input.toLowerCase()), locale + ' ' + query);
}
try {
  check('What it is', undefined, 'en');
  const menu = 'All Boards → Add Board → Import → Import board → Asana';
  check(menu, undefined, 'en', asana);
  const bulkImport = 'How to import many boards at once';
  check(bulkImport, undefined, 'en', asana);
  for (const name of names) {
    const dictionary = read('_site/i18n/' + name + '.json');
    const translated = translator(dictionary, path)('What it is');
    assert.ok(translated, 'Missing heading in ' + name);
    const localized = localize(db, dictionary);
    check(translated, localized, name);
    check('What it is', localized, name);
    const guide = translator(dictionary, asana);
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
    if (region(name) === 'Europe') {
      const bulkHeading = translator(dictionary, asana)(bulkImport);
      assert.ok(bulkHeading, 'Missing bulk import heading in ' + name);
      check(bulkHeading, localized, name, asana);
      const translatedImport = translator(dictionary, '/')(homeImport);
      assert.ok(translatedImport?.includes('xet7') && translatedImport.includes('WeKan'), name);
      check(translatedImport, localized, name, '/');
      check(homeImport, localized, name, '/');
      const translate = translator(dictionary, audit);
      const translatedMatch = translate(exactMatch);
      assert.ok(translatedMatch, 'Missing explanation of identical translations in ' + name);
      check(translatedMatch, localized, name, audit);
      check(exactMatch, localized, name, audit);
      const columns = ['Language file name', 'Language full name', 'Translation key',
        'Translation local value', 'Translation Transifex value', 'Problem description'];
      for (const column of columns) {
        assert.ok(translate(column), name + ' missing ' + column);
      }
      check(translate(columns[1]), localized, name, audit);
      check(columns[1], localized, name, audit);
      const language = 'Asturian (Spain) (Español de Asturias)';
      if (translate(language)) check(translate(language), localized, name, audit);
    }
    const guideTitle = translator(dictionary, languageGuide)(languageTitle);
    if (guideTitle) {
      check(guideTitle, localized, name, languageGuide);
      check(languageTitle, localized, name, languageGuide);
    }
    if (auditLocales.has(name)) {
      const auditText = translator(dictionary, audit);
      const note = auditText(finding);
      assert.ok(note?.includes('tarjeta'), 'Missing audit example in ' + name);
      check(note, localized, name, audit);
      check(finding, localized, name, audit);
      const title = auditText(evidence);
      assert.ok(title, 'Missing translation audit heading in ' + name);
      check(title, localized, name, audit);
      check(evidence, localized, name, audit);
    }
    console.log(region(name), name, 'OK');
  }
  console.log('Search passed in English and', names.length, 'translated catalogs');
} finally {
  db.close();
}
