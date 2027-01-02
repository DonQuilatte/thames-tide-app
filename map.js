// The river map that a finger moves, the full screen, and the sheet of details. The drawing itself is the iPhone's, in widget.js.
const svgIcon=(d,more='')=>'<svg class="ic'+more+'" viewBox="0 0 20 20" aria-hidden="true">'+d+'</svg>'
const PLUS='<path d="M10 4v12M4 10h12"/>',MINUS='<path d="M4 10h12"/>',CROSS='<path d="M5 5l10 10M15 5l-10 10"/>',PLAY='<path class="solid" d="M6 4v12l10-6Z"/>',PAUSE='<path d="M7 5v10M13 5v10" stroke-width="2.6"/>'
// How light it is, in eighths like the app: 0 at night, 1 by day.
function lightNow(ms){const {up,down,m}=sun(ms);return Math.round(clamp((Math.min(m-up,down-m)+32)/64)*8)/8}
const shownTime=()=>playback?playback.time:Date.now()
const ruler=document.createElement('canvas').getContext('2d')
const viewFor=(ms,more)=>({sheets:true,light:lightNow(ms),grow:scale,measure:(s,font)=>{ruler.font=font;return ruler.measureText(s).width},offence:phone.offence,...more})
// The next confirmed event that passes the bridge, in the coming 60 days.
function pinnedEvent(ms){
 if(!eventsOn)return null
 const from=londonDay(ms),last=londonDay(ms+60*864e5),place=BRIDGES.findIndex(b=>b[0]===bridge)
 const e=EVENTS.find(e=>e.sure&&e.day>=from&&e.day<=last&&e.at.includes(place))
 return e?{label:nearDay(e.day)??longDay(e.day,{day:'numeric',month:'short'}),detail:eventDetail(e)}:null
}
const tapCanvas=(c,w,h,k)=>{const W=Math.round(w*k),H=Math.round(h*k);if(c.width!==W||c.height!==H){c.width=W;c.height=H}return c.getContext('2d')}

