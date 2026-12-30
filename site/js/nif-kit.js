// Building blocks for Niflheim: horns, tusks and ribs, skulls (sculpted, skull-data.js), pointed windows and walls with pointed openings, the bundled columns of the hall,
// fangs of slate that all lean one way, curtains of ice, icicles, clear crystals, and Hela's throne.
import * as T from 'three';
import {C,RNG,clamp,lerp,smooth} from './util.js';
import {HK,m as m0,c as c0,V3,PI} from './hel-kit.js';
import {un} from './powerhero.js';
export {V3,PI};
/** numbers of nif-mat.js */
export const m={...m0,hewn:2,block:3,knot:6,flag:14,fang:16,dark:21,bone:22,ice:23,crystal:24,leather:25};
export const c={...c0,bone:[1,0,0],black:[.01,.01,.012],oak:C('#5d4330'),green:C('#7dffb4')};
const W1=c.white,r0=RNG(909),v0=new V3();
/** outline of a pointed opening w wide and h high, from the left foot over the point to the right foot */
export const lancet=(w,h,n=5)=>{const hs=Math.max(0,h-.866*w),o=[[-w/2,0],[-w/2,hs]];for(let i=1;i<=n;i++){const a=PI-i/n*PI/3;o.push([w/2+Math.cos(a)*w,hs+Math.sin(a)*w])}for(let i=n-1;i>=0;i--){const a=PI-i/n*PI/3;o.push([-w/2-Math.cos(a)*w,hs+Math.sin(a)*w])}o.push([w/2,0]);return o};
let SK=null;
/** the skulls have to be unpacked once before any of them can be set */
export async function fetch(){if(SK)return;const D=(await import('./skull-data.js')).default,o={};for(const k in D){const d=D[k],[p,q,i,a,t]=await Promise.all([un(d.p,Int16Array),un(d.q,Int8Array),un(d.i,Uint16Array),un(d.a,Uint8Array),un(d.k,Uint8Array)]);o[k]={n:d.n,p:Float32Array.from(p,v=>v/16000),q,i,a,k:t}}SK=o}
export class NK extends HK{
 /** a bar of bone through points: R(t, angle) its radius, ao(t) how open it lies */
 bar(P,R,s=8,seg=P.length*4,ao=()=>1,mt=m.bone,e=0){const b=this.p.length/3;this.tube(P,R,s,mt===m.bone?c.bone:W1,mt,e,seg);if(mt===m.bone)for(let i=0;i<=seg;i++){const a=ao(i/seg);for(let j=0;j<=s;j++)this.c[(b+i*(s+1)+j)*3]=a}return this}
 /** a horn: thick at the first point, sharp at the last */
 horn(P,r,o={}){const k=r0()*6;return this.bar(P,(t,a)=>r*(Math.pow(Math.max(0,1-t),o.pow??.72)*(1+.05*Math.sin(a*5+t*4+k)+.03*Math.sin(a*9-t*7+k))+(o.root?o.root*Math.pow(Math.max(0,1-t*7),2):0))+.012,o.s||9,o.seg||P.length*4,t=>lerp(o.ao??.5,1,smooth(0,.2,t)),o.mt)}
 /** a claw that rises from (x,y,z), swings outwards along (dx,dz) and turns up: h high, out: how far */
 claw(x,y,z,dx,dz,h,out,r,o={}){const p=(f,g)=>[x+dx*f*out,y+g*h,z+dz*f*out];return this.horn([p(-.25,-.12),p(.45,.10),p(.95,.42),p(1.0,.75),p(o.tip??.62,1)],r,o)}
 /** a skull. w: width over the cheekbones; y: the edge of its front teeth. cut(x,y,z): what of it is left out, in its own measure */
 skull(name,x,y,z,w,ry=0,o={}){const d=SK[name];return this.sub(x,y,z,ry,b=>{const id=new Int32Array(d.n).fill(-1),V=i=>{if(id[i]<0)id[i]=b.v(d.p[i*3],d.p[i*3+1],d.p[i*3+2],d.q[i*3]/127,d.q[i*3+1]/127,d.q[i*3+2]/127,[d.a[i]/255,0,0],m.bone,d.k[i]);return id[i]},C_=o.cut&&(i=>o.cut(d.p[i*3],d.p[i*3+1],d.p[i*3+2]));for(let t=0;t<d.i.length;t+=3){const a=d.i[t],e=d.i[t+1],f=d.i[t+2];if(C_&&C_(a)&&C_(e)&&C_(f))continue;const A=V(a),B=V(e),D=V(f);b.i.push(A,B,D)}},w,o.rx||0,o.rz||0)}
 /** flat filling of a pointed opening, facing +z */
 pointed(x,y,z,w,h,col,k,e=0){const P=lancet(w,h,4),q=P.map(p=>[x+p[0],y+p[1],z]),ce=[x,y+h*.4,z];for(let i=0;i<q.length;i++)this.tri(q[(i+1)%q.length],q[i],ce,col,k,e);return this}
 /** a moulding along a pointed opening: t thick; k: what it is of. spire: a tip on top */
 hood(x,y,z,w,h,t=.3,k=m.hewn,o={}){const P=lancet(w+t,h+t*.7,o.n||4),q=P.map(p=>[x+p[0],y+p[1],z]);if(k===m.bone){const mid=q.length>>1;this.bar(q.slice(0,mid+1),t*.55,6,mid*2,()=>.9);this.bar(q.slice(mid),t*.55,6,mid*2,()=>.9);if(o.spire)this.horn([[x,y+h+t*.2,z],[x+.02,y+h+t+o.spire*.5,z+.05],[x,y+h+t+o.spire,z]],t*.8,{s:6,seg:4})}else for(let i=0;i<q.length-1;i++)this.beam(q[i],q[i+1],t,W1,k);return this}
 /** a pointed window with light behind it */
 win(x,y,z,w,h,e=1,t=.3){this.pointed(x,y,z+.03,w,h,e>0?c.green:c.black,e>0?m.glow:m.dark,e);this.hood(x,y,z+t*.3,w,h,t);if(e>0){this.box(x-.06*w,y,z,x+.06*w,y+h*.93,z+.09,W1,m.hewn,0,'bt');for(const f of[.33,.62])this.box(x-w/2,y+h*f-.05*w,z,x+w/2,y+h*f+.05*w,z+.09,W1,m.hewn,0,'')}this.box(x-w/2-t,y-t,z,x+w/2+t,y,z+t*1.3,W1,m.hewn,0,'');return this}
 /** a wall W wide, H high and D thick with pointed openings {x, w, h, y}; it faces +z and its front lies at z0+D */
 gothic(W,H,D,holes,k=m.block,y0=0,z0=0,x0=0){const s=new T.Shape(),X=x0-W/2;s.moveTo(X,y0);for(const h of holes.filter(h=>!h.y).sort((a,b)=>a.x-b.x))for(const p of lancet(h.w,h.h,5))s.lineTo(h.x+p[0],y0+p[1]);s.lineTo(X+W,y0);s.lineTo(X+W,y0+H);s.lineTo(X,y0+H);s.closePath();for(const h of holes)if(h.y)s.holes.push(new T.Path(lancet(h.w,h.h,5).map(p=>new T.Vector2(h.x+p[0],y0+h.y+p[1]))));this.add(new T.ExtrudeGeometry(s,{depth:D,bevelEnabled:false}),new T.Matrix4().makeTranslation(0,0,z0),W1,k);return this}
 icicle(x,y,z,l,r=l*.09){const n=5,o=r0()*6,P=(a,q,h)=>[x+Math.cos(a)*q,y-h,z+Math.sin(a)*q];for(let i=0;i<n;i++){const a=o+i/n*2*PI,b=o+(i+1)/n*2*PI;this.quad(P(a,r*.55,l*.45),P(b,r*.55,l*.45),P(b,r,0),P(a,r,0),W1,m.ice,.7);this.tri(P(b,r*.55,l*.45),P(a,r*.55,l*.45),[x,y-l,z],W1,m.ice,.7)}return this}
 /** a row of icicles from a to b */
 drips(a,b,n,l){for(let i=0;i<n;i++){const t=(i+r0())/n,q=l*(.25+.75*r0()*r0());this.icicle(lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t),q,.05+q*.055)}return this}
 /** a column of the hall: roots that spread, a bundle of shafts between two rings, boughs that bear the roof. B: where the boughs go, [[points relative to the top ring], radius] */
 column(x,y,z,h1,h2,B,k=1){const n=7,o=r0()*6;for(let i=0;i<n;i++){const a=o+i/n*2*PI+.12*Math.sin(i*5),cx=Math.cos(a),cz=Math.sin(a),l=(2.35+.55*Math.sin(i*3.7+o))*k,p=(q,h,da=0)=>[x+Math.cos(a+da)*q,y+h,z+Math.sin(a+da)*q];this.bar([p(l,-.12,.10),p(l*.72,.16,.06),p(1.18*k,h1*.40),p(.80*k,h1*.86),p(.72*k,h1+.2)],(t,g)=>(.20+.24*Math.min(1,t*2.2))*k*(1+.10*Math.sin(g*3+i)),7,9,t=>.55+.4*Math.sin(t*PI));
   this.bar([p(.62*k,h1-.1),p(.57*k,(h1+h2)/2,.05),p(.66*k,h2+.2,.1)],(t,g)=>k*(.335-.05*Math.sin(t*PI))*(1+.08*Math.sin(g*2+i*2)),7,5,t=>.86)}
  for(const [h,q] of[[h1,1.0],[h2,1.02]]){const b=this.p.length/3,pr=[[.72,-.62],[.98,-.36],[1.16,-.20],[1.22,.02],[1.14,.22],[.95,.34],[.80,.62]],s=22;for(let j=0;j<pr.length;j++)for(let i=0;i<=s;i++){const a=i/s*2*PI,r=pr[j][0]*q*k*(1+.05*Math.sin(a*n+o)+.03*Math.sin(a*3+h));v0.set(Math.cos(a),(pr[Math.max(0,j-1)][0]-pr[Math.min(pr.length-1,j+1)][0])*1.6,Math.sin(a)).normalize();this.v(x+Math.cos(a)*r,y+h+pr[j][1]*k,z+Math.sin(a)*r,v0.x,v0.y,v0.z,[j===0||j===6?.5:1,0,0],m.bone,0)}for(let j=0;j<pr.length-1;j++)for(let i=0;i<s;i++){const q2=b+j*(s+1)+i;this.i.push(q2,q2+s+1,q2+s+2,q2,q2+s+2,q2+1)}}
  for(const [P,r,e] of B)this.bar(P.map(p=>[x+p[0],y+h2+p[1],z+p[2]]),(t,g)=>k*lerp(r,e??r*.62,t)*(1+.09*Math.sin(g*3+t*5+o)+.4*Math.pow(1-Math.min(1,t*5),2)),8,P.length*4,t=>.95);return this}
}
export const kit=f=>{const b=new NK();f(b);return b.geo()};
/** lets a cut shape look worn: normals half way between flat and round */
function soften(b,k=.6){const N=new Map(),key=i=>b.p.slice(i*3,i*3+3).map(v=>v.toFixed(3)).join();const K=[];for(let i=0;i<b.p.length/3;i++){const q=K[i]=key(i),a=N.get(q)||[0,0,0];for(let j=0;j<3;j++)a[j]+=b.n[i*3+j];N.set(q,a)}for(let i=0;i<b.p.length/3;i++){const a=N.get(K[i]),l=Math.hypot(...a)||1;v0.set(...a.map((v,q)=>v/l*k+b.n[i*3+q]*(1-k))).normalize();b.n[i*3]=v0.x;b.n[i*3+1]=v0.y;b.n[i*3+2]=v0.z}return b}
/** a blade of slate: back edge slants, front edge hollow, its point over the foot of the front edge. 1 high, leans to +x */
function blade(b,R,x0,z0,h,ry,wd=1){const n=13,sd=R()*9,co=Math.cos(ry),si=Math.sin(ry),L=[];let st=0;for(let j=0;j<=n;j++){const t=j/n,q=Math.pow(t,1.28),xl=-.37+.64*q-.03*Math.sin(t*PI),xr=.33-.17*Math.sin(Math.pow(t,.8)*PI)-.06*t,zt=.185*wd*Math.pow(1-t,.72);st=j&&j<n&&R()<.4?R.r(.80,.92):1;const o=[];for(const [u,w] of[[0,0],[.13,.52],[.30,.86],[.52,1],[.78,.72],[1,.08],[.84,-.66],[.60,-1],[.34,-.90],[.14,-.54]]){const u2=lerp(.5,u,st),x=lerp(xl,xr,u2)+(j<n?.022*Math.sin(j*2.3+u*9+sd):0),z=w*zt*st*(1+(j<n?.20*Math.sin(j*1.7+u*13+w*3+sd):0)),X=x*h,Z=z*h;o.push([x0+X*co+Z*si,(t*1.08-.08)*h+(j&&j<n?.02*h*Math.sin(u*7+j*3+sd):0),z0-X*si+Z*co])}L.push(o)}
 for(let j=0;j<n;j++)for(let i=0;i<10;i++){const k=(i+1)%10;b.quad(L[j][i],L[j][k],L[j+1][k],L[j+1][i],W1,m.fang)}}
