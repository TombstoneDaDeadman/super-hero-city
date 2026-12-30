// Blackline's motorcycle: how it rides, how he sits on it, how it comes when he calls. Its shape is in bikemodel.js.
// The bike has one speed along its nose (S.v) and turns that nose; player.js keeps it out of the walls as it does him.
import * as T from 'three';
import * as Sfx from './sound.js';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as W from './water.js';
import * as Sp from './space.js';
import {solid,unsolid} from './build.js';
import {pool} from './shaders.js';
import {scare} from './people.js';
import {joints} from './figure.js';
import {tail} from './coat.js';
import {make,AT,U} from './bikemodel.js';
import {foes,hero,st,viewMoved} from './heroes.js';
const {pl,fig}=K,V3=T.Vector3,TAU=Math.PI*2,ang=a=>Math.atan2(Math.sin(a),Math.cos(a)),ease=(k,dt)=>1-Math.exp(-k*dt);
/** metres a second: cruising, with L3 or Shift, with R1 held, underground */
export const TOP=[36,54,78,22];
/** on: he rides it, out: it stands or rolls somewhere in the world, call: it is on its way to him, indoor: it may ride where it is not a street (the hideout) */
export const S={on:false,out:false,indoor:false,x:0,y:0,z:0,yaw:0,v:0,vy:0,air:false,call:null};
/** the list of buttons in the corner while he rides */
export const KEYS=[['drive','Gas',['W','R2']],['aim','Brake, then reverse',['S','L2']],['boost','Steer',['A D','Left stick']],['dodge','Handbrake: hold it and steer to whip round a corner'],['a3','Hold for turbo'],['jump','Hop. Again in the air: leap off and glide'],['melee','Pistols, they find the target. A kick when someone is beside him'],['tri','Get off'],['s1','Shock discs, they jump from enemy to enemy and stun'],['s2','Explosive charge'],['s3','Smoke bomb'],['s4','Net, opens in the air and pins a group down']];
export const group=new T.Group();
let hooks={rumble:()=>{},toast:()=>{}},M=null,marks=null,sol=null;
/* what is seen: height and pitch follow the road softly */
let bars=0,hy=0,pitch=0,lean=0,slip=0,steer=0,wheel=0,spin=[0,0],turnV=0,free=0,since=0,rise=0,k=0,from=null,kick=null,cool=0,smokeT=0,scareT=0,seat=0,acc=0,wall=0,now=0;const rammed=new WeakMap();
export function init(h){hooks=h;if(M)return;M=make();M.g.rotation.order='YXZ';M.g.visible=false;group.add(M.g);
 const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);marks=new T.InstancedMesh(g,pool,3);[[3.2,3.5,4.4],[1.9,.10,.10],[-.62,-.62,-.60]].forEach((c,i)=>marks.setColorAt(i,new T.Color(...c)));marks.frustumCulled=false;marks.renderOrder=3;marks.visible=false;group.add(marks)}
const fwd=(a=S.yaw)=>[Math.sin(a),-Math.cos(a)];
const canBe=(x,y,z)=>{const s=pl.step;pl.step=.62;const r=K.clear(x,y,z,K.solidsAt(x,z),.03);pl.step=s;return r};
/** the ground under a point, as the bike's wheels feel it */
const floor=(x,z,y)=>{const s=pl.step;pl.step=.62;const g=K.groundAt(x,z,y,K.solidsAt(x,z));pl.step=s;return g};
/** houses are solid for it: it does not ride through somebody's living room */
const asBike=f=>{const w=pl.bike;pl.bike=!S.indoor;try{return f()}finally{pl.bike=w}};
// ---- standing in the world ----
function stand(){unstand();const s=Math.abs(Math.sin(S.yaw)),c=Math.abs(Math.cos(S.yaw)),w=.3*c+.95*s,d=.3*s+.95*c;sol=solid({x0:S.x-w,x1:S.x+w,z0:S.z-d,z1:S.z+d,y0:S.y-.2,y1:S.y+1.05,moto:1})||null}
function unstand(){if(sol){unsolid(sol);sol=null}}
/** set it down somewhere */
export function place(x,y,z,yaw=0){if(S.on)off(true);unstand();Object.assign(S,{x,y,z,yaw,v:0,vy:0,air:false,out:true,call:null});hy=y;pitch=lean=slip=steer=0;stand();show(0)}
/** take it out of the world */
export function hide(){if(S.on)off(true);unstand();S.out=false;S.v=0;S.call=null;if(M)M.g.visible=marks.visible=false}
/** close enough to get on? */
export const near=()=>hero==='vigil'&&S.out&&!S.on&&Math.abs(S.v)<4&&!pl.up&&!pl.ride&&!pl.swim&&!pl.indoor&&!Sp.S.mode&&!st.climb&&!st.zip&&!st.hoist&&!st.still&&Math.hypot(pl.x-S.x,pl.z-S.z)<2.5&&Math.abs(pl.y-S.y)<1.5;
/** get on; with a place given, the bike is put there first */
export function mount(x,y,z,yaw){if(hero!=='vigil')return false;if(x!=null)place(x,y,z,yaw);if(!S.out||S.on)return false;unstand();from=x==null?[pl.x,pl.y,pl.z]:null;S.on=true;S.call=null;S.v=Math.max(0,S.v);S.air=false;k=from?0:1;kick=null;bars=turnV=0;free=0;st.climb=st.zip=st.hoist=null;st.glide=false;
 pl.bike=true;pl.fly=pl.swim=false;pl.x=S.x;pl.y=S.y;pl.z=S.z;pl.vx=pl.vy=pl.vz=0;pl.ground=true;pl.face=S.yaw;if(x!=null){pl.yaw=S.yaw;pl.pitch=-.1}behind();Sfx.cue('moto_on',.4,1);Sfx.cue('metal',.12,1.5);hooks.rumble(.3,.5,220);return true}
