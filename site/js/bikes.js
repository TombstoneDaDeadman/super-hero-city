// Everyday motorcycles: a roadster and a scooter, ridden in the traffic or leaning on their stand at the kerb.
// Like the cars they are drawn as copies of a few shapes. They look along +z and stand on y = 0. To take them out of the city: ON = false.
import * as T from 'three';
import {Builder,C,RNG} from './util.js';
import {patch} from './shaders.js';
import {tube} from './bikemodel.js';
import {solid} from './build.js';
import {G} from './plan.js';
export const ON=true;
const PAINTED=0,METAL=1,BLACK=2,LAMP=3,TAIL=4,CLOTH=5,DENIM=6,VISOR=7,W='#ffffff',K='#0b0c0d',ST='#8f9396',DK='#26282a';
/** a ready made shape turned into place */
function add(B,g,m,c,e=0){const b=B.p.length/3,p=g.attributes.position,n=g.attributes.normal,q=C(c);for(let i=0;i<p.count;i++)B.v(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),q,m,e);if(g.index)for(const i of g.index.array)B.i.push(b+i);else for(let i=0;i<p.count;i++)B.i.push(b+i)}
const side=(g,x,y,z)=>g.rotateY(Math.PI/2).translate(x,y,z),drum=(r,w,n)=>new T.CylinderGeometry(r,r,w,n).rotateZ(Math.PI/2);
function wheel(B,z,r,w,far){add(B,side(new T.TorusGeometry(r-w,w,far?4:8,far?10:26),0,r,z),BLACK,'#0d0d0e');if(far){add(B,drum(r-w*1.6,.03,8).translate(0,r,z),METAL,DK);return}
 add(B,side(new T.TorusGeometry(r-w*2,.018,5,24),0,r,z),METAL,ST);add(B,drum(.045,.15,10).translate(0,r,z),METAL,ST);for(const x of[-.065,.065])add(B,side(new T.RingGeometry(r*.32,r*.52,20).scale(1,1,1),x,r,z),METAL,ST);
 for(let i=0;i<5;i++){const a=i*1.2566+.3,R=r-w*2;tube(B,[[.02,r+Math.sin(a)*.04,z+Math.cos(a)*.04],[.012,r+Math.sin(a+.12)*R,z+Math.cos(a+.12)*R]],.016,METAL,{n:4,c:DK,seg:1,both:true,cap:false})}}
/** a mudguard over part of a wheel, from angle a to b */
const guard=(B,z,y,r,a,b,m,c,far)=>add(B,(()=>{const g=new T.CylinderGeometry(r,r,.13,far?4:10,1,true,a,b-a).rotateZ(Math.PI/2).translate(0,y,z);const h=g.clone();const n=h.index.array;for(let i=0;i<n.length;i+=3){const t=n[i];n[i]=n[i+1];n[i+1]=t}const N=h.attributes.normal;for(let i=0;i<N.count;i++)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i));add(B,h,m,c);return g})(),m,c);
/** the person on it. L: hip, knee, ankle while riding; D: the same with the foot on the road. Both have the same points, so that one can turn into the other */
function rider(B,o,far){const n=far?5:9,s=far?2:4,P=o.hip,lean=o.lean;
 tube(B,[[0,P[1]-.03,P[2]-.03],[0,P[1]+.17,P[2]+lean*.12],[0,P[1]+.36,P[2]+lean*.6],[0,P[1]+.50,P[2]+lean]],[.125,.12,.145,.075],CLOTH,{n:far?6:12,seg:s,k:1.34,both:false});
 const sh=[.185,P[1]+.42,P[2]+lean*.85];tube(B,[[.12,sh[1]+.02,sh[2]-.01],sh,o.elbow,o.grip],[.055,.062,.05,.036],CLOTH,{n,seg:s});if(!far)B.ball(o.grip[0],o.grip[1]+.005,o.grip[2]+.01,.05,.042,.055,C(K),BLACK,0,8,5);if(!far)B.ball(-o.grip[0],o.grip[1]+.005,o.grip[2]+.01,.05,.042,.055,C(K),BLACK,0,8,5);
 const h=[0,P[1]+.655,P[2]+lean*1.15+.02];B.ball(...h,.125,.142,.155,C(W),PAINTED,1,far?8:16,far?5:10);B.ball(h[0],h[1]+.012,h[2]+.045,.112,.066,.122,C(K),VISOR,0,far?6:14,far?3:7);B.ball(h[0],h[1]-.085,h[2]+.05,.085,.055,.10,C(W),PAINTED,1,far?6:12,far?3:6);
 const leg=q=>{const t=new Builder();tube(t,[P,q[0],q[1]],[.095,.072,.05],DENIM,{n,seg:s+1});for(const x of[1,-1]){const a=q[1];t.ball(a[0]*x,a[1]-.045,a[2]+.055,.05,.05,.135,C('#17120e'),BLACK,0,far?5:9,far?3:6)}return t};
 const a=leg(o.ride),b=leg(o.stop),k=B.p.length/3;for(const f of['p','n','c','m'])for(const v of a[f])B[f].push(v);for(const i of a.i)B.i.push(i+k);return{k,d:b.p.map((v,i)=>v-a.p[i])}}
