// The lie of the land in Jotunheim: which height the ground has at a point, and the basalt, snow and ice that are drawn from the same numbers.
// Metres in the realm's own axes, north is -z. The city of the ice giants climbs both sides of a gorge (z -281 to 79); a frozen valley lies south of it (z 126 to 440).
import {clamp,lerp,smooth} from './util.js';
const PI=Math.PI,h1=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z);let f=x-i,g=z-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return lerp(lerp(h1(i,j),h1(i+1,j),f),lerp(h1(i,j+1),h1(i+1,j+1),f),g)};
export const fbm=(x,z)=>vn(x,z)*.5+vn(x*2.03+17,z*2.03+17)*.25+vn(x*4.1+34,z*4.1+34)*.125+vn(x*8.3+51,z*8.3+51)*.0625;
export {h1,vn};
export const VOID=-60;
// ---- the city: strips of 18 m along the gorge, terraces to the west, a market terrace and a road to the east ----
export const Z0=79,SEG=18,NS=20,ZN=Z0-SEG*NS;
export const TY=[10,22,34,47,61],TW=[25,30,30,33,56],GS=10,RUN=18.6; // heights and widths of the terraces; the strip with the grand stair; how far each flight runs
const line=(P,z)=>{for(let i=0;i<P.length-1;i++)if(z<=P[i][0]&&z>=P[i+1][0])return lerp(P[i][1],P[i+1][1],(P[i][0]-z)/(P[i][0]-P[i+1][0]));return z>P[0][0]?P[0][1]:P.at(-1)[1]};
const mid=s=>Z0-SEG*(s+.5),calm=s=>s===GS||s===GS-1||s===GS+1;
/** AX[i][s]: where terrace i ends in strip s (0: the edge of the gorge; 5: the wall under the mountain) */
export const AX=[];for(let i=0;i<=5;i++){let back=0;for(let k=0;k<i;k++)back+=TW[k];AX.push(Array.from({length:NS},(_,s)=>Math.round(line([[79,-14],[20,-19],[-40,-26],[-101,-24],[-119,-24],[-180,-30],[-235,-26],[-281,-34]],mid(s))-back+(calm(s)?0:(h1(i*3+1,s)-.5)*(i?6.4:5)))))}
export const EY=[12,26];
export const EX=[Array.from({length:NS},(_,s)=>Math.round(line([[79,26],[20,32],[-40,33],[-110,30],[-200,36],[-281,40]],mid(s))+(calm(s)||s===5?0:(h1(41,s)-.5)*5))),
 Array.from({length:NS},(_,s)=>Math.round((s<2?96:line([[43,84],[-40,82],[-160,80],[-281,92]],mid(s)))+(h1(43,s)-.5)*5)),Array.from({length:NS},(_,s)=>Math.round((s<2?97:line([[43,112],[-40,120],[-160,116],[-281,122]],mid(s)))+(h1(47,s)-.5)*5))];
