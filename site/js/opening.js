// Atlas's opening, from the robbery to the warehouse door. It starts with the robbers: in the bank, out to the car, away with the police
// behind them, laughing. Then a shadow comes over the car. From there on the player is Atlas: he catches up, stops the car with his eyes,
// lifts it and carries it to the police. The crowd is not much impressed, he flies off, and from above he sees the old warehouse.
// The mission ends in front of its door; what he finds inside is another chapter.
// Numbers and spoken lines are in opening-data.js, the warehouse itself in oldware.js. The robbers are never played, only watched.
import * as T from 'three';
import {Builder,C,clamp,lerp} from './util.js';
import {outdoor} from './shaders.js';
import * as P from './plan.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as Pr from './props.js';
import * as Pe from './people.js';
import * as Mi from './missions.js';
import * as Mv from './foemoves.js';
import * as Th from './thugs.js';
import * as Pol from './police.js';
import * as Sfx from './sound.js';
import {pad} from './pad.js';
import {act as arms,gaze} from './figure.js';
import {story,save} from './bridge.js';
import {TUNE as N,SAY,GOAL,HOW} from './opening-data.js';
const {pl}=K,{M,group}=Mi,V=T.Vector3,R=(a,b)=>a+Math.random()*(b-a),sm=u=>{u=clamp(u,0,1);return u*u*(3-2*u)},base=(x,z)=>K.terrain(x,z),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),tick=()=>Mi.tick,D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
/** what is going on, for the tests: which part, and how long each took */
export const S={part:'',D:null,parts:{},skips:0};
const enter=n=>{S.part=n;S.parts[n]=M.time};
const say=k=>{M.talk={who:SAY[k][0],text:SAY[k][1],t:Math.max(2.4,SAY[k][1].length*.06)}};
const touch=()=>document.body.classList.contains('touch');const how=k=>HOW[k][touch()?2:pad.on&&pad.active?1:0];

// ---- the way the car takes ----
/** a line through the points with round corners. at(s) gives place and heading s metres along it */
function track(pts,closed=false,r=11){const L=[],n=pts.length,put=(x,z)=>{const q=L[L.length-1];if(!q||Math.hypot(q.x-x,q.z-z)>.05)L.push({x,z,s:q?q.s+Math.hypot(q.x-x,q.z-z):0})};
 for(let i=0;i<n;i++){const p=pts[i],a=pts[(i+n-1)%n],b=pts[(i+1)%n];if(!closed&&(i===0||i===n-1)){put(...p);continue}const la=Math.hypot(p[0]-a[0],p[1]-a[1]),lb=Math.hypot(p[0]-b[0],p[1]-b[1]),k=Math.min(r,la*.45,lb*.45),A=[p[0]+(a[0]-p[0])*k/la,p[1]+(a[1]-p[1])*k/la],E=[p[0]+(b[0]-p[0])*k/lb,p[1]+(b[1]-p[1])*k/lb];for(let u=0;u<=1.001;u+=.1){const w=1-u;put(A[0]*w*w+2*p[0]*u*w+E[0]*u*u,A[1]*w*w+2*p[1]*u*w+E[1]*u*u)}}
 if(closed)put(L[0].x,L[0].z);const len=L[L.length-1].s,spot=s=>{s=closed?((s%len)+len)%len:clamp(s,0,len);let i=0,j=L.length-1;while(j-i>1){const m=i+j>>1;L[m].s<=s?i=m:j=m}const a=L[i],b=L[j],u=(s-a.s)/(b.s-a.s||1);return[lerp(a.x,b.x,u),lerp(a.z,b.z,u)]};
 return{len,at(s,lat=0){const a=spot(s-1.2),b=spot(s+1.2),[x,z]=spot(s),h=Math.atan2(b[0]-a[0],b[1]-a[1]);return{x:x+Math.cos(h)*lat,z:z-Math.sin(h)*lat,h}},/** how sharp the bend is in the next metres */bend(s,d=13){const a=this.at(s),b=this.at(s+d);return Math.min(1,Math.abs(wrap(b.h-a.h))/1.3)}}}
/** a car stands on the road where the track says, nose up or down with the slope */
function stand(m,q,roll=0){const s=Math.sin(q.h)*1.5,c=Math.cos(q.h)*1.5;q.y=base(q.x,q.z);q.p=Math.atan2(base(q.x+s,q.z+c)-base(q.x-s,q.z-c),3);m.position.set(q.x,q.y+.02,q.z);m.rotation.set(-q.p,q.h+(q.turn||0),roll,'YXZ');return q}
const smoke=(q,k=1)=>{for(const s of[-1,1])F.puff(q.x-Math.sin(q.h)*1.6+Math.cos(q.h)*s*.8,q.y+.15,q.z-Math.cos(q.h)*1.6-Math.sin(q.h)*s*.8,{n:1,v:.7,dir:[0,.6,0],life:1.1,size:.7*k,grow:1.7,c:[.55,.55,.56],a:.30,drag:1.5})};

// ---- people with a part ----
Object.assign(Mv.GUARD,{sack:[.95,-.10,.85,1.05,.12,.75,.16,-.22,-.12,-.22,.36,0,0,.05,0],flee:[.15,-.14,1.5,.2,.14,1.45,.2,-.3,-.2,-.35,.16,0,0,.12,0],yield:[2.55,-.42,.75,2.55,.42,.75,.08,-.12,-.06,-.12,.02,0,0,0,0]});for(const k of['sack','flee','yield'])Mv.DOES[k]=['look'];
function man(D,name,x,y,z,yaw,pose='cop',gun){if(!Th.ready())return null;const m=Th.person(name);group.add(m);const f={m,p:new V(x,y,z),v:new V(),yaw,pose,human:true,hitT:0,t:9,near:true,look:null};if(gun){Th.hold(m,gun);f.two=gun!=='pistol'}D.men.push(f);return f}
const dismiss=(D,f)=>{const i=D.men.indexOf(f);if(i>=0)D.men.splice(i,1);f.m.removeFromParent();f.m.dispose()};
/** he runs to x,z and stays there; true once he has arrived */
function run(f,x,z,v,dt,y){const dx=x-f.p.x,dz=z-f.p.z,d=Math.hypot(dx,dz);if(d<.12)return true;const k=Math.min(1,v*dt/d);f.p.x+=dx*k;f.p.z+=dz*k;f.yaw+=wrap(Math.atan2(dx,-dz)-f.yaw)*Math.min(1,dt*9);const g=y??base(f.p.x,f.p.z);f.p.y+=(g-f.p.y)*Math.min(1,dt*14);return k===1}
const live=(f,dt,mode='walk')=>{const q=f.look||{x:f.p.x+Math.sin(f.yaw)*6,y:f.p.y,z:f.p.z-Math.cos(f.yaw)*6},dx=q.x-f.p.x,dz=q.z-f.p.z;f.aimY=q.y;Mv.pose(f,dt,mode,true,dx,q.y+1.5-f.p.y-1.6,dz,Math.hypot(dx,dz)||1)};

