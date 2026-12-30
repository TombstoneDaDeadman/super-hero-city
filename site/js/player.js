// Movement, collisions, camera and the plain test figure (a stand-in until the heroes are made).
import * as T from 'three';
import {Builder,C,clamp,lerp,polyArea} from './util.js';
import * as P from './plan.js';
import {near,ramps,holes,world} from './build.js';
import {outdoor} from './shaders.js';
import {trains,sub,tunnel,inStation,TUBE} from './transit.js';
import {cars} from './props.js';
import {waterY,isLake,other} from './water.js';
import * as Sp from './space.js';
export const pl={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:-.08,face:0,fly:false,ground:true,ride:null,up:null,indoor:0,under:false,speed:0,swim:false,skim:false,step:.5,cam:0,/* the camera steps back by this much, for enemies as big as houses */far:0};
export const active=new Map(); // building id -> built ground floor
const H=1.8,RAD=.34;
const inR=(o,x,z,m=0)=>x>o.x0-m&&x<o.x1+m&&z>o.z0-m&&z<o.z1+m;
const inHole=(x,z)=>holes.some(h=>x>h[0]&&x<h[2]&&z>h[1]&&z<h[3]);
/** height of the far shores and the harbour island, or null over water */
export function farLand(x,z){const w=Math.sin(z*.006)*60+Math.sin(z*.017)*24;if(x>2330+w)return lerp(4,40,(x-2330-w)/(1270-w));if(x<-2420+w)return lerp(4,70,(-2420+w-x)/(2450+w));return Math.hypot(x+420,z-1650)<80?4.2:null}
/** the city has no ground of its own in another realm */const PG=(x,z)=>Sp.S.mode===4?-1e4:P.G(x,z);
export function terrain(x,z){if(Sp.S.mode===3)return Sp.ground(x,z);if(Sp.S.mode===4)return Sp.S.realm.ground(x,z);if(!P.onLand(x,z))return farLand(x,z)??0;const g=P.G(x,z);if(x<P.black.MID)return P.black.inDry(x,z)?g:g+.15;if(x>P.isle.MID)return g+(P.isle.inStreet(x,z)?0:.15);const {S,ax,ROAD}=P;let road=false;for(let i=0;i<8;i++)if(Math.abs(x-ax(i))<ROAD){road=true;break}
  if(road){let r=0;while(r<P.NR&&z>S[r+1].z)r++;let i=Math.round((x-ax(0))/P.PITCH);if(!P.aveAt(i,clamp(r,0,P.NR-1)))road=false}
  if(!road)for(let j=0;j<=P.NR;j++)if(Math.abs(z-S[j].z)<S[j].road){const c=Math.floor((x-ax(0))/P.PITCH);road=c>=0&&c<7&&P.strAt(j,c);break}
  if(!road&&z>S[11].z&&z<S[19].z&&Math.abs(P.diagDist(x,z))<P.DIAG.hw)road=true;return g+(road?0:.15)}
export function polyPush(poly,x,z,r){let bd=-1e9,bn=null;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L,d=(x-a[0])*nx+(z-a[1])*nz;if(d>bd){bd=d;bn=[nx,nz]}}return bd<r?[bn[0]*(r-bd),bn[1]*(r-bd),bd]:null}
const list=[];export const solidsAt=(x,z)=>solids(x,z).slice();
function solids(x,z){list.length=0;if(Sp.S.mode&&Sp.S.mode!==4)return list;if(pl.up){for(const c of pl.up.col)list.push(c);return list}
  for(const o of near(x,z)){if(o.b&&!pl.bike&&active.has(o.b.id)){continue}if(inR(o,x,z,3))list.push(o)}
  if(/* a motorcycle stays out of the rooms */!pl.bike)for(const a of active.values())if(x>a.b.x0-3&&x<a.b.x1+3&&z>a.b.z0-3&&z<a.b.z1+3){for(const c of a.col)if(inR(c,x,z,2))list.push(c);
    for(const w of a.shell)if(inR(w,x,z,2))list.push(w)}
  for(const c of cars){if(Math.abs(c.pos[0]-x)<5&&Math.abs(c.pos[2]-z)<5){const L=c.k===3?1.1:c.k===2?3.2:2.3,w=c.k===3?.45:.95,q=c.l.axis==='z';list.push({car:1,x0:c.pos[0]-(q?w:L),x1:c.pos[0]+(q?w:L),z0:c.pos[2]-(q?L:w),z1:c.pos[2]+(q?L:w),y0:c.pos[1]-.3,y1:c.pos[1]+(c.k===2?2.9:1.5)})}}
  return list}
