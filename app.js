// Runs the Thames Tide widget code as a web app. A tap runs the same buttons and links as on the phone widget.
var widget;
const $id=x=>document.getElementById(x);
const node=type=>(...args)=>({type,args});
const[ZStack,VStack,HStack,WidgetText,Icon,Gauge,Link,Rectangle,Canvas,Button]=["ZStack","VStack","HStack","Text","Icon","Gauge","Link","Rectangle","Canvas","Button"].map(node);
const claude={ask:async()=>{throw new Error("no text")}};
const disk={get(k,d){try{return JSON.parse(localStorage.getItem("tide."+k))??d}catch{return d}},set(k,v){try{localStorage.setItem("tide."+k,JSON.stringify(v))}catch{}}};
const kept=disk.get("kept",{}),storage={get:(k,d)=>kept[k]??d,set:(k,v)=>{kept[k]=v;disk.set("kept",kept)},remove:k=>{delete kept[k]}};
var VIEW={phase:0,yaw:0};
const BRIDGES=[["Hammersmith Bridge","Hammersmith"],["Kew Bridge","Kew"],["Chelsea Bridge","Chelsea"],["London Bridge","London Bridge"]];
const SIZES={extraLarge:[342,554],extraWide:[742,358]};
const states=disk.get("states",{});
let bridge=disk.get("bridge","Hammersmith Bridge"),crime=disk.get("crime",false),wild=disk.get("wild",false),family="extraLarge",art,scale=1,loading=0,fix=disk.get("fix",null),problem="";
if(!BRIDGES.some(b=>b[0]===bridge))bridge=BRIDGES[0][0];
const fresh=f=>f&&Date.now()-(TIDE_EPOCH+f.at*HOUR)<5*24*HOUR?f:null;
const apple=/iPhone|iPad|Macintosh/.test(navigator.userAgent),phoneApple=/iPhone|iPad/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1,android=/Android/.test(navigator.userAgent);
const installed=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const context=()=>({state:Object.assign(states[bridge]??={d:null,view:null,zoom:null},{seen:!!kept.creditSeen}),family,width:SIZES[family][0],height:SIZES[family][1],now:Date.now(),locale:"en-GB",timeZone:"Europe/London",
  units:{temperature:"celsius",system:"uk",hours:24},settings:{option:bridge+(crime&&wild?" · Crime + Wildlife":crime?" · Crime":wild?" · Wildlife":"")}});
