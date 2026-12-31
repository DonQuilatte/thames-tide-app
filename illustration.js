const donkey=$id('donkey')
let previousView,sceneData,lastFrame=0
const getButton=label=>Array.from($id('taps').children).find(x=>x.getAttribute('aria-label')===label)
function syncScene(){
 const {model,detail,alert}=window.bridgeDisplay
 sceneData=model
 $id('june').hidden=bridge!=='Hammersmith Bridge'||!!playback?.isJune
 document.body.classList.toggle('detail',!!detail)
 scale=$id('chartClip').clientWidth/342
 $id('river').style.marginTop=detail?'0':(-94*scale)+'px'
 if(previousView!==detail){window.scrollTo(0,0);previousView=detail}
 const notice=$id('notice')
 notice.hidden=!alert
 if(alert){notice.href='https://check-for-flooding.service.gov.uk/target-area/'+encodeURIComponent(alert.id);notice.textContent=model.alert.text+' - Flood information'}
 $id('astro').hidden=!!detail
 if(!detail&&!playback)illustrate(performance.now())
}
function illustrate(ms){
 const m=playback?.model||sceneData
 if(!m||window.bridgeDisplay.detail)return
 const r=clamp(m.level||0),now=playback?.time??Date.now(),t=(playback?playback.animation:ms)/1000
 const {sky,ink,lunarInfo,times}=light(now,r)
 const text=(x,y,s,size=12,font='Arial,sans-serif',extra='')=>'<text x="'+x+'" y="'+y+'" fill="'+ink+'" font-family="'+font+'" text-anchor="'+(x>200?'end':'start')+'" font-size="'+size+'" '+extra+'>'+String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')+'</text>'
 const cap=(x,y,s)=>text(x,y,s,10,'Menlo,monospace','letter-spacing="1"')
 const trend=playback?.turnLabel||m.way.split(' ')[0],flowText=!m.current?'Unavailable':m.current.bars<=1?'Slack water':['','','Gentle','Moderate','Strong'][m.current.bars]+(m.current.out?' seaward':' upstream')
 const H=.9*(376-86*r),air=weatherAt(now),edge=(({m,up,down})=>Math.min(m-up,down-m))(sun(now)),z=clamp((edge+48)/95)
 const weather=[weatherWord(air?.code),m.sky?.[2],m.wind].filter(Boolean).join('  /  ')
 if(!playback||playback.running&&!playback.hold)flow+=Math.min(.1,(ms-lastFrame)/1000)*(trend==='Falling'?-23:23)
 const title=bridge.toUpperCase()
 const caption=playback?.isJune&&visit>=2.36&&visit<(species?8.02:8.22)
 const dateNote=species?'Seen nearby on 17 August 2026':wagtailDate()
 const badge=caption?'<g opacity="'+clamp((visit-2.36)*4)+'"><text x="200" y="304" text-anchor="middle" font-family="Georgia,serif" font-size="19" fill="#ffbc69">'+kinds[species]+'</text><text x="200" y="328" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" fill="#fff9ed">'+dateNote+'</text></g>':''
 $id('panorama').innerHTML='<rect width="400" height="358" fill="#080808"/><g transform="scale(1 .9)">'+sky+'</g>'+weatherSky(air,z,H,t)+landmarks(z,H,air)+weatherAir(air,z,H,t)+
 cap(24,40,title)+cap(376,40,(playback?'REPLAY / ':'')+clock.format(now))+'<path d="M24 63H376" stroke="'+ink+'" opacity=".3"/>'+
 cap(24,90,playback?.isJune?'SUMMER / PREDICTED':'PREDICTED TIDE')+text(376,90,weather)+
 text(24,144,m.height,43,'Georgia,serif','letter-spacing="-1"')+text(376,126,trend,19,'Georgia,serif')+
 text(24,166,'Local tide height')+text(376,151,flowText+' (est.)')
 // The donkey stays in the page between frames. Safari starts its picture again each time it is taken out.
 $id('visitors').innerHTML=passing(ms,H,air)
 const [frame,rest]=river(t,r).split('<g id="donHere"></g>'),outer='<g transform="translate(-70 0) scale(.9)">'
 $id('donFrame').setAttribute('transform','translate(-70 0) scale(.9) '+frame.match(/transform="([^"]+)"/)[1])
 $id('foreground').innerHTML=outer+frame+rest+'</g>'+badge
 donkey.querySelector('#earLeft').setAttribute('transform',ears.left)
 donkey.querySelector('#earRight').setAttribute('transform',ears.right)
 const astro=times+'<br><em>'+lunarInfo.desc+'</em><br>'+lunarInfo.when
 if($id('astro').innerHTML!==astro)$id('astro').innerHTML=astro
 lastFrame=ms
}
$id('times').onclick=document.querySelector('.openTides').onclick=()=>getButton('Tide details')?.click()
$id('near').onclick=()=>{widget.actions.open(context(),{name:'near'});draw()}
$id('options').onclick=()=>$id('more').showModal()
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(()=>{if(!document.hidden&&!playback)illustrate(performance.now())},65)

function wagtailDate(){
 const ago=dayOf(Date.now(),'Europe/London')-dayOf('2026-12-27','Europe/London')
 return ago>0&&ago<=7?'Seen nearby last Sunday  /  27 Dec 2026':'Seen nearby on 27 December 2026'
}