/** narrow stairs along the walls: side, terrace they start from, strip, which way they climb (+1: towards smaller z) */
export const STS=[['w',0,4,1],['w',1,6,-1],['w',2,3,1],['w',3,5,1],['w',0,15,-1],['w',1,13,1],['w',2,16,-1],['w',3,14,-1],['e',0,6,1],['e',0,14,-1]];
export const SW=4.6,SR=14.2;
export const BRIDGES=[{s:4,w:4.2},{s:GS,w:5.4},{s:16,w:4.2}];
export const seg=z=>Math.floor((Z0-z)/SEG);
// ---- the way to the great gate, the halls, the ice tunnel ----
export const PLAZA={x0:22,x1:104,z0:-352,z1:ZN,y:12},GATE={x:62,z:-408,w:15,y:12},HALL={x0:32,x1:92,z0:-520,z1:-436,y:12,top:52},THRONE={x0:-262,x1:-198,z0:-128,z1:-92,y:61,top:86};
export const VZ=30,CAVE={x:78,z:262,y:14},TUN={x0:71,x1:85,z0:78,z1:264,y0:12,y1:14,top:26},CRY={x:78,z:172,rx:21,rz:23,top:36};
export const tunY=z=>lerp(TUN.y0,TUN.y1,clamp((z-90)/(TUN.z1-90),0,1));
export const inTun=(x,z,g=0)=>z>TUN.z0-g&&z<TUN.z1+g&&x>TUN.x0-g&&x<TUN.x1+g||((x-CRY.x)/(CRY.rx+g))**2+((z-CRY.z)/(CRY.rz+g))**2<1;
/** ground that was built, or null */
export function built(x,z){
 if(z<=Z0&&z>ZN){const s=clamp(seg(z),0,NS-1),u=(Z0-SEG*s-z);
  if(x<=AX[0][s]){if(x<=AX[5][s])return x>THRONE.x0&&z>THRONE.z0&&z<THRONE.z1&&x<=THRONE.x1+4?THRONE.y:null;let i=0;while(x<=AX[i+1][s])i++;const W=AX[i+1][s];
   if(s===GS&&i<4&&x<W+RUN)return lerp(TY[i],TY[i+1],(W+RUN-x)/RUN);
   for(const q of STS)if(q[0]==='w'&&q[1]===i&&q[2]===s&&x<W+SW)return lerp(TY[i],TY[i+1],clamp((q[3]>0?u:SEG-u)/SR,0,1));return TY[i]}
  if(x>=EX[0][s]){if(x<EX[1][s]){for(const q of STS)if(q[0]==='e'&&q[2]===s&&x>EX[1][s]-SW)return lerp(EY[0],EY[1],clamp((q[3]>0?u:SEG-u)/SR,0,1));return EY[0]}if(x<EX[2][s])return s<2?EY[0]:EY[1]}
  else return VOID}
 if(x>PLAZA.x0&&x<PLAZA.x1&&z>PLAZA.z0&&z<=ZN)return PLAZA.y;
 if(Math.abs(x-GATE.x)<GATE.w&&z<=GATE.z&&z>HALL.z1-1)return GATE.y;
 if(x>HALL.x0&&x<HALL.x1&&z>HALL.z0&&z<=HALL.z1)return z<-498&&Math.abs(x-62)<17?lerp(HALL.y,HALL.y+3,clamp((-498-z)/6,0,1)):HALL.y;
 if(inTun(x,z)&&z>Z0-.01&&z<TUN.z1)return tunY(z);
 return null}
// ---- the valley ----
export const LAKE={x:-70,z:215+VZ,a:95,b:80},PROM={x:-50,z:142+VZ,r:35,y:20},LAND={x:20,z:372+VZ,y:12};
const PATHS=[[[20,412,12.4],[21,392,12],[34,362,12.2],[52,336,13],[62,322,13.4],[70,296,14],[77,276,14],[78,262,14]],[[70,282,14],[46,272,14],[26,258,14.4],[8,232,15.6],[-6,208,18],[-18,192,19.6],[-34,180,20]],[[21,392,12],[0,366,10],[-22,342,5.4],[-40,322,1.2],[-52,308,0]]];
/** distance to the nearest path, and its height there */
export function path(x,z){let b=1e9,y=0;for(const P of PATHS)for(let i=0;i<P.length-1;i++){const a=P[i],e=P[i+1],dx=e[0]-a[0],dz=e[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),d=Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);if(d<b){b=d;y=lerp(a[2],e[2],t)}}return[b,y]}
export const lakeR=(x,z)=>Math.hypot((x-LAKE.x)/LAKE.a,(z-LAKE.z)/LAKE.b)+(vn(x*.045,z*.045)-.5)*.22+(vn(x*.13,z*.13)-.5)*.07;
/** the crevasse under the stone bridge: >0 inside it */
export const crevasse=(x,z)=>{const a=304+(x-66)*-.16+(vn(x*.09,3)-.5)*7,w=x<26?-9:Math.min(11.5+(vn(x*.11,9)-.5)*5,(x-26)*.55);return Math.min(w-Math.abs(z-a),150-x)};
function snowAt(x,z){const L=lakeR(x,z);let y=L<1?-.6*Math.min(1,(1-L)*8):Math.min(13,(L-1)*34);y+=(L>1?smooth(1,1.4,L):0)*((fbm(x*.035,z*.035)-.47)*9+(fbm(x*.12+5,z*.12)-.47)*2.6);
 const [d,py]=path(x,z);y=lerp(y,py,1-smooth(3.2,13,d));if(d<14)y+=.10*Math.sin(x*1.1+z*.7)*smooth(1.6,4,d);const p=Math.hypot(x-PROM.x,z-PROM.z);if(p<PROM.r+5)y=lerp(y,PROM.y,1-smooth(PROM.r,PROM.r+5,p));const a=Math.hypot(x-LAND.x,z-LAND.z);y=lerp(y,LAND.y,1-smooth(11,22,a));const q=Math.hypot(x-CAVE.x+3,z-CAVE.z-9);return lerp(y,CAVE.y,1-smooth(10,17,q))}
