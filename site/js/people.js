// The people of the city: they walk the pavements, wait for the lights to cross, look up at heroes and run from trouble.
// One instanced body; limbs are bent in the vertex shader, so hundreds cost a handful of draw calls.
import * as T from 'three';
import {Builder,C,RNG,clamp,lerp} from './util.js';
import * as P from './plan.js';
import {patch,U} from './shaders.js';
import {phase} from './props.js';
import {sub} from './transit.js';
import {world} from './build.js';
import {HALLS} from './harbor.js';
import {show} from './fireworks.js';
import * as K from './park.js';
const {G}=P,N=300,X0=P.ax(P.TRANSIT.sub.ave);
// regions (which colour): 0 skin 1 top 2 legs 3 shoes 4 hair 5 long hair 6 coat tail 7 dark 8 bag 9 short sleeve or skin
// joints: 0 body 1/2 left thigh/shin 3/4 right 5/6 left arm/forearm 7/8 right 9 head
/** extra(B,far) may add clothes and armour */
export function bodyGeo(far,extra){const B=new Builder(),c=[1,1,1],b=(x,y,z,a,h,d,reg,j,s=12,k=8)=>{if(far&&(h<.03||a<.02))return;B.ball(x,y,z,a,h,d,c,reg,j,far?Math.max(4,s>>1):s,far?Math.max(3,k*.45|0):k)},cy=(x,y0,y1,z,r0,r1,reg,j,s=10)=>B.cyl(x,y0,y1,z,r0,r1,far?5:s,c,reg,j,false);
 b(0,1.2,0,.185,.27,.115,1,0,14,9);b(0,1.02,0,.155,.16,.11,1,0,14,8);b(0,.94,0,.165,.12,.12,2,0,14,8);for(const s of[-1,1])b(s*.155,1.36,0,.075,.075,.075,1,0,8,6);cy(0,1.4,1.53,0,.06,.05,0,0);
 b(0,1.62,-.005,.082,.115,.098,0,9,14,10);b(0,1.655,.018,.092,.1,.102,4,9,14,8);b(0,1.53,.06,.085,.16,.06,5,9,12,8);b(0,1.6,-.103,.013,.02,.018,0,9,6,4);for(const s of[-1,1]){b(s*.032,1.632,-.09,.012,.009,.01,7,9,6,4);b(s*.086,1.62,0,.012,.028,.018,0,9,6,4)}B.box(-.024,1.57,-.099,.024,1.576,-.09,[.6,.35,.33],0,9,'');
 for(const [s,t,k,u,f] of[[-1,1,2,5,6],[1,3,4,7,8]]){cy(s*.088,.48,.93,0,.062,.088,2,t,11);b(s*.088,.48,0,.062,.062,.062,2,t,9,6);cy(s*.088,.09,.48,0,.046,.061,2,k,11);b(s*.088,.05,-.045,.046,.05,.125,3,k,10,6);
  cy(s*.215,1.1,1.37,0,.042,.056,1,u,9);b(s*.215,1.1,0,.043,.043,.043,1,u,8,5);cy(s*.215,.87,1.1,0,.033,.042,9,f,9);b(s*.215,.83,-.005,.032,.06,.036,0,f,8,6)}
 cy(0,.62,1,0,.2,.16,6,0,14);b(-.235,.86,.02,.07,.13,.12,8,0,8,6);B.beam([-.2,.97,.02],[.12,1.4,-.02],.028,c,8,0);extra?.(B,far);return B.geo()}
