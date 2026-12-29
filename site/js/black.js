// Blackwater Island, west of the city, with no bridge to it: its shape, its hills, its roads. Pure numbers, used by plan.js like isle.js.
// What stands on it is in blackwater.js. The ground is a net of 5 metre squares, so feet and picture agree everywhere.
import {clamp,lerp,smooth,curve} from './util.js';
/** everything west of here belongs to this island */export const MID=-1120;
export const NAME='Blackwater Island',X0=-2060,X1=-1220,Z0=-540,Z1=580,ST=5;
const W=curve([[-500,-1650],[-494,-1740],[-470,-1810],[-420,-1868],[-320,-1915],[-150,-1950],[50,-1985],[220,-2005],[360,-1990],[450,-1930],[505,-1820],[530,-1720],[540,-1640]]),
 E=curve([[-500,-1630],[-494,-1530],[-470,-1460],[-420,-1405],[-320,-1360],[-200,-1322],[-100,-1270],[-50,-1245],[430,-1245],[455,-1262],[490,-1320],[520,-1430],[535,-1540],[540,-1630]]);
const zc=z=>clamp(z,-500,540);export const west=z=>W(zc(z)),east=z=>E(zc(z));
/** the built-up edge: concrete quay with deep water in front of it */export const QUAY={x:-1245,z0:-40,z1:420};
/** the dry dock, cut into the yard and pumped empty: floor and walls */export const DRY={x0:-1455,x1:-1255,z0:200,z1:240,y:-6};
/** level ground: [x0,z0,x1,z1,height,how far the slope runs out] */
export const FLAT={prison:[-1800,-402,-1480,-140,22,34],lab:[-1860,185,-1690,340,15,30],yard:[-1625,100,-1245,425,3.4,26],landing:[-1440,-50,-1245,90,3.4,30]};
export const inDry=(x,z,m=0)=>x>DRY.x0-m&&x<DRY.x1+m&&z>DRY.z0-m&&z<DRY.z1+m;
/** metres to the water's edge, more or less; below 0 is out at sea */
export const shoreD=(x,z)=>Math.min(x-west(z),east(z)-x,(z+500)*1.5,(540-z)*1.5);
/** on the island, at least m metres from the edge */
export const on=(x,z,m=0)=>x<MID&&shoreD(x,z)>m;
/** roads and paths: points down the middle, half the width, tar or gravel */
export const ROADS=[{n:'Ferry Rd',w:4.2,p:[[-1262,20],[-1330,20],[-1400,18],[-1448,12],[-1500,-12],[-1556,-62],[-1604,-104],[-1625,-126],[-1625,-160]]},{n:'Yard Rd',w:4.2,p:[[-1400,18],[-1400,60],[-1400,104]]},{n:'Quarantine Rd',w:3.2,p:[[-1500,-12],[-1560,10],[-1625,44],[-1672,92],[-1690,140],[-1730,166],[-1775,176],[-1775,205]]},{n:'Lookout Trail',w:1.5,dirt:1,p:[[-1730,166],[-1800,140],[-1860,90],[-1900,20],[-1905,-60],[-1870,-130]]},{n:'Lookout Trail',w:1.5,dirt:1,p:[[-1775,340],[-1770,390],[-1720,440],[-1660,478],[-1600,500]]}];
for(const r of ROADS){/* rounded: a point every three metres */const P=r.p,o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],n=Math.max(1,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/3));for(let k=0;k<n;k++){const t=k/n,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([q(0),q(1)])}}o.push(P[P.length-1]);r.l=o}
const near=(x,z,l)=>{let m=1e9,k=0;for(let i=0;i<l.length;i++){const d=(l[i][0]-x)**2+(l[i][1]-z)**2;if(d<m){m=d;k=i}}return[Math.sqrt(m),k]};
/** the nearest road, or null when none is within m metres */
export const roadAt=(x,z,m=0)=>{for(const r of ROADS)if(near(x,z,r.l)[0]<r.w+m)return r;return null};
const quay=(x,z)=>smooth(QUAY.z0-22,QUAY.z0,z)*(1-smooth(QUAY.z1,QUAY.z1+22,z))*smooth(-1330,-1290,x);
const hills=(x,z)=>8+5.5*Math.sin(x*.0135+z*.006+1)*Math.cos(z*.0117-.6)+3*Math.sin(x*.031-z*.027)+10*Math.exp(-(((x+1905)/85)**2+((z+20)/120)**2))+9*Math.exp(-(((x+1880)/70)**2+((z-420)/80)**2));
function g0(x,z){const d=shoreD(x,z);let g=Math.max(3.4,hills(x,z));for(const k in FLAT){const [a,b,c,e,h,s]=FLAT[k],q=Math.hypot(Math.max(a-x,0,x-c),Math.max(b-z,0,z-e));if(q<s)g=lerp(g,h,1-smooth(0,s,q))}
  /* a beach or a cliff, whichever the land behind it asks for */const wild=d<0?Math.max(-5,.25+d*.22):lerp(.25,g,smooth(2,g>14?26:38,d));return lerp(wild,g,quay(x,z))}
const NX=(X1-X0)/ST,NZ=(Z1-Z0)/ST,H=new Float32Array((NX+1)*(NZ+1));
{const at=(i,j)=>[X0+i*ST,Z0+j*ST];for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++)H[j*(NX+1)+i]=g0(...at(i,j));
 /* roads lie level from side to side */const Q=H.slice();for(const r of ROADS){let h=r.l.map(p=>g0(...p));for(let k=0;k<14;k++)h=h.map((v,i)=>i&&i<h.length-1?(h[i-1]+v*2+h[i+1])/4:v);for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const [x,z]=at(i,j),[d,k]=near(x,z,r.l);if(d<r.w+16&&shoreD(x,z)>6){const n=j*(NX+1)+i;Q[n]=lerp(Q[n],h[k],1-smooth(r.w+3.6,r.w+16,d))}}}H.set(Q)}
const node=(i,j)=>H[clamp(j,0,NZ)*(NX+1)+clamp(i,0,NX)];export const GRID={NX,NZ,node};
/** height of the ground */
export function G(x,z){if(inDry(x,z))return DRY.y;const a=(x-X0)/ST,b=(z-Z0)/ST,i=clamp(Math.floor(a),0,NX-1),j=clamp(Math.floor(b),0,NZ-1),u=clamp(a-i,0,1),v=clamp(b-j,0,1),p=node(i,j),q=node(i+1,j),r=node(i,j+1),s=node(i+1,j+1);return u+v<1?p+(q-p)*u+(r-p)*v:s+(r-s)*(1-u)+(q-s)*(1-v)}
export const districtOf=(x,z)=>z<-125&&x>-1830&&x<-1450?'prison':x>-1636&&z>94&&z<430?'yard':x<-1640&&z>140&&z<375?'lab':x>-1450&&z>-70?'landing':'wild';
export const DNAME={prison:'Blackwater Penitentiary',yard:'Halvorsen Shipyard',lab:'Corvane Research Station',landing:'Blackwater Landing',wild:'Blackwater Woods'};
/** where the two ends of the ferry line are; the boat lies with its end to the land */
export const FERRY={isle:[-1245,20],city:[0,40]/* x follows from the shore there */};
