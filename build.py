"""Bundle source, fonts and offline snapshot into one portable page."""
from pathlib import Path
import json
root=Path(__file__).resolve().parent
web=root/'web'
read=lambda p:p.read_text(encoding='utf8')
page=read(web/'shell.html')
for name in ['theme.css','style.css','reader.js','geo-lib.js','map.js','extras.js','v2.css','translation.css','translation.js']:
    page=page.replace('__'+name+'__',read(web/name))
for name in ['geo.json','snapshot.json','logos.json','bilingual.json']:
    page=page.replace('__'+name+'__',read(web/name).replace('<','\\u003c'))
page=page.replace('__licenses__',json.dumps('\n\n'.join(read(root/n) for n in ('NOTICE','LICENSE','GEO-LICENSE'))).replace('<','\\u003c'))
(web/'index.html').write_text(page,encoding='utf8')
