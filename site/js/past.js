// Looking back: what every hero's memory is played with. It turns the picture into something remembered, puts up a room of its own (sets.js), lets
// people from back then act in it, and can hand the player a child to walk with: one stick, no powers, its own view behind him. Atlas's own memory is
// in past-atlas.js; the next hero needs only a file like that one and rooms to play in.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import {U} from './shaders.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as F from './fx.js';
import * as Mi from './missions.js';
import * as Mv from './foemoves.js';
import * as Th from './thugs.js';
import * as Kin from './kin.js';
import * as St from './sets.js';
import * as Sfx from './sound.js';
import {hand as heroHand} from './figure.js';
import {sm,wrap,run,words,tick} from './stage.js';
const {pl}=K,{M,group}=Mi,V=T.Vector3;
// ---- over the whole picture: a colour that comes and goes, and a line that says when this was ----
let veilE=null,cardE=null;const el=(id,css)=>{const e=document.createElement('div');e.id=id;e.style.cssText=css;document.body.append(e);return e};
/** v: how much of it, 0 to 1 */
export function veil(v,c='#fff'){if(!veilE){if(!v)return;veilE=el('veil','position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0')}veilE.style.background=c;veilE.style.opacity=clamp(v,0,1);veilE.hidden=v<=0}
export function card(t,sub){if(!cardE){if(!t)return;cardE=el('when','position:fixed;left:6vw;bottom:15vh;z-index:3;pointer-events:none;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,.8);transition:opacity .7s;opacity:0');cardE.append(document.createElement('b'),document.createElement('span'));cardE.firstChild.style.cssText='display:block;font:700 clamp(30px,4.6vw,62px) "Barlow Condensed","Arial Narrow",sans-serif;line-height:1';cardE.lastChild.style.cssText='display:block;margin-top:8px;font:500 clamp(16px,1.7vw,24px) Barlow,sans-serif;opacity:.9'}if(t){cardE.firstChild.textContent=t;cardE.lastChild.textContent=sub||''}cardE.style.opacity=t?1:0}
/** the colours of something remembered */export const grade=v=>{U.uPast.value=v};
/** a violet light from somewhere below. p: where, k: how strong. It falls on the room and on whoever stands in it */
let lamp=0;export function glow(p,k){lamp=k;U.uVio.value.set(p[0],p[1],p[2],Math.max(0,k))}
function onPeople(){if(lamp<=0&&!onPeople.was)return;onPeople.was=lamp>0;const v=U.uVio.value,c=M.cine?.l||[pl.x,pl.y,pl.z],d=(v.x-c[0])**2+(v.z-c[2])**2,k=lamp/(1+d*.16);U.uFlP.value.set(v.x,v.y-.4,v.z);U.uFlC.value.setRGB(.34*k,.12*k,.75*k)}
// ---- dark under everybody's feet: indoors nobody throws a shadow of his own ----
let blobM=null;const blobG=()=>new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);function blob(){if(!blobM){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.45,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle='#000';g.fillRect(0,0,64,64);g.fillStyle=q;g.fillRect(0,0,64,64);blobM=new T.MeshBasicMaterial({alphaMap:new T.CanvasTexture(c),color:0,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3})}const m=new T.Mesh(blobG(),blobM);m.renderOrder=3;return m}
// ---- a comic book one can hold ----
/** cover: draw(g,w,h). open: how far it is opened, 0 to 1 */
export function book(cover,inside){const tex=d=>{const c=document.createElement('canvas');c.width=256;c.height=384;d(c.getContext('2d'),256,384);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t},mat=(map,c=.62)=>new T.MeshBasicMaterial({map,color:new T.Color(c,c*.97,c*.9),side:T.FrontSide});const g=new T.Group(),W=.17,HH=.255,L=new T.Group(),R=new T.Group(),p=()=>new T.PlaneGeometry(W,HH).translate(W/2,0,0),a=tex(cover),b=tex(inside),back=tex((g,w,h)=>{g.fillStyle='#2c3a66';g.fillRect(0,0,w,h);g.fillStyle='#e8d9a8';g.fillRect(20,20,w-40,h*.5)});
 /* the spine lies on y; R is the front of the book */const cov=new T.Mesh(p(),mat(a)),in1=new T.Mesh(p().rotateY(Math.PI).translate(W,0,0),mat(b)),bk=new T.Mesh(p().rotateY(Math.PI).translate(W,0,0),mat(back)),in2=new T.Mesh(p(),mat(b));cov.position.z=.005;in2.position.z=.001;L.add(cov,in1);R.add(bk,in2);g.add(L,R);
 const o={g,open:1,set(v){o.open=v;L.rotation.y=-Math.PI*v*.82;R.rotation.y=-v*.28;return o},free(){for(const m of[cov,in1,bk,in2]){m.geometry.dispose();m.material.map.dispose();m.material.dispose()}g.removeFromParent()}};o.set(1);group.add(g);return o}
