// Dates, storage, streaks, XP, trophies and the quick-capture parser. No drawing here.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const dt=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const add=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)};
const today=()=>iso(new Date()),dow=s=>(dt(s).getDay()+6)%7,monday=s=>add(s,-dow(s));
const DN=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],DL=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const nice=(s,o={weekday:'long',day:'numeric',month:'long'})=>dt(s).toLocaleDateString('en-US',o);
const when=s=>{const t=today();return s===t?'Today':s===add(t,1)?'Tomorrow':s===add(t,-1)?'Yesterday':nice(s,{weekday:'short',day:'numeric',month:'short'})};
const mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m},hm=m=>pad(m/60|0)+':'+pad(m%60);
const clock=t=>{const m=mins(t),h=m/60|0;return (h%12||12)+(m%60?':'+pad(m%60):'')+(h<12?' am':' pm')};
const dur=m=>{m=Math.round(m);return m<60?m+'m':(m/60|0)+'h'+(m%60?' '+m%60+'m':'')};
const gap=(a,b)=>Math.round((dt(b)-dt(a))/864e5),nowM=()=>{const n=new Date();return n.getHours()*60+n.getMinutes()};
const inDays=s=>{const n=gap(today(),s);return n===0?'today':n===1?'tomorrow':n===-1?'yesterday':n>0?'in '+n+' days':-n+' days ago'};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const COL=['#2f8fb3','#d9543a','#e0a526','#3f9a6b','#8a63b8','#d1608c','#5673c9','#8a6a4c','#2a9d8f','#7a8791'];
const CATS={Food:'#e0a526',Coffee:'#8a6a4c',Home:'#3f9a6b',Transport:'#5673c9',Fun:'#d1608c',Study:'#2f8fb3',Health:'#d9543a',Shopping:'#8a63b8',Other:'#7a8791'};

/* ---------- storage: everything lives on this device ---------- */
const TYPES=['set','habit','day','task','event','idea','goal','book','tx','note','pin','reset','course','work','bill'];
const blank=()=>Object.fromEntries(TYPES.map(t=>[t,{}]));
const KEY='lakeday1';let real=blank(),S=real,dead={},savedAt=0,demo=false,dbState='wait',ver=0,log=null,PU={},idb=null;
const adopt=c=>{real=Object.assign(blank(),c.S);dead=c.dead||{};savedAt=c.at||0;if(!demo)S=real;ver++};
try{const c=JSON.parse(localStorage.getItem(KEY)||'null');if(c?.S)adopt(c)}catch(e){}
const vals=t=>Object.values(S[t]);
// Items edited in parts by different devices (a day, the settings) remember when each part changed.
const PARTS={day:1,set:1};
function put(t,id,patch){
  const k=t+'/'+id,old=S[t][id],n=Date.now();if(log&&!(k in log))log[k]=old?{...old}:null;
  const o={...old,...patch,id,_u:n};if(PARTS[t]&&!demo){o._f={...old?._f};for(const f in patch)if(f[0]!=='_')o._f[f]=n}
  S[t][id]=o;ver++;if(!demo){delete dead[k];keep()}paintSoon();return id}
function del(t,id){const k=t+'/'+id;if(log&&!(k in log))log[k]=S[t][id]?{...S[t][id]}:null;delete S[t][id];ver++;if(!demo){dead[k]=Date.now();keep()}paintSoon()}
// Run a change and offer Undo.
function act(msg,fn){const outer=log;log={};fn();const l=log;log=outer;if(outer){for(const k in l)if(!(k in outer))outer[k]=l[k];return}offerUndo(msg,l)}
function offerUndo(msg,l){if(Object.keys(l).length)toast(msg,'Undo',()=>{for(const k in l){const i=k.indexOf('/'),t=k.slice(0,i),id=k.slice(i+1);if(l[k]){const b=l[k],now=S[t][id]||{};S[t][id]={};put(t,id,{...b});if(PARTS[t]&&!demo){for(const f in now)if(!(f in b)&&f[0]!=='_')S[t][id]._f[f]=Date.now();keep()}}else del(t,id)}})}
let kT=0;const pack=()=>({S:real,dead,at:savedAt});
function keep(){savedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(pack()));if(dbState==='full')dbState='ok'}catch(e){if(!idb)dbState='full'}clearTimeout(kT);kT=setTimeout(store,250);dirty()}
const flush=()=>{clearTimeout(kT);store()};
// IndexedDB holds the durable copy, photos, and two weeks of daily snapshots.
const req=r=>new Promise((y,n)=>{r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)}),box=(n,m='readonly')=>idb.transaction(n,m).objectStore(n);
async function store(){if(!idb)return;try{const p=pack(),d=today();await req(box('kv','readwrite').put(p,'state'));if(store.d!==d){const snaps=box('snaps','readwrite'),k=await req(snaps.getAllKeys());if(!k.includes(d))snaps.put(p,d);k.slice(0,Math.max(0,k.length-14)).forEach(x=>snaps.delete(x));store.d=d}if(dbState!=='ok'){dbState='ok';paintSoon()}}catch(e){dbState=/quota/i.test(e?.name||'')?'full':'local';paintSoon()}}
async function connect(){
  try{idb=await new Promise((y,n)=>{const r=indexedDB.open('lakeday',1);r.onupgradeneeded=()=>{for(const s of['kv','snaps','photos'])r.result.createObjectStore(s)};r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error);r.onblocked=()=>n(Error('blocked'));setTimeout(()=>n(Error('slow')),6000)});
    const c=await req(box('kv').get('state'));if(c?.S&&(c.at||0)>savedAt)adopt(c);dbState='ok';if(savedAt)store();navigator.storage?.persist?.().catch(()=>{})}catch(e){idb=null;dbState='local'}
  helpers();booted();startSync()}
