// The Atlas Field. Three different things: charge is what he has stored and can let go, load is how hard it is being pushed right now,
// and health is not touched while it holds. It is switched on by story missions; free play knows nothing of it.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import {pl} from './player.js';
import * as F from './fx.js';
import * as Sfx from './sound.js';
/** all the numbers to tune in one place */
export const TUNE={window:.30/* s after raising it in which a brace is perfect */,again:.22/* s before it can be raised again */,max:100,least:25/* charge needed for a release */,cool:34/* load that drains per second */,rest:2.4/* s without the Field after an overload */,walk:.28,
 perfect:26,held:.45,hit:2.2,save:35,R:[6,7],dmg:[3,8],push:[13,13],wide:1.5};
export const S={on:false,up:false,t:9,charge:0,load:0,broken:0,flash:0,gap:0,upgrade:null,perfects:0,holds:0,releases:0,spent:0,breaks:0};
let toast=()=>{},rumble=()=>{};export const extra=new T.Group();
const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{uT:{value:0},uA:{value:0},uL:{value:0},uF:{value:0}},vertexShader:'varying vec3 vN,vP,vO;void main(){vO=position;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
 fragmentShader:`varying vec3 vN,vP,vO;uniform float uT,uA,uL,uF;float hx(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}
 void main(){float f=pow(clamp(1.-abs(dot(normalize(vN),normalize(vP))),0.,1.),2.4);float e=smoothstep(.15,-.75,vO.z);vec2 g=vec2(atan(vO.x,-vO.z+.001)*5.2,vO.y*4.2);float h=smoothstep(.12,.0,hx(g));float w=.55+.45*sin(length(vO.xy)*9.-uT*8.);vec3 c=mix(vec3(.25,.75,1.9),vec3(2.2,.75,.18),uL);gl_FragColor=vec4(c*(f*.8+h*(.18+.35*w)+.045+uF*(.5+h))*e*uA,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
const shell=new T.Mesh(new T.SphereGeometry(1.55,44,26),m);shell.visible=false;shell.renderOrder=10;extra.add(shell);
export function init(h){toast=h.toast;rumble=h.rumble}
export function start(charge=0){Object.assign(S,{on:true,up:false,t:9,charge,load:0,broken:0,flash:0,gap:0})}
export function stop(){S.on=S.up=false;shell.visible=false;S.charge=S.load=0}
export const gain=n=>{if(S.on)S.charge=clamp(S.charge+n,0,TUNE.max)};
/** one frame; held: is the button down and are his hands free */
export function step(dt,held){m.uniforms.uT.value+=dt;S.gap=Math.max(0,S.gap-dt);S.flash=Math.max(0,S.flash-dt*3.4);if(S.broken>0){S.broken-=dt;held=false}
 if(!S.on)held=false;if(held&&!S.up&&S.gap<=0){S.up=true;S.t=0;Sfx.cue('magic',.2,.72);F.ring(pl.x,pl.y+.08,pl.z,2.6,{c:[.4,1.1,2.4],life:.25});rumble(.15,.3,70)}else if(!held&&S.up){S.up=false;S.gap=TUNE.again}
 if(S.up)S.t+=dt;else S.t=9;S.load=Math.max(0,S.load-dt*TUNE.cool*(S.up?.45:1));
 const a=m.uniforms.uA;a.value=lerp(a.value,S.up?1:0,1-Math.exp(-dt*16));m.uniforms.uL.value=S.load/100;m.uniforms.uF.value=S.flash;shell.visible=S.on&&a.value>.02;shell.position.set(pl.x,pl.y+1,pl.z);shell.rotation.y=-pl.face;
 /* what he has stored shows on him */if(S.on&&S.charge>TUNE.least&&Math.random()<dt*S.charge*.22){const q=Math.random()*6.28,r=.45+Math.random()*.3;F.puff(pl.x+Math.cos(q)*r,pl.y+.3+Math.random()*1.4,pl.z+Math.sin(q)*r,{n:1,v:.3,dir:[0,1.2,0],life:.4,size:.07,c:[.7,1.9,4.2],a:.9,add:1})}}
/** does it cover a thing that travels along (dx,dz)? He covers a little more than the half in front of him */
export const guard=(dx,dz)=>S.on&&S.up&&Math.sin(pl.face)*dx-Math.cos(pl.face)*dz<.3*Math.hypot(dx,dz);
/** a push of this force lands on the Field: perfect, held or broken */
export function take(force){S.flash=1;Sfx.cue('hit0',.4,1.5);if(S.t<TUNE.window){S.perfects++;S.load=Math.min(80,S.load+force*.2);gain(TUNE.perfect);F.ring(pl.x+Math.sin(pl.face),pl.y+1.1,pl.z-Math.cos(pl.face),4,{rx:Math.PI/2,ry:-pl.face,c:[1,2.4,4.6],life:.3});Sfx.cue('metal',.4,1.6);rumble(1,.6,160);S.t=0/* the next one may come at once */;return'perfect'}
 S.load+=force;gain(force*TUNE.held);S.holds++;rumble(.7,.4,140);if(S.load>=100){S.load=100;S.up=false;S.broken=TUNE.rest;S.breaks++;F.puff(pl.x,pl.y+1,pl.z,{n:30,v:8,life:.5,size:.3,c:[4,1.6,.4],a:.9,add:1,drag:3});F.ring(pl.x,pl.y+.2,pl.z,6,{c:[3,1.1,.3],life:.4});Sfx.cue('boom',.35,1.5);rumble(1,1,400);toast('The Field gave out. It needs a moment.');return'broken'}return'held'}
/** let it all go. Returns how strong it is, 0 to 1, or 0 when there is not enough */
export function release(){if(!S.on)return 0;if(S.charge<TUNE.least){toast('The Field is not charged yet. Hits, braces and saves fill it.');return 0}const k=S.charge/TUNE.max;S.charge=0;S.load=0;S.releases++;S.flash=1;return k}
