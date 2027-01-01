// What is behind the donkey: the weather of the hour, the landmarks of each place, and animals that pass now and then.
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
const landFill=(d,o=1)=>`<path d="${d}"${o<1?` opacity="${o}"`:''}/>`,landLine=(d,w)=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"/>`
const beacons=at=>`<g class="lit" fill="#ff8a70">${at.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.4"/>`).join('')}</g>`
const landSpan=(a,b,step)=>Array.from({length:Math.ceil((b-a)/step)},(_,i)=>a+i*step)
// A quay crane with its boom up over the water.
const crane=(x,h)=>landFill(`M${x-9} 4L${x-7} ${-h*.62}h3L${x-5} 4ZM${x+7} 4L${x+5} ${-h*.62}h3L${x+11} 4ZM${x-15} ${-h*.62}h34v4h-34Z`)+landLine(`M${x-4} ${-h*.62}L${x+1} ${-h}L${x+7} ${-h*.62}M${x+1} ${-h}L${x+31} ${-h*.7}M${x+6} ${-h*.6}L${x+34} ${-h*.72}`,1.8)
const LANDMARKS={
 // Pairs of ornate towers with straight stays.
 'Albert Bridge':()=>trees(-5,410,16)+[72,330].map(x=>landLine(`M${x} -56L${x-78} -14M${x} -50L${x-52} -14M${x} -44L${x-28} -14M${x} -56L${x+112} -14M${x} -50L${x+74} -14M${x} -44L${x+36} -14`,1.3)+landFill(`M${x-7} 5V-48h4V5ZM${x+3} 5V-48h4V5ZM${x-8} -50h16v3h-16ZM${x-6} -50l3 -10 3 10ZM${x} -50l3 -10 3 10ZM${x-6} -32h12v3h-12Z`)).join('')+landFill('M-10 -14H410v4H-10Z')+lamps([20,46,98,124,150,176,202,228,254,280,306,356,382],-16),
 // The hoods of the Thames Barrier.
 'North Woolwich':()=>landFill('M-10 4V-9H60V-14H92V-8H410V4Z',.55)+[[28,.8],[86,1],[300,1],[366,.8]].map(([x,s])=>landFill(`M${x-20*s} 4V${-10*s}H${x+20*s}V4ZM${x-16*s} ${-10*s}Q${x-16*s} ${-44*s} ${x+6*s} ${-46*s}Q${x+15*s} ${-30*s} ${x+16*s} ${-10*s}Z`)).join('')+lamps([28,86,300,366],-6),
 // The Queen Elizabeth II Bridge down the river.
 'Erith':()=>landFill('M-10 4V-8H110V-12H146V4ZM330 4V-10H410V4Z',.55)+[250,330].map(x=>landFill(`M${x-2} 4L${x-1.5} -72h3L${x+2} 4Z`)+landLine([8,16,24,32,40].map(d=>`M${x} ${-74+d*.5}L${x-d} -28M${x} ${-74+d*.5}L${x+d} -28`).join(''),.8)).join('')+landFill('M150 -8Q220 -29 290 -29Q360 -29 410 -14v3Q360 -26 290 -26Q220 -26 150 -5Z')+[176,200,224,356,380].map(x=>landFill(`M${x} 4V-20h2.5V4Z`)).join('')+beacons([[250,-73],[330,-73]]),
 // The Water Gate of the fort, and the cranes of the port.
 'Tilbury':()=>landFill('M-10 4V-9H200V4Z',.7)+landFill('M52 4V-26h44V4ZM58 -26h32v-4h-32ZM62 -30v-14h24v14ZM60 -44h28l-14 -9ZM50 -26h48v2h-48Z')+crane(270,62)+crane(322,70)+crane(374,58)+beacons([[271,-63],[323,-71]])+lamps([20,118,150,182],-11),
 // The spire of St George's, and the Town Pier.
 'Gravesend':()=>landFill('M-10 4V-14H22V-20H44V-12H84V-18H112V-13H250V-19H272V-12H410V4Z',.7)+landFill('M330 4V-40h14V4ZM329 -40h16l-6 -8 -2 -34 -2 34ZM344 4V-20h34V4ZM344 -20h34l-6 -9h-28Z')+landFill('M20 -4H128v3H20ZM30 -4V-20h70v16ZM26 -20h78l-10 -9h-58ZM60 -29h10v-8l-5 -5 -5 5Z')+[24,44,64,84,104,122].map(x=>landFill(`M${x} 6V-4h2V6Z`)).join('')+lamps([34,50,66,82,98,348,366],-12),
 // The great cranes of London Gateway, and storage tanks.
 'Coryton':()=>landFill('M-10 4V-7H410V4Z',.6)+landFill('M14 4V-20Q34 -26 54 -20V4ZM60 4V-16Q76 -21 92 -16V4ZM98 4V-20Q114 -25 130 -20V4Z',.8)+crane(256,72)+crane(304,78)+crane(352,72)+crane(398,66)+beacons([[257,-73],[305,-79],[353,-73]])+lamps([24,44,76,114,180,210],-9),
 // The long pier.
 'Southend-on-Sea':()=>landFill('M-10 4V-6Q40 -16 100 -10V4Z',.6)+landFill('M60 -13H410v3H60ZM330 -13v-15h34v15ZM326 -28h42l-8 -7h-26ZM374 -13v-10h24v10ZM304 -13v-22h7v22ZM302 -35h11l-5.5 -7Z')+landSpan(66,410,12).map(x=>landFill(`M${x} 5V-11h1.6V5Z`)).join('')+lamps([84,120,156,192,228,264,300,338,354,386],-16),
 // The fort at Garrison Point, and the masts of the wreck off the town.
 'Sheerness':()=>landFill('M-10 4V-8H40V4Z',.6)+landFill('M24 4V-26H122V4ZM20 -26H126v-4H20ZM96 -30h12v-20h-12ZM94 -50h16v-3h-16Z')+[[300,40],[330,48],[362,36]].map(([x,h])=>landLine(`M${x} 5L${x+3} ${-h}M${x-5} ${-h*.62}L${x+10} ${-h*.66}`,1.8)).join('')+lamps([36,52,68,84,112],-14)+beacons([[102,-54]]),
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
const LEAFY=['Hammersmith Bridge','Kew Bridge','Chelsea Bridge','Albert Bridge'],ESTUARY=['Tilbury','Gravesend','Coryton','Southend-on-Sea','Sheerness']
const flap=(s,f)=>Math.sin(s*f)
const ANIMALS={
 swan:{time:22,home:()=>LEAFY.includes(bridge),when:c=>true,draw:(u,s,c)=>swim(u,c,1,`<g fill="#fff" stroke="#080808" stroke-width="1.1"><path d="M-20 3Q-25 -9 -15 -8Q-4 -17 9 -8Q13 -5 11 3Z"/><path d="M8 -2Q17 -8 11 -18Q8 -27 15 -28Q21 -27 20 -22Q16 -24 15.500 -20Q21 -8 13 3Z"/></g><path d="M19.500 -24.500L26 -21L20 -21Z" fill="#ff9d47"/><path d="M-13 -5Q-3 -12 7 -5" stroke="#080808" stroke-width=".7" fill="none"/>`)},
 mallards:{time:20,home:()=>!ESTUARY.includes(bridge),when:c=>true,draw:(u,s,c)=>swim(u,c,-1,[0,27].map((x,i)=>`<g transform="translate(${-x} ${Math.sin(s*2+i)*.6})"><path d="M-12 3Q-17 -5 -11 -4Q-2 -9 6 -3L8 3Z" fill="${i?'#80664a':'#b9bcb8'}" stroke="#080808" stroke-width=".9"/><path d="M5 -1Q3 -11 9 -12Q14 -11 12 -5L9 1Z" fill="${i?'#80664a':'#1f5a48'}" stroke="#080808" stroke-width=".9"/><path d="M12.500 -8.500l6 1.500l-6 1Z" fill="#e2ad43"/></g>`).join(''))},
 // It swims low, dives, and comes up farther on.
 cormorant:{time:19,home:()=>true,when:c=>c.day,draw:(u,s,c)=>{const down=u>.36&&u<.62,sink=Math.max(clamp(1-Math.abs(u-.36)/.025),clamp(1-Math.abs(u-.62)/.025));return down?'':swim(.15+u*.7,c,1,`<g transform="translate(0 ${sink*20}) rotate(${u<.4?sink*30:0})" fill="#080808"><path d="M-17 1Q-8 -6 6 -3L9 4H-14Z"/><path d="M4 0Q12 -5 9 -14Q8 -20 13 -20L22 -21L15 -16Q14 -8 11 3Z"/><circle cx="13" cy="-18" r="1" fill="#ffbc69"/></g>`)}},
 seal:{time:16,home:()=>false,when:()=>true,draw:(u,s,c)=>seaAnimal('seal',s,c.H,false)},
 dolphin:{time:15,home:()=>false,when:()=>true,draw:(u,s,c)=>seaAnimal('dolphin',s,c.H,false)},
 porpoise:{time:15,home:()=>false,when:()=>true,draw:(u,s,c)=>seaAnimal('porpoise',s,c.H,false)},
 beluga:{time:16,home:()=>false,when:()=>true,draw:(u,s,c)=>seaAnimal('beluga',s,c.H,false)},
 pilotWhale:{time:18,home:()=>false,when:()=>true,draw:(u,s,c)=>seaAnimal('pilotWhale',s,c.H,false)},
 whale:{time:18,home:()=>false,when:()=>true,draw:(u,s,c)=>seaAnimal('whale',s,c.H,false)},
 // These land on the ear, see river.js.
 wagtail:{time:9.5,home:()=>true,when:c=>c.day&&c.fly,draw:()=>''},
 kingfisher:{time:9.5,home:()=>true,when:c=>c.day&&c.fly,draw:()=>''},
 gull:{time:9.5,home:()=>true,when:c=>c.day&&c.fly,draw:()=>''},
 heron:{time:15,home:()=>true,when:c=>c.fly,draw:(u,s,c)=>{const f=flap(s,5.200);return cross(u,c,-1,188+6*Math.sin(s*.8),`<path d="M-14 1L-36 4" stroke="#080808" stroke-width="1.500"/><path d="M-15 1Q-2 -6 12 -2Q20 -9 24 -5L38 -3L23 -1Q17 2 12 3Q-2 7 -15 1Z" fill="#7d8c97" stroke="#080808" stroke-width=".9"/><path d="M8 -2Q-2 ${-22*f-4} -16 ${-27*f}Q-20 ${-10*f} -9 1Z" fill="#59666f" stroke="#080808" stroke-width=".9"/>`,.95)}},
 parakeets:{time:8,home:()=>LEAFY.includes(bridge),when:c=>c.day&&c.fly,draw:(u,s,c)=>cross(u,c,1,192,[[0,0],[-34,-13],[-58,8]].map(([x,y],i)=>`<g transform="translate(${x} ${y+3*Math.sin(s*3+i*2)})"><path d="M-26 1L-4 -3Q6 -7 9 -1Q5 4 -5 3Z" fill="#5da347" stroke="#080808" stroke-width=".7"/><path d="M8 -4q5 1 2 5l-3 -1Z" fill="#d8503f"/><path d="M3 -1Q-3 ${-13*flap(s+i*.4,24)} -11 ${-15*flap(s+i*.4,24)}L-6 1Z" fill="#3e7a35"/></g>`).join(''),.85)},
 geese:{time:17,home:()=>true,when:c=>c.day&&c.fly,draw:(u,s,c)=>cross(u,c,-1,184,[[0,0],[-24,-9],[-24,10],[-48,-17],[-48,19]].map(([x,y],i)=>{const f=flap(s+i*.23,9);return `<g transform="translate(${x} ${y}) scale(.62)" fill="#080808"><path d="M-16 1Q-4 -6 8 -2L23 -5Q28 -5 28 -2L20 0L8 3Q-6 6 -16 1Z"/><path d="M5 -1Q-2 ${-15*f} -11 ${-20*f}L-7 1Z"/><path d="M22 -3l2 3" stroke="#fff" stroke-width="1.600"/></g>`}).join(''),1)},
 swifts:{time:7,home:()=>true,when:c=>c.day&&c.fly&&c.month>=4&&c.month<=6,draw:(u,s,c)=>cross(u,c,1,190,[[0,0],[-28,-12],[-50,9],[-75,-4]].map(([x,y],i)=>`<path transform="translate(${x} ${y+8*Math.sin(s*2.500+i)}) rotate(${10*Math.sin(s*3+i)})" d="M8 0Q0 -4 -8 -13Q-5 -3 -3 0L-10 -2L-8 0L-10 2L-3 0Q-5 3 -8 13Q0 4 8 0Z" fill="#080808"/>`).join(''),.8)},
 bats:{time:12,home:()=>LEAFY.includes(bridge),when:c=>c.night&&c.fly&&c.month>=3&&c.month<=9,draw:(u,s,c)=>[0,1].map(i=>{const f=flap(s+i,22),x=-30+460*u+34*Math.sin(s*1.900+i*2),y=198+24*Math.sin(s*2.700+i*1.700);return `<path transform="translate(${x} ${y})" d="M0 -3L2 -5L2 -2Q8 ${-9*f-2} 15 ${-7*f}Q12 ${1-3*f} 9 ${3-2*f}Q5 1 0 5Q-5 1 -9 ${3-2*f}Q-12 ${1-3*f} -15 ${-7*f}Q-8 ${-9*f-2} -2 -2L-2 -5Z" fill="#080810"/>`}).join('')}
}
// Along the water, or across the sky. `way` is 1 to the right.
const swim=(u,c,way,art)=>`<g transform="translate(${way>0?-60+520*u:460-520*u} ${c.H+1+Math.sin(u*70)*.7}) scale(${way} 1)">${art}</g>`
const cross=(u,c,way,y,art,size)=>`<g transform="translate(${way>0?-50+540*u:450-540*u} ${y}) scale(${way*size} ${size})">${art}</g>`
// The sea animals. They are about as large as the donkey, come close, look at it, and wink before they leave: its own trick.
const INK='#080808'
const eyeAt=(x,y,r,look,shut,k=1)=>shut?`<path d="M${x-r} ${y+r*.3}Q${x} ${y-r*1.1} ${x+r} ${y+r*.3}" fill="none" stroke="${INK}" stroke-width="${2.2/k}" stroke-linecap="round"/>`:`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="${1.4/k}"/><circle cx="${x+look*r*.3}" cy="${y}" r="${r*.62}" fill="${INK}" stroke="none"/><circle cx="${x+look*r*.3-r*.22}" cy="${y-r*.22}" r="${r*.2}" fill="#fff" stroke="none"/>`
const within=(s,a,b)=>s>=a&&s<b
const splashAt=(x,H,q)=>q<=0||q>=1?'':[0,1,2,3,4,5,6].map(k=>`<ellipse cx="${x+(k-3)*11*q}" cy="${H-(14+9*(k*2%3))*Math.sin(Math.PI*q)}" rx="2.2" ry="3" fill="#fff"/>`).join('')
const seaPose=(x,y,turn,k,way,art)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${way*k} ${k})" stroke="${INK}" stroke-width="${1.8/k}" stroke-linejoin="round">${art}</g>`
const dolphinArt=(open,shut)=>`<path d="M0 -9Q-3 -18 -10 -19Q-6 -13 -9 -7Z" fill="#4e5d6c"/><path d="M15 3Q22 ${5+3*open} 28 ${2+5*open}Q23 ${1+2*open} 17 1Z" fill="#e2dcc4"/><path d="M28 1Q22 -3 17 -5Q6 -12 -8 -8Q-18 -5 -25 0L-35 -5Q-31 2 -34 8L-25 4Q-10 8 4 7Q14 6 19 3Q24 4 28 1Z" fill="#6b7f92"/><path d="M18 3Q6 1 -14 3Q-4 7.5 5 6.5Q14 5.5 18 3Z" fill="#e2dcc4" stroke="none"/><path d="M25.5 1.6Q19 3.6 13 1.2M-6 -6.4Q3 -8.6 10 -5.6" fill="none" stroke-width=".7"/><path d="M7 5Q3 12 -4 13Q0 8 0 5Z" fill="#4e5d6c"/>${eyeAt(12.5,-1.8,2.5,1,shut,2.1)}`
const porpoiseArt=shut=>`<path d="M-3 -8L0 -15Q5 -12 7 -7Z" fill="#4a5765"/><path d="M22 1Q21 -6 11 -8Q-4 -11 -17 -3L-27 4Q-12 9 6 8Q19 8 22 1Z" fill="#66768a"/><path d="M21 3Q12 3 -4 6Q10 9 18 6Z" fill="#d5dde2" stroke="none"/><path d="M21.5 1.6Q17 4.4 12.5 2.6" fill="none" stroke-width=".7"/>${eyeAt(13,-2,2.5,1,shut,2)}`
// What a sea animal does at second s. The part in front of the donkey is asked for by itself.
function seaAnimal(kind,s,H,front){
 const to=(a,b)=>easeTo(s,a,b),pi=Math.PI
 if(kind==='seal'){
  if(front)return ''
  // It pops up, slips under, and comes back nearer to copy the donkey.
  const near=s>5.3,up=near?to(6.2,6.6)-to(14.4,15.1):to(.3,.8)-to(3.9,4.4),lean=to(11.7,12.2)-to(13.4,13.9),shut=within(s,12.4,13.1),blink=within(s,2.4,2.55)||within(s,9,9.15)
  return `<g transform="translate(${(near?300:352)-10*lean} ${H+46-52*up-7*lean+Math.sin(s*1.6)}) rotate(${near?10*Math.sin(1.5*(s-7.2))*(to(7.2,7.6)-to(11.2,11.7))-7*lean:0})" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"><path d="M-31 44Q-33 8 -27 -14Q-20 -38 2 -38Q24 -38 29 -14Q34 8 33 44Z" fill="#9aa7b4"/><path d="M13 -31Q18 -30 17 -26Q12 -26 13 -31ZM22 -22Q27 -20 25 -15Q20 -17 22 -22ZM18 -13Q21 -13 21 -10Q18 -9 18 -13ZM25 -4Q30 -2 28 3Q23 1 25 -4Z" fill="#6f7d8b" stroke="none"/><path d="M-22 -21Q-18 -32 -7 -34" fill="none" stroke="#fff" stroke-linecap="round"/><path d="M-6 -11Q-22 -15 -23 -5Q-23 4 -12 3Q-8 3 -6 0Q-4 3 1 3Q12 4 11 -5Q10 -15 -6 -11Z" fill="#e9e4d2" stroke-width="1.2"/><path d="M-17 -6L-37 -10M-17 -3L-37 -2M-16 0L-34 6M5 -6L23 -10M5 -3L24 -2M4 0L21 6" fill="none" stroke="#fff" stroke-width=".9"/><path d="M-12 -14Q-6 -18 0 -14Q-1 -8 -6 -7Q-11 -8 -12 -14Z" fill="${INK}" stroke="none"/><path d="M-6 -7V-2Q-9 2 -14 0M-6 -2Q-3 2 2 0" fill="none" stroke-width="1.3" stroke-linecap="round"/>${eyeAt(-18,-22,6.5,-1,blink)}${eyeAt(6,-22,6.5,-1,blink||shut)}</g>`
 }
 if(kind==='dolphin'){
  const leap=(a,b,x0,x1,high)=>{const p=(s-a)/(b-a);return (p<=0||p>=1?'':seaPose(x0+(x1-x0)*p,H+34-high*Math.sin(pi*p),45*Math.cos(pi*p),2.1,-1,dolphinArt(0,false)))+splashAt(x1,H,(s-b+.25)/.7)}
  // The big leap goes over the donkey.
  if(front)return leap(9.6,11.5,332,58,134)
  const up=to(3,3.5)-to(8.1,8.6),nod=to(4,4.3)-to(6.6,6.9)
  return leap(.4,2,440,330,98)+(up>0?seaPose(304,H-4+78*(1-up),62+7*Math.sin(5*s)*nod,2.1,-1,dolphinArt(nod*Math.max(0,Math.sin(14*s)),within(s,7.1,7.8))):'')+leap(12.6,14,34,-90,84)
 }
 if(kind==='porpoise'){
  const roll=(a,b,x0,x1)=>{const p=(s-a)/(b-a);return p<=0||p>=1?'':seaPose(x0+(x1-x0)*p,H+24-30*Math.sin(pi*p),24-60*p,2,-1,porpoiseArt(false))}
  // Shy: it peeps up on the other side, first half and then whole.
  if(front){const up=.5*to(6.2,6.7)+.5*to(8,8.4)-to(11.2,11.7);return up>0?seaPose(78,H-6+62*(1-up),-58+5*Math.sin(3*s),2,1,porpoiseArt(within(s,10,10.7))):''}
  return roll(.4,2.2,408,352)+roll(3,4.8,338,284)+roll(12.4,14.2,50,-30)
 }
 if(kind==='beluga'){
  const up=to(.4,1.5)-to(14.4,15.3),q=(s-5.2)/2.4
  // A ring of bubbles for the donkey.
  if(front)return q<=0||q>=1?'':[...Array(9).keys()].map(k=>`<circle cx="${270-30*q+(4+9*q)*Math.cos(k*pi/4.5)}" cy="${H-40-14*q+(4+9*q)*Math.sin(k*pi/4.5)}" r="${1.6+q}" fill="none" stroke="#fff" stroke-width="1.2" opacity="${1-q*q}"/>`).join('')
  const nod=to(3,3.6)-to(9,9.6),sing=within(s,4.8,6)
  return seaPose(310,H+44-52*up+1.4*Math.sin(s*1.4),7*Math.sin(1.6*s)*nod,1.9,-1,`<path d="M-17 34Q-21 -2 -9 -14Q2 -25 13 -15Q19 -9 17 -4Q24 -1 20 4Q16 9 17 34Z" fill="#ecf1f3"/><path d="M-9 -8Q-4 -17 4 -18" fill="none" stroke="#b9c8d2"/>${sing?`<ellipse cx="19.500" cy="1.500" rx="1.800" ry="2.200" fill="${INK}"/>`:'<path d="M20.5 1.5Q14 6.500 8 2.500" fill="none"/>'}${eyeAt(8.5,-6,3,1,within(s,11,11.7),1.9)}`)
 }
 // A whale is larger than the picture.
 const pilot=kind==='pilotWhale',skin=pilot?'#465160':'#5f7387',up=to(.4,1.6)-to(11.6,12.8)
 if(front)return [...Array(16).keys()].map(k=>{const q=(s-2.8-k*.06)/1.15,x0=326+(k*2%3-1)*6,x1=146+k*47%100;return q<=0||q>=1?'':`<ellipse cx="${x0+(x1-x0)*q}" cy="${H-52-(150+k*31%60)*q*(1-q)+8*q}" rx="2.300" ry="3.500" fill="#fff"/>`}).join('')
 const tail=to(13.4,14)-to(16.8,17.4),blow=(s-2.5)/1.7
 return (up>0?seaPose(384-14*to(5,8),H+34-54*up+1.2*Math.sin(s*1.2),0,1.8,-1,`<path d="${pilot?'M-6 -10Q-8 -24 -26 -25Q-20 -16 -28 -7Z':'M-26 -7Q-27 -18 -37 -20Q-32 -13 -39 -3Z'}" fill="${skin}"/><path d="${pilot?'M-60 26Q-42 -7 -6 -12Q24 -15 44 -12Q59 -8 58 6Q57 16 50 26Z':'M-60 26Q-42 -8 -4 -13Q34 -13 62 5Q63 14 54 26Z'}" fill="${skin}"/>${pilot?'':`<path d="M60 9Q46 14 30 13L36 26H54Z" fill="#d5dde2" stroke="none"/><path d="M52 12.500V24M45 13.500V24M38 13.500V24" stroke-width=".6"/>`}<path d="${pilot?'M57.5 6Q50 11 41 7':'M61.500 6.500Q48 12 34 8'}" fill="none"/><path d="M4 -9Q20 -12 34 -9" fill="none" stroke="#fff" stroke-width=".8" opacity=".7"/>${eyeAt(pilot?43:41,0,3.4,1,within(s,10,10.8),1.8)}${blow>0&&blow<1?`<g fill="#fff" stroke="none" opacity="${1-blow*blow}">${[...Array(11).keys()].map(k=>`<ellipse cx="${29+(k-5)*2.6*Math.min(1,blow*2)}" cy="${-15-(30-Math.abs(k-5)*3.4)*Math.sin(Math.min(1,blow*2.2)*1.9)}" rx="1.500" ry="2"/>`).join('')}</g>`:''}`):'')+(tail>0?seaPose(318,H+30-76*tail,12*Math.sin(5*(s-14))*tail,1.7,1,`<path d="M-4 34Q-5 10 -2.5 2Q-15 0 -25 -12Q-8 -14 0 -5Q8 -14 25 -12Q15 0 2.5 2Q5 10 4 34Z" fill="${skin}"/><path d="M-20 -10Q-9 -9 -2 -2M20 -10Q9 -9 2 -2" fill="none" stroke="#fff" stroke-width=".7" opacity=".7"/>`):'')
}
const inFront=(kind,s,H)=>SEA.includes(kind)?`<clipPath id="aboveRiver"><rect y="-400" width="400" height="${400+H}"/></clipPath><g clip-path="url(#aboveRiver)">${seaAnimal(kind,s,H,true)}</g>`:''

