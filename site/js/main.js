import {bake as bakeMoon} from './moon.js';
import {pauseMenu} from './pause.js';
import * as Sfx from './sound.js';
import * as T from 'three';import {view as lodView,thin,bare} from './lod.js';
import {EffectComposer} from '../lib/pp/EffectComposer.js';import {UnrealBloomPass} from '../lib/pp/UnrealBloomPass.js';import {ScenePass,FilmPass,farShadow} from './post.js';import {ASGARD_X,pace,warm,shaders,busy,bare as bareGap,idle as gateFree,frame as breath} from './realm.js';
import {clamp,lerp,C} from './util.js';
import * as P from './plan.js';import * as M from './shaders.js';import * as B from './build.js';import * as Tr from './transit.js';import * as Pr from './props.js';import * as I from './interiors.js';import * as K from './player.js';import * as D from './pad.js';import {buildDoors,stepDoors} from './doors.js';import {initRelief,stepRelief,reliefInfo} from './relief.js';
import * as H from './heroes.js';import * as Fr from './freya.js';import * as Od from './odin.js';import * as Sg from './sigil.js';import * as Bn from './burn.js';import * as Hl from './hela.js';import * as Lk from './loki.js';import * as Lf from './lokifoe.js';import * as Gd from './gadgets.js';import * as Mo from './moto.js';import * as Nv from './nav.js';import * as Yg from './worldtree.js';import {act as arms,cloth,comic,parts,dress as dressIn,suitOf,eye,getCape,hand,joints,loadComic,setLook,look as style} from './figure.js';import * as F from './fx.js';import * as Li from './lightning.js';import * as L0 from './bodies.js';import * as W from './water.js';import * as Pe from './people.js';import * as Hu from './haunts.js';import * as Bw from './blackwater.js';import * as Fe from './ferry.js';import {woods} from './woods.js';import * as Mi from './missions.js';import * as Op from './opening.js';import * as Br from './bridge.js';import * as Fd from './field.js';import * as Ev from './events.js';import * as Wd from './wilds.js';import * as Thg from './thugs.js';import * as Sp from './space.js';import * as Me from './melee.js';import {elastic as El} from './elastic.js';import {shore} from './shore.js';import * as Bk from './borough.js';import {harbor,stepHarbor,stepBeam} from './harbor.js';import {RIDES,stepRides} from './rides.js';import * as Fw from './fireworks.js';import * as Mu from './music.js';import * as We from './weather.js';import * as Th from './thor.js';import * as Wi from './wind.js';import * as Po from './portal.js';import * as Pol from './police.js';import * as De from './hideout.js';let As=null;/* asgard.js, once somebody has gone there *//** the realm you stand in, or null: its module as as.m */const Rm=()=>Sp.S.mode===4?RL[Sp.S.on]?.m:null,inAs=()=>Sp.S.mode===4;import * as War from './realmwar.js';import * as Ho from './homes.js';import * as Hr from './homerooms.js';
const $=q=>document.querySelector(q),{pl}=K,touch=matchMedia('(pointer:coarse)').matches;
const R=new T.WebGLRenderer({canvas:$('#view'),antialias:matchMedia('(pointer:coarse)').matches,powerPreference:'high-performance',preserveDrawingBuffer:!!self.__shots});
R.toneMapping=T.CustomToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.12,7500),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();scene.add(sun,sun.target,hemi,B.world,K.fig,cloth,F.group,Li.group,H.extra,Th.extra,Fr.extra,Od.extra,Sg.extra,Bn.extra,Hl.extra,Lk.extra,Gd.extra,Mo.group,Nv.group,Po.group,Mi.group,Pol.group,We.group);Sp.init(R,scene);
const SR=130;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-SR,right:SR,top:SR,bottom:-SR,near:1,far:1100});sun.shadow.bias=-.0003;sun.shadow.normalBias=.35;
const dome=new T.Mesh(new T.SphereGeometry(10,32,24),M.sky);dome.frustumCulled=false;dome.renderOrder=5;scene.add(dome);
let comp,shot,bloom,film,pendingQuality=null,level=touch?2:0,fov0=62;
function size(){const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,[1.75,1.1,1,.72][level]);R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=fov0=w<h?74:62;cam.updateProjectionMatrix();if(comp){comp.setPixelRatio(pr);comp.setSize(w,h)}}
function quality(l){level=clamp(l,0,3);if(!comp){const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false});comp=new EffectComposer(R,rt);comp.addPass(shot=new ScenePass(scene,cam));bloom=new UnrealBloomPass(new T.Vector2(4,4),.26,.6,1.1);comp.addPass(bloom);comp.addPass(film=new FilmPass())}
  shot.mx.uniforms.uSSR.value=level<1?1:0;
  // Keep one shader configuration across presets. Fast skips shadow updates
  // and samples no visible directional shadow, without removing the light.
  sun.shadow.intensity=level<3?1:0;
  R.shadowMap.needsUpdate=level<3;
  if(!R.extensions.has('EXT_color_buffer_float')&&!R.extensions.has('EXT_color_buffer_half_float')){
    shot.rt.texture.type=T.UnsignedByteType;
  }
  const samples=level<2?4:0;
  if(shot.rt.samples!==samples){shot.rt.dispose();shot.rt.samples=samples}
  M.U.uPool.value=level<2?1:.2;M.U.uMir.value=level<2?1:0;M.U.uDetail.value=level<3?1:.5;Pe.setCrowd([300,240,150,80][level]);Pe.setReach([15,13,10,7][level]);size()}
addEventListener('resize',size);

// ---- time of day ----
import {advance,citySky,cityTime,jumps,shortcut,stage} from './daynight.js';
const skyClock=citySky(M.PRESETS),L={sun,hemi},cycle=$('#cycle');
let minutes=36,hour=17.5,tB=1,tK=1,expo=1,storyDay=false,shadowAge=0;
try{const v=localStorage.getItem('shc-cycle');if(['0','36','60'].includes(v))minutes=+v}catch{}
if(self.__shots)minutes=0;
cycle.value=String(minutes);
const targetSky=()=>minutes?skyClock.at(hour):skyClock.fixed[tB];
let current=targetSky(),fromSky,toSky;
const shadowDirection=current.sun.clone();
let autoShadow=true,frameCost=.016;
function refreshCityShadow(){
  const automatic=shadeCity===2;
  shadeCity=0;shadowAge=0;shadowDirection.copy(current.sun);
  const start=performance.now();
  farShadow(R,B.world,Pr.moving3);
  // Avoid repeating a costly map pass. Explicit jumps and realm returns still refresh.
  if(automatic&&performance.now()-start>12)autoShadow=false;
}
function distantStrength(){
  if(!minutes||inAs()||tK<1)return 1;
  // Fade the cached map as the light drifts 3 to 9 degrees from its original direction.
  return clamp((current.sun.dot(shadowDirection)-.9877)/.0109,0,1);
}
const timeLabel=()=>storyDay||!minutes?M.PRESETS[tB].name:stage(hour);
function labelCity(){
  const b=$('#time b'),label=timeLabel();
  if(b.textContent!==label)b.textContent=label;
}
function transition(){
  fromSky=current;toSky=targetSky();current={};tK=0;half=false;
  skyClock.blend(fromSky,toSky,0,current);
  if(!inAs())labelCity();
}
cycle.onchange=()=>{
  minutes=+cycle.value;
  try{localStorage.setItem('shc-cycle',cycle.value)}catch{}
  if(!storyDay)transition();
  timeSays();
};
function setTime(i){
  if(inAs()){if(Mi.M.on)return;const m=Rm();m.set(m.S.state+1);$('#time b').textContent=m.STATES[m.S.state];return}
  if(storyDay)return;
  tB=((i%4)+4)%4;hour=jumps[tB];transition();
}
function paintSky(){expo=M.applyPreset(current,current,1,L)}
function stepSky(dt,elapsed){
  if(inAs())return;
  if(tK<1){
    tK=Math.min(1,tK+dt/2.5);
    skyClock.blend(fromSky,toSky,tK*tK*(3-2*tK),current);
    paintSky();R.shadowMap.needsUpdate=level<3;
    if(tK>=1||tK>.5&&!half){half=tK<1;shadeCity=1;shadowAge=0}
  }else if(minutes&&playing&&!storyDay&&!isOpen()&&!Sp.S.mode&&!document.hidden){
    if(!(Fw.show.on&&M.U.uNight.value>.5)){
      hour=advance(hour,elapsed,minutes);tB=shortcut(hour);
      skyClock.at(hour,current);labelCity();paintSky();
      // The distant map covers the whole city. Near shadows still follow stepSun.
      shadowAge+=elapsed;
      if(!shadeCity&&autoShadow&&level<3&&frameCost<.032&&shadowAge>=8&&
         // Keep the cached city map during travel until the existing fade
         // threshold. Nearby shadows continue to follow the camera.
         current.sun.dot(shadowDirection)<(pl.speed>1?.9986:.99985))shadeCity=2;
    }
  }
}
function missionLight(saved){
  if(saved==null){
    const prior={hour,tB};
    storyDay=true;tB=0;current=skyClock.fixed[0];
    tK=1;paintSky();shadeCity=1;labelCity();return prior;
  }
  storyDay=false;hour=saved.hour;tB=saved.tB;transition();
}
let half=false;let sf=0;const sp=new T.Vector3();
function stepSun(){if(sf++%3&&!self.__shots)return;const q=M.U.uSun.value,s=2*SR/2048*8;const f=new T.Vector3();cam.getWorldDirection(f);f.y=0;f.normalize();const cx=Math.round((cam.position.x+f.x*70)/s)*s,cz=Math.round((cam.position.z+f.z*70)/s)*s;const cy=Sp.S.mode?pl.y:pl.y>60?Math.round(pl.y/20)*12:P.G(cx,cz);M.U.uFC.value.set(cx,cz,level<3?SR:.01,distantStrength());sun.target.position.set(cx,cy,cz);sun.position.copy(sun.target.position).addScaledVector(q,520);R.shadowMap.needsUpdate=level<3}

// ---- interiors: the rooms nearest to you exist; the rest wait ----
const doors=[];let scan=0;const queue=[];
function stepRooms(force){if(pl.up||Sp.S.mode&&!force)return;if(force||scan++%12===0){const c=[];for(const b of doors){const dx=Math.max(b.x0-pl.x,0,pl.x-b.x1),dz=Math.max(b.z0-pl.z,0,pl.z-b.z1),d=Math.hypot(dx,dz,Math.max(0,pl.y-b.y-12));if(d<46)c.push([d,b])}c.sort((a,b)=>a[0]-b[0]);const keep=new Set(c.slice(0,12).map(a=>a[1].id));
   for(const [id,a] of K.active)if(!keep.has(id)){a.home?Hr.left(a):a.g.traverse(m=>m.geometry?.dispose());scene.remove(a.g);K.active.delete(id)}
   queue.length=0;for(const [,b] of c.slice(0,12))if(!K.active.has(b.id))queue.push(b);acts()}
  let n=force?12:1;while(n--&&queue.length){const b=queue.shift();if(!force&&(pl.speed>60||pl.bike&&pl.speed>12))break;const a=Hr.enter(b,0)||I.groundFloor(b);a.shell=K.shellOf(b,a);scene.add(a.g);K.active.set(b.id,a);acts()}}
function acts(){const u=M.U.uAct.value;u.fill(-1);let i=0;for(const id of K.active.keys())if(i<12)u[i++]=id}
const inRoom=()=>{for(const a of K.active.values())if(pl.x>a.x0&&pl.x<a.x1&&pl.z>a.z0&&pl.z<a.z1&&pl.y>a.b.y-.5&&pl.y<a.b.y+a.b.gh)return a;return null};
function goUp(b,n){leaveUp();pl.ride=null;const u=Hr.enter(b,n)||I.upperFloor(b,n);u.b=b;scene.add(u.g);pl.up=u;pl.x=u.lift[0];pl.z=u.lift[1];pl.y=u.y;faceIn(u);pl.fly=false}
function faceIn(u){const cx=(u.x0+u.x1)/2,cz=(u.z0+u.z1)/2;pl.yaw=pl.face=Math.atan2(cx-pl.x,-(cz-pl.z));/* at home two steps in, so that the camera has room behind you */if(u.home){const l=K.solidsAt(pl.x,pl.z),X=pl.x,Z=pl.z,L=Math.hypot(cx-X,cz-Z)||1;for(let i=1;i<9;i++){const x=X+(cx-X)/L*i*.2,z=Z+(cz-Z)/L*i*.2;if(!K.clear(x,pl.y+.02,z,l))break;pl.x=x;pl.z=z}}pl.pitch=-.05;pl.vx=pl.vy=pl.vz=0;K.fig.rotation.y=-pl.face}
function leaveUp(){if(pl.up){/* a room that is kept waits outside the scene */if(pl.up.keep)De.left();else pl.up.home?Hr.left(pl.up):pl.up.g.traverse(m=>m.geometry?.dispose());scene.remove(pl.up.g);pl.up=null}}
function goLobby(b){leaveUp();pl.ride=null;pl.x=b.door[0];pl.z=b.door[1];pl.y=b.y;stepRooms(true);const a=K.active.get(b.id);if(b.noLift){const d=[[0,1],[0,-1],[1,0],[-1,0]][b.dir];pl.x-=d[0]*3;pl.z-=d[1]*3;return}pl.x=a.lift[0];pl.z=a.lift[1];pl.y=b.y;faceIn(a)}
function goRoof(b){leaveUp();const t=b.tiers[b.tiers.length-1];const [x,z]=b.hut?[b.hut[0],b.hut[1]+2.4]:[lerp(t.x0,t.x1,.12),lerp(t.z0,t.z1,.88)];pl.x=clamp(x,t.x0+1,t.x1-1);pl.z=clamp(z,t.z0+1,t.z1-1);if(b.special==='glasstower'){pl.x=(b.x0+b.x1)/2;pl.z=(b.z0+b.z1)/2+14}pl.y=b.special==='glasstower'?b.top+.1:t.y1+.05;pl.vx=pl.vy=pl.vz=0;pl.yaw=Math.PI;pl.pitch=-.1}
const nth=n=>{const s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])};

