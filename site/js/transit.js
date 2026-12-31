// Two lines. Meridian Line: cut-and-cover subway under Union Ave, side platforms, stairs straight from the pavement.
// Skyline Loop: twin-track elevated guideway on single median piers above two avenues and two wide streets.
import * as T from 'three';
import {Builder,C,tint,lerp,smooth,clamp} from './util.js';
import * as P from './plan.js';
import {box,solid,ramps,holes,sign,addMesh,world,signSlot} from './build.js';
import {outdoor,indoor,paneMat} from './shaders.js';
const {G,S,ax,TRANSIT}=P;export const stations=[],trains=[];
const X0=ax(TRANSIT.sub.ave),HL=42;
class Path{constructor(pts){this.p=pts;this.s=[0];for(let i=1;i<=pts.length;i++){const a=pts[i-1],b=pts[i%pts.length];this.s.push(this.s[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))}this.L=this.s[pts.length]}
  at(s,o=[0,0,0]){s=((s%this.L)+this.L)%this.L;let a=0,b=this.p.length;while(b-a>1){const m=(a+b)>>1;this.s[m]<=s?a=m:b=m}const t=(s-this.s[a])/(this.s[a+1]-this.s[a]||1),p=this.p[a],q=this.p[(a+1)%this.p.length];o[0]=lerp(p[0],q[0],t);o[1]=lerp(p[1],q[1],t);o[2]=lerp(p[2],q[2],t);return o}
  find(x,z){let bd=1e9,bi=0;this.p.forEach((q,i)=>{const d=(q[0]-x)**2+(q[2]-z)**2;if(d<bd){bd=d;bi=i}});return this.s[bi]}}
// ---- planning (before the pavement is laid, so stair openings can be cut) ----
export const sub=TRANSIT.sub.rows.map(r=>{const z=(S[r].z+S[r+1].z)/2;let lo=1e9;for(let q=-HL;q<=HL;q+=6)lo=Math.min(lo,G(X0,z+q));const s={line:'sub',z,r,y:G(X0,z)-7,c:lo-1.15,name:P.streetName(r+1)};s.c=Math.min(s.c,s.y+4.4);stations.push({...s,x:X0,yp:s.y,label:'Meridian Line'});return s});
for(const s of sub)for(const k of[-1,1])holes.push([Math.min(X0+k*10.6,X0+k*12.8),s.z-4,Math.max(X0+k*10.6,X0+k*12.8),s.z+9.6]);
const railY=z=>{const n=sub.length;if(z<=sub[0].z)return sub[0].y-1.05;for(let i=0;i<n-1;i++)if(z<sub[i+1].z)return lerp(sub[i].y,sub[i+1].y,smooth(sub[i].z+HL+3,sub[i+1].z-HL-3,z))-1.05;return sub[n-1].y-1.05};
function subPath(){const zN=sub[0].z-62,zS=sub[sub.length-1].z+62,p=[],loop=(z,d,x)=>[[2.4,0],[4.5,12],[9.5,22],[12,34],[9,47],[0,52],[-9,47],[-12,34],[-9.5,22],[-4.5,12],[-2.4,0]].map(a=>[X0+a[0]*x,z+a[1]*d]);
  const cr=(L)=>{const c=new T.CatmullRomCurve3(L.map(a=>new T.Vector3(a[0],0,a[1])));return c.getSpacedPoints(60).map(v=>[v.x,v.z])};
  for(let z=zS;z>zN;z-=5)p.push([X0+2.4,z]);p.push(...cr(loop(zN,-1,1)).slice(0,-1));for(let z=zN;z<zS;z+=5)p.push([X0-2.4,z]);p.push(...cr(loop(zS,1,-1)).slice(0,-1));return p.map(a=>[a[0],railY(a[1]),a[1]])}
export const subLine=new Path(subPath());
// ---- the running tunnels as walkable space: half width 2.35 m, floor .2 m under the rails, 4.1 m high ----
export const TUBE={w:2.35,floor:-.2,roof:3.9};
const bins=new Map(),BIN=10;{const p=subLine.p,n=p.length;for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];for(let k=Math.floor((Math.min(a[2],b[2])-4)/BIN);k<=Math.floor((Math.max(a[2],b[2])+4)/BIN);k++){let q=bins.get(k);if(!q)bins.set(k,q=[]);q.push(i)}}}
/** nearest tunnel to a spot: {d: signed distance from its centre line, y: rail height, px,pz: centre point, nx,nz: across}, or null */
export function tunnel(x,z,o={}){const L=bins.get(Math.floor(z/BIN));if(!L)return null;let bd=36,hit=false;const p=subLine.p,n=p.length;for(const i of L){const a=p[i],b=p[(i+1)%n],ex=b[0]-a[0],ez=b[2]-a[2],l2=ex*ex+ez*ez||1,t=clamp(((x-a[0])*ex+(z-a[2])*ez)/l2,0,1),px=a[0]+ex*t,pz=a[2]+ez*t,d=(x-px)**2+(z-pz)**2;if(d<bd){bd=d;hit=true;const l=Math.sqrt(l2);o.px=px;o.pz=pz;o.y=a[1]+(b[1]-a[1])*t;o.nx=-ez/l;o.nz=ex/l;o.dx=ex/l;o.dz=ez/l;o.d=(x-px)*o.nx+(z-pz)*o.nz}}return hit?o:null}
export const inStation=(x,z)=>Math.abs(x-X0)<13.4&&sub.some(s=>Math.abs(z-s.z)<HL);
// sky rail centre line
const sk=TRANSIT.sky,xA=ax(sk.a0),xB=ax(sk.a1),zA=S[sk.j0].z,zB=S[sk.j1].z,RR=sk.R;
const skyPts=(()=>{const p=[],arc=(cx,cz,a0)=>{for(let i=1;i<12;i++){const a=a0+i/12*Math.PI/2;p.push([cx+Math.cos(a)*RR,cz+Math.sin(a)*RR])}},ln=(a,b)=>{const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/4);for(let i=0;i<=n;i++)p.push([lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n)])};
  ln([xB,zA+RR],[xB,zB-RR]);arc(xB-RR,zB-RR,0);ln([xB-RR,zB],[xA+RR,zB]);arc(xA+RR,zB-RR,Math.PI/2);ln([xA,zB-RR],[xA,zA+RR]);arc(xA+RR,zA+RR,Math.PI);ln([xA+RR,zA],[xB-RR,zA]);arc(xB-RR,zA+RR,-Math.PI/2);return p})();
