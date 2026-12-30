import * as Sfx from './sound.js';
// Thor, god of the storm. The lightning lives in him, with his hammer (hammer.js) or without it. It leaves his hand, leaps from enemy to enemy, falls from the sky where
// he looks, and carries him along when he becomes a bolt himself. A storm overhead (weather.js) makes all of it stronger.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as W from './water.js';
import * as We from './weather.js';
import * as Sp from './space.js';
import {scare} from './people.js';
import * as Hm from './hammer.js';
import * as Wi from './wind.js';
import {hand,act as arms,joints} from './figure.js';
import {foes,hero,st,aimAt,blast,explode,face as camDir} from './heroes.js';
const {pl}=K,v=new T.Vector3(),w=new T.Vector3(),h0=new T.Vector3(),h1=new T.Vector3(),heat=new WeakMap();
let hooks={rumble:()=>{},toast:()=>{}},cool=0,skyT=0,held=0,clock=0,flying=[],side=1,idle=0,trail=null;
/** the leap as lightning: where from, where to */
export const dash={on:null,cool:0};
export function init(h){hooks=h;Wi.init(h)}
export function reset(){Wi.reset();dash.on=null;pl.gone=false;held=cool=skyT=0;flying=[];trail=null;home(true);if(hero!=='thor')ham?.g.removeFromParent()}
export const power=()=>1+.5*We.charge();
const open=()=>!pl.up&&!pl.indoor&&!pl.under&&(!Sp.S.mode||Sp.S.mode===4);
const mid=f=>[f.p.x,f.p.y+(f.eye||0),f.p.z];
/** the top of his hammer */
export const tip=o=>ham&&st.hammer&&ham.g.parent?(ham.g.updateWorldMatrix(true,false),o.set(0,Hm.TOP,0).applyMatrix4(ham.g.matrixWorld)):hand(1,o);
// ---- his hammer ----
let ham=null,loading=null,tilt=.8,wind=0,out=null;const last=new T.Vector3(),space=new T.Group(),hq=new T.Quaternion(),hv=new T.Vector3(),UP=new T.Vector3(0,1,0);
/** the hammer in flight lives here, not on him */
export const extra=space;
/** what others may ask: is it in his fist, is it on its way */
export const inHand=()=>!!(ham&&st.hammer&&!out&&!st.hold&&!pl.ride&&!pl.swim),thrown=()=>out,hammerObject=()=>ham;
/** with or without his hammer. The game's switch; a mission can set it too */
export const load=()=>loading||=Hm.build().then(h=>ham=h);
export function hammer(on,quiet){if(on===!!st.hammer)return loading;st.hammer=on;if(on){load();loading.then(()=>{if(!st.hammer||quiet||hero!=='thor')return;place(0);arms.call=.9;if(open())We.jag([pl.x+rn(-9,9),pl.y+140,pl.z+rn(-9,9)],()=>tip(h1),{w:.05,br:9,sky:1,rough:.1});We.flash(pl.x,pl.y+3,pl.z,1);const p=tip(h0);spark([p.x,p.y,p.z],2.4);hooks.rumble(.8,.8,300)})}
 else{if(ham&&!quiet&&hero==='thor'){const p=tip(h0);spark([p.x,p.y,p.z],1.6);F.puff(p.x,p.y-.3,p.z,{n:18,v:1.6,r:.25,life:.7,size:.09,c:[2.4,4.4,9],a:1,add:1,g:-2,shape:2})}home(true);ham?.g.removeFromParent()}return loading}
