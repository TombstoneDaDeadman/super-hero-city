import * as Sfx from './sound.js';
// Street doors. Every building has them; the ones you can use swing open as you walk up.
import * as T from 'three';
import {Builder,C,clamp} from './util.js';
import * as P from './plan.js';
import {world,lod} from './build.js';
import {outdoor,doorGlass} from './shaders.js';
const PAINT=['#3a0f10','#10261c','#0f1a2c','#141414','#4a2a16','#2c1a10','#5a4a2c','#16303a'].map(C);
// one leaf, hinge at x = 0, one metre wide and tall; scaled to fit each opening
function woodLeaf(){const B=new Builder(),w=[1,1,1],t=.028;B.box(.005,.004,-t,.995,.996,t,w,13,0,'');
 for(const s of[-1,1]){const z0=s*t,z1=s*(t+.014);for(const [a,b] of[[.07,.27],[.32,.60]])for(const [x0,y0,x1,y1] of[[.14,a,.86,a+.012],[.14,b-.012,.86,b],[.14,a,.165,b],[.835,a,.86,b]])B.box(x0,y0,Math.min(z0,z1),x1,y1,Math.max(z0,z1),w,13,0,'');
  B.box(.2,.67,Math.min(z0,s*(t+.004)),.8,.92,Math.max(z0,s*(t+.004)),C('#0c1114'),11,0,'');B.box(.9,.41,Math.min(z0,s*(t+.02)),.955,.49,Math.max(z0,s*(t+.02)),C('#b08a3c'),5,0,'');B.ball(.928,.445,s*(t+.05),.032,.014,.03,C('#c9a24c'),5,0,10,6);B.box(.06,.015,Math.min(z0,s*(t+.005)),.94,.055,Math.max(z0,s*(t+.005)),C('#a8823a'),5,0,'')}return B.geo()}
function glassLeaf(){const B=new Builder(),w=[1,1,1],t=.026;B.box(.005,.004,-t,.07,.996,t,w,5,0,'');B.box(.93,.004,-t,.995,.996,t,w,5,0,'');B.box(.07,.004,-t,.93,.10,t,w,5,0,'');B.box(.07,.955,-t,.93,.996,t,w,5,0,'');B.box(.07,.40,-t*.8,.93,.425,t*.8,w,5,0,'');
 for(const s of[-1,1]){B.box(.84,.3,s*(t+.05)-.014,.868,.62,s*(t+.05)+.014,C('#b9bcbd'),5,0,'');for(const y of[.32,.59])B.box(.845,y,Math.min(s*t,s*(t+.05)),.863,y+.012,Math.max(s*t,s*(t+.05)),C('#b9bcbd'),5,0,'')}return B.geo()}