// Two open tabs stay in step.
addEventListener('storage',e=>{if(e.key===KEY&&e.newValue)try{const c=JSON.parse(e.newValue);if((c.at||0)>=savedAt){adopt(c);paintSoon()}}catch(x){}});
const photoUrl=id=>{if(!idb)return'';if(PU[id]===undefined){PU[id]='';req(box('photos').get(id)).then(b=>{if(b){PU[id]=URL.createObjectURL(b);ver++;paintSoon()}}).catch(()=>{})}return PU[id]};
async function savePhoto(blob){const id=uid();await req(box('photos','readwrite').put(blob,id));PU[id]=URL.createObjectURL(blob);return id}
const downloads={save:async({filename,data})=>{const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data])),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}};

/* ---------- settings ---------- */
const DEF={name:'',look:'auto',accent:'',cur:'$',budget:600,water:8,sleep:8,books:12,bg:'',ds:'09:00',de:'21:00',remind:10,sound:true,zoom:1,focus:25,rest:5,amb:'waves',hide:[],order:[],term:null,deg:'C',gpa0:'',cr0:''};
const set=k=>S.set.main?.[k]??DEF[k];
const day=d=>S.day[d]||{};
const habits=()=>vals('habit').filter(h=>!h.gone).sort((a,b)=>(a.order??0)-(b.order??0));
const sig=n=>Math.round(n*100)/100,cash=n=>(n<0?'-':'')+set('cur')+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});

/* ---------- habits: done, tiny version, rest day, streak, strength ---------- */
const goalOf=h=>h.link==='water'?set('water'):h.link==='sleep'?set('sleep'):h.link==='journal'?1:h.goal||1;
const takesFocus=h=>!h.link&&h.unit==='min'&&(h.foc??/deep work|study|focus/i.test(h.name));
function hv(h,d){const x=day(d),b=x['h_'+h.id]||0;switch(h.link){case'water':return x.water||0;case'sleep':return x.sleep||0;case'read':return x.pages||0;case'journal':return (x.journal||'').trim()||(x.good||[]).some(Boolean)?1:0;case'breathe':return b+(x.breathe||0)}return takesFocus(h)?b+(x.focus||0):b}
const rest=(h,d)=>!!day(d)['x_'+h.id],tiny=(h,d)=>!!day(d)['t_'+h.id];
const sched=(h,d)=>d>=(h.since||'0')&&(h.weekly||!h.days||h.days.includes(dow(d)));
const due=(h,d)=>sched(h,d)&&!rest(h,d);
const hit=(h,d)=>hv(h,d)>=goalOf(h)||tiny(h,d);
const hdone=(h,d)=>{if(!h.weekly)return hit(h,d);const m=monday(d);for(let i=0;i<7;i++)if(hit(h,add(m,i)))return true;return false};
function setH(h,d,v){v=Math.max(0,sig(v));const off=v===0?{['t_'+h.id]:null,['x_'+h.id]:null}:{};if(h.link==='water')put('day',d,{water:v,...off});else if(h.link==='sleep')put('day',d,{sleep:v,...off});else if(h.link==='read')put('day',d,{pages:v,...off});else if(h.link==='breathe')put('day',d,{['h_'+h.id]:Math.max(0,v-(day(d).breathe||0)),...(v===0?{breathe:0}:{}),...off});else if(takesFocus(h))put('day',d,{['h_'+h.id]:v===0?-(day(d).focus||0):v-(day(d).focus||0),...off});else put('day',d,{['h_'+h.id]:v,...off})}
const unitTxt=(h,v)=>h.unit==='min'?dur(v):v.toLocaleString('en-US')+(h.unit?' '+h.unit:'');
const WHEN={m:'Morning',a:'Afternoon',e:'Evening'};
// Strength rises with every repeat and dips a little on a miss. It never drops to zero for one bad day.
function strength(h,upto){const s=stats(),T=upto||today(),k=Math.pow(.5,1/(h.weekly?4:13));let v=0;
  if(h.weekly){for(let d=monday(h.since>s.first?h.since:s.first);d<=T;d=add(d,7)){const ok=hdone(h,d);if(!ok&&d===monday(T))continue;v=v*k+(1-k)*(ok?1:0)}return v}
  for(let d=h.since>s.first?h.since:s.first;d<=T;d=add(d,1)){if(!sched(h,d)||rest(h,d))continue;const full=hv(h,d)>=goalOf(h);if(!full&&!tiny(h,d)&&(d===today()||s.frozen.has(d)))continue;v=v*k+(1-k)*(full?1:tiny(h,d)?.7:Math.min(1,Math.max(0,hv(h,d))/goalOf(h))*.5)}return v}

/* ---------- school ---------- */
const term=()=>set('term')||null;
const LET=['A','AB','B','BC','C','D','F'],PTS=[4,3.5,3,2.5,2,1,0],CUT=[94,89,83,78,73,66];
const KIND={exam:'Exam',quiz:'Quiz',homework:'Homework',lab:'Lab',paper:'Paper',project:'Project',reading:'Reading',other:'Other'};
const inBreak=d=>(term()?.breaks||[]).some(([a,b])=>d>=a&&d<=b);
const classOn=(c,d)=>{const f=c.from||term()?.from,t=c.to||term()?.to;return(!f||d>=f)&&(!t||d<=t)&&!inBreak(d)&&!(c.skip||[]).includes(d)};
const worksOf=id=>vals('work').filter(w=>w.course===id).sort((a,b)=>(a.date||'9').localeCompare(b.date||'9'));
const letterOf=(p,c)=>{const i=(c?.cuts||CUT).findIndex(x=>p>=x-1e-9);return i<0?6:i};
function grade(c){const g=worksOf(c.id).filter(w=>w.score!=null&&w.score!==''&&w.out>0),cats=(c.cats||[]).filter(x=>x.w>0),avg=l=>l.reduce((a,w)=>a+ +w.score,0)/l.reduce((a,w)=>a+ +w.out,0)*100;
  if(!cats.length){if(!g.length)return{pct:null,parts:[]};const p=avg(g);return{pct:p,i:letterOf(p,c),parts:[]}}
  const parts=cats.map(x=>{const l=g.filter(w=>w.cat===x.n);return{...x,avg:l.length?avg(l):null,k:l.length}}),on=parts.filter(p=>p.avg!=null),W=on.reduce((a,p)=>a+p.w,0),pct=W?on.reduce((a,p)=>a+p.avg*p.w,0)/W:null;
  return{pct,i:pct==null?null:letterOf(pct,c),parts,seen:W,total:cats.reduce((a,p)=>a+p.w,0)}}