function home(now){if(now){wind=0;arms.load=0}if(out){out=null;if(!now&&ham){Sfx.cue('metal',.29,.73);const p=hand(1,h0);spark([p.x,p.y,p.z],1.5);arms.call=0;hooks.rumble(.7,.4,150);st.shake=Math.max(st.shake,.18)}}}
/** put it where it belongs: his fist, his belt, or the air */
function place(dt){if(!ham)return;const g=ham.g;if(!st.hammer||hero!=='thor'){g.removeFromParent();return}const v0=[pl.vx,pl.vy,pl.vz];
 if(out){if(g.parent!==space)space.add(g);g.position.copy(out.p);g.scale.setScalar(1.15);g.quaternion.setFromUnitVectors(UP,hv.copy(out.v).normalize()).multiply(hq.setFromAxisAngle(UP,out.t*22));ham.strap(dt,out.v.x,out.v.y,out.v.z);ham.glow.value=1;crackle(dt,1,out.v.x,out.v.y,out.v.z);return}
 const J=joints(),m_=arms.m?.n,belt=st.hold||pl.ride||pl.swim||st.name==='swim',p=belt?J.body:J.ar.fore;if(g.parent!==p){p.add(g);g.scale.setScalar(1);g.updateWorldMatrix(true,false)}
 if(belt){g.position.set(-.235,-.17,.03);g.rotation.set(.08,Math.PI/2,-.06,'YXZ')}
 else{const m=m_,want=wind>0?.3:m==='charge'?.35:m?.startsWith('ham')?.12:arms.call>0||arms.zapR>0?1.12:pl.fly?(pl.speed>14?1.1:.75):m?.2:pl.speed>8?.45:.82;tilt=lerp(tilt,want,1-Math.exp(-dt*(m?30:12)));g.position.set(-.082,-.362,-.018);Hm.hold(g.quaternion,tilt);if(J.grip)J.grip.value=Math.max(J.grip.value,.92)}
 ham.strap(dt,...v0);const c=wind>0?1-wind/WIND:m_==='charge'?arms.m.u:0;ham.glow.value=lerp(ham.glow.value,Math.max(J.storm||0,c),1-Math.exp(-dt*8));if(c>0)crackle(dt,c)}
/** the middle of the hammer's head */
export const reach=(o=h1)=>(ham.g.updateWorldMatrix(true,false),o.set(0,Hm.HEAD,0).applyMatrix4(ham.g.matrixWorld));
/** L1 + Circle: throw it. Again while it is away: call it back */
export function hurl(){if(out){out.back=1;return}if(!inHand())return;if(pl.up||wind>0)return;pl.face=pl.yaw;arms.load=wind=WIND;if(open()&&We.charge()>.4)We.jag([pl.x+rn(-6,6),pl.y+110,pl.z+rn(-6,6)],()=>inHand()?tip(h0):hand(1,h0),{w:.04,br:8,sky:1,rough:.1});hooks.rumble(.4,.9,WIND*1000)}
const WIND=.42;
/** a random spot on the skin of the hammer's head, at its foot when long is false */
function onHead(o){const f=Math.random()*6|0,x=.2,y=.115,z=.108,p=[rn(-x,x),rn(-y,y),rn(-z,z)];p[f>>1]=[x,y,z][f>>1]*(f&1?1:-1);const q=new T.Vector3(p[0],p[1]+Hm.HEAD,p[2]);return()=>{ham.g.updateWorldMatrix(true,false);return o.copy(q).applyMatrix4(ham.g.matrixWorld)}}
/** energy that breaks out of the hammer: arcs that crawl over the head and sparks that leap off it. k is how much, 0 to 1; v is how fast it moves */
function crackle(dt,k,vx=0,vy=0,vz=0){if(!ham?.g.parent)return;const s=Math.hypot(vx,vy,vz);ham.glow.value=Math.max(ham.glow.value,k*1.6);for(let n=dt*(14+34*k)+Math.random();n>=1;n--){const a=onHead(new T.Vector3()),b=onHead(new T.Vector3()),p=a();if(Math.random()<.4)We.jag(a,b,{w:.006+.006*k,br:1,life:rn(.09,.17),rough:.24,halo:.6});else{const r=rn(.35,.8)+k*.9,d=hv.set(rn(-1,1),rn(-.8,1),rn(-1,1)).normalize().multiplyScalar(r);if(s>5)d.set(d.x-vx/s*r*1.6,d.y-vy/s*r*1.6,d.z-vz/s*r*1.6);const e=d.clone();/* the far end flies along with it */We.jag(a,()=>{const q=a();return[q.x+e.x,q.y+e.y,q.z+e.z]},{w:.008+.009*k,br:2.4,life:rn(.1,.2),re:.07,rough:.2,halo:.7})}}
 const p=reach(h1);F.puff(p.x,p.y,p.z,{once:1,n:1,v:0,r:0,size:.75+.75*k,c:[1,1.9,5],a:.35+.4*k,add:1});if(Math.random()<dt*60*k)F.puff(p.x,p.y,p.z,{n:2,v:3.5,r:.15,life:.4,size:.06,c:[4,6.5,12],a:1,add:1,g:7,drag:1,shape:2});if(Math.random()<dt*12)We.flash(p.x,p.y+.6,p.z,.35+.4*k)}
