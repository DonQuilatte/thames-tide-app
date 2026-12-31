// Words on the drawn sky. It finds the colours that can be behind each line, takes white or black, whichever needs less,
// and washes the sky there with just as much of night or day as that needs. WCAG asks for 4.5; this aims a little higher.
const AIM=4.8,FALL=.18,lin=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)},lum=c=>.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2])
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)},over=(b,a,k)=>b.map((v,i)=>v+(a[i]-v)*k)
// Every colour that the scene can have at a height. The same sums as light, weatherSky and weatherAir.
function skyAt(edge,r,code,y){
 const z=clamp((edge+48)/95),warm=Math.exp(-((edge/45)**2)),p=clamp(y/.9/(376-86*r+6)),mix=(a,b)=>over(a,b,z),kind=weatherKind(code)
 const top=mix([18,28,53],[249,248,239]),mid=mix([48,66,97],[203,227,237]),base=mix([125,147,170],[255,249,227])
 let c=p<.62?over(top,mid,p/.62):over(mid,base,(p-.62)/.38)
 c=over(c,p<.66?over([195,120,134],[239,153,124],p/.66):over([239,153,124],[255,206,134],(p-.66)/.34),warm*Math.min(1,p/.66))
 if(!kind)return [c]
 const grey=['overcast','drizzle','rain','snow','storm','fog'].includes(kind)
 if(grey)c=over(c,mix([38,46,62],kind==='storm'?[128,138,148]:kind==='rain'?[158,169,178]:[190,199,204]),kind==='fog'||kind==='drizzle'?.88:.96)
 const all=[c]
 if(kind!=='clear'&&kind!=='fog'){
  const cloud=mix(grey?[52,61,80]:[74,87,115],kind==='storm'?[104,114,126]:kind==='rain'?[138,150,160]:grey?[172,183,190]:[255,255,255]),k=grey?.62:.82,one=over(c,cloud,k)
  all.push(one,over(one,cloud,k))
 }
 if(['drizzle','rain','storm'].includes(kind))all.push(...all.map(x=>over(x,mix([190,208,232],[70,88,106]),.5*FALL)))
 if(kind==='snow')all.push(...all.map(x=>over(x,[255,255,255],.9*FALL)))
 if(kind==='storm')all.push(...all.map(x=>over(x,[255,255,255],.28*FALL)))
 return all
}
let lastWords=null
function skyWords(edge,r,code,bottom,extra=0){
 const key=[Math.round(edge*2),Math.round(r*50),code,Math.round(bottom),extra].join()
 if(lastWords?.key===key)return lastWords
 const ys=[];for(let y=0;y<bottom+8;y+=8)ys.push(y)
 const back=ys.map(y=>skyAt(edge,r,code,y-extra))
 let best=null
 for(const [ink,wash] of [[[255,255,255],[18,28,53]],[[8,8,8],[249,248,239]]]){
  const own=back.map(list=>{const fits=a=>list.every(c=>contrast(ink,over(c,wash,a))>=AIM);if(fits(0))return 0;let l=0,h=1;for(let i=0;i<9;i++){const m=(l+h)/2;if(fits(m))h=m;else l=m}return h})
  const need=own.map((v,i)=>Math.max(v,own[i-1]||0,own[i+1]||0)),most=Math.max(...need)
  if(!best||most<best.most)best={ink,wash,need,most}
 }
 const end=ys.at(-1)+46,css=c=>'rgb('+c+')',stop=(y,a)=>'<stop offset="'+(y/end).toFixed(4)+'" stop-color="'+css(best.wash)+'" stop-opacity="'+a.toFixed(3)+'"/>'
 // Rain and snow are faint behind the words, and back at full strength below them.
 const soft='<defs><linearGradient id="fall" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="'+(end-46-extra)+'" y2="'+(end-extra)+'"><stop stop-color="#fff" stop-opacity="'+FALL+'"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="soft" maskUnits="userSpaceOnUse" x="0" y="'+-extra+'" width="400" height="'+(358+extra)+'"><rect y="'+-extra+'" width="400" height="'+(358+extra)+'" fill="url(#fall)"/></mask></defs>'
 const drawn=best.most>.004?'<defs><linearGradient id="wash" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="'+-extra+'" y2="'+(end-extra)+'">'+best.need.map((a,i)=>stop(ys[i],a)).join('')+stop(end,0)+'</linearGradient></defs><rect y="'+-extra+'" width="400" height="'+end+'" fill="url(#wash)"/>':''
 return lastWords={...best,key,ys,end,soft,drawn,css:css(best.ink)}
}