/** the solid part of an active building's ground floor outside its furnished room */
export function shellOf(b,room){const y0=b.y-3,y1=b.y+b.gh,o=[];const f=(x0,z0,x1,z1)=>{if(x1-x0>.02&&z1-z0>.02)o.push({x0,z0,x1,z1,y0,y1})};const fd=b.dir,x0=room.x0,x1=room.x1,z0=room.z0,z1=room.z1;
  if(fd<2){f(b.x0,b.z0,x0,b.z1);f(x1,b.z0,b.x1,b.z1);fd===0?f(x0,b.z0,x1,z0):f(x0,z1,x1,b.z1)}else{f(b.x0,b.z0,b.x1,z0);f(b.x0,z1,b.x1,b.z1);fd===2?f(b.x0,z0,x0,z1):f(x1,z0,b.x1,z1)}o.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y0:b.y-3,y1:b.y});return o}
// ---- collision core ----
// The rule that keeps you in the world: every small step starts from a spot that is known to be good and may only end in one.

const tn={},SLACK=TUBE.w-RAD;
/** inside a running tunnel, between stations */
export const tube=(x,z,y,m=0)=>{const t=tunnel(x,z,tn);return t&&!inStation(x,z)&&Math.abs(t.d)<SLACK+m&&y>t.y-1.4&&y<t.y+TUBE.roof+.3?t:null};
const inSub=(x,z,y,t)=>y<t-1.6&&(inStation(x,z)||!!tube(x,z,y,.06));
const pushAt=[0,0,0];
/** how far a standing body reaches into solid o; the way out goes to pushAt */
function reach(o,x,z){if(o.poly){const p=polyPush(o.poly,x,z,RAD);if(!p)return 0;pushAt[0]=p[0];pushAt[1]=p[1];return RAD-p[2]}
  if(!inR(o,x,z,RAD))return 0;const cx=clamp(x,o.x0,o.x1),cz=clamp(z,o.z0,o.z1),dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);
  if(d>1e-5){if(d>=RAD)return 0;pushAt[0]=dx/d*(RAD-d);pushAt[1]=dz/d*(RAD-d);return RAD-d}
  const a=x-o.x0,b=o.x1-x,c=z-o.z0,e=o.z1-z,m=Math.min(a,b,c,e);pushAt[0]=m===a?-a-RAD:m===b?b+RAD:0;pushAt[1]=pushAt[0]?0:m===c?-c-RAD:e+RAD;return m+RAD}
const blocks=(o,y)=>/* Afterburn runs through things */!pl.phase&&o.y1>y+pl.step&&o.y0<y+H-.05;
/** land that rises out of reach in front of you, such as a sea wall */
function bank(x,y,z){if(pl.up)return false;for(const a of active.values())if(x>a.b.x0&&x<a.b.x1&&z>a.b.z0&&z<a.b.z1)return false;if(inHole(x,z)||wet(x,z))return false;const t=terrain(x,z);return t>y+Math.max(.75,pl.phase?2.95:pl.step)&&!inSub(x,z,y,t)}
/** the way out for something that stands at x, z, or null when nothing touches it: the ends of a motorcycle */
export function pushOut(x,y,z){let X=0,Z=0;const L=solids(x,z);for(const o of L)if(blocks(o,y)&&reach(o,x+X,z+Z)>.01){X+=pushAt[0];Z+=pushAt[1]}return X||Z?[X,Z]:null}
export function clear(x,y,z,L,tol=.03){for(const o of L)if(blocks(o,y)&&reach(o,x,z)>tol)return false;return !bank(x,y,z)}
export function groundAt(x,z,y,L){let g=-1e9;if(pl.up)g=pl.up.y;else{let room=false;for(const a of active.values())if(x>a.b.x0&&x<a.b.x1&&z>a.b.z0&&z<a.b.z1){room=true;if(a.b.y<=y+1.2)g=a.b.y}
   if(!room&&(!inHole(x,z)||/* at full speed he is over a stairwell before he can fall into it */pl.phase&&!pl.under&&Math.hypot(pl.vx,pl.vz)>17&&y>terrain(x,z)-1)){const t=wet(x,z)?(pl.skim?waterY(x,z):-60):terrain(x,z);if(!inSub(x,z,y,t))g=t;else if(!inStation(x,z)&&tube(x,z,y,.06))g=tn.y+TUBE.floor}
   for(const r of ramps)if(x>=r.x0-.1&&x<=r.x1+.1&&z>=r.z0&&z<=r.z1){const t=r.axis==='z'?(z-r.z0)/(r.z1-r.z0):(x-r.x0)/(r.x1-r.x0),h=lerp(r.a,r.b,t);if(h<=y+.75&&h>g)g=h}}
  for(const o of L)if(o.y1<=y+pl.step&&o.y1>g){if(o.poly){if(!polyPush(o.poly,x,z,.05))continue}else if(!inR(o,x,z,RAD*.6))continue;g=o.y1}return g}
