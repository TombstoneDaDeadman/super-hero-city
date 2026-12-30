// The shape of Helheim, after Triune's two pictures: a wide valley under a violet sky. In the south the great round court, west of it the moor and the barrows on their
// ledges of rock, east of the still river the village of the dead, in the north Hela's hall on its table of rock with the long stairs before it.
// Everything here is about the ground itself and holds for every version of the realm; what is built on it is in helheim.js.
import {clamp,lerp,smooth} from './util.js';
import {h1,vn,fbm} from './vana-land.js';export {h1,vn,fbm};
export const G=2,GX=-300,GZ=-380,GW=301,GH=321,X1=GX+(GW-1)*G,Z1=GZ+(GH-1)*G;
/** the big places: the court (an arena for many), the village square, where the portal sets you down, Hela's hall */
export const COURT={x:0,z:112,r:37,y:3.4},SQUARE={x:112,z:-12,r:27,y:8},LAND={x:0,z:200,y:4},HALL={x:8,z:-184,y:24,w:17,d:56},MESA={x:8,z:-210,rx:80,rz:52},SHELF={rx:112,rz:78,y:13};
export const STAIR={x:8,w:7.5,run:[[-110,4],[-128,13],[-144,13],[-162,24]]};
/** the river Gjoll: x, z, half width. Its water does not move and lies at height 0 */
export const RIV=[[-2,-72,7],[8,-56,8.5],[14,-40,9],[19,-18,10],[21,0,10.5],[20,18,10.5],[25,38,11],[36,60,11.5],[50,82,12],[66,102,12],[84,126,13],[104,152,15],[134,180,18],[176,204,24],[236,222,34],[310,240,44]],TARN={x:-27,z:-89,rx:35,rz:25};
/** the ways: half width w, points [x, z] */
export const WAYS=[
 {w:3.6,p:[[0,206],[0,188],[1,168],[0,146]]},
 {w:3.1,p:[[8,77],[7,58],[2,38],[-1,18],[-3,0],[-5,-20],[-12,-38],[-26,-52],[-52,-60],[-74,-82],[-84,-108],[-94,-134],[-104,-162],[-98,-188],[-80,-202],[-58,-204],[-36,-196],[-14,-174],[0,-168]]},
 {w:3.1,p:[[8,-105],[15,-100],[21,-91],[23,-78],[23,-64],[29,-48],[37,-28],[42,-8],[42,12],[47,32],[56,50],[70,66],[86,80],[100,88]]},
 {w:3.0,p:[[-35,104],[-56,100],[-78,86],[-86,64],[-68,44],[-62,24],[-82,8],[-110,-4],[-120,-26],[-100,-46],[-92,-70],[-112,-94],[-140,-112],[-152,-146],[-160,-190],[-176,-236],[-190,-290]]},
 {w:3.0,p:[[33,128],[44,130],[56,125],[60,122]]},{w:3.0,p:[[88,102],[95,96],[106,86],[119,66],[123,44],[119,16]]},
 {w:3.0,p:[[86,-12],[70,-9],[56,-5],[42,-3]]},{w:2.8,p:[[112,-38],[111,-58],[100,-82],[94,-106],[96,-134],[112,-164],[118,-192],[104,-214],[82,-212],[62,-204],[40,-188],[20,-170]]},
 {w:2.8,p:[[100,-82],[130,-102],[160,-138],[184,-188],[200,-238],[212,-290]]},
 {w:1.3,p:[[-62,24],[-42,14],[-22,16],[-2,10]]},{w:1.7,p:[[-110,-4],[-138,4],[-160,26],[-158,56],[-138,86],[-106,103],[-72,92]]},
 {w:2.2,p:[[137,0],[146,14],[158,20]]},{w:2.2,p:[[136,-24],[146,-36],[154,-44]]},
 {w:1.9,p:[[111,-58],[140,-78],[176,-88],[206,-66],[214,-24],[206,28],[182,58],[148,74],[119,66]]},
 {w:2.6,p:[[2,38],[10,37.2]]},{w:2.6,p:[[40,37.2],[48,36]]},{w:2.6,p:[[-3,-1],[6,-1]]},{w:2.6,p:[[36,-1],[42,-2]]},{w:2.6,p:[[-12,-38],[0,-36.5]]},{w:2.6,p:[[28,-45],[31,-44]]}];
