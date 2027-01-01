import tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import translation as t

class TranslationTests(unittest.TestCase):
    def setUp(self):
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root=Path(folder.name)
        self.enterContext(patch.object(t,'ROOT',self.root))
        self.enterContext(patch.object(t,'memory',{}))
        self.enterContext(patch.object(t,'paused',0))

    def test_preferences(self):
        self.assertIsNone(t.settings())
        for lang in ('ar','en'):
            for auto in (True,False):
                p=dict(target=lang,auto=auto)
                self.assertTrue(t.settings(p))
                self.assertEqual(t.settings(),p)
        self.assertFalse(t.settings(dict(target='invalid',auto=True)))
        self.assertEqual(t.settings(),p)

    def test_read_only(self):
        with patch.object(t,'ROOT',self.root/'blocked'):
            t.ROOT.touch()
            self.assertFalse(t.settings(dict(target='ar',auto=True)))
            with patch.object(t,'request',return_value='الخبر'):
                self.assertFalse(t.translate('News','en','ar',True)['persistent'])

    def test_restart_and_clear(self):
        raw='Updates for CVE-2024-12345 and XSS'
        with patch.object(t,'request',return_value='تحديثات ZXQ0QXZ وZXQ1QXZ') as req:
            result=t.translate(raw,'en','ar',True)
            self.assertEqual(result['text'],'تحديثات CVE-2024-12345 وXSS')
            t.memory.clear()
            self.assertTrue(t.translate(raw,'en','ar',False)['cached'])
            self.assertTrue(t.clear())
            self.assertEqual(t.translate(raw,'en','ar',False)['error'],'offline')
            self.assertEqual(req.call_count,1)

    def test_lost_terms(self):
        with patch.object(t,'request',return_value='نص ناقص'):
            self.assertEqual(t.translate('New Phishing message','en','ar',True)['error'],'failed')
            self.assertFalse(t.memory)

    def test_quota(self):
        with patch.object(t,'request',side_effect=t.Limit()) as req:
            for s in ('A headline','Another headline'):
                self.assertEqual(t.translate(s,'en','ar',True)['error'],'limit')
            self.assertEqual(req.call_count,1)

    def test_chunk_size(self):
        self.assertTrue(all(len(part.encode())<=500 for part in t.parts('خبر '*300)))

    def test_offline(self):
        with patch.object(t,'request') as req:
            self.assertEqual(t.translate('Unlisted text','en','ar',False)['error'],'offline')
            req.assert_not_called()
