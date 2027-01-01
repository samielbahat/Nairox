// Translation preferences belong to the reader, independently of the UI locale.
const samples=__bilingual.json__;
const txCache=new Map(),txErrors=new Map(),txVisible=new Set();
let txPref={target:'en',auto:false},txSaved=false,txStorage='',txWorking=false,txVersion=0,txTimer,txLimited=0;
const txLang=k=>k==='ar'?'العربية':'English';
const txButton=()=>'<button id="txButton" data-tx="settings" title="'+T('لغة الترجمة','Translation language')+'" aria-label="'+T('تغيير لغة الترجمة','Change translation language')+'"><b dir="ltr">A<span>ع</span></b><span>'+T('ترجمة','Translate')+'</span></button>';
function txSource(s){
 if(/[ء-ي]/.test(s))return 'ar';
 if(/[a-z]/i.test(s)&&!/^CWE-\d+$/.test(s))return 'en';
 return ''
}
function txField(x,field,learn=false){
 const s=x[field]||'',src=txSource(s),raw=learn?learnText(s):esc(s);
 if(!src||src===txPref.target)return raw;
 const sample=Object.hasOwn(samples,s);
 return '<span class="txField" data-field="'+field+'" data-src="'+src+'" data-raw="'+esc(s)+'"'+(learn?' data-learn="1"':'')+(sample?' data-sample="1"':'')+'>'+raw+'</span>'
}
function txTools(x){
 if(![x.title,x.brief].some(s=>s&&txSource(s)&&txSource(s)!==txPref.target))return '';
 return '<div id="txTools"><span role="status"></span><button data-tx="toggle"></button><button data-tx="retry" hidden>'+T('إعادة المحاولة','Retry')+'</button><button data-tx="settings" title="'+T('تغيير لغة الترجمة','Translation language')+'">'+txLang(txPref.target)+' ⚙</button></div>'
}
async function txApi(route,body){
 const opts=body?{method:'POST',headers:{'Content-Type':'application/json','X-Nairox':'1'},body:JSON.stringify(body)}:{};
 const res=await fetch('/'+route,{...opts,cache:'no-store',signal:AbortSignal.timeout(18000)});
 if(!res.ok)throw Error('Unavailable');
 return res.json()
}
function txSetup(){
 const choices=['en','ar'].map(k=>'<label><input type="radio" name="txLang" value="'+k+'" '+(k===txPref.target?'checked':'')+'><span lang="'+k+'">'+txLang(k)+'</span></label>').join('');
 show(T('ترجمة الأخبار','News translation'),'<div id="txPanel"><p>'+T('تحب تقرأ الأخبار بأي لغة؟','Which language do you read news in?')+'</p><div class="txOptions">'+choices+'</div>'+
 '<label class="txAuto"><input type="checkbox" id="txAuto" '+(txPref.auto||!txSaved?'checked':'')+'><span>'+T('ترجمة تلقائية · ','')+'Auto Translate</span></label>'+
 '<p class="meta">'+T('لغة الواجهة مستقلة. لو أوقفت الترجمة التلقائية تقدر تترجم كل خبر من ملخصه.','Interface language is independent. Turn this off to translate individual stories on demand.')+'</p>'+
 '<p class="txNotice">'+(!online||data.snapshot&&data!==initial?T('العينة فيها ترجمات جاهزة للتجربة.','This preview uses prepared translations.')+' ':'')+(online?T('عند الترجمة، تُرسل العناوين والمقتطفات العامة الظاهرة إلى MyMemory عبر الإنترنت. الترجمة قد تخطئ ولها حد استخدام. بنحفظ اختيارك والترجمات على الجهاز.','Translation sends visible public headlines and excerpts to MyMemory online. Results can contain errors and usage limits apply. Preferences and results are stored locally.'):T('افتح Nairox.exe لترجمة الأخبار الجديدة.','Open Nairox.exe for new stories.'))+'</p>'+
 '<div class="txActions"><button data-tx="save" class="primary">'+T('حفظ الاختيار','Save preference')+'</button>'+(online&&txSaved?'<button data-tx="clear">'+T('مسح الترجمات المحفوظة','Clear cached translations')+'</button>':'')+'</div><p class="meta" role="status" id="txMsg">'+esc(txStorage)+'</p></div>')
}
function txLocal(p){
 try{
  localStorage.setItem('nx-public-translation',JSON.stringify(p));
  return true
 }catch{return false}
}
async function txSave(button){
 button.disabled=true;
 const p={target:document.querySelector('[name=txLang]:checked').value,auto:$('txAuto').checked};
 let stored=false;
 if(online)try{stored=(await txApi('translation-settings',p)).saved}catch{}
 const local=txLocal(p);
 txStorage=stored?T('محفوظ على الجهاز','Saved on this device'):local?T('محفوظ في هذا المتصفح','Saved in this browser'):T('تعذّر الحفظ. هنطلب اختيارك عند الفتح القادم.','Session only. Choose again at next launch.');
 txPref=p;txSaved=true;txVersion++;txErrors.clear();txLimited=0;
 $('modal').close();$('inside').replaceChildren();initTxBar();render();toast(txStorage);
}
function initTxBar(){
 let b=$('txButton');if(!b)return;
 b.classList.toggle('txOn',txPref.auto);
 b.title=T('ترجمة الأخبار','Translate news')+' · '+txLang(txPref.target)+' · '+(txPref.auto?'Auto':'Manual')
}
const txKey=e=>txPref.target+'|'+e.dataset.raw;
function txResult(e){return e.dataset.sample?samples[e.dataset.raw]:txCache.get(txKey(e))}
function txEnabled(e){
 let tools=e.dataset.learn&&$('txTools');
 return tools?tools.dataset.mode==='translated'||(!tools.dataset.mode&&txPref.auto):txPref.auto
}
function txPaint(e){
 const out=txEnabled(e)&&txResult(e);
 if(!!out===e.classList.contains('translated'))return;
 const s=out||e.dataset.raw;
 e.classList.toggle('translated',!!out);
 if(e.dataset.learn)e.innerHTML=learnText(s);else e.textContent=s;
 e.lang=out?txPref.target:e.dataset.src;
 if(e.parentElement.tagName==='H3'&&e.closest('article'))e.closest('article').ariaLabel=s;
 if(out)e.title=T('ترجمة · افتح الملخص لعرض الأصل','Translation · Open the brief for the original');else e.removeAttribute('title')
}
function txStatus(){
 const tools=$('txTools');if(!tools||!$('modal').open)return;
 const fields=$all('#inside .txField'),active=fields.length&&txEnabled(fields[0]),done=fields.filter(txResult).length;
 const error=fields.map(e=>txErrors.get(txKey(e))).find(Boolean);
 const failed=error&&done<fields.length;
 tools.querySelector('span').textContent=!active?T('النص الأصلي','Original text'):failed?(error==='limit'?T('بلغت حد الترجمة','Translation limit reached'):T('تعذّرت ترجمة جزء أو كل النص','Some text could not be translated')):done===fields.length?(fields.every(e=>e.dataset.sample)?T('ترجمة العينة','Sample translation'):T('ترجمة آلية','Machine translation')):T('جارٍ الترجمة…','Translating…');
 tools.querySelector('[data-tx=retry]').hidden=!(failed&&done&&active);
 tools.querySelector('button').textContent=active&&(!failed||done)?T('إظهار النص الأصلي','Show original'):!active&&done?T('عرض الترجمة','Show translation'):failed?T('إعادة المحاولة','Retry'):T('ترجمة الخبر','Translate story')
}
function txRefresh(){
 txObserve.disconnect();txVisible.clear();
 $all('.txField').forEach(e=>{
  if(e.closest('dialog')&&!$('modal').open)return;
  txPaint(e);
  if(e.dataset.learn)txVisible.add(e);
  else if(txPref.auto)txObserve.observe(e)
 });
 txStatus();txSchedule()
}
const txObserve=new IntersectionObserver(entries=>{
 for(let entry of entries){
  let e=entry.target;
  if(entry.isIntersecting&&e.isConnected)txVisible.add(e);else txVisible.delete(e)
 }
 txSchedule()
});
function txSchedule(){
 clearTimeout(txTimer);txTimer=setTimeout(txNext,90)
}
async function txNext(){
 if(txWorking||document.hidden||!online||$('txPanel')&&$('modal').open)return;
 const dialog=$('modal').open;
 const e=[...txVisible].filter(e=>e.isConnected&&!!e.closest('dialog')===dialog&&txEnabled(e)&&!txResult(e)&&!txErrors.has(txKey(e))).sort((a,b)=>Number(!!a.closest('#flash'))-Number(!!b.closest('#flash')))[0];
 if(!e)return;
 txWorking=true;
 const key=txKey(e),version=txVersion,body={text:e.dataset.raw,src:e.dataset.src,target:txPref.target,field:e.dataset.field};
 let result;
 try{result=await txApi('translate',body)}catch{result={error:'failed'}}
 if(version===txVersion){
  if(result.text){
   txCache.set(key,result.text);
   if(result.persistent===false&&!txLimited){txLimited=1;toast(T('حفظ الترجمة متاح للجلسة فقط','Translations saved for this session only'))}
   for(const field of $all('.txField'))if(txKey(field)===key)txPaint(field)
  }else{
   txErrors.set(key,result.error||'failed');
   setTimeout(()=>{if(txVersion===version){txErrors.delete(key);txSchedule()}},result.error==='limit'?905000:180000);
   if(result.error==='failed'&&!txLimited){txLimited=1;toast(T('تعذّرت الترجمة. جرّب تاني من ملخص الخبر.','Translation failed. Retry from the brief.'))}
   if(result.error==='limit'&&txLimited!==2){txLimited=2;toast(T('انتهت حصة الترجمة مؤقتًا. هنُظهر النص الأصلي.','Translation quota reached. Showing original text.'))}
  }
  txStatus()
 }
 txWorking=false;txSchedule()
}
document.addEventListener('click',async event=>{
 let button=event.target.closest('[data-tx]');if(!button)return;
 event.stopImmediatePropagation();
 switch(button.dataset.tx){
  case 'settings':return txSetup();
  case 'save':return txSave(button);
  case 'clear':{
   button.disabled=true;txVersion++;
   let cleared=false;
   try{cleared=(await txApi('clear-translations',{})).cleared}catch{}
   txCache.clear();txErrors.clear();
   if($('txMsg'))$('txMsg').textContent=cleared?T('تم مسح الترجمات. الترجمة التلقائية ستترجم الأخبار الظاهرة مجددًا.','Cache cleared. Auto Translate will translate visible items again.'):T('تعذّر مسح كل الترجمات','Could not clear all translations');
   button.disabled=false;return
  }
  case 'retry':
  case 'toggle':{
   const fields=$all('#inside .txField');
   const original=button.dataset.tx!=='retry'&&txEnabled(fields[0])&&(fields.some(txResult)||!fields.some(e=>txErrors.has(txKey(e))));
   $('txTools').dataset.mode=original?'original':'translated';
   if(!original)fields.forEach(e=>txErrors.delete(txKey(e)));
   $('definition')?.remove();txRefresh();return
  }
 }
},true);
$('modal').addEventListener('close',()=>{txRefresh();if(online&&data===initial&&!showingSample)connect()});
document.addEventListener('visibilitychange',txSchedule);
async function txBoot(){
 let p=null;
 if(online)try{p=await txApi('translation-settings')}catch{}
 if(p)txStorage=T('محفوظ على الجهاز','Saved on this device');
 else {p=read('translation',null);if(p)txStorage=T('محفوظ في هذا المتصفح','Saved in this browser')}
 if(p&&['ar','en'].includes(p.target)&&typeof p.auto==='boolean'){txPref=p;txSaved=true}
 else if(!online){txPref={target:'en',auto:true};txSaved=true}
 initUI();render();
 if(!txSaved&&!pop)txSetup()
 else if(online)connect()
}
function txSearch(x){
 return txPref.auto?[x.title,x.brief].filter(s=>s&&txSource(s)!==txPref.target).map(s=>samples[s]||txCache.get(txPref.target+'|'+s)||''):[]
}
