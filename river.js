const hour=3600000,rad=Math.PI/180,si=x=>Math.sin(rad*x),co=x=>Math.cos(rad*x)
function moon(ms){
const u=ms/86400000-10957.5,d=u+69.184/86400,T=d/36525
const L=218.316448+13.17639648*d-.001579*T*T,D=297.850192+12.19074912*d-.001882*T*T,M=357.529109+.98560028*d,P=134.963396+13.06499295*d+.008741*T*T,F=93.272095+13.22935024*d-.003654*T*T
const lon=L+6.288774*si(P)+1.274027*si(2*D-P)+.658314*si(2*D)+.213618*si(2*P)-.185116*si(M)-.114332*si(2*F)+.058793*si(2*D-2*P)+.057066*si(2*D-M-P)+.053322*si(2*D+P)+.045758*si(2*D-M)-.040923*si(M-P)-.03472*si(D)-.030383*si(M+P)+.015327*si(2*D-2*F)-.012528*si(2*F+P)+.01098*si(P-2*F)+.010675*si(4*D-P)+.010034*si(3*P)+.008548*si(4*D-2*P)-.007888*si(2*D+M-P)-.006766*si(2*D+M)-.005163*si(D-P)+.004987*si(D+M)+.004036*si(2*D-M+P)+.003994*si(2*D+2*P)+.003861*si(4*D)+.003665*si(2*D-3*P)
const lat=5.128122*si(F)+.280602*si(P+F)+.277693*si(P-F)+.173237*si(2*D-F)+.055413*si(2*D-P+F)+.046271*si(2*D-P-F)+.032573*si(2*D+F)+.017198*si(2*P+F)+.009266*si(2*D+P-F)+.008822*si(2*P-F)+.008216*si(2*D-M-F)+.004324*si(2*D-2*P-F)+.0042*si(2*D+P+F)-.003359*si(2*D+M-F)-.002235*si(F+M)
const dist=385000.56-20905*co(P)-3699*co(2*D-P)-2956*co(2*D)-570*co(2*P)+246*co(2*P-2*D)-205*co(M-2*D)-171*co(P+2*D)-152*co(P+M-2*D)
const e=23.43929-.013*T,ra=Math.atan2(si(lon)*co(e)-Math.tan(lat*rad)*si(e),co(lon))/rad,dec=Math.asin(si(lat)*co(e)+co(lat)*si(e)*si(lon))/rad,H=280.460618+360.98564736629*u-.123-ra
const alt=Math.asin(si(51.501)*si(dec)+co(51.501)*co(dec)*co(H))/rad-.7275*Math.asin(6378.14/dist)/rad+.5667
const solar=280.46646+.98564736*d+1.9146*si(M)+.02*si(2*M)+.00029*si(3*M)-.00569
const elong=Math.acos(co(lat)*co(lon-solar)),phase=Math.atan2(149597870*Math.sin(elong),dist-149597870*Math.cos(elong))
return {alt,f:(1+Math.cos(phase))/2,wax:si(lon-solar)>0}
}
let events=[]
function span(ms){
if(!events.length||ms<events[0][0]||ms>=events.at(-1)[0]){
events=[]
for(let t=ms-40*hour;t<ms+41*hour;t+=hour/2){
let l=t,h=t+hour/2,rise=moon(l).alt<0
if((moon(h).alt>=0)!==rise)continue
for(let j=0;j<17;j++){let m=(l+h)/2;if((moon(m).alt>=0)===rise)h=m;else l=m}
events.push([h,rise])
}}
let n=events.findIndex(e=>e[0]>ms)
return [events[n-1],events[n]]
}
function lunar(ms,h,z){
const {f,wax}=moon(ms),[prev,next]=span(ms),above=prev[1],p=(ms-prev[0])/(next[0]-prev[0]),X=36+328*p-52*Math.sin(Math.PI*p),Y=h+15-(h-196)*Math.sin(Math.PI*p)
const desc=(f<.005?'New moon':f>.995?'Full moon':Math.abs(f-.5)<.006?(wax?'First quarter':'Last quarter'):(wax?'Waxing ':'Waning ')+(f>.5?'gibbous':'crescent'))+'  '+Math.round(f*100)+'%'
let shape='M0 -15A15 15 0 0 0 0 15'
for(let k=0;k<=48;k++){let a=k*Math.PI/48;shape+='L'+(15*(2*f-1)*Math.sin(a)).toFixed(2)+' '+(15*Math.cos(a)).toFixed(2)}
const mark=above?`<g transform="translate(${X} ${Y}) scale(${wax?-1:1} 1)" opacity="${clamp(Math.min(p,1-p)*55)*(1-.22*z)}"><circle r="21" fill="white" opacity=".1"/><circle r="15" fill="#334464" opacity=".46"/><path fill="#fffbe3" d="${shape}Z"/></g>`:''
const label=e=>(e[1]?'Moonrise ':'Moonset ')+clock.format(e[0])
return {mark,desc,when:label(prev)+'   /   '+label(next)}
}
let demo=false,visit=-1,elapsed=0
const clamp=x=>Math.max(0,Math.min(1,x)),blend=(a,b,z)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*clamp(z))).join(',')+')'
const summer={"1781827200000":[223,1221],"1781913600000":[223,1221]};function sun(ms){
const D=new Date(ms),zero=Date.UTC(D.getUTCFullYear(),D.getUTCMonth(),D.getUTCDate()),dayN=(zero-Date.UTC(D.getUTCFullYear(),0,0))/86400000
const g=2*Math.PI/365*(dayN-1),lat=51.501*Math.PI/180,dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g)
const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),half=720/Math.PI*Math.acos((Math.cos(90.833*Math.PI/180)-Math.sin(lat)*Math.sin(dec))/(Math.cos(lat)*Math.cos(dec)))
const noon=720+.49-eq,ref=zero===Date.UTC(2026,11,29)||zero===Date.UTC(2026,11,30),up=summer[zero]?summer[zero][0]:ref?486:noon-half,down=summer[zero]?summer[zero][1]:ref?959:noon+half,m=(ms-zero)/60000
return {up,down,m,zero,day:m>=up&&m<down}}
function summit(i){return i>0&&i<96&&data[i][1]>data[i-1][1]&&data[i][1]>=data[i+1][1]}
function eligible(k){return summit(k)&&sun(data[k][0]).day}
function light(ms,r){
const {up,down,m,zero}=sun(ms),edge=Math.min(m-up,down-m),z=clamp((edge+48)/95),warm=Math.exp(-((edge/45)**2)),h=376-86*r
const top=blend([18,28,53],[249,248,239],z),middle=blend([48,66,97],[203,227,237],z),base=blend([125,147,170],[255,249,227],z)
let sky=`<defs><linearGradient id="air" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".62" stop-color="${middle}"/><stop offset="1" stop-color="${base}"/></linearGradient><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#c37886" stop-opacity="0"/><stop offset=".66" stop-color="#ef997c"/><stop offset="1" stop-color="#ffce86"/></linearGradient></defs><rect width="400" height="${h+6}" fill="url(#air)"/><rect width="400" height="${h+6}" opacity="${warm}" fill="url(#gold)"/>`
let p=(m-up)/(down-up),night=((m-down+1440)%1440)/(1440-down+up)
if(edge<0){
sky+='<g fill="#fff9e4" opacity="'+(1-z)+'">'
for(let k=0;k<27;k++)sky+='<circle cx="'+(14+(k*103)%372)+'" cy="'+(181+(k*71)%97)+'" r="'+(.48+(k%4)*.22)+'"/>'
sky+='</g>'}
const lunarInfo=lunar(ms,h,z);sky+=lunarInfo.mark
if(edge>-30)sky+=`<g transform="translate(${50+300*p-47*Math.sin(Math.PI*p)} ${h-(h-214)*Math.sin(Math.PI*p)})"><circle r="29" fill="#ffda81" opacity=".26"/><circle r="19" fill="#ffb448"/><circle r="16" fill="#ffe39b"/></g>`
return {sky,lunarInfo,times:'Sunrise '+clock.format(zero+Math.round(up)*60000)+'     /     Sunset '+clock.format(zero+Math.round(down)*60000)}
}
function twitch(t,period,delay){
let d=(t+delay)%period
return 7*Math.exp(-((d-.35)**2)/.015)-2.4*Math.exp(-((d-.57)**2)/.033)
}

