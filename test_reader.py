"""Offline reader checks. Run with python -m unittest -v."""
import unittest,json
from unittest.mock import patch
import collector as c
from datetime import datetime

class Reader(unittest.TestCase):
    def test_rss(self):
        feed='<rss><channel><item><title>تسريب بيانات في مصر</title><link>https://example.org/story</link><pubDate>Thu, 31 Dec 2026 12:20:00 GMT</pubDate><description>&lt;p&gt;خبر مختصر&lt;/p&gt;</description></item></channel></rss>'
        r=c.news(feed,'Test',datetime(2026,12,31,19,tzinfo=c.UTC))[0]
        self.assertEqual((r['cc'],r['brief'],r['kind']),(['EG'],'خبر مختصر','breach'))
        self.assertEqual(len(list(c.dedup([r,r]))),1)
    def test_atom(self):
        feed='<feed><entry><title>Update</title><link href="https://example.com"/><published>2026-12-22T01:22:00Z</published></entry></feed>'
        self.assertEqual(c.parse_feed(feed,'Test','')[0]['raw']['link'],'https://example.com')
        with self.assertRaises(c.CollectorError):c.parse_feed('<!DOCTYPE feed><feed/>','Test','')
    def test_nvd_without_score(self):
        row=c.nvd({'vulnerabilities':[{'cve':{'id':'sample','published':'2026-12-31T22:45:01.000'}}]})[0]
        self.assertIsNone(row['score'])
    def test_mirror(self):
        response=json.dumps(dict(vulnerabilities=[dict(cveID='sample',dateAdded='2026-12-31',product='Demo',vulnerabilityName='Test')]))
        with patch.object(c,'download',side_effect=[OSError(),response]):
            self.assertEqual(c.collect('CISA KEV',datetime.now(c.UTC))[0]['kind'],'kev')
    def test_sample(self):
        obj=json.loads((c.BASE/'web/snapshot.json').read_text(encoding='utf8'))
        self.assertTrue(obj['snapshot'])
        for row in obj['news']+obj['cves']+obj['kev']:
            self.assertTrue(row['url'].startswith('https://'))
            self.assertTrue(all(cc in c.places for cc in row.get('cc',[])))

class V2Tests(unittest.TestCase):
    def test_no_saved_channel(self):
        import channels
        self.assertFalse(channels.enabled())
        with self.assertRaises(ValueError): channels.configure("https://example.com/not-a-webhook")
        self.assertFalse(channels.notify([{'id':'Test'}]))
    def test_delivery_mock_only(self):
        import channels
        from unittest.mock import MagicMock
        op=MagicMock()
        op.open.return_value.__enter__.return_value.status=204
        with patch.object(channels.urllib.request,'build_opener',return_value=op),patch.object(channels,'_hook','https://discord.com/invalid'),patch.object(channels,'_last',-100):
            self.assertTrue(channels.notify([dict(id='Mock',source='Test',title='Example text',private='NOT_FOR_DELIVERY')]))
            payload=json.loads(op.open.call_args.args[0].data)
            self.assertEqual(payload['allowed_mentions']['parse'],[])
            self.assertNotIn('NOT_FOR_DELIVERY',payload['content'])
            self.assertFalse(channels.notify([dict(id='Mock')]))
    def test_local_cache(self):
        import tempfile,run
        with tempfile.TemporaryDirectory() as tmp,patch.object(run,'CACHE',c.BASE.__class__(tmp)/'cache.json'),patch.object(run,'cache',{}),patch.object(run,'collect',return_value=[dict(title='test',kind='breach',date=datetime.now(c.UTC).isoformat(),id='id',url='https://example.org/')]):
            run.refresh()
            self.assertEqual(len(run.current()['news']),1)
            with patch.object(run,'collect',side_effect=OSError):
                run.refresh()
            self.assertTrue(run.current()['status'][0]['error'])
            self.assertEqual(len(run.current()['news']),1)
if __name__=='__main__':unittest.main()
