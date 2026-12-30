// Hela's powers: death bolts that sap whoever they hit, a wind out of the grave, a step through the shadows, the dead who fight for her, a walk through walls, and the reaper she turns into.
// Her figure: helahero.js. The dead: risen.js. The reaper: reaper.js.
import * as T from 'three';
import * as Sfx from './sound.js';
import {clamp,lerp,smooth} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as W from './water.js';
import * as Sp from './space.js';
import * as We from './weather.js';
import * as Me from './melee.js';
import {scare} from './people.js';
import {act as arms,cloth,hand} from './figure.js';
import {proud} from './odin.js';
import {within} from './burn.js';
import {Twin} from './sigillook.js';
import {Army,unpack,CAP} from './risen.js';
import * as Rp from './reaper.js';
import {foes,hero,st,aimAt,blast} from './heroes.js';
const {pl}=K,TAU=Math.PI*2,rn=(a,b)=>a+Math.random()*(b-a);
export const GREEN=[.6,4.4,1.9],PALE=[1.6,5.2,3.2],MURK=[.014,.020,.022];
let hooks={rumble:()=>{},toast:()=>{},heal:()=>{}},clock=0,cam=null;export function init(h){hooks={...hooks,...h}}
export const extra=new T.Group();
/** her four special powers. verb: the job in the control layout, cool: seconds until it can be used again */
export const POWERS=[
 {id:'step',name:'Shadow step',line:'Shadow step, out of the shadow she looks at, or behind an enemy',verb:'s1',cool:1.6},
 {id:'raise',name:'Raise the dead',line:'Raise the dead, an army fights for her. Fallen enemies rise stronger',verb:'s2',cool:14},
 {id:'phase',name:'Phase',line:'Phase, she passes through walls and shots, on foot and in flight. Again to stop',verb:'s3',cool:7},
 {id:'reaper',name:'Reaper',line:'Reaper, a giant with a scythe. What she drains makes it last longer. Again to stop',verb:'s4',cool:20}];
export const S={wait:{step:0,raise:0,phase:0,reaper:0},phase:0,/* seconds left as the reaper */form:0,/* life she has drained, 0 to 1 */life:0,shade:null,wind:0,seen:true};
const mid=f=>[f.p.x,f.H?clamp(pl.y+1,f.p.y+.9,f.p.y+f.H*.8):f.kind==='colossus'?clamp(pl.y+1,f.p.y+3,f.p.y+20):f.p.y+(f.eye||0),f.p.z],live=f=>!f.dead&&!f.quiet&&f.kind!=='bomb',firm=f=>proud(f)||f.H>7||f.rise>0;
const ground=(x,z,y,up=1.6)=>{let g=K.groundAt(x,z,y+up,K.solidsAt(x,z));if(K.wet(x,z))g=Math.max(g,W.waterY(x,z)-.4);return isFinite(g)?g:-99};
const free=()=>!pl.ride&&!pl.up&&!pl.swim;
// ---- pools of shadow on the ground ----
const POOLS=48,poolU={uT:{value:0}};let kit=null;
const poolM=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:poolU,
 vertexShader:'attribute vec2 aP;varying vec2 q,vP;void main(){q=position.xz;vP=aP;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 q,vP;uniform float uT;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float r=length(q),a=atan(q.y,q.x);vec2 d=q/max(r,.001);float w=n(d*2.6+vP.y*9.+uT*.25)*.6+n(d*6.+vP.y*5.-uT*.5)*.4,e=.62+.38*w,k=smoothstep(e,e-.30,r);float s=n(vec2(a*2.+r*5.-uT*1.4,r*4.+vP.y*7.));float rim=smoothstep(.13,.0,abs(r-e+.13))*smoothstep(.35,.8,s);vec3 c=vec3(.05,.95,.42)*rim*1.3+vec3(.02,.30,.14)*smoothstep(.62,.9,s)*k;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 float A=k*.93*vP.x;gl_FragColor=vec4(gl_FragColor.rgb*vP.x,A);}`});
const pools=[];/** a pool of shadow that opens, stays T seconds and closes again */
function pool(x,y,z,R,T=1){if(pools.length>=POOLS)pools.shift();pools.push({x,y:y+.05,z,R,T,t:0,s:Math.random()})}
const m4=new T.Matrix4();function stepPools(dt){const m=kit?.pools;if(!m)return;poolU.uT.value=clock;let n=0;for(let i=pools.length-1;i>=0;i--){const p=pools[i];p.t+=dt;if(p.t>p.T+.5){pools.splice(i,1);continue}const k=smooth(0,.22,p.t)*(1-smooth(p.T,p.T+.5,p.t));m4.makeScale(p.R*k,1,p.R*k).setPosition(p.x,p.y,p.z);m.setMatrixAt(n,m4);m.userData.a.setXY(n++,Math.min(1,k*1.4),p.s)}m.count=n;m.visible=n>0;if(n){m.instanceMatrix.needsUpdate=true;m.userData.a.needsUpdate=true}}
// ---- what is made once, unseen ----
const ghostU={uT:{value:0}};
const ghost=()=>new T.ShaderMaterial({transparent:true,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:ghostU,vertexShader:`#include <common>
 #include <skinning_pars_vertex>
 varying vec3 vN,vP,vW;void main(){
 #include <skinbase_vertex>
 #include <beginnormal_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.);vW=w.xyz;vec4 p=viewMatrix*w;vP=p.xyz;vN=normalMatrix*objectNormal;gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec3 vN,vP,vW;uniform float uT;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float l=length(vN),f=1.-abs(dot(l>1e-5?vN/l:vec3(0.,0.,1.),normalize(vP)));vec2 q=vec2(vW.x+vW.z,vW.y);float a=n(q*vec2(5.,3.)+vec2(0.,uT*1.2))*.6+n(q*13.+vec2(0.,uT*2.))*.4;vec3 c=vec3(.20,.62,.46)*pow(f,2.6)+vec3(.012,.085,.055)*smoothstep(.40,.8,a);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 float A=.30+.35*f+.18*a;gl_FragColor=vec4(gl_FragColor.rgb,A);}`});
