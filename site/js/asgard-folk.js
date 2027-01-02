// The people of Asgard: townsfolk in robes on the avenue, the terraces and the bridges, and guards in gold at their posts.
// Their looks are in wardrobe.js.
import * as T from 'three';
import {RNG,clamp,lerp} from './util.js';
export {loadAsgard} from './wardrobe.js';
import {Crowd,asgardian,ease,loiter,glance} from './wardrobe.js';
import {pl} from './player.js';
import {hero} from './heroes.js';
import {ASGARD_X as OX} from './realm.js';
const PI=Math.PI,R=RNG(909),W=RNG(3131);
/** where they walk: a line, how far to either side of it, how many, and in which states (0 before, 2 healing) */
const WAYS=[{p:[[0,-47],[0,-196]],w:6.6,n:84},{p:[[0,-198],[0,-286]],w:9.5,n:14},{p:[[-21.6,-54],[-21.6,-195]],w:1.5,n:17},{p:[[21.6,-109],[21.6,-195]],w:1.5,n:10},{p:[[-3.4,-44],[-3.4,64]],w:1.9,n:12},{p:[[3.4,-44],[3.4,64]],w:1.9,n:11,only:0},{p:[[0,66],[0,164]],w:6,n:13},{p:[[0,166],[0,320]],w:3.6,n:12},{p:[[0,-300],[0,-374]],w:2.6,n:7},{p:[[-88,-288],[88,-288]],w:2.4,n:13},{p:[[-20,-108],[-111,-108],[-150,-108],[-160,-108]],w:2.6,n:9},{p:[[-30,70],[-30,150]],w:4,n:4},{p:[[30,70],[30,150]],w:4,n:4}];
const POSTS=[[-7.6,166,PI],[7.6,166,PI],[-8.4,196,0,14],[8.4,196,0,14],[-6.2,54,PI],[6.2,54,PI],[-9.6,-50,0],[9.6,-50,0],[-14.6,-200,PI],[14.6,-200,PI],[-14.6,-248.6,PI],[14.6,-248.6,PI],[-7.5,-293.6,PI],[7.5,-293.6,PI],[-10,-380,PI],[10,-380,PI],[-11.5,-330,PI/2],[11.5,-330,-PI/2],[-11.5,-355,PI/2],[11.5,-355,-PI/2],[-114,-102,-PI/2],[-114,-114,-PI/2],[-166,-103,-PI/2],[-166,-115,-PI/2],[-5,303,PI],[5,303,PI],[-6,-432.8,PI,98],[6,-432.8,PI,98],[-88,-293,PI],[-18.8,-108.2,PI/2],[18.8,-115,-PI/2],[19.4,-86,-PI/2],[-17,186,PI,36],[17,186,PI,36],[-60,170,PI,36],[60,170,PI,36],[-120,142,PI,36],[120,142,PI,36]];
export const folk=[];const nearby=[];let crowd=null,where=()=>0,state_=0;const NC=24,REACH=15;
export function build(add,level){where=level;
 for(const [k,W] of WAYS.entries()){W.L=[0];for(let i=1;i<W.p.length;i++)W.L.push(W.L[i-1]+Math.hypot(W.p[i][0]-W.p[i-1][0],W.p[i][1]-W.p[i-1][1]));for(let i=0;i<W.n;i++)folk.push({way:W,s:R()*W.L.at(-1),d:R.c(.5)?1:-1,o:R.r(-1,1)*W.w,sp:R.r(.95,1.5),guard:R.c(k===0?.24:.14)})}
 // people who stand and talk, and those who mind the stalls
 for(let i=0;i<13;i++){const a=[[-5,-70],[4.5,-97],[-3,-120],[5,-155],[-5,-190],[-20,-112],[21,-140],[-7,-262],[40,-284],[-46,-283],[-12,96],[14,132],[31.5,-83]][i],n=R.i(2,3),u=R()*6;for(let k=0;k<n;k++){const b=u+k*6.283/n;folk.push({x:a[0]+Math.sin(b)*.62,z:a[1]-Math.cos(b)*.62,yaw:b+PI,still:1,talk:1,ry:i===12?2.02:null})}}
 for(const [x,z,yaw] of[[-11.2,-57.5,PI/2],[-11.2,-92,PI/2],[-11.2,-126,PI/2],[-11.2,-182,PI/2],[11.2,-146,-PI/2],[11.2,-163,-PI/2]])folk.push({x,z,yaw,still:1});
 for(const [x,z,yaw,y] of POSTS)folk.push({x,z,yaw,ry:y,still:1,guard:true,post:1});
 for(const [i,p] of folk.entries())Object.assign(p,{i,yaw:p.yaw||0,y0:p.yaw||0,ph:R()*6,a:0,h:p.guard?R.r(1.07,1.13):R.r(.96,1.1),fear:0,fall:0,t:0,look:R(),pose:0,run:0});
 for(const p of folk){p.wear=asgardian(W,p.guard);if(p.wear.old)p.sp*=.8}
 crowd=new Crowd(folk.map(p=>({look:p.wear})),NC);add(crowd.group,'alive')}