function loose(){Sfx.cue('air',.45,.52);const a=aimAt(130);const p=hand(1,new T.Vector3()),d=new T.Vector3(a.x-p.x,a.y-p.y,a.z-p.z),D=d.length()||1;out={p,v:d.multiplyScalar(95/D),t:0,back:0,far:D,f:a.f||null,done:new Set(),e:[a.x,a.y,a.z],hits:0,tr:0};F.ring(p.x,p.y,p.z,2.2,{c:[1.3,2.3,5],life:.3});hooks.rumble(.9,.6,180);scare(pl.x,pl.z,12,2,pl.y)}
function strikeAt(p,k,big){Sfx.at('metal',...p,.48,155,.62);We.flash(p[0],p[1]+1,p[2],.9*k);spark(p,2);if(big){thunder(p[0],p[1]+.3,p[2],.8*k);blast(p[0],p[1],p[2],4.8,17,{up:.7,kind:'bolt'});if(We.charge()>.9&&!pl.under)We.bolt(p[0],p[1],p[2],{k:1})}st.shake=Math.max(st.shake,.3)}
function soar(dt){if(wind>0){pl.face=pl.yaw;if(!inHand())wind=0;else if((wind-=dt)<=.09&&arms.load>0){arms.load=0;arms.throw_=.3}if(wind<=0&&inHand())loose()}if(!out)return;const o=out,k=power();o.t+=dt;if(!o.back){if(o.f&&!o.f.dead){const q=mid(o.f);o.e=q}hv.set(o.e[0]-o.p.x,o.e[1]-o.p.y,o.e[2]-o.p.z);const L=hv.length();if(L<95*dt+.4||o.t>2.2){o.p.set(...o.e);if(o.far<128||o.f){if(o.f&&!o.f.dead){o.done.add(o.f);o.f.hit(6.5*k,'bolt',{dir:[o.v.x/95,0,o.v.z/95],f:20,up:.8,fin:1})}strikeAt(o.e,k,1);o.hits++;st.slow=Math.min(st.slow,.3)}o.back=1;o.done=new Set(o.f?[o.f]:[]);o.t=0}else o.v.copy(hv).multiplyScalar(95/L)}
 if(o.back){hand(1,hv).sub(o.p);const L=hv.length(),s=Math.max(60+110*o.t,Math.hypot(pl.vx,pl.vy,pl.vz)*1.6+30);if(L<s*dt+.5||o.t>5){home();return}hv.multiplyScalar(s/L);o.v.lerp(hv,1-Math.exp(-dt*9-.02));if(o.t>.6)o.v.copy(hv)}
 const a=[o.p.x,o.p.y,o.p.z];o.p.addScaledVector(o.v,dt);const b=[o.p.x,o.p.y,o.p.z];F.streak(a,b,{w:.17,c:[1.1,2.1,5],a:.7,life:.2});
 for(const f of[...foes]){if(f.dead||f.quiet||o.done.has(f)||f===o.f&&!o.back)continue;if(f.dist(...b)<1.5||f.dist((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)<1.5){o.done.add(f);o.hits++;f.hit(3.4*k,'bolt',{dir:[o.v.x/95,0,o.v.z/95],f:13,up:.7,fin:1});spark(mid(f),1.4);hooks.rumble(.5,.5,90)}}
 if((o.tr-=dt)<=0){o.tr=.035;const q=o.p,s=o.v.length();We.jag(()=>q,[q.x-o.v.x/s*3+rn(-.7,.7),q.y-o.v.y/s*3+rn(-.7,.7),q.z-o.v.z/s*3+rn(-.7,.7)],{w:.018,br:2.5,life:.16,rough:.17,halo:.6})}}
function spark(p,k=1){F.puff(...p,{n:Math.ceil(7*k),v:7,life:.35,size:.075,c:[4,6.5,12],a:1,add:1,g:12,drag:.8,shape:2});F.puff(...p,{n:1,v:0,life:.1,size:1.1*k,c:[1.5,2.7,6],a:.8,add:1})}
/** a second of lightning is more than a car can take */
function burn(it,dir,k){if(it?.body&&!it.kind)it=it.body;if(!it)return;const mass=it.pos?1300:it.mass,q=heat.get(it),n=(q&&clock-q.at<3?q.n:0)+k;heat.set(it,{n,at:clock});if(mass>600&&(it.pos||it.kind?.startsWith('car'))){if(n>3){heat.delete(it);const b=it.pos?B.wakeCar(it):it.p?it:B.wake(it);if(b){b.smoke=12;explode(b.p.x,b.p.y,b.p.z,6,15,1.1)}}}else if(mass<=600){const b=it.p?it:B.wake(it);if(b){if(b.sleep)B.wake({body:b});const f=clamp(1500/mass,2,11);b.v.x+=dir[0]*f;b.v.z+=dir[2]*f;b.v.y+=f*.5}}}
/** R2: lightning from the hand to whatever he looks at, and on to the next ones. The longer it runs, the farther it jumps */
export function zap(){if(cool>0||st.hold)return;Sfx.cue('arc',.35);Sfx.cue('shot',.17,.63);cool=.23;side=inHand()?1:held>.3?-side:1;pl.face=pl.yaw;const a=aimAt(95),k=power(),n=1+Math.min(5,Math.floor(held/.35))+(k>1.4?2:0);(inHand()?tip(v):hand(side,v));const o=[v.x,v.y,v.z],e=[a.x,a.y,a.z],D=Math.hypot(e[0]-o[0],e[1]-o[1],e[2]-o[2])||1,d=[(e[0]-o[0])/D,(e[1]-o[1])/D,(e[2]-o[2])/D];arms[side>0?'zapR':'zapL']=.3;
 const s_=side,from=()=>inHand()?tip(h0):hand(s_,h0);We.jag(from,a.f?()=>mid(a.f):e,{w:.026,br:4,life:.27,re:.09,glow:.42});if(k>1.2||held>.9)We.jag(from,e,{w:.012,br:3,life:.24,re:.07,rough:.17,halo:.5});We.flash(...e.map((q,i)=>q-d[i]*3),.42*k);
 let it=a.o?.item||null,best=D;if(!a.f)for(const L of[B.bodies,B.env.traffic])for(const b of L){if(b.gone||b.held)continue;const p=b.p||{x:b.pos[0],y:b.pos[1]+.8,z:b.pos[2]};w.set(p.x-o[0],p.y-o[1],p.z-o[2]);const s=w.x*d[0]+w.y*d[1]+w.z*d[2];if(s>0&&s<best&&Math.hypot(w.x-d[0]*s,w.y-d[1]*s,w.z-d[2]*s)<1.6){best=s;it=b}}
 let hit=0;if(a.f){a.f.hit(2.3*k,'bolt',{dir:[d[0],0,d[2]],f:7,up:.5});spark(mid(a.f),1);hit=1;/* and on to the others */const done=new Set([a.f]);let p=mid(a.f),last=a.f;for(let i=0;i<n;i++){let b=null,m=17;for(const f of foes){if(f.dead||f.quiet||done.has(f)||f.kind==='bomb')continue;const q=mid(f),l=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])-f.R;if(l<m){m=l;b=f}}if(!b)break;done.add(b);const q=mid(b);const u=last;We.jag(()=>mid(u),()=>mid(b),{w:.02,br:3,life:.26,re:.1,rough:.14});last=b;spark(q,.8);b.hit(1.6*k*Math.pow(.86,i),'bolt',{dir:[0,0,0],f:4,up:.5});p=q;hit++}}
 else if(it){burn(it,d,k);spark(e,1.2)}else if(D<94){spark(e,1);if(K.wet(e[0],e[2])&&e[1]<1){W.disturb(e[0],e[2],1.2,.12);F.spray(e[0],e[1],e[2],.5)}else F.puff(...e,{n:3,v:.7,dir:[0,1.4,0],life:1.1,size:.35,grow:.9,c:[.13,.13,.15],a:.4})}
 scare(e[0],e[2],20,1.5,e[1]);st.shake=Math.max(st.shake,.1+.05*hit);hooks.rumble(.35,.7,110)}