export const JOINT=`attribute vec2 aM;attribute vec4 iA,iF;attribute vec3 iS,iT,iL,iH;varying vec3 vCol;varying float vReg;
 mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
 void bend(inout vec3 p,inout vec3 n){int j=int(aM.y+.5),r=int(aM.x+.5);float w=sin(iA.x),q=cos(iA.x),A=iA.y,po=iA.z,run=smoothstep(1.,1.6,A);
  float hide=1.;if(r==5&&iF.x<.5)hide=0.;if(r==6&&iF.y<.5)hide=0.;if(r==8&&iF.z<.5)hide=0.;if(hide<.5){p=vec3(0.,1.1,0.);return;}
  float s=(j==1||j==2||j==5||j==6)?-1.:1.;bool leg=j>=1&&j<=4,arm=j>=5&&j<=8;
  float th=-s*w*.42*A,sh=-max(0.,-s*q)*(.45+.55*run)*min(A,1.4)-.03,ua=s*w*.36*A,fa=.12+run*1.25,az=s*.07;
  if(po>.5&&po<1.5&&s>0.){ua=2.5+.12*sin(uTime*3.+iF.w*9.);fa=.15;}              // pointing up
  else if(po>1.5&&po<2.5&&arm){ua=1.05;fa=1.35;az=-s*.22;}                          // filming with a phone
  else if(po>2.5&&po<3.5&&arm){ua=1.9;fa=1.5;az=-s*.25;}                            // arms over the head
  else if(po>8.5&&arm){ua=2.7+.22*sin(uTime*10.+iF.w*20.+s);fa=.3;az=s*.28;}                  // cheering
  else if(po>3.5&&po<4.5&&arm&&s>0.){ua=.55;fa=1.75;az=-.2;}                        // phone or coffee
  if(po>6.5&&po<8.5){bool gr=po>7.5;if(leg){th=gr?1.42+s*.1:1.5;sh=gr?-.75-s*.35:-1.45;}if(arm){ua=gr?(s>0.?.75:-.55):.62;fa=gr?(s>0.?.5:.05):.75;az=gr?s*.2:-s*.1;}}   // sitting: on a bench, on the grass
  if(leg){if(j==2||j==4){vec3 k=vec3(s*.088,.48,0.);p=rx(sh)*(p-k)+k;n=rx(sh)*n;}vec3 k=vec3(s*.088,.93,0.);p=rx(th)*(p-k)+k;n=rx(th)*n;}
  if(arm){if(j==6||j==8){vec3 k=vec3(s*.215,1.1,0.);p=rx(fa)*(p-k)+k;n=rx(fa)*n;}vec3 k=vec3(s*.2,1.36,0.);mat3 m=rz(az)*rx(ua);p=m*(p-k)+k;n=m*n;}
  if(r==6){float k=smoothstep(1.,.62,p.y);p.z+=k*(.05*w*A+.03);p.x*=1.+.12*k;}
  if(j==9&&(po>.5&&po<2.5)){vec3 k=vec3(0.,1.5,0.);p=rx(.38)*(p-k)+k;n=rx(.38)*n;}
  if(leg==false){vec3 k=vec3(0.,.95,0.);mat3 m=rx(-.05*A-.16*run-(po>2.5&&po<3.5?.35:0.));p=m*(p-k)+k;n=m*n;}
  if(po>4.5&&po<6.5){float a=clamp(po-5.,0.,1.);p=rx(-1.5*a)*p;p.y+=.14*a;n=rx(-1.5*a)*n;}                 // knocked over
  p.x*=iF.y>.5?1.04:1.;p.y+=abs(q)*.03*A;
  if(po>8.5)p.y+=abs(sin(uTime*7.+iF.w*20.))*.08;if(po>6.5&&po<8.5)p.y-=po>7.5?.78:.40;vCol=r==0?iS:r==1?iT:r==2?iL:r==3?vec3(.03):r==4||r==5?iH:r==6?iT*.92:r==7?vec3(.015):r==8?iH*.5+vec3(.05,.03,.02):(iF.w>.45?iT:iS);vReg=float(r);}`;
/** j: how the limbs bend; key, fc: another look for another people */
export function mat(j=JOINT,key='ped',more=''){const m=new T.MeshStandardMaterial();patch(m,key,{vd:j.replace('attribute vec2 aM;','uniform float uTime;attribute vec2 aM;'),fd:'varying vec3 vCol;varying float vReg;',fc:`vec3 c=vCol;float n=vn(vWP.xy*60.+vWP.z*40.);if(vReg>.5&&vReg<2.5)c*=.85+.3*n;c*=.9+.2*vn(vWP.xz*9.+vWP.y*7.);gR=vReg<.5||vReg>8.5?.55:.85;gE+=c*vec3(1.,.66,.36)*.05*uNight;${more}diffuseColor.rgb=c;`});
 const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 pj=position;bend(pj,objectNormal);').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=pj;')};return m}
