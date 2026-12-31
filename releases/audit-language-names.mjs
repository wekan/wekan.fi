// Use the local Unicode language names shipped with Node. Store the results
// with the site's other translations so display and search agree on all devices.
import { readFileSync, writeFileSync } from 'node:fs';
import { orderedCatalogs, region } from './translation-regions.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const english = read('i18n/data/en.i18n.json');
const keys = new Map(Object.entries(english).map(([key, text]) => [text, key]));
const source = readFileSync('docs/Features/Translations/Audit-Evidence.md', 'utf8')
  .replaceAll('&#95;', '_').replaceAll('&amp;', '&');
const labels = new Map();
const original = new Intl.DisplayNames('en', { type: 'language', fallback: 'none' });

// Historical WeKan codes can describe a script or a language instead of a
// territory. Keep any parenthesized native name verbatim after the label.
const exceptions = new Map([
  ['az-LA', ['az-Latn', 'Azerbaijani (Laos)']],
  ['ca@valencia', ['ca-valencia', 'Catalan (Valencian)']],
  ['es-LA', ['es-419', 'Spanish (Laos)']],
  ['ja-HI', ['ja', 'Japanese']],
  ['uz-LA', ['uz-Latn', 'Uzbek (Laos)']],
  ['ve-CC', ['vec', 'Venetian']],
  ['ve-PP', ['vep', 'Veps']],
  ['vl-SS', ['nl-BE', 'Flemish']],
  ['wa-RR', ['war', 'Walloon (RR)']],
]);
for (const [, file, label] of source.matchAll(/^\| ([^ |]+)\.i18n\.json \| ([^|]+?) \|/gm)) {
  const key = keys.get(label);
  if (!key?.startsWith('wekan-fi-text-') || labels.has(key)) continue;
  const code = file.replaceAll('_', '-');
  const [tag, prefix] = code === 'uz-AR'
    ? ['uz-Arab', label === 'Uzbek (Arabic script)' ? label : 'Uzbek (Argentina)']
    : exceptions.get(code) || [code, original.of(code)];
  if (prefix && (label === prefix || label.startsWith(prefix + ' ('))) {
    labels.set(key, [tag, label.slice(prefix.length)]);
  }
}

const selected = process.argv[2];
const names = orderedCatalogs(read('i18n/locales.json')).filter(name => region(name) === selected);
if (!names.length) throw Error('Choose Europe, Americas, Asia or Other');
for (const name of names) {
  // CLDR Japanese uses kanji, which the hiragana edition avoids.
  if (name === 'ja-HI') continue;
  const locale = name === 'uz-AR' ? 'uz-Arab'
    : exceptions.get(name)?.[0] || name.replaceAll('_', '-');
  // Never substitute the system language for a missing dictionary.
  if (!Intl.DisplayNames.supportedLocalesOf([locale]).length) continue;
  const display = new Intl.DisplayNames(locale, { type: 'language', fallback: 'none' });
  const path = 'i18n/data/' + name + '.i18n.json';
  const catalog = read(path);
  let added = 0;
  for (const [key, [tag, suffix]] of labels) {
    if (Object.hasOwn(catalog, key)) continue;
    const value = display.of(tag);
    if (!value || value + suffix === english[key]) continue;
    catalog[key] = value + suffix;
    added++;
  }
  if (!added) continue;
  const ordered = Object.fromEntries(Object.keys(english).filter(k => Object.hasOwn(catalog, k)).map(k => [k, catalog[k]]));
  if (Object.keys(ordered).length !== Object.keys(catalog).length) throw Error('Unknown key in ' + path);
  writeFileSync(path, JSON.stringify(ordered, null, 2) + '\n');
  console.log(name, added);
}
