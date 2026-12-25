// Street life: trees, lamps, signals, hydrants, benches, parked and moving traffic.
import * as T from 'three';
import {Builder,C,tint,RNG,lerp,clamp} from './util.js';
import * as P from './plan.js';
import {world,lod,solid,box,holes} from './build.js';
import {outdoor,leaf,pool,U} from './shaders.js';
import {skySt} from './transit.js';
const {G,S,ax,ROAD,PARK,LAKE}=P,R=RNG(808);
/** instanced copies split into 200 m tiles so far ones can be dropped */
function scatter(geo,list,dist,cast=true,mat=outdoor){if(Array.isArray(geo)){scatter(geo[0],list,dist*.6,true);scatter(geo[1],list,dist,true,leaf());return}const m=new Map();for(const o of list){const k=Math.floor(o.x/200)+'_'+Math.floor(o.z/200);(m.get(k)||m.set(k,[]).get(k)).push(o)}const M=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),c=new T.Color();
  for(const a of m.values()){const I=new T.InstancedMesh(geo,mat,a.length);a.forEach((o,i)=>{q.setFromAxisAngle(up,o.r||0);if(o.tilt)q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),o.tilt));M.compose(new T.Vector3(o.x,o.y??G(o.x,o.z)+.15,o.z),q,new T.Vector3(o.s||1,(o.h||1)*(o.s||1),o.s||1));I.setMatrixAt(i,M);if(o.c)I.setColorAt(i,c.setRGB(...o.c))});I.castShadow=cast;I.receiveShadow=true;I.computeBoundingSphere();world.add(I);lod.push({m:I,c:I.boundingSphere.center,r:I.boundingSphere.radius,d:dist})}}