const a_=new V(),b_=new V(),c_=new V(),m4=new T.Matrix4();
/** between two hands, turned towards whoever reads it. up: how far it leans back, 0 flat to 1 upright */
export function hold(o,A,B,yaw,up=.6,lift=.05){a_.copy(A).add(B).multiplyScalar(.5);const s=Math.sin(yaw),c=Math.cos(yaw);/* from him to what he looks at */b_.set(s,0,-c);const q=up*1.35;/* the pages look back at him */c_.set(-b_.x*Math.sin(q),Math.cos(q),-b_.z*Math.sin(q));const top=new V(b_.x*Math.cos(q),Math.sin(q),b_.z*Math.cos(q)),right=new V().crossVectors(top,c_);m4.makeBasis(right,top,c_);o.g.quaternion.setFromRotationMatrix(m4);o.g.position.copy(a_).addScaledVector(top,.06+lift*.5).addScaledVector(c_,lift)}
/** the hands of a person, and of the hero who is being played */
export const hands=f=>[f.m.userData.J.al.hand,f.m.userData.J.ar.hand].map((h,i)=>{h.updateWorldMatrix(true,false);return new V(0,-.09,-.02).applyMatrix4(h.matrixWorld)});
export const own=()=>[heroHand(-1,new V()),heroHand(1,new V())];
// ---- hands that have to be somewhere exactly: folded, on the hips, behind the back, on a shoulder ----
/** where the wrists go, seen from the chest (right, up, back; for a grown man), and which way the elbow points */
export const REACH={folded:{al:[.10,.25,-.25,-.7,-.7,.1],ar:[-.10,.20,-.27,.7,-.7,.1]},hips:{al:[-.20,.06,-.08,-1,.1,.8],ar:[.20,.06,-.08,1,.1,.8]},behind:{al:[-.05,.03,.19,-1,0,.5],ar:[.05,.03,.19,1,0,.5]}};
const t_=new V(),h_=new V(),e_=new V(),u_=new V(),l_=new V(),q1=new T.Quaternion(),q2=new T.Quaternion(),q0=new T.Quaternion();
/** bends one arm until the wrist is at t (in the space of the chest); k: how far on the way there */
function bend(A,t,hint,k){const U_=A.fore.position,W_=A.fore.children.find(c=>c===A.hand).position,a=U_.length(),b=W_.length();t_.copy(t).sub(A.position);const d=Math.min(t_.length(),(a+b)*.995);t_.normalize();h_.copy(hint).addScaledVector(t_,-hint.dot(t_)).normalize();const c=clamp((a*a+d*d-b*b)/(2*a*d),-1,1);e_.copy(t_).multiplyScalar(a*c).addScaledVector(h_,a*Math.sqrt(1-c*c));u_.copy(U_).normalize();q1.setFromUnitVectors(u_,l_.copy(e_).normalize());l_.copy(t_).multiplyScalar(d).sub(e_).normalize().applyQuaternion(q0.copy(q1).invert());q2.setFromUnitVectors(u_.copy(W_).normalize(),l_);A.quaternion.slerp(q1,k);A.fore.quaternion.slerp(q2,k)}
const g_=new V(),i_=new V();function reach(f,dt,first){const J=f.m.userData.J,r=REACH[f.pose];f.rk=first?1:Math.min(1,(f.rk||0)+dt*3);if(f.pose!==f.was){f.rk=first?1:0;f.was=f.pose}const k=sm(f.rk);if(r){const z=Math.abs(J.al.position.y)/.454;for(const s of['al','ar'])bend(J[s],g_.set(r[s][0],r[s][1],r[s][2]).multiplyScalar(z),i_.set(r[s][3],r[s][4],r[s][5]),k)}
 /* touch: a place in the world for the right hand */if(f.touch){J.body.updateWorldMatrix(true,false);bend(J.ar,J.body.worldToLocal(g_.copy(f.touch)),i_.set(1,-.8,.2),1)}}
