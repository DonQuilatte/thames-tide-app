const juneWeather={"t0":29698500,"k":[0,0,2,2,2,1,2,3,3,3,3,3,3,3,3,3,3,51,3,0,0,0,1,2,2,0],"y":[0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0],"v":[11,9,10,9,8,8,9,13,13,13,12,12,12,10,13,13,12,11,10,7,7,7,7,6,4,2],"dir":[239,242,240,231,224,209,216,235,239,242,236,228,224,223,223,222,229,236,226,233,239,233,233,249,255,270],"g":[26,26,25,24,21,18,24,34,31,32,32,31,32,32,34,36,35,34,30,28,21,19,17,17,13,10],"c":[20,19,18,18,18,18,18,19,20,21,22,23,24,25,26,26,26,26,25,25,25,24,23,22,22,20]}
let playback=null
const timeLabel=fmt({day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
function beginDay(isJune=false){
 isJune=isJune&&bridge==="Hammersmith Bridge"
 const end=isJune?Date.UTC(2026,5,20,23):Math.floor(Date.now()/60000)*60000,start=end-24*hour
 const id=sceneData.geo,ctx=context(),reply=tideReply(id,end,isJune?null:fresh(fix)),points=reply.tidalHeightOccurrenceList
 const minutes=t=>Math.round(Date.parse(t)/60000)
 const d={...ctx.state.d,t0:minutes(points[0].dateTime),h:points.map(x=>Math.round(100*x.height)),ext:reply.tidalEventList.map(x=>[minutes(x.dateTime),Math.round(x.height*100),x.eventType?-1:1]),a:null,animals:[],police:null,q:null,b:null}
 ctx.state={...ctx.state,d,view:null}
 const curve=widget.curveAt(ctx),turns=curve.ext.filter(e=>e.t>=start&&e.t<=end)
 const samples=[start,...curve.pts.map(x=>x.t).filter(t=>t>start&&t<end),end]
 const levels=samples.map(curve.level),lo=Math.min(...levels),hi=Math.max(...levels)
 const x=t=>24+352*(t-start)/(24*hour),y=t=>78-62*(curve.level(t)-lo)/Math.max(1,hi-lo)
 const path=samples.map((t,i)=>(i?'L':'M')+x(t)+' '+y(t)).join('')
 // Without a high tide in daylight, one bird comes at the highest water in daylight. Never in the dark.
 let extra=null
 if(floodNow().state==='none'&&!turns.some(e=>e.k>0&&sun(e.t).day))for(let t=start;t<=end;t+=300000)if(sun(t).day&&!turns.some(e=>e.t===t)&&(extra===null||curve.level(t)>curve.level(extra)))extra=t
 playback={isJune,start,end,time:start,ctx,turns,extra,x,y,running:!still.matches,animation:0,last:performance.now(),hold:null}
 shake=visit=-1
 document.body.classList.add('replaying')
 $id('juneNote').hidden=!isJune
 $id('june').hidden=bridge!=='Hammersmith Bridge'||isJune
 document.querySelector('.dayHead span').textContent=isJune?'20 Jun 2026 · BST':'Last 24 hours · predicted'
 $id('dayPane').hidden=$id('returnNow').hidden=$id('birdLine').hidden=false
 $id('playCurve').innerHTML='<path d="M24 16H376M24 47H376M24 78H376" stroke="#444" stroke-dasharray="2 5"/><path d="'+path+'" fill="none" stroke="#fff9ed" stroke-width="2"/><path id="pointer" stroke="#aaa"/><circle id="marker" fill="#ffbc69" stroke="#080808" stroke-width="2" r="6"/>'+[0,6,12,18,24].map(i=>'<text x="'+x(start+i*hour)+'" y="101" font-family="system-ui" font-size="'+Math.max(11,4400/($id('playCurve').clientWidth||400)).toFixed(1)+'" fill="#ccc" text-anchor="'+(!i?'start':i===24?'end':'middle')+'">'+clock.format(start+i*hour)+'</text>').join('')
 $id('turns').replaceChildren(...turns.map(e=>{
 const b=document.createElement('button')
 b.innerHTML='<span>'+(e.k>0?'High':'Low')+'</span>'+clock.format(e.t)+'<span>'+(e.h/100).toFixed(1)+' m</span>'
 b.onclick=()=>{seekDay(e.t);if(isJune&&e.k>0){startTurn(e);playback.running=true;playback.last=performance.now();showDay()}}
 return b
 }))
 window.scrollTo(0,0);showFlood()
 const first=turns.find(e=>e.t===start)
 if(first)startTurn(first);else if(extra===start)startTurn({t:start,k:1})
 showDay()
}
function showDay(){
 const p=playback,t=p.time
 p.ctx.now=t
 p.ctx.state.d.w=p.isJune?juneWeather:states[bridge]?.d?.w
 const m=p.model=widget.modelAt(p.ctx)
 m.credit=true;m.zoom=p.zoom||1;m.focus=p.focus??.5;m.layers=0;$id("dayPan").hidden=m.zoom===1
 const k=p.turns.findIndex(e=>e.t===t)
 p.turnLabel=k<0?'':p.turns[k].k>0?'High water':'Low water'
 $id('dayTime').textContent=timeLabel.format(t)
 $id('scrub').value=(t-p.start)/60000
 $id('scrub').setAttribute('aria-valuetext',timeLabel.format(t)+' '+m.height)
 document.body.classList.toggle('playing',p.running)
 $id('runDay').lastChild.textContent=p.running?'Pause':t===p.start&&!p.animation?'Play':t===p.end?(p.isJune?'Replay summer':'Replay 24h'):'Resume'
 $id('pointer').setAttribute('d','M'+p.x(t)+' 8V84')
 $id('marker').setAttribute('cx',p.x(t));$id('marker').setAttribute('cy',p.y(t))
 Array.from($id('turns').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===k))
 tellBird()
 illustrate(performance.now())
 const c=$id('playMap').getContext('2d')
 c.save();c.setTransform(2,0,0,2,0,0);c.fillStyle='#080808';c.fillRect(0,0,400,147);c.lineJoin=c.lineCap='round'
 widget.drawMap(c,m,{x:0,y:0,w:400,h:147});c.restore()
}
function seekDay(t){
 const p=playback;p.time=t;p.running=false;p.hold=null;shake=visit=-1;showDay()
}
function endDay(){
 $id('juneNote').hidden=true;playback=null;shake=visit=-1;document.body.classList.remove('replaying','playing')
 $id('dayPane').hidden=$id('returnNow').hidden=true
 $id('runDay').lastChild.textContent='Replay 24h'
 fit();say()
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
 if(!p.hold)VIEW.phase=(VIEW.phase+dt*.3)%1
 showDay()
}
$id('runDay').onclick=()=>{
 if(!playback||playback.time===playback.end)return beginDay(playback?.isJune)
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
$id('dayZoom').onclick=()=>{
 const p=playback
 p.zoom=p.zoom===2.5?4:p.zoom===4?1:2.5
 p.focus=.5;showDay()
}
$id('dayPan').onclick=()=>{
 const p=playback
 p.focus=p.focus===1?0:p.focus+.25
 showDay()
}

$id('june').onclick=()=>beginDay(true)

const atlas=$id('atlas'),bigRiver=$id('bigRiver')
let magnification,centrePoint
function openAtlas(){
 const m=playback?.model||sceneData
 magnification=Math.max(m.zoom||1,innerHeight>innerWidth*1.35?2:1)
 centrePoint=m.focus??.5
 atlas.showModal()
 drawAtlas()
}
function drawAtlas(){
 if(!atlas.open||document.hidden)return
 const m=playback?.model||sceneData,w=atlas.clientWidth,h=atlas.clientHeight
 if(!w||!h)return
 const scale=Math.min(2,Math.max(1,w/700)),ratio=Math.min(2,devicePixelRatio||1)
 if(bigRiver.width!==Math.round(w*ratio)||bigRiver.height!==Math.round(h*ratio)){
  bigRiver.width=Math.round(w*ratio);bigRiver.height=Math.round(h*ratio)
 }
 const c=bigRiver.getContext('2d')
 c.save();c.setTransform(scale*ratio,0,0,scale*ratio,0,0);c.lineCap=c.lineJoin='round'
 widget.drawMap(c,{...m,expanded:true,credit:true,zoom:magnification,focus:centrePoint},{x:0,y:0,w:w/scale,h:h/scale})
 c.restore()
 $id('riverName').textContent=bridge
 $id('riverTime').textContent=(playback?'Replay':'Now')+' · '+timeLabel.format(playback?.time??Date.now())+' · '+m.height
 $id('mapMore').disabled=magnification>=4
 $id('mapLess').disabled=magnification<=1
 $id('mapAlong').hidden=magnification===1
 $id('mapPlay').hidden=!playback
 $id('mapPlay').textContent=$id('runDay').textContent
}
$id('openReplay').onclick=openAtlas
$id('mapClose').onclick=()=>atlas.close()
$id('mapMore').onclick=()=>{magnification=Math.min(4,magnification+1);drawAtlas()}
$id('mapLess').onclick=()=>{magnification=Math.max(1,magnification-1);if(magnification===1)centrePoint=.5;drawAtlas()}
$id('mapAlong').onclick=()=>{centrePoint=centrePoint>=1?0:Math.min(1,centrePoint+.25);drawAtlas()}
$id('mapPlay').onclick=()=>{$id('runDay').click();drawAtlas()}
bigRiver.onpointerdown=e=>{
 if(magnification<=1)return
 const start=e.clientX,base=centrePoint
 bigRiver.setPointerCapture(e.pointerId)
 bigRiver.onpointermove=ev=>{
  centrePoint=Math.max(0,Math.min(1,base+(start-ev.clientX)/(atlas.clientWidth*(magnification-1))))
  drawAtlas()
 }
}
bigRiver.onlostpointercapture=()=>bigRiver.onpointermove=null
addEventListener('resize',drawAtlas)
setInterval(()=>{if(atlas.open&&(!playback||playback.running))drawAtlas()},80)

// Says that the bird is a drawing. A real one is named only at Hammersmith, where these were seen within 1 km of the bridge.
const SEEN=[['27 December 2026','422120676'],['17 August 2026','392108004']]
let told=''
function tellBird(){
 const here=visit>=0,seen=here&&bridge==='Hammersmith Bridge'&&SEEN[species],key=here?species+bridge:''
 if(key===told)return
 told=key
 const line=$id('birdLine')
 line.replaceChildren()
 if(!here)return
 line.append(kinds[species]+', a drawing and not a sighting')
 if(seen){
  const a=document.createElement('a'),s=document.createElement('span')
  a.href='https://www.inaturalist.org/observations/'+seen[1];a.target='_blank';a.rel='noopener';a.textContent='A real one was seen near here on '+seen[0]
  s.append(a);line.append(s)
 }
}
