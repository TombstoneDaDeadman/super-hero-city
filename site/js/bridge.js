// The Atlas bridge fight, the first playable piece of the story. The words and numbers are in bridge-data.js.
// Every wave is a checkpoint: whoever is knocked out starts that wave again and keeps what was won before.
import * as T from 'three';
import {Builder,C,clamp,lerp} from './util.js';
import * as P from './plan.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as Fd from './field.js';
import * as Sfx from './sound.js';
import * as Pe from './people.js';
import * as Pr from './props.js';
import * as Ut from './utgar.js';
import * as Beast from './beast.js';
import {outdoor} from './shaders.js';
import * as Wa from './water.js';
import {gar,meld,absorb,smoulder,ash,hand,pose,shove} from './gar.js';
import * as Th from './thugs.js';
import * as Mi from './missions.js';
import * as Tf from './thorfoe.js';
import {act as arms} from './figure.js';
import * as We from './weather.js';
import {U} from './shaders.js';
import {TUNE as N,SAY,GOAL,UPGRADES,KEYS} from './bridge-data.js';
const {M,foe,trooper,wait,alive,say,hurt,shootAt,group,bolts,drop}=Mi,{pl}=K,{foes}=H,R=(a,b)=>a+Math.random()*(b-a),V=T.Vector3;
// ---- what the story remembers, apart from the best times of free play ----
const KEY='shc-story';export const story={v:1,bridge:null};try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s?.v===1)Object.assign(story,s)}catch{}
/** a fight that was cut short because the page went away: which wave, and how long it had taken. Leaving or winning clears it */
export const saved=()=>{const a=story.at;return a&&a.wave>1&&Date.now()-a.when<36e5?a:null};let resume=false,only=0;export const again=()=>{resume=true};
/** the next start goes straight to the stranger */
export const skip=(n=7)=>{only=n};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(story))}catch{}};
/** the state of this attempt; tests look at it too */
export const S={wave:0,brute:null,beast:null,stats:null,D:null,zone:0,thor:null,lost:false};
const tick=()=>Mi.tick,pose_=(f,dt,m,u=0)=>pose(f,dt,m,u,0);
const talk=k=>{M.talk={who:SAY[k][0],text:SAY[k][1],t:Math.max(2.6,SAY[k][1].length*.062)}};
// ---- the tear ----
const TEAR=`varying vec2 q;uniform float uT,uO;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float y=q.y,x=q.x+(n(vec2(y*4.,1.))-.5)*.34+(n(vec2(y*13.,3.))-.5)*.12;float w=uO*.46*sqrt(max(0.,1.-y*y))*(.65+.7*n(vec2(y*5.+9.,uT*.25)));float d=abs(x)-w;float in_=smoothstep(.02,-.05,d);float rim=exp(-abs(d)*22.)*step(abs(y),.995);float glow=exp(-max(d,0.)*5.5)*(1.-y*y);
 float f=n(vec2(x*5.,y*7.-uT*.9))*.6+n(vec2(x*13.,y*17.-uT*1.7))*.4;vec3 c=mix(vec3(.012,.002,.004),vec3(1.5,.14,.03),smoothstep(.45,.95,f))*in_+vec3(8.,1.7,.35)*rim*(.6+.6*f)+vec3(.8,.07,.03)*glow*.55*(1.-in_);float a=clamp(in_*.96+rim+glow*.22,0.,1.)*step(.01,uO);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`;
function tear(w,h){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{uT:{value:0},uO:{value:0}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:TEAR}));m.renderOrder=6;return m}
// ---- things on the deck ----
const L_=3.7;let segG=null;const seg=()=>segG||=(()=>{const b=new Builder(),c=C('#a39c90'),y=C('#c9971f');b.box(-.42,0,-L_/2,.42,.28,L_/2,c,1,0,'');b.box(-.26,.28,-L_/2,.26,.62,L_/2,c,1,0,'');b.box(-.17,.62,-L_/2,.17,1.12,L_/2,c,1,0,'');for(const s of[-1,1])b.box(-.18,.86,s*(L_/2-.5)-.28,.18,1.0,s*(L_/2-.5)+.28,y,5,0,'');return b.geo()})();
let clubG=null;const club=()=>clubG||=(()=>{const b=new Builder(),c=C('#a39c90'),s=C('#5b5148');b.box(-.55,-5.2,-.42,.55,5.2,.42,c,1,0,'');b.box(-.36,-5.2,-.75,.36,5.2,.75,c,1,0,'');for(let i=0;i<7;i++){const a=i*1.3;b.beam([Math.cos(a)*.3,5,Math.sin(a)*.4],[Math.cos(a)*.8,6.4+Math.sin(i*7)*.5,Math.sin(a)*.9],.09,s,5)}return b.geo()})();
let hangers=null,pet=null,prepared=null;/* made once and kept, so that playing it again costs nothing */
function hanger(){const b=new Builder(),s=C('#3f5f6b'),r=C('#6e3a22'),o=C('#c9971f');b.box(-.5,0,-.5,.5,.18,.5,s,5,0,'');b.beam([0,.1,0],[.18,2.4,0],.34,r,5);b.beam([.18,2.4,0],[-.1,4.6,0],.3,s,5);b.box(-.7,.18,-.09,.7,.9,.09,o,5,0,'');b.beam([-.5,.2,0],[.1,2.3,0],.1,s,5);b.beam([.5,.2,0],[.2,2.3,0],.1,s,5);const m=new T.Mesh(b.geo(),outdoor);m.castShadow=true;return m}
let crackT=null;function crack(x,y,z,r){crackT||=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.strokeStyle='#000';g.lineCap='round';for(let i=0;i<11;i++){let a=i*.571+Math.random()*.4,X=128,Y=128;for(let k=0;k<7;k++){g.lineWidth=Math.max(.8,6-k);g.beginPath();g.moveTo(X,Y);a+=(Math.random()-.5)*.9;X+=Math.cos(a)*18;Y+=Math.sin(a)*18;g.lineTo(X,Y);g.stroke()}}const t=new T.CanvasTexture(c);return t})();const m=new T.Mesh(new T.PlaneGeometry(r*2,r*2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:crackT,transparent:true,depthWrite:false,color:0,polygonOffset:true,polygonOffsetFactor:-3,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}));m.position.set(x,y+.03,z);m.rotation.y=R(0,6);group.add(m);return m}
// ---- the whole fight ----
/** set it up, play it, and take everything away again, whichever way it ends */
export function* play(){
 const D={bz:P.S[P.TRANSIT.bridgeJ].z,made:[],cast:[],cracks:[],worker:null,cops:[],deck:N.deck.max,flow:0};D.y=P.G(P.ax(7)-P.ROAD-4,D.bz)+9.5;D.lane=[D.bz-4.7,D.bz+4.7];D.ends=[N.west-4,N.tear+3];S.D=D;S.brute=S.beast=S.thor=null;S.lost=false;S.wave=0;S.zone=510;
 S.stats={combat:0,waiting:0,unseen:0,released:0,launched:0,bowled:0,over:0,retries:0,perfect:0,signature:0};M.unseen=M.launched=M.bowled=M.over=0;Fd.S.perfects=Fd.S.releases=0;ash.length=0;
 const keys=H.HERO.power.keys;H.HERO.power.keys=KEYS;Fd.S.upgrade=story.bridge?.upgrade||null;Fd.start(0);const hooks=Mi.hook();hooks.kit?.();
 try{yield* run(D,hooks)}finally{H.st.still=false;arms.story=null;pl.gone=false;M.dim=null;Tf.calm();Tf.away(S.thor);S.thor=null;light(D);H.HERO.power.keys=keys;hooks.kit?.();Fd.stop();Fd.S.upgrade=null;pl.far=0;if(H.st.hold&&D.made.includes(H.st.hold))H.press('tri');for(const b of D.made)b.gone=true;for(const p of D.cast)p.act=null,p.on=false;S.beast=null;if(pet?.g.parent===group)pet.g.removeFromParent();Pe.evacuate();Pe.focus();Pr.shutOff();M.how=M.pipName=M.deck=null;if(D.bus)D.bus.removeFromParent();delete story.at;save();S.brute=null;for(const c of D.cracks){c.geometry.dispose();c.material.dispose()}if(D.tear){D.tear.geometry.dispose();D.tear.material.dispose()}ash.length=0;setTimeout(()=>{if(!M.on)Ut.rest()},0);M.roll=0}}
function car(D,x,z,k,col,yaw){const o=Pr.oneCar(k,col),b=B.spareCar({geo:o.geometry,mat:o.material,k,x,y:D.y+.02,z:D.bz+z,r:yaw,col:new T.Color(...col)});D.made.push(b);return b}
function dress(D){const col=()=>[[.5,.05,.04],[.7,.71,.72],[.05,.06,.08],[.08,.16,.34],[.62,.5,.2],[.2,.24,.22]][Math.floor(Math.random()*6)];
 for(const [x,z,k,y] of[[456,3.6,0,1.45],[484,-3.7,1,1.7],[497,3.9,0,1.2],[507,-4.2,0,1.9],[519,3.4,2,1.5],[530,-3.6,0,1.1],[541,3.9,1,1.8],[552,-3.9,0,1.55],[561,3.7,0,2.0]])car(D,x,z,k,col(),y);
 for(let x=488;x<566;x+=L_+2.6)D.made.push(B.spare(seg(),outdoor,900,'barrier','barrier',x,D.y+.01,D.bz,Math.PI/2));
 /* they were on the bridge when it opened: running for the city, one after the other */
 for(const [x,z,wait] of[[463,-4.8,.1],[460,2.2,.7],[457,-2.2,0],[452,5.1,1.5],[449,.6,.4],[446,-4.6,.9],[443,4.2,0],[439,-2.2,.3]]){const p=Pe.cast(x,D.bz+z,wait>.5?1.4:-1.57,wait>.5?3:0);if(p){p.act.y=D.y;p.y=D.y;p.go={wait,v:4.2+Math.random()*1.6};D.cast.push(p)}}
 const w=Pe.call('worker',452,D.bz+5.4,1.57);if(w){w.act.y=w.y=D.y;D.worker={p:w,to:null,wave:0}}
 /* the police at the foot of the ramp, and nobody drives in any more */const fx=P.ax(6)+P.ROAD;for(const [x,z,r] of[[fx-3,-10.5,.5],[fx-2,10.5,2.6]]){const o=Pr.oneCar(0,[.75,.78,.82]),b=B.spareCar({geo:o.geometry,mat:o.material,k:0,x,y:P.G(x,D.bz+z)+.02,z:D.bz+z,r,col:new T.Color(.75,.78,.82)});D.made.push(b);D.cops.push(b);const c=Pe.call('police',x-2.6,D.bz+z*.72,z<0?2.2:.9,17);if(c)D.cast.push(c)}
 Pe.evacuate(470,D.bz,95);Pr.shutOff(430,D.bz,190);
 D.tear=tear(13,27);D.tear.position.set(N.tear,D.y+11.5,D.bz);D.tear.rotation.y=Math.PI/2;group.add(D.tear);D.open=.10}
