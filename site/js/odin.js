import * as Sfx from './sound.js';
// Odin, the Allfather. Gungnir never misses and always comes home; the War-fetter, a ring of runes, holds enemies where they stand;
// he crosses a street as a flock of ravens, sends out Huginn and Muninn, and cuts doors between the worlds with his spear.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as W from './water.js';
import {scare} from './people.js';
import * as Sp from './spear.js';
import {reveal} from './freya.js';
import * as Ru from './runes.js';
import * as Wh from './wildhunt.js';
import * as Rv from './ravens.js';
import {hand,act as arms,joints} from './figure.js';
import {S as sky} from './space.js';
import {busy} from './melee.js';
import {foes,hero,st,aimAt,blast,face as camDir} from './heroes.js';
const {pl}=K,V3=T.Vector3,RUNE=[.7,2.9,5.6],DEEP=[.16,.85,2.1],AU=[4.2,2.2,.5],rn=(a,b)=>a+Math.random()*(b-a),mid=f=>[f.p.x,f.kind==='colossus'?clamp(pl.y+1,f.p.y+3,f.p.y+20):f.p.y+(f.eye||0),f.p.z];
let hooks={rumble:()=>{},toast:()=>{}},clock=0,kit=null,loading=null;
/** what does not hang on him: the spear in the air, the ravens, the ring of runes */
export const extra=new T.Group();extra.add(Rv.mesh,Wh.group);
export const S={/* seconds he has held the spear back, or -1 */t:-1,charge:0,cool:0,dash:0,call:0,rest:0,word:0,gate:null,/* which rune, seconds the shield still stands */rune:0,guard:0,/* the Wild Hunt again in so many seconds */hunt:0,/* 1 is all of his might; the Ut-Gar draw it out of him */power:1};
export function init(h){hooks=h}
export const things=()=>kit;
export function load(){return loading||=Promise.all([Sp.build(),Wh.load()]).then(([k])=>{kit=k;return k}).catch(e=>console.warn('spear',e.message))}
export function reset(){S.t=-1;S.charge=S.cool=S.dash=S.call=S.rest=S.word=0;S.gate=null;out=null;arms.spear=0;kneel.clear();if(hero==='odin'||seeing){reveal(false);seeing=false}if(flock.on){flock.on=null;pl.gone=false}flock.left=0;clearRunes();Wh.reset();S.hunt=0;S.power=1;for(const b of pair)b.a=b.on=0;Rv.begin();Rv.end();if(hero==='odin'){load();Wh.load()}else kit?.g.removeFromParent()}
const free=()=>!pl.ride&&!pl.up&&!pl.swim&&!st.hold&&!st.hoist&&!st.climb;
// ---- the spear ----
let out=null,there=1;const last=new V3(0,1,0),D=new V3(),A=new V3(),C=new V3(),X=new V3(),Z=new V3(),q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),mx=new T.Matrix4(),UP=new V3(0,1,0);
export const inHand=()=>!!kit&&!out&&!st.hold&&!pl.ride&&!pl.swim;
export const thrown=()=>out;
export const aiming=()=>S.t>=0||!!S.gate;
/** the point of the spear */
export const tip=(o=new V3())=>kit?.g.parent&&!out?(kit.g.updateWorldMatrix(true,false),o.set(0,Sp.TIP,0).applyMatrix4(kit.g.matrixWorld)):hand(1,o);
/** how the spear lies in his fist: t from straight ahead (0) down along the arm (pi/2) */
const inFist={odA:1.42,odB:.62,odU:.75,odS:.5};
function place(dt){if(!kit)return;const g=kit.g,J=joints();if(out){if(g.parent!==extra)extra.add(g);g.scale.setScalar(1.15);g.position.copy(out.p);g.quaternion.setFromUnitVectors(UP,A.copy(out.v).normalize()).multiply(q0.setFromAxisAngle(UP,out.t*(out.back?0:16)));/* the middle of the spear flies, not the grip */kit.glow.value=lerp(kit.glow.value,1,.3);halo(.8+.6*out.k);there=1;return}
 const has=inHand();if(!has&&there===1&&(st.hold||pl.swim||pl.ride))sparkle(16);there=clamp(there+(has?dt*6:-dt*7),0,1);if(there<=0){g.visible=false;return}if(!g.visible&&has){sparkle(12);Sfx.cue('magic',.12,1.8)}g.visible=true;
 const p=J.ar.fore;if(g.parent!==p){p.add(g);last.set(0,1,0)}g.scale.set(there,there,there);g.position.set(-.052,-.362,-.030);if(J.grip)J.grip.value=Math.max(J.grip.value,.94);
 const m=arms.m?.n,root=K.fig,k=1-Math.exp(-dt*(m||S.t>=0||S.gate?34:13));p.updateWorldMatrix(true,false);p.getWorldQuaternion(q2);
 if(m&&inFist[m]!=null){const t=inFist[m];D.set(0,-Math.sin(t),-Math.cos(t)).applyQuaternion(q2)}
 else{/* seen from him: y up, -z ahead */const v=pl.speed;if(S.gate){D.copy(S.gate.aim)}else if(S.t>=0||arms.zapR>0){D.set(...aimDir());root.getWorldQuaternion(q0)}else{if(arms.call>0)D.set(0,1,-.05);else if(pl.fly)D.set(0,1,-.03);else if(!pl.ground)D.set(.05,.8,-.62);else if(v>7)D.set(.04,.30,-1);else if(v>1)D.set(0,1,-.16);else D.set(0,1,-.03);D.applyAxisAngle(UP,root.rotation.y)}}
 D.normalize();/* keep the direction relative to him, so it does not lag behind when he turns */A.copy(D).applyAxisAngle(UP,-root.rotation.y);last.lerp(A,k);if(last.lengthSq()<.02)last.copy(A);last.normalize();D.copy(last).applyAxisAngle(UP,root.rotation.y);
 X.set(Math.cos(pl.face),0,Math.sin(pl.face)).addScaledVector(D,-D.dot(X));if(X.lengthSq()<.01)X.set(0,1,0).addScaledVector(D,-D.y);X.normalize();Z.crossVectors(X,D);mx.makeBasis(X,D,Z);q1.setFromRotationMatrix(mx);g.quaternion.copy(q2.invert().multiply(q1));
 const want=S.t>=0?.25+.75*S.charge:S.gate?1:m?.startsWith('od')?.6:arms.call>0?.9:0;kit.glow.value=lerp(kit.glow.value,want,1-Math.exp(-dt*10));if(J.glow)J.glow.value=Math.max(J.glow.value,want*.9);halo(.28+.9*kit.glow.value);
 if(S.t>=0&&S.charge>.05){const p=tip(C);if(Math.random()<dt*(20+50*S.charge)){const a=rn(0,6.283),r=rn(.4,1.1),h=rn(-.6,.6);F.streak([p.x+Math.cos(a)*r,p.y+h,p.z+Math.sin(a)*r],[p.x+Math.cos(a)*r*.4,p.y+h*.4,p.z+Math.sin(a)*r*.4],{w:.02,c:RUNE,life:.13,a:.8})}}}