export async function prepare(){if(kit?.all)return[extra];if(!kit){const g=new T.CircleGeometry(1,40).rotateX(-Math.PI/2),m=new T.InstancedMesh(g,poolM(),POOLS),a=new T.InstancedBufferAttribute(new Float32Array(POOLS*2),2);g.setAttribute('aP',a);m.userData.a=a;m.frustumCulled=false;m.count=0;m.visible=false;m.renderOrder=3;extra.add(m);kit={pools:m,ghost:new Twin('live',ghost())};extra.add(kit.ghost.g)}
 await unpack();if(!kit.army){kit.army=new Army();extra.add(kit.army.g)}const r=await Rp.load();if(!r.root.parent)extra.add(r.root);kit.all=true;return[extra]}
/** everything she has, so that the graphics card has seen it before it is needed */
export async function rehearse(who){await prepare();if(who){kit.ghost.take(who);kit.ghost.hide()}for(const k in kit.army.m)kit.army.m[k].count=1;return[extra]}
export function reset(){endStep();if(S.form>0||pl.gone&&hero==='hela')pl.gone=false;S.form=0;Rp.drop();if(S.phase>0){pl.phase=pl.thin=false}S.phase=0;S.life=0;S.wind=0;units.length=0;bolts.length=0;souls.length=0;sapped.clear();pools.length=0;dead.length=0;alive.clear();We.now.gale=0;for(const k in S.wait)S.wait[k]=0;if(kit){kit.ghost.hide();kit.pools.visible=false;kit.army?.begin();kit.army?.end()}}
// ---- casting ----
export const reaper=()=>S.form>0;
export function press(verb){const q=POWERS.find(s=>s.verb===verb);if(!q)return false;cast(q.id);return true}
export function cast(id){const q=POWERS.find(s=>s.id===id);if(!q||hero!=='hela'||st.still||S.shade)return false;if(id==='phase'&&S.phase>0){S.phase=Math.min(S.phase,.001);return true}if(id==='reaper'&&S.form>0){S.form=Math.min(S.form,.001);return true}
 if(!free()){hooks.toast('Not here.');return false}if(pl.indoor&&(id==='reaper'||id==='raise')||pl.under&&id==='reaper'){hooks.toast(id==='reaper'?'She needs open sky above her for this.':'She needs open ground for this.');return false}
 if(S.wait[id]>0){hooks.toast(q.name+' is ready again in '+Math.ceil(S.wait[id])+' s.');return false}if(!kit?.all){prepare();hooks.toast('One moment.');return false}if(DO[id]()===false)return false;if(id!=='phase'&&id!=='reaper')S.wait[id]=q.cool;return true}
const DO={step:castStep,raise:castRaise,phase:castPhase,reaper:castReaper};
/** the bar under the cross: how long the reaper stays, how long she can pass through walls, or what she has drained */
export const left=()=>S.form>0?clamp(S.form/S.long,0,1):S.phase>0?S.phase/LONG:S.life;
const smoke=(x,y,z,n=14,k=1)=>{F.puff(x,y,z,{n,v:2.6*k,dir:[0,1,0],r:.35*k,life:.9,size:.75*k,grow:1.2,c:MURK,a:.75,drag:2});F.puff(x,y,z,{n:Math.ceil(n*.5),v:2.2*k,dir:[0,1.4,0],r:.4*k,life:.8,size:.07,c:GREEN,a:.9,add:1,drag:1.4})};
// ---- the shadow step ----
const SINK=.20,RISE=.16;
function castStep(){const a=aimAt(62);let x,y,z,behind=null;if(a.f&&live(a.f)){/* behind his back */const f=a.f,X=f.p.x-pl.x,Z=f.p.z-pl.z,l=Math.hypot(X,Z)||1,r=(S.form>0?4:1.5)+Math.min(f.R||.5,4);for(const [c,s]of[[1,0],[.7,.7],[.7,-.7],[0,1],[0,-1],[-1,0]]){const ux=X/l*c-Z/l*s,uz=Z/l*c+X/l*s,px=f.p.x+ux*r,pz=f.p.z+uz*r,air=f.kind==='drone'||f.kind==='wisp'||f.p.y-ground(f.p.x,f.p.z,f.p.y)>2.5,py=air?f.p.y-1:ground(px,pz,f.p.y);if(py<f.p.y-4||!K.clear(px,py+.05,pz,K.solidsAt(px,pz),.05))continue;x=px;y=py;z=pz;behind=f;break}}
 if(x===undefined){const d=a.d,o=[pl.x,pl.y+1.2,pl.z],D=Math.hypot(a.x-o[0],a.y-o[1],a.z-o[2]),u=[(a.x-o[0])/D,(a.y-o[1])/D,(a.z-o[2])/D];for(let t=D-(a.ny>.5?0:.75);t>1.5;t-=.5){const px=o[0]+u[0]*t,pz=o[2]+u[2]*t;let py=o[1]+u[1]*t-(a.ny>.5?0:.6);const L=K.solidsAt(px,pz),g=ground(px,pz,py,1.2);if(g>py-2.2)py=Math.max(g,py<g?g:g);if(K.wet(px,pz)&&py<W.waterY(px,pz)+.6)py=W.waterY(px,pz)+.8;if(py<-30||!K.clear(px,py+.03,pz,L,.03))continue;x=px;y=py;z=pz;break}}
 if(x===undefined){hooks.toast('No shadow there that she could step out of.');return false}
 Me.reset();const from=[pl.x,pl.y,pl.z];S.shade={t:0,from,to:[x,y,z],f:behind,moved:false};st.evade=true;pl.gone=true;const k=S.form>0?3.2:1;pool(...from,1.35*k,.45);const g=ground(x,z,y,.6);if(g>y-3)pool(x,g,z,1.35*k,.5);smoke(from[0],from[1]+.7*k,from[2],22,k);for(let i=0;i<7;i++){const a=rn(0,TAU),r=.5*k;F.streak([from[0]+Math.cos(a)*r,from[1]+1.9*k,from[2]+Math.sin(a)*r],[from[0]+Math.cos(a)*r*.6,from[1]+.1,from[2]+Math.sin(a)*r*.6],{w:.10*k,c:MURK,a:.8,add:0,life:.25})}
 Sfx.cue('air',.4,.55);Sfx.cue('magic',.24,.5);hooks.rumble(.3,.7,180);return true}