export function state(s){state_=s}
export function scare(x,z,Rr=22,hard=0,y=null){for(const p of folk){if(!p.on||y!=null&&Math.abs(p.y-y)>9)continue;const d=Math.hypot(p.x-x,p.z-z);if(d>Rr)continue;if(p.guard){p.t=4;p.at=[x,z];if(d<hard&&!p.fall)p.fall=2.6;continue}p.fear=R.r(5,10);p.pose=0;if(d<hard&&!p.fall)p.fall=2.6;if(p.way){const a=at(p,p.s+p.d);if((a[0]-p.x)*(x-p.x)+(a[1]-p.z)*(z-p.z)>0)p.d=-p.d}}}
const P=[0,0];function at(p,s){const W=p.way,L=W.L;s=clamp(s,0,L.at(-1));let i=1;while(i<L.length-1&&s>L[i])i++;const a=W.p[i-1],b=W.p[i],l=L[i]-L[i-1],t=(s-L[i-1])/l,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;P[0]=lerp(a[0],b[0],t)+nx*p.o;P[1]=lerp(a[1],b[1],t)+nz*p.o;return P}
/** Before the fall Odin is their king. Whoever he comes near stops, turns to him and bows, with a hand on the heart; the guards at their posts go down on one knee, those on their rounds bow with the spear in hand.
 *  Nobody does it twice until he has been away. Returns the pose, or 0 */