/** soft light round the blade */
function halo(k){const g=kit.g;g.updateWorldMatrix(true,false);for(const y of[.62,.8]){A.set(0,Sp.TIP*y,0).applyMatrix4(g.matrixWorld);F.puff(A.x,A.y,A.z,{once:1,n:1,v:0,r:0,size:.42+.35*k,c:DEEP,a:.32*Math.min(k,1.6),add:1})}}
function sparkle(n){if(!kit?.g.parent)return;kit.g.updateWorldMatrix(true,false);for(let i=0;i<n;i++){A.set(0,lerp(Sp.FOOT,Sp.TIP,i/n),0).applyMatrix4(kit.g.matrixWorld);F.puff(A.x,A.y,A.z,{n:1,v:.7,life:.5,size:.07,c:RUNE,a:1,add:1,shape:2})}}
const seen=(o,p,R)=>{const d=Math.hypot(p[0]-o[0],p[1]-o[1],p[2]-o[2])||1,h=K.ray(...o,[(p[0]-o[0])/d,(p[1]-o[1])/d,(p[2]-o[2])/d],d);return!h||h.t>d-R-1};
/** Gungnir never misses: whoever is roughly where he looks is found */
function target(){const a=aimAt(170);if(a.f)return a;const d=camDir(),e=[pl.x,pl.y+1.6,pl.z];let best=null,b=1e9;for(const f of foes){if(f.dead||f.quiet||f.kind==='bomb')continue;const p=mid(f),l=Math.hypot(p[0]-e[0],p[1]-e[1],p[2]-e[2])||1,g=Math.acos(clamp(((p[0]-e[0])*d[0]+(p[1]-e[1])*d[1]+(p[2]-e[2])*d[2])/l,-1,1));if(l>150||g>(l<14?1.5:.62))continue;const s=(l+15)*(.25+g);if(s<b&&seen(e,p,f.R)){b=s;best=f}}if(best){const p=mid(best);return{x:p[0],y:p[1],z:p[2],f:best}}return a}
function aimDir(){const a=target(),d=[a.x-pl.x,a.y-pl.y-1.9,a.z-pl.z],l=Math.hypot(...d);if(l<1.5)return camDir();return d.map(v=>v/l)}
const FULL=1.1,WIND=.24,FLY=112;
/** R2 is down: the spear goes back over his shoulder. Down again while it is away: it turns round */
export function draw(){if(out){out.back=1;return}if(S.t>=0||S.cool>0||S.gate||!free()||busy()||flock.on||!inHand())return;st.glide=false;S.t=0;hooks.rumble(.1,.25,80)}
function loose(){const a=target(),k=S.charge;S.t=-1;S.charge=0;S.cool=.25;arms.load=0;arms.throw_=.3;Sfx.cue('air',.5,.6);Sfx.cue('metal',.16,1.5);if(k>.3)Sfx.cue('magic',.3,.8);const p=hand(1,new V3());p.y+=.25;const d=new V3(a.x-p.x,a.y-p.y,a.z-p.z).normalize();
 out={p,v:d.multiplyScalar(FLY+40*k),k,t:0,back:0,f:a.f||null,e:[a.x,a.y,a.z],free:!a.f,done:new Set(),left:k>=.95?5:k>.4?2:0,hits:0};pl.face=pl.yaw;F.ring(p.x,p.y,p.z,2+2.6*k,{rx:Math.PI/2-Math.asin(clamp(d.y/d.length(),-1,1)),ry:-Math.atan2(d.x,-d.z),c:DEEP,life:.3});hooks.rumble(.6+.4*k,.7,120+120*k);st.shake=Math.max(st.shake,.08+.2*k);scare(pl.x,pl.z,14,2,pl.y)}
const spark=(p,k=1)=>{F.puff(...p,{n:Math.ceil(8*k),v:7,life:.34,size:.07,c:RUNE,a:1,add:1,g:10,drag:.9,shape:2});F.puff(...p,{n:1,v:0,life:.1,size:.9*k,c:DEEP,a:.8,add:1})};
function strike(f){const o=out,k=o.k,l=o.v.length(),p=[o.p.x,o.p.y,o.p.z];o.done.add(f);o.hits++;hurt(f,o.back?4+4*k:8+14*k,'bolt',{dir:[o.v.x/l,0,o.v.z/l],f:12+14*k,up:.6+.5*k,fin:k>.5?1:0});spark(p,1+k);Sfx.at('metal',...p,.34,120,1.2);if(k>.35&&!o.back)burst(p,k);st.slow=Math.min(st.slow,k>.5?.3:.5);st.shake=Math.max(st.shake,.12+.3*k);hooks.rumble(.5+.4*k,.5,110)}
/** the light of the runes breaks out of a charged spear */
function burst(p,k){F.puff(...p,{n:1,v:0,life:.15,size:1.6+2*k,c:DEEP,a:.8,add:1});F.puff(...p,{n:16+26*k,v:6+8*k,life:.5,size:.12,c:RUNE,a:1,add:1,g:4,drag:2,shape:2});F.ring(p[0],p[1],p[2],3+5*k,{c:DEEP,life:.42});blast(...p,2+3.4*k,9+12*k,{up:.7,kind:'bolt'});scare(p[0],p[2],18+14*k,3,p[1])}
function next(){let b=null,m=38;for(const f of foes){if(f.dead||f.quiet||out.done.has(f)||f.kind==='bomb')continue;const d=f.dist(out.p.x,out.p.y,out.p.z);if(d<m){m=d;b=f}}return b}
function soar(dt){if(!out)return;const o=out;o.t+=dt;const sp=FLY+40*o.k;
 if(!o.back){if(o.f&&(o.f.dead||o.done.has(o.f))){o.f=null;if(o.left-->0)o.f=next();if(!o.f)o.back=1}
  if(!o.back){const e=o.f?mid(o.f):o.e;D.set(e[0]-o.p.x,e[1]-o.p.y,e[2]-o.p.z);const L=D.length()||1,R=o.f?Math.min(o.f.R,2):0;
   if(L-R<sp*dt+.4){if(o.f){o.p.addScaledVector(D,Math.max(0,L-R)/L);const f=o.f;strike(f);trail(o,dt);return}o.p.set(...e);land(o);o.back=1;o.t=0}
   else{D.divideScalar(L);/* over a roof that is in the way */if(o.f&&o.t<2&&L>4&&!seen([o.p.x,o.p.y,o.p.z],e,o.f.R)){D.y+=1.1;D.normalize()}const v=A.copy(o.v).normalize();v.lerp(D,o.free?1:1-Math.exp(-dt*(12+o.t*40+(L<16?70:0)))).normalize();o.v.copy(v).multiplyScalar(sp)}
   if(o.t>4)o.back=1}}
 if(o.back){hand(1,A).sub(o.p);const L=A.length()||1,s=Math.max(70+110*o.t*.7,Math.hypot(pl.vx,pl.vy,pl.vz)*1.6+34);if(L<s*dt+.6||o.t>7){home();return}A.multiplyScalar(s/L);o.v.lerp(A,1-Math.exp(-dt*10-.02));if(o.t>1.2||L<14)o.v.copy(A)}
 const a=[o.p.x,o.p.y,o.p.z];o.p.addScaledVector(o.v,dt);const b=[o.p.x,o.p.y,o.p.z];trail(o,dt,a,b);
 for(const f of[...foes]){if(!out)break;if(f.dead||f.quiet||f.kind==='bomb'||o.done.has(f)||f===o.f)continue;if([0,.33,.66,1].some(q=>f.dist(lerp(a[0],b[0],q),lerp(a[1],b[1],q),lerp(a[2],b[2],q))<1.2))strike(f)}}