// ---- what can I do here? ----
let act=null;
function look(){act=null;const inside=pl.phase?null:inRoom();pl.indoor=!!inside;let b=null,at='';
  if(pl.up){if(Math.hypot(pl.x-pl.up.lift[0],pl.z-pl.up.lift[1])<1.9){b=pl.up.b;at='up'}}
  else if(inside&&Math.hypot(pl.x-inside.lift[0],pl.z-inside.lift[1])<1.9){b=inside.b;at='lobby'}
  else if(!pl.ride&&pl.ground&&!pl.under){for(const q of doors)if(q.hut&&q.special!=='glasstower'&&Math.abs(pl.x-q.hut[0])<4.2&&Math.abs(pl.z-q.hut[1])<4.8&&Math.abs(pl.y-q.tiers[q.tiers.length-1].y1)<1){b=q;at='roof';break}}
  const h=at!=='roof'&&!pl.ride?pl.up||inside:null;/* what lies nearest to hand comes first */let q=null,m=b?Math.hypot(pl.x-h?.lift[0],pl.z-h?.lift[1])/1.9||0:9;if(h?.home)for(const s of h.spots){const d=Math.hypot(pl.x-s.x,pl.z-s.z)/s.r;if(d<1&&d<m){m=d;q=s}}if(q){act={text:q.text,go:()=>atHome(h,q)};b=null}
  else if(!b&&pl.up)act=De.look();if(b){act={text:at==='roof'?'Go inside':h?.wayText||'Take the lift',b,at};if(h?.home&&h.home.hero==='magic')act.go=()=>at==='up'?goLobby(b):goUp(b,1)}
  if(!b&&pl.ride?.seat)act={text:'Get off',go:K.leave};
  else if(!b&&!pl.ride&&!pl.up&&!pl.under&&!pl.swim&&!Sp.S.mode&&P.onPier(pl.x,pl.z)){for(const r of RIDES)if(Math.hypot(pl.x-r.at[0],pl.z-r.at[1])<r.r&&Math.abs(pl.y-r.y)<2){act={text:'Ride the '+r.name,go:()=>{if(r.ready&&!r.ready())D.toast(r.busy);else{H.st.hold&&H.press('tri');K.board(r)}}};break}
   if(!act&&!Fw.show.on&&!Mi.M.on&&Math.hypot(pl.x+778.5,pl.z-302)<7)act={text:'Start the fireworks',go:()=>{if(M.U.uNight.value<.5)setTime(3);Fw.start();D.toast('Look out over the water.')}}}
  if(Mo.S.on)act=Math.abs(Mo.S.v)<3&&pl.ground?{text:'Get off',go:()=>H.press('tri')}:null;else if(!act&&Mo.near())act={text:'Get on the motorcycle',go:()=>Mo.mount()};{const g=De.street();if(g)act=g}if(pl.ghost)act=null;const p=$('#act');if(act&&!act.quiet&&menu.hidden){p.hidden=false;p.querySelector('span').textContent=act.text}else p.hidden=true}
/** what there is to do at home */
function atHome(h,q){if(q.go==='lights'){const v=Hr.lights(!Hr.lights());Sfx.cue('door',.12,2.2,.25);D.toast(v?'Lights on.':'Lights off.')}else if(q.go==='rest')ask('Rest until',[...M.PRESETS.slice(0,4).map((p,i)=>[p.name,()=>setTime(i),i===tB]),['Get up',()=>{}]]);else D.toast(h.words[q.go]||'')}
/** the hero's own home is made ready first, others when somebody comes near */
function homes(dt){Hr.stepLights(dt);const c=M.U.uTime.value;for(const a of pl.up?[pl.up]:K.active.values())if(a.home&&a.step)a.step(c,dt);if(!playing||Mi.M.cine||Sp.S.mode)return;const here=pl.up||inRoom();
  // Do not trace interior lighting for distant houses during street travel.
  if(!here&&(pl.bike||pl.fly||pl.speed>12))return;
  const soon=[],d=e=>Math.hypot(e.b.door[0]-pl.x,e.b.door[1]-pl.z),o=Ho.of(H.hero);const moving=pl.speed>1;
  for(const e of Ho.HOMES)if(d(e)<(moving?60:170)||(!moving&&e===o))soon.push(e);
  if(here||soon.length)Hr.ahead(soon,moving?.5:2.4,here)
}
const menu=$('#menu');
function ask(title,list){menu.hidden=false;$('#act').hidden=true;document.exitPointerLock?.();menu.querySelector('h2').textContent=title;menu.querySelector('div').replaceChildren(...list.map(([t,f,c])=>{const e=document.createElement('button');e.textContent=t;e.disabled=!!c;e.onclick=()=>{menu.hidden=true;f();lock()};return e}))}
function openLift(){if(!act)return;if(act.go){act.go();return}const {b,at}=act,F=I.floorsOf(b),o=[];const add=(t,f,cur)=>o.push([t,f,cur]);if(!b.noRoof)add('Roof',()=>goRoof(b),at==='roof');if(b.special!=='glasstower'){const s=new Set([F,Math.round(F*.66),Math.round(F*.33),1].filter(n=>n>0));for(const n of[...s].sort((a,b)=>b-a))add(b.hide&&n===F?'Loft':nth(n+1)+' floor',()=>goUp(b,n),pl.up?.floor===n)}for(const e of b.homes||[])if(e.floor>0&&!e.go)add(e.name,()=>goUp(b,e.floor),pl.up?.floor===e.floor);add('Ground floor',()=>goLobby(b),at==='lobby');if(b.hide&&De.mine())add('Hideout',()=>De.down(),pl.up?.kind==='den');
  menu.hidden=false;$('#act').hidden=true;document.exitPointerLock?.();menu.querySelector('h2').textContent=b.name||'Lift';const d=menu.querySelector('div');d.replaceChildren(...o.map(([t,f,c])=>{const e=document.createElement('button');e.textContent=t+(c?' (you are here)':'');e.disabled=c;e.onclick=()=>{menu.hidden=true;f();lock()};return e}))}
menu.querySelector('.x').onclick=()=>{menu.hidden=true;lock()};

// ---- input ----
const key={};let first=false,playing=false,drag=null;const view=$('#view');
function lock(){if(touch||!playing||D.pad.active)return;try{const p=view.requestPointerLock?.();p?.catch?.(()=>{})}catch{}}
const controls=$('#help');
const paused=()=>!controls.hidden;
const isOpen=()=>Yg.S.on||!menu.hidden||!$('#who').hidden||!$('#brief').hidden||!$('#map').hidden||paused();
/** the World Tree with the keyboard */
function treeKey(k){key[k]=0;const d={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]}[k];if(d)Yg.move(...d);else if(k==='Space'||k==='Enter')Yg.pick();else if(k==='KeyE')Yg.turn();else if(k==='KeyV'||k==='KeyC')Yg.close()}
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||!playing)return;const k=e.code;if(['Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)&&(Yg.S.on||k!=='Enter'&&!isOpen()))e.preventDefault();if(e.repeat)return;
  if(paused()){
    if(!e.repeat&&k==='KeyH')controls.querySelector('.close').click();
    else if(pauseUI.key(e))e.preventDefault();
    if(k==='KeyU'&&!e.repeat){Mu.next();pauseUI.refresh()}
    return;
  }
  key[k]=1;
  if(De.S.view&&!isOpen()&&De.key(k)){if(/^(Arrow|Space|Back)/.test(k))e.preventDefault();return}if(Yg.S.on&&k!=='Escape'){treeKey(k);return}if(k==='Escape'){Yg.close(true);menu.hidden=true;$('#map').hidden=true;$('#who').hidden=$('#brief').hidden=true}
  if(k==='KeyU')D.toast('Music: '+Mu.next());if(k==='KeyM')toggleMap();if(isOpen())return;if(k==='KeyF')self_();if(k==='KeyE')hands();if(k==='KeyC')H.down();if(k==='KeyN')brief();if(k==='KeyT')setTime(tB+1);if(k==='KeyY')first=!first;if(k==='KeyB')sky();{const n='ZXGV'.indexOf(k.slice(3))+1;if(k.length===4&&n)spell(n)}if(k==='KeyH')help();if(k==='Space'&&!pl.fly)jump();if(k==='KeyQ')H.press('melee');if(k==='KeyR')H.press('a3');const n=k==='Digit0'?10:+k.slice(5);if(k.startsWith('Digit')&&n>0&&n<=H.ORDER.length)pickHero(H.ORDER[n-1])});
addEventListener('keyup',e=>{key[e.code]=0});addEventListener('blur',()=>{for(const k in key)key[k]=0});
const turn=(dx,dy,s=.0022)=>{if(paused())return;if(De.turn(dx*s,dy*s))return;pl.yaw+=dx*s;pl.pitch=clamp(pl.pitch-dy*s,-1.35,1.3)};
view.addEventListener('pointerdown',e=>{if(!playing||e.pointerType==='touch')return;if(document.pointerLockElement!==view){lock();drag=[e.clientX,e.clientY,performance.now(),0]}else if(De.S.view)key[e.button===2?'aim':'fire']=1;else if(!isOpen()){if(e.button===0){key.fire=1;H.press('fire')}else if(e.button===2){key.aim=1;H.press('aim')}else if(e.button===1){e.preventDefault();key.mid=1;H.press('melee')}}});view.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('pointerup',e=>{if(drag&&performance.now()-drag[2]<220&&drag[3]<6&&fired&&!isOpen()&&!De.S.view)H.press('fire');if(drag)fired=true;drag=null;if(e.button===2)key.aim=0;else if(e.button===1)key.mid=0;else key.fire=0});let fired=false;addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;if(document.pointerLockElement===view)turn(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200));else if(drag){turn(e.clientX-drag[0],e.clientY-drag[1],.004);drag[3]+=Math.abs(e.clientX-drag[0])+Math.abs(e.clientY-drag[1]);drag[0]=e.clientX;drag[1]=e.clientY}});
const fly=H.fly,jump=H.jump;
// touch: left thumb moves, right thumb looks
const stick=[0,0];if(touch){document.body.classList.add('touch');let ml=null,rl=null;const knob=$('#stick i');view.addEventListener('pointerdown',e=>{if(!playing)return;if(e.clientX<innerWidth*.42&&!ml)ml={id:e.pointerId,x:e.clientX,y:e.clientY};else rl={id:e.pointerId,x:e.clientX,y:e.clientY}});
  addEventListener('pointermove',e=>{if(ml?.id===e.pointerId){stick[0]=clamp((e.clientX-ml.x)/50,-1,1);stick[1]=clamp((e.clientY-ml.y)/50,-1,1);knob.style.transform=`translate(${stick[0]*30}px,${stick[1]*30}px)`}else if(rl?.id===e.pointerId){turn(e.clientX-rl.x,e.clientY-rl.y,.005);rl.x=e.clientX;rl.y=e.clientY}});
  const up=e=>{if(ml?.id===e.pointerId){ml=null;stick[0]=stick[1]=0;knob.style.transform=''}if(rl?.id===e.pointerId)rl=null};addEventListener('pointerup',up);addEventListener('pointercancel',up)}
const hold=(q,k)=>{const b=$(q);b.addEventListener('pointerdown',e=>{e.preventDefault();key[k]=1;if(k==='Space'&&!pl.fly)jump()});for(const v of['pointerup','pointercancel','pointerleave'])b.addEventListener(v,()=>key[k]=0)};hold('#bUp','Space');hold('#bDn','KeyC');hold('#bGo','ShiftLeft');hold('#bFire','fire');hold('#bAim','aim');hold('#b_melee','KeyQ');hold('#b_a3','KeyR');hold('#b_s1','KeyZ');for(const n of[1,2,3,4])$('#b_s'+n).addEventListener('pointerdown',e=>{e.preventDefault();spell(n)});$('#bAim').addEventListener('pointerdown',()=>H.press('aim'));$('#bFire').addEventListener('pointerdown',()=>H.press('fire'));$('#b_tri').addEventListener('pointerdown',e=>{e.preventDefault();hands()});for(const k of['melee','a3'])$('#b_'+k).addEventListener('pointerdown',e=>{e.preventDefault();H.press(k)});$('#bFly').onclick=fly;$('#act').onclick=openLift;$('#time').onclick=()=>setTime(tB+1);$('#bSky').onclick=sky;$('#mini').onclick=$('#bMap').onclick=toggleMap;$('#bHelp').onclick=()=>help();$('#hTime').onclick=()=>{setTime(tB+1);timeSays()};$('#bDn').addEventListener('pointerdown',()=>H.down());for(const b of document.querySelectorAll('.close'))b.onclick=()=>{const section=b.closest('section');if(section===controls)resume();else section.hidden=true;lock()};

const thud=v=>{if(v>3)Sfx.cue(v>21?'boom':'hit0',Math.min(.5,v/55),v>21?1.55:.8);if(v>9)D.rumble(clamp(v/45,.15,1),clamp(v/30,.2,1),clamp(v*9,90,320))};
/** gas, brake and steering of the motorcycle, as in a racing game: R2, L2 and the left stick, which does nothing but steer. On the keyboard W, S, A, D */
function reins(off){if(off)return{gas:0,brake:0,steer:0};const p=D.pad,l=clamp((key.KeyD||key.ArrowRight?1:0)-(key.KeyA||key.ArrowLeft?1:0)+stick[0]+p.move[0],-1,1);
  return{gas:Math.max(key.KeyW||key.ArrowUp?1:0,p.gas,stick[1]<-.12?Math.min(1,Math.hypot(...stick)):0),brake:Math.max(key.KeyS||key.ArrowDown?1:0,p.brake,stick[1]>.3?stick[1]:0),steer:l,/* a trigger pulled all the way is all he has, short of turbo */full:p.gas>0}}
/* R2 and L2 were gas and brake a moment ago: they are weapons again only once they have been let go */let trig=false;
function step(dt){const bike=Mo.S.on;if(bike)trig=true;else if(trig&&!D.pad.fire&&!D.pad.aim)trig=false;let f=(key.KeyW||key.ArrowUp?1:0)-(key.KeyS||key.ArrowDown?1:0)-stick[1]-D.pad.move[1],s=(key.KeyD||key.ArrowRight?1:0)-(key.KeyA||key.ArrowLeft?1:0)+stick[0]+D.pad.move[0];De.step(dt,key,D.pad);const off=isOpen()||!playing||H.st.still||!!De.S.view||De.S.busy;if(off)f=s=0;const m=Math.hypot(f,s);if(m>1){f/=m;s/=m}const on=(...a)=>!off&&a.some(Boolean);
  if(pl.ride){const sy=Math.sin(pl.yaw),cy=Math.cos(pl.yaw),wx=sy*f+cy*s,wz=-cy*f+sy*s;K.move(dt,[wx,wz]);if(m>.1)pl.face=Math.atan2(wx,-wz);H.still(dt)}
  else H.drive(dt,{f,s,run:!!(key.ShiftLeft||key.ShiftRight||D.pad.boost),up:on(key.Space,D.pad.rise),dn:on(key.KeyC,key.ControlLeft,D.pad.sink),reins:bike?reins(off):null,fire:on(key.fire,!trig&&D.pad.fire,bike&&(key.KeyQ||D.pad.melee)&&!Mo.close()),aim:on(key.aim,!trig&&D.pad.aim),travel:on(key.KeyR,D.pad.travel),melee:on(key.KeyQ,key.mid,D.pad.melee),gale:H.hero==='thor'&&!Mi.M.cine&&on(key.KeyZ,D.pad.gale)},{thud});if(!isFinite(pl.x+pl.y+pl.z))spawn()}
