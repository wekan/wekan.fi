import { translator } from './translate-text.mjs';

export function openReadOnly(sqlite, bytes) {
  const { capi, wasm } = sqlite;
  const db = new sqlite.oo1.DB(':memory:');
  db.checkRc(capi.sqlite3_deserialize(db.pointer, 'main', wasm.allocFromTypedArray(bytes),
    bytes.length, bytes.length, capi.SQLITE_DESERIALIZE_READONLY | capi.SQLITE_DESERIALIZE_FREEONCLOSE));
  db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF;');
  return db;
}

// The search field and the English index collapse whitespace. Apply the
// same rule to the worker's copy of translated text, including French
// nonbreaking spaces. Highlight offsets then refer to the displayed snippet.
function searchText(text) {
  // Leave single ASCII spaces alone. Replacing every word separator
  // allocates millions of temporary fragments for large audit reports.
  return text.replace(/[^\S ]\s*| \s+/gu, ' ');
}

// Translate each eligible page only once per worker. Keep the original in
// SQLite so both languages can match without downloading another database.
export function localize(db, dictionary) {
  const pages = new Map();
  if (!dictionary) return pages;
  db.exec({
    sql: `SELECT path, title, ranges, content
          FROM pages JOIN parts ON parts.page = pages.id
          JOIN texts ON texts.id = parts.text_id
          WHERE ranges IS NOT NULL AND parts.position = 0`,
    rowMode: 'array',
    callback([path, title, ranges, body]) {
      const translate = translator(dictionary, encodeURI(path));
      const fragments = [];
      let copied = 0;
      const lengths = JSON.parse(ranges);
      let end = 0;
      for (let i = 0; i < lengths.length; i += 2) {
        const start = end + lengths[i];
        end = start + lengths[i + 1];
        const value = translate(body.slice(start, end), body, end);
        if (value) {
          fragments.push(body.slice(copied, start), value);
          copied = end;
        }
      }
      const label = translate(title);
      if (label || copied) {
        fragments.push(body.slice(copied));
        pages.set(path, { title: searchText(label || title), body: searchText(fragments.join('')) });
      }
    }
  });
  return pages;
}

export function search(db, query, localized = new Map(), pathFilter) {
  // Literal Unicode search also handles one-character terms, punctuation
  // and scripts for which SQLite's built-in lower() has no case mapping.
  const pattern = new RegExp(searchText(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu');
  const hits = [];
  db.exec({
    sql: `SELECT path, title, (
            SELECT group_concat(content, '') FROM (
              SELECT content FROM parts JOIN texts ON texts.id = parts.text_id
              WHERE parts.page = pages.id ORDER BY position
            )
          ) FROM pages${pathFilter === undefined ? '' : ' WHERE path = ?'}`,
    bind: pathFilter === undefined ? [] : [pathFilter],
    rowMode: 'array',
    callback([path, title, body]) {
      const translated = localized.get(path);
      const localTitle = translated && pattern.test(translated.title);
      const localIndex = translated ? translated.body.search(pattern) : -1;
      if (localTitle || (localIndex >= 0 && !pattern.test(title))) title = translated.title;
      const titleIndex = title.search(pattern);
      const heading = titleIndex === 0 ? 2 : Number(titleIndex > 0);
      const index = localIndex >= 0 ? localIndex : body.search(pattern);
      if (!heading && index < 0) return;
      if (localIndex >= 0 || (localTitle && index < 0)) body = translated.body;
      const start = Math.max(0, index - 80);
      const end = start + 210 + query.length;
      const snippet = (start ? '…' : '') + body.slice(start, end) + (end < body.length ? '…' : '');
      hits.push({ path, title, snippet, heading });
    }
  });
  hits.sort((a, b) => b.heading - a.heading || a.path.startsWith('/api/') - b.path.startsWith('/api/'));
  return hits;
}
