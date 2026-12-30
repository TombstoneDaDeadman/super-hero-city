// The light elves of Alfheim: tall, slender, with pointed ears and long hair, blond or dark, in robes of green, lilac and cream with seams of gold.
// They stroll along the promenade and over the bridge, sit in the pavilions, talk under the great tree, work in their houses and keep the hall of light.
import * as T from 'three';
import {RNG,C,clamp,lerp} from './util.js';
import {Crowd,v28,load,pieces,ease,loiter,glance,SKIN} from './wardrobe.js';
import {patch} from './shaders.js';
import {AK,c} from './alf-kit.js';
import {pl} from './player.js';
import * as Q from './alf-land.js';
const PI=Math.PI,R=RNG(3301),W=RNG(8123),OX=12800;
/** the ears: a leaf that sweeps up and back from the head, made here and kept with the other pieces of the wardrobe */
function ears(){const G=pieces();if(G.elf_ears)return;const p=[],n=[],o=[],a=[],ix=[],N=8,S=[[.066,1.603,-.006,.004,.010],[.077,1.612,-.002,.006,.018],[.087,1.630,.007,.0065,.021],[.097,1.653,.019,.0055,.017],[.108,1.678,.033,.004,.010],[.118,1.701,.047,.0015,.002]];
 for(const s of[-1,1]){const b=p.length/3;S.forEach(([x,y,z,t,w],j)=>{for(let i=0;i<=N;i++){const q=i/N*2*PI,u=Math.cos(q)*t,v=Math.sin(q)*w,cup=Math.max(0,Math.cos(q))*Math.exp(-Math.pow(Math.sin(q)*1.4,2))*t*.9*(j&&j<5?1:0);/* the hollow faces outwards and forwards */p.push(s*(x+u*.90-cup+.25*v),y-v*.45+u*.2,z+v*.86-u*.35);n.push(0,0,0);o.push(cup>.002?.62:.95);a.push(0,3,255,0)}});const w=N+1;for(let j=0;j<S.length-1;j++)for(let i=0;i<N;i++){const q=b+j*w+i;s>0?ix.push(q,q+w,q+1,q+1,q+w,q+w+1):ix.push(q,q+1,q+w,q+1,q+w+1,q+w)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();let nn=g.attributes.normal.array;/* seen from outside: a point at the back edge must look backwards */const k=(2*(N+1)+2)*3;if(nn[k+2]<0){for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];g.setIndex(ix);g.computeVertexNormals();nn=g.attributes.normal.array}G.elf_ears={p:new Float32Array(p),n:new Float32Array(nn),o:new Float32Array(o),a:new Uint8Array(a),i:new Uint16Array(ix)}}
export const fetch=async()=>{await load();ears()};
const GREEN=['#1f5a47','#2a6a4c','#18503f','#3a7458'].map(C),LILAC=['#8a6cc0','#a386d2','#7457ac','#b79ae0'].map(C),CREAM=['#e8dcc4','#ddceb2','#efe6d4'].map(C),ROSE=['#b06a92','#c78aa8'].map(C),HOSE=['#cdbfa4','#6a5c4c','#3d5a4c'].map(C),FAIR=['#e6cf96','#d9ba78','#efdfb4','#c79a5a','#b8723a'].map(C),DARK=['#17110e','#241812','#3a2417'].map(C),SILVER=['#d8d6d8','#c4c2ca'].map(C);
/** one elf. f: woman; sit: dressed for a bench */
export function elf(R,f,sit){const b=f?'f':'m',o={f,age:R()*.38,bw:f?R.r(.90,.98):R.r(.94,1.02),belly:0,face:f?R.r(.25,.6):0,pat:0,print:0,cloth:1,skin:SKIN[R.c(.72)?R.i(0,1):R.i(2,6)],leg:R.p(HOSE)},near=['head_'+b,'hand_'+b,'elf_ears'];let far,cloak=false;
 o.hair=R.c(.10)?R.p(SILVER):R.c(o.skin===SKIN[0]||o.skin===SKIN[1]?.68:.12)?R.p(FAIR):R.p(DARK);near.push(f?R.p(['h_long','h_long','h_wavy','h_braid']):R.p(['h_long','h_long','h_mane','h_braid']));if(R.c(.42))near.push('circlet');const t=R();
 if(f){o.top=t<.52?R.p(LILAC):t<.70?R.p(CREAM):t<.86?R.p(GREEN):R.p(ROSE);o.acc=t<.52||t>.70?R.p(CREAM):R.p(LILAC);if(R.c(.7)){near.push('a_gown');far='fa_gown'}else{near.push('a_apron');far='fa_apron'}}
 else{o.top=t<.56?R.p(GREEN):t<.78?R.p(LILAC):R.p(CREAM);o.acc=t<.78?R.p(CREAM):R.p(GREEN);if(!sit&&R.c(.74)){near.push('a_robe','s_boot');far='fa_robe'}else{near.push('a_tunic','m_jeans','s_boot');far='fa_tunic'}}
 if(!sit&&R.c(.26)){cloak=true;near.push('cloak_'+b)}
 return{far,near,cloak,f,old:false,v:v28(R(),o)}}
// ---- what they carry: a basket of blossoms on the arm, a book ----
const PROPS={
 arm(){const b=new AK();b.lathe(0,0,[[.11,-.36],[.15,-.27],[.175,-.18],[.185,-.16],[.165,-.15],[.13,-.24],[0,-.25]],12,c.pale,0);b.tube([[-.165,-.17,0],[-.15,-.06,0],[-.08,.0,0],[0,.02,0],[.08,.0,0],[.15,-.06,0],[.165,-.17,0]],.011,5,c.gold,0,0,18);for(let i=0;i<13;i++){const r=.12*Math.sqrt(i/13);b.ball(Math.cos(i*2.4)*r,-.15+.02*Math.sin(i*3),Math.sin(i*2.4)*r,.036,.028,.036,[c.rose,c.lilac,c.pale,c.pad][i%4],0,0,6,4)}return b.geo()},
 front(){const b=new AK();b.box(-.13,-.03,-.10,.13,.02,.10,c.violet,0,0,'');b.box(-.12,-.022,-.105,.125,.012,.09,c.linen,0,0,'');b.box(-.03,.021,-.03,.03,.024,.03,c.gold,0,0,'');return b.geo()}};
const propMat=patch(new T.MeshStandardMaterial({vertexColors:true}),'vaProp',{fc:'\n gR=.88;'}),props={};
const HOLD={arm:[.275,.84,-.04,27],front:[0,1.10,-.33,25]};

export const folk=[];let crowd=null,where=()=>0;const NC=22,REACH=18;
export function* build(add,floorAt,{solids,jobs,seats,more}){where=floorAt;
 // what stands in the way, in a grid of 6 m
 const G=new Map(),K=(i,j)=>i*4096+j;for(const b of solids)for(let i=Math.floor((b.x0-OX)/6);i<=Math.floor((b.x1-OX)/6);i++)for(let j=Math.floor(b.z0/6);j<=Math.floor(b.z1/6);j++){const k=K(i,j);(G.get(k)||G.set(k,[]).get(k)).push(b)}yield;
 const free=(x,z,r)=>{const y=floorAt(x,z);for(let i=Math.floor((x-r)/6);i<=Math.floor((x+r)/6);i++)for(let j=Math.floor((z-r)/6);j<=Math.floor((z+r)/6);j++)for(const b of G.get(K(i,j))||[])if(x>b.x0-OX-r&&x<b.x1-OX+r&&z>b.z0-r&&z<b.z1+r&&b.y1>y+.5&&b.y0<y+1.9)return false;for(const [a,e] of[[r,0],[-r,0],[0,r],[0,-r]]){if(Math.abs(floorAt(x+a,z+e)-y)>.6)return false;if(Q.deep(x+a,z+e)&&floorAt(x+a,z+e)<=(Q.water(x+a,z+e)??-9)+.02)return false}return true};
 // those who walk: the ways of the land, with the room there is to the left and right
 const ways=[];for(const L of[...Q.LINES,...more]){const w={p:L.p,w:L.w*.72,L:[0]};for(let i=1;i<L.p.length;i++)w.L.push(w.L[i-1]+Math.hypot(L.p[i][0]-L.p[i-1][0],L.p[i][1]-L.p[i-1][1]));const n=Math.ceil(w.L.at(-1)),lo=[],hi=[];let last=0,cut=null;
  for(let i=0;i<=n;i++){const [x,z,nx,nz]=line(w,i),ok=o=>free(x+nx*o,z+nz*o,.32);let q=null;for(let k=0;k<=12&&q===null;k++)for(const s of[1,-1]){const o=last+s*k*.2;if(Math.abs(o)<=w.w+.6&&ok(o)){q=o;break}}if(q===null){lo.push(null);hi.push(null);if(i<3)continue;cut=i;break}let a=q,b=q;while(a-.25>=-w.w&&ok(a-.25))a-=.25;while(b+.25<=w.w&&ok(b+.25))b+=.25;last=(a+b)*.25;lo.push(a);hi.push(b);if((i&15)===0)yield}
  w.end=(cut?cut-1.5:n);w.s0=lo.findIndex(v=>v!==null);if(w.end-w.s0<9)continue;const N=lo.length,sm=(a,f)=>{const m=a.map((_,i)=>{let v=null;for(let k=-2;k<=2;k++){const q=a[clamp(i+k,0,N-1)];if(q!=null)v=v==null?q:f(v,q)}return v??0});return m.map((_,i)=>{let s=0;for(let k=-1;k<=1;k++)s+=m[clamp(i+k,0,N-1)];return s/3})};w.lo=sm(lo,Math.max);w.hi=sm(hi,Math.min);ways.push(w)}
 for(const [k,w] of ways.entries()){const l=w.end-w.s0,n=Math.max(l>14?1:0,Math.round(l/(k===0?11:k===4?30:k>=Q.LINES.length?15:23)));for(let i=0;i<n;i++)folk.push({way:w,s:w.s0+(i+R.r(.1,.9))/n*l,d:R.c(.5)?1:-1,u:R(),sp:R.r(.85,1.2),has:R.c(.26)?R.p(['arm','front']):null})}yield;
 const put=(x,z,yaw,o={})=>{folk.push({x,z,yaw,still:1,...o})};
 // those of the picture: two who talk beside the great tree, a pair that walks ahead of them
 put(-2.6,75.2,PI/2+.25,{f:0,talk:1,like:[0,0],fix:1});put(-1.35,75.0,-PI/2+.2,{f:1,talk:1,like:[1,1],fix:1});
 {const w=ways[0],i=w.L.findIndex((_,k)=>w.p[k][1]<66);folk.push({way:w,s:w.L[i],d:1,u:.80,sp:.9,f:0,like:[0,0]},{way:w,s:w.L[i]+.2,d:1,u:.97,sp:.9,f:1,like:[1,0]})}
 for(const j of jobs){if(j.kind==='throne')put(j.x,j.z,j.yaw,{ry:j.ry,fix:1,talk:1,f:1,like:[1,0],h:1.1});else put(j.x,j.z,j.yaw,{work:1,fix:1,harp:j.kind==='harp'})}
 for(const s of seats)put(s[0],s[2],s[3],{ry:s[1]-.46,sit:1,fix:1,f:0});yield;
 // some stand together and talk
 const at_=[[2,118],[-22,57],[-31,14],[-40,-14],[-45,-52],[-46,-79],[-50,-74],[-66,28],[-88,-2],[-96,-40],[-76,-66],[20,-80],[60,-79],[...Q.palPt(3,56)],[...Q.palPt(-6,62)],[...Q.palPt(4,28)],[...Q.palPt(-12,26)],[...Q.palPt(3,3)],[...Q.palPt(-3,-15)],[196,-22],[232,-52],[240,-94],[-13,-136],[12.6,13],[5,96],[-6,48]];for(const [x,z] of at_){let X=x,Z=z,ok=free(X,Z,1);for(let k=0;k<14&&!ok;k++){X=x+R.r(-3,3);Z=z+R.r(-3,3);ok=free(X,Z,1)}if(!ok)continue;const n=R.i(2,3),u=R()*6;for(let j=0;j<n;j++){const b=u+j*2*PI/n+R.r(-.2,.2);put(X+Math.sin(b)*.62,Z-Math.cos(b)*.62,b+PI,{talk:1,has:R.c(.25)?'arm':null})}}
 for(const [i,p] of folk.entries()){const f=p.f??(R.c(.5)?1:0);Object.assign(p,{i,yaw:p.yaw||0,y0:p.yaw||0,ph:R()*6,a:0,h:p.h||(f?R.r(1.0,1.07):R.r(1.06,1.14)),fear:0,fall:0,t:0,look:R(),pose:p.pose||0,p0:p.pose||0});p.wear=elf(W,!!f,p.sit);/* those in front look like the ones in the picture: [woman, dark hair] */if(p.like)for(;;){const w=p.wear=elf(W,!!p.like[0]),v=w.v,dk=v[24]<.12;if(!w.cloak&&dk===!!p.like[1]&&w.near.includes('h_long')&&(p.like[0]?w.far==='fa_gown'&&v[14]>v[13]*1.3&&v[12]<.6:w.far==='fa_robe'&&v[13]>v[12]*1.5))break}}
 crowd=new Crowd(folk.map(p=>({look:p.wear})),NC);add(crowd.group);yield;
 for(const k in PROPS){const n=folk.filter(p=>p.has===k).length;if(!n)continue;const o=new T.InstancedMesh(PROPS[k](),propMat,n);o.frustumCulled=false;o.receiveShadow=true;o.castShadow=true;o.userData.dyn=1;props[k]=o;add(o)}}
/** centre of a way at a distance along it, and the direction to its side */
function line(W,s){const L=W.L;s=clamp(s,0,L.at(-1));let a=0,b=L.length-1;while(b-a>1){const m=a+b>>1;L[m]<=s?a=m:b=m}const p=W.p[a],q=W.p[b],l=L[b]-L[a]||1,t=(s-L[a])/l;return[lerp(p[0],q[0],t),lerp(p[1],q[1],t),-(q[1]-p[1])/l,(q[0]-p[0])/l]}
const P=[0,0];function at(p){const W=p.way,s=clamp(p.s,W.s0,W.end),n=W.lo.length-1,i=Math.min(n,Math.floor(s)),j=Math.min(n,i+1),f=s-i,a=lerp(W.lo[i],W.lo[j],f),b=lerp(W.hi[i],W.hi[j],f),u=clamp(p.u+Math.sin(p.s*.09+p.i)*.12,0,1),o=b>a?lerp(a,b,u):(a+b)/2,[x,z,nx,nz]=line(W,s);P[0]=x+nx*o;P[1]=z+nz*o;return P}
/** a loud noise or a blow: they are peaceful people and run; who sits ducks, who stands far off only looks */
export function scare(x,z,Rr=22,hard=0,y=null){for(const p of folk){if(p.x==null||y!=null&&Math.abs((p.y??0)-y)>9)continue;const d=Math.hypot(p.x-x,p.z-z);if(d>Rr)continue;if(d<hard&&!p.fall&&!p.sit)p.fall=2.6;p.fear=R.r(4,8);p.t=0;if(p.way&&(p.x-x)*(line(p.way,p.s+p.d)[0]-p.x)+(p.z-z)*(line(p.way,p.s+p.d)[1]-p.z)<0)p.d=-p.d}}
const M=new T.Matrix4(),E=new T.Euler(),Qt=new T.Quaternion(),V=new T.Vector3(),SC=new T.Vector3(),M2=new T.Matrix4(),E2=new T.Euler(),Q2=new T.Quaternion(),V2=new T.Vector3(),ONE=new T.Vector3(1,1,1),cnt={};
export function step(dt,time,cam,hx,hz){if(!crowd)return;crowd.begin(cam);crowd.ox=OX;const ex=cam.position.x-OX,ey=cam.position.y,ez=cam.position.z;for(const k in props)cnt[k]=0;
 for(const p of folk){let v=0;p.fear=Math.max(0,p.fear-dt);p.t=Math.max(0,p.t-dt);const dx=hx-(p.x??1e4),dz=hz-(p.z??1e4),d=Math.hypot(dx,dz),up=pl.y-(p.y??0),near=d<14&&Math.abs(up)<5,turn=(a,k)=>{a-=p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*k)};
  if(p.fall>0)p.fall-=dt;
  else if(p.way){v=p.sp*(p.fear?2.9:1);if(p.t>0&&!p.fear){v=0;turn(Math.atan2(dx,-dz),5);p.pose=p.wv?17:0}else p.pose=0;
   if(v){p.s+=p.d*v*dt;if(p.s<p.way.s0||p.s>p.way.end){p.s=clamp(p.s,p.way.s0,p.way.end);p.d=-p.d}const X=p.x,Z=p.z,a=at(p);p.x=a[0];p.z=a[1];if(X!=null)turn(Math.atan2(p.x-X,-(p.z-Z)),6)}
   /* a stranger: some stop, a few wave */if(!p.fear&&!p.t&&near&&d<9&&p.look<.3&&!p.seen){p.seen=1;p.t=R.r(2,4.5);p.wv=!p.has&&p.look<.16}if(d>60)p.seen=0;
   if(near&&d<1.3&&v)p.u=clamp(p.u+(p.u<.5?-1:1)*dt*.9,0,1)}
  else if(p.sit){const q=(time*.09+p.look*7)%1;p.pose=p.fear?7:7;}
  else if(p.fear&&!p.p0){p.pose=3;turn(p.y0,2)}
  else if(p.p0){p.pose=p.p0;turn(p.y0,2.5)}
  else if(p.work){const q=(time*.05+p.look*9)%1;p.pose=q<.55?25:q<.7?11:q<.85?0:15;turn(p.y0+(q>.55&&q<.85?.9:0),2.2)}
  else{p.pose=p.talk?(p.look<.25?11:10):loiter(p,dt);if(near&&d<4.5&&!p.fix)turn(Math.atan2(dx,-dz),3.5);else turn(p.y0,2.5)}
  if(pl.speed>14&&d<1.1&&Math.abs(up)<1.8&&!p.fall&&!p.sit){p.fall=2.5;p.fear=5}
  if(p.x==null)continue;
  const g=p.ry??where(p.x,p.z);p.y=p.y==null||Math.abs(p.y-g)>1.5?g:lerp(p.y,g,Math.min(1,dt*12));
  const rate=4.4+v*2;p.ph+=dt*(v?rate:0);p.a=lerp(p.a,v?(v>2.4?1.6:.5+v*.33):0,Math.min(1,dt*8));let hold=p.has&&!p.fear&&!(p.fall>0)&&p.pose!==17?p.has:null,po=hold?HOLD[hold][3]:p.fear&&p.way&&p.look<.5?3:p.pose;if(p.fall>0)po=5+clamp(Math.min((2.5-p.fall)*5,p.fall*1.6),0,1);
  const D=Math.hypot(p.x-ex,p.y+1-ey,p.z-ez);M.compose(V.set(p.x,p.y,p.z),Qt.setFromEuler(E.set(0,-p.yaw,0)),SC.setScalar(p.h));po=ease(p,po,dt,v,rate,p.fall>0||p.fear||p.look>.85?0:glance(p,dx,dz,d,10));
  if(D<260)p.near=crowd.put(p.wear,M,p.ph,p.a,po,D<REACH+(p.near?1.5:0),p);
  const k=hold;if(k&&props[k]&&D<90&&p.pk>.6){
   {const h=HOLD[k];M2.compose(V2.set(h[0],h[1]-.012*Math.cos(2*p.ph)*p.a,h[2]),Q2.setFromEuler(E2.set(k==='arm'?.10*Math.sin(p.ph)*p.a:0,k==='arm'?PI/2:0,0)),ONE)}
   props[k].setMatrixAt(cnt[k]++,M2.premultiply(M))}}
 crowd.end();for(const k in props){const o=props[k];o.count=cnt[k];o.visible=cnt[k]>0;o.instanceMatrix.needsUpdate=true}}
