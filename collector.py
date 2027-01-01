"""Nairox • 2026-12-31. Adapted from Watchpost tools/collect_rss.py.
Copyright 2026 Soteria Solutions LLC. AGPL-3.0. See NOTICE and LICENSE.
Replaced storage, networking, summarization and interface for a news reader.
"""
import hashlib,html,json,re,urllib.request,urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime,timedelta,timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from html.parser import HTMLParser

UTC=timezone.utc
BASE=Path(__file__).resolve().parent
class CollectorError(ValueError): pass
class Plain(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts=[]
    def handle_data(self,data): self.parts.append(data)

def html_to_text(s):
    p=Plain()
    p.feed(s)
    return " ".join(" ".join(p.parts).split())

def rss_id(source,**fields):
    return hashlib.sha256((source+str(fields)).encode()).hexdigest()[:20]

ID_RE=re.compile(r"^[a-z0-9][a-z0-9_-]{0,31}$")

def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def _child_text(elem, *names: str) -> str:
    for child in elem:
        if _local(child.tag) in names:
            text = "".join(child.itertext()).strip()
            if text:
                return text
    return ""


def _atom_link(elem) -> str:
    fallback = ""
    for child in elem:
        if _local(child.tag) != "link":
            continue
        href = (child.get("href") or "").strip()
        if not href:
            continue
        rel = (child.get("rel") or "alternate").lower()
        if rel == "alternate":
            return href
        if not fallback:
            fallback = href
    return fallback


def parse_feed(xml_text: str, source: str, fetched_at: str) -> list[dict]:
    lowered = xml_text.lower()
    if "<!doctype" in lowered or "<!entity" in lowered:
        raise CollectorError("XML DTD or entity declarations refused")
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        raise CollectorError("feed is not valid XML") from None

    items = []
    root_name = _local(root.tag).lower()
    if root_name == "rss":
        channel = None
        for child in root:
            if _local(child.tag).lower() == "channel":
                channel = child
                break
        if channel is None:
            raise CollectorError("RSS feed has no channel")
        feed_title = _child_text(channel, "title")
        feed_link = _child_text(channel, "link")
        entries = [c for c in channel if _local(c.tag).lower() == "item"]
        kind = "rss"
    elif root_name == "feed":
        feed_title = _child_text(root, "title")
        feed_link = _atom_link(root)
        entries = [c for c in root if _local(c.tag).lower() == "entry"]
        kind = "atom"
    else:
        raise CollectorError("document is not RSS or Atom")

    for entry in entries:
        if kind == "rss":
            title = _child_text(entry, "title")
            link = _child_text(entry, "link")
            guid = _child_text(entry, "guid")
            summary_raw = _child_text(entry, "description", "encoded", "summary")
            published = _child_text(entry, "pubDate", "published", "updated", "date")
            categories = [
                "".join(c.itertext()).strip()
                for c in entry
                if _local(c.tag).lower() == "category" and "".join(c.itertext()).strip()
            ]
        else:
            title = _child_text(entry, "title")
            link = _atom_link(entry)
            guid = _child_text(entry, "id")
            summary_raw = _child_text(entry, "summary", "content")
            published = _child_text(entry, "published", "updated")
            categories = [
                (c.get("term") or c.get("label") or "").strip()
                for c in entry
                if _local(c.tag).lower() == "category" and (c.get("term") or c.get("label") or "").strip()
            ]
        title = " ".join(title.split())
        summary = " ".join(html_to_text(summary_raw).split())
        published_norm = published
        if published:
            try:
                dt = parsedate_to_datetime(published)
                if dt is not None:
                    published_norm = dt.isoformat()
            except (TypeError, ValueError):
                if published.strip().endswith("Z"):
                    published_norm = published.strip()[:-1] + "+00:00"
        if not title and not summary:
            continue
        raw_id = guid or link or (title + "|" + (published_norm or ""))
        if ID_RE.match(raw_id):
            rid = raw_id
        else:
            rid = rss_id(source, guid=guid or None, link=link or None, title=title or None,
                         published=published_norm or None, fetched_at=fetched_at)
        raw = {
            "title": title[:500],
            "link": link[:1000],
            "summary": summary[:8000],
            "published": published_norm[:100],
            "categories": categories[:20],
            "feed": {"title": feed_title[:300], "link": feed_link[:500]},
        }
        items.append({"id": rid, "raw": raw})
    return items


# Reader-specific aggregation. No article scraping or execution of feed content.
FEEDS={
    'Google News (Arabic)':'https://news.google.com/rss/search?'+urllib.parse.urlencode(dict(q='("هجوم سيبراني" OR "اختراق بيانات" OR "ثغرة أمنية" OR "تسريب بيانات") when:14d',hl='ar',gl='EG',ceid='EG:ar')),
    'BleepingComputer':'https://www.bleepingcomputer.com/feed/',
    'The Hacker News':'https://feeds.feedburner.com/TheHackersNews',
    'SecurityWeek':'https://www.securityweek.com/feed/',
    'CISA KEV':'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
    'NVD':'https://services.nvd.nist.gov/rest/json/cves/2.0'
}
def download(url):
    req=urllib.request.Request(url,headers={'User-Agent':'Nairox/2.2 (local RSS reader)','Accept-Encoding':'identity'})
    cap=24_000_000 if url.startswith(FEEDS['NVD']) else 6_000_000
    with urllib.request.urlopen(req,timeout=14) as f:
        if not f.url.startswith('https://'): raise CollectorError('HTTPS required')
        b=f.read(cap+1)
    if len(b)>cap: raise CollectorError('size')
    return b.decode('utf-8-sig')

def short(t,n=160):
    s=" ".join(t.split())
    s=re.split(r'(?<=[.!?؟])\s+(?=[A-Zء-ي])',s,1)[0] if len(s)>85 else s
    return s if len(s)<=n else s[:n].rsplit(' ',1)[0].rstrip(' .,،')+'…'

def topic(t):
    for k,p in [('scam','phish|scam|fraud|تصيد|تصدّي للاحتيال|احتيال|تزييف'),('breach','breach|leak|expos|stolen|تسر[يّ]?ب|اختراق بيانات|سرقة بيانات'),('patch',r'vulnera|cve-|flaw|zero.day|patch|security update|ثغر|تحديث أمني'),('attack','attack|ransom|malware|هجوم|هجمات|فدية|اختراق|برمجيات خبيثة')]:
        if re.search(p,t,re.I):return k
    return 'other'

places={c:[a,b] for c,a,b,*_ in json.loads((BASE/'web/geo.json').read_text(encoding='utf8'))}
places['SG']=['سنغافورة','Singapore']
for c,words in {'US':['USA','United States','U.S.','American','Virginia','Wyoming','Texas','Florida','California','أمريكا','الولايات المتحدة','أمريكية','الأمريكية','الأميركية','أميركا'],'GB':['United Kingdom','UK','U.K.','British','بريطانيا'],'FR':['French','الفرنسية'],'CA':['Canadian','الكندية'],'IN':['Indian','الهندية'],'JP':['Japanese','اليابانية','باليابان'],'AU':['Australian'],'CN':['Chinese','الصينية'],'RU':['Russian','الروسية'],'DE':['German','الألمانية'],'SA':['Saudi','السعودية'],'AE':['UAE','الإمارات'],'EG':['Egyptian','المصرية'],'KR':['South Korea'],'TW':['Taiwanese'],'NL':['Dutch'],'PL':['Polish'],'UA':['Ukrainian'],'IR':['Iranian']}.items():
    if c in places:places[c]+=words
places={c:re.compile(r'(?<!\w)(?:'+ '|'.join(re.escape(w) for w in words if len(w)>1)+r')(?!\w)',re.I) for c,words in places.items()}
def locate(t):
    t=re.sub('[ًٌٍَُِّْـ]','',t)
    return [code for code,pat in places.items() if pat.search(t)][:8]

def news(xml,source,now):
    out=[]
    for item in parse_feed(xml,source,now.isoformat())[:80]:
        r=item['raw']
        link=r['link']
        if not link.startswith('https://'):continue
        try:dt=datetime.fromisoformat(r['published'])
        except ValueError:continue
        dt=dt.replace(tzinfo=dt.tzinfo or UTC).astimezone(UTC)
        if dt>now+timedelta(hours=2):continue
        title=html_to_text(r['title'])
        if not title or re.search(r'^(webinar|sponsored|deal:)',title,re.I):continue
        desc=r['summary'].replace('[...]','').strip()
        name=source
        if source=='Google News (Arabic)':
            title,_,pub=title.rpartition(' - ') if ' - ' in title else (title,'','')
            name=pub.strip()[:55] or source
            desc=''
        if source=='BleepingComputer' and not re.search('security|privacy|malware|breach|ransom|phish|hack|patch|data leak|cyber|attack|vulnera|threat|scam',link+' '+title,re.I):continue
        if desc.startswith(title): desc=desc[len(title):].strip()
        out.append(dict(id=link,url=link,title=short(title,140),brief=short(desc),source=name,date=dt.isoformat(),cc=locate(title+' '+desc[:220]),kind=topic(title+' '+desc[:70])))
    return out

def cisa(obj):
    return [dict(id=v['cveID'],kind='kev',date=v['dateAdded'],product=v['product'],brief=short(v['vulnerabilityName']),source='CISA KEV',url='https://www.cisa.gov/known-exploited-vulnerabilities-catalog?search_api_fulltext='+v['cveID']) for v in sorted(obj['vulnerabilities'],key=lambda v:v['dateAdded'],reverse=True)[:120]]

def nvd(obj):
    rows=[]
    for entry in obj['vulnerabilities']:
        v=entry['cve']
        if v.get('vulnStatus')=='Rejected':continue
        choice=next((m['cvssData'] for k in ('cvssMetricV40','cvssMetricV31','cvssMetricV30') for m in v.get('metrics',{}).get(k,[]) if 'cvssData' in m),{})
        desc=next((x['value'] for x in v.get('descriptions',[]) if x.get('lang')=='en'),'')
        cid=v['id']
        product=next((a.get('product') for a in v.get('cveTags',[]) if a.get('product')),None)
        rows.append(dict(id=cid,kind='cve',date=v['published'].split('.')[0].rstrip('Z')+'Z',product=product or short(desc,60) or 'NVD',brief=short(desc,210),score=choice.get('baseScore'),version=choice.get('version'),source='NVD',url='https://nvd.nist.gov/vuln/detail/'+cid))
    return sorted(rows,key=lambda r:r['date'],reverse=True)[:300]

def collect(source,now):
    url=FEEDS[source]
    if source=='NVD':
        # Narrow to the newest time window if it contains more than one API page.
        for hours in (48,12,3):
            fmt=lambda d:d.strftime('%Y-%m-%dT%H:%M:%S.000Z')
            q=urllib.parse.urlencode({'pubStartDate':fmt(now-timedelta(hours=hours)),'pubEndDate':fmt(now)})
            obj=json.loads(download(url+'?'+q))
            if obj.get('totalResults',0)<=len(obj['vulnerabilities']): break
            import time
            time.sleep(6.5)
        return nvd(obj)
    if source=='CISA KEV':
        try: return cisa(json.loads(download(url)))
        except (OSError,ValueError,KeyError):
            mirror='https://raw.githubusercontent.com/cisagov/kev-data/develop/known_exploited_vulnerabilities.json'
            return cisa(json.loads(download(mirror)))
    return news(download(url),source,now)

def dedup(rows):
    keys=set()
    for item in sorted(rows,key=lambda i:i['date'],reverse=True):
        key=re.sub(r'[\W_]+','',item['title'].casefold())
        if key in keys or item['url'] in keys:continue
        keys.update([key,item['url']])
        yield item

# Additional public news feeds. Dates refer to publication, not event time.
FEEDS.update({
    'KrebsOnSecurity':'https://krebsonsecurity.com/feed/',
    'Dark Reading':'https://www.darkreading.com/rss.xml',
    'WeLiveSecurity':'https://www.welivesecurity.com/en/rss/feed/',
    'The Record':'https://therecord.media/feed',
    'Help Net Security':'https://www.helpnetsecurity.com/feed/'
})