function trail(o,dt,a=[o.p.x,o.p.y,o.p.z],b=a){const k=o.k;if(a!==b){F.streak(a,b,{w:.10+.16*k,c:DEEP,a:.8,life:.22+.2*k});F.streak(a,b,{w:.03+.03*k,c:RUNE,life:.12+.1*k})}if(Math.random()<dt*(20+70*k))F.puff(...b,{n:1,v:1.2,r:.15,life:.6,size:.07,c:RUNE,a:1,add:1,shape:2})}
/** nobody there: it goes into whatever he looked at */
function land(o){const p=[o.p.x,o.p.y,o.p.z];spark(p,1.2+o.k);Sfx.at('metal',...p,.4,120,.8);if(K.wet(p[0],p[2])&&p[1]<1.2)W.splash(p[0],p[2],5+8*o.k,.7+o.k);else F.puff(...p,{n:4,v:1,life:.9,size:.35,grow:.8,c:[.4,.38,.35],a:.35});if(o.k>.3)burst(p,o.k);else blast(...p,1.8,8,{up:.5,max:900,kind:'none'});const L=o.v.length();for(const b of B.bodies)if(!b.held&&!b.gone&&b.p.distanceTo(o.p)<Math.max(b.h.x,b.h.y,b.h.z)+.6){if(b.sleep)B.wake({body:b});const m=clamp((700+5200*o.k)/b.mass,.05,14);b.v.addScaledVector(o.v,m/L);b.v.y+=m*.3}scare(p[0],p[2],14,1,p[1])}
function home(){out=null;S.cool=.12;last.set(0,.5,-1).normalize();const p=hand(1,C);spark([p.x,p.y,p.z],1);Sfx.cue('metal',.22,1.1);hooks.rumble(.5,.3,110);st.shake=Math.max(st.shake,.1)}
// ---- the four runes on L2 ----
const FIRE=[6,2.2,.4],EMBER=[2.6,.75,.10],ICE=[1.6,3.4,5],R0=7.5,LAST=4.6;
/** name, which rune of the elder row, seconds until it can be drawn again, colour */
export const RUNES=[{id:'bind',name:'Rune of binding',n:9,cool:9,c:[.6,2.6,5.2]},{id:'fire',name:'Rune of fire',n:5,cool:5,c:[5,1.9,.3]},{id:'frost',name:'Rune of frost',n:10,cool:8,c:[1.7,3.3,4.6]},{id:'shield',name:'Rune of protection',n:14,cool:14,c:[3.6,2.3,.6]}];
const wait=[0,0,0,0];export const rune=()=>RUNES[S.rune],cools=wait;
/** D-pad down: the next rune */
export function turn(d=1){S.rune=(S.rune+d+3)%3;const u=RUNES[S.rune];hooks.toast(u.name+(wait[S.rune]>0?', ready in '+Math.ceil(wait[S.rune])+' s.':'.'));Sfx.cue('ui',.2,1.2);if(!sign)sign=mk(Ru.glyph());if(!cast)show(S.rune,.55);return u}
let sign=null,cast=null,signT=0,signL=1,bindR=null,frostR=null,crystals=null,dome=null;const mk=q=>{extra.add(q.m||q);return q};
function show(i,l){signT=0;signL=l;sign.u.uR.value=Ru.glyphTex(RUNES[i].n);sign.u.uC.value.set(...RUNES[i].c)}
/** L2: he draws the chosen rune in the air, and it takes hold where he looks */
/** L2: the rune of protection, whichever rune is chosen for the other button */
export function ward(){const i=S.rune;S.rune=3;carveRune();S.rune=i}
/** L1 + Circle: the chosen rune */
export function carveRune(){if(!free()||S.t>=0||S.gate||flock.on||cast)return;const i=S.rune,u=RUNES[i];if(wait[i]>0){hooks.toast(u.name+' is ready again in '+Math.ceil(wait[i])+' s.');return}wait[i]=u.cool;const a=target();let y=a.y;const x=a.x,z=a.z;if(a.f)y=K.groundAt(x,z,a.y+.5,K.solidsAt(x,z));if(K.wet(x,z))y=Math.max(y,W.waterY(x,z));if(!isFinite(y)||y<a.y-14)y=a.y-1.4;
 cast={i,x,y,z,t:0};if(!sign)sign=mk(Ru.glyph());show(i,.62);arms.zapR=.4;pl.face=pl.yaw;Sfx.cue('magic',.36,[.6,.95,1.3,.8][i]);hooks.rumble(.3,.5,200)}
