import * as Sfx from './sound.js';
// Sigil, the magic wielder. Beside bolts, shield, teleport and moving things with the mind she has five spells, taken from the lotus and the
// tree on her suit: binding roots, the gravity well, mirror selves, the lotus, and leaving her body as a spirit.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as W from './water.js';
import * as Sp from './space.js';
import {scare} from './people.js';
import {hand,act as arms,cloth,pose} from './figure.js';
import {busy} from './melee.js';
import {pin,proud} from './odin.js';
import * as Lk from './sigillook.js';
import {foes,hero,st,aimAt,blast,bolt,face as camDir} from './heroes.js';
const {pl}=K,V3=T.Vector3,rn=(a,b)=>a+Math.random()*(b-a),GOLD=[3.4,1.7,.35],DGOLD=[1.7,.78,.14],VIO=[1.7,.8,3.6],DVIO=[1.1,.5,2.4],TEAL=[.5,1.9,2.2];
const mid=f=>[f.p.x,f.kind==='colossus'?clamp(pl.y+1,f.p.y+3,f.p.y+20):f.p.y+(f.eye||0),f.p.z];
let hooks={rumble:()=>{},toast:()=>{},heal:()=>{}},clock=0;export function init(h){hooks={...hooks,...h}}
export const extra=new T.Group();
/** her spells. Everything about their buttons is here: code is the key on the keyboard, pad the button on the controller, held with L1 if mod
 * is set (numbers as in pad.js). cool: seconds until it can be cast again */
export const SPELLS=[
 {id:'roots',name:'Binding roots',line:'Binding roots hold a group in place',code:'KeyJ',key:'J',mod:1,pad:1,button:'L1 + Circle',cool:9},
 {id:'well',name:'Gravity well',line:'Gravity well, again to hurl it',code:'KeyX',key:'X',mod:1,pad:3,button:'L1 + Triangle',cool:8},
 {id:'mirror',name:'Mirror selves',line:'Mirror selves draw fire and cast with her',code:'KeyB',key:'B',mod:0,pad:12,button:'D-pad up',cool:24},
 {id:'lotus',name:'Lotus bloom',line:'Lotus bloom, heals and throws enemies back',code:'KeyZ',key:'Z',mod:1,pad:2,button:'L1 + Square',cool:14},
 {id:'spirit',name:'Spirit form',line:'Spirit form, through walls. Again to return',code:'KeyF',key:'F',mod:0,pad:13,button:'D-pad down',cool:12}];
export const S={wait:{roots:0,well:0,mirror:0,lotus:0,spirit:0},roots:null,well:null,copies:null,lotus:null,out:null,/* whom an enemy takes for her, while it moves */fooled:null};
const free=()=>!pl.ride&&!pl.up&&!pl.swim&&!st.hoist&&!st.climb;
let kit=null;/** everything is made once, unseen */
export function prepare(){if(kit)return kit;kit={roots:Lk.roots(128),tree:Lk.seal(Lk.treeTex(),[.8,.32,.05],[2.1,.95,.2]),seal:Lk.seal(Lk.lotusTex(),[1.3,.6,.12],[3.6,2,.7]),lotus:Lk.lotus(),well:Lk.well(),under:[0,1,2].map(()=>Lk.seal(Lk.lotusTex(),[.45,.22,1.1],[1.4,.8,2.8])),copies:[0,1,2].map(()=>new Lk.Twin('live')),body:new Lk.Twin('frozen'),ghost:new Lk.Twin('spirit'),bodySeal:Lk.seal(Lk.lotusTex(),[.5,.25,1.2],[1.6,.9,3.2])};
 for(const q of[kit.roots,kit.tree,kit.seal,kit.lotus,kit.well,kit.bodySeal,...kit.under])extra.add(q.m);for(const q of[...kit.copies,kit.body,kit.ghost])extra.add(q.g);return kit}
const FIG=()=>[K.fig,cloth];
/** make the copies too, so that their first use does not stop the picture */
export function rehearse(){prepare();for(const q of[...kit.copies,kit.body,kit.ghost]){q.take(FIG());q.hide()}}
export function reset(){if(S.out)home(true);endWell();endCopies(true);S.roots=S.lotus=null;S.fooled=null;for(const k in S.wait)S.wait[k]=0;if(kit){for(const q of[kit.roots,kit.tree,kit.seal,kit.lotus,kit.well,kit.bodySeal,...kit.under])q.m.visible=false;kit.body.hide();kit.ghost.hide()}}
/** a spell by its name; true when it was cast */
export function cast(id){const q=SPELLS.find(s=>s.id===id);if(!q||hero!=='magic'||st.still)return false;
 if(id==='well'&&S.well){throwWell();return true}if(id==='spirit'&&S.out){if(!S.out.wait)S.out.back=true;return true}if(S.out){hooks.toast('She has to return to her body first.');return false}
 if(!free()||pl.indoor){hooks.toast('She needs open space for this.');return false}if(S.wait[id]>0){hooks.toast(q.name+' is ready again in '+Math.ceil(S.wait[id])+' s.');return false}
 prepare();if(DO[id]()===false)return false;S.wait[id]=q.cool;return true}
