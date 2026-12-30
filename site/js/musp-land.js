// The shape of Muspelheim, after Triune's picture: a wide plain of cracked basalt. South-west the chasm into which the river of fire falls, west the quarry, south-east the field of
// great six-sided columns, east the muster ground, above it terraces with the halls of the fire giants, and Surtur's fortress on its rock in the north-east. The volcano stands beyond the edge.
// Everything here is about the ground itself and holds for every version of the realm; what is built on it is in muspelheim.js.
import {clamp,lerp,smooth} from './util.js';
import {h1,vn,fbm} from './vana-land.js';export {h1,vn,fbm};
export const G=2,GX=-300,GZ=-380,GW=301,GH=321,X1=GX+(GW-1)*G,Z1=GZ+(GH-1)*G;
/** the big places: the muster ground, where the portal sets you down, Surtur's rock and what stands on it, the quarry's floor */
export const MUSTER={x:150,z:38,r:35,y:3,top:7},LAND={x:-10,z:204,y:2.2},MESA={x:200,z:-292,rx:84,rz:62,y:42},FORT={x:200,z:-250,y:42,w:56},KEEP={x:200,z:-280,w:13,d:50},QUARRY={x0:-248,x1:-150,z0:-96,z1:-12,y:12,x2:-202,z2:-46,y2:21};
/** the broad ramps out of the quarry: z, half width, from x (top) to x (foot) */
export const RAMPS=[{z:-28,w:6,x0:-151,x1:-106},{z:-62,w:7,x0:-151,x1:-104}];
/** the river of fire: x, z, half width, height of the fire */
export const RIV=[[-224,-13,3.6,7.2],[-222,0,3.8,6.4],[-213,16,4.2,5.2],[-196,30,4.6,3.9],[-177,43,5,2.9],[-162,62,5.2,2.2],[-159,84,5.6,1.6],[-167,102,6.8,1.0],[-176,116,7.8,.5],[-180,124,8.6,.2]];
/** the rim of the chasm, and how deep the fire lies in it */
export const RIM=[[-440,150],[-330,132],[-252,114],[-214,114],[-176,119],[-150,135],[-129,162],[-113,197],[-105,232],[-97,300],[-84,440],[-440,440]],DEEP=-32;
/** the ways: half width w, points [x, z] */
export const WAYS=[
 {w:3.6,p:[[-10,216],[-9,190],[4,160],[30,130],[64,108],[92,92],[121,67]]},
 {w:3.3,p:[[92,92],[91,64],[90,34],[84,4],[68,-32],[40,-68],[14,-110],[4,-160],[-10,-220],[-6,-290],[10,-350]]},
 {w:3.3,p:[[82,-6],[98,-28],[134,-40],[176,-36],[212,-44],[232,-68],[222,-96],[186,-112],[146,-117],[118,-134],[114,-162],[138,-184],[178,-192],[204,-202],[211,-220],[200,-240]]},
 {w:2.8,p:[[100,-29],[94,-54],[110,-74],[150,-80],[190,-78],[225,-90]]},
 {w:2.8,p:[[146,-117],[172,-134],[212,-140],[256,-130]]},
 {w:3.2,p:[[30,130],[0,106],[-40,78],[-80,52],[-98,22],[-98,-28],[-96,-62],[-88,-110],[-68,-156],[-34,-198],[-10,-220]]},
 {w:2.8,p:[[-86,46],[-112,44],[-138,46],[-160,52]]},{w:2.8,p:[[-178,60],[-196,68],[-214,84],[-224,100]]},
 {w:2.8,p:[[150,-3],[150,-24],[150,-39]]},{w:2.8,p:[[194,38],[214,38],[230,18],[234,-14],[224,-54]]},{w:2.4,p:[[214,38],[222,46],[228,56]]}];