let species=0,nextSpecies=0
const kinds=['Pied wagtail','Kingfisher','Black-headed gull']

let variation=0,round=0
function nextBird(){species=(species+1)%3;if(!species)variation=(variation+1)%3}
function spring(t){
if(t<=0)return 0
return 1-Math.exp(-6*t)*(Math.cos(10*t)+.6*Math.sin(10*t))
}
function weight(s){
const off=species===0?8.22:8.02
if(s<2.36)return 0
const force=spring(s-2.36)-spring(s-off)
const push=.095*Math.exp(-(((s-off+.055)/.085)**2))
return (force+push)*[.33,.53,1][species]
}
function perch(s,a,base){
const load=weight(s),rest=s>(species?8.02:8.22)?[.33,.53,1][species]*1.063:load
const rad=(a+6*(rest-load))*Math.PI/180
return [116+.23923445*(848+45*Math.cos(rad)+392*Math.sin(rad)),base+.23923445*(450+(45*Math.sin(rad)-392*Math.cos(rad))*(1-.112*rest))]
}

function visitor(s,a,base,water){
if(!species)return wagtail(s,a,base)
if(s<(species===1?1.62:.92)||s>9.36)return ''
const king=species===1,rad=a*Math.PI/180,step=(t,l)=>{let v=clamp((s-t)/l);return v*v*(3-2*v)},pulse=(t,w)=>Math.exp(-(((s-t)/w)**2))
const arrive=clamp((2.36-s)/(king?.74:1.44)),leave=clamp((s-8.02)/.93),fly=Math.min(1,6*(arrive+leave)), [x,y]=perch(s,a,base)
const dx=king?-336*arrive**1.25+121*leave**1.23:263*arrive**1.6-340*leave**1.47,dy=king?(13+3*variation)*Math.sin(arrive*3.7)+(water-y+95)*leave**2:-(23+5*variation)*arrive+6*Math.sin(5*arrive)-24*Math.sin(leave*2.2)
const dive=step(7.93,.42),watch=step(5.5,.27)-step(7.92,.25),call=pulse(4.4-.25*variation,.16)+(variation===1?0:pulse(4.86,.18)),bob=pulse(3.25,.13)+pulse(3.6+.19*variation,.13)+pulse(5.94,.13)
let pitch=king?12*watch+54*dive-7*arrive:9*arrive-16*leave-6*call
let tilt=king?6*Math.sin(s*3)+22*watch-12*pulse(4.15,.38):5*Math.sin(4*s)-27*call+36*watch-20*pulse(6.88-.21*variation,.3)
const wing=(king?0:.21*pulse(3.06,.18)+.12*pulse(7.58,.16))+fly*(king?Math.sin(51*s)*(1-dive):.44+(.72-.64*step(.93,.22)*(1-step(1.89,.22)))*Math.sin(18*s)*(1-step(8.28,.45))),dip=2*pulse(2.41,.09)+2*pulse(7.92,.1)
const head=king?`<g transform="translate(${6+3*watch} ${-26+bob*4}) rotate(${tilt})">
<path d="M-12 -4L-16 -8L-10 -7L-13 -10Q10 -15 12 -1Q12 11 0 11L-12 5L-9 2L-16 0Z"/>
<path fill="white" d="M-11 2L-4 0L-7 6L-12 5ZM-4 8L9 2L8 9L1 13ZM-9 -7l4 -1 -2 2ZM-3 -8l4 -1 -2 2ZM3 -8l4 1 -3 1Z"/>
<circle cx="6" cy="-2" r="2.4" fill="white"/><circle cx="6.4" cy="-2" r="1.65"/>
<path d="M8 -2L32 1L8 3Z"/><path stroke="white" stroke-width=".5" d="M11 .3L23 .8"/></g>`:
`<g transform="translate(14 ${-29-2*call}) rotate(${tilt})">
<path fill="white" stroke="#080808" stroke-width="1.6" d="M-10 5Q-12 -9 1 -10Q10 -10 11 1L7 8L7 6"/>
<ellipse cx="-5" cy="0" rx="2.6" ry="3.4"/><circle cx="5" cy="-2" r="1.7"/>
<path d="M9 -2Q23 -1 23 2L9 1Z"/><path transform="rotate(${23*call} 9 1)" d="M9 1L22 2L10 4Z"/></g>`
return `<g fill="#080808" transform="translate(${x+dx} ${y+dy}) scale(${king?1.14:-1.31} ${king?1.14:1.31})">
<path d="M-4 -11L-4 0h5M3 -11L4 0h5" stroke="#080808" stroke-width="1.45" fill="none"/>
<g transform="translate(0 ${dip}) rotate(${pitch} 0 -15)">
${king?`<path d="M-8 -19L-23 -11L-21 -7L-10 -10Q-3 0 10 -7Q20 -16 9 -29Q-8 -29 -13 -13Z"/><path fill="white" d="M-8 -9Q4 -10 10 -24Q18 -16 8 -8Q0 -3 -8 -9Z"/>`:
`<path fill="white" stroke="#080808" stroke-width="1.7" d="M-18 -16L-36 -16L-32 -12L-17 -10Q12 1 20 -16L20 -22 Q20 -25 ${14+7*Math.cos(tilt*.01745)-6*Math.sin(tilt*.01745)} ${-29-2*call+7*Math.sin(tilt*.01745)+6*Math.cos(tilt*.01745)} M${14-10*Math.cos(tilt*.01745)-5*Math.sin(tilt*.01745)} ${-29-2*call-10*Math.sin(tilt*.01745)+5*Math.cos(tilt*.01745)}L4 -21Z"/>`}
${king?"":'<path fill="white" d="M7 -30L19 -30L19 -20L16 -15L6 -18Z"/>'}${head}
<g transform="translate(3 -19) rotate(${(king?64:48)*wing})">
${king?`<path d="M2 1Q-6 -9 -22 10Q-1 8 2 1"/><path stroke="white" stroke-width="1.2" d="M-6 0l-3 2M-4 3l-4 2M-10 4l-4 2"/>`:
`<path stroke="#080808" stroke-width="1.45" d="M4 2Q-4 -9 -19 -4L${-38-14*fly} ${4-17*fly}L-30 6Q-3 8 4 2"/><path fill="white" d="M2 2Q-7 -7 -19 -2L-28 1L-21 1L-25 4Q-5 7 2 2"/>`}
</g></g></g>`
}
function splash(s,w){
const u=(s-8.45)/.74
if(species!==1||u<0||u>1)return ''
return `<g opacity="${1-u}" transform="translate(390 ${w})"><ellipse cy="5" rx="${6+34*u}" ry="${1+4*u}" stroke="white" fill="none"/>${[-30,-17,-8,11,24].map((v,i)=>`<circle cx="${u*v}" cy="${-4*u*(1-u)*(11+5*(i%3))}" r="${2-u}"/>`).join('')}</g>`
}


