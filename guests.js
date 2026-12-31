// Who visits the donkey, what is said about them, and how the donkey takes it. The iPhone app has the same in Guests.swift, Mood.swift and Weather.swift.
const HELLO={swan:"A swan, looking important",mallards:"Two mallards, no plans",cormorant:"A cormorant, off to lunch",heron:"A heron, fashionably late",parakeets:"Parakeets! Loud as ever",geese:"Geese. Act natural",swifts:"Swifts, in a hurry",bats:"Bats, on the night shift",wagtail:"A wagtail, here for the view",kingfisher:"A kingfisher! Nobody move",gull:"A gull. Hide the chips",seal:"A seal, just being nosy",porpoise:"A porpoise, here on porpoise",dolphin:"A dolphin, showing off",beluga:"A beluga! Miles from home",pilotWhale:"A pilot whale, slightly lost",whale:"A whale! In the Thames!"}
const EARBIRDS=['wagtail','kingfisher','gull'],SEA=['seal','porpoise','dolphin','beluga','pilotWhale','whale']

// Credit and caption use the same record. Keep this order across visits and reloads.
const RIVER_FACTS=RIVER_DATA.facts.map(({title,line})=>[title,line])

// How people say it: "last Sunday", "back in October", "in 2022". Counted again each time it is shown, by the date in London.
function ago(day,now=Date.now()){
 const then=new Date(day+'T00:00:00Z'),n=daysAgo(day,now),say=o=>then.toLocaleDateString('en-GB',{timeZone:'UTC',...o})
 if(isNaN(then))return 'a while ago'
 return n<=0?'today':n===1?'yesterday':n<7?'last '+say({weekday:'long'}):n<14?'about a week ago':n<21?'a couple of weeks ago':n<46?'a few weeks ago':n<320?'back in '+say({month:'long'}):n<411?'about a year ago':'in '+say({year:'numeric'})
}
const daysAgo=(day,now=Date.now())=>Math.round((Date.parse(londonDay(now))-Date.parse(day))/864e5)
const spotted=r=>'Spotted '+(r.km==null?'':r.km<1?'close by ':'about '+Math.round(r.km)+' km from here ')+ago(r.day)

// The latest confirmed record of each kind near the place, from iNaturalist: wild, and at a position that is not hidden.
const LAND_TAXA=[['wagtail',13695],['kingfisher',2599],['gull',144510],['swan',6921],['mallards',6930],['cormorant',4270],['heron',4954],['parakeets',18911],['geese',7089],['swifts',6638],['bats',40268]]
// The first that fits. 152871 is every whale, dolphin and porpoise.
const SEA_TAXA=[['seal',41687],['porpoise',41437],['beluga',41461],['pilotWhale',41529],['dolphin',41479],['whale',152871]]
// Many records of whales and dolphins are of dead ones on a beach. Only those marked as alive count, and these, whose photos were looked at. The other one is a news page about the animal's death.
const ALIVE=[401019229,221710405,208593366,408721744,319167322],DEAD=[233070231]
async function recordsOf(list,[lat,lng],within){
 const page=await fetch('https://api.inaturalist.org/v2/observations?taxon_id='+list.map(k=>k[1])+'&lat='+lat+'&lng='+lng+'&radius='+within+'&quality_grade=research&captive=false&obscuration=none&order_by=observed_on&order=desc&per_page=200&fields=(id:!t,observed_on:!t,location:!t,positional_accuracy:!t,taxon:(id:!t,ancestor_ids:!t),annotations:(controlled_attribute_id:!t,controlled_value_id:!t))').then(r=>r.ok?r.json():null).catch(()=>null)
 if(!Array.isArray(page?.results))return null
 const found={}
 for(const o of page.results){
  const kind=list.find(([,n])=>o.taxon?.id===n||o.taxon?.ancestor_ids?.includes(n))?.[0]
  if(!kind||found[kind]||!/^\d{4}-\d\d-\d\d$/.test(o.observed_on))continue
  const life=(o.annotations??[]).filter(a=>a.controlled_attribute_id===17).map(a=>a.controlled_value_id)
  if(life.includes(19)||DEAD.includes(o.id)||SEA.indexOf(kind)>0&&!life.includes(18)&&!ALIVE.includes(o.id))continue
  const p=(o.location??'').split(',').map(Number)
  found[kind]={day:o.observed_on,id:o.id,km:p.length===2&&(o.positional_accuracy??0)<=2000?Math.hypot((p[0]-lat)*111.32,(p[1]-lng)*111.32*Math.cos(lat*Math.PI/180)):null}
 }
 return found
}
// Sea animals are rare, so they are looked for along the whole tidal river, and years back. Null if nothing answered, which is not the same as nobody seen.
async function whoWasSeen(at){
 const [near,sea]=await Promise.all([recordsOf(LAND_TAXA,at,3),recordsOf(SEA_TAXA,at,60)])
 if(!near&&!sea)return null
 const found={...near}
 if(near&&Object.values(near).filter(r=>daysAgo(r.day)<=30).length<4)
  for(const [k,r] of Object.entries(await recordsOf(LAND_TAXA,at,10)??{}))if(!found[k]||daysAgo(found[k].day)>30&&r.day>found[k].day)found[k]=r
 return {...found,...sea}
}
// Kept on this device for 6 hours. Half an answer is used, but asked again after 10 minutes. Every place has both kinds.
const seenNear={}
function lookForGuests(){
 const place=bridge,kept=seenNear[place]??=disk.get('guests.'+place,null)??{}
 if(kept.waiting||kept.found&&Date.now()-kept.at<6*36e5)return
 kept.waiting=true
 whoWasSeen(phone.PLACES[place].mid).catch(()=>null).then(found=>{const whole=found&&Object.keys(found).some(k=>SEA.includes(k))&&Object.keys(found).some(k=>!SEA.includes(k));seenNear[place]=found?{found,at:Date.now()-(whole?0:6*36e5-6e5)}:{failed:true,found:kept.found,at:kept.at};if(found)disk.set('guests.'+place,seenNear[place])})
}