const DO={roots:castRoots,well:castWell,mirror:castMirror,lotus:castLotus,spirit:castSpirit};
/** the button of a spell on the keyboard */
export function key(code){const q=SPELLS.find(s=>s.code===code);if(!q)return false;cast(q.id);return true}
/** ordinary buttons while a spell has her hands: true when it was dealt with */
export function takes(b){if(S.out){if(b==='fire'||b==='melee')lunge();else if(b==='a3'&&!S.out.wait)S.out.back=true;return true}if(S.well&&(b==='fire'||b==='melee')){throwWell();return true}return !!S.well&&b==='aim'}
/** the ground where she looks; close in front of her when she looks at the sky */
function spot(max){const a=aimAt(max);let {x,z}=a,y=a.y;if(!a.f&&!a.o){const d=camDir(),l=Math.hypot(d[0],d[2])||1;x=pl.x+d[0]/l*22;z=pl.z+d[2]/l*22;y=pl.y+2}else if(a.nx||a.nz){x+=a.nx*2;z+=a.nz*2}let g=K.groundAt(x,z,y+.6,K.solidsAt(x,z));if(K.wet(x,z))g=Math.max(g,W.waterY(x,z));if(!isFinite(g)||g<y-40)g=y-1.2;return{x,y:g,z,a}}
const near=(f,x,y,z,R,up=13)=>!f.dead&&!f.quiet&&f.kind!=='bomb'&&Math.hypot(f.p.x-x,f.p.z-z)<R+Math.min(f.R,1.5)&&f.p.y>y-3&&f.p.y<y+up;
const petals=(x,y,z,n=16,c=GOLD)=>F.puff(x,y,z,{n,v:3.4,r:.5,dir:[0,1.4,0],life:1.1,size:.13,c,a:.95,add:1,g:1.2,drag:1.6,shape:1});
// ---- binding roots ----
const RR=8.5,HOLD=5.2;
function castRoots(){const {x,y,z}=spot(75),q=S.roots={x,y,z,t:0,tick:.6,held:new Map()},k=kit.roots;pl.face=pl.yaw;arms.call=.6;k.clear();k.u.uOut.value=0;
 /* the net: arches that break out of the street and dive back in, and claws round the edge */
 const at=(a,r)=>{const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;let g=K.groundAt(X,Z,y+1.4,K.solidsAt(X,Z));if(!isFinite(g)||Math.abs(g-y)>2)g=y;return[X,g,Z]};
 for(let i=0;i<20;i++){const a=i*2.4+rn(-.2,.2),r=RR*Math.sqrt((i+.5)/20)*.92,b=a+rn(.5,1.2)*(i%2?1:-1),p=at(a,r),e=at(b,clamp(r+rn(-2,2),.8,RR));k.add(0,p,e,rn(.05,.13),rn(.35,1.1),rn(0,9),r/RR*.28,.4)}for(let i=0;i<14;i++){const a=rn(0,6.283),p=at(a,rn(1,RR*.9)),e=at(a+rn(-.5,.5),rn(1,RR*.9));k.add(0,p,e,rn(.025,.05),rn(.2,.7),rn(0,9),rn(.05,.3),.5)}
 for(let i=0;i<16;i++){const a=i/16*6.283+rn(-.12,.12),p=at(a,RR*rn(.86,1.02)),e=at(a+rn(-.3,.3),RR*rn(.42,.6));k.add(1,p,e,rn(.10,.19),rn(1.5,3.3),rn(0,9),.2+rn(0,.12),.55);k.add(1,[p[0]+rn(-.25,.25),p[1],p[2]+rn(-.25,.25)],e,rn(.04,.08),rn(1.2,2.8),rn(0,9),.3+rn(0,.12),.6)}
 Sfx.at('boom',x,y,z,.4,140,.7);Sfx.at('magic',x,y,z,.4,140,.6);Sfx.cue('magic',.2,.7);F.ring(x,y+.15,z,RR*1.1,{c:DGOLD,life:.5});F.dust(x,y,z,2.4);for(let i=0;i<10;i++){const p=at(i*.628,rn(2,RR));F.chips(...p,.8,[.17,.16,.15],p[1]);F.dust(...p,.7)}
 blast(x,y+.3,z,RR*.8,4,{up:.7,max:500,kind:'none'});scare(x,z,26,4,y);st.shake=Math.max(st.shake,.4);hooks.rumble(.7,.6,420)}