function endStep(){if(!S.shade)return;S.shade=null;st.evade=false;if(!(S.form>0))pl.gone=false}
/** she is in the shadows: nothing else moves her */
export function ride(dt){const o=S.shade;if(!o)return false;o.t+=dt;pl.vx=pl.vy=pl.vz=0;pl.speed=0;if(!o.moved&&o.t>=SINK){o.moved=true;const [x,y,z]=o.to;pl.x=x;pl.y=y;pl.z=z;if(o.f){const f=o.f;pl.face=Math.atan2(f.p.x-x,-(f.p.z-z));pl.yaw=pl.face}const g=ground(x,z,y,.6);pl.ground=g>y-.4;if(!pl.ground&&y-g>2)pl.fly=true;const k=S.form>0?3.2:1;smoke(x,y+.8*k,z,26,k);F.ring(x,y+.1,z,3.4*k,{c:[.15,1.5,.7],life:.4});Sfx.cue('air',.4,1.1);hooks.rumble(.5,.5,150);
  /* whoever stands there does not see her coming */for(const f of[...foes])if(live(f)&&f.dist(x,y+1,z)<3.4*k){const X=f.p.x-x,Z=f.p.z-z,l=Math.hypot(X,Z)||1;f.hit(2.2,'punch',{dir:[X/l,0,Z/l],f:4,up:.3});if(!firm(f))f.stag=Math.max(f.stag||0,1.1)}scare(x,z,12,0,y)}
 if(o.t<SINK){const k=o.t/SINK;/* the view already goes there */pl.anchor=null;if(k>.0){const e=k*k*(3-2*k),a=o.from,b=o.to;pl.anchor={x:lerp(a[0],b[0],e),y:lerp(a[1],b[1],e),z:lerp(a[2],b[2],e)}}}else pl.anchor=null;
 if(o.t>=SINK+RISE)endStep();return true}
// ---- through walls ----
const LONG=12;
function castPhase(){S.phase=LONG;Sfx.cue('magic',.3,.62);Sfx.cue('air',.3,.8);hooks.rumble(.2,.8,300);smoke(pl.x,pl.y+1,pl.z,16);F.ring(pl.x,pl.y+1,pl.z,2.4,{rx:Math.PI/2,ry:-pl.yaw,c:[.15,1.4,.65],life:.35});return true}
function stepPhase(dt){if(!(S.phase>0))return;S.phase-=dt;if(!free()){S.phase=0}else if(S.phase<=0&&!pl.under&&within()){/* never left inside a wall */S.phase=.02;if(!S.told&&(S.stuck=(S.stuck||0)+dt)>2.5){S.told=1;hooks.toast('She turns solid again as soon as she is out of the wall.')}}else S.stuck=0;
 if(S.phase<=0){S.phase=0;S.told=0;pl.phase=pl.thin=false;S.wait.phase=POWERS[2].cool;K.settle?.();Sfx.cue('air',.25,1.2);smoke(pl.x,pl.y+1,pl.z,8);return}pl.phase=pl.thin=true;
 if(Math.random()<dt*26)F.puff(pl.x+rn(-.3,.3),pl.y+rn(.1,1.8),pl.z+rn(-.3,.3),{n:1,v:.4,dir:[-pl.vx*.1,.5,-pl.vz*.1],life:.9,size:.5,grow:.8,c:MURK,a:.35});if(Math.random()<dt*12)F.puff(pl.x+rn(-.4,.4),pl.y+rn(.1,1.8),pl.z+rn(-.4,.4),{n:1,v:.3,dir:[0,.8,0],life:.8,size:.05,c:GREEN,a:.9,add:1})}
// ---- death bolts ----
const bolts=[],souls=[],sapped=new Map();let boltT=0,side=1;const vA=new T.Vector3();
function shoot(){boltT=.17;side=-side;arms[side>0?'zapR':'zapL']=.24;pl.face=pl.yaw;const big=S.form>0;let p;if(big){const a=pl.yaw+side*.35;p=[pl.x+Math.sin(a)*2.6,pl.y+5.2,pl.z-Math.cos(a)*2.6]}else{hand(side,vA,.36);p=[vA.x,vA.y,vA.z]}const a=aimAt(130),l=Math.hypot(a.x-p[0],a.y-p[1],a.z-p[2])||1,v=big?78:72,j=()=>rn(-.045,.045);bolts.push({p,v:[(a.x-p[0])/l*v+j()*v,(a.y-p[1])/l*v+(.03+j())*v,(a.z-p[2])/l*v+j()*v],f:a.f||null,t:0,s:v,big});if(bolts.length>40)bolts.shift();F.puff(...p,{n:5,v:1.4,life:.22,size:.26*(big?2:1),c:GREEN,a:.7,add:1});F.puff(...p,{n:3,v:1,life:.4,size:.4*(big?2:1),c:MURK,a:.7});Sfx.cue('magic',.13,rn(.62,.74),.05);hooks.rumble(.10,.28,70)}
function stepBolts(dt){for(let i=bolts.length-1;i>=0;i--){const b=bolts[i];b.t+=dt;/* they find their way */if(b.f&&!live(b.f))b.f=null;if(!b.f){let w=11;for(const f of foes)if(live(f)){const d=f.dist(...b.p);if(d<w){w=d;b.f=f}}}
  if(b.f){const m=mid(b.f),d=[m[0]-b.p[0],m[1]-b.p[1],m[2]-b.p[2]],l=Math.hypot(...d)||1,k=1-Math.exp(-dt*(5+b.t*16));for(let q=0;q<3;q++)b.v[q]=lerp(b.v[q],d[q]/l*b.s,k)}
  const o=b.p.slice(),V=Math.hypot(...b.v)||1,L=V*dt,h=pl.phase?null:K.ray(...o,b.v.map(q=>q/V),L);let end=b.t>2.4,hit=null;for(let q=0;q<3;q++)b.p[q]+=b.v[q]*dt;for(const f of foes)if(live(f)&&[.35,.7,1].some(u=>f.dist(lerp(o[0],b.p[0],u),lerp(o[1],b.p[1],u),lerp(o[2],b.p[2],u))<.55)){hit=f;break}
  if(hit){sap(hit,b.big?4.2:2.3,b.v.map(q=>q/V));end=true}else if(h){b.p=[h.x,h.y,h.z];F.puff(h.x,h.y,h.z,{n:9,v:3.4,life:.35,size:.16,c:GREEN,a:.8,add:1,drag:3});F.puff(h.x,h.y,h.z,{n:5,v:1.4,life:.7,size:.5,grow:1,c:MURK,a:.6});B.blast(h.x,h.y,h.z,1.5,6,{up:.4,max:260,kind:'none'});scare(h.x,h.z,14,0,h.y);end=true}
  const s=b.big?1.8:1;F.streak(o,b.p,{w:.34*s,c:MURK,a:.7,add:0,life:.24});F.streak(o,b.p,{w:.10*s,c:GREEN,a:.9,life:.13});F.puff(...b.p,{once:1,n:1,v:0,r:0,size:.42*s,c:GREEN,a:.75,add:1});if(end)bolts.splice(i,1)}}