let guest=null,nextGuest=null,lastGuest='',openedAt=null,opening=true,lastPass=0,riverFact=null,mood=CALM,guestAge=-1
// One at a time: the first 3 to 10 seconds after opening, then 20 to 45 seconds between two. None in a replay, where the ear has its own bird.
function passing(ms,H,w){
 const s=ms/1000
 mood=CALM;guestAge=-1
 if(playback){closeFact();if(openedAt)endGuest();openedAt=null;return ''}
 // Coming back after a minute, or to another place, is like opening it.
 if(openedAt===null||ms-lastPass>6e4||openedAt.place!==bridge){openedAt={place:bridge,s};opening=true;endGuest();nextGuest=s+3+7*Math.random();lookForGuests()}
 lastPass=ms
 // None during a flood notice or when flood information is missing, so that the river never looks calm and safe then.
 if(floodNow().state!=='none'){closeFact();endGuest();return ''}
 const at=sun(Date.now()),c={H,day:at.day,night:!at.day,fly:!['storm','fog'].includes(w?.kind),month:new Date().getMonth()}
 if(riverFact&&s-riverFact.at>60&&!factHeld())riverFact=null
 if(!guest&&!riverFact&&s>=nextGuest){
  const near=seenNear[bridge]
  // A slow answer may take until the tenth second. After that somebody passes without words.
  if(near?.found||!near?.waiting||s-openedAt.s>=10){
   const kind=pickGuest(near?.found,c,opening,lastGuest)
   if(kind){
    guest={kind,from:s,x:[22,322,366][Math.floor(Math.random()*3)],words:near?.found?.[kind]?spotted(near.found[kind]):''};lastGuest=kind;opening=false
    if(EARBIRDS.includes(kind)){species=EARBIRDS.indexOf(kind);variation=Math.floor(Math.random()*3)}
   }
   // Nobody to send yet: look again when the answer is there.
   nextGuest=s+(!kind&&opening&&near?.waiting?1:20+25*Math.random());lookForGuests()
  }
 }
 if(riverFact){
  // It waits while something is over the picture, and starts again if it was covered. It counts only when it was shown to its end.
  const saved=disk.get('riverFact',0),turn=Number.isSafeInteger(saved)&&saved>=0?saved%RIVER_FACTS.length:0
  // Its time stands still while its bubble is open.
  if(!factHeld())riverFact.time=captionClear()?riverFact.time+Math.min(1,s-riverFact.at):-.7
  riverFact.at=s;riverFact.turn=turn
  riverFact.words=factHeld()||riverFact.time>=0?RIVER_FACTS[turn]:null
  if(riverFact.time>=9){riverFact=null;disk.set('riverFact',(turn+1)%RIVER_FACTS.length);nextGuest=s+20+25*Math.random()}
 }
 if(!guest)return ''
 let age=s-guest.from
 if(age>=ANIMALS[guest.kind].time){
  const rare=SEA.includes(guest.kind);endGuest();nextGuest=s+20+25*Math.random()
  // In turn, so that none comes back until all were shown.
  if(rare&&RIVER_FACTS.length){riverFact={time:-.7,at:s,words:null}}
  return ''
 }
 // With Reduce Motion a guest is one still picture.
 const real=age;if(still.matches)age=poseOf(guest.kind)
 guestAge=real
 if(EARBIRDS.includes(guest.kind))visit=age
 else if(SEA.includes(guest.kind)){mood=still.matches?joyAt(guest.kind):moodAt(guest.kind,age);if(mood.shake>=0)shake=mood.shake;else shake=-1}
 return ANIMALS[guest.kind].draw(age/ANIMALS[guest.kind].time,age,{...c,x:guest.x})
}
// The words under the picture can be read: nothing is over them, and they are on the screen.
function captionClear(){
 if(document.hidden||document.querySelector('dialog[open],#welcome:not([hidden])'))return false
 const r=$id('bridgeHero').getBoundingClientRect()
 return r.height>0&&r.bottom<=innerHeight+4&&r.bottom>=48
}
// The bubble of a fact: what is behind it, and its source.
function factHeld(){return !$id('factBubble').hidden}
function openFact(){
 const fact=riverFact?.words&&RIVER_DATA.facts[riverFact.turn]
 if(!fact)return
 $id('factName').textContent=fact.title;$id('factNote').textContent=fact.note
 $id('factSource').textContent='Source: '+fact.source.label;$id('factSource').href=fact.source.url
 $id('factBubble').hidden=false;$id('factBubble').scrollTop=0;$id('factOpen').setAttribute('aria-expanded','true');$id('factBubble').focus({preventScroll:true})
}
function closeFact(){
 if(!factHeld())return
 const inside=$id('factBubble').contains(document.activeElement)
 $id('factBubble').hidden=true;$id('factOpen').setAttribute('aria-expanded','false')
 if(inside)$id('factOpen').focus({preventScroll:true})
}
$id('factOpen').onclick=()=>factHeld()?closeFact():openFact()
$id('factClose').onclick=closeFact
addEventListener('keydown',e=>{if(e.key==='Escape')closeFact()})
addEventListener('click',e=>{if(factHeld()&&!e.target.closest('#factBubble,#factOpen')){closeFact();e.preventDefault();e.stopPropagation()}},true)
function endGuest(){if(riverFact){riverFact.time=-.7;riverFact.words=null}if(guest){guest=null;visit=shake=-1}}