function stepRoots(dt){const q=S.roots;if(!q)return;q.t+=dt;const k=kit.roots,{x,y,z}=q,over=q.t>HOLD,o=clamp((q.t-HOLD)/.6,0,1);k.m.visible=true;k.u.uAge.value=q.t;k.u.uOut.value=o*o;
 const s=kit.tree;s.m.visible=true;s.m.position.set(x,y+.06,z);s.m.scale.setScalar(RR*1.12);s.u.uT.value=clock;s.u.uK.value=clamp(q.t*3.2,0,1.3);s.u.uA.value=(.6+.2*Math.sin(clock*5))*(1-o);
 for(const f of[...foes]){let h=q.held.get(f);if(f.dead){q.held.delete(f);continue}if(!h){if(over||q.t<.12||!near(f,x,y,z,RR))continue;h={x:f.p.x,y:f.p.y,z:f.p.z,t:proud(f)?2.4:9};q.held.set(f,h);/* it winds round whoever it caught, and climbs up to those in the air */
    const g=Math.max(K.groundAt(h.x,h.z,h.y+.4,K.solidsAt(h.x,h.z)),y-2),H=f.H||(f.kind==='colossus'?16:f.big?3.2:f.kind==='soldier'?1.55*(f.m.scale?.y||1):f.R*1.3),R=f.kind==='colossus'?4.4:f.H?Math.min(f.R,3)*.9+.2:f.kind==='soldier'?.46*(f.m.scale?.y||1):f.R*.9,low=h.y-g>1.6,w=clamp(R*.16,.07,.4),n=low?2:3,b=low?h.y-H*.5:g;
    for(let i=0;i<n;i++)k.add(2,[h.x,b,h.z],[R*rn(.95,1.15),H*rn(.72,1),rn(1.5,2.3)*(i%2?-1:1)],w*rn(.7,1),0,i*2.1+rn(0,.6),q.t+(low?.25:0)+i*.05,.42);if(low)for(let i=0;i<3;i++)k.add(0,[h.x+rn(-1.6,1.6),g,h.z+rn(-1.6,1.6)],[h.x+rn(-.3,.3),b+.2,h.z+rn(-.3,.3)],w*1.5,.3,rn(0,9),q.t,.3);
    f.hit(2,'beam');F.dust(h.x,g,h.z,.6);if(f.dead)continue}
  h.t-=dt;if(over||h.t<0)continue;pin(f,h)}
 if((q.tick-=dt)<=0&&!over){q.tick=.6;for(const [f,h] of q.held)if(!f.dead&&h.t>0){f.hit(1.1,'beam');if(!f.dead)pin(f,h);const m=mid(f);F.puff(...m,{n:4,v:1.4,life:.5,size:.07,c:GOLD,a:1,add:1,shape:2})}}
 if(Math.random()<dt*22*(1-o)){const a=rn(0,6.283),r=RR*Math.sqrt(Math.random());F.puff(x+Math.cos(a)*r,y+.2,z+Math.sin(a)*r,{n:1,v:.3,dir:[0,1.8,0],life:1.1,size:.06,c:GOLD,a:1,add:1,shape:2})}
 if(o>=1){S.roots=null;k.m.visible=s.m.visible=false;k.clear()}}
export const bound=()=>S.roots?.held;
// ---- the gravity well ----
const GR=17,GATHER=.9,KEEP=7,MOST=11;const firm=f=>f.dead||f.big||f.quiet||f.H>7||f.rise>0||/colossus|bomb|jammer|rift|getaway|worm/.test(f.kind);
function castWell(){if(st.hold){hooks.toast('She has to put that down first.');return false}const s=spot(26),y=Math.max(s.y+5.5,s.a.f?s.a.y+1:0);S.well={p:new V3(s.x,y,s.z),v:new V3(),t:0,fly:0,k:0,L:[],grab:0,hit:0,burnt:new Set()};st.shield=false;pl.face=pl.yaw;Sfx.cue('magic',.4,.45);Sfx.at('boom',s.x,y,s.z,.35,160,.45);hooks.rumble(.6,.8,500);F.ring(s.x,y,s.z,9,{c:DVIO,life:.7})}
const inWell=q=>S.well.L.some(e=>e.q===q);
function stepWell(dt){const o=S.well;if(!o)return;o.t+=dt;const w=kit.well,p=o.p;o.k=lerp(o.k,1,1-Math.exp(-dt*5));w.m.visible=true;
 if(!free()&&!o.fly){endWell();return}
 if(!o.fly){/* it gathers where it was cast, then follows her eyes */pl.face=pl.yaw;arms.zapR=arms.zapL=.15;st.shake=Math.max(st.shake,.07);
  if(o.t>GATHER){const d=camDir(),R=10+o.L.length*.25,X=pl.x+d[0]*R,Z=pl.z+d[2]*R,g=K.wet(X,Z)?W.waterY(X,Z):K.groundAt(X,Z,pl.y+6,K.solidsAt(X,Z)),Y=Math.max(pl.y+4.6+d[1]*R,(isFinite(g)&&g>-50?g:pl.y-9)+3.6);const q=1-Math.exp(-dt*3.4);p.x=lerp(p.x,X,q);p.y=lerp(p.y,Y,q);p.z=lerp(p.z,Z,q)}
  /* what is loose in the street wakes up and comes */
  if((o.grab-=dt)<=0&&o.t<KEEP-1){o.grab=.18;const heavy=o.L.filter(e=>e.b&&e.q.mass>600).length;if(o.L.length<MOST)B.blast(p.x,Math.max(p.y-4,pl.y+.5),p.z,GR*.72,.5,{up:1,max:heavy>=4?500:2700});
   for(const b of B.bodies){if(o.L.length>=MOST)break;if(b.held||b.gone||b.sleep||b.mass>2700||b.p.distanceTo(p)>GR||b.mass>600&&o.L.filter(e=>e.b&&e.q.mass>600).length>=4)continue;b.held='well';o.L.push({q:b,b:1,a:rn(0,6.28),e:rn(-.9,.9),r:b.mass>600?rn(2.9,3.7):rn(3.2,4.4),s:rn(1.4,2.4)*(Math.random()<.5?-1:1),t:0,w:new V3(rn(-1,1),rn(-1,1),rn(-1,1)).normalize()});scare(b.p.x,b.p.z,14,2,b.p.y)}
   for(const f of foes){if(firm(f)||inWell(f)||f.p.distanceTo(p)>GR+2||o.L.filter(e=>!e.b).length>=9)continue;o.L.push({q:f,a:rn(0,6.28),e:rn(-.7,.9),r:rn(2.8,4.2),s:rn(1.6,2.8)*(Math.random()<.5?-1:1),t:0})}}
  if((o.hit-=dt)<=0){o.hit=.5;for(const f of[...foes])if(!f.dead&&f.kind!=='bomb'&&!f.quiet&&(inWell(f)||firm(f)&&f.dist(p.x,p.y,p.z)<9)){f.hit(1,'beam');if(!f.dead)f.stag=Math.max(f.stag||0,.3)}}
  if(o.t>KEEP)throwWell()}
 else{o.fly+=dt;o.v.y-=6*dt;const L=o.v.length(),d=[o.v.x/L,o.v.y/L,o.v.z/L],a=[p.x,p.y,p.z],h=K.ray(p.x,p.y,p.z,d,L*dt+1.4);p.addScaledVector(o.v,dt);F.streak(a,[p.x,p.y,p.z],{w:1.5,c:DVIO,life:.28,a:.5});F.streak(a,[p.x,p.y,p.z],{w:.5,c:GOLD,life:.2,a:.6});
  const f=foes.find(f=>!f.dead&&!f.quiet&&f.kind!=='bomb'&&!inWell(f)&&f.dist(p.x,p.y,p.z)<2.6);if(h||f||o.fly>2.6){if(h){p.x=h.x;p.y=h.y;p.z=h.z}burst();return}}
 /* everything it holds turns round it */const pull=o.fly?1:1-Math.exp(-dt*(3+o.t*1.6));
 for(let i=o.L.length-1;i>=0;i--){const e=o.L[i],q=e.q;if(q.gone||q.dead){if(e.b)q.held=null;o.L.splice(i,1);continue}e.t+=dt;e.a+=e.s*dt;const r=e.r*(o.fly?.8:1),X=p.x+Math.cos(e.a)*Math.cos(e.e)*r,Y=p.y+Math.sin(e.e+Math.sin(e.a)*.5)*r,Z=p.z+Math.sin(e.a)*Math.cos(e.e)*r,k=e.b?1-Math.exp(-dt*(o.fly?30:2.6+e.t*5)):o.fly?1:1-Math.exp(-dt*(3+e.t*6));
  if(e.b){q.p.x=lerp(q.p.x,X,k);q.p.y=lerp(q.p.y,Y,k);q.p.z=lerp(q.p.z,Z,k);q.q.premultiply(Q.setFromAxisAngle(e.w,dt*1.7)).normalize()}
  else{q.p.x=lerp(q.p.x,X,k);q.p.y=lerp(q.p.y,Y-(q.kind==='soldier'?.9:0),k);q.p.z=lerp(q.p.z,Z,k);q.v?.set(0,0,0);q.air=true;q.stag=Math.max(q.stag||0,.3);q.wind=0;q.t=Math.max(q.t||0,.6);if(q.kind==='drone'&&q.home)q.home.copy(q.p)}}
 w.m.position.copy(p);w.m.scale.setScalar(1.7*o.k*(1+.05*Math.sin(clock*9)));w.r.rotation.z=-clock*.7;w.r2.rotation.z=clock*.9;w.u.uT.value=clock;w.u.uA.value=o.k;
 for(let n=dt*46;n>Math.random();n--){const a=rn(0,6.283),b=Math.asin(rn(-1,1)),r=rn(5,11),X=p.x+Math.cos(a)*Math.cos(b)*r,Y=p.y+Math.sin(b)*r*.7,Z=p.z+Math.sin(a)*Math.cos(b)*r,s=.25;F.streak([X,Y,Z],[lerp(X,p.x,s)-Math.sin(a)*1.1,lerp(Y,p.y,s),lerp(Z,p.z,s)+Math.cos(a)*1.1],{w:.045,c:Math.random()<.4?GOLD:VIO,life:.24,a:.8})}
 if(!o.fly&&Math.random()<dt*16){const s=Math.random()<.5?1:-1;hand(s,A);F.arc([A.x,A.y,A.z],[p.x,p.y,p.z],{n:8,j:.4,w:.04,c:VIO,life:.13,a:.8})}}