function tree(seed,kind){ // trunk and limbs as solid wood, crown as a few hundred leaf cards
  const B=new Builder(),r=RNG(seed),bk=C(kind===2?'#8a8375':'#4a3c30'),h=kind===1?9:7.4;B.cyl(0,-.2,h*.4,0,.19,.13,7,bk,6,0,false);const tips=[];for(let i=0;i<7;i++){const a=i*2.4+r(),y=h*r.r(.27,.4),q=r.r(1,2),t=[Math.cos(a)*q,y+h*r.r(.16,.36),Math.sin(a)*q];B.beam([0,y,0],t,.08,bk,6);tips.push(t)}B.beam([0,h*.4,0],[.1,h*.78,0],.13,bk,6);tips.push([0,h*.72,0],[0,h*.55,0]);
  const cs=(kind===1?['#33501f','#476a2a','#58792f']:kind===2?['#8a5a1f','#a9702a','#7a7a2a']:['#3a5a24','#4d6e2c','#64803a']).map(C),p=[],n=[],u=[],c=[],ix=[];
  for(let i=0;i<150;i++){const t=tips[i%tips.length],a=r()*6.283,b=Math.acos(2*r()-1),q=1.35*Math.cbrt(r()),x=t[0]+Math.sin(b)*Math.cos(a)*q,y=t[1]+Math.cos(b)*q*.85,z=t[2]+Math.sin(b)*Math.sin(a)*q,s=r.r(.5,.85),e=new T.Euler(r()*3,r()*6,r()*3),U=new T.Vector3(s,0,0).applyEuler(e),V=new T.Vector3(0,s,0).applyEuler(e),k=p.length/3,N=new T.Vector3(x,(y-h*.5)*1.2+.8,z).normalize(),co=r.p(cs),f=.45+.6*clamp((y-h*.38)/(h*.5),0,1);
   for(const [i,j] of[[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(x+U.x*i+V.x*j,y+U.y*i+V.y*j,z+U.z*i+V.z*j);n.push(N.x,N.y,N.z);u.push((i+1)/2,(j+1)/2);c.push(co[0]*f,co[1]*f,co[2]*f)}ix.push(k,k+1,k+2,k,k+2,k+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeBoundingSphere();return[B.geo(),g]}
function lampGeo(){const B=new Builder(),c=C('#2b3330');B.cyl(0,-.1,.7,0,.16,.12,8,c,5);B.cyl(0,.7,7.6,0,.075,.055,8,c,5);B.beam([0,7.5,0],[0,8,1.1],.07,c,5);B.beam([0,8,1.1],[0,7.98,2.1],.07,c,5);B.box(-.14,7.86,1.7,.14,7.98,2.5,c,5,0,'');B.box(-.1,7.83,1.8,.1,7.86,2.42,C('#ffd9a0'),10,5,'');return B.geo()}
function parkLamp(){const B=new Builder(),c=C('#1f2a26');B.cyl(0,-.1,.5,0,.13,.08,8,c,5);B.cyl(0,.5,3.1,0,.05,.04,8,c,5);B.ball(0,3.35,0,.2,.26,.2,C('#ffe2b0'),10,4);B.cyl(0,3.55,3.7,0,.2,.02,8,c,5);return B.geo()}
function signal(){const B=new Builder(),c=C('#24302c'),h=C('#c9971f');B.cyl(0,-.1,5.6,0,.1,.07,8,c,5);B.beam([0,5.5,0],[0,5.7,4.2],.09,c,5);const head=(x,y,z,ax,k)=>{B.box(x-.17,y-.5,z-.17,x+.17,y+.5,z+.17,h,0,0,'');[['#ff2a1a',0],['#ffb020',1],['#2aff7a',2]].forEach(([q,i])=>{const yy=y+.31-i*.31;for(const s of[-1,1])ax==='z'?B.box(x-.1,yy-.1,z+s*.17,x+.1,yy+.1,z+s*.2,C(q),12,k+i,''):B.box(x+s*.17,yy-.1,z-.1,x+s*.2,yy+.1,z+.1,C(q),12,k+i,'')})};head(0,5.1,3.9,'z',1);head(0,3.2,0,'z',1);head(.0,4.3,0,'x',4);
  for(const s of[0,1]){const a=s?'x':'z';}return B.geo()}
function hydrant(){const B=new Builder(),c=C('#a82a1f');B.cyl(0,0,.55,0,.13,.12,8,c,5);B.ball(0,.55,0,.14,.13,.14,c,5);B.beam([-.22,.38,0],[.22,.38,0],.12,c,5);B.cyl(0,.65,.75,0,.04,.03,6,c,5);return B.geo()}
function bin(){const B=new Builder(),c=C('#26332c');B.cyl(0,0,.9,0,.26,.32,10,c,5,0,false);B.cyl(0,.86,.88,0,.29,.29,10,C('#111'),0);return B.geo()}
function bench(){const B=new Builder(),w=C('#6b4a2e'),c=C('#23292a');for(let i=0;i<4;i++)B.box(-.9,.42,-.2+i*.12,.9,.46,-.1+i*.12,w,6,0,'');for(let i=0;i<3;i++)B.box(-.9,.55+i*.13,-.27,.9,.65+i*.13,-.23,w,6,0,'');for(const x of[-.8,.8]){B.box(x-.03,0,-.25,x+.03,.42,-.19,c,5);B.box(x-.03,0,.2,x+.03,.42,.26,c,5);B.box(x-.03,.42,-.28,x+.03,.95,-.24,c,5)}return B.geo()}
function mailbox(){const B=new Builder(),c=C('#1f3f7a');B.box(-.27,.15,-.25,.27,1.05,.25,c,13);B.ball(0,1.05,0,.27,.2,.25,c,13,0,10,5);for(const x of[-.2,.2])for(const z of[-.18,.18])B.box(x-.03,0,z-.03,x+.03,.15,z+.03,c,5);return B.geo()}
function kiosk(){const B=new Builder(),c=C('#2f4a3e');B.box(-1.7,0,-.9,1.7,2.5,.6,c,5);B.box(-1.9,2.5,-1,1.9,2.65,1.5,C('#24382f'),5,0,'');B.box(-1.5,1,.6,1.5,2.3,.62,C('#ffd9a0'),10,1.3);for(let i=0;i<9;i++)B.box(-1.5+i*.34,.75,.6,-1.24+i*.34,1.15+(i%3)*.12,.78,C(['#b5402c','#d8c24a','#33506a','#e6e0d0'][i%4]));return B.geo()}
// cars: built from a side profile, so they have bonnets, raked screens and wheel arches
function car(k){const B=new Builder(),W=k.w/2,wht=[1,1,1],pr=k.p,n=pr.length;const gl=C('#0c1216'),dark=C('#101113');
  for(let i=0;i<n;i++){const a=pr[i],b=pr[(i+1)%n],wa=a[2]??1,wb=b[2]??1;const g=a[3];B.quad([-W*wa,a[1],a[0]],[-W*wb,b[1],b[0]],[W*wb,b[1],b[0]],[W*wa,a[1],a[0]],g?gl:b[1]<.4&&a[1]<.4?dark:wht,g?11:13)}
  // body sides below and above the beltline
  for(const s of[-1,1]){const low=k.low,up=k.up;const fan=(q,c,m)=>{for(let i=1;i<q.length-1;i++){const A=q[0],D=q[i],E=q[i+1],P=v=>[s*W*(v[2]??1),v[1],v[0]];B.quad(P(A),P(D),P(E),P(E),c,m);B.quad(P(A),P(E),P(D),P(D),c,m)}};fan(low,wht,13);fan(up,wht,13);for(const w of k.win){const o=w.map(v=>[v[0],v[1],(v[2]??1)+.012]);fan(o,gl,11)}
   for(const z of k.wh){const x=s*(W-.1);const t0=B.p.length/3;B.cyl(0,-.11,.11,0,.34,.34,14,C('#0d0d0e'),0);B.cyl(0,.11,.125,0,.2,.2,10,C('#a9adb0'),5);for(let v=t0;v<B.p.length/3;v++){const px=B.p[v*3],py=B.p[v*3+1],pz=B.p[v*3+2],nx=B.n[v*3],ny=B.n[v*3+1],nz=B.n[v*3+2];B.p[v*3]=x+s*py;B.p[v*3+1]=.34+px*s;B.p[v*3+2]=z-pz*1;B.n[v*3]=s*ny;B.n[v*3+1]=nx*s;B.n[v*3+2]=-nz}
    B.box(Math.min(s*(W+.004),s*W*.7),.3,z-.42,Math.max(s*(W+.004),s*W*.7),.74,z+.42,dark,0,0,'');}
   const f=k.f,r=k.r;B.box(s*W*.55-.16,f[1]-.09,f[0]-.02,s*W*.55+.16+.05,f[1]+.07,f[0]+.03,C('#fff4dc'),10,5,'');B.box(s*W*.62-.18,r[1]-.08,r[0]-.03,s*W*.62+.18,r[1]+.08,r[0]+.02,C('#ff1c10'),10,2.6,'');B.box(s*W*1.02,.98,k.mz,s*W*1.15,1.12,k.mz+.14,wht,13,0,'')}
  B.box(-.26,.42,k.r[0]-.03,.26,.55,k.r[0]+.01,C('#dcdcd2'),0,0,'');if(k.taxi){B.box(-.35,k.top,-.35,.35,k.top+.18,-.1,C('#ffe9a8'),10,2.4,'')}return B.geo()}
const SED={w:1.84,top:1.45,p:[[-2.25,.32,.94],[-2.3,.62,.95],[-2.2,.95,.94],[-1.5,1.0,.95,1],[-.75,1.43,.78],[.35,1.45,.78,1],[1.05,.98,.95],[2.1,.8,.92],[2.28,.6,.92],[2.25,.32,.92]],low:[[-2.25,.32,.94],[2.25,.32,.92],[2.28,.6,.92],[2.1,.8,.92],[1.05,.98,.95],[-1.5,1.0,.95],[-2.2,.95,.94],[-2.3,.62,.95]],up:[[-1.5,1.0,.95],[1.05,.98,.95],[.35,1.45,.78],[-.75,1.43,.78]],win:[[[-1.2,1.03,.945],[-.28,1.02,.945],[-.28,1.39,.8],[-.72,1.38,.8]],[[-.2,1.02,.945],[.82,1.01,.945],[.3,1.39,.8],[-.2,1.39,.8]]],wh:[-1.4,1.4],f:[2.24,.66],r:[-2.26,.76],mz:.72};
const SUV={w:1.95,top:1.78,p:[[-2.35,.38,.95],[-2.38,.7,.96],[-2.3,1.08,.95,1],[-2.05,1.7,.82],[.3,1.78,.82,1],[1.05,1.12,.96],[2.15,.98,.94],[2.36,.7,.94],[2.32,.38,.94]],low:[[-2.35,.38,.95],[2.32,.38,.94],[2.36,.7,.94],[2.15,.98,.94],[1.05,1.12,.96],[-2.3,1.08,.95],[-2.38,.7,.96]],up:[[-2.3,1.08,.95],[1.05,1.12,.96],[.3,1.78,.82],[-2.05,1.7,.82]],win:[[[-2.05,1.14,.945],[-.95,1.15,.945],[-.95,1.68,.835],[-1.9,1.63,.835]],[[-.87,1.15,.945],[.85,1.16,.945],[.24,1.7,.835],[-.87,1.68,.835]]],wh:[-1.42,1.45],f:[2.32,.8],r:[-2.36,.92],mz:.75};
const VAN={w:2.15,top:2.9,p:[[-3.3,.45],[-3.3,2.9],[1.4,2.9],[1.42,2.1,.95],[1.5,2.05,.93,1],[2.3,1.25,.93],[3.0,1.1,.92],[3.1,.45,.92]],low:[[-3.3,.45],[3.1,.45,.92],[3.0,1.1,.92],[2.3,1.25,.93],[1.45,1.25,.95],[-3.3,1.25]],up:[[-3.3,1.25],[1.42,1.25,.98],[1.42,2.9],[-3.3,2.9]],win:[[[1.5,1.28,.94],[2.2,1.27,.935],[1.6,1.98,.935],[1.5,1.98,.935]]],wh:[-2.1,2.1],f:[3.06,.8],r:[-3.28,.8],mz:2};
const PAINT=['#15171a','#2a2d31','#8d9296','#d9dbd9','#5a1a1a','#1c2f4a','#3a4038','#a9adb0','#e6e6e2','#23344a','#6a6257'].map(C);
const lanes=[],moving=[];export const cars=moving;let I0,I1,I2;
export const phase=t=>{t=((t%40)+40)%40;return{ave:t<17?2:t<20?1:0,str:t>=20&&t<37?2:t>=37?1:0}};
export function props(){
 const T1=[],T2=[],T3=[],L=[],PL=[],H=[],BN=[],BE=[],SG=[],MB=[],KS=[],PK=[[],[],[],[]];
 const free=(x,z,r=1.6)=>!holes.some(h=>x>h[0]-r&&x<h[2]+r&&z>h[1]-r&&z<h[3]+r)&&!skySt.some(s=>s.axis==='z'?Math.abs(Math.abs(x-s.x)-10.7)<2.2&&Math.abs(z-s.z)<25:Math.abs(Math.abs(z-s.z)-10.7)<2.2&&Math.abs(x-s.x)<25);
 const post=(x,z,h=6,r=.14)=>box(x-r,G(x,z)-.2,z-r,x+r,G(x,z)+h,z+r);
 const doorNear=(b,x,z)=>false;
 const segs=[];for(const b of P.blocks){const [x0,z0,x1,z1]=b.pad;segs.push([x0,z0,x1,z0,0,1,b],[x0,z1,x1,z1,0,-1,b],[x0,z0,x0,z1,1,0,b],[x1,z0,x1,z1,-1,0,b])}
 segs.push([PARK.x0,PARK.z0,PARK.x0,PARK.z1,1,0,null],[PARK.x1,PARK.z0,PARK.x1,PARK.z1,-1,0,null],[PARK.x0,PARK.z0,PARK.x1,PARK.z0,0,1,null],[PARK.x0,PARK.z1,PARK.x1,PARK.z1,0,-1,null]);
 const dd=(x,z)=>Math.abs(P.diagDist(x,z))<13&&z>S[11].z&&z<S[19].z;
 for(const [xa,za,xb,zb,nx,nz,b] of segs){const Lx=Math.hypot(xb-xa,zb-za),ux=(xb-xa)/Lx,uz=(zb-za)/Lx;const at=(s,d)=>[xa+ux*s+nx*d,za+uz*s+nz*d];const dir=Math.atan2(-nx,-nz);
  for(let s=9;s<Lx-6;s+=22){const p=at(s,.8);if(dd(...p)||!free(...p))continue;L.push({x:p[0],z:p[1],r:dir});post(...p,8)}
  const td=b?({heights:.8,uptown:.9,oldtown:.75,lofts:.35,midtown:.35,financial:.4,docks:.12})[b.d]:.95;
  for(let s=5+R()*3;s<Lx-4;s+=R.r(7.6,9.5)){if(Math.abs(((s-9)%22+22)%22)<1.8)continue;const p=at(s,1.35);if(dd(...p)||!free(...p,2.4)||R()>td)continue;(R.c(.12)?T3:R.c(.5)?T1:T2).push({x:p[0],z:p[1],r:R()*6.3,s:R.r(.62,.95),h:R.r(.95,1.2),y:G(...p)});post(...p,4,.2)}
  const put=(A,pr,d,extra)=>{if(R()<pr){const s=R.r(6,Lx-6),p=at(s,d);if(!dd(...p)&&free(...p)){A.push({x:p[0],z:p[1],r:dir+(extra||0)});post(...p,1,.25)}}};
  put(H,.5,.7);put(BN,.6,.9);put(MB,.12,1);if(b&&(b.d==='midtown'||b.d==='lofts'))put(KS,.12,1.4,Math.PI);
  // parked cars
  const lane=-1.15;const isAve=nx!==0;const busy=isAve&&(Math.abs(xa-ax(1))<12||Math.abs(xa-ax(6))<12)&&za>S[3].z&&za<S[20].z;for(let s=10+R()*4;s<Lx-9;s+=R.r(5.9,9)){const p=at(s,lane);if(R()>.62||dd(...p)||(isAve&&busy&&false))continue;const k=R.c(.09)?2:R.c(.42)?1:0,a=isAve?0:Math.PI/2;PK[k].push({x:p[0],z:p[1],y:G(...p),r:a+(R.c(.5)?Math.PI:0),c:R.p(PAINT)});const hx=isAve?1:2.3,hz=isAve?2.3:1;const g=G(...p);solid({x0:p[0]-hx,z0:p[1]-hz,x1:p[0]+hx,z1:p[1]+hz,y0:g-.5,y1:g+(k===2?2.9:k?1.7:1.4)})}}
 for(let i=0;i<P.NA;i++)for(let j=0;j<=P.NR;j++)if(P.interAt(i,j)&&(P.aveAt(i,j-1)||P.aveAt(i,j))&&(P.strAt(j,i-1)||P.strAt(j,i)))for(const [a,b,r] of[[1,1,Math.PI],[-1,-1,0]]){const x=ax(i)+a*(ROAD+.7),z=S[j].z+b*(S[j].road+.7);if(!P.onLand(x,z)||dd(x,z))continue;SG.push({x,z,r});post(x,z,5.6)}
 // park planting
 for(let k=0;k<620;k++){const x=R.r(PARK.x0+8,PARK.x1-8),z=R.r(PARK.z0+8,PARK.z1-8),q=Math.hypot((x-LAKE.x)/(LAKE.rx+14),(z-LAKE.z)/(LAKE.rz+14));if(q<1||Math.hypot(x,z-PARK.z0-225)<24)continue;const lawn=Math.hypot((x-20)/70,(z-PARK.z0-150)/45)<1;if(lawn)continue;(R.c(.18)?T3:R.c(.5)?T1:T2).push({x,z,r:R()*6.3,s:R.r(.8,1.5),h:R.r(.85,1.15),y:G(x,z)});post(x,z,5,.25)}
 for(let k=0;k<26;k++){const a=k/26*6.283,x=LAKE.x+Math.cos(a)*(LAKE.rx+8),z=LAKE.z+Math.sin(a)*(LAKE.rz+8);k%2?PL.push({x,z}):BE.push({x,z,r:Math.atan2(LAKE.x-x,LAKE.z-z)})}for(let k=0;k<12;k++){const a=k/12*6.283,x=Math.cos(a)*15,z=PARK.z0+225+Math.sin(a)*15;k%3?BE.push({x,z,r:Math.atan2(-x,PARK.z0+225-z)}):PL.push({x,z})}
 // waterfront
 for(let z=P.LZ0+20;z<P.LZ1-10;z+=13)for(const s of[-1,1]){const x=s<0?P.westX(z)+4:P.eastX(z)-4;PL.push({x,z});if(R.c(.6))BE.push({x:x+s*-1,z:z+5,r:s<0?-Math.PI/2:Math.PI/2});for(let d=12;d<44;d+=11){const q=x-s*d;if((s<0?q<ax(0)-19:q>ax(7)+19)&&R.c(.55))(R.c(.5)?T1:T2).push({x:q+R.r(-3,3),z:z+R.r(-3,3),r:R()*6,s:R.r(.8,1.3),y:G(q,z)})}}
 scatter(tree(3,0),T1,900);scatter(tree(8,1),T2,900);scatter(tree(5,2),T3,900);scatter(lampGeo(),L,900);scatter(parkLamp(),PL,500);scatter(hydrant(),H,160);scatter(bin(),BN,160);scatter(bench(),BE,220);scatter(signal(),SG,520);scatter(mailbox(),MB,160);scatter(kiosk(),KS,260);
 I0=car(SED);I1=car(SUV);I2=car(VAN);[I0,I1,I2].forEach((g,k)=>{ // parked cars keep their lamps off
  const q=g.clone();const a=q.attributes.aM.clone();for(let i=0;i<a.count;i++)if(a.getX(i)===10)a.setY(i,.02);q.setAttribute('aM',a);scatter(q,PK[k],420)});
 lights(L,PL);traffic();
 return{trees:T1.length+T2.length+T3.length,parked:PK.flat().length,lamps:L.length}}
function traffic(){ // one-way avenues and streets that take turns at the lights
 const mk=(axis,c,lo,hi,dir,stops,n)=>{const l={axis,c,lo,hi,dir,stops,cars:[]};for(let i=0;i<n;i++)l.cars.push({s:lo+(i+.5+R.r(-.2,.2))*(hi-lo)/n,v:8,k:R.c(.12)?2:R.c(.4)?1:0,taxi:R.c(.3),c:null,pos:[0,0,0]});l.cars.sort((a,b)=>dir*(b.s-a.s));lanes.push(l);for(const c of l.cars){if(c.k===2)c.taxi=false;c.c=c.taxi?C('#e8a80c'):R.p(PAINT);c.l=l;moving.push(c)}};
 for(let i=0;i<P.NA;i++){let r=0;while(r<P.NR){if(!P.aveAt(i,r)){r++;continue}let e=r;while(e<P.NR&&P.aveAt(i,e))e++;const lo=S[r].z,hi=S[e].z,rail=(i===1||i===6),st=[];for(let j=r;j<=e;j++)if(P.interAt(i,j)&&(P.strAt(j,i-1)||P.strAt(j,i)))st.push([S[j].z,S[j].road]);for(const o of rail?[-4.6,4.6]:[-5.2,-1.75,1.75,5.2])if(hi-lo>150)mk('z',ax(i)+o,lo,hi,i%2?1:-1,st,Math.max(2,Math.round((hi-lo)/(rail?95:125))));r=e}}
 for(let j=0;j<=P.NR;j++){if(j===P.TRANSIT.bridgeJ)continue;let c=0;while(c<7){if(!P.strAt(j,c)){c++;continue}let e=c;while(e<7&&P.strAt(j,e))e++;const lo=ax(c),hi=ax(e),st=[];for(let i=c;i<=e;i++)st.push([ax(i),ROAD]);const o=j===3||j===20?[-4.6,4.6]:P.WIDE.has(j)?[-3.5,0,3.5]:[0];for(const q of o)mk('x',S[j].z+q,lo,hi,j%2?1:-1,st,Math.max(1,Math.round((hi-lo)/150)));c=e}}
 const cnt=[0,0,0];for(const c of moving)c.i=cnt[c.k]++;meshes=[I0,I1,I2].map((g,k)=>{const m=new T.InstancedMesh(g,outdoor,Math.max(1,cnt[k]));m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;world.add(m);return m});for(const c of moving)meshes[c.k].setColorAt(c.i,new T.Color(...c.c))}
let meshes=[];const M=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),ONE=new T.Vector3(1,1,1),eu=new T.Euler();
export function stepTraffic(dt,time,pl){const ph=phase(time);for(const l of lanes){const n=l.cars.length,go=l.axis==='z'?ph.ave:ph.str,len=l.hi-l.lo;for(let i=0;i<n;i++){const c=l.cars[i],a=n>1?l.cars[(i+n-1)%n]:null;let gap=1e9;if(a){gap=(a.s-c.s)*l.dir;if(gap<=0)gap+=len;gap-=(c.k===2?6.6:4.8)+1.6}
   if(go!==2)for(const [p,h] of l.stops){const d=(p-c.s)*l.dir-h-6.4-(c.k===2?1:0);if(d>-1.2&&d<gap&&(go===0||d>c.v*1.1))gap=d}
   if(pl){const lat=l.axis==='z'?pl.x-l.c:pl.z-l.c,d=((l.axis==='z'?pl.z:pl.x)-c.s)*l.dir-3.4;if(Math.abs(lat)<1.7&&d>-1&&d<30&&pl.y<G(pl.x,pl.z)+2.2)gap=Math.min(gap,d-1)}
   const tv=gap<.3?0:Math.min(l.axis==='z'?11.5:8.5,Math.sqrt(5.2*gap));c.v+=clamp(tv-c.v,-9*dt,2.6*dt);c.v=Math.max(0,c.v);c.s+=c.v*dt*l.dir;if(l.dir>0&&c.s>l.hi)c.s-=len;else if(l.dir<0&&c.s<l.lo)c.s+=len;
   const x=l.axis==='z'?l.c:c.s,z=l.axis==='z'?c.s:l.c;c.pos[0]=x;c.pos[2]=z;const y=c.pos[1]=G(x,z);
   const f=l.axis==='z'?G(x,z+1.4*l.dir)-G(x,z-1.4*l.dir):G(x+1.4*l.dir,z)-G(x-1.4*l.dir,z);eu.set(-Math.atan2(f,2.8),l.axis==='z'?(l.dir>0?0:Math.PI):(l.dir>0?Math.PI/2:-Math.PI/2),0,'YXZ');M.compose(V.set(x,y,z),Q.setFromEuler(eu),ONE);meshes[c.k].setMatrixAt(c.i,M)}
   if(l.cars.length>1){const a=l.cars[0],b=l.cars[1];/* order is kept because no car overtakes */}}
 for(const m of meshes)m.instanceMatrix.needsUpdate=true}

function lights(L,PL){const o=[];const n=(x,z)=>{const e=3;return new T.Vector3(-(G(x+e,z)-G(x-e,z))/(2*e),1,-(G(x,z+e)-G(x,z-e))/(2*e)).normalize()};
  for(const l of L){const x=l.x+Math.sin(l.r)*2,z=l.z+Math.cos(l.r)*2;o.push([x,G(x,z)+.17,z,17,17,[7,4.6,2.5],n(x,z)])}for(const l of PL)o.push([l.x,G(l.x,l.z)+.19,l.z,11,11,[5,3.4,1.9],n(l.x,l.z)]);
  for(const b of P.buildings)if(b.enter&&b.fr){const d=[[0,1],[0,-1],[1,0],[-1,0]][b.dir],x=b.door[0]+d[0]*.6,z=b.door[1]+d[1]*.6,w=Math.min(b.fr.rw,18)*(b.type==='home'?.7:1.25),q=b.type==='home'?2.5:5.5;o.push([x,G(x,z)+.19,z,b.dir<2?w:9,b.dir<2?9:w,[q,q*.76,q*.5],n(x,z)])}
  const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);const I=new T.InstancedMesh(g,pool,o.length),M=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),c=new T.Color();o.forEach((a,i)=>{q.setFromUnitVectors(up,a[6]);M.compose(new T.Vector3(a[0],a[1],a[2]),q,new T.Vector3(a[3],1,a[4]));I.setMatrixAt(i,M);I.setColorAt(i,c.setRGB(...a[5]))});I.frustumCulled=false;I.renderOrder=3;world.add(I)}