// What average is needed in one category to finish at a target, if other open categories match the grade so far.
function needIn(c,cat,target){const g=grade(c),me=g.parts.find(p=>p.n===cat);if(!me)return null;let s=0;for(const p of g.parts)if(p!==me)s+=(p.avg??g.pct??target)*p.w;return(target*g.total-s)/me.w}
function gpa(){let p=0,c=0;for(const k of vals('course').filter(k=>!k.old)){const g=grade(k);if(g.pct!=null&&k.credits){p+=PTS[g.i]*k.credits;c+=+k.credits}}const g0=+set('gpa0'),c0=+set('cr0');return{term:c?p/c:null,cum:c&&c0?(p+g0*c0)/(c+c0):null}}
// Study days before an exam, spaced so the gaps shrink as it gets close.
const STEP=['First pass, notes closed after','Practice problems from memory','Fix the weak spots','Mixed practice, timed','Teach it out loud','Full mock test','Light review, early night'];
function studyDays(ex,n){const g=gap(today(),ex),l=[1,2,4,7,11,16,22,29].filter(o=>o<=g);if(l.length<n&&g>0&&!l.includes(g))l.push(g);return l.slice(0,n).sort((a,b)=>b-a).map(o=>add(ex,-o))}
const openWork=()=>vals('work').filter(w=>!w.done&&w.date).sort((a,b)=>(a.date+(a.time||'99')).localeCompare(b.date+(b.time||'99')));

/* ---------- calendar ---------- */
let ocV=-1,ocS=null,oc={};
const onDay=(e,d)=>{if((e.skip||[]).includes(d)||d<e.date||(e.until&&d>e.until))return false;const r=e.repeat||'none';return r==='none'?e.date===d:r==='daily'||r==='weekly'&&dow(d)===dow(e.date)||r==='weekdays'&&dow(d)<5||r==='days'&&(e.days||[]).includes(dow(d))||r==='monthly'&&d.slice(8)===e.date.slice(8)||r==='yearly'&&d.slice(5)===e.date.slice(5)};
function occurs(d){if(ocV!==ver||ocS!==S){oc={};ocV=ver;ocS=S}if(oc[d])return oc[d];
  const l=vals('event').filter(e=>onDay(e,d)).map(e=>({...e,do:'event'}));
  for(const c of vals('course')){if(c.old||!classOn(c,d))continue;(c.meets||[]).forEach((m,i)=>{if((m.days||[]).includes(dow(d))&&m.time)l.push({id:c.id,title:(c.code||c.name)+(m.kind&&m.kind!=='Lecture'?' '+m.kind.toLowerCase():''),place:m.place,date:d,time:m.time,mins:+m.mins||50,color:c.color,do:'course',cls:1})})}
  for(const w of vals('work'))if(w.date===d&&w.time&&(w.kind==='exam'||w.kind==='quiz'))l.push({id:w.id,title:w.title,date:d,time:w.time,mins:+w.mins||60,color:S.course[w.course]?.color||COL[1],do:'work',exam:1,place:w.place});
  return oc[d]=l.sort((a,b)=>(a.time||'').localeCompare(b.time||''))}
const timed=d=>vals('task').filter(t=>t.due===d&&t.time&&!t.done);
const estOf=t=>+t.est||30;
function busy(d){return occurs(d).filter(e=>e.time).map(e=>[mins(e.time),mins(e.time)+(e.mins||60)]).concat(timed(d).map(t=>[mins(t.time),mins(t.time)+estOf(t)])).sort((a,b)=>a[0]-b[0])}
function freeGaps(d){let a=mins(set('ds')),z=mins(set('de'));if(d===today())a=Math.max(a,Math.ceil(nowM()/15)*15);const o=[];for(const [s,e] of busy(d)){if(s>a)o.push([a,Math.min(s,z)]);a=Math.max(a,e)}if(z>a)o.push([a,z]);return o.filter(g=>g[1]-g[0]>=15)}
const loose=d=>{const top=day(d).top||[],r=t=>(top.includes(t.id)?0:10)-(t.pri||0);return vals('task').filter(t=>!t.done&&t.due&&t.due<=d&&!(t.time&&t.due===d)).sort((a,b)=>r(a)-r(b)||(a.at||0)-(b.at||0))};
// Put untimed tasks into the free parts of a day, most important first, leaving ten minutes to breathe.
function fitIn(d){const g=freeGaps(d).map(x=>[...x]),out=[];for(const t of loose(d)){const n=estOf(t),s=g.find(x=>x[1]-x[0]>=n);if(!s)continue;out.push([t.id,hm(s[0])]);s[0]+=n+10}return out}
function nextDue(t){const T=today(),r=t.rep;let d=t.due||T;for(let i=0;i<800;i++){if(r==='monthly'){const x=dt(d);d=iso(new Date(x.getFullYear(),x.getMonth()+1,x.getDate()))}else d=add(d,r==='weekly'?7:1);if(d<=T)continue;if(r==='weekdays'&&dow(d)>4)continue;if(r==='days'&&!(t.days||[]).includes(dow(d)))continue;return d}return add(T,1)}
function finish(t){put('task',t.id,{done:today()});if(t.rep&&t.rep!=='none'&&!t.next){const id=uid();put('task',id,{...t,id,due:nextDue(t),done:null,sub:(t.sub||[]).map(x=>({t:x.t})),at:Date.now()});put('task',t.id,{next:id})}}
function reopen(t){if(t.next&&S.task[t.next]&&!S.task[t.next].done)del('task',t.next);put('task',t.id,{done:null,next:null})}

