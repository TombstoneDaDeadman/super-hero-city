// The wind in Thor's hands. The gale: a stream of air from his palms that pushes everything in front of him, and turns the weather's own wind with it.
// The tornado: it comes down where he looks, follows his eyes through the streets, and lifts what it meets. Over water it is a waterspout, in snow it is white.
import * as T from 'three';
import * as Sfx from './sound.js';
import {clamp,lerp} from './util.js';
import {U,COMMON} from './shaders.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as W from './water.js';
import * as We from './weather.js';
import * as Sp from './space.js';
import {scare,folk,letGo} from './people.js';
import * as Park from './park.js';
import {act as arms} from './figure.js';
import {foes,hero,st,aimAt,blast,face as camDir} from './heroes.js';
const {pl}=K,rn=(a,b)=>a+(b-a)*Math.random(),H=96;
let hooks={rumble:()=>{},toast:()=>{}};export function init(h){hooks=h}
/** too heavy or too strange for the wind to carry */
const firm=f=>f.dead||f.big||f.quiet||f.H>15/* the great Ut-Gar keep their feet */||f.rise>0||/colossus|bomb|jammer|rift/.test(f.kind);
const mid=f=>f.p.y+(f.eye||0);
// ---- the look of a tornado ----
const u={uP:{value:new T.Vector3()},uL:{value:new T.Vector2()},uR:{value:9},uK:{value:0},uC:{value:new T.Color()},uS:{value:0},uFla:U.uFla};
const HEAD=`uniform vec3 uP,uC;uniform vec2 uL;uniform float uR,uK,uS;`;
/** the middle of the funnel at a height 0..1: it sways, and leans back when it travels */
const AXIS=`vec2 axis(float v,float t){return vec2(sin(t*.8+v*3.1),cos(t*.63+v*2.7))*v*(1.6+v*5.)-uL*v*v;}float wide(float v){return uR*(.17+.30*v+1.05*pow(v,3.2));}`;
const TAIL=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
const SHADER={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
const mk=(g,v,f,o)=>{const m=new T.Mesh(g,new T.ShaderMaterial({...SHADER,uniforms:{...U,...u},vertexShader:v,fragmentShader:f}));m.frustumCulled=false;m.visible=false;m.renderOrder=o;root.add(m);return m};
export const root=new T.Group();We.group.add(root);
{// three skins of cloud, one inside the other, each turning at its own pace
 const p=[],ix=[],A=40,V=34;for(let l=0;l<3;l++)for(let j=0;j<=V;j++)for(let i=0;i<=A;i++){p.push(i/A,Math.pow(j/V,1.25),l);if(j<V&&i<A){const a=l*(V+1)*(A+1)+j*(A+1)+i;ix.push(a,a+1,a+A+1,a+1,a+A+2,a+A+1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
 mk(g,`${HEAD}uniform float uTime;varying vec3 vP,vN;varying vec4 vS;${AXIS}void main(){float v=position.y,l=position.z,a=position.x*6.28319;vec2 d=vec2(cos(a),sin(a));float k=smoothstep(1.-1.3*uK,1.3-1.3*uK,v+.001);float r=wide(v)*(.62+.34*l)*(1.+.12*sin(a*2.+v*9.-uTime*(3.-l)));vec2 c=axis(v,uTime);vP=uP+vec3(c.x+d.x*r,v*${H}.,c.y+d.y*r);vN=vec3(d.x,-.25,d.y);vS=vec4(position.x,v,l,k);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
 `${HEAD}uniform float uFla;varying vec3 vP,vN;varying vec4 vS;${COMMON}void main(){float v=vS.y,l=vS.z,k=vS.w;
  float a=vS.x*6.28319+uTime*(4.2-l*.9)*(1.-.45*v)+v*7.;vec2 q=vec2(cos(a),sin(a));
  float n=fbm(q*1.15+vec2(v*15.+l*7.-uTime*.5,l*3.-v*11.)),s=fbm(q*2.6+vec2(v*44.,-v*37.+l*5.));
  vec3 V=normalize(cameraPosition-vP);float e=abs(dot(normalize(vN),V));float al=smoothstep(.20,.60,n*.75+s*.45)*smoothstep(.03,.5,e)*(1.-smoothstep(.80,1.,v))*smoothstep(-.01,.05,v+(n-.45)*.05)*k*(1.-.16*l)*smoothstep(1.2,6.,distance(cameraPosition,vP));if(al<.006)discard;
  float li=.62+.5*s+.22*dot(normalize(vN.xz),normalize(uSun.xz+1e-4));li*=mix(.55,1.25,smoothstep(.3,.75,s*.6+n*.5));vec3 cl=(mix(uMid,uHor,.5)*.31+uCloud*.06+uS*vec3(.16,.17,.19)*uDay)*li;vec3 c=mix(uC*(.24+.76*uDay)*li,cl,smoothstep(.02,.42,v));c+=vec3(.55,.7,1.05)*uFla*(.2+s);gl_FragColor=vec4(haze(c,vP),al);${TAIL}`,7);
 // the slow wheel of cloud it hangs from
 const c=new T.RingGeometry(.02,1,48,5);c.rotateX(-Math.PI/2);
 mk(c,`${HEAD}uniform float uTime;varying vec3 vP;varying vec2 vQ;${AXIS}void main(){vQ=position.xz;float r=length(vQ);vec2 x=axis(.93,uTime);vP=uP+vec3(x.x+vQ.x*uR*8.,${H}.*.86+r*r*16.,x.y+vQ.y*uR*8.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
 `${HEAD}uniform float uFla;varying vec3 vP;varying vec2 vQ;${COMMON}void main(){float r=length(vQ);float a=ang(vQ.y,vQ.x)+uTime*(.35+.5*(1.-r))+3.2*r;vec2 q=vec2(cos(a),sin(a))*(1.+r*2.4);float n=fbm(q*1.7+3.),s=fbm(q*4.1+9.);float al=smoothstep(1.,.35,r)*smoothstep(.22,.66,n*.8+s*.3)*.94*smoothstep(0.,.5,uK);if(al<.006)discard;vec3 c=(mix(uMid,uHor,.35)*.46+uCloud*.12)*(.5+.75*s+.3*r);c+=vec3(.55,.7,1.05)*uFla*(.2+n);gl_FragColor=vec4(haze(c,vP),al);${TAIL}`,6);
 // dust that boils round its foot, and scraps carried up
 const q=new T.PlaneGeometry(1,1),d=new T.InstancedBufferGeometry(),N=430,b=new Float32Array(N*4);d.index=q.index;d.setAttribute('position',q.attributes.position);for(let i=0;i<N*4;i++)b[i]=i%4===3?(i/4|0)/N:Math.random();d.setAttribute('iB',new T.InstancedBufferAttribute(b,4));
 mk(d,`${HEAD}uniform float uTime;attribute vec4 iB;varying vec3 vP,vI;varying vec2 vQ;${AXIS}void main(){vQ=position.xy*2.;float soft=step(iB.w,.34),t=fract(iB.y+uTime*(soft>.5?.16+.12*iB.x:.10+.13*iB.x));float h,r,s,a;
  if(soft>.5){h=t*t*13.;r=uR*(.28+.95*iB.z*(.4+t));s=(2.6+6.5*t)*(uR/12.);a=iB.x*6.283+uTime*(2.6-iB.z*1.2);}else{h=t*${H}.*.8;float v=h/${H}.;r=wide(v)*(1.02+.75*iB.z*(1.-t*.5));s=(.10+.34*iB.x*iB.x)*(uS>.5?.5:1.);a=iB.x*40.+uTime*(3.6-2.*iB.z);}
  vec2 c=axis(h/${H}.,uTime);vP=uP+vec3(c.x+cos(a)*r,h+(soft>.5?.6:.3),c.y+sin(a)*r);vI=vec3(soft,t,iB.x);float D=distance(vP,cameraPosition);vI.y=sin(t*3.1416)*uK*(soft>.5?smoothstep(3.,11.,D):smoothstep(.6,2.,D));float w=uTime*(4.+9.*iB.z)+iB.x*9.;if(soft<.5)vQ=vQ;vec4 e=viewMatrix*vec4(vP,1.);vec2 o=position.xy*s;if(soft<.5)o=mat2(cos(w),sin(w),-sin(w),cos(w))*(o*vec2(1.,.35+.65*abs(sin(w*.7))));e.xy+=o;gl_Position=projectionMatrix*e;}`,
 `${HEAD}varying vec3 vP,vI;varying vec2 vQ;${COMMON}void main(){float al;vec3 c;if(vI.x>.5){float r=length(vQ);al=smoothstep(1.,.1,r)*(.25+.95*vn(vQ*1.9+vI.z*31.))*.62*vI.y;c=uC*(.26+.8*uDay)*(.75+.5*vI.z);}else{al=step(abs(vQ.x)+abs(vQ.y)*.6,.95)*min(1.,vI.y*3.);c=mix(vec3(.035,.032,.03),uC*1.1,uS>.5?1.:step(.8,vI.z))*(.3+.7*uDay);}if(al<.006)discard;gl_FragColor=vec4(haze(c,vP),al);${TAIL}`,8).geometry.instanceCount=N}
// ---- people in the tornado ----
/** nobody dies of it: they are whirled round, set down more gently than they went up, lie there for a moment and run */
const MOST=16;let flying=0;const safe=new WeakMap();
/** may somebody be carried over this spot? Not into a wall, over a roof, out to sea, or under anything they would be lifted into */
const room=(x,z,y)=>{const f=floorOf(x,z),g=top(x,z,y+30,.5);return f>-60&&!afloat(x,z,g)&&g<f+(K.wet(x,z)?6:3)};
function lift(p){p.sit=p.ip=p.t=p.idle=p.pose=p.wait=p.cross=p.fall=0;p.gr=p.bench=null;p.air={vx:0,vy:3,vz:0,rx:0,rz:0,spin:rn(1.5,3.5)*(Math.random()<.5?-1:1),roll:rn(-2,2),t:0,out:0,high:rn(11,27),ring:rn(3,7.5),step:carried}}
function carried(p,dt){const a=p.air,o=tw.on;a.t+=dt;let held=false;if(o&&tw.k>.35&&!a.out){const X=p.x-o.x,Z=p.z-o.z,d=Math.hypot(X,Z)||.1,h=p.y-o.y;if(d<24*might()){held=true;const s=11+h*.12,q=1-Math.exp(-dt*3.4);a.vx=lerp(a.vx,-Z/d*s-X/d*(d-a.ring-h*.12)*2+o.vx,q);a.vz=lerp(a.vz,X/d*s-Z/d*(d-a.ring-h*.12)*2+o.vz,q);a.vy=lerp(a.vy,h<a.high?6.5:0,q);if(a.t>4.5+a.ring*.5)a.out=1}}
 if(!held){a.out=1;const q=Math.exp(-dt*.8);a.vx*=q;a.vz*=q;a.vy=Math.max(a.vy-12*dt,-8.5)}
 const x=p.x+a.vx*dt,z=p.z+a.vz*dt;if(room(x,z,p.y)){p.x=x;p.z=z}else{a.vx*=-.35;a.vz*=-.35}p.y+=a.vy*dt;p.yaw+=a.spin*dt;/* they come down feet first */const k=held?1:Math.exp(-dt*2.2);a.rx=(a.rx+(held?a.roll*dt:0))*k;a.rz=(a.rz+(held?a.roll*.6*dt:0))*k;
 const g=top(p.x,p.z,p.y,.1);if(p.y>g||a.vy>0)return;p.y=g;p.air=null;flying--;safe.set(p,U.uTime.value+6);F.dust(p.x,g,p.z,.5);
 if(p.ring?.roam)Park.next(p);else if(!p.ring?.park){p.act={pose:0};letGo(p,18)}p.fall=2.6;p.fear=rn(7,11)}
function sweep(x,y,z,R){flying=0;for(const p of folk)if(p.air)flying++;for(const p of folk){if(flying>=MOST)return;if(!p.on||p.air||p.under||p.act||Math.abs(p.y-y)>5||Math.hypot(p.x-x,p.z-z)>R||(safe.get(p)||0)>U.uTime.value||!room(p.x,p.z,p.y))continue;lift(p);flying++}}
// ---- the tornado ----
const DUST=[.33,.27,.20],SNOW=[.80,.85,.92],SPRAY=[.58,.68,.74];
/** on: where it is and how long it has; k: how strong it stands, 0 to 1 */
export const tw={on:null,k:0,cool:0};const tint=new T.Color(...DUST),want=new T.Color();
const floorOf=(x,z)=>K.wet(x,z)?W.waterY(x,z):K.terrain(x,z);
/** the top of whatever big stands at (x,z), or the ground */
function top(x,z,y,m=2){let g=floorOf(x,z);for(const o of K.solidsAt(x,z)){if(o.car||o.item||o.y1<g+.6||o.y0>y+6||x<o.x0-m||x>o.x1+m||z<o.z0-m||z>o.z1+m||o.x1-o.x0<1.6&&o.z1-o.z0<1.6)continue;if(o.poly&&!K.polyPush(o.poly,x,z,m))continue;g=Math.max(g,o.y1)}return g}
/** on open water, not on a pier or a boat */const afloat=(x,z,y)=>K.wet(x,z)&&y<W.waterY(x,z)+.9;
const open=()=>!pl.up&&!pl.indoor&&!pl.under&&(!Sp.S.mode||Sp.S.mode===4)&&pl.y<900;
/** where he looks, as a place on the ground */
function gaze(max){const a=aimAt(max);let x=a.x,z=a.z;if(a.t>=max-.5||a.y>pl.y+25&&!a.f){const d=camDir(),l=Math.hypot(d[0],d[2])||1,r=clamp(a.t,18,70);x=pl.x+d[0]/l*r;z=pl.z+d[2]/l*r}else if(a.nx||a.nz){x+=a.nx*4;z+=a.nz*4}return[x,z]}
/** calls a tornado down; again: lets it go */
export function call(){if(tw.on){tw.on.end=Math.min(tw.on.end,tw.on.t+.01);hooks.toast('The tornado dies down.');return}if(tw.cool>0||st.hold||pl.ride)return;if(!open()){hooks.toast(Sp.S.mode?'There is no wind up here.':'He needs open sky above him for this.');return}
 let [x,z]=gaze(130);/* off the walls, towards him, until there is room */for(let i=0;i<40&&(top(x,z,pl.y,3)>floorOf(x,z)+1&&top(x,z,pl.y,3)>pl.y+3||floorOf(x,z)<-60);i++){const X=pl.x-x,Z=pl.z-z,l=Math.hypot(X,Z);if(l<9)break;x+=X/l*3;z+=Z/l*3}
 const g=top(x,z,pl.y+3);if(g<-60){hooks.toast('There is nothing there for it to stand on.');return}
 pl.face=pl.yaw;arms.call=.9;tw.cool=1;tw.on={x,z,y:g,t:0,end:We.now.w>.3?24:18,vx:0,vz:0,to:[x,z],see:0,grab:0,hit:new WeakMap(),fear:0,arc:.8,n:0};tint.setRGB(...(We.now.s>.4||We.now.h>.4?SNOW:afloat(x,z,g)?SPRAY:DUST));Sfx.at('air',x,g+10,z,.6,260,.4);hooks.rumble(.8,.9,600);hooks.toast('Tornado. It follows your eyes. Press again to let it go.')}
/** how strong: the weather's own wind feeds it */
export const might=()=>1+.45*We.now.w;
/** a tornado that nobody steers from the keyboard. own(o,dt) moves it: sets o.x, o.y, o.z, o.vx, o.vz. Whoever calls it has to call twist() every frame, and still() at the end */
export function wild(x,y,z,own,sec=20){tw.k=0;tw.on={x,z,y,t:0,end:sec,vx:0,vz:0,to:[x,z],see:0,grab:0,hit:new WeakMap(),fear:0,arc:.8,n:0,own};tint.setRGB(...(afloat(x,z,y)?SPRAY:DUST));Sfx.at('air',x,y+10,z,.6,260,.4)}
export function twist(dt){const o=tw.on;tw.cool=Math.max(0,tw.cool-dt);if(!o){for(const m of root.children)m.visible=false;tw.k=0;We.now.tor=0;We.now.dark=0;return}
 o.t+=dt;const out=o.t>o.end;tw.k=clamp(tw.k+dt*(out?-.55:.6),0,1);const far=Math.hypot(o.x-pl.x,o.z-pl.z);if(out&&tw.k<=0||hero!=='thor'&&!o.own||far>420||Sp.S.mode&&Sp.S.mode!==4){tw.on=null;tw.k=0;tw.cool=1.2;return twist(0)}
 const M=might(),R=13*M*(.4+.6*tw.k);
 if(!o.own&&!out&&(o.see-=dt)<=0&&!pl.ride&&open()){o.see=.12;o.to=gaze(150)}
 // it walks to where he looks, along the streets, not through the houses
 if(o.own)o.own(o,dt);else{const X=o.to[0]-o.x,Z=o.to[1]-o.z,l=Math.hypot(X,Z),s=Math.min(19,l*1.3),q=1-Math.exp(-dt*2.2);o.vx=lerp(o.vx,l>.1?X/l*s:0,q);o.vz=lerp(o.vz,l>.1?Z/l*s:0,q);const can=(x,z)=>{const g=top(x,z,o.y);return g<o.y+4&&g>-60};let x=o.x+o.vx*dt,z=o.z+o.vz*dt;if(!can(x,z)){if(can(x,o.z)){z=o.z;o.vz=0;o.vx+=Math.sign(o.vx||X)*dt*9}else if(can(o.x,z)){x=o.x;o.vx=0;o.vz+=Math.sign(o.vz||Z)*dt*9}else{x=o.x;z=o.z;o.vx=o.vz=0}}o.x=x;o.z=z;o.y=lerp(o.y,top(x,z,o.y),1-Math.exp(-dt*5))}
 const {x,y,z}=o,wet=afloat(x,z,y);
 want.setRGB(...(We.now.s>.4||We.now.h>.4?SNOW:wet?SPRAY:DUST));tint.lerp(want,1-Math.exp(-dt*1.6));for(const m of root.children)m.visible=true;
 u.uP.value.set(x,y,z);u.uL.value.set(o.vx*.55,o.vz*.55);u.uR.value=12.5*M*(.55+.45*tw.k);u.uK.value=tw.k;u.uC.value.copy(tint);u.uS.value=We.now.s>.4||We.now.h>.4?1:0;
 We.now.tor=tw.k*clamp(1-far/230,0,1);We.now.dark=.55*tw.k;
 if(tw.k<.35)return;
 // take hold of what stands near its foot
 if((o.grab-=dt)<=0){o.grab=.16;let live=0;for(const b of B.bodies)if(!b.sleep&&!b.gone)live++;if(live<16)blast(x,y+1,z,R*1.2,.8,{up:1,max:2700,kind:'none'});if(wet)W.disturb(x,z,3.5,.5);else if(Math.random()<.5)F.chips(x+rn(-3,3),y+.4,z+rn(-3,3),.6,[.2,.18,.16],y-1)}
 for(const b of B.bodies){if(b.held||b.gone||b.sleep)continue;const X=b.p.x-x,Z=b.p.z-z,h=b.p.y-y,d=Math.hypot(X,Z)||.1,ring=4+h*.16;if(d>R*1.35+h*.25||h<-4||h>52)continue;const f=clamp(1200/b.mass,.35,1.6),q=1-Math.exp(-dt*3.2*f),s=(12+h*.18)*M;
  if(h>30+20/(b.mass/400+1)&&!out){/* thrown out at the top */b.v.x+=(X/d*14-Z/d*8)*dt*3;b.v.z+=(Z/d*14+X/d*8)*dt*3;continue}
  b.v.x=lerp(b.v.x,-Z/d*s-X/d*(d-ring)*2.2+o.vx,q);b.v.z=lerp(b.v.z,X/d*s-Z/d*(d-ring)*2.2+o.vz,q);b.v.y=lerp(b.v.y,8*Math.min(1.3,f+.3)*M,q)+17*dt*.92;b.w.y+=dt*2;b.w.x+=rn(-3,3)*dt;b.smoke>10&&(b.smoke=10);o.n++}
 for(const f of[...foes]){if(firm(f))continue;const X=f.p.x-x,Z=f.p.z-z,d=Math.hypot(X,Z)||.1,h=f.p.y-y;if(d>R*1.05||h<-4||h>34)continue;const w=o.hit.get(f)||0;
  if(o.t-w>.45){o.hit.set(f,o.t);f.hit(1.15*M,'wind',{dir:[-Z/d,0,X/d],f:15,up:1.4,fin:1});if(f.dead)continue}
  if(/^(soldier|gar|troll|wolf)$/.test(f.kind)){f.air=true;f.stag=Math.max(f.stag,.3);f.v.x=-Z/d*10-X/d*(d-4)*2;f.v.z=X/d*10-Z/d*(d-4)*2;if(h<15)f.v.y=Math.max(f.v.y,7)}else{const q=1-Math.exp(-dt*2.5);f.p.x+=(-Z/d*13-X/d*(d-6)*1.5)*dt;f.p.z+=(X/d*13-Z/d*(d-6)*1.5)*dt;if(f.home&&f.kind==='drone'){f.home.x=lerp(f.home.x,f.p.x,q);f.home.z=lerp(f.home.z,f.p.z,q)}}}
 if((o.fear-=dt)<=0){o.fear=.4;scare(x,z,42,R*.75,y);sweep(x,y,z,R*1.05)}
 // a storm puts lightning into it
 const c=We.charge();if(c>.3&&(o.arc-=dt)<=0){o.arc=rn(.35,1.1)/c;const a=rn(0,6.28),h0=rn(45,75),h1=rn(4,30);We.jag([x+Math.cos(a)*7,y+h0,z+Math.sin(a)*7],[x+Math.cos(a+2)*4,y+h1,z+Math.sin(a+2)*4],{w:.07,br:6,life:.3,rough:.14});We.flash(x,y+30,z,.7);We.now.fla=Math.max(We.now.fla,.18)}
 if(far<70){st.shake=Math.max(st.shake,.22*(1-far/70)*tw.k);if(Math.random()<dt*5)hooks.rumble(.45*(1-far/70),.3,220)}}
// ---- the gale ----
export const gale={on:false,t:0};let wake=0,sting=0,puffT=0;
function blow(dt,on){on=on&&!st.hold&&!pl.ride&&!pl.swim&&!pl.up&&(!Sp.S.mode||Sp.S.mode===4);if(on&&!gale.on){Sfx.cue('air',.5,.5);hooks.rumble(.6,.7,250);wake=sting=0}gale.on=on;gale.t=on?gale.t+dt:0;We.now.gale=lerp(We.now.gale,on?1:0,1-Math.exp(-dt*(on?6:2)));if(!on)return;
 const d=camDir(),l=Math.hypot(d[0],d[2])||1,X=d[0]/l,Z=d[2]/l,M=might(),L=34*M;pl.face=pl.yaw;arms.zapR=arms.zapL=.2;
 /* the weather's wind turns with his hands */{const q=1-Math.exp(-dt*2.5);We.DIR[0]=lerp(We.DIR[0],X,q);We.DIR[1]=lerp(We.DIR[1],Z,q);const n=Math.hypot(...We.DIR);if(n>.05){We.DIR[0]/=n;We.DIR[1]/=n}else{We.DIR[0]=X;We.DIR[1]=Z}}
 const o=[pl.x,pl.y+1.25,pl.z];/** how much of the stream a thing stands in, 0 to 1 */const inIt=(x,y,z)=>{const a=x-o[0],b=y-o[1],c=z-o[2],s=a*d[0]+b*d[1]+c*d[2];if(s<.3||s>L)return 0;const r=Math.hypot(a-d[0]*s,b-d[1]*s,c-d[2]*s),w=2+s*.26;return r>w?0:(1-.7*s/L)*(1-.5*r/w)};
 if((wake-=dt)<=0){wake=.14;const s=5+Math.min(gale.t*22,L-14);let live=0;for(const b of B.bodies)if(!b.sleep&&!b.gone)live++;if(live<18)blast(o[0]+d[0]*(s-7),Math.max(o[1]+d[1]*(s-7)-.4,pl.y-30),o[2]+d[2]*(s-7),9,5*M,{dir:[X,0,Z],up:.35,max:2700,kind:'none'});scare(o[0]+X*12,o[2]+Z*12,22,9,pl.y)}
 for(const b of B.bodies){if(b.held||b.gone||b.sleep)continue;const k=inIt(b.p.x,b.p.y,b.p.z);if(!k)continue;const a=dt*62*M*k*clamp(700/b.mass,.42,1.7);b.v.x+=d[0]*a;b.v.y+=d[1]*a+a*.22;b.v.z+=d[2]*a}
 if((sting-=dt)<=0){sting=.3;for(const f of[...foes]){const k=firm(f)?0:inIt(f.p.x,mid(f),f.p.z);if(k)f.hit(.75*M*(.4+k),'wind',{dir:[X,0,Z],f:14+18*k,up:1.2,fin:1})}}
 for(const f of foes)if(f.kind==='drone'||f.kind==='wisp'){const k=firm(f)?0:inIt(f.p.x,mid(f),f.p.z);if(k){const a=26*k*dt;f.p.x+=X*a;f.p.z+=Z*a;if(f.home){f.home.x+=X*a;f.home.z+=Z*a}}}
 for(let n=dt*270+Math.random();n>=1;n--){const s=1.2+L*.8*Math.random()**1.7,r=(.7+s*.2)*Math.sqrt(Math.random()),a=rn(0,6.28),q=[Math.cos(a)*r,Math.sin(a)*r],p=[o[0]+d[0]*s-Z*q[0],o[1]+d[1]*s+q[1],o[2]+d[2]*s+X*q[0]],e=rn(2.5,6),b=a+e*.16,R=r*(1+e*.05),q2=[Math.cos(b)*R,Math.sin(b)*R];/* the stream turns as it goes */F.streak(p,[o[0]+d[0]*(s+e)-Z*q2[0],o[1]+d[1]*(s+e)+q2[1],o[2]+d[2]*(s+e)+X*q2[0]],{w:rn(.04,.13),c:[.72,.78,.86],a:.3,add:.3,life:rn(.2,.38)})}
 if((puffT-=dt)<=0){puffT=.035;const s=rn(3,L*.7),x=o[0]+X*s+rn(-1,1)*(1+s*.2),z=o[2]+Z*s+rn(-1,1)*(1+s*.2),g=floorOf(x,z);if(o[1]+d[1]*s-g<3+s*.2){const snow=We.now.lie>.3;if(K.wet(x,z)&&g<2){W.disturb(x,z,1.6,.16);F.spray(x,g,z,.5,[X*9,3,Z*9])}else F.puff(x,g+.4,z,{n:3,v:1.6,dir:[X*15,1.4,Z*15],r:.6,life:.8,size:1,grow:2.2,c:snow?[.7,.74,.8]:[.46,.43,.38],a:snow?.45:.36,drag:.8})}}
 st.shake=Math.max(st.shake,.13);if(Math.random()<dt*8)hooks.rumble(.3,.5,140)}
export function reset(){tw.on=null;tw.k=0;gale.on=false;We.now.gale=We.now.tor=We.now.dark=0;for(const m of root.children)m.visible=false}
export function step(dt,I){twist(dt);blow(dt,!!I.gale)}