const king=()=>state_===0&&hero==='odin';
function revere(p,d,dt,is){if(d>30||!is){p.rv=0;return 0}if(p.rv===-1||p.fear||p.fall>0)return 0;const up=pl.y-p.y;
 if(!p.rv){if(pl.gone||pl.speed>45||d>(p.post?13:7.5+p.look*4)||up<-4||up>14)return 0;p.rv=.01;p.rw=p.look*.55;p.rk=p.post?20:p.guard?22:p.i%5<3?19:21}
 p.rv+=dt;if(p.rv<p.rw)return 0;/* he stands up again when the king has gone by, or after a while */const long=p.post?12:4+p.look*2.5;if(p.rv>long||p.rv>2.4&&d>(p.post?15:12)||d>20){p.rv=-1;return 0}return p.rk}
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),SC=new T.Vector3();
export function step(dt,time,cam,hx,hz){if(!crowd||state_===1)return;nearby.length=0;crowd.begin(cam);crowd.ox=OX;const lord=king(),ex=cam.position.x-OX,ey=cam.position.y,ez=cam.position.z;
 for(const p of folk){p.on=!(p.way?.only===0&&state_)&&!(state_===2&&!p.post&&p.look>.6);if(!p.on){p.near=false;continue}
  let v=0;p.fear=Math.max(0,p.fear-dt);p.t=Math.max(0,p.t-dt);const dx=hx-(p.x||0),dz=hz-(p.z||0),d=Math.hypot(dx,dz),turn=(a,k)=>{a-=p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*k)};
  const rv=p.y==null?0:revere(p,d,dt,lord);
  if(p.fall>0)p.fall-=dt;
  else if(rv){p.pose=rv;p.t=0;turn(Math.atan2(dx,-dz),d<1.5?0:3.2)}
  else if(p.way){v=p.sp*(p.fear?3:1);if(p.t>0&&!p.fear){v=0;turn(Math.atan2(dx,-dz),5)}else p.pose=p.fear&&p.look<.5?3:0;if(v){p.s+=p.d*v*dt;const L=p.way.L.at(-1);if(p.s<0||p.s>L){p.s=clamp(p.s,0,L);p.d=-p.d}const X=p.x,Z=p.z,a=at(p,p.s);/* side to side, so that nobody walks on rails */p.x=a[0]+Math.sin(p.s*.13+p.i)*.4;p.z=a[1]+Math.cos(p.s*.11+p.i*2)*.4;if(X!=null)turn(Math.atan2(p.x-X,-(p.z-Z)),7)}
   if(!p.fear&&!p.t&&!(lord&&p.rv!==-1)&&d<11&&p.look<.12&&!p.seen){p.seen=1;p.t=R.r(2,5);p.pose=1}if(d>60)p.seen=0}
  else if(p.post){p.pose=0;turn(p.t>0&&p.at?Math.atan2(p.at[0]-p.x,-(p.at[1]-p.z)):d<7?Math.atan2(dx,-dz):p.y0,4)}
  else{p.pose=p.fear?3:p.talk?(p.look<.2?11:10):loiter(p,dt);if(d<4.5&&!p.fear)turn(Math.atan2(dx,-dz),4);else turn(p.y0,3)}
  if(d<1.1&&Math.abs(pl.y-p.y)<2&&p.way){const k=(1.1-d)*Math.min(1,dt*9)/(d||1);p.o=clamp(p.o+(p.way.p[0][0]===p.way.p[1][0]?dx*k:-dz*k),-p.way.w,p.way.w);if(pl.speed>14&&!p.fall&&!lord){p.fall=2.4;p.fear=6}}
  const g=p.ry??where(p.x,p.z);p.y=p.y==null||Math.abs(p.y-g)>1.5?g:lerp(p.y,g,Math.min(1,dt*12));
  const rate=4.4+v*2;p.ph+=dt*(v?rate:0);p.a=lerp(p.a,v?(v>2.4?1.6:.5+v*.33):0,Math.min(1,dt*8));let po=p.guard&&(p.pose===0||p.pose===3)?13:p.pose;if(p.fall>0)po=5+clamp(Math.min((2.6-p.fall)*5,p.fall*1.6),0,1);
  const D=Math.hypot(p.x-ex,p.y+1-ey,p.z-ez);
  po=ease(p,po,dt,v,rate,p.fall>0||p.fear||p.look>.8?0:glance(p,dx,dz,d,10));
  if(D>=260){p.near=false;continue}
  p.drawPose=po;
  p.rank=D-(p.near?1.5:0);
  if(p.rank<REACH)nearby.push(p);
  else drawCitizen(p,false)
 }
 // Reserve the limited full-detail instances for the nearest people in view.
 // The existing distance margin also prevents churn around the last slot.
 nearby.sort((a,b)=>a.rank-b.rank);
 for(const p of nearby)drawCitizen(p,true);
 crowd.end()}

function drawCitizen(p,close){
  M.compose(V.set(p.x,p.y,p.z),Q.setFromEuler(E.set(0,-p.yaw,0)),SC.setScalar(p.h));
  p.near=crowd.put(p.wear,M,p.ph,p.a,p.drawPose,close,p)
}