/** L1 + X: a bolt out of the sky onto the spot he looks at */
export function skyBolt(){if(skyT>0||st.hold)return;if(!open()){hooks.toast(Sp.S.mode?'No clouds up here. Call the lightning down in the city.':'He needs open sky above him for this.');skyT=1;return}
 skyT=.5;const a=aimAt(190),f=a.f,k=power(),x=f?a.x:a.x+(a.nx||0)*.7,z=f?a.z:a.z+(a.nz||0)*.7,y=f?a.y:Math.max(a.y,We.under(x,z));pl.face=pl.yaw;arms.call=.42;We.bolt(x,y,z,{k:k>1.4?1.25:1});
 if(K.wet(x,z)&&y<2)W.splash(x,z,16,2);if(f&&!f.dead)f.hit(4.5*k,'bolt');let car=null,m=3.2;for(const c of B.env.traffic){const d=Math.hypot(c.pos[0]-x,c.pos[2]-z);if(d<m&&Math.abs(c.pos[1]-y)<3){m=d;car=c}}for(const L of[B.bodies,a.o?.item?[a.o.item]:[]])for(const b of L){const p=b.p||b,mass=b.mass;if(mass>600&&b.kind?.startsWith('car')&&Math.hypot(p.x-x,p.z-z)<m){m=Math.hypot(p.x-x,p.z-z);car=b}}if(car)for(let i=0;i<4;i++)burn(car,[0,0,0],1);
 blast(x,y+.4,z,6.5*Math.sqrt(k),17,{up:.95,kind:'bolt'});F.dust(x,y,z,1.4);F.chips(x,y+.2,z,1.4,[.2,.2,.2],y);scare(x,z,34,7,y);const d=Math.hypot(x-pl.x,z-pl.z);st.shake=Math.max(st.shake,clamp(1-d/90,.15,.8));hooks.rumble(clamp(1.1-d/90,.3,1),1,260)}
