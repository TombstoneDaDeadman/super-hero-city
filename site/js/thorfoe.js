// Thor as the one who comes through the tear: no hammer, a third of his strength, out of his mind with anger, and still more than Atlas can handle.
// He cannot be killed. He has a guard that can be broken; every time he gets up faster. How he moves is in the tables below, the numbers are in bridge-data.js.
// bridge.js decides what happens when; this file is him, his powers, and the weather that turns with him.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as Fd from './field.js';
import * as Sfx from './sound.js';
import * as We from './weather.js';
import * as Wi from './wind.js';
import * as Wa from './water.js';
import {borrow,giveBack} from './figure.js';
import {pose,stride,jolt,learn,stance} from './garmoves.js';
import {strike} from './gar.js';
import {foe,hurt,M,hook,group} from './missions.js';
import {TUNE} from './bridge-data.js';
const {pl}=K,N=TUNE.thor,R=(a,b)=>a+Math.random()*(b-a),V3=T.Vector3,PI=Math.PI,BL=[1.5,2.9,7];
// ---- how he stands and strikes ----
const BASE={alx:.06,alz:.21,alf:.50,arx:.06,arz:.21,arf:.50,bx:.09,by:0,bz:0,ln:.04,dr:.045,hx:-.05,hy:0,Lz:.15,Ly:0,Rz:-.17,Ry:0};
learn({
 th_jabR:{pre:[[-1,{}],[-.4,{arx:.45,arz:.35,arf:2.1,alx:.95,alz:.05,alf:1.9,by:-.52,bx:.12,dr:.10,Lz:.20,Rz:-.25}],[0,{arx:1.58,arz:0,arf:.06,alx:.5,alz:.15,alf:2.0,by:.50,bx:.16,ln:.09,dr:.10,Lz:.34,Rz:-.28}]],post:[[.09,{arx:1.60,arz:-.05,arf:.05,alx:.5,alz:.15,alf:2.0,by:.66,bx:.18,ln:.10,dr:.11,Lz:.34,Rz:-.28}],[.42,{}]]},
 th_jabL:{pre:[[-1,{}],[-.4,{alx:.45,alz:.35,alf:2.1,arx:.95,arz:.05,arf:1.9,by:.45,bx:.12,dr:.10,Lz:.24,Rz:-.20}],[0,{alx:1.58,alz:0,alf:.06,arx:.5,arz:.15,arf:2.0,by:-.42,bx:.16,ln:.09,dr:.10,Lz:.36,Rz:-.26}]],post:[[.09,{alx:1.60,alz:-.05,alf:.05,arx:.5,arz:.15,arf:2.0,by:-.55,bx:.18,ln:.10,dr:.11,Lz:.36,Rz:-.26}],[.42,{}]]},
 /* the wide one: everything behind it, and nothing left when it misses */
 th_hay:{pre:[[-1,{}],[-.55,{arx:-.4,arz:.85,arf:1.5,alx:1.0,alz:.1,alf:1.2,by:-.85,bx:.06,dr:.14,Lz:.20,Rz:-.32}],[-.2,{arx:-.7,arz:1.05,arf:1.7,alx:1.25,alz:.05,alf:1.1,by:-1.22,bx:-.02,bz:-.12,ln:-.03,dr:.20,Lz:.26,Ly:.05,Rz:-.38}],[0,{arx:1.50,arz:.15,arf:.25,alx:-.3,alz:.45,alf:1.4,by:.55,bx:.32,ln:.13,dr:.17,Lz:.48,Rz:-.38}]],
  post:[[.13,{arx:1.32,arz:-.55,arf:.30,alx:-.55,alz:.5,alf:1.4,by:1.18,bx:.44,bz:.10,ln:.15,dr:.21,Lz:.48,Rz:-.38}],[.65,{arx:.7,arz:-.35,arf:.6,alx:-.3,alz:.4,alf:.9,by:.98,bx:.55,ln:.12,dr:.22,Lz:.48,Rz:-.36}],[1.45,{}]]},
 th_grab:{pre:[[-1,{}],[-.5,{alx:.7,alz:1.1,alf:.5,arx:.7,arz:1.1,arf:.5,bx:-.10,dr:.10,hx:.15,Lz:.20,Rz:-.24}],[-.18,{alx:.9,alz:1.35,alf:.45,arx:.9,arz:1.35,arf:.45,bx:-.17,ln:-.04,dr:.13,hx:.2,Lz:.24,Rz:-.30}],[0,{alx:1.42,alz:.02,alf:.45,arx:1.42,arz:.02,arf:.45,bx:.36,ln:.14,dr:.15,Lz:.44,Rz:-.36}]],
  post:[[.18,{alx:1.45,alz:-.18,alf:.85,arx:1.45,arz:-.18,arf:.85,bx:.30,ln:.10,dr:.13,Lz:.42,Rz:-.34}],[.75,{alx:1.35,alz:-.15,alf:.95,arx:1.35,arz:-.15,arf:.95,bx:.34,ln:.08,dr:.12,Lz:.40,Rz:-.32}],[1.25,{}]]},
 /* and he lets go of what he caught: over the shoulder and away */
 th_throw:{pre:[[-1,{alx:1.45,alz:-.1,alf:.8,arx:1.45,arz:-.1,arf:.8,by:-.2}],[-.4,{alx:2.4,alz:.1,alf:.8,arx:2.4,arz:.1,arf:.8,by:-.8,bx:-.28,dr:.12,Lz:.22,Rz:-.30}],[0,{alx:1.7,alz:.1,alf:.15,arx:1.8,arz:0,arf:.10,by:.6,bx:.42,ln:.12,dr:.14,Lz:.44,Rz:-.34}]],post:[[.2,{alx:.9,alf:.2,arx:1.0,arz:-.2,arf:.15,by:.8,bx:.5,ln:.10,dr:.15,Lz:.44,Rz:-.34}],[.8,{}]]},
 th_clap:{pre:[[-1,{}],[-.5,{alx:1.25,alz:1.25,alf:.25,arx:1.25,arz:1.25,arf:.25,bx:-.20,dr:.06,hx:.1,Lz:.20,Rz:-.20}],[-.14,{alx:1.35,alz:1.62,alf:.20,arx:1.35,arz:1.62,arf:.20,bx:-.32,ln:-.06,dr:.05,hx:.15,Lz:.24,Rz:-.22}],[0,{alx:1.50,alz:-.20,alf:.12,arx:1.50,arz:-.20,arf:.12,bx:.28,ln:.08,dr:.15,Lz:.32,Rz:-.24}]],post:[[.12,{alx:1.42,alz:-.16,alf:.15,arx:1.42,arz:-.16,arf:.15,bx:.38,ln:.09,dr:.18,Lz:.32,Rz:-.24}],[.45,{alx:1.1,alz:.1,alf:.4,arx:1.1,arz:.1,arf:.4,bx:.30,dr:.14,Lz:.32,Rz:-.24}],[1.0,{}]]},
 th_lance:{pre:[[-1,{}],[-.45,{arx:.85,arz:.65,arf:2.0,alx:.6,alz:.35,alf:.8,by:-.62,bx:-.04,dr:.09,Lz:.24,Rz:-.24}],[-.12,{arx:.95,arz:.72,arf:2.15,alx:.7,alz:.35,alf:.8,by:-.78,bx:-.08,dr:.12,Lz:.26,Rz:-.26}],[0,{arx:1.60,arz:0,arf:.05,alx:-.2,alz:.45,alf:.9,by:.42,bx:.16,ln:.05,dr:.10,Lz:.34,Rz:-.26}]],post:[[.12,{arx:1.72,arz:0,arf:.12,alx:-.25,alz:.45,alf:.9,by:.48,bx:.12,ln:.03,dr:.10,Lz:.34,Rz:-.26}],[.6,{}]]},
 th_sky:{pre:[[-1,{}],[-.5,{arx:2.65,arz:.22,arf:.25,alx:-.1,alz:.5,alf:.7,bx:-.18,by:-.15,hx:.35,dr:.05}],[-.12,{arx:2.95,arz:.16,arf:.08,alx:-.15,alz:.6,alf:.6,bx:-.27,by:-.2,ln:-.03,hx:.45,dr:.03}],[0,{arx:1.0,arz:.1,arf:.1,alx:-.2,alz:.5,alf:.7,bx:.32,by:.3,ln:.05,dr:.14,Lz:.30,Rz:-.22}]],post:[[.14,{arx:.7,arz:.05,arf:.15,bx:.40,by:.35,dr:.16,Lz:.30,Rz:-.22}],[.8,{}]]},
 th_dive:{pre:[[-1,{alx:1.6,alz:.8,alf:.6,arx:1.6,arz:.8,arf:.6,Lz:.1,Ly:.2,Rz:-.1,Ry:.1}],[-.3,{alx:2.9,alz:.2,alf:.7,arx:2.9,arz:.2,arf:.7,bx:-.34,ln:-.12,Lz:.05,Ly:.30,Rz:-.15,Ry:.22}],[0,{alx:2.7,alz:.1,alf:.4,arx:2.7,arz:.1,arf:.4,bx:-.1,ln:.35,Lz:.10,Ly:.34,Rz:-.05,Ry:.24}]],post:[[.05,{alx:.95,alz:.08,alf:.1,arx:.95,arz:.08,arf:.1,bx:.86,ln:.14,dr:.34,Lz:.38,Rz:-.36}],[.6,{alx:.9,alz:.12,alf:.25,arx:.9,arz:.12,arf:.25,bx:.72,ln:.10,dr:.30,Lz:.38,Rz:-.36}],[1.4,{}]]},
 /* all of the storm at once: gathers it over his head, then both hands forward */
 th_all:{pre:[[-1,{}],[-.75,{alx:.5,alz:1.1,alf:.3,arx:.5,arz:1.1,arf:.3,bx:-.25,hx:.45,dr:.02}],[-.3,{alx:2.6,alz:.55,alf:.25,arx:2.6,arz:.55,arf:.25,bx:-.32,hx:.4,ln:-.04,dr:.03,Lz:.20,Rz:-.20}],[-.05,{alx:2.85,alz:.3,alf:.5,arx:2.85,arz:.3,arf:.5,bx:-.36,hx:.2,ln:-.06,dr:.06,Lz:.24,Rz:-.24}],[0,{alx:1.55,alz:-.12,alf:.08,arx:1.55,arz:-.12,arf:.08,bx:.26,ln:.10,dr:.16,Lz:.44,Rz:-.38}]],post:[[2.1,{alx:1.55,alz:-.12,alf:.10,arx:1.55,arz:-.12,arf:.10,bx:.30,ln:.11,dr:.17,Lz:.44,Rz:-.38}],[3.2,{}]]},
 th_roar:{pre:[[-1,{alx:.7,alz:0,alf:1.5,arx:.7,arz:0,arf:1.5,bx:.62,dr:.22}],[-.55,{alx:.6,alz:.1,alf:1.6,arx:.6,arz:.1,arf:1.6,bx:.5,dr:.20}],[0,{alx:.05,alz:.85,alf:.6,arx:.05,arz:.85,arf:.6,bx:-.34,ln:-.05,dr:.05,hx:.55,Lz:.2,Rz:-.2}]],post:[[.8,{}]]}},BASE);
