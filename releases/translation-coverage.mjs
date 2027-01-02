// Report actual replacements on built pages. Identical spellings (including
// names) count as unchanged. This measures coverage, not translation quality.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import init from '@sqlite.org/sqlite-wasm';
import { openReadOnly } from '../js/search-db.mjs';
import { translator } from '../js/translate-text.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
import { orderedCatalogs, region } from './translation-regions.mjs';
const catalogs = orderedCatalogs(read('i18n/locales.json'));
const [selection, prefix = '/', limit = '0'] = process.argv.slice(2);
const selected = catalogs.filter(name => !selection || name === selection || region(name) === selection);
if (!selected.length) throw Error('Choose a catalog or ' + 'Europe, Americas, Asia, Other');
const db = openReadOnly(await init(), new Uint8Array(gunzipSync(readFileSync('_site/search/pages.sqlite.gz'))));
const pages = [];
db.exec({
  sql: `SELECT path, ranges, content FROM pages JOIN parts ON parts.page = pages.id
        JOIN texts ON texts.id = parts.text_id WHERE ranges IS NOT NULL AND position = 0`,
  rowMode: 'array',
  callback([path, ranges, body]) {
    if (!path.startsWith(prefix)) return;
    const entries = [];
    const lengths = JSON.parse(ranges);
    let end = 0;
    for (let i = 0; i < lengths.length; i += 2) {
      const start = end + lengths[i];
      end = start + lengths[i + 1];
      const original = body.slice(start, end);
      const words = original.replace(/https?:\/\/\S+/g, '').match(/\p{L}{2,}/gu)?.length;
      if (words) entries.push({ original, end, words });
    }
    if (entries.length) pages.push({ path, body, entries });
  }
});
db.close();
if (!pages.length) throw Error('No translatable pages under ' + prefix);
console.log('Region\tCatalog\tPages\tMajority translated\tWords\tWords translated\tPercent');
for (const name of selected) {
  const dictionary = read('_site/i18n/' + name + '.json');
  const gaps = new Map();
  let total = 0, translated = 0, majority = 0;
  for (const { path, body, entries } of pages) {
    const translate = translator(dictionary, encodeURI(path));
    let count = 0, changed = 0;
    // The same fragment can be translated before a source path but
    // left alone before a product name. Match the search worker's offsets.
    for (const { original, end, words } of entries) {
      count += words;
      if (translate(original, body, end)) changed += words;
      else if (+limit > 0) {
        const key = original.trim();
        const gap = gaps.get(key) || { path, key, words: 0 };
        gap.words += words;
        gaps.set(key, gap);
      }
    }
    if (changed > count / 2) majority++;
    total += count;
    translated += changed;
  }
  console.log([region(name), name, pages.length, majority, total, translated,
    (100 * translated / total).toFixed(2)].join('\t'));
  for (const gap of [...gaps.values()].sort((a, b) => b.words - a.words).slice(0, +limit)) {
    console.log(JSON.stringify(gap));
  }
}
