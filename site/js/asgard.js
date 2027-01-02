// Asgard: a realm of its own, after Triune's picture. It is built the first time somebody goes there, and costs nothing while nobody does.
// Measures are metres in the realm's own axes (north, towards the palace, is -z). In the world it stands OX metres to the east of the city.
//   the landing (0,330) - the rainbow bridge - the great gate and the outer wall - the white bridge - the lower courts - the great stair - the hall and the palace
// Three states: 0 before the fall, 1 fallen, 2 healing. Pieces belong to a set, and a state shows certain sets.
import * as T from 'three';
import {C,RNG,clamp,lerp,smooth} from './util.js';
import {solid,unsolid,ramps} from './build.js';
import * as M from './shaders.js';
import * as X from './asgard-mat.js';
import {Kit,m,c,fine,V3,PI} from './asgard-kit.js';
import {SHAPE,NEAR} from './asgard-trim.js';
import {tree} from './props.js';
import {pl} from './player.js';
import * as F from './fx.js';
import * as Folk from './asgard-folk.js';
import {slices,warm} from './realm.js';
const {OX,A}=X;export {OX,X};
export const STATES=['Before the fall','Fallen','Healing'];
const SHOW={all:[1,1,1],gold:[1,0,0],broke:[0,1,1],fall:[0,1,0],alive:[1,0,1],heal:[0,0,1]};
const FIRST=M.PRESETS.length;
// the light of each state, in the same terms as the city's times of day
const dir=(az,el)=>{const a=az*PI/180,e=el*PI/180;return new V3(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))};
M.PRESETS.push(
 {name:STATES[0],zen:'#090f33',mid:'#2b3a7c',hor:'#f0bd84',glow:'#ffb566',cloud:'#e8b78e',sun:dir(251,27),si:4.5,sc:'#ffd8ac',hemi:1.7,hs:'#a4b0e0',hg:'#b8976c',night:.58,lit:.5,exp:1.16,fog:.00045},
 {name:STATES[1],zen:'#070a14',mid:'#252a38',hor:'#5b4a48',glow:'#e0562c',cloud:'#454854',sun:dir(14,38),si:1.9,sc:'#ff9a78',hemi:1.35,hs:'#8d99b8',hg:'#4d4340',night:.66,lit:.1,exp:1.62,fog:.00095},
 {name:STATES[2],zen:'#3a63a6',mid:'#93aed6',hor:'#ffdcc0',glow:'#ffc9a0',cloud:'#fff0e2',sun:dir(112,17),si:4.6,sc:'#ffd2a2',hemi:2,hs:'#b9c8ea',hg:'#a88f78',night:.2,lit:.3,exp:1.2,fog:.0005});
export const group=new T.Group();group.position.x=OX;group.visible=false;
export const S={ready:false,state:0,from:0,k:1,on:false,back:null,note:null};
// ---- the lie of the land ----
const RW=234,WC=-60,wallA=Math.acos((58-WC)/246); // the wall runs on a circle round (0,WC)
const Y={gate:14,walk:36,court:2,ter:6.4,hall:26,spur:-4};
const arc=(R,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=lerp(a0,a1,i/n);return[Math.sin(a)*R,WC+Math.cos(a)*R]});
// Use the same outline for pavement, retaining walls and movement. Extend
// through the gate tunnel and meet both bridge ends along straight edges.
const gateAngle=Math.asin(24/246);
const GATE=[...arc(246,-wallA,-gateAngle,18),[-24,192],[24,192],...arc(246,gateAngle,wallA,18)];
const landingAngle=Math.asin(7.8/30);
const LANDING=arc(30,-PI+landingAngle,PI-landingAngle,56).map(([x,z])=>[x,z-WC+330]);
const COURT=[[-78,-42],[78,-42],[112,-74],[112,-218],[84,-250],[-84,-250],[-112,-218],[-112,-74]],HALL=[[-92,-248],[92,-248],[122,-278],[122,-404],[94,-432],[-94,-432],[-122,-404],[-122,-278]],SPUR=[[-190,-128],[-150,-124],[-150,-92],[-190,-90],[-204,-109]];
const inP=(P,x,z)=>{let k=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])k=!k}return k};
const CROSSINGS=[-168,-113];
const AV=13,CAN={x0:21,x1:58,z0:-104,z1:-52,y:.25}; // half the avenue; the canal
/** flights of steps from the avenue up to the terraces: side, z at the foot, z at the top */
const STEPS=[[-1,-66,-76],[-1,-150,-140],[1,-124,-134],[1,-186,-176]],SW=4.4;
const STAIR={w:16,z0:-198,z1:-248};
const OUT=-1e3;
// Islands spawn up to 1500 m from (0,-150), plus outlying houses and rock.
export const FLIGHT_RADIUS=1750;
/** height of the ground of the realm at a point in its own axes; far below where there is none */
export function level(x,z){
 if(inP(HALL,x,z))return Y.hall;
 if(inP(COURT,x,z)){const ax=Math.abs(x);
  if(ax<STAIR.w&&z<STAIR.z0)return lerp(Y.court,Y.hall,clamp((STAIR.z0-z)/(STAIR.z0-STAIR.z1),0,1));
  if(ax<AV)return Y.court;
  for(const [s,a,b]of STEPS){const q=x*s;if(q>=AV&&q<AV+SW&&z<Math.max(a,b)&&z>Math.min(a,b))return lerp(Y.court,Y.ter,(z-a)/(b-a))}
  if(x>=AV&&z>CAN.z0&&z<CAN.z1)return x<CAN.x0?Y.court:x<CAN.x1?-.7:Y.ter;
  if(z>-50&&ax<AV+6)return Y.court;return Y.ter}
 if(inP(SPUR,x,z))return Y.spur;
 if(z>=58&&z<=192&&inP(GATE,x,z))return Y.gate;
 if(z>=300&&z<=360&&inP(LANDING,x,z))return Y.gate;
 return Math.max(rootTop(x,z),islandTop(x,z))}
// ---- roots of Yggdrasil: [points, radius at the start, radius at the end] ----
const ROOTS=[[[[-520,-120,40],[-430,-58,-20],[-345,-26,-76],[-280,-20.5,-108],[-215,-20,-112],[-172,-34,-150],[-150,-70,-230]],22,15],
 [[[-640,-190,-420],[-430,-60,-330],[-300,60,-330],[-215,112,-430],[-130,70,-560],[-60,-30,-640],[0,-150,-700]],34,24],
 [[[-300,-190,-60],[-262,-70,-60],[-232,-22,-96],[-205,-16,-120],[-180,-26,-104],[-150,-60,-70],[-120,-130,-30]],8,6],
 [[[560,-200,-240],[400,-70,-330],[270,40,-420],[170,30,-560],[90,-60,-660]],26,20],[[[-420,-160,-230],[-330,-52,-170],[-255,-20,-138],[-206,-26,-140],[-150,-80,-160]],7,5]];
const tubes=ROOTS.map(([P,a,b])=>{const v=new T.CatmullRomCurve3(P.map(p=>new V3(...p))),n=160,L=[];for(let i=0;i<=n;i++){const p=v.getPointAt(i/n);L.push([p.x,p.y,p.z,lerp(a,b,i/n)])}return L});
const bulge=(f,a,r)=>r*(1+.07*Math.sin(a*3+f*9)+.05*Math.sin(a*7-f*23)+.035*Math.sin(f*70+a*2));
function rootTop(x,z){if(x>-196||x<-350||z>-40||z<-160)return OUT;let best=1e9,y=OUT;for(const p of tubes[0]){const d=Math.hypot(p[0]-x,p[2]-z);if(d<best){best=d;y=d<p[3]*.62?p[1]+Math.sqrt(p[3]*p[3]-d*d):OUT}}return y}
export const ground=(x,z)=>level(x-OX,z);
/** the same with the bridges, for those who walk by themselves */
export function floorAt(x,z){if(Math.abs(x)<7.2&&z>-42&&z<58)return lerp(Y.court,Y.gate,(z+42)/100);if(x<-112&&x>-150&&Math.abs(z+108)<4)return lerp(Y.ter,Y.spur,(-112-x)/38);if(Math.abs(x)<7.8&&z>=192&&z<=LANDING[0][1])return Y.gate;const y=level(x,z);return y<OUT+1?0:y}

// ---- pieces ----
const parts=new Map();
/** the Builder for a set and a place; the realm is cut into tiles so that what is behind you is not drawn */
const g=(x,z,set='all',mat='s')=>{const k=set+mat+Math.floor((x+45)/90)+'_'+Math.floor((z+45)/90);let b=parts.get(k);if(!b)parts.set(k,b={k:new Kit(),set,mat}),b.k.set=set;return b.k.home()};
const solids=[],slopes=[];
const S3=(set,x0,y0,z0,x1,y1,z1)=>solids.push({set,o:{x0:Math.min(x0,x1)+OX,x1:Math.max(x0,x1)+OX,y0,y1,z0:Math.min(z0,z1),z1:Math.max(z0,z1)}});
const SP=(set,P,y0,y1)=>{let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]}const L=(a>0?P:[...P].reverse()).map(p=>[p[0]+OX,p[1]]),x=L.map(p=>p[0]),z=L.map(p=>p[1]);solids.push({set,o:{x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z),y0,y1,poly:L}})};
const round=(x,z,r,n=8)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*2*PI)*r,z+Math.sin(i/n*2*PI)*r]);
const slope=(set,x0,z0,x1,z1,axis,a,b)=>slopes.push({set,o:{x0:x0+OX,x1:x1+OX,z0,z1,axis,a,b}});
const fires=[],lamps=[],rooms=[],inst={lamp:[],guard:[],tree:[],bush:[],crate:[],pine:[],tower:[[],[],[],[]],rock:[],house:[],tuft:[]},falls=[],R=RNG(77);
export const spots={};// named places: [x, y, z, way you look]
/** a frame for things built facing +z and then turned by quarter turns (0: +z, 1: +x, 2: -z, 3: -x) */
function frame(cx,cy,cz,q){const co=[1,0,-1,0][q],si=[0,1,0,-1][q],pt=(x,z)=>[cx+x*co+z*si,cz-x*si+z*co];return{pt,cy,b:(set='all')=>g(cx,cz,set).at(cx,cy,cz,q*PI/2),box:(set,x0,y0,z0,x1,y1,z1)=>{const a=pt(x0,z0),b=pt(x1,z1);S3(set,a[0],cy+y0,a[1],b[0],cy+y1,b[1])},put:(x,y,z)=>{const p=pt(x,z);return[p[0],cy+y,p[1]]}}}
function roofSolids(fr,set,along,across,base,rise,turn=false){
 const n=Math.ceil(rise/.8);
 for(let i=0;i<n;i++){
  const u=across*(1-(i+.5)/n),x=turn?u:along,z=turn?along:u;
  fr.box(set,-x,base+rise*i/n,-z,x,base+rise*(i+1)/n,z)
 }
}
const post=(set,x,y,z,r,h)=>S3(set,x-r,y,z-r,x+r,y+h,z+r);

/* the builders stop at every yield, so that a frame can be drawn in between: see realm.js */
function* land(){
 // tops
 const top=(P,y,e,col=c.pave,k=m.pave)=>g(0,(P[0][1]+P[P.length>>1][1])/2).prism(P,y-.4,y,col,k,e,true,false,false);
 top(GATE,Y.gate,2);top(HALL,Y.hall,2);top(SPUR,Y.spur,0,c.dark);
 const cr=g(0,-140);const flat=(x0,z0,x1,z1,y,e,col=c.pave,k=m.pave)=>cr.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],col,k,e);
 flat(-AV,STAIR.z0,AV,-42,Y.court,3);flat(-AV-6,-50,-AV,-42,Y.court,0);flat(AV,-50,AV+6,-42,Y.court,0);flat(AV,CAN.z0,CAN.x0,CAN.z1,Y.court,0);
 // the terraces: everything of the courts that is not avenue, canal or steps
 for(const s of[-1,1]){const cut=STEPS.filter(q=>q[0]===s).map(q=>[Math.min(q[1],q[2]),Math.max(q[1],q[2])]);const zs=[-250,-218,STAIR.z0,...cut.flat(),CAN.z0,CAN.z1,-74,-50,-42].sort((a,b)=>a-b);
  for(let i=0;i<zs.length-1;i++){const a=zs[i],b=zs[i+1],mid=(a+b)/2;if(b-a<.01)continue;const far=z=>{const e=z>-74?lerp(112,78,(z+74)/32):z<-218?lerp(112,84,(-218-z)/32):112;return e};let x=AV;if(mid<STAIR.z0)x=STAIR.w;else if(mid>-50)x=AV+6;else if(cut.some(q=>mid>q[0]&&mid<q[1]))x=AV+SW;if(s>0&&mid>CAN.z0&&mid<CAN.z1)x=CAN.x1;
   const q=[[s*x,Y.ter,b],[s*far(b),Y.ter,b],[s*far(a),Y.ter,a],[s*x,Y.ter,a]];if(s<0)q.reverse();const n=Math.max(1,Math.round((far(mid)-x)/40));g(s*50,mid).quad(...q,c.pave,m.pave,0)}}
 // round landing
 g(0,330).prism(LANDING,Y.gate-.4,Y.gate,c.pave,m.pave,1,true,false,false);
 // cliffs: ragged rings of rock that go down into the cloud
 const cliff=(P,y,masonry,closed=true)=>{const Q=[];const n=P.length;for(let i=0;i<(closed?n:n-1);i++){const a=P[i],b=P[(i+1)%n];
   // Break the court frontage precisely at the two cheeks of the avenue.
   if(P===COURT&&i===0){
    const cuts=[a[0],-AV-6,AV+6,b[0]];
    for(let k=0;k<cuts.length-1;k++){
     const x=cuts[k],end=cuts[k+1];
    for(let j=0;j<12;j++)Q.push([lerp(x,end,j/12),-42])}continue}
   const L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.round(L/5));for(let j=0;j<k;j++)Q.push([lerp(a[0],b[0],j/k),lerp(a[1],b[1],j/k)])}const N=Q.length,rows=[0,-3,-7,-12,-18,-26,-36,-48,-62,-80,-104],b=new Kit(),h=(a,b,d)=>{const s=Math.sin(a*.131+b*.093+d*.21)*Math.cos(b*.117-a*.071+d*.13);return s+.6*Math.sin(a*.37+d*.31)*Math.cos(b*.41+d*.17)+.35*Math.sin(a*.93-b*.77+d*.9)};
  let cx=0,cz=0;for(const p of Q){cx+=p[0]/N;cz+=p[1]/N}const pos=[],ix=[];for(const [r,d] of rows.entries())for(let i=0;i<N;i++){const p=Q[i],a=Q[(i+N-1)%N],e=Q[(i+1)%N];let nx=e[1]-a[1],nz=-(e[0]-a[0]);const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;if(nx*(p[0]-cx)+nz*(p[1]-cz)<0){nx=-nx;nz=-nz}const D=-d,o=r<1?0:Math.min(D,14)*.10+h(p[0],p[1],D)*Math.min(4.6,D*.22)+Math.max(0,D-30)*.05-Math.max(0,D-60)*.30;const st=Math.round(D/6)*.35;pos.push(p[0]+nx*(o+st),y-masonry+d,p[1]+nz*(o+st))}
  for(let r=0;r<rows.length-1;r++)for(let i=0;i<N;i++){const j=(i+1)%N,a=r*N+i,b2=r*N+j,d=(r+1)*N+i,e=(r+1)*N+j;ix.push(a,b2,d,b2,e,d)}
  const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pos,3));/* which way round? */let ar=0;for(let i=0;i<N;i++){const p=Q[i],q=Q[(i+1)%N];ar+=p[0]*q[1]-q[0]*p[1]}if(ar<0)for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];ge.setIndex(ix);ge.computeVertexNormals();const nn=ge.attributes.normal;
  const bl=g(cx,cz);const o=bl.p.length/3;for(let i=0;i<pos.length;i+=3)bl.v(pos[i],pos[i+1],pos[i+2],nn.array[i],nn.array[i+1],nn.array[i+2],c.cliff,m.cliff,0);for(const i of ix)bl.i.push(i+o);
  if(masonry)for(let i=0;i<N;i++){const p=Q[i],q=Q[(i+1)%N],f=g(p[0],p[1]);const [a,b]=ar>0?[q,p]:[p,q];const top=P===COURT&&a[1]===-42&&b[1]===-42&&Math.abs(a[0]+b[0])<2*(AV+6)?Y.court:y;
   f.quad([a[0],y-masonry-.6,a[1]],[b[0],y-masonry-.6,b[1]],[b[0],top,b[1]],[a[0],top,a[1]],c.stone,m.wall)}};
 yield;cliff(GATE,Y.gate,5);yield;cliff(COURT,Y.ter,9);yield;cliff(HALL,Y.hall,20);yield;cliff(SPUR,Y.spur,0);yield;cliff(LANDING,Y.gate,3);
 for(const [x,z,s] of[[0,-560,1.5],[-150,-600,1.2],[160,-590,1.2],[-168,-345,.62]])inst.rock.push([x,s>1?-34:-46,z,[86*s,62*s,80*s],x*.01]);
}
/** edges you should not walk over by accident: a balustrade that can be jumped */
const rail=(a,b,set='all',h=1.05)=>{const L=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(1,Math.round(L/26));for(let i=0;i<n;i++){const p=a.map((v,k)=>lerp(v,b[k],i/n)),q=a.map((v,k)=>lerp(v,b[k],(i+1)/n));g((p[0]+q[0])/2,(p[2]+q[2])/2,set).rail(p,q,h)}
 const s=Math.abs(b[1]-a[1])>.1?Math.max(1,Math.ceil(L/1.2)):1;if(Math.min(Math.abs(b[0]-a[0]),Math.abs(b[2]-a[2]))<.05)for(let i=0;i<s;i++){const p=a.map((v,k)=>lerp(v,b[k],i/s)),q=a.map((v,k)=>lerp(v,b[k],(i+1)/s));S3(set,Math.min(p[0],q[0])-.17,Math.min(p[1],q[1])-.4,Math.min(p[2],q[2])-.17,Math.max(p[0],q[0])+.17,Math.max(p[1],q[1])+h+.1,Math.max(p[2],q[2])+.17)}else{const nx=-(b[2]-a[2])/L*.17,nz=(b[0]-a[0])/L*.17;SP(set,[[a[0]+nx,a[2]+nz],[b[0]+nx,b[2]+nz],[b[0]-nx,b[2]-nz],[a[0]-nx,a[2]-nz]],Math.min(a[1],b[1])-.4,Math.max(a[1],b[1])+h+.1)}};
/** steps that are drawn and stood on (each shows only its own tread and riser: stone hidden inside stone still costs its full price); the ground itself is the smooth slope */
function steps(b,x0,x1,z0,z1,y0,y1,col=c.stone){
 const n=Math.round((y1-y0)/.24),royal=x1-x0===2*STAIR.w;
 // Split each tread and riser at the inlays, so the runner casts no
 // extra layer of shadows and cannot shimmer from the far end of the road.
 const strips=royal?[
  [x0,-7.5,col,m.pave],[-7.5,-7.28,c.gold,m.gold],[-7.28,-4.4,c.cream,m.marble],
  [-4.4,-4.12,c.gold,m.gold],[-4.12,-3.7,c.blue,m.marble],[-3.7,-3.58,c.gold,m.gold],
  [-3.58,3.58,c.red,m.cloth],[3.58,3.7,c.gold,m.gold],[3.7,4.12,c.blue,m.marble],
  [4.12,4.4,c.gold,m.gold],[4.4,7.28,c.cream,m.marble],[7.28,7.5,c.gold,m.gold],[7.5,x1,col,m.pave]
 ]:[[x0,x1,col,m.pave]];
 let prev=y0;
 for(let i=0;i<n;i++){
  const a=lerp(z0,z1,i/n),e=lerp(z0,z1,(i+1)/n),y=i===n-1?y1:lerp(y0,y1,(i+.62)/n);
  const lo=Math.min(a,e),hi=Math.max(a,e);
  b.box(x0,y0,lo,x1,y,hi,col,m.wall,0,'btns');
  for(const [l,r,c0,k] of strips){
   const u=e<a?l:r,v=e<a?r:l;
   b.quad([l,y,hi],[r,y,hi],[r,y,lo],[l,y,lo],c0,k);
   b.quad([u,prev,a],[v,prev,a],[v,y,a],[u,y,a],c0,k)
  }
  prev=y
 }
}

