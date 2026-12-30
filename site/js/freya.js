import * as Sfx from './sound.js';
// Freya, goddess of love, gold and war. Her bow never misses and her quiver never empties; held back, an arrow fills with divine light.
// Tears of Gold rain from the sky, the falcon cloak carries her, her two great cats hunt with her, and she sees what is about to happen.
// Half of the slain are hers: every enemy that falls makes her next arrow stronger.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as W from './water.js';
import * as Sp from './space.js';
import {scare} from './people.js';
import * as Bw from './bow.js';
import {act as arms,joints,gaze} from './figure.js';
import {busy} from './melee.js';
import {foes,hero,st,aimAt,blast,face as camDir} from './heroes.js';
const {pl}=K,V3=T.Vector3,GOLD=[4.2,2.2,.5],DEEP=[2.4,1.05,.18],rn=(a,b)=>a+Math.random()*(b-a),mid=f=>[f.p.x,f.kind==='colossus'?clamp(pl.y+1,f.p.y+3,f.p.y+20):f.p.y+(f.eye||0),f.p.z];
let hooks={rumble:()=>{},toast:()=>{}},clock=0;
/** what does not hang on her: arrows in the air, her cats, enemies seen through walls */
export const extra=new T.Group();
export const S={/* seconds the bow has been drawn, or -1 */t:-1,up:0,cool:0,souls:0,charge:0,rain:0,cloak:0,cats:0,rest:0,sight:0,blind:0,beat:0,gate:null};
export function init(h){hooks=h}
// ---- her things ----
let kit=null,loading=null;export const things=()=>kit;
export function load(){return loading||=Promise.all([Bw.build(),cats()]).then(([b])=>{kit=b;extra.add(b.fly);return b}).catch(e=>console.warn('bow',e.message))}
export function reset(){S.t=-1;S.gate=null;S.beat=0;S.up=S.charge=S.cats=S.sight=S.cloak=S.rain=0;S.souls=0;cloak.on=null;undo();for(const c of pride)c.on=0;flying.length=stuck.length=rains.length=0;if(kit)kit.fly.count=0;if(hero==='freya')load();else{kit?.bow.removeFromParent();kit?.quiver.removeFromParent();for(const w of wings||[])w.removeFromParent();clearSight();for(const c of pride)c.m.visible=false}}
const free=()=>!pl.ride&&!pl.up&&!pl.swim&&!st.hold&&!st.hoist&&!st.climb;
/** the bow is in her hand, not on her back */
export const inHand=()=>!!kit&&!st.hold&&!pl.ride&&!pl.swim;
// ---- where the bow and the arms are ----
const GR=new V3(.022,-.335,-.018),A=new V3(),C=new V3(),D_=new V3(),E_=new V3(),N_=new V3(),U_=new V3(),X_=new V3(),q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),mx=new T.Matrix4(),UP=new V3(0,1,0);const FRONT=.17,REACH=.608;let kept=null,w=0,pull=0,aim=new V3(0,0,-1),roll=2.5,tilt=.6;
/** give the arms back to the pose; called before the next one is worked out */
function undo(){if(!kept)return;for(const [o,q]of kept)o.quaternion.copy(q);kept=null}
export {undo};
const setWorld=(o,x,y,z,k)=>{mx.makeBasis(x,y,z);q1.setFromRotationMatrix(mx);o.parent.getWorldQuaternion(q2).invert();q1.premultiply(q2);o.quaternion.slerp(q1,k);o.updateWorldMatrix(false,true)};
/** after the pose: arms that really aim and draw, then the bow in her fist, the string at her fingers, the quiver on her back */
export function late(dt){const L=joints();if(!kit)return;const {bow,quiver}=kit;
 if(quiver.parent!==L.body){L.body.add(quiver);quiver.position.set(.035,-.045,.212);quiver.rotation.set(-.10,0,-.36,'XYZ');quiver.scale.setScalar(.92);belt(L)}
 const hand=inHand()&&!st.climb&&!st.hoist,shoot=hand&&(S.t>=0||S.up>0)&&!busy()&&!st.glide&&!cloak.on;w=lerp(w,shoot?1:0,1-Math.exp(-dt*(shoot?26:9)));if(w<.004)w=0;arms.bow=w;pull=S.t>=0&&shoot?lerp(pull,1,1-Math.exp(-dt*19)):0;
 if(!hand){if(bow.parent!==L.body)L.body.add(bow);bow.position.set(-.02,.24,.36);bow.rotation.set(0,-Math.PI/2,.62,'ZXY');kit.pull(Bw.REST,false,0);return}
 if(bow.parent!==L.al.fore)L.al.fore.add(bow);bow.position.copy(GR);let D=aim;
 if(w>0){L.body.updateWorldMatrix(true,true);kept=[L.al,L.ar,L.al.fore,L.ar.fore].map(o=>[o,o.quaternion.clone()]);D=aim;U_.copy(UP).addScaledVector(D,-D.y);if(U_.lengthSq()<.02)U_.set(Math.sin(pl.yaw),0,-Math.cos(pl.yaw));U_.normalize();X_.crossVectors(D,U_).normalize();
  // the arrow lies in front of her chest and under her chin, so the bow hand goes to that line, not straight out from the shoulder
  const SL=L.al.getWorldPosition(new V3()),mid=L.ar.getWorldPosition(new V3()).add(SL).multiplyScalar(.5),fw=new V3(0,0,-1).transformDirection(L.body.matrixWorld);fw.addScaledVector(D,-fw.dot(D));if(fw.lengthSq()<.03)fw.copy(X_);fw.normalize();
  const go=mid.addScaledVector(fw,FRONT).addScaledVector(U_,-.02).sub(SL),al=go.dot(D),R=REACH;go.addScaledVector(D,-al);go.addScaledVector(D,Math.sqrt(Math.max(.05,R*R-go.lengthSq()))).normalize();
  q0.setFromAxisAngle(E_.set(1,0,0),.05);L.al.fore.quaternion.slerp(q0,w);N_.copy(U_).negate().addScaledVector(go,U_.dot(go)).normalize();setWorld(L.al,X_.crossVectors(E_.copy(go).negate(),N_),E_,N_,w);X_.crossVectors(D,U_).normalize()}
 // how the bow sits in the fist
 const m=arms.m?.n;tilt=lerp(tilt,m?.startsWith('bow')?.25:pl.speed>8?.35:.72,1-Math.exp(-dt*14));roll=lerp(roll,m?.startsWith('bow')?0:pl.speed>8?2.9:2.45,1-Math.exp(-dt*12));const s=Math.sin(tilt),c=Math.cos(tilt);mx.makeBasis(E_.set(0,c,-s),N_.set(0,-s,-c),C.set(-1,0,0));bow.quaternion.setFromRotationMatrix(mx).multiply(q0.setFromAxisAngle(UP,roll));
 if(w>0){mx.makeBasis(E_.copy(D).negate(),U_,N_.copy(X_).negate());q1.setFromRotationMatrix(mx);L.al.fore.getWorldQuaternion(q2).invert();q1.premultiply(q2);bow.quaternion.slerp(q1,w)}
 bow.updateWorldMatrix(true,false);const x=Bw.REST+pull*Bw.DRAW;
 if(w>0){/* right hand to the string: two bones, the elbow straight behind the arrow */const back=S.t<0?Bw.DRAW*.96:x,G=A.set(back,0,0).applyMatrix4(bow.matrixWorld).clone(),T0=G.clone(),a=L.ar.fore.position.length(),h=C.set(-.03,-.335,-.018),b=h.length();for(let i=0;i<3;i++){const P=L.ar.getWorldPosition(new V3()),d=T0.clone().sub(P),l=clamp(d.length(),.12,a+b-.012);d.normalize();const ca=clamp((a*a+l*l-b*b)/(2*a*l),-1,1),sa=Math.sqrt(1-ca*ca),/* the forearm wants to lie in line with the arrow */pole=T0.clone().addScaledVector(D,-b-.12).addScaledVector(U_,-.10).sub(P);pole.addScaledVector(d,-pole.dot(d)).normalize();const e=d.clone().multiplyScalar(ca).addScaledVector(pole,sa),f=T0.clone().sub(P).addScaledVector(e,-a).normalize(),y=e.clone().negate(),z=f.clone().addScaledVector(e,-f.dot(e)).negate();if(z.lengthSq()<1e-5)z.copy(U_).negate();z.normalize();const xx=new V3().crossVectors(y,z);
   if(i){L.ar.quaternion.copy(kept[1][1]);L.ar.fore.quaternion.copy(kept[3][1])}q0.setFromAxisAngle(E_.set(1,0,0),Math.acos(clamp(f.dot(e),-1,1)));L.ar.fore.quaternion.slerp(q0,w);setWorld(L.ar,xx,y,z,w);L.ar.fore.updateWorldMatrix(true,false);T0.add(G).sub(N_.copy(h).applyMatrix4(L.ar.fore.matrixWorld))}
  if(L.grip)L.grip.value=1}
 const has=S.t>=0&&shoot&&w>.5;kit.pull(has?x:Bw.REST,has,has?pull:0);if(L.grip)L.grip.value=Math.max(L.grip.value,.92);if(w>.6)gaze([pl.x+D.x*60,pl.y+1.6+D.y*60,pl.z+D.z*60]);
 const want=Math.max(S.charge,Math.min(1,S.souls*.22)*.6,S.sight>0?.35:0,busy()&&m==='bowS'?.8:0);kit.glow.value=lerp(kit.glow.value,want,1-Math.exp(-dt*10));if(L.glow)L.glow.value=Math.max(L.glow.value,want*.9,wing*.5);
 if(S.charge>.02&&has){const k=S.charge,tip=E_.set(x-Bw.LEN,.004,.03).applyMatrix4(bow.matrixWorld);F.puff(tip.x,tip.y,tip.z,{once:1,n:1,v:0,r:0,size:.09+.17*k,c:DEEP,a:.5+.4*k,add:1});if(Math.random()<dt*(16+46*k)){const a=rn(0,6.283),r=rn(.4,1),p=[tip.x+Math.cos(a)*r,tip.y+rn(-.6,.6),tip.z+Math.sin(a)*r];F.streak(p,[lerp(p[0],tip.x,.5),lerp(p[1],tip.y,.5),lerp(p[2],tip.z,.5)],{w:.018,c:GOLD,life:.12,a:.8})}}}
