// The drivers. Each has a pace, a gap they like, quick or slow reactions, and changes lanes to get past a slower car.
import {RNG,clamp} from './util.js';
import {G} from './plan.js';
const R=RNG(5150),half=c=>c.k===3?1.15:c.k===2?3.2:2.4,mod=(a,n)=>((a%n)+n)%n,TC=2.8;
/** give a new car its driver */
export function driver(c){const calm=c.k===3?1.12:c.k===2?.88:c.taxi?1.1:1;c.want=clamp(calm*(1+(R()+R()+R()-1.5)*.36),.68,1.32);c.acc=(c.k===3?3:c.k===2?1.5:2.1)*R.r(.75,1.45);c.head=R.r(.7,1.7);c.room=R.r(1.4,3.2);c.slow=R.r(.15,1.7);c.wait=0;c.lat=0;c.lat0=0;c.lt=1;c.from=null;c.cool=R.r(0,14);c.ph=R()*6.28;c.turn=0}
/** scatter the cars of a lane with uneven gaps, none closer than a car and a half */
export function spread(l){const len=l.hi-l.lo,n=l.cars.length;let w=l.cars.map(()=>.25-Math.log(1-R()*.95)),s=w.reduce((a,b)=>a+b,0),q=R()*len;const free=Math.max(0,len-n*11);l.cars.forEach((c,i)=>{c.s=l.lo+mod(q,len);q-=l.dir*(11+w[i]/s*free)})}
/** lanes next to each other, going the same way */
export function pair(lanes){for(const l of lanes){l.leaving=[];l.side=lanes.filter(o=>o!==l&&o.axis===l.axis&&o.lo===l.lo&&o.hi===l.hi&&o.dir===l.dir&&Math.abs(o.c-l.c)<4)}}
const ahead=(l,c,o)=>mod((o.s-c.s)*l.dir,l.hi-l.lo);
/** nearest car in front of c in lane l, and the clear road up to it; cars still sliding out of the lane count */
function lead(l,c){let best=null,d=1e9;for(const o of l.cars)if(o!==c){const q=ahead(l,c,o);if(q<d||q===d&&!best){d=q;best=o}}for(const o of l.leaving)if(o!==c){const q=ahead(l,c,o);if(q<d&&q<60){d=q;best=o}}return best?[best,d-half(best)-half(c)]:[null,1e9]}
function change(l,c){let best=null,score=0;const [a0,g0]=lead(l,c),v0=l.v0*c.want,held=a0&&g0<26&&a0.v<v0-1.2;for(const n of l.side){const [a,g]=lead(n,c);if(g<5+c.v*.7||a&&a.v<c.v-3&&g<18)continue;let ok=true;for(const o of[...n.cars,...n.leaving]){if(o===c)continue;const b=mod((c.s-o.s)*l.dir,l.hi-l.lo)-half(o)-half(c);if(b<4+Math.max(0,o.v-c.v)*2+o.v*.35){ok=false;break}}if(!ok)continue;
  const s=(held?Math.min(g,60)-g0-8:R()<.25?1:0)+(a?clamp(a.v-(a0?.v??v0),-3,3):0);if(s>score){score=s;best=n}}
 if(!best){c.cool=R.r(1,3);return l}
 l.cars.splice(l.cars.indexOf(c),1);let i=-1,d=1e9;best.cars.forEach((o,k)=>{const q=ahead(best,c,o);if(q<d){d=q;i=k}});best.cars.splice(i+1,0,c);l.leaving.push(c);c.from=l;c.l=best;c.lat0=c.lat=l.c-best.c;c.lt=0;c.cool=R.r(7,22);return best}
