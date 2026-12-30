// The dead: pale green, half transparent, in the clothes they were buried in. They walk the old ways, stand together, sit on the steps of their barrows and at tables where nothing is eaten.
// They have nothing left to fear: a blow or a loud noise only scatters them like mist, and after a while they are there again. Those near the living turn their heads.
import * as T from 'three';
import {RNG,C,clamp,lerp} from './util.js';
import {Crowd,v28,load,ease,loiter,glance,SKIN,GREY} from './wardrobe.js';
import {villager} from './vana-folk.js';
import {pl} from './player.js';
import * as Q from './hel-land.js';
const PI=Math.PI,R=RNG(1409),W=RNG(7127),OX=15800;
export const fetch=load;
const PALE=['#8d8f94','#a7a9ad','#74777d','#bcbdbf'].map(C),DEEP=['#4a4d55','#5b5e66','#3c3f47'].map(C);
/** one of the dead. f: woman. Colours only become light and dark: the material makes everything green */
function shade(f){if(f||W.c(.42)){const w=villager(W,!!f);if(!f&&W.c(.5))w.near.push('scarf_m');return w}
 const o={f:0,age:W.r(.2,1),bw:W.r(1.02,1.16),belly:0,face:.9,pat:0,print:0,cloth:1,skin:SKIN[1],leg:W.p(DEEP),hair:W.p(GREY),top:W.p(DEEP),acc:W.p(PALE)};return{far:'fa_robe',near:['head_m','hand_m',W.p(['h_mane','h_braid','h_part','h_mane']),W.p(['beard','longbeard']),'a_robe','scarf_m','cloak_m'],cloak:W.c(.6),f:0,old:o.age>.8,v:v28(W(),o)}}
