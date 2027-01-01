'use strict';
const $=id=>document.getElementById(id), paths={
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',
 news:'M6 5H2v13q0 3 3 3h14q3 0 3-3V3H6v15q0 3-2 3M10 8h8m-8 4h8m-8 4h5',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 shield:'M12 2l9 4v6q-1 6-9 10-8-4-9-10V6zM12 8v5m0 3v.1',
 pie:'M10 3a9 9 0 1 0 11 11H10zM14 2v8h8a9 9 0 0 0-8-8',
 save:'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5z',
 refresh:'M20 5v6h-6M4 19v-6h6M20 11a8 8 0 0 0-15-3M4 13a8 8 0 0 0 15 3',
 calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
 sort:'M7 4v16l-4-4m14 4V4l4 4',down:'M6 9l6 6 6-6',left:'M20 12H4l6-6m-6 6 6 6',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 close:'M5 5l14 14M19 5 5 19',focus:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.2',
 external:'M9 4H4v16h16v-5M14 3h7v7M21 3 10 14'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="ico"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
Object.assign(paths,{
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 bars:'M4 3v18h17M8 16V9m5 7V5m5 11v-4',
 watch:'M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 bell:'M4 17h16c-5-6 1-13-8-14C3 4 9 11 4 17m6 3q2 3 4 0',
 gear:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M7 4h4v4H7zm7 6h4v4h-4zM7 16h4v4H7z',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 database:'M3 6c0-5 18-5 18 0S3 11 3 6v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0',
 pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8z',split:'M3 4h18v14H3zM12 4v14M8 21h8'
});
const online=location.hostname==='127.0.0.1'&&location.protocol==='http:',pop=location.hash==='#atlas';
const $all=s=>[...document.querySelectorAll(s)];
function read(k,d){try{return JSON.parse(localStorage.getItem('nx-public-'+k))??d}catch{return d}}
function store(k,v){try{localStorage.setItem('nx-public-'+k,JSON.stringify(v))}catch{toast(T('التخزين مؤقت','Session only'))}}
let pref={lang:'en',theme:'mint',motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,learn:true,wide:62,flip:false,swap:false,scale:1,ticker:true,morning:true,watch:['Microsoft','Google','Apple','NVIDIA','Linux','OpenAI','Meta'],countries:['EG','US'],rules:['hot','risk','major','watch'],push:false,...read('prefs',{})};
const T=(a,b)=>pref.lang==='ar'?a:b,savePref=()=>store('prefs',pref),txt=x=>[x.title,x.product,x.brief,x.org,x.id].filter(Boolean).join(' ');
const day=s=>String(s).slice(0,10),ts=x=>Date.parse(x.date),date=(s,y=false)=>new Date(s).toLocaleDateString(T('ar-EG-u-nu-latn','en-GB'),{day:'numeric',month:'short',year:y?'numeric':undefined,timeZone:'UTC'}),stamp=s=>new Date(s).toLocaleString(T('ar-EG-u-nu-latn','en-GB'),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'UTC',hour12:false})+' UTC';
const now=()=>data.snapshot?Date.parse(data.stamp):Date.now(),isCV=x=>['cve','kev'].includes(x.kind);
let data=initial,page='home',filter='all',country='',reverse=false,items=[],saved=read('saved',[]),mode='all',arabic=false,timeout,poll,showingSample=!online;
let pages,types;
function words(){
 pages={home:[T('الرئيسية','Home'),'grid',T('الموجز الأمني','Security desk')],news:[T('الأخبار','News'),'news'],cves:[T('الثغرات','CVEs'),'shield'],leaks:[T('التسريبات','Breaches'),'database'],charts:[T('الإحصائيات','Trends'),'bars'],watch:[T('المتابعة','Watchlist'),'watch'],saved:[T('المحفوظات','Saved'),'save']};
 types={breach:[T('تسريبات','Breaches'),'#ff757a'],attack:[T('هجمات','Attacks'),'#ffb451'],patch:[T('تحديثات','Updates'),'#46e0bd'],scam:[T('احتيال','Scams'),'#bc9aff'],other:[T('أخرى','Other'),'#59baff'],cve:[T('منشورة','Published'),'#64c5ff'],kev:[T('استغلال مؤكد','Exploited'),'#ff7978']};
}
const category=k=>'<span class="tag" style="--c:'+types[k][1]+'"><i class="dot"></i>'+types[k][0]+'</span>';
const btn=(action,name,ic='',cls='square')=>'<button class="'+cls+'" data-do="'+action+'" aria-label="'+esc(name)+'" title="'+esc(name)+'">'+(ic?icon(ic):'')+(cls.includes('square')?'':esc(name))+'</button>';
const chip=(name,k,active,attr='kind')=>'<button class="'+(active?'on':'')+'" data-'+attr+'="'+esc(k)+'">'+esc(name)+'</button>';
const empty=()=>'<div class="empty">'+T('لا توجد مواد مطابقة','No matches')+btn('clear',T('مسح الفلاتر','Clear filters'),'','more')+'</div>';
function toast(s){clearTimeout(timeout);$('toast').textContent=s;$('toast').hidden=false;timeout=setTimeout(()=>$('toast').hidden=true,3500)}
function show(title,body){
 $('inside').innerHTML='<div class="dialogtop"><h2>'+esc(title)+'</h2>'+btn('close',T('إغلاق','Close'),'close')+'</div>'+body;
 if(!$('modal').open)$('modal').showModal();
 $('modal').scrollTop=0;txRefresh()
}
const score=x=>{
 let n=x.score;
 if(!Number.isFinite(n))return x.kind==='kev'?'<span class="score" style="--c:var(--red)">KEV</span>':'<span class="score" style="--c:var(--dim)">—</span>';
 return '<span class="score" title="CVSS '+esc(x.version)+'" style="--c:'+(n>=9?'#ff6b75':n>=7?'#ffab63':n>=4?'#ebce74':'#5fe1c5')+'">'+n.toFixed(1)+'</span>'
};
const savedHas=x=>saved.some(s=>s.id===x.id&&s.kind===x.kind);
function saveBtn(x,i){
 let s=savedHas(x),name=s?T('حذف من المحفوظات','Unsave'):T('حفظ','Save');
 return '<button class="save '+(s?'saved':'')+'" data-save="'+i+'" title="'+name+'" aria-label="'+name+'" aria-pressed="'+s+'">'+icon('save')+'</button>'
}
function toggleSave(i){
 let x=items[i],s=savedHas(x);
 saved=s?saved.filter(v=>v.id!==x.id||v.kind!==x.kind):[x,...saved];store('saved',saved);
 if($('modal').open)$('modal').close();
 render();toast(s?T('تمت الإزالة','Removed'):T('اتحفظ على جهازك','Saved on this device'))
}
function row(x){
 let i=items.push(x)-1,cv=isCV(x),leak=page==='leaks';
 return '<article data-open="'+i+'" tabindex="0" aria-label="'+esc(cv?x.id:x.title)+'">'+(leak?brand(x):'')+'<div class="content"><div class="by">'+category(x.kind)+'<bdi>'+esc(x.source)+'</bdi><time title="'+(x.date.includes('T')?stamp(x.date):date(x.date,true))+'">'+date(x.date)+'</time></div><h3 dir="auto">'+(cv?esc(x.id):txField(x,'title'))+'</h3><p dir="auto">'+(cv?esc(x.product):txField(x,'brief'))+'</p>'+(leak?leakInfo(x,true):'')+'</div>'+(cv?score(x):'')+saveBtn(x,i)+'</article>'
}
function detail(i){
 const x=items[i],cv=isCV(x),summary=explain(x);
 const info=x.kind==='kev'?T('تاريخ الإضافة لقائمة الاستغلال المؤكد. قد يكون النشر أقدم.','Date added to CISA KEV. Original publication may be earlier.'):x.kind==='cve'?(Number.isFinite(x.score)?'CVSS '+esc(x.version)+' / 10':T('لا توجد درجة حتى الآن','Score unavailable')):'';
 show(cv?x.id:T('ملخص الخبر','News brief'),'<div class="by">'+category(x.kind)+'<bdi>'+esc(x.source)+'</bdi><time>'+(x.date.includes('T')?stamp(x.date):date(x.date,true))+'</time>'+(cv?score(x):'')+'</div><h3 dir="auto">'+(cv?learnText(x.product):txField(x,'title',true))+'</h3><p dir="auto">'+(summary&&summary===x.brief?txField(x,'brief',true):learnText(summary||T('المصدر أرسل العنوان فقط.','Headline-only feed.')))+'</p>'+txTools(x)+'<p class="meta">'+info+(x.cc?.length?T('دول مرتبطة بالتغطية · ','Mentioned · ')+x.cc.map(c=>esc(cname(c))).join(' / '):'')+'</p>'+(x.kind==='breach'?leakInfo(x,false):'')+'<div class="rowTools">'+(/^https:\/\//i.test(x.url)?'<a rel="noopener noreferrer" target="_blank" class="primary" href="'+esc(x.url)+'">'+T('فتح المصدر','Original source')+icon('external')+'</a>':'')+saveBtn(x,i)+'</div>')
}
function sources(){
 let html='<p>'+(data.snapshot?T('عينة مؤرخة في 31 ديسمبر 2026. الملخصات من تقارير BleepingComputer وسجلات CVE.org وCISA.','Dated preview, 31 Dec 2026. BleepingComputer coverage and CVE.org / CISA records.'):T('آخر استلام · ','Last received · ')+stamp(data.stamp))+'</p>';
 html+='<p class="meta">'+(!online?T('شغّل Nairox.exe للتحديثات الجديدة.','Run Nairox.exe for updates.'):T('تحديث كل 15 دقيقة. يحتفظ القارئ بآخر نتيجة ناجحة لكل مصدر.','Refresh every 15 minutes. Last successful results are kept per feed.'))+'</p>';
 html+=data.status.map(s=>'<div class="line"><bdi>'+esc(s.name)+'</bdi><span>'+(s.error?(s.count?T('محفوظ','Cached'):T('غير متاح','Unavailable')):s.count||'…')+(s.stamp?' · '+stamp(s.stamp):'')+'</span></div>').join('');
 html+='<p class="meta">'+T('يمكن عرض النص الأصلي من ملخص الخبر. التصنيف وأسماء الدول تقديرية. الأعداد للمواد المتاحة فقط وقد تتكرر التغطية. التاريخ بالتوقيت العالمي.','Original text is available in the brief. Country and topic matches are estimates. Counts represent coverage, occasionally overlapping. Dates in UTC.')+'</p>';
 if(online)html+=btn('sample',showingSample?T('العودة للتحديثات','Back to live feeds'):T('استعراض العينة','Preview sample'),'','primary');
 show(T('المصادر وحالة التحديث','Source status'),html)
}
function matches(x){
 let q=$('search').value.trim().toLowerCase(),days=+$('range').value;
 return (!days||ts(x)>=Date.parse(day(new Date(now()).toISOString()))-(days-1)*86400000)&&(!q||[txt(x),...txSearch(x),x.source,types[x.kind][0],...(x.cc||[]).map(c=>countries[c]?.slice(1,3).join(' '))].join(' ').toLowerCase().includes(q))
}
function ring(rows){
 const counts=Object.keys(types).slice(0,5).map(k=>[k,rows.filter(r=>r.kind===k).length]).filter(x=>x[1]);
 let sum=0;
 return '<div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="#243240" stroke-width="11"/>'+counts.map(([k,n])=>{
 let pct=100*n/rows.length,o=sum;sum+=pct;
 return '<circle data-kind="'+k+'" cx="60" cy="60" r="52" fill="none" stroke="'+types[k][1]+'" stroke-width="11" pathLength="100" stroke-dasharray="'+Math.max(.1,pct-Math.min(1,pct*.12))+' 100" stroke-dashoffset="-'+o+'"><title>'+types[k][0]+' · '+n+'</title></circle>'
 }).join('')+'</svg><div class="total"><b>'+rows.length+'</b><small>'+T('خبر','Stories')+'</small></div></div><div class="numbers">'+counts.map(([k,n])=>'<button data-kind="'+k+'"><i class="dot" style="--c:'+types[k][1]+'"></i>'+types[k][0]+'<b>'+n+'</b></button>').join('')+'</div>'
}
function initUI(){
 words();const doc=document.documentElement;
 doc.lang=pref.lang;document.title='Nairox • '+pages.home[2];doc.dir=T('rtl','ltr');doc.dataset.theme=pref.theme;
 doc.style.setProperty('--ratio',pref.wide+'%');doc.style.setProperty('--height',pref.scale);
 doc.classList.toggle('still',!pref.motion);doc.classList.toggle('flip',pref.flip);doc.classList.toggle('swap',pref.swap);doc.classList.toggle('popped',pop);
 $('range').innerHTML=[['30',T('آخر 30 يومًا','30 days')],['7',T('آخر 7 أيام','7 days')],['1',T('اليوم','Today')],['0',T('كل التواريخ','All dates')]].map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('');
 $('range').ariaLabel=T('الفترة','Period');$('search').placeholder=T('ابحث عن خبر أو CVE','Search news or CVEs');
 $('arabic').textContent=T('أصل عربي','Arabic originals');
 $('barActions').innerHTML=txButton()+btn('sync',T('تحديث','Refresh'),'refresh')+btn('glossary',T('قاموس المصطلحات','Glossary'),'book')+btn('alerts',T('التنبيهات','Alerts'),'bell')+btn('settings',T('الإعدادات','Settings'),'gear');
 $('brief').innerHTML=icon('time')+T('موجز اليوم','Daily brief');
 $('footerSrc').innerHTML=icon('info')+T('المصادر وحالة التحديث','Source status');
 $('miniTitle').innerHTML=icon('shield')+T('أحدث الثغرات','Latest CVEs');
 $('seeAll').innerHTML=T('عرض الكل','View all')+icon('left');
 $('distTitle').innerHTML=icon('pie')+T('توزيع الأخبار','Topics');
 initTxBar();initMap()
}
function render(reset=false){
 items=[];
 const home=page==='home',cv=page==='cves',stats=page==='charts',watching=page==='watch';
 let news=data.news.filter(matches).filter(r=>!arabic||/[ء-ي]/.test(r.title));
 if(page==='leaks')news=news.filter(r=>r.kind==='breach');
 $('tabs').innerHTML=Object.keys(pages).map(k=>'<button data-page="'+k+'" class="'+(page===k?'on':'')+'">'+icon(pages[k][1])+pages[k][0]+'</button>').join('');
 $('heading').textContent=pages[page][2]||pages[page][0];
 $('layout').className=home?'':'full';$('layout').hidden=stats;$('extra').hidden=!stats;
 $('arabic').hidden=cv||page==='saved'||data.snapshot;$('arabic').classList.toggle('on',arabic);
 $('arabic').setAttribute('aria-pressed',arabic);
 const errors=data.status.filter(s=>s.error).length;
 $('status').textContent=data.busy?T('جارٍ التحديث','Updating'):data.snapshot?T('عينة · ','Sample · ')+date(data.stamp,true):(errors?T('تحديث جزئي · ','Partial · '):'')+stamp(data.stamp);
 $('status').style.setProperty('--lamp',data.snapshot||errors?'var(--amber)':'var(--green)');
 $('notice').hidden=!errors||data.busy;$('notice').textContent=T('بعض المصادر لم تتحدّث. اضغط على التاريخ للتفاصيل.','Some feeds were unavailable. Select the timestamp for details.');
 document.querySelector('[data-do=sync]').classList.toggle('spin',!!data.busy);
 ticker();
 if(stats){analytics(news);txRefresh();return}
 if(home&&replay)news=timeFilter(news);
 const countryRows=country?news.filter(x=>x.cc.includes(country)):news;
 const visible=filter==='all'?countryRows:countryRows.filter(x=>x.kind===filter);
 let list=cv?(mode==='kev'?data.kev:data.cves).filter(matches):page==='saved'?saved.filter(matches):watching?[...visible,...(arabic?[]:[...data.cves,...data.kev].filter(matches))].filter(watched):visible;
 if(cv&&filter==='high')list=list.filter(x=>x.score>=7);
 if(home){
  mapNews(news.filter(x=>filter==='all'||x.kind===filter));$('graph').innerHTML=ring(countryRows);
  $('mini').innerHTML=data.cves.filter(matches).slice(0,4).map(x=>'<button class="cv" data-open="'+(items.push(x)-1)+'">'+score(x)+'<span class="content" dir="ltr"><strong>'+esc(x.id)+'</strong><small>'+esc(x.product)+'</small></span>'+icon('left')+'</button>').join('')||'<div class="empty">'+T('لا توجد سجلات نشر مطابقة.','No matching CVEs.')+'</div>'
 }
 $('feedTitle').innerHTML=icon(pages[home?'news':page][1])+(cv?(mode==='kev'?T('إضافات CISA','CISA additions'):T('تاريخ النشر','Publication date')):home?T('آخر الأخبار','Latest news'):pages[page][0]);
 $('sort').innerHTML=icon('sort')+(reverse?T('الأقدم','Oldest'):T('الأحدث','Latest'));
 $('count').textContent=list.length;
 $('chips').hidden=page==='saved'||page==='leaks';
 $('chips').innerHTML=cv?chip(T('منشورة حديثًا','Published'),'all',mode==='all'&&filter!=='high','mode')+chip(T('خطورة 7 فأعلى','CVSS 7+'),'high',filter==='high','mode')+chip(T('مستغلة فعليًا · CISA','Exploited · CISA'),'kev',mode==='kev','mode'):watching?watchControls():(country?'<button class="on" data-do="uncountry">'+esc(cname(country))+' ×</button>':'')+chip(T('الكل','All'),'all',filter==='all')+Object.keys(types).slice(0,5).filter(k=>countryRows.some(x=>x.kind===k)||k===filter).map(k=>chip(types[k][0],k,k===filter)).join('');
 let sorted=[...list].sort((a,b)=>ts(b)-ts(a));if(reverse)sorted.reverse();
 $('list').innerHTML=sorted.map(row).join('')||(page==='saved'&&!saved.length?'<div class="empty">'+T('احفظ أي مادة من علامة الحفظ بجوار عنوانها.','Use the bookmark beside any item.')+'</div>':empty());
 txRefresh();if(reset)$('list').scrollTop=0
}