const fires=[],frozen=new Map(),held_=new Map();export const held=()=>held_.size?held_:null,cold=()=>frozen,burning=()=>fires;
/** keep someone where he is; true for those who can be kept */
export function pin(f,h){if(f.kind==='rift')return;if(f.kind!=='colossus'){f.p.x=h.x;f.p.z=h.z;f.p.y=h.y;f.air=false}f.v.set(0,0,0);f.stag=Math.max(f.stag||0,.22);f.t=Math.max(f.t||0,.45);f.wind=0}
const within=(f,x,y,z,R)=>!f.dead&&!f.quiet&&f.kind!=='bomb'&&Math.hypot(f.p.x-x,f.p.z-z)<R+Math.min(f.R,1)&&f.p.y>y-3&&f.p.y<y+13;
function take(c){const {x,y,z}=c;st.shake=Math.max(st.shake,.18);scare(x,z,22,3,y);hooks.rumble(.6,.7,240);
 if(c.i===0){if(!bindR){const q=mk(Ru.ring());bindR={...q,on:false}}Object.assign(bindR,{on:true,t:0,x,y,z,tick:.3});held_.clear();bindR.m.visible=true;Sfx.at('metal',x,y,z,.25,90,.5);F.ring(x,y+.15,z,R0,{c:DEEP,life:.5,a:.8});F.puff(x,y+.3,z,{n:30,v:7,flat:1,life:.6,size:.1,c:RUNE,a:1,add:1,drag:2,shape:2})}
 else if(c.i===1){fires.push({x,y,z,t:0,tick:.4});Sfx.at('boom',x,y,z,.55,200,.9);F.inferno(x,y,z,.26);F.ring(x,y+.2,z,9,{c:FIRE,life:.5});F.puff(x,y+.5,z,{n:40,v:10,dir:[0,14,0],life:1.1,size:.14,c:FIRE,a:1,add:1,g:9,shape:2});blast(x,y+.6,z,7,15,{up:1.1,kind:'none'});for(const f of[...foes])if(within(f,x,y,z,6.5)){const l=Math.hypot(f.p.x-x,f.p.z-z)||1;hurt(f,12,'blast',{dir:[(f.p.x-x)/l,0,(f.p.z-z)/l],f:15,up:1.2,fin:1})}st.shake=Math.max(st.shake,.5)}
 else if(c.i===2){if(!frostR)frostR={...mk(Ru.ring([.25,.75,1.3],[2,3.4,4.6])),on:false};if(!crystals)crystals=mk(Ru.ice(120));Object.assign(frostR,{on:true,t:0,x,y,z});frostR.m.visible=true;frozen.clear();Sfx.at('metal',x,y,z,.4,140,1.9);Sfx.at('magic',x,y,z,.4,140,1.7);F.ring(x,y+.2,z,9.5,{c:ICE,life:.5});F.puff(x,y+.8,z,{n:36,v:7,flat:1,life:1.4,size:1.5,grow:1.6,c:[.55,.68,.8],a:.28,drag:2});F.puff(x,y+.5,z,{n:30,v:9,life:.8,size:.08,c:ICE,a:1,add:1,g:5,shape:2});blast(x,y+.5,z,6,6,{up:.6,max:500,kind:'none'});
  const L=[];const spot=(X,Z,h,d)=>{let g=K.groundAt(X,Z,y+1.2,K.solidsAt(X,Z));if(!isFinite(g)||Math.abs(g-y)>2.5)g=y;L.push({x:X,y:g-.06,z:Z,h,d,q:new T.Quaternion().setFromEuler(new T.Euler(rn(-.35,.35),rn(0,6),rn(-.35,.35)))})};for(const f of[...foes])if(within(f,x,y,z,8)){frozen.set(f,{x:f.p.x,y:f.p.y,z:f.p.z,t:proud(f)?1.6:4.2});hurt(f,5,'beam');for(let i=0;i<7;i++){const a=i*.9+rn(0,.4);spot(f.p.x+Math.cos(a)*(.42+f.R*.4),f.p.z+Math.sin(a)*(.42+f.R*.4),rn(.8,1.5),rn(.8,1.2))}}
  for(let i=0;i<54&&L.length<120;i++){const a=i*2.4,q=8*Math.sqrt((i+1)/54);spot(x+Math.cos(a)*q,z+Math.sin(a)*q,rn(.35,1.25)*(1.15-q/14),rn(.7,1.5))}frostR.L=L.slice(0,120)}
 else{if(!dome)dome=mk(Ru.dome());S.guard=8;st.shield=true;dome.m.visible=true;F.ring(pl.x,pl.y+.15,pl.z,4,{c:AU.map(v=>v*.5),life:.5});F.puff(pl.x,pl.y+1.2,pl.z,{n:24,v:4,life:.6,size:.09,c:AU,a:1,add:1,drag:2,shape:2})}}