/** how high the road is at x: the deck, the ramp, the street */
const road=(D,x)=>{const a=P.ax(6)+P.ROAD+3,b=P.ax(7)-P.ROAD-4;return x>=b?D.y:x>a?lerp(P.G(a,D.bz),D.y,(x-a)/(b-a)):P.G(x,D.bz)};
/** those who run off the bridge, the worker, the lights of the police cars */
function people(D,dt){const foot=P.ax(6)+P.ROAD+1;
 for(let i=D.cast.length;i--;){const p=D.cast[i],g=p.go;if(!g||!p.act)continue;if((g.wait-=dt)>0)continue;p.act.pose=0;p.act.v=g.v;p.yaw+=Math.atan2(Math.sin(-Math.PI/2-p.yaw),Math.cos(-Math.PI/2-p.yaw))*Math.min(1,dt*7);if(Math.cos(p.yaw+Math.PI/2)>.5)p.x-=g.v*dt;p.act.y=road(D,p.x);if(g.end){if(p.x<g.end){p.act=null;p.on=false;D.cast.splice(i,1)}}else if(p.x<foot){/* down in the street, and on with the others */p.go=null;p.act.v=0;p.act.y=undefined;Pe.letGo(p,16);D.cast.splice(i,1)}}
 const w=D.worker;if(w?.p.act){const p=w.p;let v=0,face=Math.atan2(pl.x-p.x,-(pl.z-p.z));if(w.to){const x=w.to[0]-p.x,z=w.to[1]-p.z,l=Math.hypot(x,z);if(l>.3){v=Math.min(5.4,1.6+l*2);face=Math.atan2(x,-z);p.x+=x/l*Math.min(l,v*dt);p.z+=z/l*Math.min(l,v*dt)}else if(w.off){p.act=null;p.on=false;D.worker=null;return}}w.wave-=dt;p.act.y=road(D,p.x);p.act.v=v;p.act.pose=v?0:w.pose!=null?w.pose:w.wave>0?17:0;const a=face-p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*8)}
 for(const b of D.cops)if(!b.gone&&!b.held&&Math.abs(b.p.y-P.G(b.p.x,b.p.z))<2)for(const s of[-1,1])if(Math.random()<dt*26&&Math.sin(M.time*13+s*1.57+b.p.z)>0)F.puff(b.p.x+s*.35,b.p.y+1.52,b.p.z,{n:1,v:0,r:0,life:.12,size:.42,c:s<0?[6,.3,.3]:[.4,.8,7],a:.8,add:1});
 if(D.cops.length&&S.wave<6&&(D.sir=(D.sir||0)-dt)<0){D.sir=7;Sfx.at('siren',foot,10,D.bz,.22,260)}
 const b=D.bus;if(b){const q=b.userData;if(q.go){q.v=Math.min(17,q.v+dt*5);b.position.x-=q.v*dt}const x=b.position.x;b.position.y=road(D,x);b.rotation.z=Math.atan2(road(D,x+4)-road(D,x-4),8);b.visible=x>P.ax(6)-40;if(!q.go&&Math.sin(M.time*7)>0)for(const e of[-5.35,5.35])for(const s of[-1,1])if(Math.random()<dt*20)F.puff(x+e,b.position.y+1.1+Math.sin(b.rotation.z)*e,b.position.z+s*1.05,{n:1,v:0,r:0,life:.14,size:.45,c:[6,2.6,.3],a:.8,add:1})}}
/** the last bus: city blue and cream, people behind the windows */
let busM=null;function bus(){if(busM)return busM;const b=new Builder(),A=C('#24506f'),Cc=C('#d9d2c0'),K_=C('#15181c'),Gl=C('#1c2a33'),L=5.6,W=1.25;b.box(-L,.35,-W,L,1.25,W,A,5);b.box(-L,1.25,-W,L,1.36,W,Cc,5);b.box(-L,2.35,-W,L,3.0,W,Cc,5);b.box(-L+.12,1.36,-W+.06,L-.12,2.35,W-.06,Gl,5);b.box(-L+1,3.0,-.8,L-2.6,3.22,.8,Cc,5);
 for(let x=-L;x<=L+.01;x+=L/4)for(const s of[-1,1])b.box(x-.06,1.36,s*W-.05,x+.06,2.35,s*W+.03*s,Cc,5);
 /* west is the front */b.box(-L-.04,1.5,-W+.15,-L+.1,2.75,W-.15,Gl,5);b.box(-L-.06,2.62,-.8,-L+.1,2.9,.8,C('#ffb43c'),10,4);for(const s of[-1,1]){b.box(-L-.05,.7,s*.8-.18,-L+.1,.92,s*.8+.18,C('#fff2d6'),10,4);b.box(L-.1,.8,s*.95-.12,L+.05,1.1,s*.95+.12,C('#d8281a'),10,3)}b.box(L-.1,1.5,-W+.3,L+.04,2.3,W-.3,Gl,5);
 /* the people in it */for(let x=-4.6;x<5;x+=.78)for(const s of[-1,1]){const t=.06*Math.sin(x*9+s),c=C(['#7a3f2c','#3f5a7a','#8a7a4c','#4c6b4a','#6b3f5c'][Math.floor(Math.abs(x*7+s*3))%5]),k=C(['#c99b7a','#8a5a3c','#5a3826','#e0b594'][Math.floor(Math.abs(x*5+s))%4]);b.box(x-.2,1.38,s*(W-.03)-.02,x+.2,1.72+t,s*(W-.03)+.02,c,3);b.box(x-.10,1.72+t,s*(W-.03)-.02,x+.10,1.98+t,s*(W-.03)+.02,k,3)}
 const m=new T.Mesh(b.geo(),outdoor);m.castShadow=m.receiveShadow=true;
 const tyre=new T.CylinderGeometry(.52,.52,.32,28).rotateX(Math.PI/2),rim=new T.CylinderGeometry(.30,.33,.34,20).rotateX(Math.PI/2),tm=new T.MeshStandardMaterial({color:'#121315',roughness:.9}),rm=new T.MeshStandardMaterial({color:'#9a9fa4',roughness:.35,metalness:.7});for(const x of[-3.7,3.6])for(const s of[-1,1])for(const [g,q] of[[tyre,tm],[rim,rm]]){const w=new T.Mesh(g,q);w.position.set(x,.52,s*(W-.14));m.add(w)}
 return busM=m}
const BUS=426;function busHere(D){if(D.bus)return;const m=D.bus=bus();m.userData={go:false,v:0,keep:1};m.position.set(BUS,D.y,D.bz-3.4);m.rotation.set(0,0,0);group.add(m)}
/** the moment it opens for good: the whole waterfront runs. Seen from the street at the foot of the ramp */
function* runForIt(D){const x=P.ax(6)-4,z=D.bz;Pe.focus(x+6,z);yield;yield;Pe.evacuate(430,z,235);for(let i=0;i<18;i++){const u=x+16-i*1.5+R(-2,2);let s=((i*7)%18-8.5)*1.05;if(Math.abs(s-3.4)<1.3)s-=2.8;const p=Pe.cast(u,z+s,-1.57+R(-.3,.3),0);if(p){p.act.y=p.y=road(D,u);p.go={wait:R(0,.5)+i*.07,v:4.1+R(0,1.7),end:x-34};D.cast.push(p)}}Sfx.at('siren',x,8,z,.4,260);let t=0;while((t+=tick())<.9)yield;const y=P.G(x-13,z+3);for(t=0;(t+=tick())<4.2;){M.cine={p:[x-14+t*.45,y+1.75+t*.12,z+3.4],l:[x+40,y+5.6,z-1.5]};yield}M.cine=null;Pe.focus()}
/** how many are out, on the bar at the bottom */
const share=(D,v)=>{D.out=Math.max(D.out||0,v);M.deck={v:D.out,name:'Evacuated '+Math.round(D.out*100)+'%'}};
/** what goes on all the time, whatever the wave */
function always(D){const dt=tick(),big=S.brute&&!S.brute.gone&&foes.includes(S.brute);pl.far=lerp(pl.far,big?7:foes.some(f=>f.H&&!f.dead)?2.6:0,1-Math.exp(-dt*1.8));const s=S.stats,n=foes.filter(f=>!f.dead).length;if(n)s.combat+=dt;else if(!D.busy)s.waiting+=dt;if(M.talk&&(M.talk.t-=dt)<=0)M.talk=null;smoulder(dt);if(D.wild)Tf.weather(D,S.thor,dt);if(D.black){/* no window, no lamp */if(U.uLit.value>.001)D.lit=U.uLit.value;if(U.uNight.value>.001)D.nite=U.uNight.value;U.uLit.value=U.uNight.value=0;We.now.dark=1;M.dim=lerp(M.dim??1,.62,1-Math.exp(-dt*9))}else if(D.lit!=null||D.nite!=null)light(D);else if(M.dim)M.dim=M.dim>.995?null:lerp(M.dim,1,1-Math.exp(-dt*1.6))
 if(D.tear){const u=D.tear.material.uniforms;u.uT.value+=dt;u.uO.value=lerp(u.uO.value,D.open,1-Math.exp(-dt*2.2));if(u.uO.value>.3&&Math.random()<dt*22)F.puff(N.tear-.5,D.y+R(1,22),D.bz+R(-2.5,2.5),{n:1,v:1,dir:[-3,1,0],life:1.4,size:.14,c:[7,1.4,.25],a:.9,add:1})}
 /* he may go down and fetch a car; nobody carries him back. Only a word, once he has been down there a while */D.below=pl.y<D.y-4?(D.below||0)+dt:0;if(D.below>14){D.below=-30;Mi.hook().toast('The fight is up on the bridge. Fly back when you are ready.')}
 people(D,dt)
 if(Ut.ready())ready(D);animal(D,dt)}
/** bodies for the horned ones, one per frame during the first waves, and then once through the graphics card out of sight; only the first time */
function ready(D){Tf.load();if(prepared){if(!D.wait)D.wait=prepared.then(()=>{D.done=true});return}const L=D.spare||=[];if(L.length<6){L.push(Ut.utgar(L.length<5?'mid':'big',1));return}const g=new T.Group(),h=Mi.hook(),c=pet?.g,to=c?.parent;g.visible=false;for(const q of L)g.add(q);if(c)g.add(c);const back=()=>{for(const q of L)Ut.away(q);if(c&&c.parent===g){if(M.on&&S.D===D&&to)to.add(c);else g.remove(c)}};prepared=(h.warm?.(g)||Promise.resolve()).catch(()=>{}).then(back)}
/** the war lizard. It crashes through and hides behind him (run, hide), leaps into the river (off, leap, swim, river), and when he needs it
 *  comes back up over the rail and goes for the big one (up, ram, bite), then back into the water */
