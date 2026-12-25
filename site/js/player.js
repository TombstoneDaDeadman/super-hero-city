// Movement, collisions, camera and the plain test figure (a stand-in until the heroes are made).
import * as T from 'three';
import {Builder,C,clamp,lerp,polyArea} from './util.js';
import * as P from './plan.js';
import {near,ramps,holes,world} from './build.js';
import {outdoor} from './shaders.js';
import {trains,sub} from './transit.js';
import {cars} from './props.js';
export const pl={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:-.08,face:0,fly:false,ground:true,ride:null,up:null,indoor:0,under:false,speed:0};
export const active=new Map(); // building id -> built ground floor
const H=1.8,RAD=.34;
const inR=(o,x,z,m=0)=>x>o.x0-m&&x<o.x1+m&&z>o.z0-m&&z<o.z1+m;
const inHole=(x,z)=>holes.some(h=>x>h[0]&&x<h[2]&&z>h[1]&&z<h[3]);
export function terrain(x,z){if(!P.onLand(x,z))return 0;const g=P.G(x,z);const {S,ax,ROAD}=P;let road=false;for(let i=0;i<8;i++)if(Math.abs(x-ax(i))<ROAD){road=true;break}
  if(road){let r=0;while(r<P.NR&&z>S[r+1].z)r++;let i=Math.round((x-ax(0))/P.PITCH);if(!P.aveAt(i,clamp(r,0,P.NR-1)))road=false}
  if(!road)for(let j=0;j<=P.NR;j++)if(Math.abs(z-S[j].z)<S[j].road){const c=Math.floor((x-ax(0))/P.PITCH);road=c>=0&&c<7&&P.strAt(j,c);break}
  if(!road&&z>S[11].z&&z<S[19].z&&Math.abs(P.diagDist(x,z))<P.DIAG.hw)road=true;return g+(road?0:.15)}
function polyPush(poly,x,z,r){let bd=-1e9,bn=null;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L,d=(x-a[0])*nx+(z-a[1])*nz;if(d>bd){bd=d;bn=[nx,nz]}}return bd<r?[bn[0]*(r-bd),bn[1]*(r-bd),bd]:null}
const list=[];
function solids(x,z){list.length=0;if(pl.up){for(const c of pl.up.col)list.push(c);return list}
  for(const o of near(x,z)){if(o.b&&active.has(o.b.id)){continue}if(inR(o,x,z,3))list.push(o)}
  for(const a of active.values())if(x>a.x0-3&&x<a.x1+3&&z>a.z0-3&&z<a.z1+3){for(const c of a.col)if(inR(c,x,z,2))list.push(c);
    for(const w of a.shell)if(inR(w,x,z,2))list.push(w)}
  for(const c of cars){if(Math.abs(c.pos[0]-x)<5&&Math.abs(c.pos[2]-z)<5){const L=c.k===2?3.2:2.3,q=c.l.axis==='z';list.push({x0:c.pos[0]-(q?.95:L),x1:c.pos[0]+(q?.95:L),z0:c.pos[2]-(q?L:.95),z1:c.pos[2]+(q?L:.95),y0:c.pos[1]-.3,y1:c.pos[1]+(c.k===2?2.9:1.5)})}}
  return list}
/** the solid part of an active building's ground floor outside its furnished room */
export function shellOf(b,room){const y0=b.y-3,y1=b.y+b.gh,o=[];const f=(x0,z0,x1,z1)=>{if(x1-x0>.02&&z1-z0>.02)o.push({x0,z0,x1,z1,y0,y1})};const fd=b.dir,x0=room.x0,x1=room.x1,z0=room.z0,z1=room.z1;
  if(fd<2){f(b.x0,b.z0,x0,b.z1);f(x1,b.z0,b.x1,b.z1);fd===0?f(x0,b.z0,x1,z0):f(x0,z1,x1,b.z1)}else{f(b.x0,b.z0,b.x1,z0);f(b.x0,z1,b.x1,b.z1);fd===2?f(b.x0,z0,x0,z1):f(x1,z0,b.x1,z1)}o.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y0:b.y-3,y1:b.y});return o}
function groundAt(x,z,y,L){let g=-1e9;const st=.5;if(!pl.up){let room=false;for(const a of active.values())if(x>a.b.x0&&x<a.b.x1&&z>a.b.z0&&z<a.b.z1){room=true;if(a.b.y<=y+1.2)g=a.b.y}
   if(!room&&!inHole(x,z)){const t=terrain(x,z);if(t<=y+1.3||!(pl.under))if(y>t-1.6)g=Math.max(g,t)}
   for(const r of ramps)if(x>=r.x0-.1&&x<=r.x1+.1&&z>=r.z0&&z<=r.z1){const t=r.axis==='z'?(z-r.z0)/(r.z1-r.z0):(x-r.x0)/(r.x1-r.x0),h=lerp(r.a,r.b,t);if(h<=y+.75&&h>g)g=h}}else g=pl.up.y;
  for(const o of L)if(o.y1<=y+st&&o.y1>g){if(o.poly){if(!polyPush(o.poly,x,z,.05))continue}else if(!inR(o,x,z,RAD*.6))continue;g=o.y1}return g}