/** get off. quiet: something else is about to move him, just let go */
export function off(quiet){if(!S.on)return;S.on=false;pl.bike=false;from=null;pl.anchor=null;pl.step=.5;st.roll=0;kick=null;tail.length=0;S.x=pl.x;S.y=pl.y;S.z=pl.z;S.air=!pl.ground;S.vy=S.air?pl.vy:0;if(quiet){S.v=0;stand();return}
 const [fx,fz]=fwd(),v=S.v;let ok=false;for(const [a,b]of[[-.95,.1],[.95,.1],[-1.1,.9],[1.1,.9],[0,1.6],[0,-1.7]]){const x=S.x-fz*a-fx*b,z=S.z+fx*a-fz*b;if(asBike(()=>canBe(x,S.y+.05,z))){pl.x=x;pl.z=z;const g=floor(x,z,S.y+.4);if(g>S.y-1)pl.y=Math.max(g,S.y-.5);ok=true;break}}
 pl.vx=fx*v*.35;pl.vz=fz*v*.35;pl.vy=0;pl.face=S.yaw;if(Math.abs(v)<1.5&&!S.air){S.v=0;stand()}if(!ok)K.settle();Sfx.cue('metal',.1,1.2)}
/** X. In the saddle: a hop. In the air: he leaps off and the bike finds its own way. Returns the speed of his leap, or 0 */
export function jump(){if(pl.ground){if(pl.under)pl.vy=5;else pl.vy=10.4+clamp(S.v*.03,0,1.6);pl.ground=false;S.air=true;since=0;Sfx.cue('air',.3,.9);hooks.rumble(.35,.3,120);F.dust(pl.x,pl.y,pl.z,.5);return 0}
 if(since<.12||pl.under)return 0;const v=Math.abs(S.v),[fx,fz]=fwd(),s=clamp(v+4,14,44);off(true);unstand();S.v=v*.8;S.air=true;S.vy=Math.min(S.vy,2);pl.y+=.5;pl.vx=fx*s;pl.vz=fz*s;pl.vy=13;pl.ground=false;pl.face=S.yaw;Sfx.cue('air',.4,1.2);hooks.rumble(.5,.4,160);F.ring(pl.x,pl.y+.2,pl.z,2.6,{c:[.25,.6,1.8],life:.3});return s}