/** a fang of rock, 1 high, with smaller ones that split off at its foot */
export function fangGeo(seed,n=5){const R=RNG(seed),b=new NK();blade(b,R,0,0,1,0);for(let i=1;i<n;i++){const h=[0,.58,.34,.42,.26,.2][i]*R.r(.8,1.15),s=i%2?1:-1;blade(b,R,(i===1?.20:i===2?-.30:R.r(-.3,.42)),s*R.r(.07,.17),h,R.r(-.35,.35),1.1)}return soften(b,.60).geo()}
/** a curtain of ice as it hangs on a cliff: its lip at y 0, 1 deep, 1 wide, in front +z */
export function iceGeo(seed){const R=RNG(seed),b=new NK();for(let i=0;i<7;i++){const x=(i-3)/6*.92+R.r(-.04,.04),r=R.r(.08,.15),z=-.10+R.r(-.03,.06),n=6,o=R()*6,H=[-R()*.03,-.18,-.55,-1.08],K=[.8,1.12,.92,1.25],L=H.map((h,j)=>Array.from({length:n},(_,k)=>{const a=o+k/n*2*PI,q=r*K[j]*(1+.18*Math.sin(k*2.1+j*1.7+i));return[x+Math.cos(a)*q,h,z+Math.sin(a)*q*.9]}));for(let j=0;j<3;j++)for(let k=0;k<n;k++){const e=(k+1)%n;b.quad(L[j+1][e],L[j+1][k],L[j][k],L[j][e],W1,m.ice,1)}for(let k=1;k<n-1;k++)b.tri(L[0][0],L[0][k+1],L[0][k],W1,m.ice,1)}
 soften(b,.55);for(let i=0;i<9;i++){const l=R.r(.12,.5);b.icicle(R.r(-.48,.48),.0,R.r(.02,.10),l,.016+l*.04)}return b.geo()}