// ---- the outer wall ----
function* wall(){const seg=3*PI/180,Wi=RW,Wo=RW+12,P=(a,r)=>[Math.sin(a)*r,WC+Math.cos(a)*r];
 const bad=[-9,-10,-11];// where the Ut-Gar broke through, seen from the bridge
 for(let i=-20;i<20;i++){yield;const a0=i*seg,a1=a0+seg,am=(a0+a1)/2;if(Math.abs(am)<5.4*PI/180)continue;const hole=bad.includes(i);
  for(const set of hole?['gold','broke']:['all']){const [mx,mz]=P(am,RW+6),b=g(mx,mz,set),ip=P(a0,Wi),iq=P(a1,Wi),op=P(a0,Wo),oq=P(a1,Wo),H=set==='broke'?[23,17,25][bad.indexOf(i)]:Y.walk;
   const f=(p,q,y0,y1,col,k,e=0)=>b.quad([p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]],col,k,e);
   const lower=P(a0,Wo+1.6),lq=P(a1,Wo+1.6);b.quad([lower[0],Y.gate-6,lower[1]],[lq[0],Y.gate-6,lq[1]],[oq[0],Y.gate+7,oq[1]],[op[0],Y.gate+7,op[1]],c.stone,0);f(op,oq,Y.gate+7,H,c.stone,0);f(iq,ip,Y.gate,H,c.stone,0);
   if(set==='broke'){/* torn top */for(let k=0;k<7;k++){const x=lerp(ip[0],oq[0],R()),z=lerp(ip[1],oq[1],R()),s=1.5+R()*2.6;g(x,z,set).at(x,H-.4+R()*1.2,z,R()*6,1,R()*.8,R()*.8).box(-s,-s*.7,-s*.6,s,s*.7,s*.6,c.pale,m.rubble,0,'')}b.home();b.quad([ip[0],H,ip[1]],[op[0],H,op[1]],[oq[0],H,oq[1]],[iq[0],H,iq[1]],c.dark,m.rubble);
    for(let k=0;k<20;k++){const t=R(),o=R.c(.5)?1:-1,[x,z]=P(lerp(a0,a1,t),RW+6+o*(7+R()*9)),s=.5+R()*R()*2.6;if(o>0&&R()<.5)continue;g(x,z,set).at(x,Y.gate+s*.35,z,R()*6,1,R(),R()).box(-s,-s*.6,-s*.7,s,s*.6,s*.7,c.stone,m.rubble,0,'');if(s>1&&o<0)S3(set,x-s*.8,Y.gate-1,z-s*.8,x+s*.8,Y.gate+s*.8,z+s*.8)}}
   else{b.quad([ip[0],H,ip[1]],[op[0],H,op[1]],[oq[0],H,oq[1]],[iq[0],H,iq[1]],c.pave,m.pave,0);
    const o1=P(a0,Wo+.35),o2=P(a1,Wo+.35),i1=P(a0,Wi-.35),i2=P(a1,Wi-.35);for(const [p,q,r,s] of[[o1,o2,op,oq],[i2,i1,iq,ip]]){f(p,q,H-4.4,H-3.2,c.gold,m.knot,H-4.4);b.quad([p[0],H-3.2,p[1]],[q[0],H-3.2,q[1]],[s[0],H-2.6,s[1]],[r[0],H-2.6,r[1]],c.stone,0);b.quad([r[0],H-4.9,r[1]],[s[0],H-4.9,s[1]],[q[0],H-4.4,q[1]],[p[0],H-4.4,p[1]],c.stone,0)}
    // parapet and merlons
    const w=(r0,r1,y0,y1,e0,e1,col=c.stone,k=0)=>{const A=P(e0,r0),B=P(e1,r0),D=P(e1,r1),E=P(e0,r1);b.prism([A,B,D,E],y0,y1,col,k)};w(Wo-1,Wo+.2,H,H+1.0,a0,a1);for(const t of[.06,.56])w(Wo-1,Wo+.2,H+1,H+2.5,lerp(a0,a1,t),lerp(a0,a1,t+.30)),w(Wo-1.15,Wo+.35,H+2.5,H+2.72,lerp(a0,a1,t-.015),lerp(a0,a1,t+.315),c.gold,m.gold);
    const st=Math.abs(Math.abs(am)*180/PI-20.6)<2.2;if(!st){b.rail([ip[0],H,ip[1]],[iq[0],H,iq[1]],1);const A=P(a0,Wi-.1),B=P(a1,Wi-.1),D=P(a1,Wi+.3),E=P(a0,Wi+.3);SP(set,[A,B,D,E],H-.5,H+1.1)}
    {const A=P(a0,Wo-1),B=P(a1,Wo-1),D=P(a1,Wo+.2),E=P(a0,Wo+.2);SP(set,[A,B,D,E],H-.5,H+1);for(const t of[.06,.56])SP(set,[P(lerp(a0,a1,t),Wo-1),P(lerp(a0,a1,t+.3),Wo-1),P(lerp(a0,a1,t+.3),Wo+.2),P(lerp(a0,a1,t),Wo+.2)],H+1,H+2.6)}
    // blind arches along the inner face
    b.at(...[(ip[0]+iq[0])/2,Y.gate,(ip[1]+iq[1])/2],am+PI);const h={x:0,w:6.4,h:13.5};b.trim(h,.02,c.stone,0,.7,.5);b.trim(h,.4,c.gold,m.gold,.16,.18);b.pane(h,.03,c.dark,0);b.pane({x:0,w:1.5,h:4.4,y:5},.1,c.gold,m.glass,1);b.trim({x:0,w:1.5,h:4.4,y:5},.08,c.gold,m.gold,.2,.12);b.row('corbel',[-6,H-Y.gate-4.95,0],[6,H-Y.gate-4.95,0],1.5,1.7);if(i%2)b.banner(0,11.4,.62,2,6.6,i%4?c.blue:c.red);b.home()}
   SP(set,[ip,iq,lq,lower],Y.gate-6,Y.gate+7);SP(set,[ip,iq,oq,op],Y.gate+7,H)}}
 // towers on the outer side
 for(const d of[-50,-34,-18,18,34,50]){yield;const a=d*PI/180,[x,z]=P(a,RW+17),b=g(x,z),bk=d===-34;const T0=bk?['gold','broke']:['all'];b.lathe(x,z,[[10,-6],[9,10],[8.6,30]],20,c.stone,0,9);for(const set of T0){const q=g(x,z,set),t=set==='broke'?43:56;q.lathe(x,z,[[8.6,30],[8.6,t]],20,c.stone,0,9);if(set!=='broke'){q.lathe(x,z,[[8.6,50.4],[9.0,50.8],[9.0,52],[8.6,52.2]],20,c.gold,m.knot,-9);q.lathe(x,z,[[8.6,54],[10,56],[10,58.2],[9.2,58.2]],20,c.stone,0,9);q.lathe(x,z,[[10.6,57.6],[7,66],[3.4,78],[.4,97]],20,c.slate,m.roof,8);q.lathe(x,z,[[10.7,57.4],[10.8,57.9]],20,c.gold,m.gold);q.lathe(x,z,[[.42,96],[.7,97],[.1,104]],8,c.gold,m.gold);for(let k=0;k<8;k++){const w=k*PI/4;q.at(x+Math.sin(w)*8.55,44,z+Math.cos(w)*8.55,w);const h={x:0,w:1.7,h:4.6,y:0};q.pane(h,.12,c.gold,m.glass);q.trim(h,.08,c.gold,m.gold,.28,.22);q.home()}}else for(let k=0;k<16;k++){const w=R()*6.28,s=1+R()*2;q.at(x+Math.cos(w)*7.4,43+R()*2,z+Math.sin(w)*7.4,w,1,R(),R()).box(-s,-s,-s*.7,s,s,s*.7,c.stone,m.rubble,0,'');q.home()}SP(set,round(x,z,9,12),-20,t+(set==='broke'?0:2));if(set!=='broke')SP(set,round(x,z,4.5,8),58,80)}}
 for(const s of[-1,1]){const [x,z]=P(s*62*PI/180,RW+5),b=g(x,z);b.lathe(x,z,[[14,-20],[12.6,10],[12,41],[13.4,43.4],[13.4,46],[12.4,46]],24,c.stone,0,12.4);b.prism(round(x,z,13,24),45,46,c.pave,m.pave);b.lathe(x,z,[[12.1,37],[12.5,37.4],[12.5,38.6],[12.1,39]],24,c.gold,m.knot,-12.4);SP('all',round(x,z,12.6,16),-30,46);for(let k=0;k<12;k++){const w=k*PI/6;b.at(x+Math.cos(w)*12.7,46,z+Math.sin(w)*12.7,-w).box(-.5,0,-1.4,.5,1.7,1.4,c.stone,0).home()}fires.push([x,47.2,z,3.2,5]);b.lathe(x,z,[[.6,46],[.5,46.6],[2.1,47.5],[2.2,47.8],[1.7,47.6],[0,47.1]],14,c.gold,m.gold)}
 yield;// the gatehouse
 const b=g(0,180),W=48,z0=168,z1=192,ar={x:0,w:12,h:18.5};for(const [z,q] of[[z1,0],[z0,PI]]){b.at(0,Y.gate,z,q);b.arches(W,Y.walk-Y.gate,.9,[ar,{x:-16.2,w:3,h:9,y:4},{x:16.2,w:3,h:9,y:4}],c.stone,0,0,0,-.9);b.trim(ar,.02,c.gold,m.gold,.9,.45);b.trim({x:0,w:14.4,h:19.7},.02,c.stone,0,.7,.25);for(const x of[-16.2,16.2]){b.pane({x,w:3,h:9,y:4},-.4,c.gold,m.glass);b.trim({x,w:3,h:9,y:4},0,c.gold,m.gold,.35,.2)}b.box(-W/2-.3,17.6,0,W/2+.3,18.8,.35,c.gold,m.knot,Y.gate+17.6,'n');for(const x of[-10,10]){b.box(x-1,0,0,x+1,21,.9,c.stone,0);b.box(x-1.2,20.6,-.1,x+1.2,21.4,1.1,c.gold,m.gold)}b.crest(0,20.3,.5,1.3);b.banner(-13,17.2,.5,2.6,10);b.banner(13,17.2,.5,2.6,10);b.home()}
 // Reveal faces point into the passage. The shell has no open backs.
 for(const s of[-1,1]){
  const x=s*6;
  b.box(x,Y.gate,z0+.9,s*24,Y.gate+12.5,z1-.9,c.stone,m.wall,0,s<0?'btwns':'btens');
  for(const z of[171,180,189]){
   b.box(x-s*.23,Y.gate,z-.42,x,Y.gate+12.5,z+.42,c.pale,m.marble);
   S3('all',x-s*.23,Y.gate,z-.42,x,Y.gate+12.5,z+.42);
   b.box(x-s*.28,Y.gate+1,z-.45,x,Y.gate+2,z+.45,c.gold,m.knot,Y.gate+1);
  }
 }
 for(let i=0;i<10;i++){const a0=i/10*PI,a1=(i+1)/10*PI;b.quad([Math.cos(a1)*6,Y.gate+12.5+Math.sin(a1)*6,z0],[Math.cos(a0)*6,Y.gate+12.5+Math.sin(a0)*6,z0],[Math.cos(a0)*6,Y.gate+12.5+Math.sin(a0)*6,z1],[Math.cos(a1)*6,Y.gate+12.5+Math.sin(a1)*6,z1],c.gold,i%2?m.gold:0)}
 b.quad([-24,Y.walk,z1],[24,Y.walk,z1],[24,Y.walk,z0],[-24,Y.walk,z0],c.pave,m.pave);for(const s of[-1,1])b.quad(...(s>0?[[24,-6,z1],[24,-6,z0],[24,Y.walk,z0],[24,Y.walk,z1]]:[[-24,-6,z0],[-24,-6,z1],[-24,Y.walk,z1],[-24,Y.walk,z0]]),c.stone,0);b.quad([-24,-6,z1],[24,-6,z1],[24,Y.gate-5,z1],[-24,Y.gate-5,z1],c.stone,0);
 S3('all',-24,-30,z0,-6,Y.walk,z1);S3('all',6,-30,z0,24,Y.walk,z1);
 for(let i=-12;i<12;i++){
  const x=i*.5;
  S3('all',x,Y.gate+12.5+Math.sqrt(36-(x+.25)**2),z0,x+.5,Y.walk,z1)
 }
 S3('all',-6,-30,z0,6,Y.gate,z1);
 for(let x=-22;x<=22;x+=4){if(Math.abs(x)<1)continue;b.box(x-1.2,Y.walk,z1-1,x+1.2,Y.walk+2.4,z1+.2,c.stone,0);b.box(x-1.35,Y.walk+2.4,z1-1.15,x+1.35,Y.walk+2.62,z1+.35,c.gold,m.gold,0,'')}b.box(-24,Y.walk,z1-1,24,Y.walk+1,z1+.2,c.stone,0);S3('all',-24,Y.walk,z1-1,24,Y.walk+1,z1+.2);rail([-24,Y.walk,z0+.2],[24,Y.walk,z0+.2]);
 // two gate towers with gold crowns and dragons
 for(const s of[-1,1]){yield;const x=s*24,z=193;b.taper(x,z,8,8,7.2,7.2,-20,62,c.stone,0);b.box(x-7.7,50,z-7.7,x+7.7,51.2,z+7.7,c.gold,m.knot,50,'');b.taper(x,z,7.2,7.2,8.6,8.6,60,62.6,c.stone,0);b.box(x-8.6,62.6,z-8.6,x+8.6,64,z+8.6,c.stone,0);b.taper(x,z,9.2,9.2,.3,.3,64,92,c.slate,m.roof);for(const [q,w] of[[s>0?1:3,0],[0,1],[2,1]]){b.at(x,Y.walk,z,q*PI/2);const h={x:0,w:2.4,h:9,y:2.6};b.pane(h,7.66,c.gold,m.glass);b.trim(h,7.6,c.gold,m.gold,.4,.35);b.crest(0,17.7,7.75,1.5);b.home()}for(const [X,Z] of[[-1,1],[1,1],[1,-1],[-1,-1]])b.dragon(x+X*8.6,62.6,z+Z*8.6,X*.707,Z*.707,1.3);b.taper(x,z,.35,.35,0,0,92,102,c.gold,m.gold);b.taper(x,z,5.4,5.4,8,8,-68,-20,c.dark,m.wall);
  b.box(x-8.4,-20,z-8.4,x+8.4,-18.4,z+8.4,c.gold,m.knot,-20,'');
  S3('all',x-7.6,-35,z-7.6,x+7.6,64,z+7.6);
  for(let j=0;j<14;j++){
   const r=lerp(9.2,.3,(j+.5)/14);
   S3('all',x-r,64+j*2,z-r,x+r,66+j*2,z+r)
  }}
 // the doors: open wide before the fall, one torn off after it
 const door=(k,x,z,ry,tilt=0)=>{k.at(x,Y.gate,z,ry,1,tilt);k.box(0,0,-.25,5.8,12.4,.25,c.deep,m.gold,0,'');for(const f of[-.3,.3])for(let i=0;i<4;i++)k.box(.3,1+i*3,f-.05,5.5,2.2+i*3,f+.05,c.gold,m.knot,Y.gate+1+i*3,'');k.home()};
 door(g(0,180),-5.9,z0-.6,PI*.5+.35);S3('all',-8.6,Y.gate,z0-6.2,-6,Y.gate+12.4,z0);door(g(0,180,'gold'),5.9,z0-.6,PI*.5-.35);door(g(0,180,'heal'),5.9,z0-.6,PI*.5-.35);S3('alive',6,Y.gate,z0-6.2,8.6,Y.gate+12.4,z0);door(g(0,180,'fall'),2,z0-9,.5,-PI/2+.06);
 // stairs up to the walk
 for(const s of[-1,1]){yield;const x0=30,x1=76,za=151,zb=157,n=80,b=g(s*53,154);slope('all',Math.min(s*x0,s*x1),za,Math.max(s*x0,s*x1),zb,'x',s>0?Y.gate:Y.walk,s>0?Y.walk:Y.gate);for(let i=0;i<n;i++){const a=lerp(x0,x1,i/n),e=x1,y=lerp(Y.gate,Y.walk,(i+.62)/n);b.box(s*a,Math.max(Y.gate,y-2.4),za,s*lerp(x0,x1,(i+1)/n),y,zb,c.stone,m.pave,0,'');if(i%3===0)S3('all',s*a,Y.gate,za,s*lerp(x0,x1,(i+3)/n),y-.2,zb)}
  for(const z of[za,zb]){b.at(0,Y.gate,z,z===za?PI:0);const L=[];for(let k=0;k<4;k++)L.push({x:(z===za?-s:s)*(47+k*8.6),w:5.4,h:5.2+k*4});const W=46;b.home();for(let i=0;i<23;i++){const xa=lerp(x0,x1,i/23),xb=lerp(x0,x1,(i+1)/23),y=lerp(Y.gate,Y.walk,i/23)-.2;b.box(s*xa,Y.gate,z-.15,s*xb,Math.max(Y.gate+.1,y+.9),z+.15,c.stone,0)}}
  rail([s*x0,Y.gate,za],[s*x1,Y.walk,za]);rail([s*x0,Y.gate,zb],[s*x1,Y.walk,zb]);b.box(s*x1,Y.gate,za,s*90,Y.walk,167,c.stone,0,0,'t');b.quad(...(s>0?[[x1,Y.walk+.01,167],[90,Y.walk+.01,167],[90,Y.walk+.01,za],[x1,Y.walk+.01,za]]:[[-90,Y.walk+.01,167],[-x1,Y.walk+.01,167],[-x1,Y.walk+.01,za],[-90,Y.walk+.01,za]]),c.pave,m.pave);S3('all',s*x1,Y.gate-1,za,s*90,Y.walk+.01,167);rail([s*x1,Y.walk,za],[s*90,Y.walk,za]);rail([s*90,Y.walk,za],[s*90,Y.walk,156])}
}
// ---- bridges ----
function* bridges(){
 // the rainbow bridge
 {const b=g(0,246),y=Y.gate;for(let i=0;i<4;i++){const a=192+i*27,e=i===3?LANDING[0][1]:a+27,q=g(0,a+13);q.quad([-7,y,e],[7,y,e],[7,y,a],[-7,y,a],C('#ffffff'),m.rainbow);q.quad([-7.6,y-1.2,a],[7.6,y-1.2,a],[7.6,y-1.2,e],[-7.6,y-1.2,e],C('#ffffff'),m.rainbow);for(const s of[-1,1]){q.box(s*7,y-1.4,a,s*7.8,y+.25,e,c.gold,m.gold,0,'');q.tube(Array.from({length:9},(_,k)=>[s*6.2,y-1.4-10*Math.pow(Math.abs(k/4-1),2.2),lerp(a,e,k/8)]),.7,8,c.silver,m.silver);S3('all',s*7,y-.5,a,s*7.8,y+1.1,e);rail([s*7.4,y+.2,a],[s*7.4,y+.2,e],'all',.9);for(const z of[a,(a+e)/2])lamps.push([s*7.4,y+.2,z,.8]);
   q.beam([s*7.84,y-.55,a],[s*7.84,y-.55,e],.12,c.teal,m.teal,1.2);
   // Vertical ties connect the silver ribs to the deck.
   for(let j=0;j<8;j++){
    const z=lerp(a,e,j/8),low=y-1.4-10*Math.pow(Math.abs(j/4-1),2.2);
    q.beam([s*6.2,low,z],[s*6.2,y-1.2,z],j?.26:.62,c.gold,m.gold);
    if(!j){
     q.ball(s*6.2,low,z,1.1,1.25,1.1,c.gold,m.gold,0,12,8);
     q.taper(s*6.2,z,.04,.04,.8,.8,low-3.6,low-.6,c.teal,m.teal,.65)
    }
   }
   q.beam([s*6.2,y-11.4,a],[0,y-11.4,a],.54,c.gold,m.gold)}}S3('all',-7.8,y-1.4,192,7.8,y,LANDING[0][1]);}
 yield;// the white bridge down to the lower courts: three arches over the gap
 const za=58,zb=-42,h=z=>lerp(Y.court,Y.gate,(z-zb)/(za-zb));slope('all',-7,zb,0,za,'z',Y.court,Y.gate);const gap=z=>z<26&&z>6;slope('all',0,zb,7,6,'z',Y.court,h(6));slope('all',0,26,7,za,'z',h(26),Y.gate);slope('gold',0,6,7,26,'z',h(6),h(26));
 for(let i=0;i<50;i++){if(i%10===0)yield;const a=zb+i*2,e=a+2,mid=a+1;for(const s of[-1,1]){const set=s>0&&gap(mid)?'gold':'all',q=g(s*2,mid,set);const x0=s<0?-7:0,x1=s<0?0:7;q.quad([x0,h(a),a],[x0,h(e),e],[x1,h(e),e],[x1,h(a),a],c.cream,m.marble);
   const inlay=(x,z,u,w,r,col,k)=>q.beam([s*x,h(z)+.015,z],[s*u,h(w)+.015,w],r,col,k);
   const d=Math.abs(i%4-2),f=Math.abs((i+1)%4-2);
   inlay(.12+d*1.18,a,.12+f*1.18,e,.11,c.gold,m.gold);
   inlay(.12+d*.79,a,.12+f*.79,e,.09,c.deep,m.gold);
   inlay(.12+d*.42,a,.12+f*.42,e,.08,c.teal,m.teal);
   // The arch springs from the pier cap. Use identical samples on either
   // side of a joint, including the cut faces of the damaged eastern span.
   const depth=z=>{
    const t=Math.abs(((z-zb)*3/100)%1-.5)*2;
    return 1.55+10.6*(1-Math.sqrt(Math.max(0,1-t*t)));
   };
   const ya=h(a),ye=h(e),ua=ya-depth(a),ue=ye-depth(e),X=s*7;
   const band=(x,u,v,r,t,col,k)=>{
    const A=[x,u,a],B=[x,v,e],C=[x,t,e],D=[x,r,a];
    if(s<0)q.quad(A,B,C,D,col,k);else q.quad(B,A,D,C,col,k)
   };
   band(X,ua,ue,ya,ye,c.cream,m.wall);
   q.quad([x0,ua,a],[x1,ua,a],[x1,ue,e],[x0,ue,e],c.pale,m.marble);
   band(s*7.03,ua,ue,ua+.48,ue+.48,c.gold,m.gold);
   band(s*7.04,ya-.93,ye-.93,ya-.28,ye-.28,c.deep,m.gold);
   q.beam([X,ya-.12,a],[X,ye-.12,e],.22,c.gold,m.gold);
   // Two brass fillets and a dark marble border set into the deck.
   const stripe=(x,w,dy,col,k)=>{
    const l=s*x-w,r=s*x+w;
    q.quad([l,ya+dy,a],[l,ye+dy,e],[r,ye+dy,e],[r,ya+dy,a],col,k)
   };
   stripe(5.52,.57,.012,c.blue,m.marble);
   for(const x of[4.94,6.10])stripe(x,.08,.02,c.gold,m.gold);
   if(i%2===0){q.beam([s*5.52,ya+.04,a],[s*5.95,ya+.16,mid],.085,c.gold,m.gold)
    q.beam([s*5.95,ya+.16,mid],[s*5.52,ye+.04,e],.085,c.gold,m.gold)}
   if(gap(mid)){
    if(s<0)g(0,mid,'broke').quad([0,ue,e],[0,ua,a],[0,ya,a],[0,ye,e],c.stone,m.wall);
    if(s>0&&(a===6||e===26)){
     const z=a===6?a:e,u=a===6?ua:ue,l=a===6?0:7,r=7-l;
     g(0,z,'broke').quad([l,u,z],[r,u,z],[r,h(z),z],[l,h(z),z],c.stone,m.wall)
    }
   }
   S3(set,x0,Math.max(ua,ue),a,x1,ya,e)
  }}
 for(const s of[-1,1]){
  for(const [a,e] of [[zb,6],[6,26],[26,za]]){
   yield;rail([s*6.8,h(a),a],[s*6.8,h(e),e],s>0&&a===6?'gold':'all')
  }
  for(const z of[52,18.6,-14.7,-40])lamps.push([s*6.8,h(z)+1,z,.8,s>0&&z===18.6?'gold':'all'])
 }
 for(const z of[zb+100/3,zb+200/3]){
  const q=g(0,z),cap=h(z)-6.5;
  q.taper(0,z,8.2,4,6.5,2.4,-80,cap,c.stone,m.wall);
  q.taper(0,z,6.5,2.4,7.65,3.25,cap-.7,cap+.4,c.pale,m.marble);
  q.box(-7.75,cap+.4,z-3.35,7.75,cap+.95,z+3.35,c.gold,m.gold,0,'');
  q.box(-7.4,cap+.95,z-2.65,7.4,cap+1.35,z+2.65,c.pale,m.marble,0,'');
  S3('all',-6.5,-80,z-2.4,6.5,cap+1.35,z+2.4);
  for(const s of[-1,1]){
   q.at(s*6.85,cap,z,s*PI/2);
   q.taper(0,0,1.8,.65,1.12,.54,-42,.2,c.pale,m.marble);
   q.box(-.76,-20,.62,.76,-1,.71,c.deep,m.gold,0,'');
   q.crest(0,-3,.82,1.35);q.home()
  }
 }
 for(let k=0;k<16;k++){const s=.4+R()*1.3,z=5+R()*22,q=g(5,z,'broke');q.at(R()*2-1.2+.9,h(z)+s*.3,z,R()*6,1,R(),R()).box(-s*.7,-s*.4,-s*.5,s*.7,s*.4,s*.5,c.cream,m.rubble,0,'')}
 // footbridges over the avenue
 for(const z of[...CROSSINGS].reverse()){yield;const x0=AV,top=x=>Y.ter+3*Math.cos(clamp(x/x0,-1,1)*PI/2);const n=16;for(let i=0;i<n;i++){const a=-x0+2*x0*i/n,e=-x0+2*x0*(i+1)/n,ya=top(a),ye=top(e),mid=z<-150&&i>5&&i<13,set=mid?'gold':'all',b=g(0,z,set),un=x=>Y.ter+3*Math.cos(clamp(x/x0,-1,1)*PI/2)-1-3.9*Math.pow(Math.abs(x/x0),2.6);b.quad([a,ya,z+2.2],[e,ye,z+2.2],[e,ye,z-2.2],[a,ya,z-2.2],c.pave,m.pave);b.quad([a,un(a),z-2.2],[e,un(e),z-2.2],[e,un(e),z+2.2],[a,un(a),z+2.2],c.stone,0);b.quad([a,un(a),z+2.2],[e,un(e),z+2.2],[e,ye,z+2.2],[a,ya,z+2.2],c.stone,0);b.quad([e,un(e),z-2.2],[a,un(a),z-2.2],[a,ya,z-2.2],[e,ye,z-2.2],c.stone,0);S3(set,a,Math.max(un(a),un(e)),z-2.2,e,Math.min(ya,ye),z+2.2);
   slope(set,a,z-2.2,e,z+2.2,'x',ya,ye);
   if(z<-150&&(i===5||i===13)){
    const x=i===5?e:a,d=i===5?2.2:-2.2;
    g(x,z,'broke').quad([x,un(x),z+d],[x,un(x),z-d],[x,top(x),z-d],[x,top(x),z+d],c.stone,m.wall)
   }
   for(const w of[-1,1]){rail([a,ya,z+w*2.1],[e,ye,z+w*2.1],set);b.beam([a,un(a)+.2,z+w*2.3],[e,un(e)+.2,z+w*2.3],.35,c.gold,m.gold)}}
  if(z<-150)for(let k=0;k<26;k++){const s=.4+R()*1.5,x=R()*15-6,Z=z+(R()-.5)*7,q=g(x,Z,'broke');q.at(x,Y.court+s*.35,Z,R()*6,1,R(),R()).box(-s,-s*.5,-s*.7,s,s*.5,s*.7,R.c(.8)?c.stone:c.gold,R.c(.8)?m.rubble:m.gold,0,'').home();if(s>1)S3('broke',x-s*.8,Y.court-1,Z-s*.7,x+s*.8,Y.court+s*.8,Z+s*.7)}
  const b=g(0,z,z<-150?'gold':'all');b.at(0,top(0)-.2,z+2.35).crest(0,0,0,.95);b.at(0,top(0)-.2,z-2.35,PI).crest(0,0,0,.95);b.home()}
}
// ---- the houses of the lower courts ----
const KINDS=['forge','healers','tavern','weavers','armoury','runes','bakers','hearth'];let made=0;
/** cx,cz: middle; q: which way it faces; w wide, d deep. Ground floor open to walk into, galleries above, steep slate roofs, dragons */
function* villa(cx,cz,q,w,d,o={}){const y=o.y??Y.ter,fr=frame(cx,y,cz,q),b=fr.b(),h1=7.2,h2=5.8,H=h1+h2,z1=d/2,z0=-d/2,x0=-w/2,x1=w/2,kind=o.kind||KINDS[made%KINDS.length],id=made++,side=w>17;
 const holes=[{x:0,w:3.6,h:5.2},...(side?[-1,1].map(s=>({x:s*w*.33,w:3.6,h:3.5,y:1.5})):[])];
 const live=o.shut?'alive':'all';
 b.arches(w,h1,.7,holes,c.pale,0,0,0,z1-.7);for(const h of holes)b.trim(h,z1,c.gold,m.gold,.3,.18);for(const h of holes.slice(1))b.pane(h,z1-.45,c.gold,m.glass);
 b.box(x0,0,z0,x0+.7,h1,z1-.7,c.pale,0);b.box(x1-.7,0,z0,x1,h1,z1-.7,c.pale,0);b.box(x0,0,z0,x1,h1,z0+.7,c.pale,0);
 for(const s of[-1,1])for(let k=0;k<2;k++){const z=lerp(z0,z1,(k+.75)/2.5),h={x:0,w:1.8,h:4,y:1.6};b.mx=new T.Matrix4().multiplyMatrices(fr.b().mx,new T.Matrix4().makeRotationY(s*PI/2).setPosition(s*(w/2+.01),0,z));b.pane(h,.02,c.gold,m.glass);b.trim(h,0,c.gold,m.gold,.25,.16)}fr.b();
 for(const x of[x0,x1])for(const z of[z0,z1]){const a=x+(x<0?-.25:.25),e=z+(z<0?-.25:.25);b.box(a-.65,0,e-.65,a+.65,H,e+.65,c.stone,0);b.box(a-.8,h1-.6,e-.8,a+.8,h1+.1,e+.8,c.gold,m.gold,0,'');b.box(a-.8,0,e-.8,a+.8,.8,e+.8,c.dark,0)}
 b.box(x0-.2,h1-1.35,z0-.2,x1+.2,h1-.15,z1+.22,c.gold,m.knot,y+h1-1.35,'tb');b.box(x0-.5,h1-.15,z0-.5,x1+.5,h1+.25,z1+.5,c.stone,0,0,'');
 yield;// the gallery: arches in front, lit rooms behind
 const bz=z1+1.5;b.box(x0-.3,h1+.0,z1,x1+.3,h1+.28,bz,c.stone,0,0,'');for(let x=x0+1;x<=x1-1+.01;x+=(w-2)/6)b.beam([x,h1-1.1,z1+.1],[x,h1,bz-.15],.3,c.gold,m.gold);const P=(x,z,yy=h1+.28)=>[x,yy,z];b.rail(P(x0-.2,bz-.12),P(x1+.2,bz-.12),1);b.rail(P(x0-.2,z1),P(x0-.2,bz-.12),1);b.rail(P(x1+.2,bz-.12),P(x1+.2,z1),1);
 const n=side?5:3,L=[];for(let i=0;i<n;i++)L.push({x:lerp(x0,x1,(i+.5)/n),w:w/n-1,h:4.1});b.arches(w,h2,.5,L,c.stone,0,0,h1,z1-.5);for(const h of L){b.trim(h,z1,c.gold,m.gold,.2,.12,h1);b.trim(h,z1-.62,c.gold,m.gold,.2,.12,h1)}
 const lz=z1-4;b.arches(w-1.4,h2,.4,L.map(h=>({...h,w:h.w*.62,h:3.4,y:.9})),c.pale,0,0,h1,lz-.4);for(const h of L){const k={...h,w:h.w*.62,h:3.4,y:.9};b.pane(k,lz-.3,c.gold,m.glass,0,h1);b.trim(k,lz,c.gold,m.gold,.16,.1,h1)}
 b.box(x0,h1,z0,x0+.5,H,z1-.5,c.stone,0);b.box(x1-.5,h1,z0,x1,H,z1-.5,c.stone,0);b.box(x0,h1,z0,x1,H,z0+.5,c.stone,0);b.box(x0,H-1.0,z0-.15,x1,H-.1,z1+.15,c.gold,m.gold,0,'');b.quad([x0,H-.12,z0],[x1,H-.12,z0],[x1,H-.12,z1],[x0,H-.12,z1],c.wood,m.wood);
 for(const s of[-1,1]){b.mx=new T.Matrix4().multiplyMatrices(fr.b().mx,new T.Matrix4().makeRotationY(s*PI/2).setPosition(s*(w/2+.01),0,-1.5));const h={x:0,w:2.2,h:3.6,y:1};b.pane(h,.02,c.gold,m.glass,0,h1);b.trim(h,0,c.gold,m.gold,.25,.16,h1);b.banner(s*4.2,h1+4.6,.12,1.4,5)}fr.b();
 yield;// brackets under the eaves, lines of light on the corner piers
 b.row('corbel',[x0+1,H-1.0,z1+.15],[x1-1,H-1.0,z1+.15],.95,1.15);b.row('corbel',[x1-1,H-1.0,z0-.15],[x0+1,H-1.0,z0-.15],.95,1.15);b.row('corbel',[x1,H-1.0,z1-1],[x1,H-1.0,z0+1],.95,1.15);b.row('corbel',[x0,H-1.0,z0+1],[x0,H-1.0,z1-1],.95,1.15);b.row('corbel',[x0+1,h1-1.4,z1+.22],[x1-1,h1-1.4,z1+.22],1.25,.8);
 for(const x of[x0,x1]){const a=x+(x<0?-.25:.25),e=z1+.25+.65;b.box(a-.30,1.3,e,a+.30,5.3,e+.05,c.gold,m.cast,.8,'');b.box(a-.075,1.5,e+.05,a+.075,5.1,e+.075,c.teal,m.teal,1.1,'');b.box(a-.36,H-4.6,e,a+.36,H-1.3,e+.06,c.gold,m.cast,.75,'');b.box(a-.26,H-4.5,e+.06,a+.26,H-1.4,e+.07,c.deep,m.cast,.35,'');for(let k=0;k<3;k++)b.beam([a-.2,H-4.3+k,e+.09],[a+.2,H-3.6+k,e+.09],.06,c.gold,m.cast,.95),b.beam([a+.2,H-4.3+k,e+.09],[a-.2,H-3.6+k,e+.09],.06,c.gold,m.cast,.95)}
 for(const s of[-1,1])if(side)b.put('shield',s*w*.33,h1-2.05,z1,.95);
 yield;// roofs: one along the street, a gable to the street across it
 const rise=d*.62,broken=o.broken;const rset=broken?['gold']:['all'];for(const set of rset){const r=fr.b(set);r.roof(x0,x1,z0,z1,H,rise,{over:1.5});const gw=w*.46,gr=gw*.95,gy=H+1.6,gz=z1+1.7;/* front gable: ridge runs towards the street */const zb=z1-(gr+1.6)/(rise/(d/2))-.5,ov=.7,sl=gr/(gw/2),t=.26;
   for(const s of[-1,1]){const E=[s*(gw/2+ov),gy-ov*sl],A=[E[0],E[1],gz],B=[E[0],E[1],zb+2],D=[0,gy+gr,zb-1],F2=[0,gy+gr,gz];s>0?r.quad(A,B,D,F2,c.slate,m.roof):r.quad(B,A,F2,D,c.slate,m.roof);const dn=p=>[p[0],p[1]-t,p[2]];s>0?r.quad(dn(B),dn(A),dn(F2),dn(D),c.wood,m.wood,1):r.quad(dn(A),dn(B),dn(D),dn(F2),c.wood,m.wood,1);r.beam(A,F2,.5,c.gold,m.gold);r.beam(A,B,.34,c.gold,m.gold)}
   r.row('fleur',[0,gy+gr+.22,gz-2.2],[0,gy+gr+.22,zb],1.1,1.15);
   /* small windows in the roof, and a chimney */if(side)for(const s of[-1,1]){const X=s*w*.375,zf=d/2*.62,yy=H+rise*(1-zf/(d/2));r.box(X-.85,yy-.6,zf-2.2,X+.85,yy+1.5,zf,c.pale,0,0,'');const dw={x:X,w:1,h:1.35,y:.1};r.pane(dw,zf+.02,c.gold,m.glass,0,yy);r.trim(dw,zf,c.gold,m.cast,.12,.12,yy);for(const q of[-1,1]){const A=[X+q*1.15,yy+1.25,zf+.35],B=[X+q*1.15,yy+1.25,zf-3],E=[X,yy+2.6,zf-3],F3=[X,yy+2.6,zf+.35];q>0?r.quad(A,B,E,F3,c.slate,m.roof):r.quad(B,A,F3,E,c.slate,m.roof);r.beam(A,F3,.2,c.gold,m.cast,.9)}r.tri([X-.85,yy+1.5,zf],[X+.85,yy+1.5,zf],[X,yy+2.5,zf],c.pale,0);r.beam([X,yy+2.55,zf+.3],[X,yy+3.3,zf+.45],.14,c.gold,m.cast,.9)}
   {const X=w*.30,Z=-d*.16,t=H+rise+1.9;r.box(X-.75,H+rise*.5,Z-.75,X+.75,t,Z+.75,c.stone,0,0,'');r.box(X-.95,t-.5,Z-.95,X+.95,t-.2,Z+.95,c.gold,m.cast,.8,'');r.box(X-.9,t-.2,Z-.9,X+.9,t+.1,Z+.9,c.stone,0,0,'');for(const q of[-.35,.35])r.cyl(X+q,t+.1,t+.75,Z,.2,.16,8,c.deep,m.cast,.6)}
   r.beam([0,gy+gr+.08,zb],[0,gy+gr+.08,gz],.38,c.gold,m.gold);const fz=z1+.9;r.box(-gw/2,H-.4,z1-3,gw/2,gy,fz,c.pale,0,0,'');r.tri([-gw/2,gy,fz],[gw/2,gy,fz],[0,gy+gr-.2,fz],c.pale,0);r.crest(0,gy+gr*.36,fz+.05,gw*.15);r.beam([-gw*.36,gy+.2,fz+.1],[gw*.36,gy+.2,fz+.1],.3,c.gold,m.gold);for(const s of[-1,1])r.beam([s*gw*.36,gy+.2,fz+.1],[0,gy+gr*.72,fz+.1],.22,c.gold,m.gold);const wn={x:0,w:gw*.3,h:1.5,y:-.0};r.dragon(0,gy+gr,gz,0,1,1.05);
   roofSolids(fr,set,x1+.9,d/2,H,rise);fr.box(set,-gw/2,H,z1-3,gw/2,gy+gr*.35,fz)}
 if(broken){const r=fr.b('broke');for(let i=0;i<9;i++){const x=lerp(x0,x1,(i+.5)/9),k=.35+R()*.65;for(const s of[-1,1]){const e=s*(d/2+.8);r.beam([x,H-.4,e],[x+R()-.5,H+rise*k,e*(1-k)],.3,c.dwood,m.wood)}if(R()<.6)r.beam([x,H+rise*k*.6,(d/2+.8)*(1-k*.6)],[x+w/9,H+rise*(k*.6+.05),(d/2+.8)*(1-k*.6)],.2,c.dwood,m.wood)}r.tri([x0,H,z0],[x0,H,z1],[x0,H+rise*.6,z0*.3],c.pale,0);r.tri([x1,H,z1],[x1,H,z0],[x1,H+rise*.45,.3*z0],c.pale,0);r.home();if(o.burn!==false){const p=fr.put(0,H,0);fires.push([p[0],p[1],p[2],5,8,'fall'])}}
 yield;// some have a tower
 if(o.tower){const tx=x0+4.6,tz=z0+4.4,th=o.tower;b.box(tx-3.4,H,tz-3.4,tx+3.4,th-6,tz+3.4,c.pale,0,0,'');for(const [sx,sz] of[[-1,-1],[1,-1],[1,1],[-1,1]]){b.box(tx+sx*3.4-.6,H,tz+sz*3.4-.6,tx+sx*3.4+.6,th-4,tz+sz*3.4+.6,c.stone,0);b.taper(tx+sx*3.4,tz+sz*3.4,.7,.7,.05,.05,th-4,th,c.gold,m.gold)}for(let k=0;k<Math.floor((th-H-8)/7);k++){const yy=H+9+k*7;b.box(tx-3.55,yy+4.6,tz-3.55,tx+3.55,yy+5.8,tz+3.55,c.gold,m.knot,y+yy+4.6,'');for(let s=0;s<4;s++){b.mx=new T.Matrix4().multiplyMatrices(fr.b().mx,new T.Matrix4().makeRotationY(s*PI/2).setPosition(tx+Math.sin(s*PI/2)*3.42,yy,tz+Math.cos(s*PI/2)*3.42));for(const u of[-1.2,1.2]){const h={x:u,w:1,h:3.6};b.pane(h,.02,c.gold,m.glass,1);b.trim(h,0,c.gold,m.gold,.2,.14)}}fr.b()}
   b.box(tx-4,th-6,tz-4,tx+4,th-5.2,tz+4,c.gold,m.gold,0,'');b.taper(tx,tz,3.8,3.8,.2,.2,th-5.2,th+7,c.slate,m.roof);b.taper(tx,tz,.25,.25,0,0,th+6,th+11,c.gold,m.gold);fr.box('all',tx-4,H,tz-4,tx+4,th-4,tz+4)}
 for(const s of[-1,1]){b.banner(s*w*.165,h1-1.6,z1+.18,1.15,4.2,id%2?c.blue:c.teal&&C('#2b6f78'));if(!side)break}
 // solid parts
 const dw=1.8;fr.box('all',x0,0,z0,x0+.7,H,z1);fr.box('all',x1-.7,0,z0,x1,H,z1);fr.box('all',x0,0,z0,x1,H,z0+.7);fr.box('all',x0,0,z1-.7,-dw,h1,z1);fr.box('all',dw,0,z1-.7,x1,h1,z1);fr.box('all',-dw,4.6,z1-.7,dw,h1,z1);fr.box('all',x0,h1-.3,z0,x1,h1+.28,bz);fr.box('all',x0,h1,z0,x1,H,lz);fr.box('all',x0,H-1,z0,x1,H,z1);fr.box('all',x0-.3,h1,bz-.2,x1+.3,h1+1.3,bz);for(const s of[-1,1])fr.box('all',s*(w/2+.1),h1,z1,s*(w/2+.3),h1+1.3,bz);for(let i=0;i<=n;i++){const x=lerp(x0,x1,i/n);fr.box('all',x-.5,h1,z1-.5,x+.5,H,z1)}
 yield;// inside
 const fl=.06;b.quad([x0,fl,z1],[x1,fl,z1],[x1,fl,z0],[x0,fl,z0],c.wood,m.wood,1);b.quad([x0,h1-.32,z0],[x1,h1-.32,z0],[x1,h1-.32,z1],[x0,h1-.32,z1],c.dwood,m.wood,1);for(let x=x0+2;x<x1;x+=2.6)b.box(x-.16,h1-.75,z0,x+.16,h1-.3,z1-.7,c.wood,m.wood,1,'');
 b.arches(w,h1,.05,holes.map(h=>({...h})),c.pale,0,0,0,z1-.76);{const A=fr.pt(x0+.7,z0+.7),B=fr.pt(x1-.7,z1-.75);rooms.push([Math.min(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[0],B[0]),Math.max(A[1],B[1]),y-.2,y+h1])}
 furnish(fr,kind,w,d,id);
 if(o.shut){const s=fr.b('fall');for(let i=0;i<5;i++)s.at(...fr.put(0,.9+i*.95,z1-.15),q*PI/2,1,0,(R()-.5)*.35).box(-2.1,-.22,-.08,2.1,.22,.08,c.dwood,m.wood,1,'');s.home();fr.box('fall',-dw,0,z1-.4,dw,4.6,z1)}else{const s=fr.b();for(const k of[-1,1]){const e=fr.put(k*1.75,0,z1+.05);s.at(e[0],e[1],e[2],q*PI/2+(k>0?-1.9:PI+1.9));s.box(0,.05,-.09,1.7,4,.09,c.wood,m.wood,0,'');s.box(.1,1.2,-.13,1.6,1.5,.13,c.gold,m.gold,0,'');s.box(.1,2.9,-.13,1.6,3.2,.13,c.gold,m.gold,0,'')}s.home()}
 return fr}