/** R1: he turns into lightning, and is somewhere else */
export function bolt(){if(dash.cool>0||dash.on||pl.ride||pl.swim&&0)return;const d=camDir();if(pl.ground&&d[1]<.2)d[1]=0;const l=Math.hypot(...d)||1;for(let i=0;i<3;i++)d[i]/=l;const far=(pl.up||pl.indoor?14:We.charge()>.9?70:50),r=K.ray(pl.x,pl.y+1.1,pl.z,d,far+1),max=r?Math.max(0,r.t-.9):far;
 for(let t=max;t>=1.5;t-=.5){const x=pl.x+d[0]*t,z=pl.z+d[2]*t;let y=pl.y+d[1]*t;const L=K.solidsAt(x,z);if(!pl.up&&!K.wet(x,z)&&(!Sp.S.mode||Sp.S.mode===4)){const g=K.groundAt(x,z,y+1.4,L);if(g>y-.9||y<g)y=Math.max(y,g)}if(pl.up&&(x<pl.up.x0+.5||x>pl.up.x1-.5||z<pl.up.z0+.5||z>pl.up.z1-.5))continue;if(!K.clear(x,y,z,L,.01))continue;
  if(st.hold)return;Sfx.cue('arc',.5,.65);Sfx.cue('air',.35);dash.cool=.55;dash.on={t:0,T:.09+t*.0016,a:[pl.x,pl.y,pl.z],b:[x,y,z],d,L:t,done:new Set()};pl.gone=true;pl.face=pl.yaw;F.puff(pl.x,pl.y+1.1,pl.z,{n:2,v:0,life:.16,size:3,c:[1.6,2.9,6.5],a:.9,add:1});if(pl.ground)F.ring(pl.x,pl.y+.1,pl.z,4,{c:[1,1.8,4],life:.35});hooks.rumble(.8,.8,160);return}}
