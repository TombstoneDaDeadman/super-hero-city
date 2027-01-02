// Stagecraft for the story scenes: people with a part, shots that are only watched and can be skipped, and putting the hero where a scene needs him.
// Every chapter uses it: opening.js and heist.js (Atlas and the bank robbers), past.js (the years before).
import * as T from 'three';
import {clamp} from './util.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as Mi from './missions.js';
import * as Mv from './foemoves.js';
import * as Th from './thugs.js';
import * as Ac from './actor.js';
import {pad} from './pad.js';
const {pl}=K,{M,group}=Mi,V=T.Vector3;
export const sm=u=>{u=clamp(u,0,1);return u*u*(3-2*u)},base=(x,z)=>K.terrain(x,z),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),tick=()=>Mi.tick;
/** how many scenes were skipped, for the tests */export const D_={skips:0};
export const touch=()=>document.body.classList.contains('touch');
/** say('key') puts a line of this chapter's text on the screen for as long as it takes to read */
export const talker=SAY=>(k,by,t)=>{if(!SAY[k])return;/* a line that is still to be written */if(typeof by==='number'){t=by;by=null}M.talk={who:SAY[k][0],text:SAY[k][1],by,t:t||Math.max(2.4,SAY[k][1].length*.06)}};
/** the heading from one place to another */export const toward=(x,z,X,Z)=>Math.atan2(X-x,-(Z-z));
// ---- people with a part ----
Object.assign(Mv.GUARD,{sack:[.95,-.10,.85,1.05,.12,.75,.16,-.22,-.12,-.22,.36,0,0,.05,0],flee:[.15,-.14,1.5,.2,.14,1.45,.2,-.3,-.2,-.35,.16,0,0,.12,0],yield:[2.55,-.42,.75,2.55,.42,.75,.08,-.12,-.06,-.12,.02,0,0,0,0]});for(const k of['sack','flee','yield'])Mv.DOES[k]=['look'];
export function man(D,name,x,y,z,yaw,pose='cop',gun){if(!Ac.has(name)&&!Th.ready())return null;const m=Ac.has(name)?Ac.make(name):Th.person(name);group.add(m);const f={m,name,p:new V(x,y,z),v:new V(),yaw,pose,human:true,hitT:0,t:9,near:true,look:null};if(gun){Th.hold(m,gun,'ar',gun!=='pistol');f.two=gun!=='pistol'}D.men.push(f);return f}
/** one step of somebody's body: the cast has hands and faces of its own (actor.js), everybody else only the pose */
export const posed=(f,...a)=>f.m.userData.cast?Ac.pose(f,...a):Mv.pose(f,...a);
export const dismiss=(D,f)=>{const i=D.men.indexOf(f);if(i>=0)D.men.splice(i,1);f.m.removeFromParent();f.m.dispose()};
/** he runs to x,z and stays there; true once he has arrived */
export function run(f,x,z,v,dt,y){const dx=x-f.p.x,dz=z-f.p.z,d=Math.hypot(dx,dz);if(d<.12)return true;const k=Math.min(1,v*dt/d);f.p.x+=dx*k;f.p.z+=dz*k;f.yaw+=wrap(Math.atan2(dx,-dz)-f.yaw)*Math.min(1,dt*9);const g=y??base(f.p.x,f.p.z);f.p.y+=(g-f.p.y)*Math.min(1,dt*14);return k===1}
export const live=(f,dt,mode='walk')=>{const q=f.look||{x:f.p.x+Math.sin(f.yaw)*6,y:f.p.y,z:f.p.z-Math.cos(f.yaw)*6},dx=q.x-f.p.x,dz=q.z-f.p.z;f.aimY=q.y;posed(f,dt,mode,true,dx,q.y+1.5-f.p.y-1.6,dz,Math.hypot(dx,dz)||1)};
// ---- scenes that are only watched ----
let hint=null;export function skipHint(on){if(!hint){hint=document.createElement('div');hint.id='skip';hint.style.cssText='position:fixed;right:24px;bottom:22px;z-index:4;font:600 16px Barlow,sans-serif;color:#fff;opacity:.75;text-shadow:0 1px 5px #000;pointer-events:none';document.body.append(hint)}hint.hidden=!on;if(on)hint.textContent=touch()?'Tap again to skip':pad.on&&pad.active?'Press X again to skip':'Press Space again to skip'}
let wants=0;const ask=e=>{if(e.type==='keydown'&&(e.code!=='Space'&&e.code!=='Enter'||e.repeat))return;if(e.type==='pointerdown'&&e.pointerType!=='touch')return;if(M.cine)wants++};
/** plays a scene to its end, or until the player presses twice to skip it; either way it tidies up after itself */
export function* watch(g){let t=0,was=pad.b[0],first=0;wants=0;H.st.still=true;try{while(true){const r=g.next();if(r.done)break;const b=pad.b[0];if(b&&!was)wants++;was=b;const dt=tick();t+=dt;words(dt);if(wants>first){if(!first){first=wants;t=0;skipHint(true)}else{D_.skips++;break}}if(first&&t>2.6){first=0;wants=0;skipHint(false)}yield}}finally{g.return?.();skipHint(false);M.cine=null;M.talk=null;M.dim=null;M.slow=1;H.st.still=false;H.st.fov=0}}
export const words=dt=>{if(M.talk&&(M.talk.t-=dt)<0)M.talk=null};
/** one shot: f(seconds, 0 to 1, dt) every frame */
export function* shot(T_,f){let t=0;while(t<T_){const dt=tick();t+=dt;f(t,Math.min(1,t/T_),dt);yield}}
/** Atlas out of the picture, close enough for the street and its rooms to be there */
export function away(x,y,z){pl.gone=true;pl.fly=true;pl.ground=false;pl.x=x;pl.y=y;pl.z=z;pl.vx=pl.vy=pl.vz=0;pl.speed=0}
/** Atlas in the air, at a place and with a speed, looking along yaw */
export function aloft(x,y,z,vx,vy,vz,yaw){if(yaw!=null){/* drive() turns him to where the view looks, so the view has to look there too; after a cut he does not turn, he is turned */if(pl.gone||Math.hypot(x-pl.x,z-pl.z)>12)K.fig.rotation.y=-yaw;pl.yaw=yaw}pl.gone=false;pl.fly=true;pl.ground=false;pl.x=x;pl.y=y;pl.z=z;pl.vx=vx;pl.vy=vy;pl.vz=vz;pl.speed=Math.hypot(vx,vy,vz);if(yaw!=null)pl.face=yaw}
/** Atlas on his feet */
export function grounded(x,z,yaw){pl.gone=false;pl.fly=false;pl.ground=true;pl.x=x;pl.z=z;pl.y=base(x,z);pl.vx=pl.vy=pl.vz=0;pl.speed=0;if(yaw!=null)pl.face=yaw}

/** in a scene he is put where he has to be; this speed only gives him the body of somebody who flies fast: stretched out, head first */
export const FAST=32;
/** hears the presses that skip a scene */
export const listen=on=>{const f=on?addEventListener:removeEventListener;f('keydown',ask);f('pointerdown',ask)};
