// The edge of the island: granite sea walls, timber fenders, a railed promenade all the way round, park paths and rocks under the bluffs.
import * as T from 'three';
import {Builder,C,RNG,clamp,lerp,smooth,tint} from './util.js';
import * as P from './plan.js';
import {outdoor} from './shaders.js';
import {addMesh,chunk,box,world} from './build.js';
const {G}=P;
/** the shoreline as points a few metres apart: {x,z,nx,nz} with the normal pointing out to sea, s metres along */
export const LINE=trace(P.westX,P.eastX,P.LZ0,P.LZ1);
function trace(W,E,z0,z1){const LINE=[],raw=[];for(let z=z0;z<=z1;z+=.5)raw.push([W(z),z]);for(let z=z1;z>=z0;z-=.5)raw.push([E(z),z]);raw.push(raw[0]);
 let acc=0;LINE.push({x:raw[0][0],z:raw[0][1]});for(let i=1;i<raw.length;i++){const a=raw[i-1],b=raw[i];let L=Math.hypot(b[0]-a[0],b[1]-a[1]),t=0;while(acc+(L-t)>=3){t+=3-acc;acc=0;const f=t/L;LINE.push({x:lerp(a[0],b[0],f),z:lerp(a[1],b[1],f)})}acc+=L-t}
 const n=LINE.length;let s=0;LINE.forEach((p,i)=>{const a=LINE[(i-2+n)%n],b=LINE[(i+2)%n],L=Math.hypot(b.x-a.x,b.z-a.z);p.nx=-(b.z-a.z)/L;p.nz=(b.x-a.x)/L;p.s=s;const q=LINE[(i+1)%n];s+=Math.hypot(q.x-p.x,q.z-p.z);p.y=G(p.x,p.z)+.15});return LINE}