export const folk=[];let crowd=null,where=()=>0;const NC=20,REACH=20;
export function* build(add,floorAt,{solids,jobs,seats}){where=floorAt;
 // what stands in the way, in a grid of 6 m
 const G=new Map(),K=(i,j)=>i*4096+j;for(const b of solids)for(let i=Math.floor((b.x0-OX)/6);i<=Math.floor((b.x1-OX)/6);i++)for(let j=Math.floor(b.z0/6);j<=Math.floor(b.z1/6);j++){const k=K(i,j);(G.get(k)||G.set(k,[]).get(k)).push(b)}yield;
 const free=(x,z,r)=>{const y=floorAt(x,z);for(let i=Math.floor((x-r)/6);i<=Math.floor((x+r)/6);i++)for(let j=Math.floor((z-r)/6);j<=Math.floor((z+r)/6);j++)for(const b of G.get(K(i,j))||[])if(x>b.x0-OX-r&&x<b.x1-OX+r&&z>b.z0-r&&z<b.z1+r&&b.y1>y+.5&&b.y0<y+1.9)return false;for(const [a,e] of[[r,0],[-r,0],[0,r],[0,-r]]){if(Math.abs(floorAt(x+a,z+e)-y)>.6)return false;if(Q.deep(x+a,z+e)&&floorAt(x+a,z+e)<.02)return false}return true};
 const ways=[];for(const L of Q.LINES){const w={p:L.p,w:L.w*.72,L:[0]};for(let i=1;i<L.p.length;i++)w.L.push(w.L[i-1]+Math.hypot(L.p[i][0]-L.p[i-1][0],L.p[i][1]-L.p[i-1][1]));const n=Math.ceil(w.L.at(-1)),lo=[],hi=[];let last=0,cut=null;
  for(let i=0;i<=n;i++){const [x,z,nx,nz]=line(w,i),ok=o=>free(x+nx*o,z+nz*o,.32);let q=null;for(let k=0;k<=12&&q===null;k++)for(const s of[1,-1]){const o=last+s*k*.2;if(Math.abs(o)<=w.w+.6&&ok(o)){q=o;break}}if(q===null){lo.push(null);hi.push(null);if(i<3)continue;cut=i;break}let a=q,b=q;while(a-.25>=-w.w&&ok(a-.25))a-=.25;while(b+.25<=w.w&&ok(b+.25))b+=.25;last=(a+b)*.25;lo.push(a);hi.push(b);if((i&15)===0)yield}
  w.end=(cut?cut-1.5:n);w.s0=lo.findIndex(v=>v!==null);if(w.end-w.s0<9)continue;const N=lo.length,sm=(a,f)=>{const m=a.map((_,i)=>{let v=null;for(let k=-2;k<=2;k++){const q=a[clamp(i+k,0,N-1)];if(q!=null)v=v==null?q:f(v,q)}return v??0});return m.map((_,i)=>{let s=0;for(let k=-1;k<=1;k++)s+=m[clamp(i+k,0,N-1)];return s/3})};w.lo=sm(lo,Math.max);w.hi=sm(hi,Math.min);ways.push(w)}
 // most walk two by two, side by side
 for(const w of ways){const l=w.end-w.s0,n=Math.max(l>22?1:0,Math.round(l/42));for(let i=0;i<n;i++){const s=w.s0+(i+R.r(.1,.9))/n*l,d=R.c(.5)?1:-1,sp=R.r(.62,.95),two=R.c(.6)&&w.w>1.4;folk.push({way:w,s,d,u:two?.28:R(),sp,f:two?0:null});if(two)folk.push({way:w,s:s+.1,d,u:.78,sp,f:1})}}yield;
 const put=(x,z,yaw,o={})=>{folk.push({x,z,yaw,still:1,...o})};
 for(const j of jobs){if(j.kind==='boat'){const r=[Math.cos(j.yaw),Math.sin(j.yaw)];put(j.x-r[0]*.42,j.z-r[1]*.42,j.yaw+.9,{f:0,talk:1,like:1});put(j.x+r[0]*.50,j.z+r[1]*.50,j.yaw-1.0,{f:1,talk:1})}else put(j.x,j.z,j.yaw,j.kind==='work'?{work:1,fix:1}:{fix:1})}
 for(const s of seats)put(s[0],s[2],s[3],{ry:s[1]-.46,sit:1,fix:1,f:0});yield;
 // pairs and threes in the court, in the square, before the hall and out on the moor
 const at_=[[-9,126],[13,120],[-17,104],[8,98],[21,111],[-4,139],[3,109],[-24,120],[100,-24],[124,-2],[103,4],[122,-28],[2,-171],[16,-166],[-30,40],[-46,-8],[-24,10],[-86,-14],[60,-16],[30,-96],[-60,100],[84,34],[150,-60],[8,-137]];for(const [x,z] of at_){let X=x,Z=z,ok=free(X,Z,1);for(let k=0;k<14&&!ok;k++){X=x+R.r(-3,3);Z=z+R.r(-3,3);ok=free(X,Z,1)}if(!ok)continue;const n=R.p([1,2,2,2,3]),u=R()*6;if(n===1){put(X,Z,u);continue}for(let j=0;j<n;j++){const b=u+j*2*PI/n+R.r(-.2,.2);put(X+Math.sin(b)*.62,Z-Math.cos(b)*.62,b+PI,{talk:1})}}
 for(const [i,p] of folk.entries()){const f=p.f??(R.c(.5)?1:0);Object.assign(p,{i,yaw:p.yaw||0,y0:p.yaw||0,ph:R()*6,a:0,h:f?R.r(.95,1.03):R.r(1.01,1.10),off:0,fade:0,t:0,look:R(),pose:0});p.wear=shade(f);if(p.like)while(p.wear.far!=='fa_robe')p.wear=shade(0);p.wear.v[19]=0;if(p.wear.old)p.sp*=.85}
 crowd=new Crowd(folk.map(p=>({look:p.wear})),NC,true);add(crowd.group);yield}
