// Keeps the app's own files on the phone, so it opens with no signal. Data requests are left alone.
const CACHE="thames-tide-19",FILES=["./","index.html","tide.css?v=19","tides.js?v=19","app.js?v=19","widget.js?v=19","flood.js?v=19","words.js?v=19","river.js?v=19","coming.js?v=19","river-data.js?v=19","guests.js?v=19","scenery.js?v=19","illustration.js?v=19","map.js?v=19","places.js?v=19","replay.js?v=19","don.png","maker.jpg","manifest.webmanifest","icon-180.png","icon-192.png"];
importScripts("river-data.js?v=19");
for(const station of Object.values(RIVER_DATA.bridges))FILES.push("rise/rise-"+station+".png");
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("index.html"))));
});
