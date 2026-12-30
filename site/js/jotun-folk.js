// The giants of Jotunheim: warriors with axe and shield on the drawbridge, guards, smiths, porters, those who keep the stalls and those who just live here.
// Four and a half metres tall, skin like slate, beards in braids. What they wear is sculpted by herobake/sculpt_jotun.py and drawn by wardrobe.js.
import * as T from 'three';
import {RNG,C,clamp,lerp} from './util.js';
import {Crowd,v28,adopt,load as loadPeople,ease,loiter,glance} from './wardrobe.js';
import {pl} from './player.js';
import {pose} from './realmwar.js';
import * as Q from './jotun-land.js';
import {un} from './powerhero.js';
import * as Frost from './jotun-frost.js';
const PI=Math.PI,R=RNG(4511),{AX,EX,TY,TW,GS,NS,Z0,SEG,RUN,SW,STS,GATE,PLAZA,HALL,THRONE,PROM}=Q,mz=s=>Z0-SEG*(s+.5),OX=6400;
export async function fetch(){await Promise.all([loadPeople(),Frost.load()]);await adopt((await import('./jotun-data.js')).default);const f=(await import('./jotun-face-data.js')).default,[p,i,a]=await Promise.all([un(f.p,Int16Array),un(f.i,Uint16Array),un(f.a,Uint8Array)]);face={p,i,a}}
export let face=null;
// ---- who wears what ----
const SKIN=['#75899a','#677d90','#84949f','#5c7284','#7b8c95'].map(C),HAIR=['#e6e6e2','#d6d8d8','#c2c6c8','#9aa0a4','#efeee6','#7d8286'].map(C),RED=['#7a211d','#641c1b','#8a2a22','#5a2320'].map(C),WOOL=['#6e2420','#4a4038','#39434e','#5a4a36','#443a40','#6b2a22'].map(C),HOSE=['#2a2522','#26282c','#352c24'].map(C);
/** one giant. job: warrior, shield, guard, smith, keg, chest, work, man */
export function giant(R,job){const o={f:false,age:R.r(.5,1),bw:R.r(1.22,1.36),belly:R.c(.25)?R.r(.2,.6):0,face:.2,pat:0,print:0,cloth:1,skin:R.p(SKIN),hair:R.p(HAIR),top:R.p(RED),acc:R.p(RED),leg:R.p(HOSE)},near=['j_head','j_arms','m_jeans','j_boots'];let far='fj_man',cloak=false;
 if(['work','smith','keg','chest'].includes(job)){o.top=R.p(WOOL);near.push('j_work');far=job==='work'?'fj_work':'fj_'+job;if(job==='smith')near.push('j_apron','j_hammer');else if(job==='work')near.push('j_apron');else near.push('j_mantle',job==='keg'?'j_keg':'j_chest')}
 else{near.push('j_mail','j_mantle');far=job==='man'?'fj_man':'fj_'+job;if(job==='warrior'||job==='shield')near.push('j_axe');if(job==='shield')near.push('j_shield');if(job==='guard')near.push('j_spear');if(R.c(job==='man'?.25:.6)){cloak=true;near.push('j_cape')}}
 const h=R();near.push(job==='shield'||job==='keg'||far==='fj_work'||h<.35?'j_swept':h<.92||job!=='man'?'j_locks':'h_mane');near.push('j_beard'+(job==='warrior'||job==='guard'?R.p([0,0,2]):job==='shield'?1:R.p([0,1,2,2])));
 return{far,near,cloak,old:o.age>.85,f:false,v:v28(R(),o)}}
// ---- where they walk ----
/** along the edge of a terrace, from strip a to strip b */
const edge=(A,a,b,d)=>{const p=[];for(let s=a;s<=b;s++)p.push([A[s]+d,mz(s)]);return p};
const zg=mz(GS),WAYS=[
 ...[0,1,2,3,4].map(i=>({p:edge(AX[i],0,NS-1,i<4?-5.2:-7),w:3.6,n:[13,12,11,9,12][i],y:TY[i],k:'mix'})),
 {p:[[EX[0][GS]+16,zg],[AX[4][GS]-14,zg]],w:4,n:12,k:'mix',stair:1},
 {p:edge(EX[0],0,NS-1,7),w:5,n:15,y:12,k:'mix'},{p:edge(EX[1],2,NS-1,7),w:4,n:8,y:26,k:'mix'},
 {p:[[EX[0][4]+9,mz(4)],[AX[0][4]-6,mz(4)]],w:2.6,n:4,k:'mix',stair:1},{p:[[EX[0][16]+9,mz(16)],[AX[0][16]-6,mz(16)]],w:2.6,n:3,k:'mix',stair:1},
 {p:[[GATE.x,-290],[GATE.x,-430],[GATE.x,-492]],w:5.4,n:15,y:12,k:'war',stair:1},{p:[[34,-316],[96,-316]],w:12,n:5,y:12,k:'war'},
 {p:[[THRONE.x1+22,-110],[THRONE.x0+22,-110]],w:4.5,n:4,y:61,k:'war'},
 {p:[[20,400],[21,392],[34,362],[52,336],[62,322],[70,296],[60,278],[46,272],[26,258],[8,232],[-6,208],[-18,192],[-32,186]],w:1.6,n:4,k:'mix',stair:1},{p:[[-74,184],[-30,186]],w:3,n:2,y:20,k:'mix'}];