function wagtail(s,a,base){
if(s<1.42||s>9.15)return ''
const depart=s>8.22,h=Math.max(0,(2.36-s)/.94,(s-8.22)/.93),flight=Math.min(1,h*6),turn=Math.min(1,Math.max(0,(s-7.99)/.22)),dir=Math.cos(Math.PI*turn),[px,py]=perch(s,a,base),
x=px-340*h**1.52,
y=py-26*h-(8+variation*2)*Math.sin(3*Math.PI*h),
wag=9+(8+variation)*Math.sin(10*s)+11*Math.sin(22*s)*Math.exp(-(((s-3.1)/.25)**2)),flap=Math.sin(32*s),head=10*Math.sin(5*s)+13*Math.exp(-100*(s-3.18)**2),
dip=2*Math.exp(-130*(s-2.41)**2)+2*Math.exp(-120*(s-8.19)**2)
const ease=u=>{u=clamp(u);return u*u*(3-2*u)},front=ease((s-3.25)/.42)-ease((s-5.93)/.34),hello=Math.sin((s-4.22)*(15+variation))*Math.sin(Math.PI*clamp((s-4.22)/1.08)),look=ease((s-6.28)/.21)-.45*ease((s-6.96)/.32)+.55*ease((s-7.35)/.28)-1.1*ease((s-7.94)/.23),nod=front*(6*Math.sin((s-3.7)*4)+hello*12)
const face=`<g transform="translate(${10-4*front+2.6*hello+2*look} ${-25+2*hello+5*look}) rotate(${head*(1-front)+nod+40*look})">
<ellipse rx="10" ry="9" fill="#080808"/>
<path fill="white" d="M${-4-4*front} -2 Q0 -5 8 -3 Q10 4 3 6 Q-6 6 ${-4-4*front} -2"/>
<circle cx="${5+.5*front}" cy="0" r="1.65"/>
<circle cx="-5" cy="0" r="1.65" opacity="${front}"/>
<path d="M${7-10*front} -.7 L${19-19*front+hello*3} ${1+7*front} L${7-4*front} 3Z"/>
</g>`
return `<g style="mix-blend-mode:normal" transform="translate(${x} ${y}) scale(${dir*1.26} 1.26)" fill="#080808">
<path d="M-4 -10L-6 -4 -5 1h5 M4 -9L2 -5 5 1h5" fill="none" stroke="#080808" stroke-width="1.3" stroke-linecap="round"/>
<g transform="translate(0 ${dip}) rotate(${flight*(depart?-14:10)})">
<g transform="rotate(${wag} -11 -13)"><path d="M-9 -16L-45 -11L-42 -9L-46 -7L-9 -12Z"/><path d="M-43 -9L-18 -13" stroke="white" stroke-width=".75"/></g>
<path d="M-21 -13Q-5 -28 9 -25Q19 -22 13 -12Q8 -3 -6 -8Z"/>
<path d="M-15 -12Q0 -12 10 -17L13 -14Q7 -3 -6 -9Z" fill="white"/>
${face}
<g transform="translate(4 -19) scale(1 ${1-flight+flight*flap})"><path d="M3 2Q-8 ${-6-18*flight} -27 ${6-37*flight}L-24 ${7-32*flight}L-29 ${9-29*flight}Q-3 10 3 2"/><path d="M-6 -1L-14 3M-3 1L-11 5" stroke="white" stroke-width="1.6"/></g></g></g>`
}