/** what a house is for shows in its room */
function furnish(fr,kind,w,d,id){const b=fr.b(),z0=-d/2+.7,x0=-w/2+.7,x1=w/2-.7,W=c.wood,box=(a,y0,e,f,y1,h,col=W,k=m.wood,sol=true)=>{b.box(a,y0,e,f,y1,h,col,k,1,'');if(sol)fr.box('all',a,0,e,f,y1,h)};
 const table=(x,z,L,ry=0)=>{const hx=ry?.55:L/2,hz=ry?L/2:.55;box(x-hx,.78,z-hz,x+hx,.90,z+hz);for(const s of[-1,1])b.box(x+s*(hx-.2)-.1,0,z-hz+.1,x+s*(hx-.2)+.1,.78,z+hz-.1,c.dwood,m.wood);for(let i=0;i<L*1.4;i++){const t=(R()-.5)*(L-.6),u=(R()-.5)*.7,X=x+(ry?u:t),Z=z+(ry?t:u),k=R.i(0,2);if(k===0)b.cyl(X,.9,1.08,Z,.06,.05,7,c.gold,m.gold);else if(k===1)b.cyl(X,.9,.93,Z,.08,.16,9,c.silver,m.silver);else b.ball(X,.97,Z,.09,.07,.12,C('#b8803f'),m.sack??m.cloth,0,7,5)}},bench=(x,z,L,ry=0)=>{const hx=ry?.2:L/2,hz=ry?L/2:.2;box(x-hx,.38,z-hz,x+hx,.48,z+hz);for(const s of[-1,1])b.box(x+(ry?0:s*(hx-.2))-.08,0,z+(ry?s*(hz-.2):0)-.08,x+(ry?0:s*(hx-.2))+.08,.38,z+(ry?s*(hz-.2):0)+.08,W,m.wood)};
 const hearth=(x,z,big=1)=>{b.box(x-1.7*big,0,z,x+1.7*big,.5,z+1.3,c.dark,0);b.box(x-1.7*big,.5,z,x-1.2*big,2.6,z+1.2,c.stone,0);b.box(x+1.2*big,.5,z,x+1.7*big,2.6,z+1.2,c.stone,0);b.box(x-1.9*big,2.6,z,x+1.9*big,3.3,z+1.4,c.gold,m.knot,fr.cy+2.4,'');b.box(x-1.2*big,3.3,z,x+1.2*big,6.8,z+.9,c.stone,0);b.quad([x-1.2*big,.5,z+.05],[x+1.2*big,.5,z+.05],[x+1.2*big,2.6,z+.05],[x-1.2*big,2.6,z+.05],c.black,m.rubble);for(let i=0;i<4;i++)b.beam([x-.8+i*.4,.62,z+.3],[x-.5+i*.3,.7,z+1],.16,c.dwood,m.wood);fr.box('all',x-1.9*big,0,z,x+1.9*big,6.8,z+1.35);const p=fr.put(x,.6,z+.65);fires.push([...p,1.5*big,1.7*big,'alive',1])};
 const shelf=(x,z,L)=>{for(let k=0;k<4;k++)b.box(x-L/2,.5+k*.75,z,x+L/2,.56+k*.75,z+.45,W,m.wood,1,'');for(const s of[-1,1])b.box(x+s*L/2-.05,0,z,x+s*L/2+.05,2.95,z+.45,c.dwood,m.wood);for(let k=0;k<4;k++)for(let t=-L/2+.2;t<L/2-.15;t+=.24+R()*.2){const yy=.56+k*.75,r=R();if(r<.4)b.cyl(x+t,yy,yy+.2+R()*.25,z+.22,.07,.05,7,R.p([c.teal,c.gold,c.red,c.sack]),r<.12?m.teal:m.marble,r<.12?.5:0);else if(r<.75)b.box(x+t-.06,yy,z+.06,x+t+.06,yy+.42,z+.36,R.p([c.red,c.blue,c.wood,c.deep]),m.cloth)}fr.box('all',x-L/2,0,z,x+L/2,2.95,z+.45)};
 const bed=(x,z)=>{b.box(x-.55,.1,z-1.05,x+.55,.5,z+1.05,W,m.wood,1,'');b.box(x-.5,.5,z-1,x+.5,.66,z+1,c.cream,m.cloth);b.box(x-.52,.6,z-.3,x+.52,.72,z+1.02,R.p([c.blue,c.red,c.green]),m.cloth);b.box(x-.4,.66,z-.95,x+.4,.8,z-.55,c.cream,m.cloth);b.box(x-.6,0,z-1.12,x+.6,1.2,z-1.04,W,m.wood);fr.box('all',x-.55,0,z-1.05,x+.55,.66,z+1.05)},barrel=(x,z,y=0)=>{b.lathe(x,z,[[.30,y],[.38,y+.45],[.30,y+.9]],10,W,m.wood);b.lathe(x,z,[[.36,y+.2],[.375,y+.28]],10,c.gold,m.gold);b.disc(x,y+.9,z,.30,10,W,m.wood,0);fr.box('all',x-.36,y,z-.36,x+.36,y+.9,z+.36)};
 const shield=(x,y,r=.5)=>{b.add(new T.CylinderGeometry(r,r,.07,20),new T.Matrix4().makeRotationX(PI/2).setPosition(x,y,z0+.1),R.p([c.blue,c.red,c.deep]),m.gold);b.add(new T.TorusGeometry(r,.04,6,20),new T.Matrix4().makeTranslation(x,y,z0+.12),c.gold,m.gold);b.ball(x,y,z0+.15,.12,.12,.09,c.gold,m.gold)};
 const lampIn=(x,z)=>{b.beam([x,6.8,z],[x,4.9,z],.04,c.gold,m.gold);b.lathe(x,z,[[.05,4.3],[.24,4.5],[.24,4.9],[.05,5.1]],6,c.teal,m.teal,1.6);b.lathe(x,z,[[.28,4.9],[.05,5.2]],6,c.gold,m.gold)};lampIn(0,d*.12);
 b.box(-1.3,.07,-d/2+3.2,1.3,.09,d/2-1.2,id%2?c.red:c.blue,m.cloth);
 if(kind==='forge'){hearth(0,z0,1.5);b.box(-3.9,0,-d/2+4.0,-3.1,.6,-d/2+4.5,c.dwood,m.wood);b.box(-4.1,.6,-d/2+3.95,-2.8,.95,-d/2+4.55,c.silver,m.silver);b.taper(-4.5,-d/2+4.25,.1,.12,.4,.25,.7,.95,c.silver,m.silver);fr.box('all',-4.1,0,-d/2+3.95,-2.8,.95,-d/2+4.55);for(let i=0;i<5;i++){b.beam([x1-.2,.2,1+i*.5-2],[x1-.05,2,1+i*.5-2],.05,c.silver,m.silver);b.box(x1-.3,1.9,.9+i*.5-2,x1-.02,2.3,1.1+i*.5-2,c.gold,m.gold,0,'')}barrel(x0+.6,z0+.7);barrel(x0+1.5,z0+.6);table(x0+2,2,2.4,1)}
 else if(kind==='healers'){for(let i=0;i<4;i++)bed(x0+1.2+i*((w-3.4)/3)*(1),z0+1.4);shelf(x1-2,d/2-1.5,2.6);table(x0+2.2,2.2,2.2,1);hearth(0,z0,.0001)}
 else if(kind==='tavern'||kind==='hearth'){hearth(0,z0,1.1);for(const s of[-1,1]){table(s*w*.27,.2,4,1);bench(s*w*.27-1,.2,3.6,1);bench(s*w*.27+1,.2,3.6,1)}for(let i=0;i<3;i++)barrel(x1-.6-i*.85,z0+.6);barrel(x1-1,z0+.6,.9);shield(-w*.3,3.4);shield(w*.3,3.4)}
 else if(kind==='weavers'){for(const s of[-1,1]){b.beam([s*4-1,0,-1],[s*4-1,2.6,-1],.12,W,m.wood);b.beam([s*4+1,0,-1],[s*4+1,2.6,-1],.12,W,m.wood);b.beam([s*4-1,2.5,-1],[s*4+1,2.5,-1],.12,W,m.wood);b.quad([s*4-.9,.5,-.98],[s*4+.9,.5,-.98],[s*4+.9,2.4,-.98],[s*4-.9,2.4,-.98],s>0?c.blue:c.red,m.cloth);b.quad([s*4+.9,.5,-1.02],[s*4-.9,.5,-1.02],[s*4-.9,2.4,-1.02],[s*4+.9,2.4,-1.02],s>0?c.blue:c.red,m.cloth);fr.box('all',s*4-1,0,-1.1,s*4+1,2.6,-.9)}shelf(0,z0,4);for(let i=0;i<6;i++)b.cyl(x1-.6,.2,1.5,z0+.8+i*.55,.2,.2,9,R.p([c.blue,c.red,c.cream,c.green]),m.cloth);table(x0+1.8,1.5,2.6,1)}
 else if(kind==='armoury'){for(let i=0;i<6;i++)shield(lerp(x0+1.2,x1-1.2,i/5),3.9,.55);for(const s of[-1,1]){b.box(s*4-1.6,.9,z0+.2,s*4+1.6,1,z0+.5,W,m.wood);b.box(s*4-1.6,.1,z0+.2,s*4+1.6,.2,z0+.5,W,m.wood);for(let i=0;i<7;i++){const x=s*4-1.4+i*.46;b.beam([x,.1,z0+.36],[x,2.8,z0+.26],.05,c.gold,m.gold);b.taper(x,z0+.26,.07,.02,.001,.001,2.8,3.3,c.teal,m.teal,.9)}fr.box('all',s*4-1.6,0,z0,s*4+1.6,2.8,z0+.5)}table(x1-2,1,3,1);for(let i=0;i<2;i++){const x=x0+1.4,z=.2+i*1.8;b.cyl(x,0,1.1,z,.04,.04,6,W,m.wood);b.ball(x,1.35,z,.27,.36,.19,c.gold,m.gold,0,12,9);b.ball(x,1.92,z,.13,.17,.15,c.gold,m.gold,0,10,8);for(const s of[-1,1])b.ball(x+s*.28,1.58,z,.14,.1,.14,c.deep,m.gold,0,8,6);fr.box('all',x-.3,0,z-.3,x+.3,2,z+.3)}}
 else if(kind==='runes'){shelf(-w*.25,z0,4.4);shelf(w*.25,z0,4.4);b.lathe(0,-1,[[1.1,0],[.9,.2],[.5,.4],[.45,.95],[1,1.1],[1,1.2],[0,1.2]],8,c.stone,m.marble);b.box(-.5,1.9,-1.5,.5,3.2,-1.46,c.teal,m.holo,0,'');fr.box('all',-1,0,-2,1,1.2,0);table(x1-2.2,2,2.6,1)}
 else{hearth(-w*.2,z0,1);shelf(w*.27,z0,3.6);table(x0+2,1.4,3.2,1);table(x1-2,1.4,3.2,1);for(let i=0;i<4;i++)b.ball(x1-.8-i*.7,.32,z0+.8+(i%2)*.5,.33,.36,.3,c.sack,m.cloth,0,9,7)}
}
function stall(x,z,q,y,k){const fr=frame(x,y,z,q),b=fr.b('alive'),col=[C('#2f7f8a'),C('#2b5f80'),C('#7a3b2a'),C('#4b7a6a')][k%4];for(const [X,Z] of[[-2.1,-1],[2.1,-1],[-2.1,1.3],[2.1,1.3]])b.box(X-.07,0,Z-.07,X+.07,Z<0?3.1:2.5,Z+.07,c.gold,m.gold);const n=8;for(let i=0;i<n;i++){const a=-2.4+4.8*i/n,e=a+4.8/n,s=u=>.10*Math.cos(u*2.7);b.quad([a,2.42-s(a)*.6,1.75],[e,2.42-s(e)*.6,1.75],[e,3.2,-1.1],[a,3.2,-1.1],i%2?col:c.cream,m.cloth);b.quad([e,2.40-s(e)*.6,1.75],[a,2.40-s(a)*.6,1.75],[a,3.18,-1.1],[e,3.18,-1.1],col,m.cloth);b.quad([a,2.1,1.78],[e,2.1,1.78],[e,2.42-s(e)*.6,1.75],[a,2.42-s(a)*.6,1.75],i%2?col:c.cream,m.cloth)}
 b.box(-1.9,0,.3,1.9,.95,1.1,c.wood,m.wood,1,'');b.box(-2,.95,.2,2,1.03,1.2,c.dwood,m.wood,1,'');for(let i=0;i<22;i++){const X=(R()-.5)*3.6,Z=.35+R()*.7,t=k%3;if(t===0)b.ball(X,1.12,Z,.09,.09,.09,R.p([C('#b5412a'),C('#c98a2b'),C('#6d8a35')]),m.marble,0,7,5);else if(t===1)b.box(X-.14,1.03,Z-.1,X+.14,1.1+R()*.12,Z+.1,R.p([c.red,c.blue,c.cream,c.gold]),m.cloth);else b.cyl(X,1.03,1.2+R()*.2,Z,.08,.05,7,R.p([c.teal,c.gold,c.silver]),R.c(.3)?m.teal:m.gold,.6)}fr.box('alive',-2,0,.2,2,1.03,1.2);
 const br=fr.b('fall');br.beam([-2,0,-1],[-1.2,1.9,.2],.12,c.dwood,m.wood);br.beam([2,0,1],[.4,.3,-.6],.12,c.dwood,m.wood);br.at(...fr.put(0,.35,.4),q*PI/2+.3,1,.5,.25).box(-1.8,-.05,-.5,1.8,.05,.5,c.dwood,m.wood,1,'');br.home()}
