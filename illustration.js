const donkey=$id('donkey')
let previousView=null,sceneData,lastFrame=0
function syncScene(){
 const {model,detail}=window.bridgeDisplay
 sceneData=model
 document.body.classList.toggle('detail',!!detail)
 if(previousView!==detail){window.scrollTo(0,0);previousView=detail}
 showFlood();showPlaces();showEvents();showWeek()
 scale=$id('chartClip').clientWidth/342
 if(!detail&&!playback)illustrate(performance.now())
}
// The date and time on the picture: "Fri 1 Jan · 10:37". A replay has less room, and its day is in the panel below.
const weekdays=fmt({weekday:'short'}),dayMonth=fmt({day:'numeric',month:'short'})
const dated=t=>(playback?'Replay · ':weekdays.format(t)+' ')+dayMonth.format(t)+' · '+clock.format(t)
// The words keep their size on every phone. Returns where they end in the drawing, or 0 if they need a place of their own.
let written='',wordsEnd=0
new ResizeObserver(()=>{written=''}).observe($id('words'))
function write(words){
 const box=$id('words'),hero=$id('bridgeHero'),key=words.join('|')+hero.clientWidth
 if(key!==written){
  written=key
  box.querySelectorAll('[data-w]').forEach((el,i)=>{if(el.textContent!==words[i])el.textContent=words[i]})
  hero.classList.remove('apart')
  // In a replay the picture never gets lower again, so that it does not jump with every new word.
  const end=box.offsetHeight*400/(hero.clientWidth||400)
  wordsEnd=playback&&wordsEnd?Math.max(wordsEnd,end):end
  if(wordsEnd>270){hero.classList.add('apart');wordsEnd=0}
 }
 return wordsEnd
}
// The height of the tallest words about a guest or the river. On a narrow phone long words wrap, and never get smaller.
// It is for all of them, so that the picture keeps its height when they come and go.
let toldFor='',toldTall=0
function toldHeight(root,wide){
 if(toldFor===root+'|'+wide)return toldTall
 const probe=$id('guest').cloneNode(true)
 probe.hidden=false;probe.className='fact';probe.style.visibility='hidden';$id('bridgeHero').append(probe)
 toldTall=Math.max(...[...RIVER_FACTS,['A whale! In the Thames!','Spotted about 58 km from here a couple of weeks ago']].map(([title,line])=>{probe.firstChild.textContent=title;probe.lastChild.textContent=line;return probe.offsetHeight}))+3*root
 probe.remove();toldFor=root+'|'+wide
 return toldTall
}
function illustrate(ms){
 const m=playback?.model||sceneData
 if(!m||screen)return
 const r=clamp(m.level||0),now=playback?.time??Date.now(),t=(playback?playback.animation:ms)/1000
 const {sky,lunarInfo,times}=light(now,r)
 const trend=playback?.turnLabel||m.way.split(' ')[0],flowText=!m.current?'Unavailable':m.current.bars<=1?'Slack water':['','','Gentle','Moderate','Strong'][m.current.bars]+(m.current.out?' seaward':' upstream')
 const H=.9*(376-86*r),air=weatherAt(now),edge=(({m,up,down})=>Math.min(m-up,down-m))(sun(now)),z=clamp((edge+48)/95)
 const weather=[weatherWord(air?.code),m.air?.split(',')[0],m.wind].filter(Boolean).join(' · ')
 if(!playback||playback.running&&!playback.hold)flow+=Math.min(.1,(ms-lastFrame)/1000)*(trend==='Falling'?-23:23)
 const caption=playback?.isJune&&visit>=2.36&&visit<(species?8.02:8.22)
 const root=parseFloat(getComputedStyle(document.documentElement).fontSize)/16,wide=$id('bridgeHero').clientWidth||400,told=playback?46*root:toldHeight(root,wide)
 // Under the river, below its ripples, is the room for the words about a guest. When the tide is low there is little black left there, so the drawing is taller then.
 const room=playback?0:Math.max(0,Math.round(H+34+told*400/wide-358))
 $id('bridgeHero').style.setProperty('--told',told+'px')
 const bottom=write([m.place??bridge,dated(now),playback?.isJune?'Summer day':'Predicted tide',weather,m.height,trend,'Local tide height',flowText+(m.current?' (est.)':'')])
 // Large text goes above the drawing, on the ground colour.
 // On a narrow phone the words need more of the sky, so there is more sky above the drawing.
 const extra=Math.max(0,Math.round(bottom-168)),W=bottom>0?skyWords(edge,r,air?.code,bottom,extra):null,box='0 '+-extra+' 400 '+(358+extra+room),art=$id('bridgeArt')
 if(art.getAttribute('viewBox')!==box)art.setAttribute('viewBox',box)
 $id('words').style.color=W?W.css:''
 $id('panorama').innerHTML='<rect width="400" height="'+(358+room)+'" fill="#080808"/>'+(extra?'<rect y="'+-extra+'" width="400" height="'+(extra+1)+'" fill="rgb('+skyAt(edge,r,air?.code,0)[0].map(Math.round)+')"/>':'')+(W?W.soft:'')+'<g transform="scale(1 .9)">'+sky+'</g>'+weatherSky(air,z,H,t)+landmarks(z,H,air)+(W?'<g mask="url(#soft)">'+weatherAir(air,z,H,t)+'</g>'+W.drawn:weatherAir(air,z,H,t))
 // The donkey stays in the page between frames. Safari starts its picture again each time it is taken out.
 $id('visitors').innerHTML=passing(ms,H,air)
 const said=caption?[kinds[species],'Spotted nearby '+ago(species?'2026-08-17':'2026-12-27')]:guest?.words&&guestAge>=0?[HELLO[guest.kind],guest.words]:!guest&&!playback?riverFact?.words:null,sign=$id('guest')
 sign.style.opacity=!said?0:caption?clamp((visit-2.36)*4):guest?clamp(Math.min(guestAge,ANIMALS[guest.kind].time-guestAge)*2):factHeld()?1:clamp(Math.min(riverFact.time,9-riverFact.time)*2)
 const fact=!!said&&!caption&&!guest,tap=$id('factOpen')
 sign.classList.toggle('fact',fact)
 if(tap.hidden===fact)tap.hidden=!fact
 if(fact)tap.setAttribute('aria-label','About this: '+said.join('. '))
 // The last words stay while they fade, and then go, so that a screen reader finds none.
 if(said){sign.hidden=false;if(sign.firstChild.textContent!==said[0]||sign.lastChild.textContent!==said[1]){sign.firstChild.textContent=said[0];sign.lastChild.textContent=said[1]}}else sign.hidden=true
 const [frame,rest]=river(t,r).split('<g id="donHere"></g>'),outer='<g transform="translate(-70 0) scale(.9)">'
 $id('donFrame').setAttribute('transform','translate(-70 0) scale(.9) '+frame.match(/transform="([^"]+)"/)[1])
 $id('foreground').innerHTML=outer+frame+rest+'</g>'+(guest?inFront(guest.kind,still.matches?poseOf(guest.kind):guestAge,H):'')
 donkey.querySelector('#earLeft').setAttribute('transform',ears.left)
 donkey.querySelector('#earRight').setAttribute('transform',ears.right)
 const astro=times+'<br><em>'+lunarInfo.desc+'</em><br>'+lunarInfo.when
 if($id('astro').innerHTML!==astro)$id('astro').innerHTML=astro
 lastFrame=ms
}
$id('times').onclick=document.querySelector('.openTides').onclick=()=>go('tides')
$id('near').onclick=()=>go('near')
// The replay is the last file to load, and a timer may come before it.
const waits=()=>typeof playback==='undefined'||playback||document.hidden
setInterval(()=>{if(!waits()&&!still.matches)illustrate(performance.now())},65)
// With Reduce Motion the picture changes only when a guest comes or goes.
setInterval(()=>{if(!waits()&&still.matches)illustrate(performance.now())},1000)