// ---- the inside of the car, with everybody in it ----
let cabin=null;function inside(){if(cabin)return cabin;const b=new Builder(),k=C('#131416'),g=C('#24262a'),s=C('#2b2320'),t=C('#3a302a'),w=C('#08090a'),m=C('#7c8085');
 b.box(-.95,.30,-2.3,.95,.36,1.1,k,4,0,'');/* dashboard, wheel, hood */b.box(-.92,.55,.72,.92,.93,1.2,k,4,0,'');b.box(-.92,.93,.80,.92,.99,1.2,g,4,0,'');b.box(-.20,.60,.68,.16,.88,.73,g,5,0,'');b.box(-.17,.66,.665,.13,.84,.685,C('#4a90b0'),14,.6,'');b.box(-.94,.88,1.2,.94,.96,2.32,C('#050506'),11,0,'');
 for(let i=0;i<14;i++){const a=i*Math.PI/7,e=a+Math.PI/7,p=q=>[.38+Math.cos(q)*.185,.96+Math.sin(q)*.17,.60-Math.sin(q)*.07];b.beam(p(a),p(e),.032,w,5)}b.beam([.38,.96,.6],[.38,.86,.76],.06,w,5);b.beam([.21,.96,.6],[.55,.96,.6],.03,w,5);
 for(const x of[-.40,.40]){b.box(x-.27,.36,-.34,x+.27,.64,.22,s,4,0,'');b.box(x-.26,.62,-.50,x+.26,1.24,-.33,s,4,0,'');b.box(x-.20,.68,-.335,x+.20,1.18,-.315,t,4,0,'');b.box(x-.13,1.27,-.47,x+.13,1.46,-.36,s,4,0,'')}
 b.box(-.86,.36,-1.42,.86,.66,-.86,s,4,0,'');b.box(-.86,.64,-1.62,.86,1.22,-1.44,s,4,0,'');
 for(const x of[-1,1]){b.box(x*.90,.36,-2.3,x*.97,1.04,1.12,g,4,0,'');b.box(x*.86,.74,-1.2,x*.91,.80,.55,t,4,0,'');b.beam([x*.93,1.0,1.10],[x*.74,1.70,.32],.085,k,5);for(const z of[-.46,-1.55])b.beam([x*.93,1.02,z],[x*.74,1.72,z],.10,k,5);b.beam([x*.93,1.02,-2.28],[x*.76,1.70,-2.12],.12,k,5);b.beam([x*.74,1.71,.32],[x*.76,1.71,-2.12],.09,k,5)}
 b.box(-.76,1.715,-2.14,.76,1.76,.34,C('#6a6660'),4,0,'');b.box(-.92,.36,-2.36,.92,1.06,-2.28,g,4,0,'');b.beam([-.76,1.71,-2.13],[.76,1.71,-2.13],.09,k,5);b.box(-.13,1.56,.36,.13,1.64,.39,k,5,0,'');b.box(-.115,1.57,.355,.115,1.63,.362,m,11,0,'');
 const q=new T.Mesh(b.geo(),outdoor);q.castShadow=q.receiveShadow=true;const o=new T.Group();o.add(q);return cabin=o}
/* where they sit: x, z, and how they hold themselves */const SEATS=[[.40,-.02,'drive'],[-.40,-.02,'slap'],[-.46,-1.10,'back'],[.44,-1.10,'back2']];
/** them, sitting; mood: laugh, quiet, up (they look at the roof) */
function sit(D,dt,mood){D.sat=(D.sat||0)+dt;const t=D.sat,la=D.mood=lerp(D.mood??0,mood==='laugh'?1:0,1-Math.exp(-dt*6)),up=D.look=lerp(D.look??0,mood==='up'?1:0,1-Math.exp(-dt*7));
 D.crew.forEach((m,i)=>{const [x,z,k]=SEATS[i],J=m.userData.J,ph=i*1.9,ha=Math.sin(t*(10.5+i*.8)+ph),sw=Math.sin(t*1.7+ph),w=(o,a,b,c,q=14)=>Mv.spring(o,a,b,c,dt,q,.8);m.position.set(x,-.235+la*.012*ha,z);m.rotation.set(0,Math.PI,0);
  w(J.ll,1.42,0,-.10);w(J.ll.shin,-1.15,0,0);w(J.lr,1.42,0,.10);w(J.lr.shin,-1.15,0,0);const turn=k==='drive'?-.10:k==='slap'?.30*la:i===2?-.25*la:.25*la;
  w(J.body,-.06-la*(.10+.07*ha)+up*.05,turn*.5+sw*.05,sw*.04);w(J.head,la*(.20+.13*ha)+up*.62,turn*1.5+(1-la)*sw*.18*(1-up),la*sw*.10,16);
  if(k==='drive'){w(J.al,1.02+la*.04*ha,.05,-.10);w(J.al.fore,.62,0,0);if(la>.5&&Math.sin(t*1.9)>.1){/* he hits the wheel */w(J.ar,1.15+.24*Math.sin(t*15),-.1,.06,24);w(J.ar.fore,.7,0,0)}else{w(J.ar,1.02,-.05,.10);w(J.ar.fore,.62,0,0)}}
  else if(k==='slap'){w(J.al,.55+la*.25*ha,0,-.12,18);w(J.al.fore,1.2,0,0);w(J.ar,lerp(.6,1.75+.2*ha,la),0,.35*la);w(J.ar.fore,lerp(.9,1.1,la),0,0)}
  else{const s=i===2?1:-1;w(J.al,lerp(.5,i===2?2.2+.25*ha:.65,la),0,-.2);w(J.al.fore,.9+.3*la*ha,0,0);w(J.ar,lerp(.5,i===3?2.3-.25*ha:.7,la),0,.2);w(J.ar.fore,.9-.3*la*ha,0,0)}})}
/** everybody into the cabin, which then goes where the car goes */
function board(D){const o=inside();if(!D.crew){D.crew=['beanie','ski','hood','cap'].map(k=>{const m=Th.person(k);o.add(m);return m});}group.add(o);o.visible=false;D.cab=o}
/** seen from the inside: the shell of the car goes away and the cabin takes its place. a: the camera, from where the windscreen is */
function within(D,on){D.cab.visible=on;D.car.visible=!on}
const O=new V(),L_=new V();const from=(D,p,l)=>{D.cab.updateMatrixWorld(true);O.set(...p).applyMatrix4(D.cab.matrixWorld);L_.set(...l).applyMatrix4(D.cab.matrixWorld);M.cine={p:[O.x,O.y,O.z],l:[L_.x,L_.y,L_.z]}};
const follow=(D,q)=>{D.cab.position.copy(D.car.position);D.cab.rotation.copy(D.car.rotation)};