export const skySt=[];for(const r of sk.ave){const z=(S[r].z+S[r+1].z)/2;for(const x of[xA,xB])skySt.push({x,z,axis:'z',name:P.streetName(r+1)})}
{const x=(ax(3)+ax(4))/2;skySt.push({x,z:zA,axis:'x',name:'Highland'},{x,z:zB,axis:'x',name:'Exchange'})}
const skyY=(()=>{const n=skyPts.length,y=skyPts.map(p=>G(p[0],p[1])+8.3),fix=new Array(n).fill(-1);skySt.forEach((s,k)=>{s.y=G(s.x,s.z)+8.3+.9;skyPts.forEach((p,i)=>{if(Math.hypot(p[0]-s.x,p[1]-s.z)<27)fix[i]=k})});for(let it=0;it<60;it++){for(let i=0;i<n;i++)if(fix[i]>=0)y[i]=skySt[fix[i]].y-.9;const q=y.slice();for(let i=0;i<n;i++)y[i]=(q[(i+n-1)%n]+q[i]*2+q[(i+1)%n])/4}for(let i=0;i<n;i++)if(fix[i]>=0)y[i]=skySt[fix[i]].y-.9;return y})();
for(const s of skySt)stations.push({...s,yp:s.y,line:'sky',label:'Skyline Loop'});
const nrm=i=>{const n=skyPts.length,a=skyPts[(i+n-1)%n],b=skyPts[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);return[-(b[1]-a[1])/L,(b[0]-a[0])/L]}; // to the right of travel
const off=d=>skyPts.map((p,i)=>{const n=nrm(i);return[p[0]+n[0]*d,skyY[i],p[1]+n[1]*d]});
export const skyLines=[new Path(off(2.2)),new Path(off(-2.2).reverse())];
const ST={sub:['#12365c','#ffffff'],sky:['#0c4a4a','#e9fffb']};