/** a button while riding. true: it was meant for the bike */
export function press(b){if(b==='tri'){if(Math.abs(S.v)>14){hooks.toast('Slow down to get off, or hop and leap off with X.');return true}off();return true}if(b==='melee'){if(close())boot();return true}return b==='a3'||b==='aim'||b==='fire'}
/** an enemy within reach of his boot? Then Square kicks, else it fires the pistols */
export const close=()=>foes.some(f=>!f.dead&&!f.quiet&&f.dist(pl.x,pl.y+.8,pl.z)<1.9);
/** a kick at whoever is beside him */
function boot(){if(cool>0||k<1)return;cool=.42;let s=Math.sin(pl.yaw-S.yaw)<-.15?-1:1,b=4;const [fx,fz]=fwd();for(const f of foes){if(f.dead||f.quiet)continue;const d=f.dist(pl.x,pl.y+.8,pl.z);if(d<b){b=d;s=(f.p.x-pl.x)*-fz+(f.p.z-pl.z)*fx<0?-1:1}}kick={s,t:0,done:false};Sfx.cue('air',.3,1.5)}
/** the side his gun is on, for a target in this direction */
export const gunSide=a=>{const d=ang(a-S.yaw);gun.s=Math.abs(d)<.12?gun.s:d<0?-1:1;return gun.s};const gun={s:1};
// ---- one frame in the saddle ----
export function ride(dt,I){const v0=S.v,{gas:pull,brake,steer:want_,full}=I.reins,/* a light touch is a slight turn, and the bars take a moment to go over, more so for a key than for a stick */aim_=Math.sign(want_)*Math.pow(Math.abs(want_),1.15),go_=dt*(I.dn?11:Math.abs(aim_)<Math.abs(bars)?7:4.2),s=bars=bars+clamp(aim_-bars,-go_,go_);if(I.melee&&close())boot();k=Math.min(1,k+dt/.32);cool=Math.max(0,cool-dt);since+=dt;now+=dt;wall=Math.max(0,wall-dt);
 const slide=I.dn&&Math.abs(S.v)>7&&pl.ground,turbo=I.travel&&brake<.1&&!pl.under,top=pl.under?TOP[3]:turbo?TOP[2]:I.run||full?TOP[1]:TOP[0],/* the handbrake cuts the gas */gas=slide?0:turbo?1:brake>.05?0:pull;
 if(pl.ground){/* gas, brake, reverse */
  if(gas>.05&&S.v>-.5){const want=top*gas;if(S.v<want)S.v=Math.min(want,S.v+dt*(turbo?34:24)*(1-.72*clamp(S.v/top,0,1)));else S.v=lerp(S.v,want,ease(1.1,dt))}
  else if(gas>.05)S.v=Math.min(0,S.v+42*dt);else if(brake>.05){if(S.v>.4)S.v=Math.max(0,S.v-46*dt*brake);else S.v=Math.max(-6*brake,S.v-14*dt)}
  else if(!slide){S.v*=Math.exp(-dt*.55);S.v-=Math.sign(S.v)*Math.min(Math.abs(S.v),5*dt)}
  if(slide)S.v=Math.max(6,S.v-(turbo||pull>.05?13:25)*dt);
  const wade=W.isLake(pl.x,pl.z)&&pl.y<-.35?1:0;if(wade)S.v=clamp(S.v,-4,9)}
 else if(turbo)S.v=Math.min(top,S.v+9*dt);
 /* the nose goes round: quick when slow, wide when fast */const av=Math.abs(S.v),grip=pl.ground?1:.38,/* the handbrake: the rear wheel lets go and the nose whips round */w=s*(slide?3.1/(1+Math.pow(av/36,1.5)):2.75/(1+Math.pow(av/15.5,1.2)))*grip*(av<3?lerp(.55,1,av/3):1)*(S.v<-.3?-1:1);
 turnV=lerp(turnV,w,ease(slide?13:8,dt));let dy=turnV*dt;{const y=S.yaw+dy,[a,b]=fwd(y);if(av<2&&Math.abs(dy)>1e-4&&asBike(()=>!canBe(pl.x+a*.9,pl.y,pl.z+b*.9)&&!canBe(pl.x-a*.85,pl.y,pl.z-b*.85)))dy=turnV=0}S.yaw=ang(S.yaw+dy);
 let [fx,fz]=fwd();const rx=-fz,rz=fx;let side=0;if(av>9&&pl.ground&&!pl.under)side=dodge(fx,fz,rx,rz,av);smash(dt,fx,fz,av);
 // move, with the same care for walls as on foot
 pl.step=.62;pl.vx=fx*S.v+rx*side;pl.vz=fz*S.v+rz*side;if(!pl.ground)S.air=true;pl.vy=Math.max(pl.vy-(pl.vy>0?22:26)*dt,-60);const ox=pl.x,oy=pl.y,oz=pl.z,was=pl.ground,fall=-pl.vy,vx=pl.vx,vz=pl.vz;
 K.move(dt,[0,0]);if(pl.swim){sink();return}
 const gx=(pl.x-ox)/dt,gz=(pl.z-oz)/dt,along=gx*fx+gz*fz;if(av>2.5&&along*Math.sign(S.v)<av*.86)bump(gx,gz,av);
 for(const e of S.v>=0?[.92,-.8]:[-.8,.92]){const q=K.pushOut(pl.x+fx*e,pl.y,pl.z+fz*e);if(!q)continue;const l=Math.hypot(q[0],q[1])||1,nx=q[0]/l,nz=q[1]/l,into=-(nx*fx+nz*fz)*Math.sign(e);if(canBe(pl.x+q[0],pl.y,pl.z+q[1])){pl.x+=q[0];pl.z+=q[1]}if(e*S.v>0){if(into>.72&&av>9)crash(av);else if(into>0){/* along the wall; straight at it and slow, the nose swings to the side he steers to */const g=into>.9?(s||(nx*-fz+nz*fx>0?1:-1))*.5:0,t=Math.atan2(fx+nx*into*Math.sign(e)-fz*g,-(fz+nz*into*Math.sign(e)+fx*g));S.yaw=ang(S.yaw+ang(t-S.yaw)*ease(into>.72?5:14,dt));scrape(pl.x+fx*e-nx*.3,pl.z+fz*e-nz*.3,av,dt)}}}
 [fx,fz]=fwd();
 // over a crest the wheels leave the road
 {const p=pl.y,a=floor(pl.x+fx*1.7,pl.z+fz*1.7,p+.5),b=floor(pl.x-fx*1.7,pl.z-fz*1.7,p+.5),g=a>-50&&b>-50?clamp((a-b)/3.4,-.7,.7)*S.v:0;if(was&&pl.ground&&S.v>20&&rise-g>2.6&&rise>1.8){pl.vy=rise*.95+1;pl.ground=false;since=.1}rise=pl.ground?lerp(rise,g,ease(10,dt)):0}
 if(pl.ground&&!was){if(fall>4){seat=-clamp(fall*.011,0,.26);Sfx.cue(fall>20?'boom':'hit0',Math.min(.5,fall/45),fall>20?1.5:.75);hooks.rumble(clamp(fall/32,.2,1),clamp(fall/26,.2,1),clamp(fall*9,90,320));F.dust(pl.x,pl.y,pl.z,clamp(fall/18,.4,1.8));if(fall>16)F.sparks(pl.x,pl.y+.1,pl.z,.7,[-fx*5,2,-fz*5]);st.shake=Math.max(st.shake,clamp(fall/50,0,.5))}}
 S.air=!pl.ground;S.x=pl.x;S.y=pl.y;S.z=pl.z;S.vy=pl.vy;pl.speed=Math.abs(S.v);pl.face=S.yaw;acc=lerp(acc,(S.v-v0)/Math.max(dt,.001),ease(6,dt));
 ram(fx,fz);
 // tyres
 if(slide){if((smokeT-=dt)<=0){smokeT=.03;F.puff(pl.x-fx*.8,pl.y+.12,pl.z-fz*.8,{n:1,v:1.2,flat:1,dir:[rx*-s*2,.5,rz*-s*2],life:.8,size:.55,grow:1.8,c:[.42,.42,.44],a:.26,drag:1.5})}hooks.rumble(.12,.3,50)}else if(turbo&&av>30&&!self.__calm)hooks.rumble(.04,.12,50);
 slip=lerp(slip,slide?clamp(s,-1,1)*.52:0,ease(slide?6:5,dt));
 look(dt,I);show(dt,I);st.name='moto'}
/** the view stays behind the bike and turns with it, a touch late, as in a racing game. What the player looks to the side
 *  (mouse, right stick, aiming) is kept apart, in `aside`, and goes back to nothing as soon as he lets go and rides.
 *  Only that part may ever wait: the view itself follows at all times. (lock.free of heroes.js cannot tell the two apart: it takes the bike's own turning for the player's) */