// ---- the shadow of a man with a cape ----
let shadeM=null;function shade(){if(shadeM)return shadeM;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#fff';g.filter='blur(3px)';g.beginPath();g.ellipse(128,62,11,14,0,0,7);g.fill();/* body, one arm ahead, legs, and the cape spread out behind */g.beginPath();g.moveTo(104,84);g.quadraticCurveTo(128,72,152,84);g.lineTo(144,140);g.lineTo(136,226);g.lineTo(129,228);g.lineTo(127,160);g.lineTo(119,228);g.lineTo(112,225);g.lineTo(111,140);g.closePath();g.fill();g.beginPath();g.moveTo(146,88);g.lineTo(150,14);g.lineTo(158,14);g.lineTo(156,92);g.closePath();g.fill();g.beginPath();g.moveTo(104,86);g.lineTo(92,126);g.lineTo(99,130);g.lineTo(112,98);g.fill();g.beginPath();g.moveTo(106,84);g.lineTo(150,84);g.quadraticCurveTo(170,150,176,204);g.quadraticCurveTo(152,190,140,206);g.quadraticCurveTo(126,192,114,206);g.quadraticCurveTo(98,192,80,204);g.quadraticCurveTo(88,150,106,84);g.fill();
 const map=new T.CanvasTexture(c),mk=()=>{const m=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({alphaMap:map,color:0,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}));m.renderOrder=4;return m};return shadeM=[mk(),mk()]}

// ---- scenes that are only watched ----
let hint=null;function skipHint(on){if(!hint){hint=document.createElement('div');hint.id='skip';hint.style.cssText='position:fixed;right:24px;bottom:22px;z-index:4;font:600 16px Barlow,sans-serif;color:#fff;opacity:.75;text-shadow:0 1px 5px #000;pointer-events:none';document.body.append(hint)}hint.hidden=!on;if(on)hint.textContent=touch()?'Tap again to skip':pad.on&&pad.active?'Press X again to skip':'Press Space again to skip'}
let wants=0;const ask=e=>{if(e.type==='keydown'&&(e.code!=='Space'&&e.code!=='Enter'||e.repeat))return;if(e.type==='pointerdown'&&e.pointerType!=='touch')return;if(M.cine)wants++};
/** plays a scene to its end, or until the player presses twice to skip it; either way it tidies up after itself */
function* watch(g){let t=0,was=pad.b[0],first=0;wants=0;H.st.still=true;try{while(true){const r=g.next();if(r.done)break;const b=pad.b[0];if(b&&!was)wants++;was=b;const dt=tick();t+=dt;words(dt);if(wants>first){if(!first){first=wants;t=0;skipHint(true)}else{S.skips++;break}}if(first&&t>2.6){first=0;wants=0;skipHint(false)}yield}}finally{g.return?.();skipHint(false);M.cine=null;M.talk=null;M.dim=null;M.slow=1;H.st.still=false;H.st.fov=0}}
const words=dt=>{if(M.talk&&(M.talk.t-=dt)<0)M.talk=null};
/** one shot: f(seconds, 0 to 1, dt) every frame */
function* shot(T_,f){let t=0;while(t<T_){const dt=tick();t+=dt;f(t,Math.min(1,t/T_),dt);yield}}
/** Atlas out of the picture, close enough for the street and its rooms to be there */
function away(x,y,z){pl.gone=true;pl.fly=true;pl.ground=false;pl.x=x;pl.y=y;pl.z=z;pl.vx=pl.vy=pl.vz=0;pl.speed=0}
/** Atlas in the air, at a place and with a speed, looking along yaw */
function aloft(x,y,z,vx,vy,vz,yaw){if(yaw!=null){/* drive() turns him to where the view looks, so the view has to look there too; after a cut he does not turn, he is turned */if(pl.gone||Math.hypot(x-pl.x,z-pl.z)>12)K.fig.rotation.y=-yaw;pl.yaw=yaw}pl.gone=false;pl.fly=true;pl.ground=false;pl.x=x;pl.y=y;pl.z=z;pl.vx=vx;pl.vy=vy;pl.vz=vz;pl.speed=Math.hypot(vx,vy,vz);if(yaw!=null)pl.face=yaw}
/** Atlas on his feet */
function grounded(x,z,yaw){pl.gone=false;pl.fly=false;pl.ground=true;pl.x=x;pl.z=z;pl.y=base(x,z);pl.vx=pl.vy=pl.vz=0;pl.speed=0;if(yaw!=null)pl.face=yaw}

