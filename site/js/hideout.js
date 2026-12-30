// Blackline's hideout: the loft on top of Foundry House, the workshop behind its shutters, and the basement with his computer. This file runs the
// place: it builds the rooms (denrooms.js, denkit.js) in small portions, shows the city on the screens and on the table, and lets the player
// take over any camera in the city. main.js calls prepare(), step() and render(); while S.view is set the player looks through a camera.
import * as T from 'three';
import * as P from './plan.js';import * as I from './interiors.js';import * as K from './player.js';import * as Tr from './transit.js';import * as Sfx from './sound.js';import * as Mi from './missions.js';import * as H from './heroes.js';import * as Ev from './events.js';import * as Mo from './moto.js';import * as Me from './melee.js';import * as F_ from './fx.js';
import {U} from './shaders.js';import {clamp,lerp,RNG} from './util.js';
import {keep} from './vigilhero.js';import {dress as wearIt,suitOf,look as Hstyle} from './figure.js';import {bake,meshes,shared} from './denkit.js';import * as Rm from './denrooms.js';import {slices,warm} from './realm.js';
const {pl}=K,$=q=>document.querySelector(q);
/** on: he is in the basement; view: the camera he looks through; tip: he heard something on the police radio */
export const S={on:false,view:null,tip:0,at:0,ready:false,busy:false,bike:null,big:0};
let c=null;/* what main.js lends: scene, cam, R, world, hemi, sun, dome, toast, lod(cam,h,k), paint() */
const V=T.Vector3,near=(x,z,a,r)=>Math.hypot(x-a[0],z-a[1])<r;
export const home=()=>S.b||=P.buildings.find(b=>b.hide);
/** only he knows the way down */
export const mine=()=>H.hero==='vigil';
// ---- the cameras: place in the city, height over the ground, what they look at, field of view ----
const st=(n,l)=>Tr.stations.find(s=>s.name===n&&s.line===l),mid=k=>{const b=P.buildings.find(b=>b.special===k);return[(b.x0+b.x1)/2,(b.z0+b.z1)/2,b]};
const SPOT=[()=>[[205,148,9],[140,112,14],72],()=>[[-52,293,8],[-300,303,3],58],()=>[[62,-82,17],[-40,-260,4],62],()=>[[-560,318,15],[-736,300,16],60],()=>[[-193,232,8],[-250,196,6],64],()=>[[172,774,10],[120,730,7],62],()=>[[72,682,12],[4,760,40],72],()=>[[330,462,8.5],[420,434,2],62],()=>[[-192,391,7.5],[-90,381,3],62],()=>[[-70,-846,8],[70,-836,2],60],
 ()=>[[-437,-150,8],[-426,-330,2],58],()=>[[194,-596,9],[250,-632,9],66],()=>{const s=st('12th St','sub');return[[s.x+11,s.z-24,s.y+3.4,1],[s.x+9,s.z+20,s.y+.6,1],66]},()=>{const s=st('11th St','sky');return[[s.x+7.5,s.z-24,s.y+3.6,1],[s.x+2,s.z+20,s.y+.4,1],64]},()=>[[-296,-226,9],[-244,-266,7],64],()=>[[535,318,26],[700,302,10],58],
 ()=>[[1400,-45,9],[1370,-6,8],66],()=>{const [x0,z0,x1,z1]=P.isle.pad(P.isle.FIELD?.c??2,P.isle.FIELD?.r??12,2);return[[x0+14,z0+14,26],[(x0+x1)/2,(z0+z1)/2,0],62]},()=>[[1290,310,8],[1420,302,2],58],()=>[[1052,560,16],[985,650,2],62],
 ()=>{const [x,z,b]=mid('tower');return[[x+16,z+16,b.top-2,1],[x+420,z+330,40,1],64]},()=>[[-640,302,30],[-420,300,6],60],()=>[[-1614,-104,12],[-1628,-260,16],66],()=>[[-1432,178,24],[-1330,226,10],66],()=>[[-1306,30,10],[-1245,14,2],66]];
export const CAMS=Rm.CAMS.map(([n,d],i)=>({n,d,i,fov:60}));
function place(q){if(q.p)return q;const [p,l,f]=SPOT[q.i](),y=a=>a[3]?a[2]:Math.max(K.terrain(a[0],a[1]),-1)+a[2];q.p=new V(p[0],y(p),p[1]);q.l=new V(l[0],y(l),l[1]);q.fov=f;const d=q.l.clone().sub(q.p);q.yaw=Math.atan2(d.x,-d.z);q.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));return q}
/** where there is trouble now: a camera on the nearest free corner of the street */
function alert(){const e=Mi.M.ev?.site;if(!e)return null;if(S.al?.e===e)return S.al;const y=K.terrain(e.x,e.z);let best=null;for(let i=0;i<24;i++){const a=i/24*6.283,r=i%2?17:24,x=e.x+Math.sin(a)*r,z=e.z+Math.cos(a)*r,h=9,q=K.solidsAt(x,z).some(o=>x>o.x0-1&&x<o.x1+1&&z>o.z0-1&&z<o.z1+1&&o.y1>y+h-1);if(q)continue;const d=[(e.x-x)/r,-.33,(e.z-z)/r],hit=K.ray(x,y+h,z,d,r*.8);const s=hit?hit.t:99;if(!best||s>best.s)best={s,x,z}}
 if(!best)best={x:e.x+14,z:e.z+14};const p=new V(best.x,y+9,best.z),d=[e.x-best.x,-8,e.z-best.z];return S.al={e,n:'Trouble',d:Mi.M.ev.name||'Crime in progress',i:CAMS.length,p,fov:58,yaw:Math.atan2(d[0],-d[2]),pitch:Math.atan2(d[1],Math.hypot(d[0],d[2]))}}
