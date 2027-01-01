"""English/Arabic feed excerpts. Never translate user-entered text."""
import hashlib, html, json, os, re, sqlite3, threading, time
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = Path(os.getenv('NAIROX_DATA_DIR') or Path(os.getenv('LOCALAPPDATA') or Path.home()/'.local'/'share')/'Nairox'/'Public')
LANGS = ('ar', 'en')
TERMS = re.compile(
    r'(?<![a-zA-Z0-9])(?:CVE-\d{4}-\d{4,}|CWE-\d+|CVSS(?: v?\d(?:\.\d)?)?|'
    r'Ransomware|Zero[- ]Day|Supply Chain(?: Attack)?|Data Breach(?:es)?|Phishing|'
    r'Social Engineering|Malware|CISA(?: KEV)?|KEV|MFA|2FA|Patch(?:es)?|DDoS|'
    r'SQL Injection|Cross[- ]Site Scripting|Remote Code Execution|Authentication Bypass|'
    r'Privilege Escalation|Denial of Service|Server-Side Request Forgery|'
    r'XSS|RCE|SSRF|IDOR|CSRF|CVE|SQLi|JWT|API|HTTP[S]?|VPN|SMTP|DNS|TLS|'
    r'Microsoft|Windows|Android|Linux|macOS|Chrome|Google|Apple|GitHub|OpenAI|'
    r'NVIDIA|Cisco|WordPress|iOS|v?\d+(?:\.\d+)+)(?![a-zA-Z0-9])', re.I)
TOKEN = re.compile(r'ZXQ\s*(\d+)\s*QXZ', re.I)
guard = threading.Lock()
paused = 0
memory = {}
config_lock = threading.Lock()

def valid(p):
    return isinstance(p,dict) and p.get('target') in LANGS and type(p.get('auto')) is bool

def settings(p=None):
    path = ROOT/'translation.json'
    with config_lock:
        try:
            if p is None:
                value = json.loads(path.read_text(encoding='utf8'))
                return value if valid(value) else None
            if not valid(p):
                raise ValueError()
            ROOT.mkdir(parents=True, exist_ok=True)
            temp = path.with_suffix('.tmp')
            temp.write_text(json.dumps(dict(target=p['target'],auto=p['auto'])),encoding='utf8')
            temp.replace(path)
            return True
        except (ValueError, OSError):
            return None

def db(query, params=()):
    conn = None
    try:
        ROOT.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(ROOT/'translations.sqlite',timeout=2)
        with conn:
            conn.execute('CREATE TABLE IF NOT EXISTS translations (id TEXT PRIMARY KEY, result TEXT)')
            row = conn.execute(query, params).fetchone()
            if query.startswith('INSERT'):
                conn.execute('DELETE FROM translations WHERE rowid <= (SELECT max(rowid) FROM translations)-20000')
        return (row[0] if row else None,True)
    except (sqlite3.Error,OSError):
        return None,False
    finally:
        if conn: conn.close()

def clear():
    with guard:
        memory.clear()
        return db('DELETE FROM translations')[1]

class Limit(Exception): pass

def request(text,src,target):
    query = urlencode({'q':text,'langpair':src+'|'+target})
    try:
        with urlopen('https://api.mymemory.translated.net/get?'+query, timeout=8) as r:
            result = json.loads(r.read(512000))
    except HTTPError as e:
        if e.code == 429: raise Limit()
        raise
    out = (result.get('responseData') or {}).get('translatedText') or ''
    if str(result.get('responseStatus'))=='429' or result.get('quotaFinished') or out.upper().startswith('MYMEMORY WARNING'):
        raise Limit()
    if str(result.get('responseStatus'))!='200' or not out.strip() or len(out)>3000:
        raise ValueError()
    return html.unescape(out).strip()

def parts(text):
    line = ''
    for word in text.split():
        if len(word.encode())>500: raise ValueError()
        joined = (line+' '+word).strip()
        if len(joined.encode())>500:
            yield line
            line = word
        else:
            line = joined
    if line: yield line

def translate(text,src,target,allowed):
    global paused
    if src not in LANGS or target not in LANGS or src==target or not isinstance(text,str) or not 0<len(text)<=600:
        raise ValueError()
    key = hashlib.sha256(json.dumps([1,src,target,text]).encode()).hexdigest()
    with guard:
        if key in memory: return memory[key]
        hit,_ = db('SELECT result FROM translations WHERE id=?',(key,))
        if hit: return dict(text=hit,cached=True)
        if not allowed: return dict(error='offline')
        if paused>time.monotonic(): return dict(error='limit')
        protected = []
        def protect(match):
            protected.append(match.group())
            return 'ZXQ'+str(len(protected)-1)+'QXZ'
        masked = TERMS.sub(protect,text)
        if not re.search('[a-zA-Zء-ي]',TOKEN.sub('',masked)): return dict(text=text)
        try:
            translated = ' '.join(request(s,src,target) for s in parts(masked))
            indexes = [int(i) for i in TOKEN.findall(translated)]
            if sorted(indexes)!=list(range(len(protected))): raise ValueError()
            if not re.search('[ء-ي]' if target=='ar' else '[a-zA-Z]',TOKEN.sub('',translated)):
                raise ValueError()
            out = TOKEN.sub(lambda m:protected[int(m[1])],translated)
        except Limit:
            paused = time.monotonic()+900
            return dict(error='limit')
        except Exception:
            return dict(error='failed')
        stored = db('INSERT OR REPLACE INTO translations VALUES (?,?)',(key,out))[1]
        if len(memory)>=1200: memory.clear()
        memory[key] = dict(text=out,cached=True,persistent=stored)
        return dict(text=out,persistent=stored)