const FALL=22;
function animal(D,dt){const b=S.beast;if(!b)return;const p=b.p,c=D.bc,f=S.brute;let v=0,yaw=b.yaw,pitch=0,turn=3.4,o={};c.t=(c.t||0)+dt;const to=n=>{c.st=n;c.t=0},wy=Wa.waterY(p.x,p.z),run=(X,Z,m)=>{const l=Math.hypot(X,Z);v=m;yaw=Math.atan2(X,-Z);p.x+=Math.sin(b.yaw)*v*dt;p.z-=Math.cos(b.yaw)*v*dt;if(Math.random()<dt*14)F.dust(p.x+R(-2,2),D.y,p.z,.8);for(const q of B.bodies)if(!q.held&&Math.hypot(q.p.x-p.x,q.p.z-p.z)<4.2&&Math.abs(q.p.y-D.y)<4){if(q.sleep)B.wake({body:q});q.v.set(Math.sin(b.yaw)*9+R(-3,3),6,(q.p.z>p.z?1:-1)*7)}return l};
 b.g.visible=c.st!=='river';if(!b.g.visible)return;
 if(c.st==='run'){const X=c.to[0]-p.x,Z=c.to[1]-p.z,l=run(X,Z,Math.min(N.beast.run,Math.hypot(X,Z)*2.4+2));if(l<3.4)to('hide');o={jaw:.6};p.y=D.y}
 else if(c.st==='hide'){/* on the far side of him from the tear, only for as long as it takes to see that he means well */const far=clamp(pl.x-13,N.west-14,N.east-16),l=far-p.x;yaw=Math.PI/2+.12;if(Math.abs(l)>3.2||c.go){c.go=Math.abs(l)>1;v=Math.sign(l)*Math.min(5,Math.abs(l)*1.4);p.x+=v*dt}p.z=lerp(p.z,D.bz+2.6,1-Math.exp(-dt*1.6));p.y=D.y;o={low:1,fear:1,jaw:c.hiss>0?.9:0,flare:c.hiss>0?1:0}}
 else if(c.st==='off'&&!(K.wet(p.x-7,D.bz+8)&&K.wet(p.x-7,D.bz+24))&&p.x<N.east-10){/* first to where the river is under the bridge */const X=p.x+14-p.x;run(X,(D.bz-1-p.z)*2,13);p.y=D.y;c.t=0;o={jaw:.4}}
 else if(c.st==='off'){/* turns to the rail and goes */const d=Math.atan2(Math.sin(Math.PI-b.yaw),Math.cos(Math.PI-b.yaw));yaw=Math.PI;turn=6;o={low:.7,jaw:.3};p.y=D.y;p.z=lerp(p.z,D.bz-1,1-Math.exp(-dt*3));if(Math.abs(d)<.18||c.t>1.6){to('leap');c.vy=10.5;c.vz=11;c.over=0;Sfx.at('boom',p.x,D.y,p.z,.4,90,1.3);F.dust(p.x,D.y,p.z,3);H.st.shake=Math.max(H.st.shake,.5)}}
 else if(c.st==='leap'){yaw=Math.PI;c.vy-=FALL*dt;p.y+=c.vy*dt;p.z+=c.vz*dt;pitch=clamp(Math.atan2(c.vy,c.vz),-1.1,.7);v=9;o={jaw:.3};if(c.vy<0&&p.y<wy-.6){for(let i=-2;i<3;i++)Wa.splash(p.x+R(-1.5,1.5),p.z+i*1.5,18,2.4);Sfx.at('splash',p.x,wy,p.z,.8,140,.6);to('swim')}}
 else if(c.st==='swim'){yaw=c.end?Math.PI/2+.5:Math.PI*.72;turn=1.6;v=c.end?3.4:6;p.x+=Math.sin(b.yaw)*v*dt;p.z-=Math.cos(b.yaw)*v*dt;const deep=c.end?N.beast.float:N.beast.float+Math.max(0,c.t-3)*1.4;p.y=lerp(p.y,wy-deep,1-Math.exp(-dt*2.4));o={jaw:0};if(Math.random()<dt*8&&c.t<4.5)Wa.disturb(p.x,p.z,3,.5);if(!c.end&&c.t>6)to('river')}
 else if(c.st==='up'){/* out of the water and over the rail */yaw=0;b.yaw=0;c.vy-=FALL*dt;p.y+=c.vy*dt;p.z+=c.vz*dt;pitch=clamp(Math.atan2(c.vy,-c.vz)*.8,-.6,1.15);v=8;o={jaw:1,flare:1};if(c.t<.7&&Math.random()<dt*60)F.puff(p.x+R(-2,2),p.y,p.z+R(-2,2),{n:3,v:4,life:.8,size:.28,c:[.6,.8,.95],a:.6,drag:1});if(c.vy<0&&p.y<=D.y){p.y=D.y;to('ram');H.st.shake=1;F.dust(p.x,D.y,p.z,4);F.ring(p.x,D.y+.2,p.z,10,{c:[1.4,1.7,2],life:.5});Sfx.at('boom',p.x,D.y,p.z,.7,140,.8);Mi.hook().rumble(.8,.8,350)}}
 else if(c.st==='ram'||c.st==='bite'){p.y=D.y;if(!f||f.dead)to('off');else{const X=f.p.x-p.x,Z=f.p.z-p.z,l=Math.hypot(X,Z),near=f.r*.6+N.beast.reach;c.sd||=X>0?1:-1;turn=7;o={jaw:.75+.25*Math.sin(c.t*13),flare:1,look:[f.p.x,f.p.y+3,f.p.z]};
   if(c.st==='ram'){run(X,Z,Math.min(N.beast.ram,4+c.t*26));if(l<near||c.t>3.5){to('bite');c.n=.5;c.hit?.()}}
   else{/* it has him by the leg and does not let go */yaw=Math.atan2(X,-Z)+Math.sin(c.t*7)*.10;p.x=lerp(p.x,f.p.x-Math.sin(b.yaw)*near,1-Math.exp(-dt*6));p.z=lerp(p.z,f.p.z+Math.cos(b.yaw)*near,1-Math.exp(-dt*6));if((c.n-=dt)<=0){c.n=.55;f.hp=Math.max(2,f.hp-N.beast.bite);const m=b.mouth(new V());F.puff(m.x,m.y,m.z,{n:14,v:6,life:.5,size:.3,c:[7,1.7,.3],a:.9,add:1,drag:2});Sfx.at('metal',m.x,m.y,m.z,.3,80,.5)}if(f.kneel<=0||c.t>9)to('off')}}}
 else if(c.st==='stay'){p.y=D.y;o={low:.3}}
 c.hiss-=dt;if(c.hurt>0){c.hurt-=dt;o.jaw=1;o.flare=1;o.fear=1}b.step(dt,{v,yaw,look:c.look||(foes.find(q=>q.H&&!q.dead)?.p.toArray()??[pl.x,pl.y+1.4,pl.z]),turn,...o});b.g.rotation.set(c.pt=lerp(c.pt||0,pitch,1-Math.exp(-dt*9)),-b.yaw,0,'YXZ')}
/** where it waits between its two parts */
const gone=()=>({st:'river',hiss:0,hurt:0});
/** the power comes back */
function light(D){if(D.lit!=null)U.uLit.value=D.lit;if(D.nite!=null)U.uNight.value=D.nite;D.lit=D.nite=null}
// ---- waves and checkpoints ----
/** play one wave; knocked out or the deck gone means again from its start */
function* stage(D,n,make,at=N.start){if(n<D.from)return;S.wave=n;story.at={wave:n,time:M.time,when:Date.now()};save();supply(D);const hooks=Mi.hook();while(true){let fail=null;M.knock=()=>{M.hp=100;fail='You were knocked out. '+(n>6?'This round again.':'This wave again.')};D.fail=t=>fail=t;const g=make();while(!fail){if(g.next().done){M.knock=null;M.mark=M.pips=M.boss=M.deck=null;return}yield}
  g.return?.();S.stats.retries++;S.brute=null;for(const f of[...foes])drop(f);for(const b of bolts)group.remove(b.m);bolts.length=0;ash.length=0;M.slow=1;M.cine=null;M.roll=0;M.mark=M.pips=M.boss=M.talk=null;D.busy=false;M.big=null;H.st.still=false;arms.story=null;D.black=false;S.thor=null;if(H.st.hold)H.press('tri');D.deck=N.deck.max;hooks.drop(at,D.bz,D.y,Math.PI/2);M.hp=100;Fd.start(Math.max(N.reserve,Fd.S.charge));hooks.toast(fail);supply(D);yield* pause(.5)}}
