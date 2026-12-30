// Tide times worked out on the phone. No key and no tide service is needed.
// 1. The tide at Tower Pier comes from a pattern fitted to a year of Environment Agency gauge readings.
// 2. The gauge's own last two days correct it for weather and drift.
// 3. Each bridge adds its measured time and height difference.
const TIDE={"hi":[15.451,-3.627,0.48,0.888],"lo":[-7.135,-2.231,-0.494,0.789],"z0":0.5201,"c":[[0.041069,0.0421,-0.0193],[0.082137,-0.0134,0.0366],[0.544375,-0.0038,0.0108],[12.854286,0.0048,-0.0031],[14.958931,0.0328,0.0226],[15.585443,0.0043,0.0148],[13.398661,-0.028,0.0229],[29.958933,-0.0028,0.0265],[30.041067,0.0129,0.0014],[28.512583,-0.1209,-0.0543],[29.455625,-0.0819,-0.0729],[28.943036,-0.0273,-0.0399],[29.025173,0.0004,-0.0148],[28.9841,2.0158,-1.4181],[30.0,-0.1085,0.7162],[28.43973,0.2894,-0.2874],[13.94304,-0.1447,0.0805],[15.04107,0.1349,0.0551],[57.96821,-0.0317,-0.1191],[30.08214,-0.1167,-0.2397],[1.0159,-0.0078,0.0596],[58.9841,0.0739,-0.0093],[57.42383,-0.0252,-0.0304],[60.0,-0.0131,0.0133],[1.56027,0.016,-0.0118],[58.43973,0.038,-0.0105],[42.92714,0.0338,0.0701],[44.02517,0.0147,-0.0863],[86.95231,0.0479,-0.0706],[1.09803,0.0192,-0.027],[56.87946,-0.0054,-0.029],[59.06624,-0.0116,0.0295],[27.96821,0.2407,-0.0964],[43.94304,-0.0289,-0.0122],[45.04107,0.0068,0.0136],[87.96821,0.0443,0.0986],[60.08214,0.0027,-0.0157],[14.49669,-0.0006,0.0223],[29.52848,-0.1647,0.113],[31.0159,0.0714,0.0175],[42.38277,0.0279,0.0176],[43.4808,0.0074,0.0005],[86.40794,0.0147,-0.0385],[88.9841,-0.0192,-0.0153],[1.64241,-0.0089,-0.0525],[58.52187,-0.009,0.0064],[27.42383,0.0315,-0.0079],[30.54437,0.0013,-0.0621],[87.42383,-0.0018,0.0245],[71.91124,0.0132,-0.0084],[73.00928,-0.0184,0.0117],[115.93642,-0.0146,-0.0165],[16.1391,0.0172,0.0032],[27.88607,-0.1032,-0.0888],[31.56027,-0.0031,-0.009],[45.12321,-0.0092,-0.0162],[85.86356,-0.0205,-0.0159],[88.05035,-0.0169,-0.0207],[88.43973,0.0091,-0.0054],[12.92714,-0.0176,-0.0048],[14.02517,-0.0091,-0.0008],[56.95231,0.0094,0.008],[72.92714,0.0028,0.0125],[74.02517,0.0004,-0.0109],[116.95231,0.04,-0.0074],[26.87946,0.0172,-0.0694],[28.90197,0.0194,-0.019],[29.06624,0.0336,-0.0339],[31.09803,-0.0366,0.0185],[86.87946,0.0096,0.0072],[89.06624,0.0152,0.0025],[2.03179,-0.0214,-0.0119],[44.95893,-0.0014,0.0096],[71.36687,0.0024,-0.0089],[115.39204,-0.0143,-0.0107],[117.96821,-0.004,0.0168],[27.3417,-0.0234,0.0001],[29.91786,-0.0031,0.0149],[30.62651,-0.0006,0.0087],[87.50597,-0.0266,0.0053],[90.08214,-0.0015,-0.0083],[0.47152,0.0126,0.0264],[13.4808,0.0021,0.0262],[15.50331,-0.0086,0.0055],[16.60134,-0.0023,-0.0074],[44.49669,-0.0007,0.0104],[56.40794,-0.0049,0.0134],[59.52848,0.008,-0.0006],[61.0159,0.0058,0.0102],[72.38277,0.0008,0.006],[116.40794,0.0187,-0.0148],[101.99338,0.0067,-0.008]],"p":{"0113":{"z":-2.788,"hi":[[0.0,0.0,0.0],[0.0,1.0,0.0]],"lo":[[0.0,0.0,0.0],[0.0,1.0,0.0]],"up":[0.0,0.007,0.041,0.105,0.185,0.274,0.367,0.455,0.536,0.613,0.683,0.749,0.814,0.88,0.938,0.982,1.0],"dn":[0.0,0.02,0.077,0.159,0.25,0.338,0.421,0.501,0.578,0.652,0.721,0.787,0.848,0.902,0.947,0.98,1.0]},"0113A":{"z":-1.799,"hi":[[8.595,0.597,-0.858],[-0.003,0.977,-0.005]],"lo":[[51.565,-2.653,-3.906],[-0.698,0.164,-0.152]],"up":[0.0,0.007,0.033,0.091,0.164,0.25,0.335,0.422,0.501,0.578,0.655,0.733,0.805,0.876,0.936,0.981,1.0],"dn":[0.0,0.029,0.103,0.192,0.287,0.377,0.46,0.538,0.613,0.683,0.747,0.806,0.859,0.903,0.941,0.972,1.0]},"0115":{"z":-0.495,"hi":[[10.518,2.959,-1.966],[0.19,0.988,-0.018]],"lo":[[155.844,-1.76,-15.187],[-0.089,0.127,-0.013]],"up":[0.0,0.014,0.015,0.045,0.107,0.195,0.281,0.368,0.448,0.528,0.617,0.71,0.793,0.871,0.935,0.981,1.0],"dn":[0.0,0.047,0.15,0.26,0.369,0.466,0.551,0.631,0.698,0.76,0.812,0.858,0.894,0.923,0.948,0.965,1.0]},"0115A":{"z":0.62,"hi":[[38.04,-0.073,-2.003],[0.284,1.004,-0.033]],"lo":[[139.572,0.0,0.0],[0.62,0.0,0.0]],"up":[0.0,0.013,0.014,0.034,0.076,0.146,0.233,0.327,0.418,0.509,0.6,0.69,0.778,0.86,0.929,0.98,1.0],"dn":[0.0,0.062,0.182,0.304,0.419,0.522,0.615,0.693,0.758,0.81,0.853,0.889,0.916,0.938,0.955,0.969,1.0]}}};
const TIDE_EPOCH=Date.UTC(2026,0,1),HOUR=36e5,GAUGE="https://environment.data.gov.uk/flood-monitoring/id/measures/0007-level-tidal_level-i-15_min-mAOD/readings?_sorted&_limit=260";
const towerLevel=t=>{let v=TIDE.z0;for(const[s,a,b]of TIDE.c){const x=s*t*Math.PI/180;v+=a*Math.cos(x)+b*Math.sin(x)}return v};
// High (k=1) and low (k=-1) waters between two times, in hours from the epoch
function turns(from,to){
  const step=1/12,out=[];let a=towerLevel(from-step),b=towerLevel(from);
  for(let t=from;t<to;t+=step){
    const c=towerLevel(t+step),k=b>a&&b>=c?1:b<a&&b<=c?-1:0;
    if(k){const p=out[out.length-1],turn=[t+step*(a-c)/(2*(a-2*b+c)||1),b,k];
      if(p&&p[2]===k&&t-p[0]<3){if(k*b>k*p[1])out[out.length-1]=turn}else if(!p||t-p[0]>=3)out.push(turn)}
    a=b;b=c;
  }
  return out.map(([t,v,k])=>{const q=k>0?TIDE.hi:TIDE.lo;return[t+(q[0]+q[1]*v)/60,q[2]+q[3]*v,k]});
}
// How far the river ran ahead of or behind the pattern: minutes and metres, for highs and lows
function gaugeCheck(readings){
  const r=readings.map(x=>[(Date.parse(x.dateTime)-TIDE_EPOCH)/HOUR,x.value]).filter(x=>Number.isFinite(x[0])&&typeof x[1]==="number"&&x[1]>-5&&x[1]<7).sort((a,b)=>a[0]-b[0]);
  if(r.length<60)return null;
  const model=turns(r[0][0]-3,r[r.length-1][0]+3),err={1:[],"-1":[]};
  for(const[t,v,k]of model){
    const near=r.filter(x=>Math.abs(x[0]-t)<1.6);
    if(near.length<11)continue;
    let i=0;near.forEach((x,n)=>{if(k*x[1]>k*near[i][1])i=n});
    if(i<1||i>near.length-2)continue;
    const[p,q,s]=[near[i-1],near[i],near[i+1]],curve=p[1]-2*q[1]+s[1],shift=curve?Math.max(-1,Math.min(1,(p[1]-s[1])/(2*curve))):0;
    const late=(q[0]+shift/4-t)*60,high=q[1]-v;
    if(Math.abs(late)<45&&Math.abs(high)<1.4)err[k].push([late,high]);
  }
  const mean=k=>{const e=err[k].slice(-2);return e.length?[e.reduce((n,x)=>n+x[0],0)/e.length,e.reduce((n,x)=>n+x[1],0)/e.length]:[0,0]};
  return err[1].length||err[-1].length?{at:r[r.length-1][0],hi:mean(1),lo:mean(-1)}:null;
}
function bridgeTurns(id,from,to,fix){
  const p=TIDE.p[id],age=t=>fix?.85*Math.exp(-Math.max(0,t-fix.at-24)/72):0;
  const e=turns(from-16,to+10).map(([t,v,k])=>{const f=k>0?fix?.hi:fix?.lo,w=age(t);return f?[t+w*f[0]/60,v+w*f[1],k]:[t,v,k]});
  return e.slice(1).map(([t,v,k],i)=>{const[a,b]=k>0?p.hi:p.lo,m=q=>q[0]+q[1]*v+q[2]*e[i][1];return[t+m(a)/60,m(b)-p.z,k]});
}
// Same form as a tide-table reply: turning points and a height each half hour, for a week
function tideReply(id,now,fix){
  const p=TIDE.p[id],start=Math.floor((now-TIDE_EPOCH)/HOUR/24)*24-24,end=start+24*8,e=bridgeTurns(id,start,end,fix);
  const iso=t=>new Date(TIDE_EPOCH+t*HOUR).toISOString();
  const height=t=>{const i=e.findIndex(x=>x[0]>t);if(i<1)return null;
    const[a,b]=[e[i-1],e[i]],s=b[2]>0?p.up:p.dn,u=(t-a[0])/(b[0]-a[0])*(s.length-1),n=Math.min(s.length-2,Math.floor(u));
    return a[1]+(b[1]-a[1])*(s[n]+(s[n+1]-s[n])*(u-n))};
  const list=[];for(let t=start;t<end;t+=.5){const h=height(t);if(h!=null)list.push({dateTime:iso(t),height:h})}
  return{tidalHeightOccurrenceList:list,tidalEventList:e.filter(x=>x[0]>=start&&x[0]<=end).map(([t,h,k])=>({eventType:k>0?0:1,dateTime:iso(t),height:h}))};
}
if(typeof module!=="undefined")module.exports={turns,gaugeCheck,bridgeTurns,tideReply,TIDE_EPOCH};
