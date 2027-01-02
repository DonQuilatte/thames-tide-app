// Runs the Thames Tide widget code as a web app. A tap runs the same buttons and links as on the phone widget.
var widget;
const $id=x=>document.getElementById(x);
const node=type=>(...args)=>({type,args});
const[ZStack,VStack,HStack,WidgetText,Icon,Gauge,Link,Rectangle,Canvas,Button]=["ZStack","VStack","HStack","Text","Icon","Gauge","Link","Rectangle","Canvas","Button"].map(node);
const claude={ask:async()=>{throw new Error("no text")}};
const disk={get(k,d){try{return JSON.parse(localStorage.getItem("tide."+k))??d}catch{return d}},set(k,v){try{localStorage.setItem("tide."+k,JSON.stringify(v))}catch{}}};
const kept=disk.get("kept",{}),storage={get:(k,d)=>kept[k]??d,set:(k,v)=>{kept[k]=v;disk.set("kept",kept)},remove:k=>{delete kept[k]}};
var VIEW={phase:0,yaw:0};
const BRIDGES=[["Hammersmith Bridge","Hammersmith"],["Kew Bridge","Kew"],["Chelsea Bridge","Chelsea"],["London Bridge","London Bridge"],
  ["Albert Bridge","Albert Bridge"],["North Woolwich","North Woolwich"],["Erith","Erith"],["Tilbury","Tilbury"],["Gravesend","Gravesend"],["Coryton","Coryton"],["Southend-on-Sea","Southend-on-Sea"],["Sheerness","Sheerness"]];