const safe={x:0,y:0,z:0,ok:false};
/** put the body on the nearest good spot when something has closed around it */
export function settle(){const ok=(x,y,z)=>{const L=solids(x,z);if(!clear(x,y,z,L,.01))return null;const g=groundAt(x,z,y,L);return g>-1e8&&(pl.up||g>-20)?Math.max(g,pl.fly?y:g):null};
  if(pl.up){const u=pl.up;for(const [x,z] of[[pl.x,pl.z],u.lift,[(u.x0+u.x1)/2,(u.z0+u.z1)/2]])for(let r=0;r<3;r+=.25)for(let k=0;k<12;k++){const X=clamp(x+Math.cos(k*.524)*r,u.x0+.4,u.x1-.4),Z=clamp(z+Math.sin(k*.524)*r,u.z0+.4,u.z1-.4),g=ok(X,u.y,Z);if(g!=null){pl.x=X;pl.z=Z;pl.y=g;return true}}return false}
  for(let r=0;r<6;r+=.2)for(const up of[0,.55,1.15,1.75])for(let k=0;k<(r?16:1);k++){const x=pl.x+Math.cos(k*.3927)*r,z=pl.z+Math.sin(k*.3927)*r,g=ok(x,pl.y+up,z);if(g!=null&&pl.y-g<3){pl.x=x;pl.z=z;pl.y=g;return true}}
  if(safe.ok&&Math.hypot(safe.x-pl.x,safe.z-pl.z)<60){pl.x=safe.x;pl.y=safe.y;pl.z=safe.z;pl.vx=pl.vy=pl.vz=0;return true}
  let y=terrain(pl.x,pl.z);for(const o of solids(pl.x,pl.z))if(inR(o,pl.x,pl.z)&&o.y1>y)y=o.y1;pl.y=y;return true}