// Who comes next. The first after opening is somebody seen lately. A sea animal is a surprise: 1 in 4 on opening, and 1 in 8 later.
// Without an answer from iNaturalist, one that lives there passes without words, and never a sea animal.
function pickGuest(found,c,opening,last,chance=Math.random()){
 const any=list=>list[Math.floor(Math.random()*list.length)],others=Object.keys(ANIMALS).filter(k=>k!==last)
 if(!found)return any(others.filter(k=>!SEA.includes(k)&&ANIMALS[k].home()&&ANIMALS[k].when(c)))
 const sea=others.filter(k=>SEA.includes(k)&&found[k]),land=others.filter(k=>!SEA.includes(k)&&found[k]&&ANIMALS[k].when(c)),since=most=>land.filter(k=>daysAgo(found[k].day)<=most)
 return chance<(opening?.25:.125)&&any(sea)||opening&&any(since(30))||any(since(365))||(opening?any(sea):undefined)
}

// How the donkey takes a sea animal. All of them get the same start: a hop, ears up, both eyes open and a beat of stillness, then a happy wiggle.
// look: 1 is right and -1 left. wide: 1 with both eyes open, for it gives up its wink only for these guests. wave: degrees of its right ear.
const CALM={x:0,y:0,tilt:0,ears:0,wiggle:0,wave:0,look:0,lookUp:0,wide:0,shut:0,hush:0,shake:-1},joyAt=k=>({...CALM,ears:1,y:-6,wide:1,look:k==='porpoise'?-1:1,tilt:k==='porpoise'?-8:6})
const easeTo=(s,a,b)=>{const u=clamp((s-a)/(b-a));return u*u*(3-2*u)}
function moodAt(kind,s){
 if(!SEA.includes(kind)||s<0||s>=ANIMALS[kind].time)return CALM
 const to=(a,b)=>easeTo(s,a,b),up=a=>to(a,a+.18),wag=a=>{const q=s-a;return q>0&&q<1.8?Math.sin(20*q)*Math.exp(-2*q):0},hop=(a,high)=>{const q=(s-a)/.55;return q>0&&q<1?-high*Math.sin(Math.PI*q):0}
 const first={seal:.7,beluga:1,pilotWhale:1.2,whale:1.2}[kind]??.8
 const m={...CALM,y:hop(first,14),wide:up(first)-to(first+1.4,first+1.7),hush:up(first)-to(first+1.1,first+1.3),wiggle:wag(first+1.4)}
 if(kind==='seal'){
  // It copies the seal. When that goes under, the donkey looks for it and droops, and then there it is again, nearer.
  m.look = up(0.7) - 2 * (up(4.7) - up(5.5)) - to(15, 15.5)
  m.ears = up(0.7) - 1.9 * to(4.3, 4.9) + 1.9 * up(6.4) - to(14.4, 15.2)
  m.wide += up(6.4) - to(7.6, 7.9)
  m.y += 6 * (to(4.3, 4.9) - up(6.3)) + hop(6.4, 18) + hop(13.1, 9) + hop(13.7, 7)
  m.tilt = 12 * Math.sin(1.5 * (s - 7.6)) * (to(7.6, 8) - to(11.5, 12))
  m.hush = Math.max(m.hush, to(7.4, 7.8) - to(11.5, 12))
  m.wiggle += wag(13)
 }else if(kind==='dolphin'){
  // It nods along, and follows the leap over its head.
  const nod = to(4, 4.3) - to(6.6, 6.9)
  m.look = up(0.8) - 2 * to(10.1, 11.2) + to(14, 14.5)
  m.lookUp = 0.4 * (up(3.2) - up(8.3)) + to(9.7, 10) - to(11.3, 11.6)
  m.ears = up(0.8) - to(13.6, 14.4)
  m.wide += up(9.6) - to(11.7, 12)
  m.y += -8 * Math.abs(Math.sin(2.5 * s)) * nod + hop(11.6, 20) + hop(12.2, 14)
  m.tilt = 5 * Math.sin(5 * s) * nod + 10 * to(9.6, 9.9) - 20 * to(10, 11.3) + 10 * to(12.6, 13.2)
  m.wiggle += wag(11.6)
 }else if(kind==='porpoise'){
  // It looks for the porpoise where that was, and gets a fright: it is on the other side.
  const search = to(4.9, 5.5) - up(7.3)
  m.look = up(0.8) - 2 * up(7.4) + to(12.4, 13.2)
  m.lookUp = -0.5 * search
  m.x = 8 * search - 8 * (to(8.6, 9.2) - to(11.3, 11.8))
  m.tilt = 10 * search - 11 * (up(7.4) - to(11.6, 12.4))
  m.ears = up(0.8) - 0.9 * search - to(13, 14)
  m.wide += up(7.4) - to(8.7, 9)
  m.y += hop(7.4, 18)
  m.wiggle += wag(10.8)
 }else if(kind==='beluga'){
  // It nods back, and gets a ring of bubbles.
  m.look = up(1) - to(14.8, 15.4)
  m.ears = up(1) - to(14, 14.8)
  m.tilt = 9 * Math.sin(1.6 * s - 0.5) * (to(3.2, 3.8) - to(9.3, 9.9))
  m.wide += up(6.6) - to(8.2, 8.5)
  m.y += hop(6.9, 9) + hop(11.8, 9)
  m.wiggle += wag(11.7)
 }else if(/hale$/.test(kind)){
  // It looks up at the blow, gets it on its head, shakes itself dry, and waves back at the tail with its ear.
  const rained = to(4, 4.4) - to(5.6, 5.9)
  m.look = up(1.2) - to(16.8, 17.4)
  m.lookUp = to(2.6, 2.9) - to(4.2, 4.4)
  m.ears = up(1.2) - 1.6 * rained - to(16.6, 17.4)
  m.wide = up(1.2) - to(3.9, 4.1)
  m.hush = up(1.2) - to(4, 4.3)
  m.shut = to(3.9, 4) - to(4.9, 5)
  m.tilt = -10 * (to(2.6, 3) - to(4.2, 4.6))
  m.y += hop(8.1, 10) + hop(10.9, 9)
  m.shake = s >= 4.6 && s < 8 ? s - 4.6 : -1
  m.wiggle = wag(8.1)
  m.wave = 16 * Math.sin(8 * (s - 14)) * (to(14, 14.3) - to(16.6, 17))
 }
 return m
}
// When the picture of each kind is best, for a still one with Reduce Motion.
const poseOf=k=>({dolphin:3.8,beluga:3.8,seal:9.5,porpoise:9.5,pilotWhale:8,whale:8,wagtail:5,kingfisher:5,gull:5})[k]??ANIMALS[k].time*(['mallards','heron','geese'].includes(k)?.16:.82)
