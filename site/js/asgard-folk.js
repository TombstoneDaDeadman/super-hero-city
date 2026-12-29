// The people of Asgard: townsfolk in robes on the avenue, the terraces and the bridges, and guards in gold at their posts.
// They are the city's crowd with other clothes: one instanced body, bent in the vertex shader.
import * as T from 'three';
import {C,RNG,clamp,lerp} from './util.js';
import {bodyGeo,mat,depth,JOINT} from './people.js';
import {pl} from './player.js';
const PI=Math.PI,R=RNG(909),w1=[1,1,1];
// more regions: 10 gold armour 11 cape 12 spear shaft 13 light 14 long skirt of a robe 15 beard. iF: long hair, robe, guard, chance
const J=JOINT.replace('if(r==8&&iF.z<.5)hide=0.;','if(r==8||r>=10&&r<=13&&iF.z<.5||(r==14||r==16)&&(iF.y<.5||iF.z>.5)||r==15&&(iF.x>.5||iF.w>.6))hide=0.;')
 .replace('if(po>8.5&&arm)','if(iF.z>.5&&arm&&s>0.&&po<4.4){ua=.40;fa=1.0;az=.05;}if(po>8.5&&arm)')
 .replace('if(leg){if(j==2','if(r==14){float k=smoothstep(1.,.08,p.y);p.z+=k*(.10*w*A+.04*min(A,1.));p.xz*=1.+.16*k*abs(w)*min(A,1.);}if(r==11){float k=smoothstep(1.45,.2,p.y);p.z+=k*(.05*sin(uTime*1.7+iF.w*30.+p.x*6.)+.22*min(A,1.6));}if(leg){if(iF.y>.5&&iF.z<.5&&po<4.5)th*=.6;if(j==2')
 .replace(':(iF.w>.45?iT:iS);',':r==9?(iF.w>.3||iF.z>.5?iT:iS):r==10?vec3(.80,.52,.17):r==11?iL:r==12?vec3(.42,.27,.10):r==13?vec3(.12,.85,.95):r==14?iT*.9:r==16?vec3(.55,.36,.14):iH;');
const dress=(B,far)=>{const s=far?7:16,b=(x,y,z,a,h,d,j=0,r=10)=>B.ball(x,y,z,a,h,d,w1,r,j,s,far?4:9);
 b(0,1.22,-.012,.205,.25,.135);b(0,1.0,-.005,.178,.13,.13);b(0,1.655,.004,.108,.125,.12,9);B.cyl(0,1.75,1.86,.01,.03,.008,far?4:7,w1,10,9,false);
 for(const k of[-1,1]){b(k*.2,1.38,0,.10,.085,.10);b(k*.088,.30,-.012,.062,.19,.066,k<0?2:4);b(k*.215,.97,0,.05,.11,.05,k<0?6:8);
  const T0=far?2:5;let q=null;for(let i=0;i<=T0;i++){const t=i/T0,p=[k*(.098+.075*Math.sin(t*2.2)),1.69+t*.24,.0+t*.05];if(q)B.beam(q,p,.034*(1-t*.6),w1,10,9);q=p}}
 // skirt of plates, cape, spear
 B.cyl(0,.60,.96,0,.215,.175,far?7:16,w1,10,0,false);const n=far?3:7;for(let i=0;i<n;i++)for(const f of[0,1]){const x0=-.23+.46*i/n,x1=-.23+.46*(i+1)/n,F=(x,y)=>[x*(y<1?1.18:1),y,.15+.05*Math.cos(x*9)+(y<1?.07:0)];for(let k=0;k<3;k++){const y0=.16+.42*k,y1=y0+.42,a=F(x0,y0),b2=F(x1,y0),c=F(x1,y1),d=F(x0,y1);f?B.quad(a,b2,c,d,w1,11,0):B.quad(b2,a,d,c,w1,11,0)}}
 const X=.235,Z=-.40;B.cyl(X,.03,2.25,Z,.016,.016,far?4:7,w1,12,0);for(const k of[-1,1])B.beam([X,2.2,Z],[X+k*.07,2.36,Z],.03,w1,10,0);B.cyl(X,2.25,2.42,Z,.03,.055,4,w1,13,0,false);B.cyl(X,2.42,2.74,Z,.055,.002,4,w1,13,0,false);
 // robe and beard
 B.cyl(0,.09,.98,.0,.30,.165,far?8:18,w1,14,0,false);if(!far)for(const [y,r] of[[.10,.306],[.98,.172]])B.cyl(0,y,y+.035,0,r,r-.004,18,w1,16,0,false);b(0,1.49,-.085,.05,.09,.035,9,15)};