const T0=C(K);
function roadster(B,far){
 wheel(B,.73,.31,.058,far);wheel(B,-.68,.31,.066,far);guard(B,.73,.31,.335,1.0,2.7,PAINTED,W,far);
 tube(B,[[.095,.31,.73],[.085,.88,.47]],[.027,.024],METAL,{n:far?4:8,c:ST,seg:1});
 tube(B,[[0,.95,.43],[.14,1.0,.42],[.34,.99,.27]],.014,METAL,{n:far?3:6,c:DK,seg:far?1:4});
 B.ball(0,.86,.56,.092,.092,.085,T0,METAL,0,far?6:14,far?4:8);add(B,new T.CircleGeometry(.078,far?6:16).translate(0,.86,.645),LAMP,'#fff2d0',1);
 B.ball(0,.83,.13,.15,.135,.285,C(W),PAINTED,0,far?7:18,far?5:10);B.ball(0,.80,-.27,.135,.052,.30,T0,BLACK,0,far?6:12,far?3:6);B.ball(0,.79,-.56,.10,.055,.17,C(W),PAINTED,0,far?6:12,far?3:6);
 B.box(-.05,.77,-.735,.05,.80,-.715,C('#ff1a10'),TAIL,1,'');
 B.box(-.14,.34,-.17,.14,.52,.21,C('#3a3d40'),METAL);tube(B,[[0,.50,.0],[0,.74,-.06]],[.10,.09],METAL,{n:far?4:8,c:DK,seg:1,both:false,k:1.25});tube(B,[[0,.48,.12],[0,.68,.25]],[.10,.085],METAL,{n:far?4:8,c:DK,seg:1,both:false,k:1.25});
 tube(B,[[.09,.34,-.18],[.10,.31,-.68]],.028,METAL,{n:far?3:6,c:DK,seg:1});tube(B,[[-.09,.56,.30],[-.12,.36,.34],[-.14,.25,.12],[-.16,.28,-.32],[-.18,.37,-.72]],[.024,.024,.028,.048,.05],METAL,{n:far?4:10,c:ST,seg:far?1:5,both:false});
 if(far)return;for(let i=0;i<5;i++){B.box(-.145,.545+i*.036,-.155+i*-.006,.145,.553+i*.036,.10-i*.006,C(ST),METAL,0,'')}for(const x of[-1,1])add(B,drum(.105,.04,14).translate(x*.15,.43,-.02),METAL,ST);
 tube(B,[[.04,.86,.42],[.10,.62,.32],[.12,.34,.22],[.12,.32,-.16],[.10,.55,-.30],[.08,.76,-.42]],.017,METAL,{n:6,c:K,seg:4});tube(B,[[.115,.34,-.62],[.11,.72,-.44]],.03,METAL,{n:7,c:K,seg:1});
 tube(B,[[.24,.99,.35],[.34,.99,.27]],.021,BLACK,{n:7,c:K,seg:1});tube(B,[[.21,1.0,.38],[.25,1.16,.36]],.007,METAL,{n:4,c:K,seg:1});for(const x of[-1,1])B.ball(x*.27,1.19,.36,.062,.042,.016,T0,METAL,0,10,5);
 B.ball(0,.985,.47,.05,.05,.035,T0,METAL,0,10,6);tube(B,[[0,.74,-.62],[0,.56,-.88]],[.03,.02],BLACK,{n:5,c:K,seg:1,both:false,k:2});B.box(-.09,.50,-.905,.09,.62,-.895,C('#b9b7a8'),CLOTH,2,'');
 tube(B,[[.16,.36,-.10],[.25,.36,-.12]],.014,METAL,{n:5,c:DK,seg:1})}