/** the bridges of stone: from, to, half width; how high they rise in the middle is worked out in helheim.js */
export const BRIDGES=[[[9,37.2],[41,37.2],3.2],[[5,-1],[37,-1],3.0],[[-1,-36.2],[29,-45.2],3.0],[[59,123],[89,101],3.4]];
/** the barrows: about where they lie; the door is turned to the nearest way (x, z, radius, height, which way) */
const BAR=[[-112,70,13,8,3],[-66,122,11.5,7,3],[-86,34,11.5,7,3],[-134,-22,13,8.2,3],[-82,-40,10.5,6.4,3],[-118,-62,12,7.4,3],[-124,-116,12,7.4,3],[-176,34,13,8.4,10],[-134,62,11,6.8,10],[-172,-128,12,7.6,3],[42,-90,11.5,7.4,2],[42,-66,11,6.8,2],[-134,30,10,6.2,10]];
/** the houses of the dead: x, z, half width, depth, what is inside */
const HO=[[84,18,4.2,12,'home'],[66,24,3.9,10.5,'home'],[92,-44,4.3,13,'weave'],[74,-34,4.0,11,'home'],[136,46,4.2,12,'store'],[104,48,4.3,12.5,'home'],[82,48,3.9,10.5,'home'],[128,88,4.2,12,'home'],[136,-94,4.2,12.5,'home'],[84,-94,4.1,12,'store'],[164,-70,4.0,11,'home'],[196,-96,4.2,12,'home'],[226,-44,4.3,12.5,'home'],[222,6,4.1,12,'weave'],[196,60,4.2,12,'home'],[158,92,4.0,11,'home'],[66,-58,4.0,11,'home'],[-46,-222,4.3,12.5,'home'],[-30,-172,4.0,11,'store'],[62,-226,4.3,12.5,'home'],[46,-172,4.0,11,'home']];
/** the two great halls of the village: x, z, direction of the door, half width, depth, height of the walls */
export const GREAT=[{x:158,z:-44,a:-1.25,w:8.6,d:25,E:6.2,name:'The hall of the unsung'},{x:162,z:20,a:-1.75,w:8.2,d:23,E:5.8,name:'The hall of the long wait'}];
/** the ways, rounded: points [x, z, height] about a metre apart */
export const LINES=WAYS.map(W=>{const P=W.p,o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],n=Math.max(2,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])));for(let k=0;k<n;k++){const t=k/n,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([q(0),q(1),0])}}o.push([...P.at(-1),0]);return{w:W.w,p:o}});
const near=new Map();LINES.forEach((W,i)=>{for(const p of W.p){const k=Math.floor(p[0]/8)*1000+Math.floor(p[1]/8);(near.get(k)||near.set(k,[]).get(k)).push([p,W.w,i])}});
const around=function*(x,z){const i=Math.floor(x/8),j=Math.floor(z/8);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=near.get((i+a)*1000+j+b);if(L)yield* L}};
/** how far it is from the edge of the nearest way (negative: on it); 9 when there is none close */
export function path(x,z){let d=9;for(const [p,w] of around(x,z)){const e=Math.hypot(x-p[0],z-p[1])-w;if(e<d)d=e}return d}
/** how far from the edge of the two round places */
export const round=(x,z)=>Math.min(Math.max(Math.abs(x-HALL.x)-14,Math.abs(z+169.5)-9),Math.hypot(x-COURT.x,z-COURT.z)-COURT.r,Math.hypot(x-SQUARE.x,z-SQUARE.z)-SQUARE.r);
export const paved=(x,z)=>Math.min(path(x,z),round(x,z));
/** distance from the edge of the water (negative: in it), roughly */
export function shore(x,z){let d=1e9;for(let i=0;i<RIV.length-1;i++){const a=RIV[i],b=RIV[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),e=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)-lerp(a[2],b[2],t);if(e<d)d=e}
 const k=Math.hypot((x-TARN.x)/TARN.rx,(z-TARN.z)/TARN.rz);return Math.min(d,(k-1)*28)+1.5*(vn(x*.16,z*.16)-.5)+.8*Math.sin(x*.31+z*.23)}
