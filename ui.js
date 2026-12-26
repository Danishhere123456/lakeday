// Shared pieces: buttons, small charts, painting, dialogs, toasts, drag, sound.
const V={d:today(),skyOpen:false,cal:innerWidth<700?'day':'week',calD:today(),place:null,month:0,jm:0,step:0,rs:{},q:'',nq:'',tag:'',breath:3,yr:90,yp:15,ym:30,welcome:false,ready:false,course:null,range:90,open:new Set,tf:'',chat:[],busy:false,rit:0,ask:0};
const NAV=[['Plan'],['home','home','Today'],['calendar','cal','Calendar'],['todo','list','Tasks'],['school','cap','School'],['focus','target','Focus'],['Me'],['habits','rows','Habits'],['journal','pen','Journal'],['library','book','Library'],['notes','note','Notes'],['vision','star','Vision board'],['Look back'],['insights','chart','Insights'],['money','coin','Money'],['reset','loop','Weekly reset'],['trophies','cup','Trophies'],[''],['setup','gear','Setup']];
const PAGES=NAV.filter(n=>n.length>1);
const view=()=>{const h=location.hash.slice(1);return PAGES.some(n=>n[0]===h)?h:'home'};
const btn=(a,t,c='btn',x='')=>`<button type="button" class="${c}" data-do="${a}" ${x}>${t}</button>`;
const ib=(a,i,l,x='',c='ib')=>`<button type="button" class="${c}" data-do="${a}" aria-label="${esc(l)}" title="${esc(l)}" ${x}>${ic(i)}</button>`;
const bar=(p,c)=>`<div class="bar"><i style="width:${Math.max(0,Math.min(100,p||0))}%${c?';background:'+c:''}"></i></div>`;
const head=(t,s='',r='')=>`<div class="row sp nw head"><div><h2>${t}</h2>${s?`<p class="mute">${s}</p>`:''}</div><div class="row nw">${r}</div></div>`;
const title=(t,s,r='')=>['title','c plain',`<div class="row sp"><div class="g1"><h1>${t}</h1><p class="mute">${s}</p></div><div class="row">${r}</div></div>`];
const empty=(t,b='')=>`<div class="empty"><p>${t}</p>${b?`<div class="row" style="margin-top:10px">${b}</div>`:''}</div>`;
const chips=(a,l,on)=>l.map(([k,n])=>`<button type="button" class="chip" data-do="${a}" data-a="${esc(k)}" aria-pressed="${k===on}">${n}</button>`).join('');
const dot=c=>`<i class="dot" style="background:${c}"></i>`;
const pl=(n,w)=>n+' '+w+(n===1?'':'s');