function scooter(B,far){
 wheel(B,.60,.225,.056,far);wheel(B,-.55,.225,.06,far);guard(B,.60,.225,.25,.7,2.9,PAINTED,W,far);
 tube(B,[[0,.30,.44],[0,.55,.44],[0,.80,.37],[0,.99,.32]],[.045,.052,.048,.034],PAINTED,{n:far?6:14,seg:far?1:5,both:false,k:4.2});tube(B,[[0,.30,.40],[0,.55,.40],[0,.80,.33],[0,.95,.28]],[.03,.035,.03,.02],BLACK,{n:far?4:10,c:K,seg:far?1:4,both:false,k:5});
 tube(B,[[0,.27,.42],[0,.245,.10],[0,.28,-.22]],[.05,.05,.06],BLACK,{n:far?4:10,c:K,seg:far?1:4,both:false,k:3.4});
 B.ball(0,.50,-.42,.165,.22,.37,C(W),PAINTED,0,far?8:18,far?5:10);B.ball(0,.725,-.33,.135,.055,.33,T0,BLACK,0,far?6:14,far?3:6);
 tube(B,[[0,.98,.32],[.14,1.0,.31],[.32,.97,.20]],[.03,.024,.015],BLACK,{n:far?3:7,c:K,seg:far?1:4});B.ball(0,1.0,.335,.12,.075,.08,C(W),PAINTED,0,far?6:14,far?4:7);B.ball(0,1.0,.372,.078,.046,.058,C('#fff2d0'),LAMP,1,far?6:12,far?4:7);
 B.box(-.08,.55,-.80,.08,.59,-.772,C('#ff1a10'),TAIL,1,'');tube(B,[[-.13,.24,-.25],[-.155,.26,-.48],[-.16,.32,-.76]],[.04,.055,.05],METAL,{n:far?4:9,c:DK,seg:far?1:3,both:false});
 /* a box for deliveries behind the seat */B.box(-.21,.80,-.90,.21,1.16,-.50,C('#1c1e20'),CLOTH,2,'');if(far)return;B.box(-.215,1.09,-.905,.215,1.12,-.495,C(ST),METAL,0,'');B.box(-.16,.75,-.82,.16,.80,-.52,T0,METAL,0,'');
 tube(B,[[.18,1.0,.29],[.24,1.15,.28]],.007,METAL,{n:4,c:K,seg:1});for(const x of[-1,1])B.ball(x*.26,1.18,.28,.06,.045,.016,T0,METAL,0,10,5);B.box(-.09,.40,-.86,.09,.52,-.85,C('#b9b7a8'),CLOTH,2,'');add(B,drum(.10,.10,12).translate(.13,.24,-.50),METAL,DK)}
const KIND=[[roadster,{hip:[.095,.875,-.27],lean:.17,elbow:[.31,1.10,.05],grip:[.315,1.01,.29],ride:[[.215,.79,.14],[.19,.43,-.10]],stop:[[.27,.55,.09],[.31,.12,-.02]]}],[scooter,{hip:[.095,.80,-.30],lean:.05,elbow:[.27,1.0,-.04],grip:[.29,1.0,.20],ride:[[.165,.72,.13],[.135,.375,.16]],stop:[[.25,.48,.10],[.30,.12,.06]]}]];
/** kind 0 roadster, 1 scooter; on: somebody rides it; lod 1: plain */
export function bikeGeo(kind,on,lod){const B=new Builder(),[f,o]=KIND[kind];f(B,lod);let l=null;if(on)l=rider(B,o,lod);else if(!lod)tube(B,[[.12,.30,-.10],[.27,.045,-.17]],.013,METAL,{n:5,c:K,seg:1,both:false});
 if(!on)for(let i=0;i<B.m.length;i+=2)if(B.m[i]===LAMP||B.m[i]===TAIL)B.m[i+1]=0;const n=B.p.length,d=new Float32Array(n);if(l)d.set(l.d,l.k*3);const g=new T.BufferGeometry(),a=(k,v,s)=>g.setAttribute(k,new T.BufferAttribute(v instanceof Float32Array?v:new Float32Array(v),s));a('position',B.p,3);a('normal',B.n,3);a('color',B.c,3);a('aM',B.m,2);a('aF',d,3);g.setIndex(B.i);g.computeBoundingSphere();return g}
