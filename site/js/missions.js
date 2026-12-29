import * as Sfx from './sound.js';
// First missions, one per hero, each built on that hero's powers.
// A mission is a generator: every `yield` is one frame, returning means it is won.
import * as T from 'three';
import {Builder,C,clamp,lerp} from './util.js';
import * as P from './plan.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as W from './water.js';
import {scare} from './people.js';
import {outdoor} from './shaders.js';
import {body,act as arms} from './figure.js';
import * as Ut from './utgar.js';
const {pl}=K,{foes}=H,V=T.Vector3,v1=new V(),v2=new V();
export const group=new T.Group();
export const M={on:null,title:'',goal:'',left:null,hp:100,hurt:0,mark:null,pips:null,boss:null,slow:1,big:null,/* a city event that is going on, see events.js */ev:null,/* story missions: what to do instead of losing, bars, words, the tilt of the world */knock:null,deck:null,talk:null,roll:0};
let run=null,clock=0,hooks={},calm=0;const bolts=[];
const R=(a,b)=>a+Math.random()*(b-a),ground=(x,z)=>K.terrain(x,z);
const glow=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)});
const RED=glow(9,.9,.5),VIO=glow(3.4,1.3,8),AMB=glow(8,3.6,.6);
export const LIST={
 power:{title:'Iron Tide',brief:'War machines are coming up Beacon Avenue. Troopers come first. Behind them walks something that only a flying car will stop.',tip:'Fists for the troopers, eye beams for the flying drones. For the big one, pick up a car, look at it and throw.'},
 speed:{title:'Twelve to Midnight',brief:'Bombs are ticking all over the island, one far from the next. Nobody else alive can reach them in time.',tip:'Run straight through each light to shut the bomb down. Hold top speed on the long avenues.'},
 vigil:{title:'Rooftop War',brief:'Troopers and gun drones hold four rooftops and guard a jammer that has the whole district cut off.',tip:'Climb, fight, shoot, leap to the next roof. For the jammer, hold aim and throw the explosive charge, then jump and glide.'},
 magic:{title:'The Rift',brief:'Something is tearing holes in the air over Midtown, and things are coming through.',tip:'Bolts burst the wisps. The rifts choke on heavy things, so feed them cars. Your shield sends shots back.'},
 stretch:{title:'Stretch Goals',brief:'Somebody parked gun drones over Beacon Avenue, far too high for any sensible person to reach. Lucky for the city, you are not a sensible person.',tip:'R2 punches as far as you can see. Shield up when they shoot, and the shots go home. Grow tall for a crowd, and slingshot up when a roof is out of reach.'},
 fight:{title:'Street Fight',brief:'Three waves of troopers on Beacon Avenue. No tricks, only fists. Any hero can play.',tip:'Four presses make a combo, and the fourth hit sends them flying. When an eye flares, a punch is coming: move or hit first.'}};