const im=new T.Matrix4(),iS=new V3(),iP=new V3(),iQ=new T.Quaternion();
function runes(dt,real){for(let i=0;i<4;i++)wait[i]=Math.max(0,wait[i]-real);
 if(sign&&signT<signL){signT+=real;const m=sign.m,u=sign.u,k=signT/signL,s=Math.sin(pl.yaw),c=-Math.cos(pl.yaw),out_=cast?clamp((k-.55)/.45,0,1):0;m.visible=signT<signL;const sz=(cast?.62:.42)*(1+out_*1.6);m.position.set(pl.x+s*(1.7+out_*3),pl.y+1.75+.25*out_,pl.z+c*(1.7+out_*3));m.scale.setScalar(sz);m.rotation.set(0,-pl.yaw,0);u.uK.value=clamp(k*2.1,0,1.1);u.uA.value=clamp((1-k)*4,0,1)*(1-out_*.6)}else if(sign)sign.m.visible=false;
 if(cast){cast.t+=real;const u=RUNES[cast.i];if(cast.t<.34){const p=tip(C);if(Math.random()<.7)F.puff(p.x,p.y,p.z,{n:1,v:1.5,life:.4,size:.08,c:u.c,a:1,add:1,shape:2})}else{const c=cast;cast=null;if(c.i<3){const p=tip(C);F.streak([p.x,p.y,p.z],[c.x,c.y+.4,c.z],{w:.10,c:u.c.map(v=>v*.5),life:.25})}take(c)}}
 {const r=bindR;if(r){if(!r.on){if(r.m.visible){r.u.uA.value*=Math.exp(-dt*9);if(r.u.uA.value<=.01)r.m.visible=false}}else{r.t+=dt;const k=clamp(r.t*3.6,0,1),e=1-Math.pow(1-k,3);r.u.uT.value=clock;r.u.uA.value=lerp(r.u.uA.value,.75+.15*Math.sin(clock*7),1-Math.exp(-dt*14));r.m.position.set(r.x,r.y+.14,r.z);r.m.scale.setScalar(R0*(.2+.8*e));const over=r.t>LAST,hit=(r.tick-=dt)<=0;if(hit)r.tick=.55;
  for(const f of[...foes]){let h=held_.get(f);if(f.dead){held_.delete(f);continue}if(!h){if(r.t<.1||!within(f,r.x,r.y,r.z,R0))continue;h={x:f.p.x,y:f.p.y,z:f.p.z};held_.set(f,h);spark(mid(f),.7)}if(over)continue;pin(f,h);const m=mid(f);/* bands of light from the ring to whoever it holds */for(let i=0;i<3;i++){const a=clock*.7+i*2.094,q=[f.p.x+Math.cos(a)*(1.1+f.R),r.y+.15,f.p.z+Math.sin(a)*(1.1+f.R)];F.streak(q,[m[0]+Math.cos(a)*.2,m[1]-.15+.2*i,m[2]+Math.sin(a)*.2],{once:1,w:.045,c:DEEP,a:.9})}if(hit){hurt(f,1,'beam');pin(f,h);if(Math.random()<.5)F.puff(...m,{n:3,v:1.5,life:.4,size:.06,c:RUNE,a:1,add:1,shape:2})}}
  if(Math.random()<dt*26){const a=rn(0,6.283),q=rn(.5,1)*R0;F.puff(r.x+Math.cos(a)*q,r.y+.2,r.z+Math.sin(a)*q,{n:1,v:.2,dir:[0,2.2,0],life:.9,size:.07,c:RUNE,a:1,add:1,shape:2})}
  if(over){r.on=false;for(const f of[...held_.keys()])if(!f.dead)hurt(f,6,'bolt',{dir:[0,0,0],f:5,up:1.4,fin:1});held_.clear();F.ring(r.x,r.y+.3,r.z,R0*1.25,{c:DEEP,life:.45});F.puff(r.x,r.y+.6,r.z,{n:26,v:8,life:.5,size:.11,c:RUNE,a:1,add:1,drag:2,shape:2});blast(r.x,r.y+.5,r.z,R0,10,{up:.9,max:900,kind:'none'});Sfx.at('boom',r.x,r.y,r.z,.3,120,1.4);st.shake=Math.max(st.shake,.25)}}}}
 for(let i=fires.length-1;i>=0;i--){const o=fires[i];o.t+=dt;const k=clamp((4-o.t)/1.2,0,1);for(let n=dt*38*k;n>0;n--)if(Math.random()<n){const a=rn(0,6.283),q=Math.sqrt(Math.random())*4.6;F.puff(o.x+Math.cos(a)*q,o.y+.25,o.z+Math.sin(a)*q,{n:1,v:.6,dir:[0,rn(2,4.6),0],life:.65,size:rn(.5,1.0),grow:-.6,c:Math.random()<.4?[2.4,1.1,.24]:[1.5,.42,.06],a:.5,add:.7})}if(Math.random()<dt*7)F.puff(o.x+rn(-3,3),o.y+2.6,o.z+rn(-3,3),{n:1,v:.5,dir:[0,2.4,0],life:2,size:1.5,grow:1.2,c:[.09,.08,.08],a:.25});if((o.tick-=dt)<=0){o.tick=.4;for(const f of[...foes])if(within(f,o.x,o.y,o.z,4.8)&&f.p.y<o.y+4)hurt(f,1.6,'beam')}if(o.t>4)fires.splice(i,1)}
 {const r=frostR;if(r?.on){r.t+=dt;const k=clamp(r.t*4,0,1),g=1-Math.pow(1-k,3),e=clamp((5-r.t)/.7,0,1);r.u.uT.value=clock*.6;r.u.uA.value=.5*g*e;r.m.position.set(r.x,r.y+.13,r.z);r.m.scale.setScalar(8.4*(.3+.7*g));r.L.forEach((q,i)=>{const h=q.h*g*e;crystals.setMatrixAt(i,im.compose(iP.set(q.x,q.y,q.z),q.q,iS.set(q.d,Math.max(h,.001),q.d)))});crystals.count=r.L.length;crystals.instanceMatrix.needsUpdate=true;crystals.visible=true;
  for(const [f,h]of frozen){h.t-=dt;if(f.dead||h.t<=0){frozen.delete(f);const m=mid(f);F.chips(m[0],m[1],m[2],1.1,[.5,.7,.85],f.p.y);continue}pin(f,h);if(Math.random()<dt*5){const m=mid(f);F.puff(m[0],m[1],m[2],{n:1,v:.3,r:.4,dir:[0,-.6,0],life:1,size:.5,c:[.55,.68,.8],a:.25})}}
  if(r.t>5){r.on=false;r.m.visible=crystals.visible=false;frozen.clear()}}}
 if(dome){if(S.guard>0){S.guard-=real;if(S.guard<=0||hero!=='odin'){S.guard=0;st.shield=false}}const u=dome.u;u.uT.value=clock;u.uA.value=lerp(u.uA.value,S.guard>0?1:0,1-Math.exp(-real*9));dome.m.visible=u.uA.value>.02;dome.m.position.set(pl.x,pl.y+1.1,pl.z);dome.m.scale.setScalar(1.95)}}