const bell=u=>Math.sin(PI*clamp(u,0,1)),P=o=>stance({...BASE,...o});
/* what he does while he waits. The hammer is gone, and his hand does not know it yet */
const IDLE=[
 [2.6,(q,s,u)=>{/* looks into the empty hand, closes it */q[3]+=s*.85;q[5]+=s*.75;q[4]-=s*.25;q[11]-=s*.75;q[12]-=s*.30;q[7]-=s*.12}],
 [1.6,(q,s,u)=>{/* shakes his head clear */q[12]+=s*.45*Math.sin(u*15);q[11]-=s*.25;q[6]+=s*.10}],
 [1.8,(q,s,u)=>{/* rolls his shoulders */q[1]+=s*.30;q[4]+=s*.30;q[0]-=s*.25;q[3]-=s*.25;q[6]-=s*.16;q[8]+=.07*s*Math.sin(u*6.3)}],
 [2.0,(q,s,u)=>{/* searches the sky for the way back */q[11]+=s*.75;q[12]+=s*.6*Math.sin(u*5);q[6]-=s*.14}]];
const HOVER=P({alx:-.05,alz:.55,alf:.45,arx:.10,arz:.55,arf:.45,bx:.04,ln:.02,Lz:.05,Ly:.16,Rz:-.16,Ry:.05}),FLY=P({alx:-.35,alz:.12,alf:.12,arx:2.9,arz:-.02,arf:.08,bx:-.12,ln:1.28,hx:.9,Lz:-.02,Ly:.02,Rz:-.10,Ry:.03}),FALL=P({alx:1.4,alz:1.2,alf:.5,arx:.4,arz:1.3,arf:.6,bx:-.25,ln:-.9,hx:-.2,Lz:.30,Ly:.25,Rz:.05,Ry:.12});
/** poses for the parts that are told rather than fought */
export const SHOW={knee:P({alx:.75,alz:.25,alf:.95,arx:1.0,arz:.05,arf:.15,bx:.60,by:.12,dr:.46,hx:-.35,Lz:.36,Rz:-.46}),reach:P({alx:-.05,alz:.22,alf:.35,arx:1.52,arz:.30,arf:.12,bx:-.06,by:-.22,ln:-.01,dr:.03,hx:.10,Lz:.12,Rz:-.18}),shut:P({alx:-.05,alz:.20,alf:.40,arx:1.30,arz:.22,arf:.62,bx:.10,by:-.15,dr:.05,hx:-.45,hy:-.25,Lz:.12,Rz:-.18}),
 look:P({alx:.02,alz:.16,alf:.25,arx:.02,arz:.16,arf:.25,bx:.16,ln:.02,dr:.04,hx:-.35,Lz:.10,Rz:-.12}),grief:P({alx:-.02,alz:.12,alf:.18,arx:.75,arz:.05,arf:1.15,bx:.26,ln:.02,dr:.06,hx:-.55,hy:-.15,Lz:.10,Rz:-.12}),sky:P({alx:-.15,alz:.30,alf:.2,arx:-.15,arz:.30,arf:.2,bx:-.16,ln:-.02,dr:.03,hx:.7,Lz:.12,Rz:-.14}),load:P({alx:-.6,alz:.3,alf:.5,arx:-.6,arz:.3,arf:.5,bx:.55,ln:.08,dr:.34,hx:.3,Lz:.22,Rz:-.22}),up:P({alx:-.25,alz:.10,alf:.1,arx:2.95,arz:0,arf:.05,bx:-.12,ln:0,hx:.6,Lz:0,Ly:.02,Rz:-.05,Ry:.05}),stagger:P({alx:.2,alz:.8,alf:.7,arx:-.2,arz:.7,arf:.6,bx:-.28,ln:-.14,hx:.2,dr:.16,Lz:.12,Rz:-.46})};
