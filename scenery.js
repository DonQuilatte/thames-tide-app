// What is behind the donkey: the weather of the hour, the landmarks of each bridge, and animals that pass now and then.
// Everything stands on the horizon: y is 0 there and negative above it.

// ---- Weather. The code is the WMO code that Open-Meteo gives for the hour.
const weatherKind=code=>code==null?null:code<=1?(code?'fair':'clear'):code===2?'broken':code===3?'overcast':code<=48?'fog':code<=57?'drizzle':code<=67?'rain':code<=77?'snow':code<=82?'rain':code<=86?'snow':'storm'
const weatherWord=code=>code==null?'':code===0?'Clear':code===1?'Mostly clear':code===2?'Some cloud':code===3?'Overcast':code<=48?'Fog':code<=57?'Drizzle':[61,66,80].includes(code)?'Light rain':code<=67?'Rain':code<=77?'Snow':code<=82?'Showers':code<=86?'Snow showers':'Thunder'
function weatherAt(ms){
 const w=playback?(playback.isJune?juneWeather:states[bridge]?.d?.w):states[bridge]?.d?.w
 if(!w?.k)return null
 const i=Math.round((ms/60000-w.t0)/60)
 if(!(i>=0&&i<w.k.length)||w.k[i]==null)return null
 return {code:w.k[i],kind:weatherKind(w.k[i]),wind:w.v?.[i]??0,dir:w.dir?.[i]??270}
}
const CLOUD='<circle cx="-24" cy="0" r="11"/><circle cx="-8" cy="-8" r="16"/><circle cx="14" cy="-5" r="13"/><circle cx="29" cy="2" r="9"/><rect x="-35" y="0" width="73" height="11" rx="5.5"/>'
const CLOUDS=[[40,196,.8],[250,188,1],[390,206,.7],[150,60,1.1],[480,48,1.25],[330,112,1.35],[60,128,1.5],[200,220,.9],[440,150,1.3],[110,22,1.4],[290,30,1.3],[520,176,1.2]]
let drift=0,driftLast=0
function weatherSky(w,z,H,t){
 if(!w)return ''
 // The sun rises on the left, so east is on the left: a west wind takes the clouds to the left.
 const dt=Math.min(.15,Math.max(0,t-driftLast));driftLast=t
 drift+=dt*Math.sin(w.dir*rad)*(1.5+w.wind*.3)
 const grey=['overcast','drizzle','rain','snow','storm','fog'].includes(w.kind)
 const veil=grey?`<rect width="400" height="${H+4}" fill="${blend([38,46,62],w.kind==='storm'?[128,138,148]:w.kind==='rain'?[158,169,178]:[190,199,204],z)}" opacity="${w.kind==='fog'||w.kind==='drizzle'?.88:.96}"/>`:''
 const count={clear:0,fair:2,broken:5,fog:0}[w.kind]??12
 const fill=blend(grey?[52,61,80]:[74,87,115],w.kind==='storm'?[104,114,126]:w.kind==='rain'?[138,150,160]:grey?[172,183,190]:[255,255,255],z)
 let out=veil+`<g fill="${fill}">`
 for(const [x,y,s] of CLOUDS.slice(0,count)){
  const X=(((x+drift*(.6+s*.4))%560)+560)%560-80
  out+=`<g opacity="${grey?.62:.82}" transform="translate(${X.toFixed(1)} ${y}) scale(${s})">${CLOUD}</g>`
 }
 return out+'</g>'
}
// Rain, snow and fog are in front of the landmarks.
function weatherAir(w,z,H,t){
 if(!w)return ''
 const lean=Math.sin(w.dir*rad)*Math.min(1,w.wind/30),wet=blend([190,208,232],[70,88,106],z)
 if(['drizzle','rain','storm'].includes(w.kind)){
  const light=w.kind==='drizzle'||[61,66,80].includes(w.code),n=light?26:w.code===65||w.code===82||w.kind==='storm'?80:52,l=light?7:13
  let d=''
  for(let k=0;k<n;k++){
   const y=((k*97.3+t*(light?170:300)*(1+k%3*.12))%(H+30))-20,x=(((k*61.7+lean*y)%430)+430)%430-15
   if(y+l<H)d+=`M${x.toFixed(1)} ${y.toFixed(1)}l${(lean*l).toFixed(1)} ${l}`
  }
  // Far lightning: a soft glow, at most every 14 seconds.
  const flash=w.kind==='storm'&&t%14<.5?.28*Math.sin(Math.PI*(t%14)/.5):0
  return `<path d="${d}" stroke="${wet}" stroke-width="${light?.8:1.1}" opacity=".5" fill="none"/>`+(flash?`<rect width="400" height="${H}" fill="#fff" opacity="${flash}"/>`:'')
 }
 if(w.kind==='snow'){
  let d=''
  for(let k=0;k<44;k++){
   const y=(k*k*7.31+k*41.7+t*(22+k%4*5))%(H+10)-5,x=(((k*k*3.17+k*61.7+lean*y+7*Math.sin(t+k))%430)+430)%430-15
   d+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${1.1+k%3*.5}"/>`
  }
  return `<g fill="#fff" opacity=".9">${d}</g>`
 }
 if(w.kind==='fog'){
  const mist=blend([92,104,122],[222,226,226],z)
  return [0,1,2,3].map(k=>`<ellipse cx="${200+60*Math.sin(t*.05+k*2)}" cy="${H-8-k*22}" rx="300" ry="${17+k*2}" fill="${mist}" opacity="${.62-k*.12}"/>`).join('')
 }
 return ''
}

