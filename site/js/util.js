import * as T from 'three';
export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export function RNG(s){s=s>>>0;const f=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  f.r=(a,b)=>a+(b-a)*f();f.i=(a,b)=>Math.floor(f.r(a,b+1));f.p=a=>a[Math.floor(f()*a.length)];f.c=p=>f()<p;return f}
/** smooth curve through points [z,x] that never overshoots them, so a shore has no bumps or corners */
export function curve(t){const n=t.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((t[i+1][1]-t[i][1])/(t[i+1][0]-t[i][0]));for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:3*(t[i+1][0]-t[i-1][0])/((2*(t[i+1][0]-t[i][0])+t[i][0]-t[i-1][0])/d[i-1]+(t[i+1][0]-t[i][0]+2*(t[i][0]-t[i-1][0]))/d[i]));
 return z=>{if(z<=t[0][0])return t[0][1];for(let k=1;k<n;k++)if(z<=t[k][0]){const h=t[k][0]-t[k-1][0],f=(z-t[k-1][0])/h,f2=f*f,f3=f2*f;return t[k-1][1]*(2*f3-3*f2+1)+m[k-1]*h*(f3-2*f2+f)+t[k][1]*(3*f2-2*f3)+m[k]*h*(f3-f2)}return t[n-1][1]}}
const cc=new Map();
/** hex colour -> linear [r,g,b] */
export function C(h){let c=cc.get(h);if(!c){const k=new T.Color(h);c=[k.r,k.g,k.b];cc.set(h,c)}return c}
export const tint=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
/** subtract rectangle r from every rectangle in list; rect = [x0,z0,x1,z1] */
export function rectSub(list,r){const o=[];for(const a of list){
  if(r[0]>=a[2]||r[2]<=a[0]||r[1]>=a[3]||r[3]<=a[1]){o.push(a);continue}
  const x0=Math.max(a[0],r[0]),x1=Math.min(a[2],r[2]);
  if(r[1]>a[1])o.push([a[0],a[1],a[2],r[1]]);if(r[3]<a[3])o.push([a[0],r[3],a[2],a[3]]);
  const z0=Math.max(a[1],r[1]),z1=Math.min(a[3],r[3]);
  if(x0>a[0])o.push([a[0],z0,x0,z1]);if(x1<a[2])o.push([x1,z0,a[2],z1])}return o.filter(a=>a[2]-a[0]>.01&&a[3]-a[1]>.01)}
/** keep the part of a convex polygon [[x,z]..] where nx*x+nz*z<=d */
export function clipPoly(p,nx,nz,d){const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=nx*a[0]+nz*a[1]-d,db=nx*b[0]+nz*b[1]-d;
  if(da<=0)o.push(a);if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);o.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}}return o}
export function polyArea(p){let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2}
/** shrink a convex polygon by m metres on every side */
export function insetPoly(p,m){let q=p;const s=polyArea(p)>0?1:-1;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;
  const nx=s*(b[1]-a[1])/L,nz=-s*(b[0]-a[0])/L;q=clipPoly(q,nx,nz,nx*a[0]+nz*a[1]-m);if(q.length<3)return []}return q}

