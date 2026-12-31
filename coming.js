// River events on Nearby, and the next seven days on Tides.
// The port's calendar does not let a web page read it, so this is a copy from the iPhone app. Bring in a new copy, with its date, before publishing.
const EVENTS_READ='2026-12-31',PORT='https://pla.co.uk/river-events'
// `at` is the places that it passes, by their place in BRIDGES.
const EVENTS=[
 {"day":"2026-12-31","name":"New Year’s Eve fireworks","starts":"Event from 20:00 to 00:30","course":"By the London Eye","about":"The viewing areas are for ticket holders only, and tickets have sold out. Streets near the river close from about 14:00.","sure":1,"at":[],"url":"https://www.london.gov.uk/events/london-new-years-eve-2026","from":"From the Mayor of London’s page, read on 30 December 2026."},
 {"day":"2027-01-31","name":"Quintin Head of the River Race","hours":"07:15 to 11:15","course":"Kew Railway Bridge to Fulham Railway Bridge","controls":1,"sure":1,"at":[0],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-02-28","name":"Hammersmith Head of the River Race","hours":"09:00 to 13:00","course":"Kew Railway Bridge to Fulham Railway Bridge","controls":1,"sure":1,"at":[0],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-03-06","name":"Women’s Head of the River Race","starts":"15:15","hours":"14:15 to 18:15","course":"Kew Railway Bridge to Fulham Railway Bridge","about":"Up to 320 women’s crews.","controls":1,"sure":1,"at":[0],"url":"https://www.wehorr.org/","from":"From the Port of London Authority’s calendar, and the organiser’s page read on 30 December 2026."},
 {"day":"2027-03-19","name":"Schools’ Head of the River Race","hours":"13:00 to 17:00","course":"Kew Railway Bridge to Fulham Railway Bridge","controls":1,"sure":1,"at":[0],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-03-20","name":"Head of the River Race","starts":"14:45","hours":"13:45 to 17:45","course":"Mortlake to Putney","about":"Up to 400 crews of eight.","controls":1,"sure":1,"at":[0],"url":"https://www.horr.co.uk/","from":"From the Port of London Authority’s calendar, and the organiser’s page read on 30 December 2026."},
 {"day":"2027-03-21","name":"Veterans’ Head of the River Race","hours":"14:30 to 18:30","course":"Kew Railway Bridge to Fulham Railway Bridge","controls":1,"sure":1,"at":[0],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-04-11","name":"Oxbridge Challenge and Flotilla","at":[],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-04-11","name":"The Boat Race","starts":"15:40 and 16:40","hours":"08:00 to 17:00","course":"Putney to Mortlake","about":"Oxford against Cambridge, with a women’s and a men’s race.","controls":1,"sure":1,"at":[0,1],"url":"https://www.theboatrace.org/news/the-chanel-j12-boat-race-2027-date-confirmed","from":"From the Port of London Authority’s calendar, and the organiser’s page read on 30 December 2026."},
 {"day":"2027-05-16","name":"The Tudor Pull","course":"Teddington Lock to Tower Bridge","at":[0,1,2,3,4],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-06-12","name":"Thames Sailing Barge Match","at":[],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-06-25","name":"Richmond Regatta","at":[],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-06-26","name":"Richmond Regatta","at":[],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-06-26","name":"Tideway Dinghy Derby","course":"Putney Hard to Westminster Bridge","controls":1,"at":[2,4],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-06-30","name":"The Admiral of the Port Challenge","at":[],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-07-11","name":"Swim London","course":"Ferry Quay, Brentford to Putney Hard","at":[0,1],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-07-29","name":"Port of London Challenge","at":[],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
 {"day":"2027-09-18","name":"Great River Race","course":"Masthouse Terrace Pier to Ham Landing","controls":1,"at":[0,1,2,3,4],"url":"https://pla.co.uk/river-events","from":"From the Port of London Authority’s calendar."},
]
let eventsOn=disk.get('events',true),allEvents=false,toldEvents='',toldWeek=''
const make=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls})
const londonDay=ms=>new Date(ms).toLocaleDateString('en-CA',{timeZone:'Europe/London'})
const longDay=(d,o)=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',...o})
const nearDay=d=>d===londonDay(Date.now())?'Today':d===londonDay(Date.now()+864e5)?'Tomorrow':null
const comingEvents=()=>EVENTS.filter(e=>e.day>=londonDay(Date.now()))
// The next famous race is always one of the first few.
function fewEvents(list,n){const first=list.slice(0,n),race=list.find(e=>/boat race|great river race/i.test(e.name));return !race||first.includes(race)?first:[...first.slice(0,-1),race]}
function eventDetail(e){
 const rows=[['Date',longDay(e.day,{weekday:'short',day:'numeric',month:'long',year:'numeric'}).replace(',','')],['Starts',e.starts],[e.controls?'River controls':'Time',e.hours],['Where',e.course],['Status',e.sure?'Confirmed':'Not confirmed yet']].filter(r=>r[1])
 return {kind:'event',title:e.name,subtitle:'',rows,note:[e.about,e.controls&&'The Port of London Authority plans to close the river or control its traffic for this.','It can move or be cancelled, so check before you go.',e.from].filter(Boolean).join(' '),url:e.url,link:e.url===PORT?'Port of London Authority river events':'Organiser’s page'}
}
function eventRow(e){
 const row=make('button','','event'),words=make('span'),starts=e.starts?', '+e.starts[0].toLowerCase()+e.starts.slice(1):''
 words.append(make('b',e.name),make('span',(nearDay(e.day)??longDay(e.day,{weekday:'long',day:'numeric',month:'long'}))+starts,'when'))
 if(!e.sure)words.append(make('small','Not confirmed yet'))
 row.append(words);row.onclick=()=>openSheet(eventDetail(e))
 return row
}
function showEvents(){
 const box=$id('events'),show=eventsOn&&window.bridgeDisplay.detail==='near'
 box.hidden=!show
 if(!show)return
 const key=[bridge,allEvents,londonDay(Date.now())].join()
 if(key===toldEvents)return
 toldEvents=key
 const place=BRIDGES.findIndex(b=>b[0]===bridge),all=comingEvents(),here=all.filter(e=>e.at.includes(place)),rest=all.filter(e=>!e.at.includes(place)),n=here.length?2:5,parts=[make('h2','Coming up on the river')]
 const group=(title,list)=>{if(title)parts.push(make('h3',title));parts.push(...list.map(eventRow))}
 if(here.length)group('Passing '+bridge,allEvents?here:fewEvents(here,4))
 if(rest.length)group(here.length?'Elsewhere on the Thames':'',allEvents?rest:fewEvents(rest,n))
 if(!all.length)parts.push(make('p','No more events are in this copy of the calendar.'))
 if(!allEvents&&(here.length>4||rest.length>n)){const b=make('button','Show all '+all.length,'all');b.onclick=()=>{allEvents=true;showEvents()};parts.push(b)}
 const from=make('p');from.append('From the ',Object.assign(make('a','Port of London Authority’s calendar'),{href:PORT,target:'_blank',rel:'noopener'}),', read on '+longDay(EVENTS_READ,{day:'numeric',month:'long',year:'numeric'})+'. Dates can change.')
 box.replaceChildren(...parts,from)
}
// Every tide of the next seven days. A tide is dark if it is before sunrise or after sunset.
// The marked one is the lowest low tide at least an hour inside daylight. It says nothing about whether the river is safe.
function weekOf(){
 const s=states[bridge]?.d,now=Date.now(),days=[],sums=day=>{const c=sun(Date.parse(day+'T12:00:00Z'));return [c.zero+c.up*6e4,c.zero+c.down*6e4]}
 // The forecast has the sun for the first days only. The later ones are worked out, and moved by as much as the last forecast day differs.
 const known=Object.fromEntries((s?.s??[]).map(x=>[londonDay(x[0]*6e4),x.map(m=>m*6e4)])),end=Object.keys(known).sort().at(-1),gap=end?sums(end).map((v,i)=>known[end][i]-v):[0,0]
 let best=null
 for(const [t,h,k] of s?.ext??[]){
  const at=t*6e4,day=londonDay(at)
  if(at<=now)continue
  if(day>londonDay(now+6*864e5))break
  if(days.at(-1)?.day!==day){const [up,down]=known[day]??sums(day).map((v,i)=>v+gap[i]);days.push({day,up,down,tides:[]})}
  const d=days.at(-1),tide={at,h,high:k>0,dark:at<d.up||at>d.down}
  d.tides.push(tide)
  if(k<0&&at>=d.up+36e5&&at<=d.down-36e5&&(!best||h<best.h))best=tide
 }
 if(best)best.best=true
 return days
}
const SUN='<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="4.2"/><path d="M10 1v3M10 16v3M1 10h3M16 10h3M3.600 3.600l2.100 2.100M14.300 14.300l2.100 2.100M3.600 16.400l2.100 -2.100M14.300 5.700l2.100 -2.100" stroke="currentColor" stroke-width="1.800"/></svg> '
function showWeek(){
 const box=$id('week'),show=window.bridgeDisplay.detail==='tides'
 box.hidden=!show
 if(!show)return
 const days=weekOf(),key=bridge+JSON.stringify(days)
 if(key===toldWeek)return
 toldWeek=key
 const parts=[make('h2','Next 7 days')],marked=days.some(d=>d.tides.some(t=>t.best))
 for(const d of days){
  const list=make('ul')
  parts.push(make('h3',nearDay(d.day)??longDay(d.day,{weekday:'long',day:'numeric',month:'long'})),make('p','Sunrise '+clock.format(d.up)+' · Sunset '+clock.format(d.down)))
  for(const t of d.tides){
   const row=make('li','',(t.dark?'dark ':'')+(t.best?'best':'')),time=make('span',clock.format(t.at))
   if(t.dark)time.insertAdjacentHTML('beforeend',' <svg viewBox="0 0 20 20" role="img" aria-label="In the dark"><path d="M8 2A8 8 0 1 0 18 12A7 7 0 0 1 8 2Z"/></svg>')
   row.append(make('span',t.high?'High':'Low'),time,make('span',(t.h/100).toFixed(1).replace('-0.0','0.0').replace('-','−')+' m'))
   if(t.best)row.append(Object.assign(make('b'),{innerHTML:SUN+'Lowest daylight low tide'}))
   list.append(row)
  }
  parts.push(list)
 }
 parts.push(make('p','Times and heights are estimates from river gauges. A moon marks a tide in the dark. '+(marked?'The marked low tide is at least an hour after sunrise and an hour before sunset. It does not mean that the foreshore is safe. ':'')+'The last day may not be complete.'))
 box.replaceChildren(...parts)
}
$id('events-on').checked=eventsOn
$id('events-on').onchange=e=>{eventsOn=e.target.checked;disk.set('events',eventsOn);draw()}