function* courts(){const b0=g(0,-140);
 // the faces of the terraces, with arches that shelter small shops
 for(const s of[-1,1]){const cut=STEPS.filter(q=>q[0]===s).map(q=>[Math.min(q[1],q[2]),Math.max(q[1],q[2])]);let run=[[STAIR.z0,-50]];const drop=(a,b)=>{run=run.flatMap(([p,q])=>b<=p||a>=q?[[p,q]]:[[p,Math.max(p,a)],[Math.min(q,b),q]]).filter(r=>r[1]-r[0]>.2)};for(const q of cut)drop(...q);if(s>0)drop(CAN.z0,CAN.z1);
  for(const [a,e] of run){yield;const L=e-a,mz=(a+e)/2,b=g(s*AV,mz),H=Y.ter-Y.court,n=Math.floor(L/5.2);b.at(s*AV,Y.court,mz,s<0?PI/2:-PI/2);const h=[];for(let i=0;i<n;i++)h.push({x:-L/2+(i+.5)*L/n,w:3.3,h:3.5});b.arches(L,H,.6,h,c.stone,0,0,0,-.6);for(const [i,k] of h.entries()){b.trim(k,0,c.gold,m.gold,.2,.14);b.pane(k,-.55,i%3===1?c.gold:c.dark,i%3===1?m.glass:0);}b.box(-L/2,H-.55,0,L/2,H-.1,.25,c.gold,m.gold,0,'');b.row('corbel',[-L/2,H-.56,0],[L/2,H-.56,0],1.3,.62);b.home();// Break both the visible handrail and its collider at every bridge.
   const end=z=>[s*(AV+.25),Y.ter,z];let start=a;
   for(const z of CROSSINGS)if(z>a&&z<e){
    rail(end(start),end(z-2.1));start=z+2.1
   }
   rail(end(start),end(e))}
  for(const [sd,a,e] of STEPS){if(sd!==s)continue;yield;const x0=s*AV,x1=s*(AV+SW),b=g(x0,(a+e)/2);steps(b,Math.min(x0,x1),Math.max(x0,x1),a,e,Y.court,Y.ter);/* inner side wall */b.at(x1,Y.court,(a+e)/2,s<0?PI/2:-PI/2).box(-5,0,-.02,5,Y.ter-Y.court,.0,c.stone,0,0,'');b.home();rail([s*(AV+.2),Y.court,a],[s*(AV+.2),Y.ter,e]);rail([x1,Y.ter,Math.min(a,e)],[x1,Y.ter,Math.max(a,e)]);const zt=e;for(const X of[x0,x1]){b.box(X-.35,Y.court,a-.35,X+.35,Y.court+1.7,a+.35,c.stone,0);b.ball(X,Y.court+1.95,a,.3,.3,.3,c.gold,m.gold)}/* wall under the closed end */b.quad(...(e<a?[[Math.min(x0,x1),Y.court,e],[Math.max(x0,x1),Y.court,e],[Math.max(x0,x1),Y.ter,e],[Math.min(x0,x1),Y.ter,e]]:[[Math.max(x0,x1),Y.court,e],[Math.min(x0,x1),Y.court,e],[Math.min(x0,x1),Y.ter,e],[Math.max(x0,x1),Y.ter,e]]),c.stone,0)}
  yield;// by the white bridge and round the outer edge
  b0.home();const w=(x0,z0,x1,z1,y0,y1)=>g((x0+x1)/2,(z0+z1)/2).quad([x0,y0,z0],[x1,y0,z1],[x1,y1,z1],[x0,y1,z0],c.stone,0);if(s<0){w(-AV-6,-50,-AV,-50,Y.court,Y.ter);w(-AV-6,-42,-AV-6,-50,Y.court,Y.ter)}else{w(AV,-50,AV+6,-50,Y.court,Y.ter);w(AV+6,-50,AV+6,-42,Y.court,Y.ter)}rail([s*AV,Y.ter,-50.2],[s*(AV+6),Y.ter,-50.2]);rail([s*(AV+6.2),Y.ter,-50],[s*(AV+6.2),Y.ter,-42]);rail([s*7.4,Y.court,-42.4],[s*(AV+6),Y.court,-42.4]);
  const E=[[s*(AV+6),-42.4],[s*77.6,-42.4],[s*111.6,-74.2],[s*111.6,-217.8],[s*84,-249.6]];for(let i=0;i<4;i++){const a=E[i],e=E[i+1];if(s<0&&i===2){rail([a[0],Y.ter,a[1]],[a[0],Y.ter,-103]);rail([a[0],Y.ter,-113],[a[0],Y.ter,e[1]])}else rail([a[0],Y.ter,a[1]],[e[0],Y.ter,e[1]])}
  yield;// the wall of the upper terrace behind the courts, with falling water
  const bz=g(s*50,-248);bz.at(s*50,Y.ter,-247.9);bz.arches(68,Y.hall-Y.ter,.6,[-24,-8,8,24].map(x=>({x,w:7,h:14.5,y:1.5})),c.stone,0,0,0,-.6);for(const x of[-24,-8,8,24]){const h={x,w:7,h:14.5,y:1.5};bz.trim(h,0,c.gold,m.gold,.4,.3);bz.pane(h,-.5,c.dark,0)}bz.box(-34,Y.hall-Y.ter-1.6,0,34,Y.hall-Y.ter-.4,.3,c.gold,m.knot,Y.hall-1.6,'');bz.home();const fx=s*50+s*8;falls.push([fx,Y.hall-1.2,-246.8,5,Y.hall-Y.ter-.9,0]);bz.box(fx-6,Y.ter,-247.8,fx+6,Y.ter+.7,-240,c.stone,0,0,'t');bz.quad([fx-5.4,Y.ter+.52,-240.6],[fx+5.4,Y.ter+.52,-240.6],[fx+5.4,Y.ter+.52,-247.6],[fx-5.4,Y.ter+.52,-247.6],c.blue,m.water);bz.box(fx-6,Y.ter+.7,-240.7,fx+6,Y.ter+.85,-240,c.gold,m.gold,0,'');S3('all',fx-6,Y.ter,-247.8,fx+6,Y.ter+.6,-240)}
 yield;// the great stair
 {const b=g(0,-222);let z=STAIR.z0;steps(b,-STAIR.w,STAIR.w,STAIR.z0,STAIR.z1,Y.court,Y.hall);for(const s of[-1,1]){const h=z=>level(0,z);for(let i=0;i<10;i++){const a=STAIR.z0-5*i,e=a-5;b.box(s*(STAIR.w-.1),Y.court,a,s*(STAIR.w+1.6),h(e)+.6,e,c.stone,0);S3('all',s*STAIR.w,Y.court,a,s*(STAIR.w+1.6),h(e)+.6,e);b.box(s*(STAIR.w-.25),h(e)+.6,a,s*(STAIR.w+1.75),h(e)+.85,e,c.gold,m.gold,0,'')}for(const i of[1,4,7]){const zz=STAIR.z0-5*i-2.5;lamps.push([s*(STAIR.w+.8),h(zz-2.5)+.85,zz,.9])}}
  for(const s of[-1,1]){
   // Close the terrace returns beside the first tread.
   b.box(s*AV,Y.court,z-.5,s*STAIR.w,Y.ter,z,c.stone,m.wall);
   b.box(s*AV,Y.ter-.52,z,s*STAIR.w,Y.ter,z+.14,c.gold,m.gold,0,'');
   S3('all',s*AV,Y.court,z-.5,s*STAIR.w,Y.ter,z);
   for(let i=0;i<10;i++){
    const front=z-5*i,top=level(0,front-5)+.6;
    b.box(s*(STAIR.w+.06),top-1.45,front,s*(STAIR.w+1.44),top-.22,front+.05,c.deep,m.rune,top-1.3,'');
    b.box(s*(STAIR.w-.08),top+.84,front-.35,s*(STAIR.w+1.58),top+1.04,front+.02,c.blue,m.marble,0,'')
   }
  }}
 for(const [x,z,r] of[[-AV-3,-197,0],[AV+3,-197,0]]){const y=Y.ter;pedestal(x+Math.sign(x)*1.2,y,z-4,2.2,0,'all')}
 // houses: west side, east side, beyond the canal, and a second row
 const H=[[-34,-60,1,20,17,{kind:'hearth',tower:44,broken:1}],[-34,-89,1,21,17,{kind:'forge'}],[-34,-130,1,21,17,{kind:'tavern',shut:1,tower:54}],[-34,-159,1,20,17,{kind:'healers',broken:1,burn:false}],[-34,-187,1,20,17,{kind:'runes',shut:1}],[34,-122.5,3,20,17,{kind:'armoury',tower:50}],[34,-151,3,20,17,{kind:'weavers',broken:1}],[34,-184,3,20,17,{kind:'bakers',shut:1,tower:46}],[72,-66,3,20,16,{kind:'tavern',tower:40}],[72,-93,3,20,16,{kind:'runes',broken:1,burn:false}]];
 for(const [x,z,q,w,d,o] of H){yield;yield* villa(x,z,q,w,d,o)}
 // a second row, taller, seen over the roofs of the first
 for(const [x,z,q,w,h] of[[-72,-66,1,18,17],[-84,-146,1,20,22],[-80,-178,1,20,16],[74,-134,3,20,20],[78,-172,3,22,17],[-66,-214,0,20,15],[62,-212,0,20,15]]){yield;plain(x,z,q,w,16,h)}
 // pedestals with golden guardians, trees, market
 for(const [x,z,q] of[[-17.2,-99,1],[-17.2,-171,1],[17.2,-140,3],[17.2,-196,3],[-17.2,-56,1],[61.5,-79.5,3]])pedestal(x,Y.ter,z,1.5,q);
 for(const [x,z,q,y,k] of[[-10.6,-57.5,1,Y.court,0],[-10.6,-92,1,Y.court,1],[-10.6,-126,1,Y.court,2],[-10.6,-182,1,Y.court,3],[10.6,-146,3,Y.court,1],[10.6,-163,3,Y.court,2],[17.8,-57,3,Y.court,0]]){yield;stall(x,z,q,y,k)}
 for(let z=-56;z>-196;z-=14)for(const s of[-1,1])lamps.push([s*8.7,Y.court,z-(s>0?7:0),1.18]);
 for(const [x,z,q] of[[-9.6,-73,.4],[9.8,-88,-.5],[-9.8,-139,.4],[9.8,-176,-.4],[16.6,-90,-1.2]]){const b=g(x,z,'alive');b.at(x,Y.court,z,q);b.box(-.75,0,-.3,.75,.35,.3,c.gold,m.gold);b.box(-.62,.35,-.16,.62,2.5,.16,c.deep,m.gold,0,'');for(const f of[1,-1])b.quad(...(f>0?[[-.52,.5,.17],[.52,.5,.17],[.52,2.35,.17],[-.52,2.35,.17]]:[[.52,.5,-.17],[-.52,.5,-.17],[-.52,2.35,-.17],[.52,2.35,-.17]]),c.teal,m.holo);b.box(-.75,2.5,-.24,.75,2.72,.24,c.gold,m.gold,0,'');b.home();S3('alive',x-.6,Y.court,z-.6,x+.6,Y.court+2.5,z+.6)}
 for(let i=0;i<46;i++){const s=R.c(.5)?1:-1,z=-R.r(52,196);const x=s*(R.c(.6)?24.4:R.r(47,60));if(s>0&&z>-106||Math.abs(z+108)<8||[-60,-89,-130,-159,-187,-122.5,-151,-184].some(q=>Math.abs(q-z)<4))continue;(R.c(.6)?inst.bush:inst.crate).push({x,z,y:Y.ter,s:R.r(.8,1.3),r:R()*6})}
 for(const [x,z] of[[-52,-74],[-54,-104],[-54,-118],[-56,-150],[-54,-172],[-50,-205],[-92,-100],[-100,-122],[-98,-160],[-96,-206],[54,-122],[54,-150],[56,-168],[50,-200],[96,-90],[100,-118],[98,-150],[96,-196],[90,-70],[-92,-76],[-56,-52],[34,-48]])inst.tree.push([x,Y.ter,z,R.r(1,1.45),R()*6]);
}
function pedestal(x,y,z,s,q,set='all'){const b=g(x,z);b.box(x-1.5*s*.7,y,z-1.5*s*.7,x+1.5*s*.7,y+.4,z+1.5*s*.7,c.dark,0,0,'');b.box(x-s*.85,y+.4,z-s*.85,x+s*.85,y+1.5,z+s*.85,c.stone,0,0,'');b.box(x-s*.98,y+1.5,z-s*.98,x+s*.98,y+1.75,z+s*.98,c.gold,m.cast,.85,'');b.box(x-s*.92,y+.4,z-s*.92,x+s*.92,y+.55,z+s*.92,c.stone,m.marble,0,'');for(let k=0;k<4;k++){const w=k*PI/2;b.put('shield',x+Math.sin(w)*s*.85,y+1.0,z+Math.cos(w)*s*.85,.62,w)}S3('all',x-s,y,z-s,x+s,y+1.75,z+s);S3('all',x-s*.6,y+1.75,z-s*.6,x+s*.6,y+1.75+s*2,z+s*.6);inst.guard.push([x,y+1.75,z,s*1.55,q*PI/2])}
/** a house that is only looked at: walls, windows, roof */
function plain(cx,cz,q,w,d,h){const fr=frame(cx,Y.ter,cz,q),b=fr.b(),x=w/2,z=d/2;b.box(-x,-.2,-z,x,h,z,c.pale,0);
 // Side streets and gables are visible from the air and the canal.
 for(const s of[-1,1]){
  b.at(cx,Y.ter,cz,(q+s)*PI/2);
  b.box(-z,.15,x,z,1.1,x+.25,c.dark,m.marble);
  for(let y=1.65;y<h-4.8;y+=5.2){
   for(const X of[-4.6,0,4.6]){
    const win={x:X,w:2.05,h:3.65,y};
    b.pane(win,x+.04,c.gold,m.glass);b.trim(win,x+.03,c.gold,m.gold,.19,.17)
   }
   b.box(-z,y+3.9,x,z,y+4.18,x+.28,c.stone,m.marble,0,'')
  }
  const rose={x:0,w:2.8,h:4.1,y:h+.85};
  b.pane(rose,x+.04,c.gold,m.glass);b.trim(rose,x+.03,c.gold,m.gold,.26,.23);
  for(const t of[-1,1])b.beam([0,h+d*.54,x+.12],[t*(z-1),h+.1,x+.12],.33,c.gold,m.gold);
  b.row('corbel',[-z,h-.12,x+.12],[z,h-.12,x+.12],1.42,1.05)
 }
 for(const k of[0,2]){b.mx=new T.Matrix4().multiplyMatrices(fr.b().mx,new T.Matrix4().makeRotationY(k*PI/2));for(let y=1.4;y<h-3.4;y+=5.2)for(let i=0;i<4;i++){const H={x:lerp(-x,x,(i+.5)/4),w:1.9,h:3.6,y};b.pane(H,z+.02,c.gold,m.glass);b.trim(H,z,c.gold,m.gold,.22,.16)}}fr.b();b.box(-x-.2,h-1.3,-z-.2,x+.2,h-.1,z+.2,c.gold,m.knot,Y.ter+h-1.3,'');for(const s of[1,-1]){b.row('corbel',[-s*x+s,h-1.35,s*(z+.0)],[s*x-s,h-1.35,s*(z+.0)],1.1,1.2);b.row('corbel',[s*x,h-1.35,s*z-s],[s*x,h-1.35,-s*z+s],1.1,1.2)}for(const X of[-x,x])for(const Z of[-z,z])b.box(X-.6,0,Z-.6,X+.6,h,Z+.6,c.stone,0);b.roof(-x,x,-z,z,h,d*.62,{over:1.3});fr.box('all',-x,0,-z,x,h,z);roofSolids(fr,'all',x+.9,z,h,d*.62)}