export function move(dt,wish,jump,down){
  if(pl.ride)return rideMove(dt,wish);
  const n=Math.max(1,Math.ceil(Math.hypot(pl.vx,pl.vy,pl.vz)*dt/.28)),h=dt/Math.min(n,14);
  for(let s=0;s<Math.min(n,14);s++){let x=pl.x+pl.vx*h,z=pl.z+pl.vz*h,y=pl.y+pl.vy*h;const L=solids(x,z);
    for(let it=0;it<2;it++)for(const o of L){if(o.y1<=pl.y+.5||o.y0>=pl.y+H-.05)continue;
      if(o.poly){const p=polyPush(o.poly,x,z,RAD);if(p){x+=p[0];z+=p[1];if(pl.fly){const l=Math.hypot(p[0],p[1])||1,d=(pl.vx*p[0]+pl.vz*p[1])/l;if(d<0){pl.vx-=d*p[0]/l;pl.vz-=d*p[1]/l}}}continue}
      if(!inR(o,x,z,RAD))continue;const cx=clamp(x,o.x0,o.x1),cz=clamp(z,o.z0,o.z1),dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);
      if(d>1e-5){if(d<RAD){x=cx+dx/d*RAD;z=cz+dz/d*RAD}}
      else{const a=x-o.x0,b=o.x1-x,c=z-o.z0,e=o.z1-z,m=Math.min(a,b,c,e);if(m>2.2&&o.y1-pl.y<3&&pl.fly){y=o.y1;continue}if(m===a)x=o.x0-RAD;else if(m===b)x=o.x1+RAD;else if(m===c)z=o.z0-RAD;else z=o.z1+RAD}}
    // ceilings
    if(pl.vy>0)for(const o of L)if(o.y0>=pl.y+H-.12&&o.y0<y+H&&(o.poly?polyPush(o.poly,x,z,.1):inR(o,x,z,RAD*.7))){y=Math.min(y,o.y0-H-.01);pl.vy=0}
    // carriages with closed doors are solid; open doors let you in
    if(!pl.up)for(const t of trains)for(const c of t.cars){const ex=x-c.pos[0],ez=z-c.pos[2];if(ex*ex+ez*ez>130||y<c.pos[1]-1.6||y>c.pos[1]+3)continue;const cs=Math.cos(c.yaw),sn=Math.sin(c.yaw),lx=ex*cs-ez*sn,lz=ex*sn+ez*cs,hw=t.g.w,hl=t.g.L/2;if(Math.abs(lx)>hw+RAD||Math.abs(lz)>hl+.2)continue;
      if(y>c.pos[1]+2){continue}
      const door=t.open>.6&&lx<0&&t.g.doors.some(d=>Math.abs(lz-d)<t.g.dw-.12);if(door&&y>c.pos[1]-.5){if(lx>-hw+.25){pl.ride={t,c,x:lx,z:lz};pl.y=c.pos[1];pl.vx=pl.vz=pl.vy=0;pl.fly=false;pl.x=x;pl.z=z;return}}else{const s=Math.abs(lx)>=hw-.4||Math.abs(lz)<hl-1?Math.sign(lx||1):0;if(s){const nx=s*(hw+RAD+.01)-lx;x+=nx*cs;z-=nx*sn}}}
    pl.under=y<P.G(x,z)-1.4;
    const g=groundAt(x,z,Math.max(y,pl.y),L);if(y<=g+(pl.ground&&!pl.fly&&pl.vy<=0?.42:0)&&pl.vy<=.01){y=g;pl.vy=0;pl.ground=true;if(pl.fly&&down)pl.fly=false}else pl.ground=false;if(y<g)y=g;
    if(y<-1&&!pl.under)y=0;if(y<-14){y=terrain(x,z)}x=clamp(x,-2600,2600);z=clamp(z,-2600,2400);if(y>900)y=900;pl.x=x;pl.y=y;pl.z=z}
}
function rideMove(dt,w){const r=pl.ride,c=r.c,t=r.t;const cs=Math.cos(c.yaw),sn=Math.sin(c.yaw);const lx=w[0]*cs-w[1]*sn,lz=w[0]*sn+w[1]*cs;r.x+=lx*3*dt;r.z+=lz*3*dt;const hw=t.g.w-.38,hl=t.g.L/2-.4;pl.yaw+=clamp(c.dyaw||0,-.2,.2);
  const door=t.open>.7&&t.g.doors.some(d=>Math.abs(r.z-d)<t.g.dw-.1);if(r.x<-hw&&door){if(r.x<-t.g.w-.05){const X=-t.g.w-.55;pl.x=c.pos[0]+X*cs+r.z*sn;pl.z=c.pos[2]-X*sn+r.z*cs;pl.y=c.pos[1]+.05;pl.ride=null;pl.under=pl.y<P.G(pl.x,pl.z)-1.4;return}}else r.x=clamp(r.x,-hw,hw);if(r.x>hw)r.x=hw;r.z=clamp(r.z,-hl,hl);
  // seats
  pl.x=c.pos[0]+r.x*cs+r.z*sn;pl.z=c.pos[2]-r.x*sn+r.z*cs;pl.y=c.pos[1]-Math.sin(c.pitch)*r.z;pl.ground=true;pl.vx=pl.vz=lx*0;pl.speed=Math.hypot(lx,lz)*3;pl.under=t.line==='sub'}
