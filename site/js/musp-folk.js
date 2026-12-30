// The fire giants of Muspelheim, after Triune's sheets: lean ones in scales with a tail of flame, massive ones with bare chest and mane.
// They patrol the ways, stand in ranks on the muster ground, forge, haul stone, eat in their halls and guard the keep. Sculpted by herobake/sculpt_musp.py, drawn by wardrobe.js.
import * as T from 'three';
import {C,RNG,clamp,lerp} from './util.js';
import {Crowd,v28,adopt,load as loadPeople,ease,loiter,glance} from './wardrobe.js';
import {pl} from './player.js';
import {pose} from './realmwar.js';
import * as Q from './musp-land.js';
import * as Surt from './surtur.js';
const PI=Math.PI,R=RNG(9091),OX=19000;
export async function fetch(){await Promise.all([loadPeople(),Surt.load()]);await adopt((await import('./musp-data.js')).default)}
// ---- who is who ----
const SKIN=['#6b5e58','#77665d','#5e5552','#806a5f','#686060'].map(C),FIRE=['#e0561a','#d8481a','#f07a22','#c93c14'].map(C),RED=['#7e2a1e','#6d231a','#8a3220','#611f16'].map(C);
/** one giant. job: spear, sword, axe, smith, block, man; big: the massive kind */
export function giant(R,job,big){const o={f:false,age:R.r(0,.6),bw:big?R.r(.99,1.05):R.r(.97,1.02),belly:0,face:0,pat:0,print:0,cloth:0,skin:R.p(SKIN),hair:R.p(FIRE),top:R.p(RED),acc:R.p(RED),leg:R.p(RED)};
 const near=big?['b_head','b_mane','b_torso','b_arms','b_legs','b_kilt','b_boots']:['l_head','l_hair','l_mail','l_arms','l_legs','l_boots'];
 if(big){if(R.c(.9))near.push('b_beard');if(job!=='smith'&&job!=='block')near.push('b_plate')}
 if(job==='spear')near.push('l_spear');if(job==='sword')near.push('l_sword');if(job==='axe')near.push('b_axe');if(job==='smith')near.push('b_hammer');if(job==='block')near.push('b_block');
 return{far:big?({axe:'fb_axe',smith:'fb_smith',block:'fb_block'}[job]||'fb_man'):({spear:'fl_spear',sword:'fl_sword'}[job]||'fl_man'),near,cloak:false,old:false,f:false,v:v28(R(),o)}}