const LOOK={robe:['#2f6f78','#7a4a2e','#c9b48c','#274b63','#8a6a3a','#5f3030','#3d5a4a','#d8cdb4','#44506a','#9a5a34'].map(C),leg:['#3a2f26','#2a2d33','#5a4a36'].map(C),cape:['#1f5a68','#23385c','#6a1f1c'].map(C),hair:['#c79a55','#8a5a2c','#4a2f1b','#d9c08a','#a8542a','#8c8a88','#201712'].map(C),skin:['#f0c8a8','#d9a37c','#e6b592','#b97d55','#8d5a3b','#5f3b28'].map(C)};
/** where they walk: a line, how far to either side of it, how many, and in which states (0 before, 2 healing) */
const WAYS=[{p:[[0,-47],[0,-196]],w:6.6,n:84},{p:[[0,-198],[0,-286]],w:9.5,n:14},{p:[[-21.6,-54],[-21.6,-195]],w:1.5,n:17},{p:[[21.6,-109],[21.6,-195]],w:1.5,n:10},{p:[[-3.4,-44],[-3.4,64]],w:1.9,n:12},{p:[[3.4,-44],[3.4,64]],w:1.9,n:11,only:0},{p:[[0,66],[0,164]],w:6,n:13},{p:[[0,166],[0,320]],w:3.6,n:12},{p:[[0,-300],[0,-374]],w:2.6,n:7},{p:[[-88,-288],[88,-288]],w:2.4,n:13},{p:[[-20,-108],[-111,-108],[-150,-108],[-160,-108]],w:2.6,n:9},{p:[[-30,70],[-30,150]],w:4,n:4},{p:[[30,70],[30,150]],w:4,n:4}];
const POSTS=[[-7.6,166,PI],[7.6,166,PI],[-8.4,196,0,14],[8.4,196,0,14],[-6.2,54,PI],[6.2,54,PI],[-9.6,-50,0],[9.6,-50,0],[-14.6,-200,PI],[14.6,-200,PI],[-14.6,-248.6,PI],[14.6,-248.6,PI],[-7.5,-293.6,PI],[7.5,-293.6,PI],[-10,-380,PI],[10,-380,PI],[-11.5,-330,PI/2],[11.5,-330,-PI/2],[-11.5,-355,PI/2],[11.5,-355,-PI/2],[-114,-102,-PI/2],[-114,-114,-PI/2],[-166,-103,-PI/2],[-166,-115,-PI/2],[-5,303,PI],[5,303,PI],[-6,-432.8,PI,98],[6,-432.8,PI,98],[-88,-293,PI],[-18.8,-108.2,PI/2],[18.8,-115,-PI/2],[19.4,-86,-PI/2],[-17,186,PI,36],[17,186,PI,36],[-60,170,PI,36],[60,170,PI,36],[-120,142,PI,36],[120,142,PI,36]];
export const folk=[];let mesh,close,aA,cA,where=()=>0,state_=0;const NC=40,KEYS=[['iF',4],['iS',3],['iT',3],['iL',3],['iH',3]];
export function build(add,level){where=level;
 for(const [k,W] of WAYS.entries()){W.L=[0];for(let i=1;i<W.p.length;i++)W.L.push(W.L[i-1]+Math.hypot(W.p[i][0]-W.p[i-1][0],W.p[i][1]-W.p[i-1][1]));for(let i=0;i<W.n;i++)folk.push({way:W,s:R()*W.L.at(-1),d:R.c(.5)?1:-1,o:R.r(-1,1)*W.w,sp:R.r(.95,1.5),guard:R.c(k===0?.24:.14)})}
 // people who stand and talk, and those who mind the stalls
 for(let i=0;i<13;i++){const a=[[-5,-70],[4.5,-97],[-3,-120],[5,-155],[-5,-190],[-20,-112],[21,-140],[-7,-262],[40,-284],[-46,-283],[-12,96],[14,132],[31.5,-83]][i],n=R.i(2,3),u=R()*6;for(let k=0;k<n;k++){const b=u+k*6.283/n;folk.push({x:a[0]+Math.sin(b)*.62,z:a[1]-Math.cos(b)*.62,yaw:b+PI,still:1,talk:1,ry:i===12?2.02:null})}}
 for(const [x,z,yaw] of[[-11.2,-57.5,PI/2],[-11.2,-92,PI/2],[-11.2,-126,PI/2],[-11.2,-182,PI/2],[11.2,-146,-PI/2],[11.2,-163,-PI/2]])folk.push({x,z,yaw,still:1});
 for(const [x,z,yaw,y] of POSTS)folk.push({x,z,yaw,ry:y,still:1,guard:true,post:1});
 for(const [i,p] of folk.entries())Object.assign(p,{i,yaw:p.yaw||0,y0:p.yaw||0,ph:R()*6,a:0,h:p.guard?R.r(1.07,1.13):R.r(.96,1.1),fear:0,fall:0,t:0,look:R(),pose:0,run:0});
 const N=folk.length,far=bodyGeo(1,dress),near=bodyGeo(0,dress),att=(n,k,f)=>{const a=new Float32Array(N*k);folk.forEach((p,i)=>a.set(f(p),i*k));far.setAttribute(n,new T.InstancedBufferAttribute(a,k))};
 att('iA',4,()=>[0,0,0,0]);aA=far.attributes.iA;aA.setUsage(T.DynamicDrawUsage);att('iF',4,p=>[R.c(.5)?1:0,p.guard?0:R.c(.78)?1:0,p.guard?1:0,R()]);att('iS',3,()=>R.p(LOOK.skin));att('iT',3,p=>p.guard?C('#3a3f45'):R.p(LOOK.robe));att('iL',3,p=>p.guard?R.p(LOOK.cape):R.p(LOOK.leg));att('iH',3,()=>R.p(LOOK.hair));
 const m=mat(J,'pedAs','if(vReg>9.5&&vReg<10.5){gM=1.;gR=.30+.2*vn(vWP.xy*30.+vWP.z*21.);}else if(vReg>12.5&&vReg<13.5)gE+=c*2.6;else if(vReg>11.5&&vReg<12.5){gM=.8;gR=.4;}else if(vReg>13.5&&vReg<14.5){gR=.9;}');
 mesh=new T.InstancedMesh(far,m,N);mesh.customDepthMaterial=depth(J,'pedAs');for(const [n,k] of[['iA',4],...KEYS]){const q=new T.InstancedBufferAttribute(new Float32Array(NC*k),k);q.setUsage(T.DynamicDrawUsage);near.setAttribute(n,q)}cA=near.attributes.iA;close=new T.InstancedMesh(near,m,NC);close.customDepthMaterial=mesh.customDepthMaterial;for(const q of[mesh,close]){q.frustumCulled=false;q.userData.dyn=1;add(q,'alive')}close.count=0}