/** something to throw is always left on the deck: new cars stand at the city end, behind him */
function supply(D){let n=B.bodies.filter(b=>!b.gone&&D.made.includes(b)&&b.mass>=1300&&Math.abs(b.p.y-D.y)<4&&b.p.x>N.west-6&&b.p.x<N.east+4).length;for(const x of[450,456.5,463])if(n<4&&!B.bodies.some(b=>Math.abs(b.p.x-x)<5&&Math.abs(b.p.z-D.bz+3.9)<2.4)&&Math.hypot(pl.x-x,pl.z-D.bz+3.9)>6){car(D,x,-3.9,n%3,[[.5,.05,.04],[.7,.71,.72],[.08,.16,.34]][n%3],1.57);n++}}
function* pause(s){while((s-=tick())>0)yield}
const garHere=(D,x,z,o={})=>gar(x,D.y,z,{lane:D.lane,ends:D.ends,floor:D.y-7,...o});
function* out(D,L,text){const n=L.length;while(alive(L)){const a=L.filter(f=>!f.dead);M.goal=text;M.pips=[n-a.length,n];M.mark=a.reduce((x,f)=>Math.hypot(f.p.x-pl.x,f.p.z-pl.z)<Math.hypot(x.p.x-pl.x,x.p.z-pl.z)?f:x).p;yield}M.pips=null;M.mark=null}
/** foes on the deck who fall over the rail are gone too */
const men=(D,x,n,hp)=>Array.from({length:n},(_,i)=>{const f=trooper(x+(i%3)*3.2,D.bz+(i-(n-1)/2)*2.1,{y:D.y,look:i%3===0?'ski':i%2?'terror':'terror2',human:true,hp,bowl:true});Th.equip(f,['rifle','bat','gun','bat','shield','bat'][i%6]);f.hp=f.max=hp;return f});
function* run(D,hooks){
 /* first the place, then its people, then the shapes of what is still to come, a little every frame */
 D.from=only||resume&&saved()?.wave||0;const had=only?0:saved()?.time||0;resume=false;only=0;yield* arrive(D,hooks);if(D.from){M.time=had;D.said=true}const go=function*(g){while(!g.next().done){always(D);yield}};
 yield* go(stage(D,1,function*(){talk('start');yield* pause(.4);const L=men(D,N.troopers.at,N.troopers.n,N.troopers.hp);D.said=false;let t=0;while(alive(L)){t+=tick();if(t>4&&!D.said){D.said=true;talk('men')}const a=L.filter(f=>!f.dead);M.goal=GOAL.men;M.pips=[L.length-a.length,L.length];M.mark=a[0].p;yield}}));
 yield* go(stage(D,2,function*(){talk('drones');const dr=[0,1].map(i=>foe('drone',505+i*9,D.y+9+i*3,D.bz+(i?4:-4),{hp:N.drones.hp,R:1.5,rate:N.drones.rate,dmg:N.drones.dmg,orbit:5}));const L=men(D,508,N.more.n,N.more.hp);let t=0;while(alive(dr)+alive(L)){t+=tick();/* they strafe along the deck */dr.forEach((f,i)=>{f.home.x=clamp(pl.x+Math.sin(t*.5+i*2.6)*22,452,560);f.home.z=D.bz+Math.sin(t*.37+i*3)*5});const all=[...dr,...L],a=all.filter(f=>!f.dead);M.goal=alive(dr)?GOAL.air:GOAL.men;M.pips=[all.length-a.length,all.length];M.mark=a[0].p;yield}}));
 if(D.from<3){yield* go(pause(.4));talk('clear1');yield* go(pause(2.6));talk('stay');yield* go(pause(3.4))}else Pe.evacuate(430,D.bz,235);
 {let w=0;while(!D.done&&(w+=tick())<12)yield* go(pause(.05))}
 if(D.from>4&&D.worker){/* he left long ago */const p=D.worker.p;p.act=null;p.on=false;D.worker=null}
 if(D.from>6){D.pre?.g.removeFromParent();D.pre=null}else if(D.from>3){/* the animal is already in the river */const b=S.beast=D.pre;D.pre=null;group.add(b.g);D.bc=gone();D.open=1}
 yield* go(stage(D,3,()=>animalWave(D)));
 yield* go(stage(D,4,()=>support(D)));
 yield* go(stage(D,5,()=>giant(D)));
 if(D.from<7)yield* go(ending(D,hooks));else for(const p of D.cast)if(p.go)p.x=340,p.go.wait=0;
 yield* go(stranger(D,hooks))}
function* arrive(D,hooks){hooks.drop(N.start,D.bz,D.y,Math.PI/2);pl.pitch=.02;M.big='The Bridge';M.goal='';yield;dress(D);yield;Ut.load().then(()=>{D.model=true});for(let i=0;i<3;i++)yield;
 /* the animal is made now, out of sight, so that nothing stops when it comes */D.pre=pet||=Beast.make();pet.low=pet.jaw=pet.bend=0;pet.yaw=0;D.pre.g.scale.setScalar(N.beast.size);D.pre.g.position.set(N.tear+30,D.y-60,D.bz);group.add(D.pre.g);yield}
/** the animal crashes through, six horned ones after it */
function* animalWave(D){const again=!!S.beast;D.open=1;D.busy=true;let t=0;if(!again){M.big='Something is coming through';talk('tear');H.st.shake=1;Sfx.cue('boom',.7,.5);while((t+=tick())<.5)yield;yield* runForIt(D);const b=S.beast=D.pre;D.pre=null;group.add(b.g);b.g.position.set(N.tear-2,D.y,D.bz+1);b.yaw=-Math.PI/2;D.bc={st:'run',to:[clamp(pl.x-15,N.west-8,N.east-20),D.bz+3.4],hiss:0,hurt:0};F.puff(N.tear-3,D.y+4,D.bz,{n:60,v:14,life:.8,size:.6,c:[7,1.5,.3],a:.9,add:1,drag:2});talk('beast')}else D.bc=gone()
 const T_=N.skirmish,L=[];let left=T_.n,next=again?.3:2.6,barb=0,bt=again?1e9:1.6,said=again?9:0,q=0;D.busy=false;
 while(left||alive(L)){const dt=tick();next-=dt;if(left&&next<=0&&alive(L)<T_.atOnce){next=1.5;const i=T_.n-left,f=garHere(D,N.tear-9-(i%2)*3,D.bz+(i%2?2.8:-2.8),{hp:T_.hp,rise:1.1,moves:i%3===2?['claw','stomp','spit']:['claw','stomp']});left--;L.push(f);F.ring(f.p.x,D.y+.2,f.p.z,9,{c:[4,1,.2],life:.6})}
  /* why he guards it: it is hurt and hunted, and it came to him */q+=dt;if(!said&&q>3){said=1;talk('easy')}else if(said===1&&q>6.4){said=2;talk('horns')}
  const here=/run|hide/.test(D.bc.st);M.goal=here?GOAL.horns:GOAL.rest;const a=L.filter(f=>!f.dead);M.pips=[L.length-a.length,T_.n];M.mark=a.length?a.reduce((x,f)=>f.p.distanceTo(pl)<x.p.distanceTo(pl)?f:x).p:null;
  /* the first barb: meant for the animal, and he stands in its way. Time slows so that everybody gets to raise the Field once */
  if(D.bc.st==='hide'&&(said>1)&&(bt-=dt)<=0&&a.length&&!barb){const f=a.find(q=>!q.rise&&!q.air)||null;if(f){barb=1;talk('barb');f.act=null;f.wind=0;f.rest=2;const h=hand(f,1).clone(),b=shootAt({p:h},{speed:N.barb.speed,dmg:14,mat:f._m||(f._m=Mi.glow(8,1.2,.2))});b.m.scale.set(3,3,9);b.m.lookAt(pl.x,pl.y+1,pl.z);const was=Fd.S.holds+Fd.S.perfects;let q=0;D.bc.look=[h.x,h.y,h.z];while(bolts.includes(b)&&!b.mine&&(q+=dt)<3){M.goal=GOAL.brace;const d=b.m.position.distanceTo(pl);M.slow=d<26&&!Fd.S.up?N.barb.slow:1;yield}M.slow=1;D.bc.look=null;if(Fd.S.holds+Fd.S.perfects>was)Fd.gain(N.barb.charge);else D.bc.hurt=1.2;let r=Fd.S.releases,w=0;while(Fd.S.releases===r&&(w+=tick())<7&&alive(L)&&Fd.S.charge>=Fd.TUNE.least){M.goal=GOAL.release;yield}}}
  /* it has seen enough: over the rail, out of everybody's way */if(D.bc.st==='hide'&&(barb||q>14)){D.bc.st='off';D.bc.t=0;talk('leap')}
  if(D.bc.st==='hide'&&D.bc.hiss<-7&&a.some(f=>Math.hypot(f.p.x-S.beast.p.x,f.p.z-S.beast.p.z)<13)){D.bc.hiss=1.1;Sfx.at('boom',S.beast.p.x,D.y+3,S.beast.p.z,.35,90,1.7)}
  yield}
 M.mark=M.pips=null}
/** the road worker knows better than he does where the road wants to be held */
function* support(D){const w=D.worker||={p:Pe.call('worker',452,D.bz+5.4),to:null,wave:0},z=D.bz+5.2,x0=clamp(pl.x+6,474,520),x1=x0+13;S.zone=x1;D.busy=true;w.off=false;w.pose=null;w.to=[x0+2.4,z];w.wave=9;talk('worker1');const a=(hangers||=[hanger(),hanger()])[0],b=hangers[1];a.rotation.z=b.rotation.z=0;a.position.set(x0,D.y,D.bz+6.4);b.position.set(x1,D.y,D.bz+6.4);group.add(a,b);H.st.shake=.8;Sfx.cue('metal',.6,.4);
 const at=(x)=>Math.hypot(pl.x-x,pl.z-z)<3.4&&Math.abs(pl.y-D.y)<3,creak=x=>{if(Math.random()<tick()*9)F.sparks(x,D.y+2.4,D.bz+6.4,.6);H.st.shake=Math.max(H.st.shake,.16)};let h=0,sag=.02;
 while(h<N.support.first){const on=at(x0)&&Fd.S.up;M.goal=at(x0)?GOAL.hold:GOAL.up;M.mark=new V(x0,D.y,z);M.pips=null;if(on){if(!h)talk('brace1');h+=tick()}M.roll=lerp(M.roll,on?.008:sag,.05);creak(x0);yield}
 /* the far end drops */talk('drop');w.to=[x1+2,z-1];w.wave=9;H.st.shake=1.2;hooksRumble(1,1,700);Sfx.cue('boom',.8,.6);Sfx.cue('metal',.7,.3);D.cracks.push(crack(x1,D.y,D.bz+3.5,6));F.dust(x1,D.y,z,4);F.sparks(x1,D.y+3,z,2);b.rotation.z=.22;sag=.085;h=0;
 while(h<N.support.second){const on=at(x1)&&Fd.S.up;M.goal=at(x1)?GOAL.hold2:GOAL.other;M.mark=new V(x1,D.y,z);if(on){if(!h)talk('brace2');h+=tick();b.rotation.z=.22*(1-h/N.support.second);sag=.085*(1-h/N.support.second)}M.roll+=(sag-M.roll)*(1-Math.exp(-tick()*7));if(on)M.roll=lerp(M.roll,sag,.3);creak(x1);if(on&&Math.random()<tick()*12)F.puff(pl.x,pl.y+2,pl.z,{n:1,v:1,life:.5,size:.2,c:[.7,1.9,4.4],a:.8,add:1});yield}
 M.roll=0;b.rotation.z=0;M.mark=null;talk('level');Fd.gain(N.support.save);F.ring(x1,D.y+.2,z,14,{c:[.7,1.9,4.4],life:.7});Sfx.cue('metal',.4,.9);D.busy=false;w.wave=0;w.pose=null;M.goal='';let t=0;while((t+=tick())<2.4)yield;talk('thanks');while((t+=tick())<4)yield;/* and off he goes */w.to=[P.ax(6)+P.ROAD-2,D.bz+5.6];w.off=true}