// ---- a room with people in it ----
/** r: a finished room of sets.js. Everything in it is given in metres of the room: u along the front, w in from it, y up */
export function scene(r,{solo=true}={}){const all=[],y=r.y,at=(u,w)=>r.f(u,w),hooks=Mi.hook(),S={r,y,at,all,
  /** put it up and stand the hidden hero in the middle of it */
  open(u=r.W/2,w=r.D/2){group.add(r.g);hooks.solo?.(solo);if(r.street)return S;/* a street is a street: nothing is put up */pl.up=r;const [x,z]=at(u,w);pl.x=x;pl.z=z;pl.y=y;pl.fly=false;pl.ground=true;pl.vx=pl.vy=pl.vz=0;pl.speed=0;pl.gone=true;return S},
  close(){for(const f of[...all])S.out(f);r.g.removeFromParent();if(pl.up===r)pl.up=null;hooks.solo?.(false);glow([0,-99,0],0);onPeople()},
  put(name,u,w,u2,w2,pose='idle'){const m=Kin.has(name)?Kin.make(name):Th.person(name);group.add(m);const [x,z]=at(u,w),f={m,p:new V(x,y,z),v:new V(),y,pose,human:true,hitT:0,t:9,near:true,look:null,name};f.yaw=S.dir(f,u2,w2);f.dark=blob();group.add(f.dark);f.snap=true;all.push(f);return f},
  out(f){const i=all.indexOf(f);if(i>=0)all.splice(i,1);f.m.removeFromParent();f.m.dispose();f.dark.removeFromParent();f.dark.geometry.dispose()},
  dir(f,u,w){const [x,z]=at(u,w);return Math.atan2(x-f.p.x,-(z-f.p.z))},
  turn(f,u,w,now){f.to=S.dir(f,u,w);if(now)f.yaw=f.to},
  /** he looks there, h above the floor; near: with his whole body ready for it */
  see(f,u,w,h=1.5){if(u==null){f.look=null;return}if(u.p){f.look=u.p;f.eye=(w??1.5)-1.6;return}const [x,z]=at(u,w);f.look={x,y:y+h-1.6,z};f.eye=0},
  walk(f,v,...way){f.sp=v;f.way=way.map(a=>at(...a))},
  place(f,u,w,u2,w2,pose){[f.p.x,f.p.z]=at(u,w);f.way=null;f.to=null;if(u2!=null)f.yaw=S.dir(f,u2,w2);if(pose)f.pose=pose;f.snap=true},
  where(f){const o=at(0,0),a=at(1,0),b=at(0,1),x=f.p.x-o[0],z=f.p.z-o[1];return[x*(a[0]-o[0])+z*(a[1]-o[1]),x*(b[0]-o[0])+z*(b[1]-o[1])]},
  step(dt){St.step(2.5);for(const f of all){if(f.way?.length){if(run(f,...f.way[0],f.sp,dt,f.y))f.way.shift()}else if(f.to!=null)f.yaw+=wrap(f.to-f.yaw)*Math.min(1,dt*6);f.p.y+=(f.y-f.p.y)*Math.min(1,dt*10);const q=f.look||{x:f.p.x+Math.sin(f.yaw)*6,y:f.p.y,z:f.p.z-Math.cos(f.yaw)*6},X=q.x-f.p.x,Z=q.z-f.p.z,n=f.snap?16:1;if(f.snap)f.was=null;f.snap=false;for(let i=0;i<n;i++)Mv.pose(f,n>1?.06:dt,f.mode||'walk',f.pose!=='idle',X,q.y+(f.look?f.eye||0:0)+1.5-f.p.y-1.6,Z,Math.hypot(X,Z)||1);reach(f,dt,n>1);/* sitting and lying: as high above the floor as the scene says */if(f.sit!=null)f.m.position.y=f.p.y+f.sit;if(f.tip!=null)f.m.rotation.x=f.tip;f.then?.(dt,f.m.userData.J);
    f.dark.visible=f.m.visible;f.dark.position.set(f.p.x,f.p.y+.012,f.p.z);f.dark.rotation.y=-f.yaw;f.dark.scale.set(.95*f.m.scale.y,1,(f.long||1.05)*f.m.scale.y)}onPeople()},
  inside(x,z){const [u,w]=S.where({p:{x,z}});return u>.3&&w>.3&&u<r.W-.3&&w<r.D-.3},
  cam(e,l,f=0){const a=at(e[0],e[2]),c=at(l[0],l[2]);M.cine={p:[a[0],y+e[1],a[1]],l:[c[0],y+l[1],c[1]]};H.st.fov=f},
  /** the same between two sets of places */pan(e0,e1,l0,l1,u,f=0){const q=sm(u),m=(a,b)=>a.map((v,i)=>lerp(v,b[i],q));S.cam(m(e0,e1),m(l0,l1),f)},
  /** the hero who is being played, in this room: where he stands and looks, and how fast he walks */
  hero(u,w,u2,w2,v=0){const [x,z]=at(u,w),[X,Z]=at(u2,w2);pl.gone=false;pl.fly=false;pl.ground=true;pl.x=x;pl.y=y;pl.z=z;pl.face=Math.atan2(X-x,-(Z-z));pl.vx=Math.sin(pl.face)*v;pl.vz=-Math.cos(pl.face)*v;pl.vy=0;pl.speed=v}};return S}
