// Nearby: the map is drawn, and the lists under it are rows of the page, each as wide as the page.
const OFFENCES={'violent-crime':'Violence and sexual offences','criminal-damage-arson':'Criminal damage and arson','possession-of-weapons':'Possession of weapons','public-order':'Public order','theft-from-the-person':'Theft from the person','vehicle-crime':'Vehicle crime','bicycle-theft':'Bicycle theft','other-theft':'Other theft','other-crime':'Other crime'}
const offence=k=>OFFENCES[k]??k.replace(/-/g,' ').replace(/^./,s=>s.toUpperCase()),sumOf=kinds=>Object.values(kinds??{}).reduce((a,b)=>a+b,0)
// The change since the month before, as a share of it. From fewer than 20 reports a share says little and looks large, so there is none.
const shiftOf=(n,was)=>was>=20?(n===was?'0%':(n>was?'▲ ':'▼ ')+(Math.round(Math.abs(n-was)/was*100)||'<1')+'%'):''
const monthOf=m=>new Date(m+'-01T00:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})
const PLACE_AT={'Hammersmith Bridge':[51.4882,-.2305],'Kew Bridge':[51.487,-.2875],'Chelsea Bridge':[51.4848,-.15],'London Bridge':[51.5079,-.0877]}
// Reports are counted in a square with the bridge in the middle. Its side in km, from the request in widget.js.
const CRIME_KM={'Hammersmith Bridge':1.3,'Kew Bridge':.9,'Chelsea Bridge':1.2,'London Bridge':1.3}
const nearMap=()=>46+(crime?250:330)
function trimNearby(){
 const near=window.bridgeDisplay.detail==='near',river=$id('river')
 river.style.overflow=near?'hidden':''
 if(!near)return
 river.style.height=nearMap()*scale+'px'
 // What the drawing has under the map is out of sight, so its links go too.
 for(const el of [...$id('taps').children])if(parseFloat(el.style.top)>=(nearMap()-4)*scale)el.remove()
}
let toldNear=''
function showNearby(){
 const {model:m,detail}=window.bridgeDisplay,box=$id('nearby')
 box.hidden=detail!=='near'
 if(box.hidden)return
 const s=states[bridge]?.d,p=s?.police,spot=PLACE_AT[bridge],since=new Date(Date.now()-14*864e5).toISOString().slice(0,10)
 const wild='https://www.inaturalist.org/observations?lat='+spot[0]+'&lng='+spot[1]+'&radius=1.5&quality_grade=research&iconic_taxa=Aves,Mammalia&d1='+since
 const parts=[['Wildlife sightings',m.seal,wild,m.wild.length?m.wild.map(w=>[w.name,w.when]):[[s?.n?'No recent sightings':asking?'Checking…':'Not available now','']]],
  ['Conditions','','https://open-meteo.com/',[['Weather',m.air],['Wind',m.wind],['Gusts',m.gust]].filter(r=>r[1])]]
 if(!parts[1][3].length)parts[1][3]=[['No weather yet','']]
 if(crime){
  let rows=[[asking?'Checking…':'Not available now','']],note=''
  if(p?.kinds){
   const was=p.before?.kinds,all=Object.entries(p.kinds).sort((a,b)=>b[1]-a[1]),line=(name,n,old)=>[name,n+(was?', was '+old:''),was?shiftOf(n,old):'']
   for(const k of Object.keys(was??{}))if(!(k in p.kinds))all.push([k,0])
   rows=[line('All reports',sumOf(p.kinds),sumOf(was)),...all.map(([k,n])=>line(offence(k),n,was?.[k]??0))]
   note='In a '+CRIME_KM[bridge]+' km square around the bridge. '+monthOf(p.month)+(was?' (was: '+monthOf(p.before.month)+')':'')
  }
  parts.push(['Crime reports',note,'https://data.police.uk/about/',rows,'Percentages are shown only where the month before had 20 reports or more. Places are approximate. Anti-social behaviour is not counted.'])
 }
 const key=JSON.stringify(parts)
 if(key===toldNear)return
 toldNear=key
 const el=(tag,text,cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls})
 box.replaceChildren(...parts.map(([title,side,href,rows,foot],i)=>{
  const part=el('section',''),head=el('h2',''),a=Object.assign(el('a',title),{href,target:'_blank',rel:'noopener'}),list=el('dl','')
  a.insertAdjacentHTML('beforeend',' <svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4H4v12h12v-4M11 3h6v6M17 3l-8 8"/></svg>')
  head.append(a);part.append(head)
  if(side)part.append(el('p',side))
  for(const [name,value,shift] of rows){
   const row=el('div','',shift===undefined?'':'three');row.append(el('dt',name),el('dd',value))
   if(shift!==undefined){const d=el('dd',shift);if(/^[▲▼]/.test(shift))d.setAttribute('aria-label',shift.replace('▲','up').replace('▼','down').replace('<1','less than 1'));row.append(d)}
   list.append(row)
  }
  part.append(list)
  if(!i){const b=el('button','','donkey');b.append(el('span','Donkey'),el('span','Made by DonQ'));b.onclick=()=>{$id('credits').open=true;$id('more').showModal()};part.append(b)}
  if(foot)part.append(el('p',foot))
  return part
 }))
}
