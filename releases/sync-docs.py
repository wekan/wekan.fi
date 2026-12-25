"""Refresh the English docs snapshot from a local WeKan checkout."""
from pathlib import Path
import shutil
import subprocess
import sys

site = Path(__file__).resolve().parents[1]
repo = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else site.parents[2]
files = subprocess.check_output(['git', 'ls-files', '-z', 'docs'], cwd=repo).decode().split('\0')
# WeKan's docs tree is English. Keep scripts and configuration on GitHub.
extensions = {'.md', '.png', '.jpg', '.jpeg', '.svg', '.gif', '.webm'}
sources = {Path(f) for f in files if Path(f).suffix.lower() in extensions}
if Path('docs/README.md') not in sources or Path('docs/index.md') in sources:
    raise SystemExit('Expected docs/README.md and no conflicting website index.md')
for path in sorted(sources):
    (site / path).parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(repo / path, site / path)
# The landing page and original downloads belong to the website.
for path in (site / 'docs').rglob('*'):
    if path.parent == site / 'docs' and path.name not in {'README.md', 'wekan-logo.svg'}:
        continue
    if path.is_file() and path.suffix.lower() in extensions and path.relative_to(site) not in sources:
        path.unlink()
print(f'Copied {len(sources)} documentation files')
