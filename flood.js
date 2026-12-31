// What is known about floods at the bridge, in every state. What is missing or not understood is never "none".
const GOV='https://check-for-flooding.service.gov.uk/',LEVELS={1:'Severe flood warning',2:'Flood warning',3:'Flood alert'},GRAVE={1:'severe',2:'warning',3:'alert'}
// True until the first check of this visit has ended for the place.
let asking=true
const answered=new Set()
const still=matchMedia('(prefers-reduced-motion: reduce)')
// The size of the smallest words on the map: 11 points on the screen, also when the map is drawn smaller.
const mapText=()=>11/Math.min(1,playback&&!$id('atlas').open?$id('playMap').clientWidth/400||1:$id('atlas').open?1:scale)
function floodNow(){
 const s=states[bridge]?.d,now=Date.now(),MIN=60000,HOURS=60*MIN,place=(BRIDGES.find(b=>b[0]===bridge)??[bridge,bridge])[1]
 const day=t=>new Date(t).toLocaleDateString('en-GB',{timeZone:'Europe/London'}),hm=t=>new Date(t).toLocaleTimeString('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit'})
 const at=m=>(day(m*MIN)===day(now)?'':new Date(m*MIN).toLocaleDateString('en-GB',{timeZone:'Europe/London',weekday:'short'})+' ')+hm(m*MIN)
 const is=(state,title,lines=[],level='',href=GOV)=>({state,title,lines,level,href})
 const a=s?.a&&LEVELS[s.a.l]&&now-s.a.at*MIN<3*HOURS?s.a:null,fc=s?.fc,old=!(now-fc*MIN<HOURS)||s.ft>fc
 if(a){
  const w=a.w&&now<a.w[1]*MIN&&day(a.w[0]*MIN)===day(now)?' '+hm(a.w[0]*MIN)+'–'+hm(a.w[1]*MIN):''
  return is(old?'stale':'active',LEVELS[a.l]+w,[a.n||'Area not given. See GOV.UK.',a.m?'And '+a.m+' more notice'+(a.m===1?'':'s')+' near here.':'',playback?'This is about now, not the time in the replay.':'',
   old?'Last checked '+at(a.at)+'. Could not check again, so this may have changed.':'Checked '+at(a.at)+'.'].filter(Boolean),GRAVE[a.l],GOV+'target-area/'+encodeURIComponent(a.id))
 }
 if(s&&!old)return is('none','No flood alerts or warnings in force for '+place+'.',['Checked '+at(fc)+'.'])
 if(asking)return is('checking','Checking for flood notices…')
 const last=s?.a&&LEVELS[s.a.l]?[s.a.l,s.a.at]:s?.fl
 return is('unavailable','Flood information unavailable',['Could not check '+place+(fc?' since '+at(fc):'')+'. There may be a notice in force.',last?LEVELS[last[0]]+' was in force at '+at(last[1])+'.':''].filter(Boolean))
}
let toldFlood=''
function showFlood(){
 const f=floodNow(),box=$id('notice'),key=JSON.stringify(f)
 if(key===toldFlood)return
 toldFlood=key
 const el=(tag,cls,text)=>Object.assign(document.createElement(tag),{className:cls,textContent:text}),link=text=>Object.assign(el('a','floodLink',text),{href:f.href,target:'_blank',rel:'noopener'})
 if(f.state==='checking')return box.replaceChildren(el('p','floodLine',f.title))
 if(f.state==='none'){const p=el('p','floodLine',f.title+' '+f.lines.join(' ')+' ');p.append(link('Flood information on GOV.UK'));return box.replaceChildren(p)}
 const card=link(''),words=el('span','','')
 card.className='flood '+(f.level||'unknown')
 card.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(f.level?'<path d="M12 3L22.5 21H1.5Z"/><path d="M12 9.5V15M12 17.6V18"/>':'<circle cx="12" cy="12" r="9.5"/><path d="M9.2 9.3a2.9 2.9 0 1 1 4.3 2.5q-1.5 .9 -1.5 2.3M12 17V17.3"/>')+'</svg>'
 words.append(el('b','',f.title),...f.lines.map(l=>el('span','',l)),el('u','','Flood information on GOV.UK'))
 card.append(words);box.replaceChildren(card)
}