let chase=0,aside=0,setYaw=0,setPitch=0,settle=false;
const behind=()=>{chase=S.yaw;aside=ang(pl.yaw-S.yaw);setYaw=pl.yaw;setPitch=pl.pitch;settle=true;free=0};
function look(dt,I){const dx=ang(pl.yaw-setYaw),dp=pl.pitch-setPitch;aside=ang(aside+dx);if(Math.abs(dx)>.004||Math.abs(dp)>.004){free=.7;settle=false}else free=Math.max(0,free-dt);
 chase=ang(chase+ang(S.yaw-chase)*ease(10,dt));if(!I.aim&&free<=0){const go=Math.max(settle?1:0,clamp(Math.abs(S.v)/5,0,1)),e=ease(5*go,dt);aside*=1-e;pl.pitch+=(-.10+clamp(pitch,-.2,.2)*.7-pl.pitch)*ease(3*go,dt);if(Math.abs(aside)<.02)settle=false}
 pl.yaw=setYaw=ang(chase+aside);setPitch=pl.pitch;viewMoved();
 const q=clamp(Math.abs(S.v)/TOP[2],0,1);pl.cam=I.aim?3.7:5.3+q*1.9;pl.side=I.aim?.95:.001;pl.lift=lerp(pl.lift||0,.05,ease(5,dt));st.fov=I.aim?-10:q*q*20;st.roll=lerp(st.roll||0,I.aim?0:lean*.16,ease(6,dt));
 if(from){const e=k*k*(3-2*k);pl.anchor={x:lerp(from[0],pl.x,e),y:lerp(from[1],pl.y,e),z:lerp(from[2],pl.z,e)};if(k>=1){from=null;/* from here on the view goes by where he is, not by where he got on */pl.anchor=null}}}
/** he is good at this: a post or a slow car ahead, a hand's width off the line, and he slips past it */
function dodge(fx,fz,rx,rz,v){let best=null,b=1e9;for(let d=3;d<Math.min(34,v*.75);d+=5)for(const o of K.solidsAt(pl.x+fx*d,pl.z+fz*d)){if(o.poly||o.y1<pl.y+.62||o.y0>pl.y+1.6||o.item&&o.item.mass<320)continue;const w=o.x1-o.x0,l=o.z1-o.z0;if(w>6||l>6)continue;const x=(o.x0+o.x1)/2-pl.x,z=(o.z0+o.z1)/2-pl.z,a=x*fx+z*fz,s=x*rx+z*rz,h=(Math.abs(rx)*w+Math.abs(rz)*l)/2+.62;if(a<1||a>b||Math.abs(s)>=h)continue;b=a;best={a,s,h}}
 if(!best)return 0;const go=best.h-Math.abs(best.s)+.12;if(go>1.7)return 0;const q=best.s>0?-1:1,X=pl.x+rx*q*(go+.3)+fx,Z=pl.z+rz*q*(go+.3)+fz;if(!canBe(X,pl.y+.2,Z))return 0;return q*Math.min(9,go/Math.max(.08,(best.a-1)/v))}
/** bins, tables, hydrants: they fly, he rides on */
function smash(dt,fx,fz,v){const x=pl.x+fx*(1.1+v*dt),z=pl.z+fz*(1.1+v*dt);if(v>8)for(const o of K.solidsAt(x,z)){if(!o.item||o.item.mass>=320||o.y1<pl.y+.3||o.y0>pl.y+1.5)continue;if(x<o.x0-.55||x>o.x1+.55||z<o.z0-.55||z>o.z1+.55)continue;const m=o.item.mass;B.blast(pl.x-fx*.3,pl.y+.7,pl.z-fz*.3,2.1+v*dt,Math.min(24,5+v*.42),{dir:[fx,0,fz],up:.5,max:320});S.v*=1-clamp(m/1400,.02,.16);F.sparks(x,pl.y+.5,z,.6,[fx*6,3,fz*6]);Sfx.cue('metal',clamp(m/300,.14,.4),1.1);hooks.rumble(.45,.4,100);st.shake=Math.max(st.shake,.14);break}
 if((scareT-=dt)<=0&&v>5){scareT=.16;scare(pl.x+fx*(3+v*.42),pl.z+fz*(3+v*.42),4.5+v*.16,0,pl.y);if(v>9)scare(pl.x+fx,pl.z+fz,1.5,.8,pl.y)}}
