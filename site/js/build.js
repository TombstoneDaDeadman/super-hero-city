// Turns the plan into geometry: land, streets, pavements, buildings, rooftops. Also records what is solid.
import * as T from 'three';
import {Builder,C,tint,RNG,clamp,lerp,smooth,rectSub,polyArea,insetPoly,clipPoly} from './util.js';
import * as P from './plan.js';
import {waterMat,sheet} from './water.js';
import {outdoor,road,facade,parkMat,signMat} from './shaders.js';
const {G,S,ax,ROAD,NA,NR,PARK,LAKE,DIAG}=P;
import {oldWarehouse} from './oldware.js';
import {sorted,light} from './lod.js';
export const world=new T.Group();
// ---- solids ----
const CELL=32,grid=new Map();export const key=(x,z)=>(Math.floor(x/CELL)+512)*2048+Math.floor(z/CELL)+512;
export const ramps=[],holes=[];
/** solid axis-aligned box {x0,y0,z0,x1,y1,z1}; b marks the hollow ground floor of an enterable building */
export function solid(o){for(let i=Math.floor((o.x0-3)/CELL);i<=Math.floor((o.x1+3)/CELL);i++)for(let j=Math.floor((o.z0-3)/CELL);j<=Math.floor((o.z1+3)/CELL);j++){const k=(i+512)*2048+j+512;let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(o)}return o}
export function unsolid(o){for(let i=Math.floor((o.x0-3)/CELL);i<=Math.floor((o.x1+3)/CELL);i++)for(let j=Math.floor((o.z0-3)/CELL);j<=Math.floor((o.z1+3)/CELL);j++){const a=grid.get((i+512)*2048+j+512),k=a?a.indexOf(o):-1;if(k>=0)a.splice(k,1)}}
/** solid things that travel, such as the ferries: {x0,z0,x1,z1,l} */export const movers=[];
export const near=(x,z)=>{const g=grid.get(key(x,z))||[];for(const m of movers)if(x>m.x0&&x<m.x1&&z>m.z0&&z<m.z1)return g.concat(m.l);return g};
export const solidsNear=near;
export const box=(x0,y0,z0,x1,y1,z1)=>solid({x0,y0,z0,x1,y1,z1});

class Fac{constructor(){this.p=[];this.n=[];this.u=[];this.a=[];this.b=[];this.c=[];this.i=[]}
  /** wall quad from (xa,za) to (xb,zb), left to right for someone outside facing it */
  wall(xa,za,xb,zb,y0,y1,u0,v0,st,seed,bay,fh,col,id,fl,c1,top,c3){const L=Math.hypot(xb-xa,zb-za);if(L<.01||y1-y0<.01)return;const nx=-(zb-za)/L,nz=(xb-xa)/L,k=this.p.length/3;
    for(const [x,y,z,u,v] of[[xa,y0,za,u0,v0],[xb,y0,zb,u0+L,v0],[xb,y1,zb,u0+L,v0+y1-y0],[xa,y1,za,u0,v0+y1-y0]]){this.p.push(x,y,z);this.n.push(nx,0,nz);this.u.push(u,v);this.a.push(st,seed,bay,fh);this.b.push(col[0],col[1],col[2],id);this.c.push(fl,c1,top,c3)}this.i.push(k,k+1,k+2,k,k+2,k+3)}
  geo(){const g=new T.BufferGeometry(),f=(a,n)=>new T.BufferAttribute(new Float32Array(a),n);g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('uv2f',f(this.u,2));g.setAttribute('aA',f(this.a,4));g.setAttribute('aB',f(this.b,4));g.setAttribute('aC',f(this.c,4));g.setIndex(this.i);g.computeBoundingSphere();return g}}
const chunks=new Map();export const lod=[];
export function chunk(x,z){const k=Math.floor(x/200)+'_'+Math.floor(z/200);let c=chunks.get(k);if(!c){const o=new Builder();/* big and small together: lod.js leaves out what is too small to see */chunks.set(k,c={f:new Fac(),o,d:o,e:o,s:[]})}return c}
export function addMesh(g,m,o={}){const k=new T.Mesh(g,m);k.castShadow=!!o.cast;k.receiveShadow=o.recv!==false;(o.parent||world).add(k);if(o.dist){lod.push({m:k,c:g.boundingSphere.center,r:g.boundingSphere.radius,d:o.dist})}return k}

/** pour a draped surface over the terrain; lift = height above ground */
export function drape(B,x0,z0,x1,z1,lift,c,m,step=12){const nx=Math.max(1,Math.ceil((x1-x0)/step)),nz=Math.max(1,Math.ceil((z1-z0)/step));
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=lerp(x0,x1,i/nx),b=lerp(x0,x1,(i+1)/nx),e=lerp(z0,z1,j/nz),f=lerp(z0,z1,(j+1)/nz);B.quad([a,G(a,f)+lift,f],[b,G(b,f)+lift,f],[b,G(b,e)+lift,e],[a,G(a,e)+lift,e],c,m)}}
export function curb(B,x0,z0,x1,z1,n=5){for(let i=0;i<n;i++){const a=[lerp(x0,x1,i/n),lerp(z0,z1,i/n)],b=[lerp(x0,x1,(i+1)/n),lerp(z0,z1,(i+1)/n)];const ga=G(...a),gb=G(...b);B.quad([a[0],ga-.1,a[1]],[b[0],gb-.1,b[1]],[b[0],gb+.15,b[1]],[a[0],ga+.15,a[1]],C('#8f8b85'),1)}}

