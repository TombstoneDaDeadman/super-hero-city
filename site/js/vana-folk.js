// The people of Vanaheim: farmers. Men in green jerkins and tunics, women in rust-red dresses over cream linen, braids of red and blond hair.
// They eat in the feast hall, bring in the wheat, pick apples, load the cart, mend fish traps on the dock, work in the houses and walk the roads with their baskets.
import * as T from 'three';
import {RNG,C,clamp,lerp} from './util.js';
import {Crowd,v28,load,ease,loiter,glance,SKIN,GREY} from './wardrobe.js';
import {patch} from './shaders.js';
import {VK,c} from './vana-kit.js';
import {pl} from './player.js';
import * as Q from './vana-land.js';
const PI=Math.PI,R=RNG(1207),W=RNG(5519),OX=9600;
export const fetch=load;
const GREEN=['#4c6a35','#3f5c33','#5b7440','#48663f','#38502e'].map(C),RUST=['#8a3f2c','#7b3527','#98503a','#6f2f28'].map(C),EARTH=['#8b6a43','#6e5238','#a08050'].map(C),LINEN=['#d9ccb0','#cdbd9b','#e2d8c2'].map(C),HOSE=['#5a4836','#4a3d30','#6b5a44'].map(C),RED=['#a8512a','#b8622f','#c98a4a','#d6a864','#8f4526','#c07a3c','#7a4a2a'].map(C);
/** one villager. f: woman */
export function villager(R,f){const b=f?'f':'m',o={f,age:R()**1.5,bw:f?R.r(.96,1.08):R.r(1.02,1.18),belly:!f&&R.c(.3)?R.r(.2,.7):0,face:f?R.r(0,.4):R.r(.3,.8),pat:0,print:0,cloth:1,skin:SKIN[R.c(.86)?R.i(0,2):R.i(3,6)],leg:R.p(HOSE)},near=['head_'+b,'hand_'+b];let far;
 o.hair=o.age>.8?R.p(GREY):R.p(RED);
 if(f){near.push(R.p(['h_braid','h_braid','h_braid','h_long','h_bun','h_wavy']));o.top=R.c(.68)?R.p(RUST):R.c(.6)?R.p(GREEN):R.p(EARTH);o.acc=R.p(LINEN);if(R.c(.78)){near.push('a_apron');far='fa_apron'}else{near.push('a_gown');far='fa_gown'}}
 else{near.push(R.p(['h_braid','h_mane','h_mane','h_braid','h_short','h_part']));if(R.c(.75))near.push(o.age>.45&&R.c(.6)?'longbeard':'beard');o.top=R.c(.72)?R.p(GREEN):R.p([...EARTH,...RUST]);if(R.c(.72)){near.push('a_jerkin');far='fa_jerkin';o.acc=R.p(LINEN)}else{near.push('a_tunic');far='fa_tunic';o.acc=R.p(EARTH)}near.push('m_jeans','s_boot')}
 return{far,near,f,old:o.age>.8,v:v28(R(),o)}}
// ---- what they carry: a basket on the arm, an armful in front, a sheaf on the shoulder, a sickle ----
const box=(b,o)=>{b.home();return b.geo()};
const PROPS={
 arm(){const b=new VK();b.lathe(0,0,[[.12,-.36],[.155,-.27],[.175,-.18],[.185,-.16],[.165,-.15],[.13,-.24],[0,-.25]],12,c.wicker,0);b.tube([[-.165,-.17,0],[-.15,-.06,0],[-.08,.0,0],[0,.02,0],[.08,.0,0],[.15,-.06,0],[.165,-.17,0]],.013,5,c.wood,0,0,18);for(let i=0;i<7;i++)b.ball(Math.cos(i*2.4)*.085*(i?1:0),-.17,Math.sin(i*2.4)*.085*(i?1:0),.042,.04,.042,i%3?c.apple:c.apple2,0,0,7,5);return b.geo()},
 front(){const b=new VK();b.lathe(0,0,[[.16,-.12],[.20,.0],[.225,.12],[.24,.14],[.21,.15],[.18,.02],[0,.01]],14,c.wicker,0);for(const s of[-1,1])b.tube([[s*.23,.11,-.05],[s*.28,.16,-.03],[s*.28,.16,.03],[s*.23,.11,.05]],.014,5,c.wood,0,0,8);b.ball(0,.10,0,.19,.10,.19,c.straw,0,0,12,6);return b.geo()},
 sheaf(){const b=new VK();for(let i=0;i<70;i++){const a=i*2.4,r=.10*Math.sqrt(i/70),x=Math.cos(a)*r,y=Math.sin(a)*r;b.beam([x*1.5,y*1.5,.42],[x*.8,y*.8,0],.012,i%3?c.straw:c.dstraw,0);b.beam([x*.8,y*.8,0],[x*2.1+.02*Math.sin(i*5),y*2.1+.02*Math.sin(i*7),-.55-.05*Math.sin(i*3)],.013,i%4?c.straw:c.thatch,0)}b.beam([0,0,-.035],[0,0,.035],.19,c.dstraw,0);return b.geo()},
 sickle(){const b=new VK();b.beam([0,.05,0],[0,-.07,0],.026,c.wood,0);const P=[];for(let i=0;i<=8;i++){const a=-.4+i/8*3.2;P.push([0,-.10-.13+Math.cos(a)*-.13+.0,-.13*Math.sin(a)])}b.tube(P,.010,4,c.iron,0,0,14);return b.geo()}};
