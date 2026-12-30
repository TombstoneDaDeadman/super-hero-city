// The shape of the land round Valhalla, after the myths: a high golden plain. In the south Valgrind, the old gate, and the river Thund that roars before it; then the field where
// Odin's chosen fight every day; Glasir, the grove with leaves of red gold; and on its terrace the hall itself, with the tree Laeradr behind it. West the court of the Valkyries, east the cookhouse.
// Everything here is about the ground itself and holds for every version of the place; what is built on it is in valhalla.js.
import {clamp,lerp,smooth} from './util.js';
import {h1,vn,fbm} from './vana-land.js';export {h1,vn,fbm};
export const G=2,GX=-300,GZ=-380,GW=301,GH=321,X1=GX+(GW-1)*G,Z1=GZ+(GH-1)*G;
/** the big places. HALL: middle of its front, half width, depth, height of its floor */
export const LAND={x:0,z:206,y:5.2},FIELD={x:0,z:52,rx:88,rz:56,y:5},HALL={x:0,z:-96,w:46,d:168,y:12.6},MOUND={x:0,z:-182,rx:72,rz:108,y:11.6},TREE={x:0,z:-312,r:9,y:13},COURT={x:-192,z:-46,r:29,y:21},COOK={x:140,z:-104,r:21,y:9.5},POOL={x:77,z:-232,r:13};
/** the great stair before the hall */
export const STAIR={w:17,z0:-60,z1:-82,y0:5.2,y1:11.6};
/** the river Thund: middle and half width at x. Its water stands at height 0 */
export const rivZ=x=>158+9*Math.sin(x*.017+.4)+3.5*Math.sin(x*.051),rivW=x=>12.5+2.2*Math.sin(x*.031+1);
/** the bridges over it: x, half width, height of the crown above the banks */
export const BRIDGES=[{x:0,w:7,up:1.5},{x:-150,w:2.8,up:1.8},{x:162,w:2.8,up:1.8}];
/** the ways: half width w, points [x, z]; k 1: paved with slabs, 0: beaten earth */
export const WAYS=[
 {w:6.6,k:1,p:[[0,214],[0,204],[0,192],[0,180]]},
 {w:6.6,k:1,p:[[0,140],[0,122],[0,90],[0,52],[0,14],[0,-20],[0,-44],[0,-61]]},
 {w:2.7,k:0,p:[[-5,112],[-40,114],[-80,98],[-104,70],[-108,40],[-96,6],[-66,-16],[-30,-26],[-5,-28]]},
 {w:2.7,k:0,p:[[5,112],[40,114],[80,98],[104,70],[108,40],[96,6],[66,-16],[30,-26],[5,-28]]},
 {w:2.9,k:1,p:[[-107,36],[-126,28],[-150,14],[-172,0],[-184,-20]]},
 {w:2.9,k:1,p:[[92,2],[112,-22],[130,-48],[140,-84]]},
 {w:2.7,k:1,p:[[-60,-19],[-84,-46],[-92,-90],[-94,-150],[-92,-210],[-84,-262],[-60,-296],[-24,-314]]},
 {w:2.7,k:1,p:[[134,-126],[120,-160],[116,-200],[114,-246],[92,-280],[60,-300],[24,-314]]},
 {w:2.2,k:0,p:[[-150,126],[-146,114],[-124,96],[-103,72]]},{w:2.2,k:0,p:[[162,142],[154,122],[126,96],[103,72]]},
 {w:2.2,k:0,p:[[-5,197],[-50,203],[-104,200],[-140,186],[-150,168]]},{w:2.2,k:0,p:[[5,197],[50,203],[106,200],[148,192],[162,180]]},
 {w:2.0,k:0,p:[[-186,-76],[-180,-110],[-160,-150],[-130,-172],[-94,-176]]},{w:2.0,k:0,p:[[-172,-2],[-200,34],[-206,78],[-184,116],[-152,126]]},{w:2.0,k:0,p:[[158,-96],[190,-70],[206,-20],[204,40],[188,96],[164,141]]}];
