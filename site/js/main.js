import * as T from 'three';
import {EffectComposer} from '../lib/pp/EffectComposer.js';import {UnrealBloomPass} from '../lib/pp/UnrealBloomPass.js';import {ScenePass,FilmPass,farShadow} from './post.js';
import {clamp,lerp,C} from './util.js';
import * as P from './plan.js';import * as M from './shaders.js';import * as B from './build.js';import * as Tr from './transit.js';import * as Pr from './props.js';import * as I from './interiors.js';import * as K from './player.js';import * as D from './pad.js';import {buildDoors,stepDoors} from './doors.js';import {initRelief,stepRelief,reliefInfo} from './relief.js';
import * as H from './heroes.js';import {cloth,getCape,hand} from './figure.js';import * as F from './fx.js';import * as L0 from './bodies.js';import * as W from './water.js';import * as Pe from './people.js';import * as Mi from './missions.js';import * as Sp from './space.js';
const $=q=>document.querySelector(q),{pl}=K,touch=matchMedia('(pointer:coarse)').matches;
const R=new T.WebGLRenderer({canvas:$('#view'),antialias:matchMedia('(pointer:coarse)').matches,powerPreference:'high-performance',preserveDrawingBuffer:!!self.__shots});
R.toneMapping=T.CustomToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.12,7500),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();scene.add(sun,sun.target,hemi,B.world,K.fig,cloth,F.group,H.extra,Mi.group);Sp.init(R,scene);
const SR=130;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-SR,right:SR,top:SR,bottom:-SR,near:1,far:1100});sun.shadow.bias=-.0003;sun.shadow.normalBias=.35;
const dome=new T.Mesh(new T.SphereGeometry(10,32,24),M.sky);dome.frustumCulled=false;dome.renderOrder=5;scene.add(dome);
let comp,shot,bloom,level=touch?2:0,fov0=62;
function size(){const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,[1.75,1.1,1,.72][level]);R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=fov0=w<h?74:62;cam.updateProjectionMatrix();if(comp){comp.setPixelRatio(pr);comp.setSize(w,h)}}
function quality(l){level=clamp(l,0,3);if(level<2&&!comp){const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false});comp=new EffectComposer(R,rt);comp.addPass(shot=new ScenePass(scene,cam));bloom=new UnrealBloomPass(new T.Vector2(4,4),.26,.6,1.1);comp.addPass(bloom);comp.addPass(new FilmPass())}
  if(shot)shot.mx.uniforms.uSSR.value=level<1?1:0;
  sun.castShadow=level<3;M.U.uPool.value=level<2?1:.2;M.U.uDetail.value=level<3?1:.5;Pe.setCrowd([300,240,150,80][level]);size()}
addEventListener('resize',size);

// ---- time of day ----
let tA=1,tB=1,tK=1,expo=1;const L={sun,hemi};function setTime(i){tA=tB;tB=((i%4)+4)%4;tK=0;$('#time b').textContent=M.PRESETS[tB].name}
function stepSky(dt){if(tK<1){tK=Math.min(1,tK+dt/2.5);const k=tK*tK*(3-2*tK);expo=M.applyPreset(tA,tB,k,L);R.shadowMap.needsUpdate=true;if(tK>=1||tK>.5&&!half){half=tK<1;farShadow(R,B.world,Pr.moving3)}}}
let half=false;let sf=0;const sp=new T.Vector3();
function stepSun(){if(sf++%3&&!self.__shots)return;const q=M.U.uSun.value,s=2*SR/2048*8;const f=new T.Vector3();cam.getWorldDirection(f);f.y=0;f.normalize();const cx=Math.round((cam.position.x+f.x*70)/s)*s,cz=Math.round((cam.position.z+f.z*70)/s)*s;const cy=Sp.S.mode?pl.y:pl.y>60?Math.round(pl.y/20)*12:P.G(cx,cz);M.U.uFC.value.set(cx,cz,level<3?SR:.01,1);sun.target.position.set(cx,cy,cz);sun.position.copy(sun.target.position).addScaledVector(q,520);R.shadowMap.needsUpdate=true}

// ---- interiors: the rooms nearest to you exist; the rest wait ----
const doors=[];let scan=0;const queue=[];
function stepRooms(force){if(pl.up||Sp.S.mode&&!force)return;if(force||scan++%12===0){const c=[];for(const b of doors){const dx=Math.max(b.x0-pl.x,0,pl.x-b.x1),dz=Math.max(b.z0-pl.z,0,pl.z-b.z1),d=Math.hypot(dx,dz,Math.max(0,pl.y-b.y-12));if(d<46)c.push([d,b])}c.sort((a,b)=>a[0]-b[0]);const keep=new Set(c.slice(0,12).map(a=>a[1].id));
   for(const [id,a] of K.active)if(!keep.has(id)){a.g.traverse(m=>m.geometry?.dispose());scene.remove(a.g);K.active.delete(id)}
   queue.length=0;for(const [,b] of c.slice(0,12))if(!K.active.has(b.id))queue.push(b);acts()}
  let n=force?12:1;while(n--&&queue.length){const b=queue.shift();if(!force&&pl.speed>60)break;const a=I.groundFloor(b);a.shell=K.shellOf(b,a);scene.add(a.g);K.active.set(b.id,a);acts()}}
