"""Optional, session-only notifications. Never store or echo the webhook."""
import json,re,threading,urllib.request,urllib.parse,time
_guard=threading.Lock()
_hook=''
_last=-100
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args):return None
def configure(url):
    global _hook
    if url and not re.fullmatch(r'https://discord\.com/api/webhooks/[0-9]{5,25}/[A-Za-z0-9._-]{30,200}',url):raise ValueError()
    with _guard:_hook=url
def enabled():
    with _guard:return bool(_hook)
def notify(rows):
    global _last
    with _guard:
        dest=_hook
        if not dest or time.monotonic()-_last<45:return False
        _last=time.monotonic()
    # Construct messages from current public feed entries only.
    lines=[]
    for x in rows[:5]:
        title=re.sub(r'[@<>\[\]*`\n\r]',' ',x.get('title') or x['id'])[:125]
        lines.append('• '+title+' — '+x['source'][:45])
    if not lines:return False
    payload=json.dumps({'content':'Nairox • '+str(len(rows))+'\n'+'\n'.join(lines),'allowed_mentions':{'parse':[]}}).encode()
    req=urllib.request.Request(dest,data=payload,headers={'Content-Type':'application/json','User-Agent':'Nairox/2.2'})
    with urllib.request.build_opener(NoRedirect()).open(req,timeout=8) as res:return 200<=res.status<300