// The tide reply is worked out here, so it is there with no signal too.
const tideFetch=async id=>{const body=tideReply(id,Date.now(),fresh(fix));return{ok:true,status:200,json:async()=>body}};
let offLine=false;const netFetch=window.fetch.bind(window);
window.fetch=(url,o)=>offLine?Promise.reject(new Error("later")):netFetch(url,{signal:AbortSignal.timeout?.(15000),...o});
const save=()=>disk.set("states",Object.fromEntries(Object.entries(states).map(([k,s])=>[k,{...s,view:null}])));
const canvasOf=n=>{if(!n||typeof n!=="object")return null;if(n.type==="Canvas")return n;for(const a of n.args??[]){const hit=Array.isArray(a)?a.map(canvasOf).find(Boolean):canvasOf(a);if(hit)return hit}return null};
const elsewhere=url=>!apple&&url.startsWith("https://maps.apple.com")?"https://www.google.com/maps":!apple&&url.startsWith("https://weather.apple.com")?"https://www.bbc.co.uk/weather/2643743":url;
function paint(){
  const el=$id("view"),k=Math.min(4,Math.max(2,devicePixelRatio||1)*scale),[w,h]=SIZES[family],W=Math.round(w*k),H=Math.round(h*k);
  if(el.width!==W||el.height!==H){el.width=W;el.height=H}
  const c=el.getContext("2d"),fill=CanvasRenderingContext2D.prototype.fillText.bind(c);
  c.fillText=(s,x,y,max)=>{const wide=max?c.measureText(s).width:0;if(!max||wide<=max)return fill(s,x,y);c.save();c.translate(x,y);c.scale(max/wide,max/wide);fill(s,0,0);c.restore()};
  c.save();c.setTransform(k,0,0,k,0,0);art(c,w,h);c.restore();
}
function draw(){
  const root=widget.render(context()),drawing=canvasOf(root),box=$id("taps"),[w,h]=SIZES[family],focus=[...box.children].indexOf(document.activeElement);
  syncScene();art=drawing.args[1];const el=$id("view");el.setAttribute("aria-label",drawing.args[0].label);
  el.style.width=$id("river").style.width=w*scale+"px";el.style.height=$id("river").style.height=h*scale+"px";
  box.replaceChildren(...root.args.flat().filter(n=>n?.type==="Link"||n?.type==="Button").map(n=>{
    const link=n.type==="Link",p=n.args.find(a=>a?.offset),size=n.args.find(a=>a?.type==="Rectangle").args[0],t=document.createElement(link?"a":"button");
    if(link){t.href=elsewhere(n.args[0]);t.target="_blank";t.rel="noopener"}
    else t.onclick=()=>{const ctx=context(),{action,args}=n.args[0];widget.actions[action](ctx,args);if(ctx.state.seen){kept.creditSeen=true;disk.set("kept",kept)}save();draw()};
    t.setAttribute("aria-label",p.label);
    Object.assign(t.style,{left:p.offset.x*scale+"px",top:p.offset.y*scale+"px",width:size.width*scale+"px",height:size.height*scale+"px"});
    return t}));

  VIEW.rect=null;paint();
  if(VIEW.rect){
    const {x,y,w,h}=VIEW.rect,b=document.createElement("button");
    b.className="expandRiver";b.setAttribute("aria-label","Expand river map");b.onclick=openAtlas;
    Object.assign(b.style,{left:x*scale+"px",top:y*scale+"px",width:w*scale+"px",height:h*scale+"px"});
    box.querySelectorAll('[aria-label="Nearby"]').forEach(e=>e.remove());
    box.prepend(b);
  }
  trimNearby();
  if(focus>=0)box.children[Math.min(focus,box.children.length-1)]?.focus();
}
function fit(){
  family="extraLarge";scale=($id("chartClip").clientWidth||342)/342;
  if(art)draw();
}
function say(){
  const f=fresh(fix),old=f&&(Date.now()-(TIDE_EPOCH+f.at*HOUR))/HOUR;
  $id("note").textContent=problem||(f&&old<7?"Estimates, checked against today’s gauge.":"Estimated tides. No recent gauge check.");
}
async function load(){
  const mine=bridge,serial=++loading,ctx=context();asking=!answered.has(mine);showFlood();ctx.state={...ctx.state};problem="";
  try{
    // The tide needs no reply from anyone, so it shows first. Weather, notices and wildlife follow.
    const first=context();first.state={...first.state};offLine=true;const ready=widget.load(first);offLine=false;await ready;
    if(serial!==loading||mine!==bridge)return;
    const s=states[mine],{t0,h,ext}=first.state.d;s.d=s.d?{...s.d,t0,h,ext}:{...first.state.d,ft:null};draw();
    await widget.load(ctx);if(serial!==loading||mine!==bridge)return;states[mine]={...ctx.state,view:states[mine]?.view??null,zoom:states[mine]?.zoom??null};save();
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
  bridge=name;$id("location").value=name;disk.set("bridge",name);context().state.view=null;
  for(const b of $id("places").children)if(b.dataset.bridge)b.setAttribute("aria-pressed",b.dataset.bridge===name);
  draw();load();
}
let installPrompt=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$id("how").textContent="Add it";});
function start(){const target=Number(new URLSearchParams(location.search).get("place"));if(location.search.includes("place=")&&BRIDGES[target])bridge=BRIDGES[target][0];
  $id("places").append(...BRIDGES.map(([name,label])=>{const b=document.createElement("button");b.textContent=label;b.dataset.bridge=name;b.setAttribute("aria-pressed",name===bridge);b.onclick=()=>choose(name);return b}),
    Object.assign(document.createElement("button"),{textContent:"More",onclick:()=>$id("more").showModal()}));
  $id("location").append(...BRIDGES.map(([name])=>new Option(name,name)));$id("location").value=bridge;$id("location").onchange=e=>{choose(e.target.value);scrollTo(0,0)};
  $id("crime").checked=crime;$id("wild").checked=wild;
  $id("crime").onchange=e=>{crime=e.target.checked;disk.set("crime",crime);load()};
  $id("wild").onchange=e=>{wild=e.target.checked;disk.set("wild",wild);load()};
  $id("ios").hidden=!phoneApple;$id("android").hidden=!android;$id("desk").hidden=phoneApple||android;
  $id("done").onclick=()=>$id("more").close();
  $id("more").onclick=e=>{if(e.target===$id("more"))$id("more").close()};
  $id("add").hidden=installed()||!(phoneApple||android)||disk.get("later",0)>Date.now()-30*24*HOUR;
  $id("later").onclick=()=>{disk.set("later",Date.now());$id("add").hidden=true};
  // Only Chrome on Android lets a page ask to be added. An iPhone never does, so it gets the steps.
  const install=$id("install"),safari=/Safari\//.test(navigator.userAgent)&&!/CriOS|FxiOS|EdgiOS|OPT\/|DuckDuckGo|GSA\//.test(navigator.userAgent);
  $id("notSafari").hidden=$id("copyLink").hidden=!phoneApple||safari;
  $id("howMore").hidden=installed();
  $id("howMore").onclick=$id("how").onclick=async()=>{$id("more").close();if(!installPrompt)return install.showModal();installPrompt.prompt();const r=await installPrompt.userChoice;installPrompt=null;if(r.outcome==="accepted")$id("add").hidden=true};
  $id("gotIt").onclick=()=>install.close();
  install.onclick=e=>{if(e.target===install)install.close()};
  $id("copyLink").onclick=async e=>{try{await navigator.clipboard.writeText(location.origin+location.pathname);e.target.textContent="Copied"}catch{e.target.textContent=location.host+location.pathname}};
  addEventListener("appinstalled",()=>{$id("add").hidden=true});
  fit();draw();load().then(readGauge);
  addEventListener("resize",fit);
  const refresh=()=>{if(document.visibilityState==="visible"){load().then(readGauge)}};
  document.addEventListener("visibilitychange",refresh);setInterval(refresh,30*6e4);
  setInterval(()=>{if(document.visibilityState==="visible"){draw();say()}},6e4);
  // The water moves only while the app is in view.
  setInterval(()=>{if(!still.matches&&document.visibilityState==="visible"&&art&&!playback){VIEW.phase=(VIEW.phase+.03)%1;paint()}},100);
  if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
}