/* ---------- money ---------- */
const lastDay=k=>new Date(+k.slice(0,4),+k.slice(5,7),0).getDate();
const billsLeft=k=>vals('bill').filter(b=>!vals('tx').some(t=>t.bill===b.id&&t.date.startsWith(k))&&(!b.from||b.from.slice(0,7)<=k)).map(b=>({...b,date:k+'-'+pad(Math.min(b.day||1,lastDay(k)))})).sort((a,b)=>a.date.localeCompare(b.date));

/* ---------- totals, streak, levels ---------- */
let stV=-1,stD='',stS=null,st=null;
function stats(){
  const T=today();if(stV===ver&&stD===T&&stS===S)return st;stV=ver;stD=T;stS=S;
  const all=Object.values(S.habit),byDone={},wDone={};for(const t of vals('task'))if(t.done)byDone[t.done]=(byDone[t.done]||0)+1;for(const w of vals('work'))if(w.done)wDone[w.done]=(wDone[w.done]||0)+1;
  const ds=[...new Set([...Object.keys(S.day),...Object.keys(byDone),...Object.keys(wDone)])].filter(d=>d<=T).sort();
  const m={shown:0,best:0,habits:0,perfect:0,waterDays:0,glasses:0,sleep:0,pages:0,breathe:0,journal:0,good:0,mood:0,tasks:0,rests:0,focus:0,focusDay:0,plans:0,closes:0,tiny:0,work:0,pics:0,early:0},per={},frozen=new Set,wk=new Set;
  for(const d of ds){const x=day(d);let n=0,due_=0,xp=0;
    for(const h of all){const ok=hit(h,d);if(ok&&tiny(h,d))m.tiny++;if(h.weekly){const k=h.id+monday(d);if(ok&&!wk.has(k)){wk.add(k);n++;xp+=10}}else{if(!h.gone&&due(h,d)){due_++;if(ok)n++;}else if(ok)n++;if(ok)xp+=10}}
    const j=!!(x.journal||'').trim(),td=byDone[d]||0,wd=wDone[d]||0,f=x.focus||0;xp+=td*5+wd*15+(j?10:0)+(x.mood?5:0)+(x.plan?5:0)+(x.close?5:0)+Math.floor(f/25)*5;
    m.habits+=n;if(due_>2&&n>=due_)m.perfect++;if((x.water||0)>=set('water'))m.waterDays++;m.glasses+=x.water||0;if((x.sleep||0)>=7)m.sleep++;
    m.pages+=x.pages||0;m.breathe+=x.breathe||0;if(j)m.journal++;m.good+=(x.good||[]).filter(Boolean).length;if(x.mood)m.mood++;m.tasks+=td;m.work+=wd;m.focus+=f;m.focusDay=Math.max(m.focusDay,f);if(x.plan)m.plans++;if(x.close)m.closes++;if(x.pic)m.pics++;
    per[d]={n,due:due_,xp,shown:n>0||j||!!x.mood||td>0||wd>0||f>0}}
  let streak=0,bank=0,run=0;if(ds.length)for(let d=ds[0];d<=T;d=add(d,1)){
    if(per[d]?.shown){m.shown++;streak++;run++;if(run%7===0)bank=Math.min(3,bank+1)}
    else if(d<T){if(bank){bank--;frozen.add(d);m.rests++}else streak=run=0}m.best=Math.max(m.best,streak)}
  m.focusH=Math.floor(m.focus/60);m.books=vals('book').filter(b=>b.status==='done').length;m.goals=vals('goal').filter(g=>g.done).length;m.resets=vals('reset').length;
  m.notes=vals('note').length;m.pins=vals('pin').length;m.events=vals('event').length;m.tx=vals('tx').length;m.exams=vals('work').filter(w=>w.kind==='exam'&&w.done).length;m.aces=vals('work').filter(w=>w.out>0&&w.score/w.out>=.94).length;
  const xp=Object.values(per).reduce((a,p)=>a+p.xp,0)+m.books*50+m.goals*50+m.resets*40;
  const level=m.level=Math.floor((1+Math.sqrt(1+.08*xp))/2),need=n=>50*n*(n-1);
  return st={m,per,frozen,streak,bank,xp,level,from:need(level),to:need(level+1),first:ds[0]||T}}
function hStreak(h){const s=stats(),T=today();let n=0;
  if(h.weekly){for(let d=monday(T);d>=monday(s.first);d=add(d,-7)){if(hdone(h,d))n++;else if(d!==monday(T))break}return n}
  for(let d=T;d>=s.first;d=add(d,-1)){if(h.days&&!h.days.includes(dow(d)))continue;if(hit(h,d))n++;else if(d===T||s.frozen.has(d)||rest(h,d))continue;else break}return n}