/** in a scene he is put where he has to be; this speed only gives him the body of somebody who flies fast: stretched out, head first */const FAST=32;
const COL=[.012,.012,.015],COP=(k,u)=>Pr.oneCar(3+k,[1,1,u]);const DOCKS=[-330,440,235];
/** the robbers: bank, car, police, and then the shadow */
function* robbery(D){const b=D.bank,y=b.y,at=(u,w)=>[b.x0+.3+w,b.z0+D.rx+u],[dx,dz]=b.door,cast=[];const crowd=(u,w,yaw,pose)=>{const [x,z]=at(u,w),p=Pe.cast(x,z,yaw,pose);if(p){p.act.y=p.y=y;cast.push(p)}return p};
 const A=D.road,car=D.car,cops=[COP(0,.1),COP(1,.45),COP(0,.8)];for(const c of cops){c.visible=false;group.add(c)}const put=(s,lat=0,roll=0)=>{const q=stand(car,A.at(s,lat),roll);follow(D,q);return q},wrecks=[];
 try{Pr.closeOff(-61,290,190);away(-61,y+15,196);car.visible=true;within(D,false);put(0);car.visible=true;
  /* an ordinary morning in front of a bank */enter('bank');const inner=[];let bell=0;const ring=dt=>{if((bell-=dt)<0){bell=.42;Sfx.at('ui',dx,y+4,dz,.34,120,2.1,.05)}};
  const ski=man(D,'ski',...[...at(15.4,9)].flatMap((v,i)=>i?[y,v]:[v]),0,'gun','shotgun'),sack=man(D,'hood',at(10,17.4)[0],y,at(10,17.4)[1],Math.PI/2,'sack'),third=man(D,'cap',at(12.6,3.4)[0],y,at(12.6,3.4)[1],-Math.PI/2,'gun','pistol');const men=[ski,sack,third];
  for(const [u,w,yaw,p] of[[17.7,11.2,-.6,20],[14.3,11.7,.2,20],[18.6,8.0,-1.2,20],[9.4,8.2,1.4,20],[8.0,11.2,1.0,20],[20.4,10.4,-.9,20],[11.9,20.7,-1.57,3],[15.4,20.6,-1.57,3]])crowd(u,w,yaw,p);
  yield* shot(3.1,(t,u,dt)=>{for(const f of men)live(f,dt);if(t>1.9)ring(dt);M.cine={p:[lerp(-71,-65.5,sm(u)),y+lerp(3.4,2.0,sm(u)),lerp(199,190,sm(u))],l:[dx,y+2.2,dz-1]}});
  /* inside */say('down');const spots=[at(14.3,11.7),at(17.9,11.2)];yield* shot(4.3,(t,u,dt)=>{ring(dt);const q=spots[t>2.1?1:0];ski.look={x:q[0],y:y-.9,z:q[1]};ski.yaw+=wrap(Math.atan2(q[0]-ski.p.x,-(q[1]-ski.p.z))-ski.yaw)*Math.min(1,dt*5);for(const f of men)live(f,dt);const c=at(lerp(16.9,16.2,u),lerp(14.4,13.7,u)),l=at(15.0,8.6);M.cine={p:[c[0],y+lerp(1.25,1.12,u),c[1]],l:[l[0],y+1.22,l[1]]}});
  say('bag');yield* shot(2.9,(t,u,dt)=>{ring(dt);sack.look={x:at(10,21)[0],y:y-1,z:at(10,21)[1]};for(const f of men)live(f,dt);sack.m.userData.J.ar.rotation.x+=Math.sin(t*13)*.22;sack.m.userData.J.al.rotation.x-=Math.sin(t*13)*.10;if(Math.random()<dt*10)F.puff(...[at(10.3,18.2)[0],y+1.25,at(10.3,18.2)[1]],{n:1,v:.9,dir:[0,.7,0],life:1.1,size:.07,c:[.16,.30,.16],a:1,g:3,drag:1.5,shape:1,floor:y+.02});const c=at(lerp(8.5,8.8,u),lerp(20.1,19.9,u)),l=at(10.3,17.2);M.cine={p:[c[0],y+1.62,c[1]],l:[l[0],y+1.28,l[1]]}});
  /* out to the car */enter('run');say('getin');ski.pose=sack.pose=third.pose='flee';men.forEach((f,i)=>{f.look=null;f.p.set(dx+3.4+i*1.5,y,dz+(i%2?-.35:.35));f.yaw=-Math.PI/2;f.near=true});for(const f of men)f.m.userData.off?.(),f.m.userData.off=null;sack.m.userData.J.al.fore.add(D.bag);D.bag.visible=true;const q0=stand(car,A.at(0)),side=[[q0.x+1.55,q0.z-.9],[q0.x+1.55,q0.z-.6],[q0.x+1.5,q0.z-1.1]];let open=true;
  yield* shot(3.7,(t,u,dt)=>{ring(dt);men.forEach((f,i)=>{if(!f.m.visible)return;f.via??=0;if(f.via===0){if(run(f,dx-1.3,dz+(i%2?-.25:.25),6.2,dt,f.p.x>dx-.6?y:undefined))f.via=1}else if(run(f,...side[i],6.2,dt)){f.m.visible=false;Sfx.at('door',q0.x,q0.y+1,q0.z,.4,60,1.1);car.rotation.z=.03}live(f,dt)});car.rotation.z*=Math.exp(-dt*6);if(Math.random()<dt*8)smoke(stand(car,A.at(0),car.rotation.z),.35);M.cine={p:[lerp(-60.4,-61.3,u),q0.y+lerp(.95,1.3,u),lerp(180,181.6,u)],l:[lerp(-49,-54,sm(u*1.2)),q0.y+1.25,186.4]}});
  for(const f of men)f.m.visible=false;Pe.scare(dx,dz,40,0);for(const p of cast){p.act=null;p.on=false}cast.length=0;
  /* tyres smoke, and there are the police */enter('getaway');let s=0,v=0;Sfx.at('siren',-61,4,120,.5,260);yield* shot(3.6,(t,u,dt)=>{v=Math.min(23,v+dt*11);s+=v*dt;const q=put(s,0,Math.sin(t*9)*.012);if(t<1.4){smoke(q,1.2);if(Math.random()<dt*6)Sfx.at('rubber',q.x,q.y,q.z,.35,90,.7)}cops.forEach((c,i)=>{const z=138+i*-13+t*21.5;c.visible=true;stand(c,{x:-61+[1.6,-2,.6][i],z,h:0},0)});const l=t<2.3?0:sm((t-2.3)/1.1);M.cine={p:[-65.4,q.y+.85,213],l:[lerp(q.x,-61,l),q.y+1.0,lerp(q.z,196,l)]}});
  /* in the car: the best day of their lives */enter('laugh');within(D,true);let f0=0;yield* shot(6.6,(t,u,dt)=>{s=Math.min(s,A.len);const S0=26+t*20;put(S0,0,Math.sin(t*3.1)*.014);within(D,true);cops.forEach((c,i)=>{stand(c,A.at(S0-15-i*9+Math.sin(t*1.3+i)*1.5,[1.4,-1.8,.4][i]))});if(t>.25&&!f0){f0=1;say('laugh1')}if(t>3.4&&f0<2){f0=2;say('laugh2')}sit(D,dt,'laugh');from(D,[lerp(-.16,.12,u),1.40+Math.sin(t*17)*.004,1.42],[.0,1.16,-1.2])});within(D,false);
  /* they push one of them off the road, and the next one cannot stop */enter('crash');let S1=70,hit=false,hit2=false,lat=0,c3=S1-27,v3=20;const gone=c=>{c.visible=false},wreck=(c,k,u,q,vel,spin)=>{gone(c);const w=B.spare(c.geometry,c.material,k?1900:1300,'police car','patrol',q.x,q.y+.05,q.z,q.h+(q.turn||0));w.meshes[0].setColorAt(0,new T.Color(1,1,u));w.v.set(...vel);w.w.set(...spin);wrecks.push(w);D.made.push(w);return w};
  yield* shot(5.4,(t,u,dt)=>{S1+=20*dt;lat=t<1.0?0:t<1.32?lerp(0,1.5,(t-1)/.32):lerp(1.5,0,sm((t-1.32)/.8));const q=put(S1,lat,-lat*.02);if(!hit){const e=sm(t/.95),a=stand(cops[0],A.at(S1-lerp(9,.6,e),lerp(1.4,3.5,e)));if(t>1.28){hit=true;wreck(cops[0],0,.1,a,[6.0,1.2,13.0],[1.1,3.4,-1.6]);F.sparks(q.x+1.1,q.y+.8,q.z,2.4);F.chips(q.x+1.1,q.y+.8,q.z,1.5,[.3,.36,.4],q.y);Sfx.at('metal',q.x,q.y,q.z,.8,200,.6);Sfx.at('hit2',q.x,q.y,q.z,.7,200,.6);H.st.shake=.5}}
   const w=wrecks[0];if(!hit2){const a=stand(cops[1],A.at(S1-lerp(19,16,u)-(hit?(t-1.28)*2.4:0),-1.6));if(hit&&t>1.95){hit2=true;const g=wreck(cops[1],1,.45,a,[7.4,.5,12.4],[.3,-2.8,.6]);F.sparks(a.x,a.y+.6,a.z+2,1.6);Sfx.at('rubber',a.x,a.y,a.z,.6,160,.6)}}
   /* the third one stands on its brakes */v3=t<2.0?20:Math.max(0,v3-dt*13);c3+=v3*dt;const a=A.at(c3,-.4);a.turn=t<2?0:-.75*sm((t-2)/1.1);const h=stand(cops[2],a);if(t>2&&v3>1)smoke(h,1.1);
   M.cine={p:[-54.4,q.y+lerp(1.7,2.9,u),lerp(294,302,sm(u))],l:t<1.6?[q.x+1.2,q.y+.8,q.z-2]:(w?[lerp(q.x,w.p.x,sm((t-1.6)/.5)),w.p.y+.3,lerp(q.z,w.p.z-3,sm((t-1.6)/.5))]:[q.x,q.y+1,q.z])};if(t>3.1&&!D.said){D.said=1;say('crash')}});D.said=0;for(const c of cops)c.visible=false;
  enter('free');Pr.closeOff(...DOCKS);let on=0;yield* shot(3.4,(t,u,dt)=>{const s=N.west+t*20;put(s,0,Math.sin(t*2.7)*.014);away(D.car.position.x,D.car.position.y+16,D.car.position.z);within(D,true);if(!on&&t>.2){on=1;say('free')}sit(D,dt,'laugh');from(D,[lerp(-.52,-.40,u),1.42+Math.sin(t*16)*.004,1.24],[.22,1.20,-.75])});within(D,false);
  /* another part of town by now. Something comes up the road behind them, faster than they are */enter('shadow');const [s1,s2]=shade();group.add(s1,s2);let x0=N.eighth;yield* shot(4.4,(t,u,dt)=>{x0+=20*dt;const q=put(x0),k=lerp(-26,1.6,sm(u*1.12)),g=A.at(x0+k),gy=base(g.x,g.z);away(q.x,q.y+16,q.z);s1.position.set(g.x,gy+.05,g.z);s1.rotation.y=g.h+Math.PI;s1.scale.setScalar(6.4);s2.visible=k>-5.4&&k<5;if(s2.visible){s2.position.set(g.x,q.y+1.84,g.z);s2.rotation.y=g.h+Math.PI;s2.scale.set(6.4,1,6.4)}const c=Math.cos(q.h),n=Math.sin(q.h),l=-5.2+u*1.2,e=-9.5+u*1.5;M.cine={p:[q.x+c*l+n*e,q.y+9.2-u*1.2,q.z-n*l+c*e],l:[q.x+n*1.5,q.y+.6,q.z+c*1.5]}});s1.removeFromParent();s2.removeFromParent();
  on=0;yield* shot(2.7,(t,u,dt)=>{x0+=20*dt;const q=put(x0);away(q.x,q.y+16,q.z);within(D,true);M.dim=lerp(1,.52,sm(t/.55));if(!on&&t>.5){on=1;say('shadow');M.talk.t=2}sit(D,dt,t>.35?'up':'quiet');from(D,[lerp(-.10,-.04,u),1.24,1.34],[0,1.34,-1.2])});within(D,false);M.dim=null;
  /* and there he is */enter('atlas');on=0;x0=N.docks;yield* shot(4.8,(t,u,dt)=>{x0+=20*dt;const q=put(x0),e=sm(u*1.15),a=A.at(x0+lerp(-13,1.2,e));H.st.fov=-12;aloft(a.x,q.y+lerp(7.5,3.3,e),a.z,Math.sin(q.h)*FAST,0,Math.cos(q.h)*FAST,Math.PI-q.h);if(!on&&t>1.2){on=1;say('atlas')}M.cine={p:[q.x+lerp(3.0,2.2,u),q.y+lerp(.8,2.1,u),q.z+lerp(8.6,6.6,u)],l:[q.x,q.y+lerp(1.4,4.0,sm(t/1.5)),q.z-1]}});
 }finally{within(D,false);for(const p of cast)if(p.act){p.act=null;p.on=false}for(const f of[...D.men])dismiss(D,f);for(const c of cops){c.removeFromParent();c.dispose()}for(const m of shadeM||[])m.removeFromParent();D.bag.removeFromParent();Pr.closeOff(...DOCKS)}}