/** the bridge over the river of fire: from, to, half width */
export const BRIDGES=[[[-157,51],[-181,61.5],3]];
/** the halls: x, z, half width, depth, height of the walls, what is inside */
const HA=[[146,-59,7,17,6.4,'mess'],[190,-57,6.4,15,6,'home'],[116,-99,6.4,15,6,'home'],[158,-98,5.8,14,5.6,'arms'],[172,-160,7.4,19,6.8,'forge'],[214,-166,6.4,15,6,'home'],[250,-152,6.6,16,6,'mess'],[254,40,6.2,15,5.8,'home'],[224,76,6.6,16,6.2,'arms'],[52,-20,5.6,13.5,5.4,'home'],[-62,14,5.8,14,5.4,'forge']];
/** the ways, rounded: points [x, z, height] about a metre apart */
export const LINES=WAYS.map(W=>{const P=W.p,o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],n=Math.max(2,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])));for(let k=0;k<n;k++){const t=k/n,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([q(0),q(1),0])}}o.push([...P.at(-1),0]);return{w:W.w,p:o}});
const near=new Map();LINES.forEach((W,i)=>{for(const p of W.p){const k=Math.floor(p[0]/8)*1000+Math.floor(p[1]/8);(near.get(k)||near.set(k,[]).get(k)).push([p,W.w,i])}});
const around=function*(x,z){const i=Math.floor(x/8),j=Math.floor(z/8);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=near.get((i+a)*1000+j+b);if(L)yield* L}};
/** how far it is from the edge of the nearest way (negative: on it); 9 when there is none close */
export function path(x,z){let d=9;for(const [p,w] of around(x,z)){const e=Math.hypot(x-p[0],z-p[1])-w;if(e<d)d=e}return d}
const rect=(x,z,x0,z0,x1,z1)=>Math.max(x0-x,x-x1,z0-z,z-z1);
/** how far from the edge of the paved squares: the foot of the muster ground, the court of the fortress */
export const round=(x,z)=>Math.min(Math.hypot(x-MUSTER.x,z-MUSTER.z)-MUSTER.r-3,rect(x,z,FORT.x-FORT.w,KEEP.z,FORT.x+FORT.w,FORT.z+5));
export const paved=(x,z)=>Math.min(path(x,z),round(x,z));
/** the river: [distance from its edge (negative: in it), height of the fire, metres along it, across -1 to 1] */
export function river(x,z){let d=1e9,y=0,s=0,c=0,at=0;for(let i=0;i<RIV.length-1;i++){const a=RIV[i],b=RIV[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(l*l),0,1),w=lerp(a[2],b[2],t),e=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)-w;if(e<d){d=e;y=lerp(a[3],b[3],t);s=at+l*t;c=((x-a[0])*dz-(z-a[1])*dx)/l/w}at+=l}return[d,y,s,c]}
/** how far inside the chasm (positive: over the fire) */
export function chasm(x,z){if(z<100||x>-80)return -99;let inn=false,d=1e9;for(let i=0,j=RIM.length-1;i<RIM.length;j=i++){const [ax,az]=RIM[i],[bx,bz]=RIM[j];if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)inn=!inn;const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);d=Math.min(d,Math.hypot(x-ax-dx*t,z-az-dz*t))}return(inn?d:-d)+2.2*(vn(x*.13,z*.13)-.5)}
/** the field of great columns: how deep in it (positive: inside) */
export const field=(x,z)=>(x-150)*.62+(z-152)*.78+17*(vn(x*.03+4,z*.03)-.5)-1.3*Math.max(0,132-x);
const oval=(x,z)=>{const u=(x-MESA.x)/MESA.rx,v=(z-MESA.z)/MESA.rz,k=Math.pow(Math.pow(Math.abs(u),3)+Math.pow(Math.abs(v),3),1/3);return(1-k)*(MESA.rx+MESA.rz)*.5+3.4*(vn(x*.075,z*.075+7)-.5)};
/** the land before anybody built ways through it */
function wild(x,z){const n=13*(vn(x*.026+9,z*.026)-.5)+4*(vn(x*.1,z*.1)-.5);let h=2.0+1.5*(fbm(x*.013+3,z*.013)-.47)+.25*(fbm(x*.07,z*.07)-.47);
 // low backs of rock on the plain
 {const r=smooth(.66,.80,vn(x*.030+40,z*.030+11));h+=2.6*r*(.6+.4*vn(x*.2,z*.2))}
 // the terraces in the east
 {const st=(a,b,r)=>r*smooth(-2.2,2.2,Math.min(x-a+n*1.5+7*Math.sin(z*.045),b-z+n*1.1+4*Math.sin(x*.05+1)));h=lerp(h,3,smooth(60,90,x)*(1-smooth(100,125,z)));h+=st(100,-36,7)+st(98,-120,8)+st(118,-184,10);h+=5*smooth(-2.2,2.2,x-270+n*.4)}
 // cliffs in the west and north-west
 {const w=-x+n;h+=8*smooth(-2.2,2.2,w-256)+9*smooth(-2.2,2.2,w-272);const nw=-x*.88-z*.52+n*1.5;h+=7*smooth(-2.2,2.2,nw-290)+8*smooth(-2.2,2.2,nw-316)}
 // the quarry: two floors, cut straight
 {const Q=QUARRY,a=-rect(x,z,Q.x0-30,Q.z0,Q.x1,Q.z1),b=-rect(x,z,Q.x0-30,Q.z0-30,Q.x2,Q.z2);h=lerp(h,Math.max(Q.y,x<Q.x0?h:0),smooth(-1.6,1.6,a));h=lerp(h,Math.max(Q.y2,x<Q.x0?h:0),smooth(-1.6,1.6,b))}
 h=lerp(h,MESA.y,smooth(-2.4,2.4,oval(x,z)));
 for(const [a,b,r,y,f] of pads){const d=Math.hypot(x-a,z-b);if(d<r+f)h=lerp(h,y,1-smooth(r,r+f,d))}
 const c=chasm(x,z);if(c>-30)h=lerp(h,1.2,smooth(-30,-8,c)*.8);
 {const [d,y]=river(x,z);if(d<13){const bank=d<0?y-.3-1.3*smooth(0,-2,d):y+.45+.12*d;h=d<.6?bank:lerp(bank,h,smooth(1.5,13,d))}}
 if(c>-1)h=lerp(h,DEEP-4,smooth(-.6,3.2,c));return h}