const hooksRumble=(...a)=>Mi.hook().rumble(...a);
/** the fallen run together into one the size of a building. Its guard has to be broken, and the deck has to live through it */
function* giant(D){const Q=N.brute,G=N.deck;D.deck=G.max;D.open=1;let t=0;D.busy=true;const cx=clamp(pl.x+34,518,552);if(!ash.length)for(let i=0;i<6;i++)ash.push([cx+R(-22,16),D.y,D.bz+R(-5,5)]);talk('ash');M.goal='';M.big=null;
 /* seen from beside him, low, so that its size can be felt */const m=meld([cx,D.y,D.bz],ash.slice(),tick,{H:Q.H,hp:Q.hp,moves:['sweep','slam','charge','spit'],speed:6.2,lane:[D.bz-1.6,D.bz+1.6],ends:[N.west+4,N.tear-4],floor:D.y-9,boss:()=>{}});let r;while(!(r=m.next()).done){t+=tick();M.cine=t>.5&&t<3.1?{p:[cx-31,D.y+1.5+t*.3,D.bz+5.6],l:[cx,D.y+4+clamp(t-.6,0,2.4)*3.1,D.bz]}:null;yield}
 M.cine=null;ash.length=0;const f=S.brute=r.value;D.busy=false;Object.assign(f,{guard:Q.guard,gmax:Q.guard,kneel:0,phase:1,volley:3});M.boss={f,name:'Ut-Gar, many in one'};M.big='Many in one';talk('giant');pl.pitch=.18;
 const brain=f.brain;let clubM=null;
 const letGo=()=>{if(!clubM)return;const h=hand(f,1).clone();clubM.removeFromParent();clubM=null;const b=B.spare(club(),outdoor,1100,'median','barrier',clamp(h.x,N.west,N.east),Math.max(D.y+1.5,Math.min(h.y,D.y+7)),clamp(h.z,D.bz-5,D.bz+5),0);b.by=f;b.w.set(R(-2,2),0,3);D.made.push(b);D.fallen=b};
 const rip=()=>{clubM=new T.Mesh(club(),outdoor);clubM.userData.held=1;clubM.castShadow=true;clubM.scale.setScalar(1.0/f.m.scale.x*1.35);clubM.position.set(0,-.55,-.41);clubM.rotation.x=-2.094;/* held at one end */f.m.userData.J.ar.fore.add(clubM)};
 const crackAt=(x,z,r)=>{const c=crack(clamp(x,N.west,N.east),D.y,clamp(z,D.bz-3,D.bz+3),r);D.cracks.push(c);if(D.cracks.length>9){const o=D.cracks.shift();o.removeFromParent();o.geometry.dispose();o.material.dispose()}};
 const cost=n=>{const c=G.miss[n]||0;D.deck-=c;if(c>=7)crackAt(f.p.x+Math.sin(f.yaw)*7,f.p.z-Math.cos(f.yaw)*7,6)};
 f.landed=cost;f.held=n=>{D.deck=Math.min(G.max,D.deck+1);chip(5)};f.missed=n=>{if(n==='slam'){D.deck-=G.miss.slam*.45;const s=f.spot;s&&crackAt(s[0],s[2],6)}};f.countered=n=>{chip(17);f.stag2=1.1;f.act=null;f.wind=0;f.run=0;const a=Math.atan2(f.p.x-pl.x,f.p.z-pl.z);f.v.x+=Math.sin(a)*13;D.deck=Math.min(G.max,D.deck+G.saved);F.ring(pl.x,pl.y+1,pl.z,16,{c:[1,2.4,4.6],life:.5});M.goal=''};f.ran=()=>{f.stag2=1.0};
 const chip=n=>{if(f.kneel>0||f.dead)return;f.guard-=n;if(f.guard<=0){f.guard=0;f.kneel=Q.stagger;f.act=null;f.wind=0;f.run=0;H.st.slow=.1;H.st.shake=1;hooksRumble(1,1,600);Sfx.cue('boom',.7,.7);Sfx.cue('metal',.5,.4);F.ring(f.p.x,f.p.y+f.H*.4,f.p.z,20,{rx:Math.PI/2,ry:Math.PI/2,c:[5,1.6,.4],life:.6});F.puff(f.p.x,f.p.y+f.H*.5,f.p.z,{n:60,v:14,life:.9,size:.5,c:[7,1.7,.3],a:.9,add:1,drag:2});letGo();M.hp=Math.min(100,M.hp+22);D.deck=Math.min(G.max,D.deck+14);M.big='Guard broken'}};
 f.armour=(d,k,q)=>{const heavy=k==='heavy'||k==='field'||q?.charged!=null||q?.heavy!=null;if(k==='body'||k==='heavy')d=Math.min(d,8)*1.3;if(f.kneel>0)return d*Q.open;chip(d*(heavy?1.7:q?.fin?1.25:k==='beam'?.55:.8));return d*(heavy?Q.through*1.25:Q.through)};
 f.boss=(d,k,q)=>{if(q?.dir&&(q.fin||d>4)){f.v.x+=q.dir[0]*(k==='field'?16:5)*(f.kneel>0?1:.8);f.v.z+=q.dir[2]*2}if(d>5&&f.wind>.25&&f.kneel<=0&&f.act!=='swing'){f.act=null;f.wind=0;f.rest=.6;f.stag2=.4}};
 f.choose=(d,up)=>{if(clubM)return d<f.r+f.H*.80&&up<f.H*.9?Math.random()<.72?'swing':'slam':d>30&&Math.random()<.5?'charge':up>f.H*.9||d>26?'spit':null;if(up>f.H*.9)return'spit';if(d>24)return Math.random()<.6?'charge':'spit';if(d<f.r+f.H*.5)return up<3&&Math.random()<.45?'slam':'sweep';return null};
 f.brain=(dt,dx,dy,dz,DD)=>{if(!f.dead&&(f.kneel>0||f.stag2>0)){f.kneel-=dt;f.stag2-=dt;if(f.kneel<=0&&f.guard<=0){f.guard=f.gmax;f.rest=.5;F.ring(f.p.x,f.p.y+1,f.p.z,18,{c:[4,1,.2],life:.5});if(f.phase>1&&!clubM)f.wantClub=1.0}
   const k=f.kneel>0;f.v.x*=Math.exp(-dt*4);f.v.z*=Math.exp(-dt*4);f.p.x=clamp(f.p.x+f.v.x*dt,...f.ends);f.p.z=clamp(f.p.z+f.v.z*dt,...f.lane);f.hitT=0;shove(f,dt);pose_(f,dt,k?'kneel':'hurt');if(k&&Math.random()<dt*20)F.puff(f.p.x+R(-3,3),f.p.y+f.H*.5+R(-3,3),f.p.z+R(-3,3),{n:1,v:1,dir:[0,2,0],life:.9,size:.35,c:[7,1.6,.3],a:.9,add:1});return}
  if(f.wantClub>0&&!f.dead){f.wantClub-=dt;shove(f,dt);pose_(f,dt,'rip',1-f.wantClub);H.st.shake=Math.max(H.st.shake,.4);if(Math.random()<dt*30)F.dust(f.p.x+R(-4,4),D.y,D.bz,1.6);if(f.wantClub<=0){rip();F.chips(f.p.x-4,D.y+1,D.bz,3,[.4,.39,.36],D.y);F.dust(f.p.x-4,D.y,D.bz,4);Sfx.cue('boom',.7,.55);f.rest=.8}return}
  brain(dt,dx,dy,dz,DD)};
 f.ondeath=()=>{letGo()};
 let hunters=[0,1].map(i=>garHere(D,N.tear-7,D.bz+(i?3.4:-3.4),{hp:N.hunters.hp,rise:1.2+i*.5,moves:['spit','claw'],ranged:true})),late=[],said=0,warned=false,went=false;M.deck={v:1};t=0;
 if(S.beast)D.bc=gone();let owed=0;
 while(!f.dead){const dt=tick();t+=dt;
  /* it pays him back: when the big one has the upper hand it comes up out of the river, and its guard is gone */if(S.beast&&D.bc.st==='river'&&(owed-=dt)<=0&&f.kneel<=0&&!(f.wantClub>0)&&!f.run&&(f.hp<f.max*N.beast.back||D.deck<34&&t>12)){owed=N.beast.again;const x=clamp(f.p.x-(pl.x<f.p.x?15:-15),N.west,N.east-6);S.beast.p.set(x,Wa.waterY(x,D.bz+18)-1,D.bz+18);S.beast.yaw=0;D.bc={st:'up',vy:26.5,vz:-9.2,hiss:0,hurt:0,hit:()=>{if(f.dead)return;chip(1e3);f.kneel=Q.stagger*1.35;F.boom((S.beast.p.x+f.p.x)/2,D.y+3,(S.beast.p.z+f.p.z)/2,1.4);M.big='The lizard has it';talk('even')}};for(let i=-2;i<3;i++)Wa.splash(x+i,D.bz+18,20,2.4);Sfx.cue('splash',.7,.6);talk('back')}
  const over=Math.abs(f.p.x-S.zone)<G.safe;D.deck=clamp(D.deck+(over?-G.over:G.back)*dt,-1,G.max);M.deck={v:D.deck/G.max,over};if(over&&Math.random()<dt*6){F.dust(S.zone+R(-5,5),D.y,D.bz+R(-5,5),.8);if(Math.random()<.3)Sfx.at('metal',S.zone,D.y,D.bz,.2,80,.35,.6)}
  if(D.deck<32&&!warned){warned=true;talk('deck')}else if(D.deck>60)warned=false;if(D.deck<=0){talk('lost');D.fail('The deck gave way. This wave again.');yield;continue}
  if(t>6&&!said){said=1;talk('guard')}
  if(f.phase===1&&f.hp<f.max*Q.phase2){f.phase=2;f.quick=Q.quick;f.moves=['swing','slam','charge','spit'];if(f.kneel<=0)f.wantClub=1.0;talk('rail');D.want=2.6}
  if(D.want>0&&(D.want-=dt)<=0&&!went){went=true;talk('more');for(let i=0;i<N.late.n;i++){const q=garHere(D,N.tear-6-(i%2)*2,D.bz+(i%2?3.2:-3.2),{hp:N.late.hp,rise:1+i*1.7,speed:5.4});q.goal={get x(){return f.p.x},get z(){return f.p.z},get r(){return f.r+q.r+1}};q.arrived=()=>{if(f.dead||q.dead)return;absorb(q,f);f.hp=Math.min(f.max,f.hp+Q.merge.hp);if(f.kneel<=0)f.guard=Math.min(f.gmax,f.guard+Q.merge.guard);talk('merged')};late.push(q)}}
  const n=late.filter(q=>!q.dead).length;M.pips=n?[late.filter(q=>q.dead).length,late.length]:null;M.boss.guard=f.kneel>0?0:f.guard/f.gmax;M.boss.open=f.kneel>0;M.goal=f.kneel>0?D.bc?.st==='bite'?GOAL.bite:GOAL.open:n?GOAL.late:clubM?GOAL.club:GOAL.giant;M.mark=f.p;yield}
 /* it comes apart */D.busy=true;M.deck=null;M.boss=null;M.goal='';M.pips=null;M.mark=null;M.slow=.3;for(const q of[...foes])if(q!==f&&!q.dead)q.hit(99,'blast');for(let i=0;i<6;i++){F.boom(f.p.x+R(-3,3),f.p.y+R(5,18),f.p.z+R(-3,3),1.6);H.st.shake=1;let w=0;while((w+=tick())<.09)yield;if(i===2)M.slow=1}hooksRumble(1,1,800);D.open=.35;let w=0;while((w+=tick())<2.2)yield;talk('win');D.busy=false}