/** the strap of the quiver is laid round the body she wears */
const belts=new Map();function belt(L){for(const b of belts.values())b?.removeFromParent();let b=belts.get(L);if(b===undefined){let P=null,k=null;L.body.parent?.traverse(o=>{if(o.isSkinnedMesh&&!P){P=o.geometry.attributes.position;k=o.geometry.attributes.aK}});b=P?Bw.strap(P,k,kit.mat):null;if(b)b.position.y=-.98;belts.set(L,b)}if(b)L.body.add(b)}
// ---- the bow ----
const flying=[],stuck=[],o_=new T.Object3D(),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const seen=(o,p,R)=>{const D=far(o,p)||1,h=K.ray(...o,[(p[0]-o[0])/D,(p[1]-o[1])/D,(p[2]-o[2])/D],D);return!h||h.t>D-R-1};
/** what she shoots at. She never misses: whoever is roughly where she looks is found */
function target(){const a=aimAt(170);if(a.f)return a;const d=camDir(),e=[pl.x,pl.y+1.5,pl.z];let best=null,b=1e9;for(const f of foes){if(f.dead||f.quiet)continue;const p=mid(f),D=far(p,e)||1,g=Math.acos(clamp(((p[0]-e[0])*d[0]+(p[1]-e[1])*d[1]+(p[2]-e[2])*d[2])/D,-1,1));if(D>150||g>(D<14?1.5:.62))continue;const s=(D+15)*(.25+g);if(s<b&&seen(e,p,f.R)){b=s;best=f}}if(best){const p=mid(best);return{x:p[0],y:p[1],z:p[2],f:best,t:far(p,e)}}return a}
export const full=()=>S.t>=0&&S.charge>=1;
/** R2 is down: she reaches for an arrow, and there always is one */
export function nock(){if(S.t>=0||S.cool>0||!free()||busy()||cloak.on)return;st.glide=false;S.t=0;S.tg=null;hooks.rumble(.05,.15,60)}
const LOAD=.15,FULL=1.15;
function loose(){Sfx.cue('bow',.52);Sfx.cue('air',.21,1.55);if(S.charge>.3)Sfx.cue('magic',.26);const k=S.charge,tg=target(),pw=(1+.35*S.souls);S.t=-1;S.up=.75;S.cool=.17;S.charge=0;const p=kit&&kit.bow.parent?new V3(-.1,.004,.03).applyMatrix4(kit.bow.matrixWorld):new V3(pl.x,pl.y+1.45,pl.z),v=new V3(tg.x-p.x,tg.y-p.y,tg.z-p.z).normalize();shot(p,v,tg.f||null,k,pw);if(S.souls){F.puff(p.x,p.y,p.z,{n:8+4*S.souls,v:4,life:.4,size:.08,c:GOLD,a:1,add:1,shape:2});S.souls=0}
 F.puff(p.x,p.y,p.z,{n:4+8*k,v:3+3*k,life:.22,size:.09+.1*k,c:GOLD,a:.8,add:1,drag:3});if(k>.3)F.ring(p.x+v.x,p.y+v.y,p.z+v.z,1+2.6*k,{rx:Math.PI/2-Math.asin(clamp(v.y,-1,1)),ry:-Math.atan2(v.x,-v.z),c:DEEP,life:.3,a:.6});hooks.rumble(.25+.7*k,.45+.4*k,80+160*k);st.shake=Math.max(st.shake,.05+.3*k);scare(pl.x,pl.z,14,1,pl.y)}