export function ground(){
 // streets
 const p=[],n=[],s=[],t=[],ix=[];
 const cell=(x0,z0,x1,z1,type,axis,h)=>{const nx=Math.max(1,Math.ceil((x1-x0)/10)),nz=Math.max(1,Math.ceil((z1-z0)/10)),cx=(x0+x1)/2,cz=(z0+z1)/2;const b=p.length/3;
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=lerp(x0,x1,i/nx),z=lerp(z0,z1,j/nz);p.push(x,G(x,z),z);const e=2,gx=(G(x+e,z)-G(x-e,z))/(2*e),gz=(G(x,z+e)-G(x,z-e))/(2*e),L=Math.hypot(gx,1,gz);n.push(-gx/L,1/L,-gz/L);
    if(axis==='z')s.push(x-cx,z-z0,h,z1-z0);else if(axis==='x')s.push(z-cz,x-x0,h,x1-x0);else s.push(P.diagDist(x,z),(x-DIAG.a[0])*DIAG.d[0]+(z-DIAG.a[1])*DIAG.d[1],DIAG.hw,900);t.push(type)}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const q=b+j*(nx+1)+i;ix.push(q,q+nx+1,q+1,q+1,q+nx+1,q+nx+2)}};
 for(let i=0;i<NA;i++)for(let r=0;r<NR;r++)if(P.aveAt(i,r))cell(ax(i)-ROAD,S[r].z+S[r].road,ax(i)+ROAD,S[r+1].z-S[r+1].road,(i===1&&r>=3&&r<20)||(i===6&&r>=3&&r<20)?3:0,'z',ROAD);
 for(let j=0;j<=NR;j++)for(let c=0;c<7;c++)if(P.strAt(j,c)){const rail=(j===3||j===20)&&c>=1&&c<6;cell(ax(c)+ROAD,S[j].z-S[j].road,ax(c+1)-ROAD,S[j].z+S[j].road,rail?3:0,'x',S[j].road)}
 for(let i=0;i<NA;i++)for(let j=0;j<=NR;j++)if(P.interAt(i,j)&&(P.aveAt(i,j-1)||P.aveAt(i,j)||P.strAt(j,i-1)||P.strAt(j,i)))cell(ax(i)-ROAD,S[j].z-S[j].road,ax(i)+ROAD,S[j].z+S[j].road,2,'z',ROAD);
 for(const b of P.blocks)if(b.polys)cell(b.pad[0],b.pad[1],b.pad[2],b.pad[3],4,'d',DIAG.hw);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('aS',new T.Float32BufferAttribute(s,4));g.setAttribute('aT',new T.Float32BufferAttribute(t,1));g.setIndex(ix);addMesh(g,road);
 // pavements, yards and curbs
 const B=new Builder();
 for(const b of P.blocks){const [x0,z0,x1,z1]=b.pad;
  if(b.polys){for(const q of b.polys){const cc=polyArea(q)>0?q:[...q].reverse();const y=.15;for(let i=1;i<cc.length-1;i++){const A=cc[0],D=cc[i],E=cc[i+1];B.quad([A[0],G(...A)+y,A[1]],[E[0],G(...E)+y,E[1]],[D[0],G(...D)+y,D[1]],[D[0],G(...D)+y,D[1]],C('#8d8a84'),1)}
    for(let i=0;i<cc.length;i++){const a=cc[i],e=cc[(i+1)%cc.length];curb(B,e[0],e[1],a[0],a[1],4)}}continue}
  let ring=[[x0,z0,x1,b.z0],[x0,b.z1,x1,z1],[x0,b.z0,b.x0,b.z1],[b.x1,b.z0,x1,b.z1]];for(const h of holes)ring=rectSub(ring,h);
  for(const r of ring){drape(B,r[0],r[1],r[2],r[3],.15,C('#8d8a84'),1);drape(B,r[0],r[1],r[2],r[3],.06,C('#6f6c67'),1,30)} // the second layer closes hairline gaps
  for(const y of b.yards||[])drape(B,...y,.15,C(b.d==='midtown'||b.d==='financial'?'#a39c92':b.site?'#6b5a48':'#75706a'),b.d==='midtown'||b.d==='financial'?9:b.site?0:1);
  if(!b.yards?.length&&b.site)drape(B,b.x0,b.z0,b.x1,b.z1,.15,C('#6b5a48'),0);
  curb(B,x0,z1,x1,z1,8);curb(B,x1,z0,x0,z0,8);curb(B,x1,z1,x1,z0);curb(B,x0,z0,x0,z1)}
 addMesh(B.geo(),outdoor);
 // everything that is not street or block: waterfront, tips of the island
 const L=new Builder(),xs=[-1e9];for(let i=0;i<NA;i++)xs.push(ax(i)-ROAD,ax(i)+ROAD);xs.push(1e9);
 const zs=[P.LZ0];for(let j=0;j<=NR;j++)zs.push(S[j].z-S[j].road,S[j].z+S[j].road);zs.push(P.LZ1);
 const cover=(xi,zi)=>{const i=(xi-1)/2,j=(zi-1)/2,ave=xi%2===1&&xi<xs.length-1,str=zi%2===1&&zi<zs.length-1;const c=xi/2-1,r=zi/2-1;
  if(ave&&str)return P.interAt(i,j);if(ave)return P.aveAt(i,r);if(str)return c>=0&&c<7&&(P.strAt(j,c)||(P.isPark(c,j-1)&&P.isPark(c,j)));return c>=0&&c<7&&P.hasBlock(c,r)};
 const inPark=(x,z)=>x>PARK.x0-.1&&x<PARK.x1+.1&&z>PARK.z0-.1&&z<PARK.z1+.1;
 for(let zi=0;zi<zs.length-1;zi++){const n=Math.ceil((zs[zi+1]-zs[zi])/10*clamp(Math.abs(P.westX(zs[zi+1])-P.westX(zs[zi]))/(zs[zi+1]-zs[zi])*2,1,5));for(let k=0;k<n;k++){const a=lerp(zs[zi],zs[zi+1],k/n),b=lerp(zs[zi],zs[zi+1],(k+1)/n),wa=P.westX(a),wb=P.westX(b),ea=P.eastX(a),eb=P.eastX(b);
   for(let xi=0;xi<xs.length-1;xi++){if(cover(xi,zi)||inPark((xs[xi]+xs[xi+1])/2,(a+b)/2))continue;const l=[Math.max(xs[xi],wa),Math.max(xs[xi],wb)],r=[Math.min(xs[xi+1],ea),Math.min(xs[xi+1],eb)];if(l[0]>=r[0]&&l[1]>=r[1])continue;
     const m=Math.max(1,Math.ceil((r[0]-l[0])/9));for(let q=0;q<m;q++){const X=(f,s)=>s?lerp(l[1],r[1],f):lerp(l[0],r[0],f),f0=q/m,f1=(q+1)/m;const A=[X(f0,1),b],D=[X(f1,1),b],E=[X(f1,0),a],F=[X(f0,0),a];const mx=(A[0]+E[0])/2,edge=Math.min(mx-P.westX((a+b)/2),P.eastX((a+b)/2)-mx)<9,nr=xi>0&&xi<xs.length-2;
       let pave=edge;const ox=mx<0?xs.filter(v=>v>mx)[0]:0;if(!edge&&(q===(mx<0?m-1:0)))pave=true;const V=v=>[v[0],G(v[0],v[1])+.15,v[1]];
       L.quad(V(A),V(D),V(E),V(F),pave?C('#9a9288'):C('#4d6b2c'),pave?9:3)}
     }}}
 addMesh(L.geo(),outdoor);
 // park surface painted from a plan: paths, lawns, lake edge
 const cv=document.createElement('canvas');cv.width=1024;cv.height=1280;const c=cv.getContext('2d'),sx=1024/(PARK.x1-PARK.x0),sz=1280/(PARK.z1-PARK.z0),X=x=>(x-PARK.x0)*sx,Z=z=>(z-PARK.z0)*sz;
 c.fillStyle='#4f7030';c.fillRect(0,0,1024,1280);const R=RNG(5);for(let i=0;i<260;i++){c.fillStyle=R.p(['#5b7a34','#46652b','#64803a','#55722f']);c.globalAlpha=.35;c.beginPath();c.ellipse(R()*1024,R()*1280,R.r(20,90),R.r(20,80),R()*3,0,7);c.fill()}c.globalAlpha=1;
 const xc=0,path=(pts,w,col='#a89a84')=>{c.strokeStyle=col;c.lineWidth=w*sx;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(X(pts[0][0]),Z(pts[0][1]));for(let i=1;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];c.quadraticCurveTo(X(a[0]),Z(a[1]),X((a[0]+b[0])/2),Z((a[1]+b[1])/2))}const q=pts[pts.length-1];c.lineTo(X(q[0]),Z(q[1]));c.stroke()};
 const z0=PARK.z0,z1=PARK.z1,x0=PARK.x0,x1=PARK.x1;c.fillStyle='#b5a68e';c.beginPath();c.ellipse(X(LAKE.x),Z(LAKE.z),(LAKE.rx+9)*sx,(LAKE.rz+9)*sz,0,0,7);c.fill();c.fillStyle='#5a5140';c.beginPath();c.ellipse(X(LAKE.x),Z(LAKE.z),(LAKE.rx+1)*sx,(LAKE.rz+1)*sz,0,0,7);c.fill();
 path([[x0,z1-60],[x0+60,z1-40],[xc,z1-60],[x1-50,z1-30],[x1,z1-70]],4);path([[x0,z0+60],[x0+80,z0+160],[xc-90,z0+210],[xc-80,z1-130],[xc-60,z1]],4);path([[x1,z0+80],[x1-90,z0+130],[x1-60,z0+250],[x1-50,z1-140],[x1-70,z1]],4);path([[x0+80,z0],[xc-20,z0+70],[xc+40,z0+150],[x1-60,z0+200],[x1,z0+230]],3.4);path([[x0,z0+260],[x0+90,z0+230],[xc,z0+225],[x1-60,z0+260]],3.4);
 c.strokeStyle='#8d8a84';c.lineWidth=5.5*sx*2;c.strokeRect(0,0,1024,1280);c.fillStyle='#b9ad99';c.beginPath();c.ellipse(X(xc),Z(z0+225),17*sx,17*sz,0,0,7);c.fill();
 const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;tx.flipY=false;
 const pg=new T.PlaneGeometry(1,1,60,76),pa=pg.attributes.position,uv=pg.attributes.uv,pn=pg.attributes.normal;for(let i=0;i<pa.count;i++){const u=pa.getX(i)+.5,v=.5-pa.getY(i),x=lerp(x0,x1,u),z=lerp(z0,z1,v);pa.setXYZ(i,x,G(x,z)+.15,z);uv.setXY(i,u,v)}pg.computeVertexNormals();pg.computeBoundingSphere();addMesh(pg,parkMat(tx));
 const PB=new Builder();for(const [a,b,d,e] of[[x0,z1,x1,z1],[x1,z0,x0,z0],[x1,z1,x1,z0],[x0,z0,x0,z1]])curb(PB,a,b,d,e,50);
 // fountain and stone outcrops (the bedrock showing through)
 {const fy=G(xc,z0+225)+.15,f=C('#b9b1a3');PB.cyl(xc,fy-.5,fy+.7,z0+225,6,6,28,f,1);PB.cyl(xc,fy+.7,fy+.72,z0+225,5.5,5.5,28,C('#1d3c44'),11);PB.cyl(xc,fy,fy+2.4,z0+225,.5,.35,10,f,1);PB.cyl(xc,fy+2.4,fy+2.8,z0+225,.4,2,16,f,1);PB.cyl(xc,fy+2.8,fy+4.6,z0+225,.25,.2,8,f,1);PB.cyl(xc,fy+4.6,fy+4.9,z0+225,.2,1,12,f,1);box(xc-5,fy-1,z0+221,xc+5,fy+.7,z0+229);
  const Q=RNG(9);for(const [rx,rz,k] of[[-95,z0+95,8],[70,z0+60,4],[-120,z1-190,4],[110,z0+190,4]])for(let i=0;i<k;i++){const a=Q()*6.3,q=Q.r(2,24),x=rx+Math.cos(a)*q,z=rz+Math.sin(a)*q,s=Q.r(2,5);PB.ball(x,G(x,z)+s*.05,z,s*1.5,s*.55,s,C('#6c6a68'),8,0,9,6)}}
 addMesh(PB.geo(),outdoor,{cast:true});
 const lk=new T.PlaneGeometry(2,2,190,130);lk.rotateX(-Math.PI/2);{const a=lk.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i);a.setXYZ(i,x*Math.sqrt(1-z*z/2),0,z*Math.sqrt(1-x*x/2))}}lk.scale(LAKE.rx+8,1,LAKE.rz+8);lk.translate(LAKE.x,LAKE.y-.35,LAKE.z);lk.computeBoundingSphere();addMesh(lk,waterMat(1));
 world.add(sheet);
}

// ---- buildings ----
const sheet_=()=>{const c=document.createElement('canvas');c.width=2048;c.height=4096;return c};let atlas=sheet_();let signN=0;const signIdx=new Map(),SIGNC=[['#1d2b24','#f1e4c3'],['#7a1f1c','#fff0d6'],['#14202e','#9fd3ff'],['#efe6d2','#5b2018'],['#1a1a1c','#ffd27a'],['#224a4a','#ffe9c9'],['#3c2a4a','#ffc9e6'],['#e9e4da','#1d3557']],FONTS=['700 40px Georgia,serif','700 38px "Arial Narrow",Arial,sans-serif','italic 700 40px Georgia,serif','800 36px Verdana,sans-serif','700 38px "Trebuchet MS",sans-serif'];
export function signSlot(txt,sty){const k=txt+'|'+(sty??'');if(signIdx.has(k))return signIdx.get(k);const i=signN++,x=(i%4)*512,y=Math.floor(i/4)*64,c=atlas.getContext('2d'),s=sty||SIGNC[i%SIGNC.length];c.fillStyle=s[0];c.fillRect(x,y,512,64);c.fillStyle=s[1];c.font=sty?'700 38px Helvetica,Arial,sans-serif':FONTS[i%FONTS.length];c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x+256,y+34,480);if(!sty){c.strokeStyle=s[1];c.globalAlpha=.5;c.lineWidth=2;c.strokeRect(x+5,y+5,502,54);c.globalAlpha=1}
 const r=[x/2048,1-(y+64)/4096,(x+512)/2048,1-y/4096];signIdx.set(k,r);return r}