// ---- light pillars and foes ----
const pillarM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{uT:{value:0},uC:{value:new T.Color(1.6,.75,.25)}},vertexShader:'varying vec3 vO;varying vec3 vN,vP;void main(){vO=position;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 vO,vN,vP;uniform float uT;uniform vec3 uC;void main(){float e=abs(dot(normalize(vN),normalize(vP)));float a=pow(clamp(1.-vO.y,0.,1.),2.)*(.25+.75*e)*(.8+.2*sin(vO.y*90.-uT*6.));gl_FragColor=vec4(uC*a*.5,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
const pillar=new T.Mesh(new T.CylinderGeometry(1,1,1,28,1,true).translate(0,.5,0),pillarM);pillar.visible=false;pillar.renderOrder=6;pillar.frustumCulled=false;group.add(pillar);
const build=f=>{const b=new Builder();f(b);const m=new T.Mesh(b.geo(),outdoor);m.castShadow=m.receiveShadow=true;return m},ballG=new T.SphereGeometry(1,18,12),boltG=new T.SphereGeometry(.17,10,8);
const ST=C('#30343c'),DK=C('#17191d'),TR=C('#7b2a22'),orb=(p,m,x,y,z,r)=>{const e=new T.Mesh(ballG,m);e.position.set(x,y,z);e.scale.setScalar(r);p.add(e);return e};
function drone(){const old=pool.drone?.pop();if(old)return old;const g=new T.Group();g.add(build(b=>{b.ball(0,0,0,.62,.4,.78,ST,5,0,20,12);b.ball(0,.16,.1,.46,.34,.55,TR,5,0,16,10);for(const s of[-1,1]){b.beam([s*.5,0,.05],[s*1.35,.12,.1],.14,DK,5);b.cyl(s*1.45,-.05,.16,.1,.42,.46,20,ST,5,0,false);b.cyl(s*1.45,.02,.08,.1,.4,.4,20,DK,4,0,false);b.beam([s*.3,-.3,-.2],[s*.3,-.34,-1.05],.12,DK,5)}}));orb(g,RED,0,-.02,-.7,.17);for(const s of[-1,1])orb(g,RED,s*1.45,-.07,.1,.16);g.userData.pool='drone';return g}
function wisp(){const g=new T.Group();orb(g,VIO,0,0,0,.26);const s=new T.Mesh(ballG,new T.MeshBasicMaterial({color:new T.Color(.5,.16,1.3),transparent:true,opacity:.35,depthWrite:false}));s.scale.setScalar(.75);g.add(s);return g}
const riftM=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{uT:{value:0},uH:{value:0}},vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 q;uniform float uT,uH;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float r=length(q),a=atan(q.y,q.x);float s=a+4.5/(r+.25)+uT*1.6;vec2 p=vec2(cos(s),sin(s))*r*3.;float w=n(p*1.6)*.6+n(p*4.+uT)*.4;float edge=.82+.13*n(vec2(cos(a),sin(a))*3.+uT*.7);float core=smoothstep(edge,edge-.5,r);float rim=smoothstep(.16,0.,abs(r-edge+.06));float arm=smoothstep(.45,.8,w)*core;vec3 c=vec3(.55,.18,1.5)*arm*1.6+vec3(1.5,.7,3.6)*rim+vec3(2.5,1.8,4.)*smoothstep(.22,0.,r);c+=vec3(3.,2.,4.)*uH*(rim+arm);float al=clamp(core*.88+rim,0.,1.);if(r>1.)discard;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb,al);}`});
function rift(rad){const g=new T.Group(),m=new T.Mesh(new T.CircleGeometry(1,64),riftM());m.scale.set(rad*.72,rad,1);m.renderOrder=6;g.add(m);g.userData.m=m;return g}
function bomb(){const g=new T.Group();g.add(build(b=>{b.cyl(0,0,.18,0,.62,.55,20,DK,5);b.cyl(0,.18,1.05,0,.34,.34,20,ST,5,0,false);b.cyl(0,1.05,1.2,0,.42,.3,20,DK,5);for(let i=0;i<4;i++){const a=i*1.57;b.beam([Math.cos(a)*.42,.1,Math.sin(a)*.42],[Math.cos(a)*.42,1.1,Math.sin(a)*.42],.07,TR,5)}}));g.userData.eye=orb(g,AMB,0,1.34,0,.2);return g}
function jammer(){const g=new T.Group();g.add(build(b=>{b.box(-1.2,0,-1.2,1.2,.5,1.2,DK,4);b.cyl(0,.5,5.4,0,.3,.14,14,ST,5);for(const [y,r] of[[2.4,1.3],[3.5,1],[4.5,.7]])for(let i=0;i<6;i++){const a=i*1.047;b.beam([0,y,0],[Math.cos(a)*r,y+.25,Math.sin(a)*r],.07,TR,5)}b.box(-.55,.5,.4,.55,1.7,1,ST,5)}));g.userData.eye=orb(g,RED,0,5.6,0,.32);return g}
/** the big one: twenty-four metres of walking armour */
const BIG=1.5;
function colossus(){const g=new T.Group(),J={};const at=(f,x,y,z,p=g)=>{const q=new T.Group();q.position.set(x,y,z);q.add(build(f));p.add(q);return q};
 J.hip=at(b=>{b.box(-1.7,-.8,-1.1,1.7,.8,1.1,DK,5,0,'');b.box(-1.2,.6,-.9,1.2,1.7,.9,ST,5,0,'')},0,7.4,0);
 J.body=at(b=>{b.box(-2.5,1.2,-1.6,2.5,4.6,1.5,ST,5,0,'');b.box(-1.9,0,-1.2,1.9,1.4,1.1,DK,5,0,'');b.quad([-2.1,1.7,-1.66],[-2.1,4.2,-1.66],[-.7,3.7,-2.2],[-.7,2,-2.2],TR,5);b.quad([2.1,4.2,-1.66],[2.1,1.7,-1.66],[.7,2,-2.2],[.7,3.7,-2.2],TR,5);b.box(-.7,2,-2.2,.7,3.7,-1.5,DK,5,0,'');for(const s of[-1,1]){b.ball(s*3.1,4,0,1.35,1.2,1.35,ST,5,0,18,12);b.ball(s*3.1,4.5,0,1.1,.95,1.15,TR,5,0,18,10);b.cyl(s*1.3,4.5,6.2,1.1,.32,.28,12,DK,5);b.box(s*1.5-.7,1.8,1.4,s*1.5+.7,4.2,2.3,DK,5,0,'')}},0,.9,0,J.hip);
 J.head=at(b=>{b.box(-.85,0,-1,.85,1.25,.8,ST,5,0,'');b.box(-1,1.05,-1.1,1,1.5,.9,TR,5,0,'');b.box(-.6,-.35,-.9,.6,.1,.3,DK,5,0,'')},0,4.7,-.3,J.body);J.eye=orb(J.head,RED,0,.65,-1,.3);J.core=orb(J.body,AMB,0,2.85,-2.12,.42);
 for(const s of[-1,1]){const k=s<0?'l':'r';J['a'+k]=at(b=>{b.cyl(0,-3,0,0,.55,.75,16,DK,5);b.ball(0,-3,0,.75,.7,.75,ST,5,0,14,10)},s*3.2,3.9,0,J.body);J['f'+k]=at(b=>{b.box(-.75,-2.9,-.75,.75,-.3,.75,ST,5,0,'');b.box(-.85,-1.4,-.85,.85,-.7,.85,TR,5,0,'');for(let i=-1;i<2;i++)b.box(i*.5-.2,-3.9,-.6,i*.5+.2,-2.8,.1,DK,5,0,'')},0,-3,0,J['a'+k]);
  J['l'+k]=at(b=>{b.box(-.7,-3.2,-.8,.7,.2,.8,ST,5,0,'');b.box(-.8,-2.2,-1,.8,-.6,-.7,TR,5,0,'')},s*1.45,-.5,0,J.hip);J['s'+k]=at(b=>{b.ball(0,0,0,.8,.8,.85,DK,5,0,14,10);b.box(-.65,-3.1,-.65,.65,-.4,.75,ST,5,0,'');b.box(-1,-3.7,-1.7,1,-3,1.2,DK,5,0,'')},0,-3.2,0,J['l'+k])}
 g.userData.J=J;g.scale.setScalar(BIG);return g}
/* bodies are used again, so that events all day long do not fill up the memory */const pool={};
function soldier(o){const k=o.look||'bot',old=pool[k]?.pop();if(old){old.scale.setScalar(1);return old}const {root,J}=body(k);root.userData.J=J;root.userData.pool=k;return root}
const away=m=>{group.remove(m);if(Ut.away(m))return;if(m.userData.keep){m.dispose?.();return}const k=m.userData.pool;if(k)(pool[k]||=[]).push(m);else m.traverse(q=>{if(q.geometry&&q.geometry!==ballG&&q.geometry!==boltG)q.geometry.dispose()})};
/** make some bodies ahead of time, one per call; true once there are enough */
export function stock(k,n){const have=(pool[k]||=[]).length+foes.filter(f=>f.m.userData.pool===k).length;if(have>=n)return true;const L=pool[k];pool[k]=[];const m=k==='drone'?drone():soldier({look:k});pool[k]=L;L.push(m);return false}
const MESH={soldier,drone,wisp,rift,bomb,jammer,colossus};
/** add an enemy; hit(damage, kind) is called by every weapon */
export function foe(kind,x,y,z,o={}){const m=o.mesh||MESH[kind](kind==='soldier'?o:o.R);const f={kind,m,p:new V(x,y,z),v:new V(),home:new V(x,y,z),R:1.2,hp:3,t:Math.random()*2,ph:Math.random()*6,yaw:0,flash:0,seen:new WeakSet(),...o};f.h={x:f.R,y:f.R*.5,z:f.R};f.max=f.hp;f.dist||=(X,Y,Z)=>Math.hypot(X-f.p.x,Y-f.p.y,Z-f.p.z)-f.R;
 f.hit=(d,k,o)=>{if(f.dead)return;if(f.armour)d=f.armour(d,k,o);if(d<=0)return;if(k!=='punch')Sfx.at(f.kind==='soldier'||f.H?'hit0':'metal',f.p.x,f.p.y,f.p.z,.24,110,1,.19);f.hp-=d;f.flash=1;f.onhit?.(d,k,o);if(f.hp<=0){f.dead=true;fall(f,o)}};m.position.copy(f.p);group.add(m);foes.push(f);return f}
const drop=f=>{away(f.m);const i=foes.indexOf(f);if(i>=0)foes.splice(i,1)};
function fall(f){const p=f.p;f.ondeath?.(f);if(f.brain){f.quiet=true;f.dist=()=>99;return}if(f.kind==='soldier'){f.down=0;f.quiet=true;f.dist=()=>99;H.st.shake=Math.max(H.st.shake,.2);return}if(f.kind==='wisp'){F.puff(p.x,p.y,p.z,{n:26,v:7,life:.6,size:.4,c:[2,.9,4.6],a:.9,add:1,drag:3});drop(f)}else if(f.kind==='rift'){F.ring(p.x,p.y,p.z,f.R*5,{rx:Math.PI/2,ry:f.yaw,c:[1.6,.8,3.4],life:.8});F.puff(p.x,p.y,p.z,{n:60,v:16,life:1,size:.8,c:[2,.9,4.6],a:.9,add:1,drag:2});B.blast(p.x,p.y-f.R,p.z,f.R*2.4,12,{up:.8});H.st.shake=.9;hooks.rumble(1,1,400);drop(f)}else if(f.kind!=='colossus'){F.boom(p.x,p.y,p.z,1);F.chips(p.x,p.y,p.z,2,[.18,.19,.21],p.y-8);H.st.shake=Math.max(H.st.shake,.3);hooks.rumble(.5,.4,200);drop(f)}}
/** hurt the hero */
function hurt(n,x,z){Sfx.cue('hit1',.45,.64,.2);if(M.hurt>.0&&n<20)n*=.5;n*=H.takes();M.hp-=n;M.hurt=.5;calm=3;H.st.shake=Math.max(H.st.shake,.3);hooks.rumble(.8,.5,180);if(x!=null&&!pl.up){const d=Math.hypot(pl.x-x,pl.z-z)||1;pl.vx+=(pl.x-x)/d*n*.35;pl.vz+=(pl.z-z)/d*n*.35;/* the body gives way */arms.hit={x:(pl.x-x)/d,z:(pl.z-z)/d,k:Math.min(6,1.5+n*.16)}}}
function shootAt(f,o={}){Sfx.at('shot',f.p.x,f.p.y,f.p.z,.29,85,1.36);const s=o.speed??34,m=v1.set(f.p.x,f.p.y-.1,f.p.z);const d=v2.set(pl.x-m.x,pl.y+1-m.y,pl.z-m.z),D=d.length();d.x+=pl.vx*D/s*.55;d.y+=(pl.vy||0)*D/s*.3*(pl.fly?1:0);d.z+=pl.vz*D/s*.55;d.normalize();const b=new T.Mesh(boltG,o.mat||RED);b.position.copy(m).addScaledVector(d,1.3);group.add(b);const q={m:b,v:d.clone().multiplyScalar(s),t:0,dmg:o.dmg??9,mine:false};bolts.push(q);F.puff(b.position.x,b.position.y,b.position.z,{n:4,v:.6,life:.1,size:.6,c:[7,1,.5],a:1,add:1});return q}
function stepBolts(dt){for(let i=bolts.length-1;i>=0;i--){const b=bolts[i],p=b.m.position,L=b.v.length();b.t+=dt;let end=b.t>4;const o=[p.x,p.y,p.z];const h=K.ray(p.x-b.v.x/L*.3,p.y-b.v.y/L*.3,p.z-b.v.z/L*.3,[b.v.x/L,b.v.y/L,b.v.z/L],L*dt+.3);p.addScaledVector(b.v,dt);const d=Math.hypot(p.x-pl.x,p.y-pl.y-.95,p.z-pl.z);
   if(!b.mine&&d<(H.hero==='stretch'?1.7:2)&&H.block(b.v.x,b.v.z,b.dmg)){let q=null,bd=1e9;for(const f of foes){const e=f.p.distanceTo(p);if(e<bd&&f.kind!=='bomb'){bd=e;q=f}}b.mine=true;b.m.material=H.hero==='stretch'?AMB:VIO;b.t=0;if(q)b.v.copy(q.p).sub(p).setLength(60);else b.v.multiplyScalar(-1.5);F.puff(p.x,p.y,p.z,{n:10,v:3,life:.3,size:.3,c:H.hero==='stretch'?[4,1.7,.4]:[1.8,.9,4],a:.9,add:1})}
   else if(!b.mine&&d<.95){hurt(b.dmg,o[0],o[2]);F.puff(p.x,p.y,p.z,{n:10,v:4,life:.3,size:.35,c:[6,1.2,.5],a:.9,add:1});end=true}
   else if(b.mine){const f=foes.find(f=>f.dist(p.x,p.y,p.z)<.8);if(f){f.hit(3,'bolt');end=true}}
   if(h&&!end){F.sparks(h.x,h.y,h.z,.4,[h.nx*3,2,h.nz*3]);end=true}else F.streak(o,[p.x,p.y,p.z],{w:.09,c:b.mine?H.hero==='stretch'?[3.6,1.5,.3]:[1.6,.8,3.6]:[5,.7,.4],life:.1});
   if(end){group.remove(b.m);bolts.splice(i,1)}}}
// ---- troopers: they walk up to you and swing ----
function trooper(x,z,o={}){const f=foe('soldier',x,o.y??ground(x,z),z,{hp:5,R:.45,rate:3.4,dmg:6,speed:R(4.6,5.8),...o});f.eye=1.15;f.wind=0;f.stag=0;f.rest=R(.3,1.4);f.ph=R(0,6);f.t=R(2,5);f.dist=(X,Y,Z)=>Math.hypot(X-f.p.x,Y-clamp(Y,f.p.y+.3,f.p.y+1.75),Z-f.p.z)-.42;f.h={x:.45,y:.95,z:.45};
 f.onhit=(d,k,h)=>{const w0=f.wind;f.wind=0;f.rest=Math.max(f.rest,.45);f.stag=k==='beam'?.25:.42;f.side=-(f.side||1);if(h?.dir){const s=h.f*(h.fin||f.hp<=0?.85:.34);f.v.x=h.dir[0]*s;f.v.z=h.dir[2]*s;f.v.y=h.fin||f.hp<=0?3.5+h.f*.22:h.up>1?5.5:1.2;if(h.fin||h.up>1)f.air=true}else if(!f.big&&(k==='blast'||k==='heavy'||k==='body'||k==='bolt')){const a=Math.atan2(f.p.x-pl.x,f.p.z-pl.z);f.v.set(Math.sin(a)*7,6,Math.cos(a)*7);f.air=true}if(f.big){f.v.multiplyScalar(.12);f.air=false;f.stag=d>3?.3:0;if(f.stag===0)f.wind=w0}if(f.human)F.puff(f.p.x,f.p.y+1.2,f.p.z,{n:5,v:2,life:.35,size:.22,c:[.5,.47,.42],a:.35});else F.sparks(f.p.x,f.p.y+1.2,f.p.z,.4);f.wake?.()};
 if(!f.human)F.puff(f.p.x,f.p.y+1,f.p.z,{n:10,v:2,life:.5,size:.5,c:[3,.6,.3],a:.5,add:1});return f}
function march(f,dt,dx,dz,D){const p=f.p,J=f.m.userData.J,d=Math.hypot(dx,dz)||1;let sp=0,mode='walk';f.stag=Math.max(0,f.stag-dt);f.rest-=dt;
 if(f.dead){f.down+=dt;mode='down';if(f.human){if(f.down>1.3&&!f.air){const i=foes.indexOf(f);if(i>=0)foes.splice(i,1);lying.push({m:f.m,t:0});return}}else if(f.down>1.9){F.boom(p.x,p.y+.4,p.z,.35);F.chips(p.x,p.y+.4,p.z,1.2,[.2,.21,.24],p.y);drop(f);return}}
 else if(f.stag>0||f.air)mode='hurt';
 else if(f.kneel>0){/* Odin has spoken */f.kneel-=dt;mode='kneel'}
 else if(f.wind>0){mode='wind';f.wind-=dt;if(f.wind<=0){f.hitT=.3;f.rest=R(1.1,2.2);const q=f.dist(pl.x,pl.y+1,pl.z);if(q<1.75){const bl=H.block(dx,dz,f.blow||9);if(bl&&bl!=='broken'){f.hit(1,'shield',{dir:[-dx/d,0,-dz/d],f:12,fin:1});F.ring(pl.x,pl.y+1,pl.z,3,{c:[1.4,.7,3],life:.3})}else hurt(f.blow||9,p.x,p.z)}}}
 else if(f.calm){/* has not seen the hero yet: leans on whoever is being robbed */mode='menace';const y=Math.atan2(f.calm.x-p.x,-(f.calm.z-p.z));f.yaw+=Math.atan2(Math.sin(y-f.yaw),Math.cos(y-f.yaw))*Math.min(1,dt*6);if(D<f.sees)f.wake()}
 else if(f.run){/* runs for it along the street, away from the hero */if((f.think=(f.think||0)-dt)<=0){f.think=.7;let b=-1e9;for(let k=0;k<8;k++){const a=k*Math.PI/4,X=Math.sin(a),Z=-Math.cos(a),r=K.ray(p.x,p.y+1,p.z,[X,0,Z],14);let s=-(X*dx+Z*dz)/d+.7*Math.cos(a-f.head);s-=r?(14-r.t)/5:0;if(!K.inland(p.x+X*14,p.z+Z*14))s-=4;if(s>b){b=s;f.next=a}}f.head=f.next}
  f.yaw+=Math.atan2(Math.sin(f.head-f.yaw),Math.cos(f.head-f.yaw))*Math.min(1,dt*7);sp=f.run}
 else if(far(f)){/* the hero is somewhere else: roam about the place under attack */if((f.wt=(f.wt||0)-dt)<=0||!f.wp){f.wt=R(3,7);const a=R(0,6.28),r=R(3,16);f.wp=[f.site.x+Math.cos(a)*r,f.site.z+Math.sin(a)*r]}const X=f.wp[0]-p.x,Z=f.wp[1]-p.z,y=Math.atan2(X,-Z);f.yaw+=Math.atan2(Math.sin(y-f.yaw),Math.cos(y-f.yaw))*Math.min(1,dt*4);sp=Math.hypot(X,Z)>1.5?3:0}
 else{const y=Math.atan2(dx,-dz);f.yaw+=Math.atan2(Math.sin(y-f.yaw),Math.cos(y-f.yaw))*Math.min(1,dt*8);const up=pl.y-p.y;if(d>1.75){sp=d>2.6?f.speed:2.4;if(d>60)sp=9;if(f.rest>.2&&d<4.2)sp=.9}else if(d<1.1)sp=-1.6;
  /* no more than two swing at once */if(d<2.1&&Math.abs(up)<1.6&&f.rest<=0&&foes.filter(q=>q.wind>0).length<2)f.wind=.52;
  /* out of reach: shoot */if((up>3.4||d>17)&&f.t<=0&&D<60&&!f.fists){f.t=f.rate*R(.8,1.4);const r=K.ray(p.x,p.y+1.4,p.z,[dx/D,(pl.y-p.y-.4)/D,dz/D],D-1);if(!r){shootAt({p:v1.set(p.x+Math.sin(f.yaw)*.7,p.y+1.35,p.z-Math.cos(f.yaw)*.7).clone()},{speed:26,dmg:f.dmg,mat:f.human?AMB:RED});f.hitT=.25}}
  if(d<1.4&&Math.abs(up)<1.5&&f.dist(pl.x,pl.y+1,pl.z)<.1){p.x-=dx/d*dt*4;p.z-=dz/d*dt*4}}
 f.hitT=Math.max(0,(f.hitT||0)-dt);
 // where the feet go: round cars and walls, apart from each other
 let vx=f.v.x,vz=f.v.z;if(sp){const a=f.yaw+(f.turn||0);vx+=Math.sin(a)*sp;vz-=Math.cos(a)*sp}for(const q of foes)if(q!==f&&q.kind==='soldier'&&!q.dead){const X=p.x-q.p.x,Z=p.z-q.p.z,l=Math.hypot(X,Z);if(l<1.5&&l>.01){vx+=X/l*2.4;vz+=Z/l*2.4}}
 /* a body in the air takes others with it */if(f.bowl&&f.air){const s=Math.hypot(f.v.x,f.v.z);if(s>6)for(const q of[...foes])if(q!==f&&!q.dead&&q.kind==='soldier'&&q.hitBy!==f&&q.dist(p.x,p.y+.8,p.z)<.75){q.hitBy=f;q.hit(2,'punch',{dir:[f.v.x/s,0,f.v.z/s],f:s*.7,up:1.1,fin:s>9});M.bowled=(M.bowled||0)+1;F.sparks(p.x,p.y+1,p.z,.5);Sfx.cue('hit1',.4,.9);f.v.x*=.8;f.v.z*=.8}}else if(f.hitBy&&!f.air)f.hitBy=null;
 const L=K.solidsAt(p.x,p.z),g0=K.groundAt(p.x,p.z,p.y+.4,L),X=p.x+vx*dt,Z=p.z+vz*dt,g=K.groundAt(X,Z,p.y+.4,L);if(K.clear(X,Math.max(p.y,g)+.06,Z,L)&&(g>-20)&&(f.air||f.y==null||g>f.y-1.2)){p.x=X;p.z=Z;if(sp)f.turn=(f.turn||0)*Math.exp(-dt*1.5)}else{if(sp)f.turn=(f.turn||0)+dt*5*(f.side||1);if(Math.abs(f.turn||0)>2.6){f.side=-(f.side||1);f.turn=0}f.v.x*=.2;f.v.z*=.2}
 f.v.y-=20*dt;p.y+=f.v.y*dt;const gg=g>-20?g:g0;if(p.y<=gg){if(f.air&&f.v.y<-24){F.dust(p.x,gg,p.z,1.6);F.ring(p.x,gg+.2,p.z,5,{c:[2,.9,.5],life:.4});F.chips(p.x,gg+.2,p.z,1,[.2,.2,.2],gg);H.st.shake=Math.max(H.st.shake,clamp(.7-D/70,0,.6))}else if(f.air&&f.v.y<-4)F.dust(p.x,gg,p.z,.6);p.y=gg;f.v.y=0;f.air=false}const fr=Math.exp(-dt*(p.y>gg+.05?.4:7));f.v.x*=fr;f.v.z*=fr;if(p.y<-3)f.hit(99,'fall');
 // pose
 const k=1-Math.exp(-dt*16),s=(o,a,v)=>o.rotation[a]+=(v-o.rotation[a])*k;let P=[.7,1.7,.5,1.7,0,0,0,0,0,0];/* al alf ar arf ll lls lr lrs twist lean */
 f.ph+=dt*Math.abs(sp)*2.1;const w=Math.sin(f.ph),c=Math.cos(f.ph),a=clamp(Math.abs(sp)/5,0,1)*.8;
 if(mode==='walk')P=[.55-w*a*.7,1.4,.55+w*a*.7,1.4,w*a,-Math.max(0,c)*a*1.4-.1,-w*a,-Math.max(0,-c)*a*1.4-.1,0,.06+a*.12];
 if(mode==='menace'){const q=Math.sin(f.ph+=dt*3);P=f.fists?[.9+q*.25,1.1-q*.4,.5,1.5,.1,-.1,-.1,-.1,q*.12,.12]:[.3,1.2,1.5+q*.05,.12,.25,-.2,-.25,-.1,.35,.08]}if(mode==='wind')P=[1.1,1.2,-1.1,1.6,.4,-.4,-.3,-.2,-.7,-.12];if(f.hitT>0&&mode==='walk')P=[.4,1.9,1.6,.05,.7,-.7,-.5,-.1,.8,.3];
 if(mode==='kneel')P=[.35,.5,.35,.5,1.5,-1.55,-.05,-1.6,0,.42];if(mode==='hurt')P=[-.4,.5,-.5,.6,.4,-.5,-.2,-.6,.5*(f.side||1),f.air?-.9:-.42];if(mode==='down')P=[-.3,.2,-.6,.3,.15,-.3,-.1,-.5,.2,-1.5*clamp(f.down*3.2,0,1)];
 s(J.al,'x',P[0]);s(J.al.fore,'x',P[1]);s(J.ar,'x',P[2]);s(J.ar.fore,'x',P[3]);s(J.ll,'x',P[4]);s(J.ll.shin,'x',P[5]);s(J.lr,'x',P[6]);s(J.lr.shin,'x',P[7]);s(J.body,'y',P[8]);f.ln=(f.ln||0)+(P[9]-(f.ln||0))*k;f.m.rotation.set(-f.ln,-f.yaw,0,'YXZ');f.m.position.copy(p);if(mode==='down')f.m.position.y+=.14*clamp(f.down*3,0,1);
 f.low=(f.low||0)+((mode==='kneel'?.44:0)-(f.low||0))*k;f.m.position.y-=f.low;if(mode==='wind'&&!f.human&&Math.random()<.8)F.puff(p.x+Math.sin(f.yaw)*.14,p.y+1.75*f.m.scale.y,p.z-Math.cos(f.yaw)*.14,{n:1,v:0,life:.05,size:.5,c:[8,1.4,.7],a:1,add:1});if(f.dead&&!f.human&&Math.random()<dt*14)F.sparks(p.x,p.y+.4,p.z,.25)}
// ---- how foes behave ----
/** event foes stay with the place they attack while the hero is not there */
const far=f=>f.site&&Math.hypot(pl.x-f.site.x,pl.z-f.site.z)>f.site.r;
/** people who were knocked out stay down until nobody is looking */
const lying=[];export function stepLying(dt){for(let i=lying.length-1;i>=0;i--){const q=lying[i],p=q.m.position,x=p.x-pl.x,z=p.z-pl.z,d=Math.hypot(x,z);q.t+=dt;if(d>90||q.t>9&&d>6&&x*Math.sin(pl.yaw)-z*Math.cos(pl.yaw)<-2||q.t>60){away(q.m);lying.splice(i,1)}}}
function stepFoe(f,dt){f.t-=dt;f.ph+=dt;f.flash=Math.max(0,f.flash-dt*3);const p=f.p,dx=pl.x-p.x,dy=pl.y+1-p.y,dz=pl.z-p.z,D=Math.hypot(dx,dy,dz);if(f.brain){f.brain(dt,dx,dy,dz,D);if(f.dead)return}else if(f.kind==='soldier'){march(f,dt,dx,dz,D);if(f.dead)return}else
 if(f.kind==='drone'){const a=f.ph*.5,rr=f.orbit??5;v1.set(f.home.x+Math.cos(a)*rr,f.home.y+Math.sin(f.ph*1.3)*.8,f.home.z+Math.sin(a)*rr);if(f.hunt&&D>38&&!far(f)){f.home.x+=dx/D*dt*7;f.home.z+=dz/D*dt*7}
   v2.copy(p);p.lerp(v1,1-Math.exp(-dt*1.6));f.v.copy(p).sub(v2).divideScalar(Math.max(dt,.001));const y=Math.atan2(dx,-dz);f.yaw+=Math.atan2(Math.sin(y-f.yaw),Math.cos(y-f.yaw))*Math.min(1,dt*4);f.m.rotation.set(0,-f.yaw,f.v.x*.02);
   if(f.t<=0&&D<(f.range??62)){f.t=(f.rate??2.6)*R(.8,1.3);const r=K.ray(p.x,p.y,p.z,[dx/D,dy/D,dz/D],D-1);if(!r)shootAt(f,f)}}
 else if(f.kind==='wisp'){const s=f.speed??11,o=far(f)?v2.set(f.site.x-p.x,f.site.y+5-p.y,f.site.z-p.z).multiplyScalar(.06):v2.set(dx/D,dy/D,dz/D);f.v.lerp(v1.set(o.x*s+Math.cos(f.ph*4)*4,o.y*s+Math.sin(f.ph*5)*3,o.z*s+Math.sin(f.ph*4)*4),1-Math.exp(-dt*2));p.addScaledVector(f.v,dt);const g=ground(p.x,p.z)+.8;if(p.y<g)p.y=g;if(Math.random()<dt*30)F.puff(p.x,p.y,p.z,{n:1,v:.4,life:.6,size:.35,c:[1.3,.5,3],a:.7,add:1});if(D<1.6){if(H.st.shield)f.hit(9,'shield');else{hurt(14,p.x,p.z);f.hit(9,'burst')}}}
 else if(f.kind==='rift'){const u=f.m.userData.m.material.uniforms;u.uT.value=clock;u.uH.value=f.flash;f.yaw=Math.atan2(dx,dz);f.m.rotation.y=f.yaw;f.m.scale.setScalar(clamp(f.ph/1.2,.01,1)*(1+Math.sin(clock*3)*.03-(1-f.hp/f.max)*.25));if(f.t<=0&&D<150&&foes.filter(q=>q.kind==='wisp').length<(f.most??4)){f.t=f.rate??3.4;foe('wisp',p.x,p.y,p.z,{R:.8,hp:1,speed:R(9,13),site:f.site}).v.set(R(-9,9),R(2,9),R(-9,9))}
   if(f.pulse&&(f.pt=(f.pt??4)-dt)<=0){f.pt=7;const g=ground(p.x,p.z);F.ring(p.x,g+.3,p.z,26,{c:[1.4,.7,3],life:1});B.blast(p.x,g,p.z,20,9,{up:1.1});scare(p.x,p.z,40,8);H.st.shake=Math.max(H.st.shake,.5)}
   if(Math.random()<dt*20){const a=R(0,6.28),r=f.R*1.6;F.puff(p.x+Math.cos(a)*r*Math.cos(f.yaw),p.y+Math.sin(a)*r,p.z-Math.cos(a)*r*Math.sin(f.yaw),{n:1,v:.2,dir:[-Math.cos(a)*r*Math.cos(f.yaw),-Math.sin(a)*r,Math.cos(a)*r*Math.sin(f.yaw)],life:.8,size:.22,c:[1.6,.8,3.6],a:.8,add:1,drag:0})}}
 else if(f.kind==='bomb'||f.kind==='jammer'){f.m.userData.eye.visible=Math.sin(clock*(f.kind==='bomb'?14:7))>-.2}
 else if(f.kind==='colossus')giant(f,dt,dx,dy,dz,D);
 if(f.kind!=='soldier'&&!f.brain)f.m.position.copy(p);
 // anything thrown hard enough hurts
 for(const b of B.bodies){if(b.held||b.sleep||b.gone||f.seen.has(b))continue;const s=b.v.length();if(s<9||f.dist(b.p.x,b.p.y,b.p.z)>Math.max(b.h.x,b.h.y,b.h.z)*.8)continue;if(f.kind==='bomb'||b.by===f)continue;f.seen.add(b);f.hit(clamp(b.mass/220,1.2,8),b.mass>250?'heavy':'body');F.boom(b.p.x,b.p.y,b.p.z,.9);if(f.kind==='rift'){b.gone=true}else{b.v.multiplyScalar(-.25);b.v.y+=5;if(b.kind.startsWith('car'))b.smoke=10}H.st.shake=Math.max(H.st.shake,.45);hooks.rumble(.8,.6,240)}}
function giant(f,dt,dx,dy,dz,D){const J=f.m.userData.J,p=f.p,A=(o,x,z=0,k=8)=>{o.rotation.x=lerp(o.rotation.x,x,1-Math.exp(-dt*k));o.rotation.z=lerp(o.rotation.z,z,1-Math.exp(-dt*k))};
 if(f.dead){f.down=(f.down||0)+dt;const k=clamp(f.down/2.4,0,1);J.hip.position.y=lerp(7.4,2.2,k*k);A(J.body,1.1*k,.2*k,3);A(J.ll,1.3*k,0,4);A(J.lr,.9*k,0,4);A(J.sl,-2*k,0,4);A(J.sr,-1.7*k,0,4);A(J.al,.5,-.5,3);A(J.ar,.2,.6,3);J.core.visible=J.eye.visible=Math.random()<.4&&k<1;p.y=ground(p.x,p.z);return}
 f.stag=Math.max(0,(f.stag||0)-dt);const go=f.stag>0?0:1;const v=3.4*go;f.w=(f.w||0)+dt*go*1.25;p.z+=f.dir*v*dt;p.y=ground(p.x,p.z);{const y=f.dir>0?Math.PI:0;f.m.rotation.y+=(y-f.m.rotation.y)*(1-Math.exp(-dt*2.2))}const s=Math.sin(f.w),c=Math.cos(f.w);
 A(J.ll,s*.5);A(J.lr,-s*.5);A(J.sl,-Math.max(0,-c)*.8-.1);A(J.sr,-Math.max(0,c)*.8-.1);A(J.al,-s*.35,-.12);A(J.ar,s*.35,.12);A(J.fl,.5);A(J.fr,.5);J.hip.position.y=7.35+Math.abs(c)*.25;A(J.body,f.stag>0?-.35:.06,f.stag>0?.12:0,6);J.core.scale.setScalar(.42+f.flash*.4+Math.sin(clock*4)*.04);
 const step=Math.floor(f.w/Math.PI);if(step!==f.last){f.last=step;const sx=p.x+(step%2?1.45:-1.45)*BIG;F.dust(sx,p.y,p.z+f.dir*1.5,3);B.blast(sx,p.y+.4,p.z+f.dir*2,8,13,{up:.7});scare(p.x,p.z,55,6);const k=clamp(1-D/90,0,1);H.st.shake=Math.max(H.st.shake,k*.6);hooks.rumble(k,k*.4,200)}
 // the eye picks a spot, burns, then fires
 f.aimT=(f.aimT??3)-dt;const ey=p.y+14.2*BIG;const hx=p.x,hz=p.z+f.dir*1.6*BIG;if(f.aimT<1.1&&f.aimT>0){if(!f.spot||f.aimT>.55)f.spot=[pl.x+pl.vx*.25,pl.fly?pl.y+1:Math.max(ground(pl.x,pl.z),pl.y),pl.z+pl.vz*.25];J.eye.scale.setScalar(.3+(1.1-f.aimT)*.55);if(D<140)F.streak([hx,ey,hz],f.spot,{w:.05,c:[4,.5,.3],life:.05,a:.8})}
 if(f.aimT<=0){f.aimT=R(3.2,4.6);J.eye.scale.setScalar(.3);if(f.spot&&D<150&&go){const q=f.spot;for(let i=0;i<3;i++)F.streak([hx,ey,hz],q,{w:.5-i*.12,c:[8,1.6,.7],life:.35});F.boom(q[0],q[1]+.3,q[2],1);B.blast(q[0],q[1]+.5,q[2],5.5,13,{up:.8});scare(q[0],q[2],26,5);if(Math.hypot(pl.x-q[0],pl.y+1-q[1],pl.z-q[2])<5.2)hurt(30,q[0],q[2]);H.st.shake=Math.max(H.st.shake,.4)}f.spot=null}}
// ---- words, waits and endings ----
const say=(g,m=null)=>{M.goal=g;M.mark=m};
function* wait(s){while((s-=dt_)>0)yield}
let dt_=0;const alive=l=>l.filter(f=>!f.dead).length;
function* clear(list,text){const n=list.length;while(alive(list)){const a=list.filter(f=>!f.dead);M.goal=text;M.pips=[n-a.length,n];M.mark=a.reduce((x,f)=>f.p.distanceTo(v1.set(pl.x,pl.y,pl.z))<x.p.distanceTo(v2.set(pl.x,pl.y,pl.z))?f:x).p;yield}M.pips=null}
class Lost extends Error{}
const lose=t=>{throw new Lost(t)};
// ---- the missions ----
function* power(){const x=P.ax(3),z=P.S[13].z;hooks.drop(x,z+18,null,Math.PI);yield* wait(.6);M.big='Iron Tide';
 const T0=[0,1,2,3].map(i=>trooper(x-4.5+i*3,z+40+(i%2)*4));yield* clear(T0,'Fight the troopers hand to hand');yield* wait(.6);
 const L=[0,1,2,3].map(i=>foe('drone',x+R(-7,7),ground(x,z+70)+R(9,16),z+62+i*9,{hp:3,R:1.5,rate:4.4,dmg:7,orbit:4,hunt:true}));yield* clear(L,'Burn the drones with your eyes, or throw things');
 M.big='Something bigger is coming';H.st.shake=1;hooks.rumble(1,1,700);yield* wait(1.6);
 const g=foe('colossus',x,0,z+300,{hp:7,R:4,dir:-1});g.p.y=ground(x,z+300);g.dist=(X,Y,Z)=>Math.hypot(X-g.p.x,Y-clamp(Y,g.p.y+2,g.p.y+14.5*BIG),Z-g.p.z)-3.6;g.eye=11*BIG;g.armour=(d,k)=>k==='heavy'?1:k==='punch'?.12:k==='beam'?.07:k==='body'?.3:.05;g.onhit=(d)=>{if(d>=.9){g.stag=1.4;F.boom(g.p.x,g.p.y+R(11,19),g.p.z-2.5,1.6);F.chips(g.p.x,g.p.y+10,g.p.z,3,[.2,.2,.22],g.p.y)}};
 M.boss={f:g,name:'Colossus'};const extra=[-1,1].map(s=>foe('drone',x+s*9,g.p.y+27,z+285,{hp:3,R:1.5,rate:4,orbit:3}));for(const e of extra)e.follow=g;
 while(!g.dead){for(const e of extra)if(!e.dead)e.home.z=g.p.z-10;say('Stop the Colossus before it reaches '+P.streetName(13)+'. Throw cars',g.p);M.left=Math.max(0,(g.p.z-z)/3.4);M.leftName='reaches '+P.streetName(13)+' in';if(g.p.z<z+4)lose('The Colossus got through.');yield}
 M.left=null;M.boss=null;M.slow=.25;M.mark=null;M.goal='';for(let i=0;i<7;i++){F.boom(g.p.x+R(-4,4),g.p.y+R(4,18),g.p.z+R(-3,3),2.2);H.st.shake=1;yield* wait(i<3?.09:.22);if(i===3)M.slow=1}hooks.rumble(1,1,700);F.inferno(g.p.x,g.p.y+3,g.p.z,.7);H.explode(g.p.x,g.p.y+2,g.p.z,18,18,1.6);for(const e of extra)if(!e.dead)e.hit(99,'blast');yield* wait(2.6)}
function* speed(){const at=(i,j)=>{const x=P.ax(i),z=P.S[j].z;return[x,z]};
 const path=[[3,14],[3,20],[1,20],[1,12],[0,8],[1,2],[4,2],[6,4],[6,11],[5,16],[2,17],[2,12]].map(([i,j])=>at(i,j));const [sx,sz]=at(3,12);hooks.drop(sx,sz+2,null,Math.PI);
 const L=path.map(([x,z])=>foe('bomb',x,ground(x,z),z,{hp:1e9,R:.1}));for(const f of L)f.quiet=true;M.big='Twelve bombs. Go';M.left=120;M.leftName='';let n=0;
 for(const f of L){while(true){M.left-=dt_;if(M.left<=0){for(const q of L.slice(n))H.explode(q.p.x,q.p.y+1,q.p.z,9,16,1.4);lose('The bombs went off. You shut down '+n+' of 12.')}say('Run through the next bomb',f.p);M.pips=[n,12];
   /* fast heroes cover many metres in a frame, so test the whole step */const ax=pl.x-pl.vx*dt_*1.5,az=pl.z-pl.vz*dt_*1.5,ex=pl.x-ax,ez=pl.z-az,l=ex*ex+ez*ez,t=l?clamp(((f.p.x-ax)*ex+(f.p.z-az)*ez)/l,0,1):1;if(Math.hypot(ax+ex*t-f.p.x,az+ez*t-f.p.z)<6.5&&Math.abs(pl.y-f.p.y)<7)break;yield}
  n++;M.left+=2;F.ring(f.p.x,f.p.y+.5,f.p.z,8,{c:[.5,1.8,2],life:.5});F.puff(f.p.x,f.p.y+1,f.p.z,{n:30,v:8,life:.5,size:.35,c:[.6,2.6,3],a:.9,add:1,drag:3});hooks.rumble(.4,.7,120);if(n<12)f.dead=true,drop(f)}
 // the last one cannot be stopped, only taken away
 const f=L[11],m=f.m;f.dead=true;foes.splice(foes.indexOf(f),1);M.pips=null;M.big='The last one won’t stop';M.left=24;M.slow=.3;yield* wait(.4);M.slow=1;const west=()=>P.westX(clamp(pl.z,P.LZ0+40,P.LZ1-40))-230;
 while(true){M.left-=dt_;m.position.set(pl.x-Math.sin(pl.face)*.45,pl.y+.7,pl.z+Math.cos(pl.face)*.45);m.userData.eye.visible=Math.sin(clock*26)>0;const wx=west();say('Carry it out to sea, west across the water',v1.set(wx,1,pl.z).clone());if(pl.x<wx)break;if(M.left<=0){group.remove(m);H.explode(pl.x,pl.y,pl.z,16,18,2.4);M.hp=0;lose('Not far enough out.')}yield}
 M.mark=null;M.left=null;M.goal='Now run';const bx=pl.x-6,bz=pl.z;m.position.set(bx,.2,bz);yield* wait(1.3);group.remove(m);/* look back at it from the water, with the city behind */M.cine={p:[bx-74,9,bz+26],l:[bx+12,17,bz]};M.slow=.35;F.inferno(bx,0,bz,1.25);for(let i=0;i<7;i++){if(i<4){W.splash(bx+R(-9,9),bz+R(-9,9),24,6);F.spray(bx+R(-12,12),1,bz+R(-12,12),4,[0,18+i*6,0])}H.st.shake=1;yield* wait(.07)}F.ring(bx,1.5,bz,95,{c:[2,1.5,1],life:1.6});hooks.rumble(1,1,900);yield* wait(.5);M.slow=1;yield* wait(1.7);M.cine=null}
function roofs(){const ok=b=>!b.special&&!b.poly&&b.enter&&b.tiers.length===1&&b.x1-b.x0>16&&b.z1-b.z0>16&&b.top-b.y>24&&b.top-b.y<75,L=P.buildings.filter(ok),mid=b=>[(b.x0+b.x1)/2,(b.z0+b.z1)/2],gap=(a,b)=>Math.hypot(Math.max(0,a.x0-b.x1,b.x0-a.x1),Math.max(0,a.z0-b.z1,b.z0-a.z1));let best=null;
 for(const a of L){if(Math.abs(mid(a)[0])>300||Math.abs(mid(a)[1]-200)>420)continue;const c=[a];while(c.length<4){const l=c[c.length-1],n=L.filter(b=>!c.includes(b)&&gap(l,b)>8&&gap(l,b)<34&&b.top<l.top+4&&b.top>l.top-26).sort((p,q)=>gap(l,p)-gap(l,q))[0];if(!n)break;c.push(n)}if(c.length===4){best=c;break}}return best}
function spots(b,n){const o=[],t=b.tiers[b.tiers.length-1];for(let k=0;k<200&&o.length<n;k++){const x=R(t.x0+2.5,t.x1-2.5),z=R(t.z0+2.5,t.z1-2.5),S=K.solidsAt(x,z),y=K.groundAt(x,z,b.top+1.5,S);if(Math.abs(y-b.top)>1.2||!K.clear(x,y+.02,z,S,.3)||o.some(q=>Math.hypot(q[0]-x,q[2]-z)<4))continue;o.push([x,y,z])}while(o.length<n)o.push([(t.x0+t.x1)/2,b.top,(t.z0+t.z1)/2]);return o}
function* vigil(){const C4=roofs(),b0=C4[0];hooks.toDoor(b0);yield* wait(.3);M.big='Rooftop War';
 for(let i=0;i<3;i++){const b=C4[i],c=new V((b.x0+b.x1)/2,b.top+2,(b.z0+b.z1)/2),L=spots(b,4).map((q,n)=>n<2?foe('drone',q[0],q[1]+2.4,q[2],{hp:3,R:1.1,rate:2.4,orbit:1.6,dmg:8,range:48}):trooper(q[0],q[2],{y:q[1],hp:4,rate:4.5}));while(pl.y<b.top-1.5&&alive(L)===4){say(i?'Leap to the next roof':'Climb to the roof. Walk into the wall and keep going',c);yield}yield* clear(L,'Clear the roof')}
 const b=C4[3],c=new V((b.x0+b.x1)/2,b.top+2,(b.z0+b.z1)/2),S=spots(b,4),j=foe('jammer',S[0][0],S[0][1],S[0][2],{hp:2,R:1.5});j.dist=(X,Y,Z)=>Math.hypot(X-j.p.x,Y-clamp(Y,j.p.y,j.p.y+5.5),Z-j.p.z)-1.3;j.armour=(d,k)=>k==='blast'?d:0;const L=S.slice(1).map(q=>foe('drone',q[0],q[1]+2.4,q[2],{hp:3,R:1.1,rate:2.1,orbit:1.8,dmg:8,range:48}));
 while(pl.y<b.top-1.5&&alive(L)===3&&!j.dead){say('Last roof. The jammer is up there',c);yield}
 while(!j.dead){say(alive(L)?'Drones first, then a charge on the jammer':'Put an explosive charge on the jammer',alive(L)?L.find(f=>!f.dead).p:j.p);yield}
 for(const f of L)if(!f.dead)f.hit(99,'blast');M.big='Jump!';M.left=6.5;M.leftName='roof goes in';let n=0;const far=()=>Math.hypot(pl.x-c.x,pl.z-c.z)>34;
 while(M.left>0){M.left-=dt_;say(far()?'Clear. Keep gliding':'Get off the roof and glide',null);if((n+=dt_)>.55){n=0;const q=[R(b.x0+2,b.x1-2),b.top+.5,R(b.z0+2,b.z1-2)];F.boom(...q,1.3);H.st.shake=Math.max(H.st.shake,.35)}yield}
 M.left=null;if(far())M.cine={p:[lerp(c.x,pl.x,1.05),Math.max(pl.y,c.y)+7,lerp(c.z,pl.z,1.05)],l:[c.x,c.y+2,c.z]};M.slow=.3;F.inferno(c.x,c.y,c.z,.7);for(let i=0;i<9;i++){H.explode(R(b.x0,b.x1),b.top+R(0,4),R(b.z0,b.z1),6,12,2);if(i<4)yield* wait(.05)}if(!far()){M.hp=0;lose('You were still on the roof.')}M.goal='';yield* wait(.5);M.slow=1;yield* wait(1.6);M.cine=null}
function* magic(){const x=P.ax(3),z=P.S[13].z;hooks.drop(x,z+30,null,0);yield* wait(.5);M.big='The Rift';const sp=[[P.ax(3),P.S[12].z],[P.ax(2),P.S[14].z],[P.ax(4),P.S[15].z]];
 for(let i=0;i<3;i++){const [X,Z]=sp[i],f=foe('rift',X,ground(X,Z)+6,Z,{hp:7+i*2,R:3.2,rate:3.6-i*.4,most:3+i});f.t=1.5;while(!f.dead){say('Close the rift: throw heavy things into it, or use bolts',f.p);M.pips=[i,3];M.boss={f,name:'Rift '+(i+1)};yield}}
 M.boss=null;M.pips=null;for(const f of[...foes])if(f.kind==='wisp')f.hit(9);M.mark=null;M.goal='';M.big='It was only testing the door';H.st.shake=1;hooks.rumble(1,1,800);yield* wait(2);
 const f=foe('rift',x,ground(x,z)+17,z,{hp:42,R:10,rate:1.9,most:7,pulse:true});f.t=2.5;M.boss={f,name:'The Great Rift'};while(!f.dead){say('Hurl cars into the Great Rift',f.p);yield}
 M.boss=null;M.mark=null;M.goal='';M.slow=.25;for(const q of[...foes])if(q.kind==='wisp')q.hit(9);for(let i=0;i<5;i++){F.ring(x,f.p.y,z,20+i*9,{rx:Math.PI/2,ry:i,c:[1.8,.9,3.6],life:1});F.puff(x,f.p.y,z,{n:40,v:24,life:1.2,size:1.2,c:[2,.9,4.6],a:.9,add:1,drag:1.6});yield* wait(.1)}M.slow=1;yield* wait(2)}
function* fight(){const x=P.ax(3),z=P.S[13].z;hooks.drop(x,z+18,null,Math.PI);yield* wait(.5);const N=[3,4,6];for(let w=0;w<3;w++){M.big=w<2?'Wave '+(w+1):'Last wave';const L=Array.from({length:N[w]},(_,i)=>{const s=w&&i%2?-1:1;return trooper(pl.x+R(-7,7),clamp(pl.z+s*R(15,22),P.LZ0+30,P.LZ1-30),{hp:4+w})});yield* clear(L,'Put them all down');yield* wait(1.1);M.hp=Math.min(100,M.hp+30)}yield* wait(.8)}
/** Elastic Man: one joke per power */
function* stretch(){const x=P.ax(3),z=P.S[13].z;hooks.drop(x,z+16,null,0);yield* wait(.5);M.big='Stretch Goals';
 let L=[[-6,-4,11],[5,-12,15],[-3,-22,13],[6,-30,18],[0,-38,15]].map(([a,b,h])=>foe('drone',x+a,ground(x+a,z+b)+h,z+b,{hp:3,R:1.1,rate:3.2,orbit:1.6,dmg:6,range:60}));yield* clear(L,'Punch the drones out of the sky. Yes, from down here');
 M.big='They sent the shiny ones';yield* wait(1.2);M.hp=Math.min(100,M.hp+30);L=[[-7,-14],[7,-14],[0,-20]].map(([a,b],i)=>foe('drone',pl.x+a,ground(pl.x,pl.z)+4+i,pl.z+b,{hp:6,R:1.3,rate:1.7,orbit:1.8,dmg:7,range:60,armour:(d,k)=>k==='bolt'?d:0}));yield* clear(L,'Fists bounce off these. Shield up, and return to sender');
 if(H.st.shield)H.st.shield=false;M.big='Now a whole crowd';yield* wait(1.2);M.hp=100;L=Array.from({length:7},(_,i)=>trooper(clamp(pl.x+R(-7,7),x-8,x+8),clamp(pl.z+(i%2?-1:1)*R(14,22),P.LZ0+30,P.LZ1-30),{hp:5}));while(alive(L)){const n=alive(L);say(H.tall()?'Mind your step. Actually, don\'t':'Grow tall and wade in',null);M.pips=[7-n,7];yield}M.pips=null;
 yield* wait(.8);const b=P.buildings.filter(b=>!b.special&&!b.poly&&b.tiers.length===1&&b.x1-b.x0>14&&b.z1-b.z0>14&&b.top-b.y>26&&b.top-b.y<60).sort((p,q)=>Math.hypot((p.x0+p.x1)/2-pl.x,(p.z0+p.z1)/2-pl.z)-Math.hypot((q.x0+q.x1)/2-pl.x,(q.z0+q.z1)/2-pl.z))[0],q=spots(b,1)[0],j=foe('jammer',q[0],q[1],q[2],{hp:20,R:1.5});j.dist=(X,Y,Z)=>Math.hypot(X-j.p.x,Y-clamp(Y,j.p.y,j.p.y+5.5),Z-j.p.z)-1.3;
 M.big='Who is flying these?';M.boss={f:j,name:'Drone antenna'};while(!j.dead){say(pl.y>b.top-2?'Hold for one enormous fist, and let go':'Grab a wall and slingshot yourself onto that roof',j.p);yield}
 M.boss=null;M.mark=null;M.goal='';M.slow=.3;for(let i=0;i<6;i++){H.explode(j.p.x+R(-3,3),j.p.y+R(0,5),j.p.z+R(-3,3),6,8,1.6);yield* wait(.06)}M.slow=1;M.big='Told you it was within reach';yield* wait(2)}
/* for events.js */
export{bolts,drop,away,boltG,glow,shootAt,trooper,wait,clear,alive,say,lose,hurt,R,BIG,dt_ as tick};
/** story missions add themselves here, see bridge.js */
export const PLAY={fight,stretch,power,speed,vigil,magic};
// ---- starting, ending, one frame ----
export function init(h){hooks=h}
export const hook=()=>hooks;
export function stop(){const old=run;run=null;/* lets an event take back what it handed out */try{old?.return()}catch{}const ev=M.ev;M.ev=null;for(const f of[...foes])away(f.m);foes.length=0;for(const b of bolts)group.remove(b.m);bolts.length=0;for(const o of[...group.children])if(o!==pillar&&!lying.some(q=>q.m===o))group.remove(o);pillar.visible=false;Object.assign(M,{on:null,goal:'',left:null,leftName:'',mark:null,pips:null,boss:null,cine:null,slow:1,big:null,hp:100,hurt:0,knock:null,deck:null,talk:null,roll:0});calm=0;ev?.close()}
export function start(k,kind=null){stop();Sfx.cue('ui',.22,.8);M.on=k;M.kind=kind;M.title=LIST[kind||k].title;run=PLAY[kind||k]();clock=0;M.time=0}
/** a city event runs by the same rules as a mission, but ends without a menu. ev: {play, close, end(won,text), knocked()} */
export function open(ev){stop();Sfx.cue('ui',.17,1.15);Sfx.cue('siren',.12,1,12);M.ev=ev;run=ev.play();clock=0;M.time=0}
export function step(w,dt){if(!M.on&&!M.ev||M.ev&&pl.up)return;dt_=w;clock+=w;M.time+=w;pillarM.uniforms.uT.value=clock;M.hurt=Math.max(0,M.hurt-dt);calm-=dt;if(calm<0)M.hp=Math.min(100,M.hp+dt*14);
 try{for(const f of[...foes])if(!f.dead||f.kind==='colossus'||f.kind==='soldier'||f.brain)stepFoe(f,w);stepBolts(w);if(M.hp<=0){if(M.ev){M.hp=100;M.ev.knocked()}else if(M.knock)M.knock();else lose('You were knocked out.')}if(M.on&&M.on!==H.hero){stop();return}const r=run.next();if(r.done){Sfx.cue('magic',.32);Sfx.cue('ui',.23);const t=M.time,k=M.on,q=M.kind,ev=M.ev;stop();ev?ev.end(true):hooks.won(k,t,q);return}}
 catch(e){if(!(e instanceof Lost))throw e;Sfx.cue('boom',.24,.75);const k=M.on,q=M.kind,ev=M.ev;stop();ev?ev.end(false,e.message):hooks.lost(k,e.message,q);return}
 const m=M.mark;pillarM.uniforms.uC.value.setRGB(...(M.ev?[1.9,.32,.2]:[1.6,.75,.25]));pillar.visible=!!m&&!foes.some(f=>f.p===m&&f.kind!=='bomb')&&!(M.ev&&Math.hypot(m.x-pl.x,m.z-pl.z)<32);if(pillar.visible){const far=Math.hypot(m.x-pl.x,m.z-pl.z),r=clamp(far*.012,.7,7);pillar.position.set(m.x,Math.min(m.y,m.y),m.z);pillar.scale.set(r,150,r)}}