/** a short arrow that opens a portal: she draws, looses it at the spot at, and then() is called when it gets there */
export function gate(at,then){if(S.t>=0||!free()||busy()||cloak.on)return false;st.glide=false;S.gate={at,then};S.t=0;S.tg=null;Sfx.cue('magic',.3,1.2);hooks.rumble(.1,.3,300);return true}
function sendGate(){const g=S.gate,p=kit&&kit.bow.parent?new V3(-.1,.004,.03).applyMatrix4(kit.bow.matrixWorld):new V3(pl.x,pl.y+1.45,pl.z);S.gate=null;S.t=-1;S.up=.75;S.cool=.3;S.charge=0;Sfx.cue('bow',.52,.85);Sfx.cue('air',.25,1.3);const v=new V3(...g.at).sub(p).normalize();flying.push({p,v:v.multiplyScalar(26),k:.8,pw:0,t:0,done:new Set(),left:0,gate:g});F.puff(p.x,p.y,p.z,{n:12,v:4,life:.3,size:.13,c:GOLD,a:.9,add:1,drag:3});hooks.rumble(.6,.6,160)}
function shot(p,v,f,k,pw,o={}){flying.push({p:p.clone(),v:v.clone().multiplyScalar(o.speed||125+60*k),f,k,pw,t:0,done:new Set(),left:k>=.95?3:0,...o})}
function strike(a,f){const k=a.k,l=a.v.length(),d=[a.v.x/l,0,a.v.z/l],p=[a.p.x,a.p.y,a.p.z];f.hit((a.dmg??(2.5+9.5*k*k))*a.pw,'bolt',{dir:d,f:5+17*k,up:.4+.7*k,fin:k>.6?1:0});a.done.add(f);spark(p,.8+k);if(k>.25)burst(p,k,f);hooks.rumble(.3+.5*k,.4,80);if(k>.6)st.slow=Math.min(st.slow,.35);st.shake=Math.max(st.shake,.07+.35*k)}
/** divine light breaks out of a charged arrow */
function burst(p,k){F.puff(...p,{n:1,v:0,life:.14,size:1.5+1.7*k,c:DEEP,a:.8,add:1});F.puff(...p,{n:18+30*k,v:6+9*k,life:.55,size:.16,c:GOLD,a:1,add:1,g:5,drag:2,shape:2});F.ring(p[0],p[1],p[2],3+5*k,{c:DEEP,life:.45});blast(...p,1.8+3.4*k,8+11*k,{up:.7,kind:'bolt'});scare(p[0],p[2],18+14*k,3,p[1])}
const spark=(p,k)=>{F.puff(...p,{n:Math.ceil(7*k),v:6,life:.32,size:.06,c:GOLD,a:1,add:1,g:9,drag:1,shape:2});F.puff(...p,{n:1,v:0,life:.1,size:.8*k,c:DEEP,a:.8,add:1})};
function stick(a,on,e){Sfx.at('step1',e.x,e.y,e.z,.35,90,1.5);stuck.push({p:e.clone(),v:a.v.clone().normalize(),t:0,on,o:on?e.clone().sub(on.p):null,q:on?.q?.clone().invert()});if(stuck.length>40)stuck.shift()}
function fly(dt){for(let i=flying.length-1;i>=0;i--){const a=flying[i],p=a.p;a.t+=dt;if(a.gate){const o=[p.x,p.y,p.z],d=A.set(...a.gate.at).sub(p),l=d.length(),s=26*dt;if(l<=s){flying.splice(i,1);a.gate.then()}else{p.addScaledVector(d,s/l);trace(a,o,dt)}continue}let end=a.t>4;const sp=a.v.length();
  /* the enemy it was meant for is gone: it finds another by itself */if(a.f&&(a.f.dead||a.done.has(a.f))){let b=null,m=34;for(const f of foes){if(f.dead||f.quiet||a.done.has(f)||f.kind==='bomb')continue;const d=f.dist(p.x,p.y,p.z);if(d<m){m=d;b=f}}a.f=b}
  if(a.f){const q=mid(a.f),D=far(q,[p.x,p.y,p.z])||1;D_.set(q[0]-p.x,q[1]-p.y,q[2]-p.z).divideScalar(D);/* something in between: over it */if(a.t<2.2&&!a.rain&&D>3&&!seen([p.x,p.y,p.z],q,a.f.R)){D_.y+=1.1;D_.normalize()}const v=A.copy(a.v).divideScalar(sp);v.lerp(D_,1-Math.exp(-dt*(9+a.t*40+(D<14?60:0)))).normalize();a.v.copy(v).multiplyScalar(sp);
   if(D-a.f.R<sp*dt+.35){a.p.set(q[0]-v.x*Math.min(a.f.R,.4),q[1]-v.y*.3,q[2]-v.z*Math.min(a.f.R,.4));trace(a,[p.x,p.y,p.z],dt);strike(a,a.f);if(a.left-->0){continue}flying.splice(i,1);continue}}
  const o=[p.x,p.y,p.z],n=[a.v.x/sp,a.v.y/sp,a.v.z/sp],L=sp*dt;let t=L,hit=null,it=null;const h=a.f&&a.t>2.2?null:K.ray(...o,n,L+.3);if(h&&h.t<L+.3&&!(a.rain&&a.t<.05)){t=h.t;hit=h;it=h.o?.item||null}
  for(const f of foes){if(f.dead||f.quiet||a.done.has(f)||f===a.f)continue;for(const q of[0,.5,1])if(f.dist(o[0]+n[0]*t*q,o[1]+n[1]*t*q,o[2]+n[2]*t*q)<.35){strike(a,f);if(a.left--<=0)end=true;break}if(end)break}
  if(!end){for(const b of B.bodies){if(b.gone||b.held)continue;A.set(b.p.x-o[0],b.p.y-o[1],b.p.z-o[2]);const s=A.x*n[0]+A.y*n[1]+A.z*n[2];if(s>0&&s<t&&Math.hypot(A.x-n[0]*s,A.y-n[1]*s,A.z-n[2]*s)<Math.max(b.h.x,b.h.y)*.8){t=s;it=b;hit={x:o[0]+n[0]*s,y:o[1]+n[1]*s,z:o[2]+n[2]*s,b}}}for(const c of B.env.traffic){A.set(c.pos[0]-o[0],c.pos[1]+.8-o[1],c.pos[2]-o[2]);const s=A.x*n[0]+A.y*n[1]+A.z*n[2];if(s>0&&s<t&&Math.hypot(A.x-n[0]*s,A.y-n[1]*s,A.z-n[2]*s)<1.3){t=s;it=c;hit={x:o[0]+n[0]*s,y:o[1]+n[1]*s,z:o[2]+n[2]*s,c}}}}
  if(!end&&hit&&!a.f){end=true;p.set(hit.x,hit.y,hit.z);const q=[p.x,p.y,p.z];spark(q,.6+a.k*.6);if(K.wet(p.x,p.z)&&p.y<1){W.splash(p.x,p.z,3+8*a.k,.6+a.k)}else{if(!hit.c)stick(a,hit.b||null,p);F.puff(...q,{n:3,v:.7,life:.7,size:.25,grow:.7,c:[.45,.42,.38],a:.35})}if(a.k>.25)burst([q[0]-n[0]*.3,q[1]-n[1]*.3,q[2]-n[2]*.3],a.k);
   const b=it&&(it.pos?a.k>.55?B.wakeCar(it):null:it.p?it:it.mass<200||a.k>.3?B.wake(it):null);if(b){if(b.sleep)B.wake({body:b});const m=clamp((420+5200*a.k)*a.pw/b.mass,.05,15);b.v.x+=n[0]*m;b.v.z+=n[2]*m;b.v.y+=m*.35;b.w.x+=rn(-.4,.4)*m*.4;b.w.z+=rn(-.4,.4)*m*.4}scare(p.x,p.z,12,1,p.y)}
  else if(!end){p.addScaledVector(a.v,dt);if(!a.f&&!a.rain)a.v.y-=3*dt}
  trace(a,o,dt);if(end)flying.splice(i,1)}
 for(let i=stuck.length-1;i>=0;i--){const s=stuck[i];s.t+=dt;if(s.t>14||s.on&&(s.on.gone||s.on.held))stuck.splice(i,1)}
 if(!kit)return;const f=kit.fly;let n=0;const put=(p,v,k)=>{if(n>=96)return;/* the nock is the arrow's origin and it points down -y */o_.position.copy(p).addScaledVector(v,-Bw.LEN*.93*k);o_.quaternion.setFromUnitVectors(UP,E_.copy(v).negate());o_.scale.setScalar(k);o_.updateMatrix();f.setMatrixAt(n++,o_.matrix)};for(const a of flying)put(a.p,A.copy(a.v).normalize(),1+.35*a.k);for(const s of stuck)if(s.on){q1.copy(s.on.q);if(s.q)q1.multiply(s.q);put(D_.copy(s.o).applyQuaternion(q1).add(s.on.p),C.copy(s.v).applyQuaternion(q1),1-clamp(s.t-13,0,1))}else put(s.p,s.v,1-clamp(s.t-13,0,.999));f.count=n;f.visible=n>0;if(n)f.instanceMatrix.needsUpdate=true}