const KIND={mix:['man','man','man','work','work','keg','chest','warrior','guard'],war:['shield','shield','warrior','shield','warrior','guard']};
export const folk=[];let crowd=null,where=()=>0;const NC=16,REACH=34;
export function* build(add,floorAt,rooms,solids,jobs){where=floorAt;
 // what stands in the way: boxes in a grid of 6 m
 const G=new Map(),K=(i,j)=>i*4096+j;for(const b of solids)for(let i=Math.floor((b.x0-OX)/6);i<=Math.floor((b.x1-OX)/6);i++)for(let j=Math.floor(b.z0/6);j<=Math.floor(b.z1/6);j++){const k=K(i,j);(G.get(k)||G.set(k,[]).get(k)).push(b)}yield;
 const free=(x,z,y,r)=>{for(let i=Math.floor((x-r)/6);i<=Math.floor((x+r)/6);i++)for(let j=Math.floor((z-r)/6);j<=Math.floor((z+r)/6);j++)for(const b of G.get(K(i,j))||[])if(x>b.x0-OX-r&&x<b.x1-OX+r&&z>b.z0-r&&z<b.z1+r&&b.y1>y+.7&&b.y0<y+4)return false;for(const [a,e] of[[r,0],[-r,0],[0,r],[0,-r]])if(Math.abs(floorAt(x+a,z+e)-y)>1.6)return false;return true};
 // each way learns how much room there is to its left and right, metre by metre
 for(const W of WAYS){W.L=[0];for(let i=1;i<W.p.length;i++)W.L.push(W.L[i-1]+Math.hypot(W.p[i][0]-W.p[i-1][0],W.p[i][1]-W.p[i-1][1]));const n=Math.ceil(W.L.at(-1)),lo=[],hi=[];let last=0;
  for(let i=0;i<=n;i++){const [x,z,nx,nz]=line(W,i);const ok=o=>{const X=x+nx*o,Z=z+nz*o;return free(X,Z,W.y??floorAt(X,Z),1.0)};let c=null;for(let k=0;k<=20&&c===null;k++)for(const s of[1,-1]){const o=last+s*k*.6;if(Math.abs(o)<=W.w+6&&ok(o)){c=o;break}}if(c===null){lo.push(null);hi.push(null);continue}let a=c,b=c;while(a-.5>=-W.w&&ok(a-.5))a-=.5;while(b+.5<=W.w&&ok(b+.5))b+=.5;last=(a+b)/2*.5;lo.push(a);hi.push(b);if((i&15)===0)yield}
  const N=lo.length,sm=(a,f)=>{const m=a.map((_,i)=>{let v=null;for(let k=-2;k<=2;k++){const q=a[clamp(i+k,0,N-1)];if(q!=null)v=v==null?q:f(v,q)}return v??0});return m.map((_,i)=>{let s=0;for(let k=-2;k<=2;k++)s+=m[clamp(i+k,0,N-1)];return s/5})};W.lo=sm(lo,Math.max);W.hi=sm(hi,Math.min);
  for(let i=0;i<W.n;i++)folk.push({way:W,s:(i+R.r(.1,.9))/W.n*W.L.at(-1),d:R.c(.5)?1:-1,u:R(),sp:R.r(1.7,2.5),job:R.p(KIND[W.k])});yield}
 // two or three who stand and talk, wherever there is room for them
 const spots=[];for(const W of WAYS.slice(0,9))for(let k=0;k<(W.stair?0:3);k++){const s=R.r(.05,.95)*W.L.at(-1),[x,z,nx,nz]=line(W,s),o=R.r(-1,1)*W.w,X=x+nx*o,Z=z+nz*o,y=W.y??floorAt(X,Z);if(free(X,Z,y,2.4)&&!spots.some(q=>Math.hypot(q[0]-X,q[1]-Z)<9)){spots.push([X,Z]);const n=R.i(2,3),u=R()*6;for(let j=0;j<n;j++){const b=u+j*2*PI/n+R.r(-.25,.25),r=n>2?1.75:1.45;folk.push({x:X+Math.sin(b)*r,z:Z-Math.cos(b)*r,yaw:b+PI,still:1,talk:1,job:R.p(KIND.mix.slice(0,5))})}}}yield;
 // those with a place of their own
 for(const j of jobs){if(j.kind==='stall'){folk.push({x:j.p[0],z:j.p[2],yaw:j.yaw,still:1,talk:1,job:'work',fix:1});if(R.c(.6))folk.push({x:j.c[0]+R.r(-.6,.6),z:j.c[2]+R.r(-.6,.6),yaw:j.yaw+PI,still:1,talk:1,job:R.p(['man','man','keg','warrior'])})}
  else if(j.kind==='smith')folk.push({x:j.p[0],z:j.p[2],yaw:j.yaw,still:1,smith:1,job:'smith',fix:1});else folk.push({x:j.p[0],z:j.p[2],ry:j.y,yaw:j.yaw,still:1,job:j.job,sit:j.sit,h:j.h,post:j.post,fix:1,king:j.king})}
 const post=(x,z,yaw,job='guard')=>folk.push({x,z,yaw,still:1,post:1,job,fix:1});
 for(const s of[-1,1]){post(GATE.x+s*7.2,GATE.z+7,PI);post(GATE.x+s*7.4,PLAZA.z0+3,PI,'warrior');post(GATE.x+s*6.5,HALL.z1-3,PI);post(GATE.x+s*9,-497,PI);post(THRONE.x1+5,-110+s*9.5,PI/2);post(THRONE.x0+13,-110+s*8.6,PI/2,'warrior');post(AX[3][GS]-2.6,zg+s*8.6,PI/2);post(AX[1][GS]-2.6,zg+s*8.6,PI/2)}
 const W=RNG(77);for(const [i,p] of folk.entries()){Object.assign(p,{i,yaw:p.yaw||0,y0:p.yaw||0,ph:R()*6,a:0,h:p.h||(p.post?R.r(2.66,2.82):R.r(2.42,2.78)),fear:0,fall:0,t:0,look:R(),pose:0});p.wear=giant(W,p.king?'shield':p.job);if(p.king){p.wear.near=p.wear.near.filter(k=>k!=='j_shield'&&k!=='j_axe').concat('j_cape');p.wear.cloak=true;p.wear.far='fj_man'}if(p.wear.old)p.sp*=.85}
 crowd=new Crowd(folk.map(p=>({look:p.wear})),NC);add(crowd.group);yield;Frost.build(add)}