function acts(){const u=M.U.uAct.value;u.fill(-1);let i=0;for(const id of K.active.keys())if(i<12)u[i++]=id}
const inRoom=()=>{for(const a of K.active.values())if(pl.x>a.x0&&pl.x<a.x1&&pl.z>a.z0&&pl.z<a.z1&&pl.y>a.b.y-.5&&pl.y<a.b.y+a.b.gh)return a;return null};
function goUp(b,n){leaveUp();pl.ride=null;const u=I.upperFloor(b,n);u.b=b;scene.add(u.g);pl.up=u;pl.x=u.lift[0];pl.z=u.lift[1];pl.y=u.y;faceIn(u);pl.fly=false}
function faceIn(u){const cx=(u.x0+u.x1)/2,cz=(u.z0+u.z1)/2;pl.yaw=pl.face=Math.atan2(cx-pl.x,-(cz-pl.z));pl.pitch=-.05;pl.vx=pl.vy=pl.vz=0;K.fig.rotation.y=-pl.face}
function leaveUp(){if(pl.up){pl.up.g.traverse(m=>m.geometry?.dispose());scene.remove(pl.up.g);pl.up=null}}
function goLobby(b){leaveUp();pl.ride=null;pl.x=b.door[0];pl.z=b.door[1];pl.y=b.y;stepRooms(true);const a=K.active.get(b.id);pl.x=a.lift[0];pl.z=a.lift[1];pl.y=b.y;faceIn(a)}
function goRoof(b){leaveUp();const t=b.tiers[b.tiers.length-1];const [x,z]=b.hut?[b.hut[0],b.hut[1]+2.4]:[lerp(t.x0,t.x1,.12),lerp(t.z0,t.z1,.88)];pl.x=clamp(x,t.x0+1,t.x1-1);pl.z=clamp(z,t.z0+1,t.z1-1);if(b.special==='glasstower'){pl.x=(b.x0+b.x1)/2;pl.z=(b.z0+b.z1)/2+14}pl.y=b.special==='glasstower'?b.top+.1:t.y1+.05;pl.vx=pl.vy=pl.vz=0;pl.yaw=Math.PI;pl.pitch=-.1}
const nth=n=>{const s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])};

// ---- what can I do here? ----
let act=null;
function look(){act=null;const inside=inRoom();pl.indoor=!!inside;let b=null,at='';
  if(pl.up){if(Math.hypot(pl.x-pl.up.lift[0],pl.z-pl.up.lift[1])<1.9){b=pl.up.b;at='up'}}
  else if(inside&&Math.hypot(pl.x-inside.lift[0],pl.z-inside.lift[1])<1.9){b=inside.b;at='lobby'}
  else if(!pl.ride&&pl.ground&&!pl.under){for(const q of doors)if(q.hut&&q.special!=='glasstower'&&Math.abs(pl.x-q.hut[0])<4.2&&Math.abs(pl.z-q.hut[1])<4.8&&Math.abs(pl.y-q.tiers[q.tiers.length-1].y1)<1){b=q;at='roof';break}}
  if(b)act={text:at==='roof'?'Go inside':'Take the lift',b,at};
  const p=$('#act');if(act&&menu.hidden){p.hidden=false;p.querySelector('span').textContent=act.text}else p.hidden=true}
const menu=$('#menu');
function openLift(){if(!act)return;const {b,at}=act,F=I.floorsOf(b),o=[];const add=(t,f,cur)=>o.push([t,f,cur]);add('Roof',()=>goRoof(b),at==='roof');if(b.special!=='glasstower'){const s=new Set([F,Math.round(F*.66),Math.round(F*.33),1].filter(n=>n>0));for(const n of[...s].sort((a,b)=>b-a))add(nth(n+1)+' floor',()=>goUp(b,n),pl.up?.floor===n)}add('Ground floor',()=>goLobby(b),at==='lobby');
  menu.hidden=false;$('#act').hidden=true;document.exitPointerLock?.();menu.querySelector('h2').textContent=b.name||'Lift';const d=menu.querySelector('div');d.replaceChildren(...o.map(([t,f,c])=>{const e=document.createElement('button');e.textContent=t+(c?' (you are here)':'');e.disabled=c;e.onclick=()=>{menu.hidden=true;f();lock()};return e}))}
menu.querySelector('.x').onclick=()=>{menu.hidden=true;lock()};

