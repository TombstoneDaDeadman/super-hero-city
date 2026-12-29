// The old ones of Jotunheim, grown of frost and ice, after Triune's sheet: one on the seat in the Hall of Frost, one asleep among the crystals,
// one that walks round the frozen lake, one on watch by the great gate. Sculpted by herobake/sculpt_frost.py, hung on bones by foeskin.js.
import * as T from 'three';
import * as FS from './foeskin.js';
import {pl} from './player.js';
import {HALL,CRY,LAKE,tunY} from './jotun-land.js';
const PI=Math.PI,OX=6400;
export const load=()=>FS.load('frost');
const L=[{k:'king',s:8.4,x:62,z:HALL.z0+8.6,y:18.2,yaw:PI,sit:1},{k:'sleep',s:5.2,x:CRY.x-14.2,z:CRY.z-3,yaw:PI/2,floor:1},{k:'walk',s:5.8,t:0,v:2.7},{k:'watch',s:6.2,x:93.5,z:-303,y:12,yaw:-PI/2-.5}];
export const giants=[];
export function build(add){for(const [i,o] of L.entries()){const f=FS.make('frost',{size:o.s,eye:o.k==='sleep'?.15:3.4,grain:1,lod:26});f.root.scale.setScalar(o.s);f.root.rotation.order='YXZ';add(f.root);giants.push({...o,f,B:f.B,i,ph:i*1.7,lk:0,ro:0,next:9+i*4,yaw:o.yaw||0})}}
/** the walk round the lake, on the ice near the shore */
const ring=t=>[LAKE.x+Math.cos(t)*LAKE.a*.66,LAKE.z+Math.sin(t)*LAKE.b*.62];
const rest=(B,g,b)=>{B.body.rotation.set(-.02-.012*b,0,0);for(const [s,q] of[['L',-1],['R',1]]){B['au'+s].rotation.set(.05+.02*b,0,-q*(.10-.02*b));B['af'+s].rotation.set(.22+.03*b,0,-q*.10);B['lu'+s].rotation.set(0,0,0);B['ls'+s].rotation.set(0,0,0)}};
export function step(dt,time,cam,x,z,where){const cx=cam.position.x-OX,cy=cam.position.y,cz=cam.position.z;
 for(const g of giants){const B=g.B,r=g.f.root;if(g.k==='walk'){g.t+=dt*g.v/72;const p=ring(g.t),q=ring(g.t+.02);g.x=p[0];g.z=p[1];g.yaw=Math.atan2(q[0]-p[0],-(q[1]-p[1]))}
  const D=Math.hypot(g.x-cx,(g.y??8)+6-cy,g.z-cz),on=D<(g.k==='king'||g.k==='sleep'?170:620);r.visible=on;if(!on)continue;g.f.lod(D);const gy=g.y??where(g.x,g.z),b=Math.sin(time*(g.k==='sleep'?.55:.9)+g.ph),dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);
  // it looks at whoever comes near
  const a=Math.atan2(dx,-dz)-g.yaw,w=Math.atan2(Math.sin(a),Math.cos(a)),see=d<55&&g.k!=='sleep'&&Math.abs(w)<1.9?Math.max(-1,Math.min(1,w)):0;g.lk+=(see-g.lk)*Math.min(1,dt*1.8);g.next-=dt;if(g.next<0){g.next=16+Math.random()*22;if(g.k!=='sleep')g.ro=3.4}g.ro=Math.max(0,g.ro-dt);const ro=Math.min(1,Math.min(g.ro,3.4-g.ro)*2)*(g.ro>0?1:0);
  rest(B,g,b);r.position.set(g.x,gy,g.z);r.rotation.set(0,-g.yaw,0);B.head.rotation.set(-.10*(see?Math.max(-1,Math.min(1,(gy+g.s*1.7-pl.y-1.5)/Math.max(6,d)*3)):0)+.22*ro+.02*b,-g.lk,0);B.jaw.rotation.set(.16-.42*ro+.02*b,0,0);
  if(g.k==='walk'){g.ph+=dt*g.v/g.s*2.75;const s=Math.sin(g.ph),c=Math.cos(g.ph);for(const [k,q] of[['L',-1],['R',1]]){const u=s*q,v=c*q;B['lu'+k].rotation.x=.42*u+.06+.16*Math.max(0,v);B['ls'+k].rotation.x=-.10-.62*Math.max(0,v)-.12*Math.max(0,u);B['au'+k].rotation.x=.05-.34*u;B['af'+k].rotation.x=.34-.14*u}B.body.rotation.set(-.07,.10*s,.035*c);r.position.y=gy-.030*g.s-.018*g.s*Math.cos(2*g.ph)}
  else if(g.k==='king'){r.position.y=g.y+.13*g.s-.90*g.s;B.body.rotation.x=.03+.012*b;for(const [k,q] of[['L',-1],['R',1]]){B['lu'+k].rotation.set(1.50,q*.10,q*.10);B['ls'+k].rotation.set(-1.46,0,0);B['au'+k].rotation.set(.60,0,q*.05);B['af'+k].rotation.set(.62,0,-q*.06)}B.head.rotation.x-=.06}
  else if(g.k==='sleep'){r.position.y=tunY(g.z)+.14*g.s-.90*g.s;r.rotation.x=.20;B.body.rotation.x=.02+.02*b;for(const [k,q] of[['L',-1],['R',1]]){B['lu'+k].rotation.set(q>0?1.35:1.75,-q*.16,q*.20);B['ls'+k].rotation.set(q>0?-.10:-1.05,0,0);B['au'+k].rotation.set(q>0?-.05:.55,0,q*.12);B['af'+k].rotation.set(q>0?.25:.75,0,-q*.2)}B.head.rotation.set(-.52+.03*b,.22,.10);B.jaw.rotation.x=.10-.05*b}
  // nobody walks through one
  const R=g.s*(g.k==='sleep'?.30:.24);if(!pl.fly&&g.k!=='king'&&d<R&&pl.y<gy+g.s*1.8&&d>.01){pl.x-=dx/d*(d-R);pl.z-=dz/d*(d-R)}}}