export function buildTransit(){
 // ===== subway =====
 const B=new Builder(true),O=new Builder(),tile=C('#e4e0d2'),band=C('#1f4f7a'),fl=C('#8e8a83'),dark=C('#2a2826'),con=C('#77736c');const w=(...a)=>B.box(...a);
 for(const s of sub){const y=s.y,c=s.c,z0=s.z-HL,z1=s.z+HL,ry=y-1.05;B.lamp={ox:X0+7,oz:s.z,sx:7,sz:6,cy:c};
  const isIn=(x,z)=>0;
  for(const k of[-1,1]){const E=X0+k*3.95,Wl=X0+k*13.2,a=Math.min(E,Wl),b=Math.max(E,Wl);
   for(let q=0;q<14;q++){const u=lerp(z0,z1,q/14),v=lerp(z0,z1,(q+1)/14);B.quad([a,y,v],[b,y,v],[b,y,u],[a,y,u],fl,2);const g=k>0?[Wl,u,v]:[Wl,v,u];B.quad([Wl,y,g[1]],[Wl,y,g[2]],[Wl,c,g[2]],[Wl,c,g[1]],tile,3);const wx=Wl-k*.03,gy=[y+2.5,y+2.95];B.quad([wx,gy[0],g[1]],[wx,gy[0],g[2]],[wx,gy[1],g[2]],[wx,gy[1],g[1]],band,3)}
   k>0?B.quad([E,ry-.25,z0],[E,ry-.25,z1],[E,y,z1],[E,y,z0],con,10):B.quad([E,ry-.25,z1],[E,ry-.25,z0],[E,y,z0],[E,y,z1],con,10);
   w(Math.min(E,E+k*.6),y,z0,Math.max(E,E+k*.6),y+.012,z1,C('#d9a514'),2);solid({x0:a,y0:ry-1,z0,x1:b,y1:y,z1});box(k>0?Wl:Wl-1,y-1,z0,k>0?Wl+1:Wl,c+1,z1);
   for(const [zz,d] of[[z0,1],[z1,-1]]){const A=Math.min(X0+k*4.9,Wl),Q=Math.max(X0+k*4.9,Wl);d>0?B.quad([A,y,zz],[Q,y,zz],[Q,c,zz],[A,c,zz],tile,3):B.quad([Q,y,zz],[A,y,zz],[A,c,zz],[Q,c,zz],tile,3);box(a,y-1,d>0?zz-1:zz,b,c+1,d>0?zz:zz+1)}
   for(let q=-7;q<=7;q++){const zz=s.z+q*5.4;if(Math.abs(zz-s.z)<40){const x=X0+k*5.6;w(x-.16,y,zz-.2,x+.16,c,zz+.2,C('#1d5a4c'),5);w(x-.24,y,zz-.03,x+.24,c,zz+.03,C('#1d5a4c'),5);w(x-.2,c-.3,zz-.25,x+.2,c,zz+.25,C('#1d5a4c'),5);box(x-.24,y,zz-.2,x+.24,c,zz+.2)}}
   // ceiling with an opening for the stairs
   const hx0=Math.min(X0+k*10.6,X0+k*12.8),hx1=Math.max(X0+k*10.6,X0+k*12.8),hz0=s.z-4,hz1=s.z+9.6;for(const r of[[Math.min(X0,Wl),z0,Math.max(X0,Wl),hz0],[Math.min(X0,Wl),hz1,Math.max(X0,Wl),z1],k>0?[X0,hz0,hx0,hz1]:[hx1,hz0,X0,hz1],k>0?[hx1,hz0,Wl,hz1]:[Wl,hz0,hx0,hz1]]){const n=Math.max(1,Math.round((r[3]-r[1])/6));for(let q=0;q<n;q++){const u=lerp(r[1],r[3],q/n),v=lerp(r[1],r[3],(q+1)/n);B.quad([r[0],c,u],[r[2],c,u],[r[2],c,v],[r[0],c,v],C('#b9b6ab'),10)}box(r[0],c,r[1],r[2],c+.9,r[3])}
   // stairs
   const top=G(X0+k*11.7,s.z+9.6)+.15,n=26,run=13;for(let i=0;i<n;i++){const u=hz0+i*run/n,yy=lerp(y,top,(i+1)/n);w(hx0,yy-(top-y)/n-.02,u,hx1,yy,hz1,C('#7f7b74'),10,0,'b');w(hx0,yy-.03,u-.03,hx1,yy+.004,u+.05,C('#c9b45a'),5)}
   ramps.push({x0:hx0,x1:hx1,z0:hz0,z1:hz0+run,axis:'z',a:y,b:top});ramps.push({x0:hx0,x1:hx1,z0:hz0+run,z1:hz1+.4,axis:'z',a:top,b:top});
   const inn=k>0?hx0:hx1,out=k>0?hx1:hx0,Tg=z=>G(X0+k*11.7,z)+.15;
   // The tile must face into the stairwell all the way to the pavement.
   for(let i=0;i<5;i++){
     const u=lerp(hz0,hz1,i/5),v=lerp(hz0,hz1,(i+1)/5);
     const face=(x,a,b)=>B.quad([x,y,a],[x,y,b],[x,Tg(b),b],[x,Tg(a),a],tile,3);
     face(hx0,v,u); // +X
     face(hx1,u,v); // -X
   }
   {const x=inn-k*.12;w(Math.min(x,inn),y,hz0,Math.max(x,inn),c,hz1,tile,3);box(Math.min(x,inn),y,hz0,Math.max(x,inn)+.001,Tg(hz1)+1,hz1);box(Math.min(out,out+k*.12),y,hz0,Math.max(out,out+k*.12),Tg(hz1)+1,hz1);w(Math.min(x,out),y,hz1,Math.max(x,out),c,hz1+.12,tile,3);box(Math.min(inn,out),y,hz1,Math.max(inn,out),top-1,hz1+.2)}
   const yb=Tg(hz0);B.quad([hx0,c,hz0],[hx1,c,hz0],[hx1,yb,hz0],[hx0,yb,hz0],tile,3);
   // railing, lamp globes and name board at street level
   const gr=C('#1f3d2e');const rail=(xa,za,xb,zb)=>{const a=G(xa,za)+.15,b=G(xb,zb)+.15;O.beam([xa,a+1.05,za],[xb,b+1.05,zb],.08,gr,5);O.beam([xa,a+.12,za],[xb,b+.12,zb],.08,gr,5);const L=Math.hypot(xb-xa,zb-za),m=Math.round(L/.16);for(let i=0;i<=m;i++){const x=lerp(xa,xb,i/m),z=lerp(za,zb,i/m),yy=lerp(a,b,i/m);O.box(x-.012,yy+.1,z-.012,x+.012,yy+1.05,z+.012,gr,5)}};
   rail(hx0-.05,hz0-.05,hx0-.05,hz1);rail(hx1+.05,hz0-.05,hx1+.05,hz1);rail(hx0-.05,hz0-.05,hx1+.05,hz0-.05);box(hx0-.1,c+.9,hz0-.15,hx1+.1,yb+1.1,hz0-.02);
   for(const x of[hx0-.05,hx1+.05]){const yy=Tg(hz1);O.box(x-.07,yy,hz1-.07,x+.07,yy+2.9,hz1+.07,gr,5);O.ball(x,yy+3.05,hz1,.22,.22,.22,C(k>0?'#8dffb0':'#8dffb0'),10,2.6);O.ball(x,yy+3.05,hz1,.225,.2,.225,C('#8dffb0'),14,.8)}
   sign(s.name+' Station',[hx0-.05,Tg(hz1)+2.25,hz1+.08],[hx1-hx0+.1,0],.29,ST.sub);O.box(hx0,Tg(hz1)+2.2,hz1-.05,hx1,Tg(hz1)+2.58,hz1+.07,C('#12365c'),5,0,'');sign(k>0?'Uptown trains':'Downtown trains',[hx0-.05,Tg(hz1)+1.93,hz1+.08],[hx1-hx0+.1,0],.27,['#0f1112','#ffffff']);
   // platform furniture and lights
   for(let q=-3;q<=3;q++){const zz=s.z+q*11.5;if(zz>hz0-3&&zz<hz1+3)continue;const x=X0+k*12.6;for(let j=0;j<3;j++)w(x-.25,y+.42,zz-1+j*.7,x+.25,y+.48,zz-.4+j*.7,C('#7a5230'),1);w(x-.2,y,zz-.95,x+.2,y+.42,zz-.85,dark,5);w(x-.2,y,zz+.85,x+.2,y+.42,zz+.95,dark,5);w(Math.min(Wl-k*.02,Wl-k*.25),y+.9,zz-1,Math.max(Wl-k*.02,Wl-k*.25),y+.95,zz+1,C('#7a5230'),1);box(x-.28,y,zz-1,x+.28,y+.48,zz+1)}
   for(let q=-6;q<=6;q++){const zz=s.z+q*6;for(const xx of[X0+k*7,X0+k*9.8])if(!(xx*k>X0*k+10&&zz>hz0&&zz<hz1))w(xx-.1,c-.12,zz-1.3,xx+.1,c-.05,zz+1.3,C('#f4fbff'),6,2.1,'')}
   for(let q=-3;q<=3;q++){if(q===0||q===1)continue;const zz=s.z+q*11,L=5;const xx=Wl-k*.05;k>0?sign(s.name,[xx,y+2.5,zz-L/2],[0,L],.45,ST.sub):sign(s.name,[xx,y+2.5,zz+L/2],[0,-L],.45,ST.sub)}
   for(const q of[-20,20]){const zz=s.z+q,x=X0+k*7.2;for(const d of[1,-1])sign(k>0?'Uptown  ·  The Heights':'Downtown  ·  Harbor Point',[x-d*1.7,c-1.05,zz+d*.05],[d*3.4,0],.42,['#101214','#ffffff']);w(x-1.75,c-1.1,zz-.045,x+1.75,c-.6,zz+.045,C('#101214'),5);w(x-1.4,c-.6,zz-.02,x-1.36,c,zz+.02,dark,5);w(x+1.36,c-.6,zz-.02,x+1.4,c,zz+.02,dark,5)}}
  // track bed
  B.quad([X0-3.95,ry-.2,z1],[X0+3.95,ry-.2,z1],[X0+3.95,ry-.2,z0],[X0-3.95,ry-.2,z0],C('#3b3834'),10);solid({x0:X0-4,y0:ry-2,z0,x1:X0+4,y1:ry-.2,z1});for(let q=0;q<15;q++){const zz=lerp(z0+2,z1-2,q/14);w(X0-.15,ry-.2,zz-.15,X0+.15,c,zz+.15,C('#1d5a4c'),5);box(X0-.15,ry-.2,zz-.15,X0+.15,c,zz+.15)}
  for(const zz of[z0,z1]){box(X0-4.9,ry+3.9,zz-.6,X0+4.9,c+1,zz+.6);const d=zz===z0?1:-1;const q=(a,b,u,v)=>d>0?B.quad([a,u,zz],[b,u,zz],[b,v,zz],[a,v,zz],con,10):B.quad([b,u,zz],[a,u,zz],[a,v,zz],[b,v,zz],con,10);q(X0-4.9,X0+4.9,ry+3.9,c);q(X0-4.9,X0-4.75,ry-.2,ry+3.9);q(X0+4.75,X0+4.9,ry-.2,ry+3.9);q(X0-.1,X0+.1,ry-.2,ry+3.9)}
 }
 // running tunnels
 {const L=subLine,n=Math.floor(L.L/5),h=2.35;const inSt=z=>sub.some(s=>Math.abs(z-s.z)<HL-.01);let prev=null;for(let i=0;i<=n;i++){const s=i/n*L.L,p=L.at(s,[]),q=L.at(s+1,[]),d=[q[0]-p[0],q[2]-p[2]],l=Math.hypot(...d),r=[-d[1]/l,d[0]/l];const st=inSt(p[2])&&Math.abs(p[0]-X0)<2.6;const cur={p,r,st,s};
   if(prev&&!(st&&prev.st)){let a=prev,b=cur;const A=(o,x,y)=>[o.p[0]+o.r[0]*x,o.p[1]+y,o.p[2]+o.r[1]*x];const Q=(x1,y1,x0,y0,c,m)=>{const k=B.p.length/3;B.quad(A(a,x0,y0),A(b,x0,y0),A(b,x1,y1),A(a,x1,y1),c,m);const u0=a.s/14,u1=b.s/14,li=k*3;for(const [j,o,x,y] of[[0,u0,x0,y0],[1,u1,x0,y0],[2,u1,x1,y1],[3,u0,x1,y1]]){B.l[li+j*3]=(x+h)/8;B.l[li+j*3+1]=3.9-y;B.l[li+j*3+2]=o}};
     Q(-h,-.2,h,-.2,C('#37342f'),10);Q(h,-.2,h,3.9,C('#5f5b54'),10);Q(h,3.9,-h,3.9,C('#4a4742'),10);Q(-h,3.9,-h,-.2,C('#5f5b54'),10);Q(h-.02,1.5,h-.02,1.62,C('#8a4a2a'),5);Q(h-.02,1.8,h-.02,1.86,C('#222'),5);
     if(Math.floor(a.s/14)!==Math.floor(b.s/14)){const e=A(b,h-.1,3);w(e[0]-.12,e[1]-.12,e[2]-.12,e[0]+.12,e[1]+.12,e[2]+.12,C('#fff0cf'),6,2.4,'')}}
   if(prev)for(const x of[-.72,.72]){const a=prev,b=cur;B.beam([a.p[0]+a.r[0]*x,a.p[1]-.06,a.p[2]+a.r[1]*x],[b.p[0]+b.r[0]*x,b.p[1]-.06,b.p[2]+b.r[1]*x],.12,C('#a59d92'),5)}prev=cur}}
 addMesh(B.geo(),indoor,{recv:false}).name='Meridian stations and tunnels';addMesh(O.geo(),outdoor,{cast:true,dist:450});
 // ===== sky rail =====
 const K=new Builder(),D=new Builder(),n=skyPts.length,beamC=C('#c9c7c1'),dk=C('#6d7072');
 const at=(i,x,y)=>{i=(i+n)%n;const m=nrm(i),p=skyPts[i];return[p[0]+m[0]*x,skyY[i]+y,p[1]+m[1]*x]};
 // Travel first, then across: the exposed top faces up, the soffit down.
 for(let i=0;i<n;i++){const q=(x0,y0,x1,y1,c,m,e)=>K.quad(at(i,x0,y0),at(i+1,x0,y0),at(i+1,x1,y1),at(i,x1,y1),c,m,e);
  for(const t of[-2.2,2.2]){const a=t-.85,b=t+.85;q(b,-.15,a,-.15,dk,1);q(a,-1.5,b,-1.5,beamC,1);q(a,-.15,a+.2,-1.5,beamC,1);q(b-.2,-1.5,b,-.15,beamC,1);for(const r of[-.6,.6]){q(t+r+.07,0,t+r-.07,0,C('#a7a9a8'),5);q(t+r-.07,0,t+r-.07,-.15,C('#777'),5);q(t+r+.07,-.15,t+r+.07,0,C('#777'),5)}}
  // Join the two sloping track beams with a continuous central walkway.
  const inner=depth=>2.2-.85+.2*(depth-.15)/1.35;
  q(inner(.45),-.45,-inner(.45),-.45,dk,5);
  q(-inner(.55),-.55,inner(.55),-.55,dk,5);
  for(const s of[-1,1]){D.beam(at(i,s*3.15,.55),at(i+1,s*3.15,.55),.05,C('#59656a'),5);D.beam(at(i,s*3.12,-.12),at(i,s*3.15,.55),.05,C('#59656a'),5)}}
 // piers in the median, skipping crossings
 const inter=(x,z)=>P.S.some(s=>Math.abs(z-s.z)<s.road+1.2)&&[0,1,2,3,4,5,6,7].some(i=>Math.abs(x-ax(i))<P.ROAD+1.2);let last=-9;
 for(let i=0;i<n;i++){const p=skyPts[i];if(i-last<6||inter(p[0],p[1]))continue;if(skySt.some(s=>s.axis&&Math.hypot(s.x-p[0],s.z-p[1])<1))continue;last=i;const m=nrm(i),alongZ=Math.abs(m[0])>.7,y0=G(p[0],p[1])-.5,y1=skyY[i]-1.5;const hx=alongZ?.7:.9,hz=alongZ?.9:.7;
   K.box(p[0]-hx,y0,p[1]-hz,p[0]+hx,y1-1.1,p[1]+hz,beamC,1);const cx=alongZ?3.1:.9,cz=alongZ?.9:3.1;const a=[p[0],p[1]];const lo=y1-1.3,hi=y1-.45;const q=(dx,dz,ex,ez)=>K.quad([a[0]+dx*hx,lo,a[1]+dz*hz],[a[0]+ex*hx,lo,a[1]+ez*hz],[a[0]+ex*cx,hi,a[1]+ez*cz],[a[0]+dx*cx,hi,a[1]+dz*cz],beamC,1);q(-1,1,1,1);q(1,-1,-1,-1);q(1,1,1,-1);q(-1,-1,-1,1);K.box(p[0]-cx,hi,p[1]-cz,p[0]+cx,y1,p[1]+cz,beamC,1);box(p[0]-hx,y0,p[1]-hz,p[0]+hx,y1,p[1]+hz);
   for(let k=0;k<2;k++)D.box(p[0]-hx-.01,y0+.7+k*.35,p[1]-hz-.01,p[0]+hx+.01,y0+.87+k*.35,p[1]+hz+.01,C('#d9a514'))}
 for(let i=0;i<n;i+=1){const p=skyPts[i];if(skySt.some(s=>Math.hypot(s.x-p[0],s.z-p[1])<29))continue;const q=skyPts[(i+1)%n];if(Math.abs(p[0]-q[0])>.5&&Math.abs(p[1]-q[1])>.5){solid({x0:Math.min(p[0],q[0])-2.4,x1:Math.max(p[0],q[0])+2.4,z0:Math.min(p[1],q[1])-2.4,z1:Math.max(p[1],q[1])+2.4,y0:skyY[i]-1.5,y1:skyY[i]-.12})}else{const zz=Math.abs(p[0]-q[0])<.5;const w=3.1;solid({x0:Math.min(p[0],q[0])-(zz?w:0),x1:Math.max(p[0],q[0])+(zz?w:0),z0:Math.min(p[1],q[1])-(zz?0:w),z1:Math.max(p[1],q[1])+(zz?0:w),y0:Math.min(skyY[i],skyY[(i+1)%n])-1.5,y1:skyY[i]-.12})}}
 for(const s of skySt){const y=s.y,wx=(a,c)=>s.axis==='z'?[s.x+c,s.z+a]:[s.x+a,s.z+c],R=(bb,a0,c0,y0,a1,c1,y1,c,m,e,sk='')=>{const p=wx(a0,c0),q=wx(a1,c1);bb.box(p[0],y0,p[1],q[0],y1,q[1],c,m,e,sk)},Sx=(a0,c0,y0,a1,c1,y1)=>{const p=wx(a0,c0),q=wx(a1,c1);return solid({x0:Math.min(p[0],q[0]),x1:Math.max(p[0],q[0]),z0:Math.min(p[1],q[1]),z1:Math.max(p[1],q[1]),y0,y1})};
  Sx(-29,-3.6,y-2.4,29,3.6,y-1.02);
  for(const k of[-1,1]){const pc=C('#a8a49c'),gl=C('#7fa6ad'),st=C('#3e4a4e');R(K,-23,k*3.65,y-.45,23,k*8.1,y,pc,9);Sx(-23,k*3.65,y-.45,23,k*8.1,y);R(K,-23,k*3.65,y,23,k*4.15,y+.012,C('#d9a514'));
   for(const a of[-20,-8,8,20]){R(K,a-.5,k*3.2,y-1.9,a+.5,k*7.6,y-.45,beamC,1)}
   for(const a of[-16,0,16]){const g=wx(a,k*7.4),yy=G(...g);R(K,a-.35,k*7,yy-.5,a+.35,k*7.7,y-.45,beamC,1);Sx(a-.35,k*7,yy-.5,a+.35,k*7.7,y-.45)}
   // canopy: steel frames and a tilted glass roof
   for(let a=-20;a<=20;a+=8){R(K,a-.09,k*7.5,y,a+.09,k*7.68,y+3.5,st,5);const p=wx(a,k*7.6),q=wx(a,k*3.3);K.beam([p[0],y+3.45,p[1]],[q[0],y+4.1,q[1]],.16,st,5);Sx(a-.1,k*7.5,y,a+.1,k*7.7,y+3.5)}
   {const a=wx(-22,k*8.2),b=wx(22,k*8.2),c=wx(22,k*3),d=wx(-22,k*3);const q=[[a[0],y+3.45,a[1]],[b[0],y+3.45,b[1]],[c[0],y+4.2,c[1]],[d[0],y+4.2,d[1]]];const flip=(s.axis==='z')===(k>0);K.quad(...(flip?[q[3],q[2],q[1],q[0]]:q),gl,11);K.quad(...(flip?q:[q[3],q[2],q[1],q[0]]).map(v=>[v[0],v[1]-.05,v[2]]),C('#9fb9bd'),0)}
   R(D,-20,k*5.9,y+3.62,20,k*6.05,y+3.68,C('#fff1d6'),10,2.4);
   // back rail with a gap at the stairs
   const gap=[1.8,6];for(const [a,b] of[[-23,gap[0]],[gap[1],23]]){R(K,a,k*7.98,y,b,k*8.06,y+1.15,gl,11);R(K,a,k*7.94,y+1.15,b,k*8.1,y+1.22,st,5);Sx(a,k*7.95,y,b,k*8.1,y+1.4)}for(const a of[-23,23]){R(K,a-.05,k*3.7,y,a+.05,k*8.1,y+1.2,st,5);Sx(a-.05,k*3.7,y,a+.05,k*8.1,y+1.5)}
   // stairs down to the pavement
   R(K,1.8,k*8.1,y-.35,6,k*11.7,y,pc,9);Sx(1.8,k*8.1,y-.35,6,k*11.7,y);const bt=wx(21,k*10.7),g=G(...bt)+.15,N=30;for(let i=0;i<N;i++){const a=lerp(6,21,i/N),yy=lerp(y,g,(i+1)/N);R(K,a,k*9.75,yy-(y-g)/N-.02,a+15/N+.05,k*11.65,yy,pc,1);R(D,a,k*9.75,yy,a+.05,k*11.65,yy+.01,C('#d9a514'))}
   {const p=wx(6,k*9.75),q=wx(21,k*11.65),r={x0:Math.min(p[0],q[0]),x1:Math.max(p[0],q[0]),z0:Math.min(p[1],q[1]),z1:Math.max(p[1],q[1]),axis:s.axis==='z'?'z':'x',a:y,b:g};ramps.push(r)}
   for(const c of[9.72,11.68]){const p=wx(6,k*c),q=wx(21,k*c);K.beam([p[0],y-.35,p[1]],[q[0],g-.3,q[1]],.35,st,5);K.beam([p[0],y+1,p[1]],[q[0],g+1,q[1]],.07,st,5);for(let i=0;i<=8;i++){const t=i/8,x=lerp(p[0],q[0],t),z=lerp(p[1],q[1],t),yy=lerp(y,g,t);K.box(x-.025,yy,z-.025,x+.025,yy+1,z+.025,st,5)}for(let i=0;i<7;i++){const a=lerp(6,21,i/7),b=lerp(6,21,(i+1)/7);Sx(a,k*c-.06,lerp(y,g,(i+1)/7)-.4,b,k*c+.06,lerp(y,g,i/7)+1)}}
   R(K,1.8,k*11.6,y,6,k*11.7,y+1.1,gl,11);Sx(1.8,k*11.6,y,6,k*11.7,y+1.4);R(K,1.8,k*8.1,y,1.9,k*11.7,y+1.1,gl,11);Sx(1.8,k*8.1,y,1.9,k*11.7,y+1.4);R(K,5.9,k*8.1,y,6,k*9.75,y+1.1,gl,11);Sx(5.9,k*8.1,y,6,k*9.7,y+1.4);
   for(const c of[9.75,11.6]){const p=wx(6,k*c),yy=G(...p);K.box(p[0]-.15,yy-.4,p[1]-.15,p[0]+.15,y-.35,p[1]+.15,st,5);box(p[0]-.15,yy-.4,p[1]-.15,p[0]+.15,y-.35,p[1]+.15)}
   for(const a of[-12,12]){R(K,a-1.2,k*7.2,y+.42,a+1.2,k*7.6,y+.48,C('#7a5230'),6);R(K,a-1.1,k*7.35,y,a-1,k*7.5,y+.42,st,5);R(K,a+1,k*7.35,y,a+1.1,k*7.5,y+.42,st,5);Sx(a-1.2,k*7.2,y,a+1.2,k*7.6,y+.48)}
   const sg=(a,c,yy,L,h,txt,sty,dirIn)=>{const p=wx(a-L/2,c),q=wx(a+L/2,c);const f=(s.axis==='z')?(dirIn>0):(dirIn<0);const A=f?p:q,E=f?q:p;sign(txt,[A[0],yy,A[1]],[E[0]-A[0],E[1]-A[1]],h,sty)};
   sg(-12,k*7.9,y+2.3,5,.6,s.name,ST.sky,k);R(K,-14.6,k*7.92,y+2.2,-9.4,k*7.97,y+3,C('#0c4a4a'),5);sg(-12,k*8.0,y+2.3,5,.6,s.name,ST.sky,-k);
   {const p=wx(21.1,k*9.72),q=wx(21.1,k*11.68);for(const v of[p,q])K.box(v[0]-.06,g,v[1]-.06,v[0]+.06,g+2.9,v[1]+.06,st,5);const m=(s.axis==='z')===(k>0)?[p,q]:[q,p];sign('Skyline Loop',[m[0][0],g+2.4,m[0][1]],[m[1][0]-m[0][0],m[1][1]-m[0][1]],.42,ST.sky);sign('Skyline Loop',[m[1][0],g+2.4,m[1][1]],[m[0][0]-m[1][0],m[0][1]-m[1][1]],.42,ST.sky)}}}
 addMesh(K.geo(),outdoor,{cast:true}).name='Skyline viaduct';addMesh(D.geo(),outdoor,{dist:2500});
 makeTrains()}