/** one of them leans out of the window and empties his gun at the man behind them */
function* taunt(D){const f=man(D,'ski',0,0,0,0,'gun','pistol');if(!f)return;D.car.add(f.m);const J=f.m.userData.J,q=D.q;let next=.5,n=0;say('shoot');
 try{yield* shot(4.6,(t,u,dt)=>{D.roll(dt);const w=(o,a,b,c)=>Mv.spring(o,a,b,c,dt,16,.8);f.m.position.set(-1.06,.28,-.30);f.m.rotation.set(0,.12,.30);w(J.body,-.05,.1,0);w(J.ar,1.55+(n?.1:0),0,.05);w(J.ar.fore,.05,0,0);w(J.al,.6,0,-.3);w(J.al.fore,1.2,0,0);w(J.head,.18,0,0);w(J.ll,1.3,0,0);w(J.lr,1.3,0,0);
   const b=D.lap.at(q.s-11-1.5*Math.sin(t*1.4),1.6);aloft(b.x,q.y+3.6+Math.sin(t*2)*.25,b.z,Math.sin(q.h)*FAST,0,Math.cos(q.h)*FAST,Math.PI-b.h);
   if((next-=dt)<0&&t<3.9){next=R(.2,.42);n++;J.ar.hand.updateWorldMatrix(true,false);O.set(0,-.02,-.35).applyMatrix4(J.ar.hand.matrixWorld);const a=[O.x,O.y,O.z],e=[pl.x+R(-.22,.22),pl.y+R(.9,1.4),pl.z+R(-.1,.1)];F.streak(a,e,{w:.05,c:[6,3.4,1.2],life:.08});F.puff(...a,{n:2,v:.4,life:.08,size:.45,c:[7,3.6,1.1],a:1,add:1});F.sparks(...e,.8);Sfx.at('shot',...a,.4,120,1);Sfx.at('metal',...e,.35,90,2);Mv.kick(J.ar,3)}
   if(t>2.5&&!D.told){D.told=1;say('bounce')}
   const s=Math.sin(q.h),c=Math.cos(q.h);/* first past the gun to him, then close to him */if(t<2.4)M.cine={p:[q.x-c*2.9+s*3.0,q.y+1.85,q.z+s*2.9+c*3.0],l:[pl.x+s*4,pl.y+.4,pl.z+c*4]};else M.cine={p:[pl.x+s*4.6-c*1.3,pl.y+.9,pl.z+c*4.6+s*1.3],l:[pl.x,pl.y+.9,pl.z]}})}finally{dismiss(D,f)}}