// ---- camera ----
function inTrain(x,y,z){for(const t of trains)for(const c of t.cars){const ex=x-c.pos[0],ez=z-c.pos[2];if(ex*ex+ez*ez>90||y<c.pos[1]-1||y>c.pos[1]+3.1)continue;const cs=Math.cos(c.yaw),sn=Math.sin(c.yaw);if(Math.abs(ex*cs-ez*sn)<t.g.w+.2&&Math.abs(ex*sn+ez*cs)<t.g.L/2+.2)return true}return false}
function blocked(x,y,z,L){if(!pl.up&&inTrain(x,y,z))return true;for(const o of L)if(y>o.y0-.12&&y<o.y1+.12&&(o.poly?polyPush(o.poly,x,z,.15):inR(o,x,z,.15)))return true;if(!pl.up&&!pl.under&&y<terrain(x,z)+.2&&!inHole(x,z))return true;return false}
let camD=5;const buf=[];
export function camera(cam,dt,first){const ch=Math.cos(pl.pitch),d=[Math.sin(pl.yaw)*ch,Math.sin(pl.pitch),-Math.cos(pl.yaw)*ch];const hy=pl.y+1.62;let want=first?0:pl.ride?1.9:pl.indoor||pl.up?2.7:pl.under?3.4:pl.fly?6.5+Math.min(4,pl.speed*.03):4.6;
  const sh=first||pl.ride?0:.42,rx=Math.cos(pl.yaw)*sh,rz=Math.sin(pl.yaw)*sh;let ox=pl.x,oz=pl.z,oy=hy+(first?0:.12);
  if(pl.ride){let D=want;const c=pl.ride.c,t=pl.ride.t,cs=Math.cos(c.yaw),sn=Math.sin(c.yaw);for(let q=want;q>0;q-=.1){const x=ox-d[0]*q-c.pos[0],z=oz-d[2]*q-c.pos[2],y=oy-d[1]*q-c.pos[1];D=q;if(Math.abs(x*cs-z*sn)<t.g.w-.16&&Math.abs(x*sn+z*cs)<t.g.L/2-.2&&y<t.g.h-.25&&y>.25)break}camD=D;cam.position.set(ox-d[0]*D,oy-d[1]*D,oz-d[2]*D)}
  else{buf.length=0;buf.push(...solids(pl.x,pl.z));if(want>3.5||pl.fly)for(const o of near(pl.x-d[0]*want,pl.z-d[2]*want))if(!(o.b&&active.has(o.b.id))&&!buf.includes(o))buf.push(o);
   let sx=0,sz=0;for(let q=1;q<=4;q++){if(blocked(ox+rx*q/4,oy,oz+rz*q/4,buf))break;sx=rx*q/4;sz=rz*q/4}ox+=sx;oz+=sz;let D=0;for(let q=.12;q<=want+.01;q+=.12){if(blocked(ox-d[0]*q,oy-d[1]*q,oz-d[2]*q,buf))break;D=q}camD=D<camD?D:lerp(camD,D,1-Math.exp(-dt*6));cam.position.set(ox-d[0]*camD,oy-d[1]*camD,oz-d[2]*camD)}
  cam.up.set(0,1,0);cam.lookAt(cam.position.x+d[0],cam.position.y+d[1],cam.position.z+d[2]);fig.visible=!first&&camD>.7}