function hBest(h){const s=stats();let n=0,b=0;if(h.weekly)return hStreak(h);for(let d=s.first;d<=today();d=add(d,1)){if(h.days&&!h.days.includes(dow(d)))continue;if(hit(h,d))b=Math.max(b,++n);else if(d!==today()&&!s.frozen.has(d)&&!rest(h,d))n=0}return b}
const LV=['Pebble','Raft','Rowboat','Canoe','Dinghy','Catboat','Sloop','Cutter','Ketch','Schooner','Clipper','Tall ship','Whole harbor'];
const lvName=n=>LV[Math.min(n,LV.length)-1];
// What each level adds to the lake.
const GIFT={2:'a family of ducks',3:'lanterns along the pier',4:'reeds and lilies',5:'a lighthouse on the far shore',6:'cottage windows that glow',7:'a red buoy that rocks',8:'a heron in the shallows',9:'a campfire on the shore',10:'a second string of lanterns',11:'a tall ship on the horizon',12:'northern lights on clear nights'};
const TRO=[['First light','Show up for one day','shown',1],['Full week','Show up 7 days','shown',7],['A month aboard','Show up 30 days','shown',30],['Hundred mornings','Show up 100 days','shown',100],['All year round','Show up 365 days','shown',365],
['Three in a row','A 3 day streak','best',3],['Steady wind','A 14 day streak','best',14],['Long passage','A 60 day streak','best',60],['Day off well earned','Use a saved day off','rests',1],['Better than nothing','Do 5 tiny versions','tiny',5],
['First sail','Finish 1 habit','habits',1],['Fifty sails','Finish 50 habits','habits',50],['Regatta','Finish 500 habits','habits',500],['Every sail up','Finish every habit in a day','perfect',1],['Clear water','Every habit, 10 days','perfect',10],
['Topped up','Reach your water goal','waterDays',1],['Deep lake','Drink 200 glasses','glasses',200],['Good night','Sleep 7 hours, 7 times','sleep',7],['Still water','Breathe for 30 minutes','breathe',30],
['Chart in hand','Plan 1 day','plans',1],['Navigator','Plan 30 days','plans',30],['Lights out','Close 7 days','closes',7],
['Head down','Focus for 1 hour','focus',60],['Ten hours deep','Focus for 10 hours','focusH',10],['Hundred hours','Focus for 100 hours','focusH',100],['Big day out','Focus 3 hours in a day','focusDay',180],
['Handed in','Finish 1 piece of school work','work',1],['Paper trail','Finish 25 pieces of work','work',25],['Exam weather','Get through 5 exams','exams',5],['Top marks','Score 94% or more, 5 times','aces',5],
['Dear diary','Write one entry','journal',1],['Thirty pages of you','Write 30 entries','journal',30],['Bright side','Note 21 good things','good',21],['Weather log','Log your mood 30 times','mood',30],['Snapshots','Keep 10 photos of days','pics',10],
['Chapter one','Read 50 pages','pages',50],['Bookworm','Read 1,000 pages','pages',1000],['The end','Finish a book','books',1],['Shelf of ten','Finish 10 books','books',10],
['Done and dusted','Finish 10 tasks','tasks',10],['List slayer','Finish 100 tasks','tasks',100],['Landfall','Reach a goal','goals',1],['Eyes on the purse','Log 25 transactions','tx',25],
['Week closed','Finish a weekly reset','resets',1],['Four in the log','Finish 4 resets','resets',4],['Big picture','Pin 3 dreams','pins',3],['Keeper of notes','Write 10 notes','notes',10],['Sloop captain','Reach level 7','level',7],['Harbor master','Reach level 13','level',13]];