/** a bolt has struck: it takes life from him and brings it to her, and leaves him weak for a while */
function sap(f,n,d){f.hit(n,'beam',{dir:[d[0],0,d[2]],f:2.4,up:.2});const m=mid(f);F.puff(...m,{n:10,v:4,life:.35,size:.16,c:GREEN,a:.85,add:1,drag:3});F.puff(...m,{n:4,v:1.2,life:.6,size:.55,c:MURK,a:.6});if(!f.dead)sapped.set(f,{t:3.4,x:f.p.x,z:f.p.z});drain(m,n);hooks.rumble(.2,.2,60)}
function drain(m,n){if(souls.length<26)souls.push({p:m.slice(),v:[rn(-6,6),rn(3,8),rn(-6,6)],t:0,n})}
/** what was taken floats back to her */
function stepSouls(dt){for(let i=souls.length-1;i>=0;i--){const s=souls[i];s.t+=dt;const h=S.form>0?4.6:1.15,d=[pl.x-s.p[0],pl.y+h-s.p[1],pl.z-s.p[2]],l=Math.hypot(...d)||1,k=1-Math.exp(-dt*(2+s.t*9)),v=16+s.t*46,o=s.p.slice();for(let q=0;q<3;q++){s.v[q]=lerp(s.v[q],d[q]/l*v,k);s.p[q]+=s.v[q]*dt}F.streak(o,s.p,{w:.06,c:PALE,a:.8,life:.22});F.puff(...s.p,{once:1,n:1,v:0,r:0,size:.2,c:PALE,a:.8,add:1});
  if(l<(S.form>0?2.6:1)||s.t>2.2){souls.splice(i,1);hooks.heal(s.n*.55);if(S.form>0)S.form=Math.min(S.long,S.form+s.n*.14);else S.life=Math.min(1,S.life+s.n*.017);F.puff(pl.x,pl.y+h,pl.z,{n:3,v:1.2,life:.3,size:.14,c:PALE,a:.6,add:1})}}}
/** the weak move slowly and strike seldom */
function stepSapped(dt){for(const [f,q]of sapped){q.t-=dt;if(f.dead||q.t<=0||!foes.includes(f)){sapped.delete(f);continue}const k=firm(f)?.22:.5;if(!f.air){f.p.x=lerp(f.p.x,q.x,k);f.p.z=lerp(f.p.z,q.z,k)}q.x=f.p.x;q.z=f.p.z;if(f.t!=null)f.t+=dt*k;if(f.rest!=null)f.rest+=dt*k;if(Math.random()<dt*9){const m=mid(f);F.puff(m[0]+rn(-.3,.3),m[1]+rn(-.6,.5),m[2]+rn(-.3,.3),{n:1,v:.3,dir:[0,1.2,0],life:.7,size:.07,c:GREEN,a:.9,add:1})}}}
export const weak=f=>sapped.has(f);
// ---- the wind out of the grave ----
let wake=0,sting=0,wail=0;
function blow(dt,on){on=on&&free()&&!st.hold&&!pl.under&&!S.shade&&!Me.busy()&&Sp.S.mode!==1&&Sp.S.mode!==2;if(on&&!S.wind){Sfx.cue('air',.55,.42);Sfx.cue('arc',.12,.4);hooks.rumble(.6,.7,250);wake=sting=0}st.shield=on;S.wind=on?S.wind+dt:0;if(on||We.now.gale>.001)We.now.gale=lerp(We.now.gale,on?1:0,1-Math.exp(-dt*(on?6:3)));if(!on)return;
 const c=Math.cos(pl.pitch),d=[Math.sin(pl.yaw)*c,Math.sin(pl.pitch),-Math.cos(pl.yaw)*c],l=Math.hypot(d[0],d[2])||1,X=d[0]/l,Z=d[2]/l,big=S.form>0,M=big?1.7:1.15,L=big?52:36,o=[pl.x,pl.y+(big?4:1.25),pl.z];pl.face=pl.yaw;arms.zapR=arms.zapL=.2;
 {const q=1-Math.exp(-dt*2.5);We.DIR[0]=lerp(We.DIR[0],X,q);We.DIR[1]=lerp(We.DIR[1],Z,q);const n=Math.hypot(...We.DIR)||1;We.DIR[0]/=n;We.DIR[1]/=n}
 const inIt=(x,y,z)=>{const a=x-o[0],b=y-o[1],e=z-o[2],s=a*d[0]+b*d[1]+e*d[2];if(s<.3||s>L)return 0;const r=Math.hypot(a-d[0]*s,b-d[1]*s,e-d[2]*s),w=(big?5:2.2)+s*.3;return r>w?0:(1-.65*s/L)*(1-.5*r/w)};
 if((wake-=dt)<=0){wake=.14;const s=5+Math.min(S.wind*24,L-14);let live_=0;for(const b of B.bodies)if(!b.sleep&&!b.gone)live_++;if(live_<18)blast(o[0]+d[0]*(s-7),Math.max(o[1]+d[1]*(s-7)-.4,pl.y-30),o[2]+d[2]*(s-7),9,5*M,{dir:[X,0,Z],up:.35,max:2700,kind:'none'});scare(o[0]+X*12,o[2]+Z*12,22,9,pl.y)}
 for(const b of B.bodies){if(b.held||b.gone||b.sleep)continue;const k=inIt(b.p.x,b.p.y,b.p.z);if(!k)continue;const a=dt*62*M*k*clamp(700/b.mass,.42,1.7);b.v.x+=d[0]*a;b.v.y+=d[1]*a+a*.22;b.v.z+=d[2]*a}
 if((sting-=dt)<=0){sting=.3;for(const f of[...foes]){if(!live(f))continue;const k=inIt(f.p.x,mid(f)[1],f.p.z);if(k)f.hit((firm(f)?.35:.7)*M*(.4+k),'wind',{dir:[X,0,Z],f:firm(f)?0:17+20*k,up:firm(f)?0:1.2,fin:firm(f)?0:1})}}
 for(const f of foes)if(f.kind==='drone'||f.kind==='wisp'){const k=inIt(f.p.x,f.p.y,f.p.z);if(k){const a=30*k*dt;f.p.x+=X*a;f.p.z+=Z*a;if(f.home){f.home.x+=X*a;f.home.z+=Z*a}}}
 /* a grey stream that winds round itself as it goes, a few green lights in it, and smoke torn along the ground */for(let n=dt*95+Math.random();n>=1;n--){const s=1.2+L*.72*Math.random()**1.5,r=((big?2:.5)+s*.2)*Math.sqrt(Math.random()),a=rn(0,TAU),turn=rn(.10,.2),seg=rn(1.1,1.9),gr=Math.random()<.2,life=rn(.22,.4),w=rn(.09,.24)*(1+s*.05);let q=null;for(let i=0;i<4;i++){const S=s+seg*i,A=a+seg*i*turn,R=r*(1+i*.05),e=[o[0]+d[0]*S-Z*Math.cos(A)*R,Math.max(pl.y+.08,o[1]+d[1]*S+Math.sin(A)*R),o[2]+d[2]*S+X*Math.cos(A)*R];if(q)F.streak(q,e,{w:w*(i===2?1:.6),c:gr?[.10,.75,.40]:[.40,.47,.49],a:gr?.4:i===2?.42:.28,add:gr?.7:.15,life:life+i*.03});q=e}}
 if((wail-=dt)<=0){wail=.03;for(let i=0;i<(big?9:7);i++){const s=1.2+(L*.75)*Math.random()**1.4,a=rn(0,TAU),r=rn(0,.5+s*.17);F.puff(o[0]+d[0]*s-Z*Math.cos(a)*r,Math.max(pl.y+.3,o[1]+d[1]*s+Math.sin(a)*r),o[2]+d[2]*s+X*Math.cos(a)*r,{n:1,v:1.4,dir:[d[0]*20,d[1]*20+.6,d[2]*20],r:.4,life:.75,size:.5+s*.07,grow:2.4,c:i%3?[.24,.285,.285]:[.03,.055,.048],a:i%3?.34:.5,drag:.6})}
  /* three bands of cloud coil round it */{const reach=Math.min(S.wind*30,L*.7),t=S.wind*9;for(let b=0;b<3;b++)for(let i=0;i<(big?9:7);i++){const s=1.4+reach*((i+Math.random())/(big?9:7))**1.3,A=b*TAU/3+s*.34-t,R=(big?1.6:.55)+s*.2;F.puff(o[0]+d[0]*s-Z*Math.cos(A)*R,Math.max(pl.y+.2,o[1]+d[1]*s+Math.sin(A)*R),o[2]+d[2]*s+X*Math.cos(A)*R,{n:1,v:.4,dir:[d[0]*13,d[1]*13,d[2]*13],r:.12,life:.34,size:.22+s*.055,grow:1.6,c:b?[.34,.40,.40]:[.08,.42,.25],a:b?.40:.34,drag:.5})}}
  {const s=rn(2,L*.6),q=rn(-.25,.25)*s,x=o[0]+X*s-Z*q,z=o[2]+Z*s+X*q,g=ground(x,z,pl.y,1);if(pl.y-g<3)F.puff(x,g+.25,z,{n:2,v:1,dir:[X*17,.9,Z*17],life:.8,size:.8,grow:2.6,c:[.30,.29,.27],a:.26,drag:.9})}}
 st.shake=Math.max(st.shake,.12);if(Math.random()<dt*8)hooks.rumble(.3,.5,140)}