// ---- his body ----
let got=null,own=null,kept=null;
/** ask for him well before he comes */
export const load=()=>got||=borrow('thor').then(f=>{kept=f}).catch(e=>{got=null;console.warn('thor',e.message)});
/** true once he can be shown */
export const ready=()=>{load();return !!kept};
const wrap=()=>{const b=kept;if(own?.b===b&&own.m)return own;return own={b,m:new T.Group()}};
const mid=f=>[f.p.x,f.p.y+1.25,f.p.z],q1=new V3(),q2=new V3();
export const fist=(f,s=1,o=q1)=>{const J=f.J,a=(s>0?J.ar:J.al).fore;a.updateWorldMatrix(true,false);return o.set(0,-.30,0).applyMatrix4(a.matrixWorld)};
/** take him away; his body goes back to whoever plays him next */
export function away(f){if(!f||!own?.on)return;own.on=false;const b=own.b;b.coat?.mesh.parent===group&&b.coat.mesh.removeFromParent();if(b.root.parent===own.m)own.m.remove(b.root);own.m.removeFromParent();giveBack(b)}
/** o: D the bridge, at [x,y,z], round 0 to 2 */
/** the soles lie flat on what he stands on, and hang when the feet leave it */
const fq=new T.Quaternion(),fr=new T.Quaternion(),fe=new T.Euler(0,0,0,'YXZ'),fv=new T.Vector3();
function soles(f){const J=f.J;f.m.updateMatrixWorld(true);for(const l of[J.ll,J.lr]){const o=l.shin.foot;if(!o)return;o.getWorldPosition(fv);const h=(fv.y-f.p.y)/N.tall,k=f.aloft||f.air||f.dead?0:clamp((.42-h)/.24,0,1),q0=o.userData.q0;l.shin.getWorldQuaternion(fq).invert();fe.set(0,f.m.rotation.y,0);fr.setFromEuler(fe);fq.multiply(fr);o.quaternion.copy(q0||fr.identity());const a=o.quaternion.angleTo(fq);o.quaternion.slerp(fq,k*Math.min(1,1.05/(a||1)))}}
export function make(D,o){const w=wrap(),b=w.b,m=w.m;w.on=true;m.clear();m.add(b.root);b.root.scale.setScalar(1);b.root.position.set(0,0,0);b.root.rotation.set(0,0,0);b.root.visible=true;m.scale.setScalar(N.tall);const J=m.userData.J=b.J;m.userData.keep=true;J.base=P({});J.idle=IDLE;J.quick=1.5;J.leg=[.9602,.427,.372,.1665];J.al.userData.z0=-.11;J.ar.userData.z0=.11;if(J.grip)J.grip.value=1;
 const f=foe('thor',...o.at,{mesh:m,hp:1e6,R:.55,big:true,H:2.15});f.J=J;f.eye=1.25;f.dist=(X,Y,Z)=>Math.hypot(X-f.p.x,Y-clamp(Y,f.p.y+.3,f.p.y+1.95),Z-f.p.z)-.55;f.h={x:.5,y:1,z:.5};m.dispose=()=>away(f);
 Object.assign(f,{D,round:o.round||0,breaks:0,wind:0,gap:1.2,late:0,open:0,stag:0,air:false,aloft:false,act:null,did:null,queue:[],marks:[],ph:0,spd:0,quick:1,heat:.3,ang:R(0,6),pest:0,since:99,close:0,as:HOVER.slice(),mix:HOVER.slice(),vel:new V3(),yaw:Math.atan2(pl.x-o.at[0],-(pl.z-o.at[2]))});f.guard=f.gmax=N.guard[f.round];f.quick=N.quick[f.round];
 if(b.coat){b.coat.who={get vx(){return f.vel.x},get vy(){return f.vel.y},get vz(){return f.vel.z}};b.coat.o3=m.position;b.coat.reset=true;group.add(b.coat.mesh);f.coat=b.coat}
 m.traverse(q=>{if(q.isMesh)q.castShadow=true});f.brain=(dt,dx,dy,dz,DD)=>brain(f,dt,dx,dy,dz,DD);f.armour=(d,k,q)=>struck(f,d,k,q);f.countered=n=>{f.act=null;f.wind=0;f.queue.length=0;f.late=0;f.stag=n==='grab'?1.5:1.0;f.did=null;push(f,9);chip(f,N.perfect);F.ring(pl.x,pl.y+1,pl.z,9,{c:[1,2.4,4.6],life:.45})};f.held=n=>{if(n==='grab'){/* they lock hands, and Atlas does not let him in */f.stag=1.35;f.late=0;push(f,5);chip(f,6);M.big='Now. A heavy blow'}};return f}