export const GX=-204,GZ=118,GS_=2,GW=184,GH=174;const HF=new Float32Array(GW*GH);for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)HF[j*GW+i]=snowAt(GX+i*GS_,GZ+j*GS_);
export const snowGrid=(i,j)=>HF[clamp(j,0,GH-1)*GW+clamp(i,0,GW-1)];
export function snow(x,z){const a=clamp((x-GX)/GS_,0,GW-1.001),b=clamp((z-GZ)/GS_,0,GH-1.001),i=Math.floor(a),j=Math.floor(b),f=a-i,g=b-j,q=HF[j*GW+i],r=HF[j*GW+i+1],s=HF[(j+1)*GW+i],t=HF[(j+1)*GW+i+1];return f+g<1?q+(r-q)*f+(s-q)*g:t+(s-t)*(1-f)+(r-t)*(1-g)}
// ---- basalt: every place that is neither built nor snow belongs to a column of a honeycomb. R3 near the paths and streets, R9 behind ----
export const RF=3.1,RC=9.3;
/** how far a point lies inside the rock of the valley's rim, <0 in the open */
function rim(x,z){const w=(vn(x*.03,z*.03)-.5)*22+(vn(x*.1,z*.1)-.5)*6;let d=Math.max(-178-x,x-122,z-442,148-z)+w;
 /* the cliff with the cave comes far into the valley */const c=Math.min(x-62-(z>272?(z-272)*2.6:0)+(vn(z*.07,2)-.5)*7,292-z+(vn(x*.08,5)-.5)*6);const mouth=Math.hypot(x-CAVE.x+4,z-CAVE.z-12)-13.5;d=Math.max(d,Math.min(c,mouth));return d}
const TOW=[[-96,128+VZ,12.5,64],[-6,120+VZ,13,74]];
/** the glacier that comes down from the north-west into the gorge, in broken steps; nothing at all in the chasm under the drawbridge */
function ice(x,z){const u=(-292-z)*.86+(-x-6)*.34+(vn(x*.035,z*.035)-.5)*34;if(u<0||z>-284)return null;const h=-22+Math.min(95,u*.40)+Math.max(0,-x-150)*.10,st=9;const k=h/st,f=k-Math.floor(k);return[(Math.floor(k)+Math.pow(f,4))*st+(fbm(x*.06,z*.06)-.47)*7,u<70?20:60,0,3]}
/** what the rock does at a point: [height, distance from open ground, ice?] or null for none */
export function rock(x,z,R=RF){
 // near built ground
 const cz=clamp(z,ZN,Z0),s=clamp(seg(cz),0,NS-1);let d1=1e9,y1=0;
 if(z<Z0+60&&z>PLAZA.z0-3){const dz=Math.max(0,z-Z0,z<ZN?0:0);
  if(x<=AX[0][s]&&(z>ZN||x<AX[0][s])){const dx=Math.max(0,AX[5][s]-x);let i=0;while(i<4&&x<=AX[i+1][s])i++;const dn=z<ZN?ZN-z:0;if(z<ZN){/* the terraces end in the north above the glacier */if(dx>0){d1=Math.max(dx-dn*.6,0);y1=TY[4]-dn*.5}else return ice(x,z)}else{d1=Math.hypot(dx,dz);y1=TY[i]}}
  else if(x>=EX[0][s]||x>PLAZA.x0&&z<ZN){const e=z<ZN?PLAZA.x1:EX[2][s],dx=Math.max(0,x-e);d1=Math.hypot(dx,dz);y1=x>EX[1][s]&&s>1&&z>ZN?EY[1]:EY[0]}
  else{if(z<=Z0)return ice(x,z);d1=dz;y1=6}}
 let h=1e9,d=1e9;if(d1<1e8){if(d1<=0)return null;h=y1+9+d1*1.12;d=d1}
 // the gate's cliff and the mountain behind it
 if(z<=PLAZA.z0-3){if(z>GATE.z+2&&x<118&&h>1e8)return ice(x,z);const g=GATE.z+2-z;if(h<1e8);else if(x>=118&&z>GATE.z+2){d=Math.min(x-110,40);h=16+(x-110)*1.2}else if(x>8-g*.35){d=Math.max(1,Math.min(g,x-8+g*.35));h=58+Math.min(g,x-8+g*.35)*.75;if(Math.abs(x-GATE.x)>34)h-=10+.25*Math.min(60,Math.abs(x-GATE.x));if(x>110)h=Math.max(h,16+(x-110)*1.2)}else return ice(x,z)}
 // the valley's rim
 if(z>Z0){const q=rim(x,z);let tw=null;for(const [a,b,r,t] of TOW){const k=Math.hypot(x-a,z-b)-r;if(k<0)tw=t+k*1.5}
  if(tw!=null)return[tw,1];const pr=Math.hypot(x-PROM.x,z-PROM.z)-PROM.r;if(pr>0&&pr<6.5&&path(x,z)[0]>6&&q<0)return[PROM.y-1.2-pr*1.35-h1(Math.round(x),Math.round(z))*4,1,0,1];
  const cv=crevasse(x,z);if(q<0&&cv<0&&cv>-4.2)return[snow(x,z)-(path(x,z)[0]>4.6?.2:2.2)-h1(Math.round(x),Math.round(z))*1.4,1,0,1];if(cv>0&&q<3)return[VOID,9,0,2];if(q<=0)return null;const y=Math.max(0,snow(x,z)),h2=y+7+q*1.25;if(h2<h){h=h2;d=q}else d=Math.min(d,q)}
 if(h>1e8)return null;const cap=150+60*fbm(x*.009+3,z*.009);h=h<cap*.6?h:cap*.6+(cap*.4)*(1-Math.exp(-(h-cap*.6)/(cap*.4)));
 h+=(fbm(x*.05,z*.05)-.47)*26*smooth(0,24,d)+(vn(x*.16+4,z*.16)-.5)*11*smooth(0,10,d);return[h,d]}
