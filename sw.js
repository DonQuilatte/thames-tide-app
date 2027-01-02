// Keeps the app's own files on the phone, so it opens with no signal. Data requests are left alone.
// A new version checks each picture again, but one that did not change is not sent again.
const CACHE="thames-tide-21",FILES=["./","index.html","tide.css?v=21","tides.js?v=21","app.js?v=21","weather.js?v=21","panels.js?v=21","widget.js?v=21","flood.js?v=21","words.js?v=21","river.js?v=21","coming.js?v=21","river-data.js?v=21","guests.js?v=21","scenery.js?v=21","illustration.js?v=21","map.js?v=21","places.js?v=21","replay.js?v=21","don.png","maker.jpg","manifest.webmanifest","icon-180.png","icon-192.png"];
importScripts("river-data.js?v=21");
for(const station of Object.values(RIVER_DATA.bridges))FILES.push("rise/rise-"+station+".png");
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"no-cache"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("thames-tide-")&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("index.html"))));
});