/* ---------- small charts: one series each, values on hover ---------- */
const cols=(l,fmt=x=>x,c='var(--lake)',h=150)=>{const m=Math.max(1e-9,...l.map(x=>x.v||0));return`<div class="cols" style="--h:${h}px" role="img" aria-label="${esc(l.map(x=>x.l+' '+fmt(x.v||0)).join(', '))}">${l.map(x=>`<div data-tip="${esc((x.t||x.l)+': '+fmt(x.v||0))}"><i style="height:${((x.v||0)/m*100).toFixed(1)}%;background:${x.c||c}"></i><span>${x.l}</span></div>`).join('')}</div>`};
function line(pts,{min=0,max,fmt=x=>x,h=150,c='var(--lake)',marks=[]}={}){// pts: [{v|null, t}]
  const W=600,n=pts.length,top=max??Math.max(1,...pts.map(p=>p.v||0)),X=i=>n<2?W/2:8+i*(W-16)/(n-1),Y=v=>h-8-(Math.max(min,Math.min(top,v))-min)/(top-min)*(h-20);let d='',pen=false;
  pts.forEach((p,i)=>{if(p.v==null){pen=false;return}d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(p.v).toFixed(1);pen=true});
  const lone=pts.map((p,i)=>p.v!=null&&pts[i-1]?.v==null&&pts[i+1]?.v==null?`<circle cx="${X(i)}" cy="${Y(p.v)}" r="3" fill="${c}"/>`:'').join('');
  return`<div class="line"><svg viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" style="height:${h}px" role="img" aria-label="Trend line">${marks.map(m=>`<path d="M0 ${Y(m)}H${W}" stroke="var(--line)" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')}<path d="${d}" fill="none" stroke="${c}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${lone}</svg><div class="hits">${pts.map(p=>`<i ${p.v==null?'':`data-tip="${esc(p.t+': '+fmt(p.v))}" style="--y:${(Y(p.v)/h*100).toFixed(1)}%"`}></i>`).join('')}</div></div>`}
let tipE=null;document.addEventListener('pointermove',e=>{const t=e.target.closest?.('[data-tip]');const b=$('#tip');if(!t){if(tipE){b.hidden=true;tipE=null}return}if(t!==tipE){tipE=t;b.textContent=t.dataset.tip;b.hidden=false}const w=b.offsetWidth;b.style.left=Math.max(6,Math.min(innerWidth-w-6,e.clientX-w/2))+'px';b.style.top=Math.max(6,e.clientY-44)+'px'},{passive:true});

/* ---------- painting: only the cards that changed ---------- */
const X={};let cur='',cache={},pT=0,held=false,dlgLive=null;const paintSoon=()=>{if(!pT)pT=requestAnimationFrame(()=>{pT=0;paint()})};
function theme(){const l=set('look'),r=document.documentElement,dk=r.dataset.theme==='dark'||(r.dataset.theme!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches),k=l==='auto'?(dk?'midnight':'open'):l;if(r.dataset.look!==k)r.dataset.look=k;
  const a=set('accent');if(a){const n=parseInt(a.slice(1),16),lum=(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255));r.style.setProperty('--ac',a);r.style.setProperty('--acink',lum>150?'#14202a':'#fff')}else{r.style.removeProperty('--ac');r.style.removeProperty('--acink')}
  const b=set('bg'),u=b?(b.startsWith('data:')?b:photoUrl(b)):'';document.body.style.backgroundImage=u?`url("${u}")`:'';r.toggleAttribute('data-photo',!!u);document.body.style.zoom=set('zoom')||1}
const typing=el=>el&&/INPUT|TEXTAREA|SELECT/.test(el.tagName)&&!/checkbox|radio|button|submit|range/.test(el.type);
let paint=function(){
  theme();const v=view(),main=$('#main'),cards=(V.ready||habits().length||S.set.main?X[v]():[['wait','c',`<h1>Opening your planner</h1><p class="mute" style="margin-top:8px">${'One moment.'}</p>`]]).filter(Boolean);
  if(v!==cur||cards.map(c=>c[0]).join()!==[...main.children].map(e=>e.dataset.card).join()){const L=$('#lake'),same=v===cur;cur=v;cache={};main.innerHTML=cards.map(([i,c,h])=>`<section class="${c}" data-card="${i}">${h}</section>`).join('');cards.forEach(c=>cache[c[0]]=c[1]+c[2]);if(L&&$('#lake',main))$('#lake',main).replaceWith(L);if(!same){main.classList.remove('in');void main.offsetWidth;main.classList.add('in')}nav();scrollNow()}
  else for(const [i,c,h] of cards){if(cache[i]===c+h)continue;const el=$(`[data-card="${i}"]`,main),a=document.activeElement;
    if(el.contains(a)&&typing(a)&&!a.dataset.sent){held=true;continue}
    if(i==='breath'&&bT)continue;const f=el.contains(a)?[a.dataset.do,a.dataset.a]:0,aid=el.contains(a)&&a.id,sc=$$('[data-keep]',el).map(e=>[e.scrollTop,e.scrollLeft]);cache[i]=c+h;const lake=$('#lake',el);el.className=c;el.innerHTML=h;if(lake)$('#lake',el).replaceWith(lake);
    $$('[data-keep]',el).forEach((e,k)=>{if(sc[k])[e.scrollTop,e.scrollLeft]=sc[k]});
    if(aid)$('#'+CSS.escape(aid))?.focus({preventScroll:true});else if(f&&f[0])$$(`[data-do="${f[0]}"]`,el).find(e=>e.dataset.a===f[1])?.focus({preventScroll:true})}
  if($('#lake'))lakeDraw();demoBar();if(dlgLive&&dlg.open&&!(dlg.contains(document.activeElement)&&typing(document.activeElement)))dlgLive()};
