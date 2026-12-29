const prefix = 'schreibraum-b2-';
const cacheName = prefix+'v6-quiet-autosave';
const app = ['./','index.html','app.js','style.css','anki.js','anki.css','lessons.js','mastery.js','compare.js',
 'manifest.webmanifest','Vazirmatn-Regular.ttf','icon-192.png','icon-512.png'];
const photos = [1,2].flatMap(part=>Array.from({length:33},(_,i)=>part+String(i+101)+'.jpg'));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(app.map(path=>new Request(path,{cache:'reload'})));
 for(let i=0;i<photos.length;i+=6)await cache.addAll(photos.slice(i,i+6));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  return await cache.match(req,{ignoreSearch:true})||fetch(req)
 })())
});
