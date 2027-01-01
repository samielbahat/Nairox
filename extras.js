const brandList=['Vail Resorts','Princess Cruises','Blackboard','My Number','Orlando Health','NHG Health','Rogers','Yazio','Nestlé','Red Hat','Mistral AI','Microsoft','Google','Apple','OpenAI','NVIDIA','Linux','Meta','Apache','Zoho','Vodafone','KFC','Cisco','Coinbase','Facebook','GitHub','Adobe','Samsung','Sony','TikTok','Cloudflare','Fortinet','Android','Telegram','Discord','WordPress','MongoDB','VMware','SonicWall','PaperCut','PayPal','Amazon','Oracle','Shopify','Spotify','Netflix','LinkedIn','T-Mobile','AT&T','Okta','Nissan','Citrix','Zoom','Salesforce','Wyoming','Virginia'];
const aliases={'مايكروسوفت':'Microsoft','جوجل':'Google','غوغل':'Google','فودافون':'Vodafone','أبل':'Apple','ميتا':'Meta','آبل':'Apple','لينكس':'Linux','إنفيديا':'NVIDIA','ميسترال':'Mistral AI','نستله':'Nestlé','فيسبوك':'Facebook','Mistral':'Mistral AI'};
const org=x=>x.org||brandList.find(b=>txt(x).toLowerCase().includes(b.toLowerCase()))||Object.entries(aliases).find(([k])=>txt(x).includes(k))?.[1]||'';
function brand(x){
 let name=org(x),shape=logos[name.toLowerCase().replaceAll(' ','')];
 return '<span class="logo" title="'+esc(name)+'">'+(shape?'<svg viewBox="0 0 24 24" fill="currentColor"><path d="'+shape+'"/></svg>':esc(name.slice(0,2).toUpperCase()||'–'))+'</span>'
}
function impact(x){
 if(x.impact)return x.impact;
 const m=(x.title+' '+x.brief).match(/(?:\d[\d,.]*\s*(?:million|billion|thousand|مليون|ألف|مليار)?\s*(?:users?|customers?|people|persons?|individuals?|patients?|employees?|records?|accounts?|مستخدم|شخص|عميل|سجل|حساب))/i);
 return m?.[0]||''
}
function major(x){
 let m=impact(x).replaceAll(',','');
 return x.kind==='breach'&&parseFloat(m)*(/billion|مليار/i.test(m)?1e9:/million|مليون|\dM\b/i.test(m)?1e6:/thousand|ألف/i.test(m)?1000:1)>=1e6
}
function leakInfo(x,small){
 const name=org(x),unknown=T('غير مذكور','Not stated'),amount=impact(x);
 const confirmed=x.confirmed??/confirms? (?:a |the )?(?:data |security )?breach|disclos(?:ed|es) (?:a |the )?(?:data |security )?breach|أكّ?دت الشركة|أعلنت الشركة/.test((x.title+' '+x.brief).toLowerCase());
 const fields={email:[/email|بريد/,T('بريد إلكتروني','Email')],contact:[/phone|address|اتصال|الهاتف/,T('تفاصيل اتصال','Contact details')],payment:[/bank|card detail|مصرف|بطاق/,T('معلومات مالية','Financial details')],identity:[/national id|identity number|رقم الهوية/,T('هوية','Identity')],backup:[/backup|نسخ احتياط/,T('نسخ احتياطية','Backups')],health:[/medical record|patient data|سجلات طبية/,T('بيانات صحية','Health data')]};
 let field=Object.entries(fields).filter(([k,[re]])=>x.exposed!==undefined?x.exposed.split(',').includes(k):re.test((x.title+' '+x.brief).toLowerCase())).map(([,v])=>v[1]).join(' / ');
 const state=confirmed?T('تأكيد منسوب للجهة','Reported acknowledgment'):T('التأكيد غير واضح','Confirmation unclear');
 if(small)return '<div class="tags"><bdi>'+esc(name||unknown)+'</bdi><bdi>'+esc(amount||T('الحجم غير محدد','Size unknown'))+'</bdi><bdi>'+state+'</bdi></div>';
 const facts=[[T('الجهة','Organization'),name],[T('نطاق التأثر المذكور','Reported impact'),amount],[T('نوع البيانات','Data mentioned'),field],[T('تاريخ الحادث','Incident date'),x.incident||x.brief?.match(/(?:occurred|happened|took place|was breached|وقعت|وقع الاختراق)\s+(?:on |في )?((?:[A-Z][a-z]{2,9} \d{1,2}(?:, \d{4})?|\d{1,2} [ء-ي]+(?: \d{4})?|\d{4}-\d{2}-\d{2}))/)?.[1]],[T('تاريخ النشر','Publication date'),date(x.date,true)],[T('حالة التأكيد','Status'),state]];
 return '<div class="facts">'+facts.map(([k,v])=>'<div class="line"><small>'+k+'</small><bdi>'+esc(v||unknown)+'</bdi></div>').join('')+'</div><p class="meta">'+T('قراءة تقديرية للخبر. قد يكون العدد للسجلات أو الحسابات. راجع بيان الجهة من موقعها الرسمي وفعّل التحقق بخطوتين وتجنب روابط الرسائل غير المتوقعة.','Estimates from coverage. Counts may refer to records or accounts. Check the organization’s official notice, enable two-factor authentication and avoid unsolicited links.')+' <a href="https://consumer.ftc.gov/consumer-alerts/2025/04/protect-yourself-phishing-scams" target="_blank" rel="noopener noreferrer">FTC ↗</a></p>'
}
const glossary=[
 ['Ransomware|فدية','برمجيات الفدية','برمجيات قد تمنع الوصول للملفات وتطلب دفعًا. مثالها تعذّر فتح مستنداتك مع ظهور طلب فدية. حافظ على نسخ احتياطية منفصلة.','Malware that can block files and demand payment. Keep independent backups.'],
 ['Zero-Day|Zero Day|يوم الصفر','ثغرة يوم الصفر','مشكلة أمنية قد تُستغل قبل توفر إصلاح. تابع تنبيه الشركة بشأن التحديث أو إجراءات الحماية المؤقتة.','A flaw that can be exploited before a fix is available. Follow vendor advisories.'],
 ['Supply Chain Attack|Supply chain|سلسلة التوريد','هجوم سلسلة التوريد','قد تتأثر مؤسسة بسبب مشكلة لدى مزود تعتمد عليه. تابع إشعارات الموردين بشأن الإصدارات الموثوقة.','An incident at a supplier can affect customers. Check the supplier’s official notices.'],
 ['Data breach|تسريب بيانات|تسرّب بيانات|تسريبات','تسرّب البيانات','وصول أو كشف غير مصرح به للبيانات. مثل انكشاف البريد الإلكتروني. احذر من الرسائل التي تستغل الخبر.','Unauthorized access to or disclosure of data. Be alert to follow-up scams.'],
 ['Phishing|تصدٍّ|تصيّد|تصيد','التصيّد','رسالة تنتحل جهة معروفة، مثل إشعار توصيل زائف. افتح التطبيق الرسمي للتحقق.','A deceptive message such as a fake delivery alert. Verify in the official app.'],
 ['Social engineering|الهندسة الاجتماعية','الهندسة الاجتماعية','استغلال الثقة أو الاستعجال لإقناع شخص بتصرف غير آمن. تحقق من المتصل عبر قناة مستقلة.','Manipulation using trust or urgency. Independently verify the sender.'],
 ['Malware|برمجيات خبيثة','برمجيات خبيثة','برنامج ينفّذ سلوكًا ضارًا. استخدم متاجر موثوقة وحافظ على تحديثات الحماية.','Harmful software. Use trusted distribution channels and current protection.'],
 ['CVE|ثغرة|ثغرات','معرّف الثغرة','رقم موحّد يربط تقارير متعددة بنفس المشكلة. ارجع لتنبيه المنتج لتعرف الإصدارات المتأثرة.','A public identifier linking reports about one flaw. Check vendor notices for affected releases.'],
 ['CVSS|خطورة','درجة الخطورة','تقييم فني من صفر لعشرة. الدرجة المرتفعة وحدها لا تثبت وقوع حادث.','A technical severity score from 0 to 10. It does not prove an incident occurred.'],
 ['CISA KEV|KEV|CISA','الاستغلال المؤكد','قائمة وكالة CISA للثغرات التي رُصد استغلالها فعليًا. تاريخ الإضافة قد يختلف عن تاريخ النشر.','A CISA catalog of vulnerabilities known to be exploited. Addition and publication dates may differ.'],
 ['MFA|2FA|التحقق بخطوتين','المصادقة متعددة العوامل','تأكيد إضافي عند تسجيل الدخول، مثل تطبيق المصادقة. لا توافق على طلب لم تبدأه.','Additional verification when signing in. Decline prompts you did not request.'],
 ['Patch|تحديث أمني|تحديثات','التحديث الأمني','إصلاح يقدمه المطور. تحقق من رقم الإصدار عبر إعدادات التحديث الرسمية.','A vendor fix. Check version and update status in the official app.'],
 ['DDoS|حجب الخدمة','حجب الخدمة الموزّع','تدفّق كبير من الاتصالات قد يعطل خدمة. راجع صفحة حالة الخدمة قبل افتراض السبب.','Heavy distributed traffic can interrupt service. Check the provider status page.']
];
glossary.push(
 ['SQL Injection|SQLi','حقن SQL','خلل في التعامل مع مدخلات قاعدة البيانات قد يؤثر على سرية المعلومات أو سلامتها.','A database input handling flaw that can compromise information.'],
 ['Cross-Site Scripting|Cross Site Scripting|XSS','البرمجة عبر المواقع','خلل قد يسمح بتشغيل محتوى غير موثوق في صفحة ويب.','A flaw that can let untrusted content run in a web page.'],
 ['Authentication Bypass','تجاوز المصادقة','خلل قد يسمح بالدخول دون إتمام التحقق من الهوية.','Access without the required identity checks.'],
 ['Remote Code Execution|RCE','تنفيذ شيفرة عن بُعد','إمكانية تشغيل شيفرة على نظام بعيد دون تصريح.','Unauthorized code execution on a remote system.'],
 ['Privilege Escalation','رفع الصلاحيات','الحصول على صلاحيات أعلى من المسموح بها.','Gaining permissions beyond those granted.'],
 ['Denial of Service','حجب الخدمة','تعطّل الخدمة أو صعوبة وصول المستخدمين إليها.','An interruption of service availability.'],
 ['Server-Side Request Forgery|SSRF','تزوير الطلبات من جهة الخادم','خلل قد يجعل الخادم يرسل طلبًا غير مقصود.','A flaw that can cause unintended requests from a server.'],
 ['IDOR','خلل في صلاحيات الوصول','عدم التأكد من حق المستخدم في الاطلاع على سجل محدد أو تعديله.','Missing permission checks for individual records.'],
 ['CSRF','تزوير الطلبات عبر المواقع','إجراء غير مقصود قد يُنفّذ باسم مستخدم مسجّل الدخول.','An unintended action made on behalf of a signed-in user.'],
 ['JWT','رمز هوية بصيغة JSON','تنسيق لتبادل معلومات مثل هوية المستخدم ووقت انتهاء الصلاحية.','A format for claims such as identity and expiration.'],
 ['API','واجهة برمجة التطبيقات','طريقة محددة لتبادل البيانات بين البرامج.','A defined way for applications to communicate.'],
 ['VPN','شبكة خاصة افتراضية','اتصال محمي بين جهازك وخادم الشبكة الخاصة.','A protected connection to a private network.'],
 ['DNS','نظام أسماء النطاقات','يساعد على ربط أسماء المواقع بعناوين الشبكة.','A system mapping domain names to network addresses.'],
 ['SMTP','بروتوكول إرسال البريد','معيار لنقل رسائل البريد الإلكتروني.','A protocol for sending email.'],
 ['TLS','تأمين الاتصال','بروتوكول يحمي البيانات أثناء انتقالها.','A protocol protecting data in transit.']
);
const termName=i=>T(glossary[i][1],glossary[i][0].split('|')[0]);
const termRx=new RegExp('('+glossary.flatMap(x=>x[0].split('|')).sort((a,b)=>b.length-a.length).map(w=>/^[a-z0-9]/i.test(w)?'\\b'+w+'\\b':w).join('|')+')','gi');
function learnText(s){
 if(!pref.learn||!s)return esc(s);
 return s.split(termRx).map((word,i)=>i%2?'<button class="term" data-term="'+glossary.findIndex(g=>g[0].toLowerCase().split('|').includes(word.toLowerCase()))+'">'+esc(word)+'</button>':esc(word)).join('')
}
function glossaryPage(){
 show(T('قاموس الموجز','Reader glossary'),'<p class="meta">'+T('فعّل وضع التعلّم من الإعدادات لتظهر الكلمات القابلة للضغط داخل الخبر.','Learning mode marks recognized terms in article details.')+'</p>'+glossary.map((g,i)=>'<details><summary>'+termName(i)+' <bdi>'+T(g[0].split('|')[0],'')+'</bdi></summary><p>'+T(g[2],g[3])+'</p></details>').join(''))
}
const cwe={770:'تخصيص موارد بلا حدود كافية',94:'ضعف في التحكم في إنشاء الشيفرة',942:'سياسة مشاركة موارد واسعة',1385:'ضعف في التحقق من مصدر الاتصال',209:'معلومات حساسة في رسائل الخطأ',348:'الاعتماد على مصدر أقل موثوقية',306:'غياب التحقق من الهوية لوظيفة مهمة',754:'معالجة غير كافية للحالات الاستثنائية',79:'ضعف في معالجة محتوى صفحات الويب',798:'بيانات اعتماد مضمّنة في البرنامج',789:'تخصيص مفرط للذاكرة',532:'تسجيل بيانات حساسة في السجلات'};
function explain(x){
 if(!x.brief)return '';
 const id=x.brief.split('-')[1];
 if(x.brief.startsWith('CWE-')&&cwe[id])return T(cwe[id]+' · ','')+x.brief;
 return x.brief
}
function watched(x){
 const name=(txt(x)+' '+org(x)).toLowerCase();
 return pref.watch.some(w=>name.includes(w.toLowerCase()))||x.cc?.some(c=>pref.countries.includes(c))
}
function watchControls(){
 return btn('editWatch',T('تعديل الاهتمامات','Edit interests'),'gear','primary')+[...pref.watch,...pref.countries.map(cname)].map(w=>'<bdi class="pill">'+esc(w)+'</bdi>').join('')
}
function editWatch(){
 show(T('قائمة المتابعة','Watchlist'),'<p>'+T('أسماء شركات أو كلمات مفصولة بفاصلة','Comma-separated companies or keywords')+'</p><textarea maxlength="600" rows="3" dir="auto" id="keys">'+esc(pref.watch.join(', '))+'</textarea><p>'+T('اختار الدول اللي تهمك','Choose countries')+'</p><div class="checkgrid">'+Object.keys(countries).sort((a,b)=>cname(a).localeCompare(cname(b),pref.lang)).map(c=>'<label><input class="countryCheck" type="checkbox" value="'+c+'" '+(pref.countries.includes(c)?'checked':'')+'>'+esc(cname(c))+'</label>').join('')+'</div>'+btn('saveWatch',T('حفظ الاهتمامات','Save interests'),'','primary'))
}
const hot=x=>/urgent|critical|emergency|exploited in|breaking|عاجل|طوارئ|حرجة|خطيرة|استغلال فعلي/i.test((x.title||'')+' '+x.brief);
function matchRule(x){
 const r=pref.rules;
 return !!(r.includes('watch')&&watched(x)||r.includes('risk')&&x.score>=9||r.includes('hot')&&!isCV(x)&&hot(x)||r.includes('major')&&major(x)||r.includes('kev')&&x.kind==='kev')
}
function ticker(){
 let a=$('flash');a.hidden=!pref.ticker||pop;
 if(a.hidden)return;
 let pool=data.news.filter(hot).slice(0,7),headline=pool.length?T('أبرز الأخبار','Highlights'):T('آخر الأخبار','Latest');
 if(!pool.length)pool=data.news.slice(0,5);
 a.hidden=!pool.length;
 const line=pool.map(x=>'<button data-ticker="'+data.news.indexOf(x)+'"><i class="dot"></i><bdi>'+txField(x,'title')+'</bdi></button>').join('');
 a.innerHTML='<strong>'+headline+'</strong><div><div class="tape">'+line+line+'</div></div>'
}
function daily(){
 if(!data.snapshot)store('briefDay',new Date().toDateString());
 const recent=x=>ts(x)>=now()-86400000&&ts(x)<=now()&&x.date.includes('T');
 const news=data.news.filter(recent),cv=data.cves.filter(recent);
 const rank=x=>(hot(x)?3:0)+(watched(x)?2:0)+(major(x)?2:0);
 let top=[...news].sort((a,b)=>rank(b)-rank(a)||ts(b)-ts(a)).slice(0,5);
 const values=[[news.length,T('خبر','Stories')],[news.filter(hot).length,T('أولوية','Priority')],[news.filter(x=>x.kind==='breach').length,T('تسريبات','Breaches')],[cv.filter(x=>x.score>=7).length,T('درجة 7+','CVSS 7+')]];
 show(T('موجز آخر 24 ساعة','24-hour brief'),'<p class="meta">'+(data.snapshot?T('عينة · ','Sample · '):'')+stamp(now())+'</p><div class="kpi">'+values.map(([n,label])=>'<div><strong>'+n+'</strong>'+label+'</div>').join('')+'</div><p>'+T('أبرز ما فاتك','Top stories')+' · '+Math.max(1,Math.ceil(top.reduce((n,x)=>n+txt(x).split(' ').length,0)/180))+' '+T('دقيقة','min')+'</p>'+(top.map(row).join('')||T('لا توجد أخبار مؤقتة للفترة.','No timed stories in this period.'))+'<p class="meta">'+T('يعتمد الترتيب على اهتماماتك وكلمات الأولوية وحجم التسريب، ويشمل المواد ذات ساعة نشر معروفة فقط.','Ranked by interests, priority terms and breach size. Only items with a publication time are counted.')+'</p>')
}
function bars(values,color){
 const max=Math.max(1,...values.map(v=>v[1]));
 return values.map(([name,n])=>'<div class="brow"><bdi>'+esc(name)+'</bdi><div><i style="background:'+color+';width:'+100*n/max+'%"></i></div><b>'+n+'</b></div>').join('')
}
function analytics(rows){
 const a=Date.parse(day(new Date(now()).toISOString())),D=86400000;
 const timeline=Array.from({length:14},(_,i)=>{let t=a-(13-i)*D;return [date(t),rows.filter(x=>ts(x)>=t&&ts(x)<t+D).length]});
 const max=Math.max(1,...timeline.map(v=>v[1])),pts=timeline.map(([d,n],i)=>[16+i*32,118-100*n/max]);
 const prev=timeline.slice(0,7).reduce((s,v)=>s+v[1],0),cur=timeline.slice(7).reduce((s,v)=>s+v[1],0);
 let counts={},sectors={};
 for(const x of rows){
  for(const c of x.cc)counts[c]=(counts[c]||0)+1;
  let sector=[[T('صحة','Health'),/health|medical|clinic|hospital|صح[ية]|مستشف/i],[T('مال','Finance'),/financial|bank|crypto|مال[ية]|مصرف|بنك/i],[T('تعليم','Education'),/education|school|university|طلاب|تعليم|جامع[ةا]/i],[T('حكومة','Government'),/agency|state |gov|وزارة|حكوم/i],[T('تجارة','Retail'),/retail|commerce|shop|متجر|تسوق/i],[T('تقنية','Technology'),/software|microsoft|linux|tech|apple|google|android|windows|مايكروسوفت|جوجل|تقني/i],[T('طاقة','Energy'),/energy|oil |طاقة/i]].find(([k,re])=>re.test(txt(x)))?.[0]||T('غير محدد','Unclassified');
  sectors[sector]=(sectors[sector]||0)+1
 }
 const list=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,7);
 const scores=data.cves.filter(matches).map(x=>x.score);
 const chart=(label,content)=>'<section><div class="head"><h2>'+label+'</h2></div><div class="chartBody">'+content+'</div></section>';
 const svg='<svg dir="ltr" viewBox="0 0 450 156" width="100%"><path d="M16 118H432M16 68H432M16 18H432" stroke="var(--line)"/><polygon points="16,118 '+pts.join(' ')+' 432,118" fill="var(--green)" opacity=".09"/><polyline points="'+pts.join(' ')+'" fill="none" stroke="var(--green)" stroke-width="2.5"/>'+pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="var(--green)"><title>'+timeline[i].join(' · ')+'</title></circle><text text-anchor="middle" x="'+x+'" y="'+(y-9)+'" fill="#d9e6f5" font-size="10">'+timeline[i][1]+'</text><text x="'+x+'" y="140" text-anchor="middle" font-size="10" fill="#a3bcd2">'+new Date(a-(13-i)*D).getUTCDate()+'</text>').join('')+'</svg>';
 const change=prev?((cur-prev)*100/prev).toFixed(1)+'%':'—';
 const severity=[[T('حرجة','Critical'),scores.filter(s=>s>=9).length],[T('مرتفعة','High'),scores.filter(s=>s>=7&&s<9).length],[T('متوسطة','Medium'),scores.filter(s=>s>=4&&s<7).length],[T('منخفضة','Low'),scores.filter(s=>s!=null&&s<4).length],[T('دون تقييم','Unscored'),scores.filter(s=>s==null).length]];
 $('extra').innerHTML='<p class="meta">'+T('الأرقام للمواد المتاحة بعد الفلترة. المقارنة بين آخر 7 أيام والسبعة السابقة ضمن النتائج وقد تتأثر بنقص الأرشيف. القطاع تقديري.','Filtered coverage only. Last 7 days vs preceding 7 in this selection. Incomplete archives affect comparisons. Sectors are estimates.')+'</p><div class="charts">'+chart(T('النشر اليومي · 14 يومًا','Daily stories · 14 days'),'<div class="line"><b>'+cur+' / '+prev+'</b><bdi>'+change+'</bdi></div>'+svg)+chart(T('توزيع الأخبار','Story topics'),ring(rows))+chart(T('الدول الأكثر ذكرًا','Most mentioned countries'),bars(list(counts).map(([k,n])=>[cname(k),n]),'var(--cyan)')+btn('openHeat',T('عرض خريطة الكثافة','Open heatmap'),'globe','more'))+chart(T('القطاعات الواردة','Sectors in coverage'),bars(list(sectors),'var(--green)'))+chart('CVSS · '+scores.length,bars(severity,'var(--amber)'))+'</div>'
}
function check(key,label,active,type='check'){return '<label class="check"><input type="checkbox" data-'+type+'="'+key+'" '+(active?'checked':'')+'>'+label+'</label>'}
function settings(){
 let slide=(key,label,min,max,step)=>'<label class="line">'+label+'<input type="range" data-slide="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+pref[key]+'"></label>';
 show(T('تخصيص الواجهة','Customize'),'<button data-tx="settings" id="txSettings">'+T('لغة ترجمة الأخبار','News translation')+' · '+txLang(txPref.target)+'</button><div class="line">'+T('لغة الواجهة','Interface language')+' <div class="seg">'+chip('English','en',pref.lang==='en','lang')+chip('العربية','ar',pref.lang==='ar','lang')+'</div></div><div class="line">'+T('الألوان','Palette')+'<div class="seg">'+['mint','blue','purple'].map((k,i)=>chip(T(['نعناعي','أزرق','بنفسجي'][i],['Mint','Blue','Purple'][i]),k,pref.theme===k,'theme')).join('')+'</div></div>'+check('learn',T('وضع التعلّم للمصطلحات','Learning mode'),pref.learn)+check('morning',T('فتح الموجز اليومي مرة كل يوم','Open daily brief once a day'),pref.morning)+check('ticker',T('شريط الأخبار','Headline ticker'),pref.ticker)+check('motion',T('حركة النبض والشريط','Pulse and ticker motion'),pref.motion)+'<h3>'+T('تخطيط سطح المكتب','Desktop layout')+'</h3>'+check('flip',T('تبديل موقعي الخريطة والموجز','Swap map and news'),pref.flip)+check('swap',T('تبديل موقعي الرسم والثغرات','Swap chart and CVEs'),pref.swap)+slide('wide',T('عرض قسم الخريطة','Map column width'),54,67,1)+slide('scale',T('ارتفاع الخريطة','Map height'),.9,1.45,.05)+'<div class="rowTools">'+btn('screen',T('ملء الشاشة','Fullscreen'),'expand','primary')+btn('defaultLayout',T('ضبط التخطيط','Reset layout'),'','more')+'</div>'+(online?'<hr>'+btn('quit',T('إيقاف التطبيق المحلي','Stop local app'),'','danger'):''))
}
function alertSettings(){
 const labels={hot:T('الأخبار ذات الأولوية','Priority keywords'),major:T('تسريبات بمليون أو أكثر','Breaches · 1M+'),watch:T('اهتماماتي والدول المحددة','My watchlist'),risk:'CVSS ≥ 9.0',kev:T('إضافات CISA','CISA additions')};
 let current=[...data.news,...data.cves,...data.kev].filter(matchRule).sort((a,b)=>ts(b)-ts(a));
 show(T('مركز التنبيهات','Alerts'),'<p class="meta">'+T('التنبيه للمواد الجديدة بعد أول تحميل، أثناء فتح التطبيق. اختر ما يناسبك.','Alerts apply to new arrivals after initial load, while the app is open.')+'</p>'+Object.entries(labels).map(([k,v])=>check(k,v,pref.rules.includes(k),'rule')).join('')+btn('editWatch',T('تعديل قائمة المتابعة','Edit watchlist'),'watch','more')+'<hr>'+(online?btn('push',pref.push?T('إيقاف إشعارات الجهاز','Disable desktop notifications'):T('تفعيل إشعارات الجهاز','Enable desktop notifications'),'bell','primary')+'<details><summary>Discord · '+(data.discord?'ON':'OFF')+'</summary><p class="meta">'+T('اختياري. يرسل عناوين عامة وأسماء المصادر المطابقة فقط. الرابط في ذاكرة الجلسة ولا يُحفظ على القرص.','Optional. Sends matching public headlines and source names only. The webhook stays in session memory.')+'</p>'+(data.discord?'':'<input type="password" id="hook" dir="ltr" autocomplete="off" placeholder="Discord webhook URL">')+btn('discord',data.discord?T('فصل','Disconnect'):T('تفعيل الإرسال','Enable delivery'),'','primary')+'</details>':'<p class="meta">'+T('إشعارات النظام وDiscord متاحة في حزمة التشغيل.','Desktop and Discord delivery require the local app.')+'</p>')+'<h3>'+T('أحدث المطابقات','Latest matches')+' · '+current.length+'</h3>'+current.slice(0,10).map(row).join(''))
}
async function send(route,body={}){
 let r=await fetch('/'+route,{method:'POST',headers:{'X-Nairox':'1','Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!r.ok)throw Error('local request failed')
}
let seen=null;
function notifyFresh(){
 if(pop||data.snapshot||data.busy)return;
 let pool=[...data.news,...data.cves,...data.kev],fresh=seen?pool.filter(x=>!seen.has(x.key)&&matchRule(x)&&ts(x)>=Date.now()-86400000):[];
 if(!seen)seen=new Set();pool.forEach(x=>seen.add(x.key));
 if(!fresh.length)return;
 let title='Nairox · '+fresh.length+' '+T('تنبيهات جديدة','new alerts'),description=(fresh[0].title||fresh[0].id).slice(0,110);
 toast(title);if(pref.push&&window.Notification&&Notification.permission==='granted'){
  try{new Notification(title,{body:description,tag:'nairox-new'})}catch{toast(T('راجع إذن الإشعارات','Check notification settings'))}
 }
 if(data.discord)send('notify',{keys:fresh.slice(0,40).map(x=>x.key)}).catch(()=>toast(T('تعذّر إرسال إشعار Discord','Discord delivery unavailable')))
}
async function connect(force=false){
 clearTimeout(poll);if(!online||showingSample)return;
 try{
  if(force){await send('refresh');toast(T('فاصل التحديث اليدوي دقيقة واحدة','Manual refresh has a one-minute cooldown'))}
  let [revision,busy,discord]=await (await fetch('/pulse',{cache:'no-store'})).json();
  if(showingSample)return;
  if(!$('modal').open&&(data.revision!==revision||data.busy!==busy||data.discord!==discord||data===initial||disconnected)){
   const next=await (await fetch('/feed',{cache:'no-store'})).json();
   if(!showingSample&&!$('modal').open){
    data=next;disconnected=false;render();notifyFresh();
    if(!data.snapshot&&!data.busy&&!pop&&pref.morning&&page==='home'&&read('briefDay','')!==new Date().toDateString()){
     store('briefDay',new Date().toDateString());daily()
    }
   }
  }
 }catch{disconnected=true;$('status').textContent=T('الاتصال المحلي متوقف','Local service offline');$('status').style.setProperty('--lamp','var(--red)')}
 if(!showingSample)poll=setTimeout(()=>connect(),data.busy?2200:25000)
}
let disconnected=false;
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{toast(T('استخدم F11 لملء الشاشة','Use F11 for full screen'))}
}
function clearFilters(){
 stopTime();replay=false;hour=24;arabic=false;country='';filter='all';mode='all';reverse=false;$('search').value='';$('range').value=page==='saved'?'0':'30';mapControls()
}
function navigate(k){page=k;clearFilters();window.scrollTo(0,0)}
document.addEventListener('click',async e=>{
 let el=e.target.closest('button,[data-open],[data-kind],[data-term]');if(!el)return;
 let a=el.dataset;
 if(a.save!=null)return toggleSave(+a.save);
 if(a.open!=null)return detail(+a.open);
 if(a.ticker!=null)return detail(items.push(data.news[+a.ticker])-1);
 if(a.term!=null){
  let g=glossary[+a.term];if(!g)return;
  let old=$('definition');if(old)old.remove();
  el.closest('p,h3').insertAdjacentHTML('afterend','<div class="define" id="definition"><strong>'+termName(+a.term)+'</strong><p>'+T(g[2],g[3])+'</p></div>');return
 }
 if(a.lang||a.theme){if(a.lang)pref.lang=a.lang;if(a.theme)pref.theme=a.theme;savePref();let range=$('range').value;initUI();$('range').value=range;render();settings();return}
 if(a.page)navigate(a.page);
 if(a.mode){mode=a.mode==='kev'?'kev':'all';filter=a.mode==='high'?'high':'all'}
 if(a.kind){
  if(page==='charts')page='news';
  filter=a.kind===filter?'all':a.kind;if(big&&!pop)expand();if(innerWidth<981&&el.closest('#graph,#legend'))$('feed').scrollIntoView()
 }
 if(a.do&&mapAction(a.do))return;
 switch(a.do){
  case 'close':return $('modal').close();
  case 'about':return show('NAIROX · 2.2','<pre dir="ltr">'+esc(licenses)+'</pre>');
  case 'sources':return sources();
  case 'sample':$('modal').close();clearTimeout(poll);showingSample=!showingSample;clearFilters();if(!showingSample)return connect();data=initial;break;
  case 'sort':reverse=!reverse;break;
  case 'clear':clearFilters();break;
  case 'uncountry':country='';break;
  case 'arabic':arabic=!arabic;country='';filter='all';break;
  case 'sync':if(!online||showingSample)return sources();return connect(true);
  case 'settings':return settings();
  case 'glossary':return glossaryPage();
  case 'alerts':return alertSettings();
  case 'brief':return daily();
  case 'editWatch':return editWatch();
  case 'saveWatch':pref.watch=[...new Set($('keys').value.split(/[,،\n]+/).map(x=>x.trim()).filter(Boolean))].slice(0,50);pref.countries=$all('.countryCheck:checked').map(c=>c.value);savePref();$('modal').close();break;
  case 'openHeat':page='home';country='';filter='all';heat=true;mapControls();scrollTo(0,0);break;
  case 'push':
   const disabling=!!pref.push;if(pref.push)pref.push=false;
   else try{pref.push=!!window.Notification&&(await Notification.requestPermission())==='granted'}catch{pref.push=false}
   savePref();if(!pref.push&&!disabling)alert(T('الإشعارات غير متاحة. راجع إذن المتصفح وإعدادات ويندوز.','Notifications unavailable. Check browser and Windows permissions.'));
   alertSettings();return;
  case 'discord':
   try{let url=data.discord?'':$('hook').value.trim();if(!data.discord&&!url)throw Error();await send('channel',{url});data.discord=!!url;alertSettings()}
   catch{el.textContent=T('تحقق من الرابط ثم حاول مجددًا','Check the webhook URL and retry')}
   return;
  case 'screen':$('modal').close();return fullscreen();
  case 'defaultLayout':Object.assign(pref,{wide:62,swap:false,flip:false,scale:1});savePref();initUI();settings();break;
  case 'quit':if(confirm(T('إيقاف الخدمة على هذا الجهاز؟','Stop the local reader?'))){await send('quit');$('modal').close();clearTimeout(poll);$('status').textContent=T('متوقف','Stopped');toast(T('يمكنك إغلاق النافذة','You can now close the window'))}return;
 }
 render(true)
});
document.addEventListener('input',e=>{
 const x=e.target,a=x.dataset;
 if(a.slide){
  pref[a.slide]=+x.value;document.documentElement.style.setProperty(a.slide==='wide'?'--ratio':'--height',x.value+(a.slide==='wide'?'%':''));savePref();redraw()
 }
 if(a.check){
  pref[a.check]=x.checked;savePref();
  const val=$('range').value;initUI();$('range').value=val;render()
 }
 if(a.rule){
  pref.rules=$all('[data-rule]:checked').map(v=>v.dataset.rule);savePref();alertSettings()
 }
});
document.addEventListener('keydown',e=>{
 if($('modal').open)return;
 if(e.key==='Escape'&&big&&!pop)expand();
 if(e.key==='/'&&document.activeElement!==$('search')){e.preventDefault();$('search').focus()}
 if(e.key==='Enter'&&e.target.matches('article'))detail(+e.target.dataset.open);
 if(e.key==='Enter'&&e.target.matches('.pin'))selectCountry(e.target.dataset.cc)
});
$('search').oninput=()=>render(true);$('range').onchange=()=>render(true);
$('modal').onclick=e=>{if(e.target===$('modal'))$('modal').close()};
txBoot();