/** make every effect, unseen, so that the first use does not stop the picture */
export function prepare(){sign||=mk(Ru.glyph());sign.u.uR.value||=Ru.glyphTex(9);for(const u of RUNES)Ru.glyphTex(u.n);bindR||={...mk(Ru.ring()),on:false};frostR||={...mk(Ru.ring([.25,.75,1.3],[2,3.4,4.6])),on:false};crystals||=mk(Ru.ice(120));dome||=mk(Ru.dome())}
function clearRunes(){cast=null;wait.fill(0);fires.length=0;frozen.clear();held_.clear();S.guard=0;for(const r of[bindR,frostR])if(r){r.on=false;r.m.visible=false}for(const m of[sign?.m,crystals,dome?.m])if(m)m.visible=false;if(dome)dome.u.uA.value=0}
// ---- the Allfather's Word ----
const kneel=new Map(),FAR=48;let seeing=false;/** bosses and the Ut-Gar do not bow to him */
export const proud=f=>f.big||['gar','colossus','wisp','rift','jammer','bomb','getaway'].includes(f.kind);
/** L1 + Triangle: one word, and every ordinary enemy in sight goes down on its knees */
export function word(){if(!free()||S.t>=0||S.gate||flock.on||busy())return;if(S.word>0){hooks.toast('The Word is ready again in '+Math.ceil(S.word)+' s.');return}S.word=11;arms.call=.5;Sfx.cue('storm',.5,.5);Sfx.cue('boom',.4,.55);Sfx.cue('magic',.3,.5);const e=[pl.x,pl.y+1.9,pl.z];let n=0;
 for(const f of[...foes]){if(f.dead||f.quiet)continue;const p=mid(f),d=Math.hypot(p[0]-e[0],p[1]-e[1],p[2]-e[2]);if(d>FAR||!seen(e,p,f.R))continue;if(proud(f)){f.stag=Math.max(f.stag||0,.35);continue}hurt(f,1.5,'beam');if(f.dead)continue;f.v.set(0,0,0);kneel.set(f,{t:4.2,x:f.p.x,z:f.p.z,w:d/90});n++}
 F.ring(pl.x,pl.y+.15,pl.z,FAR,{c:[1.5,.8,.2],life:1.1,a:.8});F.ring(pl.x,pl.y+.15,pl.z,FAR*.6,{c:DEEP,life:.8,a:.8});F.ring(pl.x,pl.y+1.6,pl.z,FAR*.4,{c:DEEP,life:.5,a:.5});F.puff(pl.x,pl.y+.3,pl.z,{n:46,v:17,flat:1,life:.8,size:.12,c:AU,a:1,add:1,drag:2,shape:2});F.puff(pl.x,pl.y+1.6,pl.z,{n:1,v:0,life:.25,size:5,c:DEEP,a:.5,add:1});if(pl.ground)F.dust(pl.x,pl.y,pl.z,1.6);blast(pl.x,pl.y+.4,pl.z,11,7,{up:.7,max:1700,kind:'none'});scare(pl.x,pl.z,60,6,pl.y);st.shake=Math.max(st.shake,.75);st.slow=.25;hooks.rumble(1,1,600);return n}
export const kneeling=()=>kneel;
function bow(dt){for(const [f,k]of kneel){k.t-=dt;if(f.dead||k.t<=0||!foes.includes(f)){kneel.delete(f);continue}if((k.w-=dt)>0)continue;f.wind=0;f.t=Math.max(f.t||0,.6);f.rest=Math.max(f.rest||0,.4);f.kneel=.12;if(f.kind==='drone'){const g=K.groundAt(k.x,k.z,f.p.y+.3,K.solidsAt(k.x,k.z));f.p.x=k.x;f.p.z=k.z;f.v.set(0,0,0);if(isFinite(g))k.y=lerp(k.y??f.p.y,g+f.R*.7,1-Math.exp(-dt*9)),f.p.y=k.y}if(Math.random()<dt*5){const m=mid(f);F.puff(m[0],m[1]+.5,m[2],{n:1,v:.4,r:.3,dir:[0,-1.5,0],life:.6,size:.07,c:AU,a:1,add:1,shape:2})}}}
// ---- as a flock of ravens ----
export const flock={on:null,left:0,birds:[]};const TIME=.52,SPEED=70;
/** R1: he falls apart into ravens and comes together again farther on */
export function scatter(){if(S.dash>0||flock.on||!free()||S.gate||pl.under&&pl.indoor)return;const d=camDir();if(pl.ground&&d[1]<.10)d[1]=.10;else d[1]+=.08;const l=Math.hypot(...d);S.t=-1;S.charge=0;arms.load=0;st.glide=false;flock.on={t:0,/* far out he is already faster than any raven, and stays so */v0:sky.mode&&pl.fly&&pl.speed>140?pl.speed:0,d:d.map(v=>v/l),done:new Set()};S.dash=1;pl.ground=false;pl.gone=true;pl.face=pl.yaw;Sfx.cue('air',.45,1.35);Sfx.cue('magic',.2,.7);
 flock.birds=Array.from({length:18},(_,i)=>({o:new V3(rn(-1.3,1.3),rn(-.9,1.1),rn(-1.6,1.2)),s:rn(.75,1.15),b:rn(0,6),q:rn(16,24),p:new V3(pl.x,pl.y+1.1,pl.z),v:new V3()}));flock.left=.8;F.puff(pl.x,pl.y+1.1,pl.z,{n:22,v:4,life:.6,size:.3,c:[.02,.025,.04],a:.8,add:0,drag:2});F.puff(pl.x,pl.y+1.1,pl.z,{n:14,v:4,life:.5,size:.09,c:RUNE,a:1,add:1,drag:2,shape:2});hooks.rumble(.6,.7,180)}
/** one frame of being ravens. True while it lasts */
export function ride(dt){const o=flock.on;if(!o)return false;o.t+=dt;const k=clamp(o.t/TIME,0,1);let v=SPEED*(k<.75?1:lerp(1,.55,(k-.75)/.25));const d=o.d;if(o.v0)v=o.v0;pl.vx=d[0]*v;pl.vy=d[1]*v;pl.vz=d[2]*v;const p=[pl.x,pl.y+1,pl.z];pl.ground=false;K.move(dt,[d[0],d[2]],0,d[1]<0);const got=Math.hypot(pl.x-p[0],pl.y+1-p[1],pl.z-p[2]);pl.speed=v;const e=[pl.x,pl.y+1,pl.z];
 for(const f of[...foes]){if(f.dead||f.quiet||o.done.has(f)||Math.min(f.dist(...e),f.dist((p[0]+e[0])/2,(p[1]+e[1])/2,(p[2]+e[2])/2))>2.3)continue;o.done.add(f);hurt(f,6,'punch',{dir:[d[0],0,d[2]],f:14,up:.9,fin:1});spark(mid(f),1.1);st.slow=Math.min(st.slow,.4)}
 if(Math.random()<dt*60)F.puff(e[0]+rn(-1,1),e[1]+rn(-.5,.9),e[2]+rn(-1,1),{n:1,v:.5,life:1,size:.10,c:[.03,.035,.05],a:.9,g:1.2,shape:1});
 if(k>=1||o.t>.1&&sky.mode!==2&&got<v*dt*.25){flock.on=null;pl.gone=false;/* high up he stays in the air */if(!pl.under&&pl.y-K.groundAt(pl.x,pl.z,pl.y+.3,K.solidsAt(pl.x,pl.z))>4)pl.fly=true;const u=Math.hypot(d[0],d[2])||1;pl.vx=d[0]/u*22;pl.vz=d[2]/u*22;if(o.v0){pl.fly=true;pl.vx=d[0]*v;pl.vz=d[2]*v}pl.vy=o.v0?d[1]*v:clamp(d[1]*20,-6,9);F.puff(pl.x,pl.y+1.1,pl.z,{n:18,v:4,life:.5,size:.09,c:RUNE,a:1,add:1,drag:2,shape:2});F.puff(pl.x,pl.y+1.1,pl.z,{n:10,v:2,life:.4,size:.5,c:[.02,.025,.04],a:.6,drag:2});last.set(0,1,0);return false}return true}
