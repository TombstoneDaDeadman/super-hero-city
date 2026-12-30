// The shape of Niflheim, after Triune's pictures: a wide plain of snow. In the west a frozen river between dark rocks, in the east a glacier that breaks off in steps,
// in the north the table of rock with Hela's fortress, the long stairs before it. Only the ground itself; what is built on it is in niflheim.js, so another version of the realm can use the same map.
import {clamp,lerp,smooth} from './util.js';
import {h1,vn,fbm} from './vana-land.js';export {h1,vn,fbm};
export const G=2,GX=-300,GZ=-380,GW=301,GH=321,X1=GX+(GW-1)*G,Z1=GZ+(GH-1)*G;
/** where you arrive, the middle of the gate of the fortress, its rock, the stairs up to it, the way into the ice cave */
export const LAND={x:0,z:200,y:3.2},FORT={x:70,z:-190,y:20},MESA={x:70,z:-228,rx:104,rz:112},STAIR={x:70,w:8.5,z0:-74,z1:-117,y0:4.6,y1:20},CAVE={x:-216,z:34,a:1.25,y:1.4,r:30,h:24};
/** the river: x, z, half width. It is frozen through; its ice lies at height 0 */
export const RIV=[[-330,176,27],[-282,160,27],[-236,136,26],[-196,104,24],[-170,66,21],[-168,26,18],[-184,-12,15],[-196,-52,13],[-190,-94,12],[-172,-134,11],[-168,-176,10],[-190,-222,9],[-222,-262,9],[-250,-320,8],[-262,-400,8]];
/** the ways trodden in the snow: half width w, points [x, z] */
export const WAYS=[
 {w:2.6,p:[[0,206],[1,186],[4,160],[10,132],[14,104],[22,76],[36,48],[48,18],[58,-14],[66,-44],[70,-74]]},
 {w:2.4,p:[[22,76],[48,86],[78,92],[108,84],[132,64],[146,38],[140,10],[150,-18],[176,-38],[204,-56],[218,-86],[208,-118],[186,-140],[158,-152],[128,-158],[104,-160]]},
 {w:2.2,p:[[10,132],[-20,128],[-54,118],[-88,108],[-118,90],[-140,66],[-150,40]]},
 {w:2.2,p:[[-140,66],[-128,36],[-124,4],[-136,-30],[-154,-62],[-150,-104],[-134,-146],[-124,-190],[-104,-232],[-72,-258],[-46,-262],[-24,-248],[6,-232]]},
 {w:2.0,p:[[-124,4],[-94,-10],[-60,-14],[-24,-6],[10,8],[36,12],[48,18]]},
 {w:2.0,p:[[132,64],[156,92],[172,124],[166,160],[140,186],[104,196],[64,196],[28,190],[1,186]]}];