/** the lodges of the Einherjar: x, z, half width, depth */
const LO=[[-134,72,6.4,19],[-136,-14,6.2,18],[-120,-120,6.4,19],[-122,-226,6.2,18],[134,74,6.4,19],[138,12,6.2,18],[146,-176,6.4,19],[-232,78,6.0,17],[232,-6,6.2,18],[182,64,6.0,17]];
export const LINES=WAYS.map(W=>{const P=W.p,o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],n=Math.max(2,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])));for(let k=0;k<n;k++){const t=k/n,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([q(0),q(1),0])}}o.push([...P.at(-1),0]);return{w:W.w,k:W.k,p:o}});
const near=new Map();LINES.forEach((W,i)=>{for(const p of W.p){const k=Math.floor(p[0]/8)*1000+Math.floor(p[1]/8);(near.get(k)||near.set(k,[]).get(k)).push([p,W.w,i])}});
const around=function*(x,z){const i=Math.floor(x/8),j=Math.floor(z/8);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const L=near.get((i+a)*1000+j+b);if(L)yield* L}};
/** how far it is from the edge of the nearest way (negative: on it); 9 when there is none close. kind: only paved (1) or only beaten (0) ones */
export function path(x,z,kind=-1){let d=9;for(const [p,w,i] of around(x,z)){if(kind>=0&&LINES[i].k!==kind)continue;const e=Math.hypot(x-p[0],z-p[1])-w;if(e<d)d=e}return d}
/** the round places and the terrace, as a distance from their edge */
export const round=(x,z)=>Math.min(Math.hypot(x-COURT.x,z-COURT.z)-COURT.r,Math.hypot(x-COOK.x,z-COOK.z)-COOK.r,Math.hypot(x-POOL.x,z-POOL.z)-POOL.r-5,Math.max(Math.abs(x)-60,Math.abs(z+181)-97),Math.hypot(x-LAND.x,z-LAND.z-4)-13);
export const slabs=(x,z)=>Math.min(path(x,z,1),round(x,z)),paved=(x,z)=>Math.min(path(x,z),round(x,z));
/** how deep in the field of battle: 1 in it, 0 outside */
export const field=(x,z)=>smooth(1.06,.90,Math.hypot((x-FIELD.x)/FIELD.rx,(z-FIELD.z)/FIELD.rz)+.10*(vn(x*.05,z*.05)-.5));
/** distance from the edge of the water (negative: in it) */
export const shore=(x,z)=>Math.abs(z-rivZ(x))-rivW(x)+1.6*(vn(x*.13,z*.13)-.5);
const pads=[[COURT.x,COURT.z,COURT.r+2,COURT.y,26],[COOK.x,COOK.z,COOK.r+2,COOK.y,12],[POOL.x,POOL.z,POOL.r+7,MOUND.y,9],[LAND.x,LAND.z,16,LAND.y,8],[TREE.x,TREE.z,22,TREE.y,16]];
const box=(x,z,o,p=5)=>Math.pow(Math.pow(Math.abs((x-o.x)/o.rx),p)+Math.pow(Math.abs((z-o.z)/o.rz),p),1/p);
/** the land before anybody built ways through it */
function wild(x,z){let h=5+2.6*(fbm(x*.017+3,z*.017)-.47)+.7*(fbm(x*.07,z*.07)-.47);const n=18*(vn(x*.021+9,z*.021)-.5)+5*(vn(x*.08,z*.08)-.5);
 {const w=-x+n-150;h+=9*smooth(0,60,w)+10*smooth(64,130,w)*smooth(150,60,z)}{const e=x+n-168;h+=8*smooth(0,70,e)+7*smooth(80,130,e)}h+=7*smooth(212,250,z+n*.5)+.05*Math.max(0,-z-300)+6*smooth(-270,-350,z+n);
 h=lerp(h,FIELD.y+.25*(vn(x*.12,z*.12)-.5),smooth(1.30,1.02,Math.hypot((x-FIELD.x)/FIELD.rx,(z-FIELD.z)/FIELD.rz)));
 {const k=box(x,z,MOUND,6);if(k<1.2)h=lerp(h,MOUND.y,smooth(1.16,1.0,k+.012*(vn(x*.1,z*.1)-.5)))}
 for(const [a,b,r,y,f] of pads){const d=Math.hypot(x-a,z-b);if(d<r+f)h=lerp(h,y,1-smooth(r,r+f,d))}
 const d=shore(x,z);if(d<18){const bank=d<0?-(.4+3.2*smooth(0,-6,d)):.35+.30*d+.5*smooth(0,2,d);h=d<1?bank:lerp(bank,h,smooth(2,17,d))}return h}
