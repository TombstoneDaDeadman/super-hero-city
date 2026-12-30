// Afterburn's powers. All of them come from speed. He runs through whatever stands in his way without touching it (phase), pulls enemies along
// in his slipstream, and has four attacks: Flashpoint, Ring of Fire, Afterimage and Sonic Boom. How he looks is in burnhero.js.
import * as T from 'three';
import * as Sfx from './sound.js';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as W from './water.js';
import * as Sp from './space.js';
import {scare} from './people.js';
import {act as arms,cloth,pose} from './figure.js';
import {proud} from './odin.js';
import {Twin,shift} from './sigillook.js';
import {foes,hero,st,aimAt,blast} from './heroes.js';
const {pl}=K,V3=T.Vector3,TAU=Math.PI*2,rn=(a,b)=>a+Math.random()*(b-a),FIRE=[5,1.7,.28],EMBER=[4.2,1.3,.2],ORA=[2.6,.72,.06],WHI=[1.5,1.4,1.25];
const mid=f=>[f.p.x,f.kind==='colossus'?clamp(pl.y+1,f.p.y+3,f.p.y+20):f.p.y+(f.eye||0),f.p.z],live=f=>!f.dead&&!f.quiet&&f.kind!=='bomb',firm=f=>proud(f)||f.H>7||f.rise>0;
let hooks={rumble:()=>{},toast:()=>{}},clock=0;export function init(h){hooks={...hooks,...h}}
export const extra=new T.Group();
/** his powers. verb: the job in the control layout, cool: seconds until it can be used again */
export const POWERS=[
 {id:'flash',name:'Flashpoint',line:'Flashpoint, strikes up to eight enemies in a second, then his path burns',verb:'s1',cool:7},
 {id:'ring',name:'Ring of Fire',line:'Ring of Fire, traps a group and closes in',verb:'s2',cool:11},
 {id:'image',name:'Afterimage',line:'Afterimage, burning copies that blow up',verb:'s3',cool:12},
 {id:'boom',name:'Sonic Boom',line:'Sonic Boom, a run-up down the avenue and one giant hit',verb:'s4',cool:13},
 {id:'phase',name:'Phase',line:'Phase, walls and bullets go through him. Again to stop',verb:'self',cool:9}];
export const S={wait:{flash:0,ring:0,image:0,boom:0,phase:0},/* seconds of phase that are left */phase:0,flash:null,ring:null,boom:null,copies:null,paths:[],drag:null,warm:0};
// ---- flames: walls of fire that follow a line ----
const NOISE='float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
const COLS=140,LAYERS=3;
class Flame{constructor(){const g=new T.BufferGeometry(),n=(COLS+1)*2*LAYERS,ix=[];this.a=new T.BufferAttribute(new Float32Array(n*3),3);this.b=new T.BufferAttribute(new Float32Array(n*4),4);for(const q of[this.a,this.b])q.setUsage(T.DynamicDrawUsage);g.setAttribute('position',this.a);g.setAttribute('aF',this.b);
  for(let l=0;l<LAYERS;l++)for(let i=0;i<COLS;i++){const a=(l*(COLS+1)+i)*2;ix.push(a,a+2,a+1,a+1,a+2,a+3)}g.setIndex(ix);this.u={uT:{value:0},uA:{value:0},uH:{value:2}};
  this.m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:this.u,vertexShader:'attribute vec4 aF;varying vec4 vF;void main(){vF=aF;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   /* vF: metres along the line, 0 at the ground to 1 at the top, which layer, how strong here */
   fragmentShader:`varying vec4 vF;uniform float uT,uA,uH;${NOISE}void main(){float v=vF.y,k=vF.w*uA;vec2 p=vec2(vF.x*.9+vF.z*7.3,v*uH*.75-uT*(2.6+vF.z*.5));p.x+=(n(p*.8+3.)-.5)*1.2*v;float f=n(p)*.55+n(p*2.3+5.)*.3+n(p*5.1)*.15,tongue=.45+.75*n(vec2(vF.x*.55+vF.z*3.1,uT*1.3+vF.z));float d=f*1.35+.30-v*1.25/max(tongue*k,.02);float a=smoothstep(0.,.34,d)*smoothstep(0.,.16,v+.012);if(a<.004)discard;
    vec3 c=mix(vec3(.75,.05,.005),vec3(1.9,.36,.03),smoothstep(.0,.5,d));c=mix(c,vec3(3.0,1.15,.16),smoothstep(.55,1.25,d));gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor=vec4(gl_FragColor.rgb*a*k*.62,a*k*.5);}`}));this.m.frustumCulled=false;this.m.visible=false;this.m.renderOrder=7;extra.add(this.m)}
 /** L: points [x, y of the ground, z, how strong 0 to 1] */
 line(L,H,wide=.3){const n=L.length-1;let s=0;const A=this.a,Q=this.b;for(let i=0;i<=COLS;i++){const t=i/COLS*n,j=Math.min(n-1,Math.floor(t)),f=t-j,a=L[j],b=L[j+1],x=lerp(a[0],b[0],f),y=lerp(a[1],b[1],f),z=lerp(a[2],b[2],f),k=lerp(a[3]??1,b[3]??1,f);let nx=b[2]-a[2],nz=a[0]-b[0];const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;
   for(let q=0;q<LAYERS;q++){const o=(q-1)*wide,e=(q*(COLS+1)+i)*2;A.setXYZ(e,x+nx*o,y-.05,z+nz*o);A.setXYZ(e+1,x+nx*o*.4,y+H*(1-.12*q),z+nz*o*.4);Q.setXYZW(e,s,0,q,k);Q.setXYZW(e+1,s,1,q,k)}
   if(i<COLS)s+=l*n/COLS}A.needsUpdate=Q.needsUpdate=true;this.u.uH.value=H;this.m.visible=true}
 hide(){this.m.visible=false}}