/** the ways, rounded: points [x, z, height] about a metre apart */
export const LINES=WAYS.map(W=>{const P=W.p,o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],n=Math.max(2,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])));for(let k=0;k<n;k++){const t=k/n,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([q(0),q(1),0])}}o.push([...P.at(-1),0]);return{w:W.w,p:o}});
const near=new Map();LINES.forEach((W,i)=>{for(const p of W.p){const k=Math.floor(p[0]/8)*1000+Math.floor(p[1]/8);(near.get(k)||near.set(k,[]).get(k)).push([p,W.w,i])}});
const around=function*(x,z){const i=Math.floor(x/8),j=Math.floor(z/8);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=near.get((i+a)*1000+j+b);if(L)yield* L}};
/** how far it is from the edge of the nearest way (negative: on it); 9 when there is none close */
export function path(x,z){let d=9;for(const [p,w] of around(x,z)){const e=Math.hypot(x-p[0],z-p[1])-w;if(e<d)d=e}return d}
/** the paving before the gate: distance from its edge */
export const court=(x,z)=>{const u=x-FORT.x,v=z-FORT.z;return Math.min((Math.hypot(u/47,(v-30)/32)-1)*36,Math.max(Math.abs(u)-10,Math.abs(v-58)-16))};
/** distance from the edge of the river ice (negative: on it), roughly */
export function shore(x,z){let d=1e9;for(let i=0;i<RIV.length-1;i++){const a=RIV[i],b=RIV[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),e=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)-lerp(a[2],b[2],t);if(e<d)d=e}return d+2.2*(vn(x*.11,z*.11)-.5)+.9*Math.sin(x*.21+z*.17)}
/** how far a point lies inside the glacier (negative: outside) */
export const glacier=(x,z)=>{const u=x-96+.10*(z-60)+26*(vn(x*.018+3,z*.018)-.5)+9*(vn(x*.07,z*.07)-.5);return Math.min(u,(z+108)*.9+u*.12+34*(vn(x*.022,7)-.5)+8*(vn(x*.09,3)-.5),(208-z)*.9+34*(vn(x*.02,19)-.5)+8*(vn(x*.08,5)-.5))};
const mesa=(x,z)=>{const u=(x-MESA.x)/MESA.rx,v=(z-MESA.z)/MESA.rz,k=Math.pow(Math.pow(Math.abs(u),3)+Math.pow(Math.abs(v),3),1/3);return(1-k)*108+9*(vn(x*.045,z*.045+7)-.5)+3.2*Math.sin(x*.15+z*.10)};
const STEP=[[0,5.2],[30,5.6],[64,6],[104,6.5],[150,8]];
/** how far inside one of the cracks in the ice (negative: beside it) */
export function crack(x,z){const g=glacier(x,z);if(g<8||g>190)return -9;const q=vn(x*.021+40+.012*z,z*.030+11)-.5,p=path(x,z);return Math.min(4.6-Math.abs(q)*72-6*smooth(.55,.35,vn(x*.013+9,z*.013)),(p-3.4)*.8,(g-8)*.5)}
function wild(x,z){const n=fbm(x*.017+3,z*.017),r=vn(x*.05+7,z*.05);let h=3.0+4.4*(n-.47)+1.1*(r-.5)+.5*(vn(x*.13,z*.13)-.5);
 /* low shelves of rock that come through the snow */const sh=vn(x*.031+21,z*.031+5);h+=2.4*smooth(.66,.70,sh);
 const g=glacier(x,z);for(const [l,s] of STEP)h+=s*smooth(-1.4,1.4,g-l-5*(vn(x*.09+l,z*.09)-.5));if(g>0)h+=1.2*(vn(x*.06,z*.06)-.5);
 /* the rocks west of the river */{const w=-x-222+.35*(z-60)*(z>60?1:.18)+22*(vn(x*.03,z*.03+3)-.5);h+=9*smooth(-2.4,2.4,w)+8*smooth(-2.4,2.4,w-24)+.22*Math.max(0,w-30)}
 h+=.16*Math.max(0,z-226)+5*smooth(228,250,z+16*(n-.5))+.10*Math.max(0,-z-336);
 {const s=mesa(x,z);h=lerp(h,Math.max(h,FORT.y*.52+1.6*vn(x*.1,z*.1)),smooth(-2.2,2.2,s+13));h=lerp(h,FORT.y,smooth(-2.2,2.2,s))}
 for(const [a,b,q,y,f] of pads){const d=Math.hypot(x-a,z-b);if(d<q+f)h=lerp(h,y,1-smooth(q,q+f,d))}
 const d=shore(x,z);if(d<20){const bank=d<-1?0:.55*smooth(-1,.6,d)+.20*Math.max(0,d);h=d<1?bank:lerp(bank,h,smooth(2,19,d))}
 return h}