// ---- what he feels ----
const push=(f,s)=>{const X=f.p.x-pl.x,Z=f.p.z-pl.z,l=Math.hypot(X,Z)||1;f.v.x+=X/l*s;f.v.z+=Z/l*s};
function chip(f,n){if(f.open>0||f.script||f.air)return;f.guard-=n;f.calm=0;if(f.guard<=0){f.guard=0;f.breaks++;f.open=N.open[f.round];f.act=null;f.wind=0;f.late=0;f.stag=0;f.fall=0;f.queue.length=0;f.marks.length=0;f.did=null;H.st.slow=.1;H.st.shake=1;hook().rumble(1,1,600);Sfx.cue('boom',.7,.8);Sfx.cue('metal',.4,.5);F.ring(...mid(f),9,{rx:PI/2,ry:-f.yaw,c:BL,life:.5});F.puff(...mid(f),{n:46,v:11,life:.8,size:.14,c:[4,6.5,12],a:1,add:1,g:9,drag:1,shape:2});M.hp=Math.min(100,M.hp+30);M.big='Guard broken'}}
function struck(f,d,k,q){if(f.script){f.touch?.(d,k,q);return 0}if(k==='bolt'||k==='wind'||k==='hail'||k==='cold'||k==='shield'||k==='fall'||k==='punch'&&!q)return 0;const heavy=k==='heavy'||k==='field'||q?.charged!=null||q?.heavy!=null,p=f.p;if(f.air&&!f.aloft)return 0;
 if(k==='body'||k==='heavy')d=Math.min(d*1.8,14);if(k==='beam')d*=f.aloft?.9:.4;if(k==='field')d=Math.max(d,9);
 const c=[lerp(p.x,pl.x,.15),clamp(pl.y+1.3,p.y+.6,p.y+1.8),lerp(p.z,pl.z,.15)];if(k!=='beam'){F.puff(...c,{n:d>3?16:7,v:d>3?9:5,life:.4,size:.07,c:[4,6.5,12],a:1,add:1,g:10,drag:1,shape:2});f.jt=-(f.jt||1);jolt(f,d*.8,f.jt);if(d>2)We.flash(c[0],c[1]+1,c[2],.4)}
 if(f.open>0){/* helpless: every blow moves him, a heavy one sends him flying */push(f,heavy||q?.fin?4:2.2);if((heavy||q?.fin&&d>4)&&f.open<N.open[f.round]-.35||d>8)fling(f,q?.dir,heavy?25:19);return 0}
 const free=f.late>0||f.stag>0;chip(f,d*(k==='beam'||k==='field'||heavy&&k!=='punch'?1:free?N.punish:N.guarded));if(f.open>0)return 0;
 if(f.stag>0&&heavy){/* the counter after the lock */chip(f,8);f.stag=.5;push(f,16)}
 else if(k!=='beam'){if(free&&q?.fin||heavy&&f.wind<=0){f.stag=Math.max(f.stag,.45);f.late=0;f.did=null;push(f,12);F.dust(p.x,p.y,p.z,.8)}
  else if(!free){/* on his guard he gives ground, and answers */if(q?.fin)push(f,8);if(f.wind<=0&&++f.pest>=3){f.pest=0;f.gap=0;f.queue=f.round>1&&Math.random()<.5?['grab']:['jabL','jabR']}}}
 return 0}
/** thrown right across the deck, through whatever stands there */
function fling(f,dir,s){const X=f.p.x-pl.x,Z=f.p.z-pl.z,l=Math.hypot(X,Z)||1,dx=dir?dir[0]:X/l,dz=dir?dir[2]:Z/l;f.open=0;f.air=true;f.flung=1;f.aloft=false;f.v.set(dx*s,f.p.y>f.D.y+3?-4:7.5,dz*s*.6);f.side=1;H.st.shake=1;H.st.slow=.14;hook().rumble(1,.8,350);Sfx.cue('hit1',.6,.6);F.ring(...mid(f),6,{rx:PI/2,ry:-Math.atan2(dx,-dz),c:[3,2.4,1.6],life:.35})}
/** he is himself again: guard up, faster than before */
function back(f){f.open=0;f.guard=f.gmax;f.quick*=.95;f.gap=.35;f.pest=0;F.ring(f.p.x,f.p.y+.3,f.p.z,8,{c:BL,life:.4});We.bolt(...mid(f),{k:.7,to:()=>mid(f)});f.heat=1.6}
// ---- his powers ----
/** something of his reaches Atlas: the Field may take it */
const touch=(f,n,dx,dz)=>{const mv=N.moves[n]||N.moves.hay;return strike(f,mv,dx,dz,n)};
/** becomes a bolt, and is somewhere else */
export function blink(f,x,y,z){const a=mid(f);f.p.set(x,y,z);f.vel.set(0,0,0);f.v.set(0,0,0);const b=mid(f);We.jag(a,b,{w:.07,br:6,life:.32,re:.1,rough:.14});We.jag(a,b,{w:.03,br:4,life:.24,rough:.2});We.flash(b[0],b[1]+1,b[2],1.1);for(const c of[a,b])F.puff(...c,{n:14,v:6,life:.35,size:.08,c:[4,6.5,12],a:1,add:1,g:6,drag:1,shape:2});Sfx.at('arc',...b,.5,90,.8);f.coat&&(f.coat.reset=true);f.since=99;f.heat=1.5}
const eye_=(f)=>Math.atan2(pl.x-f.p.x,-(pl.z-f.p.z));
/** next to him, on the side the stranger is already on */
function beside(f,r=2.2){const D=f.D,a=pl.x<462?-PI/2+R(-.3,.3):Math.atan2(f.p.x-pl.x,f.p.z-pl.z)+R(-.5,.5);let x=pl.x+Math.sin(a)*r,z=pl.z+Math.cos(a)*r,y=pl.y;if(!f.aloft&&pl.y<D.y+2.2){z=clamp(z,D.lane[0]-.6,D.lane[1]+.6);y=D.y}blink(f,x,Math.max(y,D.y),z);f.yaw=eye_(f)}
function lance(f,mv){const h=fist(f,1,new V3()),a=f.aim||[pl.x,pl.y+1,pl.z],X=a[0]-h.x,Y=a[1]-h.y,Z=a[2]-h.z,l=Math.hypot(X,Y,Z)||1,far=l+9,w=K.ray(h.x,h.y,h.z,[X/l,Y/l,Z/l],far),L=w?Math.min(w.t,far):far,e=[h.x+X/l*L,h.y+Y/l*L,h.z+Z/l*L];
 We.jag(()=>fist(f,1,q2),e,{w:.05,br:5,life:.26,re:.1,rough:.11});We.jag([h.x,h.y,h.z],e,{w:.02,br:4,life:.2,rough:.2});We.flash(...e,.7);F.puff(...e,{n:10,v:7,life:.4,size:.07,c:[4,6.5,12],a:1,add:1,g:12,shape:2});Sfx.at('arc',h.x,h.y,h.z,.6,140,.7);
 const s=clamp((pl.x-h.x)*X/l+(pl.y+1-h.y)*Y/l+(pl.z-h.z)*Z/l,0,L),d=Math.hypot(h.x+X/l*s-pl.x,h.y+Y/l*s-pl.y-1,h.z+Z/l*s-pl.z);if(d<1.25)touch(f,'lance',X/l,Z/l);B.blast(...e,2.5,9,{up:.6,max:2000,kind:'none'})}