// ---- input ----
const key={};let first=false,playing=false,drag=null;const view=$('#view');
function lock(){if(touch||!playing||D.pad.active)return;try{const p=view.requestPointerLock?.();p?.catch?.(()=>{})}catch{}}
const isOpen=()=>!menu.hidden||!$('#who').hidden||!$('#brief').hidden||!$('#map').hidden||!$('#help').hidden;
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||!playing)return;const k=e.code;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)&&!isOpen())e.preventDefault();if(e.repeat)return;key[k]=1;
  if(k==='Escape'){menu.hidden=true;$('#map').hidden=true;$('#help').hidden=$('#who').hidden=$('#brief').hidden=true}
  if(k==='KeyM')toggleMap();if(isOpen())return;if(k==='KeyF')fly();if(k==='KeyE'&&act)openLift();if(k==='KeyN')brief();if(k==='KeyT')setTime(tB+1);if(k==='KeyV')first=!first;if(k==='KeyH')$('#help').hidden=false;if(k==='Space'&&!pl.fly)jump();if(k==='KeyQ')H.press('a1');if(k==='KeyG')H.press('a2');if(k==='KeyR')H.press('a3');const n=+k.slice(5);if(k.startsWith('Digit')&&n>0&&n<5)pickHero(H.ORDER[n-1])});
addEventListener('keyup',e=>{key[e.code]=0});addEventListener('blur',()=>{for(const k in key)key[k]=0});
const turn=(dx,dy,s=.0022)=>{pl.yaw+=dx*s;pl.pitch=clamp(pl.pitch-dy*s,-1.35,1.3)};
view.addEventListener('pointerdown',e=>{if(!playing||e.pointerType==='touch')return;if(document.pointerLockElement!==view){lock();drag=[e.clientX,e.clientY,performance.now(),0]}else if(!isOpen()){if(e.button===0){key.fire=1;H.press('fire')}else if(e.button===2)key.aim=1}});view.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('pointerup',e=>{if(drag&&performance.now()-drag[2]<220&&drag[3]<6&&fired&&!isOpen())H.press('fire');if(drag)fired=true;drag=null;if(e.button===2)key.aim=0;else key.fire=0});let fired=false;addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;if(document.pointerLockElement===view)turn(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200));else if(drag){turn(e.clientX-drag[0],e.clientY-drag[1],.004);drag[3]+=Math.abs(e.clientX-drag[0])+Math.abs(e.clientY-drag[1]);drag[0]=e.clientX;drag[1]=e.clientY}});
const fly=H.fly,jump=H.jump;
// touch: left thumb moves, right thumb looks
const stick=[0,0];if(touch){document.body.classList.add('touch');let ml=null,rl=null;const knob=$('#stick i');view.addEventListener('pointerdown',e=>{if(!playing)return;if(e.clientX<innerWidth*.42&&!ml)ml={id:e.pointerId,x:e.clientX,y:e.clientY};else rl={id:e.pointerId,x:e.clientX,y:e.clientY}});
  addEventListener('pointermove',e=>{if(ml?.id===e.pointerId){stick[0]=clamp((e.clientX-ml.x)/50,-1,1);stick[1]=clamp((e.clientY-ml.y)/50,-1,1);knob.style.transform=`translate(${stick[0]*30}px,${stick[1]*30}px)`}else if(rl?.id===e.pointerId){turn(e.clientX-rl.x,e.clientY-rl.y,.005);rl.x=e.clientX;rl.y=e.clientY}});
  const up=e=>{if(ml?.id===e.pointerId){ml=null;stick[0]=stick[1]=0;knob.style.transform=''}if(rl?.id===e.pointerId)rl=null};addEventListener('pointerup',up);addEventListener('pointercancel',up)}
const hold=(q,k)=>{const b=$(q);b.addEventListener('pointerdown',e=>{e.preventDefault();key[k]=1;if(k==='Space'&&!pl.fly)jump()});for(const v of['pointerup','pointercancel','pointerleave'])b.addEventListener(v,()=>key[k]=0)};hold('#bUp','Space');hold('#bDn','KeyC');hold('#bGo','ShiftLeft');hold('#bFire','fire');hold('#bAim','aim');$('#bFire').addEventListener('pointerdown',()=>H.press('fire'));for(const k of['a1','a2','a3'])$('#b_'+k).addEventListener('pointerdown',e=>{e.preventDefault();H.press(k)});$('#bFly').onclick=fly;$('#act').onclick=openLift;$('#time').onclick=()=>setTime(tB+1);$('#mini').onclick=$('#bMap').onclick=toggleMap;$('#bHelp').onclick=()=>{document.exitPointerLock?.();$('#help').hidden=false};for(const b of document.querySelectorAll('.close'))b.onclick=()=>{b.closest('section').hidden=true;lock()};

const thud=v=>{if(v>9)D.rumble(clamp(v/45,.15,1),clamp(v/30,.2,1),clamp(v*9,90,320))};
function step(dt){let f=(key.KeyW||key.ArrowUp?1:0)-(key.KeyS||key.ArrowDown?1:0)-stick[1]-D.pad.move[1],s=(key.KeyD||key.ArrowRight?1:0)-(key.KeyA||key.ArrowLeft?1:0)+stick[0]+D.pad.move[0];const off=isOpen()||!playing;if(off)f=s=0;const m=Math.hypot(f,s);if(m>1){f/=m;s/=m}const on=(...a)=>!off&&a.some(Boolean);
  if(pl.ride){const sy=Math.sin(pl.yaw),cy=Math.cos(pl.yaw),wx=sy*f+cy*s,wz=-cy*f+sy*s;K.move(dt,[wx,wz]);if(m>.1)pl.face=Math.atan2(wx,-wz);H.still(dt)}
  else H.drive(dt,{f,s,run:!!(key.ShiftLeft||key.ShiftRight||D.pad.boost),up:on(key.Space,D.pad.rise),dn:on(key.KeyC,key.ControlLeft,D.pad.sink),fire:on(key.fire,D.pad.fire),aim:on(key.aim,D.pad.aim)},{thud});if(!isFinite(pl.x+pl.y+pl.z))spawn()}
