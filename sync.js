// Optional: keep phone and laptop in step through a secret gist in the owner's own GitHub account.
// The planner is compressed and encrypted here with a passphrase that never leaves the device.
const SY={on:false,state:'',at:0,busy:false,t:0,key:null,salt:null,token:'',gist:'',poll:0},GF='lakeday-sync.json',API='https://api.github.com/gists';
const b64=u=>{let s='';const a=new Uint8Array(u);for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const pipe=async(d,z)=>new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(z)).arrayBuffer());
async function makeKey(pass,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function lock(o){const iv=crypto.getRandomValues(new Uint8Array(12)),z=await pipe(new TextEncoder().encode(JSON.stringify(o)),new CompressionStream('gzip'));return JSON.stringify({app:'lakeday',v:1,salt:b64(SY.salt),iv:b64(iv),data:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},SY.key,z))})}
async function unlock(s){const o=typeof s==='string'?JSON.parse(s):s;return JSON.parse(new TextDecoder().decode(await pipe(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(o.iv)},SY.key,un64(o.data)),new DecompressionStream('gzip'))))}
async function gh(u,o={}){const r=await fetch(u,{...o,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+SY.token,...(o.body?{'Content-Type':'application/json'}:{})}});if(!r.ok)throw{code:r.status};return r.json()}
const gistText=async g=>{const f=g.files?.[GF];if(!f)throw{code:404};if(!f.truncated)return f.content;const r=await fetch(f.raw_url,{cache:'no-store'});if(!r.ok)throw{code:r.status};return r.text()};
// Newest wins, item by item; days and settings merge part by part. Returns true if the other side is missing something.
function merge(o){let ahead=false;const D=o.dead||{};
  for(const k in D)if(!(dead[k]>=D[k]))dead[k]=D[k];for(const k in dead)if(!(D[k]>=dead[k]))ahead=true;
  for(const t of TYPES){const A=real[t],B=o.S?.[t]||{};for(const id of new Set([...Object.keys(A),...Object.keys(B)])){if(!/^[\w.-]+$/.test(id))continue;const a=A[id],b=B[id],k=t+'/'+id,gone=dead[k]||0;let m;
      if(!a)m=b;else if(!b){m=a;ahead=true}else if(PARTS[t]){m={...a,_f:{...a._f}};for(const f of new Set([...Object.keys(a),...Object.keys(b)])){if(f[0]==='_'||f==='id')continue;const x=a._f?.[f]||0,y=b._f?.[f]||0;if(y>x||(!(f in a)&&!x)){if(f in b)m[f]=b[f];else delete m[f];m._f[f]=y}else if(x>y||!(f in b))ahead=true}m._u=Math.max(a._u||0,b._u||0)}
      else if((b._u||0)>(a._u||0))m=b;else{m=a;if((a._u||0)>(b._u||0))ahead=true}
      if(m&&(m._u||0)<gone)delete A[id];else if(m)A[id]=m}}
  const old=Date.now()-120*864e5;for(const k in dead)if(dead[k]<old)delete dead[k];return ahead}
const SYE={401:'GitHub didn’t accept that token. Make a new one and try again.',403:'GitHub refused. Check that the token has the gist permission.',404:'The synced copy is gone from GitHub. Turn sync off and on again.',pass:'That passphrase doesn’t open the synced copy. Use the one from your other device.'};
async function syncNow(quiet){if(!SY.on||SY.busy||demo)return;SY.busy=true;if(!quiet){SY.state='busy';paintSoon()}
  try{const was=savedAt;let o;const g=await gh(API+'/'+SY.gist),s=await gistText(g);try{o=await unlock(s)}catch(e){throw{code:'pass'}}
    const before=JSON.stringify(real),ahead=merge(o);if(JSON.stringify(real)!==before){ver++;savedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(pack()))}catch(e){}store();if(!demo)S=real;paintSoon()}
    if(ahead)await gh(API+'/'+SY.gist,{method:'PATCH',body:JSON.stringify({files:{[GF]:{content:await lock(pack())}}})});SY.state='ok';SY.at=Date.now();SY.need=savedAt>was&&!ahead?SY.need:false}
  catch(e){SY.state=SYE[e?.code]?String(e.code):'net'}
  SY.busy=false;paintSoon()}
const dirty=()=>{if(!SY.on)return;SY.need=true;clearTimeout(SY.t);SY.t=setTimeout(()=>syncNow(true),4000)};
async function startSync(){if(!idb)return;try{const c=await req(box('kv').get('sync'));if(c){Object.assign(SY,c,{on:true});syncNow(true)}}catch(e){}
  clearInterval(SY.poll);SY.poll=setInterval(()=>{if(!document.hidden)syncNow(true)},60000)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow(true);else if(SY.need)syncNow(true)});addEventListener('online',()=>syncNow(true));
async function joinSync(token,pass){Object.assign(SY,{token,gist:'',on:false});let l;
  for(let p=1;p<6&&!SY.gist;p++){l=await gh(API+'?per_page=100&page='+p);SY.gist=l.find(g=>g.files?.[GF])?.id||'';if(l.length<100)break}
  if(SY.gist){const s=await gistText(await gh(API+'/'+SY.gist));SY.salt=un64(JSON.parse(s).salt);SY.key=await makeKey(pass,SY.salt);try{await unlock(s)}catch(e){throw{code:'pass'}}}
  else{SY.salt=crypto.getRandomValues(new Uint8Array(16));SY.key=await makeKey(pass,SY.salt);SY.gist=(await gh(API,{method:'POST',body:JSON.stringify({description:'Lakeday sync (encrypted)',public:false,files:{[GF]:{content:await lock(pack())}}})})).id}
  await req(box('kv','readwrite').put({token,gist:SY.gist,key:SY.key,salt:SY.salt},'sync'));SY.on=true;await syncNow()}
async function leaveSync(){Object.assign(SY,{on:false,token:'',gist:'',key:null,state:''});clearTimeout(SY.t);await req(box('kv','readwrite').delete('sync')).catch(()=>{});paintSoon()}