/** the time of day is not a hero's power: it lives on the Controls screen (and on T) */
const timeSays=()=>{$('#hTime').textContent=(inAs()?RL[Sp.S.on].name+': ':'Time of day: ')+$('#time b').textContent};
let behindControls=[];
const pauseUI=pauseMenu(controls,{
  pad:D.pad, hero:()=>H.hero, heroes:H.HERO, bindings:()=>KEYS,
  mission:()=>Mi.M.on, realm:()=>inAs(), fixed:()=>inAs()?Mi.M.on:storyDay,
  travelTime:d=>{
    if(inAs()&&d<0&&!Mi.M.on){
      const m=Rm();m.set((m.S.state+m.STATES.length-1)%m.STATES.length);
      $('#time b').textContent=m.STATES[m.S.state];
    }else setTime(tB+d);
    timeSays();
  },
  music:d=>Mu.next(d), leave:resume,
  resetMusic:()=>Mu.setVolume(2),
  resetSuit:()=>{if(!style.comic)controls.querySelector('.suit').click()},
  automatic:()=>!locked,
  autoQuality:()=>chooseQuality("auto")
});
function help(){
  if(isOpen())return;
  document.exitPointerLock?.();
  drag=null;
  for(const k in key)key[k]=0;
  timeSays();
  controls.hidden=false;
  controls.scrollTop=0;
  document.body.classList.add('paused');
  pauseUI.show();
  $('#toast').hidden=true;
  behindControls=[...document.body.children].filter(e=>e!==controls&&!e.inert);
  for(const e of behindControls)e.inert=true;
  Sfx.pause(true);
}
function resume(){
  if(pendingQuality!==null){if(pendingQuality!==level)quality(pendingQuality);pendingQuality=null}
  controls.hidden=true;
  document.body.classList.remove('paused');
  for(const e of behindControls)e.inert=false;
  behindControls=[];
  Sfx.pause(false);
}
/** Triangle and E, the hands: put down, a lift or a ride, or pick up */
function hands(){if(Mi.M.cine||De.S.busy)return;if(!H.st.hold&&act)openLift();else H.press('tri')}
/** D-pad down and F: what a hero changes about himself */
function self_(){if(Mi.M.cine)return;if(H.hero==='odin'){Od.turn();kit()}else if(H.hero==='thor')armed();else if(H.hero==='magic'||H.hero==='speed'||H.hero==='loki')H.press('self');else if(H.cur().tall)H.fly()}
/** L1 with a face button, or Z X G V: strike, area, throw or place, the sky. Thor's gale is held, see step() */
function spell(n){if(Mi.M.cine||isOpen())return;if(n===2&&H.hero==='thor')tornado();else if(n===4&&opener())portal();else H.press('s'+n)}
/** where portals can lead: realms only, never another place in the city. go() puts you there; a new realm is one more line here and lights up on the World Tree by itself */
let left=null;/* where in the city the last portal was opened on the ground: the way to Midgard leads back there */
const at=k=>P.buildings.find(b=>b.special===k);
const GATES=[{name:'Asgard, before the fall',realm:'asgard',state:0,go:()=>toAsgard(0)},{name:'Asgard, fallen',realm:'asgard',state:1,go:()=>toAsgard(1)},{name:'Valhalla, the day of battle',realm:'valhalla',node:'asgard',say:'Odin\'s hall in Asgard, where the bravest of the fallen fight and feast.',state:0,go:()=>toValhalla(0)},{name:'Valhalla, the night of the feast',realm:'valhalla',node:'asgard',say:'Odin\'s hall in Asgard, where the bravest of the fallen fight and feast.',state:1,go:()=>toValhalla(1)},{name:'Jotunheim, in the storm',realm:'jotunheim',state:0,go:()=>toJotunheim(0)},{name:'Jotunheim, under the northern lights',realm:'jotunheim',state:1,go:()=>toJotunheim(1)},{name:'Vanaheim, a summer day',realm:'vanaheim',state:0,go:()=>toVanaheim(0)},{name:'Vanaheim, a golden evening',realm:'vanaheim',state:1,go:()=>toVanaheim(1)},{name:'Alfheim, a rose-coloured dusk',realm:'alfheim',state:0,go:()=>toAlfheim(0)},{name:'Alfheim, under the stars',realm:'alfheim',state:1,go:()=>toAlfheim(1)},{name:'Helheim, the long dusk',realm:'helheim',state:0,go:()=>toHelheim(0)},{name:'Helheim, the dead of night',realm:'helheim',state:1,go:()=>toHelheim(1)},{name:'Muspelheim, under the storm',realm:'muspelheim',state:0,go:()=>toMuspelheim(0)},{name:'Muspelheim, a night of embers',realm:'muspelheim',state:1,go:()=>toMuspelheim(1)},{name:'Niflheim, in the driven snow',realm:'niflheim',state:0,go:()=>toNiflheim(0)},{name:'Niflheim, the violet hour',realm:'niflheim',state:1,go:()=>toNiflheim(1)},{name:'the Moon',realm:'moon',go:()=>Sp.land('moon')},{name:'the Sun',realm:'sun',go:()=>Sp.land('sun')},{name:'Midgard',realm:'earth',go:()=>drop(...left||[P.ax(5)-12.6,P.S[13].z+13,null,0])}];
/** the realms: name, file, the box its far shadow covers, the part of it that the map shows, and the colour round it. A new realm: a line here, one in GATES, and its picture in portal.js */
const RL={asgard:{name:'Asgard',file:()=>import('./asgard.js'),box:{c:[ASGARD_X,0,-90],x:[ASGARD_X-360,ASGARD_X+250],y:[-40,270],z:[-540,390]},ap:{x0:-385,z0:-545,w:648,h:940},sea:'#46536b'},
 jotunheim:{name:'Jotunheim',file:()=>import('./jotunheim.js'),box:{c:[6380,0,-60],x:[6090,6600],y:[-45,175],z:[-540,470]},ap:{x0:-392,z0:-562,w:717,h:1040},sea:'#2b3644'},
 vanaheim:{name:'Vanaheim',file:()=>import('./vanaheim.js'),box:{c:[9600,0,-45],x:[9340,9870],y:[-6,100],z:[-330,240]},ap:{x0:-263,z0:-430,w:532,h:771},sea:'#40602f'},
 alfheim:{name:'Alfheim',file:()=>import('./alfheim.js'),box:{c:[12835,0,-20],x:[12560,13110],y:[-6,115],z:[-280,240]},ap:{x0:-230,z0:-404,w:530,h:768},sea:'#3f5a4c'},
  helheim:{name:'Helheim',file:()=>import('./helheim.js'),box:{c:[15800,0,-60],x:[15490,16110],y:[-6,110],z:[-385,265]},ap:{x0:-300,z0:-495,w:600,h:870},sea:'#2f2a3d'},
 muspelheim:{name:'Muspelheim',file:()=>import('./muspelheim.js'),box:{c:[19000,0,-60],x:[18690,19310],y:[-40,130],z:[-385,265]},ap:{x0:-300,z0:-495,w:600,h:870},sea:'#2a1d1c'},
 niflheim:{name:'Niflheim',file:()=>import('./niflheim.js'),box:{c:[4700,0,-60],x:[4390,5010],y:[-16,145],z:[-385,265]},ap:{x0:-300,z0:-495,w:600,h:870},sea:'#4f5f6f'},
 /* no realm of its own: Odin's hall, behind the gates in Asgard */valhalla:{name:'Valhalla',file:()=>import('./valhalla.js'),box:{c:[25600,0,-60],x:[25290,25910],y:[-6,150],z:[-385,265]},ap:{x0:-300,z0:-495,w:600,h:870},sea:'#6d5a30'}};
/** Asgard is fetched and built in small portions while the game goes on (realm.js): from the moment Freya is picked, or when it is asked for */
function getRealm(id){Score.prepare(id);const r=RL[id];return r.job||=(async()=>{const m=await r.file();m.init(scene,cam,{drop:(...a)=>drop(...a),shadow:()=>farShadow(R,m.group,m.noSun||new Set(),r.box),lights:q=>{if(q)R.shadowMap.needsUpdate=true},veil:()=>Sfx.cue('air',.4,.6)});r.realm={name:id,sky:m.X.sky,ground:m.ground,step:m.step,say:m.say,leave(){m.leave();shadeCity=1;labelCity();places()}};const rt=shot?.rt??null;await warm(R,scene,cam,Po.group,rt);await m.load(R,()=>{},rt);if((shot?.rt??null)!==rt)await shaders(R,scene,cam,m.group,shot?.rt??null);Pe.alsoScare(m.scare);/* its map is drawn now, not in the first moment there */await breath();asMap(r,m);await breath();r.m=m;if(id==='asgard')self.G.As=As=m;else self.G[{vanaheim:'Va',alfheim:'Al',helheim:'He',muspelheim:'Ms',jotunheim:'Jo',niflheim:'Ni',valhalla:'Vh'}[id]]=m;return m})().catch(e=>{console.error(e.stack);r.job=null;throw e})}const getAsgard=()=>getRealm('asgard');
let shadeCity=0,back=null;
function enterRealm(id){if(Sp.S.mode===4&&Sp.S.on===id)return;const r=RL[id],m=r.m;if(Sp.S.mode)Sp.reset();Sp.realm(r.realm);Score.arrive(id);m.enter(L);shadeCity=0;Po.home({...m.HOME,realm:id,look:id==='valhalla'&&via?Po.REALM.asgard:Po.REALM.earth,go:()=>{if(id==='valhalla'&&via){toRealm('asgard',null,'gates');return}const b=back||[P.ax(5)-12.6,P.S[13].z+13,null,0];drop(...b)}});$('#time b').textContent=m.STATES[m.S.state];places();R.shadowMap.needsUpdate=true}
/** sets you down in a realm. s: which of its states (Asgard: 0 before the fall, 1 fallen, 2 healing; Jotunheim: 0 storm, 1 northern lights); to: a named place there */
function toRealm(id,s,to='landing'){const m=RL[id].m;if(!inAs()&&!Sp.S.mode&&!pl.up&&!pl.ride&&!pl.under)back=[pl.x,pl.z,pl.y+.05,pl.yaw+Math.PI];if(s!=null)m.set(s,true);const [x,y,z,a]=m.spots[to];drop(m.OX+x,z,y+.02,a,id)}
const toAsgard=(s,to)=>toRealm('asgard',s,to),toJotunheim=(s,to)=>toRealm('jotunheim',s,to),toVanaheim=(s,to)=>toRealm('vanaheim',s,to),toAlfheim=(s,to)=>toRealm('alfheim',s,to),toHelheim=(s,to)=>toRealm('helheim',s,to),toMuspelheim=(s,to)=>toRealm('muspelheim',s,to),toNiflheim=(s,to)=>toRealm('niflheim',s,to),toValhalla=(s,to)=>{via=false;toRealm('valhalla',s,to)};
/** the gates of Valhalla in Asgard. Before the fall and while it heals they open for everyone who comes near; in the fallen city they are shut and give way only to Odin, Thor and Freya. via: you came through them, so Valgrind leads back to them */
let via=false,barred=0;const GODS=['odin','thor','freya'];
function gates(dt){const m=RL.asgard.m;if(!m||Sp.S.mode!==4||Sp.S.on!=='asgard'){Po.door(null);barred=0;return}const g=m.GATE_V,v=RL.valhalla,d=Math.hypot(pl.x-g.x,pl.z-g.z),low=m.S.state===1,may=!low||GODS.includes(H.hero==='loki'?/* a borrowed face will do */Lk.face():H.hero);if(!self.__shots&&d<400&&!v.job)getRealm('valhalla').catch(()=>{});
 const k=m.gateStep(dt,may&&!!v.m&&!Mi.M.on&&d<(low?22:80));Po.door(k>.45?{...g,realm:'asgard',look:Po.REALM.valhalla,go:()=>{via=true;toRealm('valhalla',null)}}:null);if(!may&&d<10&&!barred){barred=1;D.toast('The gates of Valhalla are barred. They still know Odin, Thor and Freya.')}else if(d>30)barred=0}
/** those who open portals: Freya shoots one open, Odin cuts one with his spear, Loki draws one in green fire */
const opener=()=>H.hero==='freya'||H.hero==='odin'||H.hero==='loki';
/** the Allfather needs no ground: in the air, over water and in space he stops where he is and cuts the door in front of him */
const aloft=()=>H.hero==='odin'&&(pl.fly||!pl.ground||pl.swim),place=()=>aloft()?Po.airSpot():Po.spot();
function hover(){if(!aloft())return;if(pl.swim){pl.swim=false;pl.y+=1.2}pl.fly=true;pl.ground=false;pl.vx=pl.vy=pl.vz=0}
function portal(){if(!opener()||Mi.M.cine||isOpen())return;/* one stands open: the same button closes it, wherever they are */if(Po.open()){arms.call=.35;Po.shut();return}if(Mi.M.on){D.toast('Finish or leave the mission first.');return}if(pl.up||pl.indoor||pl.under||pl.ride){D.toast(H.cur().name+' needs open sky to open a portal.');return}if(H.st.hold){D.toast('Put it down first.');return}if((!pl.ground||pl.swim)&&H.hero!=='odin'){D.toast(H.cur().name+' has to stand on firm ground to open a portal.');return}
 const w=Po.here();$('#act').hidden=true;document.exitPointerLock?.();for(const k in key)key[k]=0;Yg.open({title:'Choose a realm',here:w,gates:GATES,closed:lock,choose:g=>{hover();const s=place();if(!s){D.toast('There is no room for a portal here.');return}if(w==='earth'&&pl.ground&&!pl.swim)left=[pl.x,pl.z,pl.y+.05,pl.yaw];const loose=()=>(H.hero==='odin'?Od:H.hero==='loki'?Lk:Fr).gate([s.x,s.y+1.6,s.z],()=>Po.start(s,g,H.hero==='loki'));const r=RL[g.realm];if(!r||r.m){if(r&&g.state!=null)r.m.set(g.state,true);loose();return}D.toast(H.cur().name+' is finding the way to '+r.name+'.');pace.now=true;getRealm(g.realm).finally(()=>{pace.now=false}).then(()=>{if(!opener()||Mi.M.on||!pl.ground&&H.hero!=='odin'||pl.up||pl.ride)return;hover();const q=place();if(!q)return;Object.assign(s,q);if(g.state!=null)r.m.set(g.state,true);loose()},()=>D.toast(r.name+' did not answer. Try again.'))}})}
