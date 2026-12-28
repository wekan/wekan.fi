// Exercise the generated artifact with the same WASM engine and query as the worker.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import init from '@sqlite.org/sqlite-wasm';
import { localize, openReadOnly, search } from '../js/search-db.mjs';

const [path, expected, removed] = process.argv.slice(2);
const bytes = gunzipSync(readFileSync('_site/search/pages.sqlite.gz'));
const db = openReadOnly(await init({ printErr: () => {} }), new Uint8Array(bytes));
try {
  assert.equal(db.selectValue('PRAGMA query_only'), 1);
  assert.throws(() => db.exec("UPDATE pages SET title = 'test'"), /readonly/i);
  const fi = localize(db, JSON.parse(readFileSync('_site/i18n/fi.json', 'utf8')));
  const docs = query => search(db, query, fi).filter(hit => hit.path === '/docs/');
  for (const query of ['Home', 'Kotisivu', 'Example', 'missing text']) {
    assert.deepEqual(search(db, query, fi, '/docs/'), docs(query));
  }
  assert.deepEqual(search(db, 'Home', fi, '/missing/'), []);
  assert.equal(docs('KOTISIVU ja Example').length, 1);
  assert.match(docs('kotisivu')[0].snippet, /🌍 Kotisivu ja Example/);
  assert.match(docs('Home and Example')[0].snippet, /🌍 Home and Example/);
  assert.deepEqual(docs('Esimerkki'), []); // code stays in English
  assert.deepEqual(search(db, 'Kotisivu'), []); // no dictionary selected
  assert.deepEqual(search(db, 'kotisivu', fi).map(hit => hit.path), ['/docs/']);
  const french = localize(db, {Home: '«\u00a0Accueil\u202f»  \t\u00a0Suite'});
  for (const query of ['« Accueil »', '«\u00a0Accueil\u202f»']) {
    const found = search(db, query, french).find(hit => hit.path === '/docs/');
    assert.ok(found?.snippet.includes('« Accueil » Suite'), query);
  }
  const hits = search(db, expected.toLowerCase());
  assert(hits.some(hit => hit.path === path && hit.snippet.includes(expected)));
  assert.deepEqual(search(db, removed), []);
  assert.deepEqual(search(db, ".*' OR 1=1 --"), []);
  for (const [url] of db.selectArrays('SELECT path FROM pages')) {
    assert(existsSync('_site' + url + 'index.html'), 'Stale search result ' + url);
  }
} finally {
  db.close();
}