/** the animal looks back at the tear and will not go; the people cross; he learns something */
function* ending(D,hooks){D.busy=true;S.wave=6;const b=S.beast;let t=0;M.mark=null;while((t+=tick())<2)yield;
 /* it is in the water below, looks up at him once, and swims away */
 if(b){if(D.bc.st!=='river'){if(/ram|bite|up/.test(D.bc.st)){D.bc.st='off';D.bc.t=0}let w=0;while(D.bc.st!=='river'&&(w+=tick())<9)yield}const x=clamp(pl.x+4,N.west,N.east-20);b.p.set(x,Wa.waterY(x,D.bz+24)-4,D.bz+24);b.yaw=Math.PI/2+.5;D.bc={st:'swim',end:1,hiss:0,hurt:0,look:[x-2,D.y+3,D.bz+6]};talk('refuse')}
 busHere(D);t=0;while((t+=tick())<6){if(b){const c=b.p;if(t>3)D.bc.look=null;M.cine=t<5.2?{p:[c.x+13-t*.6,Math.max(4,D.y*.5)-t*.2,c.z+15],l:[c.x+1.5,1.2,c.z]}:null}yield}
 M.cine=null;talk('shelter');t=0;while((t+=tick())<3.4)yield;talk('next');
 let pick=null;const s=S.stats;s.unseen=M.unseen||0;s.launched=M.launched||0;s.bowled=M.bowled||0;s.over=M.over||0;s.perfect=Fd.S.perfects;s.released=Fd.S.releases;s.time=M.time;
 hooks.ask?.('Atlas learns something. Choose one',UPGRADES.map(([k,a,c])=>[a+'. '+c,()=>{pick=k}]));yield;yield;pick||='wide';story.bridge={done:true,upgrade:pick,time:M.time,best:Math.min(M.time,story.bridge?.best||1e9),stats:{...s}};save();D.busy=false}
// ---- the stranger ----
const V3=(x,y,z)=>new V(x,y,z),face=(f,dt,k=6)=>{const y=Math.atan2(pl.x-f.p.x,-(pl.z-f.p.z));f.yaw+=Math.atan2(Math.sin(y-f.yaw),Math.cos(y-f.yaw))*Math.min(1,dt*k)};
/** Atlas does what the story says: a pose of his, and nothing the player presses reaches him */
const still=(n,u=0)=>{H.st.still=true;arms.story=n?{n,u,hold:1,at:[1]}:null},free=()=>{H.st.still=false;arms.story=null};
const cam=(f,a,r,h,look=1.3)=>{/* a camera beside him: angle from where he faces, distance, height */const y=f.yaw+a;M.cine={p:[f.p.x+Math.sin(y)*r,Math.max(S.D.y+.35,f.p.y+h),f.p.z-Math.cos(y)*r],l:[f.p.x,f.p.y+look,f.p.z]}};
function* stranger(D,hooks){/* told in one lane, not astride the barriers in the middle */D.sz=D.bz+3.1;D.crack=(x,z,r)=>{const c=crack(clamp(x,N.west,N.east),D.y,clamp(z,D.bz-3.5,D.bz+3.5),r);D.cracks.push(c);if(D.cracks.length>12){const o=D.cracks.shift();o.removeFromParent();o.geometry.dispose();o.material.dispose()}};
 busHere(D);hooks.storms?.();D.wild=true;S.stats.staggers=0;while(!Tf.ready())yield;
 yield* arrival(D);
 for(let r=0;r<3;r++)yield* stage(D,7+r,()=>duel(D,r));
 yield* stage(D,10,()=>lastBlow(D));yield* defeat(D);
 S.lost=true;S.stats.time=M.time;story.thor={met:true,time:M.time,staggers:S.stats.staggers};save()}
/** the weather turns, the tear opens again, and a man falls out of it */
function* arrival(D){if(D.from>7)return;let t=0;D.busy=true;S.wave=6;M.goal='';M.mark=null;M.hp=100;if(H.st.hold)H.press('tri');for(const f of[...foes])drop(f);
 /* a last quiet moment, then the sky */while((t+=tick())<(D.from?1.2:2.2))yield;D.open=1.15;H.st.shake=.8;Tf.storm(0);talk('storm');M.big='The sky turns over';hooksRumble(.8,.6,900);
 for(t=0;t<4.2;){const dt=tick();t+=dt;if(Math.random()<dt*2.2)We.bolt(N.tear+R(-14,10),D.y+R(-6,2),D.bz+R(-20,20),{k:.9});if(Math.random()<dt*9)We.jag([N.tear,D.y+R(4,22),D.bz+R(-3,3)],[N.tear-R(4,14),D.y+R(0,20),D.bz+R(-9,9)],{w:.03,br:4,life:.25,rough:.2});M.cine=t>1.4?{p:[pl.x-5.5,D.y+2.1,pl.z+3.2],l:[lerp(pl.x+9,N.tear,.5),D.y+9.5,D.bz]}:null;yield}
 /* he comes out high up, already burning, and hits the road */pl.yaw=Math.PI/2;const x1=clamp(pl.x+17,488,552),a=V3(N.tear-1,D.y+20,D.bz),b=V3(x1,D.y,D.sz);talk('falls');const f=S.thor=Tf.make(D,{at:[a.x,a.y,a.z],round:0});f.yaw=-Math.PI/2;let k=0;f.aloft=true;const tumble=Tf.SHOW.load;f.script=()=>{Tf.hold(f,tumble,1);return'as'};f.heat=1.6;
 for(t=0;k<1;){const dt=tick();t+=dt;k=Math.min(1,t/1.05);const o=f.p.clone();f.p.lerpVectors(a,b,k);f.p.y=lerp(a.y,b.y,k*k*.75+k*.25);f.vel.copy(f.p).sub(o).divideScalar(Math.max(dt,.001));f.heat=1.6;F.streak([o.x,o.y+1,o.z],[f.p.x,f.p.y+1,f.p.z],{w:1.1,c:[2.2,3.6,8],a:.6,life:.35});F.puff(f.p.x,f.p.y+1,f.p.z,{n:5,v:3,life:.7,size:.6,c:[3,3.4,6],a:.7,add:1});if(Math.random()<dt*30)We.jag([f.p.x,f.p.y+1,f.p.z],[f.p.x+R(-5,5),f.p.y+R(-2,8),f.p.z+R(-5,5)],{w:.04,br:4,life:.2,rough:.18});M.cine={p:[pl.x-5.5,D.y+2.1,pl.z+3.2],l:[lerp(N.tear,x1,k)-3*(1-k),lerp(D.y+11,D.y+1.6,k),D.bz]};yield}
 f.aloft=false;f.vel.set(0,0,0);f.p.copy(b);F.boom(b.x,D.y+.6,b.z,1.8);F.ring(b.x,D.y+.2,b.z,26,{c:[2,3,6],life:.8});F.dust(b.x,D.y,b.z,6);F.chips(b.x,D.y+.4,b.z,4,[.3,.3,.29],D.y);D.crack(b.x,b.z,8);D.crack(b.x+2,b.z+1,5);We.bolt(b.x,D.y,b.z,{k:1.8});B.blast(b.x,D.y+.4,b.z,11,17,{up:1,max:2700});H.st.shake=1;H.st.slow=.12;hooksRumble(1,1,900);Sfx.cue('boom',.9,.45);D.open=.12;M.cine=null;
 /* on one knee in the crater. He gets up. He holds out a hand for something that is not there */f.script=()=>{Tf.hold(f,Tf.SHOW.knee,.6);return'as'};for(t=0;t<2.6;){t+=tick();f.yaw=Math.atan2(pl.x-f.p.x,-(pl.z-f.p.z));if(t>.6)cam(f,.55-t*.08,3.6-t*.35,.75,.95);if(Math.random()<tick()*7)F.puff(f.p.x+R(-3,3),D.y+.2,f.p.z+R(-3,3),{n:1,v:.4,dir:[0,1.3,0],life:1.6,size:1.1,grow:1.3,c:[.09,.09,.10],a:.4});yield}
 f.script=()=>{Tf.hold(f,Tf.SHOW.reach,.55);return'as'};f.openHand=true;for(t=0;t<2.3;){const dt=tick();t+=dt;f.J.grip.value=lerp(f.J.grip.value,t>1.7?1:0,1-Math.exp(-dt*(t>1.7?9:4)));cam(f,-.62,2.5,1.75,1.75);yield}
 f.openHand=false;let u=0;f.script=(g,dt)=>{u=Math.min(1,u+dt/1.0);g.uu=u;f.heat=1+u;return'th_roar'};talk('easy2');
 for(t=0;t<1.9;){t+=tick();cam(f,.3,3.1,.9,1.75);if(t>.85&&!f.k_){f.k_=1;We.bolt(f.p.x,f.p.y,f.p.z,{k:1.5});F.ring(f.p.x,D.y+.3,f.p.z,20,{c:[1.5,2.9,7],life:.6});H.st.shake=1;Sfx.cue('storm',.8,.6);hooksRumble(1,.8,700)}yield}
 /* the first blow is over before he has finished the sentence */M.cine=null;M.talk=null;face(f,1,99);Tf.blink(f,clamp(pl.x+2.1,N.west+3,N.east),D.y,pl.z);f.yaw=Math.atan2(pl.x-f.p.x,-(pl.z-f.p.z));u=0;f.script=(g,dt)=>{g.uu=u=Math.min(1,u+dt/.30);return'th_hay'};still('brace',0);while(u<1)yield;
 free();f.script=null;f.did='th_hay';f.since=0;f.late=2.2;f.gap=1;pl.vx=-34;pl.vy=8;pl.ground=false;M.hp=62;M.hurt=.6;H.st.shake=1;H.st.slow=.10;Sfx.cue('hit1',.8,.5);Sfx.cue('boom',.7,.8);hooksRumble(1,1,600);F.ring(pl.x+1,pl.y+1.1,pl.z,8,{rx:Math.PI/2,ry:Math.PI/2,c:[2,3,6],life:.4});F.boom(pl.x+1,pl.y+1,pl.z,.8);
 still('reel',.6);for(t=0;t<.7;){t+=tick();yield}free();D.busy=false}