Po.init({toast:D.toast,rumble:D.rumble,drop:(...a)=>drop(...a),busy:()=>!!Mi.M.on,/* a blow or a leap at an enemy does not carry him home, only his own steps do */swept:()=>{if(!Mi.M.ev?.realm)return false;if(Mi.M.hurt>0||Me.busy())return true;const n=H.foes.some(f=>!f.dead&&f.dist(pl.x,pl.y+1,pl.z)<8);if(n)D.toast('Get clear of them first, then you can go home.');return n},letGo:()=>H.press('tri'),moved:()=>{H.st.climb=H.st.hoist=H.st.zip=null;H.st.glide=false;Fr.S.cats=0;Od.S.call=0;first=false}});
/** Thor with or without his hammer */
function armed(){if(H.hero==='odin'){self_();return}if(H.hero!=='thor'||Mi.M.cine)return;Th.hammer(!H.st.hammer);D.toast(H.st.hammer?'Thor has his hammer.':'Thor fights without his hammer.');try{localStorage.setItem('shc-hammer',H.st.hammer?'1':'0')}catch{}kit()}
/** Thor's tornado */
function tornado(){if(H.hero==='thor'&&!Mi.M.cine)Wi.call()}
function sky(){if(H.hero==='vigil'){if(!Mi.M.cine&&!isOpen())Mo.call();return}if(H.hero==='magic'){if(!Mi.M.cine)H.press('call');return}if(H.hero==='freya'&&!Mi.M.cine){Fr.call();return}if(H.hero==='odin'&&!Mi.M.cine){Od.call();return}if(H.hero!=='thor'||Mi.M.cine)return;D.toast(We.next()+'.');Th.call();kit()}
// ---- choosing who to be ----
const KEYS={drive:['W A S D','Left stick'],dodge:['C','Circle'],jump:['Space','X'],boost:['Shift','L3'],melee:['Q','Square'],tri:['E','Triangle'],a3:['R','R1'],fire:['Left mouse','R2'],aim:['Right mouse','L2'],call:['B','D-pad up'],self:['F','D-pad down'],s1:['Z','L1 + Square'],s2:['X','L1 + Triangle'],s3:['G','L1 + Circle'],s4:['V','L1 + X']};
/** which of Sigil's spells has this place in the layout */const spellOn=k=>(H.hero==='magic'?Sg.SPELLS:H.hero==='speed'?Bn.POWERS:H.hero==='hela'?Hl.POWERS:H.hero==='loki'?Lk.POWERS:H.hero==='vigil'?Gd.GADGETS:[]).find(s=>s.verb===k)?.id;let early=0;
// ---- heroes are made ready before they are picked: a new body, its pictures and its effects take a graphics card up to seconds, and the game would stand still ----
/** what each hero has besides his body; gives back what has to be drawn once */
let stormy=0;function storms(){if(stormy)return;stormy=1;We.prepare();if(!self.__shots)warm(R,scene,cam,We.group,shot?.rt??null,()=>true).catch(()=>{})}const storm=()=>{if(stormy)return[];stormy=1;We.prepare();return[We.group]},GEAR={thor:async()=>[(await Th.load()).g,Th.extra,...storm()],freya:async()=>{const q=await Fr.load();return[q?.bow,q?.quiver,...Fr.gear(),Fr.extra]},odin:async()=>{const q=await Od.load();Od.prepare();return[q?.g,Od.extra,...storm()]},magic:async b=>{Sg.rehearse(b);return[Sg.extra]},speed:async b=>{Bn.rehearse(b);return[Bn.extra]},vigil:async()=>{Gd.prepare();return[Gd.extra]},hela:async b=>Hl.rehearse(b),loki:async b=>Lk.rehearse(b)};
const dressed=new Set(),dressing={};let asked=null;
async function dress(k){const low=()=>k!==waiting();await comic(k);await breath(low);const B0=parts(k),L=[...B0,...await GEAR[k]?.(B0.length?B0:undefined)||[]].filter(Boolean),rt=()=>shot?.rt??null;
 for(const o of L){if(o.parent===scene){await warm(R,scene,cam,o,rt(),low);continue}if(o.parent)continue;/* he is wearing it */const g=new T.Group();g.visible=false;g.add(o);scene.add(g);try{await warm(R,scene,cam,g,rt(),low)}finally{scene.remove(g);if(o.parent===g)g.remove(o)}}}
const ready=k=>dressed.has(k)||(dressing[k]||=dress(k).catch(e=>console.warn('getting ready',k,e.message)).then(()=>{dressed.add(k)}));
/** all of them, one after the other, from the title screen on: first whoever is being played */
pace.deferBackground=()=>playing&&(paused()||pl.speed>1||Mo.S.on||pl.fly||Mi.M.on);
// Finish the terrain texture while the driver is compiling the scene.
async function prepareSky(){
  while(!bakeMoon(16))await new Promise(r=>setTimeout(r,0));
}

async function warmStreet(){
  // These pooled skins and uniform decals are created on demand as a patrol
  // enters view. Exercise the actual skinned materials before the first ride.
  await Thg.load();
  if(!Thg.ready())return;
  const group=new T.Group();
  group.visible=false;
  scene.add(group);
  try{
    for(const name of ['cop','terror'])group.add(Thg.person(name));
    await warm(R,scene,cam,group,shot.rt);
  }finally{
    scene.remove(group);
    for(const person of [...group.children]){
      group.remove(person);
      person.dispose();
    }
  }
}
async function dressAll(){const rt=()=>shot?.rt??null;/* sparks, rings and lightning, which everybody uses */for(const g of[F.group,Li.group])await warm(R,scene,cam,g,rt(),()=>true).catch(()=>{});{/* the glowing balls that enemies throw */const g=new T.Group();g.visible=false;g.add(new T.Mesh(new T.SphereGeometry(.1,6,4),Mi.glow(6,1.4,.2)));scene.add(g);await warm(R,scene,cam,g,rt(),()=>true).catch(()=>{});scene.remove(g)}await ready(H.hero);for(const k of[H.hero,...H.ORDER])if(!H.HERO[k].locked){await gateFree();while(pace.deferBackground()&&k!==waiting())await new Promise(r=>setTimeout(r,250));await ready(k)};loadComic()}
const waiting=()=>asked||H.hero;
function kit(){if(H.hero==='thor'||H.hero==='odin')storms();if(opener())Yg.load();if(opener()&&!early&&!self.__shots)early=setTimeout(()=>getAsgard().then(gateFree).then(()=>opener()&&getRealm('jotunheim')).then(gateFree).then(()=>opener()&&getRealm('vanaheim')).then(gateFree).then(()=>opener()&&getRealm('alfheim')).then(gateFree).then(()=>opener()&&getRealm('helheim')).then(gateFree).then(()=>opener()&&getRealm('muspelheim')).then(gateFree).then(()=>opener()&&getRealm('niflheim')).then(gateFree).then(()=>opener()&&getRealm('valhalla')).catch(()=>{early=0}),2500);const h=Mo.S.on?{...H.cur(),keys:Mo.KEYS}:H.cur(),e=$('#kit');e.querySelector('b').textContent=h.name;const ks=h.keys.filter(x=>/^s\d/.test(x[0])).sort((a,b)=>a[0]<b[0]?-1:1);let nk=0;e.querySelector('div').replaceChildren(...h.keys.map(x=>/^s\d/.test(x[0])?ks[nk++]:x).map(([k,t,own])=>{const r=document.createElement('p'),a=document.createElement('kbd'),b=document.createElement('kbd');a.className='k';a.textContent=(own||KEYS[k])[0];b.className='p';b.textContent=(own||KEYS[k])[1];if(/^s\d/.test(k)){r.className='s';/* while L1 is held only the button and a few words are shown */const u=document.createElement('u'),s=document.createElement('span'),e=document.createElement('em');u.textContent='L1 + ';b.replaceChildren(u,KEYS[k][1].slice(5));s.textContent=t;e.textContent=t.split(/[,:.]| hold | from his /)[0];r.append(a,b,s,e,document.createElement('i'))}else r.append(a,b,t,document.createElement('i'));r.dataset.k=spellOn(k)||k;return r}));{const S=h.keys.filter(x=>/^s\d/.test(x[0]));if(S.length){const r=document.createElement('p'),b=document.createElement('kbd');r.className='more';b.className='p';b.textContent='Hold L1';r.append(b,'Special powers');e.querySelector('div').append(r)}e.dataset.any=S.length?1:''}for(const k of['melee','tri','a3','fire','aim','s1','s2','s3','s4']){const q=h.keys.find(x=>x[0]===k),n=$(k==='fire'?'#bFire':k==='aim'?'#bAim':'#b_'+k);n.hidden=!q;if(q)n.textContent=k==='melee'?'Fight':(q[1].replace(/^Hold (to|for) (a |the )?/,'').split(/,|\. |: | or | from /)[0]).replace(/^./,c=>c.toUpperCase())}const gk=KEYS.tri,g=$('#grab');g.children[0].textContent=gk[0];g.children[1].textContent=gk[1];for(const c of document.querySelectorAll('[data-hero]'))c.setAttribute('aria-pressed',c.dataset.hero===H.hero);$('#bUp').textContent=h.fly?'Up':'Jump';$('#bFly').hidden=!h.fly&&!h.tall;$('#bSky').hidden=Mo.S.on||H.hero!=='thor'&&H.hero!=='magic'&&H.hero!=='vigil'&&!opener();$('#bHam').hidden=H.hero!=='thor'&&H.hero!=='odin'&&H.hero!=='magic'&&H.hero!=='speed';$('#bPort').hidden=!opener();$('#bHam b').textContent=H.hero==='odin'?Od.rune().name:H.hero==='magic'?'Spirit form':H.hero==='speed'?'Phase':H.st.hammer?'With hammer':'No hammer';$('#bSky b').textContent=H.hero==='vigil'?'Call the motorcycle':H.hero==='freya'?'Call the cats':H.hero==='odin'?'Send the ravens':H.hero==='magic'?'Mirror selves':We.MODES[We.now.mode].name;$('#bDn').hidden=!h.fly&&!Mo.S.on}
// ---- missions ----
const mv=new T.Vector3();let goKind=null,goOn=false;
function brief(o={}){if(Mi.M.on&&Mi.M.kind&&!o.head){const q=Mi.LIST[Mi.M.kind];o={head:q.title,text:q.brief,tip:q.tip,kind:Mi.M.kind}}document.exitPointerLock?.();if(!Mi.LIST[H.hero]&&!o.kind)o={...o,kind:'fight'};const k=o.kind||H.hero,L=Mi.LIST[k],on=Mi.M.on,b=$('#brief');b.querySelector('h2').textContent=o.head||L.title;b.querySelector('p').textContent=o.text||L.brief;b.querySelector('p+p').textContent=o.tip??L.tip;goKind=o.kind||null;goOn=!!o.cont;$('#mFight').hidden=on||!!o.kind;$('#mLoki').hidden=on||!!o.kind||H.hero==='loki';$('#mStory').hidden=on||!!o.kind||H.hero!=='power';$('#mThor').hidden=$('#mOpen').hidden=$('#mStory').hidden;$('#mCall').hidden=on||!!o.kind||!!Mi.M.ev;$('#mGo').textContent=o.go||(on?'Start again':'Start mission');$('#mEnd').hidden=!on;b.querySelector('.close').textContent=on?'Keep playing':'Back to the city';b.hidden=false}
$('#mGo').onclick=()=>{$('#brief').hidden=true;pl.ride=null;D.pad.boost=false;if(goOn)Br.again();goOn=false;Mi.start(H.hero,goKind);lock()};$('#mFight').onclick=()=>{goKind='fight';$('#mGo').click()};$('#mLoki').onclick=()=>{goKind='loki';$('#mGo').click()};$('#mOpen').onclick=()=>{goKind='opening';$('#mGo').click()};$('#mStory').onclick=()=>{goKind='bridge';$('#mGo').click()};$('#mThor').onclick=()=>{goKind='bridge';Br.skip();$('#mGo').click()};$('#mCall').onclick=()=>{$('#brief').hidden=true;if(!Ev.call())D.toast('Go outside first.');lock()};$('#mEnd').onclick=()=>{$('#brief').hidden=true;Mi.stop();lock()};$('#bMission').onclick=()=>brief();
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');let best={};try{best=JSON.parse(localStorage.getItem('shc-best')||'{}')}catch{}
Mi.init({daylight:missionLight,drop:(...a)=>drop(...a),toDoor:b=>toDoor(b),rumble:D.rumble,kit:()=>kit(),warm:async g=>{if(self.__shots)return;scene.add(g);try{await warm(R,scene,cam,g,shot?.rt??null)}finally{scene.remove(g)}},ask:(...a)=>ask(...a),toast:D.toast,storms,won:(k,t,kind)=>{Mu.result(true);if(kind==='opening'){for(const q in key)key[q]=0;brief({head:'The old warehouse',kind,text:'He used to come here when he was a boy, when nobody was supposed to.',tip:'What he remembers when he opens that door is the next chapter. It is not built yet.',go:'Play it again'});return}if(kind==='bridge'){for(const q in key)key[q]=0;brief({head:Br.S.lost?'He is gone':'The bridge holds',kind,text:Br.report(),tip:Br.S.lost?'Nobody could have won that one. The story goes on from here.':'Atlas keeps what he learned. Play it again to choose the other lesson.',go:'Play it again'});return}const id=k+(kind||''),was=best[id],rec=!was||t<was;if(rec){best[id]=t;try{localStorage.setItem('shc-best',JSON.stringify(best))}catch{}}for(const q in key)key[q]=0;brief({head:'Mission complete',kind,text:Mi.LIST[kind||k].title+' done in '+mmss(t)+'.'+(rec&&was?' Your best yet.':was&&!rec?' Your best is '+mmss(was)+'.':''),tip:'Every hero has a mission of their own, and the street fight is open to all of them.',go:'Play it again'})},lost:(k,m,kind)=>{Mu.result(false);for(const q in key)key[q]=0;brief({head:'Mission failed',text:m,kind,tip:Mi.LIST[kind||k].tip,go:'Try again'})}});
{const e=$('#o_home');e.value=Ho.show.on?'1':'0';e.onchange=()=>Ho.setShow(e.value==='1')}Ho.icon($('#hearth canvas').getContext('2d'),24,25,17);Pol.init({toast:D.toast,hunt:Ev.hunt});War.init({toast:D.toast,rumble:D.rumble});Ev.init({drop:(...a)=>drop(...a),rumble:D.rumble,toast:D.toast});{const e=$('#evs'),say=()=>{const t=$('#evn').textContent=Ev.LEVELS[+e.value].name;e.setAttribute('aria-valuetext',t)};e.value=Ev.level();say();e.oninput=()=>{Ev.set(+e.value);say()}}
/** seconds until each of Sigil's spells can be cast again, and the violet edge of the world while she is out of her body */
function spellHud(){const e=$('#veil');e.hidden=!pl.ghost||isOpen();const wt=H.hero==='magic'?Sg.S.wait:H.hero==='speed'?Bn.S.wait:H.hero==='hela'?Hl.S.wait:H.hero==='loki'?Lk.S.wait:H.hero==='vigil'?Gd.S.wait:null;if(!wt)return;for(const r of document.querySelectorAll('#kit [data-k]')){const w=wt[r.dataset.k];if(w===undefined)continue;const t=w>0?Math.ceil(w)+' s':'';if(r.lastChild.textContent!==t){r.lastChild.textContent=t;r.classList.toggle('wait',w>0)}}}
/** while L1 is held the list of buttons in the corner shows the four special powers instead */
function slotCard(on){document.body.classList.toggle('slots',!!on)}
let bigT=0;function missionHud(dt){lockHud();spellHud();{const c=Me.combo,e=$('#combo');e.hidden=c.n<2||isOpen();if(!e.hidden){const t=c.n+' hits';if(e.textContent!==t){e.textContent=t;e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}e.style.opacity=clamp(c.t*2,0,1)}const b=$('#heat'),v=c.charge||(H.hero==='power'?H.beam.heat:H.hero==='freya'?Fr.S.charge:H.hero==='magic'?Sg.left():H.hero==='speed'?Bn.left():H.hero==='hela'?Hl.left():H.hero==='loki'?Lk.left():H.hero==='odin'?Od.S.charge||(Od.S.power<.97?Od.S.power:0):0);b.hidden=v<.02||isOpen();if(!b.hidden){b.firstChild.style.width=v*100+'%';b.classList.toggle('low',H.beam.out||H.hero==='odin'&&!c.charge&&!Od.S.charge)}}const m=Mi.M,ev=m.ev,on=!!(m.on||ev)&&!isOpen();storyHud(m,on);const soft=!!ev&&!ev.hot&&ev.t>12;$('#goal').hidden=!on;$('#goal').classList.toggle('soft',soft);$('#hp').hidden=!on||!!ev&&!ev.hot&&m.hp>99;{const w=$('#way');const s=!on&&!isOpen()&&playing?Sp.mark(mv,cam):null;w.classList.toggle('soft',soft&&!s);w.hidden=!(on&&m.mark)&&!s;if(s)way(s)}if(m.big){$('#big').textContent=m.big;m.big=null;bigT=2.6}bigT-=dt;$('#big').hidden=bigT<=0||isOpen();$('#hurt').style.opacity=on?clamp(m.hurt*1.2+(m.hp<35?.35:0),0,.8):0;if(!on)return;
  const g=$('#goal'),set=(e,t)=>{if(e.textContent!==t)e.textContent=t};set(g.children[0],m.goal);g.children[0].hidden=!m.goal;const c=g.children[1];c.hidden=m.left==null;if(m.left!=null){set(c,(m.leftName?m.leftName+' ':'')+(m.left<10?m.left.toFixed(1)+' s':mmss(m.left)));c.classList.toggle('low',m.left<10)}const p=g.children[2];p.hidden=!m.pips;if(m.pips)set(p,(m.pipName?m.pipName+' ':'')+m.pips[0]+' of '+m.pips[1]);{const h=$('#how');h.hidden=!m.how;if(m.how)set(h,m.how)}const b=g.children[3];b.hidden=!m.boss;if(m.boss){set(b.children[0],m.boss.name);b.children[1].hidden=!!m.boss.bare;b.classList.toggle('bare',!!m.boss.bare);b.children[1].firstChild.style.width=clamp(m.boss.f.hp/m.boss.f.max,0,1)*100+'%'}$('#hp i').style.width=clamp(m.hp,0,100)+'%';
  if(m.mark){mv.copy(m.mark);mv.y+=2.4;way(Math.round(mv.distanceTo(cam.position)*3.281)+' ft')}}