/** enemies in the way */
function ram(fx,fz){const v=Math.abs(S.v);if(v<7)return;const d=Math.sign(S.v);for(const f of[...foes]){if(f.dead||f.quiet||f.kind==='bomb')continue;const D=Math.min(f.dist(pl.x+fx*d*.9,pl.y+.7,pl.z+fz*d*.9),f.dist(pl.x,pl.y+.7,pl.z));if(D>.75||now-(rammed.get(f)??-9)<.45)continue;rammed.set(f,now);f.hit(clamp(v/8,1,6),'punch',{dir:[fx*d,0,fz*d],f:clamp(v*.55,6,30),up:.9,fin:1});F.sparks(f.p.x,pl.y+.9,f.p.z,.7);Sfx.cue('hit2',.45,.8);hooks.rumble(.8,.6,180);st.shake=Math.max(st.shake,.35);if(f.R>2.4||f.kind==='colossus'){crash(v);return}S.v*=.86}}
/** the wall was reached at an angle: K.move has slid him along it already */
function bump(gx,gz,v){const g=Math.hypot(gx,gz);if(g>v*.66){const t=Math.atan2(gx,-gz);S.yaw=ang(S.yaw+ang((S.v<0?t+Math.PI:t)-S.yaw)*.6);S.v=Math.sign(S.v)*g*.96;scrape(pl.x,pl.z,v,.03)}else if(v>9)crash(v);else S.v=Math.sign(S.v)*Math.min(v,3)}
function scrape(x,z,v,dt){S.v*=1-dt*.7;if(v>6&&Math.random()<dt*50){F.sparks(x,pl.y+.5,z,.4,[-pl.vx*.1,2,-pl.vz*.1]);Sfx.cue('metal',.10,1.8,.12);hooks.rumble(.2,.4,60)}}
/** head on: it bounces back, he holds on */
function crash(v){if(wall>0){S.v=0;return}wall=.35;const [fx,fz]=fwd(),d=Math.sign(S.v)||1;S.v=-d*Math.min(5,v*.18);if(v<5)return;F.sparks(pl.x+fx*d,pl.y+.7,pl.z+fz*d,clamp(v/24,.4,1.6),[-fx*d*6,3,-fz*d*6]);F.dust(pl.x+fx*d,pl.y,pl.z+fz*d,clamp(v/30,.3,1.2));Sfx.cue('metal',clamp(v/70,.15,.5),.7);if(v>20)Sfx.cue('boom',clamp(v/160,.12,.4),1.5);hooks.rumble(clamp(v/40,.3,1),clamp(v/40,.3,1),260);st.shake=Math.max(st.shake,clamp(v/70,.12,.7));seat=-.1}
/** into the water: he swims, the bike is gone until he calls for it */
function sink(){const x=pl.x,z=pl.z;off(true);unstand();hide();pl.swim=true;pl.vx*=.3;pl.vz*=.3;W.splash(x,z,9,1.4);hooks.toast('The motorcycle went under. On dry land he can call for it again.')}
// ---- it comes when he calls ----
/** D-pad up or B */
export function call(){if(S.on)return;if(hero!=='vigil'||st.still)return;if(Sp.S.mode||pl.up||pl.indoor||pl.under||pl.ride){hooks.toast('The motorcycle can only reach him out on the street.');return}
 if(S.out&&!S.call&&Math.abs(S.v)<1&&Math.hypot(S.x-pl.x,S.z-pl.z)<4&&Math.abs(S.y-pl.y)<2){hooks.toast('It is right beside him.');return}
 const r=asBike(route);if(!r){hooks.toast('It cannot get here. Call it from nearer to a street.');return}
 unstand();const [a,b]=r;if(!r.own){Object.assign(S,{x:a[0],y:a[1],z:a[2]});hy=a[1]}S.out=true;S.air=false;S.vy=0;S.yaw=Math.atan2(b[0]-S.x,-(b[2]-S.z));S.v=r.own?4:Math.min(30,Math.sqrt(2*17*r.len)*.9);S.call={to:b,t:0,wait:0};lean=slip=pitch=0;Sfx.cue('moto_on',.22,1.25);hooks.rumble(.15,.3,120);show(0);
 if(Math.abs(b[1]-pl.y)>5)hooks.toast('It waits down on the street, the blue mark on the map.')}
/** he was set down somewhere else on the map: it comes along, and he stays in the saddle if he was in it */
export function bring(riding){if(hero!=='vigil'||!S.out||S.on||Sp.S.mode||pl.up||pl.indoor||pl.under||pl.ride)return false;S.out=false;unstand();const r=asBike(route);S.out=true;if(!r){stand();return false}const b=r[1],yaw=pl.yaw;place(b[0],b[1],b[2],yaw);if(riding)mount(b[0],b[1],b[2],yaw);return true}
/** straight and clear from a to b? Then how high the ground is at b, else null */
function clearWay(ax,ay,az,bx,bz){const D=Math.hypot(bx-ax,bz-az),n=Math.ceil(D/.9),ux=(bx-ax)/D,uz=(bz-az)/D;let y=ay;way.d=0;way.y=ay;for(let i=0;i<=n;i++){const x=lerp(ax,bx,i/n),z=lerp(az,bz,i/n);if(K.wet(x,z)||!K.inland(x,z)&&K.terrain(x,z)<1)return null;const g=floor(x,z,y+.5);if(g<-20||Math.abs(g-y)>.62)return null;y=g;if(!canBe(x,y+.02,z)||i%2===0&&(!canBe(x-uz*.35,y+.1,z+ux*.35)||!canBe(x+uz*.35,y+.1,z-ux*.35)))return null;way.d=D*i/n;way.y=y}return y}
const way={d:0,y:0};/* how far it was clear, when it was not */
/** [start, stop]: a clear straight line to a spot beside him, from where it stands or from out of sight */
function route(){const high=pl.y-K.terrain(pl.x,pl.z)>3,spots=[];
 for(const r of high?[4,8,12,16,22,28,36,46,58]:[2.1,3,4.5,6.5,9,13,18,25])for(let i=0;i<14;i++){const a=pl.yaw+i*TAU/14,x=pl.x+Math.sin(a)*r,z=pl.z-Math.cos(a)*r;if(K.wet(x,z)||!K.inland(x,z))continue;const y=high?K.terrain(x,z):floor(x,z,pl.y+1);if(y<-20||!high&&Math.abs(y-pl.y)>3||!canBe(x,y+.02,z))continue;/* a car's width of open sky, not a doorway */if(!canBe(x+1,y+.1,z)||!canBe(x-1,y+.1,z)||!canBe(x,y+.1,z+1)||!canBe(x,y+.1,z-1))continue;spots.push([x,y,z]);if(spots.length>=9)break}
 if(!spots.length)return null;if(S.out&&!S.air){const d=Math.hypot(S.x-pl.x,S.z-pl.z);if(d<90)for(const b of spots)if(clearWay(S.x,S.y,S.z,b[0],b[2])!=null){const r=[[S.x,S.y,S.z],b];r.own=1;r.len=d;return r}}
 let best=null,q=0;for(const b of spots.slice(0,6))for(let i=0;i<16;i++){const a=i*TAU/16,ux=Math.sin(a),uz=-Math.cos(a);/* the run ends at the spot, so look for it backwards */const all=clearWay(b[0],b[1],b[2],b[0]+ux*58,b[2]+uz*58),len=all!=null?58:Math.floor(way.d-1.5),end=all??way.y;if(len<6)continue;const y=end,away=-Math.cos(ang(a-pl.yaw)),score=len*(1+.25*away);if(score>q){q=score;best=[[b[0]+ux*len,y,b[2]+uz*len],b];best.len=len}}
 if(best)return best;const b=spots[0],r=[b,[b[0]+Math.sin(pl.yaw)*.1,b[1],b[2]-Math.cos(pl.yaw)*.1]];r.len=.1;return r}