export const signs={p:[],u:[],i:[]};
/** text panel; a = lower left corner, r = right vector (length = width) */
export function sign(txt,a,r,h,sty){const s=signSlot(txt,sty),k=signs.p.length/3;signs.p.push(a[0],a[1],a[2],a[0]+r[0],a[1],a[2]+r[1],a[0]+r[0],a[1]+h,a[2]+r[1],a[0],a[1]+h,a[2]);signs.u.push(s[0],s[1],s[2],s[1],s[2],s[3],s[0],s[3]);signs.i.push(k,k+1,k+2,k,k+2,k+3)}
export function flushSigns(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(signs.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(signs.u,2));g.setIndex(signs.i);g.computeVertexNormals();const t=new T.CanvasTexture(atlas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;addMesh(g,signMat(t));/* the next signs start a sheet of their own */self.signsUsed=(self.signsUsed||[]).concat(signN);atlas=sheet_();signN=0;signIdx.clear();signs.p.length=signs.u.length=signs.i.length=0}

const R=RNG(4242);
function tierWalls(F,b,t,ti){const st=b.style,col=C(b.col),S0=P.STY[st],top=t.y1-b.y-b.gh,crown=st===1&&ti===b.tiers.length-1&&b.top-b.y>95&&(b.special||b.id%3===0)?-(b.special?34:16):0;
  const y0=ti?t.y0:b.y+b.gh;for(const [xa,za,xb,zb] of[[t.x0,t.z1,t.x1,t.z1],[t.x1,t.z0,t.x0,t.z0],[t.x1,t.z1,t.x1,t.z0],[t.x0,t.z0,t.x0,t.z1]]){const L=Math.hypot(xb-xa,zb-za),bay=L/Math.max(1,Math.round(L/S0.bay));F.wall(xa,za,xb,zb,y0,t.y1,0,y0-b.y-b.gh,st,b.seed,bay,b.fh,col,b.id,b.plain?1:0,0,top,crown)}}
function cornice(O,x0,z0,x1,z1,y,c,k=.35,h=.7){O.box(x0-k,y-h,z0-k,x1+k,y,z0+.05,c,0,0,'');O.box(x0-k,y-h,z1-.05,x1+k,y,z1+k,c,0,0,'');O.box(x0-k,y-h,z0,x0+.05,y,z1,c,0,0,'');O.box(x1-.05,y-h,z0,x1+k,y,z1,c,0,0,'')}
function roof(ch,x0,z0,x1,z1,y,b,main){const O=ch.o,D=ch.d,rc=C(['#5c5853','#79746c','#8f887d','#4d4a48'][b.id%4]),pc=tint(C(b.col),.8);
  O.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],rc,4);const h=1,w=.3;O.box(x0,y,z0,x1,y+h,z0+w,pc);O.box(x0,y,z1-w,x1,y+h,z1,pc);O.box(x0,y,z0,x0+w,y+h,z1,pc);O.box(x1-w,y,z0,x1,y+h,z1,pc);
  box(x0,y,z0,x1,y+h,z0+w);box(x0,y,z1-w,x1,y+h,z1);box(x0,y,z0,x0+w,y+h,z1);box(x1-w,y,z0,x1,y+h,z1);
  if(!main)return;const W=x1-x0,Z=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;if(W<6||Z<6)return;
  // stair and lift housing with a door
  const bx=x0+W*.62,bz=z0+Z*.3;b.hut=[bx,bz];O.box(bx-1.6,y,bz-1.6,bx+1.6,y+2.9,bz+1.6,pc,b.style===0?2:0);D.box(bx-.55,y,bz+1.6,bx+.55,y+2.1,bz+1.66,C('#4a4f52'),5);box(bx-1.6,y,bz-1.6,bx+1.6,y+2.9,bz+1.6);
  const prewar=[0,1,4,7].includes(b.style);
  if(prewar&&b.top-b.y>16&&b.top-b.y<150&&W>8&&R.c(.62)){const r=R.r(1.5,2.1),tx=x0+W*.28,tz=z0+Z*.65,q=2.6+R()*1.5,wood=C(R.p(['#6b4a33','#5a4030','#7a6048']));for(const [i,j] of[[-1,-1],[1,-1],[1,1],[-1,1]])O.box(tx+i*r*.65-.1,y,tz+j*r*.65-.1,tx+i*r*.65+.1,y+q,tz+j*r*.65+.1,C('#2c2a28'),5);O.box(tx-r*.8,y+q-.2,tz-r*.8,tx+r*.8,y+q,tz+r*.8,C('#2c2a28'),5,0,'');O.cyl(tx,y+q,y+q+r*2,tz,r,r*.96,14,wood,6);O.cyl(tx,y+q+r*2,y+q+r*2.7,tz,r*1.08,.05,14,C('#3b3836'),5);for(let k=1;k<5;k++)D.cyl(tx,y+q+r*.4*k,y+q+r*.4*k+.05,tz,r*1.02,r*1.02,14,C('#222'),5,0,false);box(tx-r,y,tz-r,tx+r,y+q+r*2.2,tz+r)}
  const m=Math.min(2,Math.floor(W*Z/260));for(let k=0;k<m;k++){const w=R.r(.9,2.4),d=R.r(.9,2),hh=R.r(.8,1.7),x=R.r(x0+2,x1-2),z=R.r(z0+2,z1-2);if(Math.abs(x-bx)<3.4&&Math.abs(z-bz)<3.4)continue;O.box(x-w/2,y+.25,z-d/2,x+w/2,y+hh,z+d/2,C(R.p(['#9a9c9b','#7d807f','#b3b1aa'])),5);D.cyl(x,y+hh,y+hh+.12,z,Math.min(w,d)*.36,Math.min(w,d)*.36,10,C('#26282a'),5);box(x-w/2,y,z-d/2,x+w/2,y+hh,z+d/2)}
  if(W*Z>420&&b.top-b.y>50){const w=W*.4,d=Z*.36,hh=R.r(3.5,6);O.box(cx-w/2,y,z0+Z*.62-d/2+1.5,cx+w/2,y+hh,z0+Z*.62+d/2,tint(pc,.7),2);{const a=cx-w/2,e=cx+w/2,u=z0+Z*.62-d/2+1.5,v=z0+Z*.62+d/2,k=C('#3b3f40'),g=C('#8d9391'),n=Math.floor(w/3.2);O.box(a-.12,y+hh,u-.12,e+.12,y+hh+.18,v+.12,tint(pc,.95));for(const [zz,s] of[[u,-1],[v,1]])for(let i=0;i<n;i++){const X=a+(i+.5)*w/n;if(i%3===1){D.box(X-.5,y,zz,X+.5,y+2.1,zz+s*.05,C('#5a6468'),5,0,'');D.box(X-.6,y+2.1,zz,X+.6,y+2.2,zz+s*.3,k,5,0,'');D.box(X-.14,y+2.35,zz,X+.14,y+2.5,zz+s*.12,C('#ffd9a0'),10,2,'')}else{D.box(X-.95,y+1,zz,X+.95,y+2.5,zz+s*.04,k,5,0,'');for(let q=0;q<9;q++)D.box(X-.9,y+1.08+q*.155,zz,X+.9,y+1.15+q*.155,zz+s*.1,g,5,0,'')}}for(const X of[a,e])for(let q=0;q<3;q++)D.cyl(X+(X===a?-.1:.1),y,y+hh,u+.6+q*.28,.05,.05,8,k,5,0,false)}box(cx-w/2,y,z0+Z*.62-d/2+1.5,cx+w/2,y+hh,z0+Z*.62+d/2);
   if(b.top-b.y>140){O.cyl(cx,y+hh,y+hh+R.r(14,30),z0+Z*.62,.3,.06,6,C('#a9a9a9'),5);O.box(cx-.25,y+hh+13,z0+Z*.62-.25,cx+.25,y+hh+13.5,z0+Z*.62+.25,C('#ff2a1a'),14,4)}}
  // copper pyramid crowns, as on several prewar towers in the reference pictures
  if(b.style===1&&!b.special&&b.top-b.y>70&&b.id%4===1&&W<34){const hh=Math.min(W,Z)*.62,cc=C(b.id%8===1?'#4f9a83':'#c9a03c');const i=1.4;for(const q of[[[x0+i,z1-i],[x1-i,z1-i]],[[x1-i,z0+i],[x0+i,z0+i]],[[x1-i,z1-i],[x1-i,z0+i]],[[x0+i,z0+i],[x0+i,z1-i]]])O.quad([q[0][0],y+2,q[0][1]],[q[1][0],y+2,q[1][1]],[cx,y+hh+2,cz],[cx,y+hh+2,cz],cc,b.id%8===1?0:13);O.box(x0+i,y,z0+i,x1-i,y+2,z1-i,pc);box(x0+i,y,z0+i,x1-i,y+hh*.5,z1-i);O.cyl(cx,y+hh+1.5,y+hh+6,cz,.3,.03,6,cc,5);b.hut=null}
}
function fireEscape(D,b,f){const c=C('#26241f'),w=3.4,x=b.W*.5-1.7+(b.W>12?-3:0);const Q=(a,y,z)=>{const p=f(a,z);return[p[0],y,p[1]]};const bx=(a0,y0,z0,a1,y1,z1)=>{const p=f(a0,z0),q=f(a1,z1);D.box(p[0],y0,p[1],q[0],y1,q[1],c,5,0,'')};
  const n=Math.floor((b.top-b.y-b.gh)/b.fh);for(let k=0;k<n;k++){const y=b.y+b.gh+k*b.fh+.3;{const so=(a0,y0,z0,a1,y1,z1)=>{const p=f(a0,z0),q=f(a1,z1);box(Math.min(p[0],q[0]),y0,Math.min(p[1],q[1]),Math.max(p[0],q[0]),y1,Math.max(p[1],q[1]))};so(x,y-.05,-1.1,x+w,y+.06,0);so(x,y,-1.1,x+w,y+.95,-1.04)}bx(x,y,-1.1,x+w,y+.06,0);bx(x,y+.9,-1.1,x+w,y+.95,-1.06);bx(x,y+.48,-1.1,x+w,y+.51,-1.06);bx(x,y+.9,-1.1,x+.04,y+.95,0);bx(x+w-.04,y+.9,-1.1,x+w,y+.95,0);for(let j=0;j<=6;j++)bx(x+j*w/6-.02,y,-1.1,x+j*w/6+.02,y+.95,-1.06);
   for(const e of[.1,w-.1]){D.beam(Q(x+e,y-.02,-1.02),Q(x+e,y-.62,0),.045,c,5);bx(x+e-.02,y+.46,-1.08,x+e+.02,y+.5,0)}/* brackets hold it to the wall, the lowest one has a ladder pulled up */if(!k){for(const e of[0,.42])D.beam(Q(x+.5+e,y+.95,-1.16),Q(x+.5+e,y-1.7,-1.16),.035,c,5);for(let i=0;i<9;i++)D.beam(Q(x+.5,y-1.6+i*.29,-1.16),Q(x+.92,y-1.6+i*.29,-1.16),.025,c,5)}
   if(k<n-1){const s=k%2;for(let i=1;i<11;i++){const u=i/11,X=lerp(x+(s?w-.4:.4),x+(s?.6:w-.6),u),yy=y+u*b.fh;bx(X-.1,yy-.02,-.75,X+.1,yy+.01,-.35)}D.beam(Q(x+(s?w-.4:.4),y+.85,-.77),Q(x+(s?.6:w-.6),y+b.fh+.85,-.77),.035,c,5);D.beam(Q(x+(s?w-.4:.4),y,-.75),Q(x+(s?.6:w-.6),y+b.fh,-.75),.09,c,5);D.beam(Q(x+(s?w-.4:.4),y,-.35),Q(x+(s?.6:w-.6),y+b.fh,-.35),.09,c,5)}}}