const Q=new T.Quaternion(),A=new V3(),MX=new T.Matrix4();
function throwWell(){const o=S.well;if(!o||o.fly||o.t<.35)return;const a=aimAt(120),b=a.f?[a.x+a.f.v.x*a.t/60,a.y,a.z+a.f.v.z*a.t/60]:[a.x,a.y,a.z];o.v.set(b[0]-o.p.x,b[1]-o.p.y,b[2]-o.p.z);const D=o.v.length();if(D<3)o.v.set(...camDir());o.v.setLength(60);o.v.y+=Math.min(6*D/60*.5,5);o.fly=.001;arms.throw_=.3;pl.face=pl.yaw;Sfx.cue('air',.55,.5);Sfx.cue('magic',.35,.7);st.shake=Math.max(st.shake,.4);hooks.rumble(1,.8,300)}
function letGo(e,o,out){const q=e.q;if(e.b){q.held=null;q.age=0;const l=A.subVectors(q.p,o.p).normalize();q.v.copy(o.v).multiplyScalar(out?.35:.1).addScaledVector(l,out?rn(9,15):1.5);if(out)q.v.y=Math.abs(q.v.y)*.5+rn(4,9);q.w.set(rn(-4,4),rn(-3,3),rn(-4,4));/* never leave it inside a wall */return}
 if(q.dead)return;A.subVectors(q.p,o.p);const l=Math.hypot(A.x,A.z)||1;/* back to a place where there is room */if(q.kind==='soldier'||q.kind==='wolf'||q.kind==='troll'){let g=K.groundAt(q.p.x,q.p.z,Math.max(q.p.y,pl.y)+1,K.solidsAt(q.p.x,q.p.z));if(!K.clear(q.p.x,Math.max(q.p.y,g)+.05,q.p.z,K.solidsAt(q.p.x,q.p.z))){const t=S.well?.from||[pl.x,pl.y,pl.z];q.p.set(lerp(q.p.x,t[0],.1),Math.max(q.p.y,g),lerp(q.p.z,t[2],.1))}if(g>-50&&q.p.y<g)q.p.y=g}q.air=true;if(out)q.hit(10,'blast',{dir:[A.x/l,0,A.z/l],f:17,up:1.3,fin:1})}