// ---- Landmarks
const curve=(x0,y0,x1,y1,sag)=>{const at=x=>{const u=(x-x0)/(x1-x0);return y0+(y1-y0)*u+4*sag*u*(1-u)};let line='',hang='';for(let x=x0;x<=x1+.01;x+=(x1-x0)/16)line+=(line?'L':'M')+x.toFixed(1)+' '+at(x).toFixed(1);return {line,at}}
function suspension(a,b,top,deck,end){
 let d='',h=''
 for(const [x0,y0,x1,y1,s] of [[a,top,b,top,deck-top-4],[-30,deck,a,top,(deck-top)*.18],[b,top,end,deck,(deck-top)*.18]]){
  const c=curve(x0,y0,x1,y1,s);d+=c.line
  for(let x=x0+8;x<x1-4;x+=9)h+=`M${x} ${c.at(x).toFixed(1)}V${deck}`
 }
 return `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2"/><path d="${h}" stroke="currentColor" stroke-width=".7"/><rect x="-10" y="${deck}" width="${end+10}" height="4.5"/>`
}
const trees=(x0,x1,h)=>{let d='';for(let x=x0,k=0;x<x1;x+=11,k++)d+=`<ellipse cx="${x}" cy="${-h*.45}" rx="${9+k%3}" ry="${h*(.55+(k*37%5)*.09)}"/>`;return `<g opacity=".6">${d}</g>`}
const lamps=(xs,y)=>`<g class="lit" fill="#ffd38a">${xs.map(x=>`<circle cx="${x}" cy="${y}" r="1.5"/>`).join('')}</g>`
const LANDMARKS={
 // The bridge's towers with their small domes, and the old Harrods Depository on the Barnes bank.
 'Hammersmith Bridge':()=>{
  const tower=x=>`<path d="M${x-8} 5V-48h3v-6h10v6h3V5h-5V-13h-6V5Z"/><path d="M${x-6} -54q0 -6 6 -9q6 3 6 9Z"/><path d="M${x-.7} -70h1.4v8h-1.4Z"/>`
  return trees(-5,410,15)+`<g opacity=".72"><path d="M88 4V-30H146V4Z"/><path d="M86 -30h10v-6q-5 -9 -10 0ZM138 -30h10v-6q-5 -9 -10 0Z"/><path d="M112 -30l5 -7 5 7Z"/></g>`+suspension(58,346,-54,-15,440)+tower(58)+tower(346)+lamps([16,100,136,172,208,244,280,316,384],-17)
 },
 // The stone arches, and the tall tower of the old waterworks beside the bridge.
 'Kew Bridge':()=>trees(-5,410,20)+`<path d="M348 4V-62h-2v-3h3V-76h2V-80l6 -8 6 8v4h2v11h3v3h-2V4Z"/>
<path fill-rule="evenodd" d="M-10 5V-22Q200 -36 410 -22V5H392Q388 -15 338 -16Q290 -15 286 5H266Q262 -20 200 -21Q138 -20 134 5H114Q110 -15 62 -16Q12 -15 8 5Z"/><path d="M-10 -25Q200 -39 410 -25" stroke="currentColor" stroke-width="1.6" fill="none"/>`+lamps([30,86,142,200,258,314],-33),
 // The slim towers of the bridge, and the four chimneys of Battersea Power Station.
 'Chelsea Bridge':()=>{
  const chimney=x=>`<path d="M${x-3.4} -38L${x-2.5} -78h5L${x+3.4} -38Z"/>`,tower=x=>`<path d="M${x-2.5} 5V-48h5V5Z"/><circle cx="${x}" cy="-50" r="2.4"/>`
  return trees(-5,300,13)+`<path d="M296 4V-40h16v7h50v-7h16V4Z"/>`+[300,308,366,374].map(chimney).join('')+suspension(52,250,-46,-13,292)+tower(52)+tower(250)+lamps([14,86,118,151,184,216,282],-15)+`<g class="lit" fill="#ff8a70"><circle cx="300" cy="-79" r="1.4"/><circle cx="374" cy="-79" r="1.4"/></g>`
 },
 // Tower Bridge down the river, the City on the left and the Shard on the right.
 'London Bridge':()=>{
  const tower=x=>`<path d="M${x-7} 5V-40h14V5Z"/><path d="M${x-7} -40l1.5 -9 1.5 9ZM${x+4} -40l1.5 -9 1.5 9ZM${x-4.5} -40L${x} -56l4.5 16Z"/>`
  return `<g opacity=".7"><path d="M116 4L112 -60Q124 -68 138 -60L133 4Z"/><path d="M146 4Q141 -34 153 -58Q165 -34 160 4Z"/><path d="M168 4V-44h13V4ZM184 4V-30h16V4ZM206 4V-24h22V4ZM282 4V-28h18V4ZM356 4V-32h14V4ZM376 4V-22h30V4Z"/></g>
<path d="M314 4L327 -84L329.500 -76L331 -88L346 4Z"/>`+tower(32)+tower(84)+`<path d="M32 -36H84v4H32Z"/><path d="M-10 -14H126v4H-10Z"/><path d="M-10 -14Q14 -16 25 -36M91 -36Q102 -16 126 -14" stroke="currentColor" stroke-width="2" fill="none"/>
<path d="M-10 5V-7H410V5H396Q340 -7 284 5H270Q200 -8 130 5H116Q60 -7 4 5Z"/>`+`<g class="lit" fill="#ffd38a">${[[120,-50],[127,-42],[121,-30],[128,-20],[152,-38],[154,-22],[172,-34],[176,-20],[190,-22],[213,-16],[220,-12],[288,-20],[294,-12],[329,-60],[326,-44],[334,-34],[325,-24],[336,-18],[361,-24],[384,-15],[32,-28],[84,-28]].map(p=>`<rect x="${p[0]}" y="${p[1]}" width="2" height="2.6"/>`).join('')}</g>`
 }
}
const drawn={}
function landmarks(z,H,w){
 const thick=['overcast','drizzle','rain','snow','storm'].includes(w?.kind),color=blend(thick?[20,25,37]:[40,51,78],[112,133,145],z),kept=drawn[bridge]??=LANDMARKS[bridge]?.()??''
 return `<g transform="translate(0 ${H})" fill="${color}" color="${color}" opacity="${w?.kind==='fog'?.45:.9}" style="--lit:${clamp(1-z*2.2)}">${kept}</g>`
}