/* ---------- quick capture: plain words in, filed items out ---------- */
const NUM={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8},MO='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
function guessCat(s){const r=[[/coffee|latte|chai|tea\b|espresso/,'Coffee'],[/grocer|lunch|dinner|breakfast|food|pizza|takeaway|takeout|snack|meal|restaurant/,'Food'],[/rent|bill|electric|internet|phone|laundry/,'Home'],[/bus|uber|lyft|train|gas|fuel|taxi|flight|bike/,'Transport'],[/movie|cinema|game|concert|netflix|spotify|gift|present/,'Fun'],[/book|tuition|course|print|lab|pen|notebook/,'Study'],[/gym|doctor|dentist|pharmacy|medicine|haircut/,'Health'],[/shirt|shoes|clothes|jacket|amazon|target/,'Shopping']];return (r.find(x=>x[0].test(s.toLowerCase()))||[0,'Other'])[1]}
function parseOne(raw){
  let s=' '+raw.trim()+' ',m,date=null,time=null,len=0;const l=()=>s.toLowerCase(),cut=x=>{s=s.replace(x,' ')};
  if(m=raw.match(/^\s*note:?\s+(.+)/i))return{k:'note',text:m[1]};
  if(m=raw.match(/^\s*goal:?\s+(.+)/i))return{k:'goal',text:cap1(m[1])};
  if(m=l().match(/(\d+|\b(?:an?|one|two|three|four|five|six|seven|eight)\b)\s*(?:more\s+)?(?:glass|glasses|cups?)\b(?:\s+of)?\s+water/))return{k:'water',n:+m[1]||NUM[m[1]]};
  if(/\bdrank (some )?water\b/.test(l()))return{k:'water',n:1};
  if(m=l().match(/\bread\s+(\d+)\s*(?:pages?|pgs?|p)\b/))return{k:'pages',n:+m[1]};
  if(m=l().match(/\bslept\s+(?:for\s+)?(\d+(?:\.\d+)?)/))return{k:'sleep',n:+m[1]};
  const money=s.match(/(?:([$£€₹]|\brs\.?|\bpkr)\s?(\d[\d,]*(?:\.\d+)?))|(?:(\d[\d,]*(?:\.\d+)?)\s?(dollars|bucks|rs|pkr|rupees)\b)/i);
  if(money){const n=+(money[2]||money[3]).replace(/,/g,'');cut(money[0]);const inc=/\b(paid me|salary|paycheck|income|refund|got paid|earned|received)\b/i.test(s);
    let w=s.replace(/\b(spent|paid|bought|for|on|at)\b/gi,' ').replace(/\s+/g,' ').trim();return{k:'tx',n,inc,text:cap1(w||(inc?'Income':'Something')),cat:inc?'Income':guessCat(w)}}
  const T=today();let pri=0,rep='',days=null;
  if(m=s.match(/(^|\s)(!{1,3})(?=\s)/)){pri=m[2].length;cut(m[0])}
  if(m=l().match(/\bevery\s+((?:(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*(?:\s*(?:and|&|\/)?\s*)?)+|day|weekday|week|month)\b/)){const w=m[1];rep=w==='day'?'daily':w==='weekday'?'weekdays':w==='week'?'weekly':w==='month'?'monthly':'days';if(rep==='days'){days=DN.map((x,i)=>w.includes(x.toLowerCase())?i:-1).filter(i=>i>=0);for(let i=0;i<7;i++)if(days.includes(dow(add(T,i)))){date=add(T,i);break}}else date=T;s=s.slice(0,m.index)+' '+s.slice(m.index+m[0].length)}
  if(m=l().match(/\b(today|tonight|tomorrow|tmrw)\b/)){date=/tom|tmr/.test(m[1])?add(T,1):T;if(m[1]==='tonight')time='19:00';cut(new RegExp('\\b'+m[1]+'\\b','i'))}
  else if(m=l().match(/\bin (\d+) (day|week)s?\b/)){date=add(T,m[1]*(m[2]==='week'?7:1));cut(new RegExp(m[0],'i'))}
  else if(m=l().match(/\b(?:on\s+|this\s+|by\s+)?(next\s+)?(mon|tue|wed|thu|fri|sat|sun)(?:day|sday|nesday|rsday|urday|s|r|rs)?\b/)){let i=DN.findIndex(x=>x.toLowerCase()===m[2]),d=(i-dow(T)+7)%7||7;if(m[1]&&d<7&&i>dow(T))d+=7;date=add(T,d);cut(new RegExp(m[0],'i'))}
  else if(m=l().match(new RegExp('\\b(?:on\\s+|by\\s+)?(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+('+MO.join('|')+')[a-z]*|('+MO.join('|')+')[a-z]*\\s+(\\d{1,2})(?:st|nd|rd|th)?)\\b'))){const mo=MO.indexOf(m[2]||m[3]),d=+(m[1]||m[4]);let y=+T.slice(0,4),c=iso(new Date(y,mo,d));if(c<T)c=iso(new Date(y+1,mo,d));date=c;cut(new RegExp(m[0],'i'))}
  if(m=l().match(/\bfor (\d+(?:\.\d+)?)\s?(h|hr|hrs|hour|hours|m|min|mins|minutes)\b/)){len=Math.round(m[1]*(m[2][0]==='h'?60:1));cut(new RegExp(m[0].replace('.','\\.'),'i'))}
  if(m=l().match(/\b(?:at\s+)?(\d{1,2})(?::(\d\d))?\s?(am|pm)\b/)){time=pad(m[1]%12+(m[3]==='pm'?12:0))+':'+(m[2]||'00');cut(new RegExp(m[0],'i'))}
  else if(m=l().match(/\b(?:at\s+)?([01]?\d|2[0-3]):(\d\d)\b/)){time=pad(m[1])+':'+m[2];cut(new RegExp(m[0],'i'))}
  else if(m=l().match(/\b(?:at\s+)?noon\b/)){time='12:00';cut(new RegExp(m[0],'i'))}
  const past=/\b(did|done|finished|went|completed)\b/i.test(s),amt=l().match(/(\d+(?:\.\d+)?)\s*(h|hr|hrs|hours?|m|min|mins|minutes|steps)\b/);
  if(!date&&!time&&(past||amt)){const h=habits().find(h=>h.name.toLowerCase().split(/[^a-z]+/).some(w=>w.length>2&&l().includes(w)));if(h&&h.link!=='journal'){let v=goalOf(h);if(amt&&(h.unit==='min')===(amt[2]!=='steps'))v=hv(h,today())+amt[1]*(amt[2][0]==='h'?60:1);return{k:'habit',id:h.id,n:v,text:h.name}}}
  const co=vals('course').find(c=>!c.old&&[c.code,c.name].some(n=>n&&n.length>2&&(l().includes(n.toLowerCase())||l().match(new RegExp('\\b'+n.toLowerCase().split(/[^a-z]+/)[0]+'\\b'))&&n.toLowerCase().split(/[^a-z]+/)[0].length>3)));
  const kd=l().match(/\b(exam|midterm|final|quiz|homework|hw|problem set|pset|assignment|lab report|lab|essay|paper|project|reading)\b/);
  if(co&&kd){const k={exam:'exam',midterm:'exam',final:'exam',quiz:'quiz','lab report':'lab',lab:'lab',essay:'paper',paper:'paper',project:'project',reading:'reading'}[kd[1]]||'homework';return{k:'work',kind:k,course:co.id,text:cap1(s.replace(/\b(due|by|on)\b/gi,' ').replace(/\s+/g,' ').trim()),date,time}}
  let text=cap1(s.replace(/\s+/g,' ').trim().replace(/\s+(on|at|by)$/i,''));if(!text)text=cap1(raw.trim());
  if(time)return{k:'event',text,date:date||(mins(time)<new Date().getHours()*60?add(T,1):T),time,len:len||60,rep,days};
  return{k:'task',text,date,pri,rep,days,len,course:co?.id}}
const parseAll=s=>s.split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean).map(parseOne);
const say=p=>({note:['Note',p.text],goal:['Goal',p.text],water:['Water',p.n+(p.n>1?' glasses':' glass')],pages:['Reading',p.n+' pages'],sleep:['Sleep',p.n+' hours'],tx:[p.inc?'Money in':'Money',p.text+' '+cash(p.n||0)],habit:['Habit',p.text],event:['Calendar',p.text+', '+(p.time?when(p.date)+' '+clock(p.time):'')],task:['To do',p.text+(p.len?', '+dur(p.len):'')+(p.rep?', repeats':p.date?', '+when(p.date):'')],work:['School',p.text+(p.date?', '+when(p.date):'')]}[p.k]);
function file(p){const T=today(),x=day(T);({
  note:()=>put('note',uid(),{text:p.text,color:COL[2],at:Date.now()}),goal:()=>put('goal',uid(),{title:p.text,now:0,target:100,unit:'%',next:'',area:'Life'}),
  water:()=>put('day',T,{water:(x.water||0)+p.n}),pages:()=>readPages(p.n),sleep:()=>put('day',T,{sleep:p.n}),
  tx:()=>put('tx',uid(),{date:T,amt:p.n,what:p.text,cat:p.cat,inc:p.inc}),habit:()=>setH(S.habit[p.id],T,p.n),
  event:()=>put('event',uid(),{title:p.text,date:p.date,time:p.time,mins:p.len,color:COL[0],repeat:p.rep||'none',days:p.days||null}),work:()=>put('work',uid(),{title:p.text,course:p.course,kind:p.kind,date:p.date||'',time:p.time||'',at:Date.now()}),task:()=>put('task',uid(),{title:p.text,due:p.date||'',pri:p.pri||0,...(p.len?{est:p.len}:{}),rep:p.rep||'none',days:p.days||null,course:p.course||'',at:Date.now()})}[p.k])()}
