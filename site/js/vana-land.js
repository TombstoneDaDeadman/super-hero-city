// The shape of Vanaheim, after Triune's picture: a farming valley. A road runs up from the south to the feast hall in the roots of the great oak; behind it lie
// the orchard and the wheat, terraces with longhouses, the forest, and the cliffs with the twin falls. The river comes down on the right hand into the lake.
// Everything here is about the ground itself and holds for every version of the realm: what is built or grown on it is in vanaheim.js.
import {clamp,lerp,smooth,curve} from './util.js';
export const h1=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
export function vn(x,z){const i=Math.floor(x),j=Math.floor(z);let f=x-i,g=z-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return lerp(lerp(h1(i,j),h1(i+1,j),f),lerp(h1(i,j+1),h1(i+1,j+1),f),g)}
export const fbm=(x,z)=>.5*vn(x,z)+.25*vn(x*2.03+17.1,z*2.03+17.1)+.125*vn(x*4.1+5,z*4.1+9)+.0625*vn(x*8.3,z*8.3);
// ---- the grid of heights: every two metres one ----
export const G=2,GX=-260,GZ=-330,GW=265,GH=286,X1=GX+(GW-1)*G,Z1=GZ+(GH-1)*G;
export const HALL={x:-7,z:46.5,a:.92,w:5.6,d:17,y:4.15},OAK={x:-20.6,z:50.4,y:2.2},CART={x:-9.5,z:64.5,a:.35},DOCK={x:12.6,z:62.5,a:.16,L:11,w:2.3,y:.95},LAND={x:4,z:138};
/** the longhouses: x, z, which way the door looks (0: to the south, + to the east), half width, depth, name of what is inside */
export const HOMES=[[16,-60,-.10,4.4,13,'home'],[-13,-94,.42,4.2,13.5,'weaver'],[48,-98,-.42,4.4,13,'home'],[45,-61,-.95,3.8,10.5,'store'],[-48,-76,.35,4.2,12.5,'home'],[-84,-34,.9,4.4,13.5,'home'],[-86,18,1.5,4.2,12.5,'baker'],[-60,84,2.2,4.2,12,'smith'],[104,-34,-1.25,4.2,12.5,'home'],[126,2,-1.5,4.0,11.5,'fisher'],[-34.5,37,.9,4.6,12,'kitchen'],[14,-128,.1,4.2,12.5,'home']];
export const FIELD=[[7,20],[17,22],[23,10],[27,-6],[31,-22],[34,-37],[8,-40],[4,-12]],ORCH=[[-36,20],[-9,17],[0,16],[-2,-14],[1,-42],[-30,-44],[-40,-14]];
/** the ways: points and half width. The first is the road of the picture */
export const WAYS=[
 {w:2.3,p:[[4,150],[4,132],[1,112],[4,92],[3,76],[1,64],[1.6,56],[7,46],[13,37],[20,29.5],[27,20],[31,8],[34,-6],[39,-22],[43,-38],[36,-49],[29,-62],[28,-78],[20,-92],[4,-104]]},
 {w:1.5,p:[[1,64],[-2.4,55],[-2.4,50.6]]},
 {w:1.7,p:[[2,70],[-16,72],[-34,70],[-48,60],[-56,42],[-58,20],[-55,-4],[-50,-26],[-40,-50],[-26,-68],[-8,-80],[8,-84],[20,-92]]},
 {w:1.1,p:[[4,70],[9,65],[12.6,62.6]]},{w:1.2,p:[[29,-62],[20,-51.5],[16,-49]]},{w:1.2,p:[[4,-104],[0,-90],[-5,-80]]},{w:1.2,p:[[28,-78],[40,-84],[42,-85]]},{w:1.1,p:[[36,-49],[36,-52],[38,-56]]},
 {w:1.2,p:[[-26,-68],[-38,-63],[-43,-63]]},{w:1.2,p:[[-50,-26],[-64,-28],[-72,-28]]},{w:1.2,p:[[-58,20],[-68,18],[-73,18]]},{w:1.2,p:[[-48,60],[-49,74],[-51,77]]},{w:1.3,p:[[-34,70],[-37,60],[-36,48],[-31,42.5]]},
 {w:1.5,p:[[39,-22],[48,-29],[54,-30.5],[69,-30.5],[82,-34],[90,-34],[92,-35]]},{w:1.2,p:[[82,-34],[92,-16],[104,-2],[113,2]]},
 {w:1.3,p:[[20,-92],[16,-106],[15,-115]]},{w:1.3,p:[[42,-85],[62,-104],[78,-126],[90,-150],[97,-172],[99,-183]]},{w:1.1,p:[[-55,-4],[-40,-4],[-24,-8],[-8,-12],[1,-13]]}];
