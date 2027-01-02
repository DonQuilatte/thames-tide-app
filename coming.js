// Every tide of the next seven days, on Tides.
let toldWeek=''
const make=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls})
const londonDay=ms=>new Date(ms).toLocaleDateString('en-CA',{timeZone:'Europe/London'})
const longDay=(d,o)=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',...o})
const nearDay=d=>d===londonDay(Date.now())?'Today':d===londonDay(Date.now()+864e5)?'Tomorrow':null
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