// ---- the dead ----
const units=[],alive=new Set(),dead=[];let picks=new WeakMap();const MOST=36,LIFE=42;
export const army=()=>units.filter(u=>u.fall<0);
/** those who fell a moment ago, and where: they rise as something stronger */
function watch(dt){for(let i=dead.length-1;i>=0;i--)if((dead[i].t-=dt)<=0)dead.splice(i,1);for(const f of alive)if(f.dead||f.hp<=0){alive.delete(f);if(f.kind==='soldier'||f.H||f.brain){dead.push({x:f.p.x,y:f.p.y,z:f.p.z,t:50});if(dead.length>24)dead.shift()}}else if(!foes.includes(f))alive.delete(f);for(const f of foes)if(live(f))alive.add(f)}
function rise(x,y,z,kind,wait){const old=units.filter(u=>u.fall<0);if(old.length>=MOST)crumble(old[0]);const u={x,y,z,vx:0,vz:0,vy:0,yaw:pl.yaw+rn(-.5,.5),s:kind?rn(1.16,1.28):rn(.94,1.05),seed:Math.random(),glow:kind?1.25:.85,kind,axe:kind?Math.random()<.65:Math.random()<.25,shield:kind?Math.random()<.4:Math.random()<.35,sp:0,ph:Math.random(),hit:-1,did:false,rest:rn(0,.5),up:-wait,fall:-1,jolt:0,rattle:0,look:0,t:rn(0,9),hp:kind?46:16,life:LIFE+rn(0,5)+(kind?8:0),f:null,think:rn(0,.2),stuck:0,shot:rn(1,2.6),kx:0,kz:0,out:rn(0,TAU),off:rn(3.2,7.5),air:false};u.max=u.hp;u.mark={vx:0,vy:0,vz:0,get x(){return u.x},get y(){return u.y},get z(){return u.z},take(n){hurtU(u,n)}};units.push(u);return u}
function castRaise(){arms.call=.9;pl.face=pl.yaw;const y0=pl.y;let n=0,w=0;const near=dead.filter(q=>Math.hypot(q.x-pl.x,q.z-pl.z)<45&&Math.abs(q.y-y0)<14).slice(-8);for(const q of near){dead.splice(dead.indexOf(q),1);const g=ground(q.x,q.z,q.y);if(g<-30)continue;rise(q.x,g,q.z,1,.15+w);w+=.07;n++}
 /* the others come out of the ground around her and in front of her */for(let i=0,k=0;i<60&&k<Math.max(5,13-n);i++){const a=pl.yaw+rn(-1.5,1.5)*(i<30?1:2),r=rn(3,5+i*.18),x=pl.x+Math.sin(a)*r,z=pl.z-Math.cos(a)*r,g=ground(x,z,y0,2.5);if(g<y0-(pl.ground?3:60)||K.wet(x,z)||!K.clear(x,g+.05,z,K.solidsAt(x,z),.05)||units.some(u=>Math.hypot(u.x-x,u.z-z)<1.1))continue;rise(x,g,z,0,.10+k*.055);k++;n++}
 if(!n){hooks.toast('There is no ground here for the dead to climb out of.');return false}Sfx.cue('boom',.4,.5);Sfx.cue('magic',.35,.42);hooks.rumble(.7,.9,900);st.shake=Math.max(st.shake,.35);scare(pl.x,pl.z,40,0,pl.y);if(pl.ground){F.ring(pl.x,pl.y+.12,pl.z,13,{c:[.12,1.5,.7],life:.8});F.puff(pl.x,pl.y+.4,pl.z,{n:26,v:8,flat:1,life:1.1,size:1.1,grow:1.6,c:MURK,a:.5,drag:1.6})}return true}
