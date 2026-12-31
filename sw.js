// Keeps the app's own files on the phone, so it opens with no signal. Data requests are left alone.
const CACHE="thames-tide-16",FILES=["./","index.html","tide.css?v=16","tides.js?v=16","app.js?v=16","widget.js?v=16","flood.js?v=16","words.js?v=16","river.js?v=16","coming.js?v=16","river-data.js?v=16","guests.js?v=16","scenery.js?v=16","illustration.js?v=16","map.js?v=16","replay.js?v=16","don.png","maker.jpg","manifest.webmanifest","icon-180.png","icon-192.png"];
importScripts("river-data.js?v=16");
for(const station of Object.values(RIVER_DATA.bridges))for(const {years} of RIVER_DATA.horizons)for(const side of ["low","high"])
  FILES.push("rise/rise-"+station+"-"+years+"-"+side+".png");
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("index.html"))));
});
