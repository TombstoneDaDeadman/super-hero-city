// Building blocks for Asgard: a Builder that can be turned and moved, arches, roofs with dragon heads, balustrades, figures of stone.
import * as T from 'three';
import {Builder,C,clamp,lerp} from './util.js';
export const V3=T.Vector3,PI=Math.PI;
// what things are made of: material numbers of asgard-mat.js
export const m={wall:0,gold:1,pave:2,silver:3,wood:4,roof:5,cliff:6,glass:7,lawn:8,knot:9,glow:10,marble:11,tower:12,water:13,rot:14,cloth:15,rune:16,rubble:17,rainbow:18,teal:19,holo:20,cast:21};
export const c={stone:C('#beab8c'),pale:C('#cbbb9d'),dark:C('#8d8069'),gold:C('#c8973f'),deep:C('#96692a'),slate:C('#5b6670'),wood:C('#6a4a30'),dwood:C('#3d2a1c'),pave:C('#91836d'),cliff:C('#8b8780'),silver:C('#b9c0c8'),teal:C('#2ff0ff'),fire:C('#ff9a3c'),blue:C('#1f5f6d'),red:C('#7c2520'),cream:C('#e2d6bb'),green:C('#3f5f2a'),black:C('#15130f'),sack:C('#9c8258')};
/** ornaments noted by the kits: name, set, x, y, z, size, turn */
export const fine=[];
const q0=new V3(),q1=new V3(),nm=new T.Matrix3();
export class Kit extends Builder{
  constructor(){super();this.mx=null}
  at(x,y,z,ry=0,s=1,rx=0,rz=0){this.mx=new T.Matrix4().compose(new V3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new V3(s,s,s));return this}
  home(){this.mx=null;return this}
  /** notes that a small ornament (asgard-trim.js) belongs here; s is its size, or [x,y,z] */
  put(name,x,y,z,s=1,ry=0){if(!this.set)return this;q0.set(x,y,z);let a=ry;if(this.mx){q0.applyMatrix4(this.mx);const e=this.mx.elements;a+=Math.atan2(e[8],e[10])}fine.push([name,this.set,q0.x,q0.y,q0.z,s,a]);return this}
  /** ornaments in a row from a to b, facing left of the way (from x- to x+ they look along +z) */
  row(name,a,b,gap,s=1){const dx=b[0]-a[0],dz=b[2]-a[2],L=Math.hypot(dx,dz),n=Math.max(1,Math.round(L/gap)),r=Math.atan2(-dz,dx);for(let i=0;i<n;i++){const t=(i+.5)/n;this.put(name,a[0]+dx*t,lerp(a[1],b[1],t),a[2]+dz*t,s,r)}return this}
  v(x,y,z,nx,ny,nz,col,k,e){if(this.mx){q0.set(x,y,z).applyMatrix4(this.mx);q1.set(nx,ny,nz).applyNormalMatrix(nm.setFromMatrix4(this.mx));return super.v(q0.x,q0.y,q0.z,q1.x,q1.y,q1.z,col,k,e)}return super.v(x,y,z,nx,ny,nz,col,k,e)}
  /** any three.js geometry */
  add(g,mx,col,k=0,e=0){g=g.index?g.toNonIndexed():g;if(mx)g=g.clone().applyMatrix4(mx);const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++)this.i.push(this.v(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),col,k,e))}
  /** four flat sides that lean in: half sizes at the foot and at the top */
  taper(x,z,a0,b0,a1,b1,y0,y1,col,k=0,e=0,cap=true){const f=(a,b)=>[[x-a,z+b],[x+a,z+b],[x+a,z-b],[x-a,z-b]],p=f(a0,b0),q=f(a1,b1);for(let i=0;i<4;i++){const j=(i+1)%4;if(a1<.01&&b1<.01){this.tri([p[i][0],y0,p[i][1]],[p[j][0],y0,p[j][1]],[x,y1,z],col,k,e)}else this.quad([p[i][0],y0,p[i][1]],[p[j][0],y0,p[j][1]],[q[j][0],y1,q[j][1]],[q[i][0],y1,q[i][1]],col,k,e)}if(cap&&a1>.01)this.quad([q[0][0],y1,q[0][1]],[q[1][0],y1,q[1][1]],[q[2][0],y1,q[2][1]],[q[3][0],y1,q[3][1]],col,k,e)}
  tri(a,b,d,col,k=0,e=0){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let x=u[1]*w[2]-u[2]*w[1],y=u[2]*w[0]-u[0]*w[2],z=u[0]*w[1]-u[1]*w[0];const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;const i=this.v(...a,x,y,z,col,k,e);this.v(...b,x,y,z,col,k,e);this.v(...d,x,y,z,col,k,e);this.i.push(i,i+1,i+2)}
  /** turned on a lathe: prof is a list of [radius, height] from the bottom up */
  lathe(x,z,prof,s,col,k=0,e=0){for(let j=0;j<prof.length-1;j++){const [r0,y0]=prof[j],[r1,y1]=prof[j+1],l=Math.hypot(y1-y0,r0-r1)||1,nr=(y1-y0)/l,ny=(r0-r1)/l,b=this.p.length/3;for(let i=0;i<=s;i++){const a=i/s*PI*2,X=Math.cos(a),Z=Math.sin(a);this.v(x+X*r0,y0,z+Z*r0,X*nr,ny,Z*nr,col,k,e);this.v(x+X*r1,y1,z+Z*r1,X*nr,ny,Z*nr,col,k,e)}for(let i=0;i<s;i++){const q=b+i*2;this.i.push(q,q+1,q+3,q,q+3,q+2)}}}
  /** upright prism over a polygon [[x,z]...] */
  prism(P,y0,y1,col,k=0,e=0,top=true,bot=false,side=true){const s=T.ShapeUtils.area(P.map(p=>new T.Vector2(p[0],p[1])))>0?P:[...P].reverse();if(side)for(let i=0;i<s.length;i++){const a=s[i],b=s[(i+1)%s.length];this.quad([b[0],y0,b[1]],[a[0],y0,a[1]],[a[0],y1,a[1]],[b[0],y1,b[1]],col,k,e)}
    if(top||bot){const t=T.ShapeUtils.triangulateShape(s.map(p=>new T.Vector2(p[0],p[1])),[]);for(const [y,up] of[[y1,1],[y0,-1]]){if(up>0?!top:!bot)continue;const o=this.p.length/3;for(const p of s)this.v(p[0],y,p[1],0,up,0,col,k,e);for(const [a,b,d] of t)up>0?this.i.push(o+a,o+d,o+b):this.i.push(o+a,o+b,o+d)}}}
  /** a round bar through points; r may be a number, a pair (tapering) or a function of 0..1 */
  tube(P,r,s,col,k=0,e=0,seg=P.length*4){const cv=new T.CatmullRomCurve3(P.map(p=>new V3(...p))),R=typeof r==='function'?r:Array.isArray(r)?t=>lerp(r[0],r[1],t):()=>r,fr=cv.computeFrenetFrames(seg),o=new V3(),b=this.p.length/3;for(let i=0;i<=seg;i++){cv.getPointAt(i/seg,o);const N=fr.normals[i],B=fr.binormals[i];for(let j=0;j<=s;j++){const a=j/s*PI*2,x=-Math.cos(a),y=Math.sin(a),nx=N.x*x+B.x*y,ny=N.y*x+B.y*y,nz=N.z*x+B.z*y,q=R(i/seg,a);this.v(o.x+nx*q,o.y+ny*q,o.z+nz*q,nx,ny,nz,col,k,e)}}for(let i=0;i<seg;i++)for(let j=0;j<s;j++){const q=b+i*(s+1)+j;this.i.push(q,q+s+1,q+1,q+1,q+s+1,q+s+2)}}
  /** a wall W wide and H high, D thick, with round-topped openings. holes: {x, w, h, y} (y 0 or left out: a doorway) */
  arches(W,H,D,holes,col,k=0,e=0,y0=0,z0=0,x0=0){const s=new T.Shape(),X=x0-W/2;s.moveTo(X,y0);const arc=(p,h,rev)=>{const r=h.w/2,yb=y0+(h.y||0),yt=y0+(h.y||0)+h.h-r;if(rev){p.moveTo(h.x-r,yb);p.lineTo(h.x-r,yt);p.absarc(h.x,yt,r,PI,0,true);p.lineTo(h.x+r,yb);p.closePath()}else{p.lineTo(h.x-r,yb);p.lineTo(h.x-r,yt);p.absarc(h.x,yt,r,PI,0,true);p.lineTo(h.x+r,yb)}};
    for(const h of holes.filter(h=>!h.y).sort((a,b)=>a.x-b.x))arc(s,h);s.lineTo(X+W,y0);s.lineTo(X+W,y0+H);s.lineTo(X,y0+H);s.closePath();for(const h of holes)if(h.y){const p=new T.Path();arc(p,h,true);s.holes.push(p)}
    this.add(new T.ExtrudeGeometry(s,{depth:D,bevelEnabled:false,curveSegments:9}),new T.Matrix4().makeTranslation(0,0,z0),col,k,e)}
  /** a raised frame round an arched opening */
  trim(h,z,col=c.gold,k=m.gold,t=.32,d=.16,y0=0){const r=h.w/2,yb=y0+(h.y||0),yt=yb+h.h-r,s=new T.Shape(),R=r+t;if(k===m.gold&&d>=.14&&h.w<=7){const w=Math.min(h.w,4.2),q=h.w>4.2?h.w*.9:h.w;this.put('hood',h.x,yt,z,[q*(1+Math.max(0,t/h.w-.12)),q*(1+Math.max(0,t/h.w-.12)),w]);if(h.y)this.put('sill',h.x,yb,z,[h.w,Math.min(h.w,2.6),Math.min(h.w,2.6)])}s.moveTo(h.x-R,yb);s.lineTo(h.x-R,yt);s.absarc(h.x,yt,R,PI,0,true);s.lineTo(h.x+R,yb);s.lineTo(h.x+r,yb);s.lineTo(h.x+r,yt);s.absarc(h.x,yt,r,0,PI,false);s.lineTo(h.x-r,yb);s.closePath();this.add(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:9}),new T.Matrix4().makeTranslation(0,0,z),col,k)}
  /** glass or darkness that fills an arched opening */
  pane(h,z,col,k,e=0,y0=0){const r=h.w/2,yb=y0+(h.y||0),yt=yb+h.h-r,s=new T.Shape();if(k===m.glass&&h.w<=7){this.put('tracery',h.x,yt,z,h.w);this.put('mullion',h.x,yb,z,[h.w,yt-yb,h.w])}s.moveTo(h.x-r,yb);s.lineTo(h.x-r,yt);s.absarc(h.x,yt,r,PI,0,true);s.lineTo(h.x+r,yb);s.closePath();this.add(new T.ShapeGeometry(s,9),new T.Matrix4().makeTranslation(0,0,z),col,k,e)}
  /** balustrade from a to b ([x,y,z] at the foot) */
  rail(a,b,h=1.05,gold=true){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dz);if(L<.3)return;const n=Math.max(1,Math.round(L/2.6)),nx=-dz/L*.07,nz=dx/L*.07;const P=(t,y,s)=>[a[0]+dx*t+nx*s,a[1]+dy*t+y,a[2]+dz*t+nz*s];
    const bar=(y0,y1,w,col,k)=>{this.quad(P(0,y0,w),P(1,y0,w),P(1,y1,w),P(0,y1,w),col,k);this.quad(P(1,y0,-w),P(0,y0,-w),P(0,y1,-w),P(1,y1,-w),col,k);this.quad(P(0,y1,w),P(1,y1,w),P(1,y1,-w),P(0,y1,-w),col,k)};
    bar(0,.16,2.2,c.stone,0);bar(h-.15,h,2.4,gold?c.gold:c.stone,gold?m.gold:0);for(let i=0;i<=n;i++){const p=P(i/n,0,0);this.box(p[0]-.19,p[1],p[2]-.19,p[0]+.19,p[1]+h+.14,p[2]+.19,c.stone,0);this.box(p[0]-.24,p[1]+h+.14,p[2]-.24,p[0]+.24,p[1]+h+.24,p[2]+.24,c.gold,m.gold)}
    /* small arches between the posts */const k=n*4;for(let i=0;i<k;i++){if(i%4===0)continue;const t=i/k;for(const s of[1]){const p=P(t,.16,0),q=P(t,h-.15,0);this.beam(p,q,.11,c.stone,m.marble);this.put('baluster',p[0],p[1],p[2],[1,(h-.31)/.72,1])}}for(let i=0;i<k;i++){const p=P(i/k,h-.42,0),q=P((i+.5)/k,h-.17,0),r=P((i+1)/k,h-.42,0);this.beam(p,q,.08,c.gold,m.gold);this.beam(q,r,.08,c.gold,m.gold)}}
  /** roof with its ridge along x. Slate above, timber beneath, gold boards on the gables and a dragon's head at each end */
  roof(x0,x1,z0,z1,y,rise,o={}){const ov=o.over??1,zc=(z0+z1)/2,sl=rise/((z1-z0)/2),yo=y-ov*sl,R=y+rise,a=x0-(o.ends??.9),b=x1+(o.ends??.9),col=o.col||c.slate;const f=z1+ov,g=z0-ov,t=.28;
    this.quad([a,yo,f],[b,yo,f],[b,R,zc],[a,R,zc],col,m.roof);this.quad([b,yo,g],[a,yo,g],[a,R,zc],[b,R,zc],col,m.roof);this.quad([b,yo-t,f],[a,yo-t,f],[a,R-t,zc],[b,R-t,zc],c.wood,m.wood,1);this.quad([a,yo-t,g],[b,yo-t,g],[b,R-t,zc],[a,R-t,zc],c.wood,m.wood,1);
    this.beam([a,yo-.1,f],[b,yo-.1,f],.36,c.gold,m.gold);this.beam([a,yo-.1,g],[b,yo-.1,g],.36,c.gold,m.gold);this.beam([a,R+.08,zc],[b,R+.08,zc],.4,c.gold,m.gold);for(const X of[a,b]){this.beam([X,yo-.05,f],[X,R+.1,zc],.5,c.gold,m.gold);this.beam([X,yo-.05,g],[X,R+.1,zc],.5,c.gold,m.gold)}
    if(o.crest!==0)this.row('fleur',[a+.4,R+.22,zc],[b-.4,R+.22,zc],1.1,1.15);
    if(o.gable!==false)for(const [X,s] of[[x0,-1],[x1,1]]){const A=[X,y,z1],B=[X,y,z0],D=[X,R-.1,zc];s<0?this.tri(B,A,D,c.pale,0):this.tri(A,B,D,c.pale,0)}
    const d=o.dragon??1;if(d)for(const [X,s] of[[a,-1],[b,1]])this.dragon(X,R,zc,s,0,d)}
  /** a dragon's head on a long neck, looking along (sx, sz) */
  dragon(x,y,z,sx,sz,k=1,col=c.gold){const p=(f,h,w=0)=>[x+(sx*f-sz*w)*k,y+h*k,z+(sz*f+sx*w)*k],M=m.gold;this.tube([p(-1.6,-.1),p(-.3,.25),p(.75,1.15),p(1.05,2.1),p(1.35,2.75)],t=>lerp(.42,.26,t)*k,7,col,M,0,9);
    this.tube([p(1.15,2.66),p(1.75,2.86),p(2.45,2.62),p(2.85,2.5)],t=>[.36,.33,.24,.10][Math.min(3,t*3.4|0)]*k,7,col,M,0,8);this.tube([p(1.4,2.42),p(1.95,2.25),p(2.5,2.12)],t=>lerp(.2,.07,t)*k,6,col,M,0,5);for(const w of[-1,1]){this.tube([p(1.35,2.9,w*.18),p(.85,3.25,w*.34),p(.35,3.2,w*.42)],t=>lerp(.12,.02,t)*k,5,col,M,0,5);this.tube([p(1.2,2.7,w*.26),p(.8,2.72,w*.5),p(.45,2.95,w*.62)],t=>lerp(.12,.02,t)*k,4,col,M,0,4);const e=p(1.72,2.92,w*.22);this.ball(...e,.07*k,.07*k,.07*k,c.teal,m.teal,3,5,4)}}
  /** round shield with a glowing stone in it, facing +z */
  crest(x,y,z,r){this.add(new T.TorusGeometry(r,r*.16,8,24),new T.Matrix4().makeTranslation(x,y,z),c.gold,m.gold);this.add(new T.CircleGeometry(r*.92,24),new T.Matrix4().makeTranslation(x,y,z+.02),c.teal,m.teal,.85);for(let i=0;i<4;i++){const a=i*PI/4;this.beam([x-Math.cos(a)*r*.95,y-Math.sin(a)*r*.95,z+.05],[x+Math.cos(a)*r*.95,y+Math.sin(a)*r*.95,z+.05],r*.09,c.gold,m.gold)}this.ball(x,y,z+.08,r*.24,r*.24,r*.12,c.gold,m.gold,0,10,6)}
  /** a hanging banner facing +z */
  banner(x,y,z,w,h,col=c.blue){this.beam([x-w*.6,y,z],[x+w*.6,y,z],.09,c.gold,m.gold);const n=5;for(let i=0;i<n;i++){const u0=x-w/2+w*i/n,u1=x-w/2+w*(i+1)/n,f=u=>.05+.05*Math.sin((u-x)*7),d=u=>-h-(.5-Math.abs(u-x)/w)*w*.7;this.quad([u0,y+d(u0),z+f(u0)+.06],[u1,y+d(u1),z+f(u1)+.06],[u1,y,z+f(u1)],[u0,y,z+f(u0)],col,m.cloth)}for(const s of[-1,1])this.box(x+s*w*.38-.03,y-h,z+.09,x+s*w*.38+.03,y,z+.13,c.gold,m.cloth);const a=y-h*.45,r=w*.26;for(const s of[[0,1,1,0],[1,0,0,-1],[0,-1,-1,0],[-1,0,0,1]])this.beam([x+s[0]*r,a+s[1]*r*1.3,z+.14],[x+s[2]*r,a+s[3]*r*1.3,z+.14],.05,c.teal,m.teal,.5)}
}
// drawing calls can be written one after the other
for(const Q of[Builder,Kit])for(const k of Object.getOwnPropertyNames(Q.prototype)){const d=Object.getOwnPropertyDescriptor(Q.prototype,k);if(typeof d.value!=='function'||['constructor','geo','v','put','row'].includes(k))continue;const f=d.value;if(!Object.hasOwn(Kit.prototype,k)||Q===Kit)Kit.prototype[k]=function(...a){const r=f.apply(this,a);return r===undefined?this:r}}