// ---- trains ----
function carGeo(o){const I=new Builder(true),E=o.sky?new Builder():I,{L,w,h}=o,D=L/2;I.lamp={ox:0,oz:0,sx:2,sz:2.6,cy:h-.1};const doors=[-L/4,L/4],dw=.75,body=o.body,trim=o.trim;
 I.box(-w,-.12,-D,w,0,D,C(o.sky?'#5d6468':'#55565a'),2,0,'');I.quad([-w,h-.1,-D],[w,h-.1,-D],[w,h-.1,D],[-w,h-.1,D],C('#d9dbd6'),0);const bm=o.sky?13:5;
 E.box(-w-.03,h,-D,w+.03,h+.12,D,body,bm,0,'b');E.box(-w+.3,h+.12,-D+.6,w-.3,h+.34,D-.6,tint(body,.7),bm);E.box(-w+.05,-.7,-D+.5,w-.05,-.12,D-.5,C('#1c1d1e'),5);
 for(const z of[-D*.62,D*.62])E.box(-.95,-1,z-1.1,.95,-.6,z+1.1,C('#141414'),5,0,'');
 const seg=[];let z=-D;for(const d of doors){seg.push([z,d-dw]);z=d+dw}seg.push([z,D]);
 for(const s of[-1,1]){const X=(b,y0,z0,y1,z1,c,m,out)=>{const a=s*w,q=s*(w-.05);out?E.box(Math.min(s*(w+.03),a),y0,z0,Math.max(s*(w+.03),a),y1,z1,c,m,0,''):I.box(Math.min(q,a),y0,z0,Math.max(q,a),y1,z1,c,m,0,'')};
  for(const [a,b] of seg){for(const out of[0,1]){const c=out?body:C('#c9cbc6'),m=out?bm:0;X(0,-.12,a,.95,b,c,m,out);X(0,2.05,a,h,b,c,m,out);const n=Math.max(1,Math.round((b-a)/2));for(let i=0;i<=n;i++){const q=lerp(a,b,i/n);X(0,.95,Math.max(a,q-.09),2.05,Math.min(b,q+.09),c,m,out)}}X(0,.55,a,.8,b,trim,bm,1);
   if(b-a>1.4){I.box(s*(w-.5),.4,a+.15,s*(w-.06),.47,b-.15,C(o.seat),4,0,'');I.box(s*(w-.14),.47,a+.15,s*(w-.06),.95,b-.15,C(o.seat),4,0,'')}}
  for(const d of doors){X(0,2.05,d-dw,h,d+dw,body,bm,1);X(0,2.05,d-dw,h,d+dw,C('#c9cbc6'),0,0)}I.box(s*.55-.05,h-.16,-D+.5,s*.55+.05,h-.11,D-.5,C('#f6fbff'),6,1.7,'')
  I.box(s*.75-.015,1.95,-D+.6,s*.75+.015,1.98,D-.6,C('#c9cdcf'),5,0,'')}
 for(const e of[-1,1]){const zz=e*D;for(const [b,g] of[[E,1],[I,0]]){const a=g?zz:zz-e*.05,q=g?zz+e*.05:zz;b.box(-w,-.12,a,w,.95,q,g?body:C('#c9cbc6'),g?bm:0,0,'');b.box(-w,2.05,a,w,h,q,g?body:C('#c9cbc6'),g?bm:0,0,'');for(const x of[-w,-.12,w-.24])b.box(x,.95,a,x+.24,2.05,q,g?body:C('#c9cbc6'),g?bm:0,0,'')}
  for(const x of[-.85,.85])E.box(x-.16,.3,zz,x+.16,.45,zz+e*.08,C(e>0?'#fff6dd':'#ff2a1a'),o.sky?14:6,e>0?4:2.4,'')}
 for(const p of[-L*.36,-L*.08,L*.08,L*.36])I.cyl(0,0,h-.1,p,.02,.02,6,C('#c9cdcf'),5,0,false);
 const win=new Builder();for(const s of[-1,1])win.quad([s*w,.95,-D],[s*w,.95,D],[s*w,2.05,D],[s*w,2.05,-D],[1,1,1]);
 const dr=new Builder(!o.sky);if(dr.l)dr.lamp=I.lamp;dr.box(-.03,0,-dw/2,.03,.95,dw/2,body,bm,0,'');dr.box(-.03,1.95,-dw/2,.03,2.05,dw/2,body,bm,0,'');for(const q of[-dw/2,dw/2-.1])dr.box(-.03,.95,q,.03,1.95,q+.1,body,bm,0,'');
 return{I:I.geo(),E:o.sky?E.geo():null,win:win.geo(),door:dr.geo(),doorMat:o.sky?outdoor:indoor,doors,dw,L,w,h}}