/** Collects triangles. Vertex: position, normal, colour, aM=(material id, glow), aL=(lamp lattice x, depth below ceiling, lamp lattice z) */
export class Builder{
  constructor(indoor){this.p=[];this.n=[];this.c=[];this.m=[];this.i=[];this.l=indoor?[]:null;this.lamp={ox:0,oz:0,sx:4,sz:4,cy:3}}
  v(x,y,z,nx,ny,nz,c,m,e){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.c.push(c[0],c[1],c[2]);this.m.push(m,e);
    if(this.l){const q=this.lamp;this.l.push((x-q.ox)/q.sx,q.cy-y,(z-q.oz)/q.sz)}return this.p.length/3-1}
  /** a,b,c,d counter-clockwise seen from the front */
  quad(a,b,c,d,col,m=0,e=0){let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
    if(ux*ux+uy*uy+uz*uz<1e-8){ux=c[0]-a[0];uy=c[1]-a[1];uz=c[2]-a[2]}
    let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const L=Math.hypot(x,y,z)||1;x/=L;y/=L;z/=L;
    const i=this.v(...a,x,y,z,col,m,e);this.v(...b,x,y,z,col,m,e);this.v(...c,x,y,z,col,m,e);this.v(...d,x,y,z,col,m,e);this.i.push(i,i+1,i+2,i,i+2,i+3)}
  /** sides: string of letters to leave out: b bottom, t top, n -z, s +z, w -x, e +x */
  box(x0,y0,z0,x1,y1,z1,c,m=0,e=0,skip='b'){if(x0>x1)[x0,x1]=[x1,x0];if(z0>z1)[z0,z1]=[z1,z0];
    if(!skip.includes('t'))this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],c,m,e);
    if(!skip.includes('b'))this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],c,m,e);
    if(!skip.includes('s'))this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],c,m,e);
    if(!skip.includes('n'))this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],c,m,e);
    if(!skip.includes('e'))this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],c,m,e);
    if(!skip.includes('w'))this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],c,m,e)}
  cyl(x,y0,y1,z,r0,r1,s,c,m=0,e=0,cap=true){const b=this.p.length/3,k=(r0-r1)/(y1-y0||1);
    for(let i=0;i<=s;i++){const a=i/s*Math.PI*2,cx=Math.cos(a),sz=Math.sin(a);this.v(x+cx*r0,y0,z+sz*r0,cx,k,sz,c,m,e);this.v(x+cx*r1,y1,z+sz*r1,cx,k,sz,c,m,e)}
    for(let i=0;i<s;i++){const j=b+i*2;this.i.push(j,j+1,j+3,j,j+3,j+2)}
    if(cap&&(m===6||m===10))this.disc(x,y0,z,r0,s,c,m,e);
    if(cap&&r1>.01){const t=this.v(x,y1,z,0,1,0,c,m,e);for(let i=0;i<=s;i++){const a=i/s*Math.PI*2;this.v(x+Math.cos(a)*r1,y1,z+Math.sin(a)*r1,0,1,0,c,m,e)}for(let i=0;i<s;i++)this.i.push(t,t+2+i,t+1+i)}}
  disc(x,y,z,r,s,c,m,e){const t=this.v(x,y,z,0,-1,0,c,m,e);for(let i=0;i<=s;i++){const a=i/s*Math.PI*2;this.v(x+Math.cos(a)*r,y,z+Math.sin(a)*r,0,-1,0,c,m,e)}for(let i=0;i<s;i++)this.i.push(t,t+1+i,t+2+i)}
  ball(x,y,z,rx,ry,rz,c,m=0,e=0,s=8,h=5){const b=this.p.length/3;for(let j=0;j<=h;j++){const p=j/h*Math.PI,sy=Math.cos(p),sr=Math.sin(p);for(let i=0;i<=s;i++){const a=i/s*Math.PI*2,nx=Math.cos(a)*sr,nz=Math.sin(a)*sr;this.v(x+nx*rx,y+sy*ry,z+nz*rz,nx,sy,nz,c,m,e)}}
    for(let j=0;j<h;j++)for(let i=0;i<s;i++){const q=b+j*(s+1)+i;this.i.push(q,q+1,q+s+2,q,q+s+2,q+s+1)}}
  /** thin beam between two points */
  beam(a,b,w,c,m=0,e=0){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d);if(L<.002)return;const D=d.map(v=>v/L);let U=Math.abs(D[1])>.9?[1,0,0]:[0,1,0];
    let s=[D[1]*U[2]-D[2]*U[1],D[2]*U[0]-D[0]*U[2],D[0]*U[1]-D[1]*U[0]];const sl=Math.hypot(...s);s=s.map(v=>v/sl*w/2);const t=[s[1]*D[2]-s[2]*D[1],s[2]*D[0]-s[0]*D[2],s[0]*D[1]-s[1]*D[0]];
    const P=(o,i,j)=>[o[0]+s[0]*i+t[0]*j,o[1]+s[1]*i+t[1]*j,o[2]+s[2]*i+t[2]*j];const q=[[-1,-1],[1,-1],[1,1],[-1,1]];
    for(let k=0;k<4;k++){const u=q[k],v=q[(k+1)%4];this.quad(P(a,...v),P(a,...u),P(b,...u),P(b,...v),c,m,e)}}
  get empty(){return !this.i.length}
  geo(){const g=new T.BufferGeometry(),f=(a,n)=>new T.BufferAttribute(new Float32Array(a),n);g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('color',f(this.c,3));g.setAttribute('aM',f(this.m,2));
    if(this.l)g.setAttribute('aL',f(this.l,3));g.setIndex(new T.BufferAttribute(new Uint32Array(this.i),1));g.computeBoundingSphere();g.computeBoundingBox();return g}
}
