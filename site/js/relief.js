// Real depth on building fronts near the camera: ledges, lintels, piers, fins, brackets, window units, flower boxes, drainpipes.
// Only what is close is made, and it grows out of the wall with distance so nothing pops in.
import * as T from 'three';
import {Builder,C,RNG,clamp,tint} from './util.js';
import * as P from './plan.js';
import {near as solidNear} from './build.js';
import {outdoor} from './shaders.js';
const R0=52,R1=78,CAP={box:14000,metal:9000,ac:500,pot:300,pipe:400};
const kit={},group=new T.Group();
const unit=m=>{const B=new Builder();B.box(-.5,0,0,.5,1,1,[1,1,1],m,0,'n');return B.geo()};
function acUnit(){const B=new Builder(),c=C('#b9b8b0'),d=C('#3c3d3c');B.box(-.33,0,-.05,.33,.4,.42,c,5,0,'n');for(let i=0;i<7;i++)B.box(-.28,.05+i*.045,.42,.28,.07+i*.045,.428,d,5);for(const s of[-1,1])for(let i=0;i<4;i++)B.box(s*.33-(s<0?.006:0),.09+i*.06,.1,s*.33+(s>0?.006:0),.12+i*.06,.34,d,5);B.box(-.3,-.05,0,-.26,0,.36,d,5);B.box(.26,-.05,0,.3,0,.36,d,5);return B.geo()}
function flowerBox(){const B=new Builder(),r=RNG(12);B.box(-.5,0,.02,.5,.2,.26,C('#3a2a1e'),6,0,'n');for(let i=0;i<13;i++)B.ball(-.45+i*.075,.22+r()*.08,.14+r.r(-.05,.05),.07,.09,.07,C(['#3f6a2a','#557f35','#2f5522'][i%3]),7,0,6,4);for(let i=0;i<15;i++)B.ball(r.r(-.46,.46),r.r(.27,.38),r.r(.06,.24),.028,.028,.028,C(['#d9465a','#f0c23c','#e9e4ee','#c05ad0'][i%4]),0,0,5,3);return B.geo()}
function pipe(){const B=new Builder();B.cyl(0,0,1,.09,.05,.05,8,[1,1,1],5,0,false);return B.geo()}
export function initRelief(world){const g={box:unit(0),metal:unit(5),ac:acUnit(),pot:flowerBox(),pipe:pipe()};for(const k in g){const m=new T.InstancedMesh(g[k],outdoor,CAP[k]);m.frustumCulled=false;m.castShadow=k!=='metal';m.receiveShadow=true;m.count=0;m.setColorAt(0,new T.Color(1,1,1));kit[k]=m;group.add(m)}world.add(group);return new Set(Object.values(kit))}
const e=new Float32Array(16);e[15]=1;
/** one piece: along the wall a, up y, size w h d; o wall origin, t along, n outward */
function put(k,w0,a,y,w,h,d,col,out=0){const m=kit[k],i=m.count;if(i>=CAP[k])return;m.count=i+1;const [tx,tz]=w0.t,[nx,nz]=w0.n,x=w0.x+tx*a+nx*out,z=w0.z+tz*a+nz*out;const M=m.instanceMatrix.array,q=i*16;
  M[q]=tx*w;M[q+1]=0;M[q+2]=tz*w;M[q+3]=0;M[q+4]=0;M[q+5]=h;M[q+6]=0;M[q+7]=0;M[q+8]=nx*d;M[q+9]=0;M[q+10]=nz*d;M[q+11]=0;M[q+12]=x;M[q+13]=y;M[q+14]=z;M[q+15]=1;const c=m.instanceColor.array;c[i*3]=col[0];c[i*3+1]=col[1];c[i*3+2]=col[2]}