const states=disk.get("states",{});
let bridge=disk.get("bridge","Hammersmith Bridge"),crime=disk.get("crime",false),wild=disk.get("wild",false),riverOn=disk.get("river",true),screen=null,scale=1,loading=0,fix=disk.get("fix",null),problem="";
if(!BRIDGES.some(b=>b[0]===bridge))bridge=BRIDGES[0][0];
const fresh=f=>f&&Date.now()-(TIDE_EPOCH+f.at*HOUR)<5*24*HOUR?f:null;
const apple=/iPhone|iPad|Macintosh/.test(navigator.userAgent),phoneApple=/iPhone|iPad/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1,android=/Android/.test(navigator.userAgent);
const installed=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
// What the iPhone's drawing code asks of an app: a place, a size, a time and what is known. `name` is the screen: null, "tides" or "near".
const idOf=name=>phone.PLACES[name].id,mapped=name=>phone.kit.mapped(idOf(name));
function contextFor(name,now=Date.now()){
  // Without a map there is little on Nearby, so its picture is shorter, as in the app.
  const short=name==="near"&&!mapped(bridge),family=name==="tides"||short?"large":"extraLarge",d=states[bridge]?.d??null;
  return {water:true,state:{d,view:name?{name,spot:idOf(bridge)+family,at:now}:null,seen:!!kept.creditSeen},family,width:342,height:name==="tides"?290:short?358:554,now,locale:"en-GB",timeZone:"Europe/London",
    units:{temperature:"celsius",system:"uk",hours:24},settings:{option:bridge+(crime&&wild?" · Both":crime?" · Crime":wild?" · Wildlife":"")}};
}
const context=()=>contextFor(screen);
// The tides are worked out here, so they are there with no signal too.
function tidesAt(id,now,from){
  const minutes=t=>Math.round(Date.parse(t)/60000),r=tideReply(id,now,from),h=r.tidalHeightOccurrenceList;
  return {t0:minutes(h[0].dateTime),h:h.map(x=>Math.round(100*x.height)),ext:r.tidalEventList.map(x=>[minutes(x.dateTime),Math.round(100*x.height),x.eventType?-1:1]),at:Math.round(now/60000)};
}
const withTides=(name,d)=>({w:null,s:[],a:null,fc:null,ft:null,fl:null,f:null,n:null,z:null,o:null,b:null,...d,...tidesAt(idOf(name),Date.now(),fresh(fix))});
// The iPhone app also asks ADMIRALTY and the port. The first needs a key of one's own, and the second does not let a web page read it.
const netFetch=window.fetch.bind(window);
// The drawing code asks for its forecast as the iPhone app does, and weather.js answers with that of MET Norway.
window.fetch=(url,o)=>/open-meteo/.test(url)?forecast(url):/admiralty|pla\.co\.uk/.test(url)?Promise.resolve(new Response("",{status:404})):netFetch(url,{signal:AbortSignal.timeout?.(15000),...o});
const save=()=>disk.set("states",states);
const canvasOf=n=>{if(!n||typeof n!=="object")return null;if(n.type==="Canvas")return n;for(const a of n.args??[]){const hit=Array.isArray(a)?a.map(canvasOf).find(Boolean):canvasOf(a);if(hit)return hit}return null};
const elsewhere=url=>!apple&&url.startsWith("https://maps.apple.com")?"https://www.google.com/maps/search/?api=1&query="+phone.PLACES[bridge].mid.join(","):url;
function go(name){
  if(playback)endDay();
  if(name==="near"){kept.creditSeen=true;disk.set("kept",kept)}
  screen=name;draw();
}
let toldScreen=null;
function draw(){
  const ctx=playback?playback.ctx:context(),ms=shownTime(),near=screen==="near",w=342;
  let map=null;
  VIEW=viewFor(ms,{part:"frame",viewport:b=>{map=b}});
  const root=widget.render(ctx),drawing=canvasOf(root),h=VIEW.height??ctx.height;
  const model=playback?.model??phone.factsOf(ctx);
  model.chip=!screen;model.river=riverOn;
  window.bridgeDisplay={model,detail:screen};syncScene();
  const el=$id("view"),k=scale*Math.min(3,Math.max(1,devicePixelRatio||1)),c=tapCanvas(el,w,h,k);
  c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h);drawing.args[1](c,w,h);VIEW={};
  el.setAttribute("aria-label",drawing.args[0].label);
  el.style.width=w*scale+"px";el.style.height=h*scale+"px";
  // The height and the place are in the scene, so the picture under it starts at its map. A replay shows only the map.
  const river=$id("river"),top=screen?0:map?.y??94;
  river.style.marginTop=-top*scale+"px";river.style.width=w*scale+"px";river.style.height=(playback?(map?map.y+map.h:top):h)*scale+"px";
  const pane=$id("map");Object.assign(pane.style,{left:map?map.x*scale+"px":0,top:map?map.y*scale+"px":0,width:map?map.w*scale+"px":0,height:map?map.h*scale+"px":0});pane.hidden=!map;
  river.classList.toggle("near",near);$id("zoomPill").hidden=$id("expand").hidden=!map;
  if(map){$id("zoomPill").style.top=(map.y+(map.y<60?14:6))*scale+"px";$id("expand").style.top=(map.y+map.h)*scale-52+"px"}
  if(toldScreen!==screen+bridge){toldScreen=screen+bridge;pagePane.reset()}
  $id("chartClip").hidden=!!playback&&!map;
  if(map)pagePane.show(model,map,scale,ms);else{pagePane.model=pagePane.box=null;pagePane.key="";pagePane.crews=null}
  putTaps(root,ctx,map);showFeature(map);
  if(atlas.open)drawAtlas();
}
// The buttons and links are where the drawing has them. In the app a list opens a sheet, and so it does here.
function putTaps(root,ctx,map){
  const box=$id("taps"),focus=[...box.children].indexOf(document.activeElement),nodes=root.args.flat().filter(n=>n?.type==="Link"||n?.type==="Button").map(n=>{
    const p=n.args.find(a=>a?.offset),{width,height}=n.args.find(a=>a?.type==="Rectangle").args[0];
    return {label:p.label,x:p.offset.x,y:p.offset.y,width,height,url:n.type==="Link"?n.args[0]:null};
  });
  const lists=()=>phone.lists(ctx,nodes),ACTS={"Back":()=>go(null),"Weather source":()=>openSheet({...WEATHER,rows:forecastAge()}),"Wildlife source":()=>openSheet(lists().wildlife),"Crime data source":()=>openSheet(lists().crime),"Water source":()=>openSheet(lists().water),"Donkey. Made by DonQ. Credits and sources":()=>openSettings("credits")};
  const names={"Weather source":"Conditions, details","Wildlife source":"Wildlife sightings, details","Crime data source":"Crime reports, details","Water source":"Water, details"};
  const shown=screen||!map?nodes.filter(n=>screen||n.y+n.height>94):[{label:"Nearby",x:8,y:map.y,width:78,height:44,act:()=>go("near")}];
  box.replaceChildren(...shown.map(n=>{
    const act=n.act??ACTS[n.label],t=document.createElement(act?"button":"a");
    if(act)t.onclick=act;else{t.href=elsewhere(n.url);t.target="_blank";t.rel="noopener"}
    if(n.width===n.height&&!act)t.className="round";
    t.setAttribute("aria-label",names[n.label]??(n.label==="Open in Apple Maps"&&!apple?"Open in Google Maps":n.label));
    Object.assign(t.style,{left:n.x*scale+"px",top:n.y*scale+"px",width:n.width*scale+"px",height:n.height*scale+"px"});
    return t}));
  if(focus>=0)box.children[Math.min(focus,box.children.length-1)]?.focus();
}
const fit=()=>draw();
function say(){
  const f=fresh(fix),old=f&&(Date.now()-(TIDE_EPOCH+f.at*HOUR))/HOUR;
  $id("note").textContent=problem||(f&&old<7?"Estimates, checked against today’s gauge.":"Estimated tides. No recent gauge check.");
}
async function load(){
  const mine=bridge,serial=++loading;asking=!answered.has(mine);showFlood();problem="";
  try{
    // The tide needs no reply from anyone, so it shows first. Weather, notices and wildlife follow.
    states[mine]={d:withTides(mine,states[mine]?.d)};draw();
    const ctx=contextFor(null);await widget.load(ctx);
    if(serial!==loading||mine!==bridge)return;
    states[mine]={d:withTides(mine,ctx.state.d)};save();
    if(!navigator.onLine)problem="No signal. Tides still work, weather may be old."}
  catch(e){console.error(e);problem="The tide could not be worked out. Close the app and open it again."}
  if(serial===loading){asking=false;answered.add(mine)}
  draw();say();
}
async function readGauge(){
  if(fix&&Date.now()-(fix.read??0)<15*6e4)return;
  try{const r=await fetch(GAUGE,{signal:AbortSignal.timeout?.(20000)});if(!r.ok)return;const f=gaugeCheck((await r.json()).items??[]);if(f){fix={...f,read:Date.now()};disk.set("fix",fix);await load()}}catch{}
}
function choose(name){
  if(playback)endDay();
  bridge=name;aboutPlace();for(const p of PICKERS)$id(p).value=name;disk.set("bridge",name);
  draw();load();
}
const PICKERS=["location","place"],SHARED="https://donquilatte.github.io/thames-tide-app/";
// What Settings says about a place with a river map, and about one without.
function aboutPlace(){
  const map=mapped(bridge);
  $id("placeFoot").textContent=map?"The tide and the map are for this place.":"The tides, weather and flood notices are for this place. It has no river map yet.";
  $id("layers").disabled=!map;
  $id("layersFoot").textContent=map?"Tap a marker for details. Drag the map to move it, pinch to zoom, or tap it to fill the screen.":"These show only at places with a river map.";
}
// How this browser keeps a page as an app. None of them makes a widget from a page.
const agent=navigator.userAgent,macSafari=/Macintosh/.test(agent)&&!phoneApple&&/Version\/(\d+)[^ ]* Safari\//.test(agent)&&!/Chrome|Chromium|Edg|OPR/.test(agent);
const KEEP=phoneApple?"ios":android?"android":macSafari?"dock":/Edg\//.test(agent)?"edge":/Chrome\//.test(agent)?"chrome":"other";
// Settings, with the credits and the licence as pages inside it.
function openSettings(page="settings"){
  for(const name of ["settings","credits","licence"])$id(name+"Page").hidden=name!==page;
  $id("creditsBack").hidden=page==="settings";
  $id("mt").textContent={settings:"Settings",credits:"Credits and sources",licence:"Licence agreement"}[page];
  if(!$id("more").open)$id("more").showModal();
  $id("moreBody").scrollTop=0;
}
// On first use, a screen in place of the app. Nothing loads before the person agrees, and the answer stays on this device.
// Change AGREE_TO, here and in the iPhone app's Licence.swift, only when the terms change in a way that matters.
const AGREE_TO="2026-12-31";
function welcome(begin){
  const box=$id("welcome");
  if(disk.get("agreed","")===AGREE_TO){box.remove();return begin()}
  const rest=[...document.body.children].filter(e=>e!==box&&!/^(DIALOG|SCRIPT)$/.test(e.tagName));
  rest.forEach(e=>e.inert=true);box.hidden=false;box.focus();
  $id("terms").onclick=()=>{openSettings("licence");$id("creditsBack").hidden=true};
  $id("done").onclick=()=>$id("more").close();
  $id("agree").onclick=()=>{disk.set("agreed",AGREE_TO);rest.forEach(e=>e.inert=false);box.remove();scrollTo(0,0);begin()};
}
let installPrompt=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$id("how").textContent="Add it";$id("addNow").hidden=false;});
function start(){const target=Number(new URLSearchParams(location.search).get("place"));if(location.search.includes("place=")&&BRIDGES[target])bridge=BRIDGES[target][0];
  for(const p of PICKERS){for(const [title,has] of [["With a river map",true],["Tides only",false]]){const g=Object.assign(document.createElement("optgroup"),{label:title});g.append(...BRIDGES.filter(b=>mapped(b[0])===has).map(([name,label])=>new Option(p==="place"?name:label,name)));$id(p).append(g)}$id(p).value=bridge;$id(p).onchange=e=>{choose(e.target.value);scrollTo(0,0)}}
  // The device's own share sheet. A browser without one copies the link.
  $id("share").onclick=async()=>{
    const say=text=>{const el=$id("share").lastElementChild;el.textContent=text;setTimeout(()=>{el.textContent="Share with a friend"},4000)};
    if(navigator.share)try{return await navigator.share({title:"Tidal Affairs",text:"Tide times for the Thames, with a donkey.",url:SHARED})}catch(e){if(e.name==="AbortError")return}
    try{await navigator.clipboard.writeText(SHARED);say("Link copied")}catch{say(SHARED.replace("https://",""))}
  };
  $id("options").onclick=()=>openSettings();$id("credits").onclick=()=>openSettings("credits");$id("licence").onclick=$id("terms2").onclick=()=>openSettings("licence");aboutPlace();$id("creditsBack").onclick=()=>openSettings();
  $id("crime").checked=crime;$id("wild").checked=wild;
  $id("crime").onchange=e=>{crime=e.target.checked;disk.set("crime",crime);load()};
  $id("wild").onchange=e=>{wild=e.target.checked;disk.set("wild",wild);load()};
  for(const kind of ["ios","android","dock","edge","chrome","other"])$id(kind).hidden=kind!==KEEP;
  // Safari has had Add to Dock since version 17.
  $id("oldSafari").hidden=!(macSafari&&Number(agent.match(/Version\/(\d+)/)[1])<17);
  $id("done").onclick=()=>$id("more").close();
  $id("add").hidden=installed()||!(phoneApple||android)||disk.get("later",0)>Date.now()-30*24*HOUR;
  $id("later").onclick=()=>{disk.set("later",Date.now());$id("add").hidden=true};
  // Chrome and Edge let a page ask to be added. Safari never does, so it gets the steps.
  const safari=/Safari\//.test(navigator.userAgent)&&!/CriOS|FxiOS|EdgiOS|OPT\/|DuckDuckGo|GSA\//.test(navigator.userAgent);
  $id("notSafari").hidden=!phoneApple||safari;$id("copyLink").hidden=KEEP!=="other"&&(!phoneApple||safari);
  $id("here").hidden=!installed();$id("steps").hidden=installed();
  const ask=async()=>{installPrompt.prompt();const r=await installPrompt.userChoice;installPrompt=null;$id("addNow").hidden=true;$id("how").textContent="Show me how";if(r.outcome==="accepted")$id("add").hidden=true};
  $id("addNow").onclick=ask;
  $id("how").onclick=()=>{if(installPrompt)return ask();openSettings();$id("install").open=true;$id("install").scrollIntoView({block:"start"})};
  $id("copyLink").onclick=async e=>{try{await navigator.clipboard.writeText(location.origin+location.pathname);e.target.textContent="Copied"}catch{e.target.textContent=location.host+location.pathname}};
  addEventListener("appinstalled",()=>{$id("add").hidden=true});
  load().then(readGauge);
  addEventListener("resize",fit);
  const refresh=()=>{if(document.visibilityState==="visible"){load().then(readGauge)}};
  document.addEventListener("visibilitychange",refresh);setInterval(refresh,30*6e4);
  setInterval(()=>{if(document.visibilityState==="visible"){draw();say()}},6e4);
  if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
}

// Each entry keeps the short caption visible with its original reference one tap away.
function riverCredits(){
  const text=(tag,words)=>{const node=document.createElement(tag);node.textContent=words;return node}
  function source({label,url}){
    const a=text('a',label)
    a.href=url;a.target='_blank';a.rel='noopener';a.className='line'
    return a
  }
  for(const fact of RIVER_DATA.facts){
    const row=document.createElement('details'),caption=document.createElement('summary')
    caption.append(text('b',fact.title),text('span',fact.line))
    row.append(caption,text('p',fact.note),source(fact.source))
    $id('factCredits').append(row)
  }
  for(const note of RIVER_DATA.method)$id('floodCredits').append(text('p',note))
  for(const entry of RIVER_DATA.mapSources)$id('floodCredits').append(source(entry))
}
