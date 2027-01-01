"""Local reader for Windows, macOS and Linux. Python 3.11+, standard library only."""
import translation,channels,subprocess,hashlib
from pathlib import Path
import json,os,threading,time,webbrowser,sys
from concurrent.futures import ThreadPoolExecutor,as_completed
from datetime import datetime
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from collector import BASE,UTC,FEEDS,collect,dedup

WEB=BASE/'web'
CACHE=translation.ROOT/'cache.json'
FALLBACK=json.loads((WEB/'snapshot.json').read_text(encoding='utf8'))
lock=threading.Lock()
try:
    cache=json.loads(CACHE.read_text(encoding='utf8'))
    assert isinstance(cache,dict)
except (OSError,ValueError,AssertionError):cache={}
last_visit=time.monotonic()
revision=0
busy=False
last=-10000
def refresh():
    global busy,revision
    now=datetime.now(UTC)
    try:
        with ThreadPoolExecutor(max_workers=6) as pool:
            jobs={pool.submit(collect,s,now):s for s in FEEDS}
            for task in as_completed(jobs):
                s=jobs[task]
                try:
                    rows=task.result()
                    if not rows:raise ValueError('No recent items')
                    if s not in ('CISA KEV','NVD'):
                        minimum=now.timestamp()-31*86400
                        previous=[a for a in cache.get(s,{}).get('rows',[]) if datetime.fromisoformat(a['date']).timestamp()>=minimum]
                        rows=list(dedup(rows+previous))[:650]
                    item=dict(rows=rows,stamp=now.isoformat(),error=False)
                except Exception as e:
                    if sys.stdout:print(ascii(s),type(e).__name__,flush=True)
                    item={**cache.get(s,{}),'error':True}
                with lock:cache[s]=item;revision+=1
        try:
            CACHE.parent.mkdir(parents=True,exist_ok=True)
            tmp=CACHE.with_suffix('.tmp')
            tmp.write_text(json.dumps(cache,ensure_ascii=False),encoding='utf8')
            tmp.replace(CACHE)
        except OSError:
            if sys.stdout:print('Cache unavailable. Using memory only.')
    finally:
        with lock:busy=False

def start():
    global busy,last
    with lock:
        if busy or time.monotonic()-last<60:return
        busy=True
        last=time.monotonic()
        threading.Thread(target=refresh,daemon=True).start()

def current():
    with lock:
        local=cache.copy()
        active=busy
    status=[dict(name=s,count=len(local.get(s,{}).get('rows',[])),stamp=local.get(s,{}).get('stamp'),error=local.get(s,{}).get('error',False)) for s in FEEDS]
    stamp=max((i['stamp'] for i in status if i['stamp']),default=None)
    data=dict(news=list(dedup([d for s in FEEDS if s not in ['NVD','CISA KEV'] for d in local.get(s,{}).get('rows',[])])),cves=local.get('NVD',{}).get('rows',[]),kev=local.get('CISA KEV',{}).get('rows',[]),stamp=stamp,snapshot=False) if stamp else FALLBACK.copy()
    for row in data["news"]+data["cves"]+data["kev"]:
        row["key"]=hashlib.sha256((row['kind']+row['id']).encode()).hexdigest()[:20]
    return {**data,'status':status,'busy':active,'revision':revision,'discord':channels.enabled()}

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        if self.headers.get('Host')!=self.server.local or self.headers.get('Sec-Fetch-Site')=='cross-site':
            self.send_error(403);return
        global last_visit
        last_visit=time.monotonic()
        if self.path=='/':
            payload=(WEB/'index.html').read_bytes();mime='text/html'
        elif self.path=='/translation-settings':
            payload=json.dumps(translation.settings()).encode();mime='application/json'
        elif self.path=='/pulse':
            payload=json.dumps([revision,busy,channels.enabled()]).encode();mime='application/json'
        elif self.path=='/feed':
            payload=json.dumps(current()).encode();mime='application/json'
        elif self.path in ['/LICENSE','/NOTICE']:
            payload=(BASE/self.path[1:]).read_bytes();mime='text/plain'
        else:self.send_error(404);return
        self.send_response(200)
        self.send_header('Content-Type',mime+'; charset=utf-8')
        self.send_header('Content-Length',str(len(payload)))
        self.send_header('Cache-Control','no-store')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(payload)
    def reply(self,obj):
        data=json.dumps(obj).encode()
        self.send_response(200)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.headers.get('Origin')!='http://'+self.server.local or self.headers.get('Host')!=self.server.local or self.headers.get('X-Nairox')!='1':
            self.send_error(403);return
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<=size<=4096:raise ValueError()
            body=json.loads(self.rfile.read(size)) if size else {}
            if self.path=='/translation-settings':
                return self.reply(dict(saved=bool(translation.settings(body))))
            if self.path=='/clear-translations':
                return self.reply(dict(cleared=translation.clear()))
            if self.path=='/translate':
                field=body['field']
                if field not in ('title','brief'):raise ValueError()
                with lock:
                    feeds=list(cache.values())
                # Only send text matching a public item from this installation's feeds.
                allowed='--offline' not in sys.argv and any(
                    row.get(field)==body['text'] for feed in feeds for row in feed.get('rows',[]))
                return self.reply(translation.translate(body['text'],body['src'],body['target'],allowed))
            if self.path=='/refresh':
                if '--offline' not in sys.argv:start()
            elif self.path=='/channel':channels.configure(body['url'])
            elif self.path=='/notify':
                d=current()
                if d['snapshot'] or not channels.enabled():raise ValueError()
                chosen=set(body['keys'])
                if not channels.notify([r for r in d['news']+d['cves']+d['kev'] if r['key'] in chosen]):raise ValueError()
            elif self.path=='/quit':
                threading.Thread(target=self.server.shutdown,daemon=True).start()
            else:raise ValueError()
            self.send_response(204);self.end_headers()
        except Exception:
            self.send_error(400,'Request unavailable')
def launch(url):
    if sys.platform=='win32' and '--desktop' in sys.argv:
        for root in ['ProgramFiles(x86)','ProgramFiles','LOCALAPPDATA']:
            for path in ['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe']:
                if not os.environ.get(root):continue
                exe=Path(os.environ[root])/path
                if exe.is_file():
                    try:
                        subprocess.Popen([str(exe),'--app='+url,'--window-size=1480,960'])
                        return
                    except OSError:pass
    webbrowser.open(url)

def main():
    try:srv=ThreadingHTTPServer(('127.0.0.1',8622),Handler)
    except OSError:srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    srv.local='127.0.0.1:'+str(srv.server_port)
    url='http://'+srv.local+'/'
    if sys.stdout:print('Nairox  | ',url,' | Keep this window open. Ctrl+C stops the reader.',flush=True)
    if '--offline' not in sys.argv:
        start()
        def clock():
            while True:
                time.sleep(30)
                if '--desktop' in sys.argv and time.monotonic()-last_visit>300:
                    srv.shutdown();return
                if time.monotonic()-last>=900:start()
        threading.Thread(target=clock,daemon=True).start()
    if '--no-browser' not in sys.argv:launch(url)
    try:srv.serve_forever()
    except KeyboardInterrupt:pass
    finally:srv.server_close()
if __name__=='__main__':main()
