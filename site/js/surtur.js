// Surtur on his throne, after Triune's character sheet. Sculpted by herobake/sculpt_surtur.py, hung on bones by foeskin.js.
// He does not fight here: he sits, breathes, turns his head after whoever stands before him, and leans forward when somebody comes close.
import * as T from 'three';
import * as FS from './foeskin.js';
import {pl} from './player.js';
const OX=19000,SZ=3.8;
export const load=()=>FS.load('surtur');
export let him=null;
export function build(add,seat){const f=FS.make('surtur',{size:SZ,eye:1.7,grain:1,lod:15,cy:FS.get('surtur').J.sword[0]});f.root.scale.setScalar(SZ);f.root.rotation.order='YXZ';add(f.root);him={f,B:f.B,x:seat[0],y:seat[1],z:seat[2],lk:0,nd:0,ln:0,ro:0,next:8}}
const ease=(a,b,k)=>a+(b-a)*Math.min(1,k);
export function step(dt,time,cam,x,z){if(!him)return;const g=him,B=g.B,r=g.f.root,D=Math.hypot(g.x-cam.position.x+OX,g.y+2-cam.position.y,g.z-cam.position.z),on=D<150;r.visible=on;if(!on)return;g.f.lod(D);
 /* he looks along +z, down the hall */const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz),b=Math.sin(time*.85),w=Math.atan2(dx,dz),see=d<48&&Math.abs(pl.y-g.y)<14&&Math.abs(w)<1.7;
 g.lk=ease(g.lk,see?Math.max(-1.05,Math.min(1.05,w)):0,dt*1.7);g.nd=ease(g.nd,see?Math.max(-.6,Math.min(.35,Math.atan2(pl.y+1.6-g.y-2.6,Math.max(3,d)))):-.05,dt*1.7);g.ln=ease(g.ln,see&&d<13?1:0,dt*1.1);
 g.next-=dt;if(g.next<0){g.next=18+Math.random()*20;g.ro=3.2}g.ro=Math.max(0,g.ro-dt);const ro=g.ro>0?Math.min(1,Math.min(g.ro,3.2-g.ro)*2):0;
 r.position.set(g.x,g.y+.11*SZ-.90*SZ,g.z-.02);r.rotation.set(0,Math.PI,0);
 B.body.rotation.set(-.02-.16*g.ln-.012*b,0,0);B.head.rotation.set(g.nd+.10*g.ln+.16*ro+.015*b,g.lk,0);B.jaw.rotation.set(.12-.34*ro+.015*b,0,0);
 for(const [k,q] of[['L',-1],['R',1]]){B['lu'+k].rotation.set(1.52,-q*.10,q*.13);B['ls'+k].rotation.set(-1.50,0,q*.04)}
 /* left hand on the arm of the seat, right hand on the sword that stands before him */
 B.auL.rotation.set(.30+.13*g.ln+.01*b,0,.10);B.afL.rotation.set(.76,0,.10);B.auR.rotation.set(.50+.13*g.ln+.01*b,0,-.20);B.afR.rotation.set(1.02,0,-.02);B.sword.position.set(0,-.007,.10);B.sword.rotation.set(-1.50+.02*g.ln,0,.18)}
