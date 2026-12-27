export function openReadOnly(sqlite, bytes) {
  const { capi, wasm } = sqlite;
  const db = new sqlite.oo1.DB(':memory:');
  db.checkRc(capi.sqlite3_deserialize(db.pointer, 'main', wasm.allocFromTypedArray(bytes),
    bytes.length, bytes.length, capi.SQLITE_DESERIALIZE_READONLY | capi.SQLITE_DESERIALIZE_FREEONCLOSE));
  db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF;');
  return db;
}

export function search(db, query) {
  // Literal Unicode search also handles one-character terms, punctuation
  // and scripts for which SQLite's built-in lower() has no case mapping.
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu');
  const hits = [];
  db.exec({
    sql: `SELECT path, title, (
            SELECT group_concat(content, '') FROM (
              SELECT content FROM parts JOIN texts ON texts.id = parts.text_id
              WHERE parts.page = pages.id ORDER BY position
            )
          ) FROM pages`,
    rowMode: 'array',
    callback([path, title, body]) {
      const titleIndex = title.search(pattern);
      const heading = titleIndex === 0 ? 2 : Number(titleIndex > 0);
      const index = body.search(pattern);
      if (!heading && index < 0) return;
      const start = Math.max(0, index - 80);
      const end = start + 210 + query.length;
      const snippet = (start ? '…' : '') + body.slice(start, end) + (end < body.length ? '…' : '');
      hits.push({ path, title, snippet, heading });
    }
  });
  hits.sort((a, b) => b.heading - a.heading || a.path.startsWith('/api/') - b.path.startsWith('/api/'));
  return hits;
}