/** nobody in the saddle: it drives to him, rolls out, or stands */
function alone(dt){if(!S.out||S.on)return;const [fx,fz]=fwd(),c=S.call;if(c){c.t+=dt;const X=c.to[0]-S.x,Z=c.to[2]-S.z,left=Math.hypot(X,Z);if(left<.45||c.t>14||X*fx+Z*fz<0&&c.t>.2){S.call=null;S.v=Math.min(S.v,1.5)}else{S.yaw=ang(S.yaw+ang(Math.atan2(X,-Z)-S.yaw)*ease(6,dt));/* cars go first, for a while */let stop=false;if(c.wait<4)for(const o of K.solidsAt(S.x+fx*3,S.z+fz*3))if(o.car&&S.x+fx*3>o.x0-1.4&&S.x+fx*3<o.x1+1.4&&S.z+fz*3>o.z0-1.4&&S.z+fz*3<o.z1+1.4)stop=true;if(stop)c.wait+=dt;const want=stop?0:Math.min(34,Math.sqrt(2*17*Math.max(0,left-.3))+.4);S.v=S.v<want?Math.min(want,S.v+26*dt):Math.max(want,S.v-40*dt)}}
 else if(!S.air)S.v-=Math.sign(S.v)*Math.min(Math.abs(S.v),(12+Math.abs(S.v)*.3)*dt);
 if(!S.v&&!S.air&&!c){if(!sol)stand();lean=lerp(lean,-.13,ease(6,dt));steer=lerp(steer,.35,ease(4,dt));return}
 unstand();const D=Math.abs(S.v)*dt,n=Math.max(1,Math.ceil(D/.3)),h=S.v*dt/n;asBike(()=>{for(let i=0;i<n;i++){const x=S.x+fx*h,z=S.z+fz*h;if(!canBe(x+fx*.7*Math.sign(h),S.y+.05,z+fz*.7*Math.sign(h))){if(c&&c.t<14){/* somebody's car, or something that has fallen there */c.t+=dt;if(!K.solidsAt(x+fx,z+fz).some(o=>o.car)){S.call=null;S.v=0}}else S.v*=-.2;break}S.x=x;S.z=z;if(!S.air){const g=floor(x,z,S.y+.3);if(g<S.y-.7)S.air=true;else S.y=g}}});
 if(S.air){S.vy-=24*dt;S.y+=S.vy*dt;const g=floor(S.x,S.z,Math.max(S.y,S.y-S.vy*dt)+.3);if(K.wet(S.x,S.z)&&S.y<W.waterY(S.x,S.z)-.2){W.splash(S.x,S.z,7,1.1);hide();return}if(S.y<=g){S.y=g;S.air=false;if(S.vy<-6){Sfx.at('metal',S.x,S.y,S.z,.3,60,.8);F.dust(S.x,S.y,S.z,.6);seat=-.12}S.vy=0;S.v*=.8}if(S.y<-80)hide()}
 if(Math.abs(S.v)<.25&&!S.air&&!S.call)S.v=0}
/** every frame, whoever plays */
export function step(dt){if(!M||!S.out)return;if(Sp.S.mode){M.g.visible=marks.visible=false;return}if(!S.on){alone(dt);if(S.out)show(dt)}}
// ---- what is seen ----
const m4=new T.Matrix4(),q0=new T.Quaternion(),v0=new V3(),v1=new V3();
function show(dt,I){const [fx,fz]=fwd(),v=S.v,a=Math.abs(v),e=(r)=>dt?ease(r,dt):1;M.g.visible=true;
 /* height and pitch from the two wheels */const F_=S.air?null:asBike(()=>[floor(S.x+fx*-AT.front,S.z+fz*-AT.front,S.y+.5),floor(S.x-fx*AT.rear,S.z-fz*AT.rear,S.y+.5)]);let py=S.y,pt=0;if(F_){const ok=g=>Math.abs(g-S.y)<.9,g0=ok(F_[0])?F_[0]:S.y,g1=ok(F_[1])?F_[1]:S.y;pt=Math.atan2(g0-g1,AT.rear-AT.front);py=Math.max(S.y-.12,(g0*AT.rear-g1*AT.front)/(AT.rear-AT.front))}else pt=clamp(Math.atan2(S.vy,Math.max(12,a))*.6,-.5,.35);
 if(Math.abs(hy-py)>1.2)hy=py;hy=S.air?S.y:lerp(hy,py,e(24));seat=lerp(seat,0,e(9));wheel=lerp(wheel,S.on&&!S.air?clamp(acc*.0045,-.05,.13):0,e(6));pitch=lerp(pitch,pt,e(S.air?4:16));
 const turn=S.on?turnV:0;if(S.on){const still=clamp(1-a/2.5,0,1);lean=lerp(lean,clamp(turn*v/9.8*.29,-.74,.74)*(S.air?.4:1)-.07*still,e(8));steer=lerp(steer,clamp(turn*.5,-.5,.5)/(1+a/7)-slip*.7,e(9))}else if(S.v){lean=lerp(lean,0,e(6));steer=lerp(steer,0,e(6))}
 M.g.position.set(S.x,hy+Math.max(0,wheel)*.62,S.z);M.g.rotation.set(pitch+wheel,-(S.yaw+slip),-lean);M.steer.rotation.y=-steer;spin[0]=(spin[0]-v*dt/AT.rf)%TAU;spin[1]=(spin[1]-v*dt/AT.rr*(I?.dn&&a>7?.4:1))%TAU;M.front.rotation.x=spin[0];M.rear.rotation.x=spin[1];M.g.updateMatrixWorld(true);
 const set=(u,x,r)=>{u.value=lerp(u.value,x,e(r))};set(U.uPow,S.on||S.call?1:.45,4);set(U.uJet,S.on&&I?.travel?1:0,7);set(U.uBrk,S.on&&(I?.reins.brake>.05&&v>.5||I?.dn)||S.call&&acc<0?1:0,16);U.uFast.value=clamp((a-12)/30,0,1);
 /* light on the road ahead, red behind, and its shadow */marks.visible=true;const y=hy+.05;const mark=(i,d,w,l)=>{const x=S.x+fx*d,z=S.z+fz*d,g=S.air?y:asBike(()=>floor(x,z,S.y+.8));q0.setFromAxisAngle(v0.set(0,1,0),-S.yaw);m4.compose(v1.set(x,Math.abs(g-S.y)<2.5?g+.05:y,z),q0,v0.set(w,1,l));marks.setMatrixAt(i,m4)};mark(0,9.5,5.2,16);mark(1,-2.4,2.2,3);mark(2,0,S.air?.01:1.05,S.air?.01:2.5);marks.instanceMatrix.needsUpdate=true;
 if(S.on&&U.uJet.value>.15){/* two flames, thinner and paler towards the end */const j=U.uJet.value,r=.75+.5*Math.random();for(const q of[-.192,.192])for(let i=0;i<15;i++){const u=i/15;v0.set(q,.562,.92+u*.95*r*j).applyMatrix4(M.g.matrixWorld);F.puff(v0.x,v0.y,v0.z,{once:1,n:1,v:0,r:0,size:lerp(.17,.035,u),c:[lerp(.8,.12,u),lerp(1.7,.5,u),lerp(5,3,u)],a:lerp(.42,.30,u)*j,add:1})}}
 if(a>17){const s=M.g.matrixWorld;for(const q of[-.10,.10]){v0.set(q,.80,1.02).applyMatrix4(s);const p=trail[q<0?0:1],n=[v0.x,v0.y,v0.z];if(p&&Math.hypot(p[0]-n[0],p[1]-n[1],p[2]-n[2])<6)F.streak(p,n,{w:.03,c:[2.6,.09,.08],life:.16,a:clamp((a-17)/60,0,.24)});trail[q<0?0:1]=n}}else trail[0]=trail[1]=null}