/** from far away: a handful of boxes */
export function tinyBike(B){const p=[1,1,1],k=C('#0a0a0b');for(const z of[-.68,.70])B.box(-.05,0,z-.3,.05,.6,z+.3,k,0,0,'b');B.box(-.13,.35,-.65,.13,.92,.42,p,5,0,'b');B.box(-.2,.9,-.35,.2,1.4,-.02,C('#22262c'),0,0,'b');B.box(-.12,1.4,-.2,.12,1.68,.08,p,5,0,'b');B.box(-.07,.8,.62,.07,.93,.64,C('#fff2d0'),10,1.8,'');B.box(-.06,.76,-.74,.06,.84,-.72,C('#ff2010'),10,1.6,'');return B.geo()}
/** the feet: red of the paint carries, in steps of two, how far they are down (0 to 16) */
export const feet=(c,down)=>{c.r=c.r%2+2*Math.round(down*16);return c};
let mat=null;export const bikeMat=()=>mat||=patch(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),'bikes',{vd:'attribute vec2 aM;attribute vec3 aF;varying vec2 vM;varying vec3 vIC,vRC,vL;varying float vF;',vc:`
 vM=aM;vRC=color;vL=position;vIC=vec3(.3);
 #ifdef USE_INSTANCING_COLOR
 vIC=instanceColor;float dn=floor(vIC.r*.5+.0001);vIC.r-=2.*dn;transformed+=aF*dn/16.;
 #endif
 vF=fract(sin(dot(vIC,vec3(12.9,78.2,37.7)))*437.5);`,fd:'varying vec2 vM;varying vec3 vIC,vRC,vL;varying float vF;',fc:/*glsl*/`
 int m=int(vM.x+.5);vec3 c=vRC,N=normalize(vWN),V=normalize(vWP-cameraPosition);if(dot(N,V)>0.)N=-N;vec3 R=reflect(V,N);float F=.045+.955*pow(clamp(1.+dot(N,V),0.,1.),5.);
 if(m==0){c=vIC;if(vM.y>.5&&vF>.45)c=vF>.75?vec3(.55):vec3(.012);gR=.36;gM=.2;gE+=envCol(R,.31)*F*.85;}
 else if(m==1){gR=.34;gM=.85;gE+=envCol(R,.31)*c*.55;}
 else if(m==2){gR=.75;gE+=envCol(R,.31)*F*.12;}
 else if(m==3){c=vec3(.3);gR=.15;gE+=vec3(1.,.93,.8)*(.6+4.*uLit)*vM.y;}
 else if(m==4){c=vec3(.16,.004,.004);gE+=vec3(1.,.01,.006)*(.06+.9*uLit*vM.y);}
 else if(m==5){if(vM.y<.5){float q=fract(vF*7.3);c=q<.34?vec3(.012,.012,.014):q<.52?vec3(.035,.020,.012):q<.70?vec3(.02,.035,.075):q<.84?vec3(.10,.012,.012):vec3(.13,.13,.12);c*=.8+.4*vn(vL.zy*21.+vL.x*9.);}gR=.7;gE+=envCol(R,.31)*F*.10;}
 else if(m==6){float q=fract(vF*13.7);c=q<.55?vec3(.022,.034,.06):q<.8?vec3(.012):vec3(.09,.075,.05);c*=.75+.5*vn(vL.zy*24.);gR=.92;}
 else{c=vec3(.006);gR=.06;gE+=envCol(R,.31)*max(F,.10);}
 gE+=c*vec3(1.,.66,.36)*.22*uNight*uNight*max(vWN.y,.3);diffuseColor.rgb=c;`,uniforms:{}});
/** at the kerb, nose to the road, one to three together where a stretch between the parked cars is free.
 *  segs: sides of blocks [xa,za,xb,zb,nx,nz]; list: every parked car; free: may anything stand here; col: the paints */
export function parkBikes(segs,list,free,col,share,seed){const R=RNG(seed),out=[];if(!ON)return out;const grid=new Map(),key=(x,z)=>Math.floor(x/16)*4096+Math.floor(z/16);for(const c of list){const k=key(c.x,c.z);(grid.get(k)||grid.set(k,[]).get(k)).push(c)}
 const clear=(x,z)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const c of grid.get(key(x+i*16,z+j*16))||[]){const q=Math.abs(Math.sin(c.r))>.5,l=c.half;if(Math.abs(c.x-x)<(q?l:1)+(q?.75:1.2)&&Math.abs(c.z-z)<(q?1:l)+(q?1.2:.75))return false}return free(x,z)};
 for(const [xa,za,xb,zb,nx,nz]of segs){const L=Math.hypot(xb-xa,zb-za),ux=(xb-xa)/L,uz=(zb-za)/L;if(L<30||R()>share)continue;const at=s=>[xa+ux*s-nx*1.22,za+uz*s-nz*1.22];
  for(let t=0;t<9;t++){const s=R.r(11,L-11),n=1+(R()*2.6|0),p=[...Array(n)].map((_,i)=>at(s+i*1.05));if(!p.every(q=>clear(...q)))continue;const turn=(R()<.5?-1:1)*R.r(.25,.6),kind=R()<.4?1:0;
   for(const [x,z]of p){const y=G(x,z),q={x,z,y,r:Math.atan2(-nx,-nz)+turn+R.r(-.07,.07),lean:-R.r(.15,.19),c:R.p(col),kind:R()<.7?kind:1-kind};q.sol=solid({x0:x-.5,z0:z-.5,x1:x+.5,z1:z+.5,y0:y-.5,y1:y+1.05});out.push(q)}break}}
 return out}