function fly(dt){if(flock.left<=0)return;const o=flock.on;if(!o)flock.left-=dt;const a=clamp(flock.left/.5,0,1);for(const b of flock.birds){b.b+=dt*b.q;const w=b.p.clone();if(o){const c=Math.cos(pl.face),s=Math.sin(pl.face),g=Math.min(1,o.t*7),e=Math.sin(clamp(o.t/TIME,0,1)*3.14159)*.8+.35;A.set(pl.x+(b.o.x*c-b.o.z*s)*e,pl.y+1.2+b.o.y*e+Math.sin(b.b*.4)*.12,pl.z+(b.o.x*s+b.o.z*c)*e);b.p.lerp(A,g);b.v.copy(b.p).sub(w).divideScalar(Math.max(dt,.004))}else{/* those that are left over fly off */b.v.x+=(b.o.x*5-b.v.x)*Math.min(1,dt*4);b.v.y+=(7+b.o.y*2-b.v.y)*Math.min(1,dt*4);b.v.z+=(b.o.z*5-b.v.z)*Math.min(1,dt*4);b.p.addScaledVector(b.v,dt)}
  const h=Math.hypot(b.v.x,b.v.z);Rv.put(b.p.x,b.p.y,b.p.z,b.s,h>.5?Math.atan2(b.v.x,-b.v.z):pl.face,clamp(Math.atan2(b.v.y,h||1),-1,1),b.b,a)}}
// ---- Huginn and Muninn ----
const pair=[0,1].map(i=>({i,p:new V3(),v:new V3(0,0,-1),a:0,on:0,b:i*2,f:null,cool:0,dive:0}));export const ravens=()=>pair;
/** D-pad up: his two ravens fly out and harry whoever is near */
export function call(){if(S.call>0||S.rest>0){hooks.toast(S.call>0?'Huginn and Muninn are already out.':'The ravens return in '+Math.ceil(S.rest)+' s.');return false}if(pl.up||pl.indoor||pl.ride||pl.under){hooks.toast('The ravens need open sky.');return false}S.call=20;S.rest=28;arms.call=.6;Sfx.cue('magic',.28,.8);Sfx.cue('air',.3,1.5);for(const b of pair){const s=b.i?1:-1,c=Math.cos(pl.yaw),n=Math.sin(pl.yaw);b.p.set(pl.x+c*.55*s,pl.y+1.9,pl.z+n*.55*s);b.v.set(c*3*s+n*4,6,n*3*s-c*4);b.on=1;b.f=null;b.cool=.4+.35*b.i;b.dive=0;F.puff(b.p.x,b.p.y,b.p.z,{n:14,v:3,life:.5,size:.09,c:RUNE,a:1,add:1,drag:2,shape:2})}hooks.rumble(.3,.6,220);return true}
function hunt(dt,w){S.call=Math.max(0,S.call-dt);S.rest=Math.max(0,S.rest-dt);for(const b of pair){if(S.call<=0||pl.up||pl.ride)b.on=0;b.a=lerp(b.a,b.on?1:0,1-Math.exp(-dt*6));if(b.a<.02){b.a=0;continue}b.cool-=w;
  if(!b.f||b.f.dead||b.f.quiet||!foes.includes(b.f)){b.f=null;b.dive=0;let m=1e9;for(const f of foes){if(f.dead||f.quiet||f.kind==='bomb')continue;const e=Math.hypot(f.p.x-pl.x,f.p.z-pl.z),d=b.p.distanceTo(A.set(...mid(f)))+(pair[1-b.i].f===f?20:0);if(e<130&&d<m){m=d;b.f=f}}}
  let sp=13;const a=clock*1.1+b.i*3.14159;if(b.f){const m=mid(b.f),r=b.f.R;if(b.cool<=0)b.dive=1;if(b.dive){D.set(...m);sp=30}else{D.set(m[0]+Math.cos(a*1.6)*(4+r),m[1]+3.4,m[2]+Math.sin(a*1.6)*(4+r));sp=17}}else{D.set(pl.x+Math.cos(a)*3.2,pl.y+3.6+Math.sin(clock*1.3+b.i)*.5,pl.z+Math.sin(a)*3.2);sp=clamp(b.p.distanceTo(D)*2.4,7,60)}
  D.sub(b.p);const L=D.length()||1;D.multiplyScalar(sp/L);b.v.lerp(D,1-Math.exp(-w*(b.dive?9:3.6)));b.p.addScaledVector(b.v,w);const g=K.groundAt(b.p.x,b.p.z,b.p.y+1.2,K.solidsAt(b.p.x,b.p.z));if(isFinite(g)&&b.p.y<g+.5){b.p.y=g+.5;b.v.y=Math.max(b.v.y,2)}
  if(b.dive&&b.f&&b.f.dist(b.p.x,b.p.y,b.p.z)<1){const m=mid(b.f),l=Math.hypot(b.v.x,b.v.z)||1;b.cool=1.05;b.dive=0;hurt(b.f,2.8,'punch',{dir:[b.v.x/l,0,b.v.z/l],f:8,up:.6});spark(m,.8);F.puff(...m,{n:4,v:1.6,life:.9,size:.10,c:[.03,.035,.05],a:.9,g:1.5,shape:1});b.v.y=9;b.v.x*=.7;b.v.z*=.7;Sfx.at('hit1',...m,.2,60,1.6)}
  b.b+=w*(b.dive?5:b.v.y>1?17:12);const h=Math.hypot(b.v.x,b.v.z);F.streak([b.p.x-b.v.x*.03,b.p.y-b.v.y*.03,b.p.z-b.v.z*.03],[b.p.x,b.p.y,b.p.z],{w:.05,c:DEEP,a:.35,life:.22});Rv.put(b.p.x,b.p.y,b.p.z,1.55,Math.atan2(b.v.x,-b.v.z),clamp(Math.atan2(b.v.y,h||1),-1.2,1.2),b.b,b.a)}}