const oval=(x,z,rx,rz)=>{const u=(x-MESA.x)/rx,v=(z-MESA.z)/rz,k=Math.pow(Math.pow(Math.abs(u),2.6)+Math.pow(Math.abs(v),2.6),1/2.6);return(1-k)*(rx+rz)*.5+3.4*(vn(x*.075,z*.075+7)-.5)+1.8*Math.sin(x*.17+z*.11)};
const LEDGE=[[84,4.5],[114,5],[148,6],[186,7.5]];
/** the land before anybody built ways through it */
function wild(x,z){let h=3.3+2.2*(fbm(x*.021+3,z*.021)-.47)+.8*(fbm(x*.08,z*.08)-.47);const n=16*(vn(x*.022+9,z*.022)-.5)+5*(vn(x*.09,z*.09)-.5);
 {const w=-x+n+14*Math.sin(z*.021);for(const [l,r] of LEDGE)h+=r*smooth(-2.3,2.3,w-l-(z>70?(z-70)*.34:0));h+=.10*Math.max(0,w-205)}
 {const e=x+n*.6-Math.max(0,z-84)*.9;h+=4.6*smooth(-7,24,e-62-Math.max(0,-z-60)*.5);h+=5*smooth(-2.3,2.3,e-232)+.12*Math.max(0,e-238)}
 h+=.15*Math.max(0,z-222)+3.5*smooth(214,240,z+n)*(1-smooth(60,110,x))+.10*Math.max(0,-z-290);
 const s=oval(x,z,SHELF.rx,SHELF.rz),t=oval(x,z,MESA.rx,MESA.rz);h=lerp(h,Math.max(h,SHELF.y+.5*vn(x*.1,z*.1)),smooth(-2.3,2.3,s));h=lerp(h,HALL.y,smooth(-2.3,2.3,t));
 for(const [a,b,r,y,f] of pads){const d=Math.hypot(x-a,z-b);if(d<r+f)h=lerp(h,y,1-smooth(r,r+f,d))}
 const d=shore(x,z);if(d<16){const bank=d<0?-(.35+2.9*smooth(0,-5.5,d)):.32+.30*d+.5*smooth(0,2,d);h=d<1?bank:lerp(bank,h,smooth(2,15,d))}return h}
const pads=[];pads.push([COURT.x,COURT.z,COURT.r+2,COURT.y,9],[SQUARE.x,SQUARE.z,SQUARE.r+2,SQUARE.y,10],[LAND.x,LAND.z,11,LAND.y,9]);
const nearest=(x,z,only=-1)=>{let b=null,d=1e9;LINES.forEach((W,i)=>{if(only>=0&&i!==only)return;for(const p of W.p){const e=Math.hypot(p[0]-x,p[1]-z)-W.w;if(e<d){d=e;b=[p,W.w]}}});return b};
const turn=(x,z,p)=>Math.atan2(p[0]-x,p[1]-z);
for(const g of GREAT){const cx=g.x-Math.sin(g.a)*g.d/2,cz=g.z-Math.cos(g.a)*g.d/2;g.y=10;pads.push([cx,cz,g.d*.5+5,8.2,6])}
/** each barrow: doorway x, z, direction a, r, h, y of the floor */
export const BARROWS=BAR.map(([x,z,r,h,w])=>{const [p,hw]=nearest(x,z,w),a=turn(x,z,p),D=hw+3.4;const o={x:p[0]-Math.sin(a)*D,z:p[1]-Math.cos(a)*D,a,r,h};o.cx=o.x-Math.sin(a)*r*.80;o.cz=o.z-Math.cos(a)*r*.80;return o});
for(const b of BARROWS){b.y=wild(b.x+Math.sin(b.a)*4,b.z+Math.cos(b.a)*4)+.45;b.pad=[b.cx,b.cz,b.r*.8,b.y-.35,7]}for(const b of BARROWS)pads.push(b.pad);
/** each house: middle of the front x, z, direction a, w, d, kind, y */
export const HOMES=HO.map(([x,z,w,d,kind])=>{let q=nearest(x,z)[0];if(Math.hypot(x-SQUARE.x,z-SQUARE.z)<SQUARE.r+20)q=[SQUARE.x,SQUARE.z];const a=turn(x,z,q)+.12*Math.sin(x*3.1),o={x:x+Math.sin(a)*d/2,z:z+Math.cos(a)*d/2,a,w,d,kind,cx:x,cz:z};o.y=Math.max(2.6,wild(x,z));return o});
for(const o of HOMES)pads.push([o.cx,o.cz,Math.hypot(o.w,o.d/2)+1.2,o.y,5]);
/* the ways climb evenly: the height under them, smoothed along the way, and where one leaves another it starts at that one's height */
let set=false;function* level_(){for(const [i,W] of LINES.entries()){let y=W.p.map(p=>Math.max(2.4,wild(p[0],p[1])));const n=y.length;for(let k=0;k<3;k++){const s=[0];for(const v of y)s.push(s.at(-1)+v);const r=Math.min(13,n>>1);y=y.map((_,j)=>{const m=Math.min(r,j,n-1-j);return(s[j+m+1]-s[j-m])/(2*m+1)})}
  for(const e of[0,1]){const j=e?n-1:0,p=W.p[j];let b=null,d=5.5;for(let q=0;q<i;q++)for(const o of LINES[q].p){const l=Math.hypot(o[0]-p[0],o[1]-p[1]);if(l<d){d=l;b=o}}if(b){const df=b[2]-y[j];y=y.map((v,k)=>v+df*(1-smooth(0,Math.min(26,n),Math.abs(k-j))))}}
  W.p.forEach((p,j)=>p[2]=y[j]);yield}set=true}