// Draws one map at a zoom, with the share `at` of it in the middle of a port. Returns the places of its markers there.
function drawGround(c,names,k,model,box,port,z,at,full,ms){
 const area={x:box.x+box.w/2-box.w*z/2,y:box.y+box.h/2-box.h*z/2,w:box.w*z,h:box.h*z},tx=port.w/2-area.x-at[0]*area.w,ty=port.h/2-area.y-at[1]*area.h
 const hits=[],heat=[],event=model.scenario?null:pinnedEvent(ms),month=model.monthFull;let crews=null
 for(const x of [c,names]){x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,x.canvas.width,x.canvas.height);x.setTransform(k,0,0,k,0,0);x.lineCap=x.lineJoin='round';x.translate(tx,ty)}
 const mark=(u,v,dx,dy,width,height,draw,detail,name)=>{
  // Names and markers are on a layer of their own, above the boats.
  hits.push({x:u+dx+tx,y:v+dy+ty,dx,dy,u:(u-area.x)/area.w,v:(v-area.y)/area.h,width,height,detail,name,draw,pen:Object.fromEntries(['font','textAlign','textBaseline','lineJoin','lineCap'].map(k=>[k,c[k]]))})
 }
 VIEW=viewFor(ms,{full,scenario:model.scenario,river:model.river,part:'ground',camera:{z,x:0,y:0},
  crews:(axis,deck,relief)=>{crews={axis:axis.map(([x,y])=>[x+tx,y+ty]),deck:deck.map(([x,y])=>[x+tx,y+ty]),half:6*relief,zoom:z,width:box.w*z}},
  heat:(P,[a,b,n])=>{const [x,y]=P([a,b]),[i,j]=P([a+phone.reach,b]),[m,l]=P([a,b+phone.reach]);heat.push({at:[a,b],n,x:x+tx,y:y+ty,rx:Math.hypot(i-x,m-x),ry:Math.hypot(j-y,l-y)})},
  // The same choice of place as in the app: on the river, away from the bridge, the chip and the key.
  pin:(P,plan,used)=>{
   if(!event)return
   const share=p=>{const [x,y]=P(p);return [(x-area.x)/area.w,(y-area.y)/area.h]},[m,n]=share(plan.bridge[0].map((v,i)=>(v+plan.bridge[1][i])/2))
   const line=plan.flow.flatMap((p,i)=>i?Array.from({length:8},(_,q)=>plan.flow[i-1].map((v,j)=>v+(p[j]-v)*q/8)):[]).map(share)
   const far=([x,y])=>Math.hypot((x-m)*area.w,(y-n)*area.h)/z,free=([x,y])=>x>.14&&x<.86&&y>.18&&y<.8&&!(x<.36&&y<.42)
   const spot=line.filter(free).sort((a,b)=>Math.abs(far(a)-70)-Math.abs(far(b)-70))[0]
   if(!spot)return
   c.font='700 12px system-ui'
   const width=c.measureText(event.label).width+34,x=area.x+spot[0]*area.w,y=area.y+spot[1]*area.h
   mark(x,y,0,0,width+4,26,q=>phone.flag(q,event.label,width),event.detail)
   used.push([x-width/2,y-12,x+width/2,y+12])
  },
  item:(u,v,dx,dy,w,h,draw,what)=>mark(u,v,dx,dy,w*2,h*2,draw,what.river?phone.riverAt(what.river):what.label?null:what.wild?phone.animalAt(what.report):phone.crimeAt(what.report,month),what.label)})
 phone.kit.dress(true,VIEW.light)
 // The app's code draws names and markers where the pen is, so the pen moves to the layer above for them.
 const swap=layered(c)
 phone.kit.map(swap.pen,model,box)
 const put=(sheet,h,x,y)=>swap.to(sheet,()=>{sheet.save();sheet.translate(x,y);Object.assign(sheet,h.pen);h.draw(sheet);sheet.restore()})
 for(const h of hits)put(names,h,h.x-tx,h.y-ty)
 VIEW={}
 return {hits,heat,crews,put}
}
// One pen for more than one sheet of paper: `to` sends what is drawn meanwhile to another.
function layered(c){
 let now=c
 const pen=new Proxy(c,{get:(_,k)=>{const v=now[k];return typeof v==='function'?v.bind(now):v},set:(_,k,v)=>{now[k]=v;return true}})
 return {pen,to:(sheet,f)=>{now=sheet;try{f()}finally{now=c}}}
}
function drawCrews(c,{axis,deck,half,zoom,width},port,light){
 if(axis.length<2)return
 const far=[0];for(let i=1;i<axis.length;i++)far.push(far[i-1]+Math.hypot(axis[i][0]-axis[i-1][0],axis[i][1]-axis[i-1][1]))
 const end=far.at(-1),mid=[(deck[0][0]+deck[1][0])/2,(deck[0][1]+deck[1][1])/2];let least=1/0,centre=0
 for(let i=1;i<axis.length;i++){
  const [x,y]=axis[i-1],dx=axis[i][0]-x,dy=axis[i][1]-y,t=clamp(((mid[0]-x)*dx+(mid[1]-y)*dy)/Math.max(.001,dx*dx+dy*dy)),away=Math.hypot(x+dx*t-mid[0],y+dy*t-mid[1])
  if(away<least){least=away;centre=far[i-1]+(far[i]-far[i-1])*t}
 }
 const point=d=>{let i=far.findIndex(v=>v>=d);i=Math.min(axis.length-1,Math.max(1,i<0?axis.length-1:i));const t=(d-far[i-1])/Math.max(.001,far[i]-far[i-1]);return axis[i-1].map((v,j)=>v+(axis[i][j]-v)*t)}
 const now=still.matches?0:performance.now()/1000,size=Math.min(2.7,port.w/390*Math.sqrt(width/port.w))
 // The bridge is in the picture below, so the crews are cut out where it is.
 const long=Math.max(.001,Math.hypot(deck[1][0]-deck[0][0],deck[1][1]-deck[0][1])),sx=-(deck[1][1]-deck[0][1])/long*half,sy=(deck[1][0]-deck[0][0])/long*half
 c.save();c.beginPath();c.rect(0,0,port.w,port.h);[[0,1],[1,1],[1,-1],[0,-1]].forEach(([i,s],n)=>c[n?'lineTo':'moveTo'](deck[i][0]+s*sx,deck[i][1]+s*sy));c.closePath();c.clip('evenodd')
 for(const [start,way,seats,colour] of [[.28,1,2,'#f89b46'],[.54,-1,4,'#d54437'],[.78,1,2,'#28679e']]){
  const d=centre+width*1.22*(((start+way*now/54)%1+1)%1-.5)
  if(d<6||d>end-6)continue
  const [x,y]=point(d),a=point(d-5),b=point(d+5),pull=Math.sin(now*3.6+start*12),l=8+seats*1.65
  const line=(a,b,x,y,col,w)=>{c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  c.save();c.translate(x,y);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])+(way<0?Math.PI:0));c.translate(0,Math.min(width*.013,12*size));c.scale(size,size);c.globalAlpha=clamp((light-.5)*9);c.lineCap='round'
  for(const s of [-1,1]){line(-5,s*1.6,-l-9,s*4.3,'#ffffff99',.85);line(-l,s*1.3,-l-14,s*2.6,'#ffffff66',.65)}
  c.beginPath();c.moveTo(-l,0);c.quadraticCurveTo(0,-4.4,l,0);c.quadraticCurveTo(0,4.4,-l,0);c.fillStyle='#fff6d8';c.fill();c.strokeStyle='#102b35';c.lineWidth=.9;c.stroke()
  for(let n=0;n<seats;n++){
   const x=(n-(seats-1)/2)*3.8
   for(const s of [-1,1]){line(x,0,x+pull*3,s*6,'#132d38',.68);line(x+pull*2.4,s*5,x+pull*3.5,s*7,'#fff5cb',1.2)}
   line(x-pull*.6,-.75,x-pull*.6,.75,colour,2.5);line(x-.6-pull*.6,0,x-.5-pull*.6,0,'#102535',1.8)
  }
  c.restore()
 }
 c.restore()
}