/** the bars of the story missions: the Field and how hard it is pushed, the guard of the big one, the bridge; and who is talking */
let talkWas='';function storyHud(m,on){const f=Fd.S,e=$('#field'),d=$('#deck'),t=$('#talk'),g=$('#guard'),w=(q,v)=>{q.style.width=clamp(v,0,1)*100+'%'};e.hidden=!f.on||!on&&!(playing&&H.hero==='power'&&(f.up||f.charge>0||f.broken>0));$('#mode').style.visibility=e.hidden||!on?'':'hidden';if(!e.hidden){w(e.querySelector('i'),f.charge/100);w(e.querySelector('u'),f.load/100);e.classList.toggle('full',f.charge>=Fd.TUNE.least);e.classList.toggle('out',f.broken>0)}d.hidden=!on||!m.deck;if(!d.hidden){w(d.querySelector('i'),m.deck.v);const n=m.deck.name||'Bridge';if(d.firstChild.textContent!==n)d.firstChild.textContent=n;d.classList.toggle('out',!!m.deck.name);d.classList.toggle('low',!m.deck.name&&(m.deck.v<.32||m.deck.over))}g.hidden=!m.boss||m.boss.guard==null;if(!g.hidden){w(g.firstChild,m.boss.guard);g.classList.toggle('open',!!m.boss.open)}const k=on&&m.talk||!isOpen()&&!m.on&&playing&&Pol.S.say;t.hidden=!k;if(k&&talkWas!==k.text){talkWas=k.text;t.children[0].textContent=k.who;t.children[1].textContent=k.text}}
/** brackets around the enemy the vigilante's guns are locked on */
let lockWas=null;function lockHud(){const e=$('#lock'),f=playing&&!isOpen()?H.lock.f:null;let show=false;if(f){mv.set(f.p.x,f.p.y+(f.eye||0),f.p.z);const D=mv.distanceTo(cam.position);mv.project(cam);show=mv.z<1&&Math.abs(mv.x)<1&&Math.abs(mv.y)<1;if(show){const s=clamp((f.kind==='soldier'?.95:Math.min(f.R,5)*1.1)/D/Math.tan(cam.fov*Math.PI/360)*innerHeight/2,16,innerHeight*.3);e.style.width=e.style.height=s*2+'px';e.style.left=(mv.x*.5+.5)*innerWidth-s+'px';e.style.top=(.5-mv.y*.5)*innerHeight-s+'px';e.querySelector('u').style.width=clamp(f.hp/f.max,0,1)*100+'%'}}if(f!==lockWas){lockWas=f;e.classList.remove('new');if(f){void e.offsetWidth;e.classList.add('new')}}e.hidden=!show}
function way(text){{const w=$('#way');mv.project(cam);let x=mv.x,y=mv.y;if(mv.z>1){x=-x;y=-1}const e=Math.max(Math.abs(x)/.9,Math.abs(y)/.72);w.classList.toggle('off',e>1);if(e>1){x/=e;y/=e}w.style.transform=`translate(${(x*.5+.5)*innerWidth}px,${(.5-y*.5)*innerHeight}px)`;if(w.lastChild.textContent!==text)w.lastChild.textContent=text}}
function pickHero(k,now){if(H.HERO[k].locked){D.toast(H.HERO[k].name+' cannot be chosen now.');return}if(Mi.M.on&&k!==H.hero){D.toast('Leave the mission first to change hero.');return}/* whoever came through a portal can stand there; only fliers can be up in space */const down=(Sp.S.mode===3||inAs()&&!pl.fly)&&pl.ground&&!pl.fly||inAs();if(!down&&!H.SPACERS.includes(k)&&(Sp.S.mode>1||Sp.S.mode&&pl.y>3500)){D.toast('Only Atlas, Thor and Odin can be up here.');return}if(!down&&Sp.S.mode&&!H.HERO[k].fly){D.toast('Only a hero who flies can be up here.');return}/* not ready yet: he stays who he is for that moment, and the game goes on */if(k!==H.hero&&!now&&!self.__shots&&style.comic&&!dressed.has(k)){asked=k;D.toast(H.HERO[k].name+' is on the way.');for(const c of document.querySelectorAll('[data-hero]'))c.setAttribute('aria-pressed',c.dataset.hero===k);Promise.race([ready(k),new Promise(r=>setTimeout(r,40000))]).then(()=>{if(asked===k){asked=null;pickHero(k,true)}});return}asked=null;if(k!==H.hero)H.choose(k,!playing);kit()}
for(const q of['#cards','#who div'])$(q).replaceChildren(...H.ORDER.map(k=>{const e=document.createElement('button'),b=document.createElement('b'),t=document.createElement('span');e.dataset.hero=k;b.textContent=H.HERO[k].name;t.textContent=H.HERO[k].line;e.append(b,t);e.onclick=()=>{pickHero(k);if(playing){$('#who').hidden=true;lock()}};return e}));
try{if(localStorage.getItem('shc-hammer')!=='0')Th.hammer(true,true)}catch{}
try{style.comic=localStorage.getItem('shc-suit')!=='stand-in'}catch{}
const suit=()=>{for(const b of document.querySelectorAll('.suit'))b.textContent='Hero looks: '+(style.comic?'comic suits':'stand-ins')};suit();
for(const b of document.querySelectorAll('.suit'))b.onclick=()=>{setLook(!style.comic);suit();try{localStorage.setItem('shc-suit',style.comic?'comic':'stand-in')}catch{}if(style.comic)loadComic()};
$('#bHam').onclick=self_;$('#bPort').onclick=portal;$('#bHero').onclick=()=>{document.exitPointerLock?.();$('#who').hidden=false};
// ---- maps ----
const MP={x0:-2080,z0:-1020,w:4080,h:2030},big=document.createElement('canvas');big.width=MP.w;big.height=MP.h;
/** Brickhaven and the bridge to it, under the houses that drawMap() puts on */
function isleMap(c){const J=P.isle;c.fillStyle='#5f6f4c';c.beginPath();for(let z=J.Z0;z<=J.Z1;z+=8)c.lineTo(J.west(z),z);for(let z=J.Z1;z>=J.Z0;z-=8)c.lineTo(J.east(z),z);c.fill();c.lineWidth=7;c.strokeStyle='#96604a';c.stroke();c.fillStyle='#8a857a';c.fillRect(J.west(620)+2,J.DOCK.z0,64,J.DOCK.z1-J.DOCK.z0);c.fillStyle='#2c2f33';c.fillRect(P.ax(6),302-9.5,J.BX[1]-P.ax(6),19);for(let i=0;i<J.NB;i++)c.fillRect(J.BX[i]-J.ROAD,J.S[0].z-5,J.ROAD*2,J.S[J.NR].z-J.S[0].z+10);for(let j=0;j<=J.NR;j++)for(let k=0;k<J.NB-1;k++)if(J.strAt(j,k))c.fillRect(J.BX[k],J.S[j].z-J.S[j].road,J.BX[k+1]-J.BX[k],J.S[j].road*2)}
/** Blackwater Island: woods, rock, the yard, the prison and the roads */
function blackMap(c){const K=P.black;/* Cannon Woods, in Brickhaven */c.fillStyle='#3f6a34';c.beginPath();c.moveTo(1872,-168);c.lineTo(1872,-506);for(let z=-506;z<=-168;z+=20)c.lineTo(P.isle.east(z)-14,z);c.fill();c.beginPath();for(let z=-500;z<=540;z+=8)c.lineTo(K.west(z),z);for(let z=540;z>=-500;z-=8)c.lineTo(K.east(z),z);c.fillStyle='#4a5a38';c.fill();c.lineWidth=7;c.strokeStyle='#a39474';c.stroke();const r=(q,f)=>{c.fillStyle=f;c.fillRect(q[0],q[1],q[2]-q[0],q[3]-q[1])};r([-1790,-392,-1490,-150],'#8a8478');r([-1622,101,-1245,422],'#77736b');r([-1856,190,-1694,336],'#66645c');c.lineWidth=4;c.strokeStyle='#d9d2c0';c.strokeRect(-1790,-392,300,242);r([K.DRY.x0,K.DRY.z0,K.DRY.x1,K.DRY.z1],'#3a3a38');r([-1431,208,-1281,232],'#8a4a3a');c.fillStyle='#aaa698';c.beginPath();c.arc(-1775,300,19,0,7);c.fill();c.lineCap='round';for(const q of K.ROADS){c.strokeStyle=q.dirt?'#8a7c60':'#2c2f33';c.lineWidth=q.w*2+(q.dirt?0:2);c.beginPath();for(const p of q.l)c.lineTo(...p);c.stroke()}c.setLineDash([10,14]);c.lineWidth=3;c.strokeStyle='#cfe0ea';c.beginPath();for(const p of Fe.line())c.lineTo(...p);c.stroke();c.setLineDash([])}
function drawMap(){const c=big.getContext('2d');c.translate(-MP.x0,-MP.z0);c.fillStyle='#1c3442';c.fillRect(MP.x0,MP.z0,MP.w,2030);isleMap(c);blackMap(c);c.fillStyle='#5f6f4c';c.beginPath();for(let z=P.LZ0;z<=P.LZ1;z+=8)c.lineTo(P.westX(z),z);for(let z=P.LZ1;z>=P.LZ0;z-=8)c.lineTo(P.eastX(z),z);c.fill();c.lineWidth=7;c.strokeStyle='#96604a';c.stroke();c.fillStyle='#96604a';c.fillRect(-526,224,92,156);c.fillStyle='#a08a70';for(const r of P.PIER.rects)c.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);for(const z of[436,492]){c.fillRect(-606,z-1.5,88,3);for(let i=0;i<7;i++)c.fillRect(-602+i*11,z-14.5,1.6,29)}c.fillStyle='#4f7a6c';c.fillRect(-496,232,25,50);c.fillRect(-496,322,25,50);c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.arc(-742,302,14,0,7);for(let i=0;i<8;i++){c.moveTo(-742,302);c.lineTo(-742+14*Math.cos(i*.785),302+14*Math.sin(i*.785))}c.stroke();c.fillStyle='#c23a2e';c.beginPath();c.arc(-628,348,9,0,7);c.arc(-664,348,8,0,7);c.arc(-702,349,5,0,7);c.fill();c.strokeStyle='#e3ddcd';c.lineWidth=3;for(const z of[234,246,256,266]){c.beginPath();c.moveTo(-745,z);c.lineTo(-616,z);c.stroke()}c.fillStyle='#2c2f33';for(let i=0;i<8;i++)for(let r=0;r<P.NR;r++)if(P.aveAt(i,r))c.fillRect(P.ax(i)-10,P.S[r].z-9,20,P.S[r+1].z-P.S[r].z+18);for(let j=0;j<=P.NR;j++)for(let k=0;k<7;k++)if(P.strAt(j,k))c.fillRect(P.ax(k),P.S[j].z-P.S[j].road,122,P.S[j].road*2);
  for(const b of P.blocks){c.fillStyle='#75787a';if(b.polys)for(const p of b.polys){c.beginPath();p.forEach(q=>c.lineTo(...q));c.fill()}else c.fillRect(b.pad[0],b.pad[1],b.pad[2]-b.pad[0],b.pad[3]-b.pad[1]);if(b.d==='square'||b.d==='field'){c.fillStyle='#55743a';c.fillRect(b.x0,b.z0,b.x1-b.x0,b.z1-b.z0);if(b.d==='field'){c.fillStyle='#a0764f';c.save();c.translate(Bk.HOME.x,Bk.HOME.z);c.beginPath();c.moveTo(0,0);c.arc(0,0,46,-Math.PI/2,0);c.fill();c.fillStyle='#55743a';c.fillRect(5,-26,21,21);c.restore()}}}
  c.fillStyle='#55743a';c.fillRect(P.PARK.x0,P.PARK.z0,P.PARK.x1-P.PARK.x0,P.PARK.z1-P.PARK.z0);c.fillStyle='#2a5a70';c.beginPath();c.ellipse(P.LAKE.x,P.LAKE.z,P.LAKE.rx,P.LAKE.rz,0,0,7);c.fill();
  for(const b of P.buildings){c.fillStyle=b.enter?'#e2c892':'#a9a59c';if(b.special)c.fillStyle='#e2643f';if(b.poly){c.beginPath();b.poly.forEach(q=>c.lineTo(...q));c.fill()}else c.fillRect(b.x0+.6,b.z0+.6,b.x1-b.x0-1.2,b.z1-b.z0-1.2)}
  const ln=(p,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();p.forEach(q=>c.lineTo(q[0],q[2]));c.closePath();c.stroke()};ln(Tr.subLine.p,'#4f9bff',6);ln(Tr.skyLines[0].p,'#37e0c8',6);for(const s of Tr.stations){c.fillStyle='#fff';c.strokeStyle=s.line==='sub'?'#1c5fc4':'#0a8f80';c.lineWidth=4;c.beginPath();c.arc(s.x,s.z,9,0,7);c.fill();c.stroke()}}