export function building(b){if(b.old){addMesh(oldWarehouse(b,box),outdoor,{cast:true});return}const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,ch=chunk(cx,cz),F=ch.f,O=ch.o,D=ch.d,col=C(b.col),st=b.style,S0=P.STY[st];
 if(b.poly){const q=polyArea(b.poly)>0?b.poly:[...b.poly].reverse(),t=b.tiers[0],g=b.y+b.gh;b.poly=q;
  for(let i=0;i<q.length;i++){const e=q[i],a=q[(i+1)%q.length],L=Math.hypot(e[0]-a[0],e[1]-a[1]);if(L<.3)continue;const bay=L/Math.max(1,Math.round(L/S0.bay));F.wall(a[0],a[1],e[0],e[1],g,t.y1,0,0,st,b.seed,bay,b.fh,col,b.id,0,0,t.y1-g,0);F.wall(a[0],a[1],e[0],e[1],b.y-2.5,b.y,0,-2.5,st,b.seed,bay,b.gh,tint(col,.7),b.id,1,0,99,b.gh);F.wall(a[0],a[1],e[0],e[1],b.y,g,0,0,st,b.seed,L/Math.max(1,Math.round(L/4)),b.gh,col,b.id,L>5?3:1,0,99,b.gh)}
  const c=tint(col,.85);for(let i=1;i<q.length-1;i++)O.quad([q[0][0],t.y1,q[0][1]],[q[i+1][0],t.y1,q[i+1][1]],[q[i][0],t.y1,q[i][1]],[q[i][0],t.y1,q[i][1]],C('#4a4743'),4);
  const o=insetPoly(q,-.0);for(let i=0;i<q.length;i++){const a=q[i],e=q[(i+1)%q.length];O.beam([a[0],t.y1-.1,a[1]],[e[0],t.y1-.1,e[1]],.7,c)}
  solid({x0:b.x0,z0:b.z0,x1:b.x1,z1:b.z1,y0:b.y-3,y1:t.y1,poly:q});return}
 const f=P.frame(b),q=P.frame(b);
 // skirt below the ground floor, for sloping sites
 const sides=[[b.x0,b.z1,b.x1,b.z1,0],[b.x1,b.z0,b.x0,b.z0,1],[b.x1,b.z1,b.x1,b.z0,2],[b.x0,b.z0,b.x0,b.z1,3]];
 for(const [xa,za,xb,zb,sd] of sides){const L=Math.hypot(xb-xa,zb-za),bay=L/Math.max(1,Math.round(L/S0.bay));F.wall(xa,za,xb,zb,b.y-3,b.y,0,-3,st,b.seed,bay,b.gh,tint(col,.75),b.id,1,0,99,b.gh);
  if(sd===b.dir&&!b.enter&&L>5){/* a shut front door in the middle: plain wall behind it, the windows keep to either side */const d=1.42,h=L/2-d,at=u=>[lerp(xa,xb,u/L),lerp(za,zb,u/L)],home=b.type==='home',e=.004;for(const [u0,u1,k] of[[0,L/2-d,home?h<1.5?1:4:3],[L/2-d,L/2+d,1],[L/2+d,L,home?h<1.5?1:4:3]]){const a=at(u0-e),q=at(u1+e),n=Math.max(1,Math.round(h/(home?2.6:3)));F.wall(a[0],a[1],q[0],q[1],b.y-e,b.y+b.gh+e,0,0,st,b.seed,k===1?bay:h/n,b.gh,col,b.id,k,0,99,b.gh)}}
  else if(sd!==b.dir||!b.enter){const front=sd===b.dir;F.wall(xa,za,xb,zb,b.y,b.y+b.gh,0,0,st,b.seed,front?L/Math.max(1,Math.round(L/4)):bay,b.gh,col,b.id,front&&b.type!=='home'?3:L>6?4:1,0,99,b.gh)}}
 if(b.enter){ // a real front: wall with openings, panes, frames and a doorway you can walk through
  const o=P.front(b);b.fr=o;let w=[[0,0,b.W,b.gh]];w=rectSub(w,[o.door.x0,0,o.door.x1,o.door.y1]);for(const g of o.glass)w=rectSub(w,g);
  const shopc=b.type==='home'||b.special||b.type==='apts'?col:tint(C(['#2d3a36','#4a2320','#23303f','#5b5347','#2b2b2d','#6a5a3c','#3d2f45'][b.id%7]),1);
  /* every piece laps over the next by a few millimetres, or light comes through the joints */const lp=.005;for(const r of w){const a=f(r[0]-lp,0),e=f(r[2]+lp,0);F.wall(a[0],a[1],e[0],e[1],b.y+r[1]-lp,b.y+r[3]+lp,r[0]-lp,r[1]-lp,st,b.seed,b.W,b.gh,r[1]<3&&b.type!=='home'?shopc:col,b.id,1,0,99,b.gh)}
  for(const g of o.glass){const a=f(g[0],0),e=f(g[2],0);F.wall(a[0],a[1],e[0],e[1],b.y+g[1],b.y+g[3],0,0,st,b.seed+g[0]*.001,b.W,b.gh,col,b.id,2,g[2]-g[0],99,g[3]-g[1])}
  const X=(x0,y0,z0,x1,y1,z1,c,m,e)=>{const p=f(x0,z0),k=f(x1,z1);D.box(p[0],b.y+y0,p[1],k[0],b.y+y1,k[1],c,m,e,'')};b.X=null;const fc=b.type==='home'?C('#d8d2c4'):C(b.special?'#8a6d34':'#22211f'),d=o.door;
  for(const x of[d.x0-.1,d.x1])X(x,0,-.06,x+.1,d.y1+.1,.3,fc,5);X(d.x0-.1,d.y1,-.06,d.x1+.1,d.y1+.1,.3,fc,5);X(d.x0,-.02,-.5,d.x1,.015,.3,C('#4a443c'),0);
  for(const g of o.glass){X(g[0]-.06,g[1]-.06,-.03,g[2]+.06,g[1],.1,fc,5);X(g[0]-.06,g[3],-.03,g[2]+.06,g[3]+.06,.1,fc,5);X(g[0]-.06,g[1],-.03,g[0],g[3],.1,fc,5);X(g[2],g[1],-.03,g[2]+.06,g[3],.1,fc,5)}
  // lamps either side of every door that opens
  for(const x of[d.x0-.32,d.x1+.32]){X(x-.08,2.05,-.2,x+.08,2.45,-.04,C('#ffc37a'),10,2.6);X(x-.1,2.45,-.22,x+.1,2.5,0,C('#1c1c1c'),5)}
  if(o.roll){/* the roller door of the closed workshop, its sign, and the marks of years of parking in front of it */const [x0,,x1,h]=o.roll,m=C('#5d6266'),r2=RNG(31);for(let y=.06;y<h;y+=.115){const k=.80+.3*r2();X(x0,y,-.07,x1,y+.085,.02,tint(m,k),5);X(x0,y+.085,-.04,x1,y+.115,.02,tint(m,.42),5)}X(x0-.16,0,-.16,x0,h+.1,.05,C('#26282b'),5);X(x1,0,-.16,x1+.16,h+.1,.05,C('#26282b'),5);X(x0-.16,h,-.34,x1+.16,h+.42,.05,C('#303336'),5);X(x0,.0,-.09,x1,.12,.0,C('#1d1e20'),5);X((x0+x1)/2-.18,.13,-.12,(x0+x1)/2+.18,.17,-.07,C('#a9adb0'),5);
   const S=(t,x,y,w,q)=>{const a=f(x,-q),e=f(x+w,-q);sign(t,[a[0],b.y+y,a[1]],[e[0]-a[0],e[1]-a[1]],w/8,t==='CLOSED'?['#e6e1d2','#8f2119']:t==='NO PARKING'?['#d9d5c8','#24262a']:['#1b1d1f','#b9a16a'])};S('ACE CYCLE REPAIR',x0+.6,h+.0,4.2-.0,.36);S('NO PARKING',(x0+x1)/2-.8,1.55,1.6,.10);S('CLOSED',o.glass[1][0]+.5,2.2,.9,.03)}
  if(b.name){const big=b.special?1.3:1,w=b.type==='church'?4.4:Math.min(b.W-1,b.special?16:clamp(b.name.length*.42,4.4,8)),h=w/8,y=b.y+(b.gh+o.top)/2-h/2+.06,a=f(b.W/2-w/2,-.16),e=f(b.W/2+w/2,-.16);sign(b.name,[a[0],y,a[1]],[e[0]-a[0],e[1]-a[1]],h);X(b.W/2-w/2-.05,y-b.y-.05,-.14,b.W/2+w/2+.05,y-b.y+h+.05,0,C('#171717'),5);
   if(!b.special&&b.type!=='office'&&b.type!=='bank'&&b.type!=='apts'&&b.id%2){const ac=C(['#7c2422','#1f4d3a','#1f3657','#b98a2f','#3a3a3c'][b.id%5]),x0=o.rx+.3,x1=o.rx+o.rw-.3,p=[f(x0,-1.5),f(x1,-1.5),f(x1,-.02),f(x0,-.02)],yy=b.y+o.top;const A=(i,y)=>[p[i][0],y,p[i][1]];if(o.top+.05<y-b.y+1){const n=Math.round((x1-x0)/.6);for(let k=0;k<n;k++){const u=k/n,v=(k+1)/n,L=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];const c=k%2?ac:C('#d9d2c4');D.quad(L(A(0,yy-.35),A(1,yy-.35),u),L(A(0,yy-.35),A(1,yy-.35),v),L(A(3,yy+.12),A(2,yy+.12),v),L(A(3,yy+.12),A(2,yy+.12),u),c);D.quad(L(A(0,yy-.6),A(1,yy-.6),u),L(A(0,yy-.6),A(1,yy-.6),v),L(A(0,yy-.35),A(1,yy-.35),v),L(A(0,yy-.35),A(1,yy-.35),u),c)}}}}
  if(b.type==='hotel'||b.type==='tower'||b.type==='apts'&&!b.stoop){const w=b.type==='tower'?5:1.7;X(b.W/2-w,2.95,-3.4,b.W/2+w,3.2,0,b.type==='apts'?C('#1f3a33'):C('#8a6d34'),5);X(b.W/2-w,2.93,-3.4,b.W/2+w,2.95,0,C('#ffd9a0'),10,1.4);{const p=f(b.W/2-w,-3.4),q=f(b.W/2+w,0);box(Math.min(p[0],q[0]),b.y+2.93,Math.min(p[1],q[1]),Math.max(p[0],q[0]),b.y+3.2,Math.max(p[1],q[1]))}for(const s of[-1,1]){const p=f(b.W/2+s*w,-3.3);box(p[0]-.07,b.y-1,p[1]-.07,p[0]+.07,b.y+2.95,p[1]+.07)}for(const s of[-1,1])X(b.W/2+s*w-.05-(s>0?.1:0),0,-3.35,b.W/2+s*w+.05,2.95,-3.25,C('#a88c4c'),5)}
  if([0,2.6].length&&(['museum','cityhall','library'].includes(b.special))){const n=8,H=b.gh+b.fh*2;for(let k=0;k<n;k++){const x=lerp(6,b.W-6,k/(n-1));if(Math.abs(x-b.W/2)<2.4)continue;const p=f(x,-1.6);O.cyl(p[0],b.y,b.y+H,p[1],.75,.62,16,C('#d8cfbc'),0);O.box(p[0]-.95,b.y,p[1]-.95,p[0]+.95,b.y+.4,p[1]+.95,C('#cfc6b3'));box(p[0]-.8,b.y,p[1]-.8,p[0]+.8,b.y+H,p[1]+.8)}
   const a=f(3,-2.7),e=f(b.W-3,0);O.box(a[0],b.y+H,a[1],e[0],b.y+H+1.8,e[1],C('#d3c9b5'),0,0,'');const m=f(b.W/2,-2.7),y=b.y+H+1.8;O.quad([a[0],y,a[1]],[e[0],y,a[1]],[m[0],y+4.5,a[1]],[m[0],y+4.5,a[1]],C('#cdc3ae'))}
  solid({x0:b.x0,z0:b.z0,x1:b.x1,z1:b.z1,y0:b.y-3,y1:b.y+b.gh,b})
 }else box(b.x0,b.y-3,b.z0,b.x1,b.y+b.gh,b.z1);
 if(b.special==='glasstower'){glassTower(b,ch);return}
 const top=b.tiers.length-1;b.tiers.forEach((t,i)=>{tierWalls(F,b,t,i);box(t.x0,i?t.y0:b.y+b.gh,t.z0,t.x1,t.y1,t.z1);
  const n=b.tiers[i+1];if(n){O.quad([t.x0,t.y1,t.z1],[t.x1,t.y1,t.z1],[t.x1,t.y1,t.z0],[t.x0,t.y1,t.z0],C('#5d5952'),4);const pc=tint(col,.85),k=.35;O.box(t.x0,t.y1,t.z0,t.x1,t.y1+.9,t.z0+k,pc);O.box(t.x0,t.y1,t.z1-k,t.x1,t.y1+.9,t.z1,pc);O.box(t.x0,t.y1,t.z0,t.x0+k,t.y1+.9,t.z1,pc);O.box(t.x1-k,t.y1,t.z0,t.x1,t.y1+.9,t.z1,pc);box(t.x0,t.y1,t.z0,t.x1,t.y1+.9,t.z0+k);box(t.x0,t.y1,t.z1-k,t.x1,t.y1+.9,t.z1);box(t.x0,t.y1,t.z0,t.x0+k,t.y1+.9,t.z1);box(t.x1-k,t.y1,t.z0,t.x1,t.y1+.9,t.z1)}
  else if(b.special!=='tower')(b.roofer||roof)(ch,t.x0,t.z0,t.x1,t.z1,t.y1,b,true)});
 const t=b.tiers[0];if([0,4,7].includes(st)&&!b.roofer)cornice(D,t.x0,t.z0,t.x1,t.z1,t.y1+.2,st===0?C(b.id%2?'#5d6b5a':'#6e5644'):tint(col,.9),.45,.9);
 if(st!==3&&st!==5&&b.type!=='home')cornice(D,b.x0,b.z0,b.x1,b.z1,b.y+b.gh+.12,tint(col,.85),.12,.3);
 if(st===0&&b.top-b.y>13&&b.top-b.y<34&&b.id%5<3)fireEscape(ch.e,b,f);
 if(b.type==='home'&&!b.raise){for(const s of[-1,1]){const p=f(b.W/2+s*2.2,-1.2);ch.e.box(p[0]-.9,b.y-.6,p[1]-.4,p[0]+.9,b.y+.35,p[1]+.4,C('#6b655c'),0);box(p[0]-.9,b.y-.6,p[1]-.4,p[0]+.9,b.y+.75,p[1]+.4);for(let q=0;q<9;q++){const a=q*2.4+b.id,u=((q*37+b.id*13)%100)/100;ch.e.ball(p[0]+Math.cos(a)*.62*u+(q%3-1)*.32,b.y+.45+.22*((q*53)%10)/10,p[1]+Math.sin(a)*.2,.26+.1*u,.24+.08*u,.24,C(['#33492a','#2a3f24','#435a33'][q%3]),7,0,8,6)}}}
 if(b.special==='tower')spire(b,ch)}