function raw(x,z){let h=wild(x,z),s=0,t=0,k=0;const best=new Map();for(const [p,w,i] of around(x,z)){const d=Math.hypot(x-p[0],z-p[1])-w,b=best.get(i);if(!b||d<b[0])best.set(i,[d,p[2]])}for(const [d,y] of best.values()){const e=1-smooth(.5,5.5,d);if(e<=0)continue;s+=y*e*e;t+=e*e;k=Math.max(k,e)}
 const c=1-smooth(1.5,4,round(x,z));if(t>0)h=lerp(h,s/t,k*(1-c));
 {const d=Math.abs(x-STAIR.x)-STAIR.w,R=STAIR.run;if(d<3.5&&z<R[0][1]+3&&z>R.at(-1)[1]-3){const v=stairY(z)-.55;h=lerp(v,h,smooth(.6,3.5,d))}}return h}
/** height of the stairs, as one slope */
export const stairY=z=>{const R=STAIR.run;if(z>=R[0][0])return R[0][1];for(let i=0;i<R.length-1;i++)if(z>=R[i+1][0])return lerp(R[i][1],R[i+1][1],(R[i][0]-z)/(R[i][0]-R[i+1][0]));return R.at(-1)[1]};
const H=new Float32Array(GW*GH);let made=false;
export function* shape(){if(made)return;yield* level_();for(let j=0;j<GH;j++){for(let i=0;i<GW;i++)H[j*GW+i]=raw(GX+i*G,GZ+j*G);if(j&1)yield}made=true}
export const node=(i,j)=>H[clamp(j,0,GH-1)*GW+clamp(i,0,GW-1)];
/** height of the bare ground, as it is drawn: each square is two triangles, cut from its south-west to its north-east corner */
export function level(x,z){const u=clamp((x-GX)/G,0,GW-1.001),v=clamp((z-GZ)/G,0,GH-1.001),i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,a=node(i,j),b=node(i+1,j),c=node(i,j+1),d=node(i+1,j+1);return f+g<1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g)}
/** how steep it is: rise per metre */
export const steep=(x,z,e=1.6)=>Math.hypot(level(x+e,z)-level(x-e,z),level(x,z+e)-level(x,z-e))/(2*e);
/** height of the water at a point, or null on dry land */
export const water=(x,z)=>level(x,z)<0?0:null,deep=(x,z)=>level(x,z)<-1.35;
/** inside or close to something built: nothing grows or lies there */
export function taken(x,z,m=0){const inn=(X,Z,a,w,d,f)=>{const c=Math.cos(a),s=Math.sin(a),u=(x-X)*c-(z-Z)*s,v=(x-X)*s+(z-Z)*c;return Math.abs(u)<w+m&&v<f+m&&v>-d-m};for(const o of HOMES)if(inn(o.x,o.z,o.a,o.w+.8,o.d+.8,2.4))return true;for(const o of GREAT)if(inn(o.x,o.z,o.a,o.w+2,o.d+2,8))return true;for(const b of BARROWS)if(Math.hypot(x-b.cx,z-b.cz)<b.r+m||inn(b.x,b.z,b.a,3.4,1,3.4))return true;
 for(const [a,b,w] of BRIDGES){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);if(Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<w+1.2+m)return true}
 return inn(HALL.x,HALL.z,0,HALL.w+9,HALL.d+3,12)||Math.abs(x-STAIR.x)<STAIR.w+1.5+m&&z<-107+m&&z>-166-m||Math.hypot(x-LAND.x,z-LAND.z-9)<7+m}
