const juneWeather={"t0":29698500,"k":[0,0,2,2,2,1,2,3,3,3,3,3,3,3,3,3,3,51,3,0,0,0,1,2,2,0],"y":[0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0],"v":[11,9,10,9,8,8,9,13,13,13,12,12,12,10,13,13,12,11,10,7,7,7,7,6,4,2],"dir":[239,242,240,231,224,209,216,235,239,242,236,228,224,223,223,222,229,236,226,233,239,233,233,249,255,270],"g":[26,26,25,24,21,18,24,34,31,32,32,31,32,32,34,36,35,34,30,28,21,19,17,17,13,10],"c":[20,19,18,18,18,18,18,19,20,21,22,23,24,25,26,26,26,26,25,25,25,24,23,22,22,20]}
let playback=null
const replayWords=o=>{const f=fmt({day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',...o});return {format:t=>{const p=Object.fromEntries(f.formatToParts(t).map(x=>[x.type,x.value]));return [p.weekday,p.day,p.month,p.year].filter(Boolean).join(' ')+' at '+p.hour+':'+p.minute}}}
const timeLabel=replayWords({weekday:'short'}),juneLabel=replayWords({year:'numeric'})
function beginDay(isJune=false){
 isJune=isJune&&bridge==="Hammersmith Bridge"
 const end=isJune?Date.UTC(2026,5,20,23):Math.floor(Date.now()/60000)*60000,start=end-24*hour
 // As in the app, the map has its markers. A day in June has none, because they are of now.
 const ctx=contextFor(null),d={...withTides(bridge,ctx.state.d),...tidesAt(idOf(bridge),end,isJune?null:fresh(fix)),...(isJune?{a:null,animals:[],police:null}:{})}
 if(isJune)ctx.settings={option:bridge}
 ctx.state={...ctx.state,d}
 const curve=phone.read({...ctx,now:end}),turns=curve.ext.filter(e=>e.t>=start&&e.t<=end)
 const samples=[start,...curve.pts.map(x=>x.t).filter(t=>t>start&&t<end),end]
 const levels=samples.map(curve.level),lo=Math.min(...levels),hi=Math.max(...levels)
 const W=$id('lineBox').clientWidth||361,x=t=>7+(W-14)*(t-start)/(24*hour),y=t=>72-62*(curve.level(t)-lo)/Math.max(1,hi-lo)
 // Without a high tide in daylight, one bird comes at the highest water in daylight. Never in the dark.
 let extra=null
 if(floodNow().state==='none'&&!turns.some(e=>e.k>0&&sun(e.t).day))for(let t=start;t<=end;t+=300000)if(sun(t).day&&!turns.some(e=>e.t===t)&&(extra===null||curve.level(t)>curve.level(extra)))extra=t
 playback={isJune,start,end,time:start,ctx,turns,extra,samples,level:curve.level,lo,hi,x,y,running:!still.matches,animation:0,last:performance.now(),hold:null}
 shake=visit=-1
 document.body.classList.add('replaying')
 $id('juneNote').hidden=!isJune
 $id('june').hidden=bridge!=='Hammersmith Bridge'||isJune
 $id('dayName').textContent=isJune?'Summer day · predicted':'Last 24 hours · predicted'
 $id('dayPane').hidden=false;$id('runDay').hidden=true;guestBird=-1;told=''
 lookForBirds()
 drawCurve()
 $id('turns').replaceChildren(...turns.map(e=>{
 const b=make('button');b.append(make('span',e.k>0?'High':'Low'),clock.format(e.t),make('span',(e.h/100).toFixed(1).replace('-0.0','0.0').replace('-','−')+' m'))
 b.onclick=()=>{seekDay(e.t);if(isJune&&e.k>0){startTurn(e);playback.running=true;playback.last=performance.now();showDay()}}
 return b
 }))
 window.scrollTo(0,0);showFlood()
 const first=turns.find(e=>e.t===start)
 if(first)startTurn(first);else if(extra===start)startTurn({t:start,k:1})

 showDay();draw()
}
// The graph is as wide as its box, so that its words keep their size.
function drawCurve(){
 const p=playback,W=$id('lineBox').clientWidth
 if(!p||!W)return
 p.x=t=>7+(W-14)*(t-p.start)/(24*hour)
 const box=$id('playCurve');box.setAttribute('viewBox','0 0 '+W+' 96')
 box.innerHTML='<path d="M0 10H'+W+'M0 41H'+W+'M0 72H'+W+'" stroke="#fff" stroke-opacity=".22" stroke-dasharray="2 5"/><path d="'+p.samples.map((t,i)=>(i?'L':'M')+p.x(t).toFixed(1)+' '+p.y(t).toFixed(1)).join('')+'" fill="none" stroke="#fff9eb" stroke-width="2"/><path id="pointer" stroke="#fff" stroke-opacity=".5"/><circle id="marker" fill="#ffbc69" stroke="#080808" stroke-width="2" r="6"/>'+[0,.5,1].map(i=>'<text x="'+W*i+'" y="94" font-size="11" fill="#c7c6c1" text-anchor="'+['start','middle','end'][2*i]+'">'+clock.format(p.start+i*24*hour)+'</text>').join('')
}
addEventListener('resize',()=>{if(playback){drawCurve();showDay()}})
function showDay(){
 const p=playback,t=p.time
 p.ctx.now=t
 if(p.isJune)p.ctx.state.d.w=juneWeather
 else{const now=states[bridge]?.d??{};for(const k of ['w','s','a','fc','ft','fl','police','animals'])p.ctx.state.d[k]=now[k]}
 const m=p.model=phone.factsOf(p.ctx)
 m.chip=true;m.zoom=1;window.bridgeDisplay={model:m,detail:null}
 const k=p.turns.findIndex(e=>e.t===t)
 p.turnLabel=k<0?'':p.turns[k].k>0?'High water':'Low water'
 $id('dayTime').textContent=(p.isJune?juneLabel:timeLabel).format(t)
 $id('scrub').style.setProperty('--at',(t-p.start)/(p.end-p.start))
 $id('scrub').value=(t-p.start)/60000
 $id('scrub').setAttribute('aria-valuetext',timeLabel.format(t)+' '+m.height)
 document.body.classList.toggle('playing',p.running)
 const word=p.running?'Pause':t===p.end?'Play again':'Play'
 if($id('playDay').dataset.word!==word){$id('playDay').dataset.word=word;$id('playDay').innerHTML=svgIcon(p.running?PAUSE:PLAY)+'<span>'+word+'</span>'}
 $id('pointer').setAttribute('d','M'+p.x(t)+' 0V78')
 $id('marker').setAttribute('cx',p.x(t));$id('marker').setAttribute('cy',p.y(t))
 Array.from($id('turns').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===k))
 tellBird()
 illustrate(performance.now())
 if(pagePane.box)pagePane.show(m,pagePane.box,scale,t)
 if(atlas.open)drawAtlas()
}
function seekDay(t){
 const p=playback;p.time=t;p.running=false;p.hold=null;shake=visit=-1;showDay()
}
function endDay(){
 $id('juneNote').hidden=true;playback=null;shake=visit=-1;document.body.classList.remove('replaying','playing')
 $id('dayPane').hidden=true;$id('runDay').hidden=false;pagePane.reset()
 draw();say()
}
function startTurn(e){
 // No bird during a flood notice, nor when flood information is missing.
 const p=playback,bird=e.k>0&&sun(e.t).day&&floodNow().state==='none'
 p.hold={age:0,bird,low:e.k<0,duration:bird?9.5:e.k<0?2.3:.85}
 if(bird){
   if(p.isJune){species=p.turns.filter(t=>t.k>0).indexOf(e);variation=0}
   else{species=nextSpecies;nextSpecies=(nextSpecies+1)%3;variation=Math.floor(round++/3)%3}
   visit=0
 }
 if(e.k<0)shake=0
}
function stepDay(ms){
 const p=playback
 if(!p?.running||document.hidden||ms-p.last<40)return
 const dt=Math.min(.12,(ms-p.last)/1000);p.last=ms;p.animation+=dt*1000
 if(p.hold){
   p.hold.age+=dt
   if(p.hold.bird)visit=p.hold.age
   if(p.hold.low)shake=p.hold.age
   if(p.hold.age>=p.hold.duration){p.hold=null;visit=shake=-1}
 }else{
   const t=Math.min(p.end,p.time+dt*24*hour/32)
   let e=p.turns.find(e=>e.t>p.time&&e.t<=t)
   if(p.extra>p.time&&p.extra<=t&&!(e?.t<=p.extra))e={t:p.extra,k:1}
   p.time=e?e.t:t
   if(e){
     startTurn(e)
   }
   if(p.time>=p.end)p.running=false
 }
 showDay()
}
$id('runDay').onclick=()=>beginDay()
$id('playDay').onclick=()=>{
 if(playback.time===playback.end)return beginDay(playback.isJune)
 playback.running=!playback.running;playback.last=performance.now();showDay()
}
$id('returnNow').onclick=endDay
$id('scrub').oninput=e=>seekDay(playback.start+Number(e.target.value)*60000)
setInterval(()=>stepDay(performance.now()),40)
// Reduce Motion stops a replay that is playing. Turning it off does not start it again.
still.addEventListener('change',()=>{if(still.matches&&playback?.running){playback.running=false;showDay()}if(!playback)draw()})
function openDayLink(){
 const request=new URLSearchParams(location.search).get('replay')
 if(request==='24h'||request==='summer')beginDay(request==='summer')
}
$id('june').onclick=()=>beginDay(true)

// Says that the bird is a drawing, and when a real one was last seen near the bridge. Only sightings that others confirmed, of wild birds, at a place that is not hidden.
const TAXA=[13695,2599,144510],sighted={}
async function latest(taxon,[lat,lng]){
 for(const within of [2,10]){
  const r=await fetch('https://api.inaturalist.org/v1/observations?taxon_id='+taxon+'&lat='+lat+'&lng='+lng+'&radius='+within+'&quality_grade=research&captive=false&obscuration=none&order_by=observed_on&order=desc&per_page=1').then(r=>r.ok?r.json():null).catch(()=>null)
  if(!Array.isArray(r?.results))return {unknown:true}
  const [o]=r.results
  if(o)return /^\d{4}-\d\d-\d\d$/.test(o.observed_on)&&Number.isInteger(o.id)?{day:o.observed_on,id:o.id,within}:{unknown:true}
 }
 return {within:10}
}
// Asks for all three at once, so that the answer is there when one lands. Kept for an hour.
function lookForBirds(){
 const place=bridge
 TAXA.forEach(async(taxon,i)=>{
  const key=place+i,old=sighted[key]
  if(old&&(old.waiting||Date.now()-old.at<hour))return
  sighted[key]={waiting:true};const got=await latest(taxon,phone.PLACES[place].mid)
  if(got.unknown)delete sighted[key]
  sighted[key]=got.unknown?{unknown:true,at:0}:{...got,at:Date.now()}
  tellBird()
 })
}
let told='',guestBird=-1
function tellBird(){
 if(!playback)return
 if(visit>=0)guestBird=species
 const real=sighted[bridge+guestBird],key=guestBird<0?'none':bridge+guestBird+JSON.stringify(real)
 if(key===told)return
 told=key
 const line=$id('birdLine');line.hidden=guestBird<0;line.replaceChildren()
 if(guestBird<0)return
 const name=kinds[guestBird].toLowerCase()
 line.append(real?.day?Object.assign(make('a','Real '+name+' last seen '+longDay(real.day,{day:'numeric',month:'short',year:'numeric'})+', within '+real.within+' km'),{href:'https://www.inaturalist.org/observations/'+real.id,target:'_blank',rel:'noopener'})
  :make('span',real?.waiting||!real?'Looking for the last real '+name+'…':real.unknown?'Real '+name+' sightings could not be checked':'No confirmed '+name+' sighting within '+real.within+' km'),
  make('span','The bird in the replay is a drawing, not a sighting','soft'))
}