export function state(s){state_=s}
export function scare(x,z,Rr=22,hard=0,y=null){for(const p of folk){if(!p.on||y!=null&&Math.abs(p.y-y)>9)continue;const d=Math.hypot(p.x-x,p.z-z);if(d>Rr)continue;if(p.guard){p.t=4;p.at=[x,z];if(d<hard&&!p.fall)p.fall=2.6;continue}p.fear=R.r(5,10);p.pose=0;if(d<hard&&!p.fall)p.fall=2.6;if(p.way){const a=at(p,p.s+p.d);if((a[0]-p.x)*(x-p.x)+(a[1]-p.z)*(z-p.z)>0)p.d=-p.d}}}
const P=[0,0];function at(p,s){const W=p.way,L=W.L;s=clamp(s,0,L.at(-1));let i=1;while(i<L.length-1&&s>L[i])i++;const a=W.p[i-1],b=W.p[i],l=L[i]-L[i-1],t=(s-L[i-1])/l,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;P[0]=lerp(a[0],b[0],t)+nx*p.o;P[1]=lerp(a[1],b[1],t)+nz*p.o;return P}
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),SC=new T.Vector3();
export function step(dt,time,cam,hx,hz){if(!mesh?.visible)return;let nc=0;const ex=cam.position.x-3000,ey=cam.position.y,ez=cam.position.z;
 for(const p of folk){p.on=!(p.way?.only===0&&state_)&&!(state_===2&&!p.post&&p.look>.6);if(!p.on){M.makeScale(0,0,0);mesh.setMatrixAt(p.i,M);continue}
  let v=0;p.fear=Math.max(0,p.fear-dt);p.t=Math.max(0,p.t-dt);const dx=hx-(p.x||0),dz=hz-(p.z||0),d=Math.hypot(dx,dz),turn=(a,k)=>{a-=p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*k)};
  if(p.fall>0)p.fall-=dt;
  else if(p.way){v=p.sp*(p.fear?3:1);if(p.t>0&&!p.fear){v=0;turn(Math.atan2(dx,-dz),5)}else p.pose=p.fear&&p.look<.5?3:0;if(v){p.s+=p.d*v*dt;const L=p.way.L.at(-1);if(p.s<0||p.s>L){p.s=clamp(p.s,0,L);p.d=-p.d}const X=p.x,Z=p.z,a=at(p,p.s);/* side to side, so that nobody walks on rails */p.x=a[0]+Math.sin(p.s*.13+p.i)*.4;p.z=a[1]+Math.cos(p.s*.11+p.i*2)*.4;if(X!=null)turn(Math.atan2(p.x-X,-(p.z-Z)),7)}
   if(!p.fear&&!p.t&&d<11&&p.look<.12&&!p.seen){p.seen=1;p.t=R.r(2,5);p.pose=1}if(d>60)p.seen=0}
  else if(p.post)turn(p.t>0&&p.at?Math.atan2(p.at[0]-p.x,-(p.at[1]-p.z)):d<7?Math.atan2(dx,-dz):p.y0,4);
  else{p.pose=p.fear?3:p.talk&&Math.sin(time*.5+p.i*2.4)>.72?4:0;if(d<4.5&&!p.fear)turn(Math.atan2(dx,-dz),4);else turn(p.y0,3)}
  if(d<1.1&&Math.abs(pl.y-p.y)<2&&p.way){const k=(1.1-d)*Math.min(1,dt*9)/(d||1);p.o=clamp(p.o+(p.way.p[0][0]===p.way.p[1][0]?dx*k:-dz*k),-p.way.w,p.way.w);if(pl.speed>14&&!p.fall){p.fall=2.4;p.fear=6}}
  const g=p.ry??where(p.x,p.z);p.y=p.y==null||Math.abs(p.y-g)>1.5?g:lerp(p.y,g,Math.min(1,dt*12));
  p.ph+=dt*(v?3.4+v*1.55:0);p.a=lerp(p.a,v?(v>2.4?1.6:.5+v*.33):0,Math.min(1,dt*8));let po=p.pose;if(p.fall>0)po=5+clamp(Math.min((2.6-p.fall)*5,p.fall*1.6),0,1);
  M.compose(V.set(p.x,p.y,p.z),Q.setFromEuler(E.set(0,-p.yaw,0)),SC.setScalar(p.h));aA.setXYZW(p.i,p.ph,p.a,po,0);const D=Math.hypot(p.x-ex,p.y+1-ey,p.z-ez);
  if(D>260)M.makeScale(0,0,0);else if(nc<NC&&D<(p.near?30:27)){p.near=true;close.setMatrixAt(nc,M);cA.setXYZW(nc,p.ph,p.a,po,0);const a=mesh.geometry.attributes,b=close.geometry.attributes;for(const [n,k] of KEYS)for(let j=0;j<k;j++)b[n].array[nc*k+j]=a[n].array[p.i*k+j];nc++;M.makeScale(0,0,0)}else p.near=false;mesh.setMatrixAt(p.i,M)}
 close.count=nc;if(nc){close.instanceMatrix.needsUpdate=cA.needsUpdate=true;for(const [n] of KEYS)close.geometry.attributes[n].needsUpdate=true}mesh.instanceMatrix.needsUpdate=aA.needsUpdate=true}