/** he calls them down. Every place shows itself first */
function call(f,n){const y=pl.y>f.D.y+3?null:f.D.y;for(let i=0;i<n;i++){const k=i===0?0:i===1?.75:null,x=k==null?pl.x+R(-7,7):pl.x+pl.vx*k,z=k==null?pl.z+R(-5,5):pl.z+pl.vz*k;f.marks.push({x:clamp(x,TUNE.west,TUNE.tear),y:y??pl.y-1,z,t:.72+i*.16,w:0})}}
function marks(f,dt){for(let i=f.marks.length-1;i>=0;i--){const m=f.marks[i];m.t-=dt;if((m.w-=dt)<=0){m.w=.24;F.ring(m.x,m.y+.12,m.z,2.4,{c:BL,life:.26,a:.7})}F.streak([m.x,m.y,m.z],[m.x+R(-.1,.1),m.y+34,m.z+R(-.1,.1)],{w:.05,c:[.8,1.5,4],a:.55,life:.05});if(Math.random()<dt*30)F.puff(m.x+R(-1.6,1.6),m.y+.2,m.z+R(-1.6,1.6),{n:1,v:.4,dir:[0,3.5,0],life:.4,size:.07,c:[4,6.5,12],a:1,add:1});
   if(m.t<=0){f.marks.splice(i,1);We.bolt(m.x,m.y,m.z,{k:.9,h:150});B.blast(m.x,m.y+.4,m.z,3.2,10,{up:.9,max:2000,kind:'none'});F.chips(m.x,m.y+.2,m.z,1,[.2,.2,.2],m.y);H.st.shake=Math.max(H.st.shake,.35);const X=pl.x-m.x,Z=pl.z-m.z;if(Math.hypot(X,Z)<2.3&&pl.y<m.y+9)touch(f,'sky',pl.x-f.p.x,pl.z-f.p.z)}}}
/** the blow lands, or does not */
function land(f,n,dx,dy,dz){const mv=N.moves[n],p=f.p,d=Math.hypot(dx,dz)||1,yy=Math.abs(pl.y-p.y);let hit=null;f.late=mv.late*(f.quick*.5+.5);
 if(n==='lance'){lance(f,mv);return}if(n==='sky'){call(f,f.round===0?2:3);return}
 if(n==='clap'){F.ring(p.x,p.y+.9,p.z,mv.r*1.15,{c:[1.6,2.4,4.4],life:.45});F.ring(p.x,p.y+.3,p.z,mv.r*.8,{c:[1.2,1.1,1],life:.35});F.dust(p.x,p.y,p.z,3);for(let i=0;i<7;i++){const a=i*.9+R(-.3,.3);We.jag(mid(f),[p.x+Math.sin(a)*mv.r*R(.5,.9),p.y+R(.1,.5),p.z-Math.cos(a)*mv.r*R(.3,.6)],{w:.022,br:3,life:.24,rough:.17})}We.flash(p.x,p.y+3,p.z,1.3);Sfx.at('storm',p.x,p.y,p.z,.8,200,1.2);B.blast(p.x,p.y+.5,p.z,mv.r*.7,13,{up:.8,max:2700,kind:'none'});H.st.shake=.8;hook().rumble(1,.7,300);if(d<mv.r&&yy<1.9)hit=touch(f,n,dx,dz)??1;if(hit)f.late*=.6;return}
 if(n==='dive'){F.ring(p.x,p.y+.15,p.z,mv.r*1.6,{c:[2,2.6,4.4],life:.5});F.dust(p.x,p.y,p.z,3.4);F.chips(p.x,p.y+.2,p.z,2.6,[.2,.2,.2],p.y);f.D.crack?.(p.x,p.z,4.5);We.bolt(p.x,p.y,p.z,{k:1.2});B.blast(p.x,p.y+.4,p.z,mv.r,14,{up:1,max:2700,kind:'none'});Sfx.at('boom',p.x,p.y,p.z,.8,160,.7);H.st.shake=1;hook().rumble(1,1,400);if(d<mv.r&&yy<2.4)touch(f,n,dx,dz);return}
 const a=Math.atan2(dx,-dz)-f.yaw,e=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));Sfx.at('air',p.x,p.y+1,p.z,mv.big?.5:.3,60,mv.big?.6:1.1);
 if(d<mv.r&&yy<1.9&&e<1.1){hit=touch(f,n,dx,dz);if(hit===null){const h=[pl.x-dx/d*.4,pl.y+1.2,pl.z-dz/d*.4];F.puff(...h,{n:mv.big?20:9,v:8,life:.35,size:.08,c:[4,6.5,12],a:1,add:1,g:10,shape:2});We.flash(...h,mv.big?1:.4);Sfx.cue('hit1',mv.big?.6:.4,mv.big?.7:1);
    if(n==='grab'){f.hold=.55;f.queue.length=0;/* towards the middle of the span */f.to=p.x<490?PI/2:p.x>545?-PI/2:null;return}if(n==='hay'){pl.vx+=dx/d*11;pl.vz+=dz/d*6;pl.vy=Math.max(pl.vy,6.5);H.st.slow=.2}f.late*=.45}
   else if(hit==='held'){f.late*=n==='hay'?.75:1;f.queue.length=0}}
 else{if(mv.big)f.missed_=1;f.queue.length=0;if(mv.big&&!f.aloft)F.dust(p.x+Math.sin(f.yaw)*1.5,p.y,p.z-Math.cos(f.yaw)*1.5,.9)}}
// ---- what he wants ----
let last_=null,last2=null;/* never the same thing over and over */const pickOf=L0=>{const L=L0.map(([n,w])=>[n,n===last_?w*(n===last2?.05:.35):w]),n=pick1(L);last2=last_;last_=n;return n},pick1=L=>{let s=0;for(const [,w]of L)s+=w;let r=Math.random()*s;for(const [n,w]of L)if((r-=w)<=0)return n;return L[0][0]};
function choose(f,d,up){const near=d<3.6&&Math.abs(up)<2.6,r=f.round;
 /* the fight belongs over the river, not over the park: from the city side he drives him back */if(r!==1&&pl.x<458&&Math.abs(up)<4)return'rush';
 if(r===1){if(near)return pickOf([['jabs',5],['hay',4],['clap',1]]);if(d<9&&Math.abs(up)<5&&Math.random()<.4)return'hay';return pickOf([['lances',6],['sky',2],['rush',f.close>7?6:2]])}
 if(up>4.5)return pickOf([['lance',4],['rushair',3]]);
 if(near)return r===0?pickOf([['jabs',4],['hay',6],['clap',2]]):pickOf([['grab',4],['jabgrab',4],['hay',4],['clap',2],['dive',2]]);
 if(d<9)return pickOf(r===0?[['hay',6],['walk',4],['clap',1]]:[['hay',4],['grab',4],['walk',2],['dive',3]]);
 return pickOf([['rush',4],['sky',3],['lance',r?2:1],['walk',2],['dive',r?3:0]])}
