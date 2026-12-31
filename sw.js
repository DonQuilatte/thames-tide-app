// Keeps the app's own files on the phone, so it opens with no signal. Data requests are left alone.
const CACHE="thames-tide-12",FILES=["./","index.html","tide.css?v=12","tides.js?v=12","app.js?v=12","widget.js?v=12","flood.js?v=12","words.js?v=12","river.js?v=12","coming.js?v=12","scenery.js?v=12","illustration.js?v=12","map.js?v=12","replay.js?v=12","don.png","maker.jpg","manifest.webmanifest","icon-180.png","icon-192.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("index.html"))));
});