// ---- the canal and its ships ----
const ships=[];
function canal(){const b=g(40,-78),{x0,x1,z0,z1,y}=CAN;b.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],c.blue,m.water);b.quad([x0,-.8,z1],[x1,-.8,z1],[x1,-.8,z0],[x0,-.8,z0],c.dark,m.rubble);
 const w=(a,b2,e,f,yt)=>b.quad([a,-.8,b2],[e,-.8,f],[e,yt,f],[a,yt,b2],c.stone,0);w(x0,z0,x0,z1,Y.court);w(x1,z1,x1,z0,Y.ter);w(x0,z0,x1,z0,Y.ter);w(x1,z1,x0,z1,Y.ter);b.quad([AV,Y.court,z0],[x0,Y.court,z0],[x0,Y.ter,z0],[AV,Y.ter,z0],c.stone,0);b.quad([x0,Y.court,z1],[AV,Y.court,z1],[AV,Y.ter,z1],[x0,Y.ter,z1],c.stone,0);
 for(const [z,q] of[[z0,0],[z1,PI]]){b.at((x0+x1)/2,y-.6,z,q);for(const x of[-11,0,11]){const h={x,w:6.5,h:4.6};b.pane(h,.05,c.black,m.rubble);b.trim(h,.02,c.gold,m.gold,.35,.3)}b.home()}
 rail([x0,Y.court,z0],[x0,Y.court,-84]);rail([x0,Y.court,-74],[x0,Y.court,z1]);rail([x1,Y.ter,z0],[x1,Y.ter,z1]);rail([AV,Y.ter,z0-.2],[x1,Y.ter,z0-.2]);rail([AV+6,Y.ter,z1+.2],[x1,Y.ter,z1+.2]);falls.push([39.5,Y.ter-.3,z0+.5,7,Y.ter-y,0]);
 // the floating quay
 const q=g(30,-79,'alive');q.lathe(31,-79,[[2,-.1+.4],[6.8,1.0],[7.4,1.5],[7.4,2.02],[0,2.02]],36,c.stone,m.marble);q.lathe(31,-79,[[7.42,1.35],[7.55,1.5],[7.42,1.7]],36,c.teal,m.teal,1.7);q.lathe(31,-79,[[7.3,2.02],[7.5,2.12],[7.0,2.12],[7.0,2.02]],36,c.gold,m.gold);q.box(20.8,1.8,-81.5,25,2.02,-76.5,c.stone,m.marble,0,'');S3('alive',20.8,.5,-81.5,25,2.02,-76.5);SP('alive',round(31,-79,7.2,14),.4,2.02);for(const [x,z,s] of[[34,-82,1],[35.2,-81,.8],[34.4,-80.4,.7],[34.2,-82,.8]])q.at(x,x===34.2?3.02:2.02,z,x).box(-s/2,0,-s/2,s/2,s*.8,s/2,c.wood,m.wood,1).home();S3('alive',33.4,2,-82.8,36,3.4,-80);
 // hanging fountain: a bowl of stone in the air that pours into the canal
 const f=g(50,-58,'alive');f.lathe(50,-61,[[.4,9.6],[3.4,11],[4.2,11.8],[4.2,12.3],[3.9,12.3],[3.7,11.9],[0,11.7]],28,c.stone,m.marble);f.lathe(50,-61,[[4.22,11.8],[4.36,12],[4.22,12.2]],28,c.teal,m.teal,1.5);f.disc(50,12,-61,3.8,28,c.teal,m.water,0);for(let i=0;i<3;i++){const a=i*2.1;f.taper(50+Math.cos(a)*2,-61+Math.sin(a)*2,.02,.02,.32,.32,12.8,13.7,c.teal,m.teal,1.3);f.taper(50+Math.cos(a)*2,-61+Math.sin(a)*2,.32,.32,0,0,13.7,15.2,c.teal,m.teal,1.3)}falls.push([50,10.2,-61,2.4,10,.6,'alive']);SP('alive',round(50,-61,4.2,10),9.8,12.3)
}
/** a longship; sails and lines of light under the keel */
function ship(size=1,sails=1){const b=new Kit(),L=9,N=22,W=2.2,h=1.5,sec=t=>{const u=t*2-1,w=W*Math.pow(1-Math.pow(Math.abs(u),2.6),.6),k=Math.pow(Math.abs(u),4)*2.5;return[u*L,w,k]};const ring=t=>{const [x,w,k]=sec(t),P=[];for(let j=0;j<=8;j++){const a=j/8*PI,s=Math.cos(a);P.push([Math.sign(s)*Math.pow(Math.abs(s),.7)*w,k+h-Math.pow(Math.sin(a),.8)*h,x])}return P};
 for(let i=0;i<N;i++){const A=ring(i/N),B=ring((i+1)/N);for(let j=0;j<8;j++){b.quad(A[j+1],A[j],B[j],B[j+1],c.wood,m.wood,1);b.quad(A[j],A[j+1],B[j+1],B[j],c.dwood,m.wood,1)}for(const j of[0,8]){b.beam(A[j],B[j],.2,c.gold,m.gold)}if(i>4&&i<N-4)for(const j of[0,8]){const p=A[j];b.add(new T.CylinderGeometry(.42,.42,.08,14),new T.Matrix4().makeRotationZ(PI/2).setPosition(p[0]+Math.sign(p[0])*.06,p[1]-.2,p[2]),i%2?c.blue:c.deep,m.gold)}}
 b.box(-1.6,.55,-6,1.6,.65,6,c.wood,m.wood,1,'');for(const s of[-1,1]){const z=s*L;b.tube([[0,3.6,z*.97],[0,4.7,z*1.05],[0,5.7,z*1.02],[0,6.1,z*.93]],t=>lerp(.34,.16,t),7,c.gold,m.gold);if(s<0)b.dragon(0,5.4,z*1.0,0,-1,.8);else b.tube([[0,6.1,z*.93],[0,5.7,z*.86],[0,5.3,z*.92]],.13,6,c.gold,m.gold)}
 for(const s of[-1,1])b.box(s*.7-.08,-.12,-5,s*.7+.08,.0,5,c.teal,m.teal,2.2,'');b.cyl(0,.6,10.6,0,.16,.10,8,c.wood,m.wood);b.beam([-3.3,9.2,0],[3.3,9.2,0],.16,c.wood,m.wood);const f=(u,v)=>[u*3.1*(1-.06*v),9.1-v*6,-.15-Math.sin(v*2.7)*1.5*(1-.35*u*u)];for(let i=0;i<8;i++)for(let j=0;j<8;j++){const a=f(i/4-1,j/8),e=f((i+1)/4-1,j/8),d=f((i+1)/4-1,(j+1)/8),g2=f(i/4-1,(j+1)/8),k=i%4>1?C('#a9713e'):c.cream;b.quad(g2,d,e,a,k,m.cloth);b.quad(d,g2,a,e,k,m.cloth)}
 for(const s of[-1,1])b.beam([0,10.3,0],[0,2.3,s*7.4],.04,c.dwood,m.wood);return b.geo()}
/** small craft that cross the sky */
function flyer(){const b=new Kit();b.ball(0,0,0,.9,.45,2.6,c.silver,m.silver,0,14,9);b.ball(0,.32,-.9,.45,.3,.8,c.teal,m.teal,.7,10,7);for(const s of[-1,1]){b.tube([[s*.6,0,.4],[s*1.8,.15,.9],[s*2.6,.55,1.9]],t=>lerp(.32,.06,t),6,c.gold,m.gold);b.cyl(s*.75,-.15,.15,2.0,.2,.2,8,c.deep,m.gold);b.ball(s*.75,0,2.5,.2,.2,.7,c.teal,m.teal,3,8,6)}return b.geo()}

// ---- the hall terrace ----
function* hall(){const y=Y.hall,b=g(0,-350);
 // edge
 for(const s of[-1,1]){yield;rail([s*(STAIR.w+1.6),y,-248.3],[s*91.8,y,-248.3]);rail([s*91.8,y,-248.3],[s*121.6,y,-278]);rail([s*121.6,y,-278],[s*121.6,y,-404]);rail([s*121.6,y,-404],[s*94,y,-431.6])}rail([-94,y,-431.6],[94,y,-431.6]);
 // the great hall: nave with two rows of columns, the empty throne at the end
 const W=34,z1=-296,z0=-392,h=30,D=.9,fz=z1,door={x:0,w:11,h:17.5};
 const fr=frame(0,y,(z0+z1)/2,0),L=(z1-z0)/2;let q=fr.b();q.arches(W*2,h,1.6,[door,{x:-22,w:6.5,h:15,y:4},{x:22,w:6.5,h:15,y:4}],c.pale,0,0,0,L-1.6);for(const x of[-22,22]){const w={x,w:6.5,h:15,y:4};q.pane(w,L-1,c.gold,m.glass);q.trim(w,L,c.gold,m.gold,.6,.4)}q.trim(door,L,c.gold,m.gold,1.1,.7);q.trim({x:0,w:14.4,h:19.4},L,c.stone,0,.9,.4);q.crest(0,23.4,L+.5,2);for(const X of[-31,-13,13,31]){q.box(X-2,0,L,X+2,1.6,L+3,c.dark,0);q.lathe(X,L+1.4,[[1.6,1.6],[1.3,2.2],[1.15,2.6],[1.05,h-8],[1.5,h-7.2],[1.9,h-6]],20,c.pale,m.marble,14);q.lathe(X,L+1.4,[[1.2,6],[1.32,6.2],[1.32,7.4],[1.2,7.6]],20,c.gold,m.knot,-1.3);q.box(X-2,h-6,L,X+2,h-4.6,L+3,c.gold,m.gold,0,'');fr.box('all',X-1.7,0,L,X+1.7,h-4.6,L+2.8)}
 yield;
 // The court facade. Bring the column bases, arch and cornice forward
 // in layers, leaving a clear view into the nave between the standards.
 for(const s of[-1,1]){
  for(const X of[s*13,s*31]){
   q.lathe(X,L+1.4,[[1.54,2],[1.55,2.32],[1.18,2.47],[1.18,2.66]],20,c.gold,m.gold);
   q.lathe(X,L+1.4,[[1.16,20.3],[1.32,20.6],[1.32,21.4],[1.14,21.55]],20,c.gold,m.gold);
   for(let i=-2;i<=2;i++){
    const a=i*.59,dx=1.1*Math.sin(a),dz=1.4+1.1*Math.cos(a);
    q.beam([X+dx,7.6,L+dz],[X+dx,20.5,L+dz],.13,c.gold,m.cast,.85)
   }
   q.box(X-2.2,h-4.6,L-.1,X+2.2,h-3.2,L+3.25,c.stone,m.wall,0,'');
   q.crest(X,h-5.3,L+3.05,.62)
  }
  q.banner(s*9.6,22,L+.65,3.5,13.8,c.blue);
  q.banner(s*27.5,21,L+.65,2.4,10.2,c.red);
  q.box(s*6.9,0,L,s*7.8,12,L+.86,c.dark,m.marble);
  q.box(s*7.1,.8,L+.86,s*7.56,11.6,L+.93,c.gold,m.rune,y+.8,'');
  q.box(s*6.55,0,L,s*8.1,1.2,L+1.25,c.gold,m.knot,y,'');
  for(const side of[-1,1])q.box(s*22+side*1.32,4,L-1,s*22+side*1.32+.13,17.5,L-.75,c.gold,m.gold);
  q.box(s*18,2.9,L,s*26,4,L+.9,c.stone,m.marble);
  q.box(s*17.8,3.7,L,s*26.2,4.05,L+1,c.gold,m.gold,0,'')
 }
 for(let i=0;i<23;i++){
  const a=PI*(i+.04)/23,d=PI*(i+.96)/23,r=i===11?8.8:8.12;
  const p=(a,r)=>[Math.cos(a)*r,12+Math.sin(a)*r,L+.83];
  q.quad(p(a,6.65),p(a,r),p(d,r),p(d,6.65),i%2?c.deep:c.gold,m.gold)
 }
 q.row('corbel',[-34,h-1.45,L+.36],[34,h-1.45,L+.36],1.32,1.65);
 q.box(-34,h-2.95,L,34,h-1.9,L+.45,c.deep,m.rune,y+h-2.92,'');
 {/* the gable: a tree of gold */const y0=h+1,zf=L+.12,B=(a,b,w=.6)=>q.beam([a[0],a[1],zf],[b[0],b[1],zf],w,c.gold,m.gold);B([0,y0],[0,y0+12],1);for(const s of[-1,1]){for(let i=0;i<5;i++){const yy=y0+1.5+i*2,r=(5-i)*4.6;q.tube([[0,yy,zf],[s*r*.45,yy+1.7,zf],[s*r*.85,yy+1.0,zf],[s*r,yy-.6,zf],[s*r*.86,yy-.8,zf]],t=>lerp(.42,.12,t),6,c.gold,m.gold)}for(let i=0;i<4;i++)q.tube([[0,y0+.4,zf],[s*(3+i*4.4),y0-.0+.5*Math.sin(i*2),zf],[s*(6+i*6),y0+.5,zf]],[.4,.1],5,c.gold,m.gold)}q.crest(0,y0+6.4,zf+.3,2.4);
  for(const s of[-1,1]){
   B([0,y0+14.6],[s*30,y0+.1],.45);
   for(let i=0;i<5;i++){
    const x=s*(5-i)*4.6,h=y0+.9+i*2;
    q.ball(x,h,zf+.2,.5,.75,.25,c.gold,m.gold,0,10,6);
    q.ball(x,h,zf+.38,.29,.51,.17,c.teal,m.teal,1.3,10,6)
   }
  }}
 q.box(-W-.4,h-4.6,L-.2,W+.4,h-3.4,L+.4,c.gold,m.knot,y+h-4.6,'');q.box(-W-1,h-1.4,-L-1,W+1,h,L+1,c.stone,0,0,'');q.box(-W-1.2,h-.4,-L-1.2,W+1.2,h+.2,L+1.2,c.gold,m.gold,0,'');
 for(const s of[-1,1]){q.box(s*W,0,-L,s*(W-1.6),h,L-1.6,c.pale,0);fr.box('all',s*W,0,-L,s*(W-1.6),h,L);for(let k=0;k<8;k++){const z=lerp(-L+7,L-9,k/7);q.box(s*W,0,z-1.4,s*(W+2.6),h-6,z+1.4,c.stone,0);q.taper(s*(W+1.3),z,1.5,1.6,.1,.1,h-6,h+4,c.gold,m.gold);fr.box('all',s*W,0,z-1.4,s*(W+2.6),h-6,z+1.4);if(k<7){const zz=z+(2*L-16)/14;for(const f of[1,-1]){q.mx=new T.Matrix4().multiplyMatrices(fr.b().mx,new T.Matrix4().makeRotationY(f*s*PI/2).setPosition(s*(f>0?W+.02:W-1.62),0,zz));const w={x:0,w:4.6,h:15,y:7};q.pane(w,.02,c.gold,m.glass,f<0&&k%2?1:0);q.trim(w,0,c.gold,m.gold,.4,.3)}q=fr.b()}}}
 q.box(-W,0,-L,W,h,-L+1.6,c.pale,0);fr.box('all',-W,0,-L,W,h,-L+1.6);fr.box('all',-W,0,L-1.6,-5.5,h,L);fr.box('all',5.5,0,L-1.6,W,h,L);for(let i=-11;i<11;i++){
  const x=i*.5;
  fr.box('all',x,12+Math.sqrt(5.5**2-(x+.25)**2),L-1.6,x+.5,h,L)
 }
 yield;// roofs in three tiers, each with its dragons
 yield;for(const [w,e,yy,r] of[[W,L,h,17],[W*.62,L*.94,h+12,15],[W*.32,L*.86,h+25,15]]){const t=new Kit();t.roof(-e,e,-w,w,0,r,{over:1.6,dragon:2.1});const o=q.p.length/3;q.mx=new T.Matrix4().multiplyMatrices(fr.b().mx,new T.Matrix4().makeRotationY(PI/2).setPosition(0,yy,0));for(let i=0;i<t.p.length/3;i++)q.v(t.p[i*3],t.p[i*3+1],t.p[i*3+2],t.n[i*3],t.n[i*3+1],t.n[i*3+2],t.c.slice(i*3,i*3+3),t.m[i*2],t.m[i*2+1]);for(const i of t.i)q.i.push(i+o);q=fr.b();if(yy>h){q.box(-w,yy-9,-e,w,yy,e,c.pale,0);for(const s of[-1,1])for(let k=0;k<8;k++){q.mx=new T.Matrix4().multiplyMatrices(fr.b().mx,new T.Matrix4().makeRotationY(s*PI/2).setPosition(s*(w+.02),yy-6,lerp(-e+5,e-5,k/7)));const w2={x:0,w:3,h:5};q.pane(w2,.02,c.gold,m.glass);q.trim(w2,0,c.gold,m.gold,.3,.2)}q=fr.b();fr.box('all',-w,yy-9,-e,w,yy,e)}roofSolids(fr,'all',e+.9,w,yy,r,true)}
 yield;// inside
 q.quad([-W,.08,L],[W,.08,L],[W,.08,-L],[-W,.08,-L],c.pave,m.marble);q.box(-3.6,.08,-L+16,3.6,.14,L-1,c.red,m.cloth);for(const s of[-1,1])q.box(s*3.6,.08,-L+16,s*4,.16,L-1,c.gold,m.gold);q.quad([-W,h-1.5,-L],[W,h-1.5,-L],[W,h-1.5,L],[-W,h-1.5,L],c.wood,m.wood,1);for(let k=0;k<8;k++){const z=lerp(-L+7,L-9,k/7);q.box(-W+1.6,h-3,z-.6,W-1.6,h-1.5,z+.6,c.gold,m.knot,y+h-2.9,'');for(const s of[-1,1]){const x=s*14;q.box(x-2,0,z-2,x+2,1.2,z+2,c.dark,0);q.lathe(x,z,[[1.9,1.2],[1.6,1.7],[1.4,2.2],[1.3,h-6.5],[1.7,h-6],[2.3,h-4]],20,c.pale,m.marble,16);q.lathe(x,z,[[1.46,8],[1.56,8.2],[1.56,9.4],[1.46,9.6]],20,c.gold,m.knot,-1.5);q.box(x-2.4,h-4,z-2.4,x+2.4,h-3,z+2.4,c.gold,m.gold,0,'');SP('all',round(x,z+(z0+z1)/2,1.7,8),y,y+h);if(k%2&&k<7){q.at(x,y,(z0+z1)/2+z+2.2).banner(0,17,0,3,9,k%4===1?c.blue:c.red);q=fr.b()}}}
 for(const s of[-1,1])for(const z of[-6,16]){q.box(s*7-1.1,0,z-7,s*7+1.1,.7,z+7,c.dark,0);q.box(s*7-1.2,.7,z-7.1,s*7+1.2,.86,z+7.1,c.gold,m.gold,0,'');q.box(s*7-.9,.75,z-6.8,s*7+.9,.90,z+6.8,c.black,m.rubble);fr.box('all',s*7-1.1,0,z-7,s*7+1.1,.8,z+7);for(let k=-2;k<=2;k++)fires.push([s*7,y+.8,(z0+z1)/2+z+k*2.8,1.9,2.4,'alive',k===0?1:0])}
 for(const s of[-1,1])for(const z of[-14,4,22]){yield;const x=s*23;q.box(x-1,.78,z-6,x+1,.92,z+6,c.wood,m.wood,1,'');for(const w of[-5.4,0,5.4])q.box(x-.8,0,z+w-.15,x+.8,.78,z+w+.15,c.dwood,m.wood);fr.box('all',x-1,0,z-6,x+1,.92,z+6);for(const w of[-1,1]){q.box(x+w*1.6-.22,.4,z-6,x+w*1.6+.22,.5,z+6,c.wood,m.wood,1,'');for(const u of[-5,0,5])q.box(x+w*1.6-.15,0,z+u-.1,x+w*1.6+.15,.4,z+u+.1,c.dwood,m.wood)}for(let i=0;i<18;i++){const X=x+(R()-.5)*1.5,Z=z+(R()-.5)*11,k=R.i(0,2);k===0?q.cyl(X,.92,1.14,Z,.07,.05,7,c.gold,m.gold):k===1?q.cyl(X,.92,.95,Z,.1,.2,10,c.silver,m.silver):q.ball(X,1.02,Z,.16,.1,.2,C('#a8743a'),m.cloth,0,8,5)}}
 {const z=-L+8;for(let k=0;k<5;k++){q.box(-9+k*1.1,k*.42,-L+1.6,9-k*1.1,(k+1)*.42,z+7-k*1.3,c.pale,m.marble);q.box(-9+k*1.1,(k+1)*.42-.1,z+6.98-k*1.3,9-k*1.1,(k+1)*.42,z+7.05-k*1.3,c.gold,m.gold,0,'');fr.box('all',-9+k*1.1,0,-L+1.6,9-k*1.1,(k+1)*.42,z+7-k*1.3)}const Y0=2.1;q.box(-2,Y0,z-3,2,Y0+1.2,z,c.gold,m.gold);q.box(-1.7,Y0+1.2,z-2.6,1.7,Y0+1.34,z-.1,c.red,m.cloth);q.box(-2,Y0+1.2,z-3.4,2,Y0+6,z-2.8,c.gold,m.knot,y+Y0+1.2,'');q.taper(0,z-3.1,2,.3,.2,.1,Y0+6,Y0+9.5,c.gold,m.gold);for(const s of[-1,1]){q.box(s*2,Y0,z-3,s*2.5,Y0+2.4,z+.1,c.gold,m.gold);q.dragon(s*2.25,Y0+2.2,z-.2,0,1,.55);q.dragon(s*1.9,Y0+6.6,z-3.1,s,0,.9);q.tube([[s*3.4,0,z-3],[s*4.6,5,z-3.6],[s*3,10,z-4],[s*5,16,z-4.6]],t=>lerp(.5,.15,t),8,c.gold,m.gold)}q.crest(0,Y0+4.6,z-2.72,.8);fr.box('all',-2.5,0,z-3.4,2.5,Y0+1.3,z);fr.box('all',-2.5,0,z-3.6,2.5,Y0+7,z-2.8);lamps.push([-7,y+1.7,(z0+z1)/2+z+1,.8],[7,y+1.7,(z0+z1)/2+z+1,.8])}
 rooms.unshift([-W+1.6,z0+1.6,W-1.6,z1-1.7,y-1,y+h]);
 // galleries of tall arches at both sides; Loki's place is the last arch in the west
 for(const s of[-1,1]){yield;const x0=44,x1=108,z=-300,H=20,D=9,n=5,b=g(s*76,z);b.at(s*76,y,z);const hs=[];for(let i=0;i<n;i++)hs.push({x:-32+(i+.5)*12.8,w:8.4,h:15.5});for(const [zz,t] of[[D/2-1.2,1],[-D/2,-1]]){b.arches(64,H,1.2,hs,c.pale,0,0,0,zz);for(const k of hs)b.trim(k,t>0?zz+1.2:zz-.3,c.gold,m.gold,.5,.3)}b.box(-32.4,H-3.4,D/2,32.4,H-2.2,D/2+.3,c.gold,m.knot,y+H-3.4,'');b.box(-33,H,-D/2-.6,33,H+.8,D/2+.6,c.stone,0,0,'');b.box(-32,H-.3,-D/2+1.2,32,H,D/2-1.2,c.wood,m.wood,0,'t');for(let i=0;i<=n;i++){const X=-32+i*12.8;b.box(X-1.6,0,D/2,X+1.6,H-4,D/2+1.2,c.stone,0);b.taper(X,D/2+.6,1.4,.7,.05,.05,H+.8,H+7,c.gold,m.gold);const p=s*76+X;S3('all',p-2.2,y,z-D/2,p+2.2,y+H,z+D/2+1.2);if(i<n&&!(s<0&&i===0)&&i%2)b.banner(X+6.4,14.6,0,2.6,6.4)}b.home();S3('all',s*76-33,y+15.8,z-D/2-.6,s*76+33,y+H+.8,z+D/2+.6)}
 // the last arch is closed at the back, so that it lies in shadow
 {const b=g(-101,-300);b.box(-108,y,-305.4,-95,y+16,-304.6,c.dark,0,0,'');S3('all',-108,y,-305.6,-95,y+16,-304.4);b.box(-106.2,y+.0,-304.6,-97.2,y+.55,-303.4,c.stone,0,0,'');rooms.push([-106.2,-304.6,-97.2,-296,y-1,y+15.5])}
 for(const [x,z] of[[-30,-268],[30,-268],[-60,-275],[60,-275]])pedestal(x,y,z,x*x<1000?3:2,0);
 for(const [x,z] of[[-14,-262],[14,-262],[-14,-284],[14,-284],[-46,-262],[46,-262]])lamps.push([x,y,z,1.3]);for(const [x,z] of[[-84,-272],[-98,-284],[84,-272],[98,-284],[-104,-330],[104,-330],[-108,-360],[108,-360],[-70,-330],[70,-330],[-72,-372],[72,-372],[-100,-392],[100,-392]])inst.tree.push([x,y,z,R.r(1.1,1.6),R()*6]);for(let i=0;i<30;i++){const s=R.c(.5)?1:-1;inst.bush.push({x:s*R.r(56,112),z:-R.r(320,398),y,s:R.r(.9,1.5),r:R()*6})}
}
/** a high arched way that carries water and people from hill to hill: seen over the roofs to the west */
function viaduct(P,top,w,span,H){
 // A round landing and paired beacons close the exposed end of the road.
 const [x,z]=P[0],pad=g(x,z);
 pad.lathe(x,z,[[3,-80],[4,top-7],[6,top-2],[6,top+.5],[0,top+.5]],24,c.pale,m.marble);
 pad.lathe(x,z,[[6.1,top-1.6],[6.1,top-.3]],24,c.gold,m.knot,top-1.6);
 SP('all',round(x,z,4,16),-80,top-2);
 SP('all',round(x,z,6,24),top-2,top+.5);
 const heading=Math.atan2(P[1][1]-z,P[1][0]-x);
 for(const side of[-1,1])lamps.push([x+5.2*Math.cos(heading+side*1.8),top+.5,z+5.2*Math.sin(heading+side*1.8),1]);
 for(let k=0;k<P.length-1;k++){const [x0,z0]=P[k],[x1,z1]=P[k+1],L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/span),ry=Math.atan2(-(z1-z0),x1-x0),s=L/n;for(let i=0;i<n;i++){const t=(i+.5)/n,x=lerp(x0,x1,t),z=lerp(z0,z1,t),b=g(x,z);b.at(x,top-H,z,ry);b.arches(s,H,w,[{x:0,w:s*.74,h:H*.80}],c.pale,0,0,0,-w/2);for(const f of[w/2,-w/2-.25]){b.trim({x:0,w:s*.74,h:H*.80},f,c.stone,0,.7,.25);b.box(-s/2,H-2.2,f,s/2,H-1,f+.25,c.gold,m.knot,top-2.2,'')}b.box(-s/2,H,-w/2-.5,s/2,H+.5,w/2+.5,c.pave,m.pave,0,'');
   const left=-s/2+(i===0?5:0),right=s/2-(i===n-1?6.4:0);
   for(const f of[-1,1]){
    b.box(left,H+.5,f*(w/2),right,H+1.5,f*(w/2+.35),c.stone,0,0,'');
    b.box(left,H+1.5,f*(w/2-.1),right,H+1.7,f*(w/2+.45),c.gold,m.gold,0,'');
    b.box(left,H+.5,f*2.5,right,H+.53,f*2.7,c.gold,m.gold)
   }const pw=s*.13;b.box(-s/2-pw,-110,-w/2-.3,-s/2+pw,0,w/2+.3,c.pale,0,0,'');b.home();const ux=(x1-x0)/L,uz=(z1-z0)/L,bx=(a,h)=>[[a,h],[a,-h],[-a,-h],[-a,h]];SP('all',bx(s/2,w/2+.4).map(([a,h])=>[x+ux*a-uz*h,z+uz*a+ux*h]),top-H*.20,top+.5);
   for(const f of[-1,1])SP('all',[[left,w/2],[right,w/2],[right,w/2+.35],[left,w/2+.35]].map(([a,h])=>[x+ux*a-uz*f*h,z+uz*a+ux*f*h]),top+.5,top+1.7);
   SP('all',bx(pw,w/2+.3).map(([a,h])=>[x-ux*s/2+ux*a-uz*h,z-uz*s/2+uz*a+ux*h]),-110,top)}
  const b=g(x1,z1),T=w*.9;
  // A covered turn, with columns parallel to the bisector of the two
  // spans. Keep the middle open at both street and lookout level.
  b.box(x1-T,-110,z1-T,x1+T,top+.54,z1+T,c.pave,m.pave);
  const [x2,z2]=P[k+2]||[2*x1-x0,2*z1-z0],d=Math.hypot(x2-x1,z2-z1);
  const theta=Math.atan2((z1-z0)/L+(z2-z1)/d,(x1-x0)/L+(x2-x1)/d);
  for(const side of[-1,1])for(const forward of[-1,1]){
   const X=x1+2.2*forward*Math.cos(theta)-4.8*side*Math.sin(theta);
   const Z=z1+2.2*forward*Math.sin(theta)+4.8*side*Math.cos(theta);
   b.lathe(X,Z,[[1,top+.54],[1,top+1.4],[.68,top+2],[.68,top+12],[1.2,top+13]],12,c.cream,m.marble);
   b.lathe(X,Z,[[.77,top+2],[.77,top+3.1]],12,c.gold,m.knot,top+2);
   SP('all',round(X,Z,.76,10),top+.5,top+13)
  }
  b.box(x1-T,top+13,z1-T,x1+T,top+15,z1+T,c.pale,0,0,'');
  b.box(x1-T-1,top+15,z1-T-1,x1+T+1,top+16.4,z1+T+1,c.gold,m.knot,top+15.2,'');for(let q=0;q<4;q++){b.at(x1,top+16.4,z1,q*PI/2);b.arches(T*1.7,9,.9,[{x:0,w:T*.9,h:7.2}],c.stone,0,0,0,T*.85-.9);b.trim({x:0,w:T*.9,h:7.2},T*.85,c.gold,m.gold,.4,.2);b.home()}b.box(x1-T,top+25.4,z1-T,x1+T,top+26.4,z1+T,c.gold,m.gold,0,'');b.taper(x1,z1,T,T,.3,.3,top+26.4,top+37,c.slate,m.roof);b.taper(x1,z1,.4,.4,0,0,top+36,top+44,c.gold,m.gold);// A real floor and ceiling surround the four open lookout arches.
  S3('all',x1-T,-110,z1-T,x1+T,top+.54,z1+T);
  S3('all',x1-T,top+13,z1-T,x1+T,top+16.4,z1+T);
  for(const sx of[-1,1])for(const sz of[-1,1])
   S3('all',x1+sx*T*.45,top+16.4,z1+sz*T*.45,x1+sx*T*.85,top+25.4,z1+sz*T*.85);
  S3('all',x1-T,top+23.6,z1-T,x1+T,top+26.4,z1+T)}}