export const folk=[];let crowd=null,where=()=>0,troop=0;const NC=14,REACH=30,/* the legion: they have no post, and come only when there is war (realmwar.js) */HOST=190,TALL=big=>big?R.r(2.12,2.36):R.r(1.72,1.86);
// ---- where they are ----
export function* build(add,floorAt,{solids,jobs,seats,spots}){where=floorAt;
 const G=new Map(),K=(i,j)=>i*4096+j;for(const b of solids)for(let i=Math.floor((b.x0-OX)/6);i<=Math.floor((b.x1-OX)/6);i++)for(let j=Math.floor(b.z0/6);j<=Math.floor(b.z1/6);j++){const k=K(i,j);(G.get(k)||G.set(k,[]).get(k)).push(b)}yield;
 const free=(x,z,y,r)=>{for(let i=Math.floor((x-r)/6);i<=Math.floor((x+r)/6);i++)for(let j=Math.floor((z-r)/6);j<=Math.floor((z+r)/6);j++)for(const b of G.get(K(i,j))||[])if(x>b.x0-OX-r&&x<b.x1-OX+r&&z>b.z0-r&&z<b.z1+r&&b.y1>y+.7&&b.y0<y+3.6)return false;for(const [a,e] of[[r,0],[-r,0],[0,r],[0,-r]])if(Math.abs(floorAt(x+a,z+e)-y)>1.1)return false;return true};
 const N=[8,8,10,5,3,8,2,2,2,4,1],put=(x,z,yaw,o)=>folk.push({x,z,yaw,still:1,...o}),any=()=>{const big=R.c(.45);return{big,job:big?R.p(['axe','axe','man']):R.p(['spear','sword','sword','man'])}};
 // patrols: each way learns how much room there is to its left and right, metre by metre
 for(const [wi,w] of Q.WAYS.entries()){const W={p:Q.LINES[wi].p,L:[0],w:w.w};for(let i=1;i<W.p.length;i++)W.L.push(W.L[i-1]+Math.hypot(W.p[i][0]-W.p[i-1][0],W.p[i][1]-W.p[i-1][1]));const n=Math.ceil(W.L.at(-1)),lo=[],hi=[];let last=0;
  for(let i=0;i<=n;i++){const [x,z,nx,nz]=line(W,i);const ok=o=>{const X=x+nx*o,Z=z+nz*o;return free(X,Z,floorAt(X,Z),.8)};let c=null;for(let k=0;k<=14&&c===null;k++)for(const s of[1,-1]){const o=last+s*k*.6;if(Math.abs(o)<=W.w+4&&ok(o)){c=o;break}}if(c===null){lo.push(null);hi.push(null)}else{let a=c,b=c;while(a-.5>=-W.w&&ok(a-.5))a-=.5;while(b+.5<=W.w&&ok(b+.5))b+=.5;last=(a+b)/4;lo.push(a);hi.push(b)}if((i&15)===0)yield}
  const M_=lo.length,sm=(a,f)=>{const m=a.map((_,i)=>{let v=null;for(let k=-2;k<=2;k++){const q=a[clamp(i+k,0,M_-1)];if(q!=null)v=v==null?q:f(v,q)}return v??0});return m.map((_,i)=>{let s=0;for(let k=-2;k<=2;k++)s+=m[clamp(i+k,0,M_-1)];return s/5})};W.lo=sm(lo,Math.max);W.hi=sm(hi,Math.min);
  /* two by two */for(let i=0;i<N[wi];i+=2){const s=(i+R.r(.3,1.7))/N[wi]*W.L.at(-1),d=R.c(.5)?1:-1,sp=R.r(1.5,2.1);for(let j=0;j<Math.min(2,N[wi]-i);j++)folk.push({way:W,s:clamp(s-j*R.r(.2,1.4),0,W.L.at(-1)),d,u:j?.84:.16,sp,...any()})}yield}
 // twos and threes who stand and talk on the plain and by the ways
 const T_=[];for(let k=0,n=0;k<400&&n<9;k++){const x=R.r(-90,120),z=R.r(-20,205),y=floorAt(x,z);if(Q.river(x,z)[0]<6||Q.chasm(x,z)>-8||Q.taken(x,z,3)||Q.round(x,z)<4||!free(x,z,y,2.6)||T_.some(q=>Math.hypot(q[0]-x,q[1]-z)<26))continue;T_.push([x,z]);n++;const m=R.i(2,3),u=R()*6;for(let j=0;j<m;j++){const b=u+j*2*PI/m+R.r(-.25,.25),r=m>2?1.6:1.3;put(x+Math.sin(b)*r,z-Math.cos(b)*r,b+PI,{talk:1,...any()})}}yield;
 // the ranks on the muster ground, facing their captain, who stands with his back to the stairs
 {const M=Q.MUSTER,k=Math.SQRT1_2;for(let i=0;i<4;i++)for(let j=0;j<6;j++){const u=(j-2.5)*4.4,v=5-i*4.6,x=M.x+(v+u)*k,z=M.z+(u-v)*k;put(x,z,PI/4,{rank:1,post:1,fix:1,big:i===3,job:i===3?'axe':i&1?'sword':'spear'})}}
 // the hauling in the quarry
 for(let i=0;i<5;i++){const r=Q.RAMPS[i&1];folk.push({haul:1,x0:-160-(i%3)*3,x1:-100+(i%2)*4,z:r.z+(i-2)*.9,s:R(),d:i&1?1:-1,sp:1.3,big:true,job:'block'})}
 for(const j of jobs){const o={fix:1,ry:j.ry};
  if(j.kind==='smith')put(j.x,j.z,j.yaw,{...o,smith:1,big:true,job:'smith'});else if(j.kind==='captain')put(j.x,j.z,j.yaw,{...o,post:1,big:true,job:'axe',h:2.45});
  else if(j.kind==='guard')put(j.x,j.z,j.yaw,{...o,post:1,big:!!j.big,job:j.big?'axe':'spear'});else put(j.x,j.z,j.yaw,{...o,fix:0,big:R.c(.6),job:'man'})}
 for(const [x,y,z,yaw] of seats){if(R.c(.42))continue;const big=R.c(.35);put(x,z,yaw,{sit:1,big,job:'man',ry:y,fix:1})}yield;
 for(let i=0;i<HOST;i++){const big=i%3===2;folk.push({legion:1,out:1,outT:9,x:null,z:null,still:1,big,job:big?'axe':['spear','sword','spear','sword','man'][i%5]})}
 const W=RNG(77);for(const [i,p] of folk.entries()){Object.assign(p,{i,yaw:p.yaw||0,y0:p.yaw||0,ph:p.rank?0:R()*6,a:0,h:p.h||TALL(p.big),fear:0,fall:0,t:0,look:R(),pose:0});if(p.sit)p.ry-=.44*p.h;p.wear=giant(W,p.job,p.big)}
 crowd=new Crowd(folk.map(p=>({look:p.wear})),NC);add(crowd.group);yield;if(spots.seat)Surt.build(add,spots.seat)}
