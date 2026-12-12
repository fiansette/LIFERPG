const prefix='life-'+self.registration.scope+'-';
const cacheName=prefix+'v2.2';
const shell=['./','./index.html','./style.css','./app.js','./music-content.js','./music-academy.js','./campaign.js','./views.js','./storage.js','./sync.js','./manifest.json','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
const urls=shell.map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(urls.map(url=>new Request(url,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!urls.includes(e.request.url))return;
  e.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(e.request))||fetch(e.request)));
});
