// What keeps the city light: far things lose the parts too small to see. The triangles of a shape are put in order of size once;
// from then on one number, how many of them to draw, makes it lighter the further away it is. Nothing swaps, so nothing pops.
import * as T from 'three';
/** px: how many pixels' width a part may shrink to before it goes (per metre of distance, set for the screen by view()); all: draw everything, for the pictures taken from above */
export const lodK={k:.0013,all:false};
/** height of the picture in pixels, field of view in degrees, how coarse (1 is about a pixel and a quarter) */
export const view=(h,fov,coarse=1)=>{lodK.k=Math.min(.004,Math.max(.0008,2*Math.tan(fov*Math.PI/360)/Math.max(1000,h)*1.2*coarse))};
const NB=72,LO=.02,STEP=4,bucket=s=>s<=LO?0:Math.min(NB-1,Math.floor(Math.log2(s/LO)*STEP)+1);
/** order the triangles by size, biggest first. A part whose triangles share corners (a ball, a pipe) counts as one */
export function sorted(g){const ix=g.index.array,p=g.attributes.position.array,n=ix.length/3|0,b=new Uint8Array(n),hist=new Uint32Array(NB);let first=0,area=0,top=-1;
  const close=end=>{const k=end-first;if(!k)return;const s=Math.sqrt(k>2?area/3:area/(k===1?.5:1)),q=NB-1-bucket(s);b.fill(q,first,end);hist[q]+=k;first=end;area=0};
  for(let t=0;t<n;t++){const a=ix[t*3],c=ix[t*3+1],e=ix[t*3+2];if(Math.min(a,c,e)>top)close(t);if(a>top)top=a;if(c>top)top=c;if(e>top)top=e;const A=a*3,B=c*3,E=e*3,ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[E]-p[A],vy=p[E+1]-p[A+1],vz=p[E+2]-p[A+2];area+=.5*Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)}close(n);
  const at=new Uint32Array(NB);let s=0;for(let i=0;i<NB;i++){at[i]=s;s+=hist[i]}/* cut[q]: indices of all parts at least that big */const cut=new Uint32Array(NB+1);for(let i=0;i<NB;i++)cut[i+1]=cut[i]+hist[i]*3;const o=new ix.constructor(ix.length);for(let t=0;t<n;t++){const d=at[b[t]]++*3;o[d]=ix[t*3];o[d+1]=ix[t*3+1];o[d+2]=ix[t*3+2]}
  g.setIndex(new T.BufferAttribute(o,1));g.userData.cut=cut;return g}
/** how many indices to draw when nothing smaller than s metres shows */
export const count=(g,s)=>g.userData.cut[NB-bucket(s)];
const NEAR=.11;/* the near shadow map cannot show anything smaller */
function before(R,s,c,g){g.drawRange.count=lodK.all?count(g,.3):this.userData.n??Infinity}
function after(R,s,c,g){g.drawRange.count=Infinity}
function after2(R,o,c,sc,g){g.drawRange.count=Infinity}
function shade(R,o,c,sc,g){g.drawRange.count=this.userData.ns??Infinity}
/** a mesh with a sorted shape; it draws as much as thin() last allowed */
export function light(m){m.onBeforeRender=before;m.onAfterRender=after;m.onBeforeShadow=shade;m.onAfterShadow=after2;return m}
/** d: metres from the eye to the nearest edge of the mesh; q: how much bigger than its shape it stands. Returns whether anything is left */
export function thin(m,d,q=1){const g=m.geometry,s=d*lodK.k/q,u=m.userData;u.n=count(g,s);u.ns=count(g,Math.max(NEAR/q,s));return u.n>0}
/** two versions in one shape: full is drawn, plain throws the shadow */
export function twin(full,plain){const g=new T.BufferGeometry(),n=full.attributes.position.count;for(const k in full.attributes){const a=full.attributes[k],b=plain.attributes[k],o=new Float32Array(a.array.length+b.array.length);o.set(a.array);o.set(b.array,a.array.length);g.setAttribute(k,new T.BufferAttribute(o,a.itemSize))}
  const i=full.index.array,j=plain.index.array,o=new Uint32Array(i.length+j.length);o.set(i);for(let k=0;k<j.length;k++)o[i.length+k]=j[k]+n;g.setIndex(new T.BufferAttribute(o,1));g.userData.main=[0,i.length];g.userData.dark=[i.length,j.length];g.setDrawRange(0,i.length);g.computeBoundingSphere();g.computeBoundingBox();return g}
const toDark=function(R,o,c,sc,g){const d=g.userData.dark;g.setDrawRange(d[0],d[1])},toMain=function(R,o,c,sc,g){const d=g.userData.main;g.setDrawRange(d[0],d[1])};
export function twinned(m){m.onBeforeShadow=toDark;m.onAfterShadow=toMain;return m}
// ---- crowns of trees: fewer and bigger leaves with distance, drawn by the leaf material (keep() is written there again) ----
export const keep=d=>Math.min(1,Math.max(.1,56/Math.max(d,1)));
function lb(R,s,c,g){g.drawRange.count=this.userData.n??Infinity}
function ls(R,o,c,sc,g){g.drawRange.count=this.userData.ns??Infinity}
export function crown(m){m.onBeforeRender=lb;m.onAfterRender=after;m.onBeforeShadow=ls;m.onAfterShadow=after2;return m}
export function bare(m,d){const n=m.geometry.index.count/6,u=m.userData;u.n=lodK.all?Infinity:Math.ceil(n*keep(d))*6;u.ns=Math.ceil(n*Math.min(.6,keep(d)))*6;return true}