const list=()=>{const a=alert();return a?[...CAMS,a]:CAMS};
// ---- building it ----
let den=null,job=null,suits=null,holo=null,feed=null;
/** everything is made in small portions while he walks about; asked for again, it hurries. Resolves when the basement can be entered */
export function prepare(){return job||=(async()=>{const k=await slices(Rm.basement());await slices(bake(k));const g=meshes(k);screens();sheets();const b=home(),X=Math.round((b.x0+b.x1)/2)-9,Z=Math.round(b.z0),Y=b.y-8;g.position.set(X,Y,Z);g.name='hideout';holo=table();g.add(holo);
  /* the bake knows places in the room; the lamps of the shader want them in the world */const u=g.userData.mat.uniforms;for(const a of[u.uLP.value,u.uPP.value])for(const q of a)q.add(g.position);
  const col=k.col.map(o=>({x0:o.x0+X,x1:o.x1+X,z0:o.z0+Z,z1:o.z1+Z,y0:o.y0+Y,y1:o.y1+Y})),W=(x0,z0,x1,z1)=>col.push({x0:X+x0,x1:X+x1,z0:Z+z0,z1:Z+z1,y0:Y-1,y1:Y+Rm.BH});W(-1,-1,0,Rm.BD+1);W(Rm.BW,-1,Rm.BW+1,Rm.BD+1);W(-1,-1,Rm.BW+1,0);W(-1,Rm.BD,7.8,Rm.BD+1);W(10.2,Rm.BD,Rm.BW+1,Rm.BD+1);col.push({x0:X-1,x1:X+Rm.BW+1,z0:Z-1,z1:Z+Rm.BD+2,y0:Y+Rm.BH-.5,y1:Y+Rm.BH+1});
  den={g,col,lift:[X+Rm.AT.lift[0],Z+Rm.AT.lift[1]],b,floor:-1,x0:X,x1:X+Rm.BW,z0:Z,z1:Z+Rm.BD,y:Y,W:Rm.BW,D:Rm.BD,H:Rm.BH,kind:'den',keep:true,say:['The hideout','Under Foundry House'],X,Z};
  await ready(g);S.ready=true;S.dressed=dress().catch(e=>console.warn('hideout',e.message));return den})()}
// ---- the rooms above ground: the loft under the roof and the closed workshop in the street ----
const flats={};
/** where a room of the house stands and what it needs to know about the front of the house */
const PLACE={workshop(b){const o=b.fr||P.front(b),W=o.rw,X=b.x1-o.rx-W,q=a=>o.rx+W-a;return{at:[X,b.y,b.z0+.3],amb:[.030,.029,.030],o:{W,D:o.D-.35,H:o.h,door:[q(o.door.x1),q(o.door.x0),o.door.y1],roll:[q(o.roll[2]),q(o.roll[0]),o.roll[3]],wins:o.glass.map(g=>[q(g[2]),g[1],q(g[0]),g[3]]),lift:[q(b.W/2),0]}}},
 loft(b){const n=I.floorsOf(b),sty=P.STY[b.style],W=b.W-.5,k=Math.max(1,Math.round(b.W/sty.bay)),w=b.W/k,S=sty.w,H=b.fh-.3,wins=[];for(let i=0;i<k;i++)wins.push([W-((i+S[1])*w-.25),S[2]*b.fh,W-((i+S[0])*w-.25),Math.min(H-.1,S[3]*b.fh)]);return{at:[b.x1-.25-W,b.y+b.gh+(n-1)*b.fh,b.z0+.25],amb:[.040,.036,.032],floor:n,o:{W,D:20,H,wins,lift:[W-2.1,0]}}}};
function* raise(name){const b=home(),q=PLACE[name](b),{W,D,H}=q.o,[X,Y,Z]=q.at,k=yield* Rm[name](q.o);yield* bake(k,{amb:q.amb});const g=meshes(k);g.position.set(X,Y,Z);g.name=name;const u=g.userData.mat.uniforms;for(const a of[u.uLP.value,u.uPP.value])for(const p of a)p.add(g.position);sheets();
 flats[name]={g,b,col:k.col.map(o=>({x0:o.x0+X,x1:o.x1+X,z0:o.z0+Z,z1:o.z1+Z,y0:o.y0+Y,y1:o.y1+Y})),lift:[X+q.o.lift[0],Z+D-1.2],floor:q.floor||0,x0:X,x1:X+W,z0:Z,z1:Z+D,y:Y,W,D,H,kind:name,keep:true,X,Z,say:name==='loft'?['Blackline’s loft','Foundry House, top floor']:['Ace Cycle Repair','Closed for years']}}