const DIRS=[[0,1],[0,-1],[1,0],[-1,0]],leaves=[];let mW=[],mG=[],mP=[];const M=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),SC=new T.Vector3(),UP=new T.Vector3(0,1,0);
function place(l){const a=l.yaw+l.side*l.open*1.62;Q.setFromAxisAngle(UP,a);M.compose(V.set(l.x,l.y,l.z),Q,SC.set(l.w*l.side,l.h,1));l.mesh.setMatrixAt(l.i,M);l.pane?.setMatrixAt(l.i,M)}
/** right vector r and inward vector n of a wall; c = middle of the opening at floor level */
function pair(c,y,r,w,h,wood,col,b,group){const yaw=Math.atan2(-r[1],r[0]);for(const s of[1,-1])group.push({x:c[0]-r[0]*w/2*s,z:c[1]-r[1]*w/2*s,y,w:w/2-.004,h,yaw,side:s,open:0,wood,col,b})}
export function buildDoors(){const all=[],D=new Builder();
 const frame=(c,y,r,n,w,h,col)=>{const at=(a,o)=>[c[0]+r[0]*a+n[0]*o,c[1]+r[1]*a+n[1]*o];const bar=(a0,a1,y0,y1,o0,o1,cl,m=5,e=0)=>{const q=[at(a0,o0),at(a1,o0),at(a1,o1),at(a0,o1)];D.quad([q[0][0],y0,q[0][1]],[q[1][0],y0,q[1][1]],[q[1][0],y1,q[1][1]],[q[0][0],y1,q[0][1]],cl,m,e);D.quad([q[3][0],y0,q[3][1]],[q[0][0],y0,q[0][1]],[q[0][0],y1,q[0][1]],[q[3][0],y1,q[3][1]],cl,m,e);D.quad([q[1][0],y0,q[1][1]],[q[2][0],y0,q[2][1]],[q[2][0],y1,q[2][1]],[q[1][0],y1,q[1][1]],cl,m,e);D.quad([q[0][0],y1,q[0][1]],[q[1][0],y1,q[1][1]],[q[2][0],y1,q[2][1]],[q[3][0],y1,q[3][1]],cl,m,e)};
  const k=C('#050505');bar(-w/2,w/2,y,y+h,-.02,.02,k,0);bar(-w/2-.14,-w/2,y,y+h+.14,-.12,.05,col);bar(w/2,w/2+.14,y,y+h+.14,-.12,.05,col);bar(-w/2,w/2,y+h,y+h+.14,-.12,.05,col);bar(-w/2-.3,w/2+.3,y+h+.14,y+h+.3,-.34,.05,col);bar(-w/2-.1,w/2+.1,y-.4,y+.02,-.45,.05,C('#7d7871'),1);bar(-.12,.12,y+h+.02,y+h+.1,-.2,-.12,C('#ffd9a0'),10,2.2)};
 for(const b of P.buildings){if(b.old)continue;
  if(b.enter&&!b.poly){const d=DIRS[b.dir],r=[d[1],-d[0]],o=b.fr.door,w=o.x1-o.x0,wood=b.type==='home'||b.type==='apts'&&b.id%3>0||b.type==='bar'||b.type==='warehouse';const c=[b.door[0]-d[0]*.09,b.door[1]-d[1]*.09];const f=P.frame(b),p0=f(o.x0,0),p1=f(o.x1,0),R=[(p1[0]-p0[0])/w,(p1[1]-p0[1])/w],m=f((o.x0+o.x1)/2,.09);
    if(w>2.6){for(const s of[-1,1]){const q=f((o.x0+o.x1)/2+s*w/4,.09);pair(q,b.y+.015,R,w/2,o.y1-.02,false,C('#6d5a34'),b,all)}}else pair(m,b.y+.015,R,w,o.y1-.02,wood,wood?PAINT[b.id%8]:C(b.id%2?'#1b1c1d':'#5e6264'),b,all)}
  else if(b.poly){const q=b.poly;let best=null;for(let i=0;i<q.length;i++){const e=q[i],a=q[(i+1)%q.length],L=Math.hypot(e[0]-a[0],e[1]-a[1]);if(L<5)continue;const r=[(e[0]-a[0])/L,(e[1]-a[1])/L],out=[-r[1],r[0]],mx=(a[0]+e[0])/2,mz=(a[1]+e[1])/2;const open=!P.buildings.some(o=>o!==b&&mx+out[0]*1.5>o.x0&&mx+out[0]*1.5<o.x1&&mz+out[1]*1.5>o.z0&&mz+out[1]*1.5<o.z1);if(!open)continue;const c=[mx,mz],y=Math.max(b.y,P.G(mx+out[0],mz+out[1])+.15);frame([mx,mz],y,r,[-out[0],-out[1]],1.9,2.5,C('#3a342a'));pair([mx+out[0]*.07,mz+out[1]*.07],y+.02,r,1.9,2.48,b.id%2===0,b.id%2===0?PAINT[b.id%8]:C('#2a2b2c'),null,all)}}
  else{const f=P.frame(b),p0=f(0,0),p1=f(1,0),q=f(0,1),R=[p1[0]-p0[0],p1[1]-p0[1]],n=[q[0]-p0[0],q[1]-p0[1]],c=f(b.W/2,0),y=Math.max(b.y,b.y),wood=b.type==='home'||b.style===0||b.style===7;frame(c,y,R,n,1.9,2.5,b.type==='home'?C('#cfc8b8'):C('#2b2824'));pair([c[0]-n[0]*.07,c[1]-n[1]*.07],y+.02,R,1.9,2.48,wood,wood?PAINT[b.id%8]:C('#2a2b2c'),null,all)}}
 const cells=new Map();for(const l of all){const k=(l.wood?'w':'g')+Math.floor(l.x/200)+'_'+Math.floor(l.z/200);(cells.get(k)||cells.set(k,[]).get(k)).push(l)}
 const gw=woodLeaf(),gg=glassLeaf(),pane=new T.PlaneGeometry(.86,.86);pane.translate(.5,.53,0);const outD=outdoor.clone();outD.side=T.DoubleSide;outD.onBeforeCompile=outdoor.onBeforeCompile;outD.customProgramCacheKey=()=>'outdoorD';const col=new T.Color();
 for(const [k,a] of cells){const wd=k[0]==='w',m=new T.InstancedMesh(wd?gw:gg,outD,a.length),p=wd?null:new T.InstancedMesh(pane,doorGlass,a.length);a.forEach((l,i)=>{l.i=i;l.mesh=m;l.pane=p;m.setColorAt(i,col.setRGB(...l.col));place(l)});for(const x of[m,p])if(x){x.receiveShadow=true;x.castShadow=x===m;x.computeBoundingSphere();x.renderOrder=x===p?4:0;world.add(x);lod.push({m:x,c:x.boundingSphere.center,r:x.boundingSphere.radius,d:240})}}
 const F=new T.Mesh(D.geo(),outdoor);F.receiveShadow=true;world.add(F);
 for(const l of all)if(l.b)(l.b.leaves||=[]).push(l);return all.length}
/** swing the doors of buildings close to the player */
export function stepDoors(dt,active,pl){for(const {b} of active)if(b.leaves){const dx=pl.x-b.door[0],dz=pl.z-b.door[1],near=!pl.up&&Math.abs(pl.y-b.y)<3.5&&dx*dx+dz*dz<(b.special?30:14.5),k=1-Math.exp(-dt*(near?9:3.2));for(const l of b.leaves){const t=near?1:0;if(near&&l.open===0)Sfx.cue('door',.18,1.23,.8);if(Math.abs(t-l.open)<.002){if(l.open!==t){l.open=t;place(l);l.mesh.instanceMatrix.needsUpdate=true;if(l.pane)l.pane.instanceMatrix.needsUpdate=true}continue}l.open+=(t-l.open)*k;place(l);l.mesh.instanceMatrix.needsUpdate=true;if(l.pane)l.pane.instanceMatrix.needsUpdate=true}}}