function makeTrains(){const A=carGeo({sky:true,L:13.4,w:1.3,h:2.55,body:C('#e6eaeb'),trim:C('#0f8f8a'),seat:'#1f6f78'}),Bc=carGeo({L:17,w:1.4,h:2.6,body:C('#a9adb0'),trim:C('#1f5fa8'),seat:'#c9792c'});
 const add=(path,g,nc,s0,line,vmax,sts,dy)=>{const LL=nc*(g.L+.45),stops=sts.map(q=>({s:path.find(q.x,q.z)+LL/2-g.L*.0-.2,name:q.name})).sort((a,b)=>a.s-b.s);const t={path,g,line,vmax,dy,s:s0*path.L,v:0,stops,dwell:0,open:0,cars:[],LL};
  for(let i=0;i<nc;i++){const o=new T.Group();o.add(new T.Mesh(g.I,indoor));if(g.E){const m=new T.Mesh(g.E,outdoor);m.castShadow=true;o.add(m)}const w=new T.Mesh(g.win,paneMat);o.add(w);const ds=[];for(const s of[-1,1])for(const d of g.doors)for(const h of[-1,1]){const m=new T.Mesh(g.door,g.doorMat);m.position.set(s*(g.w-.0),0,d+h*g.dw/2);m.userData={z:d+h*g.dw/2,h,s};ds.push(m);o.add(m)}world.add(o);t.cars.push({o,ds,off:i*(g.L+.45)+g.L/2,pos:[0,0,0],yaw:0,pitch:0})}
  let bi=0,bd=1e9;stops.forEach((q,i)=>{const d=((q.s-t.s)%path.L+path.L)%path.L;if(d<bd){bd=d;bi=i}});t.next=bi;trains.push(t)};
 const both=sub.flatMap(s=>[{x:X0+2.4,z:s.z,name:s.name},{x:X0-2.4,z:s.z,name:s.name}]);for(const f of[.02,.19,.35,.52,.69,.85])add(subLine,Bc,4,f,'sub',19,both,1.05);
 for(const p of skyLines)for(const f of[.03,.2,.36,.53,.7,.86])add(p,A,3,f,'sky',17,skySt.map(s=>({...s})),.9)}