const scrollNow=()=>$$('[data-now]').forEach(e=>e.scrollTop=+e.dataset.now);
let lake=null;function lakeDraw(){const L=$('#lake');if(!lake||lake.host!==L)lake=makeLake(L,{tap:(id,e)=>A.tap(null,id,e)});const hs=habits().filter(h=>due(h,V.d)),n=hs.filter(h=>hdone(h,V.d)).length;
  lake.set({...skyState(),level:stats().level,all:hs.length>0&&n===hs.length,boats:hs.map(h=>({id:h.id,name:h.name,color:h.color,p:hdone(h,V.d)?1:Math.min(.99,Math.max(0,hv(h,V.d)/goalOf(h)))}))})}
function nav(){const v=cur;$('#nav .l').innerHTML='<b>Lakeday</b>'+btn('find',ic('search')+'<span>Search</span>','find','title="Search everything"')+NAV.map(n=>n.length<2?`<p>${n[0]}</p>`:`<a href="#${n[0]}" class="${n[0]===v?'on':''}" title="${n[2]}" ${n[0]===v?'aria-current="page"':''}>${ic(n[1])}<span>${n[2]}</span></a>`).join('');
  $('#tabs').innerHTML=[['home','home','Today'],['calendar','cal','Calendar']].map(t=>`<button data-do="go" data-a="${t[0]}" class="${v===t[0]?'on':''}">${ic(t[1])}${t[2]}</button>`).join('')+`<button class="add" data-do="quick">${ic('plus')}Add</button><button data-do="go" data-a="school" class="${v==='school'?'on':''}">${ic('cap')}School</button><button data-do="more" class="${['home','calendar','school'].includes(v)?'':'on'}">${ic('more')}More</button>`}
function demoBar(){let b=$('#demo');if(demo&&!b){b=document.createElement('div');b.id='demo';b.className='toast';b.innerHTML='<span>Sample data. Nothing is saved.</span><button data-do="demo">Back to mine</button>';$('#foot').prepend(b)}else if(!demo&&b)b.remove()}
let tT=0;function toast(t,b,fn,ms=7000){$('#toast')?.remove();const e=document.createElement('div');e.id='toast';e.className='toast';e.setAttribute('role','status');e.append(Object.assign(document.createElement('span'),{textContent:t}));if(b){const k=document.createElement('button');k.textContent=b;k.onclick=()=>{e.remove();fn()};e.append(k)}$('#foot').append(e);clearTimeout(tT);tT=setTimeout(()=>e.remove(),ms)}

/* ---------- dialogs ---------- */
const dlg=$('#dlg');let onSave=null,onDel=null;
function open_(h,save,cls=''){dlgLive=null;dlg.className=cls;dlg.innerHTML=`<form method="dialog">${h}</form>`;onSave=save;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;dlg.querySelector('[autofocus]')?.focus()}
// A dialog whose content follows the data while it is open.
function live_(fn,cls=''){open_('',null,cls);dlgLive=()=>{const f=$('form',dlg),h=fn();if(f.dataset.h!==h){const s=dlg.scrollTop;f.innerHTML=h;f.dataset.h=h;dlg.scrollTop=s}};dlgLive()}
const F=(n,l,v='',x='type="text"')=>`<label>${l}<input name="${n}" value="${esc(v)}" ${x}></label>`;
const Sel=(n,l,v,o)=>`<label>${l}<select name="${n}">${o.map(q=>{const[a,b]=Array.isArray(q)?q:[q,q];return`<option value="${esc(a)}" ${String(a)===String(v??'')?'selected':''}>${esc(b)}</option>`}).join('')}</select></label>`;
const Col=v=>`<fieldset><legend>Color</legend><div class="row" style="gap:8px">${COL.map((c,i)=>`<label class="sw" title="Color ${i+1}" style="background:${c}"><input type="radio" name="color" value="${c}" aria-label="Color ${i+1}" ${c===v?'checked':''}></label>`).join('')}</div></fieldset>`;
const Days=(p,on,show=true,l='')=>`<fieldset data-days="${p}" ${show?'':'hidden'}>${l?`<legend>${l}</legend>`:''}<div class="days">${DN.map((n,i)=>`<label><input type="checkbox" name="${p}${i}" ${on?.includes(i)?'checked':''}><span>${n}</span></label>`).join('')}</div></fieldset>`;
const daysOf=(f,p)=>[0,1,2,3,4,5,6].filter(i=>f[p+i]);
const Foot=(d,s='Save')=>`<div class="row sp foot"><span>${d?btn('dele',d,'btn q'):''}</span><span class="row">${btn('close','Cancel','btn q')}<button class="btn" value="ok">${s}</button></span></div>`;
const Courses=v=>{const l=vals('course').filter(c=>!c.old||c.id===v);return l.length?Sel('course','Course',v||'',[['','None'],...l.map(c=>[c.id,c.code||c.name])]):''};
const D={};