// A map in the page or on the full screen. It draws itself again only when it has changed; the boats move over it.
class RiverPane{
 constructor(el,full){
  this.el=el;this.full=full;this.z=1;this.at=[.5,.5];this.key='';this.hits=[];this.fingers=new Map()
  this.canvas=el.querySelector('canvas');this.ground=document.createElement('canvas');this.names=document.createElement('canvas')
  this.list=document.createElement('div');this.list.className='marks';el.append(this.list)
  el.addEventListener('pointerdown',e=>this.down(e));el.addEventListener('pointermove',e=>this.move(e))
  for(const n of ['pointerup','pointercancel'])el.addEventListener(n,e=>this.up(e,n==='pointerup'))
  el.addEventListener('wheel',e=>{if(!full&&!e.ctrlKey)return;e.preventDefault();this.zoom(Math.exp(-e.deltaY*(e.ctrlKey?.012:.003)),this.spot(e))},{passive:false})
 }
 show(model,box,k,ms){
  const [w,h]=this.full?[this.el.clientWidth,this.el.clientHeight]:[box.w,box.h]
  if(!w||!h||!(k>0))return
  Object.assign(this,{model,k,ms,port:{w,h},box:this.full?{x:0,y:0,w:Math.max(w,h),h:Math.max(w,h)}:box});this.draw()
 }
 // The part of the map that shows must stay on it.
 hold(){const {box,port,z}=this;this.at=this.at.map((v,i)=>{const half=(i?port.h/box.h:port.w/box.w)/z/2;return half>=.5?.5:Math.min(1-half,Math.max(half,v))})}
 draw(){
  if(!this.model)return
  this.hold()
  const {model:m,box,port,z,at,k,ms,full}=this,light=lightNow(ms),px=k*Math.min(3,devicePixelRatio||1)
  const key=JSON.stringify([m.geo,m.height==='–',m.level.toFixed(2),m.current?.bars,m.current?.out,m.layers,m.month,m.spots?.length,m.animals,m.chip,m.calm,!!m.alert,!!m.scenario,!!m.river,box,port,z,at,px,light,pinnedEvent(ms)?.label])
  if(key!==this.key){
   this.key=key
   const c=tapCanvas(this.ground,port.w,port.h,px),n=tapCanvas(this.names,port.w,port.h,px),r=drawGround(c,n,px,m,box,port,z,at,full?box.w:0,ms)
   this.crews=r.crews;this.light=light;this.hits=r.hits.filter(h=>h.detail&&h.x>-9&&h.x<port.w+9&&h.y>-9&&h.y<port.h+9)
   const signs=this.hits.filter(h=>h.name!==h.detail.title),words=JSON.stringify(signs.map(h=>[h.detail.title,h.detail.rows]))
   if(words!==this.words){this.words=words;this.list.replaceChildren(...signs.map(h=>{const b=make('button',h.detail.title);b.onclick=()=>openSheet(h.detail);return b}))}
   if(!full){
    // Names and markers end before the key at the bottom, and the edges are soft.
    n.setTransform(px,0,0,px,0,0);n.globalCompositeOperation='destination-in';const f=n.createLinearGradient(0,0,0,port.h);[[0,0],[12/port.h,1],[1-28/port.h,1],[1-18/port.h,0]].forEach(([a,v])=>f.addColorStop(a,'rgba(0,0,0,'+v+')'));n.fillStyle=f;n.fillRect(0,0,port.w,port.h);n.globalCompositeOperation='source-over'
   }
   const less=this.el.parentNode.querySelector('.less'),more=this.el.parentNode.querySelector('.more')
   if(less){less.disabled=z<=1.01;more.disabled=z>=3.99}
   this.el.parentNode.classList.toggle('zoomed',z>1.01)
  }
  this.tick()
 }
 tick(){
  if(!this.key||!this.ground.width||!this.names.width||!this.el.checkVisibility())return
  const {port,k}=this,px=k*Math.min(3,devicePixelRatio||1),c=tapCanvas(this.canvas,port.w,port.h,px)
  c.setTransform(1,0,0,1,0,0);c.drawImage(this.ground,0,0);c.setTransform(px,0,0,px,0,0)
  // The water is the same square as the full drawing. It lies over the ground and under the names, so a new year needs no new map.
  if(this.rise){const side=this.box.w*this.z;c.drawImage(this.rise.canvas,port.w/2-this.at[0]*side,port.h/2-this.at[1]*side,side,side)}
  if(this.crews&&!this.riseGeo)drawCrews(c,this.crews,port,this.light)
  if(!this.full){const f=c.createLinearGradient(0,0,0,port.h);[[0,1],[.14,.02],[.75,0],[1,1]].forEach(([a,v])=>f.addColorStop(a,'rgba(8,8,8,'+v+')'));c.fillStyle=f;c.fillRect(0,0,port.w,port.h)}
  c.setTransform(1,0,0,1,0,0);c.drawImage(this.names,0,0)
 }
 spot(e){const r=this.el.getBoundingClientRect();return [(e.clientX-r.left)/this.k,(e.clientY-r.top)/this.k]}
 zoom(by,[x,y]=[this.port.w/2,this.port.h/2]){
  const {box,port}=this,z=Math.min(4,Math.max(1,this.z*by)),off=[x-port.w/2,y-port.h/2],size=[box.w,box.h]
  this.at=this.at.map((v,i)=>v+off[i]/size[i]*(1/this.z-1/z));this.z=z;this.soon()
 }
 soon(){if(!this.due)this.due=requestAnimationFrame(()=>{this.due=0;this.draw()})}
 reset(){this.z=1;this.at=[.5,.5]}
 down(e){
  if(e.target.closest('.marks,.zoomPill'))return
  this.fingers.set(e.pointerId,this.spot(e));if(this.fingers.size===1){this.start=this.spot(e);this.moved=false}else this.moved=true
  try{this.el.setPointerCapture(e.pointerId)}catch{}
 }
 move(e){
  if(!this.fingers.has(e.pointerId))return
  const was=this.fingers.get(e.pointerId),now=this.spot(e),{box,z}=this
  if(this.fingers.size===2){
   const other=[...this.fingers].find(([id])=>id!==e.pointerId)[1],gap=p=>Math.hypot(p[0]-other[0],p[1]-other[1])
   this.zoom(gap(now)/Math.max(8,gap(was)),[(now[0]+other[0])/2,(now[1]+other[1])/2])
  }else{
   if(Math.hypot(now[0]-this.start[0],now[1]-this.start[1])>6)this.moved=true
   if(this.moved&&(z>1||this.full)){this.at=[this.at[0]-(now[0]-was[0])/box.w/z,this.at[1]-(now[1]-was[1])/box.h/z];this.soon()}
  }
  this.fingers.set(e.pointerId,now)
 }
 up(e,done){
  if(!this.fingers.delete(e.pointerId)||!done||this.moved||this.fingers.size)return
  const [x,y]=this.spot(e),away=h=>Math.max(Math.abs(h.x-x)-h.width/2,Math.abs(h.y-y)-h.height/2),hit=[...this.hits].sort((a,b)=>away(a)-away(b))[0]
  // The tap must end first, or it would press what opens under the finger.
  setTimeout(()=>hit&&away(hit)<13?openSheet(hit.detail):this.onMap?.())
 }
}