function endWell(){const o=S.well;if(!o)return;S.well=null;for(const e of o.L)letGo(e,o,false);if(kit)kit.well.m.visible=false}
function burst(){const o=S.well,p=o.p;const L=o.L;S.well=null;kit.well.m.visible=false;for(const e of L)letGo(e,o,true);const n=1+L.length*.05;
 F.puff(p.x,p.y,p.z,{n:1,v:0,life:.2,size:11,c:DVIO,a:.8,add:1});F.puff(p.x,p.y,p.z,{n:70,v:24,life:.75,size:.45,c:VIO,a:.9,add:1,drag:2.6});F.puff(p.x,p.y,p.z,{n:50,v:17,life:1,size:.14,c:GOLD,a:1,add:1,g:7,drag:1.2,shape:2});for(const [R,c] of[[12,DVIO],[8,DGOLD]])F.ring(p.x,p.y+.2,p.z,R,{c,life:.6});F.ring(p.x,p.y,p.z,9,{rx:Math.PI/2,ry:pl.yaw,c:DVIO,life:.5});F.dust(p.x,p.y-.5,p.z,3);
 Sfx.at('boom',p.x,p.y,p.z,.75,260,.7);Sfx.at('magic',p.x,p.y,p.z,.4,200,.5);blast(p.x,p.y,p.z,10,15*Math.min(n,1.5),{up:.85,kind:'none'});for(const f of[...foes])if(!f.dead&&!f.quiet&&f.kind!=='bomb'&&!L.some(e=>e.q===f)&&f.dist(p.x,p.y,p.z)<8.5){const X=f.p.x-p.x,Z=f.p.z-p.z,l=Math.hypot(X,Z)||1;f.hit(7+Math.min(L.length,8)*.9,'heavy',{dir:[X/l,0,Z/l],f:18,up:1.3,fin:1})}
 scare(p.x,p.z,44,7,p.y);const d=Math.hypot(p.x-pl.x,p.y-pl.y,p.z-pl.z);st.shake=Math.max(st.shake,clamp(1.2-d/60,.2,1));st.slow=.25;hooks.rumble(1,1,420);if(K.wet(p.x,p.z)&&p.y<3)W.splash(p.x,p.z,16,2)}
export const ball=()=>S.well;
// ---- mirror selves ----
const LAST=15;
function castMirror(){endCopies(true);const y=pl.yaw;S.copies=[[-1.15,3.7],[1.15,3.7],[Math.PI*.98,3.4]].map(([a,r],i)=>({i,ox:Math.sin(y+a)*r,oz:-Math.cos(y+a)*r,x:pl.x,y:pl.y,z:pl.z,face:pl.face,hp:45,t:0,shot:rn(.9,1.5)+i*.3,on:true,M:new T.Matrix4(),tw:kit.copies[i],se:kit.under[i],fl:0}));for(const c of S.copies)c.tw.take(FIG());picks=new WeakMap();
 arms.call=.6;Sfx.cue('magic',.42,1.25);Sfx.cue('magic',.25,.8);hooks.rumble(.4,.7,320);F.ring(pl.x,pl.y+.1,pl.z,5,{c:DVIO,life:.5});petals(pl.x,pl.y+1.1,pl.z,34)}
function stepCopies(dt){const L=S.copies;if(!L)return;let on=0;for(const c of L){if(!c.on)continue;on++;c.t+=dt;if(c.t>LAST+c.i*.15){pop(c);continue}
  /* beside her, or as near to that as walls allow */let gx=pl.x,gz=pl.z,gy=pl.y;for(const q of[1,.72,.45]){const X=pl.x+c.ox*q,Z=pl.z+c.oz*q,s=K.solidsAt(X,Z),g=pl.fly?pl.y:K.groundAt(X,Z,pl.y+1.2,s),y=pl.fly||!pl.ground?Math.max(pl.y,g):g;if(y>pl.y-3&&y<pl.y+(pl.ground?.8:2)&&K.clear(X,y+.05,Z,s)){gx=X;gz=Z;gy=y;break}}
  const k=1-Math.exp(-dt*(c.t<.6?7:11));c.x=lerp(c.x,gx,k);c.y=lerp(c.y,gy,1-Math.exp(-dt*16));c.z=lerp(c.z,gz,k);
  let f=null,b=46;for(const q of foes){if(q.dead||q.quiet||q.kind==='bomb')continue;const d=q.dist(c.x,c.y+1.2,c.z);if(d<b){b=d;f=q}}const to=f&&pl.speed<7?Math.atan2(f.p.x-c.x,-(f.p.z-c.z)):pl.face,d=Math.atan2(Math.sin(to-c.face),Math.cos(to-c.face));c.face+=d*(1-Math.exp(-dt*9));c.fl=Math.max(0,c.fl-dt);
  if(f&&(c.shot-=dt)<=0){c.shot=rn(1.1,1.7);const m=mid(f);if(clearTo(c,m,f.R)){if(!busy()&&pl.speed<2&&!S.well)arms.cast=Math.max(arms.cast,.22);fire(c,{x:m[0],y:m[1],z:m[2]})}else c.shot=.4}
  for(const s of queue)if(s.c===c&&(s.t-=dt)<=0){s.done=true;if(!clearTo(c,[s.a.x,s.a.y,s.a.z],3)&&f)continue;fire(c,s.a)}
  if(Math.random()<dt*7)F.puff(c.x+rn(-.3,.3),c.y+rn(.1,1.7),c.z+rn(-.3,.3),{n:1,v:.3,dir:[0,.7,0],life:.8,size:.06,c:Math.random()<.5?GOLD:VIO,a:1,add:1,shape:2})}
 queue=queue.filter(s=>!s.done);if(!on)S.copies=null}
