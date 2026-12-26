// Keeps a copy of the app so it opens without a connection. Pages come from the network first, so updates arrive by themselves.
const V='lakeday-1',FILES=['./','index.html','style.css','core.js','sky.js','art.js','lake.js','ui.js','sync.js','tools.js','views.js','more.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png',...[400,500,700,800].map(w=>`alegreya-sans-${w}.woff2`)];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lakeday-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(/\.(woff2|png)$/.test(u.pathname))return e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))))});
addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});
