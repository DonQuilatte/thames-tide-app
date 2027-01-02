// Keeps the app's own files on the phone, so it opens with no signal. Data requests are left alone.
const CACHE="thames-tide-18",FILES=["./","index.html","tide.css?v=18","tides.js?v=18","app.js?v=18","widget.js?v=18","flood.js?v=18","words.js?v=18","river.js?v=18","coming.js?v=18","river-data.js?v=18","guests.js?v=18","scenery.js?v=18","illustration.js?v=18","map.js?v=18","replay.js?v=18","don.png","maker.jpg","manifest.webmanifest","icon-180.png","icon-192.png"];
importScripts("river-data.js?v=18");
for(const station of Object.values(RIVER_DATA.bridges))FILES.push("rise/rise-"+station+".png");
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("index.html"))));
});
