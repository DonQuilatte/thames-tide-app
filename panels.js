// Official panels on Nearby: pages of the port and the Environment Agency, which the browser loads from them. We keep no copy.
// Nothing is asked of either until a tap. We cannot tell if a panel loaded well, so the link to its page is always there.
const BEACHES={"Southend-on-Sea":[["Three Shells","ukh3100-11850"],["Jubilee","ukh3100-11830"]],"Sheerness":[["Sheerness","ukj4209-11950"]]}
const FLAG_PANEL="https://pla.co.uk/pla-api-integration/ebb-tide-widget-embed",RATING_PANEL="https://environment.data.gov.uk/bwq/widget/widget/widget1?eu="
let toldPanels=""
const outside=(text,href)=>Object.assign(make("a",text),{href,target:"_blank",rel:"noopener"})
// A button that opens the panel under it, and closes it again. Each page is laid out at its own `width` and `height`, then made smaller by `scale`.
// `top` is how much of its start stays out of sight, where that only repeats our own heading.
function panel({name,src,width,height,scale,top=0,plain=false,allow=""}){
  const b=make("button","Show "+name,"all"),box=make("div")
  b.setAttribute("aria-expanded","false")
  b.onclick=()=>{
    const open=b.getAttribute("aria-expanded")==="true"
    b.setAttribute("aria-expanded",String(!open));b.textContent=(open?"Show ":"Close ")+name
    if(open)return box.replaceChildren()
    if(!navigator.onLine)return box.replaceChildren(make("p","No signal, so this can’t be shown now.","soft"))
    const f=make("iframe"),frame=make("div","",plain?"frame plain":"frame")
    f.setAttribute("sandbox",allow);f.referrerPolicy="no-referrer";f.title=name[0].toUpperCase()+name.slice(1);f.src=src
    f.style.cssText=`width:${width}px;height:${height}px;transform:scale(${scale}) translateY(${-top}px)`;frame.style.cssText=`width:${width*scale}px;height:${(height-top)*scale}px`
    frame.append(f);box.className="shown";box.replaceChildren(frame,make("p","If this stays empty, use the link below.","soft"))
  }
  return [b,box]
}
function showPanels(){
  const box=$id("panels"),show=window.bridgeDisplay.detail==="near"
  box.hidden=!show
  if(!show){if(toldPanels){toldPanels="";box.replaceChildren()}return}
  if(toldPanels===bridge)return
  toldPanels=bridge
  const parts=[],beaches=BEACHES[bridge]
  if(beaches){
    parts.push(make("h2","Bathing rating"),make("p","From the Environment Agency. Ratings cover past summers, not today."))
    for(const [name,id] of beaches)parts.push(...panel({name:"the rating for "+name,src:RATING_PANEL+id+"&width-100=true&p=true",width:325,height:238,scale:.68,plain:true,allow:"allow-popups allow-popups-to-escape-sandbox"}))
    parts.push(outside("Bathing water quality","https://environment.data.gov.uk/bwq/profiles/"))
  }
  if(mapped(bridge))parts.push(make("h2","River flow flag"),make("p","The Port of London Authority’s flag for how much river water runs out with the falling tide."),...panel({name:"the port’s flag",src:FLAG_PANEL,width:150,height:205,scale:.72,top:42}),outside("What the flags mean","https://pla.co.uk/ebb-tide-flag-warning"))
  parts.push(make("h2","River events"),make("p","Races, shows and river closures are in the port’s own calendar."),outside("Port of London Authority river events","https://pla.co.uk/river-events"))
  box.replaceChildren(...parts)
}