// ---- doors between the worlds ----
/** he draws the outline of a door in the air with the point of his spear; then() is called when it is closed */
export function gate(at,then){if(!kit||S.t>=0||S.gate||!free()||busy()||flock.on||out)return false;st.glide=false;S.gate={at,then,t:0,aim:new V3(at[0]-pl.x,at[1]-pl.y-1.4,at[2]-pl.z).normalize(),yaw:Math.atan2(at[0]-pl.x,-(at[2]-pl.z)),old:null};Sfx.cue('magic',.36,.75);Sfx.cue('metal',.15,.6);hooks.rumble(.2,.4,900);return true}
const DRAW=.95;
function carve(dt){const g=S.gate;if(!g)return;if(!free()||busy()){S.gate=null;return}g.t+=dt;const k=clamp((g.t-.14)/DRAW,0,1);pl.face=g.yaw;arms.zapR=.12;const c=Math.cos(g.yaw),s=Math.sin(g.yaw),a=-Math.PI/2+k*k*(3-2*k)*6.283,X=Math.cos(a)*1.4,Y=Math.sin(a)*1.75+.2,e=[g.at[0]+c*X,g.at[1]+Y,g.at[2]+s*X];g.aim.set(e[0]-pl.x,e[1]-pl.y-1.5,e[2]-pl.z).normalize();const p=tip(C);F.streak([p.x,p.y,p.z],e,{once:1,w:.06,c:DEEP,a:.9});F.puff(...e,{once:1,n:1,v:0,r:0,size:.5,c:RUNE,a:.9,add:1});if(g.old){F.streak(g.old,e,{w:.10,c:AU,life:1.3});F.streak(g.old,e,{w:.26,c:DEEP,a:.6,life:.9})}if(Math.random()<dt*70)F.puff(...e,{n:1,v:2,life:.6,size:.08,c:AU,a:1,add:1,g:5,shape:2});g.old=e;if(k>=1){S.gate=null;S.cool=.3;hooks.rumble(.7,.7,200);g.then()}}
/** his last blow: Gungnir comes down and the runes run out over the ground */
export function wave(x,y,z){F.ring(x,y+.12,z,12,{c:DEEP,life:.5,a:.9});F.ring(x,y+.12,z,7,{c:[1.6,.9,.2],life:.4,a:.6});F.puff(x,y+.5,z,{n:34,v:11,flat:1,life:.5,size:.12,c:RUNE,a:1,add:1,drag:2.4,shape:2});F.puff(x,y+.8,z,{n:1,v:0,life:.16,size:2.4,c:DEEP,a:.45,add:1});if(pl.ground&&!pl.indoor&&!pl.up)F.chips(x,y+.2,z,1.5,[.22,.21,.2],y)}
// ---- the hunt, and what the Ut-Gar take from him ----
/** Square held until it is full: the Wild Hunt rides. False when it cannot */
export function ride_(){if(S.hunt>0){hooks.toast('The Wild Hunt rides again in '+Math.ceil(S.hunt)+' s.');return false}if(pl.up||pl.indoor||pl.under||pl.ride||pl.swim){hooks.toast('The Wild Hunt needs open sky.');return false}if(!Wh.call())return false;S.hunt=75;arms.call=1.1;hooks.toast('The Wild Hunt rides.');F.ring(pl.x,pl.y+.15,pl.z,16,{c:DEEP,life:.9});hooks.rumble(1,1,700);return true}
export const hunting=Wh.hunt,riders=Wh.where;
export const utgar=f=>f.kind==='gar'||f.kind==='wisp'||f.kind==='rift';
/** what his blows are worth against this one */
export const might=f=>S.power*(utgar(f)?.7:1)*(frozen.has(f)?1.6:1);
const hurt=(f,d,k,o)=>f.hit(d*might(f),k,o);
let told=0;const thieves=new Set();function drain(dt){told-=dt;let n=0;/* whoever falls gives back what it took */for(const f of thieves)if(f.dead||!foes.includes(f)){thieves.delete(f);if(f.dead)S.power=Math.min(1,S.power+(f.kind==='rift'?.4:.07))}for(const f of foes){if(f.dead||f.quiet||!utgar(f))continue;const d=f.dist(pl.x,pl.y+1,pl.z);if(d>16)continue;n++;thieves.add(f);if(Math.random()<dt*7){const m=mid(f),a=[pl.x+rn(-.3,.3),pl.y+rn(.8,1.7),pl.z+rn(-.3,.3)];F.arc(a,m,{n:5,j:.35,w:.035,c:[1.1,.4,2.4],life:.22,a:.7})}}
 if(n>1&&!(S.guard>0)){S.power=Math.max(.45,S.power-dt*.018*Math.min(n,6));if(told<=0){told=25;hooks.toast('The Ut-Gar are draining his power. Thin out the swarm.')}}else S.power=Math.min(1,S.power+dt*.09)}
/** every frame, before he moves */
export function step(dt,I){clock+=dt;S.cool=Math.max(0,S.cool-dt);S.hunt=Math.max(0,S.hunt-dt);S.word=Math.max(0,S.word-dt);S.dash=Math.max(0,S.dash-(pl.ground?dt*1.4:dt));
 if(S.t>=0){if(!free()||busy()||flock.on||!inHand()){S.t=-1;S.charge=0;arms.load=0}else{S.t+=dt;arms.load=1;pl.face=pl.yaw;const c=S.charge;S.charge=clamp((S.t-.3)/FULL,0,1);if(c<1&&S.charge>=1){F.ring(pl.x,pl.y+.1,pl.z,3.2,{c:DEEP,life:.4});hooks.rumble(.3,.8,150)}else if(S.charge>.2)hooks.rumble(S.charge*.08,S.charge*.2,50);if(!I.fire&&S.t>=WIND)loose()}}
 carve(dt);soar(dt);runes(dt*st.slow,dt);bow(dt*st.slow);Wh.step(dt*st.slow,might,hooks.rumble);drain(dt);if(S.call>0||seeing){seeing=S.call>0;reveal(seeing,[.12,.75,1.7])}}
/** after he has his pose */
export function late(dt){Rv.begin();fly(dt);hunt(dt,dt*st.slow);Rv.end();place(dt)}