function spire(b,ch){const O=ch.o,t=b.tiers[b.tiers.length-1],cx=(t.x0+t.x1)/2,cz=(t.z0+t.z1)/2;let y=t.y1;const c=C(b.col),m=C('#b9b7b0');O.quad([t.x0,y,t.z1],[t.x1,y,t.z1],[t.x1,y,t.z0],[t.x0,y,t.z0],C('#5d5952'),4);
 for(const [w,h] of[[9.5,3],[7.5,2.6],[6,2.2]]){O.box(cx-w,y,cz-w*.75,cx+w,y+h,cz+w*.75,c);box(cx-w,y,cz-w*.75,cx+w,y+h,cz+w*.75);y+=h}
 O.cyl(cx,y,y+17,cz,3.6,3,16,m,5);for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4,X=cx+Math.cos(a)*3.6,Z=cz+Math.sin(a)*3.6;O.box(X-.7,y,Z-.7,X+.7,y+14,Z+.7,m,5);const A=k*Math.PI/2;O.box(cx+Math.cos(A)*3.4-.5,y+1,cz+Math.sin(A)*3.4-.5,cx+Math.cos(A)*3.4+.5,y+13,cz+Math.sin(A)*3.4+.5,C('#ffcf86'),10,3.4)}
 box(cx-3.6,y,cz-3.6,cx+3.6,y+17,cz+3.6);y+=17;O.cyl(cx,y,y+2.5,cz,3.6,3.6,20,C('#ffd896'),10,2.2);O.cyl(cx,y+2.5,y+5.5,cz,3.4,1.2,20,m,5);y+=5.5;O.cyl(cx,y,y+20,cz,1,.6,8,m,5);for(let k=0;k<6;k++)O.cyl(cx,y+2+k*3,y+2.5+k*3,cz,1.5,1.5,10,C('#fff0d0'),10,2.4);O.cyl(cx,y+20,y+44,cz,.45,.08,6,m,5);O.ball(cx,y+44,cz,.6,.6,.6,C('#ff2a1a'),14,5);b.tip=y+44}