function hurtU(u,n){if(u.fall>=0||u.up<.5)return;u.hp-=n;u.jolt=1;F.puff(u.x,u.y+1.2,u.z,{n:7,v:3,life:.5,size:.07,c:[.55,.48,.36],a:1,g:9,shape:1,floor:u.y});Sfx.at('hit0',u.x,u.y+1,u.z,.16,60,1.5);if(u.hp<=0)crumble(u)}
function crumble(u){if(u.fall>=0)return;u.fall=0;F.puff(u.x,u.y+1,u.z,{n:9,v:2,dir:[0,1.6,0],r:.3,life:.8,size:.08,c:GREEN,a:.9,add:1});F.dust(u.x,u.y,u.z,.35);Sfx.at('hit1',u.x,u.y+1,u.z,.14,50,1.8)}
/** let go of all of them */export function dismiss(){for(const u of units)crumble(u)}
function target(u){let b=null,w=1e9;for(const f of foes){if(!live(f))continue;const d=f.dist(u.x,u.y+1,u.z)+Math.hypot(f.p.x-pl.x,f.p.z-pl.z)*.12+(u.f===f?-3:0);let n=0;if(!firm(f))for(const q of units)if(q!==u&&q.f===f&&q.fall<0)n++;const s=d+n*2.2;if(s<w){w=s;b=f}}u.f=w<70?b:null}
function strikeU(u,f){const X=f.p.x-u.x,Z=f.p.z-u.z,l=Math.hypot(X,Z)||1,d=u.kind?2.4:1;f.hit(d,'beam',{dir:[X/l,0,Z/l],f:u.kind?7:2.6,up:.25});const m=mid(f),at=[lerp(m[0],u.x,.3),clamp(m[1],u.y+.8,u.y+1.9),lerp(m[2],u.z,.3)];F.puff(...at,{n:4,v:3,life:.2,size:.08,c:GREEN,a:.8,add:1,drag:3});Sfx.at('hit'+(units.indexOf(u)%3),...at,.17,60,u.kind?.9:1.25);if(Math.random()<.4)drain(m,d*.5)}
/** a burning skull for whoever hangs in the air or stands on a roof */
function throwU(u,f){u.hit=0;u.did=true;const p=[u.x+Math.sin(u.yaw)*.4,u.y+1.9*u.s,u.z-Math.cos(u.yaw)*.4],m=mid(f),l=Math.hypot(m[0]-p[0],m[1]-p[1],m[2]-p[2])||1;skulls.push({p,v:[(m[0]-p[0])/l*30,(m[1]-p[1])/l*30+3,(m[2]-p[2])/l*30],f,t:0,n:u.kind?2.2:1.1});Sfx.at('air',...p,.12,50,1.5)}
const skulls=[];function stepSkulls(dt){for(let i=skulls.length-1;i>=0;i--){const b=skulls[i];b.t+=dt;const o=b.p.slice();if(live(b.f)&&foes.includes(b.f)){const m=mid(b.f),d=[0,1,2].map(q=>m[q]-b.p[q]),l=Math.hypot(...d)||1,k=1-Math.exp(-dt*(3+b.t*8));for(let q=0;q<3;q++)b.v[q]=lerp(b.v[q],d[q]/l*34,k)}else b.v[1]-=14*dt;for(let q=0;q<3;q++)b.p[q]+=b.v[q]*dt;let end=b.t>3;if(live(b.f)&&b.f.dist(...b.p)<.6){b.f.hit(b.n,'beam',{dir:[b.v[0]/34,0,b.v[2]/34],f:3,up:.2});end=true;F.puff(...b.p,{n:8,v:4,life:.3,size:.13,c:GREEN,a:.8,add:1,drag:3})}F.streak(o,b.p,{w:.13,c:GREEN,a:.6,life:.2});F.puff(...b.p,{once:1,n:1,v:0,r:0,size:.34,c:PALE,a:.9,add:1});if(end)skulls.splice(i,1)}}
function stepArmy(dt){const A=kit?.army;if(!A)return;if(!units.length&&!A.on){return}A.on=units.length>0;A.begin();const far=Sp.S.mode===1||Sp.S.mode===2;let i=0;for(let n=units.length-1;n>=0;n--){const u=units[n];i++;u.t+=dt;
  if(u.fall>=0){u.fall+=dt;if(u.fall>3.2){units.splice(n,1);continue}A.add(u);continue}
  if(u.up<1){const was=u.up;u.up+=dt*(u.up<0?1:.85);if(was<0&&u.up>=0){pool(u.x,u.y,u.z,u.kind?1.25:.95,1.1);F.dust(u.x,u.y,u.z,.5);F.chips(u.x,u.y+.1,u.z,.7,[.10,.09,.08],u.y);smoke(u.x,u.y+.2,u.z,5,.7);Sfx.at('step1',u.x,u.y,u.z,.3,60,.5)}if(u.up>=0){if(Math.random()<dt*14)F.puff(u.x+rn(-.4,.4),u.y+.1,u.z+rn(-.4,.4),{n:1,v:1,dir:[0,1.6,0],life:.8,size:.09,c:GREEN,a:.9,add:1});u.up=Math.min(u.up,1);A.add(u)}continue}
  u.life-=dt;if(u.life<=0||far){crumble(u);A.add(u);continue}u.jolt*=Math.exp(-dt*7);u.rattle=u.jolt;u.rest-=dt;u.shot-=dt;if((u.think-=dt)<=0){u.think=rn(.25,.5);target(u)}
  const f=u.f&&live(u.f)&&foes.includes(u.f)?u.f:null;let gx,gz,stop,want=0;if(f){gx=f.p.x;gz=f.p.z;stop=0}else{/* by her side, spread out, and ahead of her when she stands */const a=u.out+pl.yaw;gx=pl.x+Math.sin(a)*u.off;gz=pl.z-Math.cos(a)*u.off;stop=1.1}
  const X=gx-u.x,Z=gz-u.z,D=Math.hypot(X,Z)||1,d=f?f.dist(u.x,u.y+1,u.z):D,face=Math.atan2(X,-Z),fy=f?mid(f)[1]-u.y:0,high=f&&fy>3.1&&!(f.H>3);
  /* too far away from her or from the fight: down into a shadow and up again there */if(Math.hypot(pl.x-u.x,pl.z-u.z)>(f?75:34)||u.stuck>2.6){const b=f&&u.stuck>2.6?f.p:pl;let ok=false;for(let q=0;q<9&&!ok;q++){const a=rn(0,TAU),r=rn(2.5,7),x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r,g=ground(x,z,b.y,2.5);if(g<b.y-60||g<-30||K.wet(x,z)||!K.clear(x,g+.05,z,K.solidsAt(x,z),.05))continue;ok=true;pool(u.x,u.y,u.z,.9,.3);smoke(u.x,u.y+.6,u.z,6,.8);u.x=x;u.y=g;u.z=z;u.up=0;pool(x,g,z,.95,1);u.stuck=0}if(ok){continue}u.stuck=0}
  if(u.hit>=0){u.hit+=dt*(u.kind?1.35:1.65);if(!u.did&&u.hit>.5){u.did=true;if(f&&d<1.5+(u.kind?.4:0))strikeU(u,f)}if(u.hit>=1)u.hit=-1}
  else if(f&&high){want=D>14?(u.kind?5.6:6.4):0;if(D<34&&u.shot<=0){u.shot=rn(2.2,3.6);throwU(u,f)}}
  else if(f){want=d>.95?(d>3?(u.kind?6.2:7.2):4):0;if(d<1.35&&u.rest<=0&&Math.abs(fy)<3.4){u.hit=0;u.did=false;u.rest=rn(.35,.9)}}
  else want=D>stop?clamp(D*1.6,1.2,Math.max(7.5,Math.min(17,Math.hypot(pl.vx,pl.vz)*1.1))):0;
  if(want||f){u.yaw+=Math.atan2(Math.sin(face-u.yaw),Math.cos(face-u.yaw))*Math.min(1,dt*9)}else u.look=lerp(u.look,clamp(Math.atan2(Math.sin(pl.yaw-u.yaw),Math.cos(pl.yaw-u.yaw)),-.8,.8),dt*2);if(want||f)u.look*=.9;
  u.go=lerp(u.go||0,u.hit>=0?want*.25:want,1-Math.exp(-dt*8));const a=u.yaw+(u.turn||0);let vx=Math.sin(a)*u.go+u.vx,vz=-Math.cos(a)*u.go+u.vz;for(const q of units)if(q!==u&&q.fall<0){const X=u.x-q.x,Z=u.z-q.z,l=Math.hypot(X,Z);if(l<1&&l>.01){vx+=X/l*2.2*(1-l);vz+=Z/l*2.2*(1-l)}}{const X=u.x-pl.x,Z=u.z-pl.z,l=Math.hypot(X,Z);if(l<1.5&&l>.01&&Math.abs(pl.y-u.y)<2){vx+=X/l*3;vz+=Z/l*3}}
  const x=u.x+vx*dt,z=u.z+vz*dt,L=K.solidsAt(x,z),g=ground(x,z,u.y,.75);if(g>u.y-(f&&fy<-1.5||pl.y<u.y-2?40:3.2)&&g>-30&&!K.wet(x,z)&&K.clear(x,Math.max(u.y,g)+.06,z,L)){const m=Math.hypot(x-u.x,z-u.z);u.x=x;u.z=z;u.turn=(u.turn||0)*Math.exp(-dt*1.5);u.stuck=want>2&&m<want*dt*.3?u.stuck+dt:Math.max(0,u.stuck-dt*2)}else{u.side||=Math.random()<.5?1:-1;u.turn=(u.turn||0)+dt*5*u.side;if(Math.abs(u.turn)>2.6){u.turn=0;u.side*=-1}u.stuck+=dt}
  {const g=ground(u.x,u.z,u.y,.75);u.vy-=22*dt;u.y+=u.vy*dt;if(u.y<=g){u.y=u.y<g-.02?Math.min(g,u.y+dt*6+.02):g;if(u.y<g&&u.vy>-1)u.y=lerp(u.y,g,.5);if(g-u.y>.4)u.y=g;u.vy=0}}
  u.sp=lerp(u.sp,Math.hypot(vx,vz),1-Math.exp(-dt*9));u.ph=(u.ph+dt*(.55+u.sp*.24)*(u.sp>.2?1:0))%1000;if(Math.random()<dt*1.4)F.puff(u.x+rn(-.2,.2),u.y+rn(.6,1.6),u.z+rn(-.2,.2),{n:1,v:.2,dir:[0,.9,0],life:.9,size:.05,c:GREEN,a:.8,add:1});A.add(u)}A.end();if(!units.length)A.on=false}