function begin(f,n){const mv=N.moves[n];f.act=n;f.wind=f.wind0=mv.w*f.quick;f.aim=null;f.did=null;f.late=0;Sfx.at(n==='sky'||n==='lance'?'arc':'air',...mid(f),.25,70,n==='hay'?.5:.8);if(n==='dive'){f.up0=f.p.y;f.spot=[pl.x,f.D.y,pl.z]}}
function start(f,n,d,up){if(n==='walk'){f.gap=.7;return}if(n==='jabs')f.queue=['jabL','jabR',Math.random()<.5?'jabL':'hay'];else if(n==='jabgrab')f.queue=['jabR','jabL','grab'];else if(n==='lances')f.queue=['lance','lance','lance'];else if(n==='rush'||n==='rushair'){if(n==='rushair')f.aloft=true;beside(f,2.6);f.queue=[Math.random()<.55?'hay':'jabL',...(Math.random()<.5?['jabR']:[])]}else f.queue=[n]}
const go=(f,x,y,z,sp,k,dt)=>{const X=x-f.p.x,Y=y-f.p.y,Z=z-f.p.z,l=Math.hypot(X,Y,Z)||.01,s=Math.min(sp,l*3);f.vel.lerp(q1.set(X/l*s,Y/l*s,Z/l*s),1-Math.exp(-dt*k))};
/** one frame of him */
function brain(f,dt,dx,dy,dz,DD){const D=f.D,p=f.p,d=Math.hypot(dx,dz)||.01,up=pl.y-p.y,r=f.round;let mode='walk',u=0,turn=6;f.gap-=dt;f.calm=(f.calm||0)+dt;if(f.calm>4.5&&f.guard<f.gmax&&f.open<=0)f.guard=Math.min(f.gmax,f.guard+dt*2.6);aura(f,dt);marks(f,dt);if(d<5&&Math.abs(up)<4)f.close=0;else f.close+=dt;
 const lunge=(n)=>{const mv=N.moves[n],t=f.wind;if(mv.r>4||n==='lance'||n==='sky'||n==='dive')return;const w=.30+.1*f.quick,s=mv.lunge||9;if(t<w&&t>.02){const k=Math.min(s,Math.max(0,d-1.35)/Math.max(t,.05));if(f.aloft)f.vel.set(dx/d*k,clamp(up*4,-9,9),dz/d*k);else f.vel.set(dx/d*k,0,dz/d*k)}else f.vel.multiplyScalar(Math.exp(-dt*6))};
 if(f.script){f.uu=0;mode=f.script(f,dt)||'as';u=f.uu;turn=0}
 else if(f.air){mode='hurt';f.v.y-=20*dt;p.addScaledVector(f.v,dt);f.vel.copy(f.v);p.z=clamp(p.z,D.lane[0]-1,D.lane[1]+1);p.x=clamp(p.x,TUNE.west+2,TUNE.east);for(const b of B.bodies)if(!b.held&&!b.gone&&Math.hypot(b.p.x-p.x,b.p.z-p.z)<2.6&&Math.abs(b.p.y-p.y)<2.6&&b!==f.hitB){f.hitB=b;if(b.sleep)B.wake({body:b});b.v.set(f.v.x*.6,6,f.v.z*.6+R(-3,3));b.w?.set(R(-3,3),R(-2,2),R(-3,3));F.boom(b.p.x,b.p.y+.5,b.p.z,.9);f.v.multiplyScalar(.75);H.st.shake=1}
  if(p.y<=D.y&&f.v.y<0){p.y=D.y;const s=Math.hypot(f.v.x,f.v.z);if(f.flung===1){f.flung=2;D.crack?.(p.x,p.z,3.4);F.dust(p.x,p.y,p.z,3);F.chips(p.x,p.y+.2,p.z,2,[.2,.2,.2],p.y);Sfx.at('boom',p.x,p.y,p.z,.7,130,.9);H.st.shake=1;f.v.y=3.2;f.v.x*=.7}else{f.air=false;f.flung=0;f.hitB=null;f.skid=.75;f.v.y=0;f.did=null}}}
 else if(f.skid>0){/* on his feet again before he has stopped sliding */f.skid-=dt;f.v.multiplyScalar(Math.exp(-dt*3.2));p.x=clamp(p.x+f.v.x*dt,TUNE.west+2,TUNE.east);p.z=clamp(p.z+f.v.z*dt,...D.lane);f.vel.copy(f.v);f.as=SHOW.knee;f.asHard=1.5;mode='as';F.dust(p.x,p.y,p.z,.5);if(f.skid<=0){back(f);if(r!==1&&Math.random()<.6&&f.breaks<N.breaks[r])start(f,'rush',d,up)}}
 else if(f.open>0){f.open-=dt;f.vel.multiplyScalar(Math.exp(-dt*5));if(f.aloft){f.as=FALL;f.asHard=.7;mode='as';p.y=Math.max(D.y+2.5,p.y-dt*1.2)}else mode='kneel';drift(f,dt);turn=.5;if(Math.random()<dt*16)We.jag(()=>mid(f),[p.x+R(-2,2),p.y+R(.1,2.4),p.z+R(-2,2)],{w:.01,br:2,life:.14,rough:.25,halo:.5});if(f.open<=0)back(f)}
 else if(f.stag>0){f.stag-=dt;f.vel.multiplyScalar(Math.exp(-dt*6));drift(f,dt);f.as=SHOW.stagger;f.asHard=1.4;mode='as';turn=2;if(f.stag<=0)f.gap=Math.min(f.gap,.25)}
 else if(f.hold>0){/* he has him by the chest */f.hold-=dt;turn=0;const u0=1-f.hold/.55;mode='th_throw';u=u0;f.vel.set(0,0,0);if(f.to!=null)f.yaw+=Math.atan2(Math.sin(f.to-f.yaw),Math.cos(f.to-f.yaw))*Math.min(1,dt*9);const a=f.yaw,h=.95;pl.x=p.x+Math.sin(a)*h;pl.z=p.z-Math.cos(a)*h;pl.y=p.y+.35+u0*1.3;pl.vx=pl.vy=pl.vz=0;if(f.hold<=0){f.did='th_throw';f.since=0;f.late=.8;pl.vx=Math.sin(a)*27;pl.vz=clamp(-Math.cos(a)*27,-9,9);pl.vy=8;hurt(6,p.x,p.z);H.st.shake=1;hook().rumble(1,1,350);Sfx.cue('hit1',.6,.6);f.gap=.9}}
 else if(f.fall>0){/* from up there, straight down */mode='th_dive';u=1;turn=0;const s=f.spot;f.vel.set((s[0]-p.x)*9,-62,(s[2]-p.z)*9);p.x+=f.vel.x*dt;p.z+=f.vel.z*dt;p.y-=62*dt;F.streak([p.x,p.y+2,p.z],[p.x,p.y+9,p.z],{w:.3,c:BL,a:.6,life:.12});if(p.y<=D.y){p.y=D.y;f.fall=0;f.aloft=false;f.vel.set(0,0,0);f.did='th_dive';f.since=0;f.act=null;land(f,'dive',pl.x-p.x,0,pl.z-p.z)}}
 else if(f.wind>0){const n=f.act,mv=N.moves[n];mode='th_'+n;f.wind-=dt;u=1-Math.max(0,f.wind)/f.wind0;f.heat=.5+u*1.2;turn=f.wind>.16||n.startsWith('jab')?9:1.2;lunge(n);drift(f,dt);
  if(n==='hay'||n==='grab'||n==='clap'||n==='dive')wound(f,n,u,dt);if(n==='lance'){if(f.wind>.2)f.aim=[pl.x+pl.vx*.16,pl.y+1+(pl.fly?(pl.vy||0)*.16:0),pl.z+pl.vz*.16];const h=fist(f,1);if(f.aim)F.streak([h.x,h.y,h.z],f.aim,{w:.018+.02*u,c:[.9,1.7,4.4],a:.35+.5*u,life:.05});if(Math.random()<dt*34){const e=[h.x+R(-.6,.6),h.y+R(-.6,.6),h.z+R(-.6,.6)];We.jag([h.x,h.y,h.z],e,{w:.008,br:2,life:.1,rough:.25,halo:.5})}}
  if(n==='sky'&&Math.random()<dt*20){const h=fist(f,1);We.jag([h.x,h.y,h.z],[h.x+R(-3,3),h.y+R(5,12),h.z+R(-3,3)],{w:.014,br:2,life:.16,rough:.2,halo:.5})}
  if(n==='dive'){f.aloft=true;f.vel.set(0,0,0);p.y=lerp(p.y,D.y+9.5,1-Math.exp(-dt*7));if(f.wind>.22)f.spot=[clamp(pl.x+pl.vx*.18,TUNE.west,TUNE.east),D.y,clamp(pl.z+pl.vz*.18,D.lane[0]-1,D.lane[1]+1)];if((f.tk=(f.tk||0)-dt)<=0){f.tk=.2;F.ring(f.spot[0],D.y+.12,f.spot[2],mv.r,{c:BL,life:.28,a:.8})}}
  if(f.wind<=0){if(n==='dive')f.fall=1;else{f.act=null;f.did='th_'+n;f.since=0;land(f,n,pl.x-p.x,0,pl.z-p.z);f.vel.multiplyScalar(.35)}}}
 else if(f.queue.length&&f.late<=.02){const n=f.queue.shift(),l=f.queue;if((n.startsWith('jab')||n==='grab')&&d>6.5&&n!=='grab'){l.length=0;f.gap=.4}else begin(f,n);drift(f,dt)}
 else if(f.late>0){f.late-=dt;f.vel.multiplyScalar(Math.exp(-dt*5));drift(f,dt);turn=f.late>.5?.6:4;if(f.late<=0)f.gap=R(...N.gap[r])*(f.queue.length?0:1)}
 else{/* he closes in, circles, and decides */const run=N.run[r]*(1+.25*We.charge()),walk=N.walk[r];
  if(r===1||up>4.5&&f.aloft){f.aloft=true;f.ang+=dt*(d<8?1.1:.55);const near=f.close<2.6&&f.gap>-1.5,ra=near?3:12.5,y=clamp(pl.y+(near?0:2.2)+Math.sin(f.ang*2.3)*1.6,D.y+(pl.y<D.y+3?8:3.5),D.y+30);go(f,clamp(pl.x+Math.cos(f.ang)*ra,near?TUNE.west+16:488,TUNE.tear+14),y,clamp(pl.z+Math.sin(f.ang)*ra,D.bz-26,D.bz+26),run,3,dt)}
  else{if(f.aloft){f.vel.y=lerp(f.vel.y,-17,1-Math.exp(-dt*5));f.vel.x*=Math.exp(-dt*3);f.vel.z*=Math.exp(-dt*3);if(p.y<=D.y+.1){p.y=D.y;f.aloft=false;f.vel.y=0;F.dust(p.x,p.y,p.z,1)}}else{const s=d>7?run:d>2.7?walk:d<1.4?-2:0,sd=d<7?Math.sin(clockOf(f)*.7)*1.3:0;f.vel.lerp(q1.set(dx/d*s-dz/d*sd,0,dz/d*s+dx/d*sd),1-Math.exp(-dt*7))}}
  drift(f,dt);if(f.gap<=0&&!f.quietT&&(!f.aloft||r===1||up>4.5)){start(f,choose(f,d,up),d,up)}}
 if(turn){const y=Math.atan2(dx,-dz);f.yaw+=Math.atan2(Math.sin(y-f.yaw),Math.cos(y-f.yaw))*Math.min(1,dt*turn)}
 show(f,dt,mode,u)}