const propMat=patch(new T.MeshStandardMaterial({vertexColors:true}),'vaProp',{fc:'\n gR=.88;'}),props={};
/** where a thing hangs on its owner, metres to the right, up and back: the poses 23 to 28 of wardrobe.js hold still enough for that */
const HOLD={arm:[.275,.84,-.04,27],front:[0,1.13,-.40,25],sheaf:[.21,1.56,.10,24]};

export const folk=[];let crowd=null,where=()=>0;const NC=20,REACH=17;
export function* build(add,floorAt,{solids,jobs,seats}){where=floorAt;
 // what stands in the way, in a grid of 6 m
 const G=new Map(),K=(i,j)=>i*4096+j;for(const b of solids)for(let i=Math.floor((b.x0-OX)/6);i<=Math.floor((b.x1-OX)/6);i++)for(let j=Math.floor(b.z0/6);j<=Math.floor(b.z1/6);j++){const k=K(i,j);(G.get(k)||G.set(k,[]).get(k)).push(b)}yield;
 const free=(x,z,r)=>{const y=floorAt(x,z);for(let i=Math.floor((x-r)/6);i<=Math.floor((x+r)/6);i++)for(let j=Math.floor((z-r)/6);j<=Math.floor((z+r)/6);j++)for(const b of G.get(K(i,j))||[])if(x>b.x0-OX-r&&x<b.x1-OX+r&&z>b.z0-r&&z<b.z1+r&&b.y1>y+.5&&b.y0<y+1.9)return false;for(const [a,e] of[[r,0],[-r,0],[0,r],[0,-r]]){if(Math.abs(floorAt(x+a,z+e)-y)>.6)return false;if(Q.deep(x+a,z+e)&&floorAt(x+a,z+e)<=(Q.water(x+a,z+e)??-9)+.02)return false}return true};
 // those who walk: the ways of the land, with the room there is to the left and right
 const ways=[];for(const L of Q.LINES){const w={p:L.p,w:L.w*.72,L:[0]};for(let i=1;i<L.p.length;i++)w.L.push(w.L[i-1]+Math.hypot(L.p[i][0]-L.p[i-1][0],L.p[i][1]-L.p[i-1][1]));const n=Math.ceil(w.L.at(-1)),lo=[],hi=[];let last=0,cut=null;
  for(let i=0;i<=n;i++){const [x,z,nx,nz]=line(w,i),ok=o=>free(x+nx*o,z+nz*o,.32);let q=null;for(let k=0;k<=12&&q===null;k++)for(const s of[1,-1]){const o=last+s*k*.2;if(Math.abs(o)<=w.w+.6&&ok(o)){q=o;break}}if(q===null){lo.push(null);hi.push(null);if(i<3)continue;cut=i;break}let a=q,b=q;while(a-.25>=-w.w&&ok(a-.25))a-=.25;while(b+.25<=w.w&&ok(b+.25))b+=.25;last=(a+b)*.25;lo.push(a);hi.push(b);if((i&15)===0)yield}
  w.end=(cut?cut-1.5:n);w.s0=lo.findIndex(v=>v!==null);if(w.end-w.s0<9)continue;const N=lo.length,sm=(a,f)=>{const m=a.map((_,i)=>{let v=null;for(let k=-2;k<=2;k++){const q=a[clamp(i+k,0,N-1)];if(q!=null)v=v==null?q:f(v,q)}return v??0});return m.map((_,i)=>{let s=0;for(let k=-1;k<=1;k++)s+=m[clamp(i+k,0,N-1)];return s/3})};w.lo=sm(lo,Math.max);w.hi=sm(hi,Math.min);ways.push(w)}
 for(const [k,w] of ways.entries()){const l=w.end-w.s0,n=Math.max(l>14?1:0,Math.round(l/(k===0?17:27)));for(let i=0;i<n;i++)folk.push({way:w,s:w.s0+(i+R.r(.1,.9))/n*l,d:R.c(.5)?1:-1,u:R(),sp:R.r(.95,1.4),has:R.c(.62)?R.p(['arm','arm','front','sheaf']):null})}yield;
 const put=(x,z,yaw,o={})=>{folk.push({x,z,yaw,still:1,...o})};
 // those of the picture: the man at the cart, two at the foot of the stairs, a woman with a basket on the road, harvesters, pickers
 {const a=Q.CART;put(a.x+.55,a.z+1.35,.15,{f:0,pose:25,fix:1,load:1,like:'cart'})}
 {const s=k=>[Q.HALL.x+Math.sin(Q.HALL.a)*7.4+k*Math.cos(Q.HALL.a),Q.HALL.z+Math.cos(Q.HALL.a)*7.4-k*Math.sin(Q.HALL.a)],p=s(-1.3),q=s(-.1);put(p[0],p[1],PI/2+.3,{f:0,talk:1,like:'cart'});put(q[0],q[1],-PI/2+.3,{f:1,talk:1,like:'late'})}
 {const w=ways[0],i=w.L.findIndex((_,k)=>w.p[k][1]<67);folk.push({way:w,s:w.L[i],d:1,u:.85,sp:1.0,has:'arm',f:1,like:'late'})}
 for(const [x,z] of[[9.6,13.2],[13.4,12.6],[17.8,12.4],[21,8.6],[6.4,11],[24.2,-2],[11,9.9]])if(Q.inPoly(Q.FIELD,x,z)||free(x,z,.4))put(x,z,R.r(-.5,.5)+(x>20?-1:0),{pose:26,fix:1,reap:1});
 for(const [x,z,yaw,f] of[[-.5,22.6,-1.9,0],[4.7,17.9,-2.4,1],[-14,-8,.6,1],[-20,2,2.2,0]])if(free(x,z,.3))put(x,z,yaw,{pose:28,fix:1,f,h:f?1.0:1.06});
 for(const j of jobs){if(j.kind==='smith')put(j.x,j.z,j.yaw,{pose:23,fix:1,f:0});else if(j.kind==='fisher')put(j.x,j.z,j.yaw,{pose:20,fix:1,f:0,kneel:1});else put(j.x,j.z,j.yaw,{work:1,fix:1})}
 for(const s of seats)put(s[0],s[2],s[3],{ry:s[1]-.46,sit:1,fix:1,f:0});/* women serve at the tables; a long dress does not sit well on a bench */{const H=Q.HALL,co=Math.cos(H.a),si=Math.sin(H.a);for(const [u,v,yaw,has] of[[-1.5,-3.2,PI/2,'front'],[1.5,-7.4,-PI/2,'front'],[-1.4,-12.2,PI/2,null],[1.2,-13.6,-2.4,null],[.4,-14.4,.8,null],[4.7,-6.1,-PI/2,'arm']])put(H.x+u*co+v*si,H.z-u*si+v*co,PI-H.a-yaw,{f:1,has,talk:!has,fix:1,ry:H.y})}yield;
 // some stand together and talk
 const at_=[[5.6,72.5],[-31,72],[24,24],[31,-60],[18,-90],[-52,66],[46,-33],[-8,-82],[88,-36],[40,-82],[-56,-26],[1.5,113]];for(const [x,z] of at_){let X=x,Z=z,ok=free(X,Z,1);for(let k=0;k<14&&!ok;k++){X=x+R.r(-3,3);Z=z+R.r(-3,3);ok=free(X,Z,1)}if(!ok)continue;const n=R.i(2,3),u=R()*6;for(let j=0;j<n;j++){const b=u+j*2*PI/n+R.r(-.2,.2);put(X+Math.sin(b)*.62,Z-Math.cos(b)*.62,b+PI,{talk:1,has:R.c(.25)?'arm':null})}}
 for(const [i,p] of folk.entries()){const f=p.f??(p.has==='sheaf'?0:R.c(.5)?1:0);Object.assign(p,{i,yaw:p.yaw||0,y0:p.yaw||0,ph:R()*6,a:0,h:p.h||(f?R.r(.95,1.03):R.r(1.01,1.10)),fear:0,fall:0,t:0,look:R(),pose:p.pose||0,p0:p.pose||0});p.wear=villager(W,!!f);/* those in front look like the ones in the picture */if(p.like)for(;;){const w=p.wear=villager(W,p.like==='late');if(!w.old&&w.near.includes('h_braid')&&(p.like==='late'?w.far==='fa_apron'&&w.v[12]>w.v[13]*1.8:w.far==='fa_jerkin'&&w.v[13]>w.v[12]&&w.near.includes('beard')))break}if(p.wear.old)p.sp*=.82}
 crowd=new Crowd(folk.map(p=>({look:p.wear})),NC);add(crowd.group);yield;
 for(const k in PROPS){const n=folk.filter(p=>k==='sickle'?p.reap:p.load?k==='sheaf':p.has===k).length;if(!n)continue;const o=new T.InstancedMesh(PROPS[k](),propMat,n);o.frustumCulled=false;o.receiveShadow=true;o.castShadow=k!=='sickle';o.userData.dyn=1;props[k]=o;add(o)}}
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
  else if(p.p0){p.pose=p.p0;/* a pause now and then: a look up, hands on the hips */const q=(time*.035+p.look*9)%1;if(q>.86&&!p.kneel&&!p.load)p.pose=p.p0===26?12:0;turn(p.y0+(p.reap?.5*Math.sin(time*.11+p.i):0),2.5)}
  else if(p.work){const q=(time*.05+p.look*9)%1;p.pose=q<.55?25:q<.7?11:q<.85?0:15;turn(p.y0+(q>.55&&q<.85?.9:0),2.2)}
  else{p.pose=p.talk?(p.look<.25?11:10):loiter(p,dt);if(near&&d<4.5&&!p.fix)turn(Math.atan2(dx,-dz),3.5);else turn(p.y0,2.5)}
  if(pl.speed>14&&d<1.1&&Math.abs(up)<1.8&&!p.fall&&!p.sit){p.fall=2.5;p.fear=5}
  if(p.x==null)continue;
  const g=p.ry??where(p.x,p.z);p.y=p.y==null||Math.abs(p.y-g)>1.5?g:lerp(p.y,g,Math.min(1,dt*12));
  const rate=4.4+v*2;p.ph+=dt*(v?rate:0);p.a=lerp(p.a,v?(v>2.4?1.6:.5+v*.33):0,Math.min(1,dt*8));let hold=p.has&&!p.fear&&!(p.fall>0)&&p.pose!==17?p.has:null,po=hold?HOLD[hold][3]:p.fear&&p.way&&p.look<.5?3:p.pose;if(p.fall>0)po=5+clamp(Math.min((2.5-p.fall)*5,p.fall*1.6),0,1);
  const D=Math.hypot(p.x-ex,p.y+1-ey,p.z-ez);M.compose(V.set(p.x,p.y,p.z),Qt.setFromEuler(E.set(0,-p.yaw,0)),SC.setScalar(p.h));po=ease(p,po,dt,v,rate,p.fall>0||p.fear||p.reap||p.look>.85?0:glance(p,dx,dz,d,10));
  if(D<260)p.near=crowd.put(p.wear,M,p.ph,p.a,po,D<REACH+(p.near?1.5:0),p);
  const k=p.reap&&p.pose===26?'sickle':p.load?'sheaf':hold;if(k&&props[k]&&D<90&&p.pk>.6){
   if(k==='sickle'){const s=Math.sin(time*2.1+p.wear.v[3]*30);M2.compose(V2.set(.20-.10*s,.66,-.62+.05*s),Q2.setFromEuler(E2.set(-.5,.6*s,0)),ONE)}
   else if(p.load)M2.compose(V2.set(0,1.18,-.44),Q2.setFromEuler(E2.set(0,PI/2,0)),ONE);
   else{const h=HOLD[k];M2.compose(V2.set(h[0],h[1]-.012*Math.cos(2*p.ph)*p.a,h[2]),Q2.setFromEuler(k==='sheaf'?E2.set(-.22,.12,0):E2.set(k==='arm'?.10*Math.sin(p.ph)*p.a:0,k==='arm'?PI/2:0,0)),ONE)}
   props[k].setMatrixAt(cnt[k]++,M2.premultiply(M))}}
 crowd.end();for(const k in props){const o=props[k];o.count=cnt[k];o.visible=cnt[k]>0;o.instanceMatrix.needsUpdate=true}}
