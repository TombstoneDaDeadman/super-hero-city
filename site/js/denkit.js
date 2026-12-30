// What Blackline's place is made of: a builder for detailed furniture (bevelled boxes, tubes, turned parts), light that is worked out once
// for every corner (lamps, windows, shadows, soft contact shade), and the material that draws it. Rooms made with it are lit by their own
// lamps only, so they cost nothing in the city and look the same on every machine.
import * as T from 'three';
import {COMMON,U} from './shaders.js';
import {C,clamp,lerp,RNG} from './util.js';
const V=new T.Vector3(),W=new T.Vector3(),I4=new T.Matrix4();
/** the materials: number for the shader */
export const MT={paint:0,floor:1,brick:2,steel:3,rubber:4,worn:5,glow:6,wood:7,cloth:8,plate:9,leather:10,pic:11,feed:12,led:13,peg:14,chrome:15,plaster:16,mat:17,cloudy:18};
export class Den{
 constructor(seed=7){this.p=[];this.n=[];this.c=[];this.m=[];this.u=[];this.i=[];this.gp=[];this.gi=[];this.occ=[];this.col=[];this.lights=[];this.wins=[];this.panels=[];this.M=new T.Matrix4();this.N=new T.Matrix3();this.r=RNG(seed);this.sub=1.2;this.shade=true}
 /** run fn with the origin moved to x,y,z and turned: yaw about the upright axis, then pitch, then roll */
 at(x,y,z,yaw,fn,pitch=0,roll=0){const was=this.M.clone();this.M.multiply(I4.clone().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')).setPosition(x,y,z));this.N.setFromMatrix4(this.M);fn(this);this.M.copy(was);this.N.setFromMatrix4(this.M);return this}
 w(x,y,z){V.set(x,y,z).applyMatrix4(this.M);return[V.x,V.y,V.z]}
 v(q,n,c,m,e,u,v){this.p.push(q[0],q[1],q[2]);this.n.push(n[0],n[1],n[2]);this.c.push(c[0],c[1],c[2]);this.m.push(m,e);this.u.push(u,v);return this.p.length/3-1}
 dir(x,y,z){W.set(x,y,z).applyMatrix3(this.N).normalize();return[W.x,W.y,W.z]}
 /** four corners, counter-clockwise seen from the front; big ones are cut into pieces so that light can fall on them. uv: [u0,v0,u1,v1] of a picture */
 quad(a,b,c,d,col,m=0,e=0,uv=null,sub=this.sub){col=typeof col==='string'?C(col):col;const L=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]),nu=Math.max(1,Math.ceil(Math.max(L(a,b),L(d,c))/sub-.01)),nv=Math.max(1,Math.ceil(Math.max(L(a,d),L(b,c))/sub-.01));
  let x=(b[1]-a[1])*(d[2]-a[2])-(b[2]-a[2])*(d[1]-a[1]),y=(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]),z=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]);if(x*x+y*y+z*z<1e-12){x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]);y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])}
  const n=this.dir(x,y,z),k=this.p.length/3;uv=uv||[0,0,1,1];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const s=i/nu,t=j/nv,q=[0,1,2].map(h=>lerp(lerp(a[h],b[h],s),lerp(d[h],c[h],s),t));this.v(this.w(...q),n,col,m,e,lerp(uv[0],uv[2],s),lerp(uv[1],uv[3],t))}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=k+j*(nu+1)+i;this.i.push(q,q+1,q+nu+2,q,q+nu+2,q+nu+1)}}
 /** something that keeps light away: the box round it, in the world */
 dark(x0,y0,z0,x1,y1,z1){if(!this.shade)return;const o=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const x of[x0,x1])for(const y of[y0,y1])for(const z of[z0,z1]){const q=this.w(x,y,z);for(let h=0;h<3;h++){o[h]=Math.min(o[h],q[h]);o[h+3]=Math.max(o[h+3],q[h])}}this.occ.push(o)}
 /** something one bumps into */
 sol(x0,y0,z0,x1,y1,z1){const o=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const x of[x0,x1])for(const y of[y0,y1])for(const z of[z0,z1]){const q=this.w(x,y,z);for(let h=0;h<3;h++){o[h]=Math.min(o[h],q[h]);o[h+3]=Math.max(o[h+3],q[h])}}this.col.push({x0:o[0],y0:o[1],z0:o[2],x1:o[3],y1:o[4],z1:o[5]})}
 /** a plain box; skip: sides to leave out (b bottom, t top, n -z, s +z, w -x, e +x) */
 box(x0,y0,z0,x1,y1,z1,c,m=0,e=0,skip=''){if(x0>x1)[x0,x1]=[x1,x0];if(y0>y1)[y0,y1]=[y1,y0];if(z0>z1)[z0,z1]=[z1,z0];const Q=(a,b,q,d)=>this.quad(a,b,q,d,c,m,e);
  if(!skip.includes('t'))Q([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]);if(!skip.includes('b'))Q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);if(!skip.includes('s'))Q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);if(!skip.includes('n'))Q([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);if(!skip.includes('e'))Q([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);if(!skip.includes('w'))Q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);
  if((x1-x0)*(y1-y0)>.03||(x1-x0)*(z1-z0)>.03||(z1-z0)*(y1-y0)>.03)if(m!==6)this.dark(x0,y0,z0,x1,y1,z1)}
 /** a box with broken edges, which catch the light the way made things do */
 bev(x0,y0,z0,x1,y1,z1,c,m=0,b=.012,e=0){if(x0>x1)[x0,x1]=[x1,x0];if(y0>y1)[y0,y1]=[y1,y0];if(z0>z1)[z0,z1]=[z1,z0];b=Math.min(b,(x1-x0)*.45,(y1-y0)*.45,(z1-z0)*.45);const X=[x0,x1],Y=[y0,y1],Z=[z0,z1],q=(i,j,k,ax)=>[X[i]+(ax===0?0:i?-b:b),Y[j]+(ax===1?0:j?-b:b),Z[k]+(ax===2?0:k?-b:b)];
  const Q=(a,d,f,g)=>this.quad(a,d,f,g,c,m,e);
  for(const s of[0,1]){const f=(a,d,h,g)=>s?Q(a,d,h,g):Q(g,h,d,a);f(q(s,0,1,0),q(s,0,0,0),q(s,1,0,0),q(s,1,1,0));f(q(0,s,1,1),q(1,s,1,1),q(1,s,0,1),q(0,s,0,1));f(q(0,0,s,2),q(1,0,s,2),q(1,1,s,2),q(0,1,s,2))}
  for(const a of[0,1])for(const d of[0,1]){const o=a^d,f=(p,r,s,t)=>o?Q(t,s,r,p):Q(p,r,s,t);/* upright edges */f(q(a,0,d,0),q(a,1,d,0),q(a,1,d,2),q(a,0,d,2));/* along z */f(q(a,d,0,1),q(a,d,1,1),q(a,d,1,0),q(a,d,0,0));/* along x */f(q(0,a,d,2),q(1,a,d,2),q(1,a,d,1),q(0,a,d,1))}
  for(const i of[0,1])for(const j of[0,1])for(const k of[0,1]){const a=q(i,j,k,0),d=q(i,j,k,1),f=q(i,j,k,2);(i^j^k)?Q(a,d,f,f):Q(f,d,a,a)}
  if((x1-x0)*(y1-y0)>.03||(x1-x0)*(z1-z0)>.03||(z1-z0)*(y1-y0)>.03)this.dark(x0,y0,z0,x1,y1,z1)}
 /** turned round the line from a to b: r0 at a, r1 at b */
 rod(a,b,r0,r1=r0,s=10,c='#888',m=3,e=0,caps=true){c=typeof c==='string'?C(c):c;const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d);if(L<1e-5)return;const D=d.map(v=>v/L),h=Math.abs(D[1])>.9?[1,0,0]:[0,1,0];let u=[D[1]*h[2]-D[2]*h[1],D[2]*h[0]-D[0]*h[2],D[0]*h[1]-D[1]*h[0]];const l=Math.hypot(...u);u=u.map(v=>v/l);const w=[D[1]*u[2]-D[2]*u[1],D[2]*u[0]-D[0]*u[2],D[0]*u[1]-D[1]*u[0]],k=(r0-r1)/L,cuts=Math.max(1,Math.ceil(L/1.2)),b0=this.p.length/3;
  for(let j=0;j<=cuts;j++)for(let i=0;i<=s;i++){const an=i/s*Math.PI*2,x=Math.cos(an),y=Math.sin(an),t=j/cuts,r=lerp(r0,r1,t),n=[0,1,2].map(q=>u[q]*x+w[q]*y);this.v(this.w(...[0,1,2].map(q=>a[q]+d[q]*t+n[q]*r)),this.dir(...n.map((v,q)=>v+D[q]*k)),c,m,e,i/s,t)}
  for(let j=0;j<cuts;j++)for(let i=0;i<s;i++){const q=b0+j*(s+1)+i;this.i.push(q,q+1,q+s+2,q,q+s+2,q+s+1)}
  if(caps)for(const [q,r,g] of[[a,r0,-1],[b,r1,1]])if(r>.002){const t=this.v(this.w(...q),this.dir(...D.map(v=>v*g)),c,m,e,.5,.5);for(let i=0;i<=s;i++){const an=i/s*Math.PI*2;this.v(this.w(...[0,1,2].map(h=>q[h]+(u[h]*Math.cos(an)+w[h]*Math.sin(an))*r)),this.dir(...D.map(v=>v*g)),c,m,e,.5+.5*Math.cos(an),.5+.5*Math.sin(an))}for(let i=0;i<s;i++)g>0?this.i.push(t,t+1+i,t+2+i):this.i.push(t,t+2+i,t+1+i)}
  if(Math.max(r0,r1)*L>.03&&m!==6)this.dark(Math.min(a[0],b[0])-r0*Math.abs(u[0]+w[0])*.7,Math.min(a[1],b[1])-r0*Math.abs(u[1]+w[1])*.7,Math.min(a[2],b[2])-r0*Math.abs(u[2]+w[2])*.7,Math.max(a[0],b[0])+r0*Math.abs(u[0]+w[0])*.7,Math.max(a[1],b[1])+r0*Math.abs(u[1]+w[1])*.7,Math.max(a[2],b[2])+r0*Math.abs(u[2]+w[2])*.7)}
 cyl(x,y0,y1,z,r0,r1=r0,s=16,c='#888',m=3,e=0,caps=true){this.rod([x,y0,z],[x,y1,z],r0,r1,s,c,m,e,caps)}
 /** a shape turned on a lathe: [[radius,height],...] from the bottom up */
 lathe(x,z,P,s=16,c='#888',m=3,e=0){c=typeof c==='string'?C(c):c;for(let j=0;j<P.length-1;j++){const [r0,y0]=P[j],[r1,y1]=P[j+1],l=Math.hypot(r1-r0,y1-y0)||1,ny=(r0-r1)/l,nr=(y1-y0)/l,b=this.p.length/3;for(let i=0;i<=s;i++){const a=-i/s*Math.PI*2,q=Math.cos(a),t=Math.sin(a),n=this.dir(q*nr,ny,t*nr);this.v(this.w(x+q*r0,y0,z+t*r0),n,c,m,e,i/s,0);this.v(this.w(x+q*r1,y1,z+t*r1),n,c,m,e,i/s,1)}for(let i=0;i<s;i++){const k=b+i*2;this.i.push(k,k+2,k+3,k,k+3,k+1)}}}
 ball(x,y,z,rx,ry=rx,rz=rx,c='#888',m=0,e=0,s=12,h=8){c=typeof c==='string'?C(c):c;const b=this.p.length/3;for(let j=0;j<=h;j++){const p=j/h*Math.PI,q=Math.cos(p),r=Math.sin(p);for(let i=0;i<=s;i++){const a=-i/s*Math.PI*2,X=Math.cos(a)*r,Z=Math.sin(a)*r;this.v(this.w(x+X*rx,y+q*ry,z+Z*rz),this.dir(X/rx,q/ry,Z/rz),c,m,e,i/s,j/h)}}for(let j=0;j<h;j++)for(let i=0;i<s;i++){const q=b+j*(s+1)+i;this.i.push(q,q+s+1,q+s+2,q,q+s+2,q+1)}}
 /** a ring: middle, radius, thickness; it lies flat, or stands when up is given ('x' or 'z': the axle) */
 ring(x,y,z,R,r,c='#888',m=3,e=0,s=28,t=8,up='y'){c=typeof c==='string'?C(c):c;const b=this.p.length/3;for(let i=0;i<=s;i++){const a=i/s*Math.PI*2,A=Math.cos(a),B=Math.sin(a);for(let j=0;j<=t;j++){const q=j/t*Math.PI*2,n=Math.cos(q),o=Math.sin(q),f=up==='y'?(p,h)=>[p*A,h,p*B]:up==='x'?(p,h)=>[h,p*A,p*B]:(p,h)=>[p*B,p*A,h],k=f(R+n*r,o*r);this.v(this.w(x+k[0],y+k[1],z+k[2]),this.dir(...f(n,o)),c,m,e,i/s,j/t)}}for(let i=0;i<s;i++)for(let j=0;j<t;j++){const q=b+i*(t+1)+j;this.i.push(q,q+1,q+t+2,q,q+t+2,q+t+1)}}
 /** a cable or pipe through points, rounded at the bends */
 tube(P,r,c='#151517',m=4,s=6,n=5){const K=new T.CatmullRomCurve3(P.map(p=>new T.Vector3(...p)),false,'centripetal'),N=(P.length-1)*n,o=this.shade;this.shade=false;let a=K.getPoint(0);for(let i=1;i<=N;i++){const b=K.getPoint(i/N);this.rod([a.x,a.y,a.z],[b.x,b.y,b.z],r,r,s,c,m,0,false);a=b}this.shade=o}
 /** a pane of glass */
 pane(a,b,c,d){const k=this.gp.length/3;for(const q of[a,b,c,d])this.gp.push(...this.w(...q));this.gi.push(k,k+1,k+2,k,k+2,k+3)}
 /** a lamp for the light that is worked out once: place, colour times strength; o.d where it points, o.a and o.b cosines of the edge of its cone, o.r how big it is */
 lamp(x,y,z,c,k=1,o={}){const q=C(c).map(v=>v*k),d=o.d?this.dir(...o.d):null;this.lights.push({p:this.w(x,y,z),c:q,d,a:o.a??.9,b:o.b??.5,r:o.r??.08});return this}
 /** a bright flat thing that shows in shiny surfaces: middle, half its width and height as vectors, colour, and its number on the camera sheet (or -1) */
 panel(p,u,v,c,k=1,feed=-1){const f=q=>{W.set(...q).applyMatrix3(this.N);return[W.x,W.y,W.z]};this.panels.push({p:this.w(...p),u:f(u),v:f(v),c:C(c).map(q=>q*k),f:feed})}
}
// ---- light, worked out once ----
/** Light at every corner of a room, in small portions (a generator, for slices() in realm.js). Lamps throw shadows; what lies deep in a corner gets less */
export function* bake(k,o={}){
 const n=k.p.length/3,L=new Float32Array(n*3),S=new Float32Array(n),occ=k.occ,cell=1,B=[1e9,1e9,-1e9,-1e9];for(const q of occ){B[0]=Math.min(B[0],q[0]);B[1]=Math.min(B[1],q[2]);B[2]=Math.max(B[2],q[3]);B[3]=Math.max(B[3],q[5])}
 const nx=Math.max(1,Math.ceil((B[2]-B[0])/cell)),nz=Math.max(1,Math.ceil((B[3]-B[1])/cell)),grid=Array.from({length:nx*nz},()=>[]),cx=x=>clamp(Math.floor((x-B[0])/cell),0,nx-1),cz=z=>clamp(Math.floor((z-B[1])/cell),0,nz-1);
 occ.forEach((q,i)=>{for(let a=cx(q[0]);a<=cx(q[3]);a++)for(let b=cz(q[2]);b<=cz(q[5]);b++)grid[b*nx+a].push(i)});
 const seen=new Uint32Array(occ.length);let stamp=0;
 /** is the way from p along d free for len metres? Boxes the way starts in do not count */
 const free=(px,py,pz,dx,dy,dz,len)=>{stamp++;const ix=1/(dx||1e-9),iy=1/(dy||1e-9),iz=1/(dz||1e-9);let a=cx(px),b=cz(pz);const ea=cx(px+dx*len),eb=cz(pz+dz*len),sa=dx>0?1:-1,sb=dz>0?1:-1;let ta=((a+(dx>0?1:0))*cell+B[0]-px)*ix,tb=((b+(dz>0?1:0))*cell+B[1]-pz)*iz;const da=Math.abs(cell*ix),db=Math.abs(cell*iz);
  for(let g=0;g<80;g++){for(const i of grid[b*nx+a]){if(seen[i]===stamp)continue;seen[i]=stamp;const q=occ[i];let t0=(q[0]-px)*ix,t1=(q[3]-px)*ix;if(t0>t1){const s=t0;t0=t1;t1=s}let u0=(q[1]-py)*iy,u1=(q[4]-py)*iy;if(u0>u1){const s=u0;u0=u1;u1=s}if(u0>t0)t0=u0;if(u1<t1)t1=u1;if(t0>t1)continue;u0=(q[2]-pz)*iz;u1=(q[5]-pz)*iz;if(u0>u1){const s=u0;u0=u1;u1=s}if(u0>t0)t0=u0;if(u1<t1)t1=u1;if(t0<=t1&&t0>.004&&t0<len)return false}
   if(a===ea&&b===eb)return true;if(ta<tb){a+=sa;ta+=da;if(a<0||a>=nx)return true}else{b+=sb;tb+=db;if(b<0||b>=nz)return true}}return true};
 const H=[];for(let i=0;i<12;i++){const t=(i+.5)/12,r=Math.sqrt(t),a=i*2.39996;H.push([Math.cos(a)*r,Math.sqrt(1-t),Math.sin(a)*r])}
 const J=[[0,0,0],[1,.3,.4],[-.6,-.3,.8],[-.3,.2,-1]],amb=o.amb||[.05,.06,.08],memo=new Map();
 for(let i=0;i<n;i++){if(i%160===0)yield i/n;const nxv=k.n[i*3],nyv=k.n[i*3+1],nzv=k.n[i*3+2],px=k.p[i*3]+nxv*.012,py=k.p[i*3+1]+nyv*.012,pz=k.p[i*3+2]+nzv*.012,mt=k.m[i*2];if(mt===6||mt===12){L[i*3]=L[i*3+1]=L[i*3+2]=.3;continue}
  const key=(px*50|0)+','+(py*50|0)+','+(pz*50|0)+','+(nxv*4|0)+(nyv*4|0)*9+(nzv*4|0)*81,was=memo.get(key);if(was!==undefined){L[i*3]=L[was*3];L[i*3+1]=L[was*3+1];L[i*3+2]=L[was*3+2];S[i]=S[was];continue}memo.set(key,i);
  // contact shade
  const h=Math.abs(nyv)>.9?[1,0,0]:[0,1,0];let ux=h[1]*nzv-h[2]*nyv,uy=h[2]*nxv-h[0]*nzv,uz=h[0]*nyv-h[1]*nxv;const l=Math.hypot(ux,uy,uz);ux/=l;uy/=l;uz/=l;const wx=nyv*uz-nzv*uy,wy=nzv*ux-nxv*uz,wz=nxv*uy-nyv*ux;let ao=0;for(const q of H){if(free(px,py,pz,ux*q[0]+nxv*q[1]+wx*q[2],uy*q[0]+nyv*q[1]+wy*q[2],uz*q[0]+nzv*q[1]+wz*q[2],1.1))ao++}ao/=12;
  let r=amb[0]*ao,g=amb[1]*ao,b=amb[2]*ao;
  for(const q of k.lights){let dx=q.p[0]-px,dy=q.p[1]-py,dz=q.p[2]-pz;const d=Math.hypot(dx,dy,dz)||1;dx/=d;dy/=d;dz/=d;const f=dx*nxv+dy*nyv+dz*nzv,co=q.d?clamp((-(dx*q.d[0]+dy*q.d[1]+dz*q.d[2])-q.b)/(q.a-q.b),0,1):1;const e=1/(d*d+.12);let s=0;if(co>0&&f>0&&Math.max(...q.c)*e*f*co>.0015)for(const j of J){const X=q.p[0]+j[0]*q.r-px,Y=q.p[1]+j[1]*q.r-py,Z=q.p[2]+j[2]*q.r-pz,D=Math.hypot(X,Y,Z);if(free(px,py,pz,X/D,Y/D,Z/D,D-.05))s+=.25}
   /* what the walls throw back: a little of every lamp gets everywhere */const v=(s*Math.max(f,0)*co*e+(q.d?.010:.018)*(.6+.4*f)*ao/(1+d*.25))*(1);r+=q.c[0]*v;g+=q.c[1]*v;b+=q.c[2]*v}
  let sk=0;for(const q of k.wins){/* a window: light from its middle and corners */for(const [a,c] of[[0,0],[.6,.6],[-.6,.6],[.6,-.6],[-.6,-.6]]){const X=q.p[0]+q.u[0]*a+q.v[0]*c-px,Y=q.p[1]+q.u[1]*a+q.v[1]*c-py,Z=q.p[2]+q.u[2]*a+q.v[2]*c-pz,D=Math.hypot(X,Y,Z)||1,f=(X*nxv+Y*nyv+Z*nzv)/D,g=Math.max(0,-(X*q.n[0]+Y*q.n[1]+Z*q.n[2])/D);if(f>0&&g>0&&free(px,py,pz,X/D,Y/D,Z/D,D-.1))sk+=f*g*q.a/(D*D+.6)*.2}sk+=.006*ao*q.a/(1+.2*Math.hypot(q.p[0]-px,q.p[2]-pz))}
  L[i*3]=r;L[i*3+1]=g;L[i*3+2]=b;S[i]=sk}
 k.L=L;k.S=S}