const hash=(a,b,c)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)};
const cache=new Map();
/** how high a wall is hidden by the house next door */
function hidden(b,t,s,x,z,n){const k=b.id*64+b.tiers.indexOf(t)*4+s;let v=cache.get(k);if(v==null){v=-1e9;const px=x+n[0]*.4,pz=z+n[1]*.4;for(const o of solidNear(px,pz))if(!o.poly&&px>o.x0&&px<o.x1&&pz>o.z0&&pz<o.z1&&o.y1-o.y0>3)v=Math.max(v,o.y1);cache.set(k,v)}return v}
const GREY=C('#6b6a66'),DARK=C('#1d1e1f'),STONE=[.42,.38,.32],WHITE=C('#cfcabd');
function wall(b,t,s,eye){const S=P.STY[b.style],st=b.style;const [xa,za,xb,zb]=[[t.x0,t.z1,t.x1,t.z1],[t.x1,t.z0,t.x0,t.z0],[t.x1,t.z1,t.x1,t.z0],[t.x0,t.z0,t.x0,t.z1]][s];
  const L=Math.hypot(xb-xa,zb-za);if(L<2)return;const T0=[(xb-xa)/L,(zb-za)/L],n=[-T0[1],T0[0]];const ex=eye.x-xa,ez=eye.z-za,out=ex*n[0]+ez*n[1];if(out<-.5||out>R1)return;
  const A=ex*T0[0]+ez*T0[1],reach=Math.sqrt(R1*R1-out*out);if(A<-reach||A>L+reach)return;const hid=hidden(b,t,s,(xa+xb)/2,(za+zb)/2,n);if(hid>t.y1-1)return;
  const n1=Math.max(1,Math.round(L/S.bay)),bay=L/n1,fh=b.fh,W=S.w,base=b.c0||(b.c0=C(b.col)),w0={x:xa,z:za,t:T0,n},y0=b.y+b.gh;
  const c0=Math.max(0,Math.floor((A-reach)/bay)),c1=Math.min(n1-1,Math.floor((A+reach)/bay)),yl=Math.max(t.y0>b.y?t.y0:y0,hid,eye.y-reach),f0=Math.max(0,Math.floor((yl-y0)/fh+.01)),f1=Math.min(Math.ceil((t.y1-y0)/fh-.01)-1,Math.floor((eye.y+reach-y0)/fh));
  const grow=(a,y)=>{const D=Math.hypot(out,a-A,y-eye.y);return clamp((R1-D)/(R1-R0),0,1)};
  const lite=b.c1||(b.c1=tint(base,1.22)),dim=b.c2||(b.c2=tint(base,.82));const ww=(W[1]-W[0])*bay,wc=(W[0]+W[1])/2*bay;
  for(let f=f0;f<=f1;f++){const y=y0+f*fh;if(y<hid-.2)continue;
   const gm=grow(clamp(A,0,L),y);if(gm<=0)continue;
   // full-width bands
   if(st===2)put('box',w0,L/2,y+fh*.9,L+.2,.16,.22*gm,lite);else if(st===6){put('box',w0,L/2,y+fh*.94,L,.36,.2*gm,base)}else if(st===4)put('box',w0,L/2,y+fh*.94,L+.1,.16,.26*gm,lite);else if((st===0||st===7)&&f%5===4)put('box',w0,L/2,y+fh-.12,L+.06,.16,.1*gm,st===7?lite:STONE);
   for(let k=c0;k<=c1+1;k++){const a=k*bay,g=grow(a,y);if(g<=0)continue;
    // between the bays
    if(st===1)put('box',w0,clamp(a,.16,L-.16),y,.34,fh,.17*g,base);else if(st===3)put('metal',w0,a,y,.05,fh,.13*g,GREY);else if(st===5)put('metal',w0,a,y,.09,fh,.2*g,DARK);else if(st===6)put('box',w0,clamp(a,.18,L-.18),y,.42,fh,.2*g,base);
    else if(st===4){const q=clamp(a,.16,L-.16);put('box',w0,q,y,.3,fh*.9,.16*g,lite);put('box',w0,q,y+fh*.86,.42,.12,.24*g,lite);put('box',w0,q,y,.4,.18,.22*g,lite)}
    if(k>c1)continue;const h=hash(b.id,f,k+s*97),mid=a+wc;
    if(st===3){if(k%1===0&&f>=0)put('metal',w0,a+bay/2,y+fh*.2-.03,bay,.05,.07*g,GREY);continue}
    if(st===0||st===7||st===1||st===6||st===4||st===8||st===9){const cc=st===0||st===9?STONE:st===8?WHITE:lite;
     put('box',w0,mid,y+W[2]*fh-.1,ww+.22,.1,.17*g,cc);                                   // sill
     if(st===8)for(const e of[-1,1])put('box',w0,mid+e*(ww/2+.05),y+W[2]*fh-.1,.11,(W[3]-W[2])*fh+.2,.06*g,cc);if(st===0||st===7||st===8||st===9){put('box',w0,mid,y+W[3]*fh,ww+.26,.2,.07*g,cc);if(st===7)put('box',w0,mid,y+W[3]*fh+.2,ww+.42,.08,.18*g,cc);else if(b.id%3===0)put('box',w0,mid,y+W[3]*fh,.18,.27,.12*g,cc)}}
    if((st===0||st===7)&&g>.4&&y>b.y+3){if(h<.11)put('ac',w0,mid,y+W[2]*fh+.02,1,1,g,[1,1,1]);else if(h>.955&&(b.type==='home'||b.type==='apts'||st===7))put('pot',w0,mid,y+W[2]*fh,1,1,g,[1,1,1])}
   }}
  // brackets under the cornice
  if(b.tiers[0]===t&&(st===0||st===4||st===7)){const y=t.y1+.2-.7,g0=grow(clamp(A,0,L),y);if(g0>0&&s===b.dir||g0>0&&hid<t.y1-6){const m=Math.round(L/.62);for(let i=Math.max(0,Math.floor((A-reach)/L*m));i<=Math.min(m,Math.ceil((A+reach)/L*m));i++){const a=clamp(i*L/m,.1,L-.1);put('box',w0,a,y-.2,.13,.34,.3*g0,i%4===0?lite:dim)}}}
  // drainpipes and cables
  if((st===0||st===7)&&t===b.tiers[0]&&hid<b.y+2&&L>5){const a=(b.id%2===0)===!!b.bay?.35:L-.35,g=grow(a,b.y+4),foot=b.y-(b.raise||0)-.12;if(g>0){put('pipe',w0,a,foot,1,t.y1-foot-.5,1,b.id%3?DARK:dim);for(let y=b.y+2;y<t.y1-1;y+=3)put('metal',w0,a,y,.18,.06,.15,DARK)}}
}
let lx=1e9,ly=0,lz=0;
export function stepRelief(eye,on){group.visible=on;if(!on)return;if(Math.abs(eye.x-lx)+Math.abs(eye.y-ly)+Math.abs(eye.z-lz)<2.5)return;lx=eye.x;ly=eye.y;lz=eye.z;for(const k in kit)kit[k].count=0;
  const near=[];for(const b of P.buildings){if(b.poly||b.old||b.plain||b.special==='glasstower')continue;const dx=Math.max(b.x0-eye.x,0,eye.x-b.x1),dz=Math.max(b.z0-eye.z,0,eye.z-b.z1),d=dx*dx+dz*dz;if(d<R1*R1&&eye.y<b.top+R1)near.push([d,b])}near.sort((a,b)=>a[0]-b[0]);
  for(const [,b] of near)for(const t of b.tiers)for(let s=0;s<4;s++)wall(b,t,s,eye);
  for(const k in kit){const m=kit[k];m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceColor.clearUpdateRanges();m.instanceColor.addUpdateRange(0,m.count*3);m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}}
export const reliefInfo=()=>Object.fromEntries(Object.entries(kit).map(([k,m])=>[k,m.count]));