export const inland=(x,z)=>P.inPier(x,z,.55)||P.atGate(x,z)||x>P.isle.MID&&P.isle.on(x,z,.8)||x<P.black.MID&&P.black.on(x,z,.8)||x<P.isle.MID&&x>P.black.MID&&z>P.LZ0+.8&&z<P.LZ1-.8&&x>P.westX(z)+.8&&x<P.eastX(z)-.8;
/** true over open water */
export const wet=(x,z)=>Sp.S.mode===4?!!other.wet?.(x,z):!Sp.S.mode&&!P.onLand(x,z)&&farLand(x,z)===null;
export function move(dt,wish,jump,down){
  if(pl.ride)return rideMove(dt,wish);if(Sp.move(dt,down))return;
  if(!clear(pl.x,pl.y,pl.z,solids(pl.x,pl.z),.12)){settle();pl.vx*=.3;pl.vz*=.3}
  const sx=pl.x,sz=pl.z,n=clamp(Math.ceil(Math.hypot(pl.vx,pl.vy,pl.vz)*dt/.2),1,48),h=dt/n;
  for(let s=0;s<n;s++){const ox=pl.x,oy=pl.y,oz=pl.z;let x=ox+pl.vx*h,z=oz+pl.vz*h;const L=solids(x,z);
    for(let it=0;it<5;it++){let hit=false;for(const o of L)if(blocks(o,oy)&&reach(o,x,z)>1e-4){x+=pushAt[0];z+=pushAt[1];hit=true}if(!hit)break}
    // tunnel walls: slide along them
    const low=!pl.up&&oy<PG(ox,oz)-1.6,hug=()=>{if(low&&!inStation(x,z)&&tube(x,z,oy,1.6)&&Math.abs(tn.d)>SLACK-.01){const q=(SLACK-.01)*Math.sign(tn.d)-tn.d;x+=tn.nx*q;z+=tn.nz*q}};hug();
    // carriages with closed doors are solid; open doors let you in
    if(!pl.up)for(const t of trains)for(const c of t.cars){const ex=x-c.pos[0],ez=z-c.pos[2];if(ex*ex+ez*ez>130||oy<c.pos[1]-1.6||oy>c.pos[1]+3)continue;const cs=Math.cos(c.yaw),sn=Math.sin(c.yaw),lx=ex*cs-ez*sn,lz=ex*sn+ez*cs,hw=t.g.w,hl=t.g.L/2;if(Math.abs(lx)>hw+RAD||Math.abs(lz)>hl+.2)continue;
      if(oy>c.pos[1]+2)continue;
      const door=!pl.bike&&t.open>.6&&lx<0&&t.g.doors.some(d=>Math.abs(lz-d)<t.g.dw-.12);if(door&&oy>c.pos[1]-.5){if(lx>-hw+.25){pl.ride={t,c,x:lx,z:lz};pl.y=c.pos[1];pl.vx=pl.vz=pl.vy=0;pl.fly=false;pl.x=x;pl.z=z;return}}else{const s=Math.abs(lx)>=hw-.4||Math.abs(lz)<hl-1?Math.sign(lx||1):0;if(s){const nx=s*(hw+RAD+.01)-lx;x+=nx*cs;z-=nx*sn}}}
    hug();
    // railings along the shore: you can jump over them, not walk through them
    /* the wild island has no railings */const kept=!pl.up&&!pl.skim&&ox>P.black.MID&&(P.onLand(ox,oz)?oy<terrain(ox,oz)+1:Math.abs(oy-P.PIER.y)<1&&P.onPier(ox,oz))&&inland(ox,oz),fits=(X,Z)=>clear(X,oy,Z,L)&&(!kept||inland(X,Z));
    if(Sp.S.mode!==4){x=clamp(x,-2560,2350);z=clamp(z,-2350,2350)}
    if(!fits(x,z)){const X=ox+pl.vx*h,Z=oz+pl.vz*h;if(fits(X,oz)){x=X;z=oz}else if(fits(ox,Z)){x=ox;z=Z}else{x=ox;z=oz}}
    // up and down
    let y=oy+pl.vy*h,g=groundAt(x,z,oy,L);
    if(g>oy+.02&&!clear(x,g,z,L)){x=ox;z=oz;g=groundAt(x,z,oy,L)}
    if(pl.vy>0)for(const o of L)if(o.y0>=oy+H-.12&&o.y0<y+H&&(o.poly?polyPush(o.poly,x,z,.1):inR(o,x,z,RAD*.7))){y=Math.max(oy,Math.min(y,o.y0-H-.01));pl.vy=0}
    if(low&&!inStation(x,z)&&tube(x,z,oy,.1)&&y>tn.y+TUBE.roof-H-.05){y=Math.max(oy>tn.y+TUBE.roof-H-.05?tn.y+TUBE.roof-H-.05:oy,tn.y+TUBE.roof-H-.05);pl.vy=Math.min(0,pl.vy)}
    if(!pl.up&&!pl.skim&&g<-20&&wet(x,z)){const wy=waterY(x,z);if(pl.fly){if(y<wy+.35){y=wy+.35;pl.vy=Math.max(0,pl.vy)}pl.swim=false}else if(y<wy-.5)pl.swim=true;pl.ground=false;pl.x=x;pl.y=y;pl.z=z;continue}pl.swim=false;
    if(y<=g+(pl.ground&&!pl.fly&&pl.vy<=0?.42:0)&&pl.vy<=.01){y=g;pl.vy=0;pl.ground=true;if(pl.fly&&down)pl.fly=false}else pl.ground=false;if(y<g)y=g;
    pl.x=x;pl.y=y;pl.z=z}

  // running into something takes the speed out of you
  const ax=(pl.x-sx)/dt,az=(pl.z-sz)/dt;if(Math.abs(ax)<Math.abs(pl.vx)-.01)pl.vx=ax*pl.vx>0?ax:0;if(Math.abs(az)<Math.abs(pl.vz)-.01)pl.vz=az*pl.vz>0?az:0;
  pl.under=!pl.up&&pl.y<PG(pl.x,pl.z)-1.4&&!(pl.y>-4&&wet(pl.x,pl.z));
  if(pl.ground&&!pl.up&&!pl.phase){safe.x=pl.x;safe.y=pl.y;safe.z=pl.z;safe.ok=true}}
