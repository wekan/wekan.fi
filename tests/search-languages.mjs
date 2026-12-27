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
function check(query, localized, locale) {
  const results = search(db, query, localized).filter(hit => hit.path === path);
  assert.equal(results.length, 1, locale + ' ' + query);
  assert.ok(results[0].snippet.toLowerCase().includes(query.toLowerCase()), locale + ' ' + query);
}
try {
  check('What it is', undefined, 'en');
  for (const name of names) {
    const dictionary = read('_site/i18n/' + name + '.json');
    const translated = translator(dictionary, path)('What it is');
    assert.ok(translated, 'Missing heading in ' + name);
    const localized = localize(db, dictionary);
    check(translated, localized, name);
    check('What it is', localized, name);
    console.log(region(name), name, 'OK');
  }
  console.log('Search passed in English and', names.length, 'translated catalogs');
} finally {
  db.close();
}
