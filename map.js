// Both projections use the same country outlines, timestamps and positions.
geography.push(['SG','سنغافورة','Singapore',103.8,1.35,[]]);
const countries=Object.fromEntries(geography.map(g=>[g[0],g])),cname=c=>countries[c]?.[T(1,2)]||c;
const outlines=geography.map(([code,,,,,rings])=>[code,{type:'MultiPolygon',coordinates:rings.filter(r=>r.length>=4).map(r=>{
 const loop=[...r];if(String(loop[0])!==String(loop.at(-1)))loop.push(loop[0]);
 if(Geo.geoArea({type:'Polygon',coordinates:[loop]})>2*Math.PI)loop.reverse();return [loop]
})}]);
const ctx=$('atlas').getContext('2d'),graticule=Geo.geoGraticule10(),PI=Math.PI;
let groups={},big=pop,z=1,dx=0,dy=0,lon=14,lat=22,globe=false,heat=false,replay=false,hour=24,playing=false,frame,drag,blocked=false,project;
const timeFilter=rows=>rows.filter(r=>r.date.includes('T')&&ts(r)>now()-86400000&&ts(r)<=now()-(24-hour)*3600000);
function initMap(){
 $('mapTitle').innerHTML=icon('globe')+T('خريطة الأخبار','News atlas');
 $('map').setAttribute('aria-label',T('الدول المذكورة في الأخبار','Countries in the news'));
 $('zoom').innerHTML='<button data-do="plus" aria-label="Zoom in">+</button><button data-do="minus" aria-label="Zoom out">−</button>'+btn('reset',T('إعادة الضبط','Reset'),'focus');
 $('world').classList.toggle('big',big);mapControls()
}
function mapControls(){
 $('layers').innerHTML='<div class="seg">'+chip('2D','flat',!globe,'do')+chip('3D','sphere',globe,'do')+'</div>'+chip(T('الكثافة','Heat'),'heat',heat,'do')+chip(T('٢٤ ساعة','24h'),'time',replay,'do')+btn('motion',pref.motion?T('وقف النبض','Pause motion'):T('تشغيل النبض','Resume motion'),pref.motion?'pause':'play')+(!pop?btn('split',T('فتح على شاشة تانية','Second screen'),'split'):'');
 $('full').innerHTML=icon(big&&!pop?'close':'expand');$('full').title=pop?T('ملء الشاشة','Fullscreen'):big?T('إغلاق','Close'):T('تكبير الخريطة','Expand map');$('full').ariaLabel=$('full').title;
 $('timeline').hidden=!replay;
 if(replay)$('timeline').innerHTML=btn('play',T('تشغيل شريط الوقت','Play timeline'),playing?'pause':'play')+'<bdi>−24h</bdi><input type="range" id="hours" min="0" max="24" value="'+hour+'" aria-label="Timeline"><bdi id="tick"></bdi>';
}
function mapNews(rows){
 groups={};
 for(let r of rows)for(let c of r.cc)if(countries[c])(groups[c]??=[]).push(r);
 const n=Object.keys(groups).length;
 $('mapStat').textContent=(replay?T('نافذة النشر · ','Publication · '):'')+T('الدول ','Countries ')+n+'  /  '+T('الأخبار المرتبطة ','Located stories ')+rows.filter(r=>r.cc.length).length;
 if(replay&&$('tick'))$('tick').textContent=stamp(now()-(24-hour)*3600000);
 $('legend').innerHTML=(heat?'<span class="density">'+T('أقل','Low')+'<b></b>'+T('أكثر','High')+'</span>':Object.keys(types).slice(0,5).filter(k=>k!=='other'||rows.some(r=>r.kind===k)).map(k=>'<button data-kind="'+k+'">'+category(k)+'</button>').join(''))+btn('mapinfo',T('شرح العلامات','About markers'),'info');
 drawMap()
}
function drawMap(){
 if(page!=='home'||!$('ocean').clientWidth)return;
 const W=1000,H=450,c=$('atlas'),d=big?2.1:1.55;
 if(c.width!==Math.round(W*d)){c.width=Math.round(W*d);c.height=Math.round(H*d)}
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,W,H);
 const center=[500,225],R=207*z;
 if(globe)project=Geo.geoOrthographic().scale(R).translate(center).rotate([-lon,-lat]).precision(.6);
 else{
  dx=Math.max(1000-1000*z,Math.min(0,dx));dy=Math.max(450-450*z,Math.min(0,dy));
  project=Geo.geoEquirectangular().scale(1000/(2*PI)*z).translate([500*z+dx,246*z+dy]).precision(.55)
 }
 const path=Geo.geoPath(project,ctx);
 function renderShape(g,fill,edge,lineWidth=.8){
  ctx.beginPath();path(g);if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=lineWidth;ctx.stroke()}
 }
 if(globe){
  ctx.shadowColor='#1eafff';ctx.shadowBlur=29;
  const ocean=ctx.createRadialGradient(437,160,0,500,225,R);ocean.addColorStop(0,'#0c2b42');ocean.addColorStop(.87,'#0a2037');ocean.addColorStop(1,'#19506d');
  renderShape({type:'Sphere'},ocean,'#75dfff',1.6);ctx.shadowBlur=0
 }
 renderShape(graticule,null,globe?'#18405b':'#122a3b',.65);
 for(let [cc,g] of outlines){
   renderShape(g,cc===country?'#217d7c':groups[cc]?'#195068':'#163148',cc===country?'#71e9cc':'#3a6078',.77)
 }
 if(globe){
  let shade=ctx.createRadialGradient(500-R*.42,225-R*.45,R*.24,500,225,R);
  shade.addColorStop(0,'#98ddff23');shade.addColorStop(.83,'#02112a36');shade.addColorStop(1,'#00091996');
  renderShape({type:'Sphere'},shade,'#7fdcff',1.5)
 }
 const all=Object.keys(groups).sort((a,b)=>groups[b].length-groups[a].length);
 const max=Math.max(1,...all.map(k=>groups[k].length));
 let labels=[],used=[],pins=[];
 let factor=Math.min(1.33,Math.max(.7,810/$('ocean').clientWidth));
 for(const code of all){
  const [,ar,en,lng,y]=countries[code],pos=[lng,y];
  if(globe&&Geo.geoDistance(pos,[lon,lat])>PI/2)continue;
  const [x0,y0]=project(pos);
  if(x0<-5||x0>1005||y0<0||y0>450)continue;
  const rows=groups[code],n=rows.length,ratio=n/max;
  let color=heat?(ratio>.65?'#ff6b49':ratio>.32?'#ffb338':'#36d6f2'):types[rows[0].kind][1];
  if(heat){
   let r=20+48*Math.sqrt(ratio),rad=ctx.createRadialGradient(x0,y0,0,x0,y0,r);
   rad.addColorStop(0,color+'dd');rad.addColorStop(.38,color+'78');rad.addColorStop(1,color+'00');
   ctx.fillStyle=rad;ctx.fillRect(x0-r,y0-r,r*2,r*2)
  }
  if(code!==country&&used.some(a=>Math.hypot(a[0]-x0,a[1]-y0)<14*factor))continue;
  used.push([x0,y0]);
  let name=cname(code);
  if(code==='US')name=T('أمريكا','USA');if(code==='GB')name=T('بريطانيا','UK');
  const labelY=y0<40*factor?32:-23,ty=y0+labelY*factor;
  const canLabel=(code===country||x0>40&&x0<959&&ty<436&&!all.some(other=>{if(other===code)return false;const g=countries[other];if(globe&&Geo.geoDistance([g[3],g[4]],[lon,lat])>PI/2)return false;const q=project([g[3],g[4]]);return Math.abs(q[0]-x0)<42*factor&&Math.abs(q[1]-ty)<17*factor})&&!labels.some(([x,y])=>Math.abs(x-x0)<108*factor&&Math.abs(y-ty)<48*factor));
  if(canLabel)labels.push([x0,ty]);
  const r=4.8+Math.min(3,Math.log2(n+1)),delay=-((code.charCodeAt(0)*31+code.charCodeAt(1))%22)/10;
  const label=canLabel?'<text y="'+labelY+'" text-anchor="middle">'+esc(name)+'</text>':'';
  pins.push('<g class="pin" tabindex="0" role="button" aria-label="'+esc(name+' '+n)+'" data-cc="'+code+'" transform="translate('+x0+','+y0+') scale('+factor+')" style="--mark:'+color+';--delay:'+delay+'s">'+
   '<circle r="33" fill="none" pointer-events="none"/><circle r="15" fill="transparent"/><circle class="shine" r="12"/><circle class="wave" r="9"/><circle class="wave echo" r="9"/><circle class="iris" r="'+(r+4)+'"/><circle class="core" r="'+r+'"/><circle r="2.8" fill="white"/>'+label+'</g>')
 }
 $('points').innerHTML=pins.reverse().join('');
}
function redraw(){cancelAnimationFrame(frame);frame=requestAnimationFrame(drawMap)}
function pointer(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform($('map').getScreenCTM().inverse())}
function zoom(f,x=500,y=225){
 let b=z;z=Math.min(globe?5:12,Math.max(1,z*f));dx=x-(x-dx)*z/b;dy=y-(y-dy)*z/b;redraw()
}
function expand(){
 if(pop)return fullscreen();
 big=!big;$('world').classList.toggle('big',big);document.body.style.overflow=big?'hidden':'';mapControls();redraw()
}
function selectCountry(c){
 if(!groups[c])return;
 country=country===c?'':c;$('tip').hidden=true;
 if(big&&!pop)expand();render(true);
 if(pop){
  const rows=groups[c]||[];
  show(cname(c),'<p>'+T('أخبار مرتبطة','Related stories')+' · '+rows.length+'</p>'+rows.map(row).join(''))
 }else if(innerWidth<981)$('feed').scrollIntoView({behavior:'smooth'})
}
function getPlace(e){
 let mark=e.target.closest('[data-cc]')?.dataset.cc;
 if(mark)return mark;
 let pos=pointer(e),ll=project.invert([pos.x,pos.y]);
 if(!ll||globe&&Math.hypot(pos.x-500,pos.y-225)>207*z)return;
 return outlines.find(([cc,g])=>groups[cc]&&Geo.geoContains(g,ll))?.[0]
}
$('map').onwheel=e=>{e.preventDefault();let p=pointer(e);zoom(e.deltaY<0?1.22:1/1.22,p.x,p.y)};
$('map').onpointerdown=e=>{blocked=false;drag={p:pointer(e),dx,dy,lon,lat};$('tip').hidden=true};
$('map').onpointermove=e=>{
 if(drag&&e.buttons){
  let p=pointer(e),x=p.x-drag.p.x,y=p.y-drag.p.y;
  if(Math.hypot(x,y)>4){blocked=true;$('map').setPointerCapture(e.pointerId);if(globe){
   lon=drag.lon-x*.31/z;lat=Math.max(-88,Math.min(88,drag.lat+y*.31/z))
  }else{dx=drag.dx+x;dy=drag.dy+y}redraw()}
  return
 }
 let code=getPlace(e),t=$('tip');if(!groups[code]){t.hidden=true;return}
 let r=$('ocean').getBoundingClientRect(),rows=groups[code];
 t.hidden=false;t.textContent=cname(code)+' · '+rows.length+' · '+date(rows[0].date);
 t.style.left=Math.max(0,Math.min(r.width-t.offsetWidth,e.clientX-r.left+10))+'px';t.style.top=Math.max(0,e.clientY-r.top-49)+'px'
};
$('map').onclick=e=>{if(!blocked)selectCountry(getPlace(e))};
window.addEventListener('pointerup',()=>{drag=null});
$('map').onpointercancel=()=>drag=null;
$('map').onpointerleave=()=>$('tip').hidden=true;
window.addEventListener('resize',redraw);
let timer;
function stopTime(){playing=false;clearInterval(timer)}
function mapAction(k){
 switch(k){
 case 'motion':pref.motion=!pref.motion;savePref();document.documentElement.classList.toggle('still',!pref.motion);break;
 case 'split':window.open(location.href.split('#')[0]+'#atlas','NairoxAtlas','popup,width=1240,height=780');return true;
 case 'expand':expand();return true;
 case 'plus':zoom(1.48);return true;
 case 'minus':zoom(1/1.48);return true;
 case 'reset':country='';z=1;dx=dy=0;lon=14;lat=22;break;
 case 'flat':case 'sphere':globe=k==='sphere';z=1;dx=dy=0;break;
 case 'heat':heat=!heat;break;
 case 'mapinfo':show(T('قراءة الخريطة','Reading the map'),'<p>'+T('كل نبضة تعني وجود تغطية مرتبطة بالدولة. النبض حركة بصرية مستمرة ولا يثبت وجود هجوم جارٍ. اللون لنوع أحدث خبر، والحجم لعدد الأخبار.','Pulses show news coverage, not ongoing attacks. Color indicates the most recent topic. Size follows story count.')+'</p><p>'+T('الإسناد حسب أسماء الدول الواردة في التغطية وقد يخطئ. الكثافة نسبية داخل النتائج. شريط الوقت يجمع الأخبار التي لها ساعة نشر معروفة فقط. اسحب لتدوير الكرة وكبّر لإظهار النقاط المتقاربة.','Country mentions are approximate. Heat shows relative coverage. Replay uses timed stories only. Drag the globe to rotate and zoom to separate nearby pins.')+'</p>');return true;
 case 'time':stopTime();replay=!replay;hour=24;country='';break;
 case 'play':
  if(playing)stopTime();else{
   if(hour===24)hour=0;
   playing=true;timer=setInterval(()=>{if($('modal').open)return;hour++;$('hours').value=hour;if(hour>=24){stopTime();mapControls()}render(true)},820)
  }break;
 default:return false
 }
 mapControls();render(true);return true
}
$('timeline').oninput=e=>{if(e.target.id==='hours'){stopTime();hour=+e.target.value;$('timeline').querySelector('button').innerHTML=icon('play');render(true)}};