const gate=(x,z)=>x<-440&&P.GATES.some(g=>Math.abs(z-g[0])<g[1]);
/** middle line of the path that wanders through the waterfront parks */
export const strollX=(z,s)=>{const o=s<0?(P.westX(z)-427-9)/2:(P.eastX(z)+427+9)/2;return o+Math.sin(z*.031+s)*13+Math.sin(z*.011)*7};
const STREETS=P.S.map((s,j)=>[s.z,j]).filter(([z])=>Math.abs(z)<800);
/** false where a waterfront path, court or the festival ground is, so nothing gets planted there */
export const plantable=(x,z,r=1.8)=>{if(P.inFest(x,z,3))return false;const s=x<0?-1:1;if(Math.abs(z)<800){if(Math.abs(x-strollX(z,s))<1.7+r)return false;for(const [q] of STREETS)if(Math.abs(z-q)<2.2+r)return false}return !COURTS.some(c=>Math.abs(x-c.x)<c.w+r&&Math.abs(z-c.z)<c.l+r)};
export const COURTS=[{x:474,z:-300,w:9,l:16},{x:474,z:560,w:9,l:16},{x:-478,z:-420,w:9,l:16},{x:476,z:90,w:9,l:16}];
export function shore(){rim(LINE,gate);paths();courts()}
/** the same edge for the island across the bridge */
export function farShore(){const I=P.isle;rim(trace(I.west,I.east,I.Z0,I.Z1),(x,z)=>x<1010&&z>I.DOCK.z0&&z<I.DOCK.z1)}
function rim(LINE,gate){const n=LINE.length,cap=C('#a39c90'),wall=C('#8f887c'),rk=C('#6f685f'),steel=C('#39423f'),wood=C('#4a3a2a'),clay=C('#96604a'),stone=C('#a8a093'),R=RNG(808);
 for(let i=0;i<n;i++){const a=LINE[i],b=LINE[(i+1)%n],ch=chunk((a.x+b.x)/2,(a.z+b.z)/2),O=ch.o,D=ch.d,hi=y=>smooth(7,12,y),ka=hi(a.y),kb=hi(b.y);
  const at=(p,d,y)=>[p.x+p.nx*d,y,p.z+p.nz*d]; // d metres out from the edge
  // wall: cut granite, leaning back a little; on the bluffs it stands on bare rock
  const low=a.y<11||b.y<11,wa=lerp(-3,a.y-3.2,ka),wb=lerp(-3,b.y-3.2,kb);
  const face=(da,ya,db,yb,dc,yc,dd,yd,c,m)=>O.quad(at(a,da,ya),at(b,db,yb),at(b,dd,yd),at(a,dc,yc),c,m);
  face(.55,wa,.55,wb,.12,a.y+.02,.12,b.y+.02,wall,18);
  if(ka>.02||kb>.02){const N=6,off=(p,j,k)=>{const f=j/N,q=Math.sin(p.s*12.99+j*78.2)*43758.5,h=(q-Math.floor(q)-.35)*1.7+Math.sin(p.s*.11+j*.9)*.9;return .5+k*((1-f)*2.9+(j<N?Math.max(-.2,h):0))};for(let j=0;j<N;j++){const y0=lerp(-3,wa,j/N),y1=lerp(-3,wa,(j+1)/N),z0=lerp(-3,wb,j/N),z1=lerp(-3,wb,(j+1)/N);face(off(a,j,ka),y0,off(b,j,kb),z0,off(a,j+1,ka),y1,off(b,j+1,kb),z1,rk,8)}}
  // coping stone standing a hand above the pavement
  const g=gate((a.x+b.x)/2,(a.z+b.z)/2),h=g?.02:.32,h2=h;const c0=at(a,.24,a.y-.28),c1=at(b,.24,b.y-.28),t0=at(a,.24,a.y+h),t1=at(b,.24,b.y+h2),i0=at(a,-.55,a.y+h),i1=at(b,-.55,b.y+h2),f0=at(a,-.55,a.y-.1),f1=at(b,-.55,b.y-.1),u0=at(a,.1,a.y-.28),u1=at(b,.1,b.y-.28);
  O.quad(c0,c1,t1,t0,cap,0);O.quad(t0,t1,i1,i0,cap,0);O.quad(i0,i1,f1,f0,cap,0);O.quad(u0,u1,c1,c0,cap,0);
  // promenade: granite edging, a clay brick walk, granite again
  const l=.18+.05*Math.max(ka,kb),rib=(d0,d1,c,m)=>O.quad(at(a,-d0,G(...xz(a,-d0))+l),at(b,-d0,G(...xz(b,-d0))+l),at(b,-d1,G(...xz(b,-d1))+l),at(a,-d1,G(...xz(a,-d1))+l),c,m);
  rib(.55,1.5,stone,9);rib(1.5,4.4,clay,16);rib(4.4,7.2,clay,16);rib(7.2,7.9,stone,9);
  // railing: steel posts, three wires and a broad timber hand rail
  if(!g){const y=p=>p.y+.32,r=-.18;for(const w of[.28,.52,.76])D.beam(at(a,r,y(a)+w),at(b,r,y(b)+w),.022,steel,5);D.beam(at(a,r,y(a)+1),at(b,r,y(b)+1),.11,C('#7b5a3a'),6);const e=at(a,r,0);D.box(e[0]-.045,y(a),e[2]-.045,e[0]+.045,y(a)+.97,e[2]+.045,steel,5);const mid=[(a.x+b.x)/2-a.nx*.18,(a.z+b.z)/2-a.nz*.18],my=(y(a)+y(b))/2;D.box(mid[0]-.03,my,mid[1]-.03,mid[0]+.03,my+.95,mid[1]+.03,steel,5)}
  // timber fenders and rubbing strakes where boats could come alongside
  if(low){for(const [y,o] of[[.75,.62],[2.05,.44]])if(a.y<6)D.beam(at(a,o,y),at(b,o,y),.24,wood,6);if(a.y<7){const f=at(a,.72,0);D.cyl(f[0],-3,a.y-.25,f[2],.2,.18,8,wood,19,0)}
   if(i%40===7&&!g){const f=at(a,-.12,a.y+.85),B=D,N=10,tx=-a.nz,tz=a.nx;for(let k=0;k<N;k++){const p=q=>{const u=q/N*6.283;return[f[0]+tx*Math.cos(u)*.36,f[1]+Math.sin(u)*.36,f[2]+tz*Math.cos(u)*.36]};B.beam(p(k),p(k+1),.12,C(k%5<2?'#f2efe8':'#c23a1e'),5)}}}
  // boulders tipped along the foot of the bluffs
  if(a.y>5.5)for(let k=0;k<2;k++){const d=R.r(1.2,5.4)*(.5+.5*ka)+1,s=R.r(.8,2.1)*(.6+.4*ka),p=at(a,d,0);O.ball(p[0]+R.r(-1.4,1.4),-.4+R.r(-.3,.5)*s*.6,p[2]+R.r(-1.4,1.4),s*R.r(.9,1.4),s*R.r(.6,.9),s*R.r(.8,1.3),tint(rk,R.r(.75,1.15)),8,0,7,4)}}}
