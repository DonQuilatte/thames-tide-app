// Clubs, piers and boats on the river. The list and the signs are the iPhone's, in widget.js.
let allPlaces=false,toldPlaces=null,riverTurn=disk.get('riverTurn',0),riverList={places:[],features:[]},riverAt='',shownPlace='',sawNear=null
if(still.matches)disk.set('riverTurn',++riverTurn)
function signOf(kind,size){
 const c=document.createElement('canvas'),k=Math.min(3,devicePixelRatio||1)*size/24
 c.width=c.height=24*k;c.style.width=c.style.height=size+'px';c.setAttribute('aria-hidden','true')
 const x=c.getContext('2d');x.scale(k,k);x.translate(12,12);phone.kit.sign(x,kind)
 return c
}
// The list under the picture of Nearby.
function showPlaces(){
 const box=$id('places'),list=riverOn&&mapped(bridge)?phone.river(idOf(bridge),342,129).places:[],show=screen==='near'&&list.length>0
 box.hidden=!show
 if(!show)return
 if(sawNear!==bridge){sawNear=bridge;allPlaces=false}
 const key=[bridge,allPlaces].join()
 if(key===toldPlaces)return
 toldPlaces=key
 const parts=[make('h2','On the river here')]
 for(const p of allPlaces?list:list.slice(0,4)){
  const b=make('button','','event'),text=make('span','','about')
  text.append(make('b',p.detail.title),make('span',p.detail.subtitle,'when'))
  if(p.hook)text.append(make('small',p.hook))
  b.append(signOf(p.kind,32),text);b.onclick=()=>openSheet(p.detail);parts.push(b)
 }
 if(!allPlaces&&list.length>4){const b=make('button','Show all '+list.length,'all');b.onclick=()=>{allPlaces=true;showPlaces()};parts.push(b)}
 box.replaceChildren(...parts,make('p','Places are from OpenStreetMap. Each fact has its source.'))
}
// One of them at a time on the first map: its sign, and a few words about it. A map that someone has zoomed shows all of them itself.
function showFeature(map){
 const box=$id('featured'),key=map?bridge+map.w+'x'+map.h:''
 if(key!==riverAt){riverAt=key;riverList=map?phone.river(idOf(bridge),map.w,map.h):{places:[],features:[]}}
 const all=riverList.features,show=riverOn&&!!map&&!screen&&!playback&&!floodNow().level&&all.length>0
 box.hidden=!show
 if(!show){shownPlace='';return}
 Object.assign(box.style,{left:map.x*scale+'px',top:map.y*scale+'px',width:map.w+'px',height:map.h+'px',transform:'scale('+scale+')'})
 const p=all[riverTurn%all.length],told=key+p.detail.title
 if(told===shownPlace)return
 shownPlace=told
 const text=make('span','','words')
 text.append(make('b',p.detail.title),make('small',p.hook));box.append(text)
 // As wide as its words, so that it covers little of the map.
 const [x,y]=[p.x*map.w,p.y*map.h],[w,h]=[text.offsetWidth,40],[left,top]=[p.top?map.w-w-8:8,p.top?Math.max(8,y-90):Math.min(map.h-h-23,y+50)],b=make('button'),sign=signOf(p.kind,24)
 const end=[Math.min(left+w-16,Math.max(left+16,x)),p.top?top+h:top],line='<path d="M'+x+' '+y+'L'+end.join(' ')+'"/>'
 Object.assign(text.style,{left:left+'px',top:top+'px'})
 Object.assign(sign.style,{left:x-12+'px',top:y-12+'px'})
 b.innerHTML='<svg viewBox="0 0 '+map.w+' '+map.h+'" aria-hidden="true">'+line+line+'</svg>'
 b.append(sign,text);b.setAttribute('aria-label',p.detail.title+'. '+p.hook);b.onclick=()=>openSheet(p.detail)
 const old=box.querySelector('button:not(.gone)'),held=old===document.activeElement
 for(const gone of box.querySelectorAll('.gone'))gone.remove()
 box.append(b)
 if(held)b.focus({preventScroll:true})
 if(!old)return
 if(still.matches)return old.remove()
 // The last one fades out under the new one.
 old.classList.add('gone');old.tabIndex=-1;old.setAttribute('aria-hidden','true');setTimeout(()=>old.remove(),600)
}
function nextFeature(){
 const box=$id('featured')
 if(document.hidden||box.hidden||still.matches||pagePane.z>1.01||document.querySelector('dialog[open]')||box.contains(document.activeElement)||riverList.features.length<2)return
 riverTurn=(riverTurn+1)%riverList.features.length;disk.set('riverTurn',riverTurn)
 showFeature(pagePane.box)
}
setInterval(nextFeature,7000)
$id('river-on').checked=riverOn
$id('river-on').onchange=e=>{riverOn=e.target.checked;disk.set('river',riverOn);draw()}