// ---- the figure ----
export const fig=new T.Group();const limbs={};
{const suit=C('#4b535b'),lt=C('#8f979d'),sk=C('#9aa1a6'),bt=C('#2b3036'),mat=outdoor;const part=(fn,x=0,y=0,z=0,parent=fig)=>{const b=new Builder();fn(b);const g=new T.Group();g.position.set(x,y,z);const m=new T.Mesh(b.geo(),mat);m.castShadow=true;m.receiveShadow=true;g.add(m);parent.add(g);return g};
 limbs.body=part(b=>{b.ball(0,.32,0,.215,.27,.135,suit,0,0,14,10);b.ball(0,.08,0,.165,.2,.12,suit,0,0,14,8);b.ball(0,-.05,0,.175,.13,.125,bt,0,0,14,8);b.ball(-.18,.46,0,.085,.085,.085,suit,0,0,10,7);b.ball(.18,.46,0,.085,.085,.085,suit,0,0,10,7);b.cyl(0,.5,.66,0,.065,.055,10,sk);b.box(-.17,-.01,-.128,.17,.045,.128,lt,5,0,'')},0,.98);
 limbs.head=part(b=>{b.ball(0,.1,0,.098,.128,.112,sk,0,0,16,12);b.ball(0,.135,.018,.106,.115,.112,C('#8f979d'),0,0,14,9)},0,.66,0,limbs.body);
 const arm=s=>{const a=part(b=>{b.cyl(0,-.29,0,0,.05,.065,10,suit);b.ball(0,-.29,0,.052,.052,.052,suit)},s*.235,.46,0,limbs.body);a.fore=part(b=>{b.cyl(0,-.26,0,0,.042,.052,10,lt);b.ball(0,-.31,0,.045,.07,.05,bt)},0,-.29,0,a);return a};limbs.al=arm(-1);limbs.ar=arm(1);
 const leg=s=>{const a=part(b=>{b.cyl(0,-.43,0,0,.068,.095,12,suit);b.ball(0,-.43,0,.07,.07,.07,suit)},s*.095,.93,0);a.shin=part(b=>{b.cyl(0,-.4,0,0,.05,.069,12,bt);b.ball(0,-.45,-.045,.055,.05,.125,bt)},0,-.43,0,a);return a};limbs.ll=leg(-1);limbs.lr=leg(1)}
let ph=0,lean=0;
export function animate(dt){fig.position.set(pl.x,pl.y,pl.z);const sp=pl.speed,mv=sp>.3;let d=((-pl.face-fig.rotation.y+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;fig.rotation.y+=d*(1-Math.exp(-dt*12));const L=limbs,k=1-Math.exp(-dt*12),s=(o,a,v)=>o.rotation[a]+=(v-o.rotation[a])*k;
  if(pl.fly&&!pl.ground){const f=clamp(sp/28,0,1);lean=lerp(lean,f*1.32,1-Math.exp(-dt*5));fig.rotation.x=0;fig.children.forEach(()=>{});fig.rotation.order='YXZ';fig.rotation.x=-lean;s(L.ll,'x',-.05);s(L.lr,'x',.22*(1-f*.6));s(L.ll.shin,'x',-.08);s(L.lr.shin,'x',-.5*(1-f));s(L.al,'x',lerp(-.1,-.2,f));s(L.ar,'x',lerp(-.1,2.95,f));s(L.al,'z',-.22*(1-f*.5));s(L.ar,'z',.22*(1-f));s(L.al.fore,'x',.15);s(L.ar.fore,'x',.1);s(L.head,'x',f*.95);s(L.body,'x',0)}
  else{lean=lerp(lean,0,1-Math.exp(-dt*9));fig.rotation.x=-lean;const run=clamp((sp-3)/7,0,1);ph+=dt*(mv?lerp(5.2,10.5,run)*Math.min(1.35,.5+sp/8):0);const w=Math.sin(ph),A=mv?lerp(.42,.95,run):0;
   if(!pl.ground){s(L.ll,'x',.7);s(L.lr,'x',-.2);s(L.ll.shin,'x',-1);s(L.lr.shin,'x',-.5);s(L.al,'x',-.5);s(L.ar,'x',.7);}
   else{s(L.ll,'x',w*A);s(L.lr,'x',-w*A);s(L.ll.shin,'x',mv?-Math.max(0,Math.cos(ph))*(.6+run):-.02);s(L.lr.shin,'x',mv?-Math.max(0,-Math.cos(ph))*(.6+run):-.02);s(L.al,'x',-w*A*.8);s(L.ar,'x',w*A*.8)}
   s(L.al.fore,'x',.18+run*1.2);s(L.ar.fore,'x',.18+run*1.2);s(L.al,'z',-.09);s(L.ar,'z',.09);s(L.body,'x',-run*.2);s(L.head,'x',run*.12)}}