const xz=(p,d)=>[p.x+p.nx*d,p.z+p.nz*d];
function strip(pts,w,c,m,lift){for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nA=pts[Math.max(0,i-1)],nB=pts[Math.min(pts.length-1,i+2)];const N=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return[-(q[1]-p[1])/l*w/2,(q[0]-p[0])/l*w/2]},u=N(nA,b),v=N(a,nB),V=(p,o,s)=>{const x=p[0]+o[0]*s,z=p[1]+o[1]*s;return[x,G(x,z)+lift,z]};
  const q=[V(a,u,1),V(b,v,1),V(b,v,-1),V(a,u,-1)];chunk(a[0],a[1]).o.quad(...q,c,m)}}
function paths(){const st=C('#a79f92'),as=C('#7d776d');for(const [z] of STREETS)for(const s of[-1,1]){const x1=s<0?P.westX(z)+7.6:P.eastX(z)-7.6,x0=s*(427+9.4);if(P.inFest(x1+20*-s,z,-2)&&s<0)continue;const n=Math.ceil(Math.abs(x1-x0)/8),p=[];for(let i=0;i<=n;i++)p.push([lerp(x0,x1,i/n),z]);strip(p,4,st,9,.205)}
 for(const s of[-1,1]){let p=[];const go=()=>{if(p.length>1)strip(p,2.8,as,1,.19);p=[]};for(let z=-796;z<=796;z+=5){const x=strollX(z,s);if(P.inFest(x,z,1))go();else p.push([x,z])}go()}}
/** a basketball court with its fence, in a list like COURTS */export function courts(COURTS_=COURTS){const ln=C('#d9d6cc');for(const c of COURTS_){const y=G(c.x,c.z)+.23,O=chunk(c.x,c.z).o,D=chunk(c.x,c.z).d;const q=(x0,z0,x1,z1,col,m,l)=>O.quad([c.x+x0,G(c.x+x0,c.z+z1)+l,c.z+z1],[c.x+x1,G(c.x+x1,c.z+z1)+l,c.z+z1],[c.x+x1,G(c.x+x1,c.z+z0)+l,c.z+z0],[c.x+x0,G(c.x+x0,c.z+z0)+l,c.z+z0],col,m);
  q(-9,-16,9,16,C('#5b3a34'),0,.21);q(-7.5,-14,7.5,14,C('#2f4a5e'),0,.225);const L=(a,b,d,e)=>q(a,b,d,e,ln,0,.24);L(-7.5,-14,-7.42,14);L(7.42,-14,7.5,14);L(-7.5,-14,7.5,-13.92);L(-7.5,13.92,7.5,14);L(-7.5,-.04,7.5,.04);for(const s of[-1,1]){L(-2.45,s>0?8.2:-14,-2.37,s>0?14:-8.2);L(2.37,s>0?8.2:-14,2.45,s>0?14:-8.2);L(-2.45,s*8.2-.04,2.45,s*8.2+.04)}
  for(const s of[-1,1]){const z=c.z+s*15,Y=G(c.x,z)+.2;D.cyl(c.x,Y,Y+3.4,z,.09,.08,8,C('#2c3132'),5);D.beam([c.x,Y+3.3,z],[c.x,Y+3.3,z-s*1.2],.1,C('#2c3132'),5);D.box(c.x-.9,Y+2.9,z-s*1.2-.03,c.x+.9,Y+4,z-s*1.2+.03,C('#e6e6e0'),5,0,'');for(let k=0;k<10;k++){const a=k/10*6.283,b=(k+1)/10*6.283;D.beam([c.x+Math.cos(a)*.23,Y+3.05,z-s*1.47+Math.sin(a)*.23],[c.x+Math.cos(b)*.23,Y+3.05,z-s*1.47+Math.sin(b)*.23],.03,C('#d2521c'),5)}box(c.x-.12,Y-1,z-.12,c.x+.12,Y+4,z+.12)}
  // chain-link fence with openings on the long sides
  for(const s of[-1,1])for(let k=-4;k<4;k++){const za=c.z+k*4,zb=za+4,x=c.x+s*9,f=C('#4a5250'),Y=G(x,za)+.15;D.cyl(x,Y,Y+3,za,.04,.04,6,f,5);if(k===-1||k===0)continue;D.beam([x,Y+3,za],[x,Y+3,zb],.04,f,5);for(let i=0;i<8;i++){D.beam([x,Y+i*.375,za],[x,Y+Math.min(3,i*.375+3),za+Math.min(4,4*(3-Math.max(0,i*.375))/3)],.012,f,5);D.beam([x,Y+i*.375,zb],[x,Y+Math.min(3,i*.375+3),zb-Math.min(4,4*(3-Math.max(0,i*.375))/3)],.012,f,5)}box(x-.04,Y-1,za,x+.04,Y+3,zb)}}}
