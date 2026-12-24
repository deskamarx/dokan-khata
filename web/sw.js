const C='dk-v15';
const CORE=['./','index.html','storage.js','catalog.js','assistant.js','assistant.css','polish.js','polish.css','ai.js','fresh.js','fresh.css','teal.js','teal.css','theme.css','theme.js','v6.css','v6.js','webai.js','auth.js','smart.js','hero.webp','img/bulb.webp','img/fan.webp','img/socket.webp','img/panel.webp','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./'))))});