const clearTo=(c,m,R)=>{const X=m[0]-c.x,Y=m[1]-c.y-1.4,Z=m[2]-c.z,D=Math.hypot(X,Y,Z)||1,h=K.ray(c.x,c.y+1.4,c.z,[X/D,Y/D,Z/D],D);return!h||h.t>D-R-1};
const fire=(c,a)=>{hand(1,A).applyMatrix4(c.M);bolt([A.x,A.y,A.z],a)};let queue=[];
/** she shoots, and so do they */
export function echo(a){if(S.copies)for(const c of S.copies)if(c.on)queue.push({c,a:{x:a.x,y:a.y,z:a.z},t:.05+.05*c.i})}
function pop(c){if(!c.on)return;c.on=false;c.tw.hide();c.se.m.visible=false;petals(c.x,c.y+1,c.z,30);F.puff(c.x,c.y+1,c.z,{n:34,v:3.4,r:.4,life:.7,size:.09,c:VIO,a:.9,add:1,drag:2});F.ring(c.x,c.y+.1,c.z,2.6,{c:DVIO,life:.4});Sfx.at('magic',c.x,c.y,c.z,.25,60,1.7)}
function endCopies(quiet){if(S.copies)for(const c of S.copies)if(quiet){c.on=false;c.tw.hide();c.se.m.visible=false}else pop(c);S.copies=null;queue=[]}
export const copies=()=>S.copies?.filter(c=>c.on)||[];
// ---- whom enemies go for ----
let picks=new WeakMap();const bodyMark={self:true,vx:0,vy:0,vz:0,take(n){if(S.out){S.out.hurt+=n;if(S.out.hurt>30&&!S.out.back){S.out.back=true;hooks.toast('Her body is under attack.')}}}};
const markOf=c=>c.mark||={vx:0,vy:0,vz:0,get x(){return c.x},get y(){return c.y},get z(){return c.z},take(n){if(!c.on)return;c.hp-=n;c.fl=.25;F.puff(c.x,c.y+1.1,c.z,{n:14,v:3,life:.4,size:.08,c:VIO,a:1,add:1});if(c.hp<=0)pop(c)}};
/** the copy, or the body she left behind, that this enemy takes for her; null when it sees through it */
export function decoy(f){if(hero!=='magic')return null;if(S.out&&!S.out.wait)return bodyMark;const L=S.copies;if(!L)return null;let p=picks.get(f);if(!p||clock>p.till||p.c&&!p.c.on){const on=L.filter(c=>c.on),c=!on.length||Math.random()<.2?null:on[Math.floor(Math.random()*on.length)];picks.set(f,p={c,till:clock+rn(2.4,4.5)})}return p.c?markOf(p.c):null}
/** a shot at (x,y,z): whom does it hit instead of her? */
export function struck(x,y,z){if(S.out&&!S.out.wait&&Math.hypot(x-S.out.x,y-S.out.y-.95,z-S.out.z)<1)return bodyMark;if(S.copies)for(const c of S.copies)if(c.on&&Math.hypot(x-c.x,y-c.y-.95,z-c.z)<.95)return markOf(c);return null}
// ---- the lotus ----
const LR=9.5;
function castLotus(){S.lotus={x:pl.x,y:pl.ground?pl.y:pl.y-.4,z:pl.z,t:0,hit:false};arms.call=.75;Sfx.cue('magic',.45,.9);Sfx.cue('air',.3,.6);hooks.rumble(.3,.6,300)}
function stepLotus(dt){const q=S.lotus;if(!q)return;q.t+=dt;const {x,y,z,t}=q,out=clamp((t-3.9)/.8,0,1),l=kit.lotus,s=kit.seal,e=t<.18?t/.18*.12:.12+(1-Math.exp(-(t-.18)*5.2))*.95;l.m.visible=true;l.m.position.set(x,y+.03,z);l.m.rotation.y=t*.10;l.m.scale.setScalar(1+out*.12);l.u.uO.value=e+.02*Math.sin(t*2.4);l.u.uA.value=(1-out)*clamp(t*8,0,1);
 s.m.visible=true;s.m.position.set(x,y+.07,z);s.m.scale.setScalar(LR);s.u.uT.value=clock;s.u.uSp.value=.12;s.u.uK.value=clamp((t-.1)*3.4,0,1.3);s.u.uA.value=.5*(1-out);
 if(!q.hit&&t>.2){q.hit=true;Sfx.at('boom',x,y,z,.45,150,1.25);F.ring(x,y+.3,z,LR*1.5,{c:DGOLD,life:.6});F.ring(x,y+1.4,z,LR*1.1,{c:[2.2,1.3,.5],life:.45});petals(x,y+1.2,z,80);F.puff(x,y+.8,z,{n:60,v:17,flat:1,life:.7,size:.16,c:GOLD,a:1,add:1,drag:2.4,shape:2});st.shake=Math.max(st.shake,.5);hooks.rumble(1,.8,350);
  blast(x,y+.6,z,LR,14,{up:.7,kind:'none'});for(const f of[...foes])if(near(f,x,y,z,LR,8)){const X=f.p.x-x,Z=f.p.z-z,d=Math.hypot(X,Z)||1;f.hit(5,'blast',{dir:[X/d,0,Z/d],f:17,up:1.3,fin:1});if(!f.dead&&f.kind==='drone'&&f.home){f.home.x+=X/d*7;f.home.z+=Z/d*7}}scare(x,z,18,2,y)}
 /* it heals her for as long as she stands in it */if(t>.25&&!out&&Math.hypot(pl.x-x,pl.z-z)<5.6&&Math.abs(pl.y-y)<5){hooks.heal(dt*19);if(Math.random()<dt*34){const a=rn(0,6.283);F.puff(pl.x+Math.cos(a)*.6,pl.y+rn(0,1),pl.z+Math.sin(a)*.6,{n:1,v:.2,dir:[0,1.7,0],life:.9,size:.075,c:GOLD,a:1,add:1,shape:2})}}
 if(Math.random()<dt*26*(1-out)){const a=rn(0,6.283),r=rn(.5,5);F.puff(x+Math.cos(a)*r,y+rn(.3,1.6),z+Math.sin(a)*r,{n:1,v:.3,dir:[0,1.3,0],life:1.5,size:.07,c:GOLD,a:.9,add:1,shape:2})}
 if(out>=1){S.lotus=null;l.m.visible=s.m.visible=false}}
