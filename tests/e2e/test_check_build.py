"""Release-gate self tests use disposable fixtures, not the application."""
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from check_build import check

class ReleaseGateTests(TestCase):
    def setUp(self):
        self.temp=TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        (self.root/'app.js').write_text('void 0')
        (self.root/'index.html').write_text('<meta name="robots" content="noindex"><script src="./app.js"></script>')
    def test_allowed_artifact(self):
        (self.root/'asset-provenance.md').write_text('License attribution')
        with redirect_stdout(StringIO()):check(self.root)
    def test_bad_path(self):
        (self.root/'index.html').write_text('<meta name="robots" content="noindex"><script src="/wrong/app.js"></script>')
        with self.assertRaisesRegex(SystemExit,'relative'):check(self.root)
    def test_missing_asset(self):
        (self.root/'app.js').unlink()
        with self.assertRaisesRegex(SystemExit,'Missing entry'):check(self.root)
    def test_noindex_required(self):
        (self.root/'index.html').write_text('<p>Example</p>')
        with self.assertRaisesRegex(SystemExit,'noindex'):check(self.root)
    def test_unrelated_notes_not_in_release(self):
        (self.root/'personal-notes.md').write_text('example')
        with self.assertRaisesRegex(SystemExit,'Unexpected file'):check(self.root)
    def test_provenance_not_exempt_from_scan(self):
        (self.root/'asset-provenance.md').write_text('ghp_'+'a'*36)
        with self.assertRaisesRegex(SystemExit,'Possible embedded credential'):check(self.root)
    def test_reject_links(self):
        (self.root/'mirror.js').symlink_to(self.root/'app.js')
        with self.assertRaisesRegex(SystemExit,'Unexpected file'):check(self.root)