/* ---------- photos ---------- */
async function photo(file,max){try{const b=await createImageBitmap(file),s=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*s;c.height=b.height*s;c.getContext('2d').drawImage(b,0,0,c.width,c.height);
  if(idb&&!demo){const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.82));return{id:await savePhoto(blob)}}
  return{data:c.toDataURL('image/jpeg',.7)}}catch(e){toast('That photo could not be added. Try a JPEG or PNG.');return null}}
const purl=p=>p?.img?photoUrl(p.img):p?.data||'';

/* ---------- sound, made in the browser ---------- */
let AC=null,amb=null;const audio=()=>{try{AC=AC||new (window.AudioContext||webkitAudioContext)();AC.resume()}catch(e){}return AC};
function chime(notes=[659,880],g=.09){if(!set('sound')||!audio())return;notes.forEach((f,i)=>{const o=AC.createOscillator(),v=AC.createGain(),t=AC.currentTime+i*.13;o.type='sine';o.frequency.value=f;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.015);v.gain.exponentialRampToValueAtTime(.0001,t+.9);o.connect(v).connect(AC.destination);o.start(t);o.stop(t+1)})}
const AMB=[['off','Silence'],['live','Like outside'],['waves','Waves'],['rain','Rain'],['brown','Deep hum'],['fire','Campfire'],['crickets','Summer night']];
function ambient(k){if(k==='live'){const w=skyState().wx;k=w.k==='rain'||w.k==='storm'?'rain':seasonNow()==='summer'&&sunAt(new Date()).alt<0?'crickets':w.k==='snow'||w.w<4?'brown':'waves'}if(amb){const a=amb;amb=null;try{a.out.gain.linearRampToValueAtTime(0,AC.currentTime+.6);setTimeout(()=>a.stop.forEach(n=>{try{n.stop()}catch(e){}}),800);clearInterval(a.iv)}catch(e){}}if(!k||k==='off'||!audio())return;
  const out=AC.createGain();out.gain.value=0;out.gain.linearRampToValueAtTime(.5,AC.currentTime+1.500);out.connect(AC.destination);const stop=[],n=AC.sampleRate*6,buf=AC.createBuffer(2,n,AC.sampleRate);
  for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);let b=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;if(k==='rain')d[i]=w*.35;else{b=(b+.02*w)/1.02;d[i]=b*3.200}}}
  const s=AC.createBufferSource();s.buffer=buf;s.loop=true;const f=AC.createBiquadFilter(),g=AC.createGain();f.type='lowpass';f.frequency.value={waves:650,rain:5200,brown:260,fire:420,crickets:300}[k];g.gain.value={waves:.5,rain:.32,brown:.95,fire:.55,crickets:.22}[k];s.connect(f).connect(g).connect(out);s.start();stop.push(s);let iv=0;
  if(k==='waves'){const l=AC.createOscillator(),a=AC.createGain();l.frequency.value=.11;a.gain.value=.34;l.connect(a).connect(g.gain);l.start();stop.push(l);const l2=AC.createOscillator(),a2=AC.createGain();l2.frequency.value=.11;a2.gain.value=320;l2.connect(a2).connect(f.frequency);l2.start();stop.push(l2)}
  if(k==='fire')iv=setInterval(()=>{if(Math.random()<.55){const o=AC.createBufferSource(),b2=AC.createBuffer(1,900,AC.sampleRate),d=b2.getChannelData(0);for(let i=0;i<900;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/110);o.buffer=b2;const v=AC.createGain();v.gain.value=.1+Math.random()*.35;o.connect(v).connect(out);o.start()}},130);
  if(k==='crickets')iv=setInterval(()=>{const t=AC.currentTime;for(let i=0;i<4;i++){const o=AC.createOscillator(),v=AC.createGain();o.frequency.value=4300+Math.random()*120;v.gain.setValueAtTime(0,t+i*.055);v.gain.linearRampToValueAtTime(.018,t+i*.055+.01);v.gain.linearRampToValueAtTime(0,t+i*.055+.04);o.connect(v).connect(out);o.start(t+i*.055);o.stop(t+i*.055+.05)}},900);
  amb={out,stop,iv}}