/** the palace: a tower split from top to bottom, held by flying arches, with a balcony high over the realm */
function* palace(){const x=0,z=-470,b=g(0,z),P=c.cream;const rib=(X,Z,a,d,y0,y1,k=.45)=>{
  // Keep the lanes between flying buttresses open all the way through.
  for(let i=0;i<8;i++){
   const f=lerp(1,k,(i+.5)/8);
   S3('all',X-a*f,lerp(y0,y1,i/8),Z-d*f,X+a*f,lerp(y0,y1,(i+1)/8),Z+d*f)
  }
  const r=a*k;
  b.taper(X,Z,a,d,r,d*k,y0,y1,P,m.tower,-2);
  b.box(X-r-.48,y1-1.8,Z-r-.48,X+r+.48,y1+.36,Z+r+.48,c.gold,m.knot,y1-1.8,'');
  b.taper(X,Z,r+.32,r+.32,.32,.32,y1+.36,y1+11,c.slate,m.roof);
  b.taper(X,Z,.52,.52,0,0,y1+10,y1+16,c.gold,m.gold);
  S3('all',X-r,y1,Z-r,X+r,y1+.36,Z+r);
  S3('all',X-r*.62,y1+.36,Z-r*.62,X+r*.62,y1+6,Z+r*.62);
  for(const side of[-1,1]){
   b.at(X,y1,Z,side>0?0:PI);
   const h={x:0,w:2.35,h:9,y:-13};
   b.pane(h,r+.75,c.teal,m.teal,.86);b.trim(h,r+.71,c.gold,m.gold,.36,.29);
   b.beam([0,-14,r+.75],[0,-5,r+.75],.16,c.gold,m.gold);
   b.home()
  }
  for(const [sx,sz] of[[-1,-1],[1,-1],[1,1],[-1,1]])b.beam([X+sx*a,y0,Z+sz*d],[X+sx*a*k,y1,Z+sz*d*k],1.3,c.gold,m.gold)};
 b.taper(0,z,62,40,56,35,-30,58,P,m.tower,-2);b.box(-57,56,z-36,57,59,z+36,c.gold,m.knot,56.5,'');b.taper(0,z,44,30,40,27,58,96,P,m.tower,-2);b.box(-41,95,z-28,41,98,z+28,c.gold,m.gold,0,'');
 for(const [s,set,top] of[[-1,'all',262],[1,'gold',246],[1,'broke',168]]){yield;/* the two blades of the tower; one is struck down in the fall */const b=g(0,z,set);b.home();if(set==='broke')for(let k=0;k<26;k++){const e=2+R()*5;b.at(13+(R()-.5)*18,140+R()*9,z+(R()-.5)*18,R()*6,1,R(),R()).box(-e*.5,-e,-e*.5,e*.5,e,e*.5,c.stone,m.rubble,0,'').home()}const A=[[s*2.6,z+17],[s*23,z+13],[s*23,z-13],[s*2.6,z-17]],B=[[s*2.6,z+8],[s*9,z+5],[s*9,z-5],[s*2.6,z-8]];const f=(p,q,r,t)=>b.quad(p,q,r,t,P,m.tower,-2);const lo=A.map(p=>[p[0],98,p[1]]),hi=B.map(p=>[p[0],top-(Math.abs(p[0])>3?26:0),p[1]]);const o=s>0?[0,1,2,3]:[3,2,1,0];for(let i=0;i<4;i++){const a=o[i],e=o[(i+1)%4];if(a===3&&e===0||a===0&&e===3){b.quad(lo[a],lo[e],hi[e],hi[a],c.teal,m.teal,.55);continue}f(lo[a],lo[e],hi[e],hi[a])}const t=o.map(i=>hi[i]);b.quad(t[0],t[1],t[2],t[3],P,m.wall);for(let i=0;i<4;i++)b.beam(lo[i],hi[i],1.6,c.gold,m.gold);// Follow the taper instead of filling the space beside the tips.
  for(let j=0;j<16;j++){
   const f=(j+.5)/16;
   SP(set,A.map(([x,z],i)=>[lerp(x,B[i][0],f),lerp(z,B[i][1],f)]),lerp(98,top-26,j/16),lerp(98,top-26,(j+1)/16))
  }
  for(let j=0;j<6;j++)S3(set,s*2.6,top-26+j*26/6,z-6,s*lerp(9,2.6,(j+.5)/6),top-26+(j+1)*26/6,z+6);
  if(set==='broke')continue;
  for(const [X,Z,a,h] of[[31,20,7,150],[33,-18,7,170],[50,26,6.5,104],[51,-22,6.5,118],[17,27,5,132]])rib(s*X,z+Z,a,a,40,h+R()*8);
  for(const [X,yy,h] of[[36,132,30],[52,100,26]])for(const Z of[-19,20]){const pts=Array.from({length:7},(_,i)=>{const t=i/6;return[s*lerp(X,X-18,t),yy-h*(1-Math.sin(t*PI/2))*.7,z+Z*lerp(1,.6,t)]});b.tube(pts,1.4,6,P,m.marble);b.tube(pts.map(p=>[p[0],p[1]+1.6,p[2]]),.5,5,c.gold,m.gold)}
  for(const [X,Z,h] of[[78,-452,96],[92,-480,120],[70,-500,140],[104,-440,74]]){const k=g(s*X,Z);k.taper(s*X,Z,8,8,6,6,-40,h,P,m.tower,-2);k.box(s*X-6.6,h-1,Z-6.6,s*X+6.6,h+1,Z+6.6,c.gold,m.gold,0,'');k.taper(s*X,Z,5,5,4,4,h,h+14,P,m.tower,-2);k.taper(s*X,Z,4.8,4.8,.1,.1,h+14,h+34,c.slate,m.roof);
   k.box(s*X-4.9,h+13,Z-4.9,s*X+4.9,h+14.4,Z+4.9,c.gold,m.gold,0,'');
   k.taper(s*X,Z,.52,.52,0,0,h+33,h+40,c.gold,m.gold);
   for(let i=0;i<4;i++){
    k.at(s*X,h,Z,i*PI/2);
    const win={x:0,w:3.5,h:9.6,y:2};
    k.pane(win,4.9,c.gold,m.glass);k.trim(win,4.89,c.gold,m.gold,.34,.27);
    k.banner(0,-3,6.55,5.6,14,c.blue);k.home()
   }
   S3('all',s*X-6.5,-40,Z-6.5,s*X+6.5,h+1,Z+6.5);
   S3('all',s*X-4.45,h+1,Z-4.45,s*X+4.45,h+14.4,Z+4.45)}}
 for(const [y0,y1,a0,a1,d0,d1] of[[-30,58,62,56,40,35],[59,96,44,40,30,27]]){
  for(let j=0;j<8;j++){
   const t=(j+.5)/8,w=lerp(a0,a1,t),d=lerp(d0,d1,t);
   S3('all',-w,lerp(y0,y1,j/8),z-d,w,lerp(y0,y1,(j+1)/8),z+d)
  }
 }
 S3('all',-57,56,z-36,57,59,z+36);S3('all',-41,95,z-28,41,98,z+28);
 b.at(0,98,z+26);const ar={x:0,w:9,h:15};b.box(-9,0,-14,9,20,0,P,0);b.trim(ar,.02,c.gold,m.gold,.8,.5);b.pane(ar,.05,c.gold,m.glass);b.taper(0,-7,10,8,.2,.2,20,38,c.slate,m.roof);b.crest(0,17.6,.3,1.2);b.home();S3('all',-9,98,z+12,9,118,z+26);
 yield;// Odin's balcony
 const bz=z+30;b.prism([[-12,bz-6],[12,bz-6],[14,bz+4],[9,bz+11],[0,bz+13.5],[-9,bz+11],[-14,bz+4]],94,98,c.pale,m.marble,0,true,true);const E=[[-12,bz-6],[-14,bz+4],[-9,bz+11],[0,bz+13.5],[9,bz+11],[14,bz+4],[12,bz-6]];SP('all',E,94,98.01);for(let i=0;i<6;i++)rail([E[i][0],98,E[i][1]],[E[i+1][0],98,E[i+1][1]]);for(const s of[-1,1]){
  b.beam([s*9,74,z+28],[s*9,94,bz+10],2.1,c.gold,m.gold);
  b.beam([s*9,83,z+28],[s*9,94,bz+10],1.5,c.cream,m.marble);
  b.at(0,98,z+26);b.banner(s*6.8,17,.22,3,10.2,c.red);b.home()
 }
 for(let i=0;i<6;i++){
  const [x0,z0]=E[i],[x1,z1]=E[i+1];
  b.beam([x0,94.4,z0],[x1,94.4,z1],.8,c.gold,m.gold);
  b.beam([x0,97.3,z0],[x1,97.3,z1],.56,c.gold,m.gold)
 }
 spots.balcony=[0,98.1,bz+4,PI]}
/** the All-Father in gold, tall as a tower, west of the palace */
function colossus(){const x=-168,z=-345,b=g(x,z),y=-6,G=m.gold,k=c.gold;const at=(X,Y2,Z)=>[x+X,y+Y2,z+Z];b.home();b.taper(x,z,24,24,20,20,y-40,y+10,c.stone,0);b.box(x-21,y+8,z-21,x+21,y+11,z+21,c.gold,m.knot,y+8.6,'');
 S3('all',x-20,y-40,z-20,x+20,y+11,z+20);
 for(const s of[-1,1])S3('all',x+s*3,y+11,z-5,x+s*11,y+47,z+5);
 S3('alive',x-11,y+47,z-7,x+11,y+86,z+7);S3('alive',x-6,y+86,z-5,x+6,y+104,z+5);S3('fall',-64,Y.hall-1,-284,-49,Y.hall+9,-270)}
// ---- the root, and the place where the light ends ----
function* roots(){const v=new V3();for(const [k,L] of tubes.entries()){const P=ROOTS[k][0],b0=new Kit();for(let a=0;a<L.length-1;a+=20){yield;const S2=L.slice(Math.max(0,a-1),Math.min(L.length,a+22));const b=g(S2[10]?.[0]??S2[0][0],S2[10]?.[2]??S2[0][2]);const f=a/L.length;void f}
  const [Pp,ra,rb]=ROOTS[k],b=g(Pp[2][0],Pp[2][2]);b.tube(Pp,(t,a)=>bulge(t,a,lerp(ra,rb,t)),k<2||k===3?40:20,C('#7d766c'),m.cliff,0,150);
  /* veins of light in the bark */yield;const cv=new T.CatmullRomCurve3(Pp.map(p=>new V3(...p))),fr=cv.computeFrenetFrames(150);for(let s=0;s<(k===0?9:6);s++){yield;const pts=[],a0=R()*6.28;const i0=R.i(0,70),i1=Math.min(150,i0+R.i(40,90));for(let i=i0;i<=i1;i+=4){const p=cv.getPointAt(i/150),a=a0+Math.sin(i*.09+s)*.9,x=-Math.cos(a),y=Math.sin(a),r=bulge(i/150,a,lerp(ra,rb,i/150))+.02;pts.push([p.x+(fr.normals[i].x*x+fr.binormals[i].x*y)*r,p.y+(fr.normals[i].y*x+fr.binormals[i].y*y)*r,p.z+(fr.normals[i].z*x+fr.binormals[i].z*y)*r])}for(const [set,col] of[['alive',C('#ffb24a')],['fall',c.black]])g(pts[0][0],pts[0][2],set).tube(pts,k===0?.16:.4,5,col,set==='fall'?m.rot:m.glow,1.7,pts.length*3)}}
 yield;// the way there: a bridge of steps from the western edge down to the spur
 {const x0=-112,x1=-150,z=-108,b=g(-131,z),h=x=>lerp(Y.ter,Y.spur,(x0-x)/(x0-x1));slope('all',x1,z-4,x0,z+4,'x',Y.spur,Y.ter);const n=44;for(let i=0;i<n;i++){const a=lerp(x0,x1,i/n),e=lerp(x0,x1,(i+1)/n),y=h((a+e)/2);b.box(a,y-1.6,z-4,e,y-.02,z+4,c.cream,m.pave,0,'');S3('all',e,y-1.6,z-4,a,y-.05,z+4)}for(const s of[-1,1]){rail([x0,h(x0),z+s*3.9],[x1,h(x1),z+s*3.9]);b.tube(Array.from({length:9},(_,k)=>{const t=k/8,x=lerp(x0,x1,t);return[x,h(x)-1.6-11*Math.pow(Math.abs(t*2-1),2.3),z+s*3.4]}),.8,8,c.stone,m.marble)}lamps.push([x0,Y.ter,z+5.2,1.1],[x0,Y.ter,z-5.2,1.1])}
 // standing stones of the watch
 {const b=g(-180,-110);for(let i=0;i<7;i++){const a=lerp(-1.15,1.15,i/6),x=-172-Math.cos(a)*22+2,z=-109+Math.sin(a)*17.5;const y=Y.spur;if(Math.abs(a)<.25)continue;b.at(x,y,z,PI/2-a*.6);b.taper(0,0,1.1,.5,.75,.36,-1,6.4,c.dark,0);b.box(-.7,1.6,.44,.7,2.5,.5,c.dark,m.rune,y+1.6,'');b.box(-.6,3.4,.40,.6,4.3,.46,c.dark,m.rune,y+3.4,'');b.home();S3('all',x-.8,y-1,z-.9,x+.8,y+6.4,z+.9)}b.lathe(-172,-109,[[3.2,Y.spur],[3,Y.spur+.3],[2.4,Y.spur+.35],[2.2,Y.spur+.12],[0,Y.spur+.1]],24,c.stone,m.marble);b.disc(-172,Y.spur+.2,-109,2.2,20,c.teal,m.teal,.6)}
}
// ---- everything far away ----
function far(){const near=(x,z)=>x>-330&&x<270&&z>-560&&z<390;const T_=(k,x,y,z,s,a)=>inst.tower[k].push([x,y,z,s,a??R.i(0,3)*PI/2+R()*.3,R()<.42?y+(60+R()*70)*(Array.isArray(s)?s[1]:s):9e9]);
 for(let i=0;i<72;i++){const a=R()*6.283,d=lerp(430,1500,Math.pow(R(),.8)),x=Math.sin(a)*d,z=-150-Math.cos(a)*d*.95;if(near(x,z)||Math.abs(x)<150&&z>300||z>900)continue;// Keep even the smallest crags above the mist rescue plane.
  const s=R.r(.7,1.5),y=-36-R()*12;inst.rock.push([x,y-14,z,[72*s,58*s,64*s],R()*6]);const n=R.i(2,5);for(let k=0;k<n;k++){const b=R()*6.28,q=R()*42*s;T_(R.i(0,3),x+Math.cos(b)*q,y+14,z+Math.sin(b)*q,R.r(.6,1.35)*Math.min(1.25,s+.15))}for(let k=0;k<9;k++){const b=R()*6.28,q=(20+R()*38)*s;inst.house.push([x+Math.cos(b)*q,y+34*s*Math.sqrt(Math.max(.05,1-(q/(66*s))**2))-6,z+Math.sin(b)*q,R.r(.9,1.7),R.i(0,3)*PI/2])}}
 for(const [x,z,k,s] of[[-300,-420,0,1.3],[-262,-250,3,1],[-330,-300,1,1.2],[262,-300,1,1.25],[300,-210,0,1.1],[245,-120,3,.9],[-250,20,0,.85],[258,20,2,.9]]){inst.rock.push([x,-66,z,[60,56,54],x]);T_(k,x,-36,z,s,0);T_((k+1)%4,x+22,-40,z-16,s*.72,0);for(let i=0;i<8;i++){const b=i*.8;inst.house.push([x+Math.cos(b)*32,-26,z+Math.sin(b)*30,1.2,R.i(0,3)*PI/2])}}
}
function* towers(){const mk=f=>{const b=new Kit();f(b);return b.geo()},P=c.cream,q=m.tower,L=[];for(const f of[
 b=>{b.taper(0,0,9,9,7.4,7.4,-60,86,P,q,-1);b.box(-8.6,84,-8.6,8.6,87,8.6,c.gold,m.gold,0,'');b.taper(0,0,6.6,6.6,6,6,87,112,P,q,-1);for(const [x,z] of[[-1,-1],[1,-1],[1,1],[-1,1]])b.taper(x*7.4,z*7.4,1.2,1.2,.1,.1,87,103,c.gold,m.gold);b.box(-6.8,111,-6.8,6.8,113,6.8,c.gold,m.gold,0,'');b.taper(0,0,7,7,.2,.2,113,146,c.slate,m.roof)},
 b=>{for(const s of[-1,1]){b.taper(s*5.6,0,4.6,7,2.6,3,-60,s<0?168:150,P,q,-1);b.taper(s*5.6,0,2.4,2.8,.1,.1,s<0?168:150,s<0?182:163,c.gold,m.gold)}b.taper(0,0,14,10,12,9,-60,52,P,q,-1);b.box(-13,51,-10,13,54,10,c.gold,m.gold,0,'')},
 b=>{b.lathe(0,0,[[9,-60],[7.6,64],[8.8,68],[8.8,72],[6,74],[5.6,110],[6.8,113],[6.8,116]],18,P,q,14);b.lathe(0,0,[[8.9,67.6],[9.2,68.4],[9.2,71],[8.9,71.8]],18,c.gold,m.gold);b.lathe(0,0,[[7.2,115.6],[4.6,124],[2,140],[.1,166]],18,c.gold,m.roof,9)},
 b=>{b.taper(0,0,16,12,15,11,-60,40,P,q,-1);b.box(-16,39,-12,16,41,12,c.gold,m.gold,0,'');b.roof(-15,15,-11,11,41,15,{over:1.6,dragon:1.6});b.taper(-6,0,5,5,4.4,4.4,41,96,P,q,-1);b.taper(-6,0,5.2,5.2,.1,.1,96,122,c.slate,m.roof)}]){yield;L.push(mk(f))}return L}