function glassTower(b,ch){ // square base twisting to a square turned 45 degrees: eight tall triangles
 const F=ch.f,cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,r=(b.x1-b.x0)/2,g=b.y+b.gh,p=b.y+24,H=b.y+262,col=C(b.col);for(const [a,c,d,e] of[[-1,1,1,1],[1,-1,-1,-1],[1,1,1,-1],[-1,-1,-1,1]])F.wall(cx+a*r,cz+c*r,cx+d*r,cz+e*r,g,p,0,0,3,b.seed,2,b.fh,col,b.id,0,0,99,0);
 const bt=[[-1,1],[1,1],[1,-1],[-1,-1]].map(a=>[cx+a[0]*r,p,cz+a[1]*r]),tp=[[0,1],[1,0],[0,-1],[-1,0]].map(a=>[cx+a[0]*r,H,cz+a[1]*r]);
 const tri=(A,Bq,D)=>{const k=F.p.length/3,ux=Bq[0]-A[0],uy=Bq[1]-A[1],uz=Bq[2]-A[2],vx=D[0]-A[0],vy=D[1]-A[1],vz=D[2]-A[2];let n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];const L=Math.hypot(...n);n=n.map(v=>v/L);const tl=Math.hypot(n[0],n[2]);for(const q of[A,Bq,D]){F.p.push(...q);F.n.push(...n);F.u.push(((q[0]-cx)*n[2]-(q[2]-cz)*n[0])/tl+60,q[1]-g);F.a.push(3,b.seed,1.9,b.fh);F.b.push(...col,b.id);F.c.push(0,0,999,0)}F.i.push(k,k+1,k+2)};
 for(let i=0;i<4;i++){tri(bt[i],bt[(i+1)%4],tp[i]);tri(tp[i],bt[(i+1)%4],tp[(i+1)%4])}
 const O=ch.o;O.quad([tp[0][0],H,tp[0][2]],[tp[1][0],H,tp[1][2]],[tp[2][0],H,tp[2][2]],[tp[3][0],H,tp[3][2]],C('#4b5256'),4);O.cyl(cx,H,H+3,cz,9,9,24,C('#aab2b5'),5);O.cyl(cx,H+3,H+60,cz,1.1,.12,8,C('#c4c9ca'),5);O.ball(cx,H+60,cz,.8,.8,.8,C('#ff2a1a'),14,5);
 b.top=H;box(b.x0,g,b.z0,b.x1,p,b.z1);const n=8;for(let k=0;k<n;k++){const y0=lerp(p,H,k/n),y1=lerp(p,H,(k+1)/n),f=1-.5*(k/n);const poly=[];const t=k/n;for(let i=0;i<4;i++){const a=bt[i],e=bt[(i+1)%4],q=tp[(i+3)%4],w=tp[i];poly.push([lerp(a[0],q[0],t),lerp(a[2],q[2],t)],[lerp(a[0],w[0],t),lerp(a[2],w[2],t)])}const hull=polyArea(poly)>0?poly:poly.reverse();solid({x0:b.x0,z0:b.z0,x1:b.x1,z1:b.z1,y0,y1,poly:hull.filter((v,i)=>{const n=hull[(i+1)%hull.length];return Math.hypot(v[0]-n[0],v[1]-n[1])>.2})})}}
export function site(b){ // a tower under construction with a crane, as in the second reference picture
 const ch=chunk((b.x0+b.x1)/2,(b.z0+b.z1)/2),O=ch.o,x0=b.x0+10,x1=b.x0+44,z0=b.z0+10,z1=b.z0+44,y=G(x0,z0),st=C('#7a4a34'),cn=C('#8d8982'),nF=22,fh=4;
 for(let k=1;k<=nF;k++){const Y=y+k*fh;if(k<nF-4)O.box(x0-.4,Y-.3,z0-.4,x1+.4,Y,z1+.4,cn,1,0,'');else for(let i=0;i<=4;i++){const x=lerp(x0,x1,i/4),z=lerp(z0,z1,i/4);O.box(x-.15,Y-.4,z0,x+.15,Y,z1,st,0,0,'');O.box(x0,Y-.4,z-.15,x1,Y,z+.15,st,0,0,'')}if(k<nF-4)box(x0,Y-.3,z0,x1,Y,z1);if(k<nF-6&&k%2)for(const s of[0,1])O.box(x0,Y-3.4,s?z1:z0-.05,x1,Y-.3,(s?z1:z0)+.05,C(k%4===1?'#2f5f8a':'#c9722c'),0,0,'')}
 for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){const x=lerp(x0,x1,i/4),z=lerp(z0,z1,j/4);O.box(x-.3,y-1,z-.3,x+.3,y+nF*fh+2,z+.3,st);box(x-.3,y-1,z-.3,x+.3,y+nF*fh+2,z+.3)}
 const cx=x1+5,cz=(z0+z1)/2,H=y+122,r=C('#c8372b'),lat=(a,e,w)=>{const d=[e[0]-a[0],e[1]-a[1],e[2]-a[2]],L=Math.hypot(...d),n=Math.round(L/w),vert=Math.abs(d[1])>L*.9,o=[[-1,-1],[1,-1],[1,1],[-1,1]].map(q=>vert?[q[0]*w/2,0,q[1]*w/2]:[0,q[0]*w/2,q[1]*w/2]);const at=(t,k)=>[a[0]+d[0]*t+o[k][0],a[1]+d[1]*t+o[k][1],a[2]+d[2]*t+o[k][2]];for(let k=0;k<4;k++){O.beam(at(0,k),at(1,k),.2,r);for(let i=0;i<n;i++)O.beam(at(i/n,k),at((i+1)/n,(k+1)%4),.09,r)}};
 lat([cx,y,cz],[cx,H,cz],2);lat([cx-16,H,cz],[cx+4,H,cz],1.6);lat([cx,H,cz],[cx-46,H+18,cz],1.5);O.box(cx+2,H-2.5,cz-1.5,cx+8,H,cz+1.5,cn,1,0,'');O.box(cx-1.4,H-3,cz+1,cx+1.4,H-.4,cz+3.2,C('#e9e3d2'),0,0,'');O.beam([cx-44,H+17,cz],[cx-44,H-30,cz],.08,C('#222'));O.ball(cx-46,H+19,cz,.5,.5,.5,C('#ff2a1a'),14,5);box(cx-1,y,cz-1,cx+1,H,cz+1);
 const g=C('#3c6a4a');for(const w of[[b.x0+1,b.z0+1,b.x1-1,b.z0+1.15],[b.x0+1,b.z1-1.15,b.x1-1,b.z1-1],[b.x0+1,b.z0+1,b.x0+1.15,b.z1-1],[b.x1-1.15,b.z0+1,b.x1-1,b.z1-1]]){O.box(w[0],y-1,w[1],w[2],y+2.6,w[3],g,6);box(w[0],y-1,w[1],w[2],y+2.6,w[3])}}