// ---- The full screen.
const atlas=$id('atlas'),atlasPane=new RiverPane($id('bigMap'),true),pagePane=new RiverPane($id('map'),false)
riverCredits()
// The flood scenarios: how many years after 2026, or null when they are away, and which of the two cases.
let years=null,highCase=false
const riseCm=()=>RIVER_DATA.rises[highCase?'high':'low'][years]
for(const [n,name] of [[0,'2026'],...RIVER_DATA.horizons.map(h=>[h.years,h.years+' yrs'])]){
 const b=make('button',name)
 b.setAttribute('aria-label',n?n+' years':'2026, now')
 b.style.setProperty('--at',n/100);b.dataset.years=n
 b.onclick=()=>{years=n;drawAtlas()}
 $id('horizons').append(b)
}
// A finger can move more often than the screen is drawn.
let riseDue=0
$id('riseYears').oninput=e=>{years=+e.target.value;if(!riseDue)riseDue=requestAnimationFrame(()=>{riseDue=0;drawAtlas()})}
$id('riseLow').onclick=()=>{highCase=false;drawAtlas()}
$id('riseHigh').onclick=()=>{highCase=true;drawAtlas()}
function foldRise(folded){
 $id('riseControls').hidden=folded
 $id('riseFold').setAttribute('aria-expanded',String(!folded))
 $id('risePanel').classList.toggle('folded',folded)
}
$id('riseFold').onclick=()=>{foldRise(!$id('riseControls').hidden);drawAtlas()}
$id('riseShow').onclick=()=>{
 foldRise(false)
 years=RIVER_DATA.horizons[0].years;highCase=false;drawAtlas();$id('riseHide').focus()
}
$id('riseHide').onclick=()=>{years=null;drawAtlas();$id('riseShow').focus()}
$id('riseMethod').onclick=()=>{openSettings('credits');$id('floodCredits').previousElementSibling.scrollIntoView({block:'start'})}
atlas.addEventListener('close',()=>{years=null;loadRise(null)})
// Each pixel of the file holds the rise, in cm, at which the Thames gets there. 0 is river today and 255 is never.
class RiseMap{
 constructor(img){
  const side=this.side=img.naturalWidth,n=side*side,c=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  c.canvas.width=c.canvas.height=side;c.drawImage(img,0,0)
  const px=c.getImageData(0,0,side,side).data,when=this.when=new Uint8Array(n)
  for(let i=0;i<n;i++)when[i]=px[i*4]
  // The highest value within two pixels. Where that is still dry, the pixel is on the shoreline and is brighter.
  const spread=from=>{
   const to=new Uint8Array(n)
   for(let y=0,i=0;y<side;y++)for(let x=0;x<side;x++,i++)to[i]=y&&x&&y<side-1&&x<side-1?Math.max(from[i],from[i-1],from[i+1],from[i-side],from[i+side]):255
   return to
  }
  this.shore=spread(spread(when));this.canvas=c.canvas;this.c=c;this.picture=c.createImageData(side,side);this.ink=new Uint32Array(this.picture.data.buffer);this.cm=-1
 }
 paint(cm){
  if(cm===this.cm)return
  this.cm=cm
  const {when,shore,ink}=this
  for(let i=0;i<ink.length;i++)ink[i]=!when[i]||when[i]>cm?0:shore[i]>cm?0xf2ffe44d:0xa6f8ae1b
  this.c.putImageData(this.picture,0,0)
 }
}
function loadRise(geo){
 if(atlasPane.riseGeo===geo)return
 atlasPane.riseGeo=geo;atlasPane.rise=null
 if(!geo)return
 const img=new Image()
 $id('riseLegend').textContent='Loading layer…'
 img.onload=img.onerror=()=>{
  if(atlasPane.riseGeo!==geo)return
  if(img.naturalWidth)atlasPane.rise=new RiseMap(img)
  else $id('riseLegend').textContent='Layer unavailable'
  drawAtlas()
 }
 img.src='rise/rise-'+geo+'.png'
}
function updateRise(geo){
 const available=RIVER_DATA.bridges[bridge]===geo&&!!geo
 if(!available)years=null
 const on=years!==null
 $id('riseShow').hidden=!available||on
 $id('riseShow').setAttribute('aria-expanded',String(on))
 $id('risePanel').hidden=!on
 $id('riverTime').hidden=on
 if(!on){loadRise(null);return}
 const year=2026+years,cm=riseCm(),[low,high]=['low','high'].map(s=>RIVER_DATA.rises[s][years]),slider=$id('riseYears')
 $id('riseYear').textContent=year
 $id('riseTitle').textContent=$id('riseControls').hidden?(highCase?'Worst +':'Best +')+cm+' cm':'Flood scenarios'
 $id('riseLow').textContent='Best case +'+low+' cm'
 $id('riseHigh').textContent='Worst case +'+high+' cm'
 $id('riseNote').textContent=(year>2100?'Exploratory':'Illustration')+', not a flood warning'
 if(+slider.value!==years)slider.value=years
 slider.style.setProperty('--at',years/100)
 slider.setAttribute('aria-valuetext',years+' years, '+year+', plus '+cm+' cm')
 for(const b of $id('horizons').children)b.setAttribute('aria-pressed',String(+b.dataset.years===years))
 $id('riseLow').setAttribute('aria-pressed',String(!highCase))
 $id('riseHigh').setAttribute('aria-pressed',String(highCase))
 loadRise(geo)
 if(atlasPane.rise){atlasPane.rise.paint(cm);$id('riseLegend').textContent=cm?'Extra reach vs 2026 high spring tide':'Same reach as 2026'}
}
pagePane.onMap=openAtlas
function openAtlas(){years=null;atlasPane.reset();atlas.showModal();atlas.focus();drawAtlas()}
const mapModel=()=>window.bridgeDisplay.model
function drawAtlas(){
 if(!atlas.open||document.hidden)return
 const m=mapModel(),ms=shownTime()
 updateRise(m.geo)
 atlasPane.show(years!==null?{...m,scenario:true,river:false}:m,null,1,ms)
 $id('riverName').textContent=bridge
 $id('riverTime').textContent=[playback?'Replay':'Now',clock.format(ms),m.height==='–'?'':m.height+' predicted'].filter(Boolean).join(' · ')
 $id('riverKey').innerHTML=(riverOn&&m.geo&&years===null?'<span class="placeInk"><svg viewBox="0 0 20 20"><path d="M9 1V13H2ZM11 5L17 13H11ZM1 15H19L16 19H4Z"/></svg>River places</span>':'')+(m.layers&1?'<span class="crimeInk"><svg viewBox="0 0 20 20"><path d="M10 1L19 10L10 19L1 10Z"/></svg>Crime</span>':'')+(m.layers&2?'<span class="wildInk"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9"/></svg>Wildlife</span>':'')
 const f=floodNow();$id('riverFlood').hidden=!f.level;$id('riverFlood').textContent=f.level?(years!==null?'Now · ':'')+f.title:'';$id('riverFlood').className='riverFlood '+f.level
 $id('mapPlay').hidden=!playback||years!==null
 if(playback){const on=playback.running;if($id('mapPlay').dataset.on!==String(on)){$id('mapPlay').dataset.on=on;$id('mapPlay').innerHTML=svgIcon(on?PAUSE:PLAY);$id('mapPlay').setAttribute('aria-label',on?'Pause':'Play')}}
}
$id('mapClose').onclick=()=>atlas.close()
$id('mapPlay').onclick=()=>{$id('playDay').click();drawAtlas()}
for(const [box,pane] of [[atlas,atlasPane],[$id('river'),pagePane]]){box.querySelector('.less').onclick=()=>pane.zoom(1/1.8);box.querySelector('.more').onclick=()=>pane.zoom(1.8)}
$id('expand').onclick=()=>openAtlas()
addEventListener('resize',drawAtlas)
setInterval(()=>{if(document.hidden)return;if(atlas.open)atlasPane.tick();else if(pagePane.crews)pagePane.tick()},50)