function readPages(n,id){const T=today(),b=id?S.book[id]:vals('book').find(b=>b.status==='reading');put('day',T,{pages:Math.max(0,(day(T).pages||0)+n)});
  if(b){const at=Math.max(0,Math.min(b.pages||9999,(b.at||0)+n));put('book',b.id,b.pages&&at>=b.pages?{at,status:'done',done:T}:{at})}}

/* ---------- sample planner, kept in memory only ---------- */
function sample(){
  const s=blank(),T=today();let r=7;const R=()=>(r=r*16807%2147483647)/2147483647,M=monday(T);
  s.set.main={...S.set.main,id:'main',name:set('name')||'Friend',budget:600,hide:[],order:[],term:{name:'Sample term',from:add(M,-49),to:add(M,62),breaks:[]}};
  STARTERS.forEach((h,i)=>s.habit['s'+i]={...h,id:'s'+i,order:i,since:add(T,-200)});
  const what=['c0','c1','c2'];
  for(let i=200;i>=0;i--){const d=add(T,-i);if(R()<.05&&i)continue;const x={id:d};
    for(const h of Object.values(s.habit)){if(h.link||(!i&&R()<.6))continue;if(R()<.6+.2*(1-i/200))x['h_'+h.id]=h.goal;else if(R()<.2)x['t_'+h.id]=1}
    x.water=i?4+(R()*6|0):4;x.sleep=5.5+(R()*7|0)/2;x.pages=R()<.7?8+(R()*24|0):0;x.breathe=R()<.4?3:0;if(i)x.mood=Math.max(1,Math.min(5,Math.round(x.sleep-4+R()*1.6)));if(i&&R()<.6)x.energy=Math.max(1,Math.min(5,Math.round(x.sleep-4.2+R()*1.4)));
    if(R()<.62&&i){const k=1+(R()*3|0);x.foc=Array.from({length:k},()=>({m:25+(R()*2|0)*25,c:what[R()*3|0]}));x.focus=x.foc.reduce((a,f)=>a+f.m,0)}
    if(R()<.6&&i)x.journal=['Slow start, good finish. Walked home along the water.','Exam felt fair. Celebrated with soup.','Called home. Laughed a lot.','Tired but proud of today.'][R()*4|0],x.good=['Sun on the lake','A long phone call','Finished early'];s.day[d]=x}
  const add_=(t,a)=>a.forEach((x,i)=>s[t]['x'+i]={...x,id:'x'+i,at:x.at??i});
  s.course={c0:{id:'c0',code:'CHEM 110',name:'General Chemistry II',credits:5,color:COL[0],target:94,meets:[{kind:'Lecture',days:[0,2,4],time:'09:55',mins:50,place:'Room 1351'},{kind:'Lab',days:[1],time:'13:20',mins:180,place:'Lab 2'}],cats:[{n:'Homework',w:20},{n:'Midterms',w:40},{n:'Lab',w:15},{n:'Final',w:25}]},
    c1:{id:'c1',code:'BIO 151',name:'Introductory Biology',credits:5,color:COL[3],target:89,meets:[{kind:'Lecture',days:[1,3],time:'11:00',mins:75,place:'Hall A'}],cats:[{n:'Quizzes',w:30},{n:'Exams',w:50},{n:'Project',w:20}]},
    c2:{id:'c2',code:'ENGL 100',name:'Intro to Composition',credits:3,color:COL[5],target:94,meets:[{kind:'Lecture',days:[0,2],time:'14:25',mins:75,place:'Room 204'}],cats:[]}};
  const W=(id,course,kind,title,off,cat,score,out,x)=>s.work[id]={id,course,kind,title,date:add(T,off),cat,score,out,done:score!=null?add(T,off):null,at:0,...x};
  W('w0','c0','homework','Problem set 1',-30,'Homework',18,20);W('w1','c0','homework','Problem set 2',-16,'Homework',19,20);W('w2','c0','exam','Midterm 1',-12,'Midterms',84,100);W('w3','c0','lab','Lab report 1',-9,'Lab',47,50);W('w4','c0','homework','Problem set 3',2,'Homework');W('w5','c0','exam','Midterm 2',12,'Midterms',null,null,{time:'17:45',mins:90,place:'Room 1351'});W('w6','c0','exam','Final exam',58,'Final',null,null,{time:'10:05',mins:120});
  W('w7','c1','quiz','Quiz 1',-20,'Quizzes',9,10);W('w8','c1','exam','Exam 1',-8,'Exams',88,100);W('w9','c1','project','Poster draft',6,'Project');W('w10','c2','paper','Essay 1',-14,'',93,100);W('w11','c2','paper','Essay 2 outline',1,'');
  add_('task',[{title:'Return library books',due:T,est:20},{title:'Finish problem set 3',due:T,est:60,pri:2,course:'c0',sub:[{t:'Questions 1 to 4',d:1},{t:'Questions 5 to 8'},{t:'Check units'}]},{title:'Email lab about Friday',due:T,est:10,time:'16:15'},{title:'Buy winter gloves',due:add(T,2)},{title:'Renew ID card',due:add(T,-3),est:30},{title:'Sort photos',due:''},{title:'Water the plants',due:add(T,1),rep:'weekly',est:5},{title:'Laundry',due:T,done:T}]);s.day[T].top=['x1','x0'];
  add_('event',[{title:'Lunch with Sam',date:T,time:'12:30',mins:60,color:COL[2],repeat:'none'},{title:'Climbing',date:add(M,-67),time:'18:00',mins:90,color:COL[8],repeat:'weekly'},{title:'Campus job',date:add(M,-70),time:'16:45',mins:120,color:COL[7],repeat:'days',days:[1,3]},{title:'Trip to Chicago',date:add(T,19),color:COL[4],repeat:'none',cd:1}]);
  add_('idea',[{title:'Long walk',mins:60,color:COL[3]},{title:'Dinner with friends',mins:120,color:COL[5]},{title:'My own project',mins:180,color:COL[6]},{title:'Nothing at all',mins:120,color:COL[8]}]);
  add_('goal',[{title:'Save for a spring trip',now:620,target:1000,unit:'$',next:'Move $40 on Friday',area:'Life',by:add(T,70)},{title:'Run 10k',now:7,target:10,unit:'km',next:'Easy 5k on Saturday',area:'Body',by:add(T,40)},{title:'Finish anatomy flashcards',now:180,target:400,unit:'cards',next:'20 cards before bed',area:'Mind',steps:[{t:'Bones',d:1},{t:'Muscles'},{t:'Nerves'}]}]);
  add_('book',[['Circe','Madeline Miller',393],['The Martian','Andy Weir',369],['Educated','Tara Westover',334],['Atomic Habits','James Clear',320],['Pachinko','Min Jin Lee',490],['Piranesi','Susanna Clarke',272],['Deep Work','Cal Newport',296],['Normal People','Sally Rooney',273]].map(([title,author,pages],i)=>({title,author,pages,at:pages,status:'done',done:add(T,-i*9),rating:4+i%2})).concat([{title:'When Breath Becomes Air',author:'Paul Kalanithi',pages:228,at:142,status:'reading'},{title:'The Gene',author:'Siddhartha Mukherjee',pages:592,at:0,status:'want'}]));
  add_('tx',[['Groceries',42,'Food',0],['Coffee',5.5,'Coffee',0],['Bus pass',30,'Transport',1],['Campus job',210,'Income',3,1],['Lab notebook',12,'Study',4],['Cinema',14,'Fun',5],['Soup and bread',11,'Food',6],['Phone',25,'Home',8],['Groceries',38,'Food',34],['Shoes',62,'Shopping',38],['Coffee',9,'Coffee',41],['Bus pass',30,'Transport',45]].map(([what,amt,cat,i,inc])=>({what,amt,cat,date:add(T,-i),inc:!!inc})));
  add_('bill',[{what:'Music',amt:6,cat:'Fun',day:28},{what:'Phone plan',amt:25,cat:'Home',day:30}]);
  add_('note',[{text:'Packing list\n[x] Charger\n[ ] Passport\n[ ] Warm socks',color:COL[2],pin:true},{text:'Gift ideas\nPottery class, good tea\n#family',color:COL[5]},{text:'Ask Dr. Lee about summer lab spots\n#school',color:COL[0]}]);
  add_('pin',[{title:'See the northern lights',next:'Price a February weekend',progress:35,color:COL[3]},{title:'Swim across the bay',next:'Two pool sessions a week',progress:60,color:COL[0]},{title:'Cook ten family recipes',next:'Ask for the biryani one',progress:20,color:COL[2]}]);
  return s}