const clockOf=f=>f.lt||0;
/** he moves by his own will and by what hit him; on the deck he stays on the deck */
function drift(f,dt){const D=f.D,p=f.p,k=Math.exp(-dt*5);p.x+=(f.vel.x+f.v.x)*dt;p.z+=(f.vel.z+f.v.z)*dt;f.v.x*=k;f.v.z*=k;f.v.y=0;p.x=clamp(p.x,TUNE.west-12,TUNE.tear+16);if(f.aloft)p.y=Math.max(D.y,p.y+f.vel.y*dt);else{p.y=D.y;p.x=Math.min(p.x,TUNE.east+4);p.z=clamp(p.z,D.lane[0]-.8,D.lane[1]+.8)}
 /* nobody stands inside him */const X=pl.x-p.x,Z=pl.z-p.z,l=Math.hypot(X,Z)||.01;if(l<.95&&Math.abs(pl.y-p.y)<1.9&&!f.hold){const s=(.95-l)*Math.min(1,dt*14);p.x-=X/l*s;p.z-=Z/l*s}}
/** the wind-up can be read from far away: light gathers in the hand that will strike */
function wound(f,n,u,dt){const L=n==='hay'?[1]:[1,-1],c=n==='grab'?[4.6,2.2,.5]:[2,3.6,9];for(const s of L){const h=fist(f,s);F.puff(h.x,h.y,h.z,{once:1,n:1,v:0,r:0,size:.25+.45*u,c,a:.35+.5*u,add:1});if(n!=='grab'&&Math.random()<dt*(10+30*u))We.jag([h.x,h.y,h.z],[h.x+R(-.8,.8),h.y+R(-.8,.8),h.z+R(-.8,.8)],{w:.008+.006*u,br:2,life:.12,rough:.22,halo:.6})}if(u>.9&&!f.gl){f.gl=1;const h=fist(f,1);We.flash(h.x,h.y,h.z,.7)}else if(u<.5)f.gl=0}
/** the storm on his skin */
function aura(f,dt){f.heat=lerp(f.heat,f.cold?0:f.open>0?.15:.42,1-Math.exp(-dt*2.4));if(f.J.glow)f.J.glow.value=clamp(f.heat,0,1.6);if(f.cold)return;const p=f.p,k=f.heat;if(Math.random()<dt*(3+12*k)){const s=Math.random()<.5?1:-1,h=fist(f,s),a=R(0,6.28),r=R(.6,1.7);We.jag([h.x,h.y,h.z],f.aloft?[p.x+Math.cos(a)*r,p.y+R(-.4,2.4),p.z+Math.sin(a)*r]:[p.x+Math.cos(a)*r,p.y+.05,p.z+Math.sin(a)*r],{w:.007+.006*k,br:2,life:R(.1,.18),rough:.22,halo:.5})}if(Math.random()<dt*2.2*k)We.flash(p.x,p.y+2,p.z,.3)}
/** and what can be seen of all that */
function show(f,dt,mode,u){const p=f.p,sp=Math.hypot(f.vel.x,f.vel.z),J=f.J;if(f.aloft&&(mode==='walk'||mode==='run')){const v=f.vel.length(),k=clamp((v-6)/12,0,1)*(Math.cos(Math.atan2(f.vel.x,-f.vel.z)-f.yaw)>.2?1:.25);for(let i=0;i<f.as.length;i++)f.mix[i]=lerp(HOVER[i],FLY[i],k);f.as=f.mix;f.asHard=.8;mode='as'}
 else if(mode==='walk'){const fw=Math.sin(f.yaw)*f.vel.x-Math.cos(f.yaw)*f.vel.z;f.spd=Math.abs(fw)>.15?(fw<0?-1:1)*sp:sp*.6;if(sp>5.5)mode='run';f.ph+=dt*f.spd/stride(f.spd,N.tall,mode==='run')[1]}
 pose(f,dt,mode,u,f.spd);soles(f);if(f.aloft||f.air){/* in the air he turns about his middle, not his feet */const th=f.m.rotation.x,c=1.05*N.tall;q2.set(0,c,0).applyEuler(f.m.rotation);f.m.position.set(p.x-q2.x,p.y+c-q2.y,p.z-q2.z)}
 if(J.grip&&!f.openHand)J.grip.value=lerp(J.grip.value,mode==='th_grab'||mode==='th_lance'&&u>.8||mode==='th_clap'?.15:1,1-Math.exp(-dt*14));
 if(f.coat)f.coat.step(Math.min(dt,.05));if(f.aloft&&f.vel.length()>9&&Math.random()<dt*40){const v=f.vel.length();We.jag(()=>mid(f),[p.x-f.vel.x/v*R(2,5)+R(-1,1),p.y+1-f.vel.y/v*3+R(-1,1),p.z-f.vel.z/v*R(2,5)+R(-1,1)],{w:.012,br:2,life:.16,rough:.2,halo:.6})}}