const houseGeo=()=>{
 const b=new Kit();
 b.box(-6,-14,-4.6,6,7,4.6,c.pale,0,0,'');
 b.box(-6.2,5.95,-4.8,6.2,6.66,4.8,c.gold,m.gold,0,'');
 b.box(-6.25,-.45,-4.85,6.25,.3,4.85,c.dark,m.wall,0,'');
 for(const s of[0,2]){
  b.at(0,0,0,s*PI/2);
  for(const x of[-4.4,-1.5,1.5,4.4]){
   b.pane({x,w:1.4,h:3,y:2.4},4.63,c.gold,m.glass);
   b.box(x-.91,2.05,4.6,x+.91,2.4,4.86,c.stone,m.marble)
  }
  b.at(0,0,0,(s+1)*PI/2);
  b.pane({x:0,w:2.4,h:4.3,y:.28},6.04,c.dwood,m.wood);
  b.pane({x:0,w:1.6,h:2.6,y:7.5},6.04,c.gold,m.glass);
  for(const sign of[-1,1])b.box(sign*3.9,.3,6,sign*4.4,6,6.34,c.stone,m.wall)
 }
 b.home();b.roof(-6,6,-4.6,4.6,7,6.4,{over:.8,dragon:.8});return b.geo()
};
// The outer islands share one deformed rock mesh. Bin its upward-facing
// triangles once in local XZ. A landing samples the actual facets, including
// scale and rotation, without raycasting the whole scene during movement.
const rockBins=new Map(),islands=new Map();
const rockCell=(x,z)=>Math.floor(x*16)*64+Math.floor(z*16);
const islandCell=(x,z)=>Math.floor(x/128)*64+Math.floor(z/128);
function indexIslands(geo){
 const p=geo.attributes.position,v=i=>new V3().fromBufferAttribute(p,i);
 for(let i=0;i<p.count;i+=3){
  const tri=new T.Triangle(v(i),v(i+1),v(i+2));
  const normal=tri.getNormal(new V3());
  if(normal.y<=0)continue;
  const {min,max}=new T.Box3().setFromPoints([tri.a,tri.b,tri.c]);
  for(let x=Math.floor(min.x*16);x<=Math.floor(max.x*16);x++)
   for(let z=Math.floor(min.z*16);z<=Math.floor(max.z*16);z++){
    const k=x*64+z;
    if(!rockBins.has(k))rockBins.set(k,[]);
    rockBins.get(k).push(tri)
   }
 }
 for(const [x,y,z,[w,h,d],angle] of inst.rock){
  const r=1.3*Math.max(w,d),rock={x,y,z,w,h,d,c:Math.cos(angle),s:Math.sin(angle)};
  for(let i=Math.floor((x-r)/128);i<=Math.floor((x+r)/128);i++)
   for(let j=Math.floor((z-r)/128);j<=Math.floor((z+r)/128);j++){
    const k=i*64+j;
    if(!islands.has(k))islands.set(k,[]);
    islands.get(k).push(rock)
   }
 }
}
const downRay=new T.Ray(new V3(),new V3(0,-1,0)),hitPoint=new V3();
function islandTop(x,z){
 const nearby=islands.get(islandCell(x,z));if(!nearby)return OUT;
 let y=OUT;
 for(const r of nearby){
  const dx=x-r.x,dz=z-r.z,u=(r.c*dx-r.s*dz)/r.w,v=(r.s*dx+r.c*dz)/r.d;
  if(Math.abs(u)>1.3||Math.abs(v)>1.3)continue;
  const faces=rockBins.get(rockCell(u,v));if(!faces)continue;
  downRay.origin.set(u,2,v);
  for(const t of faces)if(downRay.intersectTriangle(t.a,t.b,t.c,true,hitPoint))y=Math.max(y,r.y+r.h*hitPoint.y)
 }
 return y
}
// Fit the same rotated footprints that are instanced for rendering. Leave
// daylight between the twin spires and clip solids with the broken skyline.
function islandBuildings(){
 const occupied=[];
 for(const [kind,L] of inst.tower.entries())for(const [x,y,z,s,a,cut] of L){
  const co=Math.cos(a)*s,si=Math.sin(a)*s;
  const part=(cx,w,d,low,high)=>{
   const poly=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+(cx+u)*co+v*si,z+v*co-(cx+u)*si]);
   const lo=y+low*s,hi=y+high*s;
   if(hi<=cut-6)SP('all',poly,lo,hi);
   else{SP('gold',poly,lo,hi);if(lo<cut-6)SP('broke',poly,lo,cut-6)}
  };
  occupied.push([x,z,[10,15,9,17][kind]*s]);
  if(kind===0){part(0,7.6,7.6,-60,87);part(0,6,6,87,113);part(0,3.3,3.3,113,134)}
  if(kind===1){
   part(0,12,9,-60,54);
   for(const side of[-1,1])part(side*5.6,2.7,3.5,54,side<0?168:150)
  }
  if(kind===2){
   for(const [rad,h0,h1] of[[7.65,-60,74],[5.6,74,116],[3.1,116,140]]){
    const P=round(x,z,rad*s,16),lo=y+h0*s,hi=y+h1*s;
    SP('gold',P,lo,hi);if(lo<cut-6)SP('broke',P,lo,Math.min(hi,cut-6))
   }
  }
  if(kind===3){part(0,15,11,-60,41);part(0,15,6,41,50);part(-6,4.4,4.4,41,96);part(-6,2.6,2.6,96,112)}
 }
 inst.house=inst.house.filter(t=>{
  const [x,,z,s,angle]=t,y=islandTop(x,z);
  if(y<-50||occupied.some(([u,v,r])=>Math.hypot(x-u,z-v)<r+7.3*s))return false;
  occupied.push([x,z,7.3*s]);t[1]=y;
  const fr=frame(x,y,z,Math.round(angle/(PI/2))%4);
  fr.box('all',-6*s,-14*s,-4.6*s,6*s,7*s,4.6*s);
  for(let j=0;j<5;j++){
   const d=4.6*s*(1-(j+.5)/5);
   fr.box('all',-6*s,(7+1.28*j)*s,-d,6*s,(7+1.28*(j+1))*s,d)
  }
  return true
 })
}
const rockGeo=()=>{const g2=new T.SphereGeometry(1,46,26),p=g2.attributes.position,n=new V3();for(let i=0;i<p.count;i++){n.fromBufferAttribute(p,i);const h=Math.sin(n.x*5+n.y*3)*Math.sin(n.z*5-n.y*4)*.13+Math.abs(Math.sin(n.x*11+n.z*8))*.08+Math.abs(Math.sin(n.z*15-n.x*7+n.y*5))*.05;const s=1+h;p.setXYZ(i,n.x*s*(n.y<0?1+n.y*.35:1),(n.y>.35?.35+(n.y-.35)*.5:n.y*(n.y<0?1.9:1))*s,n.z*s*(n.y<0?1+n.y*.35:1))}g2.computeVertexNormals();const b=new Kit();b.add(g2,null,c.cliff,m.cliff);return b.geo()};
/** corruption: ropes of black that creep out from where they landed, and spikes */
function* rot(){const from=[[-112,130,Y.gate],[-96,150,Y.gate],[2,-86,Y.court],[-8,-150,Y.court],[6,-190,Y.court],[-30,-108,Y.ter],[40,-150,Y.ter],[0,-280,Y.hall],[-70,-270,Y.hall],[60,-290,Y.hall],[0,100,Y.gate],[-180,-109,Y.spur],[4,320,Y.gate],[0,-340,Y.hall],[90,120,Y.gate]];for(const [x,z,y] of from){for(let k=0;k<7;k++){let a=k*.9+R()*.6,X=x,Z=z;const P=[[X,y+.1,Z]],L=R.i(5,10),r=R.r(.16,.55);for(let i=0;i<L;i++){a+=(R()-.5)*1.1;X+=Math.cos(a)*2.3;Z+=Math.sin(a)*2.3;const h=level(X,Z);if(Math.abs(h-y)>.8)break;P.push([X,y+R()*.35-.05,Z])}if(P.length>2)g(x,z,'fall').tube(P,(t,q)=>lerp(r,.05,t)*(1+.25*Math.sin(t*40+q*3)),7,c.black,m.rot,0,P.length*5)}
  yield;for(let k=0;k<9;k++){const a=R()*6.28,d=R()*2.4,h=R.r(.8,4.2)*(1-d/4);const b=g(x,z,'fall');b.at(x+Math.cos(a)*d,y-.3,z+Math.sin(a)*d,a,1,.25+R()*.35);b.taper(0,0,.35+R()*.3,.3,.01,.01,0,h,c.black,m.rot,0,false);b.home()}S3('fall',x-1,y-1,z-1,x+1,y+1.6,z+1)}
 for(let i=0;i<130;i++){const k=R(),p=k<.3?[R.r(-120,120),R.r(66,150),Y.gate]:k<.72?[R.r(-12.4,12.4),-R.r(46,196),Y.court]:k<.88?[R.r(-90,90),-R.r(256,292),Y.hall]:[R.c(.5)?R.r(18,22):-R.r(18,22),-R.r(110,195),Y.ter],s=.2+R()*R()*1.3;if(Math.abs(p[0])<1.6)continue;const y=level(p[0],p[1]);if(Math.abs(y-p[2])>.2)continue;g(p[0],p[1],'fall').at(p[0],y+s*.3,p[1],R()*6,1,R(),R()).box(-s,-s*.55,-s*.75,s,s*.55,s*.75,R.c(.7)?c.stone:c.gold,R.c(.8)?m.rubble:m.gold,0,'');if(s>.85)S3('fall',p[0]-s*.7,y-1,p[1]-s*.7,p[0]+s*.7,y+s*.7,p[1]+s*.7)}
 for(const [x,z,y] of[[-90,120,Y.gate],[60,110,Y.gate],[-6,-104,Y.court],[7,-172,Y.court],[-40,-272,Y.hall],[34,-286,Y.hall],[4,-60,Y.court]]){fires.push([x,y,z,2.6,3.0,'fall',1]);for(let k=0;k<4;k++)fires.push([x+(R()-.5)*3.4,y,z+(R()-.5)*3.4,1.1+R(),1+R()*1.4,'fall'])}
}
/** what stands between the gate and the white bridge */
function* gateCourt(){viaduct([[-300,60],[-158,-30],[-146,-66]],38,7,21,17);yield;viaduct([[-330,-262],[-214,-236],[-150,-196]],38,7,21,17);yield;viaduct([[330,-40],[176,-150],[186,-250]],30,7,21,16);for(const s of[-1,1]){for(const z of[150,126,102,78])lamps.push([s*9,Y.gate,z,1.3]);pedestal(s*13,Y.gate,64,2.4,0);pedestal(s*13,Y.gate,160,2.4,2);pedestal(s*12.5,Y.gate,312,2.2,0)}
 yield* villa(-62,112,1,24,18,{y:Y.gate,kind:'armoury',tower:52});yield;yield* villa(62,112,3,24,18,{y:Y.gate,kind:'healers',broken:1,tower:46});for(const s of[-1,1]){rail([s*7.2,Y.gate,58.4],[s*204,Y.gate,58.4]);for(const [x,z] of[[34,76],[92,76],[104,110],[92,136],[128,84],[150,96],[36,140],[168,74]])inst.tree.push([s*x,Y.gate,z,R.r(1,1.6),R()*6]);const b=g(s*100,96);b.prism(round(s*112,96,19,28),Y.gate-.2,Y.gate+.12,c.green,m.lawn);b.prism(round(s*162,84,16,28),Y.gate-.2,Y.gate+.12,c.green,m.lawn);for(let i=0;i<16;i++)inst.bush.push({x:s*R.r(96,170),z:R.r(72,108),y:Y.gate,s:R.r(.8,1.4),r:R()*6});
  const w=g(s*30,58);falls.push([s*34,Y.gate-1.2,57.2,6,74,1.2]);w.at(s*34,Y.gate-2,57.9,PI).trim({x:0,w:6.4,h:4.4,y:-3},.05,c.gold,m.gold,.6,.5);w.home();falls.push([s*40,Y.ter-3,-41.2,5,66,1.2])}
 for(const s of[-1,1]){const a=[];for(let i=0;i<=26;i++){const t=lerp(.26,2*PI-.26,i/26);a.push([Math.sin(t)*29.6,330-Math.cos(t)*29.6])}if(s>0)for(let i=0;i<26;i++)if(i!==12&&i!==13)rail([a[i][0],Y.gate,a[i][1]],[a[i+1][0],Y.gate,a[i+1][1]])}
 // the way home: a ring of stone and gold at the edge of the landing
 const b=g(0,330),z=356;b.at(0,Y.gate,z);b.add(new T.TorusGeometry(4.7,.62,10,48),new T.Matrix4().makeTranslation(0,4.5,0),c.stone,0);b.add(new T.TorusGeometry(4.7,.30,8,48),new T.Matrix4().makeTranslation(0,4.5,-.5),c.gold,m.gold);b.add(new T.TorusGeometry(4.7,.12,6,48),new T.Matrix4().makeTranslation(0,4.5,-.78),c.teal,m.teal,1.8);for(let k=0;k<12;k++){const a=k*PI/6;b.box(Math.cos(a)*4.7-.4,4.5+Math.sin(a)*4.7-.4,-.75,Math.cos(a)*4.7+.4,4.5+Math.sin(a)*4.7+.4,.75,c.gold,m.gold,0,'')}b.box(-6.4,0,-1.8,6.4,.3,1.8,c.dark,0);b.box(-5.6,.3,-1.3,5.6,.5,1.3,c.stone,0);for(const s of[-1,1]){b.taper(s*6.2,0,1.1,1.1,.6,.6,0,9,c.stone,0);b.taper(s*6.2,0,.7,.7,0,0,9,12,c.gold,m.gold);b.box(s*6.2-1,2.2,-1.12,s*6.2+1,3.1,-1,c.stone,m.rune,Y.gate+2.2,'')}b.home();for(const s of[-1,1])S3('all',s*4.2,Y.gate,z-.9,s*7.3,Y.gate+9,z+.9);S3('all',-7.3,Y.gate+8.6,z-.8,7.3,Y.gate+10,z+.8);S3('all',-5.6,Y.gate-1,z-1.3,5.6,Y.gate+.45,z+1.3);
}
export const HOME={x:OX,y:Y.gate+.45,z:356,yaw:PI,s:2.3};
/** the gates of Valhalla, in the yard east of the great hall. Behind them lies no room of Asgard but a place of its own (valhalla.js): main.js decides who they open for and stands the way through in them */
export const GATE_V={x:OX+86,y:Y.hall+.05,z:-409.4,yaw:0,s:2.45};
const VG={x:86,z:-404,w:8.4,h:11.6};let leaves=[],crack=null,vk=0,vShut=null;
function* valhalla(){const {x,z,w,h}=VG,y=Y.hall,b=g(x,z),hole={x:0,w,h},N=()=>b.at(x,y,z);for(const k of['bush','crate','tree'])inst[k]=inst[k].filter(o=>{const X=o.x??o[0],Z=o.z??o[2];return!(Math.abs(X-x)<13&&Z>z-10&&Z<z+36)});
 /* the block: an arch in front, thick sides, a closed back */N().arches(11.4,16,1.8,[hole],c.stone,0,0,0,-1.8);for(const s of[-1,1]){N().box(s*4.95-.75,0,-7.4,s*4.95+.75,16,-1.8,c.stone,0);S3('all',x+s*4.2,y,z-7.4,x+s*5.7,y+16,z)}N().box(-5.7,0,-8.4,5.7,16,-7.4,c.stone,0);S3('all',x-5.7,y,z-8.4,x+5.7,y+16,z-7.4);N().box(-5.7,11.9,-7.4,5.7,16,-1.8,c.stone,0);S3('all',x-5.7,y+11.9,z-7.4,x+5.7,y+16,z);yield;
 N().trim(hole,0,c.gold,m.gold,.85,.4);N().box(-5.9,13.1,.0,5.9,14.2,.42,c.gold,m.knot,y+13.1,'n');N().box(-6,16,-8.7,6,16.7,.6,c.gold,m.gold,0,'');N().roof(-5.4,5.4,-7.6,-.6,16.7,4.6,{over:.7,dragon:1.1});
 /* a round shield over the arch, and nine spears that stand behind it like rays: the hall is thatched with the one and raftered with the other */N().crest(0,15.2,.55,1.15);for(let i=-4;i<=4;i++){const a=i*.2;N().beam([Math.sin(a)*1.6,15.2+Math.cos(a)*1.6,.5],[Math.sin(a)*6.4,15.2+Math.cos(a)*6.4,.5],.13,c.gold,m.gold);N().at(x+Math.sin(a)*6.4,y+15.2+Math.cos(a)*6.4,z+.5,0,1,0,-a);b.taper(0,0,.32,.09,.01,.01,0,1.5,c.silver,m.silver);b.taper(0,0,.1,.06,.32,.09,-.4,0,c.silver,m.silver,0,false)}yield;
 for(const s of[-1,1]){/* towers with a cap of shields */const u=s*8;N().taper(u,-3.6,2.7,3.6,2.3,3.1,-.2,19,c.stone,0);S3('all',x+u-2.6,y-1,z-7.1,x+u+2.6,y+19,z-.1);for(const q of[5.4,12.6]){const k=1-q/19*.13;N().box(u-2.7*k-.16,q,-3.6-3.6*k-.16,u+2.7*k+.16,q+.9,-3.6+3.6*k+.16,c.gold,m.knot,q+y,'')}N().box(u-2.6,19,-7,u+2.6,19.8,-.2,c.gold,m.gold,0,'');N().taper(u,-3.6,2.4,3.2,.2,.2,19.8,27,c.slate,m.roof);N().taper(u,-3.6,.22,.22,.01,.01,26.6,29.4,c.gold,m.gold);for(const q of[3.2,16.2])N().crest(u,q,.0+(.12-q*.026),1.05);N().banner(s*8,11.9,.06,1.9,3.1,c.red);
  pedestal(x+s*7.4,y,z+6.4,2.1,0);lamps.push([x+s*5.4,y,z+13,1.35],[x+s*5.4,y,z+24,1.35])}
 /* a floor of darker stone with gold bands leads up to them */N();for(let i=0;i<4;i++)b.box(-4.2,.0,1.2+i*6,4.2,.045,1.5+i*6,c.gold,m.gold,0,'');for(const s of[-1,1])b.box(s*4.3-.14,.0,.4,s*4.3+.14,.05,24,c.gold,m.gold,0,'');b.home();yield;
 /* the two leaves: gold on oak, shields and bands, runes along the edge */const r=w/2,yt=h-r;for(const s of[-1,1]){const k=new Kit(),P=[];for(let i=0;i<=10;i++){const a=PI/2*(1-i/10);P.push([r-.05-Math.sin(a)*(r-.05),yt+Math.cos(a)*(r-.1)])}/* from the hinge up and over to the middle */const sh=new T.Shape();sh.moveTo(0,.04);for(const [a,q] of P.reverse().sort((a,q)=>a[0]-q[0]))sh.lineTo(a,Math.max(.1,yt+Math.sqrt(Math.max(0,(r-.08)**2-(r-.05-a)**2))));sh.lineTo(r-.05,.04);sh.closePath();const flip=new T.Matrix4();k.add(new T.ExtrudeGeometry(sh,{depth:.34,bevelEnabled:false}),flip.makeTranslation(0,0,-.17),c.wood,m.wood,1);for(const zz of[.17,-.29]){for(const q of[.3,3.3,6.3])k.box(.05,q,zz,r-.08,q+.42,zz+.12,c.gold,m.gold,0,'');k.box(r-.36,.1,zz,r-.06,h-.35,zz+.1,c.gold,m.gold,0,'');k.box(.03,.1,zz,.3,yt+.2,zz+.1,c.gold,m.gold,0,'')}for(const q of[2.0,5.0,8.0])k.crest(r*.5+.02,q,.2,.86);k.add(new T.TorusGeometry(.42,.07,7,20),flip.makeTranslation(r-.75,4.5,.42),c.gold,m.gold);
  if(s>0)/* the other leaf is its mirror image */{k.i.reverse();for(let i=0;i<k.p.length;i+=3){k.p[i]*=-1;k.n[i]*=-1}}const q=new T.Mesh(k.geo(),X.solidMat);q.position.set(x+s*r,y,z-1.1);q.userData.s=s;leaves.push(add(q))}
 {/* the light behind them */const k=new Kit();k.box(-.5,.1,0,.5,h-.3,.05,c.fire,m.glow,2.2);crack=add(new T.Mesh(k.geo(),X.solidMat),'fall',false,false);crack.position.set(x,y,z-1.75)}
 vShut={x0:OX+x-r,x1:OX+x+r,y0:y,y1:y+h,z0:z-1.5,z1:z-.7};solid(vShut);yield}
/** swings the gates towards open (or shut); returns how far they stand open, 0 to 1 */
export function gateStep(dt,open){if(!leaves.length)return 0;const was=vk;vk=clamp(vk+(open?dt*.55:-dt*.8),0,1);if(vk!==was){const k=smooth(0,1,vk);for(const q of leaves)q.rotation.y=-q.userData.s*k*1.5;if(crack)crack.scale.x=.12+k*.5,crack.visible=crack.userData.live&&vk<.3;if(vShut){if(was<.35&&vk>=.35)unsolid(vShut);else if(was>=.35&&vk<.35)solid(vShut)}if(vk===0||vk===1)hooks.shadow?.()}return vk}