/** the police wait for him; the crowd has seen better */
function* thanks(D){const [cx,cz]=N.spot,men=[],folk=[],car=D.car,y=base(cx,cz);D.cops.forEach(c=>c.visible=true);const q=stand(car,{x:cx,z:cz+3,h:.4});car.visible=true;Pe.focus(cx,cz);yield;yield;
 const cast=(x,z,pose)=>{const p=Pe.cast(x,z,Math.atan2(cx+2-x,-(cz-z)),pose);if(p){p.act.at={x:cx+2.6,z:cz};folk.push(p)}return p};
 try{enter('crowd');[[-415.2,343.9,4],[-414.2,344.8,0],[-416.2,344.7,9],[-415.3,345.6,0],[-416.4,346.2,4],[-414.4,346.6,9],[-415.5,347.4,0],[-414.1,348.5,2],[-415.0,350.2,0],[-439.6,343,0],[-440.8,346,4],[-439.4,349.6,9],[-441,352,0]].forEach(a=>cast(...a));const woman=folk.slice(2,7).find(p=>p.wear?.f||p.f)||folk[4];/* she stands in front */if(woman){woman.x=-417.0;woman.z=345.5}
  const team=[Pol.hire(cx-3.4,y,cz+.6,0),Pol.hire(cx+.2,y,cz-2.6,Math.PI),Pol.hire(cx-2.6,y,cz-4.4,2.6)].filter(Boolean),held=['beanie','hood','cap'].map((k,i)=>{const f=man(D,k,cx-2.4-i*1.15,y,cz+3.2-i*.55,-1.9,'cuffed');return f}).filter(Boolean);men.push(...team);for(const f of held)f.near=false;
  const step=dt=>{for(const o of team)Pol.stepBody(o,dt);for(const f of held){f.p.y=base(f.p.x,f.p.z);Mv.pose(f,dt,'walk',true,Math.sin(f.yaw)*5,-1.4,-Math.cos(f.yaw)*5,5)}};
  const ax=cx+2.4,az=cz-.8;grounded(ax,az,-2.0);team[0]&&(team[0].look=held[0]?.p);if(team[1])team[1].look=pl;if(team[2])team[2].look=held[2]?.p;let on=0;
  yield* shot(4.4,(t,u,dt)=>{step(dt);pl.face=lerp(-2.0,-.35,sm(t-.6));if(held.length)for(const f of held){const dx=cx-4.4-f.p.x;f.p.x+=-Math.sin(.4)*dt*.55;f.p.z-=dt*.9}if(!on&&t>.5){on=1;say('officer');if(team[1])Pol.gesture(team[1],'nod')}M.cine={p:[lerp(cx+7.4,cx+6.2,u),y+lerp(2.3,1.9,u),lerp(cz+8.5,cz+7,u)],l:[cx-.6,y+1.15,cz-.6]}});
  /* applause, of a kind */Sfx.at('park',-415,y+1,347,.5,60,1.1);yield* shot(3.1,(t,u,dt)=>{step(dt);M.cine={p:[lerp(-420.6,-419.9,u),y+1.75,lerp(341.2,342.4,u)],l:[-415.2,y+1.25,346.6]}});
  /* and then somebody has to say it */enter('sidekick');if(woman){woman.act.pose=17;say('sidekick');yield* shot(3.3,(t,u,dt)=>{step(dt);if(t>1.7)woman.act.pose=0;const e=Math.atan2(cx-woman.x,-(cz-woman.z)),d=lerp(2.5,2.05,u);M.cine={p:[woman.x+Math.sin(e+.22)*d,y+1.66,woman.z-Math.cos(e+.22)*d],l:[woman.x,woman.y+1.5,woman.z]}})}
  const face=()=>gaze([woman?woman.x:-415,y+1.6,woman?woman.z:347]);on=0;yield* shot(3.0,(t,u,dt)=>{step(dt);/* his head comes round first, the rest of him after it */pl.face+=wrap(1.35-pl.face)*Math.min(1,dt*(t<.5?0:3.2));if(t>.15)face();if(!on&&t>.9){on=1;say('bristle')}const a=1.12;M.cine={p:[pl.x+Math.sin(a)*lerp(2.4,1.55,sm(u)),pl.y+1.70,pl.z-Math.cos(a)*lerp(2.4,1.55,sm(u))],l:[pl.x,pl.y+1.66,pl.z]}});
  say('thanks');yield* shot(4.9,(t,u,dt)=>{step(dt);if(t<3.2)gaze([lerp(-415,-413,u),y+1.55,lerp(341,356,sm(u))]);else gaze([cx,y+1.6,cz-2.6]);if(t>.3)arms.call=t<1.7?.3:0;if(t>3.3&&t<3.4&&team[1])Pol.gesture(team[1],'salute');M.cine={p:[lerp(-420.2,-420.6,u),y+1.75,lerp(351.4,350.8,u)],l:[pl.x+.2,pl.y+1.3,pl.z]}});
  /* gone */enter('rise');arms.call=0;let h=0,v=0;yield* shot(2.3,(t,u,dt)=>{step(dt);if(t>.35){if(!h){F.dust(pl.x,y,pl.z,1.6);F.ring(pl.x,y+.1,pl.z,6,{c:[1,1,1.1],a:.35,life:.5});Sfx.cue('air',.5,.8)}v=Math.min(24,v+dt*22);h+=v*dt;aloft(ax,y+h,az,0,v,0,1.35)}M.cine={p:[ax+3.2,y+.9,az+6.2],l:[ax,y+1.4+h*.9,az]}});
  const w=P.OLD.b,wy=w.y;for(const o of team)o.m.visible=false;let hy=30;on=0;yield* shot(5.2,(t,u,dt)=>{hy=30+30*(1-Math.exp(-t*1.5));aloft(ax-3,y+hy,az,0,45*Math.exp(-t*1.5),t<1.5?0:.4,lerp(2.2,Math.PI,sm((t-.8)/1.4)));if(t>1.7)gaze([w.x1-6,wy+24,w.z0+7]);if(!on&&t>1.9){on=1;say('chimney')}M.cine={p:[pl.x-lerp(3.6,1.9,sm(u)),pl.y+lerp(1.2,2.3,sm(u)),pl.z-lerp(6.4,5.0,sm(u))],l:[lerp(pl.x,-398,sm(t/2.6)*.12),lerp(pl.y+1.2,pl.y-6,sm(t/2.8)),lerp(pl.z+8,pl.z+40,sm(t/2.8))]}});
  on=0;enter('home');yield* shot(4.6,(t,u,dt)=>{aloft(ax-3,y+60,az,0,0,0,Math.PI);if(!on&&t>.7){on=1;say('home')}M.cine={p:[lerp(-446,-441,sm(u)),wy+lerp(27,21,sm(u)),lerp(472,494,sm(u))],l:[-392,wy+lerp(9,11,u),562]}});
 }finally{for(const o of men)Pol.discharge(o);for(const f of[...D.men])dismiss(D,f);for(const p of folk)Pe.letGo(p);Pe.focus();arms.call=0}}

/** in front of the door. Nobody goes in today */
function* threshold(D){const b=P.OLD.b,[x,z]=b.door,y=base(x-2.6,z);enter('door');grounded(x-2.7,z+.2,Math.PI/2);let on=0;yield* shot(6.6,(t,u,dt)=>{pl.face=Math.PI/2;pl.vx=t>1&&t<1.9?.9:0;pl.x=x-2.7+clamp(t-1,0,.9)*.9;pl.z=z+.2;pl.speed=pl.vx;gaze([x,y+lerp(8.5,2.2,sm((t-.6)/2.6)),z]);if(!on&&t>2.6){on=1;say('door')}M.cine=t<3.4?{p:[x-lerp(9.2,8.0,t/3.4),y+lerp(1.0,1.4,t/3.4),z+lerp(2.8,2.0,t/3.4)],l:[x,y+lerp(4.6,3.6,t/3.4),z]}:{p:[x-lerp(4.6,4.0,sm((t-3.4)/3)),y+1.95,z+1.15],l:[x,y+1.6,z-.35]}})}