/** sit down in one of the pier's rides, and get off again */
export function board(R){R.start();pl.ride={seat:R,o:{},t:{line:'ride',g:{w:1,L:1,h:3}},c:{pos:[0,0,0],yaw:0,pitch:0}};pl.vx=pl.vy=pl.vz=0;pl.fly=pl.swim=false;R.pose(pl.ride.o);if(pl.ride.o.yaw==null){pl.yaw=pl.face=R.look??R.yaw;pl.pitch=-.05}else{pl.yaw=pl.face=pl.ride.y0=pl.ride.o.yaw;pl.pitch=-.1}rideMove(0,[0,0])}
export function leave(){const R=pl.ride?.seat;if(!R)return;pl.ride=null;[pl.x,pl.y,pl.z]=R.exit;pl.yaw=pl.face=R.yaw;pl.pitch=0;pl.vx=pl.vy=pl.vz=0;pl.ground=true}
function rideMove(dt,w){if(pl.ride.seat){const r=pl.ride,o=r.o;r.seat.pose(o);if(o.over)return leave();pl.x=o.x;pl.y=o.y;pl.z=o.z;pl.speed=0;pl.ground=true;pl.under=false;if(o.yaw!=null){const d=o.yaw-r.y0;pl.yaw+=Math.atan2(Math.sin(d),Math.cos(d));r.y0=pl.face=o.yaw}return}const r=pl.ride,c=r.c,t=r.t;const cs=Math.cos(c.yaw),sn=Math.sin(c.yaw);const lx=w[0]*cs-w[1]*sn,lz=w[0]*sn+w[1]*cs;r.x+=lx*3*dt;r.z+=lz*3*dt;const hw=t.g.w-.38,hl=t.g.L/2-.4;pl.yaw+=clamp(c.dyaw||0,-.2,.2);
  const door=t.open>.7&&t.g.doors.some(d=>Math.abs(r.z-d)<t.g.dw-.1);if(r.x<-hw&&door){if(r.x<-t.g.w-.05){const X=-t.g.w-.55;pl.x=c.pos[0]+X*cs+r.z*sn;pl.z=c.pos[2]-X*sn+r.z*cs;pl.y=c.pos[1]+.05;pl.ride=null;pl.under=pl.y<P.G(pl.x,pl.z)-1.4;return}}else r.x=clamp(r.x,-hw,hw);if(r.x>hw)r.x=hw;r.z=clamp(r.z,-hl,hl);
  // seats
  pl.x=c.pos[0]+r.x*cs+r.z*sn;pl.z=c.pos[2]-r.x*sn+r.z*cs;pl.y=c.pos[1]-Math.sin(c.pitch)*r.z;pl.ground=true;pl.vx=pl.vz=lx*0;pl.speed=Math.hypot(lx,lz)*3;pl.under=t.line==='sub'}