// ---- far shores, bridge, harbour ----
/** height of the road from Citadel Ave over the river to the other side */export const bridgeY={f:x=>G(x,302)};
/** the end of a bridge: from the deck at x0 over the first 26 metres on piers, then down to the street at x1 between walls with blind arches. Runs east or west */
function viaduct(O,x0,x1,z,w,ya,yb,c){const f=x1>x0?1:-1,h=x=>lerp(ya,yb,(x-x0)/(x1-x0)),open=x0+f*26,n=30,dark=C('#2a2826'),br=C('#7d5a48'),qd=(a,b,d,e,k,m)=>f>0?O.quad(a,b,d,e,k,m):O.quad(b,a,e,d,k,m);ramps.push(f>0?{x0,x1,z0:z-w,z1:z+w,axis:'x',a:ya,b:yb}:{x0:x1,x1:x0,z0:z-w,z1:z+w,axis:'x',a:yb,b:ya});
 // Put a segment boundary exactly at the abutment on either approach.
 // Rounding to the nearest road segment left a slit above the gate.
 const count=Math.round(n*(open-x0)/(x1-x0));
 const edge=i=>i<=count?lerp(x0,open,i/count):lerp(open,x1,(i-count)/(n-count));
 for(let i=0;i<n;i++){const a=edge(i),b=edge(i+1),A0=Math.min(a,b),B0=Math.max(a,b),p=h(a),q=h(b),lo=i<count;qd([a,p,z+w],[b,q,z+w],[b,q,z-w],[a,p,z-w],C('#33333a'),4);if(lo)qd([a,p-1.3,z-w-.3],[b,q-1.3,z-w-.3],[b,q-1.3,z+w+.3],[a,p-1.3,z+w+.3],c,1);box(A0,lo?q-1.3:Math.min(G(a,z),G(b,z))-2,z-w,B0,Math.min(p,q)-.06,z+w);
  for(const s of[-1,1]){const e=z+s*w,o=e+s*.3,ga=lo?p-1.3:G(a,e)-1,gb=lo?q-1.3:G(b,e)-1,Q=(A,B,D,E,k,m)=>s*f>0?O.quad(A,B,D,E,k,m):O.quad(B,A,E,D,k,m);Q([a,ga,o],[b,gb,o],[b,q+1,o],[a,p+1,o],lo?c:br,lo?1:2);Q([b,q-.1,e],[a,p-.1,e],[a,p+1,e],[b,q+1,e],c,1);Q([a,p+1,o],[b,q+1,o],[b,q+1,e],[a,p+1,e],c,1);Q([a,p-.4,o+s*.1],[b,q-.4,o+s*.1],[b,q-.05,o+s*.1],[a,p-.05,o+s*.1],c,0);Q([a,p-.05,o+s*.1],[b,q-.05,o+s*.1],[b,q-.05,o],[a,p-.05,o],c,0);Q([b,q-.4,o+s*.1],[a,p-.4,o+s*.1],[a,p-.4,o],[b,q-.4,o],c,0);box(A0,lo?q-1.3:G(a,e)-2,Math.min(e,o),B0,Math.max(p,q)+1,Math.max(e,o));
   if(!lo&&i%3===1&&p-ga>4.2){const m=(a+b)/2,g=G(m,o)+.1,t=h(m)-1.5-g,r=2.3,y=g+Math.max(.6,t-r);const k=o+s*.03,X=u=>m+f*u;Q([X(-r),g,k],[X(r),g,k],[X(r),y,k],[X(-r),y,k],dark,2);for(let j=0;j<8;j++){const u=j/8*Math.PI,v=(j+1)/8*Math.PI,l=Math.min(r,t-(y-g)),cu=Math.cos(u),cv=Math.cos(v),su=Math.sin(u),sv=Math.sin(v);Q([X(cu*r),y+su*l,k],[X(cv*r),y+sv*l,k],[m,y,k],[m,y,k],dark,2);Q([X(cu*(r+.4)),y+su*(l+.4),k+s*.05],[X(cv*(r+.4)),y+sv*(l+.4),k+s*.05],[X(cv*r),y+sv*l,k+s*.05],[X(cu*r),y+su*l,k+s*.05],c,0)}}}}
 /* brick piers with a cap of stone, and a beam of stone from one to the other */for(const d of[3,21]){const x=x0+f*d,y=h(x+f*1.3)-1.3;for(const s of[-1,1]){const e=z+s*(w-1.2);O.box(x-1.1,G(x,e)-2,e-1.1,x+1.1,y-.7,e+1.1,br,2);O.box(x-1.25,G(x,e)-2,e-1.25,x+1.25,G(x,e)+.7,e+1.25,c,18);box(x-1.1,G(x,e)-2,e-1.1,x+1.1,y+.1,e+1.1)}O.box(x-1.3,y-.75,z-w-.1,x+1.3,y+.12,z+w+.1,c,18,0,'');box(x-1.3,y-.75,z-w,x+1.3,y+.1,z+w)}
 {const x=open,g=G(x,z)-1,t=h(x)-1.2,F=(a,b,y0,y1,X,k,m)=>f>0?O.quad([X,y0,a],[X,y0,b],[X,y1,b],[X,y1,a],k,m):O.quad([X,y0,b],[X,y0,a],[X,y1,a],[X,y1,b],k,m);F(z-w-.3,z+w+.3,g,t,x,br,2);/* a closed gate in the wall under the road */const X=x-f*.05;F(z-2.6,z+2.6,g,g+4.2,X,c,18);F(z-2.2,z+2.2,g,g+3.8,x-f*.09,C('#3b4a45'),5);for(let i=0;i<9;i++)F(z-2.1+i*.5,z-1.96+i*.5,g+1.1,g+3.7,x-f*.12,C('#2c3835'),5)}
 for(let d=2;d<Math.abs(x1-x0)-4;d+=9){const x=x0+f*d,X=x+f*3.4;qd([x,h(x)+.02,z+.09],[X,h(X)+.02,z+.09],[X,h(X)+.02,z-.09],[x,h(x)+.02,z-.09],C('#c9c6bb'))}
 /* where the walls begin, a stone post with a lamp on each side */for(const s of[-1,1]){const a=x1-f*.1,e=z+s*(w+.15),y=h(x1);O.box(a-.42,y-1,e-.42,a+.42,y+1.7,e+.42,c,18,0,'');O.box(a-.52,y+1.7,e-.52,a+.52,y+1.85,e+.52,C('#bab4aa'),18,0,'');O.cyl(a,y+1.85,y+2.15,e,.07,.07,8,C('#23282a'),5);O.ball(a,y+2.4,e,.27,.27,.27,C('#ffe6bd'),10,2.5,10,7);box(a-.42,y-1,e-.42,a+.42,y+1.85,e+.42)}}
/** what every road on a bridge has: a walkway along each side, a white line, lamps, for as long as the road is up there */
function bridgeRoad(O,xa,xg,z,w,y){const st=[];for(let x=xa;x<xg-.01;x+=4)st.push([x,Math.min(xg,x+4)]);const pave=C('#8a857c'),kerb=C('#a39c90'),wh=C('#c9c6bb');
 for(const [a,b] of st)for(const s of[-1,1]){const p=y(a),q=y(b),i=z+s*4.85,o=z+s*(w-.02),R=(e0,e1,h,c,m)=>s>0?O.quad([a,p+h,e1],[b,q+h,e1],[b,q+h,e0],[a,p+h,e0],c,m):O.quad([a,p+h,e0],[b,q+h,e0],[b,q+h,e1],[a,p+h,e1],c,m);R(i+s*.22,o,.06,pave,1);R(i,i+s*.22,.065,kerb,0);s>0?O.quad([b,q,i],[a,p,i],[a,p+.065,i],[b,q+.065,i],kerb,0):O.quad([a,p,i],[b,q,i],[b,q+.065,i],[a,p+.065,i],kerb,0);R(z+s*4.45,z+s*4.57,.025,wh,0)}
 const m=C('#2c4048');for(let x=xa+14,k=0;x<xg-6;x+=30.4,k++)for(const s of k%2?[1]:[-1]){const h=y(x),e=z+s*(w+.12);O.cyl(x,h-.3,h+7.2,e,.1,.065,8,m,5);O.beam([x,h+7.1,e],[x,h+7.5,e-s*2],.09,m,5);O.box(x-.17,h+7.42,e-s*2.7,x+.17,h+7.56,e-s*1.8,m,5,0,'');O.box(x-.12,h+7.39,e-s*2.6,x+.12,h+7.42,e-s*1.9,C('#ffe6bd'),10,3,'')}}
/** what carries the deck, to be seen from below: four long girders, a cross beam every six metres, pale concrete between them */
function under(O,x0,x1,z,w,y,con,stl){O.quad([x0,y-.02,z-w],[x1,y-.02,z-w],[x1,y-.02,z+w],[x0,y-.02,z+w],con,1);const n=Math.round((x1-x0)/6),m=Math.ceil((x1-x0)/24);/* in short lengths: one face 600 metres long shows a crack */for(let i=0;i<m;i++){const a=lerp(x0,x1,i/m),b=lerp(x0,x1,(i+1)/m),k=(i?'w':'')+(i<m-1?'e':'');for(const e of[-w+.35,-2.3,2.3,w-.35]){O.box(a,y-1.08,z+e-.16,b,y-.02,z+e+.16,stl,5,0,'tb'+k);O.box(a,y-1.16,z+e-.34,b,y-1.08,z+e+.34,stl,5,0,k)}}for(let i=0;i<=n;i++){const x=clamp(x0+(x1-x0)*i/n,x0+.15,x1-.15);O.box(x-.11,y-.75,z-w+.3,x+.11,y-.02,z+w-.3,stl,5,0,'t')}
 /* the edge of the deck */for(const s of[-1,1])O.box(x0,y-.12,z+s*w,x1,y+1.66,z+s*(w+.2),con,1,0,'')}