// ---- the parts the player plays ----
/** the car on its round through the old neighborhood; it never leaves it, so that everything after this happens there */
function chaseCar(D){const q=D.q;q.lat=0;D.roll=dt=>{const L=D.lap,b=L.bend(q.s);q.v+=(N.run*(1-(1-N.corner)*b)-q.v)*(1-Math.exp(-dt*1.8));q.s+=q.v*dt;q.sway=(q.sway||0)+dt;const a=L.at(q.s,Math.sin(q.sway*.9)*1.1);Object.assign(q,{x:a.x,z:a.z,h:a.h});stand(D.car,q,clamp(b*.05,0,.05));if(b>.5&&Math.random()<dt*26)smoke(q);D.f.p.set(q.x,q.y,q.z);D.f.v.set(Math.sin(q.h)*q.v,0,Math.cos(q.h)*q.v);if((q.sir=(q.sir||0)-dt)<0){q.sir=6;Sfx.at('siren',N.spot[0],4,N.spot[1],.18,420)}if((q.push=(q.push||0)-dt)<0){q.push=.12;B.blast(q.x+Math.sin(q.h)*3.4,q.y+.5,q.z+Math.cos(q.h)*3.4,1.6,6,{up:.35,max:1200})}};
 const f=D.f=Mi.foe('getaway',q.x,0,q.z,{mesh:D.car,hp:N.hp,R:1.5,eye:.8,brain(){}});f.dist=(X,Y,Z)=>{const s=Math.sin(q.h),c=Math.cos(q.h),dx=X-q.x,dz=Z-q.z,u=dx*s+dz*c,w=dx*c-dz*s;return Math.hypot(Math.max(0,Math.abs(u)-2.4),Math.max(0,Math.abs(w)-1),Math.max(0,Math.abs(Y-q.y-.8)-.8))-.1};
 f.onhit=()=>{D.hit=true;q.v*=.93;F.sparks(q.x+Math.sin(q.h)*2,q.y+.9,q.z+Math.cos(q.h)*2,.5)};f.armour=d=>f.hp-d<=.5&&!D.may?0:d}
/** along the street after the car, back metres behind it, round the corners and not through the houses; low enough to pass under the sky rail */
function tow(D,k,back){const q=D.q,a=D.lap.at(q.s-back+9),x=a.x-pl.x,z=a.z-pl.z,d=Math.hypot(x,z)||1,v=q.v*k;return[x/d*v,z/d*v,clamp((q.y+3.8-pl.y)*1.2,-5,5)*k]}
const moved=()=>Math.hypot(...H.input())>.15;
function* chase(D){const q=D.q;D.car.visible=true;enter('catch');M.goal=GOAL.catch;M.mark=D.f.p;let close=0,led=0;D.may=false;
 while(close<.5&&!D.hit){const dt=tick();D.roll(dt);/* he is already after them when the player takes over, and stays so until the stick is touched */if(!led&&moved())led=1e-3;if(led)led+=dt;H.st.tow=led>1?null:tow(D,1-led,N.start[0]);if(!led){/* and the view goes round the corners with him */const h=D.lap.at(q.s-N.start[0]).h;pl.yaw-=wrap(h-(D.seen??h));D.seen=h}words(dt);M.how=how('catch');const d=Math.hypot(pl.x-q.x,pl.y-q.y,pl.z-q.z);close=led&&d<N.near?close+dt:0;yield}
 H.st.tow=null;/* they have seen him */if(!D.hit||D.f.hp>1){M.goal='';M.how=null;yield* watch(taunt(D))}
 {const a=D.lap.at(q.s-15,0);aloft(a.x,q.y+5.5,a.z,Math.sin(q.h)*q.v,0,Math.cos(q.h)*q.v,Math.PI-a.h);pl.yaw=Math.PI-q.h;pl.pitch=-.16}
 enter('blast');D.may=true;M.goal=GOAL.blast;M.boss={f:D.f,name:'Getaway car'};let keep=0;while(!D.f.dead){const dt=tick();D.roll(dt);words(dt);M.how=how('blast');/* he keeps up with them by himself, so that a beginner can aim */const d=Math.hypot(pl.x-q.x,pl.z-q.z);H.st.tow=d<60?tow(D,clamp((d-6)/7,0,1),Math.min(d,40)):null;yield}H.st.tow=null;
 // the engine is gone: it slides, and stands
 enter('stop');M.boss=M.how=null;M.goal='';M.mark=null;const i=H.foes.indexOf(D.f);if(i>=0)H.foes.splice(i,1);F.boom(q.x+Math.sin(q.h)*2,q.y+.9,q.z+Math.cos(q.h)*2,.5);Sfx.at('rubber',q.x,q.y,q.z,.7,160,.6);let t=0,on=0;q.turn=0;while(q.v>.3||t<1.5){const dt=tick();t+=dt;words(dt);q.v=Math.max(0,q.v-dt*12);q.s+=q.v*dt;q.turn=.55*sm(t/1.3);const a=D.lap.at(q.s);Object.assign(q,{x:a.x,z:a.z,h:a.h});stand(D.car,q);if(q.v>1)smoke(q,1.3);if(!on&&t>.9){on=1;say('stopped')}yield}}
/** the car as a thing he can carry. Whoever is in it is safe: it cannot be thrown, burnt, sunk or dropped hard */
function* deliver(D){const q=D.q,c=D.car,w=D.load=B.spare(c.geometry,c.material,1900,'getaway car','haul',q.x,q.y+.05,q.z,q.h+(q.turn||0));w.meshes[0].setColorAt(0,new T.Color(...COL));D.made.push(w);c.visible=false;w.smoke=5;const [sx,sz]=N.spot,spot=new V(sx,base(sx,sz),sz);D.cops.forEach(m=>m.visible=true);let had=false,told=0,t=0,safe=[q.x,q.z],y0=0;enter('lift');
 while(true){const dt=tick();t+=dt;words(dt);const held=H.st.hold===w,d=D2(w.p,spot);if(w.gone){w.gone=false}
  if(!held){/* a car with people in it is not a missile */const s=Math.hypot(w.v.x,w.v.z);if(had&&s>9&&told!==2){told=2;say('careful')}if(s>5){w.v.x*=5/s;w.v.z*=5/s}w.v.y=clamp(w.v.y,-7,4);w.w.clampLength(0,1.2);w.smoke=Math.min(w.smoke,5);if(K.wet(w.p.x,w.p.z)||w.p.y<-3){B.wake({body:w});w.p.set(safe[0],base(...safe)+1.2,safe[1]);w.v.set(0,0,0);w.w.set(0,0,0);w.q.identity();w.inWater=false}}else if(!K.wet(w.p.x,w.p.z)&&K.inland(w.p.x,w.p.z)&&Rd(w.p.x,w.p.z))safe=[w.p.x,w.p.z];
  if(held&&!had){had=true;say('lifted');enter('carry');y0=t}if(had&&t-y0>3.2&&told===0){told=1;say('radio')}
  if(!held){M.goal=had&&d>N.reach?GOAL.lift:GOAL.lift;M.how=how('lift');M.mark=w.p}else if(d>N.reach){M.goal=GOAL.carry;M.how=how('carry');M.mark=spot}else{M.goal=GOAL.put;M.how=how('put');M.mark=spot}
  if((D.wail=(D.wail||0)-dt)<0){D.wail=5.5;Sfx.at('siren',sx,4,sz,.2,300)}
  if(had&&!held&&d<N.reach&&w.p.y-base(w.p.x,w.p.z)<2.2&&w.v.length()<3)break;yield}
 M.goal='';M.how=M.mark=null;t=0;while((t+=tick())<.7){words(tick());yield}w.gone=true}