const trail=[null,null];
// ---- how he sits on it ----
const qa=new T.Quaternion(),qb=new T.Quaternion(),qc=new T.Quaternion(),qp=new T.Quaternion(),X=new V3,Y=new V3,Z=new V3,t0=new V3,e0=new V3,p0=new V3,w0=new V3,m1=new T.Matrix4(),m2=new T.Matrix4(),eu=new T.Euler(),AX=new V3(1,0,0);
/** bends a limb of two parts so that its end is at `to` (world). pole: where elbow or knee point (world direction), sg: +1 an elbow, -1 a knee */
function reach(up,low,len,to,pole,sg,w){const par=up.parent;par.updateWorldMatrix(true,false);t0.copy(to);par.worldToLocal(t0).sub(up.position);par.getWorldQuaternion(qp).invert();p0.copy(pole).applyQuaternion(qp);const a=low.position.length(),b=len;let d=t0.length();const lim=(a+b)*.998;if(d>lim){t0.multiplyScalar(lim/d);d=lim}Y.copy(t0).divideScalar(d||1);p0.addScaledVector(Y,-p0.dot(Y)).normalize();const c=clamp((a*a+d*d-b*b)/(2*a*d),-1,1);
 e0.copy(Y).multiplyScalar(a*c).addScaledVector(p0,a*Math.sqrt(1-c*c));w0.copy(t0).sub(e0).normalize();/* the hinge is the limb's own x axis */const D=Y.copy(e0).normalize();X.crossVectors(D,w0).multiplyScalar(sg);if(X.lengthSq()<1e-6)X.crossVectors(D,p0).multiplyScalar(-sg);X.normalize();Z.crossVectors(X,D);m1.makeBasis(X,D,Z);
 const r=e0.copy(low.position).normalize();X.copy(AX).addScaledVector(r,-r.x).normalize();Z.crossVectors(X,r);m2.makeBasis(X,r,Z);qa.setFromRotationMatrix(m1.multiply(m2.transpose()));w0.applyQuaternion(qb.copy(qa).invert());const th=Math.atan2(-w0.z,-w0.y);
 up.quaternion.slerp(qa,w);low.quaternion.slerp(qb.setFromAxisAngle(AX,th),w);up.updateWorldMatrix(false,true)}