/** one round: his guard has to be broken so many times. Knocked out means this round again */
function* duel(D,r){let f=S.thor;const Q=N.thor;D.busy=false;if(!f||!foes.includes(f)){f=S.thor=Tf.make(D,{at:[clamp(pl.x+18,480,N.east-4),D.y,D.bz],round:r});if(!Tf.wild.on)Tf.storm(r)}f.round=r;f.breaks=0;f.guard=f.gmax=Q.guard[r];f.quick=Q.quick[r];f.queue.length=0;f.script=null;
 if(r){Tf.storm(r);M.goal='';M.boss=null;let t=0,u=0;f.quietT=1;f.open=f.stag=f.late=f.skid=0;f.air=false;f.act=null;f.wind=0;
  if(r===1){/* he has had enough of the ground */f.script=(g,dt)=>{g.uu=u=Math.min(1,u+dt/.8);f.heat=1+u;return'th_roar'};talk('round2');while((t+=tick())<1.0)yield;We.bolt(f.p.x,f.p.y,f.p.z,{k:1.5});f.aloft=true;f.script=(g,dt)=>{Tf.hold(g,Tf.SHOW.up,1);g.vel.set(0,lerp(g.vel.y,24,1-Math.exp(-dt*5)),0);g.p.y=Math.min(D.y+15,g.p.y+g.vel.y*dt);return'as'};M.big='Round 2 of 3';H.st.shake=.6;for(t=0;t<.9;){t+=tick();yield}}
  else{/* knocked out of the sky. Up again before the dust has settled */f.script=(g,dt)=>{Tf.hold(g,Tf.SHOW.load,1);g.vel.set(0,-46,0);g.p.y+=g.vel.y*dt;g.p.z=lerp(g.p.z,D.bz,1-Math.exp(-dt*9));g.p.x=clamp(g.p.x,N.west+8,N.east-4);return'as'};while(f.p.y>D.y+.8&&(t+=tick())<3)yield;f.p.y=D.y;f.aloft=false;f.vel.set(0,0,0);D.crack(f.p.x,f.p.z,6);F.boom(f.p.x,D.y+.5,f.p.z,1.3);F.dust(f.p.x,D.y,f.p.z,4);B.blast(f.p.x,D.y+.4,f.p.z,7,14,{up:1,max:2700});H.st.shake=1;hooksRumble(1,1,500);f.script=(g)=>{Tf.hold(g,Tf.SHOW.knee,1.2);face(g,tick());return'as'};talk('round3');for(t=0;t<.9;){t+=tick();yield}}
  f.quietT=0;f.script=null;f.gap=.5}
 else{talk('round1');M.big='Round 1 of 3'}
 M.boss={f,name:'The stranger',bare:true,guard:1};const need=Q.breaks[r];let said=0,seen=0,late=0;
 while(true){M.boss.guard=f.open>0?0:f.guard/f.gmax;M.boss.open=f.open>0;M.pipName='Guard broken';M.pips=[Math.min(f.breaks,need),need];M.how=f.open>0?null:GOAL.how[r];late+=tick();share(D,.35+(r+Math.min(1,(Math.min(f.breaks,need)+.6*(1-Math.exp(-late/14)))/need))*.19);M.mark=f.p;M.goal=f.open>0?GOAL.hit:f.hold>0||f.act==='grab'?GOAL.grabbed:GOAL.thor[r];if(f.breaks>seen){seen=f.breaks;late=0;S.stats.staggers++;if(!r&&!said){said=1;talk('open1')}}
  if(f.breaks>=need&&f.open<=0&&!f.air&&!(f.skid>.2))break;yield}
 M.pips=M.how=M.pipName=null}
/** the bus at the top of the ramp, with the last of them at its door, and the man who said he was gone */
function lastBus(D){busHere(D);const w=D.worker||={p:Pe.call('worker',BUS+7,D.bz-1.2),to:null,wave:0};if(w.p){w.off=false;w.to=null;w.p.x=BUS+6.6;w.p.z=D.bz-1.4;w.wave=99}}
/** he calls all of the storm down at once, and there are people behind Atlas */
function* lastBlow(D){let f=S.thor;const Q=N.thor.last;if(!f||!foes.includes(f)){f=S.thor=Tf.make(D,{at:[clamp(pl.x+20,490,N.east-4),D.y,D.bz],round:2})}if(!Tf.wild.on)Tf.storm(2);D.busy=true;Fd.S.broken=0;Fd.S.load=0;M.boss=null;M.pips=null;f.open=f.stag=f.late=f.skid=f.wind=0;f.act=null;f.queue.length=0;f.marks.length=0;f.air=false;M.hp=Math.max(M.hp,70);
 /* there they are, and there is nobody else */{H.st.still=true;if(H.st.hold)H.press('tri');if(pl.fly){H.st.still=false;H.fly();H.st.still=true}pl.x=clamp(pl.x,466,505);pl.z=D.sz;pl.y=D.y+.05;pl.vx=pl.vy=pl.vz=0;pl.yaw=Math.PI/2;pl.pitch=0;lastBus(D);talk('people');Tf.blink(f,clamp(pl.x+21,480,N.east-2),D.y,D.sz);f.aloft=true;f.script=()=>{Tf.hold(f,Tf.SHOW.look,.7);face(f,tick());return'as'};let t=0;while((t+=tick())<2.3){M.cine={p:[BUS+15-t*1.3,D.y+1.9,D.bz+4.6-t*.3],l:[BUS+1,D.y+1.5,D.bz-1.6]};yield}M.cine=null;H.st.still=false}
 let u=0,t=0;M.goal=GOAL.take;M.mark=f.p;M.big='Hold the line';f.script=(g,dt)=>{u=Math.min(1,u+dt/Q.charge);g.uu=u*.96;f.heat=.6+u*1.2;g.p.y=lerp(g.p.y,D.y+2.6,1-Math.exp(-dt*2));g.vel.set(0,0,0);face(g,dt);return'th_all'};
 while(u<1){const dt=tick();if(Math.random()<dt*(5+16*u)){const h=Tf.fist(f,Math.random()<.5?1:-1).clone();We.jag([h.x+R(-30,30),h.y+R(40,90),h.z+R(-30,30)],[h.x,h.y,h.z],{w:.03+.04*u,br:6,sky:1,life:.25,rough:.12})}if(Math.random()<dt*12)We.now.fla=Math.max(We.now.fla,.25+.5*u);F.puff(f.p.x,f.p.y+3,f.p.z,{once:1,n:1,v:0,r:0,size:1+3.2*u,c:[2,3.4,8],a:.6,add:1});H.st.shake=Math.max(H.st.shake,.15+.45*u);if(Math.random()<dt*10)hooksRumble(.2+.6*u,.3+.5*u,140);yield}
 /* here it comes. It does not stop */f.script=(g,dt)=>{f.heat=1.7;g.vel.set(0,0,0);g.uu=1;return'th_all'};Sfx.cue('storm',.9,.5);Sfx.cue('boom',.8,.5);let late=.28;
 for(t=0;t<Q.beam;){const dt=tick();t+=dt;const h=Tf.fist(f,1).clone(),X=pl.x-h.x,Z=pl.z-h.z,l=Math.hypot(X,Z)||1,up=Fd.S.on&&Fd.S.up&&Fd.guard(X/l,Z/l),e=[pl.x-X/l*1.5,pl.y+1.1,pl.z-Z/l*1.5];
  if((D.jg=(D.jg||0)-dt)<=0){D.jg=.045;We.jag(()=>Tf.fist(f,Math.random()<.5?1:-1),up?e:[pl.x,pl.y+1,pl.z],{w:.10,br:5,life:.16,rough:.08});We.flash(e[0],e[1]+1,e[2],1.6);
   if(up){/* the Field turns it away over the empty road on both sides */const s=Math.random()<.5?-1:1,a=Math.atan2(X,Z)+s*R(.5,1.25),r=R(7,20);We.jag(e,[e[0]+Math.sin(a)*r,D.y+R(.1,3),e[2]+Math.cos(a)*r],{w:.04,br:4,life:.18,rough:.12});if(Math.random()<.35){const q=R(3,13);F.chips(pl.x-1-q,D.y+.3,D.bz+s*R(3,5),1.6,[.22,.22,.22],D.y);F.dust(pl.x-1-q,D.y,D.bz+s*R(3,5),1.4)}}}
  F.streak([h.x,h.y,h.z],up?e:[pl.x,pl.y+1,pl.z],{w:.5,c:[2.4,3.8,9],a:.75,life:.05});H.st.shake=.75;M.slow=.6;if(up){Fd.S.load=Math.min(97,30+70*t/Q.beam);Fd.S.flash=.8;pl.vx+=X/l*13*dt;if(Math.random()<dt*14)hooksRumble(1,1,120)}else if((late-=dt)<=0){late=.2;hurt(26,f.p.x,f.p.z)}yield}
 M.slow=1;M.hp=Math.max(M.hp,35);if(D.bus)D.bus.userData.go=true;share(D,1);talk('bus');if(D.worker){D.worker.pose=null;D.worker.to=[P.ax(7)-60,D.bz+4]}
 /* and every light in the district goes out */F.ring(pl.x,D.y+.4,pl.z,34,{c:[2,3.4,7],life:.9});F.boom(pl.x+1.5,D.y+1,pl.z,1.4);D.crack(pl.x-5,D.bz,8);D.crack(pl.x+4,D.bz+1,6);We.now.fla=1.6;H.st.shake=1;hooksRumble(1,1,900);Sfx.cue('boom',.9,.35);D.black=true;M.goal='';M.mark=null}
