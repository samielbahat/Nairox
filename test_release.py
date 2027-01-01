"""Check public defaults and language independence."""
from pathlib import Path
import json, unittest
import collector, translation
from unittest.mock import patch
import tempfile

WEB=Path(__file__).parent/'web'
class ReleaseTests(unittest.TestCase):
    def test_default_ui(self):
        shell=(WEB/'shell.html').read_text(encoding='utf8')
        self.assertIn('dir="ltr" lang="en"',shell)
        self.assertIn("lang:'en'",(WEB/'reader.js').read_text(encoding='utf8'))
        self.assertIn("txPref={target:'en',auto:false}",(WEB/'translation.js').read_text(encoding='utf8'))

    def test_samples_are_bilingual(self):
        samples=json.loads((WEB/'bilingual.json').read_text(encoding='utf8'))
        for item in json.loads((WEB/'snapshot.json').read_text(encoding='utf8'))['news']:
            for field in ('title','brief'):
                raw=item[field]
                self.assertIn(raw,samples)
                self.assertNotEqual(raw,samples[raw])

    def test_english_choice(self):
        with tempfile.TemporaryDirectory() as d,patch.object(translation,'ROOT',Path(d)):
            pref=dict(target='en',auto=True)
            self.assertTrue(translation.settings(pref))
            self.assertEqual(pref,translation.settings())
            with patch.object(translation,'request',return_value='New update'):
                self.assertEqual('New update',translation.translate('تحديث جديد','ar','en',True)['text'])