const mini=$('#mini canvas'),mc=mini.getContext('2d');let mz=1.05;function drawMini(){const w=mini.width;/* the faster he rides, the further it shows */mz=lerp(mz,pl.bike?lerp(1.05,.5,clamp((pl.speed-8)/40,0,1)):1.05,.12);const s=mz;if(inAs()){const {m:As,ap:AP,sea}=RL[Sp.S.on];mc.save();mc.fillStyle=sea;mc.fillRect(0,0,w,w);mc.translate(w/2,w/2);mc.scale(1.3,1.3);mc.rotate(-pl.yaw);mc.translate(As.OX-pl.x,-pl.z);mc.drawImage(asMap(),AP.x0,AP.z0,AP.w,AP.h);mc.restore();arrow(w);return}mc.save();mc.fillStyle='#1c3442';mc.fillRect(0,0,w,w);mc.translate(w/2,w/2);mc.scale(s,s);mc.rotate(-pl.yaw);mc.drawImage(big,MP.x0-pl.x,MP.z0-pl.z);if(Nv.S.shown){mc.translate(-pl.x,-pl.z);Nv.line(mc,9/s)}mc.restore();Ho.onMini(mc,w,s,pl,H.hero);bikeDot(w,s);Nv.onMini(mc,w,s);arrow(w);siteDot(w,s)}
/** where the motorcycle stands */
function bikeDot(w,s){if(!Mo.S.out||Mo.S.on||H.hero!=='vigil')return;const X=(Mo.S.x-pl.x)*s,Z=(Mo.S.z-pl.z)*s,c=Math.cos(-pl.yaw),n=Math.sin(-pl.yaw),x=X*c-Z*n,y=X*n+Z*c,l=Math.hypot(x,y),k=Math.min(1,(w/2-20)/(l||1));mc.fillStyle='#4f8dff';mc.strokeStyle='#0a1020';mc.lineWidth=2;mc.beginPath();mc.arc(w/2+x*k,w/2+y*k,8,0,7);mc.fill();mc.stroke()}
function arrow(w){mc.fillStyle='#fff';mc.strokeStyle='#111';mc.lineWidth=2;mc.beginPath();mc.moveTo(w/2,w/2-11);mc.lineTo(w/2+8,w/2+8);mc.lineTo(w/2,w/2+4);mc.lineTo(w/2-8,w/2+8);mc.closePath();mc.fill();mc.stroke()}
function siteDot(w,s){const e=Mi.M.ev?.site;if(e){const X=(e.x-pl.x)*s,Z=(e.z-pl.z)*s,c=Math.cos(-pl.yaw),n=Math.sin(-pl.yaw);let x=X*c-Z*n,y=X*n+Z*c;const l=Math.hypot(x,y),k=Math.min(1,(w/2-20)/(l||1));mc.fillStyle='#ff4a36';mc.beginPath();mc.arc(w/2+x*k,w/2+y*k,11,0,7);mc.fill();mc.stroke()}}
/** the map of a realm, on the same sheet as the city's */
function asMap(r=RL[Sp.S.on],m=r.m){const AP=r.ap;if(r.sheet)return r.sheet;const c=r.sheet=document.createElement('canvas');c.width=1400;c.height=2030;const g=c.getContext('2d');g.fillStyle=r.sea;g.fillRect(0,0,1400,2030);g.scale(1400/AP.w,2030/AP.h);g.translate(-AP.x0,-AP.z0);m.map(g);return c}
const PLACES=[['Sentinel Tower','tower'],['One Harbor Point','glasstower'],['City Hall','cityhall'],['City Police','police'],['City General Hospital','hospital'],['Museum of Natural Wonders','museum'],['Public Library','library'],['The Daily Signal','press']],FAR=[['Linden Square, Brickhaven',()=>[1370,60,null,Math.PI]],['Bridge Street Market, Brickhaven',()=>[1330,312,null,Math.PI/2]],['Union Field, Brickhaven',()=>[Bk.HOME.x+20,Bk.HOME.z-20,null,Math.PI/4]],['Brickhaven Docks',()=>[1016,650,null,-Math.PI/2]],['Cannon Woods',()=>[1866,-256,null,.6]],['Blackwater ferry, city side',()=>[...Fe.pier()]],['Blackwater Landing',()=>[-1290,18,null,-Math.PI/2]],['Blackwater Penitentiary',()=>[-1625,-126,null,0]],['Halvorsen Shipyard',()=>[-1400,92,null,Math.PI]],['Corvane Research Station',()=>[-1775,178,null,Math.PI]]];
function toggleMap(){if(Mi.M.on&&$('#map').hidden){D.toast('The map is closed during a mission.');return}const m=$('#map');m.hidden=!m.hidden;if(!m.hidden){document.exitPointerLock?.();homeButton();V.k=1;if(!inAs()&&Nv.S.t)fit();dest();paintMap()}else lock()}
/** what the city map shows: k times larger than the whole sheet, x y its corner on the sheet */
const V={k:1,x:0,y:0};function hold_(){V.x=clamp(V.x,0,MP.w-MP.w/V.k);V.y=clamp(V.y,0,MP.h-MP.h/V.k)}
/** closer or further, u v stays where it is */
function zoomMap(f,u=.5,v=.5){if(inAs())return;const x=V.x+u*MP.w/V.k,y=V.y+v*MP.h/V.k,k=clamp(V.k*f,1,7);if(k===V.k)return;V.k=k;V.x=x-u*MP.w/k;V.y=y-v*MP.h/k;hold_();paintMap()}
/** moves the sheet by a part of what is seen */
function panMap(u,v){if(inAs()||V.k<=1)return;const x=V.x,y=V.y;V.x+=u*MP.w/V.k;V.y+=v*MP.h/V.k;hold_();if(x!==V.x||y!==V.y)paintMap()}
/** the whole way on the sheet, as large as it goes */
function fit(){let a=pl.x,b=pl.x,c=pl.z,d=pl.z;for(const p of [...Nv.S.pts,Nv.S.t]){a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.z);d=Math.max(d,p.z)}V.k=clamp(Math.min(MP.w/(b-a+260),MP.h/(d-c+260)),1,3.5);V.x=(a+b)/2-MP.x0-MP.w/V.k/2;V.y=(c+d)/2-MP.z0-MP.h/V.k/2;hold_()}
/** the way to a place: {x,z,name,go: how to be there at once}. see: the map moves so that all of it can be seen */
function lead(t,see){Nv.to(t);if(see)fit();dest();paintMap()}
const front=b=>{const d=[[0,1],[0,-1],[1,0],[-1,0]][b.poly?0:b.dir];return[b.door[0]+d[0]*4.2,b.door[1]+d[1]*4.2]},cornerName=(x,z)=>{if(x<P.black.MID){const q=P.black.roadAt(x,z,12);return q?q.n+', Blackwater Island':P.DNAME[P.districtAt(x,z)]}if(P.onPier(x,z)||P.inFest(x,z))return 'Lantern Pier';if(P.DNAME[P.districtAt(x,z)]===P.DNAME.park)return P.DNAME.park;if(x>P.isle.MID){const [i,j]=P.isle.corner(x,z);return P.isle.AVE[i]+' and '+P.isle.streetName(j)}let j=0;for(let k=0;k<=P.NR;k++)if(Math.abs(P.S[k].z-z)<Math.abs(P.S[j].z-z))j=k;return P.AVE[clamp(Math.round((x-P.ax(0))/P.PITCH),0,7)]+' and '+P.streetName(j)};
const tBuilding=(b,name)=>{const [x,z]=front(b);return{x,z,name:name||b.name||cornerName(x,z),go:()=>toDoor(b)}},tHome=e=>({...tBuilding(e.b,e.name),home:e.hero}),tStation=s=>{const a=s.line==='sub'?[s.x+11.7,s.z+13]:s.axis==='z'?[s.x+10.7,s.z+23.5]:[s.x+23.5,s.z+10.7];return{x:a[0],z:a[1],name:s.name+(s.line==='sub'?' subway':' sky rail'),go:()=>toStation(s)}},tSpot=(n,f)=>{const a=f();return{x:a[0],z:a[1],name:n,go:()=>drop(...f())}},tEvent=e=>({x:e.x,z:e.z,name:'The trouble',r:20,go:()=>drop(e.x,e.z)});
/** the card under the map: where the way leads, how far, and the three things to do with it */
function dest(){askJump(null);const t=!inAs()&&Nv.S.t,d=$('#dest');d.hidden=inAs();if(d.hidden)return;d.classList.toggle('set',!!t);d.querySelector('b').textContent=t?t.name:'Where to?';d.querySelector('span').textContent=t?Nv.far(Nv.S.left)+(Nv.S.pts.some(p=>p.k==='ferry')?', with the ferry':'')+'. Close the map and follow the pink line.':'Choose any spot on the map, or a place from the list.';for(const b of d.querySelectorAll('button'))b.disabled=!t}
/* the first press only asks, so that nobody is carried off by accident */let sure=null;function askJump(t){sure=t;$('#gJump').classList.toggle('sure',!!t);$('#gJump span').textContent=t?'Sure? Press again to jump':'Jump there now'}
function jumpThere(){const t=Nv.S.t;if(!t||inAs())return;if(sure!==t)return askJump(t);askJump(null);const on=Mo.S.on;$('#map').hidden=true;Nv.clear();(t.go||(()=>drop(t.x,t.z)))();Mo.bring(on);lock()}
function noWay(){Nv.clear();dest();paintMap()}
/** a spot on the city's map was chosen: what is there? Signs first, then houses, then the ground itself */
function pick(u,v){if(inAs())return goMap(u,v);const x=V.x+u*MP.w/V.k+MP.x0,z=V.y+v*MP.h/V.k+MP.z0,R_=34/V.k,L=[];const e=Mi.M.ev?.site;if(e)L.push([e.x,e.z,()=>tEvent(e)]);for(const h of Ho.HOMES)L.push([h.b.door[0],h.b.door[1],()=>tHome(h)]);for(const s of Tr.stations)L.push([s.x,s.z,()=>tStation(s)]);let q=null,m=R_;for(const l of L){const d=Math.hypot(l[0]-x,l[1]-z);if(d<m){m=d;q=l}}if(q){lead(q[2]());return true}if(!P.onLand(x,z)&&!P.onPier(x,z))return false;const b=P.buildings.find(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1);lead(b?tBuilding(b):{x,z,name:cornerName(x,z),go:()=>drop(x,z)});return true}
/** the sign beside the round map and the pin in the city */
const nv=new T.Vector3(),ns=$('#gps canvas'),ng=ns.getContext('2d');let nT='',nK='',nP='',nt=0;
function gps(dt){const on=playing&&!Sp.S.mode&&!Mi.M.cine&&!pl.up&&!De.S.view&&(!Mi.M.on||!!Nv.S.t?.story),name=Nv.S.t?.name;if(Nv.step(dt,on)){D.toast('You have arrived: '+name);Sfx.cue('metal',.12,2.4);D.rumble(.2,.4,160)}
 const g=$('#gps'),p=$('#pin'),show=Nv.S.shown&&!isOpen();g.hidden=!show;if(!show){p.hidden=true;return}
 if((nt-=dt)<=0){nt=.1;const n=Nv.next(),k=n.k+Math.round(n.a*12),t=n.k==='end'?Nv.far(n.d):n.k==='ferry'&&n.d<15?'':Nv.far(n.d);if(k!==nK){nK=k;Nv.sign(ng,ns.width,n)}g.classList.toggle('near',n.k==='turn'&&n.d<Math.max(45,pl.speed*3));const T_=t+'|'+n.text+'|'+(n.k==='end'?'Your destination':name+', '+Nv.far(Nv.S.left));if(T_!==nT){nT=T_;const q=T_.split('|');g.querySelector('b').textContent=q[0];g.querySelector('span').textContent=q[1];g.querySelector('small').textContent=q[2]}}
 const t=Nv.S.t,d=Math.hypot(t.x-pl.x,t.z-pl.z);nv.set(t.x,K.terrain(t.x,t.z)+3+clamp((d-40)/160,0,1)*34,t.z).project(cam);const see=nv.z<1&&Math.abs(nv.x)<1&&Math.abs(nv.y)<1;p.hidden=!see;if(see){p.style.transform=`translate(${(nv.x*.5+.5)*innerWidth}px,${(.5-nv.y*.5)*innerHeight}px)`;p.style.opacity=clamp(Math.hypot(nv.x*1.6,nv.y)*1.7,.62,1);const l=Nv.far(d);if(l!==nP)p.lastChild.textContent=nP=l}}
{const c=$('#pin canvas');Nv.pin(c.getContext('2d'),24,44,13)}
/** the first of the places beside the map: this hero's home */
function homeButton(){for(const e of document.querySelectorAll('#places .home'))e.remove();if(inAs())return;const add=(t,f)=>{const b=document.createElement('button');b.className='home';b.textContent=t;b.onclick=()=>lead(f(),true);$('#places').prepend(b)},e=Ho.of(H.hero),q=Mi.M.ev?.site;if(e)add('Home: '+e.name,()=>tHome(e));if(q)add('The trouble in the city',()=>tEvent(q))}
/** the house in the world that shows the way home */
const hv=new T.Vector3();let hearthT='';function hearth(){const w=$('#hearth'),q=playing&&!isOpen()&&!Mi.M.on&&!Mi.M.cine&&!(Mi.M.ev&&Mi.M.ev.hot)&&!Sp.S.mode&&!pl.up&&!pl.indoor&&!pl.under&&!pl.ride&&Nv.S.t?.home!==H.hero?Ho.spot(hv,pl,H.hero):null;if(q)hv.project(cam);const on=!!q&&hv.z<1&&Math.abs(hv.x)<1&&Math.abs(hv.y)<1;w.hidden=!on;if(!on)return;/* faint in the middle, where you look */w.style.opacity=clamp(Math.hypot(hv.x*1.6,hv.y)*1.7,.62,1);w.style.transform=`translate(${(hv.x*.5+.5)*innerWidth}px,${(.5-hv.y*.5)*innerHeight}px)`;const t=Ho.far(q.d);if(t!==hearthT)w.lastChild.textContent=hearthT=t}
function paintMap(){const c=$('#bigmap'),as=inAs(),W_=as?1400:2040,H_=as?2030:1015;if(c.width!==W_||c.height!==H_){c.width=W_;c.height=H_}const g=c.getContext('2d'),{m:As,ap:AP}=as?RL[Sp.S.on]:{},dot=(x,y,r,f,w=5)=>{g.fillStyle=f;g.strokeStyle='#000';g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.stroke()};if(as){g.drawImage(asMap(),0,0);dot((pl.x-As.OX-AP.x0)/AP.w*1400,(pl.z-AP.z0)/AP.h*2030,16,'#fff');return}
 /* on the city's sheet one unit is one metre; q keeps signs and letters the same size however close you look */const k=W_/MP.w*V.k,q=1/V.k,X=x=>x-MP.x0,Z=z=>z-MP.z0;g.setTransform(1,0,0,1,0,0);g.fillStyle='#1c3442';g.fillRect(0,0,W_,H_);g.setTransform(k,0,0,k,-V.x*k,-V.y*k);g.imageSmoothingQuality='high';g.drawImage(big,0,0);if(V.k>2.2)names(g,q);
 g.save();g.translate(-MP.x0,-MP.z0);Nv.line(g,17*q);g.restore();Ho.onMap(g,MP,H.hero,q*1.3);if(Mo.S.out&&!Mo.S.on&&H.hero==='vigil')dot(X(Mo.S.x),Z(Mo.S.z),14*q,'#4f8dff',5*q);const e=Mi.M.ev?.site;if(e)dot(X(e.x),Z(e.z),20*q,'#ff4a36',5*q);if(Nv.S.t)Nv.pin(g,X(Nv.S.t.x),Z(Nv.S.t.z),27*q);
 /* where he is, and which way he looks */g.save();g.translate(X(pl.x),Z(pl.z));g.scale(q,q);g.rotate(pl.yaw);g.beginPath();g.moveTo(0,-30);g.lineTo(21,22);g.lineTo(0,11);g.lineTo(-21,22);g.closePath();g.lineJoin='round';g.lineWidth=9;g.strokeStyle='#000';g.stroke();g.fillStyle='#fff';g.fill();g.restore()}