/** whom this enemy goes for: one of the dead who stands near it, or (null) Hela herself */
export function decoy(f){if(hero!=='hela'||!units.length)return null;let p=picks.get(f);if(!p||clock>p.till||p.u&&(p.u.fall>=0||p.u.up<1)){let b=null,w=f.dist(pl.x,pl.y+1,pl.z)*(S.form>0?.55:1.05);for(const u of units){if(u.fall>=0||u.up<1)continue;const d=f.dist(u.x,u.y+1,u.z);if(d<w){w=d;b=u}}picks.set(f,p={u:b,till:clock+rn(1,2.4)})}return p.u?p.u.mark:null}
/** a shot at (x,y,z): which of them does it hit? */
export function struck(x,y,z){if(hero==='hela')for(const u of units)if(u.fall<0&&u.up>=1&&Math.hypot(x-u.x,y-u.y-1,z-u.z)<.9)return u.mark;return null}
// ---- the reaper ----
const BASE=13;
function castReaper(){S.long=S.form=BASE+S.life*13;S.life=0;Me.reset();if(st.hold)hooks.letGo?.();pl.gone=true;pool(pl.x,pl.y,pl.z,6,1.2);F.puff(pl.x,pl.y+2,pl.z,{n:60,v:9,dir:[0,4,0],r:1.4,life:1.2,size:2.6,grow:2,c:MURK,a:.75,drag:1.8});F.puff(pl.x,pl.y+3,pl.z,{n:50,v:12,dir:[0,5,0],r:1,life:.9,size:.16,c:GREEN,a:1,add:1,drag:1.5});for(let i=0;i<3;i++)F.ring(pl.x,pl.y+.15+i*1.6,pl.z,15-i*3,{c:[.14,1.7,.8],life:.6+i*.1});if(pl.ground){F.chips(pl.x,pl.y+.2,pl.z,2,[.16,.15,.15],pl.y)}
 blast(pl.x,pl.y+1,pl.z,9,13,{up:.8,kind:'none'});for(const f of[...foes])if(live(f)&&f.dist(pl.x,pl.y+1,pl.z)<8){const X=f.p.x-pl.x,Z=f.p.z-pl.z,l=Math.hypot(X,Z)||1;f.hit(4,'blast',{dir:[X/l,0,Z/l],f:15,up:1.1,fin:1})}scare(pl.x,pl.z,60,7,pl.y);Sfx.cue('boom',.7,.42);Sfx.cue('magic',.4,.35);st.shake=Math.max(st.shake,.8);st.slow=.25;hooks.rumble(1,1,700);return true}
