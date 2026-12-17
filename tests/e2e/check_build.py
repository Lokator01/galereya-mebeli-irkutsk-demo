"""Small release gate. No network, no services, never print candidate secrets."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import sys
import re

class HTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.entries = []
        self.noindex = False
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'meta' and attrs.get('name', '').lower() == 'robots':
            self.noindex |= 'noindex' in attrs.get('content', '').lower().replace(' ', '').split(',')
        if tag in ('script', 'img', 'source', 'link'):
            self.entries.extend([attrs.get('src'), attrs.get('href')])

def check(root):
    root = root.resolve(strict=True)
    files = sorted(p for p in root.rglob('*') if p.is_file() or p.is_symlink())
    assert files and (root / 'index.html').is_file(), 'missing index.html'
    issues = []
    safe_exts = set('html js mjs css svg png jpg jpeg webp avif woff woff2 ttf ico txt json glb gltf bin ktx2 mp4 webm hdr'.split())
    sensitive = re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{28,}|github_pat_[A-Za-z0-9_]{35,}|AIza[0-9A-Za-z_-]{35}|https://api\.telegram\.org/bot\d+:|sk-(?:proj-)?[A-Za-z0-9_-]{32,}')
    for p in files:
        rel = p.relative_to(root)
        if str(rel) == '.nojekyll' and not p.is_symlink() and p.stat().st_size == 0: continue
        if p.is_symlink() or (p.suffix.lower()[1:] not in safe_exts and str(rel) != 'asset-provenance.md') or any(x.startswith('.') for x in rel.parts):
            issues.append(f'Unexpected file: {rel}')
            continue
        if p.suffix in ('.js', '.json', '.html', '.css', '.txt', '.svg', '.md') and sensitive.search(p.read_bytes()):
            issues.append(f'Possible embedded credential: {rel} (value withheld)')
    h = HTML()
    h.feed((root / 'index.html').read_text())
    if not h.noindex:
        issues.append('Missing noindex')
    for s in filter(None, h.entries):
        u = urlsplit(s)
        if u.scheme == 'data':
            continue
        if u.scheme or u.netloc or u.path.startswith('/'):
            issues.append('Entry asset must be relative to the project path: '+u.path)
        elif u.path and not (root / unquote(u.path)).is_file():
            issues.append('Missing entry asset: '+u.path)
    if issues:
        raise SystemExit('\n'.join(issues))
    print(f'Build gate passed: {len(files)} files, {sum(p.stat().st_size for p in files):,} bytes. Inspect licenses and sources separately.')

if __name__ == '__main__':
    check(Path(sys.argv[1] if len(sys.argv)>1 else 'dist'))