/** each lodge: middle of its front x, z, direction a its door looks, w, d, y */
export const LODGES=LO.map(([x,z,w,d])=>{let q=null,e=1e9;for(const W of LINES)for(const p of W.p){const l=Math.hypot(p[0]-x,p[1]-z);if(l<e){e=l;q=p}}const a=Math.atan2(q[0]-x,q[1]-z),o={x:x+Math.sin(a)*d/2,z:z+Math.cos(a)*d/2,a,w,d,cx:x,cz:z};o.y=Math.max(4,wild(x,z))+.2;return o});
for(const o of LODGES)pads.push([o.cx,o.cz,Math.hypot(o.w,o.d/2)+2.4,o.y,8]);
/* the ways climb evenly: the height under them, smoothed along the way, and where one leaves another it starts at that one's height */
function* level_(){for(const [i,W] of LINES.entries()){let y=W.p.map(p=>Math.max(3,wild(p[0],p[1])));const n=y.length;for(let k=0;k<3;k++){const s=[0];for(const v of y)s.push(s.at(-1)+v);const r=Math.min(12,n>>1);y=y.map((_,j)=>{const m=Math.min(r,j,n-1-j);return(s[j+m+1]-s[j-m])/(2*m+1)})}
  for(const e of[0,1]){const j=e?n-1:0,p=W.p[j];let b=null,d=9;for(let q=0;q<i;q++)for(const o of LINES[q].p){const l=Math.hypot(o[0]-p[0],o[1]-p[1])-LINES[q].w*.6;if(l<d){d=l;b=o}}if(b&&d<5){const df=b[2]-y[j];y=y.map((v,k)=>v+df*(1-smooth(0,Math.min(26,n),Math.abs(k-j))))}}
  W.p.forEach((p,j)=>p[2]=y[j]);yield}}
/** height of the stair, as one slope */
export const stairY=z=>lerp(STAIR.y0,STAIR.y1,clamp((STAIR.z0-z)/(STAIR.z0-STAIR.z1),0,1));
function raw(x,z){let h=wild(x,z),s=0,t=0,k=0;const best=new Map();for(const [p,w,i] of around(x,z)){const d=Math.hypot(x-p[0],z-p[1])-w,b=best.get(i);if(!b||d<b[0])best.set(i,[d,p[2]])}for(const [d,y] of best.values()){const e=1-smooth(.6,6.5,d);if(e<=0)continue;s+=y*e*e;t+=e*e;k=Math.max(k,e)}
 const c=1-smooth(1.5,4,round(x,z));if(t>0)h=lerp(h,s/t,k*(1-c));
 {const d=Math.abs(x)-STAIR.w,b=1.5;if(d<6&&z<STAIR.z0+2&&z>STAIR.z1-3)h=lerp(Math.min(h,stairY(z)-.6),h,smooth(b,5.5,d))}{const d=Math.hypot(x-POOL.x,z-POOL.z);if(d<POOL.r+1)h-=3.4*smooth(POOL.r+.4,POOL.r-4,d)}return h}
const H=new Float32Array(GW*GH);let made=false;
export function* shape(){if(made)return;yield* level_();for(let j=0;j<GH;j++){for(let i=0;i<GW;i++)H[j*GW+i]=raw(GX+i*G,GZ+j*G);if(j&1)yield}made=true}
export const node=(i,j)=>H[clamp(j,0,GH-1)*GW+clamp(i,0,GW-1)];
/** height of the bare ground, as it is drawn: each square is two triangles, cut from its south-west to its north-east corner */
export function level(x,z){const u=clamp((x-GX)/G,0,GW-1.001),v=clamp((z-GZ)/G,0,GH-1.001),i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,a=node(i,j),b=node(i+1,j),c=node(i,j+1),d=node(i+1,j+1);return f+g<1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g)}
export const steep=(x,z,e=1.6)=>Math.hypot(level(x+e,z)-level(x-e,z),level(x,z+e)-level(x,z-e))/(2*e);
export const deep=(x,z)=>level(x,z)<-1.35;
/** inside or close to something built: nothing grows or lies there */
export function taken(x,z,m=0){for(const o of LODGES){const c=Math.cos(o.a),s=Math.sin(o.a),u=(x-o.x)*c-(z-o.z)*s,v=(x-o.x)*s+(z-o.z)*c;if(Math.abs(u)<o.w+1.4+m&&v<5+m&&v>-o.d-1.4-m)return true}
 for(const b of BRIDGES)if(Math.abs(x-b.x)<b.w+1.6+m&&Math.abs(z-rivZ(b.x))<24+m)return true;
 return Math.abs(x)<HALL.w+9+m&&z<HALL.z+8+m&&z>HALL.z-HALL.d-6-m||Math.abs(x)<STAIR.w+3+m&&z<STAIR.z0+1+m&&z>STAIR.z1-3-m||Math.hypot(x-TREE.x,z-TREE.z)<TREE.r+6+m||Math.hypot(x-COURT.x,z-COURT.z)<COURT.r+m||Math.hypot(x-COOK.x,z-COOK.z)<COOK.r+m||Math.hypot(x-POOL.x,z-POOL.z)<POOL.r+2+m||Math.hypot(x-LAND.x,z-LAND.z-10)<15+m}