const pads=[];pads.push([MUSTER.x,MUSTER.z,MUSTER.r+10,MUSTER.y,12],[LAND.x,LAND.z,12,LAND.y,9]);
const nearest=(x,z)=>{let b=null,d=1e9;for(const W of LINES)for(const p of W.p){const e=Math.hypot(p[0]-x,p[1]-z)-W.w;if(e<d){d=e;b=p}}return b};
/** each hall: middle of the front x, z, direction a, w, d, e (height of the wall), kind, y */
export const HOMES=HA.map(([x,z,w,d,e,kind])=>{const q=nearest(x,z),a=Math.atan2(q[0]-x,q[1]-z),o={x:x+Math.sin(a)*d/2,z:z+Math.cos(a)*d/2,a,w,d,e,kind,cx:x,cz:z};o.y=Math.max(2,wild(o.x+Math.sin(a)*3,o.z+Math.cos(a)*3));return o});
for(const o of HOMES)pads.push([o.cx,o.cz,Math.hypot(o.w,o.d/2)+1.4,o.y,5]);
/* the ways climb evenly: the height under them, smoothed along the way, and where one leaves another it starts at that one's height */
function* level_(){for(const [i,W] of LINES.entries()){let y=W.p.map(p=>wild(p[0],p[1]));const n=y.length;for(let k=0;k<3;k++){const s=[0];for(const v of y)s.push(s.at(-1)+v);const r=Math.min(15,n>>1);y=y.map((_,j)=>{const m=Math.min(r,j,n-1-j);return(s[j+m+1]-s[j-m])/(2*m+1)})}
  for(const e of[0,1]){const j=e?n-1:0,p=W.p[j];let b=null,d=5.5;for(let q=0;q<i;q++)for(const o of LINES[q].p){const l=Math.hypot(o[0]-p[0],o[1]-p[1]);if(l<d){d=l;b=o}}if(b){const df=b[2]-y[j];y=y.map((v,k)=>v+df*(1-smooth(0,Math.min(26,n),Math.abs(k-j))))}}
  W.p.forEach((p,j)=>p[2]=y[j]);yield}}
function raw(x,z){let h=wild(x,z),s=0,t=0,k=0;const best=new Map();for(const [p,w,i] of around(x,z)){const d=Math.hypot(x-p[0],z-p[1])-w,b=best.get(i);if(!b||d<b[0])best.set(i,[d,p[2]])}for(const [d,y] of best.values()){const e=1-smooth(.5,5.5,d);if(e<=0)continue;s+=y*e*e;t+=e*e;k=Math.max(k,e)}
 const c=1-smooth(1.5,4,round(x,z)),r=1-smooth(.5,3,river(x,z)[0]);if(t>0)h=lerp(h,s/t,k*(1-c)*(1-r));return h}
const H=new Float32Array(GW*GH);let made=false;
export function* shape(){if(made)return;yield* level_();for(let j=0;j<GH;j++){for(let i=0;i<GW;i++)H[j*GW+i]=raw(GX+i*G,GZ+j*G);if(j&1)yield}made=true}
export const node=(i,j)=>H[clamp(j,0,GH-1)*GW+clamp(i,0,GW-1)];
/** height of the bare ground, as it is drawn: each square is two triangles, cut from its south-west to its north-east corner */
export function level(x,z){const u=clamp((x-GX)/G,0,GW-1.001),v=clamp((z-GZ)/G,0,GH-1.001),i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,a=node(i,j),b=node(i+1,j),c=node(i,j+1),d=node(i+1,j+1);return f+g<1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g)}
/** how steep it is: rise per metre */
export const steep=(x,z,e=1.6)=>Math.hypot(level(x+e,z)-level(x-e,z),level(x,z+e)-level(x,z-e))/(2*e);
/** inside or close to something built, in the fire, or among the columns: nothing lies there */
export function taken(x,z,m=0){for(const o of HOMES){const c=Math.cos(o.a),s=Math.sin(o.a),u=(x-o.x)*c-(z-o.z)*s,v=(x-o.x)*s+(z-o.z)*c;if(Math.abs(u)<o.w+1.4+m&&v<4.5+m&&v>-o.d-1.4-m)return true}
 for(const r of RAMPS)if(Math.abs(z-r.z)<r.w+1.2+m&&x>r.x0-4-m&&x<r.x1+2+m)return true;const Q=QUARRY;if(rect(x,z,Q.x0,Q.z0,Q.x1+3,Q.z1+3)<m)return true;
 for(const [a,b,w] of BRIDGES){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);if(Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<w+1.2+m)return true}
 return Math.hypot(x-MUSTER.x,z-MUSTER.z)<MUSTER.r+13+m||rect(x,z,FORT.x-FORT.w-4,KEEP.z-KEEP.d-8,FORT.x+FORT.w+4,FORT.z+5)<m||river(x,z)[0]<1+m||chasm(x,z)>-2-m||field(x,z)>-3-m&&x>90||Math.hypot(x-LAND.x,z-LAND.z-10)<8+m}