// ---- Animals. Kinds that live on this part of the river, at a fitting season and time of day. They are drawings, not sightings.
const WEST=['Hammersmith Bridge','Kew Bridge'],LEAFY=[...WEST,'Chelsea Bridge']
const flap=(s,f)=>Math.sin(s*f)
const ANIMALS={
 swan:{time:22,when:c=>c.day&&LEAFY.includes(bridge),draw:(u,s,c)=>swim(u,c,1,`<g fill="#fff" stroke="#080808" stroke-width="1.1"><path d="M-20 3Q-25 -9 -15 -8Q-4 -17 9 -8Q13 -5 11 3Z"/><path d="M8 -2Q17 -8 11 -18Q8 -27 15 -28Q21 -27 20 -22Q16 -24 15.500 -20Q21 -8 13 3Z"/></g><path d="M19.500 -24.500L26 -21L20 -21Z" fill="#ff9d47"/><path d="M-13 -5Q-3 -12 7 -5" stroke="#080808" stroke-width=".7" fill="none"/>`)},
 mallards:{time:20,when:c=>c.day,draw:(u,s,c)=>swim(u,c,-1,[0,27].map((x,i)=>`<g transform="translate(${-x} ${Math.sin(s*2+i)*.6})"><path d="M-12 3Q-17 -5 -11 -4Q-2 -9 6 -3L8 3Z" fill="${i?'#80664a':'#b9bcb8'}" stroke="#080808" stroke-width=".9"/><path d="M5 -1Q3 -11 9 -12Q14 -11 12 -5L9 1Z" fill="${i?'#80664a':'#1f5a48'}" stroke="#080808" stroke-width=".9"/><path d="M12.500 -8.500l6 1.500l-6 1Z" fill="#e2ad43"/></g>`).join(''))},
 // It swims low, dives, and comes up farther on.
 cormorant:{time:19,when:c=>c.day,draw:(u,s,c)=>{const down=u>.36&&u<.62,sink=Math.max(clamp(1-Math.abs(u-.36)/.025),clamp(1-Math.abs(u-.62)/.025));return down?'':swim(.15+u*.7,c,1,`<g transform="translate(0 ${sink*20}) rotate(${u<.4?sink*30:0})" fill="#080808"><path d="M-17 1Q-8 -6 6 -3L9 4H-14Z"/><path d="M4 0Q12 -5 9 -14Q8 -20 13 -20L22 -21L15 -16Q14 -8 11 3Z"/><circle cx="13" cy="-18" r="1" fill="#ffbc69"/></g>`)}},
 seal:{time:15,when:()=>true,rare:true,draw:(u,s,c)=>{const up=clamp(Math.min(u,1-u)*7);return `<g transform="translate(${c.x} ${c.H+20-29*up+Math.sin(s*1.6)*.8})"><path d="M-12 14Q-13 -10 1 -11Q13 -10 13 1Q13 7 11 14Z" fill="${c.night?'#4b566b':'#3c444b'}" stroke="#080808" stroke-width="1"/><g transform="translate(${3*Math.sin(s*.7)} 0)"><circle cx="-1" cy="-3" r="1.500"/><circle cx="7" cy="-3" r="1.500"/><ellipse cx="3.500" cy="1.500" rx="2.200" ry="1.400"/><path d="M0 3l-8 1M0 4.500l-7 3M7 3l7 1M7 4.500l6 3" stroke="#e6e8e6" stroke-width=".5"/></g></g>`}},
 heron:{time:15,when:c=>c.day&&c.fly&&LEAFY.includes(bridge),draw:(u,s,c)=>{const f=flap(s,5.200);return cross(u,c,-1,188+6*Math.sin(s*.8),`<path d="M-14 1L-36 4" stroke="#080808" stroke-width="1.500"/><path d="M-15 1Q-2 -6 12 -2Q20 -9 24 -5L38 -3L23 -1Q17 2 12 3Q-2 7 -15 1Z" fill="#7d8c97" stroke="#080808" stroke-width=".9"/><path d="M8 -2Q-2 ${-22*f-4} -16 ${-27*f}Q-20 ${-10*f} -9 1Z" fill="#59666f" stroke="#080808" stroke-width=".9"/>`,.95)}},
 parakeets:{time:8,when:c=>c.day&&c.fly&&LEAFY.includes(bridge),draw:(u,s,c)=>cross(u,c,1,192,[[0,0],[-34,-13],[-58,8]].map(([x,y],i)=>`<g transform="translate(${x} ${y+3*Math.sin(s*3+i*2)})"><path d="M-26 1L-4 -3Q6 -7 9 -1Q5 4 -5 3Z" fill="#5da347" stroke="#080808" stroke-width=".7"/><path d="M8 -4q5 1 2 5l-3 -1Z" fill="#d8503f"/><path d="M3 -1Q-3 ${-13*flap(s+i*.4,24)} -11 ${-15*flap(s+i*.4,24)}L-6 1Z" fill="#3e7a35"/></g>`).join(''),.85)},
 geese:{time:17,when:c=>c.day&&c.fly,draw:(u,s,c)=>cross(u,c,-1,184,[[0,0],[-24,-9],[-24,10],[-48,-17],[-48,19]].map(([x,y],i)=>{const f=flap(s+i*.23,9);return `<g transform="translate(${x} ${y}) scale(.62)" fill="#080808"><path d="M-16 1Q-4 -6 8 -2L23 -5Q28 -5 28 -2L20 0L8 3Q-6 6 -16 1Z"/><path d="M5 -1Q-2 ${-15*f} -11 ${-20*f}L-7 1Z"/><path d="M22 -3l2 3" stroke="#fff" stroke-width="1.600"/></g>`}).join(''),1)},
 swifts:{time:7,when:c=>c.day&&c.fly&&c.month>=4&&c.month<=6,draw:(u,s,c)=>cross(u,c,1,190,[[0,0],[-28,-12],[-50,9],[-75,-4]].map(([x,y],i)=>`<path transform="translate(${x} ${y+8*Math.sin(s*2.500+i)}) rotate(${10*Math.sin(s*3+i)})" d="M8 0Q0 -4 -8 -13Q-5 -3 -3 0L-10 -2L-8 0L-10 2L-3 0Q-5 3 -8 13Q0 4 8 0Z" fill="#080808"/>`).join(''),.8)},
 bats:{time:12,when:c=>c.night&&c.fly&&c.month>=3&&c.month<=9&&LEAFY.includes(bridge),draw:(u,s,c)=>[0,1].map(i=>{const f=flap(s+i,22),x=-30+460*u+34*Math.sin(s*1.900+i*2),y=198+24*Math.sin(s*2.700+i*1.700);return `<path transform="translate(${x} ${y})" d="M0 -3L2 -5L2 -2Q8 ${-9*f-2} 15 ${-7*f}Q12 ${1-3*f} 9 ${3-2*f}Q5 1 0 5Q-5 1 -9 ${3-2*f}Q-12 ${1-3*f} -15 ${-7*f}Q-8 ${-9*f-2} -2 -2L-2 -5Z" fill="#080810"/>`}).join('')}
}
// Along the water, or across the sky. `way` is 1 to the right.
const swim=(u,c,way,art)=>`<g transform="translate(${way>0?-60+520*u:460-520*u} ${c.H+1+Math.sin(u*70)*.7}) scale(${way} 1)">${art}</g>`
const cross=(u,c,way,y,art,size)=>`<g transform="translate(${way>0?-50+540*u:450-540*u} ${y}) scale(${way*size} ${size})">${art}</g>`
let guest=null,nextGuest=null,lastGuest=''
function pickAnimal(c){
 const fit=Object.keys(ANIMALS).filter(k=>k!==lastGuest&&ANIMALS[k].when(c)&&(!ANIMALS[k].rare||Math.random()<.35))
 return fit[Math.floor(Math.random()*fit.length)]
}
// One at a time, with 20 to 45 seconds between them. None in a replay, where the ear has its own bird.
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
function passing(ms,H,w){
 if(calm)return ''
 // And none during a flood notice, so that the river never looks calm and safe then.
 if(playback||window.bridgeDisplay.alert){guest=null;nextGuest=null;return ''}
 const s=ms/1000,at=sun(Date.now())
 const c={H,day:at.day,night:!at.day,fly:!['storm','fog'].includes(w?.kind),month:new Date().getMonth()}
 nextGuest??=s+3
 if(!guest&&s>=nextGuest){
  const kind=pickAnimal(c)
  if(kind){guest={kind,from:s,place:bridge,x:[22,322,366][Math.floor(Math.random()*3)]};lastGuest=kind}
  nextGuest=s+20+25*Math.random()
 }
 if(!guest)return ''
 const u=(s-guest.from)/ANIMALS[guest.kind].time
 if(u>=1||guest.place!==bridge){guest=null;nextGuest=s+20+25*Math.random();return ''}
 return ANIMALS[guest.kind].draw(u,s-guest.from,{...c,x:guest.x})
}