/** centre of a way at a distance along it, and the direction to its side */
function line(W,s){const L=W.L;s=clamp(s,0,L.at(-1));let i=1;while(i<L.length-1&&s>L[i])i++;const a=W.p[i-1],b=W.p[i],l=L[i]-L[i-1],t=(s-L[i-1])/l;return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),-(b[1]-a[1])/l,(b[0]-a[0])/l]}
const P=[0,0];function at(p){const W=p.way,s=clamp(p.s,0,W.L.at(-1)),i=Math.min(W.lo.length-1,Math.floor(s)),j=Math.min(W.lo.length-1,i+1),f=s-i,a=lerp(W.lo[i],W.lo[j],f),b=lerp(W.hi[i],W.hi[j],f),u=clamp(p.u+Math.sin(p.s*.07+p.i)*.10,0,1),o=b>a?lerp(a,b,u):(a+b)/2,[x,z,nx,nz]=line(W,s);P[0]=x+nx*o;P[1]=z+nz*o;return P}
/** giants do not run from much: only a hard blow close by knocks them over, the rest turn and stare */
export function scare(x,z,Rr=22,hard=0,y=null){for(const p of folk){if(y!=null&&Math.abs((p.y??0)-y)>11)continue;const d=Math.hypot(p.x-x,p.z-z);if(d>Rr||p.sit)continue;p.t=R.r(3,5);p.at=[x,z];if(d<hard*.8&&!p.fall)p.fall=2.8;if(p.job==='work'||p.job==='man'){if(d<Rr*.6)p.fear=R.r(3,6)}}}
const M=new T.Matrix4(),E=new T.Euler(),Qt=new T.Quaternion(),V=new T.Vector3(),SC=new T.Vector3(),HOLD={warrior:13,shield:13,guard:13,keg:24,chest:25,smith:23};
/** one of them who fights: realmwar.js says where he is and what he does */
function fighter(p,dt,ex,ey,ez){const f=pose(p,OX),v=f.sv||0,w=v/p.h,rate=(4.4+w*2.2)*.84;p.ph+=dt*(v?rate:0);p.a=lerp(p.a,v?(w>1.7?1.5:.5+w*.36):0,Math.min(1,dt*7));p.fall=0;if(!(f.sc>.02))return;const D=Math.hypot(p.x-ex,p.y+2-ey,p.z-ez);M.compose(V.set(p.x,p.y,p.z),Qt.setFromEuler(E.set(0,-p.yaw,0)),SC.setScalar(p.h*f.sc));const po=ease(p,f.po??29,dt,v,rate,0);if(D<420)p.near=crowd.put(p.wear,M,p.ph,p.a,po,D<REACH+(p.near?3:0),p)}
export function step(dt,time,cam,hx,hz){if(!crowd)return;Frost.step(dt,time,cam,hx,hz,where);crowd.begin(cam);crowd.ox=OX;const ex=cam.position.x-OX,ey=cam.position.y,ez=cam.position.z;
 for(const p of folk){if(p.out)continue;if(p.foe){fighter(p,dt,ex,ey,ez);continue}let v=0;p.fear=Math.max(0,p.fear-dt);p.t=Math.max(0,p.t-dt);const dx=hx-(p.x??1e4),dz=hz-(p.z??1e4),d=Math.hypot(dx,dz),up=pl.y-(p.y??0),near=d<14&&Math.abs(up)<7,turn=(a,k)=>{a-=p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*k)};
  if(p.fall>0)p.fall-=dt;
  else if(p.wary>0&&!p.sit){/* there is a fight, and it is somebody else's turn */p.wary-=dt;p.pose=p.look<.3&&Math.sin(time*.7+p.i)>.55?36:29;turn(Math.atan2(dx,-dz),4)}
  else if(p.way){v=p.sp*(p.fear?2.4:1);if(p.t>0&&!p.fear){v=0;turn(p.at?Math.atan2(p.at[0]-p.x,-(p.at[1]-p.z)):Math.atan2(dx,-dz),4)}else p.at=null;p.pose=0;
   if(v){p.s+=p.d*v*dt;const L=p.way.L.at(-1);if(p.s<0||p.s>L){p.s=clamp(p.s,0,L);p.d=-p.d}const X0=p.x,Z0_=p.z,a=at(p);p.x=a[0];p.z=a[1];if(X0!=null)turn(Math.atan2(p.x-X0,-(p.z-Z0_)),4.5)}
   /* somebody that small is worth a look */if(!p.fear&&!p.t&&near&&d<9&&p.look<.3&&!p.seen){p.seen=1;p.t=R.r(2.5,5)}if(d>80)p.seen=0}
  else if(p.smith){p.pose=23;turn(p.y0,3)}
  else if(p.sit)p.pose=7;
  else{p.pose=p.post?0:p.talk?(p.look<.25?11:10):loiter(p,dt);if(p.t>0&&p.at)turn(Math.atan2(p.at[0]-p.x,-(p.at[1]-p.z)),3);else if(near&&d<8&&!p.fix)turn(Math.atan2(dx,-dz),3);else turn(p.y0,2.5)}
  /* they step aside for whoever comes, and keep out of each other's way by themselves */
  if(p.way&&near&&d<2.2&&v)p.u=clamp(p.u+(p.u<.5?-1:1)*dt*.5,0,1);
  if(pl.speed>30&&d<1.8&&Math.abs(up)<4&&!p.fall&&!p.sit)p.fall=2.8;
  const g=p.ry??where(p.x,p.z);p.y=p.y==null||Math.abs(p.y-g)>3?g:lerp(p.y,g,Math.min(1,dt*9));
  const w=v/p.h,rate=(4.4+w*2.2)*.80;p.ph+=dt*(v?rate:0);p.a=lerp(p.a,v?(w>1.7?1.5:.5+w*.36):0,Math.min(1,dt*6));const hold=HOLD[p.job];let po=hold&&!p.king&&p.pose<29&&(p.pose===0||hold>13||p.pose===10||p.pose===11)?hold:p.pose;if(p.fall>0)po=5+clamp(Math.min((2.8-p.fall)*4,p.fall*1.5),0,1);
  M.compose(V.set(p.x,p.y,p.z),Qt.setFromEuler(E.set(0,-p.yaw,0)),SC.setScalar(p.h));const D=Math.hypot(p.x-ex,p.y+2-ey,p.z-ez);po=ease(p,po,dt,v,rate,p.fall>0||p.smith||p.look>.85?0:glance(p,dx,dz,d,p.post||p.king?40:18));
  if(D<420)p.near=crowd.put(p.wear,M,p.ph,p.a,po,D<REACH+(p.near?3:0),p)}
 crowd.end()}