/** a room now, however long it takes; near() has usually made it before */
const flat=name=>{if(!flats[name])for(const _ of raise(name));return flats[name]};
let early=null;const nearby=()=>{if(early||self.__shots)return;const b=home();if(b&&Math.hypot(pl.x-b.door[0],pl.z-b.door[1])<260)early=(async()=>{for(const n of['workshop','loft'])if(!flats[n]){const g=raise(n);await slices((function*(){for(;;){if(flats[n])return;const r=g.next();if(r.done)return;yield}})())}for(const n in flats)if(!flats[n].g.parent)await ready(flats[n].g)})()};
function sheets(){if(shared.tP.value)return;const t=new T.CanvasTexture(Rm.art());t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;shared.tP.value=t}
/** daylight in the windows: the colour of the sky of this hour */
function daylight(){for(const n in flats){if(!flats[n].g.visible&&used(flats[n].g))flats[n].g.visible=true;const v=flats[n].g.userData.mat.uniforms.uSky.value,a=U.uMid.value,h=U.uHor.value;v.set(a.r+h.r,a.g+h.g,a.b+h.b).multiplyScalar(S.sky??4)}}
const at=(x,z)=>[den.X+x,den.Z+z];
/** the bike on its turntable, and the suits he does not wear in their cases */
async function dress(){const mk=(await import('./bikemodel.js')).make(),q=S.bike=mk.g;q.position.set(4,.016,18.5);q.rotation.y=Math.PI/2;den.g.add(q);const a=at(4,18.5);S.bikeCol={x0:a[0]-1.15,x1:a[0]+1.15,z0:a[1]-.42,z1:a[1]+.42,y0:den.y,y1:den.y+1.1};den.col.push(S.bikeCol);
const {loadComic,gun}=await import('./figure.js');await loadComic();const {hero,SUITS}=await import('./vigilhero.js');S.suits=SUITS;suits=[];const wear=new T.Group();wear.visible=false;den.g.add(wear);const has=SUITS.map((_,i)=>i).filter(i=>i!==suitOf('vigil'));
 for(let i=0;i<3;i++){const f=await hero(gun,has[i]),{root,J}=f,n=new T.Group();n.position.set(...CASE(i));n.rotation.y=Math.PI/2;n.add(root);for(const q of f.coats)n.add(q.mesh);wear.add(n);const L=(j,x,y=0,z=0)=>j.rotation.set(x,y,z);L(J.al,.05,0,-.13);L(J.ar,.05,0,.13);L(J.al.fore,.16);L(J.ar.fore,.16);root.traverse(m=>{if(m.isMesh)m.castShadow=false});
  /* only what belongs to this suit: the gun wears the paint of the whole city */root.traverse(m=>{if(/^vg/.test(m.material?.customProgramCacheKey()))lit(m.material)});lit(f.coat.mesh.material);
  /* let both coats fall once; after that they hang still */n.updateWorldMatrix(true,true);const was=[pl.vx,pl.vy,pl.vz,pl.ground,pl.y];for(const q of f.coats){q.reset=true;for(let s=0;s<50;s++){[pl.vx,pl.vy,pl.vz,pl.ground]=[0,0,0,false];q.step(1/40,0);[pl.vx,pl.vy,pl.vz,pl.ground,pl.y]=was;if(s%25===24)await new Promise(r=>setTimeout(r))}const m=q.mesh,W=m.position.clone();m.removeFromParent();m.position.copy(W).sub(den.g.position);m.castShadow=false;wear.add(m)}suits.push(f);hang(i,f.suit)}
 await ready(wear);den.g.add(wear);wear.visible=true}