/** the ways again, rounded: lists of points about a metre apart */
export const LINES=WAYS.map(W=>{const P=W.p,o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],n=Math.max(2,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])));for(let k=0;k<n;k++){const t=k/n,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([q(0),q(1)])}}o.push(P.at(-1));return{w:W.w,p:o}});
const near=new Map();for(const W of LINES)for(const p of W.p){const k=Math.floor(p[0]/8)*1000+Math.floor(p[1]/8);(near.get(k)||near.set(k,[]).get(k)).push([p[0],p[1],W.w])}
/** how far it is from the edge of the nearest way (negative: on it); 9 when there is none close */
export function path(x,z){let d=9;const i=Math.floor(x/8),j=Math.floor(z/8);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const p of near.get((i+a)*1000+j+b)||[]){const e=Math.hypot(x-p[0],z-p[1])-p[2];if(e<d)d=e}return d}
/** the bridge: from, to, half width; it is level */
export const BRIDGE={x0:53.5,x1:70.5,z:-30.5,w:1.7,y:5.6};
// ---- the water ----
/** the middle of the river: x, z, half width, height of the water, how much it foams */
export const RIV=[[131,-206,20,11,.5],[130,-192,21,11,.3],[122,-172,11,10.9,.1],[114,-152,8,10.7,.1],[109,-140,7,10.5,.3],[105,-132,7,7.9,1],[101,-122,8.5,7.6,.6],[97,-104,8,7.4,.12],[83,-87,7.5,7.2,.1],[77,-70,7,7,.35],[73,-62,6.6,4.5,1],[69,-52,8,4.2,.55],[65,-37,7.2,4,.12],[55,-20,7,3.8,.15],[51.5,-9,6.8,3.5,.45],[49,-2,7,1.5,1],[47,7,8.4,1.2,.6],[45,14,8.6,1,.6],[44,20,10.5,.05,1],[45,30,14,0,.4]];
const westC=curve([[8,40],[20,33],[32,23.5],[46,16.5],[60,13],[74,15.5],[92,22],[118,29],[160,33],[250,38]]),eastC=curve([[8,52],[20,60],[36,86],[60,108],[100,124],[150,130],[250,122]]);
export const shoreW=z=>westC(z)+1.6*Math.sin(z*.19)+.8*Math.sin(z*.47+1),shoreE=z=>eastC(z)+2*Math.sin(z*.13+2);
/** how far a point lies inside the lake (negative: on land) */
export const lakeIn=(x,z)=>Math.min(x-shoreW(z),shoreE(z)-x,(z-14)*1.2,(226-z+6*Math.sin(x*.08))*.9);
const seg=[];{let s=0;for(let i=0;i<RIV.length-1;i++){const a=RIV[i],b=RIV[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);seg.push([a,b,L,s]);s+=L}}
/** nearest place of the river: [distance from its middle, half width there, height of the water, foam] */
const ro=[0,0,0,0,0];export function river(x,z){let d=1e9;for(const [a,b,L,s] of seg){const t=clamp(((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(L*L),0,1),e=Math.hypot(x-lerp(a[0],b[0],t),z-lerp(a[1],b[1],t));if(e<d){d=e;ro[1]=lerp(a[2],b[2],t);ro[2]=lerp(a[3],b[3],t);ro[3]=lerp(a[4],b[4],t);ro[4]=s+L*t}}ro[0]=d;return ro}
// ---- the cliffs ----
export const FALLS=[[118,9.6],[145,10.2]];
/** the edge of the high land, and how high it lies there */
export const cliffZ=x=>-216+9*Math.sin(x*.021+1.2)+4*Math.sin(x*.063)+3*(vn(x*.09,3)-.5)-8*smooth(-60,-250,x),cliffTop=x=>lerp(34,63,smooth(-190,70,x))+3*Math.sin(x*.05)-4*smooth(180,250,x);
/** how far the rock stands out in front of that edge; k: 0 at the foot, 1 at the top. Behind the falls it steps back */
export function rockOut(x,k){let f=0;for(const [a,w] of FALLS)f=Math.max(f,1-smooth(w*.8,w*1.5,Math.abs(x-a)));const c=Math.floor(x/5.5+.8*Math.sin(k*3+x*.05)),b=h1(c,Math.floor(k*4+h1(c)*3)),r=2.2+4.6*b+2.6*vn(x*.12,k*3)+5*Math.pow(1-k,2.2);return lerp(r,1.2+1.2*(1-k),f)}
// ---- the land ----
const RISE=[[45,2.1],[68,2.3],[92,2.5],[117,2.6],[142,2.6]],lineOf=(x,i)=>RISE[i][0]+7*Math.sin(x*.035+i*1.7)+3.2*Math.sin(x*.093+i*4)+(x<-70?(x+70)*-.12*(i-1):0);
/** the walls of the terraces stand where these lines cross; west and east they run out */
export const wallAt=(i,x)=>[-lineOf(x,i),RISE[i][1]*smooth(-128,-100,x)*(1-smooth(70,92,x+(i>2?10:0)))];export const WALLS=RISE.length;
function base(x,z){const n=-z;let h=1.75+.5*(fbm(x*.035,z*.035)-.45)+.012*Math.max(0,n+20);
 const open=n>30&&n<165?smooth(.8,4.5,path(x,z)):1;for(let i=0;i<RISE.length;i++){const l=lineOf(x,i),k=Math.abs(n-l)<16?wallAt(i,x)[1]/RISE[i][1]*open:0;h+=RISE[i][1]*lerp(smooth(l-14,l+14,n),smooth(l-.12,l+.12,n),k)}
 h+=.075*Math.max(0,n-46)*(1-smooth(150,175,n)*.0);h+=.10*Math.max(0,n-150);
 // hills to the west, south and beyond the river
 h+=17*smooth(-95,-260,x)+7*smooth(-70,-150,x)*fbm(x*.02+4,z*.02);const e=x-(z<20?lerp(59,132,smooth(20,-200,z)):shoreE(z));if(e>10)h+=.13*(e-10)+6*fbm(x*.02,z*.02+7)*smooth(10,60,e);h+=11*smooth(150,238,z)*(1-smooth(10,40,x)*(1-smooth(100,140,x)));
 return h}
const pads=[];const pad=(x,z,r,y,f)=>pads.push([x,z,r,y??base(x,z),f]);
for(const [x,z,a,w,d] of HOMES)pad(x-Math.sin(a)*d/2,z-Math.cos(a)*d/2,Math.hypot(w,d/2)+2.2,null,6);pad(-14,42,10,1.9,8);pad(LAND.x,LAND.z,11,2.2,9);
export const padY=HOMES.map((_,i)=>pads[i][3]);
function raw(x,z){let h=base(x,z);for(const [a,b,r,y,f] of pads){const d=Math.hypot(x-a,z-b);if(d<r+f)h=lerp(h,y,1-smooth(r,r+f,d))}
 for(const p of FIELDS){const d=Math.hypot((x-p[0])/p[2],(z-p[1])/p[3]);if(d<1.35)h=lerp(h,lerp(h,p[4]-(z-p[1])*.012,.8),1-smooth(1,1.35,d))}
 const r=river(x,z),d=r[0]-r[1],wl=r[2];if(z<34){/* banks, bed */const bank=wl+.35+Math.max(0,d)*(.20+.16*vn(x*.06,z*.06))+.6*smooth(0,5,d);if(h>bank)h=lerp(bank,h,smooth(10,30,d));if(d<2)h=Math.min(h,lerp(wl+.25,wl-(.75+.5*Math.min(1.6,r[1]/8)),smooth(1.5,-3.5,d)));else if(d<9)h=Math.max(h,wl+.15+.05*d)}
 const k=lakeIn(x,z);if(k>-26){if(k<0){const b=.25+(-k)*.17+.4*smooth(0,-4,k);h=lerp(Math.min(h,b),h,smooth(-9,-26,k));if(k>-6)h=Math.max(h,.1)}else h=Math.min(h,.16-Math.min(3.6,k*.30)-(k>1?.12:0))}
 if(z<-150){const c=cliffZ(x),o=c+rockOut(x,.04)+.6;if(z<o)h=cliffTop(x)+1.2+3*fbm(x*.03,z*.03)+.07*(c-z)-(fallBed(x,z)?2.2:0);else h=Math.min(h+3.2*smooth(16,0,z-o)*(1-smooth(-1,-10,d)),d<0?wl-.4:99)}
 return h}
const FIELDS=[[18,-9,17,33,2.75]];
/** the two streams on the high land that feed the falls */
export const fallBed=(x,z)=>{for(const [a,w] of FALLS)if(Math.abs(x-(a+5*Math.sin((z+216)*.05)))<w*.92)return true;return false};
const H=new Float32Array(GW*GH),ZZ=new Float32Array(GW*GH);let made=false;
/** works the grid out, a few rows at a time. The rows on both sides of a terrace wall are drawn close to it, so that the ground really steps there */
export function* shape(){if(made)return;for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)ZZ[j*GW+i]=GZ+j*G;
 for(let i=0;i<GW;i++){const x=GX+i*G;for(let k=0;k<RISE.length;k++){if(wallAt(k,x)[1]<.05)continue;const z=-lineOf(x,k),j=Math.floor((z-GZ)/G);/* north of the wall the ground is high */ZZ[j*GW+i]=z-.16;ZZ[(j+1)*GW+i]=z+.16}}yield;
 for(let j=0;j<GH;j++){for(let i=0;i<GW;i++)H[j*GW+i]=raw(GX+i*G,ZZ[j*GW+i]);if((j&3)===3)yield}made=true}
const at=(i,j)=>clamp(j,0,GH-1)*GW+clamp(i,0,GW-1);export const node=(i,j)=>H[at(i,j)],nodeZ=(i,j)=>ZZ[at(i,j)];
const col=(i,z)=>{let j=clamp(Math.floor((z-GZ)/G),0,GH-2),k=j*GW+i;if(z<ZZ[k]&&j>0)k-=GW;else if(z>ZZ[k+GW]&&j<GH-2)k+=GW;return lerp(H[k],H[k+GW],clamp((z-ZZ[k])/(ZZ[k+GW]-ZZ[k]),0,1))};
/** height of the bare ground, as it is drawn */
export function level(x,z){const u=clamp((x-GX)/G,0,GW-1.001),i=Math.floor(u);return lerp(col(i,z),col(i+1,z),u-i)}
/** true where the drawn ground stops because the rock of the cliff stands there */
export const inRock=(x,z)=>{if(z>-150)return false;const c=cliffZ(x);return z>c-2.5&&z<c+rockOut(x,.04)+1.4};
/** height of the water at a point, or null on dry land */
export function water(x,z){let y=null;if(z>12&&lakeIn(x,z)>-2.5)y=0;if(z<34){const r=river(x,z);if(r[0]<r[1]+2.5&&z>cliffZ(x)&&(y===null||r[2]>.04&&z<21))y=r[2]}return y!==null&&level(x,z)<y?y:null}
/** deep enough to swim */
export function deep(x,z){const y=water(x,z);return y!==null&&y-level(x,z)>1.35}
export function inPoly(P,x,z){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
/** distance to the edge of a polygon, positive inside */
export function edgeIn(P,x,z){let d=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);d=Math.min(d,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t))}return inPoly(P,x,z)?d:-d}
/** inside or close to a house, the hall or the oak: nothing grows there */
export function taken(x,z,m=0){for(const [a,b,t,w,d] of HOMES){const c=Math.cos(t),s=Math.sin(t),u=(x-a)*c-(z-b)*s,v=(x-a)*s+(z-b)*c;if(Math.abs(u)<w+.8+m&&v<1.8+m&&v>-d-.8-m)return true}{const c=Math.cos(HALL.a),s=Math.sin(HALL.a),u=(x-HALL.x)*c-(z-HALL.z)*s,v=(x-HALL.x)*s+(z-HALL.z)*c;if(Math.abs(u)<HALL.w+.6+m&&v<6.2+m&&v>-HALL.d-.6-m)return true}return Math.hypot(x-OAK.x,z-OAK.z)<5+m||Math.hypot(x-LAND.x,z-LAND.z-9)<4+m}