function trace(a,o,dt){const e=[a.p.x,a.p.y,a.p.z],k=a.k;F.streak(o,e,{w:.045+.13*k,c:DEEP,a:.75,life:.2+.2*k});F.streak(o,e,{w:.018+.03*k,c:GOLD,life:.12+.08*k});if(k>.2){F.puff(...e,{once:1,n:1,v:0,r:0,size:.4+.9*k,c:DEEP,a:.8,add:1});if(Math.random()<dt*90*k)F.puff(...e,{n:1,v:1.2,r:.1,life:.6,size:.07,c:GOLD,a:1,add:1,g:1.5,shape:2})}}
// ---- Tears of Gold ----
const rains=[];
/** L2: a rain of golden arrows on the spot she looks at */
export function tears(){if(!free()||S.t>=0)return;if(S.rain>0){hooks.toast('Tears of Gold are ready again in '+Math.ceil(S.rain)+' s.');return}if(pl.under){hooks.toast('She needs open sky above her for this.');return}const a=target(),x=a.x,z=a.z,y=a.f?K.groundAt(x,z,a.y+.5,K.solidsAt(x,z)):a.y;Sfx.cue('magic',.38,.8);S.rain=6;arms.call=.6;pl.face=pl.yaw;rains.push({x,y:Math.max(y,a.y-14),z,t:-.35,n:0,f:a.f||null});const h=[pl.x,pl.y+2.2,pl.z];F.streak(h,[pl.x,pl.y+90,pl.z],{w:.3,c:DEEP,life:.5});F.puff(...h,{n:26,v:5,dir:[0,9,0],life:.7,size:.1,c:GOLD,a:1,add:1,shape:2});F.ring(x,Math.max(y,a.y-14)+.15,z,8.5,{c:DEEP,life:1.3,a:.8});hooks.rumble(.6,.8,300)}
function rain(dt){for(let i=rains.length-1;i>=0;i--){const r=rains[i];r.t+=dt;if(r.f&&!r.f.dead){r.x=lerp(r.x,r.f.p.x,1-Math.exp(-dt*3));r.z=lerp(r.z,r.f.p.z,1-Math.exp(-dt*3))}while(r.n<34&&r.t>r.n*.045){const near=foes.filter(f=>!f.dead&&!f.quiet&&Math.hypot(f.p.x-r.x,f.p.z-r.z)<9+f.R&&Math.abs(f.p.y-r.y)<26),f=near.length&&r.n%3<2?near[(r.n-Math.floor(r.n/3))%near.length]:null,q=rn(0,6.283),d=Math.sqrt(Math.random())*7,X=f?f.p.x:r.x+Math.cos(q)*d,Z=f?f.p.z:r.z+Math.sin(q)*d,top=(f?mid(f)[1]:r.y)+38;shot(C.set(X+3,top,Z+2),A.set(-3,-38,-2).normalize(),f,0,1,{speed:105,rain:1,dmg:1.5});flying.at(-1).k=.12;r.n++}
  if(r.t>0&&r.t<1.9){if(Math.random()<dt*5)F.ring(r.x+rn(-5,5),r.y+.12,r.z+rn(-5,5),3.2,{c:DEEP,life:.4,a:.5});if(Math.random()<dt*9)blast(r.x+rn(-5,5),r.y+.4,r.z+rn(-5,5),2.6,9,{up:.8,max:900,kind:'none'});st.shake=Math.max(st.shake,.12)}if(r.t>2.4)rains.splice(i,1)}}