const at=(x,y,z)=>new V3(x,y,z).applyMatrix4(M.g.matrixWorld),dir=(x,y,z)=>new V3(x,y,z).applyQuaternion(M.g.quaternion);let headY=0,headX=0,tuck=0;
/** called by pose() after its own work: he belongs to the bike now. o: {aim: shooting or aiming, tg: [x,y,z] or null} */
export function sit(dt,o){const J=joints(),root=fig.children[0],{body,head,al,ar,ll,lr}=J,w=k*k*(3-2*k),a=Math.abs(S.v),e=r=>ease(r,dt);M.g.updateMatrixWorld(true);
 const gq=M.g.quaternion;v0.set(0,seat*.35,0).applyMatrix4(M.g.matrixWorld);if(w<1)v0.y+=Math.sin(w*Math.PI)*.45;if(from){v1.set(from[0],from[1],from[2]);fig.position.copy(v1).lerp(v0,w)}else fig.position.copy(v0);fig.quaternion.slerp(gq,w);
 root.rotation.set(0,0,0);root.position.set(0,-.055*w,.22*w);
 tuck=lerp(tuck,o.aim?.42:clamp(.52+a/TOP[2]*.75,0,1.06),e(5));qa.setFromEuler(eu.set(-tuck,0,0,'XYZ'));/* he hangs into the curve a little */qb.setFromEuler(eu.set(0,clamp(-turnV*.10,-.2,.2),clamp(-lean*.16,-.2,.2)));qa.multiply(qb);body.quaternion.slerp(qa,w);fig.updateMatrixWorld(true);
 /* the head stays level and looks where he looks */{const y=clamp(ang(pl.yaw-S.yaw-slip),-1.25,1.25);headY=lerp(headY,free>0||o.aim?y:clamp(y+turnV*.28,-.6,.6),e(10));headX=lerp(headX,clamp(pl.pitch*.6+.04,-.5,.5),e(8));qb.setFromEuler(eu.set(headX,-(S.yaw+slip)-headY,-lean*.45,'YXZ'));body.getWorldQuaternion(qp).invert();qp.multiply(qb);head.quaternion.slerp(qp,w)}
 const hand=J.hand||.31;for(const s of[-1,1]){const arm=s<0?al:ar,g=s===gun.s&&o.aim,G=AT.grip;if(arm.gun)arm.gun.visible=false;if(g){/* at the target, the arm nearly straight */arm.getWorldPosition(v1);const t=o.tg,p=pl.pitch,c=Math.cos(p),d=t?new V3(t[0]-v1.x,t[1]-v1.y,t[2]-v1.z).normalize():new V3(Math.sin(pl.yaw)*c,Math.sin(p),-Math.cos(pl.yaw)*c);d.multiplyScalar(.60).add(v1);aimAt[s<0?0:1].lerp(d.sub(fig.position),aimK>.02?e(20):1);aimK=1;reach(arm,arm.fore,hand,d.copy(aimAt[s<0?0:1]).add(fig.position),dir(s*.5,-1,.2),1,w);if(arm.gun)arm.gun.visible=true}
  else reach(arm,arm.fore,hand,at(s*G[0],G[1],G[2]),dir(s*.75,-.55,.55),1,w)}if(!o.aim)aimK=0;
 // feet: on the pegs, one down when it stands, one out in a slide, or in somebody's ribs
 if(kick){kick.t+=dt;const [fx,fz]=fwd(),rx=-fz*kick.s,rz=fx*kick.s;if(!kick.done&&kick.t>.12){kick.done=true;let n=0;for(const f of[...foes]){if(f.dead||f.quiet)continue;const X_=f.p.x-pl.x,Z_=f.p.z-pl.z;if(f.dist(pl.x+rx*.9,pl.y+.9,pl.z+rz*.9)>1.35||X_*rx+Z_*rz<-.2)continue;f.hit(2.6+Math.abs(S.v)*.05,'punch',{dir:[rx,0,rz],f:13+Math.abs(S.v)*.2,up:.8,fin:1});F.sparks(f.p.x,pl.y+1,f.p.z,.5);n++}n+=B.blast(pl.x+rx*.6,pl.y+.8,pl.z+rz*.6,1.5,9,{dir:[rx,0,rz],up:.4,max:300});if(n){Sfx.cue('hit1',.4);hooks.rumble(.6,.5,120);st.shake=Math.max(st.shake,.15)}}if(kick.t>.42)kick=null}
 for(const s of[-1,1]){const leg=s<0?ll:lr,g=AT.peg,i=s<0?0:1;let to=[s*g[0],g[1]+.105,g[2]],pt=-.30,pole=[s*.38,.55,-1];const down=!S.air&&a<2.2&&s<0?1-a/2.2:0,out=slip*s>.12?clamp(Math.abs(slip)*2,0,1):0;if(down)to=[lerp(to[0],-.43,down),lerp(to[1],.11,down),lerp(to[2],.10,down)],pt*=1-down;if(out)to=[lerp(to[0],s*.62,out),lerp(to[1],.26,out),lerp(to[2],-.42,out)],pt=lerp(pt,.25,out);if(kick&&kick.s===s){const u=kick.t/.42,q=u<.3?u/.3:Math.max(0,1-(u-.3)/.7);to=[lerp(to[0],s*1.0,q),lerp(to[1],.88,q),lerp(to[2],-.05,q)];pt=lerp(pt,.2,q)}
  feet[i].lerp(v1.set(...to),dt?e(kick?.s===s?34:13):1);reach(leg,leg.shin,ankle(leg),at(feet[i].x,feet[i].y,feet[i].z),dir(...pole),-1,w);const f=leg.shin.foot;if(f){leg.shin.getWorldQuaternion(qp).invert();qb.setFromEuler(eu.set(pt,-s*.10,0,'YXZ'));qp.multiply(qc.copy(gq).multiply(qb));f.quaternion.slerp(qp,w)}}
 if(J.grip)J.grip.value=lerp(J.grip.value,1,w);
 /* the coat lies over the seat and the tail, not through them */tail.length=0;tail.push({a:at(0,.62,.10),b:at(0,.72,.62),r:.215},{a:at(0,.72,.62),b:at(0,.80,1.05),r:.15},{a:at(0,.36,.76),b:at(0,.38,.76),r:.36});fig.updateMatrixWorld(true)}
const feet=[new V3(-AT.peg[0],AT.peg[1]+.105,AT.peg[2]),new V3(AT.peg[0],AT.peg[1]+.105,AT.peg[2])],aimAt=[new V3,new V3];let aimK=0;
const ankle=l=>l.shin.foot?l.shin.foot.position.length():.42;
/** for the sounds: how hard it works, 0 to 1, and how fast */
export const hum=()=>!S.out||Sp.S.mode?null:{on:S.on,v:Math.abs(S.v),jet:U.uJet.value,slide:Math.abs(slip)>.15&&!S.air,go:S.on||!!S.call||Math.abs(S.v)>.5,x:S.x,y:S.y,z:S.z};