export function surroundings(){const F=new Fac(),O=new Builder(),Q=RNG(31);const land=(x0,x1,z0,z1,h)=>{const n=26;for(let i=0;i<n;i++){const a=lerp(z0,z1,i/n),b=lerp(z0,z1,(i+1)/n),w=v=>Math.sin(v*.006)*60+Math.sin(v*.017)*24;const s=x0>0?1:-1;const xa=x0+w(a),xb=x0+w(b);const p=s>0?[[xa,-2,a],[xb,-2,b],[x1,h,b],[x1,h,a]]:[[xb,-2,b],[xa,-2,a],[x1,h,a],[x1,h,b]];O.quad([xa,-2,a],[xa,4,a],[xb,4,b],[xb,-2,b],C('#5a564e'),1);O.quad([xb,-2,b],[xb,4,b],[xa,4,a],[xa,-2,a],C('#5a564e'),1);s>0?O.quad([xb,4,b],[x1,h,b],[x1,h,a],[xa,4,a],C('#4a5138'),3):O.quad([xa,4,a],[x1,h,a],[x1,h,b],[xb,4,b],C('#4a5138'),3)}};
 land(2330,3600,-3200,2600,40);land(-2420,-4870,-3600,3200,70);
 for(let k=0;k<520;k++){const e=Q.c(.6),d=Q()**1.7*900,x=e?2460+d*.9:-2560-d,z=Q.r(-1700,1700),hub=Math.exp(-((z-250)**2)/6e4)*(e?1:.7),h=Math.max(8,Q.r(8,24)+hub*Q()*120),w=Q.r(14,34),w2=Q.r(14,30),st=h>50?Q.p([1,3,6]):Q.p([0,0,4,6]),S0=P.STY[st],col=C(Q.p(['#8a4a35','#b9a07c','#a09a92','#7a3b2c','#6d8fa3'])),y=3+d*.012;box(x-w/2,y,z-w2/2,x+w/2,y+h,z+w2/2);
  for(const [a,b,c,q] of[[-1,1,1,1],[1,-1,-1,-1],[1,1,1,-1],[-1,-1,-1,1]])F.wall(x+a*w/2,z+b*w2/2,x+c*w/2,z+q*w2/2,y,y+h,0,0,st,Q(),S0.bay,S0.fh,col,9000+k,0,0,h,0);O.quad([x-w/2,y+h,z+w2/2],[x+w/2,y+h,z+w2/2],[x+w/2,y+h,z-w2/2],[x-w/2,y+h,z-w2/2],C('#4d4a46'),4)}
 for(let k=0;k<26;k++){const e=k%2,x=e?Q.r(2600,3300):-Q.r(3500,4400);O.ball(x,10,Q.r(-3000,2600),Q.r(300,600),Q.r(60,170),Q.r(500,900),C('#4b5548'),3,0,12,6)}
 // harbour island with a lighthouse
 {const x=-420,z=1650;O.cyl(x,-3,4,z,95,80,30,C('#6b665b'),8);O.cyl(x,4,4.2,z,78,78,30,C('#4d6b2c'),3);O.cyl(x,4,40,z,6,4,18,C('#e6dfd0'),0);O.cyl(x,14,20,z,5.6,5.2,18,C('#a3362b'),0);O.cyl(x,28,33,z,4.9,4.6,18,C('#a3362b'),0);O.cyl(x,40,45,z,3,3,14,C('#ffe2a0'),10,4);O.cyl(x,45,49,z,3.8,.1,14,C('#3b3836'),5);O.box(x+14,4,z-8,x+34,12,z+8,C('#a05a42'),2);box(x+14,2,z-8,x+34,12,z+8);box(x-4.4,2,z-4.4,x+4.4,45,z+4.4)}
 // suspension bridge to the mainland, continuing Bridge Street
 const j=P.TRANSIT.bridgeJ,bz=S[j].z,xa=ax(6)+ROAD+3,xb=ax(7)-ROAD-4,ga=G(xa,bz),dk=G(xb,bz)+9.5,xe=1030,xg=1150/* where it comes down to the street of the other side */,w=7,con=C('#a7a197'),stl=C('#3f5f6b');b_(j);
 function b_(){viaduct(O,xb,xa,bz,w,dk,ga,con);
  O.box(xb,dk-1.6,bz-w,xe,dk,bz+w,C('#33333a'),4,0,'');under(O,xb,xe,bz,w,dk-1.6,con,C('#6b8791'));solid({x0:xb,y0:dk-2.7,z0:bz-w,x1:xe,y1:dk,z1:bz+w});const gg=G(xg,bz);bridgeY.f=x=>x<xa?G(x,bz):x<xb?lerp(ga,dk,(x-xa)/(xb-xa)):x<xe?dk:x<xg?lerp(dk,gg,(x-xe)/(xg-xe)):G(x,bz);viaduct(O,xe,xg,bz,w,dk,gg,con);bridgeRoad(O,xa,xg,bz,w,bridgeY.f);
  /* and the road goes on to the avenue there, with a crossing for those on foot */{const x1=1153.7,y=x=>G(x,bz)+.045,W=C('#d9d6cc');O.quad([xg-.3,gg+.01,bz+w],[x1,y(x1),bz+w],[x1,y(x1),bz-w],[xg-.3,gg+.01,bz-w],C('#33333a'),4);for(let z=bz-w+.5;z<bz+w-.4;z+=1.15)O.quad([xg+.5,y(xg+.5)+.012,z+.55],[x1-.4,y(x1-.4)+.012,z+.55],[x1-.4,y(x1-.4)+.012,z],[xg+.5,y(xg+.5)+.012,z],W,0)}
  const T0=590,T1=900,H=dk+62;
  /* the hand rail stops in the concrete walls at both ends */{const n=Math.round((xe-xb)/8),q=(xe-xb)/n;for(let i=0;i<=n;i++)for(const s of[-1,1]){const x=xb+i*q;if(i<n)O.box(x,dk+.95,bz+s*w-.06,x+q,dk+1.07,bz+s*w+.06,stl,5,0,'');if(i&&i<n)O.box(x-.06,dk,bz+s*w-.06,x+.06,dk+1,bz+s*w+.06,stl,5);else{/* a stone post */const z0=bz+s*w-.32,z1=bz+s*w+.32,X=i?x-.35:x-.3;O.box(X,dk-1.6,z0,X+.7,dk+1.35,z1,con,18,0,'');O.box(X-.08,dk+1.35,z0-.08,X+.78,dk+1.47,z1+.08,C('#bab4aa'),18,0,'');box(X,dk-1.6,z0,X+.7,dk+1.47,z1)}}}for(const s of[-1,1])solid({x0:xb,y0:dk,z0:bz+s*w-.1,x1:xe,y1:dk+1.1,z1:bz+s*w+.1});
  for(let x=xb+4;x<xe;x+=9)O.box(x,dk+.01,bz-.09,x+3.4,dk+.02,bz+.09,C('#c9c6bb'));/* what it stands on: two columns and a beam, beside the avenue and never in it */for(const x of[445.5,469,493,994]){const y=dk-2.76,k=C('#bab4aa');for(const s of[-1,1]){const e=bz+s*4.9,g=G(x,e);O.box(x-1,g-3,e-1.1,x+1,y-1.1,e+1.1,con,18);O.box(x-1.25,g-3,e-1.35,x+1.25,g+.9,e+1.35,C('#8d877d'),18,0,'');box(x-1,g-3,e-1.1,x+1,y,e+1.1)}O.box(x-1.15,y-1.2,bz-w-.2,x+1.15,y,bz+w+.2,con,18,0,'');O.box(x-1.3,y-.18,bz-w-.35,x+1.3,y,bz+w+.35,k,18,0,'');box(x-1.15,y-1.2,bz-w-.2,x+1.15,y,bz+w+.2)}
  /* lights under the deck where the avenue passes */for(const x of[418,427,436])for(const s of[-1,1]){O.box(x-.55,dk-1.86,bz+s*4.4-.16,x+.55,dk-1.6,bz+s*4.4+.16,C('#2a2f33'),5,0,'');O.box(x-.5,dk-1.9,bz+s*4.4-.12,x+.5,dk-1.86,bz+s*4.4+.12,C('#ffe6bd'),10,3,'')}
  for(const t of[T0,T1]){for(const s of[-1,1]){O.box(t-2,-4,bz+s*(w+1.6)-1.6,t+2,H,bz+s*(w+1.6)+1.6,C('#8f8474'),1,0,'');box(t-2,-4,bz+s*(w+1.6)-1.6,t+2,H,bz+s*(w+1.6)+1.6);O.box(t-.4,H,bz+s*(w+1.6)-.4,t+.4,H+1,bz+s*(w+1.6)+.4,C('#ff2a1a'),14,4)}for(const y of[dk+18,H-6])O.box(t-1.6,y,bz-w-1,t+1.6,y+4,bz+w+1,C('#8f8474'),1,0,'')}
  const cab=x=>x<T0?dk+2+(H-dk-2)*Math.pow(clamp((x-(T0-120))/120,0,1),1.5):x<T1?dk+4+(H-dk-4)*Math.pow((x-(T0+T1)/2)/((T1-T0)/2),2):dk+2+(H-dk-2)*Math.pow(clamp((T1+120-x)/120,0,1),1.5);
  /* from one block of stone to the other; each piece laps over the next, or the sky shows through the joints */const ca=T0-118.4,cb=T1+118.4,cn=73,cq=(cb-ca)/cn;for(let i=0;i<cn;i++)for(const s of[-1,1]){const x=ca+i*cq,z=bz+s*(w+.38),y0=cab(x),y1=cab(x+cq),k=.12/cq;O.beam([x-(i?.12:0),y0-(i?(y1-y0)*k:0),z],[x+cq+(i<cn-1?.12:0),y1+(i<cn-1?(y1-y0)*k:0),z],.5,stl,5);if(!i)continue;O.beam([x,dk-.4,z],[x,y0,z],.1,stl,5);O.box(x-.12,cab(x)+.2,z-.12,x+.12,cab(x)+.5,z+.12,C('#ffe6bd'),10,4)}
  /* the cables end in blocks of stone that stand on the shore */for(const [x0,x1] of[[T0-128,T0-118],[T1+118,T1+129.5]])for(const s of[-1,1]){const zs=[bz+s*(w+.12),bz+s*(w+2.9)],z0=Math.min(...zs),z1=Math.max(...zs),y0=Math.min(G(x0,zs[1]),G(x1,zs[1]),0)-3;O.box(x0,y0,z0,x1,dk+2.6,z1,con,18,0,'');O.box(x0-.25,dk+2.6,z0-(s>0?0:.25),x1+.25,dk+3,z1+(s>0?.25:0),C('#bab4aa'),18,0,'');O.box(x0-.4,y0,z0-(s>0?0:.4),x1+.4,Math.max(G(x0,zs[1]),G(x1,zs[1]),0)+1.4,z1+(s>0?.4:0),C('#8d877d'),18,0,'');box(x0,y0,z0,x1,dk+3,z1)}}
 addMesh(O.geo(),outdoor).name='River bridge and shores';addMesh(F.geo(),facade)}
/** a shape that gets lighter with distance */
export function thinMesh(g,m,o={}){const k=light(addMesh(sorted(g),m,o));lod.push({m:k,c:g.boundingSphere.center,r:g.boundingSphere.radius,d:o.max||1e5,t:1});return k}
export function flush(){for(const c of chunks.values()){if(c.f.i.length)thinMesh(c.f.geo(),facade,{cast:true});if(!c.o.empty)thinMesh(c.o.geo(),outdoor,{cast:true})}chunks.clear()}