// ---- choosing who to be ----
const KEYS={jump:['Space','X'],boost:['Shift','L3'],a1:['Q','Square'],a2:['G','Triangle'],a3:['R','R1'],fire:['Left mouse','R2'],aim:['Right mouse','L2']};
function kit(){const h=H.cur(),e=$('#kit');e.querySelector('b').textContent=h.name;e.querySelector('div').replaceChildren(...h.keys.map(([k,t])=>{const r=document.createElement('p'),a=document.createElement('kbd'),b=document.createElement('kbd');a.className='k';a.textContent=KEYS[k][0];b.className='p';b.textContent=KEYS[k][1];r.append(a,b,t);return r}));for(const k of['a1','a2','a3','fire','aim']){const q=h.keys.find(x=>x[0]===k),n=$(k==='fire'?'#bFire':k==='aim'?'#bAim':'#b_'+k);n.hidden=!q;if(q)n.textContent=q[1].split(/,| or /)[0]}for(const c of document.querySelectorAll('[data-hero]'))c.setAttribute('aria-pressed',c.dataset.hero===H.hero);$('#bUp').textContent=h.fly?'Up':'Jump';$('#bFly').hidden=$('#bDn').hidden=!h.fly}
// ---- missions ----
const mv=new T.Vector3();
function brief(o={}){document.exitPointerLock?.();const k=H.hero,L=Mi.LIST[k],on=Mi.M.on,b=$('#brief');b.querySelector('h2').textContent=o.head||L.title;b.querySelector('p').textContent=o.text||L.brief;b.querySelector('p+p').textContent=o.tip??L.tip;$('#mGo').textContent=o.go||(on?'Start again':'Start mission');$('#mEnd').hidden=!on;b.querySelector('.close').textContent=on?'Keep playing':'Back to the city';b.hidden=false}
$('#mGo').onclick=()=>{$('#brief').hidden=true;pl.ride=null;D.pad.boost=false;Mi.start(H.hero);lock()};$('#mEnd').onclick=()=>{$('#brief').hidden=true;Mi.stop();lock()};$('#bMission').onclick=()=>brief();
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');let best={};try{best=JSON.parse(localStorage.getItem('shc-best')||'{}')}catch{}
Mi.init({drop:(...a)=>drop(...a),toDoor:b=>toDoor(b),rumble:D.rumble,won:(k,t)=>{const was=best[k],rec=!was||t<was;if(rec){best[k]=t;try{localStorage.setItem('shc-best',JSON.stringify(best))}catch{}}for(const q in key)key[q]=0;brief({head:'Mission complete',text:Mi.LIST[k].title+' done in '+mmss(t)+'.'+(rec&&was?' Your best yet.':was&&!rec?' Your best is '+mmss(was)+'.':''),tip:'Change hero to play another mission.',go:'Play it again'})},lost:(k,m)=>{for(const q in key)key[q]=0;brief({head:'Mission failed',text:m,tip:Mi.LIST[k].tip,go:'Try again'})}});
let bigT=0;function missionHud(dt){const m=Mi.M,on=!!m.on&&!isOpen();$('#goal').hidden=$('#hp').hidden=!on;{const w=$('#way');const s=!on&&!isOpen()&&playing?Sp.mark(mv,cam):null;w.hidden=!(on&&m.mark)&&!s;if(s)way(s)}if(m.big){$('#big').textContent=m.big;m.big=null;bigT=2.6}bigT-=dt;$('#big').hidden=bigT<=0||isOpen();$('#hurt').style.opacity=on?clamp(m.hurt*1.2+(m.hp<35?.35:0),0,.8):0;if(!on)return;
  const g=$('#goal'),set=(e,t)=>{if(e.textContent!==t)e.textContent=t};set(g.children[0],m.goal);g.children[0].hidden=!m.goal;const c=g.children[1];c.hidden=m.left==null;if(m.left!=null){set(c,(m.leftName?m.leftName+' ':'')+(m.left<10?m.left.toFixed(1)+' s':mmss(m.left)));c.classList.toggle('low',m.left<10)}const p=g.children[2];p.hidden=!m.pips;if(m.pips)set(p,m.pips[0]+' of '+m.pips[1]);const b=g.children[3];b.hidden=!m.boss;if(m.boss){set(b.children[0],m.boss.name);b.children[1].firstChild.style.width=clamp(m.boss.f.hp/m.boss.f.max,0,1)*100+'%'}$('#hp i').style.width=clamp(m.hp,0,100)+'%';
  if(m.mark){mv.copy(m.mark);mv.y+=2.4;way(Math.round(mv.distanceTo(cam.position)*3.281)+' ft')}}