// ---- camera ----
function inTrain(x,y,z){if(Sp.S.mode)return false;for(const t of trains)for(const c of t.cars){const ex=x-c.pos[0],ez=z-c.pos[2];if(ex*ex+ez*ez>90||y<c.pos[1]-1||y>c.pos[1]+3.1)continue;const cs=Math.cos(c.yaw),sn=Math.sin(c.yaw);if(Math.abs(ex*cs-ez*sn)<t.g.w+.2&&Math.abs(ex*sn+ez*cs)<t.g.L/2+.2)return true}return false}
function blocked(x,y,z,L){/* a spirit goes through walls, and so does her view */if(pl.ghost||pl.phase)return y<terrain(x,z)+.2;if(!pl.up&&inTrain(x,y,z))return true;for(const o of L)if(y>o.y0-.12&&y<o.y1+.12&&(o.poly?polyPush(o.poly,x,z,.15):inR(o,x,z,.15)))return true;if(!pl.up&&!pl.under&&y<terrain(x,z)+.2&&!inHole(x,z))return true;if(pl.under&&!inStation(x,z)&&!inHole(x,z)&&y<PG(x,z)-1.4){const t=tunnel(x,z,tn);if(!t||Math.abs(t.d)>TUBE.w-.18||y<t.y+.05||y>t.y+TUBE.roof-.15)return true}return false}
export const fig=new T.Group();
let camD=5;const buf=[];
let sh1=.42;
export function camera(cam,dt,first){pl.first=!!first;/* a power throws him about: the view stays with a calmer place */if(pl.anchor){const a=pl.anchor,p={x:pl.x,y:pl.y,z:pl.z};pl.anchor=null;pl.x=a.x;pl.y=a.y;pl.z=a.z;try{camera(cam,dt,first)}finally{Object.assign(pl,p);pl.anchor=a}return}const ch=Math.cos(pl.pitch),d=[Math.sin(pl.yaw)*ch,Math.sin(pl.pitch),-Math.cos(pl.yaw)*ch];const hy=pl.y+1.62+(pl.lift||0);let want=first?0:pl.cam?pl.cam:pl.ride?1.9:pl.indoor||pl.up?2.7:pl.under?3.4:pl.fly?Sp.S.mode?6.6:6.5+Math.min(4,pl.speed*.03):4.6;if(!first&&pl.far)want+=pl.far;
  sh1+=((pl.side||.42)-sh1)*(1-Math.exp(-dt*9));const sh=first||pl.ride?0:sh1,rx=Math.cos(pl.yaw)*sh,rz=Math.sin(pl.yaw)*sh;let ox=pl.x,oz=pl.z,oy=hy+(first?0:.12);
  if(pl.ride?.seat){const s=pl.ride,o=s.o,p=pl.pitch+(o.pitch||0)*.85,c=Math.cos(p),e=[Math.sin(pl.yaw)*c,Math.sin(p),-Math.cos(pl.yaw)*c],D=first||s.seat.still?0:3.3;camD=D;cam.position.set(ox+(s.seat.out||0)-e[0]*D+(o.up?o.up.x*.9:0),pl.y+(s.seat.still?1.5:1.55)-e[1]*D,oz-e[2]*D+(o.up?o.up.z*.9:0));cam.up.set(0,1,0);if(o.up){s.u||=o.up.clone();s.u.lerp(o.up,1-Math.exp(-dt*6));cam.up.copy(s.u)}cam.lookAt(cam.position.x+e[0],cam.position.y+e[1],cam.position.z+e[2]);fig.visible=D>.7;return}
  if(pl.ride){let D=want;const c=pl.ride.c,t=pl.ride.t,cs=Math.cos(c.yaw),sn=Math.sin(c.yaw);for(let q=want;q>0;q-=.1){const x=ox-d[0]*q-c.pos[0],z=oz-d[2]*q-c.pos[2],y=oy-d[1]*q-c.pos[1];D=q;if(Math.abs(x*cs-z*sn)<t.g.w-.16&&Math.abs(x*sn+z*cs)<t.g.L/2-.2&&y<t.g.h-.25&&y>.25)break}camD=D;cam.position.set(ox-d[0]*D,oy-d[1]*D,oz-d[2]*D)}
  else{buf.length=0;buf.push(...solids(pl.x,pl.z));if(want>3.5||pl.fly)for(const o of near(pl.x-d[0]*want,pl.z-d[2]*want))if(!(o.b&&active.has(o.b.id))&&!buf.includes(o))buf.push(o);
   /* on the motorcycle lamp posts and cars that flash past do not push the view about */if(pl.bike){let n=0;for(const o of buf)if(!o.car&&!o.item&&(o.x1-o.x0>1.6||o.z1-o.z0>1.6))buf[n++]=o;buf.length=n}
   let sx=0,sz=0;for(let q=1;q<=4;q++){if(blocked(ox+rx*q/4,oy,oz+rz*q/4,buf))break;sx=rx*q/4;sz=rz*q/4}ox+=sx;oz+=sz;let D=0;for(let q=.12;q<=want+.01;q+=.12){if(blocked(ox-d[0]*q,oy-d[1]*q,oz-d[2]*q,buf))break;D=q}camD=D<camD?D:lerp(camD,D,1-Math.exp(-dt*6));cam.position.set(ox-d[0]*camD,oy-d[1]*camD,oz-d[2]*camD)}
  cam.up.set(0,1,0);cam.lookAt(cam.position.x+d[0],cam.position.y+d[1],cam.position.z+d[2]);fig.visible=!first&&!pl.gone&&camD>.7}

