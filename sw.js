const C='decjan-v5';
const FILES=['./','./index.html','./style.css','./app.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const net=req=>new Promise((ok,no)=>{const t=setTimeout(no,4000);fetch(req.mode==='navigate'?req.url:req,{cache:'no-cache'}).then(r=>{clearTimeout(t);ok(r)},err=>{clearTimeout(t);no(err)})});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;
  e.respondWith(net(e.request).then(res=>{if(res.ok){const copy=res.clone();caches.open(C).then(c=>c.put(e.request,copy))}return res}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))))});