function way(text){{const w=$('#way');mv.project(cam);let x=mv.x,y=mv.y;if(mv.z>1){x=-x;y=-1}const e=Math.max(Math.abs(x)/.9,Math.abs(y)/.72);w.classList.toggle('off',e>1);if(e>1){x/=e;y/=e}w.style.transform=`translate(${(x*.5+.5)*innerWidth}px,${(.5-y*.5)*innerHeight}px)`;if(w.lastChild.textContent!==text)w.lastChild.textContent=text}}
function pickHero(k){if(Mi.M.on&&k!==H.hero){D.toast('Leave the mission first to change hero.');return}if(Sp.S.mode&&!H.HERO[k].fly){D.toast('Only a hero who flies can be up here.');return}if(k!==H.hero)H.choose(k,!playing);kit()}
for(const q of['#cards','#who div'])$(q).replaceChildren(...H.ORDER.map(k=>{const e=document.createElement('button'),b=document.createElement('b'),t=document.createElement('span');e.dataset.hero=k;b.textContent=H.HERO[k].name;t.textContent=H.HERO[k].line;e.append(b,t);e.onclick=()=>{pickHero(k);if(playing){$('#who').hidden=true;lock()}};return e}));
$('#bHero').onclick=()=>{document.exitPointerLock?.();$('#who').hidden=false};
// ---- maps ----
const MP={x0:-560,z0:-1020,w:1120,h:2030},big=document.createElement('canvas');big.width=1120;big.height=2030;
function drawMap(){const c=big.getContext('2d');c.translate(560,1020);c.fillStyle='#1c3442';c.fillRect(-560,-1020,1120,2030);c.fillStyle='#5f6f4c';c.beginPath();for(let z=P.LZ0;z<=P.LZ1;z+=8)c.lineTo(P.westX(z),z);for(let z=P.LZ1;z>=P.LZ0;z-=8)c.lineTo(P.eastX(z),z);c.fill();c.fillStyle='#2c2f33';for(let i=0;i<8;i++)for(let r=0;r<P.NR;r++)if(P.aveAt(i,r))c.fillRect(P.ax(i)-10,P.S[r].z-9,20,P.S[r+1].z-P.S[r].z+18);for(let j=0;j<=P.NR;j++)for(let k=0;k<7;k++)if(P.strAt(j,k))c.fillRect(P.ax(k),P.S[j].z-P.S[j].road,122,P.S[j].road*2);
  for(const b of P.blocks){c.fillStyle='#75787a';if(b.polys)for(const p of b.polys){c.beginPath();p.forEach(q=>c.lineTo(...q));c.fill()}else c.fillRect(b.pad[0],b.pad[1],b.pad[2]-b.pad[0],b.pad[3]-b.pad[1])}
  c.fillStyle='#55743a';c.fillRect(P.PARK.x0,P.PARK.z0,P.PARK.x1-P.PARK.x0,P.PARK.z1-P.PARK.z0);c.fillStyle='#2a5a70';c.beginPath();c.ellipse(P.LAKE.x,P.LAKE.z,P.LAKE.rx,P.LAKE.rz,0,0,7);c.fill();
  for(const b of P.buildings){c.fillStyle=b.enter?'#e2c892':'#a9a59c';if(b.special)c.fillStyle='#e2643f';if(b.poly){c.beginPath();b.poly.forEach(q=>c.lineTo(...q));c.fill()}else c.fillRect(b.x0+.6,b.z0+.6,b.x1-b.x0-1.2,b.z1-b.z0-1.2)}
  const ln=(p,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();p.forEach(q=>c.lineTo(q[0],q[2]));c.closePath();c.stroke()};ln(Tr.subLine.p,'#4f9bff',6);ln(Tr.skyLines[0].p,'#37e0c8',6);for(const s of Tr.stations){c.fillStyle='#fff';c.strokeStyle=s.line==='sub'?'#1c5fc4':'#0a8f80';c.lineWidth=4;c.beginPath();c.arc(s.x,s.z,9,0,7);c.fill();c.stroke()}}