/** first solid thing along a ray: {x,y,z,t,o,nx,ny,nz} or null */
export function ray(x,y,z,d,max=120,skip){let s=.25;for(let t=.3;t<max;t+=s){s=t<40?.25:.45;const X=x+d[0]*t,Y=y+d[1]*t,Z=z+d[2]*t;let hit=null;const u=!pl.up&&Y<PG(X,Z)-1.4;if(pl.up){for(const o of pl.up.col)if(inR(o,X,Z)&&Y>o.y0&&Y<o.y1){hit=o;break}if(!hit&&Y<pl.up.y)hit={floor:1}}
   else{for(const o of near(X,Z)){if(o===skip||Y<o.y0||Y>o.y1||!inR(o,X,Z)||o.b&&active.has(o.b.id))continue;if(o.poly&&!polyPush(o.poly,X,Z,0))continue;hit=o;break}
    if(!hit)for(const a of active.values())if(X>a.b.x0-2&&X<a.b.x1+2&&Z>a.b.z0-2&&Z<a.b.z1+2)for(const o of[...a.col,...a.shell])if(inR(o,X,Z)&&Y>o.y0&&Y<o.y1){hit=o;break}
    if(!hit){if(u){const t2=tunnel(X,Z,tn);if(!inStation(X,Z)&&(!t2||Math.abs(t2.d)>TUBE.w))hit={floor:1}}else if(wet(X,Z)?Y<waterY(X,Z):Y<terrain(X,Z)&&!inHole(X,Z))hit={floor:1,wet:wet(X,Z)}}}
   if(hit){const X0=X-d[0]*s*.6,Y0=Y-d[1]*s*.6,Z0=Z-d[2]*s*.6;let nx=0,ny=0,nz=0;if(hit.floor)ny=1;else if(hit.poly){const p=polyPush(hit.poly,X,Z,.02)||[0,1],l=Math.hypot(p[0],p[1])||1;nx=p[0]/l;nz=p[1]/l}else{const a=X-hit.x0,b=hit.x1-X,c=Z-hit.z0,e=hit.z1-Z,g=hit.y1-Y,m=Math.min(a,b,c,e,d[1]<0?g:9e9);if(m===g&&d[1]<0)ny=1;else if(m===a)nx=-1;else if(m===b)nx=1;else if(m===c)nz=-1;else nz=1}return{x:X0,y:Y0,z:Z0,t,o:hit,nx,ny,nz}}}return null}
/** a wall in front of the body that is tall enough to climb: {nx,nz,o} */
export function wallAhead(x,y,z,dx,dz,reachM=.7,h=1.6){const L=solids(x,z).filter(o=>!(o.car||o.item||o.x1-o.x0<1.1&&o.z1-o.z0<1.1&&o.y1-o.y0<9&&!wallish(o)));
  const at=(X,Y,Z)=>{for(const o of L){if(o.y1<Y||o.y0>Y||!inR(o,X,Z))continue;if(o.poly){const p=polyPush(o.poly,X,Z,.02);if(!p)continue;const l=Math.hypot(p[0],p[1])||1;return{nx:p[0]/l,nz:p[1]/l,o}}const a=X-o.x0,b=o.x1-X,c=Z-o.z0,e=o.z1-Z;/* thin pieces of a shop front: the side that faces us */const wx=dx>0?a:b,wz=dz>0?c:e,m=Math.abs(dx)<.3?wz:Math.abs(dz)<.3?wx:Math.min(wx,wz);return m===wx&&Math.abs(dx)>=.3?{nx:-Math.sign(dx),nz:0,o}:{nx:0,nz:-Math.sign(dz),o}}return null};
  /* a wall is often stacked from sill, glass and lintel, so look at two heights instead of one tall piece */
  for(let s=.2;s<=reachM+RAD;s+=.1){const X=x+dx*s,Z=z+dz*s,r=at(X,y+.9,Z);if(!r)continue;if(h<1||at(X,y+h-.1,Z)||at(X+dx*.35,y+h-.1,Z+dz*.35))return r;if(s>reachM+RAD-.15)break}return null}
const wallish=o=>Math.min(o.x1-o.x0,o.z1-o.z0)<.4&&Math.abs(o.x1-o.x0-o.z1+o.z0)>.05