export function depth(j=JOINT,key='ped'){const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.customProgramCacheKey=()=>key+'D';m.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;'+j).replace('#include <begin_vertex>','vec3 transformed=position;{vec3 nn=vec3(0.,1.,0.);bend(transformed,nn);}')};return m}
export let mesh=null;/* the few people close to the eye get the full body; the crowd behind them a lighter one */export let close=null;const NC=44,KEYS=[['iF',4],['iS',3],['iT',3],['iL',3],['iH',3]];let cA;export const folk=[];let aA;
const SKIN=['#f0c8a8','#d9a37c','#b97d55','#8d5a3b','#5f3b28','#3f281d','#e6b592'].map(C),TOP=['#23262b','#e8e4da','#7a2f2a','#2f4b6e','#4a5a3c','#8d8f92','#b98a3c','#5b3a5e','#1c3b3a','#a9c0cf','#c46a4a','#33302d'].map(C),LEG=['#1f2a3c','#2b2b2d','#4c4a44','#6d6555','#151617','#39506b'].map(C),HAIR=['#17110d','#2b1c12','#4a2f1b','#7a5230','#b08a50','#8c8a88','#5a2718'].map(C);
const rings=[];const R=RNG(6061);
/** the pavement around a block as a loop, d metres in from the kerb */
const lane=(c,k,d)=>{const p=c[k],m=(c[0][0]+c[1][0]+c[2][0]+c[3][0])/4,n=(c[0][1]+c[2][1])/2,o=(d-3)*1.1;return[p[0]+Math.sign(m-p[0])*o,p[1]+Math.sign(n-p[1])*o]};
const cornerAt=(b,k,d)=>b.c?lane(b.c,(k%4+4)%4,d):[[b[0]+d,b[1]+d],[b[2]-d,b[1]+d],[b[2]-d,b[3]-d],[b[0]+d,b[3]-d]][(k%4+4)%4];
const open=(b,k,dir)=>!b.bad||!b.bad[dir>0?(k%4+4)%4:((k-1)%4+4)%4];
export function people(){for(const b of P.blocks)if(!b.site)rings.push({pad:b.pad,/* sides cut by the diagonal avenue are left out */bad:b.polys&&[0,1,2,3].map(k=>{const a=cornerAt(b.pad,k,3),q=cornerAt(b.pad,k+1,3);for(let t=0;t<=1;t+=.05)if(Math.abs(P.diagDist(lerp(a[0],q[0],t),lerp(a[1],q[1],t)))<17)return true;return false}),c:b.c,r:b.r,w:({heights:.55,uptown:.9,oldtown:.9,lofts:1.1,midtown:1.7,financial:1.3,docks:.35})[b.d]||.8});rings.push({pad:[P.PARK.x0,P.PARK.z0,P.PARK.x1,P.PARK.z1],c:-9,r:-9,w:1.6,park:1});
 strolls();
 const g=bodyGeo(1),in_=(n,k,f)=>{const a=new Float32Array(N*k);for(let i=0;i<N;i++)a.set(f(i),i*k);const q=new T.InstancedBufferAttribute(a,k);g.setAttribute(n,q);return q};
 aA=in_('iA',4,()=>[0,0,0,0]);aA.setUsage(T.DynamicDrawUsage);in_('iF',4,()=>[R.c(.45)?1:0,R.c(.3)?1:0,R.c(.35)?1:0,R()]);in_('iS',3,()=>R.p(SKIN));in_('iT',3,()=>R.p(TOP));in_('iL',3,()=>R.p(LEG));in_('iH',3,()=>R.p(HAIR));
 mesh=new T.InstancedMesh(g,mat(),N);mesh.customDepthMaterial=depth();mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;world.add(mesh);
 const h=bodyGeo();for(const [n,k] of[['iA',4],...KEYS]){const q=new T.InstancedBufferAttribute(new Float32Array(NC*k),k);q.setUsage(T.DynamicDrawUsage);h.setAttribute(n,q)}cA=h.attributes.iA;close=new T.InstancedMesh(h,mesh.material,NC);close.customDepthMaterial=mesh.customDepthMaterial;close.castShadow=close.receiveShadow=true;close.frustumCulled=false;close.count=0;world.add(close);
 for(let i=0;i<N;i++)folk.push({i,on:false,x:0,y:0,z:0,yaw:0,ph:R()*6,h:R.r(.92,1.07),sp:R.r(1.15,1.65),d:R.r(2.25,3.75),pose:0,t:0,fear:0,fall:0,look:R(),off:0,under:false});return N}
/** walks on the waterfront: loops on the pier, in the market halls and along the promenade */
const PR=P.PIER.y;function strolls(){const add=(pad,w,n=1,o={})=>{while(n--)rings.push({pad,c:-9,r:-9,w,park:1,fest:1,...o})};
 add([-600,287.8,-517,316.2],9,5);add([-730.5,278.4,-601,325.6],9,7);add([-727,325.6,-603,372.6],9,5);add([-810,282.6,-764,321.4],9,2);add([-471.5,281,-435,323],9,3);K.plan();for(let i=0;i<6;i++)rings.push(K.ring);add([-518,225.4,-434.5,378.6],9,3);
 for(const h of HALLS)add([h.x0+6.7,h.z0+3,h.x1-6.7,h.z1-3],9,2);
 for(const s of[-1,1])for(let z=-930;z<930;z+=58){const e=s<0?P.westX:P.eastX,q=(o,a)=>[e(a)-s*o,a],c=[q(2.4,z),q(5.9,z),q(5.9,z+54),q(2.4,z+54)],X=c.map(p=>p[0]);rings.push({pad:Object.assign([Math.min(...X),z,Math.max(...X),z+54],{c}),c:-9,r:-9,w:s<0&&z>-60&&z<620?1.7:.7,park:1,fest:1})}}
const gy=(x,z)=>P.onPier(x,z)?PR:G(x,z)+.15;
let cand=[],cx0=1e9,cz0=1e9;const nearby=(x,z)=>{if(Math.hypot(x-cx0,z-cz0)>12){cx0=x;cz0=z;cand=rings.filter(b=>Math.hypot(clamp(x,b.pad[0],b.pad[2])-x,clamp(z,b.pad[1],b.pad[3])-z)<118)}return cand.length?cand:rings};
const byCell=(c,r)=>rings.find(b=>b.c===c&&b.r===r);
function place(p,x,z,min,max,yaw=0){for(let k=0;k<14;k++){const b=R.p(nearby(x,z)),cx=clamp(x,b.pad[0],b.pad[2]),cz=clamp(z,b.pad[1],b.pad[3]);if(Math.hypot(cx-x,cz-z)>max||R()*1.7>b.w)continue;p.sit=p.ip=0;p.gr=p.bench=null;
  if(b.roam){/* anywhere in the park within reach, every square metre as likely as the next */const a=R()*6.283,l=Math.sqrt(R())*max,X=x+Math.cos(a)*l,Z=z+Math.sin(a)*l,o=(X-x)*Math.sin(yaw)-(Z-z)*Math.cos(yaw)<-l*.3;if(l<(o?Math.min(min,16):min)||X<b.pad[0]||X>b.pad[2]||Z<b.pad[1]||Z>b.pad[3])continue;p.on=false;p.pose=0;if(!K.put(p,X,Z,folk))continue;p.on=true;p.ring=b;p.dir=1;p.under=false;p.cross=p.fear=p.fall=p.t=0;p.phone=R.c(.12);return true}
  p.ring=b;p.k=R.i(0,3);p.dir=R.c(.5)?1:-1;p.d=b.fest?R.r(1.6,4.4):R.r(2.25,3.75);if(b.fest){const u=cornerAt(b.pad,p.k,3),v=cornerAt(b.pad,p.k+p.dir,3),l=Math.hypot(u[0]-v[0],u[1]-v[1]);if(R()*Math.max(b.pad[2]-b.pad[0],b.pad[3]-b.pad[1])>l)continue}if(!open(b,p.k,p.dir))continue;const a=cornerAt(b.pad,p.k,p.d),q=cornerAt(b.pad,p.k+p.dir,p.d),t=R();p.x=lerp(a[0],q[0],t);p.z=lerp(a[1],q[1],t);const D=Math.hypot(p.x-x,p.z-z);const hid=(p.x-x)*Math.sin(yaw)-(p.z-z)*Math.cos(yaw)<-D*.3;/* out of sight behind the camera is close enough */if(D<(hid?Math.min(min,16):min)||D>max||D>70&&R()<.45)continue;p.on=true;p.under=false;p.to=q;p.cross=0;p.fear=p.fall=0;p.pose=0;p.t=0;p.off=0;p.idle=R.c(b.fest?.22:.07)?R.r(8,40):0;p.phone=R.c(.16);p.yaw=Math.atan2(q[0]-p.x,-(q[1]-p.z));return true}p.on=false;return false}
function platform(p,x,z){const s=sub.reduce((a,b)=>Math.abs(b.z-z)<Math.abs(a.z-z)?b:a),k=R.c(.5)?1:-1;p.on=true;p.under=true;p.x=X0+k*R.r(6.4,9.6);p.z=s.z+R.r(-38,38);p.y=s.y;p.yaw=(k>0?-Math.PI/2:Math.PI/2)+R.r(-.7,.7);p.pose=0;p.phone=R.c(.4);p.idle=1e9;p.fear=p.fall=0;p.ring=null;p.off=0;p.st=s;p.sit=p.ip=0;p.gr=p.bench=null}
let crowd=N;export const setCrowd=n=>crowd=Math.min(N,n);
/** frighten everyone within R of a spot; those very close are knocked over */
let others=null;/** people elsewhere (Asgard) who should hear of it too */export const alsoScare=f=>others=f;
export function scare(x,z,Rr=22,hard=0,y=null){others?.(x,z,Rr,hard,y);for(const p of folk){if(!p.on||y!=null&&Math.abs(p.y-y)>9)continue;const d=Math.hypot(p.x-x,p.z-z);if(d>Rr)continue;p.fear=R.r(5,10);p.pose=0;p.t=0;p.idle=p.under?1e9:0;if(d<hard&&!p.fall)p.fall=2.6;if(p.ring?.roam){K.next(p,[x,z]);continue}if(p.ring&&!p.cross&&d>.1){/* turn round if the way ahead leads towards the noise */const a=(p.to[0]-p.x)*(x-p.x)+(p.to[1]-p.z)*(z-p.z);if(a>0){p.k=(p.k+p.dir+4)%4;p.dir=-p.dir;p.to=cornerAt(p.ring.pad,p.k+p.dir,p.d)}}}}
/** someone in a scene: stands at a spot, faces a way and holds a pose until let go. pose 3 arms over the head, 9 cheering */
export function cast(x,z,yaw,pose=0){let best=null,b=-1;for(const p of folk){if(p.act||p.i>=Math.min(crowd,80))continue;const d=p.on?Math.hypot(p.x-lx,p.z-lz):1e3;if(d>b){b=d;best=p}}const p=best;if(!p)return null;Object.assign(p,{act:{pose},on:true,seen:true,under:false,x,z,y:gy(x,z),yaw,pose,fear:0,fall:0,t:0,idle:0,cross:0,wait:0,sit:0,ip:0,gr:null,bench:null,ring:null,off:0});return p}
/** back to ordinary life: walk on along the pavement, or where there is none, stay until the hero has gone */
export function letGo(p,m=5){if(!p?.act)return;let b=null;for(const r of rings){if(r.park)continue;const q=r.pad,d=Math.max(q[0]-p.x,p.x-q[2],q[1]-p.z,p.z-q[3],Math.min(p.x-q[0],q[2]-p.x,p.z-q[1],q[3]-p.z)-6);if(d<m&&open(r,0,1)&&open(r,1,1)&&open(r,2,1)&&open(r,3,1)){m=d;b=r}}
 if(!b){p.act.free=true;return}p.act=null;p.ring=b;p.dir=1;p.pose=0;p.fear=0;p.d=clamp(p.d||3,2.25,3.75);const k=[0,1,2,3].map(k=>[k,cornerAt(b.pad,k,p.d)]).sort((u,w)=>Math.hypot(u[1][0]-p.x,u[1][1]-p.z)-Math.hypot(w[1][0]-p.x,w[1][1]-p.z))[0];p.k=(k[0]+3)%4;p.to=k[1]}
/** everybody near who has seen it is glad */
export function cheer(x,z,r=26){for(const p of folk)if(p.on&&!p.act&&!p.under&&!p.sit&&!p.cross&&Math.hypot(p.x-x,p.z-z)<r&&p.look<.85){p.fear=p.fall=0;p.t=R.r(3,7);p.pose=9}}
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),SC=new T.Vector3();
let lx=0,lz=0;
export function stepPeople(dt,time,pl,eye,hero){if(!mesh)return;const under=pl.under,far=pl.y>150&&!under;const sig=phase(time),since=((time%40)+40)%40;let seen=0,nc=0;/* a jump across town brings a new street, already full of people */if(Math.hypot(pl.x-lx,pl.z-lz)>70)for(const p of folk)p.on=p.seen=false;lx=pl.x;lz=pl.z;
 for(const p of folk){if(p.act&&p.act.free&&Math.hypot(p.x-pl.x,p.z-pl.z)>60){p.act=null;p.on=false}if(p.act){p.on=!far&&!under&&Math.hypot(p.x-pl.x,p.z-pl.z)<220}else if(p.i>=crowd||far){p.on=false}else{const D=Math.hypot(p.x-pl.x,p.z-pl.z);if(!p.on||p.under!==under&&(under||D>30)||D>128){if(under)p.i<60?platform(p,pl.x,pl.z):p.on=false;else place(p,pl.x,pl.z,p.fresh?55:p.on===false&&!p.seen?5:55,118,pl.yaw||0);p.seen=true}}
  if(!p.on){p.air=null;M.makeScale(0,0,0);mesh.setMatrixAt(p.i,M);continue}seen++;
  let v=0;const dx=pl.x-p.x,dz=pl.z-p.z,d=Math.hypot(dx,dz);p.fear=Math.max(0,p.fear-dt);
  if(p.air)p.air.step(p,dt);/* carried by a tornado, see wind.js */
  else if(p.fall>0){p.fall-=dt}
  else if(p.act){p.fear=0;p.pose=p.act.pose;if(p.act.at){const a=Math.atan2(p.act.at.x-p.x,-(p.act.at.z-p.z))-p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*5)}}
  else if(p.under){v=0;if(p.fear)p.pose=3;else p.pose=p.phone?4:0;if(d<4&&!p.fear){const a=Math.atan2(dx,-dz);let q=a-p.yaw;p.yaw+=Math.atan2(Math.sin(q),Math.cos(q))*Math.min(1,dt*3)}}
  else{ // notice heroes
   if(show.on&&!p.fear&&p.t<=0&&!p.sit&&p.ring?.fest&&p.x<0&&p.look<.8){p.t=R.r(4,14);p.pose=p.look<.25?1:p.look<.5?2:6;p.gaze=[-930,302]}else if(!show.on)p.gaze=null;
   if(!p.fear&&p.t<=0&&hero.wow&&d<34&&p.look<.55&&!p.cross&&!p.sit){p.t=R.r(2.5,6);p.pose=R.c(.5)?1:2}
   if(p.t>0){p.t-=dt;const a=(p.gaze?Math.atan2(p.gaze[0]-p.x,-(p.gaze[1]-p.z)):Math.atan2(dx,-dz))-p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*5);if(p.t<=0){p.pose=0;p.look=R()}}
   else if(p.idle>0&&!p.fear){p.idle-=dt;p.pose=p.sit?6+p.sit:p.ip===0&&p.ring?.roam?0:4;if(p.bench&&K.benchGone(p.bench)){p.bench=null;p.idle=0}if(p.idle<=0&&p.ring?.roam)K.next(p)}
   else{v=p.fear?p.sp*3:p.sp;p.pose=p.fear&&p.look<.5?3:p.phone&&!p.fear?4:0;
    if(p.wait){v=0;const ok=p.wait===1?sig.str===2&&since<26:sig.ave===2&&since<6;if(ok||p.fear){p.wait=0;p.cross=1}}
    const ex=p.to[0]-p.x,ez=p.to[1]-p.z,L=Math.hypot(ex,ez);
    if(p.cross&&!p.fear&&(p.wayX?sig.str!==2:sig.ave!==2))v=p.sp*2;
    if(L<Math.max(.25,v*dt)){if(p.ring.roam)K.next(p);else if(p.cross){p.cross=0;p.ring=p.nx;p.k=p.nk;p.to=cornerAt(p.ring.pad,p.k+p.dir,p.d)}
      else{const k1=(p.k+p.dir+4)%4,a=cornerAt(p.ring.pad,p.k,p.d),b=cornerAt(p.ring.pad,k1,p.d),sx=Math.sign(b[0]-a[0]),sz=Math.sign(b[1]-a[1]),n=p.ring.park?null:byCell(p.ring.c+sx,p.ring.r+sz);
       if(n&&R()<.5&&(open(n,0,1)&&open(n,1,1)&&open(n,2,1)&&open(n,3,1))){ // straight on over the road
        const c=[0,1,2,3].map(k=>[k,cornerAt(n.pad,k,p.d)]).sort((u,w)=>Math.hypot(u[1][0]-b[0],u[1][1]-b[1])-Math.hypot(w[1][0]-b[0],w[1][1]-b[1]))[0];p.nx=n;p.nk=c[0];p.to=c[1];p.wayX=sx!==0;p.wait=p.wayX?1:2;/* keep the same sense of travel */const t=cornerAt(n.pad,c[0]+1,p.d);p.dir=(t[0]-c[1][0])*sx+(t[1]-c[1][1])*sz>1?1:-1}
       else if(!open(p.ring,k1,p.dir)){p.dir=-p.dir;p.k=k1;p.to=a}
       else{p.k=k1;p.to=cornerAt(p.ring.pad,p.k+p.dir,p.d);if(!p.fear&&R()<.05)p.idle=R.r(4,15)}}}
    else if(v){const a=Math.atan2(ex,-ez)-p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*7);p.x+=ex/L*v*dt;p.z+=ez/L*v*dt}}
   // step out of the player's way
   if(d<1.25&&Math.abs(pl.y-p.y)<2&&p.sit&&(p.sit===2||pl.speed>14)&&!p.fall)K.next(p);if(d<1.25&&Math.abs(pl.y-p.y)<2&&!p.sit){const k=(1.25-d)*Math.min(1,dt*9),l=d||1;let X=p.x-dx/l*k,Z=p.z-dz/l*k;if(p.ring&&!p.cross){const b=p.ring.pad;if(X<b[0]+.5||X>b[2]-.5||Z<b[1]+.5||Z>b[3]-.5){X=p.x;Z=p.z}const e=5.1;if(!p.ring.park&&X>b[0]+e&&X<b[2]-e&&Z>b[1]+e&&Z<b[3]-e){X=p.x;Z=p.z}}if(p.ring?.roam&&!K.clear(X,Z,.1)){X=p.x;Z=p.z}p.x=X;p.z=Z;if(pl.speed>14&&!p.fall){p.fall=2.4;p.fear=6}}}
  if(!p.under&&!p.air){let g=gy(p.x,p.z);if(p.cross){const q=p.ring.pad,n=p.nx.pad,on=b=>p.x>b[0]&&p.x<b[2]&&p.z>b[1]&&p.z<b[3];if(!on(q)&&!on(n))g-=.13}p.y=lerp(p.y||g,g,Math.min(1,dt*12));if(Math.abs(p.y-g)>1)p.y=g}
  p.ph+=dt*(v?3.6+v*1.55:0);const A=v?(v>3?1.75:.55+v*.35):0;p.a=lerp(p.a||0,A,Math.min(1,dt*8));let po=p.pose===6?0:p.pose;if(p.fall>0)po=5+clamp(Math.min((2.6-p.fall)*5,p.fall*1.6),0,1);
  if(p.air){po=9;p.a=1.3;p.ph+=dt*11}
  M.compose(V.set(p.x,p.y,p.z),Q.setFromEuler(p.air?E.set(p.air.rx,-p.yaw,p.air.rz):E.set(0,-p.yaw,0)),SC.setScalar(p.h));aA.setXYZW(p.i,p.ph,p.a,po,0);
  if(nc<NC&&Math.hypot(p.x-eye.x,p.y+1-eye.y,p.z-eye.z)<(p.near?27:24)){p.near=true;close.setMatrixAt(nc,M);cA.setXYZW(nc,p.ph,p.a,po,0);const a=mesh.geometry.attributes,b=close.geometry.attributes;for(const [n,k] of KEYS)for(let j=0;j<k;j++)b[n].array[nc*k+j]=a[n].array[p.i*k+j];nc++;M.makeScale(0,0,0)}else p.near=false;mesh.setMatrixAt(p.i,M)}
 close.count=nc;close.visible=nc>0;if(nc){close.instanceMatrix.needsUpdate=true;cA.needsUpdate=true;for(const [n] of KEYS)close.geometry.attributes[n].needsUpdate=true}
 mesh.instanceMatrix.needsUpdate=true;aA.needsUpdate=true;mesh.visible=seen>0;return seen}
export const clearAt=(x,z)=>K.clear(x,z,.05);