// ---- the material ----
const NL=24,NP=12;
/** tP: sheet of pictures (labels, paper, keyboards), tU: sheet of live screens, tF: what the cameras see, tB: the big screen */
export const shared={tP:{value:null},tU:{value:null},tF:{value:null},tB:{value:null},uXp:{value:1.3}};
export function denMat(k){const l=k.lights.slice().sort((a,b)=>Math.max(...b.c)-Math.max(...a.c)).slice(0,NL),pn=k.panels.slice(0,NP),v3=()=>new T.Vector3(),fill=(a,n,f)=>Array.from({length:n},(_,i)=>a[i]?new T.Vector3(...f(a[i])):v3());
 return new T.ShaderMaterial({uniforms:{...U,...shared,uNL:{value:l.length},uLP:{value:fill(l,NL,q=>q.p)},uLC:{value:fill(l,NL,q=>q.c)},uNP:{value:pn.length},uPP:{value:fill(pn,NP,q=>q.p)},uPU:{value:fill(pn,NP,q=>q.u)},uPV:{value:fill(pn,NP,q=>q.v)},uPC:{value:Array.from({length:NP},(_,i)=>pn[i]?new T.Vector4(...pn[i].c,pn[i].f):new T.Vector4())},uSky:{value:new T.Vector3()},uPw:{value:1}},
 vertexShader:/*glsl*/`attribute vec3 color,aL;attribute vec2 aM,aU;attribute float aS;varying vec3 vC,vP,vN,vL;varying vec2 vU;varying float vS;flat varying vec2 vM;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vC=color;vL=aL;vM=aM;vU=aU;vS=aS;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:/*glsl*/`varying vec3 vC,vP,vN,vL;varying vec2 vU;varying float vS;flat varying vec2 vM;${COMMON}
 uniform sampler2D tP,tU,tF,tB;uniform float uXp,uPw;uniform int uNL,uNP;uniform vec3 uLP[${NL}],uLC[${NL}],uPP[${NP}],uPU[${NP}],uPV[${NP}],uSky;uniform vec4 uPC[${NP}];
 /* a picture of a camera as a screen shows it */vec3 shown(vec3 c){c*=uXp*.95;c=pow(1.-exp(-c*1.15),vec3(1.22))*1.15;float l=dot(c,vec3(.3,.6,.1));return mix(vec3(l)*vec3(.82,1.,1.16),c,.62);}
 vec3 feed(vec2 u,float f){return f>98.?shown(texture2D(tB,u).rgb):shown(texture2D(tF,vec2((mod(f,5.)+clamp(u.x,.004,.996))/5.,(floor(f/5.)+clamp(u.y,.006,.994))/4.)).rgb);}
 float hgt(int m,vec2 q,float nr){
  if(m==1)return fbm(q*2.2)*.0016+vn(q*34.)*.0002;
  if(m==2){vec2 b=q/vec2(.215,.0735);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b),e=min(f,1.-f)*vec2(.215,.0735);float j=smoothstep(.002,.010,min(e.x,e.y));return j*(.006+.0035*h21(floor(b)))+vn(q*70.)*.0014+fbm(q*13.)*.002;}
  if(m==8)return(sin(q.x*900.)*sin(q.y*900.))*.00025*nr+fbm(q*7.)*.006;
  if(m==9){vec2 p=q*22.,i=floor(p),f=fract(p)-.5;if(mod(i.x+i.y,2.)>.5)f=vec2(f.y,-f.x);f=mat2(.707,.707,-.707,.707)*f;return .0022*(1.-smoothstep(.10,.17,length(f*vec2(.42,1.6))));}
  if(m==10)return fbm(q*26.)*.0022+vn(q*150.)*.0006+fbm(q*3.)*.008;
  if(m==14){vec2 f=fract(q/.05)-.5;return .003*smoothstep(.13,.17,length(f));}
  if(m==16)return fbm(q*5.)*.004+vn(q*90.)*.0005;
  if(m==17)return vn(q*260.)*.0008;
  if(m==0||m==5)return vn(q*180.)*.00016;if(m==4)return vn(q*320.)*.00025;
  if(m==7)return vn(vec2(q.x*90.,q.y*4.))*.0006;return 0.;}
 void main(){int m=int(vM.x+.5);vec3 c=vC,N=normalize(vN),V=normalize(cameraPosition-vP);if(dot(N,V)<0.&&m!=6)N=N;float D=distance(cameraPosition,vP),nr=1.-smoothstep(3.,14.,D);
  vec2 q=abs(N.y)>.6?vP.xz:abs(N.x)>abs(N.z)?vP.zy:vP.xy;vec3 A=abs(N.y)>.6?vec3(1.,0.,0.):abs(N.x)>abs(N.z)?vec3(0.,0.,1.):vec3(1.,0.,0.),Bv=abs(N.y)>.6?vec3(0.,0.,1.):vec3(0.,1.,0.);float fw=max(length(dFdx(q)),length(dFdy(q)));vec3 e=vec3(0.);float ro=.6,F0=.04,me=0.,al=1.;
  if(m==1){/* poured floor, sealed, with old joints, scuffs and oil */float a=fbm(q*.55),b=fbm(q*3.1+a*2.);c*=.42+.75*a*a+.34*b;vec2 j=abs(fract(q/3.+.5)-.5)*3.;float jn=1.-smoothstep(.004,.004+fw,min(j.x,j.y));c*=1.-.6*jn*min(1.,.009/(fw+.004));float oil=smoothstep(.60,.74,fbm(q*.8+11.));c*=1.-.35*oil;ro=mix(.30+.32*b,.16,oil);F0=.05;al=1.-.34*(1.-ro)*(1.-jn);}
  else if(m==2){vec2 b=q/vec2(.215,.0735),w=max(abs(dFdx(b)),abs(dFdy(b)));b.x+=.5*mod(floor(b.y),2.);vec2 i=floor(b);float r=h21(i),k=1.-smoothstep(.2,.9,max(w.x,w.y));c*=mix(1.,.62+.62*r,k);c=mix(c,c*vec3(1.1,.85,.72),step(.8,h21(i+7.))*k*.7);float mo=1.-(1.-strp(b.x,.05,w.x))*(1.-strp(b.y,.14,w.y));c=mix(c,vec3(.17,.155,.14),mo*.8);c*=.62+.62*fbm(q*.9);float wh=smoothstep(.62,.78,fbm(q*1.7+3.));c=mix(c,vec3(.34,.33,.31),wh*.14);ro=.86;}
  else if(m==3){c*=.82+.3*vn(q*vec2(2.,160.))*nr+.1*(1.-nr);me=.85;ro=.34+.12*vn(q*9.);}
  else if(m==4){c*=.9+.2*vn(q*40.)*nr;ro=.62;}
  else if(m==5){/* paint, rubbed off where hands go */float w=smoothstep(.80,.90,fbm(q*11.)+.30*vn(q*70.)*nr);c=mix(c*(.80+.35*fbm(q*2.)),vec3(.13,.125,.12),w*.34);me=w*.3;ro=mix(.46+.1*fbm(q*4.),.36,w);}
  else if(m==6){float p=vM.y;e=c*abs(p);if(p<0.)e*=.55+.45*sin(uTime*2.4);c*=.1;ro=.4;}
  else if(m==7){vec2 g=abs(vU.x)+0.*q;float gr=fbm(vec2(q.x*30.+fbm(q*2.)*3.,q.y*1.7));c*=.62+.6*gr+.16*vn(vec2(q.x*180.,q.y*6.))*nr;ro=.46+.2*gr;}
  else if(m==8){c*=.78+.4*vn(q*210.)*nr+.2*(1.-nr);ro=.95;F0=.02;}
  else if(m==9){me=.8;ro=.40+.2*fbm(q*6.);c*=.75+.4*fbm(q*2.2);}
  else if(m==10){float w=fbm(q*4.);c*=.75+.45*w;ro=.36+.22*w;}
  else if(m==11){vec4 t=texture2D(tP,vU);c=t.rgb;if(vM.y>0.){e=c*vM.y;c*=.05;ro=.2;}else{ro=.7;c*=.92;}}
  else if(m==12){vec2 u=vU;float f=vM.y;vec3 g;if(f>199.){g=texture2D(tU,u).rgb*1.35;}else g=feed(u,f);g*=.93+.07*sin((vP.y*420.)+uTime*3.);float ln=smoothstep(.985,1.,sin(vP.y*1.6-uTime*1.1+f*1.7));g+=g*ln*.18;g*=.985+.03*h11(floor(uTime*24.)+f);e=g*1.25*uPw;c=vec3(.008);ro=.14;}
  else if(m==13){/* rows of small lamps on a machine */vec2 g=vU*vec2(26.,vM.y),i=floor(g),f=fract(g)-.5;float r=h21(i),t=step(.42,h21(i+floor(uTime*(1.5+7.*r)+r*9.)));float on=t*step(.38,r)*(1.-smoothstep(.16,.26,length(f*vec2(1.,.8))));vec3 k=r>.93?vec3(1.,.25,.12):r>.82?vec3(1.,.62,.15):r>.6?vec3(.15,.55,1.):vec3(.2,1.,.55);e=k*on*2.1;float sl=step(.5,fract(vU.y*vM.y*.5));c=mix(vec3(.018),vec3(.032),sl);ro=.42;me=.3;}
  else if(m==14){vec2 f=fract(q/.05)-.5;c*=1.-.86*(1.-smoothstep(.10,.10+fw*18.,length(f)))*(1.-smoothstep(.012,.03,fw));me=.35;ro=.5;}
  else if(m==15){me=1.;ro=.13;}
  else if(m==16){c*=.72+.45*fbm(q*1.3)+.1*vn(q*20.)*nr;ro=.92;}
  else if(m==17){c*=.85+.3*vn(q*120.)*nr;ro=.88;}
  else ro=.5;
  if(nr>.01&&m!=6&&m!=12&&m!=13){float d=max(.0012,fw*.7);float h0=hgt(m,q,nr);vec2 g=vec2(hgt(m,q+vec2(d,0.),nr)-h0,hgt(m,q+vec2(0.,d),nr)-h0)/d;N=normalize(N-(A*g.x+Bv*g.y)*nr);}
  vec3 G=normalize(vN),sp=vec3(0.),R=reflect(-V,N);float a2=ro*ro;a2*=a2;float nv=max(dot(N,V),.03),sum=1e-4,su2=1e-4;vec3 f0=mix(vec3(F0),c,me);
  for(int i=0;i<${NL};i++){if(i>=uNL)break;vec3 l=uLP[i]-vP;float d2=dot(l,l);l/=sqrt(d2);float w=max(uLC[i].r,max(uLC[i].g,uLC[i].b))/(d2+.12);float n0=max(dot(G,l),0.),n1=max(dot(N,l),0.);sum+=w*(n0+.10);su2+=w*(n1+.10);if(n1<=0.)continue;vec3 H=normalize(l+V);float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),q2=nh*nh*(a2-1.)+1.;float dg=min(a2/(3.14159*q2*q2),14.),k=(ro+1.);k=k*k*.125;float gg=1./(4.*(n1*(1.-k)+k)*(nv*(1.-k)+k));sp+=uLC[i]/(d2+.12)*(f0+(1.-f0)*pow(1.-vh,5.))*dg*gg*n1;}
  float bump=clamp(su2/sum,.35,1.9);vec3 li=vL+uSky*vS;float lit=dot(li,vec3(.333));sp*=smoothstep(.0,.16,lit)*2.2;
  /* the screens and light strips in shiny things */vec3 fr=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);
  for(int i=0;i<${NP};i++){if(i>=uNP)break;vec3 n=normalize(cross(uPU[i],uPV[i]));float t=dot(uPP[i]-vP,n)/dot(R,n);if(!(t>0.02)||dot(R,n)>0.)continue;vec3 h=vP+R*t-uPP[i];vec2 u=vec2(dot(h,uPU[i])/dot(uPU[i],uPU[i]),dot(h,uPV[i])/dot(uPV[i],uPV[i]));vec2 sf=clamp(vec2(ro*ro*t*1.5+.01)/vec2(length(uPU[i]),length(uPV[i])),.02,3.);vec2 s=1.-smoothstep(1.-sf*.5,1.+sf,abs(u));float en=s.x*s.y/(1.+max(sf.x,sf.y));vec3 pc=uPC[i].rgb;if(uPC[i].w>-.5){vec2 uu=clamp(u*.5+.5,0.,1.);pc*=ro<.35?feed(uu,uPC[i].w):vec3(.30,.36,.42);}sp+=pc*uPw*fr*en*1.2;}
  vec3 col=c*(1.-me*.85)*li*bump+sp+c*me*li*.35*fr+e;
  gl_FragColor=vec4(min(col,vec3(12.)),al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`})}
/** glass: next to nothing of its own, only what shines in it */
export const denGlass=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`varying vec3 vP;void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP))),v=normalize(cameraPosition-vP);float f=.03+.7*pow(1.-abs(dot(n,v)),5.);vec3 r=reflect(-v,n);float s=smoothstep(.965,.99,abs(sin((r.x+r.z*.7)*3.1+r.y*2.)))*.10;gl_FragColor=vec4(vec3(.30,.42,.55),clamp(f*.5+s*.35+.025,0.,.5));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
/** the finished room as a group */
export function meshes(k){const g=new T.Group(),B=new T.BufferGeometry(),f=(a,n)=>new T.BufferAttribute(a instanceof Float32Array?a:new Float32Array(a),n);B.setAttribute('position',f(k.p,3));B.setAttribute('normal',f(k.n,3));B.setAttribute('color',f(k.c,3));B.setAttribute('aM',f(k.m,2));B.setAttribute('aU',f(k.u,2));B.setAttribute('aL',f(k.L,3));B.setAttribute('aS',f(k.S,1));const still=[],loose=Object.entries(k.loose||{}).sort((a,b)=>a[1][0]-b[1][0]);{let a=0;for(const [,[i,j]] of loose){for(;a<i;a++)still.push(k.i[a]);a=j}for(;a<k.i.length;a++)still.push(k.i[a])}B.setIndex(new T.BufferAttribute(new Uint32Array(still),1));B.computeBoundingSphere();
 const m=new T.Mesh(B,denMat(k));m.frustumCulled=false;g.add(m);g.userData.mat=m.material;
 /* parts that move, each on its own hinge */g.userData.loose={};for(const [n,[i,j,p]] of loose){const L=new T.BufferGeometry();for(const a in B.attributes)L.setAttribute(a,B.attributes[a]);L.setIndex(new T.BufferAttribute(new Uint32Array(k.i.slice(i,j)),1));const q=new T.Mesh(L,m.material),h=new T.Group();q.frustumCulled=false;q.position.set(-p[0],-p[1],-p[2]);h.position.set(...p);h.add(q);g.add(h);g.userData.loose[n]=h}
 if(k.gi.length){const q=new T.BufferGeometry();q.setAttribute('position',f(k.gp,3));q.setIndex(k.gi);q.computeBoundingSphere();const s=new T.Mesh(q,denGlass);s.renderOrder=6;g.add(s)}return g}