const cd=[Math.sin(CAVE.a),Math.cos(CAVE.a)];
const pads=[[LAND.x,LAND.z,14,LAND.y,12],[CAVE.x+cd[0]*3,CAVE.z+cd[1]*3,11,CAVE.y-.25,6],[CAVE.x-cd[0]*24,CAVE.z-cd[1]*24,22,CAVE.y-.25,8]];
function* level_(){for(const [i,W] of LINES.entries()){let y=W.p.map(p=>Math.max(1.0,wild(p[0],p[1])));const n=y.length;for(let k=0;k<3;k++){const s=[0];for(const v of y)s.push(s.at(-1)+v);const r=Math.min(17,n>>1);y=y.map((_,j)=>{const m=Math.min(r,j,n-1-j);return(s[j+m+1]-s[j-m])/(2*m+1)})}
  for(const e of[0,1]){const j=e?n-1:0,p=W.p[j];let b=null,d=5.5;for(let q=0;q<i;q++)for(const o of LINES[q].p){const l=Math.hypot(o[0]-p[0],o[1]-p[1]);if(l<d){d=l;b=o}}if(b){const df=b[2]-y[j];y=y.map((v,k)=>v+df*(1-smooth(0,Math.min(26,n),Math.abs(k-j))))}}
  if(!i){const df=STAIR.y0-y[n-1];y=y.map((v,k)=>v+df*(1-smooth(0,26,n-1-k)))}W.p.forEach((p,j)=>p[2]=y[j]);yield}}
/** height of the stairs, as one slope */
export const stairY=z=>lerp(STAIR.y0,STAIR.y1,clamp((STAIR.z0-z)/(STAIR.z0-STAIR.z1),0,1));
function raw(x,z){let h=wild(x,z),s=0,t=0,k=0;const best=new Map();for(const [p,w,i] of around(x,z)){const d=Math.hypot(x-p[0],z-p[1])-w,b=best.get(i);if(!b||d<b[0])best.set(i,[d,p[2]])}for(const [d,y] of best.values()){const e=1-smooth(.6,6,d);if(e<=0)continue;s+=y*e*e;t+=e*e;k=Math.max(k,e)}
 if(t>0)h=lerp(h,s/t,k*smooth(-3,4,court(x,z)));
 {const d=Math.abs(x-STAIR.x)-STAIR.w;if(d<4&&z<STAIR.z0+5&&z>STAIR.z1-3){const v=stairY(z)-.6;h=lerp(v,h,smooth(.8,4,d))}}
 const c=crack(x,z);if(c>-2.6)h=lerp(h,Math.min(h,-13),smooth(-2.4,.2,c));return h}
const H=new Float32Array(GW*GH);let made=false;
export function* shape(){if(made)return;yield* level_();for(let j=0;j<GH;j++){for(let i=0;i<GW;i++)H[j*GW+i]=raw(GX+i*G,GZ+j*G);if(j&1)yield}made=true}
export const node=(i,j)=>H[clamp(j,0,GH-1)*GW+clamp(i,0,GW-1)];
/** height of the bare ground, as it is drawn: each square is two triangles, cut from its south-west to its north-east corner */
export function level(x,z){const u=clamp((x-GX)/G,0,GW-1.001),v=clamp((z-GZ)/G,0,GH-1.001),i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,a=node(i,j),b=node(i+1,j),c=node(i,j+1),d=node(i+1,j+1);return f+g<1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g)}
/** how steep it is: rise per metre */
export const steep=(x,z,e=1.6)=>Math.hypot(level(x+e,z)-level(x-e,z),level(x,z+e)-level(x,z-e))/(2*e);
/** the walls of the fortress stand on an oval: metres outside it (negative: within) */
export const oval=(x,z)=>{const u=(x-FORT.x)/63,v=(z-FORT.z+45)/45,k=Math.hypot(u,v);return(k-1)*45};
/** inside or close to something built: nothing lies there */
export function taken(x,z,m=0){const c=Math.cos(CAVE.a),s=Math.sin(CAVE.a),dx=x-CAVE.x,dz=z-CAVE.z,u=dx*c-dz*s,v=dx*s+dz*c;return oval(x,z)<6+m||court(x,z)<m||Math.abs(x-STAIR.x)<STAIR.w+1.5+m&&z<STAIR.z0+3+m&&z>STAIR.z1-6||Math.hypot(u,v+CAVE.r*.8)<CAVE.r+2+m||Math.abs(u)<6+m&&v>-2&&v<16+m||Math.hypot(x-LAND.x,z-LAND.z-9)<8+m}