/** one frame of being lightning. True while it lasts */
export function ride(dt){const o=dash.on;if(!o)return false;const t0=clamp(o.t/o.T,0,1);o.t+=dt;const t=clamp(o.t/o.T,0,1),at=q=>[lerp(o.a[0],o.b[0],q),lerp(o.a[1],o.b[1],q)+1.1,lerp(o.a[2],o.b[2],q)],A=at(t0),C=at(t);We.jag(A,C,{w:.05,br:4,life:.34,rough:.09});We.jag(A,C,{w:.02,br:3,life:.26,rough:.2,halo:.4});[pl.x,pl.y,pl.z]=[C[0],C[1]-1.1,C[2]];We.flash(C[0],C[1]+2,C[2],.8);
 const k=power(),seg=(t-t0)*o.L;for(const f of[...foes]){if(f.dead||o.done.has(f))continue;let n=99;for(let s=0;s<=seg+.8;s+=.8)n=Math.min(n,f.dist(A[0]+o.d[0]*s,A[1]+o.d[1]*s,A[2]+o.d[2]*s));if(n<2.2){o.done.add(f);f.hit(5*k,'bolt',{dir:[o.d[0],0,o.d[2]],f:13,up:.9,fin:1});spark(mid(f),1.4);st.slow=.3}}
 if(open())for(let s=2;s<seg;s+=7)blast(A[0]+o.d[0]*s,A[1]-.5,A[2]+o.d[2]*s,2.6,9,{dir:o.d,up:.6,max:1700,kind:'none'});scare(C[0],C[2],16,4,pl.y);
 if(t>=1){dash.on=null;pl.gone=false;const u=pl.fly?34:9;pl.vx=o.d[0]*u;pl.vz=o.d[2]*u;pl.vy=pl.fly?o.d[1]*u:0;F.puff(C[0],C[1],C[2],{n:20,v:8,life:.4,size:.1,c:[4,6.5,12],a:1,add:1,drag:2,shape:2});F.puff(...C,{n:2,v:0,life:.15,size:3,c:[1.6,2.9,6.5],a:.9,add:1});if(!pl.fly){F.ring(C[0],pl.y+.1,C[2],5,{c:[1.1,2,4.4],life:.4});F.dust(C[0],pl.y,C[2],.7)}st.shake=Math.max(st.shake,.35)}return true}
/** something he has thrown carries lightning with it until it lands */
export function charged(b){flying.push({b,t:0,s:b.v.length()})}
/** after the clap or a full thunder punch */
export function thunder(x,y,z,k=1){Sfx.at('storm',x,y,z,.48,180,1.35,.55);const n=Math.round(5+4*k);for(let i=0;i<n;i++){const a=i/n*6.283+Math.random()*.5,r=(3.4+2.6*k)*(.7+Math.random()*.5);We.jag([x,y,z],[x+Math.cos(a)*r,y-.7+Math.random()*.8,z+Math.sin(a)*r],{w:.018+.008*k,br:3,life:.26,rough:.15})}We.flash(x,y+2,z,.9*k);F.ring(x,y-.8,z,11*k,{c:[1.4,2.4,5],life:.5});F.puff(x,y,z,{n:2,v:0,life:.13,size:2.2*k,c:[1,1.8,4],a:.55,add:1})}
/** called up when he changes the weather */
export function call(){Sfx.weatherClap();arms.call=1;if(open()){const s=[pl.x+(Math.random()-.5)*12,pl.y+150,pl.z+(Math.random()-.5)*12];We.jag(s,()=>inHand()?tip(h1):hand(1,h1),{w:.055,br:10,sky:1,rough:.10});We.flash(pl.x,pl.y+30,pl.z,1.2);We.now.fla=Math.max(We.now.fla,.6);F.ring(pl.x,pl.y+.15,pl.z,8,{c:[1.1,2,4.4],life:.6})}hooks.rumble(.6,.9,350)}
export function step(dt,I){clock+=dt;Wi.step(dt,I);cool=Math.max(0,cool-dt);skyT=Math.max(0,skyT-dt);dash.cool=Math.max(0,dash.cool-dt);const free=!st.hold&&!pl.ride&&!pl.swim;
 if(I.fire&&free&&!pl.up){held+=dt;zap()}else held=0;if(st.shield&&!pl.up){/* a wall of lightning in front of him */for(let n=dt*34+Math.random();n>=1;n--){const y=pl.y+rn(.3,2.1),a=pl.face+rn(-1.1,1.1),b=a+rn(-.7,.7),r=1.25;We.jag([pl.x+Math.sin(a)*r,y,pl.z-Math.cos(a)*r],[pl.x+Math.sin(b)*r,y+rn(-.8,.8),pl.z-Math.cos(b)*r],{w:.012,br:1.6,life:rn(.1,.2),rough:.2,halo:.6})}}
 for(let i=flying.length-1;i>=0;i--){const o=flying[i],b=o.b;o.t+=dt;const s=b.v.length();if(Math.random()<dt*30){const r=()=>(Math.random()-.5)*2;We.jag([b.p.x+r()*b.h.x,b.p.y+r()*b.h.y,b.p.z+r()*b.h.z],[b.p.x+r()*b.h.x*1.4,b.p.y+r()*b.h.y*1.6,b.p.z+r()*b.h.z*1.4],{w:.014,br:1,life:.13,halo:.5})}
  if(b.gone||o.t>4){flying.splice(i,1)}else if(o.t>.08&&s<o.s*.72){flying.splice(i,1);thunder(b.p.x,b.p.y+.6,b.p.z,.9);blast(b.p.x,b.p.y,b.p.z,6,12,{up:.8,kind:'bolt'});st.shake=Math.max(st.shake,.4)}else o.s=lerp(o.s,s,.3)}
 joints().storm=Math.max(held>0||skyT>0||st.shield?.8:0,arms.call>0||dash.on?1:0,We.charge()*.22,pl.fly?clamp((pl.speed-20)/120,0,.6):0);}