// ---- Details: the same sheet for a marker, a list and an event.
const sheet=$id('sheet')
const WEATHER={kind:'weather',title:'Weather data by Open-Meteo.com',subtitle:'Conditions near this place',note:'A forecast, not a measurement, used under CC BY 4.0. Values are rounded, and some are changed to other units.',rows:[],url:'https://open-meteo.com/',link:'Open-Meteo'}
function openSheet(d){
 const crime=d.kind==='crime',box=$id('sheetBody'),parts=[]
 $id('sheetTitle').textContent=crime?'Crime':d.title
 if(crime)parts.push(make('h3',d.title,'big'))
 if(crime&&d.rows.length)parts.push(crimeMap(d))
 // The Water sheet has parts, each with its sources under it.
 for(const p of d.parts??[]){
  const g=make('div','','group'),links=make('p','','sources'),list=make('dl')
  for(const [k,v] of p.rows){const row=make('div');row.append(make('dt',k),make('dd',v));list.append(row)}
  if(p.rows.length)g.append(list)
  for(const s of p.text)g.append(make('p',s,p.small?'tiny':''))
  for(const [name,url] of p.sources){const a=Object.assign(make('a',p.small?name:'Source: '+name),{href:url,target:'_blank',rel:'noopener'});links.append(a)}
  if(p.small)g.append(links)
  parts.push(make('h3',p.title),g);if(!p.small)parts.push(links)
 }
 if(d.fact){const g=make('div','','group');g.append(make('p',d.fact));parts.push(g)}
 if(d.subtitle)parts.push(make('h3',d.subtitle))
 if(d.rows.length){const list=make('dl','','group');for(const [k,v] of d.rows){const row=make('div');row.append(make('dt',k),make('dd',String(v).replace(/([▲▼]) /g,'$1\u00a0')));list.append(row)}parts.push(list)}
 if(d.note)parts.push(make('p',d.note,'foot'))
 if(d.url){const a=Object.assign(make('a','','group line'),{href:d.url,target:'_blank',rel:'noopener'});a.innerHTML=svgIcon('<path d="M8 4H4v12h12v-4M11 3h6v6M17 3l-8 8"/>');a.append(d.link);parts.push(a)}
 // Apart from the sightings, because it is a drawing.
 if(d.title==='Wildlife sightings'){const b=make('button','','group line donkey');b.append(make('span','Donkey'),make('span','Made by DonQ','chev'));b.onclick=()=>{sheet.close();openSettings("credits")};parts.push(b)}
 box.replaceChildren(...parts);sheet.showModal();box.scrollTop=0
 // On the page before the map is drawn, because its width is then known.
 if(crime&&d.rows.length)drawCrimeMap(box.querySelector('canvas'),d)
}
function crimeMap(d){
 const box=make('div','','group crimeMap'),view=make('div'),c=make('canvas')
 c.setAttribute('role','img');c.setAttribute('aria-label',d.at?'Map, with the approximate area shaded':'Map, with more shading where more crimes were recorded')
 view.append(c,make('small','© OpenStreetMap'));box.append(view,make('p',d.at?'Shaded: the approximate area.':'Stronger shading: more crimes recorded. Approximate.'))
 return box
}
// Soft shading with no edge, because the police do not publish the areas. One place, or the whole map, darker where more was recorded.
function drawCrimeMap(c,d){
 const m={...mapModel(),chip:false,river:false},box={x:0,y:46,w:342,h:250},z=d.at?2.5:1,port={w:342,h:d.at?200:250},px=(c.parentNode.clientWidth||342)/342*Math.min(3,devicePixelRatio||1),ms=shownTime()
 const g=tapCanvas(document.createElement('canvas'),port.w,port.h,px),n=tapCanvas(document.createElement('canvas'),port.w,port.h,px),out=tapCanvas(c,port.w,port.h,px),same=h=>d.at&&h.at?.[0]===d.at[0]&&h.at?.[1]===d.at[1]
 let at=[.5,.5],r=drawGround(g,n,px,m,box,port,z,at,0,ms)
 const chosen=r.heat.find(same)
 if(d.at&&!chosen){c.closest('.crimeMap').remove();return}
 if(chosen){at=[at[0]+(chosen.x-port.w/2)/box.w/z,at[1]+(chosen.y-port.h/2)/box.h/z].map((v,i)=>{const half=(i?port.h/box.h:1)/z/2;return Math.min(1-half,Math.max(half,v))});r=drawGround(g,n,px,m,box,port,z,at,0,ms)}
 out.setTransform(1,0,0,1,0,0);out.drawImage(g.canvas,0,0);out.setTransform(px,0,0,px,0,0)
 const list=d.at?r.heat.filter(same):r.heat,most=Math.max(1,...r.heat.map(h=>h.n))
 for(const h of list){
  const s=d.at?.75:.2+.55*Math.sqrt(h.n/most),f=out.createRadialGradient(0,0,0,0,0,1);[[0,s],[.45,s*.55],[1,0]].forEach(([a,v])=>f.addColorStop(a,'rgba(201,172,255,'+v+')'))
  out.save();out.translate(h.x,h.y);out.scale(h.rx,h.ry);out.fillStyle=f;out.beginPath();out.arc(0,0,1,0,7);out.fill();out.restore()
 }
 out.lineCap=out.lineJoin='round'
 for(const h of r.hits)if(h.name||d.at&&same({at:h.detail?.at})){
  let {x,y}=h
  if(h.name){if(x<0||x>port.w||y<0||y>port.h)continue;x=Math.min(port.w-h.width/2-4,Math.max(h.width/2+4,x));y=Math.min(port.h-h.height/2-4,Math.max(h.height/2+4,y))}
  r.put(out,h,x,y)
 }
}
for(const box of [sheet,$id('more')])box.addEventListener('click',e=>{if(e.target===box)box.close()})
$id('sheetDone').onclick=()=>sheet.close()