// Its eye follows a sea animal, and in surprise the winking one opens too.
function gaze(){
 const {look,lookUp,wide}=mood
 if(!wide&&!look&&!lookUp)return ''
 const pupil=(x,y,r,far)=>`<g transform="translate(${x+far*look} ${y-far*lookUp})"><circle r="${r}" fill="#090909"/><circle cx="${-r*.36}" cy="${-r*.28}" r="${r*.22}" fill="white"/><circle cx="${r*.4}" cy="${r*.28}" r="${r*.13}" fill="white"/></g>`
 return `<circle cx="862" cy="658" r="42" fill="white"/>${pupil(858,657,28+8*wide,20)}`+(wide>.05?`<g transform="rotate(-12 640 728)"><ellipse cx="640" cy="732" rx="74" ry="50" fill="#090909"/><g transform="translate(638 728) scale(1 ${wide})"><circle r="45" fill="white"/>${pupil(0,0,29,12)}</g></g>`:'')
}

let ears={},flow=0,shake=-1,position=96
function river(t,r){
const show=196-154*r,w=302-86*r,x=116,y=w-show,
pulse=d=>d<0||d>.26?0:d<.09?d/.09:d<.14?1:(.26-d)/.12,
b=mood.shut>0?mood.shut:mood.hush>=.5?0:shake>=0?Math.max(pulse(shake-1.52),pulse(shake-3.36)):pulse(t%3.7-.8)
let wave='M-10 0',ripples=''
for(let i=-10;i<=610;i+=4)wave+=' L'+i+' '+(2.5*Math.sin((i-flow)*.035)+.85*Math.sin((i-flow)*.067)).toFixed(2)
for(let [i,j,l] of [[12,12,67],[156,22,44],[231,8,58],[335,16,94],[485,28,46],[538,10,50]]){
const u=((i+flow)%600+600)%600
ripples+='<path transform="translate('+u+' '+j+')" d="M0 0 Q'+l*.4+' -2 '+l+' 0 Q'+l*.7+' 1.8 0 0"/>'
}
let q=shake-.48,flick=q<0||q>.84?0:13*Math.sin(17*q)*Math.exp(-3.7*q)
const idle=1-mood.hush
let a=idle*(2.8*Math.sin(t*2.1)+1.2*Math.sin(t*4.1)+twitch(t,5.4,2)*.72)+flick+(mood.ears>0?34:18)*mood.ears+16*mood.wiggle,c=idle*(2.6*Math.sin(t*1.8)+1.3*Math.sin(t*3.1))-flick*.22+(visit>=0?6*weight(visit):idle*twitch(t,4.7,.8))-14*mood.wiggle+24*Math.max(0,-mood.ears)+mood.wave
let drops=''
for(let [delay,vx,vy,sz] of [[.58,167,220,3.1],[.65,112,287,2.5],[.73,193,146,2],[.81,77,200,2.4]]){
let u=shake-delay
if(u>=0&&u<1){
let X=150-vx*.38*u,Y=116-vy*u+530*u*u
if(Y<show){Y+=y+74;drops+='<ellipse cx="'+X+'" cy="'+Y+'" rx="'+sz+'" ry="'+sz*1.55+'" transform="rotate('+Math.atan2(vx,974*u-vy)*57.296+' '+X+' '+Y+')" fill="#090909"/>'
}}}
ears={left:`rotate(${a} 522 575)`,right:`translate(848 450) scale(1 ${1-.112*weight(visit)+.13*mood.ears}) rotate(${c}) translate(-848 -450)`}
return `<g transform="translate(${x+mood.x} ${y+74+mood.y}) scale(.23923445) rotate(${mood.tilt+4*mood.wiggle} 755 980)"><g id="donHere"></g>${gaze()}${b>0?`<g transform="rotate(-12 869 659)" fill="#090909"><clipPath id="lid"><ellipse cx="869" cy="659" rx="61" ry="67"/></clipPath><g clip-path="url(#lid)"><path d="M790 555H945V${589+91*b} Q869 ${589+68*b} 790 ${589+91*b}Z M790 750H945V${733-55*b} Q869 ${733-78*b} 790 ${733-55*b}Z"/></g><path opacity="${b*b}" fill="white" d="M819 677 Q853 629 919 675 Q870 654 819 677Z"/></g>`:''}</g>${drops}${visitor(visit,c,y+74,w+74)}
<g transform="translate(0 ${w+74})"><path fill="#080808" d="${wave} V450H-10Z"/><g fill="white">${ripples}</g></g>${splash(visit,w+74)}`}
const fmt=o=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',...o}),clock=fmt({hour:'2-digit',minute:'2-digit'}),day=fmt({day:'numeric',month:'short',year:'numeric'})