// ---- lightning on his body ----
// places on his skin and armour: joint, spot in the joint's own space, how far it bulges out
const SPOT={handL:[L=>L.al.fore,[0,-.31,0]],handR:[L=>L.ar.fore,[0,-.31,0]],elbowL:[L=>L.al.fore,[-.07,0,.05]],elbowR:[L=>L.ar.fore,[.07,0,.05]],shoulderL:[L=>L.al,[-.10,.10,0]],shoulderR:[L=>L.ar,[.10,.10,0]],chest:[L=>L.body,[0,.42,-.21]],back:[L=>L.body,[0,.36,.24]],belt:[L=>L.body,[0,.13,-.21]],beard:[L=>L.head,[0,-.12,-.17]],kneeL:[L=>L.ll.shin,[0,.02,-.11]],kneeR:[L=>L.lr.shin,[0,.02,-.11]],footL:[L=>L.ll.shin,[0,-.42,-.06]],footR:[L=>L.lr.shin,[0,-.42,-.06]]};
const spot=n=>{const o=new T.Vector3();return()=>{const [g,p]=SPOT[n],j=g(joints());j.updateWorldMatrix(true,false);return o.set(...p).applyMatrix4(j.matrixWorld)}};
const PAIRS=[['handR','elbowR'],['handL','elbowL'],['elbowR','shoulderR'],['elbowL','shoulderL'],['shoulderR','chest'],['shoulderL','chest'],['chest','belt'],['shoulderL','back'],['shoulderR','back'],['beard','chest'],['belt','kneeR'],['belt','kneeL'],['kneeR','footR'],['kneeL','footL'],['handR','belt'],['handL','belt']],TRAIL=['handL','handR','footL','footR','shoulderL','shoulderR','back','footL','footR'],any=L=>L[Math.random()*L.length|0],rn=(a,b)=>a+(b-a)*Math.random();
/** after he has his pose: sparks that crawl over him, more of them the faster he goes, and lightning that streams off his hands and feet */
export function late(dt,run){soar(dt);place(dt);if(pl.gone||pl.ride||dt<1e-4)return;const sp=Math.hypot(pl.vx,pl.vy,pl.vz),f=clamp((sp-14)/80,0,1),fast=pl.fly?f>.05:run&&sp>15&&pl.ground;
 if((idle-=dt)<=0){idle=rn(.7,1.3)*lerp(lerp(1,.4,We.charge()),.075,fast?.4+.6*f:0);const [a,b]=any(PAIRS),q=spot(a),r=spot(b),u=q(),x=u.x-pl.x,z=u.z-pl.z,l=Math.hypot(x,z)||1;We.jag(q,r,{w:.0055+.003*f,br:fast?1.5:.6,life:rn(.12,.24),re:.06,rough:.2,halo:.35,bow:[x/l*.07,.02,z/l*.07]})}
 if(fast&&(trail=(trail||0)-dt)<=0){trail=lerp(.06,.028,f);const n=any(TRAIL),q=spot(n),u=q(),r=Math.min(sp*.035,3.2)+rn(.4,1.6),e=[u.x-pl.vx/sp*r+rn(-.5,.5)*(1+f),u.y-pl.vy/sp*r+(pl.fly?rn(-.5,.5)*(1+f):-Math.min(u.y-pl.y,.5)+rn(0,.3)),u.z-pl.vz/sp*r+rn(-.5,.5)*(1+f)];
  We.jag(q,e,{w:.010+.010*f,br:2.5,life:rn(.12,.2),rough:.16,halo:.6})}}
