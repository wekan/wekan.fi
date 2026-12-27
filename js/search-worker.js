import { localize, openReadOnly, search } from './search-db.mjs';
import sqlite3InitModule from './index.mjs';

async function openIndex() {
  const [sqlite, response] = await Promise.all([
    sqlite3InitModule(), fetch('./pages.sqlite.gz', { cache: 'no-cache' })
  ]);
  if (!response.ok) throw new Error('Search index unavailable');
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return openReadOnly(sqlite, bytes);
}

let database;
let localized;
let latest;
self.onmessage = async ({ data }) => {
  latest = data;
  try {
    database ??= openIndex();
    const db = await database;
    localized ??= localize(db, data.dictionary);
    if (latest !== data) return;
    const hits = search(db, data.query, localized);
    postMessage({ id: data.id, hits });
  } catch (error) {
    console.error(error);
    postMessage({ id: data.id, error: true });
  }
};