const a3=[0,0,0],b3=[0,0,0];
export function stepTrains(dt,cam){for(const t of trains){const L=t.path.L;if(t.dwell>0){t.dwell-=dt;t.v=0;t.open=clamp(t.open+(t.dwell>1.4&&t.dwell<12.4?dt*1.3:-dt*1.3),0,1);if(t.dwell<=0){t.open=0;t.next=(t.next+1)%t.stops.length}}
  else{const d=((t.stops[t.next].s-t.s)%L+L)%L,tv=Math.min(t.vmax,Math.sqrt(2*1.5*Math.max(d-.02,0))+.12);t.v+=clamp(tv-t.v,-4*dt,1.5*dt);const st=t.v*dt;if(d<.12||st>=d){t.s=t.stops[t.next].s;t.dwell=13;t.v=0}else t.s+=st;if(t.s>L)t.s-=L}
  for(const c of t.cars){const h=t.g.L*.34;t.path.at(t.s-c.off+h,a3);t.path.at(t.s-c.off-h,b3);const x=(a3[0]+b3[0])/2,y=(a3[1]+b3[1])/2+t.dy,z=(a3[2]+b3[2])/2;c.dx=x-c.pos[0];c.pos[0]=x;c.pos[1]=y;c.pos[2]=z;const yaw=Math.atan2(a3[0]-b3[0],a3[2]-b3[2]);c.dyaw=yaw-c.yaw;c.yaw=yaw;c.pitch=-Math.atan2(a3[1]-b3[1],2*h);c.o.position.set(x,y,z);c.o.rotation.set(c.pitch,yaw,0,'YXZ');
   const D=Math.hypot(x-cam.x,z-cam.z);c.o.visible=t.line==='sub'?D<170&&cam.y<P.G(x,z)+3:D<1500;if(D<120)for(const m of c.ds)m.position.z=m.userData.z+m.userData.h*(m.userData.s<0?t.open:0)*t.g.dw*.95}}}