const settle=c=>{if(c.from){const a=c.from.leaving,i=a.indexOf(c);if(i>=0)a.splice(i,1);c.from=null}};
/** a district nobody drives into: x, z, r. Who is inside drives out */
let shut=null;export const shutOff=(x,z,r)=>{shut=x==null?null:{x,z,r}};const inside=(l,s)=>{const a=l.axis==='z'?l.c-shut.x:s-shut.x,b=l.axis==='z'?s-shut.z:l.c-shut.z;return a*a+b*b<shut.r*shut.r};
/** the closed district is empty at once: its cars go on elsewhere in their lanes, where the gaps are widest. Only while nobody is looking */
export function empty(lanes){if(!shut)return 0;let n=0;for(const l of lanes)for(const c of[...l.cars]){if(!inside(l,c.s))continue;let best=null,room=6;for(let s=l.lo+4;s<l.hi-4;s+=5){if(inside(l,s-12)||inside(l,s)||inside(l,s+12))continue;let d=1e9;for(const o of[...l.cars,...l.leaving])if(o!==c)d=Math.min(d,Math.abs(o.s-s));if(d>room){room=d;best=s}}if(best===null)continue;settle(c);c.lt=1;c.lat=0;c.turn=0;c.s=best;c.v=Math.min(c.v,4);c.halt=null;n++}return n}
/** a car lifted out of the traffic leaves no ghost behind */
export const forget=settle;
/** move every car along its lane. go: 2 green, 1 yellow, 0 red */
export function drive(lanes,dt,time,ph,pl,block=[]){for(const l of lanes){const go=l.axis==='z'?ph.ave:ph.str,len=l.hi-l.lo,z=l.axis==='z';for(const c of[...l.cars]){if(c.l!==l||c.done===time)continue;c.done=time;
  // stop line ahead
  let line=1e9,near=1e9,sd=1e9,at=null;for(const [p,h] of l.stops){const d=(p-c.s)*l.dir-h-6.4-(c.k===2?1:0);if(d>-h*2-10&&d<near)near=d;if(d>-1.2&&d<sd){sd=d;at=p}}
  /* the nearest light only. On yellow, decide once: brake or carry on */if(go===2)c.halt=null;else if(at!==null){if(go===0||sd>c.v*1.1)c.halt=at;if(c.halt===at)line=sd}
  // another lane? only with clear road, never at a junction
  c.cool-=dt;if(c.cool<0&&c.lt>=1&&c.v>4&&l.side.length&&near>c.v*TC+3&&line>40)change(l,c);
  const L=c.l,[a,g]=lead(L,c);let gap=Math.min(line,g-c.room*.5-.4);
  /* closed road ahead */if(shut&&!inside(L,c.s))for(let d=0;d<30;d+=5)if(inside(L,c.s+(d+half(c)+1)*l.dir)){gap=Math.min(gap,d);break}
  const me=L.c+c.lat;let plD=1e9;if(pl){const lt=(z?pl.x:pl.z)-me,d=((z?pl.z:pl.x)-c.s)*l.dir;if(Math.abs(lt)<1.7&&d>2.4&&d<33.4&&pl.y<(l.y||G)(pl.x,pl.z)+2.2)gap=Math.min(gap,d-4.4);if(Math.abs(lt)<1.4&&d>0&&d<9&&pl.y<c.pos[1]+(c.k===2?2.8:1.4)&&pl.y>c.pos[1]-2)plD=Math.max(0,d-half(c)-.32)}
  /* a police car standing in the road, or crossing */for(const b of block){const lt=(z?b.pos[0]:b.pos[2])-me,d=((z?b.pos[2]:b.pos[0])-c.s)*l.dir;if(Math.abs(lt)<2.1&&d>3&&d<34&&Math.abs(b.pos[1]-c.pos[1])<4)gap=Math.min(gap,d-7)}
  let v0=l.v0*c.want*(1+.07*Math.sin(time*.11+c.ph));
  // nobody likes to sit beside another car: the one slightly behind hangs back a little until it is clear
  if(c.v>3)for(const n of L.side)for(const o of n.cars){const d=(o.s-c.s)*l.dir;if(d>-.01&&d<6.5&&o.v>3&&(d>.01||o.n>c.n)){v0=Math.min(v0,Math.max(o.v*.84,4));break}}
  let tv=gap<.3?0:Math.min(v0,Math.sqrt(5.2*gap));if(a&&g<40)tv=Math.min(tv,Math.max(0,a.v+(g-c.room)/c.head));
  // it takes a moment to notice that the way is clear
  if(c.v<.15){if(tv<1.2){c.wait=c.slow;tv=0}else if(c.wait>0){c.wait-=dt;tv=0}}
  c.v=Math.max(0,c.v+clamp(tv-c.v,-9*dt,c.acc*dt));let go1=Math.min(c.v*dt,plD);/* never into the player or the car ahead */if(g<.8)go1=Math.min(go1,Math.max(0,g-.35));if(go1<c.v*dt)c.v=go1/dt;c.s+=go1*l.dir;if(shut&&(l.dir>0?c.s>l.hi:c.s<l.lo)&&inside(l,l.dir>0?c.s-len:c.s+len)){c.s=l.dir>0?l.hi:l.lo;c.v=0}if(l.dir>0&&c.s>l.hi)c.s-=len;else if(l.dir<0&&c.s<l.lo)c.s+=len;
  // slide across, nose first
  if(c.lt<1){const was=c.lat;c.lt=Math.min(1,c.lt+go1/(TC*8));const k=c.lt;c.lat=c.lat0*(1-k*k*(3-2*k));c.turn=go1>1e-5?Math.atan2(c.lat-was,go1):c.turn;if(c.lt>.72)settle(c)}else{c.lat=0;c.turn=0}}}}