const Rd=(x,z)=>base(x,z)>P.G(x,z)-.5&&K.solidsAt(x,z).every(o=>x<o.x0-3||x>o.x1+3||z<o.z0-3||z>o.z1+3||o.item);
function* home(D){const b=P.OLD.b,[x,z]=b.door,at=new V(x-2.4,base(x-2.4,z),z);enter('fly');M.goal=GOAL.fly;M.mark=at;while(!(Math.hypot(pl.x-at.x,pl.z-at.z)<N.door&&pl.y-at.y<3.2)){words(tick());M.how=how('fly');yield}M.goal='';M.how=M.mark=null}

/** set it up, play it, and take everything away again, whichever way it ends */
export function* play(){const hooks=Mi.hook(),b=P.buildings.find(b=>b.type==='bank'&&b.enter&&b.dir===3&&b.x0<-40&&b.x0>-52&&b.z0>150&&b.z0<165);
 const D=S.D={men:[],made:[],crew:null,bank:b,rx:(b.fr||P.front(b)).rx,q:{s:0,v:N.run,x:0,z:0,h:0}};S.parts={};S.skips=0;const X=P.ax(0),X1=P.ax(1)+3.4,z=j=>P.S[j].z;
 D.road=track([[-56.6,b.door[1]+4],[P.ax(3),b.door[1]+22],[P.ax(3),z(17)],[X,z(17)],[X,z(19)+60]]);D.lap=track([[X,z(17)],[X,z(19)],[X1,z(19)],[X1,z(17)]],true);
 /* where on that way the scenes begin: on 8th Street, and on Tidewater Avenue */const sOf=(x,z_)=>{let best=0,bd=1e9;for(let s=0;s<D.road.len;s+=2){const a=D.road.at(s),d=Math.hypot(a.x-x,a.z-z_);if(d<bd){bd=d;best=s}}return best};N.west=sOf(-150,z(17));N.docks=sOf(X,z(17)+12);N.eighth=sOf(-205,z(17));
 D.car=Pr.oneCar(1,COL);group.add(D.car);D.bag=new T.Group();{const k=new Builder();k.ball(0,-.30,0,.19,.25,.17,C('#4d4a3c'),4,0,12,8);k.cyl(0,-.10,.02,0,.05,.08,10,C('#3c392e'),4);const m=new T.Mesh(k.geo(),outdoor);m.castShadow=true;m.position.set(0,-.30,0);D.bag.add(m)}
 const [sx,sz]=N.spot;D.cops=[[-4.6,-9.5,1.15],[4.2,-10,-1.05]].map(([x,z,h],i)=>{const m=COP(i,.2+i*.4);stand(m,{x:sx+x,z:sz+z,h});m.visible=false;group.add(m);return m});
 addEventListener('keydown',ask);addEventListener('pointerdown',ask);M.knock=()=>{M.hp=100};const day=hooks.daylight?.();
 try{away(-61,b.y+15,196);M.dim=0;/* the robbers and the street are fetched behind a dark screen */let t=0;Th.load();while(t<8&&(!Th.ready()||t<.4)){t+=tick();M.cine={p:[-71,b.y+3.4,199],l:[b.door[0],b.y+2.2,b.door[1]]};yield}board(D);M.dim=null;
  yield* watch(robbery(D));
  {const s=N.docks+96;Object.assign(D.q,{s:0,v:N.run});let bd=1e9;const e=D.road.at(s);for(let k=0;k<D.lap.len;k+=2){const a=D.lap.at(k),d=Math.hypot(a.x-e.x,a.z-e.z);if(d<bd){bd=d;D.q.s=k}}const g=D.lap.at(D.q.s);Object.assign(D.q,{x:g.x,z:g.z,h:g.h});stand(D.car,D.q);const a=D.lap.at(D.q.s-N.start[0]);aloft(a.x,base(a.x,a.z)+N.start[1],a.z,Math.sin(a.h)*24,0,Math.cos(a.h)*24,Math.PI-a.h);pl.yaw=Math.PI-a.h;pl.pitch=-.14;D.cab.removeFromParent();chaseCar(D)}
  yield* chase(D);yield* deliver(D);yield* watch(thanks(D));D.cops.forEach(m=>m.visible=true);D.car.visible=true;stand(D.car,{x:sx,z:sz+3,h:.4});
  {const w=P.OLD.b;aloft(sx-.6,base(sx,sz)+58,sz,0,0,0,Math.PI);pl.yaw=Math.PI-.12;pl.pitch=-.22}
  yield* home(D);if(!pl.ground||pl.fly){pl.fly=false}yield* watch(threshold(D));grounded(P.OLD.b.door[0]-1.9,P.OLD.b.door[1]+.2,Math.PI/2);pl.yaw=Math.PI/2;pl.pitch=.05;enter('end');done()
 }finally{H.st.tow=null;removeEventListener('keydown',ask);removeEventListener('pointerdown',ask);H.st.still=false;arms.story=null;arms.call=0;pl.gone=false;M.dim=null;M.cine=null;M.how=null;M.slow=1;skipHint(false);if(H.st.hold&&D.made.includes(H.st.hold))H.press('tri');for(const w of D.made)w.gone=true;for(const f of[...D.men])dismiss(D,f);for(const m of D.crew||[]){m.removeFromParent();m.dispose()}cabin?.removeFromParent();for(const p of Pe.folk)if(p.act&&!p.crew&&p.act.free){p.act=null}Pe.focus();Pr.shutOff();/* whoever finishes it stays in the daylight he stands in */if(day!=null&&S.part!=='end')hooks.daylight(day)}}
const done=()=>{story.opening={done:true};save()};
Mi.PLAY.opening=play;Mi.LIST.opening={title:'The Old Neighborhood',brief:'Atlas, the beginning. A bank on Beacon Avenue, a fast car, and four men who think they got away with it.',tip:'You take over as Atlas once he has found them. Press Space or X twice to skip a scene.'};
