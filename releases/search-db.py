"""Write a compressed SQLite image for the static site's browser worker."""
import gzip
import json
import shutil
import sqlite3
import sys
import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as work:
    image = Path(work) / 'search.sqlite'
    db = sqlite3.connect(image)
    db.executescript("""
        CREATE TABLE pages(id INTEGER PRIMARY KEY, path TEXT UNIQUE, title TEXT, ranges TEXT);
        CREATE TABLE texts(id INTEGER PRIMARY KEY, content TEXT);
        CREATE TABLE parts(page INTEGER, position INTEGER, text_id INTEGER,
                           PRIMARY KEY(page, position)) WITHOUT ROWID;
    """)
    index = json.load(sys.stdin)
    db.executemany('INSERT INTO texts VALUES (?, ?)', enumerate(index['texts']))
    for page, (path, title, parts, ranges) in enumerate(index['pages']):
        db.execute('INSERT INTO pages VALUES (?, ?, ?, ?)',
                   (page, path, title, json.dumps(ranges, separators=(',', ':')) if ranges is not None else None))
        db.executemany('INSERT INTO parts VALUES (?, ?, ?)',
                       ((page, i, part) for i, part in enumerate(parts)))
    db.commit()
    db.close()
    with image.open('rb') as src, gzip.GzipFile(sys.argv[1], 'wb', mtime=0) as dst:
        shutil.copyfileobj(src, dst)