/** centre of a way at a distance along it, and the direction to its side */
function line(W,s){const L=W.L;s=clamp(s,0,L.at(-1));let a=0,b=L.length-1;while(b-a>1){const m=a+b>>1;L[m]<=s?a=m:b=m}const p=W.p[a],q=W.p[b],l=L[b]-L[a]||1,t=(s-L[a])/l;return[lerp(p[0],q[0],t),lerp(p[1],q[1],t),-(q[1]-p[1])/l,(q[0]-p[0])/l]}
const P=[0,0];function at(p){const W=p.way,s=clamp(p.s,W.s0,W.end),n=W.lo.length-1,i=Math.min(n,Math.floor(s)),j=Math.min(n,i+1),f=s-i,a=lerp(W.lo[i],W.lo[j],f),b=lerp(W.hi[i],W.hi[j],f),o=b>a?lerp(a,b,p.u):(a+b)/2,[x,z,nx,nz]=line(W,s);P[0]=x+nx*o;P[1]=z+nz*o;return P}
/** a loud noise or a blow: those close by scatter, and come back */
export function scare(x,z,Rr=22,hard=0,y=null){for(const p of folk){if(p.x==null||y!=null&&Math.abs((p.y??0)-y)>9)continue;const d=Math.hypot(p.x-x,p.z-z);if(d>Math.max(hard,Rr*.55))continue;p.off=Math.max(p.off,R.r(4,8))}}
const M=new T.Matrix4(),E=new T.Euler(),Qt=new T.Quaternion(),V=new T.Vector3(),SC=new T.Vector3();
export function step(dt,time,cam,hx,hz){if(!crowd)return;crowd.begin(cam);crowd.ox=OX;const ex=cam.position.x-OX,ey=cam.position.y,ez=cam.position.z;
 for(const p of folk){let v=0;p.off=Math.max(0,p.off-dt);p.t=Math.max(0,p.t-dt);const dx=hx-(p.x??1e4),dz=hz-(p.z??1e4),d=Math.hypot(dx,dz),up=pl.y-(p.y??0),near=d<14&&Math.abs(up)<5,turn=(a,k)=>{a-=p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*k)};
  if(p.way){v=p.sp;if(p.t>0){v=0;turn(Math.atan2(dx,-dz),2.5)}p.pose=0;if(v){p.s+=p.d*v*dt;if(p.s<p.way.s0||p.s>p.way.end){p.s=clamp(p.s,p.way.s0,p.way.end);p.d=-p.d}const X=p.x,Z=p.z,a=at(p);p.x=a[0];p.z=a[1];if(X!=null)turn(Math.atan2(p.x-X,-(p.z-Z)),4)}
   /* somebody who still breathes: a few stop and look after him */if(!p.t&&near&&d<8&&p.look<.35&&!p.seen){p.seen=1;p.t=R.r(3,6)}if(d>60)p.seen=0}
  else if(p.sit)p.pose=7;
  else if(p.work){const q=(time*.04+p.look*9)%1;p.pose=q<.6?25:q<.8?0:15;turn(p.y0,2)}
  else{p.pose=p.talk?(p.look<.25?11:10):loiter(p,dt);if(near&&d<4&&!p.fix)turn(Math.atan2(dx,-dz),2);else turn(p.y0,2)}
  if(p.x==null)continue;const thr=d<1&&Math.abs(up)<1.8;/* walked through, or run through */if(thr&&pl.speed>9)p.off=Math.max(p.off,4);
  p.fade+=clamp((p.off>0?1:thr?.55:0)-p.fade,-dt*.7,dt*3.2);p.wear.v[19]=p.fade;if(p.fade>.985)continue;
  const g=p.ry??where(p.x,p.z);p.y=p.y==null||Math.abs(p.y-g)>1.5?g:lerp(p.y,g,Math.min(1,dt*8));const rate=3.6+v*1.8;p.ph+=dt*(v?rate:0);p.a=lerp(p.a,v?.40+v*.30:0,Math.min(1,dt*5));
  const D=Math.hypot(p.x-ex,p.y+1-ey,p.z-ez);if(D>240)continue;M.compose(V.set(p.x,p.y+(p.sit?0:.03+.02*Math.sin(time*.8+p.i)),p.z),Qt.setFromEuler(E.set(0,-p.yaw,0)),SC.setScalar(p.h));p.near=crowd.put(p.wear,M,p.ph,p.a,ease(p,p.pose,dt,v,rate,glance(p,dx,dz,d,14)),D<REACH+(p.near?1.5:0),p)}
 crowd.end()}