/** for the parts that are told: hold this pose from now on */
export function hold(f,as,hard=1){f.as=as;f.asHard=hard;f.did=null}
// ---- the weather that came with him ----
const id=n=>We.MODES.findIndex(m=>m.id===n),TURN=[['hurricane','blizzard','storm','hail'],['storm','hurricane','blizzard','hail'],['blizzard','hurricane','hail','storm']];
export const wild={on:false,t:0,i:0,round:0,tor:0};
/** from now on it does not make up its mind */
export function storm(round=0){wild.on=true;wild.round=round;wild.i=0;wild.t=0;wild.tor=round?6:15}
/** let it die down (soft), or be gone at once */
export function calm(soft){wild.on=false;if(Wi.tw.on)Wi.tw.on.end=Math.min(Wi.tw.on.end,Wi.tw.on.t+.01);if(!soft){if(H.hero!=='thor')We.set(0);Wi.reset()}}
export function weather(D,f,dt){Wi.twist(dt);if(!wild.on)return;const x=f?.p.x??TUNE.tear,z=f?.p.z??D.bz;
 if((wild.t-=dt)<=0){const L=TURN[wild.round];We.set(id(L[wild.i++%L.length]));wild.t=R(...N.weather);We.now.fla=Math.max(We.now.fla,1);We.bolt(x+R(-40,40),Wa.waterY(x,z),z+(Math.random()<.5?-1:1)*R(35,70),{k:1.3});Sfx.cue('storm',.5,.7);hook().rumble(.5,.7,500)}
 /* a funnel comes down on the river, walks round the bridge and now and then over it */
 if((wild.tor-=dt)<=0&&!Wi.tw.on){wild.tor=R(24,32);const s=Math.random()<.5?-1:1,x0=clamp(pl.x+R(-20,30),500,575),z0=D.bz+s*46;let a=0;Wi.wild(x0,Wa.waterY(x0,z0),z0,(o,h)=>{a+=h;const q=clamp((a-5)/9,0,1),X=x0+Math.sin(a*.42)*20+(f?.p.x>pl.x?-8:8)*q,Z=z0-s*92*(q*q*(3-2*q))+Math.sin(a*.8)*3,over=Math.abs(Z-D.bz)<9;o.vx=(X-o.x)/Math.max(h,.001);o.vz=(Z-o.z)/Math.max(h,.001);const v=Math.hypot(o.vx,o.vz);if(v>22){o.vx*=22/v;o.vz*=22/v}o.x+=o.vx*h;o.z+=o.vz*h;o.y=lerp(o.y,over?D.y:Wa.waterY(o.x,o.z),1-Math.exp(-h*5));
    /* it takes hold of Atlas as well; the Field keeps him where he is */const X1=pl.x-o.x,Z1=pl.z-o.z,l=Math.hypot(X1,Z1)||1;if(l<13&&Wi.tw.k>.5&&!Fd.S.up&&!H.st.still){const g=(1-l/13)*34*h;pl.vx+=(-Z1/l*1.1-X1/l*.7)*g;pl.vz+=(X1/l*1.1-Z1/l*.7)*g;if(l<7&&(o.bite=(o.bite||0)-h)<=0){o.bite=.9;hurt(5);pl.vy=Math.max(pl.vy,7)}}},18)}}