const ax=(R)=>[R*1.5,R*Math.sqrt(3)];
/** the cell of the honeycomb a point is in: [q, r, centre x, centre z] */
export function cell(x,z,R){const q=2/3*x/R,r=(-x/3+Math.sqrt(3)/3*z)/R;let a=Math.round(q),b=Math.round(r),s=Math.round(-q-r);const da=Math.abs(a-q),db=Math.abs(b-r),ds=Math.abs(s+q+r);if(da>db&&da>ds)a=-b-s;else if(db>ds)b=-a-s;return[a,b,R*1.5*a,R*Math.sqrt(3)*(b+a/2)]}
const memo=[new Map(),new Map()];
/** the column of a cell: height of its top, or null; steps between neighbours are never even */
export function column(q,r,x,z,big){const M=memo[big?1:0],k=(q+2048)*4096+r+2048;let v=M.get(k);if(v===undefined){const R=big?RC:RF,o=rock(x,z,R);if(!o)v=null;else{let h=o[0];const d=o[1],b=built(x,z);if(b!=null&&b>VOID)v=null;else{h+=(h1(q,r)-.5)*(big?13:Math.min(7.5,1.5+d*.7))+(h1(q>>1,r>>1)-.5)*(big?10:Math.min(6,d*.5));if(o[2+1])h=o[0];if(!big)for(let i=0;i<6;i++){/* nothing sticks out into a street */const a=i*PI/3,B=built(x+Math.cos(a)*R,z+Math.sin(a)*R);if(B!=null&&B>VOID)h=Math.min(h,B-.4)}v=[h,d,o[3]||0]}}M.set(k,v)}return v}
/** is the big cell drawn whole, or split into small ones? */
const split=new Map();export function fine(q,r,x,z){const k=(q+2048)*4096+r+2048;let v=split.get(k);if(v===undefined){v=false;for(let i=0;i<7&&!v;i++){const a=i*PI/3,o=rock(x+(i<6?Math.cos(a)*RC:0),z+(i<6?Math.sin(a)*RC:0),RC);if(!o||o[1]<30)v=true}split.set(k,v)}return v}
export const EDGE={x0:-420,x1:330,z0:-640,z1:640};
/** height of the ground of the realm at a point in its own axes; VOID where there is none */
export function level(x,z){const b=built(x,z);if(b!=null)return b;if(x<EDGE.x0||x>EDGE.x1||z<EDGE.z0||z>EDGE.z1)return VOID;
 const C=cell(x,z,RC);let v;if(!fine(...C))v=column(...C,true);else v=column(...cell(x,z,RF),false);if(v)return v[2]===2?VOID:Math.max(v[0],VOID);
 if(z>Z0+40&&z<GZ+(GH-1)*GS_&&x>GX&&x<GX+(GW-1)*GS_){if(crevasse(x,z)>0)return VOID;const L=lakeR(x,z);return L<1.02?Math.max(0,snow(x,z)):snow(x,z)}return VOID}