/** the names of the streets, once you look closely: avenues along the top, streets down the left side of what is seen */
function names(g,q){const w=MP.w/V.k,h=MP.h/V.k,x0=V.x+MP.x0,z0=V.y+MP.z0,x1=x0+w,z1=z0+h;g.save();g.translate(-MP.x0,-MP.z0);g.font=`600 ${46*q}px Barlow,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=11*q;g.strokeStyle='#14161c';g.fillStyle='#fff';const t=(s,x,z,up)=>{if(x<x0||x>x1||z<z0||z>z1)return;g.save();g.translate(x,z);if(up)g.rotate(-Math.PI/2);g.strokeText(s,0,0);g.fillText(s,0,0);g.restore()},J=P.isle;
 const av=(n,x,a,b)=>{const z=clamp(z0+h*.16,a+140*q,b-140*q);t(n,x,z,true)},st=(n,z,a,b)=>{const x=clamp(x0+w*.09,a+140*q,b-140*q);t(n,x,z)};P.AVE.forEach((n,i)=>av(n,P.ax(i),P.S[i===0||i===7?1:0].z,P.S[P.NR].z));P.S.forEach((s,j)=>st(P.streetName(j),s.z,P.ax(0),P.ax(7)));J.AVE.forEach((n,i)=>av(n,J.BX[i],J.S[0].z,J.S[J.NR].z));J.S.forEach((s,j)=>st(J.streetName(j),s.z,J.BX[0],J.BX[J.NB-1]));for(const r of P.black.ROADS)t(r.n,...r.l[r.l.length>>1]);g.restore()}
const isle=(x=pl.x)=>x>P.isle.MID;
/** where he is on Blackwater Island: [place, street or part of it] */
const onBlack=()=>{const d=P.districtAt(pl.x,pl.z),r=P.black.roadAt(pl.x,pl.z,8);return[P.black.inDry(pl.x,pl.z)?'The dry dock':P.black.on(pl.x,pl.z,9)?P.DNAME[d]:P.black.DNAME.landing&&d==='wild'?'Blackwater Shore':P.DNAME[d],r?r.n:'Blackwater Island']};
function drop(x,z,y,yaw,realm){Mo.off(true);if(RL[realm]?.m)enterRealm(realm);else Sp.reset();leaveUp();H.st.climb=H.st.hoist=H.st.zip=null;H.st.glide=false;pl.swim=false;pl.ride=null;pl.fly=false;pl.under=false;pl.x=x;pl.z=z;pl.vx=pl.vy=pl.vz=0;pl.y=y??K.terrain(x,z);if(yaw!=null)pl.yaw=pl.face=yaw;pl.pitch=0;for(const o of B.near(x,z))if(y==null&&!o.b&&x>o.x0&&x<o.x1&&z>o.z0&&z<o.z1&&o.y1>pl.y&&!o.poly)pl.y=o.y1+.05;stepRooms(true);if(!K.clear(pl.x,pl.y,pl.z,K.solidsAt(pl.x,pl.z)))K.settle()}
function goMap(u,v){if(inAs()){const {m:As,ap:AP}=RL[Sp.S.on],id=Sp.S.on;const x=u*AP.w+AP.x0,z=v*AP.h+AP.z0,g=As.ground(As.OX+x,z);if(g<-100||g===-60)return false;$('#map').hidden=true;drop(As.OX+x,z,null,pl.yaw,id);lock();return true}const x=u*MP.w+MP.x0,z=v*MP.h+MP.z0;if(!P.onLand(x,z)&&!P.onPier(x,z))return false;$('#map').hidden=true;const b=P.buildings.find(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1);b?toDoor(b):drop(x,z);lock();return true}
{/* a click chooses, a drag moves the sheet, the wheel looks closer */const c=$('#bigmap'),at=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};let d=null;c.addEventListener('pointerdown',e=>{d={p:at(e),m:0,x:e.clientX,y:e.clientY};c.setPointerCapture?.(e.pointerId)});c.addEventListener('pointermove',e=>{if(!d)return;d.m=Math.max(d.m,Math.hypot(e.clientX-d.x,e.clientY-d.y));if(d.m<6)return;const p=at(e);panMap(d.p[0]-p[0],d.p[1]-p[1]);d.p=p});c.addEventListener('pointercancel',()=>d=null);c.addEventListener('pointerup',e=>{if(d&&d.m<6&&!pick(...at(e)))D.toast('That spot is in the water.');d=null});c.addEventListener('wheel',e=>{e.preventDefault();zoomMap(Math.exp(-clamp(e.deltaY,-120,120)*.0022),...at(e))},{passive:false});
 $('#zIn').onclick=()=>zoomMap(1.5);$('#zOut').onclick=()=>zoomMap(1/1.5);$('#gJump').onclick=jumpThere;$('#gStop').onclick=noWay;$('#gGo').onclick=()=>{$('#map').hidden=true;lock()};$('#gps').onclick=toggleMap;const o=$('#o_arrows');o.value=Nv.S.arrows?'1':'0';o.onchange=()=>Nv.setArrows(o.value==='1')}
function toDoor(b){const d=[[0,1],[0,-1],[1,0],[-1,0]][b.poly?0:b.dir],h=(q)=>B.holes.some(h=>b.door[0]+d[0]*q>h[0]-.4&&b.door[0]+d[0]*q<h[2]+.4&&b.door[1]+d[1]*q>h[1]-.4&&b.door[1]+d[1]*q<h[3]+.4),q=b.special?9:h(4.2)?1.4:4.2;drop(b.door[0]+d[0]*q,b.door[1]+d[1]*q,null,Math.atan2(-d[0],d[1]))}
function toStation(s){if(s.line==='sub'){const z=s.z+13,x=s.x+11.7;drop(x,z,null,0)}else drop(s.axis==='z'?s.x+10.7:s.x+23.5,s.axis==='z'?s.z+23.5:s.z+10.7,null,s.axis==='z'?0:-Math.PI/2)}
function spawn(){drop(P.ax(5)-12.6,P.S[13].z+13,null,Math.PI*.02)}

// ---- hud ----
let cityPlaces=[];/** the buttons beside the map: places in the world you stand in */
function places(){$('#map h2').textContent=inAs()?RL[Sp.S.on].name:'City map';$('#map .key').style.display=inAs()?'none':'';$('#map').classList.toggle('realm',inAs());$('#places').replaceChildren(...(inAs()?Rm().PLACES.map(([n,k])=>{const e=document.createElement('button');e.textContent=n;e.onclick=()=>{$('#map').hidden=true;toRealm(Sp.S.on,null,k);lock()};return e}):cityPlaces))}
const cityClock=$('#cityClock');
let ht=0,where='';function hud(dt){ht-=dt;if(ht>0)return;ht=.15;drawMini();const a=clamp(Math.round((pl.x-P.ax(0))/P.PITCH),0,7);let j=0;for(let k=0;k<=P.NR;k++)if(Math.abs(P.S[k].z-pl.z)<Math.abs(P.S[j].z-pl.z))j=k;let t,u;
  const near=Tr.stations.find(s=>Math.abs(s.x-pl.x)<(s.axis==='x'?26:14)&&Math.abs(s.z-pl.z)<(s.axis==='x'?14:44)&&(s.line==='sub'?pl.under:pl.y>s.y-1&&pl.y<s.y+3));const rm=inRoom();
  if(pl.ride?.seat){t=pl.ride.seat.name;u='Lantern Pier'}else if(Fe.on()&&!Sp.S.mode){({t,u}=Fe.say(Fe.on()))}else if(pl.ride){const q=pl.ride.t;t=q.line==='sub'?'Meridian Line':'Skyline Loop';u=(q.dwell>0?'At ':'Next stop: ')+q.stops[q.next].name}else if(pl.up?.say)[t,u]=pl.up.say;else if(pl.up?.home||rm?.home){const h=pl.up||rm;t=h.name;u=h.home.place}else if(pl.up){t=pl.up.b.name||'Apartment house';u=nth(pl.up.floor+1)+' floor'}else if(rm){t=rm.b.name||'Private house';u='Inside'}else if(near){t=near.name+' station';u=near.label}else if(pl.under&&!B.holes.some(h=>pl.x>h[0]&&pl.x<h[2]&&pl.z>h[1]&&pl.z<h[3])){t='Subway tunnel';u='Meridian Line'}else if(Sp.S.mode){({t,u}=Sp.say())}else if(P.onPier(pl.x,pl.z)){t='Lantern Pier';u=pl.x<-760?'Pier head':pl.x<-600?'Festival deck':'Food stalls'}else if(P.inFest(pl.x,pl.z)){t='Lantern Pier';u=pl.x>-498&&pl.x<-469&&pl.z<283?'Harbor Market Hall':pl.x>-498&&pl.x<-469&&pl.z>321?'Tidewater Arcade':'Festival plaza'}else if(isle()&&P.onLand(pl.x,pl.z)){const [i,j]=P.isle.corner(pl.x,pl.z),d=P.districtAt(pl.x,pl.z),edge=!P.isle.on(pl.x,pl.z,14);t=edge?pl.x<1040&&pl.z>P.isle.DOCK.z0&&pl.z<P.isle.DOCK.z1?'Brickhaven Docks':'Brickhaven Shore':P.DNAME[d];u=edge?'Brickhaven':P.isle.AVE[i]+' and '+P.isle.streetName(j)}else if(pl.x<P.black.MID&&P.onLand(pl.x,pl.z)){[t,u]=onBlack()}else if(P.onLand(pl.x,pl.z)&&!K.inland(pl.x-9,pl.z)||P.onLand(pl.x,pl.z)&&!K.inland(pl.x+9,pl.z)){t='The Harborwalk';u=pl.x<0?'Harbor side':'River side'}else if(pl.x<-515&&pl.x>-612&&pl.z>418&&pl.z<510){t='Tidewater Marina';u='The harbor'}else if(!P.onLand(pl.x,pl.z)){t=pl.x>0?'East River Bridge':'The harbor';u='Outside the city'}else{t=P.DNAME[P.districtAt(pl.x,pl.z)];u=P.AVE[a]+' and '+P.streetName(j)}
  const time=Sp.S.mode?'':cityTime(storyDay?jumps[0]:hour);
  if(cityClock.textContent!==time)cityClock.textContent=time;
  if(t+u!==where){where=t+u;$('#where b').textContent=t;$('#where span').textContent=u}
  $('#mode').textContent=Sp.S.mode?(pl.fly?Math.round(pl.speed*2.237).toLocaleString()+' mph':'')+(D.pad.boost?', boost on':''):pl.fly?Math.round(pl.speed*2.237)+' mph, '+Math.max(0,Math.round((pl.y-P.G(pl.x,pl.z))*3.281))+' ft up'+(D.pad.boost?', boost on':''):D.pad.boost?'Fast run on':'';{const t=Po.open()?'Close portal':'Portal',b=$('#bPort b');if(b.textContent!==t)b.textContent=t}$('#bFly').textContent=H.cur().tall?H.tall()?'Shrink':'Grow':pl.fly?'Land':'Fly';if(!pl.fly&&pl.speed>22||Mo.S.on)$('#mode').textContent=Math.round(pl.speed*2.237)+' mph';
  const g=$('#grab'),n=H.st.near;g.hidden=!(n||H.st.hold)||isOpen();if(!g.hidden)g.querySelector('span').textContent=H.st.hold?'Put down':(H.hero==='magic'||H.hero==='stretch'?'Take hold of the ':'Pick up the ')+n.name;$('#aim').hidden=!H.aiming()||pl.up||pl.ride||isOpen()}

{/* while he looks through one of his cameras the controller works the camera */const cam_=(n,f)=>(...a)=>De.S.view?De.press(n):f(...a),no=f=>(...a)=>De.S.view?0:f(...a);D.init({playing:()=>playing,turn:(a,b)=>turn(a,b,1),yaw:()=>pl.yaw,pitch:()=>pl.pitch,face:()=>pl.face,jump:cam_('alert',()=>{if(!pl.fly)jump()}),hands,down:cam_('back',H.down),call:no(sky),self:no(self_),spell:no(spell),first:no(()=>first=!first),press:b=>De.S.view?b==='melee'&&De.press('radio'):H.press(b),mission:()=>brief(),hero:d=>{if(De.S.view){De.press(d<0?'left':'right');return}const i=H.ORDER.indexOf(waiting());pickHero(H.ORDER[(i+d+H.ORDER.length)%H.ORDER.length]);if(!asked)D.toast(H.cur().name+'. '+H.cur().line+'.')},map:toggleMap,goMap:pick,zoomMap,panMap,jumpThere:()=>inAs()?0:jumpThere(),noWay:()=>inAs()?0:noWay(),zoomed:()=>V.k>1,where:()=>{const r=inAs()&&RL[Sp.S.on];return r?[(pl.x-r.m.OX-r.ap.x0)/r.ap.w,(pl.z-r.ap.z0)/r.ap.h]:[clamp((pl.x-MP.x0-V.x)/MP.w*V.k,0,1),clamp((pl.z-MP.z0-V.y)/MP.h*V.k,0,1)]},
 help})}
// ---- frame ----
let biked=false,wasCine=false,last=0,slow=0,fast=0,clock=0,orb=0;
/** which far things are drawn, and how fine, for a view h pixels high */
function fine(c,h,k){lodView(h,c.fov,k);const {x:ex,y:ey,z:ez}=c.position;for(const o of B.lod){const d=Math.max(0,Math.sqrt((o.c.x-ex)**2+(o.c.z-ez)**2+(o.c.y-ey)**2)-o.r);o.m.visible=d<o.d/(k>1.5?k*.7:1)&&(o.t?o.t===2?bare(o.m,d):thin(o.m,d,o.q):true)}dome.position.copy(c.position)}
// Direct-to-canvas rendering creates a second set of shaders for every
// material. Medium and Fast share the linear scene target, skipping MSAA,
// reflections, ambient occlusion and bloom. Only the film conversion remains.
function paint(){
  if(level<2){comp.render();return}
  const previous=R.getRenderTarget();
  try{
    R.setRenderTarget(shot.rt);
    R.render(scene,cam);
    film.renderToScreen=true;
    film.render(R,null,shot.rt);
  }finally{R.setRenderTarget(previous)}
}
function draw(){if(De.S.on){const v=!!De.S.view&&!De.S.view.ward;De.hush(v);if(!v){De.render();return}}stepRelief(cam.position,level<3&&!pl.up);fine(cam,innerHeight*R.getPixelRatio(),[1,1.25,1.5,2][level]);paint()}
import * as Score from './score.js';
function sim(dt,elapsed=dt){
  // Keep reading menu input, but never simulate either edge of an Options press.
  const wasPaused=paused();
  D.poll(dt);
  if(wasPaused||paused())return;
  const w=dt*H.st.slow*Mi.M.slow,low=!(Sp.S.mode&&pl.y>2600||Sp.S.mode>1);clock+=w;M.U.uTime.value=clock;stepSky(dt,elapsed);{const sp=We.step(w,cam.position,low&&!Sp.S.mode||inAs());M.cloudy.fog=We.now.f;if(sp&&tK>=1&&!upHigh)paintSky()}if(low){Fe.step(w,cam.position,playing);Tr.stepTrains(w,cam.position);{const q=De.body(),k=q?De.eyeCam():cam;Pr.stepTraffic(w,clock,q||(playing&&!pl.up?pl:null),k.position,k)}}if(playing)step(dt*Mi.M.slow);else H.still(dt);gates(w);L0.stepBodies(w,cam.position);Mo.step(w);if(Mo.S.on!==biked){biked=Mo.S.on;kit()}if(playing&&!isOpen()){Mi.step(w,dt);Ev.step(dt);War.step(w,inAs()?Sp.S.on:null);Pol.step(w,!!Sp.S.mode);Score.update(dt,pl,H,Mi.M,Mo.S,De.S,inRoom(),Sp.S,War.S,Br.S,D.pad.boost)}if(low){const q=De.body(),k=q?De.eyeCam():cam;Pe.stepPeople(w,clock,q||(playing?pl:idle),k.position,H.st,k,Sp.S.mode||pl.up?null:K.active)}F.light.v=(1-.84*current.night)*(1-.45*We.now.g);Li.view(cam,innerHeight);Li.step(w);F.stepFx(w);stepRooms();homes(dt);stepDoors(dt,K.active.values(),pl);
  if(playing)Sfx.step(dt,pl,H,We.now,Tr.trains,Pr.cars,Sp.S.mode,!inAs()&&(!P.onLand(pl.x,pl.z)||P.onPier(pl.x,pl.z)||P.inFest(pl.x,pl.z)),isOpen(),Me.combo.charge,Fr.S,P.PARK,inAs()?Rm().waterNear(pl.x,pl.y,pl.z):null);
  if(playing){look();K.camera(cam,dt,first);const ci=Mi.M.cine;if(!!ci!==wasCine)document.body.classList.toggle('cine',wasCine=!!ci);if(ci){cam.position.set(...ci.p);cam.lookAt(...ci.l);K.fig.visible=!pl.gone}else if(Mi.M.roll||H.st.roll)cam.rotateZ((Mi.M.roll||0)-(H.st.roll||0));hud(dt);missionHud(dt);hearth();gps(dt);slotCard(D.pad.slots&&$('#kit').dataset.any&&!isOpen()&&!Mi.M.cine);const q=H.st;q.shake=Math.max(0,q.shake-dt*2.2);if(q.shake>0){const a=q.shake*q.shake*.35;cam.position.x+=(Math.random()-.5)*a;cam.position.y+=(Math.random()-.5)*a;cam.position.z+=(Math.random()-.5)*a}fov1=lerp(fov1,q.fov,1-Math.exp(-dt*6));if(Math.abs(cam.fov-fov0-fov1)>.02){cam.fov=fov0+fov1;cam.updateProjectionMatrix()}cloth.visible=K.fig.visible;if(De.aim(cam))K.fig.visible=cloth.visible=false}
  else{orb+=dt*.02;const a=2.86+orb;cam.position.set(80+Math.sin(a)*560,215,-60-Math.cos(a)*0-520+orb*60);cam.lookAt(40,115,260);K.fig.visible=cloth.visible=false}W.stepWater(w,cam.position.x,cam.position.y,cam.position.z);if(low){stepHarbor(w,clock,cam.position);stepRides(w,clock,cam.position);stepBeam(clock);const was=Fw.show.on;Fw.step(w,clock,cam.position,Mi.M.on||!playing,R.domElement.height);if(!was&&Fw.show.on&&Math.hypot(pl.x+800,pl.z-302)>60)D.toast('Fireworks over Lantern Pier.')}
  if(playing)Po.step(dt);const x=Sp.step(dt,cam,{sky:current,b:minutes?Math.floor(hour):tB,k:tK},L,dome);if(Sp.S.note){D.toast(Sp.S.note);Sp.S.note=null}if(x==null&&upHigh){paintSky();R.shadowMap.needsUpdate=level<3}upHigh=x!=null;if(x==null)hemi.intensity=hemi.base+We.now.fla*2.4;R.toneMappingExposure=(x??expo)*(Mi.M.dim??1);if(shadeCity&&!inAs())refreshCityShadow();stepSun()}
let upHigh=false;
let fpsN=0,fpsT=0,fov1=0;const idle={x:0,y:500,z:0,under:false,speed:0};
// Spread an isolated long frame over a few updates. The simulation, rider
// and camera advance together. Count real frame intervals for FPS and sky time.
let motionStep=0;
function movementDelta(raw){
  const dt=clamp(raw,0,.05);
  if(raw>.1||document.hidden){motionStep=0;return dt}
  if(!motionStep||!playing)return motionStep=dt;
  motionStep+=(dt-motionStep)*.25;
  return motionStep;
}
function frame(t){requestAnimationFrame(frame);const raw=(t-last)/1000;last=t;if(self.__stop){motionStep=0;return}
  // Update last even while paused so closing the menu never replays paused time.
  if(paused()){motionStep=0;D.poll(clamp(raw,0,.05));return}
  if(raw<.5){fpsN++;fpsT+=raw;if(fpsT>1){$('#fps').textContent=`Running at ${Math.round(fpsN/fpsT)} frames per second.`;fpsN=fpsT=0}}const dt=movementDelta(raw);frameCost+=.05*(Math.min(.2,raw)-frameCost);sim(dt,raw<1?Math.max(0,raw):0);if(paused()){motionStep=0;return}draw();if(document.visibilityState==='visible'&&raw<.5&&!locked&&!De.S.busy){/* while something is being loaded, frames are longer for that reason: then only what the drawing alone takes counts */const long=busy()?raw>.03&&bareGap()>30:raw>.03;if(long)slow+=raw;else slow=Math.max(0,slow-raw*2);if(slow>2.5&&level<3){slow=0;lower()}}}
function lower(){
  if(!locked&&level<3){quality(level+1);$('#qual').value=level}
}
let locked=false;
function chooseQuality(value){
  locked=value!=='auto';
  slow=0;
  const next=locked?Number(value):touch?2:0;
  $('#qual').value=next;
  // Keep the displayed frame intact. Apply only the final choice on resume.
  if(paused())pendingQuality=next;
  else if(next!==level)quality(next);
}
$('#qual').onchange=e=>chooseQuality(e.target.value);

function begin(){playing=true;setTimeout(()=>kit(),1500);$('#start').hidden=true;document.body.classList.add('play');Mu.start();Sfx.start();const a=Br.saved();/* the page went away in the middle of the bridge fight: offer to go on */if(a&&!Mi.M.on){pickHero('power',true);brief({head:'Your fight on the bridge is saved',kind:'bridge',text:'The page was loaded again in the middle of the fight. You can go on '+(a.wave>6?'against the stranger.':'from wave '+a.wave+' of 5.'),tip:'',go:a.wave>6?a.wave>9?'Go on: hold the line':'Go on from round '+(a.wave-6)+' with the stranger':'Go on from wave '+a.wave,cont:true})}else lock()}
$('#go').onclick=begin;
const say=(t,k)=>{$('#load span').textContent=t;$('#load i').style.width=k*100+'%';return new Promise(r=>setTimeout(r,16))};
/** draws each kind of view once, so that no first look has to wait for the graphics card; afterwards everything is as it was */
async function rehearse(){const was={x:pl.x,y:pl.y,z:pl.z,yaw:pl.yaw,pitch:pl.pitch},V=[[pl.x,pl.y,pl.z],[pl.x,pl.y+150,pl.z],[pl.x,pl.y+25,pl.z],[1230,P.G(1230,60)+.2,60],[1440,P.G(1440,460)+45,460],[-1310,P.G(-1310,20)+.2,20],[-1470,P.G(-1470,180)+30,180]];K.fig.visible=true;
 for(let i=0;i<V.length;i++)for(let k=0;k<4;k++){[pl.x,pl.y,pl.z]=V[i];pl.yaw=was.yaw+k*Math.PI/2;pl.pitch=i===1?-.35:-.08;stepRooms(true);Pe.stepPeople(.016,clock,pl,cam.position,H.st,cam);K.camera(cam,.1,false);W.stepWater(.016,cam.position.x,cam.position.y,cam.position.z);stepSun();draw();if(k%2)await say('Warming up',.95+.05*(i*4+k+1)/(V.length*4))}
 Object.assign(pl,was);stepRooms(true);K.camera(cam,.1,false)}
async function boot(saved){try{
  await say('Drawing the street plan',.05);P.layout();const E=P.buildings.filter(b=>b.enter);doors.push(...E);
  await say('Paving streets',.15);B.ground();
  let i=0;for(const b of P.buildings){B.building(b);if(++i%120===0)await say('Raising buildings: '+i+' of '+P.buildings.length,.2+.4*i/P.buildings.length)}for(const b of P.blocks)if(b.site)B.site(b);
  await say('Bridging the river',.64);B.surroundings();shore();await say('Laying track',.7);Tr.buildTransit();await say('Planting trees and parking cars',.8);harbor(W.waterY);Fw.init();const s=Pr.props();s.leaves=buildDoors();self.stats={...s,buildings:P.buildings.length,enter:E.length};B.flush();B.flushSigns();
  {const t0=performance.now();await say('Building Brickhaven',.86);const q=Bk.plan(),E2=q.houses.filter(b=>b.enter);let last=t0;for(const _ of Bk.build()){const n=performance.now();if(n-last>120){last=n;await say('Building Brickhaven',.88)}}s.leaves+=buildDoors(q.houses);doors.push(...E2);E.push(...E2);B.flush();B.flushSigns();self.stats={...s,buildings:P.buildings.length,enter:E.length,isle:q.houses.length,isleMs:Math.round(performance.now()-t0)}}
  {const t0=performance.now();await say('Building Blackwater Island',.9);woods();const q=Bw.plan(),E2=q.houses.filter(b=>b.enter);let last=t0;for(const _ of Bw.build()){const n=performance.now();if(n-last>120){last=n;await say('Building Blackwater Island',.92)}}Fe.ferry();s.leaves+=buildDoors(q.houses);doors.push(...E2);E.push(...E2);B.flush();B.flushSigns();Object.assign(self.stats,{buildings:P.buildings.length,enter:E.length,black:q.houses.length,blackMs:Math.round(performance.now()-t0)})}
  Ho.init();drawMap();await say('Turning on the lights',.93);
  $('#facts').textContent=`${P.buildings.length.toLocaleString()} buildings, ${E.length.toLocaleString()} you can walk into (${Math.round(E.length/P.buildings.length*100)}%)`;
  {const at=(t,f)=>{const e=document.createElement('button');e.textContent=t;e.onclick=()=>lead(f(),true);return e};cityPlaces=[...PLACES.map(([n,k])=>{const b=P.buildings.find(b=>b.special===k);return at(n,()=>tBuilding(b,n))}),...Tr.stations.filter(s=>s.line==='sub'?s.r===12:s.name==='11th St'&&s.x<0||s.name==='Exchange').map(s=>at(tStation(s).name,()=>tStation(s))),...FAR.map(([n,f])=>at(n,()=>tSpot(n,f)))]}Nv.init();places();
  M.U.uPk.value.set(P.PARK.x0,P.PARK.z0,P.PARK.x1,P.PARK.z1);await Pe.load();Pe.people();Pr.moving3.add(Pe.group);Object.assign(L0.env,{traffic:Pr.cars,take:c=>{const t=Pr.takeCar(c);if(t&&c.k===3)Pe.jumpOff(t.x+Math.cos(t.r)*1.3,t.z-Math.sin(t.r)*1.3,t.r);return t},water:W.waterY,wet:K.wet,floor:K.terrain,splash:W.splash,poly:K.polyPush,hit:(x,y,z,s)=>{if(s>2)Sfx.at('metal',x,y,z,Math.min(.35,s/55),55,.56,.18);Pe.scare(x,z,12+s,3.2,y);const d=Math.hypot(x-pl.x,y-pl.y,z-pl.z);H.st.shake=Math.max(H.st.shake,clamp(s/22,0,1)*clamp(1-d/45,0,1));if(d<40)D.rumble(clamp(s/20*(1-d/40),0,1),clamp(s/16*(1-d/40),0,1),200)}});De.init({scene,cam,R,world:B.world,hemi,sun,dome,cloth,fx:F.group,extra:H.extra,bike:Mo.group,toast:D.toast,exit:leaveUp,lod:fine,paint,rt:()=>shot?.rt??null,enter:u=>{leaveUp();pl.ride=null;pl.swim=false;scene.add(u.g);pl.up=u}});H.init(cam,{rumble:D.rumble,toast:D.toast,heal:n=>{Mi.M.hp=Math.min(100,Mi.M.hp+n)}});if(saved?.hero)H.choose(saved.hero,true);kit();for(const m of initRelief(B.world))Pr.moving3.add(m);paintSky();labelCity();quality(level);farShadow(R,B.world,Pr.moving3);We.above(R,Pr.moving3);$('#qual').value=level;spawn();K.camera(cam,.1,false);
  if(saved?.x!=null){Object.assign(pl,{x:saved.x,y:saved.y,z:saved.z,yaw:saved.yaw});if(saved.t!=null)setTime(saved.t);if(saved.on)begin()}
  /* everything the first minutes need is made ready behind the loading picture: shaders for the target the game really draws into, his costume, and one look round in the places below */
  await say('Warming up',.95);if(self.__shots)loadComic();await Promise.race([comic(H.hero),new Promise(r=>setTimeout(r,6000))]);{const t=R.getRenderTarget();let j;try{R.setRenderTarget(shot?.rt??null);j=R.compileAsync?.(scene,cam)}finally{R.setRenderTarget(t)}await Promise.all([Promise.resolve(j).catch(e=>console.warn("Scene shader preparation",e)),prepareSky()])}
  if(!self.__shots){
    await warmStreet().catch(e=>console.warn('Street preparation',e.message));
    await ready(H.hero);
    try{await rehearse()}catch(e){console.warn('rehearsal',e.message)}
  }
  $('#load').hidden=true;$('#go').hidden=false;$('#facts').hidden=false;requestAnimationFrame(t=>{last=t;frame(t)});self.ready=1;if(!self.__shots)dressAll()}
 catch(e){console.error(e.stack);$('#load span').textContent='The city could not load: '+e.message}}
self.claude?.hot?.snapshot?.(()=>({x:inAs()?null:pl.x,y:pl.up?pl.up.b.y:pl.y,z:pl.z,yaw:pl.yaw,t:tB,on:playing,hero:H.hero}));
if(self.claude?.hot?.ready)self.claude.hot.ready(d=>boot(d));else boot(self.claude?.hot?.data);
self.G={Hl,Lk,Lf,War,toMuspelheim,toNiflheim,toValhalla,Gd,Nv,Hu,lead,pick,zoomMap,panMap,jumpThere,mapView:V,paintMap,Ho,Hr,dressed,ready,waiting,De,Mo,Fe,Bw,Op,RL,getRealm,toRealm,toJotunheim,toVanaheim,toAlfheim,toHelheim,Yg,slotCard,Sg,Bn,Bo:L0,Pol,Wd,Thg,Od,Br,Fd,getAsgard,pace,toAsgard,Fr,Po,GATES,portal,Li,Mu,We,Th,pass:()=>shot,D,Fw,RIDES,Fi:{cape:getCape,dress:dressIn,suitOf,eye,hand,joints,load:loadComic,style},first:()=>first,open:isOpen,time:()=>tB,pl,cam,scene,P,Tr,K,B,R,M,Pr,I,doors,setTime,drop,toDoor,toStation,goUp,goRoof,goLobby,begin,sim,draw,quality,key,look,act:()=>act,openLift,fly,jump,Mi,brief,H,F,W,Wi,Pe,Sp,Me,El,Ev,L:L0,/* the tools do not wait for a hero to be ready; players do */pickHero:(k,now=true)=>pickHero(k,now),
 now(t){tB=t;hour=jumps[t];tK=1;current=skyClock.blend(skyClock.fixed[t],skyClock.fixed[t],1);paintSky();farShadow(R,B.world,Pr.moving3)},info:()=>shot?.info,relief:reliefInfo,level:()=>level,rooms:()=>stepRooms(true)};
