// The forecast, straight from MET Norway to this device. Its rules: no more than one request for a place in three hours, nor before
// the time in its Expires header, no extra headers, short coordinates, and a credit. See https://api.met.no/doc/TermsOfService
// It gives the hours to come only, so the hours before now are those that this device kept from earlier answers.
const MET_URL="https://api.met.no/weatherapi/locationforecast/2.0/compact",MET_WAIT=3*HOUR,MET_RETRY=10*6e4
const met=disk.get("met",null)??(()=>{
  // The first time, what was kept from the service before goes, so that none of it is shown under the new name.
  for(const s of Object.values(states))if(s?.d)s.d.w=null;
  save();return {places:{},pause:0}})()
const asked=new Map()
// Its words for the sky as WMO codes, which the drawings use. A word that is not known stays unknown. Sleet is drawn as rain.
function skyCode(symbol){
  const s=String(symbol??"").replace(/_(day|night|polartwilight)$/,"").replace(/^lightss/,"lights")
  if(/^(light|heavy)?(rain|sleet|snow)(showers)?andthunder$/.test(s))return 95
  const plain={clearsky:0,fair:1,partlycloudy:2,cloudy:3,fog:45}[s]
  if(plain!=null)return plain
  const m=s.match(/^(light|heavy)?(rain|sleet|snow)(showers)?$/)
  if(!m)return null
  const k=m[1]==="light"?0:m[1]==="heavy"?2:1
  return (m[2]==="snow"?(m[3]?[85,85,86]:[71,73,75]):m[3]?[80,81,82]:[61,63,65])[k]
}
// By hour: [sky, wind in km/h, direction, temperature, rain in mm]. The steps of six hours after them are left out. An odd value makes the whole answer one that is not used.
function metHours(body){
  const list=body?.properties?.timeseries,units=body?.properties?.meta?.units,out={},within=(v,a,b)=>typeof v==="number"&&v>=a&&v<=b,now=Math.floor(Date.now()/HOUR)
  if(!Array.isArray(list)||units?.wind_speed!=="m/s"||units?.air_temperature!=="celsius")return null
  for(const x of list){
    const t=Date.parse(x?.time),i=x?.data?.instant?.details,n=x?.data?.next_1_hours
    if(!n)continue
    if(t%HOUR!==0||!within(i?.wind_speed,0,90)||!within(i?.wind_from_direction,0,360)||!within(i?.air_temperature,-60,60))return null
    const mm=n.details?.precipitation_amount
    out[t/HOUR]=[skyCode(n.summary?.symbol_code),i.wind_speed*3.6,i.wind_from_direction,i.air_temperature,within(mm,0,500)?mm:null]
  }
  return out[now]||out[now+1]?out:null
}
// The sun here, from the same sum as the picture's. That is for London, and the sun is 4 minutes earlier for each degree east.
function sunDays(lon){
  const sunrise=[],sunset=[],noon=Date.parse(londonDay(Date.now())+"T12:00:00Z"),east=4*(lon+.1225)
  for(let d=-1;d<8;d++){const s=sun(noon+d*24*HOUR);sunrise.push((s.zero+(s.up-east)*6e4)/1000);sunset.push((s.zero+(s.down-east)*6e4)/1000)}
  return {sunrise,sunset}
}
function metReply(place,lon){
  const all=Object.keys(place?.hours??{}).map(Number).sort((a,b)=>a-b),hours=all.length?Array.from({length:Math.min(96,all.at(-1)-all[0]+1)},(_,i)=>all[0]+i):[],col=i=>hours.map(h=>place.hours[h]?.[i]??null)
  const hourly=hours.length?{time:hours.map(h=>h*3600),weather_code:col(0),wind_speed_10m:col(1),wind_direction_10m:col(2),temperature_2m:col(3),precipitation:col(4)}:null
  return new Response(JSON.stringify({daily:sunDays(lon),hourly}),{headers:{"Content-Type":"application/json"}})
}
async function askMet(key,lat,lon){
  const now=Date.now(),place=met.places[key]??={hours:{},next:0,at:0},spread=Math.random()*MET_RETRY
  // Written down before the answer, so that a request that fails is not repeated at once.
  place.next=now+MET_RETRY+spread;disk.set("met",met)
  try{
    const r=await netFetch(MET_URL+"?lat="+lat+"&lon="+lon,{signal:AbortSignal.timeout?.(15000)})
    // Too many requests, or not allowed: no place is asked for again for three hours.
    if(r.status===429||r.status===403)met.pause=now+MET_WAIT+spread
    const hours=r.ok?metHours(await r.json()):null
    if(hours){
      // Of older answers, only the hours before this one stay, for the replay.
      const past=Math.floor(now/HOUR)-25,first=Math.min(...Object.keys(hours).map(Number))
      place.hours={...Object.fromEntries(Object.entries(place.hours).filter(([h])=>h>=past&&h<first)),...hours};place.at=now
      place.next=Math.max(now+MET_WAIT,Date.parse(r.headers.get("Expires"))||0)+spread
    }
  }catch{}
  disk.set("met",met)
}
const metKey=(lat,lon)=>Number(lat).toFixed(2)+","+Number(lon).toFixed(2)
async function forecast(url){
  const q=new URL(url).searchParams,key=metKey(q.get("latitude"),q.get("longitude")),[lat,lon]=key.split(",")
  if(navigator.onLine&&!document.hidden&&Date.now()>=Math.max(met.pause,met.places[key]?.next??0)&&!asked.has(key))asked.set(key,askMet(key,lat,lon).finally(()=>asked.delete(key)))
  await asked.get(key)
  return metReply(met.places[key],Number(lon))
}
// For the sheet behind Conditions: when the forecast came.
function forecastAge(){
  const p=phone.PLACES[bridge],at=met.places[metKey(p.lat,p.lon)]?.at
  return at?[["Forecast received",longDay(londonDay(at),{day:"numeric",month:"short"})+", "+clock.format(at)]]:[]
}