// ---- out of the body ----
const REACH=70,LONG=8;
function castSpirit(){if(st.hold||S.well||pl.under||Sp.S.mode>1&&Sp.S.mode<4||busy()){hooks.toast('She cannot leave her body now.');return false}st.shield=false;S.out={wait:.36,t:0,hurt:0,x:pl.x,y:pl.y,z:pl.z,face:pl.face,fly:pl.fly,done:new Map(),dash:0,foe:null};pl.vx=pl.vy=pl.vz=0;Sfx.cue('magic',.42,.6);hooks.rumble(.2,.6,400)}
const low=(x,z)=>K.wet(x,z)?W.waterY(x,z)+.5:K.terrain(x,z)+.15;
/** her flight as a spirit; true while it lasts. Called instead of the usual movement */
export function ride(dt,I){const o=S.out;if(!o)return false;st.climb=st.zip=st.hoist=null;st.glide=false;
 /* somebody has set her down elsewhere: a mission, the map, a portal */if(Math.hypot(pl.x-(o.lx??pl.x),pl.y-(o.ly??pl.y),pl.z-(o.lz??pl.z))>14){leave();return false}
 if(o.wait>0){o.wait-=dt;pl.vx=pl.vy=pl.vz=0;pl.speed=0;st.name='hover';pose(dt,'hover',{t:clock});o.lx=pl.x;o.ly=pl.y;o.lz=pl.z;if(o.wait>0)return true;o.wait=0;kit.body.take(FIG());kit.ghost.take(FIG());Object.assign(o,{x:pl.x,y:pl.y,z:pl.z,face:pl.face});pl.gone=pl.ghost=true;pl.ground=false;pl.indoor=false;const d=camDir();pl.vx=d[0]*26;pl.vy=d[1]*26+2;pl.vz=d[2]*26;Sfx.cue('air',.4,1.3);F.ring(pl.x,pl.y+.1,pl.z,3.4,{c:DVIO,life:.5});F.puff(pl.x,pl.y+1.1,pl.z,{n:34,v:3,r:.3,life:.8,size:.08,c:VIO,a:.9,add:1,drag:2});if(!tip++)hooks.toast('Fly through walls and enemies. Press again to return to her body.');return true}
 o.t+=dt;if(o.back||o.t>LONG){home();return false}
 const sy=Math.sin(pl.yaw),cy=Math.cos(pl.yaw),cp=Math.cos(pl.pitch),v=I.run?46:26,up=(I.up?1:0)-(I.dn?1:0);o.dash=Math.max(0,o.dash-dt);
 if(o.dash>0&&o.foe&&!o.foe.dead){const m=mid(o.foe);A.set(m[0]-pl.x,m[1]-pl.y-1,m[2]-pl.z);const l=A.length()||1;if(l<1.4){o.dash=0;o.foe=null}else{A.multiplyScalar(92/l);pl.vx=A.x;pl.vy=A.y;pl.vz=A.z}}
 else{const k=1-Math.exp(-dt*(Math.abs(I.f)+Math.abs(I.s)+Math.abs(up)?4.5:3));pl.vx+=((sy*cp*I.f+cy*I.s)*v-pl.vx)*k;pl.vy+=((Math.sin(pl.pitch)*I.f+up*.7)*v-pl.vy)*k;pl.vz+=((-cy*cp*I.f+sy*I.s)*v-pl.vz)*k}
 const a=[pl.x,pl.y+1,pl.z];pl.x+=pl.vx*dt;pl.y+=pl.vy*dt;pl.z+=pl.vz*dt;/* she can go no further than this from her body */{const X=pl.x-o.x,Y=pl.y-o.y,Z=pl.z-o.z,l=Math.hypot(X,Y,Z);if(l>REACH){const q=REACH/l;pl.x=o.x+X*q;pl.y=o.y+Y*q;pl.z=o.z+Z*q}}const g=low(pl.x,pl.z);if(pl.y<g){pl.y=g;pl.vy=Math.max(0,pl.vy)}o.lx=pl.x;o.ly=pl.y;o.lz=pl.z;
 pl.speed=Math.hypot(pl.vx,pl.vy,pl.vz);pl.fly=true;pl.ground=pl.under=pl.swim=false;if(pl.speed>3)pl.face=Math.atan2(pl.vx,-pl.vz);st.wow=true;st.name='fly';st.fov=8;pl.cam=6.2;pl.side=0;st.shield=false;
 if(pl.speed>6){F.streak(a,[pl.x,pl.y+1,pl.z],{w:.16,c:DVIO,life:.45,a:.45});if(Math.random()<dt*50)F.puff(pl.x+rn(-.3,.3),pl.y+rn(.4,1.6),pl.z+rn(-.3,.3),{n:1,v:.4,life:.8,size:.07,c:Math.random()<.5?GOLD:VIO,a:1,add:1,shape:2})}
 for(const f of[...foes]){if(f.dead||f.quiet||f.kind==='bomb'||(o.done.get(f)||-9)>o.t-.7)continue;if(![0,.5,1].some(q=>f.dist(lerp(a[0],pl.x,q),lerp(a[1],pl.y+1,q),lerp(a[2],pl.z,q))<1.35))continue;o.done.set(f,o.t);const l=pl.speed||1;f.hit(o.dash>0?9:6,'spirit',{dir:[pl.vx/l,0,pl.vz/l],f:15,up:1.1,fin:1});const m=mid(f);F.puff(...m,{n:22,v:8,life:.45,size:.3,c:VIO,a:.9,add:1,drag:3});F.puff(...m,{n:14,v:6,life:.6,size:.1,c:GOLD,a:1,add:1,shape:2});Sfx.at('hit2',...m,.4,120,1.3);Sfx.cue('magic',.2,1.6);st.slow=.35;st.shake=Math.max(st.shake,.25);hooks.rumble(.7,.6,130)}
 return true}