/* ---------- drag: mouse, or press and hold on touch ---------- */
let dg=null,noClick=0;
document.addEventListener('pointerdown',e=>{const s=e.target.closest?.('[data-size]'),x=s||e.target.closest?.('[data-drag]');if(!x||e.button)return;dg={x,size:!!s,x0:e.clientX,y0:e.clientY,id:e.pointerId,on:false,touch:e.pointerType!=='mouse'};if(dg.touch&&!s)dg.t=setTimeout(()=>dg&&lift(e.clientX,e.clientY),320);if(s){e.preventDefault();lift(e.clientX,e.clientY)}});
function lift(x,y){dg.on=true;navigator.vibrate?.(12);if(dg.size){dg.b=dg.x.closest('.we');dg.h0=dg.b.offsetHeight;return}const r=dg.x.getBoundingClientRect(),g=dg.g=dg.x.cloneNode(true);g.className+=' ghost';g.style.cssText+=`;position:fixed;left:0;top:0;width:${Math.min(220,r.width)}px;height:auto;max-height:80px;z-index:99;pointer-events:none`;(dlg.open?dlg:document.body).append(g);dg.x.classList.add('lifted');move(x,y)}
function move(x,y){if(dg.size){const c=dg.b.closest('.col'),hr=c.getBoundingClientRect().height/c.dataset.hrs,sc=dg.b.getBoundingClientRect().height/dg.b.offsetHeight||1;dg.m=Math.max(15,Math.round(((dg.h0*sc+y-dg.y0)/hr*60)/15)*15);dg.b.style.height=dg.m/60*(c.offsetHeight/c.dataset.hrs)-2+'px';return}
  dg.g.style.transform=`translate(${x-40}px,${y-22}px)`;const c=document.elementFromPoint(x,y)?.closest('.col,[data-drop]');$$('.over-me').forEach(n=>n!==c&&n.classList.remove('over-me'));c?.classList.add('over-me')}
document.addEventListener('pointermove',e=>{if(!dg||e.pointerId!==dg.id)return;if(!dg.on){const d=Math.hypot(e.clientX-dg.x0,e.clientY-dg.y0);if(dg.touch){if(d>9){clearTimeout(dg.t);dg=null}return}if(d>6)lift(e.clientX,e.clientY);return}move(e.clientX,e.clientY)});
const endDrag=e=>{if(!dg)return;clearTimeout(dg.t);const g=dg;dg=null;if(!g.on)return;noClick=Date.now();$$('.over-me').forEach(n=>n.classList.remove('over-me'));g.x.classList.remove('lifted');g.g?.remove();if(e.type==='pointercancel')return paint();
  if(g.size){if(g.m)resizeTo(g.x.dataset.size,g.m);return}const t=document.elementFromPoint(e.clientX,e.clientY),c=t?.closest('.col');if(c)drop(g.x.dataset.drag,c,e.clientY);else{const z=t?.closest('[data-drop]');if(z)dropOn(g.x.dataset.drag,z.dataset.drop)}};
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);
document.addEventListener('touchmove',e=>{if(dg?.on)e.preventDefault()},{passive:false});document.addEventListener('contextmenu',e=>{if(dg)e.preventDefault()});document.addEventListener('dragstart',e=>e.preventDefault());