const STARTERS=[{name:'Drink water',icon:'drop',color:COL[0],area:'Body',link:'water',unit:'glasses',goal:8,step:1},{name:'Move',icon:'pulse',color:COL[1],area:'Body',unit:'min',goal:30,step:10,when:'a',cue:'After my last class',tiny:'A ten minute walk'},{name:'Sleep',icon:'moon',color:COL[6],area:'Body',link:'sleep',unit:'hours',goal:8,step:.5},{name:'Breathe',icon:'wind',color:COL[8],area:'Mind',link:'breathe',unit:'min',goal:3,step:1,when:'m',cue:'After I sit down at my desk',tiny:'Three slow breaths'},{name:'Read',icon:'book',color:COL[7],area:'Mind',link:'read',unit:'pages',goal:15,step:5,when:'e',cue:'After I get into bed',tiny:'One page'},{name:'Deep work',icon:'laptop',color:COL[0],area:'Mind',unit:'min',goal:90,step:30,foc:true,when:'a'},{name:'Skincare',icon:'spark',color:COL[5],area:'Body',goal:1,when:'m',cue:'After I brush my teeth'},{name:'Journal',icon:'pen',color:COL[2],area:'Mind',link:'journal',goal:1,when:'e'},{name:'Call family',icon:'phone',color:COL[1],area:'Life',goal:1,weekly:true},{name:'No spend day',icon:'coin',color:COL[3],area:'Life',goal:1},{name:'Steps',icon:'foot',color:COL[3],area:'Body',unit:'steps',goal:8000,step:1000},{name:'Tidy 10 minutes',icon:'home',color:COL[4],area:'Life',unit:'min',goal:10,step:10,when:'e',tiny:'Put away five things'}];