// ---- the falcon cloak ----
export const cloak={on:null};let wing=0,wings=null,flap=0;
const wingU={uO:{value:0},uF:{value:0},uT:{value:0}};
const GLOW=`\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
const light=o=>new T.ShaderMaterial({transparent:true,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,...o});
function makeWing(s){const p=[],u=[],ix=[];/* one feather: root, direction, length, width, how far in front of the others */const feather=(x,y,a,len,wd,z,q)=>{const n=7,b=p.length/3,dx=Math.cos(a),dy=Math.sin(a);for(let i=0;i<=n;i++){const t=i/n,bend=t*t*.16*len;for(const e of[-1,1]){const w_=wd*.5*e;p.push(s*(x+dx*len*t-dy*w_+dy*bend*.35),y+dy*len*t+dx*w_-Math.abs(bend)*.35,z+bend*.5);u.push(e*.5+.5,t,q)}if(i<n){const k=b+i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}};
 const bone=t=>t<.55?[t*1.25,t*.62]:[.6875+(t-.55)*.85,.341+(t-.55)*.18];
 for(let i=0;i<11;i++){const t=i/10,[x,y]=bone(.62+.38*t);feather(x,y,lerp(-1.25,.10,Math.pow(t,1.15)),lerp(.95,1.42,Math.sin(t*2.2)),.17,.02+i*.004,.0)}
 for(let i=0;i<11;i++){const t=i/10,[x,y]=bone(t*.64);feather(x,y,lerp(-1.62,-1.30,t),lerp(.62,.95,t),.17,.014+i*.002,.2)}
 for(let i=0;i<13;i++){const t=i/12,[x,y]=bone(t);feather(x,y+.03,lerp(-1.55,-.35,t*t),lerp(.40,.50,t),.14,-.006+i*.001,.45)}
 for(let i=0;i<14;i++){const t=i/13,[x,y]=bone(t);feather(x,y+.06,lerp(-1.5,-.2,t*t),.24,.12,-.018,.75)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('aU',new T.Float32BufferAttribute(u,3));g.setIndex(ix);
 const m=new T.Mesh(g,light({depthWrite:false,uniforms:wingU,vertexShader:`attribute vec3 aU;varying vec3 vU;varying float vX;uniform float uO,uF;void main(){vU=aU;vec3 p=position;float r=abs(p.x),s=sign(p.x);vX=r;/* folded wings lie along the back */p.x*=mix(.12,1.,uO);p.y=mix(p.y-r*.75,p.y,uO);float a=uF*smoothstep(0.,1.6,r)*.75;p.z+=sin(a)*-r*.55+(1.-uO)*.1;p.y+=sin(a)*r*.62;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 vU;varying float vX;uniform float uO,uT;void main(){float x=vU.x*2.-1.,t=vU.y,w=mix(.62,1.,smoothstep(0.,.35,t))*sqrt(clamp(1.-pow(clamp((t-.72)/.28,0.,1.),2.),0.,1.));float e=1.-abs(x)/max(w,.02);if(e<=0.)discard;float barb=.72+.28*sin((t*34.-abs(x)*5.)*6.283),split=smoothstep(.0,.10,abs(fract(t*3.3+vU.z*7.+x*.1)-.5)-.02);float qu=1.-smoothstep(.0,.09,abs(x));float ed=1.-smoothstep(0.,.22,e);vec3 c=mix(vec3(1.05,.42,.05),vec3(1.9,1.05,.26),t)*barb*(.55+.45*split)+vec3(3.2,2.1,.8)*qu*(1.-t*.7)*.7+vec3(2.2,1.2,.3)*ed*.55;c*=.62+.38*sin(uT*3.-vX*3.)*.5+.25*vU.z;float a=uO*smoothstep(0.,.12,e)*(1.-.35*t);gl_FragColor=vec4(c*a*.62,a*.42);${GLOW}}`}));m.renderOrder=9;m.frustumCulled=false;return m}
/** R1: golden wings carry her forward through the air */
export function falcon(){if(S.cloak>0||cloak.on||!free())return;if(pl.under&&pl.indoor)return;const d=camDir();if(pl.ground&&d[1]<.12)d[1]=.12;else d[1]+=.10;const l=Math.hypot(...d);cloak.on={t:0,d:d.map(v=>v/l),done:new Set()};Sfx.cue('air',.4,.6);S.cloak=.95;S.t=-1;S.charge=0;st.glide=false;pl.ground=false;pl.face=pl.yaw;flap=1;F.ring(pl.x,pl.y+.9,pl.z,4,{c:DEEP,life:.4});F.puff(pl.x,pl.y+1.1,pl.z,{n:24,v:6,life:.6,size:.12,c:GOLD,a:1,add:1,drag:2,shape:2});hooks.rumble(.6,.7,180)}
const TIME=.46,SPEED=78;
/** one frame of being carried. True while it lasts */
export function ride(dt){const o=cloak.on;if(!o)return false;o.t+=dt;const k=clamp(o.t/TIME,0,1),v=SPEED*(k<.7?1:lerp(1,.5,(k-.7)/.3)),d=o.d;pl.vx=d[0]*v;pl.vy=d[1]*v;pl.vz=d[2]*v;const p=[pl.x,pl.y+1,pl.z];pl.ground=false;K.move(dt,[d[0],d[2]],0,d[1]<0);const got=Math.hypot(pl.x-p[0],pl.y+1-p[1],pl.z-p[2]);pl.speed=v;const e=[pl.x,pl.y+1,pl.z];
 for(const f of[...foes]){if(f.dead||f.quiet||o.done.has(f)||Math.min(f.dist(...e),f.dist((p[0]+e[0])/2,(p[1]+e[1])/2,(p[2]+e[2])/2))>2.3)continue;o.done.add(f);f.hit(3,'punch',{dir:[d[0],0,d[2]],f:15,up:.9,fin:1});spark(mid(f),1.2);st.slow=Math.min(st.slow,.4)}
 const c=Math.cos(pl.face),s=Math.sin(pl.face);for(const q of[-1.5,1.5])F.streak([p[0]+c*q,p[1]+.35,p[2]+s*q],[e[0]+c*q,e[1]+.35,e[2]+s*q],{w:.05,c:DEEP,life:.35,a:.7});if(Math.random()<dt*50)F.puff(e[0]+rn(-1.5,1.5),e[1]+rn(0,.8),e[2]+rn(-1.5,1.5),{n:1,v:.6,life:.9,size:.09,c:GOLD,a:1,add:1,g:1,shape:2});
 if(k>=1||o.t>.1&&got<v*dt*.25){cloak.on=null;const u=Math.hypot(d[0],d[2])||1;pl.vx=d[0]/u*24;pl.vz=d[2]/u*24;pl.vy=clamp(d[1]*20,-6,9);return false}return true}
/** her wings open and beat once: the second jump */
export function beat(){S.beat=.42;flap=1;Sfx.cue('air',.42,.75);F.ring(pl.x,pl.y+.3,pl.z,4.4,{c:DEEP,life:.45});F.puff(pl.x,pl.y+.4,pl.z,{n:26,v:5,dir:[0,-5,0],life:.7,size:.11,c:GOLD,a:1,add:1,drag:2,shape:2});hooks.rumble(.6,.5,170)}
/** what she wears only now and then */export const gear=()=>wings||=[makeWing(-1),makeWing(1)];
function wear(dt){S.beat=Math.max(0,S.beat-dt);const on=cloak.on||st.glide||S.beat>0;wing=lerp(wing,on?1:0,1-Math.exp(-dt*(on?22:6)));if(wing<.01){wing=0;if(wings)for(const m of wings)m.visible=false;return}gear();const b=joints().body;for(const [i,m]of wings.entries()){if(m.parent!==b){b.add(m);m.position.set((i?1:-1)*.05,.36,.15);m.rotation.set(-.12,(i?-1:1)*.22,0)}m.visible=true}flap=Math.max(0,flap-dt*1.8);wingU.uO.value=wing;wingU.uT.value=clock;wingU.uF.value=(cloak.on?Math.sin(clamp(cloak.on.t/TIME,0,1)*6.283-1.2)*.95:S.beat>0?Math.sin((1-S.beat/.42)*6.283-1.2)*.95:Math.sin(clock*2.1)*.16)+.12}
// ---- her cats ----
const pride=[];let catG=null;
async function cats(){const D=(await import('./cat-data.js')).default,un=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)},g=new T.BufferGeometry(),k=un(D.k,Int16Array);g.setAttribute('position',new T.BufferAttribute(Float32Array.from(un(D.p,Int16Array),v=>v/16000),3));g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(un(D.n,Int16Array),v=>v/32000),3));g.setAttribute('aL',new T.BufferAttribute(Float32Array.from(k,(v,i)=>i%2?v/1000:v),2));g.setIndex(new T.BufferAttribute(un(D.i,Uint16Array),1));catG=g;
 for(let i=0;i<2;i++){const u={uP:{value:0},uR:{value:0},uA:{value:0},uT:{value:0},uJ:{value:0}},m=new T.Mesh(g,light({side:T.FrontSide,depthWrite:true,uniforms:u,vertexShader:`attribute vec2 aL;varying vec3 vN,vP,vO;uniform float uP,uR,uT,uJ;
 vec2 turn(vec2 p,vec2 o,float a){float c=cos(a),s=sin(a);p-=o;return vec2(p.x*c+p.y*s,p.y*c-p.x*s)+o;}
 void main(){vec3 p=position,n=normal;vO=p;float w=aL.y,sd=p.x<0.?0.:1.;int k=int(aL.x+.5);if(k==1||k==2){/* a gallop: both fore legs, then both hind legs */float ph=uP+(k==1?0.:2.4)+sd*mix(1.57,.55,uR),a=sin(ph)*mix(.34,.95,uR),b=max(0.,cos(ph))*mix(.55,1.25,uR);a=mix(a,k==1?1.15:-1.0,uJ);b=mix(b,.25,uJ);float kw=smoothstep(.40,.26,p.y);if(k==1){p.yz=turn(p.yz,vec2(.36,-.34),b*kw);n.yz=turn(n.yz,vec2(0.),b*kw);p.yz=turn(p.yz,vec2(.62,-.36),-a*w);n.yz=turn(n.yz,vec2(0.),-a*w);}else{p.yz=turn(p.yz,vec2(.33,.42),-b*kw*.8);n.yz=turn(n.yz,vec2(0.),-b*kw*.8);p.yz=turn(p.yz,vec2(.60,.42),-a*w);n.yz=turn(n.yz,vec2(0.),-a*w);}}
  else if(k==3){p.x+=sin(uT*3.2+w*2.6)*.20*w*w;p.y+=w*w*(.12+.10*sin(uT*2.1))+uR*.10*w;}
  float sp=sin(uP*1.)*uR*.10;p.y+=sp*p.z*.8+abs(sin(uP*.5+.6))*uR*.10;vec4 q=modelViewMatrix*vec4(p,1.);vP=q.xyz;vN=normalMatrix*n;gl_Position=projectionMatrix*q;}`,
 fragmentShader:`varying vec3 vN,vP,vO;uniform float uA,uT;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
 void main(){vec3 N=normalize(vN),V=normalize(-vP);float f=1.-clamp(dot(N,V),0.,1.),rim=f*f;float fur=ns(vec2(vO.z*52.+vO.y*18.,vO.y*30.-abs(vO.x)*24.)),ro=ns(vec2(vO.z*13.+9.,vO.y*13.+abs(vO.x)*9.)),spot=smoothstep(.52,.64,ro)*(1.-smoothstep(.70,.80,ro))*smoothstep(.38,.6,vO.y)*smoothstep(-.60,-.42,vO.z);float flow=.75+.25*sin(vO.z*7.+uT*4.+vO.y*5.);
 vec3 c=vec3(.52,.23,.035)*(.45+.9*fur)*(.5+.5*clamp(N.y*.6+.5,0.,1.))+vec3(2.6,1.35,.28)*rim*flow+vec3(3.4,1.9,.5)*rim*rim-vec3(.32,.15,.02)*spot;c+=vec3(1.2,.55,.08)*spot*rim;vec2 e=vec2(abs(vO.x)-.063,vO.y-1.042);float ey=vO.z<-.78?1.-smoothstep(.010,.030,length(e)):0.;c+=vec3(5.,3.6,1.4)*ey;float a=uA*mix(.80,.96,rim);gl_FragColor=vec4(max(c,0.)*uA,a);${GLOW}}`}));m.renderOrder=8;m.visible=false;m.frustumCulled=false;m.scale.setScalar(1.12);extra.add(m);pride.push({m,u,p:new V3(),v:new V3(),on:0,yaw:0,f:null,cool:0,j:0,i})}}
export const herd=()=>pride;
/** D-pad up: her two great cats of golden light come and hunt */
export function call(){if(S.cats>0||S.rest>0){hooks.toast(S.cats>0?'Her cats are already hunting.':'Her cats return in '+Math.ceil(S.rest)+' s.');return false}if(!pride.length){load();return false}if(pl.up||pl.indoor||pl.ride){hooks.toast('There is no room for them here.');return false}Sfx.cue('cats',.34);S.cats=16;S.rest=26;const c=Math.cos(pl.yaw),s=Math.sin(pl.yaw);for(const q of pride){const e=q.i?1:-1;q.p.set(pl.x+c*1.7*e+s*.6,pl.y,pl.z+s*1.7*e-c*.6);q.v.set(0,0,0);q.on=1;q.yaw=pl.yaw;q.f=null;q.cool=.3+.2*q.i;q.j=0;F.puff(q.p.x,q.p.y+.7,q.p.z,{n:30,v:4,r:.6,life:.7,size:.12,c:GOLD,a:1,add:1,drag:2,shape:2});F.ring(q.p.x,q.p.y+.1,q.p.z,3,{c:DEEP,life:.5})}arms.call=.5;hooks.rumble(.5,.7,260);scare(pl.x,pl.z,14,2,pl.y);return true}
function hunt(dt,w_){S.cats=Math.max(0,S.cats-dt);S.rest=Math.max(0,S.rest-dt);if(S.cats<=0||pl.up||pl.ride)for(const q of pride)q.on=0;for(const q of pride){const a=q.u.uA;if(!q.on&&a.value>.4&&!q.bye){q.bye=1;F.puff(q.p.x,q.p.y+.7,q.p.z,{n:26,v:3,r:.5,dir:[0,2,0],life:.9,size:.1,c:GOLD,a:1,add:1,drag:1.5,shape:2})}if(q.on)q.bye=0;a.value=lerp(a.value,q.on?1:0,1-Math.exp(-dt*(q.on?7:10)));q.m.visible=a.value>.02;if(!q.m.visible)continue;q.cool-=w_;
  if(!q.f||q.f.dead||q.f.quiet||!foes.includes(q.f)){q.f=null;let b=1e9;for(const f of foes){if(f.dead||f.quiet||f.kind==='bomb')continue;const d=q.p.distanceTo(A.set(...mid(f)))+(pride[1-q.i].f===f?22:0),e=Math.hypot(f.p.x-pl.x,f.p.z-pl.z);if(e<130&&d<b){b=d;q.f=f}}}
  const c=Math.cos(pl.yaw),s=Math.sin(pl.yaw),e=q.i?1:-1;let X,Y,Z,want=0;if(q.f){const m=mid(q.f);[X,Y,Z]=m;Y=Math.max(m[1]-.8,Math.min(q.f.p.y,m[1]-.8));want=34}else{X=pl.x+c*2.2*e-s*.4;Y=pl.y;Z=pl.z+s*2.2*e+c*.4;want=clamp(Math.hypot(X-q.p.x,Z-q.p.z)*2.6,0,46)}
  const dx=X-q.p.x,dz=Z-q.p.z,D=Math.hypot(dx,dz)||1,R=q.f?q.f.R:0,go=q.f?D>R+.9:D>.5;if(q.j>0)q.j-=w_*2.2;const k=1-Math.exp(-w_*8);q.v.x+=((go?dx/D*want:0)-q.v.x)*k;q.v.z+=((go?dz/D*want:0)-q.v.z)*k;q.p.x+=q.v.x*w_;q.p.z+=q.v.z*w_;const sp=Math.hypot(q.v.x,q.v.z);
  /* they run over rooftops and through the air as easily as over the street */let g=K.groundAt(q.p.x,q.p.z,q.p.y+1.4,K.solidsAt(q.p.x,q.p.z));if(K.wet(q.p.x,q.p.z))g=Math.max(g,W.waterY(q.p.x,q.p.z));if(!isFinite(g)||g<-900)g=Y;const y=q.f&&Y>g+1.6&&D<26?lerp(Y,g,clamp((D-4)/22,0,1)):q.f||Math.abs(pl.y-g)<4?g:pl.y;q.p.y=lerp(q.p.y,Math.max(g,y),1-Math.exp(-w_*9))+(q.j>0?Math.sin(clamp(q.j,0,1)*Math.PI)*w_*4:0);if(q.p.y>g+.6&&Math.random()<w_*20)F.puff(q.p.x,q.p.y,q.p.z,{n:1,v:.3,life:.5,size:.3,c:DEEP,a:.5,add:1});
  if(sp>1||q.f){const a=sp>1?Math.atan2(q.v.x,-q.v.z):Math.atan2(dx,-dz);q.yaw+=Math.atan2(Math.sin(a-q.yaw),Math.cos(a-q.yaw))*(1-Math.exp(-w_*10))}else q.yaw+=Math.atan2(Math.sin(pl.yaw-q.yaw),Math.cos(pl.yaw-q.yaw))*(1-Math.exp(-w_*4));
  if(q.f&&q.cool<=0&&q.f.dist(q.p.x,q.p.y+.9,q.p.z)<2.1){q.cool=.75;q.j=1;const d=[dx/D,0,dz/D],m=mid(q.f);q.f.hit(2.4,'punch',{dir:d,f:12,up:1,fin:1});spark(m,1.1);for(let i=-1;i<2;i++)F.streak([m[0]+d[2]*(.7+i*.05)-d[0]*.3,m[1]+.6+i*.2,m[2]-d[0]*(.7+i*.05)-d[2]*.3],[m[0]-d[2]*.7-d[0]*.3,m[1]-.5+i*.2,m[2]+d[0]*.7-d[2]*.3],{w:.05,c:GOLD,life:.22})}
  const u=q.u;u.uR.value=lerp(u.uR.value,clamp((sp-3)/13,0,1),k);u.uP.value+=w_*(sp<.4?0:lerp(5,15,u.uR.value));u.uT.value=clock+q.i*2;u.uJ.value=q.j>0?Math.sin(clamp(q.j,0,1)*Math.PI):0;q.m.position.copy(q.p);q.m.rotation.set(q.j>0?.35*Math.sin(q.j*3.14):0,-q.yaw,0,'YXZ');if(sp>12&&Math.random()<w_*26)F.puff(q.p.x-q.v.x*.03,q.p.y+rn(.2,.9),q.p.z-q.v.z*.03,{n:1,v:.4,life:.6,size:.08,c:GOLD,a:1,add:1,shape:2})}}
// ---- Foresight ----
const ghosts=new Map(),ghostM=new T.MeshBasicMaterial({color:new T.Color(1.5,.75,.14),transparent:true,opacity:.34,depthTest:false,depthWrite:false,fog:false,blending:T.AdditiveBlending});
function clearSight(){for(const L of ghosts.values())for(const o of L)o.removeFromParent();ghosts.clear()}
export const seeing=()=>S.sight>0;
/** D-pad down: she sees what is about to happen. The world slows, and enemies shine through walls */
export function foresight(){if(S.sight>0){S.sight=0;return}if(S.blind>0){hooks.toast('Foresight is ready again in '+Math.ceil(S.blind)+' s.');return}S.sight=6;S.blind=12;F.ring(pl.x,pl.y+1,pl.z,26,{c:DEEP,life:.9,a:.7});F.puff(pl.x,pl.y+1.6,pl.z,{n:20,v:3,life:.7,size:.09,c:GOLD,a:1,add:1,shape:2});hooks.rumble(.2,.8,320)}
/** enemies shine through walls, or no longer. Odin's ravens show them to him the same way */
export function reveal(on,c=[1.5,.75,.14]){if(!on){if(ghosts.size)clearSight();return}ghostM.color.setRGB(...c);for(const [f,L]of ghosts)if(f.dead||!foes.includes(f)){for(const o of L)o.removeFromParent();ghosts.delete(f)}ghostM.opacity=.30+.10*Math.sin(performance.now()*.009);
 for(const f of foes)if(!f.dead&&!f.quiet&&!ghosts.has(f)&&ghosts.size<24){const L=[],src=[];f.m.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.material?.transparent)src.push(o)});for(const o of src){const g=o.isSkinnedMesh?new T.SkinnedMesh(o.geometry,ghostM):new T.Mesh(o.geometry,ghostM);if(o.isSkinnedMesh)g.bind(o.skeleton,o.bindMatrix);g.renderOrder=20;g.frustumCulled=false;g.raycast=()=>{};o.add(g);L.push(g)}ghosts.set(f,L)}}
/** she lets go of the button before it is over: the shorter it was, the sooner it is back */
export function endSight(){if(S.sight<=0)return;S.blind=Math.min(S.blind,2+(6-S.sight)*1.6);S.sight=0;clearSight()}
function see(dt){S.blind=Math.max(0,S.blind-dt);const was=S.sight>0;if(S.sight>0)S.sight-=dt;if(S.sight<=0){S.sight=0;if(was||ghosts.size)clearSight();return}reveal(true)}
// ---- half of the slain ----
const alive=new Set();function slain(){for(const f of alive)if(f.dead||f.hp<=0){alive.delete(f);if(hero==='freya'&&S.souls<5){S.souls++;const p=mid(f);F.streak(p,[pl.x,pl.y+1.2,pl.z],{w:.05,c:GOLD,life:.35,a:.8});F.puff(...p,{n:10,v:2,dir:[0,3,0],life:.8,size:.09,c:GOLD,a:1,add:1,shape:2})}}else if(!foes.includes(f))alive.delete(f);for(const f of foes)if(!f.dead&&f.kind!=='bomb')alive.add(f);
 for(let i=0;i<S.souls;i++){const a=clock*1.7+i*6.283/S.souls,r=.75;F.puff(pl.x+Math.cos(a)*r,pl.y+1.25+Math.sin(clock*2.3+i)*.22,pl.z+Math.sin(a)*r,{once:1,n:1,v:0,r:0,size:.13,c:GOLD,a:1,add:1})}}
/** every frame, before she moves */
export function step(dt,I){const w_=dt*st.slow;clock+=dt;S.cool=Math.max(0,S.cool-dt);S.up=Math.max(0,S.up-dt);S.rain=Math.max(0,S.rain-dt);S.cloak=Math.max(0,S.cloak-(pl.ground?dt*1.5:dt));
 if(S.t>=0){if(!free()||busy()||cloak.on){S.t=-1;S.charge=0;S.gate=null}else{S.t+=dt;const c=S.charge;S.charge=clamp((S.t-.28)/FULL,0,1);if(c<1&&S.charge>=1){F.ring(pl.x,pl.y+.1,pl.z,3,{c:DEEP,life:.4});hooks.rumble(.3,.8,150)}else if(S.charge>.2)hooks.rumble(S.charge*.08,S.charge*.2,50);if(S.gate){if(S.t>=.8)sendGate()}else if(!I.fire&&S.t>=LOAD)loose()}}
 if(S.t>=0||S.up>0){pl.face=pl.yaw;const p=S.t<0?null:S.gate?{x:S.gate.at[0],y:S.gate.at[1],z:S.gate.at[2]}:target();if(p){D_.set(p.x-pl.x,p.y-pl.y-1.42,p.z-pl.z);if(D_.lengthSq()<1)D_.set(Math.sin(pl.yaw),0,-Math.cos(pl.yaw));aim.lerp(D_.normalize(),1-Math.exp(-dt*30)).normalize();if(S.up<=0&&S.t<dt*2)aim.copy(D_)}pl.face=Math.atan2(aim.x,-aim.z)}
 slain();rain(w_);fly(w_);see(dt);wear(dt);hunt(dt,w_)}
/** also when she is not the hero any more, what is in the air finishes its way */
export const aiming=()=>S.t>=0||S.up>0;
/** the end of the bow, for the trace it leaves when she strikes with it */
export const tip=(o=new V3())=>kit?.bow.parent?(kit.bow.updateWorldMatrix(true,false),o.set(.17,.6,0).applyMatrix4(kit.bow.matrixWorld)):o.set(pl.x,pl.y+1.2,pl.z);
/** her last blow: a wave of golden light round her */
export function wave(x,y,z){F.ring(x,y+.1,z,11,{c:DEEP,life:.5,a:.9});F.puff(x,y+.5,z,{n:34,v:10,flat:1,life:.55,size:.13,c:GOLD,a:1,add:1,drag:2.4,shape:2});F.puff(x,y+.8,z,{n:1,v:0,life:.16,size:2.4,c:DEEP,a:.45,add:1})}