function endForm(){S.form=0;S.wait.reaper=POWERS[3].cool;pl.gone=false;Me.reset();F.puff(pl.x,pl.y+3,pl.z,{n:60,v:5,dir:[0,1,0],r:2.4,life:1.3,size:2.2,grow:1.6,c:MURK,a:.7,drag:1.4});F.puff(pl.x,pl.y+4,pl.z,{n:40,v:5,r:2.4,life:1,size:.12,c:GREEN,a:1,add:1});F.ring(pl.x,pl.y+.15,pl.z,9,{c:[.12,1.3,.6],life:.5});Sfx.cue('air',.5,.5);hooks.rumble(.5,.5,300)}
/** the last blow of her combo, or of the scythe: hands and light come up out of the ground */
export function wave(x,y,z){const big=S.form>0,R=big?10:4.4;pool(x,y,z,R*.55,.5);F.puff(x,y+.3,z,{n:big?46:22,v:R*1.2,flat:1,dir:[0,3,0],life:.7,size:.12,c:GREEN,a:1,add:1,drag:2});F.puff(x,y+.3,z,{n:big?26:12,v:R*.9,flat:1,life:.9,size:big?1.8:.9,grow:1.5,c:MURK,a:.6,drag:2});for(let i=0;i<(big?14:8);i++){const a=i/(big?14:8)*TAU+rn(-.2,.2),r=R*rn(.25,.75),X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;const H=rn(1.2,big?5:2.4),n=5;/* like hands that reach up and find nothing */let p=[X,y,Z];for(let q=1;q<=n;q++){const e=[X+(X-x)*.10*q+rn(-.13,.13)*H*.5,y+H*q/n,Z+(Z-z)*.10*q+rn(-.13,.13)*H*.5];F.streak(p,e,{w:(big?.42:.17)*(1-q/(n+1)),c:MURK,a:.8,add:0,life:.3+q*.03});F.streak(p,e,{w:(big?.13:.05)*(1.1-q/n),c:[.2,1.9,.9],a:.7,life:.22+q*.04});p=e}}if(big&&pl.ground)F.chips(x,y+.2,z,2.4,[.18,.17,.17],y);if(big)Sfx.cue('boom',.4,.7)}
/** a blow of the reaper takes life too */export const reap=f=>{if(hero==='hela')drain(mid(f),S.form>0?2.4:.9)};
// ---- one frame ----
let rushT=0;
export function step(dt,I){for(const k in S.wait)S.wait[k]=Math.max(0,S.wait[k]-dt);boltT-=dt;stepPhase(dt);if(S.form>0){S.form-=dt;if(!free()||pl.under||pl.indoor&&!pl.phase||S.form<=0&&!S.shade)endForm();else S.form=Math.max(S.form,.001)}
 blow(dt,I.aim);if(I.fire&&!st.hold&&!S.fireOld&&free()&&!S.shade&&!Me.busy()&&!(S.wind>0)&&boltT<=0)shoot();if(!I.fire)S.fireOld=false;else if(st.hold)S.fireOld=true;
 /* R1: up into the air, and on like a dark storm */S.rush=!!I.travel&&pl.fly;if(S.rush&&pl.speed>30&&(rushT-=dt)<=0){rushT=.03;const v=pl.speed||1;F.puff(pl.x-pl.vx/v*1.2,pl.y+1-pl.vy/v,pl.z-pl.vz/v*1.2,{n:2,v:.8,r:.4,life:.9,size:.9,grow:1.4,c:MURK,a:.45});if(Math.random()<.6)F.puff(pl.x,pl.y+1,pl.z,{n:1,v:1,r:.5,life:.7,size:.07,c:GREEN,a:.9,add:1})}
 if(S.form>0){pl.step=2.4;st.near=null}}
/** R1 was pressed */
export function lift(){if(pl.fly||!free()||pl.under||pl.indoor)return;pl.fly=true;pl.ground=false;pl.vy=S.form>0?16:12;Sfx.cue('air',.4,.6);smoke(pl.x,pl.y+.3,pl.z,14);if(pl.ground)F.dust(pl.x,pl.y,pl.z,1);hooks.rumble(.4,.4,160)}
/** after she has her pose */
export function late(dt){clock+=dt;ghostU.uT.value=clock;watch(dt);stepBolts(dt);stepSouls(dt);stepSapped(dt);stepSkulls(dt);{/* walls are walls for the dead, whatever she is doing */const p=pl.phase,q=pl.step;pl.phase=false;pl.step=.5;stepArmy(dt);pl.phase=p;pl.step=q}stepPools(dt);const g=kit?.ghost,seen=!pl.first;Rp.step(dt,S.form>0,seen&&!S.shade);
 if(g){if(S.phase>0&&S.form<=0&&!S.shade&&seen){pl.gone=true;K.fig.updateMatrixWorld(true);g.take([K.fig,cloth]);g.put(m4.identity());S.ghost=true}else if(S.ghost){S.ghost=false;g.hide();if(!(S.form>0)&&!S.shade)pl.gone=false}}
 if(S.form>0)pl.gone=true;
 /* her hands smoulder when somebody is there to fight */if(S.form<=0&&!pl.gone&&(Me.busy()||arms.zapR>0||arms.zapL>0||S.wind>0))for(const s of[-1,1]){hand(s,vA);F.puff(vA.x,vA.y,vA.z,{once:1,n:1,v:0,r:0,size:.3,c:GREEN,a:.45,add:1});if(Math.random()<dt*24)F.puff(vA.x,vA.y,vA.z,{n:1,v:.4,dir:[0,.8,0],life:.5,size:.24,c:MURK,a:.6})}}