/** nobody could have won this. What he can do is get one blow in, and get up as far as he can */
function* defeat(D){const f=S.thor;let t=0,hit=false;D.busy=true;M.boss=null;M.pips=null;M.knock=()=>{M.hp=20};Tf.calm(true);We.set(1);Fd.S.up=false;still('oneknee',0);
 const x1=clamp(pl.x+7.5,N.west+12,N.east-2);f.cold=true;f.openHand=true;f.vel.set(0,0,0);f.script=(g,dt)=>{Tf.hold(g,Tf.SHOW.look,.6);g.p.x=lerp(g.p.x,x1,1-Math.exp(-dt*1.6));g.p.z=lerp(g.p.z,D.sz,1-Math.exp(-dt*2));g.p.y=lerp(g.p.y,D.y,1-Math.exp(-dt*2.6));face(g,dt);if(g.p.y<D.y+.06){g.p.y=D.y;g.aloft=false}return'as'};
 for(t=0;t<2.8;){t+=tick();cam(f,.5,5.2,1.5,1.3);if(t>.9&&!D.d1){D.d1=1;talk('dark')}yield}
 /* he holds out his hand and waits. One breath. The fingers close on nothing */f.aloft=false;f.p.y=D.y;f.script=()=>{Tf.hold(f,t>2.1?Tf.SHOW.shut:Tf.SHOW.reach,.5);return'as'};
 for(t=0;t<3.4;){const dt=tick();t+=dt;f.J.grip.value=lerp(f.J.grip.value,t>2.1?1:0,1-Math.exp(-dt*(t>2.1?5:3)));cam(f,-.70+t*.03,2.5-t*.12,1.95,1.72);yield}
 /* Atlas uses that second */M.cine=null;free();pl.yaw=Math.atan2(f.p.x-pl.x,-(f.p.z-pl.z));pl.pitch=0;M.slow=.45;M.goal=GOAL.now;M.big='Now';M.mark=f.p;Fd.start(60);f.touch=(d,k)=>{if(k!=='beam'&&d>=1)hit=true};
 for(t=0;!hit&&t<N.thor.last.wait;){t+=tick()/.45;if(t>N.thor.last.wait-1.2){pl.yaw=Math.atan2(f.p.x-pl.x,-(f.p.z-pl.z));if(!D.auto){D.auto=1;const l=Math.hypot(f.p.x-pl.x,f.p.z-pl.z);if(l>11||Math.abs(pl.y-D.y)>5){pl.x=f.p.x-8;pl.z=D.sz;pl.y=D.y+.1;if(pl.fly)H.fly()}H.press('melee')}}yield}
 M.goal='';M.mark=null;f.touch=null;M.slow=.16;H.st.shake=1;hooksRumble(1,1,500);Sfx.cue('hit1',.9,.5);Sfx.cue('boom',.8,.7);const X=f.p.x-pl.x,Z=f.p.z-pl.z,l=Math.hypot(X,Z)||1,dx=X/l,dz=Z/l;F.ring(f.p.x,D.y+1.3,f.p.z,9,{rx:Math.PI/2,ry:-Math.atan2(dx,-dz),c:[1.2,2.8,5.6],life:.5});F.puff(f.p.x,D.y+1.4,f.p.z,{n:40,v:11,life:.8,size:.12,c:[1.6,3.6,7],a:1,add:1,g:8});
 /* it lands. He slides back the length of the road, on his feet */let v=30;f.script=(g,dt)=>{Tf.hold(g,v>9?Tf.SHOW.stagger:Tf.SHOW.knee,1.2);v*=Math.exp(-dt*2.6);g.p.x=clamp(g.p.x+dx*v*dt,N.west+3,N.east);g.p.z=clamp(g.p.z+dz*v*dt,D.bz+2.2,D.lane[1]);g.vel.set(dx*v,0,dz*v);if(v>3)F.dust(g.p.x,D.y,g.p.z,.6);return'as'};
 for(t=0;t<.16;){t+=tick();yield}M.slow=1;H.st.still=true;for(t=0;t<1.5;){t+=tick();yield}
 /* he looks up */f.vel.set(0,0,0);f.cold=false;f.openHand=false;f.script=()=>{Tf.hold(f,Tf.SHOW.load,.8);f.heat=1.7;face(f,tick());return'as'};We.set(3);if(pl.fly){H.st.still=false;H.fly();H.st.still=true}still(null);for(t=0;t<1.0;){t+=tick();cam(f,.12,2.3-t*.4,1.25,1.35);yield}M.cine=null;
 /* faster than the Field can give it away */D.black=true;const blows=[['th_jabR',.13,-1],['th_jabL',.13,1],['th_hay',.27,0]];Fd.S.load=0;
 for(let i=0;i<3;i++){const [n,w,s]=blows[i];Tf.blink(f,clamp(pl.x+1.7*Math.cos(s*.7),N.west+2,N.east),D.y,pl.z+Math.sin(s*.7)*1.7);f.yaw=Math.atan2(pl.x-f.p.x,-(pl.z-f.p.z));pl.face=f.yaw+Math.PI;let u=0;f.script=(g,dt)=>{g.uu=u=Math.min(1,u+dt/w);return n};still('brace',1);while(u<1)yield;f.did=n;f.since=0;f.script=()=>'walk';f.spd=0;f.vel.set(0,0,0);
  const last=i===2;Fd.S.flash=1;H.st.shake=1;hooksRumble(1,1,last?900:220);F.ring(pl.x,pl.y+1.1,pl.z,last?16:6,{rx:Math.PI/2,ry:-f.yaw,c:last?[5,1.8,.5]:[1,2.4,4.8],life:.35});We.flash(pl.x,pl.y+2,pl.z,last?2:1);Sfx.cue('hit1',last?.9:.6,last?.45:.8);if(last){Fd.take(200);Sfx.cue('boom',.9,.5);We.bolt(pl.x,D.y,pl.z,{k:1.6})}else{Fd.S.load=45*(i+1);M.hp=Math.max(12,M.hp-16);M.hurt=.5;still('reel',i)}for(t=0;t<(last?.02:.15);){t+=tick();yield}}
 /* down */M.hp=6;M.hurt=1;H.st.slow=.12;pl.vx=Math.sin(f.yaw)*21;pl.vz=clamp(-Math.cos(f.yaw)*21,-4,4);pl.vy=6.5;pl.ground=false;still('reel',1);for(t=0;t<.55;){t+=tick();yield}still('down',0);D.crack(pl.x-2,pl.z,3.5);F.dust(pl.x,D.y,pl.z,2);H.st.shake=.8;
 f.script=(g,dt)=>{const X=pl.x-g.p.x,Z=pl.z-g.p.z,l=Math.hypot(X,Z)||1,go=l>3.1?2.1:0;g.vel.set(X/l*go,0,Z/l*go);g.p.x+=g.vel.x*dt;g.p.z+=g.vel.z*dt;g.p.y=D.y;face(g,dt);if(go)return'walk';Tf.hold(g,Tf.SHOW.look,.6);return'as'};
 const low=(h,r,a)=>{const s=Math.atan2(f.p.x-pl.x,-(f.p.z-pl.z))+a;M.cine={p:[pl.x-Math.sin(s)*r,D.y+h,pl.z+Math.cos(s)*r],l:[lerp(pl.x,f.p.x,.45),D.y+.75,lerp(pl.z,f.p.z,.45)]}};
 for(t=0;t<1.8;){t+=tick();M.hp=6;if(t>.5)low(.55,3.4,.55);yield}
 /* he pushes himself up. His arm gives way */for(t=0;t<3.0;){const dt=tick();t+=dt;M.hp=6;const u=t<1.9?Math.min(1,t/1.5):Math.max(0,1-(t-1.9)/.22);arms.story.u=u*u*(3-2*u);if(t>1.9&&!D.dn){D.dn=1;Sfx.cue('hit0',.4,.6);hooksRumble(.5,.3,160)}low(.55,3.2,.55-t*.04);yield}
 /* what is under the rage */f.cold=true;We.set(1);f.openHand=true;f.script=()=>{Tf.hold(f,Tf.SHOW.grief,.45);return'as'};for(t=0;t<4.0;){const dt=tick();t+=dt;M.hp=6;f.J.grip.value=lerp(f.J.grip.value,.15,1-Math.exp(-dt*2));cam(f,.42-t*.05,1.55-t*.06,1.78,1.82);yield}
 /* and he is gone */f.cold=false;f.openHand=false;f.script=()=>{Tf.hold(f,t<1.1?Tf.SHOW.sky:Tf.SHOW.load,.8);f.heat=1.2;return'as'};for(t=0;t<1.6;){t+=tick();M.hp=6;cam(f,.8,5,.6,1.9+t*.4);yield}
 let vy=0;f.aloft=true;We.bolt(f.p.x,D.y,f.p.z,{k:1.8});F.ring(f.p.x,D.y+.2,f.p.z,18,{c:[1.6,2.8,6],life:.6});F.dust(f.p.x,D.y,f.p.z,4);H.st.shake=1;Sfx.cue('boom',.8,.7);hooksRumble(1,1,600);const c0=M.cine.p.slice(),g0=f.p.clone();f.script=(g,dt)=>{Tf.hold(g,Tf.SHOW.up,1);vy=Math.min(150,vy+dt*150);g.vel.set(18,vy,-30);g.p.addScaledVector(g.vel,dt);F.streak([g.p.x,g.p.y,g.p.z],[g.p.x-g.vel.x*.12,g.p.y-vy*.12,g.p.z-g.vel.z*.12],{w:.5,c:[2,3.4,8],a:.8,life:.4});return'as'};
 for(t=0;t<2.6;){t+=tick();M.hp=6;M.cine={p:c0,l:[g0.x+lerp(0,f.p.x-g0.x,.9),Math.min(f.p.y,D.y+190)+1,g0.z+(f.p.z-g0.z)*.9]};yield}
 F.puff(f.p.x,f.p.y,f.p.z,{n:20,v:20,life:.5,size:2,c:[3,5,10],a:.8,add:1});We.now.fla=1;drop(f);S.thor=null;We.set(0);
 /* the people he stood in front of come for him */const w=D.worker||={p:Pe.call('worker',pl.x-9,pl.z+1.5),to:null,wave:0};w.off=false;w.p.x=pl.x-9;w.p.z=pl.z+1.5;w.pose=20;w.to=[pl.x-1.3,pl.z+.5];M.deck=null;talk('gone');for(t=0;t<3.6;){t+=tick();M.hp=6;M.cine={p:[pl.x+3.4-t*.1,D.y+1.5,pl.z+3.9],l:[pl.x-1,D.y+.7,pl.z]};yield}talk('lost2');for(t=0;t<4.2;){t+=tick();M.hp=6;M.cine={p:[pl.x+3.1+t*.5,D.y+1.5+t*.9,pl.z+4+t*.6],l:[pl.x-1,D.y+.7,pl.z]};yield}
 M.cine=null;M.knock=null;free();D.black=false;D.busy=false}
/** what the last page says about the fight */
export function report(){const s=S.stats,m=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');return s&&S.lost?`Everybody got out. That was the fight, and Atlas won it. He could not beat the stranger: he broke his guard ${s.staggers||0} ${s.staggers===1?'time':'times'}, and the man got up every time. Nobody knows where he went.`:s?`The span is standing, in ${m(s.time||0)}. ${s.launched} launched, ${s.bowled} hit by one of their own, ${s.perfect} perfect ${s.perfect===1?'brace':'braces'}, the Field let go ${s.released} ${s.released===1?'time':'times'}.`:''}
Mi.PLAY.bridge=play;Mi.LIST.bridge={title:'The Bridge',brief:'Atlas, chapter one. Something has torn open over the Bridge Street span, and people are still on it. Hold it off them until they are out.',tip:'Hold L2 or the right mouse button to brace, and raise it late for a perfect one. R1 or R lets the stored force go. Hold Square or Q for a heavy blow that breaks guard. A wave you cleared stays cleared.'};