/** clear crystals that grow from one root, 1 high */
export function crystalGeo(seed){const R=RNG(seed),b=new NK();for(let i=0;i<8;i++){const a=i*2.4+R(),l=i?R.r(.35,.85):1,q=i?R.r(.05,.16):0,t=i?R.r(.25,.75):.06,r=(.055+.055*l)*R.r(.8,1.2);b.sub(Math.cos(a)*q,-.06,Math.sin(a)*q,0,g=>{const n=6,P=(k,s,h)=>[Math.cos(k/n*2*PI)*r*s,h,Math.sin(k/n*2*PI)*r*s];for(let k=0;k<n;k++){g.quad(P(k+1,.82,0),P(k,.82,0),P(k,1,l*.78),P(k+1,1,l*.78),W1,m.crystal,.5+.5*R());g.tri(P(k+1,1,l*.78),P(k,1,l*.78),[r*.3,l,0],W1,m.crystal,1)}},1,Math.sin(a)*t,-Math.cos(a)*t)}return b.geo()}
/** the same shape made of something else */
export const of=(g,k)=>{const a=g.attributes.aM.array;for(let i=0;i<a.length;i+=2)a[i]=k;return g};
/** Hela's throne in the measure of her figure (helahero.js throne()): floor at y 0, it looks along -z */
export const throneGeo=(inn=true)=>kit(b=>{if(inn)b.room();const st=(x0,y0,z0,x1,y1,z1,s='b')=>b.box(x0,y0,z0,x1,y1,z1,W1,m.hewn,1,s);
 for(const s of[-1,1]){/* the arms: a pillar in front with a foot and a carved panel, a skull on each */st(s*.40,0,-.44,s*.64,.07,.32,'');st(s*.415,.07,-.425,s*.625,.13,.30,'');st(s*.43,.13,-.40,s*.61,.61,.28,'');st(s*.43,.60,-.25,s*.61,.74,.28,'');b.carved([s*.52,.17,-.402],[s*.52,.66,-.402],[.068,0,0],[0,0,-.014],1);for(const [z0,z1] of[[-.36,.02]])b.carved([s*.612,.40,z0],[s*.612,.40,z1],[0,.13,0],[s*.012,0,0],1);b.box(s*.43,.74,-.25,s*.61,.80,.28,W1,m.leather);b.skull('lesser',s*.52,.625,-.35,.235,PI,{rx:-.06});
  /* the posts of the back */st(s*.52,0,.12,s*.66,1.18,.30,'');st(s*.505,1.16,.105,s*.675,1.21,.315,'');b.carved([s*.59,.80,.118],[s*.59,1.14,.118],[.045,0,0],[0,0,-.012],1);b.skull('lesser',s*.59,1.235,.16,.185,PI)}
 st(-.43,.0,-.34,.43,.30,.28);b.carved([-.40,.20,-.342],[.40,.20,-.342],[0,.065,0],[0,0,-.014],1);
 /* cushion */b.box(-.40,.30,-.33,.40,.365,.16,W1,m.leather,0,'b');for(const s of[-1,1])b.ball(s*.20,.365,-.10,.205,.055,.235,W1,m.leather,0,14,6);b.bar([[-.40,.335,-.33],[0,.33,-.345],[.40,.335,-.33]],.032,6,6,()=>1,m.leather);
 /* the back: buttoned leather in a carved arch */const N=18,A=q=>{const a=q*PI;return[-Math.cos(a),Math.sin(a)]},y0=.36,yh=1.18,rx=.45,ry=.47;for(let i=0;i<N;i++){const a=A(i/N),d=A((i+1)/N),P=(p,k)=>[p[0]*rx*k,yh+p[1]*ry*k];const g=(p,z)=>{const u=p[0],v=p[1];const i=b.v(u,v,z,0,0,-1,[u+1,v,0],m.leather,1);return i},Z=(k)=>.20-.05*(1-k*k);for(let j=0;j<5;j++){const k0=j/5,k1=(j+1)/5,q=[g(P(a,k0),Z(k0)),g(P(d,k0),Z(k0)),g(P(d,k1),Z(k1)),g(P(a,k1),Z(k1))];b.i.push(q[0],q[2],q[1],q[0],q[3],q[2])}
  const o=(p,k)=>[p[0]*rx*k,yh+p[1]*ry*k];/* the arch round it */const w0=.99,w1=1.24,z0=.12,z1=.30,p0=o(a,w0),p1=o(d,w0),p2=o(d,w1),p3=o(a,w1),V=(p,z)=>[p[0],p[1],z];const f=b.p.length/3,L=1/.12*.5,al=k=>k*PI*rx*1.1*L;for(const [p,u,v] of[[p0,al(i/N),-1],[p1,al((i+1)/N),-1],[p2,al((i+1)/N),1],[p3,al(i/N),1]])b.v(p[0],p[1],z0,0,0,-1,[u,v,1],m.knot,1);b.i.push(f,f+2,f+1,f,f+3,f+2);b.quad(V(p1,z0),V(p0,z0),V(p0,z1),V(p1,z1),W1,m.hewn,1);b.quad(V(p3,z0),V(p2,z0),V(p2,z1),V(p3,z1),W1,m.hewn,1);b.quad(V(p3,z1),V(p2,z1),[p2[0],Math.min(p2[1],yh),z1],[p3[0],Math.min(p3[1],yh),z1],W1,m.hewn,1)}
 {const g=(u,v,z)=>b.v(u,v,z,0,0,-1,[u+1,v,0],m.leather,1);for(let i=0;i<8;i++){const u0=lerp(-rx,rx,i/8),u1=lerp(-rx,rx,(i+1)/8),Z=u=>.20-.05*(1-(u/rx)**2);const q=[g(u0,y0,Z(u0)),g(u0,yh,Z(u0)),g(u1,yh,Z(u1)),g(u1,y0,Z(u1))];b.i.push(...[q[0],q[1],q[2],q[0],q[2],q[3]])}}st(-.56,0,.22,.56,yh+.02,.30);for(const s of[-1,1])st(s*.445,.36,.12,s*.53,yh,.24);
 {/* the plain back */const f=[];for(let i=0;i<=N;i++){const a=A(i/N);f.push([a[0]*rx*1.24,yh+a[1]*ry*1.24,.30])}for(let i=0;i<N;i++)b.tri(f[i],f[i+1],[0,yh,.30],W1,m.hewn,1),b.tri(f[i+1],f[i],[0,yh,.299],W1,m.hewn,1)}
 b.skull('beast',0,1.66,.10,.27,PI);for(const s of[-1,1]){b.horn([[s*.07,1.80,.17],[s*.17,1.79,.15],[s*.245,1.85,.13],[s*.24,1.95,.12],[s*.205,2.0,.12]],.038,{s:8,seg:12});b.horn([[s*.33,1.62,.21],[s*.42,1.64,.20],[s*.47,1.71,.19],[s*.45,1.80,.19]],.030,{s:7,seg:9})}});