/** waits behind whatever is on the screen until these rooms are finished */
export function* ready(...names){St.ask(...names);let t=0;while(names.some(n=>!St.ready(n))&&t<20){t+=tick();St.step(14);yield}return names.map(St.ready)}
// ---- the player as a child ----
const hit=(r,x,z,y,R)=>{/* out of everything that stands in his way; gives back the free place */for(let i=0;i<3;i++)for(const o of r.col){if(o.y1<y+.28||o.y0>y+1.3)continue;const X=clamp(x,o.x0,o.x1),Z=clamp(z,o.z0,o.z1),dx=x-X,dz=z-Z,d=Math.hypot(dx,dz);if(d>=R)continue;if(d>1e-4){x=X+dx/d*R;z=Z+dz/d*R}else{const q=[x-o.x0,o.x1-x,z-o.z0,o.z1-z],m=Math.min(...q);if(m===q[0])x=o.x0-R;else if(m===q[1])x=o.x1+R;else if(m===q[2])z=o.z0-R;else z=o.z1+R}}return[x,z]};
/** nothing but walking and looking. f walks until he stands within `near` metres of to=[u,w]. o: goal, how(), yaw the view starts with, each(dt) */
export function* walk(S,f,to,o={}){const r=S.r,[X,Z]=S.at(...to),mark=new V(X,S.y,Z);pl.yaw=o.yaw??f.yaw;pl.pitch=-.12;H.st.still=true;M.goal=o.goal||'';M.mark=mark;let back=2.9,v=0,foot=0;const head=new V(),e=new V();f.way=null;f.to=null;f.look=null;
 try{while(Math.hypot(f.p.x-X,f.p.z-Z)>(o.near||1.1)){const dt=tick(),[a,b]=H.st.raw||[0,0],L=Math.min(1,Math.hypot(a,b));words(dt);M.how=o.how?.()||null;const s=Math.sin(pl.yaw),c=Math.cos(pl.yaw),dx=s*a+c*b,dz=-c*a+s*b;v=lerp(v,L>.12?lerp(1.0,o.speed||2.5,L):0,1-Math.exp(-dt*9));
  if(L>.12){f.yaw+=wrap(Math.atan2(dx,-dz)-f.yaw)*Math.min(1,dt*9);const n=Math.hypot(dx,dz)||1;let x=f.p.x+dx/n*v*dt,z=f.p.z+dz/n*v*dt;[x,z]=hit(r,x,z,S.y,.27);f.p.x=x;f.p.z=z;foot+=v*dt;if(foot>.72){foot=0;Sfx.at('step'+(Math.random()*4|0),x,S.y,z,.22,20,1.1)}}
  S.step(dt);o.each?.(dt);
  /* the view hangs behind him and comes closer when something is in between */const p=clamp(pl.pitch,-.75,.35);pl.pitch=p;const d=[-s*Math.cos(p),-Math.sin(p),c*Math.cos(p)];head.set(f.p.x,S.y+1.42*f.m.scale.y+.12,f.p.z);let k=.5;for(;k<3.0;k+=.12){const x=head.x+d[0]*k,y=head.y+d[1]*k+.25,z=head.z+d[2]*k;if(!S.inside(x,z)||y<S.y+.15||r.col.some(q=>x>q.x0-.16&&x<q.x1+.16&&z>q.z0-.16&&z<q.z1+.16&&y>q.y0-.1&&y<q.y1+.1))break}back=k<back?k:lerp(back,k,1-Math.exp(-dt*3));e.set(head.x+d[0]*back,head.y+d[1]*back+.25,head.z+d[2]*back);M.cine={p:[e.x,e.y,e.z],l:[head.x-d[0]*2,head.y-d[1]*2+.1,head.z-d[2]*2],play:1};yield}}
 finally{M.goal='';M.how=M.mark=null}}
/** everything as it was, whichever way a memory ends */
export function wake(){veil(0);card('');grade(0);glow([0,-99,0],0);onPeople();U.uFlC.value.setRGB(0,0,0);Mi.hook().solo?.(false)}
export {sm,lerp};