// ---- putting it together ----
const show=[];const add=(o,set='all',cast=true,recv=true)=>{o.castShadow=cast;o.receiveShadow=recv;show.push([o,set]);group.add(o);return o};
const mx=new T.Matrix4(),qt=new T.Quaternion(),eu=new T.Euler(),v3=new V3(),sc=new V3();
function* many(geo,mat,L,o={}){/* cut into tiles, like everything else */const cell=o.cell??120,tiles=new Map();for(const l of L){const k=Math.floor(l[0]/cell)+'_'+Math.floor(l[2]/cell);(tiles.get(k)||tiles.set(k,[]).get(k)).push(l)}for(const a of tiles.values()){yield;const ge=o.cut?geo.clone():geo;if(o.cut)ge.setAttribute('aI',new T.InstancedBufferAttribute(new Float32Array(a.flatMap(l=>[l[5]??9e9,R()])),2));const I=new T.InstancedMesh(ge,mat,a.length);a.forEach((l,i)=>{const s=l[3];Array.isArray(s)?sc.set(...s):sc.setScalar(s);I.setMatrixAt(i,mx.compose(v3.set(l[0],l[1],l[2]),qt.setFromEuler(eu.set(0,l[4]||0,0)),sc))});I.computeBoundingSphere();if(o.far||o.close)lod.push([I,o.close||9e9,o.far||-9e9]);if(o.far&&!o.sun)I.userData.far=1;if(o.dim)noSun.add(I);add(I,o.set||'all',o.cast!==false)}};
/** what the map of the sun's shadows can do without: the finest nets, and ornaments too small to see in it */
export const noSun=new Set();
const lod=[];
let odin=null;const HEAD=new T.Matrix4().compose(new V3(-56,31.8,-277),new T.Quaternion().setFromEuler(new T.Euler(-.28,1.15,.20,'YXZ')),new V3(40,40,40)).multiply(new T.Matrix4().makeTranslation(0,-1.68,0));
let flames,shipL=[],flyL=[],wound,mist,motes,hazeL=[],band,smoke,fallL=[];
let job=null;
/** builds the realm once; say(share) tells how far it is */
export function load(R0,say=()=>{},rt=null){return job||=(async()=>{const [{statue}]=await Promise.all([import('./asgard-statues.js'),Folk.loadAsgard()]);await slices(make(say,statue));setSets();group.visible=false;scene_?.add(group);if(scene_){await warm(R0,scene_,cam_,group,rt);const sky=new T.Group();sky.visible=false;sky.add(new T.Mesh(new T.SphereGeometry(1,8,6),X.sky));scene_.add(sky);await warm(R0,scene_,cam_,sky,rt);scene_.remove(sky)}say(1);S.ready=true;return S})()}
function* make(say,statue){const st=[land,wall,bridges,courts,canal,hall,palace,colossus,roots,far,gateCourt,valhalla,rot];for(const [i,f] of st.entries()){yield* f()||[];say((i+1)/st.length*.6);yield}
 for(const [k,p] of parts){if(p.k.empty)continue;const q=new T.Mesh(p.k.geo(),X.solidMat);add(q,p.set);p.k=null;R();yield}parts.clear();say(.7);
 // statues: warriors and Valkyries by turns, three sizes of net each
 {for(const [i,n] of['warrior','valkyrie'].entries()){const L=inst.guard.filter((q,k)=>k%2===i);yield* many(yield* statue(n,0),X.solidMat,L,{close:26,cell:24,dim:1});yield* many(yield* statue(n,1),X.solidMat,L,{far:26,close:95,cell:24,sun:1});yield* many(yield* statue(n,2),X.solidMat,L,{far:95,cell:24,cast:false})}yield;
  /* Odin over the city; after the fall his legs still stand, and the rest lies on the terrace of the hall */const p=new T.Matrix4().compose(new V3(-168,5,-345),new T.Quaternion(),new V3(54,54,54)),big=function*(n,k,set,M4){const q=new T.Mesh(yield* statue(n,k),X.solidMat);q.matrixAutoUpdate=false;q.matrix.copy(M4);q.updateMatrixWorld(true);add(q,set);return q};yield;
  const near=yield* big('allfather',0,'gold',p),low=yield* big('allfather',1,'gold',p);odin=[near,low];yield;yield* big('allfather',0,'heal',p);yield* big('allfather.stump',0,'fall',p);yield* big('allfather.head',0,'fall',HEAD)}
 // fine stonework, near the viewer only
 {const by=new Map();for(const [n,set,...q] of fine){const k=n+'|'+set;(by.get(k)||by.set(k,[]).get(k)).push(q)}fine.length=0;const geo={};for(const [k,L] of by){const [n,set]=k.split('|');yield* many(geo[n]||=SHAPE[n](),X.solidMat,L,{set,close:NEAR[n],cell:36,cast:false,dim:1})}}
 yield;
 // street lamps
 {const b=new Kit();b.lathe(0,0,[[.42,0],[.42,.18],[.30,.3],[.26,.8],[.12,1],[.10,1.6],[.075,3.9],[.13,4.05],[.2,4.2],[.34,4.35],[.38,4.45]],10,c.gold,m.gold);for(let i=0;i<6;i++){const a=i*PI/3;b.beam([Math.cos(a)*.34,4.4,Math.sin(a)*.34],[Math.cos(a)*.42,5.4,Math.sin(a)*.42],.05,c.gold,m.gold)}b.lathe(0,0,[[.30,4.45],[.37,5.38]],6,c.teal,m.teal,2.1);b.lathe(0,0,[[.52,5.36],[.5,5.5],[.2,5.9],[.09,6.1],[.12,6.2],[.02,6.5]],6,c.gold,m.gold);for(const set of['all','gold'])yield* many(b.geo(),X.solidMat,lamps.filter(l=>(l[4]||'all')===set).map(l=>[l[0],l[1],l[2],l[3],0]),{set});for(const l of lamps)if(l[3]>.85)S3(l[4]||'all',l[0]-.3,l[1],l[2]-.3,l[0]+.3,l[1]+5*l[3],l[2]+.3)}
 // trees, bushes, crates
 {const [w,l1]=tree(3,1),l2=l1.clone();/* far away the leaf material shows about half the leaves, bigger: do not send the rest */l2.setIndex([...l1.index.array].slice(0,Math.ceil(l1.index.count/6*.52)*6));const a=w.attributes.aM.array;for(let i=0;i<a.length;i+=2)a[i]=m.wood;yield* many(w,X.solidMat,inst.tree);for(const [ge,o] of[[l1,{close:110}],[l2,{far:110}]]){const col=ge.attributes.color;for(let i=0;i<col.count;i++)col.setXYZ(i,col.getX(i)*1.15,col.getY(i)*1.0,col.getZ(i)*.8);yield* many(ge,M.leaf(),inst.tree,{...o,set:'alive'})}for(const t of inst.tree)post('all',t[0],t[1],t[2],.32*t[3],3.4*t[3]);
  const b=new Kit();b.lathe(0,0,[[.55,0],[.75,.55],[.8,.6],[.7,.62],[.62,.5],[0,.5]],12,c.stone,m.marble);b.lathe(0,0,[[.81,.5],[.83,.6]],12,c.gold,m.gold);yield* many(b.geo(),X.solidMat,inst.bush.map(o=>[o.x,o.y,o.z,o.s,o.r]));const lf=l1.clone().scale(.34,.34,.34).translate(0,-.75,0);{const q=lf.attributes.aC;for(let i=0;i<q.count;i++)q.setXYZ(i,q.getX(i)*.34,q.getY(i)*.34-.75,q.getZ(i)*.34)}yield* many(lf,M.leaf(),inst.bush.map(o=>[o.x,o.y,o.z,o.s,o.r]),{set:'alive',close:150});for(const o of inst.bush)post('all',o.x,o.y,o.z,.6*o.s,.6*o.s);
  const k=new Kit();k.box(-.5,0,-.4,.5,.75,.4,c.wood,m.wood,1,'');k.box(-.54,.1,-.44,.54,.18,.44,c.gold,m.gold,0,'');k.box(-.54,.57,-.44,.54,.65,.44,c.gold,m.gold,0,'');k.box(.7,0,-.3,1.4,.6,.35,c.wood,m.wood,1,'');k.box(-.3,.75,-.3,.35,1.25,.3,c.wood,m.wood,1,'');yield* many(k.geo(),X.solidMat,inst.crate.map(o=>[o.x,o.y,o.z,o.s,o.r]));for(const o of inst.crate)post('all',o.x,o.y,o.z,.6*o.s,.9*o.s)}
 yield;say(.8);
 const rocks=rockGeo();indexIslands(rocks);yield;
 islandBuildings();yield;
 yield* many(rocks,X.solidMat,inst.rock,{cell:500});
 for(const [i,ge] of (yield* towers()).entries())yield* many(ge,X.farMat,inst.tower[i],{cut:true,cell:500});
 yield* many(houseGeo(),X.solidMat,inst.house,{cell:500});
 // cloud sea and banks of mist
 for(const [k,y] of[[0,-74],[1,-64],[2,-55],[3,-47]]){const q=new T.Mesh(new T.CircleGeometry(k?2200:7000,k?48:72).rotateX(-PI/2),X.cloudMat(k));q.position.y=y;q.renderOrder=k?2+k*.1:0;q.frustumCulled=false;add(q,'all',false,false)}
 {const n=64,I=new T.InstancedMesh(new T.PlaneGeometry(1,1),X.mistMat,n);for(let i=0;i<n;i++){const a=R()*6.283,d=lerp(230,1300,R());I.setMatrixAt(i,mx.compose(v3.set(Math.sin(a)*d,-64+R()*44,-140-Math.cos(a)*d),qt.identity(),sc.set(R.r(220,520),R.r(60,130),1)))}I.frustumCulled=false;I.renderOrder=3;mist=add(I,'all',false,false)}
 for(const [x,y,z,w,h,out=0,set='alive'] of falls){const ge=new T.PlaneGeometry(w,h,1,16),p=ge.attributes.position;for(let i=0;i<p.count;i++){const t=.5-p.getY(i)/h;p.setZ(i,Math.sqrt(Math.max(0,t))*(out+1.1)*(z>50?-1:1)*(z===-41.2?1:1))}ge.computeBoundingSphere();const q=new T.Mesh(ge,X.fallMat);q.position.set(x,y-h/2,z);q.renderOrder=4;add(q,set,false,false);fallL.push([x,y-h,z])}
 {for(const set of['all','alive','fall']){const L=fires.filter(f=>(f[5]||'all')===set);const I=new T.InstancedMesh(new T.PlaneGeometry(1,1).translate(0,.5,0),X.fireMat,L.length*3);L.forEach((f,i)=>{for(let k=0;k<3;k++)I.setMatrixAt(i*3+k,mx.compose(v3.set(f[0]+k*.01,f[1]-.1,f[2]),qt.setFromEuler(eu.set(0,k*PI/3+i,0)),sc.set(f[3],f[4],f[3])))});I.frustumCulled=false;I.renderOrder=5;add(I,set,false,false)}}
 {const L=fires.filter(f=>f[5]==='fall'&&f[3]>2.2),n=14,I=new T.InstancedMesh(new T.PlaneGeometry(1,1),X.smokeMat,L.length*n);const a=new Float32Array(L.length*n);L.forEach((f,i)=>{for(let k=0;k<n;k++){a[i*n+k]=(k+R()*.6)/n;I.setMatrixAt(i*n+k,mx.compose(v3.set(f[0],f[1]+f[4]*.6,f[2]),qt.identity(),sc.set(f[3]*2.2,46+f[4]*6,1)))}});I.geometry.setAttribute('aT',new T.InstancedBufferAttribute(a,1));I.frustumCulled=false;I.renderOrder=4;add(I,'fall',false,false)}
 {const N=1100,p=new Float32Array(N*3);for(let i=0;i<N*3;i++)p[i]=R();const ge=new T.BufferGeometry();ge.setAttribute('position',new T.BufferAttribute(p,3));motes=new T.Points(ge,X.moteMat);motes.frustumCulled=false;motes.renderOrder=6;add(motes,'all',false,false)}
 wound=new T.Mesh(new T.PlaneGeometry(1500,420),X.woundMat);wound.position.set(0,560,-1150);wound.rotation.x=.35;wound.frustumCulled=false;wound.renderOrder=1;add(wound,'fall',false,false);
 {/* the dark beyond the root */const ge=new T.CylinderGeometry(210,210,150,40,1,true,-.8,1.6),q=new T.Mesh(ge,X.voidMat);q.rotation.y=-PI/2-.35;q.position.set(-190,-22,-70);q.renderOrder=2.5;q.frustumCulled=false;add(q,'all',false,false)}
 {/* the rainbow that crosses the sky */const n=90,p=[],uv=[],ix=[];for(let i=0;i<=n;i++){const t=i/n,a=lerp(.10,PI*.80,t),x=-1050+Math.cos(PI-a)*1500+900,y=-240+Math.sin(a)*860,z=-1500+t*700;for(const w of[0,1]){p.push(x,y+w*26,z+w*20);uv.push(t,w)}if(i<n)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(p,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(ix);band=new T.Mesh(ge,new T.ShaderMaterial({uniforms:M.U,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'varying vec2 vQ;void main(){vQ=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 vQ;${M.COMMON}void main(){vec3 c=.5+.5*cos(6.2832*(vQ.y*.8+vec3(.02,.36,.68)));float a=smoothstep(0.,.25,vQ.y)*smoothstep(1.,.75,vQ.y)*smoothstep(0.,.12,vQ.x)*smoothstep(1.,.7,vQ.x);float f=.7+.5*vn(vec2(vQ.x*60.-uTime*1.5,vQ.y*3.));gl_FragColor=vec4((c*c*.8+.25)*a*f*(.45+.6*uNight),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));band.renderOrder=1;band.frustumCulled=false;add(band,'alive',false,false)}
 // ships: two at the canal, others under way in the air
 {const ge=ship();for(const [x,y,z,ry,s,fly] of[[44,.9,-82,.12,.95],[33,.9,-64,1.35,.62],[0,70,0,0,1.5,1],[0,120,0,0,1.8,2]]){const q=new T.Mesh(ge,X.solidMat);q.position.set(x,y,z);q.rotation.y=ry;q.scale.setScalar(s);add(q,'alive',true);shipL.push({q,x,y,z,ry,fly,ph:R()*6});if(!fly)S3('alive',x-2*s,y-1,z-7*s,x+2*s,y+1.6*s,z+7*s)}const fe=flyer();for(let i=0;i<9;i++){const q=new T.Mesh(fe,X.solidMat);q.scale.setScalar(R.r(1,1.7));add(q,'alive',false);flyL.push({q,r:R.r(120,420),y:R.r(52,150),a:R()*6.28,w:R.r(.03,.07)*(R.c(.5)?1:-1),cz:-R.r(40,260)})}}
 Folk.build(add,floorAt);say(.9);
 for(const [i,r] of rooms.slice(0,12).entries()){A.uIn.value[i].set(r[0]-.12,r[1]-.12,r[2]+.12,r[3]+.12);A.uIy.value[i].set(r[4],r[5])}
 Object.assign(spots,{landing:[0,Y.gate,318,0],wall:[-26,Y.walk+.01,176,0],courts:[0,Y.court,-50,0],hall:[0,Y.hall,-262,0],arch:[-101.7,Y.hall,-299,PI],root:[-160,Y.spur,-109,-PI/2],valhalla:[VG.x,Y.hall,VG.z+30,0],gates:[VG.x,Y.hall,VG.z+5.5,PI]});
}
let scene_=null,cam_=null,hooks={};
export function init(scene,cam,h){scene_=scene;cam_=cam;hooks=h}
// ---- states ----
const placed=new Set(),laid=new Set();
function setSets(){tick=0;const s=S.state;for(const [o,set] of show)o.userData.live=!!SHOW[set][s],o.visible=o.userData.live;for(const q of solids){const on=!!SHOW[q.set][s];if(on&&!placed.has(q)){solid(q.o);placed.add(q)}else if(!on&&placed.has(q)){unsolid(q.o);placed.delete(q)}}for(const q of slopes){const on=!!SHOW[q.set][s];if(on&&!laid.has(q)){ramps.push(q.o);laid.add(q)}else if(!on&&laid.has(q)){ramps.splice(ramps.indexOf(q.o),1);laid.delete(q)}}A.uBreak.value=s?1:0;A.uLive.value=s===1?0:1;Folk.state(s)}
/** 0 before the fall, 1 fallen, 2 healing. A story mission can call this too */
export function set(i,now=false){i=((i%3)+3)%3;if(i===S.state&&!now)return;S.from=S.state;S.state=i;S.k=now?1:0;if(S.ready){setSets();half=!now;if(S.on)hooks.shadow?.()}}
let half=false;
// ---- coming and going ----
export function enter(L){tick=0;S.on=true;group.visible=true;safe=null;M.applyPreset(FIRST+S.state,FIRST+S.state,1,L);S.from=S.state;S.k=1;hooks.shadow?.()}
export function leave(){S.on=false;group.visible=false}
let safe=null,flash=0,tick=0,lit=0;const near10=[],lastView=new V3();
/** one frame of the realm; returns how bright the picture should be */
export function step(dt,cam,L,time){S.k=Math.min(1,S.k+dt/2.2);hooks.lights?.(S.k<1);if(half&&S.k>=1){half=false;late=1}const k=S.k*S.k*(3-2*S.k),e=M.applyPreset(FIRST+S.from,FIRST+S.state,k,L);A.uDark.value=lerp(S.from===1?1:0,S.state===1?1:0,k);X.woundMat.uniforms.uOpen.value=A.uDark.value*(.9+.05*Math.sin(time*.4));
 X.moteMat.uniforms.uC.value.set(cam.position.x-OX,cam.position.y,cam.position.z);X.moteMat.uniforms.uPx.value=innerHeight*1.1;
 // nobody falls out of the realm for good
 const x=pl.x-OX,z=pl.z;if(pl.ground&&!pl.fly&&pl.y>-50&&level(x,z)>OUT){let ok=true;for(const [a,b] of[[2,0],[-2,0],[0,2],[0,-2]])if(level(x+a,z+b)<OUT+1||Math.abs(level(x+a,z+b)-level(x,z))>3){ok=false;break}if(ok)safe=[pl.x,pl.y,pl.z,pl.yaw]}
 if(pl.y<-52){if(pl.fly){pl.y=-52;pl.vy=Math.max(0,pl.vy)}else{const s=safe||[OX,Y.gate,318,0];hooks.drop(s[0],s[2],s[1]+.05,s[3],'asgard');hooks.veil?.();S.note='The mist carries you back.'}}
 if(pl.y>620){pl.y=620;pl.vy=Math.min(0,pl.vy)}const r=Math.hypot(x,z+120);if(r>FLIGHT_RADIUS){const q=FLIGHT_RADIUS/r;pl.x=OX+x*q;pl.z=(z+120)*q-120}
 /* the roots are solid all the way round */for(const T2 of tubes){let b=1e9,p=null;for(let i=0;i<T2.length;i+=2){const q=T2[i],d=(q[0]-x)**2+(q[1]-pl.y-.9)**2+(q[2]-z)**2;if(d<b){b=d;p=q}}const d=Math.sqrt(b),R1=p[3]+.55;if(d<R1&&!(pl.ground&&T2===tubes[0])){const f=(R1-d)/(d||1);pl.x+=(x-p[0])*f;pl.y+=(pl.y+.9-p[1])*f;pl.z+=(z-p[2])*f}}
 // ships
 for(const s of shipL){if(!s.q.visible)continue;if(s.fly){const a=time*.012*(s.fly===1?1:-1)+s.ph,R1=s.fly===1?270:430;s.q.position.set(Math.cos(a)*R1,s.y+Math.sin(time*.5+s.ph)*1.5,-120+Math.sin(a)*R1*.8);s.q.rotation.y=-a+(s.fly===1?PI:0)}else{s.q.position.y=s.y+Math.sin(time*.8+s.ph)*.14;s.q.rotation.z=Math.sin(time*.6+s.ph)*.02}}
 for(const f of flyL){if(!f.q.visible)continue;const a=f.a+time*f.w;f.q.position.set(Math.cos(a)*f.r,f.y,f.cz+Math.sin(a)*f.r*.7);f.q.rotation.y=-a+(f.w>0?PI:0)}
 // what is drawn near and what far away; which ten lights matter
 // setSets restores every live tile, including both versions of distant buildings.
 // Reapply distance limits on the first frame and after a camera jump.
 if(tick++%10===0||lastView.distanceToSquared(cam.position)>20*20){
  lastView.copy(cam.position);
  const cx=cam.position.x-OX,cy=cam.position.y,cz=cam.position.z;for(const [o,near,away] of lod){if(!o.userData.live)continue;const s=o.boundingSphere,q=Math.hypot(s.center.x-cx,s.center.y-cy,s.center.z-cz)-s.radius*.5;o.visible=q<near&&q>=away}
  if(odin&&S.state===0){const q=Math.hypot(cx+168,cy-60,cz+345)<260;odin[0].visible=q;odin[1].visible=!q}
  near10.length=0;const dead=S.state===1;for(const l of lamps)if(!dead)near10.push([(l[0]-cx)**2+(l[1]-cy)**2+(l[2]-cz)**2,l[0],l[1]+4.9*l[3],l[2],0]);for(const f of fires)if((!f[5]||SHOW[f[5]][S.state])&&(f[6]||f[3]>2.4))near10.push([((f[0]-cx)**2+(f[1]-cy)**2+(f[2]-cz)**2)*.6,f[0],f[1]+1.4,f[2],1]);near10.sort((a,b)=>a[0]-b[0]);for(let i=0;i<10;i++){const q=near10[i],u=A.uLp.value[i];q&&q[0]<8100?u.set(q[1],q[2],q[3],q[4]?5.5:.9):u.set(0,0,0,0)}}
 for(const u of A.uLp.value)if(u.w>3)u.w=5.2+.5*Math.sin(time*11+u.x)+.4*Math.sin(time*17+u.z);
 Folk.step(dt,time,cam,x,z);if(late){late=0;hooks.shadow?.()}return e}
let late=0;
export const scare=(x,z,r,h,y)=>{if(S.on)Folk.scare(x-OX,z,r,h,y)};
/** where you are, for the screen */
export function say(){const x=pl.x-OX,z=pl.z,y=pl.y;let t='Asgard',u=STATES[S.state];if(pl.fly&&y>60)u=Math.round((y-Y.court)*3.281).toLocaleString()+' ft over the courts';else if(z>300)t='The landing';else if(z>192)t='The rainbow bridge';else if(z>58)t=y>Y.walk-2?'The outer wall':'The gate court';else if(z>-42&&Math.abs(x)<9)t='The white bridge';else if(x<-112&&z>-200)t=x<-196?'Root of Yggdrasil':'The boundary';else if(z>-248)t='The lower courts';else if(Math.abs(x)<34&&z<-296&&z>-392)t='The great hall';else if(Math.hypot(x+101,z+300)<12)t='The archway';else if(Math.abs(x-VG.x)<14&&z<-368)t='The gates of Valhalla';else if(y>90)t='The balcony';else t='Before the great hall';return{t,u}}
/** wall enough to hear water by */
export const waterNear=(x,y,z)=>{let b=1e9;for(const f of fallL)b=Math.min(b,Math.hypot(f[0]-x+OX,(f[1]-y)*.3,f[2]-z));return S.state===1?0:clamp(1-b/45,0,1)};
/** a map of the realm: draws into a canvas context, one unit per metre */
export function map(q){const fill=(P,col)=>{q.fillStyle=col;q.beginPath();P.forEach((p,i)=>i?q.lineTo(...p):q.moveTo(...p));q.closePath();q.fill()};q.strokeStyle='#d9a64a';q.lineWidth=2;fill(GATE,'#a99a7c');fill(COURT,'#b9a887');fill(HALL,'#c9b994');fill(SPUR,'#7d766c');fill(round(0,330,30,40),'#a99a7c');q.fillStyle='#cdbd9f';q.fillRect(-AV,-200,AV*2,158);q.fillStyle='#8fd6e6';q.fillRect(-7,190,14,112);q.fillStyle='#efe7d4';q.fillRect(-7,-42,14,100);q.fillRect(-STAIR.w,-248,STAIR.w*2,50);q.fillStyle='#2a6a78';q.fillRect(CAN.x0,CAN.z0,CAN.x1-CAN.x0,CAN.z1-CAN.z0);q.strokeStyle='#e8dcc0';q.lineWidth=11;q.beginPath();arc(RW+6,-wallA,wallA,40).forEach((p,i)=>i?q.lineTo(...p):q.moveTo(...p));q.stroke();q.fillStyle='#58636d';for(const r of rooms)q.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);q.strokeStyle='#8a7f70';q.lineWidth=26;q.lineCap='round';q.beginPath();tubes[0].slice(60,130).forEach((p,i)=>i?q.lineTo(p[0],p[2]):q.moveTo(p[0],p[2]));q.stroke();q.fillStyle='#d9c79c';q.fillRect(-57,-505,114,70);q.fillStyle='#ff9e3d';q.beginPath();q.arc(0,356,6,0,7);q.fill()}
export const PLACES=[['The landing, and the way home','landing'],['The outer wall','wall'],['The lower courts','courts'],['Before the great hall','hall'],['The archway','arch'],['The gates of Valhalla','valhalla'],['Root of Yggdrasil','root'],['The high balcony','balcony']];
self.AsgardDbg={X,A,rooms,fires,lamps,solids,S,level,show,spots};
