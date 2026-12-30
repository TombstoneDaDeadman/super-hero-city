// Portals. Freya looses a short arrow of divine light, it bursts open a few metres ahead, and anyone may walk through and back again.
// A portal has two ends; both stay open until she closes them (shut) or opens another one. New realms: add a line to REALM and a picture to the shader.
import * as T from 'three';
import * as Sfx from './sound.js';
import {clamp} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as Sp from './space.js';
import {cur,spacer,st} from './heroes.js';
const {pl}=K,GOLD=[4.2,2.2,.5],DEEP=[2.4,1.05,.18],W=1.4,H=1.75,MID=1.8,OUT=2.4,IDLE=300;
/** what is seen through it from the other side */
export const REALM={earth:2,moon:0,sun:1,asgard:3,space:4,jotunheim:5,vanaheim:6};
export const group=new T.Group();
let hooks={toast:()=>{},rumble:()=>{},drop:()=>{},busy:()=>false,moved:()=>{}},clock=0,wait=0,idle=0,was=null;
export function init(h){hooks=h}
/** which world you are in: earth (up to the thin air), moon, sun, asgard, or space between them */
export const here=()=>Sp.S.mode>=3?Sp.S.on:Sp.S.mode===2?'space':'earth';
/** out in space you stay put and everything else moves: an end that floats there keeps its place among the stars in p */
function float(e){if(e.realm==='space'&&Sp.S.mode===2){e.x=pl.x+e.p.x-Sp.S.p.x;e.y=pl.y+e.p.y-Sp.S.p.y;e.z=pl.z+e.p.z-Sp.S.p.z}}
const fwd=a=>[Math.sin(a),-Math.cos(a)];
const vs=`varying vec2 vQ;varying vec3 vD;void main(){vQ=position.xy;vec4 w=modelMatrix*vec4(position,1.);vD=(w.xyz-cameraPosition)*mat3(modelMatrix);gl_Position=projectionMatrix*viewMatrix*w;}`;
const fs=`varying vec2 vQ;varying vec3 vD;uniform float uO,uT,uL,uS;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.28+n(p*4.3+3.)*.17;}
vec3 moon(vec3 d){float hz=.03+.05*fb(vec2(d.x*5.,2.));if(d.y<hz){vec2 p=d.xz/(hz+.012-d.y);float c=0.;for(int i=0;i<2;i++){vec2 q=p*(i==0?.35:1.1),g=floor(q),f=fract(q)-.5;float r=.12+.26*h(g+float(i)*9.),l=length(f);c+=smoothstep(r,r*.75,l)*-.10+smoothstep(.07,.0,abs(l-r))*.12*step(f.x,.1);}return vec3(.30,.29,.28)*(.55+.6*fb(p*1.7)+c)*(.75+.25*smoothstep(-.6,0.,d.y));}
 vec2 s=d.xy*70.,g=floor(s);float t=step(.965,h(g))*smoothstep(.32,.0,length(fract(s)-.5));vec3 c=vec3(1.1)*t;vec2 e=(d.xy-vec2(-.20,.44))/.15;float l=length(e);if(l<1.){float z=sqrt(max(0.,1.-l*l)),lit=clamp(dot(vec3(e,z),normalize(vec3(.8,.35,.45))),0.,1.);float la=smoothstep(.50,.60,fb(e*2.2+3.));vec3 k=mix(vec3(.02,.09,.32),vec3(.10,.17,.06),la);k=mix(k,vec3(.8),smoothstep(.52,.75,fb(e*3.1+uT*.01+9.)));c=k*lit*1.5+vec3(.1,.3,.8)*(1.-z)*lit;}else c+=vec3(.08,.25,.7)*exp(-(l-1.)*9.);return c;}
vec3 sun(vec3 d){float hz=.02;if(d.y<hz){vec2 p=d.xz/(hz+.02-d.y);float k=fb(p*.9+vec2(uT*.10,-uT*.07)),q=fb(p*2.6-uT*.15);return mix(vec3(.9,.10,.01),vec3(3.2,1.5,.25),smoothstep(.3,.75,k*.7+q*.35));}
 float a=fb(vec2(d.x*4.,d.y*2.2-uT*.25));float arch=smoothstep(.05,.0,abs(length(vec2(d.x*1.1-.12,d.y*1.0))-.42-.03*a));return mix(vec3(1.9,.62,.08),vec3(.35,.03,.01),clamp(d.y*1.6-a*.35,0.,1.))+vec3(2.4,.8,.12)*arch;}
vec3 city(vec3 d){float x=d.x/max(.2,-d.z),y=d.y/max(.2,-d.z);vec3 c=mix(vec3(.62,.20,.16),vec3(.035,.045,.16),smoothstep(0.,.75,y+.08*fb(vec2(x*3.,y*9.))));
 for(int i=0;i<3;i++){float f=float(i),w=7.5-f*1.9,X=x*w+f*3.7+20.,g=floor(X),u=fract(X),t=.10+(.16+.12*f)*h(vec2(g,f+1.))+.26*step(.80,h(vec2(g*3.1,f+4.)))*(1.-f*.3);if(y<t&&u>.03&&u<.97){vec2 q=vec2(u*(7.-f),y*w*(7.-f));float on=step(.52,h(floor(q)+g*7.+f*31.)),win=on*step(.28,fract(q.x))*step(fract(q.x),.80)*step(.30,fract(q.y))*step(fract(q.y),.78);c=mix(vec3(.13,.055,.085),vec3(.012,.012,.022),f*.5)+vec3(.85,.42,.13)*win*(.35+.35*f);}}
 if(y<.02){float z=clamp((.02-y)*3.,0.,1.);float l=exp(-abs(x)*7./(1.+z*6.));c=mix(vec3(.05,.03,.035),vec3(.012,.012,.016),z)+vec3(.8,.38,.12)*l*.35*(.4+.6*n(vec2(x*9.,9./(z+.12))));}return c;}
vec3 hall(vec3 d){float x=d.x/max(.2,-d.z),y=d.y/max(.2,-d.z);vec3 c=mix(vec3(1.05,.56,.22),vec3(.05,.07,.25),smoothstep(-.05,.62,y+.06*fb(vec2(x*3.,y*7.))));vec2 s=vec2(x,y)*46.,g=floor(s);c+=vec3(.9)*step(.93,h(g))*smoothstep(.35,.0,length(fract(s)-.5))*smoothstep(.2,.6,y);
 for(int i=0;i<3;i++){float f=float(i),w=6.-f*1.5,X=x*w+f*5.3+9.,k=floor(X),u=abs(fract(X)-.5),t=.08+.20*h(vec2(k,f+2.))+(i==0?.42*exp(-abs(x)*9.):0.);t+=(.5-u)*(.16+.1*h(vec2(k,f)));if(y<t&&u<.46){float v=step(.55,fract(y*w*4.))*step(.5,fract(X*4.));c=mix(vec3(.60,.42,.24),vec3(.20,.14,.10),f*.42)+vec3(1.,.6,.22)*v*.35+vec3(1.1,.7,.2)*smoothstep(.02,.0,t-y)*.7;}}
 if(y<.02){float z=clamp((.02-y)*3.,0.,1.),q=abs(abs(x)-.02-z*.55);c=mix(vec3(.55,.40,.26),vec3(.24,.18,.13),z)*(.8+.4*n(vec2(x*20.,9./(z+.12))))+vec3(.1,.9,1.)*smoothstep(.012+.02*z,.0,q)*.8;}return c;}
vec3 space(vec3 d){vec2 s=d.xy*60.,g=floor(s);vec3 c=vec3(.004,.005,.012)+vec3(1.3)*step(.95,h(g))*smoothstep(.34,.0,length(fract(s)-.5));c+=vec3(.10,.06,.22)*smoothstep(.45,.8,fb(d.xy*2.4+4.));vec2 e=(d.xy-vec2(.26,-.10))/.34;float l=length(e);if(l<1.){float z=sqrt(max(0.,1.-l*l)),lit=clamp(dot(vec3(e,z),normalize(vec3(-.7,.5,.45))),0.,1.);vec3 k=mix(vec3(.02,.09,.32),vec3(.10,.17,.06),smoothstep(.50,.60,fb(e*2.2+3.)));k=mix(k,vec3(.8),smoothstep(.52,.75,fb(e*3.1+uT*.01+9.)));c=k*lit*1.6+vec3(.1,.3,.8)*(1.-z)*lit;}else c+=vec3(.08,.25,.7)*exp(-(l-1.)*9.);return c;}
vec3 frost(vec3 d){float x=d.x/max(.2,-d.z),y=d.y/max(.2,-d.z);vec3 c=mix(vec3(.42,.52,.62),vec3(.045,.065,.10),smoothstep(0.,.8,y+.35*fb(vec2(x*2.+uT*.03,y*5.))));/* peaks, then dark towers of basalt with fires in them */
 float pk=.10+.26*fb(vec2(x*2.6+3.,1.))+.05*abs(fract(x*3.)-.5);if(y<pk)c=mix(vec3(.62,.72,.82),vec3(.20,.29,.40),smoothstep(.0,.16,pk-y+.06*fb(vec2(x*14.,y*9.))));
 for(int i=0;i<3;i++){float f=float(i),w=9.-f*2.4,X=x*w+f*4.1+13.,g=floor(X),u=fract(X),s=abs(x)+f*.05,t=(.02+.30*smoothstep(.08,.95,s)+.13*h(vec2(g,f+5.)))*(1.15-.18*f);if(y<t&&u>.02){vec2 q=vec2(u*3.,y*w*2.2);float on=step(.84,h(floor(q)+g*5.+f*17.))*step(.3,fract(q.x))*step(fract(q.x),.7)*step(.3,fract(q.y))*step(fract(q.y),.75);c=mix(vec3(.10,.135,.18),vec3(.022,.028,.042),f*.5)*(.75+.5*u)+vec3(.55,.62,.7)*smoothstep(.014,.0,t-y)*.5+vec3(1.5,.55,.12)*on;}}
 float ic=smoothstep(.16,.05,abs(x+.03*fb(vec2(y*6.,2.))))*step(y,.12);c=mix(c,vec3(.10,.62,.72)*(.6+.8*n(vec2(x*46.,y*7.))),ic*.9);if(y<.02){float z=clamp((.02-y)*3.,0.,1.);c=mix(c,mix(vec3(.42,.50,.58),vec3(.24,.28,.34),z)*(.7+.5*n(vec2(x*16.,8./(z+.12)))),smoothstep(.02,-.04,y));}
 vec2 q=mat2(.8,.6,-.6,.8)*d.xy*21.+vec2(uT*1.2,uT*3.1),g=floor(q),j=.7*vec2(h(g)-.5,h(g+7.)-.5);return c+vec3(.65)*smoothstep(.05+.10*h(g+5.),.02,length(fract(q)-.5+j))*step(.45,h(g+3.));}
vec3 vale(vec3 d){float x=d.x/max(.2,-d.z),y=d.y/max(.2,-d.z);vec3 c=mix(vec3(.50,.70,.86),vec3(.07,.21,.55),smoothstep(0.,.85,y));c=mix(c,vec3(.95),smoothstep(.52,.72,fb(vec2(x*1.7+uT*.02,y*4.5+3.)))*smoothstep(.12,.3,y)*.8);/* the cliffs with the twin falls, the woods, terraces, wheat, a road */
 float cl=.30+.05*x+.05*fb(vec2(x*4.,2.))+.02*n(vec2(x*30.,1.));if(y<cl){c=mix(vec3(.17,.17,.20),vec3(.34,.34,.38),n(vec2(x*22.,y*7.)));c=mix(c,vec3(.05,.12,.03),smoothstep(.05,.02,cl-y));for(int i=0;i<2;i++){float q=abs(x-.22-.17*float(i)-.01*n(vec2(y*9.,uT*.5)));c=mix(c,vec3(.92,.97,1.)*(.72+.4*n(vec2(x*60.,y*14.+uT*2.6))),smoothstep(.055,.035,q));}}
 float h1=.13+.07*fb(vec2(x*3.+5.,1.))+.03*n(vec2(x*38.,2.));if(y<h1)c=mix(vec3(.035,.10,.02),vec3(.14,.26,.05),n(vec2(x*34.,y*46.)));float h2=.06+.04*fb(vec2(x*2.+9.,4.));if(y<h2){float s=fract((h2-y)*34.);c=mix(vec3(.16,.30,.05),vec3(.27,.40,.07),n(vec2(x*9.,y*30.)))*(.7+.3*smoothstep(0.,.3,s));vec2 q=vec2(x*5.+.3,(y-.03)*16.);vec2 g=floor(q),f=fract(q)-.5;if(abs(f.x)<.26&&abs(f.y+.1)<.26-abs(f.x)*.5&&h(g)>.45)c=vec3(.62,.42,.13)*(.8+.4*n(q*9.));}
 if(y<.02){float z=clamp((.02-y)*3.,0.,1.),k=abs(x-.12*sin(z*4.+1.));c=mix(vec3(.72,.50,.15),vec3(.16,.32,.04),smoothstep(.10,.22,z+.05*n(vec2(x*9.,1.))));c*=.7+.6*n(vec2(x*26.,14./(z+.12)));c=mix(vec3(.46,.29,.16)*(.8+.4*n(vec2(x*30.,9./(z+.12)))),c,smoothstep(.02+.22*z,.05+.27*z,k));}
 /* the great oak on the left */float tr=abs(x+.62+.05*sin(y*6.))-.07-.10*smoothstep(.12,-.1,y);c=mix(c,vec3(.11,.07,.04)*(.6+.8*n(vec2(x*50.,y*5.))),smoothstep(.01,-.01,tr)*step(y,.62));float lf=fb(vec2(x*5.,y*5.+uT*.05))+.9*smoothstep(.75,.1,length(vec2((x+.55)*.8,(y-.72)*1.5)))-.95;return mix(c,mix(vec3(.10,.22,.02),vec3(.42,.58,.10),n(vec2(x*28.,y*28.))),smoothstep(-.02,.05,lf));}
void main(){float o=max(uO,.001);vec2 p=vQ/(vec2(${W.toFixed(2)},${H.toFixed(2)})*o);float r=length(p);float a=r>.05?atan(p.y,p.x):0.;
 float wob=n(vec2(a*2.5+uT*1.3,uT*.9+uS))*.5+n(vec2(a*6.-uT*2.1,uT*1.7+uS))*.5;float ed=1.+(wob-.5)*.10;if(r>1.42)discard;
 vec3 d=normalize(vD);if(d.z>0.)d.z=-d.z;/* a wide view, so that a whole landscape fits */d=normalize(vec3(d.xy*2.5,d.z-.05));/* ripples run out from the middle */float rp=sin(r*17.-uT*4.2)*.012*smoothstep(1.,.2,r);d=normalize(d+vec3(p*rp+(p*.10)*smoothstep(.7,1.,r),0.)+vec3(0.,.16,0.));
 vec3 c=uL<.5?moon(d)*.42:uL<1.5?sun(d)*vec3(.34,.20,.14):uL<2.5?city(d):uL<3.5?hall(d):uL<4.5?space(d):uL<5.5?frost(d):vale(d);c=mix(c,vec3(2.2,1.05,.22),smoothstep(.74,1.02,r)*.55);c=mix(vec3(3.4,2.1,.8),c,smoothstep(.55,1.,uO));
 float in_=smoothstep(ed+.01,ed-.03,r),ring=exp(-abs(r-ed)*26.),halo=exp(-max(r-ed,0.)*11.)*step(ed,r)*smoothstep(1.42,1.1,r);float st=smoothstep(.62,.95,n(vec2(a*9.+uT*3.2,r*7.-uT*2.)));
 vec3 g=vec3(3.6,2.0,.55)*ring*(.8+.9*st)+vec3(1.5,.62,.10)*halo*.75;float al=max(in_,clamp(ring,0.,1.))*smoothstep(0.,.15,uO);gl_FragColor=vec4(c*in_*smoothstep(0.,.15,uO)+g*smoothstep(0.,.3,uO),al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const geo=new T.PlaneGeometry(W*3,H*3);
const make=i=>{const u={uO:{value:0},uT:{value:0},uL:{value:0},uS:{value:i*31}},m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));m.visible=false;m.renderOrder=7;group.add(m);return{m,u,on:false,o:0,t:0,realm:'earth',x:0,y:0,z:0,yaw:0,look:0}};
export const ends=[make(0),make(1)];
/** a gate that always stands open in another realm and leads back to where you came from */
let gate=null;export function home(g){if(!gate){gate=make(2);ends.push(gate);gate.o=1}Object.assign(gate,{x:g.x,y:g.y,z:g.z,yaw:g.yaw,realm:g.realm,s:g.s,home:g.go,on:true,look:REALM.earth});gate.u.uL.value=REALM.earth;gate.m.rotation.y=-g.yaw;gate.m.scale.setScalar(g.s)}
export const open=()=>ends[0].on;
/** closes both ends */
export function close(){ends[0].on=ends[1].on=false}
/** the one who opened it shuts it, from either side: both ends fall in on themselves */
export function shut(){if(!open())return false;const w=here();close();for(const e of ends){if(e.home||e.realm!==w)continue;const d=Math.hypot(e.x-pl.x,e.z-pl.z);if(d>400)continue;const y=e.y+MID;for(let i=0;i<34;i++){const a=i/34*6.283,[fx,fz]=fwd(e.yaw),rx=-fz,rz=fx,c=Math.cos(a)*W,s=Math.sin(a)*H;F.puff(e.x+rx*c,y+s,e.z+rz*c,{n:1,v:.3,dir:[-rx*c*3.2,-s*3.2,-rz*c*3.2],life:.38,size:.09,c:GOLD,a:1,add:1,shape:2})}F.puff(e.x,y,e.z,{n:1,v:0,life:.3,size:2.2,c:DEEP,a:.6,add:1});Sfx.at('magic',e.x,y,e.z,.5,60,.55);Sfx.at('air',e.x,y,e.z,.4,60,.6)}hooks.rumble(.5,.4,200);hooks.toast('The portal is closed.');return true}
/** a spot in the open air or in space, straight ahead at your own height */
export function airSpot(yaw=pl.yaw){for(const D of[7,5,3.8])for(const t of[0,.4,-.4,.8,-.8,1.3,-1.3,1.9,-1.9,2.5,-2.5,3.14]){const a=yaw+t,[x,z]=fwd(a),X=pl.x+x*D,Z=pl.z+z*D;let y=pl.y-.8;if(Sp.S.mode===3)y=Math.max(y,Sp.ground(X,Z));else if(Sp.S.mode!==2){let ok=true;for(const k of[.4,.7,1])for(const s of k===1?[0,-.95,.95]:[0]){const X=pl.x+x*D*k-z*s,Z=pl.z+z*D*k+x*s,L=K.solidsAt(X,Z);if(K.groundAt(X,Z,pl.y+.8,L)>y+.9||!K.clear(X,pl.y,Z,L))ok=false}if(!ok)continue;y=Math.max(y,K.groundAt(X,Z,pl.y+.8,K.solidsAt(X,Z)))}return{x:X,y,z:Z,yaw:a,air:true}}return null}
/** a clear, level spot for a portal near you, best straight ahead; yaw is the way you look at it */
export function spot(yaw=pl.yaw,far=[5.2,3.8]){for(const D of far)for(const t of[0,.4,-.4,.8,-.8,1.3,-1.3,1.9,-1.9,2.5,-2.5,3.14]){const a=yaw+t,[x,z]=fwd(a);if(Sp.S.mode===3){const X=pl.x+x*D,Z=pl.z+z*D;return{x:X,y:Sp.ground(X,Z),z:Z,yaw:a}}
  let ok=true,y=pl.y;for(const k of[.4,.7,1])if(ok)for(const s of k===1?[0,-.95,.95]:[0]){const X=pl.x+x*D*k-z*s,Z=pl.z+z*D*k+x*s,L=K.solidsAt(X,Z),g=K.groundAt(X,Z,pl.y+.8,L);if(!(Math.abs(g-pl.y)<1)||K.wet(X,Z)&&g<.5||!K.clear(X,g,Z,L)){ok=false;break}if(k===1&&!s)y=g}
  if(ok)return{x:pl.x+x*D,y,z:pl.z+z*D,yaw:a}}return null}
function set(e,s,realm,look){Object.assign(e,{air:false},s,{realm,look,on:true,o:0,t:0,was:null});e.p=realm==='space'?{x:Sp.S.p.x+s.x-pl.x,y:Sp.S.p.y+s.y-pl.y,z:Sp.S.p.z+s.z-pl.z}:null;e.u.uL.value=look;e.m.rotation.y=-s.yaw}
/** the arrow has arrived: open the near end at s; to = {realm, name, go()} where go() puts you there */
export function start(s,to){const e=ends[0];ends[1].on=false;set(e,s,here()||'earth',REALM[to.realm]);e.to=to;e.known=true;ends[1].known=false;idle=0;was=null;const y=s.y+MID;Sfx.at('magic',s.x,y,s.z,.6,60,.7);Sfx.at('boom',s.x,y,s.z,.2,60,1.5);if(!s.air)F.ring(s.x,s.y+.1,s.z,5,{c:DEEP,life:.6});F.ring(s.x,y,s.z,3.4,{ry:-s.yaw,rx:Math.PI/2,c:DEEP,life:.4});F.puff(s.x,y,s.z,{n:46,v:7,life:.8,size:.12,c:GOLD,a:1,add:1,drag:2,shape:2});F.puff(s.x,y,s.z,{n:1,v:0,life:.2,size:3,c:DEEP,a:.6,add:1});st.shake=Math.max(st.shake,.22);hooks.rumble(.7,.8,260);hooks.toast('The way to '+to.name+' is open. '+(s.air?'Fly through it.':'Any hero can walk through it and back.'))}
let veil=null;function flash(){if(!veil){veil=document.createElement('div');veil.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:0;z-index:3;background:radial-gradient(circle,#fff3cf,#f0b24a 55%,#7a3c08)';document.body.append(veil)}veil.animate?.([{opacity:1},{opacity:0}],{duration:650,easing:'ease-out'})}
/** step out in front of an end that is already there */
function out(e){if(e.realm==='space'){const [x,z]=fwd(e.yaw);Sp.drift(e.p.x-x*OUT,e.p.y+.8,e.p.z-z*OUT,e.yaw+Math.PI);float(e);return}const [x,z]=fwd(e.yaw),X=e.x-x*OUT,Z=e.z-z*OUT;hooks.drop(X,Z,e.y+(e.air?.8:.02),e.yaw+Math.PI,e.realm);/* a door high in the air: fliers fly on */if(e.air&&cur().fly){pl.fly=true;pl.ground=false}}
function travel(i){const from=ends[i],to=ends[1-i];if(!from.home&&to.known&&to.realm==='space'&&!spacer()){wait=2;hooks.toast('Open space lies behind it. Only Atlas, Thor and Odin can go there.');return}if(st.hold)hooks.letGo?.();flash();if(from.home){Sfx.cue('magic',.4,.9);Sfx.cue('air',.4,.6);hooks.rumble(.8,.6,300);from.home();pl.vx=pl.vy=pl.vz=0;wait=.6;was=null;hooks.moved();return}Sfx.cue('magic',.4,.9);Sfx.cue('air',.4,.6);hooks.rumble(.8,.6,300);
 /* on Earth the far end stays where it is. On the Moon and the Sun, and the first time anywhere, it is made where you come out */
 if(to.known&&['earth','asgard','jotunheim','vanaheim','space'].includes(to.realm))out(to);else{const look=to.known?to.look:REALM[from.realm];to.known?Sp.land(to.realm):from.to.go();const y=pl.yaw,s=spot(y+Math.PI,[OUT,3.4])||{x:pl.x-Math.sin(y)*OUT,y:pl.y,z:pl.z+Math.cos(y)*OUT,yaw:y+Math.PI};pl.yaw=pl.face=s.yaw+Math.PI;set(to,s,here(),look);to.o=1}
 to.known=true;pl.pitch=0;pl.vx=pl.vy=pl.vz=0;wait=.6;was=null;idle=0;hooks.moved();const [x,z]=fwd(to.yaw);F.puff(pl.x+x,pl.y+1.1,pl.z+z,{n:30,v:4,dir:[-x*4,1,-z*4],life:.8,size:.1,c:GOLD,a:1,add:1,drag:1.6,shape:2})}
/** one frame: the picture, the sparks, and whether you have just gone through */
export function step(dt){clock+=dt;wait=Math.max(0,wait-dt);const w=here();if(open()&&(hooks.busy()||(idle+=dt)>IDLE))close();
 for(const e of ends){float(e);e.t+=dt;e.o=clamp(e.o+(e.on?dt*1.9:-dt*2.6),0,1);const k=e.o;e.u.uO.value=k<=0?0:e.on?1-Math.pow(1-k,3)+Math.sin(k*3.14159)*.12:k*k;e.u.uT.value=clock;const d=Math.hypot(e.x-pl.x,e.z-pl.z),big=e.s||1;e.m.visible=e.o>0&&w===e.realm&&(w==='earth'||d<900)&&(!e.home||pl.x>1500);if(!e.m.visible)continue;e.m.position.set(e.x,e.y+MID*big,e.z);
  if(d<70&&e.on)for(let q=dt*46;q>0;q--)if(Math.random()<q){const a=Math.random()*6.283,[fx,fz]=fwd(e.yaw),rx=-fz,rz=fx,c=Math.cos(a)*W*1.04*big,s=Math.sin(a)*H*1.04*big,v=1.6+Math.random()*2;F.puff(e.x+rx*c,e.y+MID*big+s,e.z+rz*c,{n:1,v:.5,dir:[-rx*Math.sin(a)*v,Math.cos(a)*v,-rz*Math.sin(a)*v],life:.7,size:.055+Math.random()*.05,c:GOLD,a:1,add:1,g:3,shape:2})}}
 if(!w||pl.ride||pl.up){was=null;return}const p=[pl.x,pl.y,pl.z];/* what counts is how you moved past each end, for in space it is the end that moves */if(!was)for(const e of ends)e.was=null;if(!wait)for(const [i,e]of ends.entries()){const was=e.was;e.was=[p[0]-e.x,p[1]-e.y,p[2]-e.z];if(!was||!e.on||e.realm!==w||e.o<.6)continue;const [x,z]=fwd(e.yaw),q=e.was,a=was[0]*x+was[2]*z,b=q[0]*x+q[2]*z;if(a*b>0||a===b)continue;const t=a/(a-b),X=was[0]+(q[0]-was[0])*t,Z=was[2]+(q[2]-was[2])*t,Y=was[1]+(q[1]-was[1])*t+1-MID*(e.s||1),big=e.s||1;if(Math.hypot(X,Z)<W*.95*big&&Math.abs(Y)<H*big+.5&&Math.hypot(q[0]-was[0],q[2]-was[2])<40){travel(i);return}}
 was=p}