const mini=$('#mini canvas'),mc=mini.getContext('2d');function drawMini(){const w=mini.width,s=1.05;mc.save();mc.fillStyle='#1c3442';mc.fillRect(0,0,w,w);mc.translate(w/2,w/2);mc.scale(s,s);mc.rotate(-pl.yaw);mc.drawImage(big,MP.x0-pl.x,MP.z0-pl.z);mc.restore();mc.fillStyle='#fff';mc.strokeStyle='#111';mc.lineWidth=2;mc.beginPath();mc.moveTo(w/2,w/2-11);mc.lineTo(w/2+8,w/2+8);mc.lineTo(w/2,w/2+4);mc.lineTo(w/2-8,w/2+8);mc.closePath();mc.fill();mc.stroke()}
const PLACES=[['Sentinel Tower','tower'],['One Harbor Point','glasstower'],['City Hall','cityhall'],['City Police','police'],['City General Hospital','hospital'],['Museum of Natural Wonders','museum'],['Public Library','library'],['The Daily Signal','press']];
function toggleMap(){if(Mi.M.on&&$('#map').hidden){D.toast('The map is closed during a mission.');return}const m=$('#map');m.hidden=!m.hidden;if(!m.hidden){document.exitPointerLock?.();paintMap()}else lock()}
function paintMap(){const c=$('#bigmap');c.width=1120;c.height=2030;const g=c.getContext('2d');g.drawImage(big,0,0);const x=pl.x-MP.x0,y=pl.z-MP.z0;g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=5;g.beginPath();g.arc(x,y,16,0,7);g.fill();g.stroke()}
function drop(x,z,y,yaw){Sp.reset();leaveUp();H.st.climb=H.st.hoist=H.st.zip=null;H.st.glide=false;pl.swim=false;pl.ride=null;pl.fly=false;pl.under=false;pl.x=x;pl.z=z;pl.vx=pl.vy=pl.vz=0;pl.y=y??K.terrain(x,z);if(yaw!=null)pl.yaw=pl.face=yaw;pl.pitch=0;for(const o of B.near(x,z))if(y==null&&!o.b&&x>o.x0&&x<o.x1&&z>o.z0&&z<o.z1&&o.y1>pl.y&&!o.poly)pl.y=o.y1+.05;stepRooms(true);if(!K.clear(pl.x,pl.y,pl.z,K.solidsAt(pl.x,pl.z)))K.settle()}
function goMap(u,v){const x=u*MP.w+MP.x0,z=v*MP.h+MP.z0;if(!P.onLand(x,z))return false;$('#map').hidden=true;const b=P.buildings.find(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1);b?toDoor(b):drop(x,z);lock();return true}
$('#bigmap').onclick=e=>{const r=e.target.getBoundingClientRect();goMap((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)};
function toDoor(b){const d=[[0,1],[0,-1],[1,0],[-1,0]][b.poly?0:b.dir],h=(q)=>B.holes.some(h=>b.door[0]+d[0]*q>h[0]-.4&&b.door[0]+d[0]*q<h[2]+.4&&b.door[1]+d[1]*q>h[1]-.4&&b.door[1]+d[1]*q<h[3]+.4),q=b.special?9:h(4.2)?1.4:4.2;drop(b.door[0]+d[0]*q,b.door[1]+d[1]*q,null,Math.atan2(-d[0],d[1]))}
function toStation(s){if(s.line==='sub'){const z=s.z+13,x=s.x+11.7;drop(x,z,null,0)}else drop(s.axis==='z'?s.x+10.7:s.x+23.5,s.axis==='z'?s.z+23.5:s.z+10.7,null,s.axis==='z'?0:-Math.PI/2)}
function spawn(){drop(P.ax(5)-12.6,P.S[13].z+13,null,Math.PI*.02)}

// ---- hud ----
let ht=0,where='';function hud(dt){ht-=dt;if(ht>0)return;ht=.15;drawMini();const a=clamp(Math.round((pl.x-P.ax(0))/P.PITCH),0,7);let j=0;for(let k=0;k<=P.NR;k++)if(Math.abs(P.S[k].z-pl.z)<Math.abs(P.S[j].z-pl.z))j=k;let t,u;
  const near=Tr.stations.find(s=>Math.abs(s.x-pl.x)<(s.axis==='x'?26:14)&&Math.abs(s.z-pl.z)<(s.axis==='x'?14:44)&&(s.line==='sub'?pl.under:pl.y>s.y-1&&pl.y<s.y+3));const rm=inRoom();
  if(pl.ride){const q=pl.ride.t;t=q.line==='sub'?'Meridian Line':'Skyline Loop';u=(q.dwell>0?'At ':'Next stop: ')+q.stops[q.next].name}else if(pl.up){t=pl.up.b.name||'Apartment house';u=nth(pl.up.floor+1)+' floor'}else if(rm){t=rm.b.name||'Private house';u='Inside'}else if(near){t=near.name+' station';u=near.label}else if(pl.under&&!B.holes.some(h=>pl.x>h[0]&&pl.x<h[2]&&pl.z>h[1]&&pl.z<h[3])){t='Subway tunnel';u='Meridian Line'}else if(Sp.S.mode){({t,u}=Sp.say())}else if(!P.onLand(pl.x,pl.z)){t=pl.x>0?'East River Bridge':'The harbor';u='Outside the city'}else{t=P.DNAME[P.districtAt(pl.x,pl.z)];u=P.AVE[a]+' and '+P.streetName(j)}
  if(t+u!==where){where=t+u;$('#where b').textContent=t;$('#where span').textContent=u}
  $('#mode').textContent=Sp.S.mode?(pl.fly?Math.round(pl.speed*2.237).toLocaleString()+' mph':'')+(D.pad.boost?', boost on':''):pl.fly?Math.round(pl.speed*2.237)+' mph, '+Math.max(0,Math.round((pl.y-P.G(pl.x,pl.z))*3.281))+' ft up'+(D.pad.boost?', boost on':''):D.pad.boost?'Fast run on':'';$('#bFly').textContent=pl.fly?'Land':'Fly';if(!pl.fly&&pl.speed>22)$('#mode').textContent=Math.round(pl.speed*2.237)+' mph';
  const g=$('#grab'),n=H.st.near;g.hidden=!(n||H.st.hold)||isOpen();if(!g.hidden)g.querySelector('span').textContent=H.st.hold?'Put down':(H.hero==='magic'?'Take hold of the ':'Pick up the ')+n.name;$('#aim').hidden=!H.aiming()||pl.up||pl.ride||isOpen()}

D.init({playing:()=>playing,turn:(a,b)=>turn(a,b,1),yaw:()=>pl.yaw,pitch:()=>pl.pitch,face:()=>pl.face,jump:()=>{if(!pl.fly)jump()},use:()=>{if(act)openLift()},first:()=>first=!first,time:()=>setTime(tB+1),fly,press:H.press,mission:()=>brief(),hero:d=>{const i=H.ORDER.indexOf(H.hero);pickHero(H.ORDER[(i+d+4)%4]);D.toast(H.cur().name+'. '+H.cur().line+'.')},map:toggleMap,goMap,where:()=>[(pl.x-MP.x0)/MP.w,(pl.z-MP.z0)/MP.h],
 help:()=>{document.exitPointerLock?.();$('#help').hidden=false}});
// ---- frame ----
let last=0,slow=0,fast=0,clock=0,orb=0;
function draw(){stepRelief(cam.position,level<3&&!pl.up);for(const o of B.lod){const d=(o.c.x-cam.position.x)**2+(o.c.z-cam.position.z)**2+(o.c.y-cam.position.y)**2;o.m.visible=d<(o.d+o.r)**2&&!(o.n&&d<o.n*o.n)}dome.position.copy(cam.position);if(level<2&&comp)comp.render();else R.render(scene,cam)}
function sim(dt){const w=dt*H.st.slow*Mi.M.slow,low=!(Sp.S.mode&&pl.y>2600||Sp.S.mode>1);clock+=w;M.U.uTime.value=clock;stepSky(dt);D.poll(dt);if(low){Tr.stepTrains(w,cam.position);Pr.stepTraffic(w,clock,playing&&!pl.up?pl:null,cam.position)}if(playing)step(dt*Mi.M.slow);else H.still(dt);L0.stepBodies(w,cam.position);if(playing&&!isOpen())Mi.step(w,dt);if(low)Pe.stepPeople(w,clock,playing?pl:idle,cam.position,H.st);F.light.v=lerp([1,.5,.5,.16][tA],[1,.5,.5,.16][tB],clamp(tK,0,1));F.stepFx(w);stepRooms();stepDoors(dt,K.active.values(),pl);
  if(playing){look();K.camera(cam,dt,first);const ci=Mi.M.cine;if(ci){cam.position.set(...ci.p);cam.lookAt(...ci.l);K.fig.visible=true}hud(dt);missionHud(dt);const q=H.st;q.shake=Math.max(0,q.shake-dt*2.2);if(q.shake>0){const a=q.shake*q.shake*.35;cam.position.x+=(Math.random()-.5)*a;cam.position.y+=(Math.random()-.5)*a;cam.position.z+=(Math.random()-.5)*a}fov1=lerp(fov1,q.fov,1-Math.exp(-dt*6));if(Math.abs(cam.fov-fov0-fov1)>.02){cam.fov=fov0+fov1;cam.updateProjectionMatrix()}cloth.visible=K.fig.visible}
  else{orb+=dt*.02;const a=2.86+orb;cam.position.set(80+Math.sin(a)*560,215,-60-Math.cos(a)*0-520+orb*60);cam.lookAt(40,115,260);K.fig.visible=cloth.visible=false}W.stepWater(w,cam.position.x,cam.position.y,cam.position.z);
  const x=Sp.step(dt,cam,{a:tA,b:tB,k:clamp(tK,0,1)},L,dome);if(Sp.S.note){D.toast(Sp.S.note);Sp.S.note=null}if(x==null&&upHigh){expo=M.applyPreset(tA,tB,clamp(tK,0,1),L);R.shadowMap.needsUpdate=true}upHigh=x!=null;R.toneMappingExposure=x??expo;stepSun()}
let upHigh=false;
let fpsN=0,fpsT=0,fov1=0;const idle={x:0,y:500,z:0,under:false,speed:0};
function frame(t){requestAnimationFrame(frame);const raw=(t-last)/1000;last=t;if(self.__stop)return;if(raw<.5){fpsN++;fpsT+=raw;if(fpsT>1){$('#fps').textContent=`Running at ${Math.round(fpsN/fpsT)} frames per second.`;fpsN=fpsT=0}}const dt=clamp(raw,0,.05);sim(dt);draw();if(document.visibilityState==='visible'&&raw<.5&&!locked){if(raw>.03)slow+=raw;else slow=Math.max(0,slow-raw*2);if(slow>2.5&&level<3){slow=0;quality(level+1);$('#qual').value=level}}}
let locked=false;$('#qual').onchange=e=>{locked=true;quality(+e.target.value)};
function begin(){playing=true;$('#start').hidden=true;document.body.classList.add('play');lock()}
$('#go').onclick=begin;
const say=(t,k)=>{$('#load span').textContent=t;$('#load i').style.width=k*100+'%';return new Promise(r=>setTimeout(r,16))};
async function boot(saved){try{
  await say('Drawing the street plan',.05);P.layout();const E=P.buildings.filter(b=>b.enter);doors.push(...E);
  await say('Paving streets',.15);B.ground();
  let i=0;for(const b of P.buildings){B.building(b);if(++i%120===0)await say('Raising buildings: '+i+' of '+P.buildings.length,.2+.4*i/P.buildings.length)}for(const b of P.blocks)if(b.site)B.site(b);
  await say('Bridging the river',.64);B.surroundings();await say('Laying track',.7);Tr.buildTransit();await say('Planting trees and parking cars',.8);const s=Pr.props();s.leaves=buildDoors();self.stats={...s,buildings:P.buildings.length,enter:E.length};B.flush();B.flushSigns();drawMap();await say('Turning on the lights',.93);
  $('#facts').textContent=`${P.buildings.length.toLocaleString()} buildings, ${E.length.toLocaleString()} you can walk into (${Math.round(E.length/P.buildings.length*100)}%)`;
  const pc=$('#places');pc.replaceChildren(...PLACES.map(([n,k])=>{const b=P.buildings.find(b=>b.special===k),e=document.createElement('button');e.textContent=n;e.onclick=()=>{$('#map').hidden=true;toDoor(b);lock()};return e}),...Tr.stations.filter(s=>s.line==='sub'?s.r===12:s.name==='11th St'&&s.x<0||s.name==='Exchange').map(s=>{const e=document.createElement('button');e.textContent=s.name+(s.line==='sub'?' subway':' sky rail');e.onclick=()=>{$('#map').hidden=true;toStation(s);lock()};return e}));
  M.U.uPk.value.set(P.PARK.x0,P.PARK.z0,P.PARK.x1,P.PARK.z1);Pe.people();Pr.moving3.add(Pe.mesh);Pr.moving3.add(Pe.close);Object.assign(L0.env,{traffic:Pr.cars,take:Pr.takeCar,water:W.waterY,wet:K.wet,floor:K.terrain,splash:W.splash,poly:K.polyPush,hit:(x,y,z,s)=>{Pe.scare(x,z,12+s,3.2,y);const d=Math.hypot(x-pl.x,y-pl.y,z-pl.z);H.st.shake=Math.max(H.st.shake,clamp(s/22,0,1)*clamp(1-d/45,0,1));if(d<40)D.rumble(clamp(s/20*(1-d/40),0,1),clamp(s/16*(1-d/40),0,1),200)}});H.init(cam,{rumble:D.rumble,toast:D.toast});if(saved?.hero)H.choose(saved.hero,true);kit();for(const m of initRelief(B.world))Pr.moving3.add(m);expo=M.applyPreset(1,1,1,L);quality(level);farShadow(R,B.world,Pr.moving3);$('#qual').value=level;spawn();K.camera(cam,.1,false);
  if(saved?.x!=null){Object.assign(pl,{x:saved.x,y:saved.y,z:saved.z,yaw:saved.yaw});if(saved.t!=null)setTime(saved.t);if(saved.on)begin()}
  if(R.compileAsync)await R.compileAsync(scene,cam).catch(()=>{});
  $('#load').hidden=true;$('#go').hidden=false;$('#facts').hidden=false;requestAnimationFrame(t=>{last=t;frame(t)});self.ready=1}
 catch(e){console.error(e.stack);$('#load span').textContent='The city could not load: '+e.message}}
self.claude?.hot?.snapshot?.(()=>({x:pl.x,y:pl.up?pl.up.b.y:pl.y,z:pl.z,yaw:pl.yaw,t:tB,on:playing,hero:H.hero}));
if(self.claude?.hot?.ready)self.claude.hot.ready(d=>boot(d));else boot(self.claude?.hot?.data);
self.G={D,Fi:{cape:getCape,hand},first:()=>first,open:isOpen,time:()=>tB,pl,cam,scene,P,Tr,K,B,R,M,Pr,I,doors,setTime,drop,toDoor,toStation,goUp,goRoof,goLobby,begin,sim,draw,quality,key,look,act:()=>act,openLift,fly,jump,Mi,brief,H,F,W,Pe,Sp,L:L0,pickHero,
 now(t){tA=tB=t;tK=1;expo=M.applyPreset(t,t,1,L);farShadow(R,B.world,Pr.moving3)},info:()=>shot?.info,relief:reliefInfo,level:()=>level,rooms:()=>stepRooms(true)};