// ---- what is made once, unseen ----
let kit=null;const emberU={uT:{value:0},uA:{value:1}};
export function prepare(){if(kit)return kit;const E=new T.ShaderMaterial({side:T.FrontSide,uniforms:emberU,vertexShader:`#include <common>
 #include <skinning_pars_vertex>
 varying vec3 vN,vP,vW;void main(){
 #include <skinbase_vertex>
 #include <beginnormal_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.);vW=w.xyz;vec4 p=viewMatrix*w;vP=p.xyz;vN=normalMatrix*objectNormal;gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec3 vN,vP,vW;uniform float uT;${NOISE}void main(){float l=length(vN),f=1.-abs(dot(l>1e-5?vN/l:vec3(0.,0.,1.),normalize(vP)));vec2 q=vec2(vW.x+vW.z,vW.y);float a=n(q*vec2(9.,6.)-vec2(0.,uT*2.4))*.6+n(q*21.-vec2(0.,uT*4.))*.4;vec3 c=mix(vec3(.05,.012,.004),vec3(3.2,.62,.04),smoothstep(.38,.72,a));c+=vec3(4.6,1.7,.25)*pow(f,2.2)+vec3(3.,1.6,.4)*smoothstep(.74,.86,a);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 kit={ring:new Flame(),flames:[new Flame(),new Flame()],copies:[0,1,2].map(()=>new Twin('frozen',E)),blur:[0,1].map(()=>new Twin('live'))};for(const q of[...kit.copies,...kit.blur])extra.add(q.g);return kit}
const FIG=()=>[K.fig,cloth];
export function rehearse(who=FIG()){prepare();for(const q of[...kit.copies,...kit.blur]){q.take(who);q.hide()}kit.ring.line([[0,-90,0],[1,-90,0]],1)}
export function reset(){if(busy())home();letGo(true);S.ring=S.copies=null;S.paths.length=0;S.phase=0;pl.phase=pl.thin=false;pl.anchor=null;for(const k in S.wait)S.wait[k]=0;if(kit){kit.ring.hide();for(const q of[...kit.flames,...kit.copies,...kit.blur])q.hide()}}
const free=()=>!pl.ride&&!pl.up&&!pl.swim&&!pl.under&&!st.hoist&&!st.climb;
const busy=()=>S.flash||S.ring?.run||S.boom;
export function cast(id){const q=POWERS.find(s=>s.id===id);if(!q||hero!=='speed'||st.still||busy())return false;if(id==='phase'&&S.phase>0){S.phase=0;return true}
 if(pl.ride||pl.up||pl.swim){hooks.toast('Not here.');return false}if(id!=='phase'&&(!free()||pl.indoor)){hooks.toast('He needs open space for this.');return false}
 if(S.wait[id]>0){hooks.toast(q.name+' is ready again in '+Math.ceil(S.wait[id])+' s.');return false}prepare();if(DO[id]()===false)return false;S.wait[id]=q.cool;return true}
const DO={flash:castFlash,ring:castRing,image:castImage,boom:castBoom,phase:castPhase};
export function press(verb){const q=POWERS.find(s=>s.verb===verb);if(q)cast(q.id);return!!q||!!busy()}
/** how much of his phase is left */
export const left=()=>S.phase/LONG;
const ground=(x,z,y)=>{let g=K.groundAt(x,z,y+1.6,K.solidsAt(x,z));if(K.wet(x,z))g=Math.max(g,W.waterY(x,z)+.05);return isFinite(g)&&Math.abs(g-y)<4?g:y};
const put=(x,y,z,face)=>{pl.x=x;pl.y=y;pl.z=z;if(face!=null)pl.face=face};
/** two lines of light where he has been: the colours of his suit */
export const wake=(a,b,k=1)=>{for(const [y,c,w] of[[.35,ORA,.10],[.95,WHI,.07],[1.25,ORA,.16],[1.55,WHI,.05]])F.streak([a[0],a[1]+y,a[2]],[b[0],b[1]+y,b[2]],{w,c,a:.5*k,life:.3})};
let from=null;
/** while a power moves him about, the view stays with where he set out */
function leave(){from={x:pl.x,y:pl.y,z:pl.z,face:pl.face};pl.anchor={...from};S.lx=null;pl.vx=pl.vy=pl.vz=0;st.shield=false}
function home(){S.lx=null;S.flash=S.boom=null;if(S.ring)S.ring.run=false;st.evade=pl.thin=false;pl.gone=false;arms.m=null;if(from){pl.x=from.x;pl.y=from.y;pl.z=from.z;pl.face=from.face}from=null;pl.anchor=null;pl.vx=pl.vy=pl.vz=0;pl.speed=0}
// ---- phase: by himself whenever he runs, and at will ----
const LONG=6;const inside=()=>{const p=pl.phase,s=pl.step;pl.phase=false;pl.step=.5;const c=K.clear(pl.x,pl.y+.02,pl.z,K.solidsAt(pl.x,pl.z),.05);pl.phase=p;pl.step=s;return!c};export const within=inside;
function castPhase(){S.phase=LONG;Sfx.cue('air',.35,1.8);Sfx.cue('magic',.2,1.9);hooks.rumble(.2,.8,300);F.ring(pl.x,pl.y+1,pl.z,2,{rx:Math.PI/2,ry:-pl.yaw,c:[.9,.45,.12],life:.3})}
let dir=[0,-1],wasIn=false;
/** before he moves: is he solid at the moment? */
function solid(dt,I){if(S.phase>0){S.phase=Math.max(0,S.phase-dt);if(!S.phase){S.wait.phase=POWERS[4].cool;Sfx.cue('air',.25,1.2)}}
 const v=Math.hypot(pl.vx,pl.vz),ok=!Sp.S.mode&&!pl.under&&!pl.up&&!pl.ride&&!pl.swim&&!st.climb&&!st.hoist,in_=ok&&inside(),at=in_&&(pl.phase||/* a leap at full speed can end in a wall: out of it again */(S.shut=(S.shut||0)+dt)>.12);if(!in_||at)S.shut=0;if(v>4)dir=[pl.vx/v,pl.vz/v];
 /* running he passes through things by himself; off the ground he does not, so that he can jump at a wall and run up it */
 pl.thin=S.phase>0;/* a kerb or a dip in the road is not a jump */S.off=pl.ground?0:pl.vy>4.5?9:(S.off||0)+dt;const run=S.off<.45&&(v>(pl.phase?12:17)||/* from a standing start too */I.travel&&!pl.indoor&&(I.f||I.s));pl.phase=ok&&(run||at||pl.thin);
 if(at!==wasIn){wasIn=at;if(v>12){Sfx.cue('air',.2,at?.8:1.4);F.ring(pl.x,pl.y+1,pl.z,2.2,{rx:Math.PI/2,ry:-Math.atan2(dir[0],-dir[1]),c:[.7,.35,.1],life:.28,a:.35})}}
 /* nobody stops inside a wall: what is left of his speed carries him out on the other side */S.out=at&&!pl.thin&&v<20?dir:null}
/** after he has moved */
function outOf(dt){if(!S.out)return;const [x,z]=S.out;pl.x+=x*24*dt;pl.z+=z*24*dt;pl.vx=x*20;pl.vz=z*20;if(!inside()){pl.vx*=.3;pl.vz*=.3}}
// ---- slipstream: at top speed the wind behind him takes enemies along ----
const trail=[];
/** the place on his way that lies d metres behind him */
function behind(d){let a=[pl.x,pl.y,pl.z];for(const b of trail){const l=Math.hypot(a[0]-b[0],a[2]-b[2]);if(l>=d){const k=d/l;return[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)]}d-=l;a=b}return a}
function slip(dt,I){const v=pl.speed;if(v>20){const q=trail[0];if(!q||Math.hypot(q[0]-pl.x,q[2]-pl.z)>.6){if(q&&Math.hypot(q[0]-pl.x,q[2]-pl.z)>25)trail.length=0;trail.unshift([pl.x,pl.y,pl.z]);if(trail.length>40)trail.pop()}}else trail.length=0;
 const D=S.drag;if(v>85&&I.travel&&free()&&(!D||D.t<1.5)){const p=trail[Math.min(6,trail.length-1)]||[pl.x,pl.y,pl.z];for(const f of foes){if(!live(f)||firm(f)||f.held||(S.drag?.L.length||0)>=8||Math.abs(f.p.y-pl.y)>5)continue;/* the whole way since the last frame counts, he is that fast */const ax=pl.x-p[0],az=pl.z-p[2],l=ax*ax+az*az||1,t=clamp(((f.p.x-p[0])*ax+(f.p.z-p[2])*az)/l,0,1);if(Math.hypot(f.p.x-p[0]-ax*t,f.p.z-p[2]-az*t)>5.5||S.drag?.L.some(e=>e.f===f))continue;const d=S.drag||={t:0,L:[]};d.L.push({f,a:rn(0,TAU),r:rn(.3,.9),t:0});Sfx.at('hit1',f.p.x,f.p.y+1,f.p.z,.4,90,1.2);hooks.rumble(.4,.3,90)}}
 if(!S.drag)return;const d=S.drag;d.t+=dt;d.L=d.L.filter(e=>!e.f.dead);if(!d.L.length){S.drag=null;return}
 if((v<60||d.t>1.5||!free())&&!inside()){letGo();return}
 d.L.forEach((e,i)=>{e.t+=dt;e.a+=dt*9;const q=behind(1.7+.75*i),f=e.f,k=e.t>.22?1:1-Math.exp(-dt*(14+e.t*160));f.p.x=lerp(f.p.x,q[0]+Math.cos(e.a)*e.r,k);f.p.z=lerp(f.p.z,q[2]+Math.sin(e.a)*e.r,k);f.p.y=lerp(f.p.y,q[1]+(f.kind==='drone'?1.4:.5)+.35*Math.sin(e.a*1.3),k);f.v?.set(0,0,0);f.air=true;f.wind=0;f.stag=Math.max(f.stag||0,.4);f.t=Math.max(f.t||0,.8);if(f.home)f.home.copy(f.p);
  if(Math.random()<dt*24)F.streak([f.p.x-dir[0]*2.4,f.p.y+rn(.2,1.6),f.p.z-dir[1]*2.4],[f.p.x+dir[0]*1.5,f.p.y+rn(.2,1.6),f.p.z+dir[1]*1.5],{w:.05,c:[.75,.8,.85],a:.35,life:.2})})}
/** the pile: they land on top of each other just behind him */
function letGo(quiet){const d=S.drag;S.drag=null;if(!d)return;let n=0;const x=pl.x-dir[0]*2.5,z=pl.z-dir[1]*2.5,ok=K.clear(x,pl.y+.1,z,K.solidsAt(x,z)),X=ok?x:pl.x,Z=ok?z:pl.z,g=ground(X,Z,pl.y);for(const e of d.L){const f=e.f;if(f.dead)continue;const a=n*2.4,r=.35+.12*n;let fx=X+Math.cos(a)*r,fz=Z+Math.sin(a)*r;if(!K.clear(fx,g+.1,fz,K.solidsAt(fx,fz))){fx=X;fz=Z}f.p.set(fx,g+(f.kind==='drone'?1.4:.3+.25*n),fz);if(f.home)f.home.copy(f.p);f.air=true;n++;if(!quiet)f.hit(4,'punch',{dir:[dir[0],0,dir[1]],f:7,up:.5,fin:1});f.stag=Math.max(f.stag||0,1.6)}
 if(quiet||!n)return;F.dust(X,g,Z,2);F.puff(X,g+1,Z,{n:16,v:6,life:.5,size:.5,c:[.6,.58,.54],a:.35,drag:3});Sfx.at('boom',X,g,Z,.4,120,1.3);st.shake=Math.max(st.shake,.3);hooks.rumble(.8,.6,240)}
// ---- Flashpoint ----
const HOP=.095;
function castFlash(){const L=[];let x=pl.x,y=pl.y,z=pl.z;/* always the nearest one next */for(let i=0;i<8;i++){let b=null,bd=i?17:34;for(const f of foes){if(!live(f)||L.includes(f)||Math.abs(f.p.y-y)>7)continue;const d=Math.hypot(f.p.x-x,f.p.z-z);if(d<bd){bd=d;b=f}}if(!b)break;L.push(b);x=b.p.x;y=b.p.y;z=b.p.z}
 leave();const d=[Math.sin(pl.yaw),-Math.cos(pl.yaw)];/* nobody there: a dash along the street, and that burns too */S.flash={L,i:-1,t:0,n:L.length||1,path:[[pl.x,pl.y,pl.z]],a:null,b:null,d};Sfx.cue('air',.5,1.7);hooks.rumble(.5,.8,250);return true}
function nextHop(o){o.i++;if(o.i>=o.n)return false;const f=o.L[o.i],a=[pl.x,pl.y,pl.z];let b;if(f){const X=f.p.x-pl.x,Z=f.p.z-pl.z,l=Math.hypot(X,Z)||1,r=Math.min(f.R||.5,2)+.75;/* past him, so that the way leads through */const s=o.i%2?1:-1,cx=X/l,cz=Z/l;b=[f.p.x-cx*r*.25-cz*s*r,0,f.p.z-cz*r*.25+cx*s*r]}else b=[pl.x+o.d[0]*26,0,pl.z+o.d[1]*26];b[1]=ground(b[0],b[2],f?Math.max(f.p.y-1,pl.y-3):pl.y);if(f&&!K.clear(b[0],b[1]+.05,b[2],K.solidsAt(b[0],b[2]))){b[0]=f.p.x;b[2]=f.p.z}o.a=a;o.b=b;o.f=f;o.t=0;o.hit=false;return true}
function stepFlash(dt){const o=S.flash;if(!o.b&&!nextHop(o)){S.flash=null;return}o.t+=dt;st.evade=true;const k=clamp(o.t/(HOP*.55),0,1),p=[pl.x,pl.y,pl.z];put(lerp(o.a[0],o.b[0],k),lerp(o.a[1],o.b[1],k),lerp(o.a[2],o.b[2],k));wake(p,[pl.x,pl.y,pl.z],1.3);const f=o.f;
 pl.speed=60;st.name='run';if(f)pl.face=Math.atan2(f.p.x-pl.x,-(f.p.z-pl.z));else pl.face=Math.atan2(o.d[0],-o.d[1]);arms.m=k>=1&&f?{n:o.i%2?'armada':'martelo',u:.5,i:0,at:[.5]}:null;
 if(k>=1&&!o.hit){o.hit=true;o.path.push([...o.b]);if(f&&!f.dead){const X=f.p.x-pl.x,Z=f.p.z-pl.z,l=Math.hypot(X,Z)||1,m=mid(f);f.hit(3.4,'punch',{dir:[X/l,0,Z/l],f:5,up:.5});F.puff(...m,{n:8,v:6,life:.22,size:.1,c:WHI,a:.8,add:1,drag:4});F.puff(...m,{n:1,v:0,life:.09,size:.6,c:ORA,a:.7,add:1});Sfx.cue('hit'+o.i%3,.4,1.35);st.shake=Math.max(st.shake,.2);hooks.rumble(.6,.6,70)}}
 if(o.t>=HOP){if(!nextHop(o)){ignite(o.path);S.flash=null;st.evade=false;arms.m=null;from=null;pl.speed=0;pl.vx=pl.vz=0;const c=K.clear(pl.x,pl.y+.02,pl.z,K.solidsAt(pl.x,pl.z));if(!c)K.settle()}}}
/** his way catches fire */
function ignite(P){if(P.length<2)return;const L=[];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/1.6));for(let q=i>1?1:0;q<=n;q++){const x=lerp(a[0],b[0],q/n),z=lerp(a[2],b[2],q/n);L.push([x,ground(x,z,lerp(a[1],b[1],q/n)),z,1])}}L[0][3]=L[L.length-1][3]=0;if(S.paths.length>=2)S.paths.shift().fl.hide();const fl=kit.flames.find(f=>!S.paths.some(p=>p.fl===f));S.paths.push({L,t:-.28,fl,tick:0})}
function stepPaths(dt){for(const p of[...S.paths]){const was=p.t;p.t+=dt;if(p.t<0)continue;if(was<0){p.fl.line(p.L,2.1);const m=p.L[p.L.length>>1];Sfx.at('boom',...m,.4,130,1.5);scare(m[0],m[2],24,0,m[1]);for(let i=0;i<p.L.length;i+=2)F.puff(p.L[i][0],p.L[i][1]+.4,p.L[i][2],{n:3,v:2.4,dir:[0,4,0],life:.5,size:.8,grow:1,c:FIRE,a:.7,add:.9});st.shake=Math.max(st.shake,.25)}
  const k=clamp(p.t*5,0,1)*clamp((3.6-p.t)/.9,0,1);p.fl.u.uT.value=clock;p.fl.u.uA.value=k;if(Math.random()<dt*30*k){const q=p.L[Math.floor(Math.random()*p.L.length)];sparks(q,1.5)}
  if((p.tick-=dt)<=0){p.tick=.35;for(const f of[...foes])if(live(f)&&p.L.some(q=>Math.hypot(f.p.x-q[0],f.p.z-q[2])<1.1+Math.min(f.R||.5,1.5)&&Math.abs(f.p.y-q[1])<3.4)){f.hit(1.1,'beam');F.puff(...mid(f),{n:4,v:1.5,dir:[0,2,0],life:.5,size:.45,c:FIRE,a:.6,add:.9})}}
  if(p.t>3.6){p.fl.hide();S.paths.splice(S.paths.indexOf(p),1)}}}
const sparks=(q,h)=>{F.puff(q[0]+rn(-.4,.4),q[1]+rn(.2,h),q[2]+rn(-.4,.4),{n:1,v:.8,dir:[0,3,0],life:1.1,size:.07,c:EMBER,a:1,add:1});if(Math.random()<.4)F.puff(q[0],q[1]+h*1.3,q[2],{n:1,v:.5,dir:[0,2,0],life:1.6,size:1,grow:1.6,c:[.05,.045,.045],a:.22})};
// ---- Ring of Fire ----
const R0=8,LAPS=1.25,SHUT=1.25;
function castRing(){/* round the thickest group in reach, or where he looks */let c=null,n=0;for(const f of foes){if(!live(f)||Math.hypot(f.p.x-pl.x,f.p.z-pl.z)>36||Math.abs(f.p.y-pl.y)>9)continue;const G=foes.filter(q=>live(q)&&Math.hypot(q.p.x-f.p.x,q.p.z-f.p.z)<R0-1.5);if(G.length>n){n=G.length;c=[G.reduce((s,q)=>s+q.p.x,0)/n,0,G.reduce((s,q)=>s+q.p.z,0)/n]}}
 if(!c){const a=aimAt(24),d=Math.hypot(a.x-pl.x,a.z-pl.z)||1,k=clamp(d,11,24)/d;c=[pl.x+(a.x-pl.x)*k,0,pl.z+(a.z-pl.z)*k]}c[1]=ground(c[0],c[2],pl.y);leave();const a0=Math.atan2(pl.z-c[2],pl.x-c[0]);
 S.ring={c,t:0,a:a0,run:true,tick:0,held:new Map(),g:Array.from({length:49},(_,i)=>{const a=i/48*TAU;return ground(c[0]+Math.cos(a)*R0,c[2]+Math.sin(a)*R0,c[1])})};Sfx.cue('air',.55,1.4);hooks.rumble(.4,.9,900);scare(c[0],c[2],26,0,c[1]);return true}
function stepRing(dt){const o=S.ring;if(!o)return;o.t+=dt;const [x,y,z]=o.c,sh=clamp((o.t-LAPS)/SHUT,0,1),R=lerp(R0,1.1,sh*sh*(3-2*sh));
 if(o.run){st.evade=true;const w=TAU*3.4,n=5;for(let i=0;i<n;i++){const p=[pl.x,pl.y,pl.z];o.a+=w*dt/n;const r=lerp(Math.hypot(pl.x-x,pl.z-z),R0,clamp(dt*14,0,1));put(x+Math.cos(o.a)*r,y,z+Math.sin(o.a)*r,Math.atan2(-Math.sin(o.a),-Math.cos(o.a)));pl.y=o.g[Math.floor(((o.a%TAU+TAU)%TAU)/TAU*48)];wake(p,[pl.x,pl.y,pl.z])}pl.speed=170;st.name='run';if(o.t>LAPS){wake([pl.x,pl.y,pl.z],[from.x,from.y,from.z],1.2);const f=from.face;home();pl.face=f;Sfx.cue('air',.4,.8);F.dust(pl.x,pl.y,pl.z,.8)}}
 const H=lerp(3.1,4.6,sh),L=[];for(let i=0;i<49;i++){const a=i/48*TAU;L.push([x+Math.cos(a)*R,lerp(o.g[i],y,sh),z+Math.sin(a)*R,1])}kit.ring.line(L,H,.35);kit.ring.u.uT.value=clock;kit.ring.u.uA.value=clamp(o.t/LAPS*1.15,0,1);
 for(let k=dt*50;k>Math.random();k--){const q=L[Math.floor(Math.random()*48)];sparks(q,2.6)}
 for(const f of foes){if(!live(f)||firm(f))continue;const X=f.p.x-x,Z=f.p.z-z,d=Math.hypot(X,Z);if(!o.held.has(f)){if(d<R0&&Math.abs(f.p.y-y)<7)o.held.set(f,1);else continue}const lim=Math.max(.5,R-.8);if(d>lim&&o.t>.25){f.p.x=x+X/d*lim;f.p.z=z+Z/d*lim;f.stag=Math.max(f.stag||0,.2);f.wind=0}}
 if((o.tick-=dt)<=0&&o.t>.4){o.tick=.4;for(const f of[...foes])if(live(f)){const d=Math.hypot(f.p.x-x,f.p.z-z);if(Math.abs(f.p.y-y)<7&&(Math.abs(d-R)<1.5+Math.min(f.R||.5,2)||sh>.5&&d<R)){f.hit(1,'beam');F.puff(...mid(f),{n:3,v:1.5,dir:[0,2,0],life:.4,size:.4,c:FIRE,a:.6,add:.9})}}}
 if(o.t>LAPS+SHUT){S.ring=null;kit.ring.hide();F.boom(x,y+1,z,1.5);for(let i=0;i<4;i++)F.puff(x,y+1+i*2.6,z,{n:16,v:4.5,dir:[0,9,0],r:.8,life:.75,size:2.1-i*.25,grow:1.5,c:FIRE,a:.75,add:.9,drag:1.4});F.ring(x,y+.2,z,14,{c:[2.4,.8,.12],life:.55});blast(x,y+.6,z,6,13,{up:1.1,kind:'none',max:500});
  for(const f of[...foes])if(live(f)&&(o.held.has(f)||Math.hypot(f.p.x-x,f.p.z-z)<5)&&Math.hypot(f.p.x-x,f.p.z-z)<9&&Math.abs(f.p.y-y)<9){const X=f.p.x-x,Z=f.p.z-z,l=Math.hypot(X,Z)||1;f.hit(8.5,'blast',{dir:[X/l,0,Z/l],f:15,up:1.5,fin:1})}scare(x,z,40,0,y);st.shake=Math.max(st.shake,.8);st.slow=.3;hooks.rumble(1,1,420)}}
// ---- Afterimage ----
const LAST=9;let picks=new WeakMap();
function castImage(){endCopies();K.fig.updateMatrixWorld(true);const y=pl.yaw;S.copies=[-1.25,0,1.25].map((a,i)=>{const r=4.2;let x=pl.x,z=pl.z,g=pl.y;for(const q of[1,.7,.45]){const X=pl.x+Math.sin(y+a)*r*q,Z=pl.z-Math.cos(y+a)*r*q,G=ground(X,Z,pl.y);if(Math.abs(G-pl.y)<1.2&&K.clear(X,G+.05,Z,K.solidsAt(X,Z))){x=X;z=Z;g=G;break}}return{i,x,y:g,z,face:pl.face+a*.5,t:0,fuse:-1,on:true,tw:kit.copies[i],M:new T.Matrix4()}});picks=new WeakMap();
 for(const c of S.copies){c.tw.take(FIG());shift(c.M,pl.x,pl.y,pl.z,pl.face,c.x,c.y,c.z,c.face);c.tw.put(c.M);wake([pl.x,pl.y,pl.z],[c.x,c.y,c.z]);F.puff(c.x,c.y+1,c.z,{n:14,v:2.6,dir:[0,2,0],r:.3,life:.5,size:.6,c:FIRE,a:.7,add:.9})}Sfx.cue('air',.45,1.5);Sfx.cue('magic',.2,.7);hooks.rumble(.4,.6,220);return true}
function stepCopies(dt){const L=S.copies;if(!L)return;emberU.uT.value=clock;let on=0;for(const c of L){if(!c.on)continue;on++;c.t+=dt;if(c.fuse>0&&(c.fuse-=dt)<=0||c.t>LAST+c.i*.2){pop(c);continue}
  if(c.fuse<0&&c.t>.6&&foes.some(f=>live(f)&&f.dist(c.x,c.y+1,c.z)<1.7))c.fuse=.22;
  if(Math.random()<dt*34)F.puff(c.x+rn(-.3,.3),c.y+rn(.2,1.7),c.z+rn(-.3,.3),{n:1,v:.4,dir:[0,2.4,0],life:.55,size:rn(.25,.5),grow:-.2,c:FIRE,a:.5,add:.9});if(Math.random()<dt*8)sparks([c.x,c.y,c.z],1.8)}if(!on)S.copies=null}
function pop(c){if(!c.on)return;c.on=false;c.tw.hide();const y=c.y+1;F.boom(c.x,y,c.z,.8);F.ring(c.x,c.y+.15,c.z,7,{c:[2.2,.75,.12],life:.4});blast(c.x,y,c.z,4.5,12,{up:.8,kind:'none',max:500});for(const f of[...foes])if(live(f)&&f.dist(c.x,y,c.z)<4.6){const X=f.p.x-c.x,Z=f.p.z-c.z,l=Math.hypot(X,Z)||1;f.hit(6.5,'blast',{dir:[X/l,0,Z/l],f:14,up:1.1,fin:1})}scare(c.x,c.z,24,0,c.y);st.shake=Math.max(st.shake,clamp(.6-Math.hypot(c.x-pl.x,c.z-pl.z)/60,.1,.6));hooks.rumble(.8,.7,200)}
function endCopies(){if(S.copies)for(const c of S.copies){c.on=false;c.tw.hide()}S.copies=null}
export const copies=()=>S.copies?.filter(c=>c.on)||[];
/** what enemies see in place of him; the first hit sets it off */
const markOf=c=>c.mark||={vx:0,vy:0,vz:0,get x(){return c.x},get y(){return c.y},get z(){return c.z},take(){if(c.on&&c.fuse<0)c.fuse=.12}};
/** the copy this enemy takes for him; null when it goes for the real one */
export function decoy(f){if(hero!=='speed'||!S.copies)return null;let p=picks.get(f);if(!p||clock>p.till||p.c&&!p.c.on){const L=copies(),c=!L.length||Math.random()<.12?null:L.reduce((a,b)=>f.dist(a.x,a.y,a.z)<=f.dist(b.x,b.y,b.z)?a:b);picks.set(f,p={c,till:clock+rn(2,3.5)})}return p.c?markOf(p.c):null}
/** a shot at (x,y,z): which copy does it hit? */
export function struck(x,y,z){if(S.copies)for(const c of S.copies)if(c.on&&Math.hypot(x-c.x,y-c.y-.95,z-c.z)<.95)return markOf(c);return null}
// ---- Sonic Boom ----
const FAR=125,OUT=.55,TURN=.28,BACK=.34;
function castBoom(){leave();const d=[Math.sin(pl.yaw),-Math.cos(pl.yaw)];let e=[pl.x+d[0]*7,0,pl.z+d[1]*7];e[1]=ground(e[0],e[2],pl.y);S.boom={d,o:[pl.x,pl.y,pl.z],e,t:0,s:0,hit:new Set(),next:0,at:pl.y};Sfx.cue('air',.6,1.1);F.dust(pl.x,pl.y,pl.z,1.4);F.ring(pl.x,pl.y+1,pl.z,3.5,{rx:Math.PI/2,ry:-pl.yaw,c:[1.2,.6,.2],life:.3});hooks.rumble(.6,.6,300);return true}
function stepBoom(dt){const o=S.boom,[dx,dz]=o.d,p=[pl.x,pl.y,pl.z];o.t+=dt;st.evade=true;let s,t=o.t;if(t<OUT){const k=t/OUT;s=FAR*k*k;pl.face=Math.atan2(dx,-dz)}else if(t<OUT+TURN){s=FAR;pl.face=Math.atan2(-dx,dz)}else{const k=clamp((t-OUT-TURN)/BACK,0,1);s=lerp(FAR,7,k);pl.face=Math.atan2(-dx,dz)}
 const x=o.o[0]+dx*s,z=o.o[2]+dz*s;o.at=ground(x,z,o.at);put(x,o.at,z);pl.speed=200;st.name='run';if(Math.hypot(x-p[0],z-p[2])>.3)wake(p,[x,pl.y,z],1.5);
 if(t>OUT+TURN){/* a cone of pressed air goes in front of him */F.ring(x-dx*1.2,pl.y+1.1,z-dz*1.2,5,{rx:Math.PI/2,ry:-Math.atan2(dx,-dz),c:[.9,.95,1.05],life:.35,a:.5});
  for(const f of[...foes]){if(!live(f)||o.hit.has(f))continue;/* everything between where he was and where he is */const u=(f.p.x-o.o[0])*dx+(f.p.z-o.o[2])*dz,w=Math.abs((f.p.x-o.o[0])*-dz+(f.p.z-o.o[2])*dx);if(u<s-3||u>o.s+3||w>4+Math.min(f.R||.5,3)||Math.abs(f.p.y-pl.y)>8)continue;o.hit.add(f);strike(f,-dx,-dz,13)}
  if(s<62&&(o.next-=o.s-s)<=0){o.next=11;B.blast(x,pl.y+.6,z,5.5,24,{dir:[-dx,0,-dz],up:.6});F.dust(x,pl.y,z,1.6)}}
 o.s=s;if(t>=OUT+TURN+BACK){const [X,Y,Z]=o.e;S.boom=null;const f0=Math.atan2(-dx,dz);put(X,Y,Z,f0);if(!K.clear(X,Y+.05,Z,K.solidsAt(X,Z))){pl.x=from.x;pl.y=from.y;pl.z=from.z}from=null;st.evade=false;pl.speed=0;pl.vx=pl.vz=0;arms.punch=.3;
  for(const [r,l] of[[22,.6],[13,.45]])F.ring(X,Y+.2,Z,r,{c:[1.5,1.35,1.2],life:l});F.ring(X,Y+1.4,Z,9,{rx:Math.PI/2,ry:-f0,c:[1.6,1.1,.6],life:.4});F.dust(X,Y,Z,3.4);F.chips(X,Y+.2,Z,2.4,[.2,.19,.18],Y);F.puff(X,Y+1,Z,{n:46,v:22,flat:1,life:.6,size:.7,c:[.8,.78,.74],a:.4,drag:3});blast(X,Y+.8,Z,11,27,{up:.75,kind:'none'});
  for(const f of[...foes])if(live(f)&&!o.hit.has(f)&&f.dist(X,Y+1,Z)<10){const a=f.p.x-X,b=f.p.z-Z,l=Math.hypot(a,b)||1;strike(f,a/l,b/l,11)}scare(X,Z,60,0,Y);Sfx.at('boom',X,Y,Z,.95,320,.62);Sfx.cue('air',.6,.5);st.shake=1;st.slow=.18;hooks.rumble(1,1,600)}}
function strike(f,x,z,n){f.hit(n,'heavy',{dir:[x,0,z],f:24,up:1,fin:1});F.sparks(...mid(f),.8);Sfx.at('hit2',...mid(f),.5,150,.8)}
// ---- every frame ----
export function step(dt,I){clock+=dt;for(const k in S.wait)S.wait[k]=Math.max(0,S.wait[k]-dt);if(pl.anchor&&!busy()){/* the view catches up with him */const a=pl.anchor,k=1-Math.exp(-dt*9);a.x=lerp(a.x,pl.x,k);a.y=lerp(a.y,pl.y,k);a.z=lerp(a.z,pl.z,k);if(Math.hypot(a.x-pl.x,a.y-pl.y,a.z-pl.z)<.15+pl.speed*.02)pl.anchor=null}
 if(kit){stepPaths(dt);stepCopies(dt)}solid(dt,I);if(S.phase>0)st.evade=true;else if(S.was)st.evade=false;S.was=S.phase>0}
/** while a power moves him there is no ordinary movement; true then */
export function ride(dt){if(S.ring&&!S.ring.run)stepRing(dt);if(!busy())return false;if(pl.ride||pl.up){home();return false}/* a mission has set him down elsewhere */if(from&&S.lx!=null&&Math.hypot(pl.x-S.lx,pl.z-S.lz)>1){from=null;S.flash=S.boom=null;if(S.ring){S.ring=null;kit.ring.hide()}pl.anchor=null;S.lx=null;st.evade=false;return false}
 st.climb=st.zip=st.hoist=null;st.glide=false;pl.ground=true;pl.swim=false;pl.phase=true;if(S.flash){stepFlash(dt);/* the view drifts after him */if(pl.anchor){const a=pl.anchor,k=1-Math.exp(-dt*2.2);a.x=lerp(a.x,pl.x,k);a.y=lerp(a.y,pl.y,k);a.z=lerp(a.z,pl.z,k)}}else if(S.boom)stepBoom(dt);else stepRing(dt);const on=!!busy();S.lx=on?pl.x:null;S.lz=pl.z;st.fov=10;st.wow=true;pose(dt,st.name,{t:clock});arms.m=null;return true}
/** after he has moved in the ordinary way */
export function moved(dt,I){outOf(dt);slip(dt,I)}
/** after he has his pose: he shivers so fast that there seem to be three of him */
export function late(){if(!kit)return;const on=S.phase>0&&!pl.gone;for(const [i,q] of kit.blur.entries()){if(!on){if(q.g.visible)q.hide();continue}if(!q.g.visible)q.take(FIG());const a=clock*(47+i*22)+i*2,r=.055+.03*Math.sin(clock*31+i),c=Math.cos(pl.yaw),s=Math.sin(pl.yaw),w=Math.sin(a)*r*(i?1:-1);J.makeTranslation(c*w,Math.sin(a*1.7)*.015,s*w);q.put(J)}if(on&&Math.random()<.5){const y=pl.y+rn(.2,1.7);F.streak([pl.x-.35*Math.cos(pl.yaw),y,pl.z-.35*Math.sin(pl.yaw)],[pl.x+.35*Math.cos(pl.yaw),y,pl.z+.35*Math.sin(pl.yaw)],{w:.02,c:Math.random()<.5?ORA:WHI,a:.5,life:.07})}}
const J=new T.Matrix4();