let tip=0;
/** Square or R2: straight at the nearest enemy, whatever is between */
function lunge(){const o=S.out;if(!o||o.wait||o.dash>0)return;const d=camDir();let b=1e9,q=null;for(const f of foes){if(f.dead||f.quiet||f.kind==='bomb')continue;const m=mid(f),X=m[0]-pl.x,Y=m[1]-pl.y-1,Z=m[2]-pl.z,l=Math.hypot(X,Y,Z)||1;if(l>48||Math.hypot(f.p.x-o.x,f.p.y-o.y,f.p.z-o.z)>REACH)continue;const s=l*(1.35-(X*d[0]+Y*d[1]+Z*d[2])/l);if(s<b){b=s;q=f}}if(!q){pl.vx=d[0]*70;pl.vy=d[1]*70;pl.vz=d[2]*70;Sfx.cue('air',.35,1.4);return}o.foe=q;o.dash=.7;o.done.delete(q);Sfx.cue('air',.45,1.2)}
function leave(){S.out=null;pl.gone=pl.ghost=false;kit.body.hide();kit.ghost.hide();kit.bodySeal.m.visible=false}
function home(quiet){const o=S.out;if(!o)return;const a=[pl.x,pl.y+1,pl.z];const was=!o.wait;leave();if(!was)return;pl.x=o.x;pl.y=o.y;pl.z=o.z;pl.face=o.face;pl.vx=pl.vy=pl.vz=0;pl.fly=o.fly;pl.speed=0;if(quiet)return;F.streak(a,[pl.x,pl.y+1,pl.z],{w:.5,c:VIO,life:.4});F.puff(pl.x,pl.y+1.1,pl.z,{n:34,v:4,life:.6,size:.08,c:VIO,a:.9,add:1,drag:2.4});F.ring(pl.x,pl.y+.1,pl.z,3,{c:DVIO,life:.45});Sfx.cue('magic',.4,1.1);hooks.rumble(.5,.7,220)}
Object.defineProperties(bodyMark,{x:{get:()=>S.out.x},y:{get:()=>S.out.y},z:{get:()=>S.out.z}});
// ---- every frame ----
/** before she moves. real: seconds that slow motion does not stretch */
export function step(dt){clock+=dt;for(const k in S.wait)S.wait[k]=Math.max(0,S.wait[k]-dt);stepRoots(dt);stepWell(dt);stepLotus(dt)}
/** after she has her pose */
export function late(dt){stepCopies(dt);const L=S.copies,o=S.out;if(!L&&!o)return;if(L){K.fig.updateMatrixWorld(true);cloth.updateMatrixWorld(true);for(const c of L)if(c.on){const s=clamp(c.t*3,.02,1);Lk.shift(c.M,pl.x,pl.y,pl.z,pl.face,c.x,c.y,c.z,c.face,s);c.tw.put(c.M);c.tw.g.visible=!pl.ghost;const e=c.se;e.m.visible=true;e.m.position.set(c.x,c.y+.05,c.z);e.m.scale.setScalar(1.05);e.u.uT.value=clock;e.u.uSp.value=.5;e.u.uK.value=clamp(c.t*2.5,0,1.3);e.u.uA.value=.6+2*c.fl}}
 if(o&&!o.wait){K.fig.updateMatrixWorld(true);cloth.updateMatrixWorld(true);Lk.ghost.uT.value=clock;Lk.ghost.uA.value=clamp((LONG-o.t)*2,.35,1);kit.ghost.put(MX.identity());const b=.10*Math.sin(clock*1.6)+.22*clamp(o.t*2,0,1);kit.body.put(MX.makeTranslation(0,b,0));const e=kit.bodySeal;e.m.visible=true;e.m.position.set(o.x,o.y+.05,o.z);e.m.scale.setScalar(1.7);e.u.uT.value=clock;e.u.uSp.value=.35;e.u.uK.value=clamp(o.t*2,0,1.3);e.u.uA.value=.8}}
/** 0 to 1: how much of the spirit's time is left */
export const left=()=>S.out&&!S.out.wait?clamp(1-S.out.t/LONG,0,1):0;
