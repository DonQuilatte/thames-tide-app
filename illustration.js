const donkey=$id('donkey')
let previousView,sceneData,lastFrame=0
const getButton=label=>Array.from($id('taps').children).find(x=>x.getAttribute('aria-label')===label)
function syncScene(){
 const {model,detail}=window.bridgeDisplay
 sceneData=model
 $id('june').hidden=bridge!=='Hammersmith Bridge'||!!playback?.isJune
 document.body.classList.toggle('detail',!!detail)
 scale=$id('chartClip').clientWidth/342
 $id('river').style.marginTop=detail?'0':(-94*scale)+'px'
 if(previousView!==detail){window.scrollTo(0,0);previousView=detail}
 showFlood();showNearby();showEvents();showWeek()
 $id('astro').hidden=!!detail
 if(!detail&&!playback)illustrate(performance.now())
}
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
function illustrate(ms){
 const m=playback?.model||sceneData
 if(!m||window.bridgeDisplay.detail)return
 const r=clamp(m.level||0),now=playback?.time??Date.now(),t=(playback?playback.animation:ms)/1000
 const {sky,lunarInfo,times}=light(now,r)
 const trend=playback?.turnLabel||m.way.split(' ')[0],flowText=!m.current?'Unavailable':m.current.bars<=1?'Slack water':['','','Gentle','Moderate','Strong'][m.current.bars]+(m.current.out?' seaward':' upstream')
 const H=.9*(376-86*r),air=weatherAt(now),edge=(({m,up,down})=>Math.min(m-up,down-m))(sun(now)),z=clamp((edge+48)/95)
 const weather=[weatherWord(air?.code),m.sky?.[2]?.replace('°',' °C'),m.wind].filter(Boolean).join(' · ')
 if(!playback||playback.running&&!playback.hold)flow+=Math.min(.1,(ms-lastFrame)/1000)*(trend==='Falling'?-23:23)
 const caption=playback?.isJune&&visit>=2.36&&visit<(species?8.02:8.22)
 const bottom=write([m.place??bridge,(playback?'Replay · ':'')+clock.format(now),playback?.isJune?'Summer · predicted':'Predicted tide',weather,m.height,trend,'Local tide height',flowText+(m.current?' (est.)':'')])
 $id('guest').style.opacity=caption?clamp((visit-2.36)*4):0
 if(caption){$id('guest').firstChild.textContent=kinds[species];$id('guest').lastChild.textContent=species?'Seen nearby on 17 August 2026':wagtailDate()}
 // Large text goes above the drawing, on the ground colour.
 // On a narrow phone the words need more of the sky, so there is more sky above the drawing.
 const extra=Math.max(0,Math.round(bottom-168)),W=bottom>0?skyWords(edge,r,air?.code,bottom,extra):null,box='0 '+-extra+' 400 '+(358+extra),art=$id('bridgeArt')
 if(art.getAttribute('viewBox')!==box)art.setAttribute('viewBox',box)
 $id('words').style.color=W?W.css:''
 $id('panorama').innerHTML='<rect width="400" height="358" fill="#080808"/>'+(extra?'<rect y="'+-extra+'" width="400" height="'+(extra+1)+'" fill="rgb('+skyAt(edge,r,air?.code,0)[0].map(Math.round)+')"/>':'')+(W?W.soft:'')+'<g transform="scale(1 .9)">'+sky+'</g>'+weatherSky(air,z,H,t)+landmarks(z,H,air)+(W?'<g mask="url(#soft)">'+weatherAir(air,z,H,t)+'</g>'+W.drawn:weatherAir(air,z,H,t))
 // The donkey stays in the page between frames. Safari starts its picture again each time it is taken out.
 $id('visitors').innerHTML=passing(ms,H,air)
 const [frame,rest]=river(t,r).split('<g id="donHere"></g>'),outer='<g transform="translate(-70 0) scale(.9)">'
 $id('donFrame').setAttribute('transform','translate(-70 0) scale(.9) '+frame.match(/transform="([^"]+)"/)[1])
 $id('foreground').innerHTML=outer+frame+rest+'</g>'
 donkey.querySelector('#earLeft').setAttribute('transform',ears.left)
 donkey.querySelector('#earRight').setAttribute('transform',ears.right)
 const astro=times+'<br><em>'+lunarInfo.desc+'</em><br>'+lunarInfo.when
 if($id('astro').innerHTML!==astro)$id('astro').innerHTML=astro
 lastFrame=ms
}
$id('times').onclick=document.querySelector('.openTides').onclick=()=>getButton('Tide details')?.click()
$id('near').onclick=()=>{widget.actions.open(context(),{name:'near'});draw()}
$id('options').onclick=()=>$id('more').showModal()
setInterval(()=>{if(!document.hidden&&!playback&&!still.matches)illustrate(performance.now())},65)

function wagtailDate(){
 const ago=dayOf(Date.now(),'Europe/London')-dayOf('2026-12-27','Europe/London')
 return ago>0&&ago<=7?'Seen nearby last Sunday  /  27 Dec 2026':'Seen nearby on 27 December 2026'
}