/** centre of a way at a distance along it, and the direction to its side */
function line(W,s){const L=W.L;s=clamp(s,0,L.at(-1));let i=1;while(i<L.length-1&&s>L[i])i++;const a=W.p[i-1],b=W.p[i],l=(L[i]-L[i-1])||1,t=(s-L[i-1])/l;return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),-(b[1]-a[1])/l,(b[0]-a[0])/l]}
const P=[0,0];function at(p){const W=p.way,s=clamp(p.s,0,W.L.at(-1)),i=Math.min(W.lo.length-1,Math.floor(s)),j=Math.min(W.lo.length-1,i+1),f=s-i,a=lerp(W.lo[i],W.lo[j],f),b=lerp(W.hi[i],W.hi[j],f),u=clamp(p.u+Math.sin(p.s*.07+p.i)*.06,0,1),o=b>a?lerp(a,b,u):(a+b)/2,[x,z,nx,nz]=line(W,s);P[0]=x+nx*o;P[1]=z+nz*o;return P}
/** they do not run: a hard blow close by knocks them over, the rest turn and stare */
export function scare(x,z,Rr=22,hard=0,y=null){for(const p of folk){if(y!=null&&Math.abs((p.y??0)-y)>9)continue;const d=Math.hypot(p.x-x,p.z-z);if(d>Rr||p.sit)continue;p.t=R.r(3,5);p.at=[x,z];if(d<hard*.8&&!p.fall)p.fall=2.6}}
const M=new T.Matrix4(),E=new T.Euler(),Qt=new T.Quaternion(),V=new T.Vector3(),SC=new T.Vector3(),HOLD={spear:13,axe:13,block:25,smith:23};
/** nobody hides the hero from the camera: whoever stands in between thins out */
function seen(p,D,dt,ex,ey,ez){let k=0;if(D<16){const m=p.h*1.0,X=pl.x-OX-ex,Y=pl.y+1.1-ey,Z=pl.z-ez,x=p.x-ex,y=p.y+m-ey,z=p.z-ez,l=X*X+Y*Y+Z*Z||1,u=(x*X+y*Y+z*Z)/l;if(u<.93&&l<400){const q=clamp(u,0,1),d=Math.hypot(x-X*q,z-Z*q),h=Math.abs(y-Y*q);if(h<m*1.15&&d<.42*p.h)k=.86}if(Math.hypot(x,z)<.75*p.h&&Math.abs(y)<m*1.2)k=.95}p.see=lerp(p.see||0,k,Math.min(1,dt*9));p.wear.v[19]=p.see>.02?100+p.see:0}
/** one of them who fights: realmwar.js says where he is and what he does */
function fighter(p,dt,ex,ey,ez){const f=pose(p,OX),v=f.sv||0,w=v/p.h,rate=(4.4+w*2.2)*.84;p.ph+=dt*(v?rate:0);p.a=lerp(p.a,v?(w>1.7?1.5:.5+w*.36):0,Math.min(1,dt*7));p.fall=0;if(!(f.sc>.02))return;const D=Math.hypot(p.x-ex,p.y+2-ey,p.z-ez);M.compose(V.set(p.x,p.y,p.z),Qt.setFromEuler(E.set(0,-p.yaw,0)),SC.setScalar(p.h*f.sc));seen(p,D,dt,ex,ey,ez);const po=ease(p,f.po??29,dt,v,rate,0);if(D<420)p.near=crowd.put(p.wear,M,p.ph,p.a,po,D<Math.min(REACH,cut)+(p.near?1:0),p)}
/** only so many can be drawn in full detail: in a host it is the nearest ones who are. How far away the last of them stands */
let cut=REACH;const ds=[];function nearest(ex,ey,ez){ds.length=0;for(const p of folk)if(!p.out&&p.x!=null&&!(p.foe?.sc<.02)){const D=Math.hypot(p.x-ex,(p.y||0)+2-ey,p.z-ez);if(D<REACH+2)ds.push(D)}if(ds.length<=NC)cut=REACH;else{ds.sort((a,b)=>a-b);cut=ds[NC-1]}}
export function step(dt,time,cam,hx,hz){if(!crowd)return;Surt.step(dt,time,cam,hx,hz);crowd.begin(cam);crowd.ox=OX;troop+=dt;const ex=cam.position.x-OX,ey=cam.position.y,ez=cam.position.z;nearest(ex,ey,ez);
 for(const p of folk){if(p.out)continue;if(p.foe){fighter(p,dt,ex,ey,ez);continue}let v=0;p.t=Math.max(0,p.t-dt);const dx=hx-(p.x??1e4),dz=hz-(p.z??1e4),d=Math.hypot(dx,dz),up=pl.y-(p.y??0),near=d<14&&Math.abs(up)<6,turn=(a,k)=>{a-=p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*k)};
  if(p.fall>0)p.fall-=dt;
  else if(p.wary>0&&!p.sit){/* there is a fight, and it is somebody else's turn */p.wary-=dt;p.pose=p.look<.3&&Math.sin(time*.7+p.i)>.55?36:29;turn(Math.atan2(dx,-dz),4)}
  else if(p.way){v=p.sp;if(p.t>0){v=0;turn(p.at?Math.atan2(p.at[0]-p.x,-(p.at[1]-p.z)):Math.atan2(dx,-dz),4)}else p.at=null;p.pose=0;
   if(v){p.s+=p.d*v*dt;const L=p.way.L.at(-1);if(p.s<0||p.s>L){p.s=clamp(p.s,0,L);p.d=-p.d}const X0=p.x,Z0=p.z,a=at(p);p.x=a[0];p.z=a[1];if(X0!=null&&Math.hypot(p.x-X0,p.z-Z0)>1e-4)turn(Math.atan2(p.x-X0,-(p.z-Z0)),4.5)}
   if(!p.t&&near&&d<9&&p.look<.35&&!p.seen){p.seen=1;p.t=R.r(2.5,5)}if(d>70)p.seen=0}
  else if(p.haul){v=p.t>0?0:p.sp;const L=p.x1-p.x0;p.s+=p.d*v*dt/L;if(p.s<0||p.s>1){p.s=clamp(p.s,0,1);p.d=-p.d}p.x=lerp(p.x0,p.x1,p.s);turn(p.d>0?PI/2:-PI/2,2.5)}
  else if(p.smith){p.pose=23;turn(p.y0,3)}
  else if(p.sit)p.pose=7;
  else{p.pose=p.post?0:p.talk?(p.look<.25?11:10):loiter(p,dt);if(p.t>0&&p.at)turn(Math.atan2(p.at[0]-p.x,-(p.at[1]-p.z)),3);else if(near&&d<7&&!p.fix)turn(Math.atan2(dx,-dz),3);else turn(p.y0,2.5)}
  if(p.way&&near&&d<2.2&&v)p.u=clamp(p.u+(p.u<.5?-1:1)*dt*.5,0,1);
  if(pl.speed>30&&d<1.6&&Math.abs(up)<3.5&&!p.fall&&!p.sit)p.fall=2.6;
  const g=p.ry??where(p.x,p.z);p.y=p.y==null||Math.abs(p.y-g)>3?g:lerp(p.y,g,Math.min(1,dt*9));
  const w=v/p.h,rate=(4.4+w*2.2)*.86;p.ph+=dt*(v?rate:0);p.a=lerp(p.a,v?(w>1.7?1.5:.5+w*.36):0,Math.min(1,dt*6));const hold=HOLD[p.job];let po=hold&&!p.sit&&p.pose<29&&(p.pose===0||hold>13||p.pose>=10)?hold:p.pose;if(p.job==='sword'&&p.pose>=10&&p.pose!==14)po=0;if(p.fall>0)po=5+clamp(Math.min((2.6-p.fall)*4,p.fall*1.5),0,1);
  M.compose(V.set(p.x,p.y,p.z),Qt.setFromEuler(E.set(0,-p.yaw,0)),SC.setScalar(p.h));const D=Math.hypot(p.x-ex,p.y+2-ey,p.z-ez);po=ease(p,po,dt,v,rate,p.fall>0||p.smith||p.rank&&d>9||p.look>.85?0:glance(p,dx,dz,d,p.post?34:18));
  if(D<360)p.near=crowd.put(p.wear,M,p.ph,p.a,po,D<Math.min(REACH,cut)+(p.near?1:0),p)}
 crowd.end()}