/** shapes and shaders to the graphics card. It has to stand in the scene for that, unseen */
const used=g=>pl.up?.g===g||[...K.active.values()].some(a=>a.g===g);
async function ready(g){if(self.__shots)return;g.visible=used(g);c.scene.add(g);await warm(c.R,c.scene,c.cam,g,c.rt()).catch(()=>{});if(!used(g))c.scene.remove(g);g.visible=true}
/** the strips of light in the case fall on the suit too */
function lit(m){if(m.userData.lit)return;m.userData.lit=1;const was=m.onBeforeCompile,key=m.customProgramCacheKey();m.customProgramCacheKey=()=>key+'c';m.onBeforeCompile=(sh,r)=>{was.call(m,sh,r);sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',(/uniform float uLook/.test(sh.fragmentShader)?'outgoingLight*=uLook>2.5?.72:1.25;':'outgoingLight*=1.5;')+'\n#include <opaque_fragment>')};m.needsUpdate=true}
// ---- his suits: three hang in the cases, the fourth he wears ----
const CASE=i=>[Rm.BW-.55,.19,1.45+i*1.75];
/** suit n into case i */
function hang(i,n){const f=suits[i];f.dress(n);for(const q of f.coats)q.mesh.visible=q===f.coat}
/** he puts on suit n; the one he wore goes into the case where that one hung */
export function change(n){const was=suitOf('vigil');if(n===was||!suits||suits.length<3)return;const i=suits.findIndex(f=>f.suit===n);if(!wearIt('vigil',n))return;if(i>=0)hang(i,was);keep(n);Sfx.cue('ui',.3,1.1);Sfx.cue('air',.12,1.5);if(S.view?.ward)wardLabel()}
export const inCases=()=>suits?.map(f=>f.suit);
function wardLabel(){const e=$('#ward'),n=suitOf('vigil');e.querySelector('b').textContent=S.suits[n].name;e.querySelector('i').textContent=`Suit ${n+1} of ${S.suits.length}`}
/** in front of a case: he turns round, the camera looks at him, and he tries on one suit after the other */
export function wardrobe(){const Z=clamp(pl.z-den.Z,1.45,4.95),i=Math.round((Z-1.45)/1.75);pl.x=den.X+Rm.BW-2.15;pl.z=den.Z+1.45+i*1.75;pl.vx=pl.vy=pl.vz=0;const was=[Math.PI/2,-.04];pl.yaw=pl.face=-Math.PI/2;S.view={ward:true,q:place(CAMS[S.big]),yaw:.32,pitch:0,fov:46,was,t:0};document.body.classList.add('cctv');$('#ward').hidden=false;wardLabel();Sfx.cue('ui',.3,.9)}
const other=d=>{const n=S.suits.length;change((suitOf('vigil')+d+n)%n)};
// ---- what the screens show ----
const TW=5,TH=4;let ui,uiT=0,uiN=0;
function screens(){if(feed)return;const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter};feed={rt:new T.WebGLRenderTarget(1600,720,o),big:new T.WebGLRenderTarget(1024,576,{...o,samples:4}),cam:new T.PerspectiveCamera(60,16/9,.3,5000),n:0,k:0,t:9};shared.tF.value=feed.rt.texture;shared.tB.value=feed.big.texture;
 const a=document.createElement('canvas');a.width=a.height=1024;ui={g:a.getContext('2d'),t:new T.CanvasTexture(a),r:RNG(4),log:[]};ui.t.colorSpace=T.SRGBColorSpace;ui.t.generateMipmaps=false;ui.t.minFilter=T.LinearFilter;shared.tU.value=ui.t;for(let i=0;i<4;i++)paper(i)}
const F=(px,w=600)=>`${w} ${px}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`,BLUE='#4fb4ff',DIM='#1c4a72';
const clock=()=>new Date().toTimeString().slice(0,8);
let plan=null;/** the city from above, for his map program */
function sheet(w,h){if(plan)return plan;const a=plan=document.createElement('canvas');a.width=w;a.height=h;const g=a.getContext('2d'),s=Math.min(w/2860,h/2080);a.s=s;g.fillStyle='#0d2a44';for(const b of P.buildings)g.fillRect((b.x0+840)*s,(b.z0+1030)*s,Math.max(1,(b.x1-b.x0)*s),Math.max(1,(b.z1-b.z0)*s));return a}
function paper(q){const g=ui.g,x=q%2*512,y=(q>>1)*512,r=ui.r;g.save();g.beginPath();g.rect(x,y,512,512);g.clip();g.translate(x,y);g.fillStyle='#04090f';g.fillRect(0,0,512,512);const head=(t,s)=>{g.fillStyle='#0b2238';g.fillRect(0,0,512,40);g.fillStyle=BLUE;g.font=F(26,700);g.fillText(t,14,29);g.font=F(20);g.textAlign='right';g.fillText(s,498,28);g.textAlign='left'};const ev=Mi.M.ev?.site;
 if(q===0){head('CITY CAMERAS',CAMS.length+' on line');g.font=F(19);CAMS.forEach((c_,i)=>{const N=Math.ceil(CAMS.length/2),X=i<N?14:264,Y=66+(i%N)*(429/N),on=i===S.big;if(on){g.fillStyle='#123c63';g.fillRect(X-8,Y-21,242,32)}g.fillStyle=on?'#dff0ff':'#7fb6e4';g.fillText(String(i+1).padStart(2,'0')+'  '+c_.n,X,Y);g.fillStyle=r()<.04?'#ffb13a':'#3fe08a';g.fillRect(X+218,Y-11,9,9)})}
 else if(q===1){head('METRO NETWORK',clock());const a=sheet(500,364);g.drawImage(a,8,84);const D=(x,z,c_,R)=>{g.fillStyle=c_;g.beginPath();g.arc(8+(x+840)*a.s,84+(z+1030)*a.s,R,0,7);g.fill()};for(const s of Tr.stations)D(s.x,s.z,s.line==='sub'?'#2b7fd0':'#d08a2b',3);for(const c_ of CAMS)if(c_.p)D(c_.p.x,c_.p.z,c_.i===S.big?'#ffffff':BLUE,c_.i===S.big?6:3);const b=home();D(b.door[0],b.door[1],'#ffd27a',5);if(ev){D(ev.x,ev.z,'#ff4a38',8);g.strokeStyle='#ff4a38';g.lineWidth=2;g.beginPath();g.arc(8+(ev.x+840)*a.s,84+(ev.z+1030)*a.s,16,0,7);g.stroke()}g.fillStyle='#7fb6e4';g.font=F(19);g.fillText(`Trains running ${Tr.trains.length}    Signals 412 of 412    Intrusion alarms 0`,14,488)}
 else if(q===2){head('POLICE RADIO',ev?'ACTIVE CALL':'LISTENING');g.strokeStyle=ev?'#ff6a4a':BLUE;g.lineWidth=2;g.beginPath();for(let i=0;i<=120;i++){const v=(r()-.5)*(ev?90:34)*Math.exp(-Math.pow((i-60-20*Math.sin(uiN))/34,2));g.lineTo(14+i*4,110+v)}g.stroke();const L=ev?['All units: '+(Mi.M.ev.name||'crime in progress'),'Location marked on your screens','Two cars on the way','Caller says: hurry']:['Unit 12, clear at Bridge St','Traffic stop, 9th and Harbor','Noise complaint, Old Town','Unit 7 taking a break','Dispatch: quiet night so far','Harbor patrol reports nothing'];g.font=F(23);L.forEach((t,i)=>{g.fillStyle=i===uiN%L.length?'#dff0ff':'#5f94c0';g.fillText(t,16,210+i*46)})}
 else{head('NIGHT BIKE','CHARGE 100%');g.strokeStyle=BLUE;g.lineWidth=3;for(const X of[120,390]){for(const R of[74,64,50]){g.beginPath();g.arc(X,250,R,0,7);g.stroke()}}g.beginPath();g.moveTo(120,250);g.lineTo(180,150);g.lineTo(290,130);g.lineTo(430,165);g.lineTo(390,250);g.moveTo(180,150);g.lineTo(215,262);g.lineTo(330,262);g.lineTo(345,140);g.stroke();g.font=F(21);['Front drive','Rear drive','Cooling','Cloak plates'].forEach((t,i)=>{g.fillStyle='#7fb6e4';g.fillText(t,20,372+i*34);g.fillStyle=DIM;g.fillRect(190,358+i*34,290,12);g.fillStyle=BLUE;g.fillRect(190,358+i*34,290*(.72+.26*Math.sin(uiN*.4+i)),12)})}
 g.restore();ui.t.needsUpdate=true}
/** the city as light over the round table */
function table(){const g=new T.Group(),s=2.42/2860,pos=[],hk=[],ix=[],r=RNG(9);const box=(x0,z0,x1,z1,h,k)=>{const o=pos.length/3;for(const y of[0,h])for(const [x,z]of[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]){pos.push(x,y,z);hk.push(y?1:0,k)}for(const f of[[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])ix.push(o+f[0],o+f[1],o+f[2],o+f[0],o+f[2],o+f[3])};const X=x=>(x-570)*s,Zz=z=>(z+5)*s;
 for(const b of P.buildings)if(b.x0>-900)box(X(b.x0),Zz(b.z0),X(b.x1),Zz(b.z1),Math.max(.004,(b.top-b.y)*s*2.1),b.hide?2:r()*.6);
 /* the ground of both islands */const land=(w,e,z0,z1)=>{for(let z=z0;z<z1;z+=40){const o=pos.length/3,b=Math.min(z1,z+40);for(const [x,y]of[[w(z),z],[w(b),b],[e(b),b],[e(z),z]]){pos.push(X(x),-.002,Zz(y));hk.push(0,-1)}ix.push(o,o+1,o+2,o,o+2,o+3)}};land(P.westX,P.eastX,P.Z0,P.Z1);land(P.isle.west,P.isle.east,P.isle.Z0,P.isle.Z1);box(X(545),Zz(293),X(985),Zz(311),.012,.5);
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('aH',new T.Float32BufferAttribute(hk,2));G.setIndex(ix);
 const m=new T.Mesh(G,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uTime:U.uTime,uEv:{value:new T.Vector3()},uMe:{value:new T.Vector2()}},vertexShader:'attribute vec2 aH;varying vec2 vH;varying vec3 vP;void main(){vH=aH;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 vH;varying vec3 vP;uniform float uTime;uniform vec3 uEv;uniform vec2 uMe;void main(){float sw=fract(uTime*.09)*3.2-1.6,d=vP.x*.8+vP.z*.6-sw;float band=exp(-max(-d,0.)*7.)*step(d,0.);vec3 c=vec3(.06,.30,.85);float a=vH.y<-.5?.10+.03*step(.96,fract(vP.x*36.))+.03*step(.96,fract(vP.z*36.)):.16+.55*vH.x*vH.x+.5*step(.94,vH.x);if(vH.y>1.5){c=vec3(1.,.62,.18);a=1.6+.5*sin(uTime*4.);}a*=.62+1.3*band;if(uEv.z>.5){float r=length(vP.xz-uEv.xy);float w=fract(uTime*.8)*.16;a+=.9*(1.-smoothstep(.004,.012,abs(r-w)))*(1.-w*6.);if(r<.03){c=vec3(1.4,.16,.08);a+=.9;}else c=mix(c,vec3(1.4,.16,.08),(1.-smoothstep(.05,.16,r)));}gl_FragColor=vec4(c*a*(.93+.07*sin(uTime*37.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));m.renderOrder=8;m.frustumCulled=false;m.position.set(9,.985,10.5);g.add(m);g.userData.m=m;g.userData.to=(x,z)=>[X(x),Zz(z)];return g}
// ---- in and out ----
/** a short black cut: go() moves him while nothing can be seen */
export async function cut(go,text=''){if(S.busy)return;S.busy=true;const e=$('#cut');e.querySelector('span').textContent=text;e.hidden=false;e.getBoundingClientRect();e.classList.add('on');try{await new Promise(r=>setTimeout(r,self.__shots?0:260));await go()}finally{e.classList.remove('on');setTimeout(()=>{e.hidden=true;S.busy=false},self.__shots?0:320)}}
/** down to the basement; where: 'lift', 'bike' or 'desk' */
export const down=(where='lift')=>cut(async()=>{Sfx.cue('hum',.3,.7);await prepare();/* wherever he left it, the bike finds its own way home */if(Mo.S.on)Mo.off(true);if(Mo.S.out){Mo.hide();if(where!=='bike')where==='desk'||c.toast('The motorcycle has come home by itself.')}c.enter(den);S.on=true;S.at=0;const first=rehearse();const [x,z]=where==='bike'?at(6.1,18.5):where==='desk'?at(9,4.35):den.lift;pl.x=x;pl.z=z;pl.y=den.y+(where==='desk'?.45:0);pl.yaw=pl.face=where==='bike'?-Math.PI/2:0;pl.pitch=-.04;pl.vx=pl.vy=pl.vz=0;pl.ground=true;pl.fly=false;await first;Sfx.cue('metal',.2,.6)},where==='bike'?'Through the shutter':'Going down');
// ---- the motorcycle in and out through the shutter of the workshop ----
/** the shutter seen from the street: its middle, and the way out */
const gate=()=>{const b=home(),r=(b.fr||P.front(b)).roll;return[b.x1-(r[0]+r[2])/2,b.z0]};
/** down there the bike is his way out */
export const rideOut=()=>cut(()=>{const [x,z]=gate();let q=z-2.6;pl.vx=pl.vy=pl.vz=0;c.exit();S.on=false;pl.x=x;pl.z=q;pl.y=K.groundAt(x,q,K.terrain(x,q)+1,K.solidsAt(x,q));pl.ground=true;pl.fly=false;pl.yaw=pl.face=0;Mo.mount(x,pl.y,q,0);Mo.S.v=7.5;Sfx.cue('metal',.25,.5)},'Up the ramp');
/** in front of the shutter: only he knows that it opens. main.js asks after its own prompts */
export function street(){if(!mine()||pl.up||pl.ride||pl.swim||pl.fly||pl.under||S.busy||Mi.M.cine)return null;const [x,z]=gate(),d=Math.abs(pl.x-x),o=z-pl.z;if(Mo.S.on)return d<5&&o>-.5&&o<11&&Math.abs(Mo.S.v)<14?{text:'Ride into the hideout',go:()=>down('bike')}:null;return d<2.6&&o>0&&o<2.4&&!pl.indoor?{text:'Open the shutter: the hideout',go:()=>down()}:null}
/** the first time down, behind the black picture: every shader is made for the screens and for the room, every camera has drawn once and the
    room has been seen all round. Otherwise the game would stop for each of them while he looks about */
async function rehearse(){if(S.seen||self.__shots)return;S.seen=true;const {R,scene}=c,wait=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);await wait(S.dressed,6000);
 for(const rt of new Set([feed.rt,c.rt()])){const was=R.getRenderTarget();let j;try{R.setRenderTarget(rt);j=R.compileAsync(scene,c.cam)}finally{R.setRenderTarget(was)}await wait(j.catch(()=>{}),6000)}
 /* for these frames he wears another suit, so that changing is ready too */const suit=suitOf('vigil');wearIt('vigil',suit?0:1);const yaw=pl.yaw;S.fill=CAMS.length+1;const t=performance.now();while(S.fill>0&&S.on&&performance.now()-t<5000){pl.yaw=yaw+S.fill/(CAMS.length+1)*Math.PI*2;await new Promise(r=>requestAnimationFrame(r))}S.fill=0;pl.yaw=yaw;wearIt('vigil',suit)}
/** called by main.js whenever he is somewhere else */
export function left(){training(false);if(S.view)leave();S.on=false}
// ---- the punching bag ----
/* two hinges, the chain on the ceiling and the bag on the chain: how far each hangs over in x and z, how fast that changes, and a twist */
const bag={a:[0,0],va:[0,0],b:[0,0],vb:[0,0],w:0,vw:0,told:false,n:0};
const BAG={p:{x:0,y:0,z:0},eye:1.32,kind:'bag',dist(x,y,z){const t=den.y+1.35;return Math.max(0,Math.hypot(x-this.p.x,z-this.p.z,Math.max(0,Math.abs(y-t)-.6))-.19)},
 hit(d,k,o){const f=clamp(o.f*.055+(o.fin?.35:.12),.3,2.1),s=(Math.random()-.5)*.5;for(const i of[0,1]){const q=o.dir[i*2];bag.va[i]+=q*f*.30;bag.vb[i]+=q*f*2.3+(i?s:-s)*f*.35}bag.vw+=s*f*7;bag.n++;Sfx.cue('metal',o.fin?.13:.06,1.7+Math.random()*.3);F_.puff(this.p.x-o.dir[0]*.2,den.y+1.4,this.p.z-o.dir[2]*.2,{n:o.fin?9:4,v:1.1,life:.8,size:.09,grow:1.6,c:[.34,.31,.27],a:.22,drag:3})}};
function swing(dt){const L=den.g.userData.loose;if(!L?.bag)return;for(let n=Math.ceil(dt/.012),h=dt/n;n--;){for(const i of[0,1]){bag.va[i]+=(-6.2*bag.a[i]-.62*bag.va[i])*h;bag.a[i]=clamp(bag.a[i]+bag.va[i]*h,-.34,.34);bag.vb[i]+=(-46*(bag.b[i]-bag.a[i])-2.3*bag.vb[i])*h;bag.b[i]=clamp(bag.b[i]+bag.vb[i]*h,-.8,.8)}bag.vw+=(-9*bag.w-1.1*bag.vw)*h;bag.w+=bag.vw*h}
 /* leaning over towards +x is a turn about z the other way for something that hangs */const h=L.chain,b=L.bag,l=h.position.y-b.userData.y0||(b.userData.y0=b.position.y,b.userData.x=b.position.x,b.userData.z=b.position.z,h.position.y-b.position.y);h.rotation.set(-bag.a[1],0,bag.a[0]);b.rotation.set(-bag.b[1],bag.w,bag.b[0],'XZY');b.position.set(b.userData.x+Math.sin(bag.a[0])*l,h.position.y-l*Math.cos(bag.a[0])*Math.cos(bag.a[1]),b.userData.z+Math.sin(bag.a[1])*l);
 BAG.p.x=den.X+b.position.x+Math.sin(bag.b[0])*1.15;BAG.p.z=den.Z+b.position.z+Math.sin(bag.b[1])*1.15;BAG.p.y=den.y;
 if(!bag.told&&Math.hypot(pl.x-BAG.p.x,pl.z-BAG.p.z)<2){bag.told=true;c.toast('Hit the bag with Square, or Q on the keyboard.')}}
/** the bag can be hit only while he is down here */
const training=on=>{const i=Me.targets.indexOf(BAG);if(on&&i<0)Me.targets.push(BAG);else if(!on&&i>=0)Me.targets.splice(i,1)};
export const theBag=()=>({...bag,x:BAG.p.x,z:BAG.p.z});
// ---- the computer ----
export function look(){if(pl.up?.kind==='loft'&&mine()&&near(pl.x-pl.up.X,pl.z-pl.up.Z,[.9,10.5],1.1))return{text:'Pull the odd book: the hidden way down',go:()=>down()};if(!S.on)return null;const X=pl.x-den.X,Z=pl.z-den.Z,A=Rm.AT;if(S.view)return{text:S.view.ward?'Go out in this suit':'Leave the cameras',go:leave,quiet:true};if(near(X,Z,A.desk,1.7))return{text:'Use the computer',go:()=>watch(Mi.M.ev?.site?CAMS.length:S.big)};if(near(X,Z,[6.4,4.6],.9))return{text:'Listen to the police radio',go:radio};if(suits?.length===3&&X>Rm.BW-3.4&&Z>.5&&Z<5.9)return Hstyle.comic?{text:'Choose a suit',go:wardrobe}:null;if(S.bike&&near(X,Z,[4,18.5],2.7))return{text:'Ride out',go:rideOut};return null}
/** look through camera n */
export function watch(n=0){const L=list();n=(n+L.length)%L.length;const q=n<CAMS.length?place(L[n]):L[n];Sfx.cue('ui',.3,S.view?1.25:.9);S.view={q,n,yaw:0,pitch:0,fov:q.fov,was:S.view?.was||[pl.yaw,pl.pitch],t:0};if(n<CAMS.length)S.big=n;document.body.classList.add('cctv');$('#cctv').hidden=false;label()}
export function leave(){if(!S.view)return;[pl.yaw,pl.pitch]=S.view.was;if(S.view.ward){pl.yaw=pl.face=-Math.PI/2}S.view=null;document.body.classList.remove('cctv');$('#cctv').hidden=$('#ward').hidden=true;Sfx.cue('ui',.25,.7)}
export const turnTo=d=>S.view&&watch(S.view.n+d);
/** the mouse or the right stick turns the camera on its post */
export function turn(dx,dy){const v=S.view;if(!v)return false;if(v.ward){v.yaw+=dx*.9;v.pitch=clamp(v.pitch+dy*.6,-.12,.7);return true}const k=v.fov/62;v.yaw=v.q.i===20?v.yaw+dx*k:clamp(v.yaw+dx*k,-1.5,1.5);v.pitch=clamp(v.pitch-dy*k,-.75-v.q.pitch,.6-v.q.pitch);return true}
/** a button while he looks through a camera; every button has a job here or none */
export function press(b){if(!S.view)return false;if(S.view.ward){if(b==='left')other(-1);else if(b==='right')other(1);else if(b!=='radio')leave();return true}if(b==='left')turnTo(-1);else if(b==='right')turnTo(1);else if(b==='back'||b==='down')leave();else if(b==='radio')radio();else if(b==='alert'&&alert())watch(CAMS.length);return true}
export function key(k){if(!S.view)return false;if(S.view.ward){const b={ArrowLeft:'left',KeyA:'left',BracketLeft:'left',ArrowRight:'right',KeyD:'right',BracketRight:'right',KeyC:'back',Escape:'back',KeyE:'back',Backspace:'back',Space:'back',Enter:'back'}[k];if(b)press(b);return k!=='KeyU'&&k!=='KeyT'&&k!=='KeyM'}const b={KeyA:0,KeyD:0,ArrowLeft:'left',ArrowRight:'right',BracketLeft:'left',BracketRight:'right',KeyC:'back',Escape:'back',KeyE:'back',Backspace:'back',KeyQ:'radio',Space:'alert'}[k];if(b)press(b);return k!=='KeyU'&&k!=='KeyT'&&k!=='KeyM'}
function label(){const v=S.view,q=v.q,e=$('#cctv'),n=q.i>=CAMS.length;e.classList.toggle('hot',n);e.querySelector('b').textContent=(n?'':'Camera '+(v.n+1)+': ')+q.n;e.querySelector('i').textContent=q.d}
/** what the police hear, he hears: trouble starts somewhere near as soon as he is out in the street */
function radio(){Sfx.cue('ui',.3,1.4);if(Mi.M.ev?.site){c.toast('Police radio: '+(Mi.M.ev.name||'crime in progress')+'. It is on the screens now.');watch(CAMS.length);return}S.tip=1.6;c.toast('Police radio: a call is coming in close by. Go up to the street and you will find it.')}
// ---- every frame ----
const eye={x:0,y:0,z:0};
/** whose surroundings the city fills with people and cars while he is down here: those of the camera he watches */
export function body(){if(!S.on)return null;const q=(S.view?S.view.q:place(CAMS[S.big])),d=26,x=q.p.x+Math.sin(q.yaw)*d,z=q.p.z-Math.cos(q.yaw)*d,o=S.body||=Object.create(pl);const y=K.terrain(x,z),under=q.p.y<K.terrain(q.p.x,q.p.z)-1;for(const [k,v]of[['x',x],['z',z],['y',under?q.p.y-3:y+26],['vx',0],['vy',0],['vz',0],['speed',0],['under',under],['up',null],['ride',null],['ghost',false]])Object.defineProperty(o,k,{value:v,writable:true,configurable:true});return o}
export const eyeCam=()=>S.view&&!S.view.ward?c.cam:feed?.cam||c.cam;
export function step(dt,keys,pad){if(S.tip&&!pl.up&&!pl.indoor&&!pl.ride&&!pl.under&&(S.tip-=dt)<=0){S.tip=Ev.call()?0:1.5}
 nearby();daylight();if(!S.on)return;if(pl.up!==den){left();return}S.at+=dt;const v=S.view;training(!v);swing(dt);
 if(v?.ward){v.t+=dt;/* the right stick or the mouse goes round him; zoom as in the cameras */const z=(keys.fire||pad.fire?1:0)-(keys.aim||pad.aim?1:0);if(z)v.fov=clamp(v.fov*Math.exp(-z*dt*1.2),16,50)}
 else if(v){v.t+=dt;const z=(keys.fire||pad.fire?1:0)-(keys.aim||pad.aim?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+(pad.move?.[0]||0),u=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-(pad.move?.[1]||0);if(z)v.fov=clamp(v.fov*Math.exp(-z*dt*1.5),7,78);if(s||u)turn(s*dt*1.1,-u*dt*.8);const e=$('#cctv');if((v.lt=(v.lt||0)-dt)<=0){v.lt=.25;e.querySelector('time').textContent=clock();e.querySelector('u').textContent='x'+(v.q.fov/v.fov).toFixed(1);const h=!!alert();e.querySelector('.al').hidden=!h||v.n===CAMS.length}if(v.n===CAMS.length&&!alert())watch(S.big)}
 else{/* the big screen goes round the city by itself, and to where there is trouble */feed.t-=dt;if(feed.t<0){feed.t=11;S.big=(S.big+1)%CAMS.length}}
 if((uiT-=dt)<0){uiT=.45;uiN++;paper([0,1,2,1,3,2][uiN%6])}
 if(holo){const m=holo.userData.m.material.uniforms,e=Mi.M.ev?.site;if(e){const [x,z]=holo.userData.to(e.x,e.z);m.uEv.value.set(x,z,1)}else m.uEv.value.z=0}}
/** the camera of the game stands where the watched camera stands */
export function aim(cam){const v=S.view;if(!v)return false;if(v.ward){const a=v.yaw,x=pl.x,z=pl.z,d=2.95,h=1.95+v.pitch*1.3,k=clamp((v.fov-16)/24,0,1);cam.position.set(clamp(x-Math.cos(a)*d,den.X+.4,den.X+Rm.BW-1.15),pl.y+h,clamp(z+Math.sin(a)*d,den.Z+.35,den.Z+Rm.BD-.4));cam.up.set(0,1,0);cam.lookAt(x,pl.y+lerp(1.52,.93,k),z);cam.fov=v.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();return false}const q=v.q,y=q.yaw+v.yaw,p=q.pitch+v.pitch,ch=Math.cos(p);cam.position.copy(q.p);cam.up.set(0,1,0);cam.lookAt(q.p.x+Math.sin(y)*ch,q.p.y+Math.sin(p),q.p.z-Math.cos(y)*ch);cam.fov=v.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();return true}
const seen=[];
/** one camera picture into a part of a sheet */
function shoot(q,rt,x,y,w,h,far){const f=feed.cam;place(q.i<CAMS.length?q:q);f.position.copy(q.p);f.fov=q.fov;f.aspect=w/h;const sway=q.i===20?0:Math.sin(U.uTime.value*.12+q.i*2)*.10,a=q.yaw+sway,ch=Math.cos(q.pitch);f.lookAt(q.p.x+Math.sin(a)*ch,q.p.y+Math.sin(q.pitch),q.p.z-Math.cos(a)*ch);f.updateProjectionMatrix();f.updateMatrixWorld();c.lod(f,h,far);rt.viewport.set(x,y,w,h);rt.scissor.set(x,y,w,h);rt.scissorTest=true;/* his other rooms show these pictures too: not while they are drawn */const tF=shared.tF.value,tB=shared.tB.value;shared.tF.value=shared.tB.value=null;c.R.setRenderTarget(rt);c.R.render(c.scene,f);shared.tF.value=tF;shared.tB.value=tB;S.cost=[c.R.info.render.calls,c.R.info.render.triangles]}
/** while he is in the basement: first a camera picture, then the room */
export function render(){const {R,scene,world,hemi,sun}=c,xp=R.toneMappingExposure;shared.uXp.value=xp;const a=alert(),big=a||CAMS[S.big];
 /* the city, without him */const kids=scene.children,vis=kids.map(o=>o.visible);den.g.visible=false;K.fig.visible=c.cloth.visible=false;feed.n++;const turnBig=S.fill?S.fill===CAMS.length+1:feed.n%2===1;if(S.fill>0)S.fill--;if(feed.fill==null){feed.fill=0;R.setRenderTarget(feed.rt);R.clear()}
 if(turnBig)shoot(big,feed.big,0,0,1024,576,1.7);else{const i=feed.k++%(S.fill?CAMS.length:20);shoot(CAMS[i],feed.rt,(i%5)*320,(i/5|0)*180,320,180,3)}R.setRenderTarget(null);
 /* the room, without the city; its lamps do not care what time it is */for(const o of kids)if(o!==K.fig&&o!==c.cloth&&o!==den.g&&!o.isLight&&o!==c.fx&&o!==c.extra)o.visible=false;kids.forEach((o,i)=>{if(o===K.fig||o===c.cloth||o===c.fx||o===c.extra)o.visible=vis[i]});den.g.visible=true;
 const keep={si:sun.intensity,hi:hemi.intensity,hc:hemi.color.clone(),hg:hemi.groundColor.clone(),n:U.uNight.value,d:U.uDay.value,fog:U.uFog.value,fp:U.uFlP.value.clone(),fc:U.uFlC.value.clone(),nu:R.shadowMap.needsUpdate},sky=['uZen','uMid','uHor','uGlow'].map(k=>U[k].value.clone());
 sun.intensity=0;const X=pl.x-den.X,Z=pl.z-den.Z,cold=clamp(1.2-Math.hypot(X-9,Z-3)/9,0,1);hemi.intensity=1.15;hemi.color.setRGB(lerp(.95,.55,cold),lerp(.86,.74,cold),lerp(.72,1.05,cold));hemi.groundColor.setRGB(.20,.18,.17);U.uNight.value=.35;U.uDay.value=0;U.uFog.value=0;U.uZen.value.setRGB(.05,.06,.08);U.uMid.value.setRGB(.13,.14,.17);U.uHor.value.setRGB(.16,.15,.14);U.uGlow.value.setRGB(.1,.08,.05);U.uFlP.value.set(pl.x+2.2,pl.y+7,pl.z-1.5);U.uFlC.value.setRGB(lerp(.75,.45,cold),lerp(.66,.58,cold),lerp(.52,.80,cold));R.shadowMap.needsUpdate=false;R.toneMappingExposure=1.25;
 if(S.view?.ward){/* the light of the cases on the one who chooses */U.uFlP.value.copy(c.cam.position);U.uFlP.value.y+=.7;U.uFlC.value.multiplyScalar(suitOf('vigil')===3?.8:1.7)}
 c.paint();
 sun.intensity=keep.si;hemi.intensity=keep.hi;hemi.color.copy(keep.hc);hemi.groundColor.copy(keep.hg);U.uNight.value=keep.n;U.uDay.value=keep.d;U.uFog.value=keep.fog;U.uFlP.value.copy(keep.fp);U.uFlC.value.copy(keep.fc);['uZen','uMid','uHor','uGlow'].forEach((k,i)=>U[k].value.copy(sky[i]));R.shadowMap.needsUpdate=keep.nu;R.toneMappingExposure=xp;kids.forEach((o,i)=>{o.visible=vis[i]});den.g.visible=true}
/** while he looks through a camera the room is not there */
export function hush(on){if(den)den.g.visible=!on}
export function init(o){c=o;I.own.ground=()=>flat('workshop');I.own.upper=()=>flat('loft');$('#cctv .x').onclick=()=>leave();$('#cctv .l').onclick=()=>turnTo(-1);$('#cctv .r').onclick=()=>turnTo(1);$('#ward .x').onclick=()=>leave();$('#ward .l').onclick=()=>press('left');$('#ward .r').onclick=()=>press('right');$('#cctv .al').onclick=()=>press('alert')}
export const room=()=>den;
