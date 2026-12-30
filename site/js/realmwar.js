// Realms whose people do not want visitors. Giants of the crowd (musp-folk.js, jotun-folk.js) turn into enemies, fight by the rules of gar.js, fall, and others come after them.
// A realm says for each hero what he meets there: 'war' (wave after wave, then their lord himself), 'patrol' (whoever sees him comes, the rest stay at their work) or null (nobody lifts a hand).
// Story missions switch all this off: truce('muspelheim') or truce('all'), and truce('muspelheim',false) to let it go on. While a mission runs nobody attacks by himself, see `mission`.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as Sfx from './sound.js';
import * as Mi from './missions.js';
import {gar,strike,MOVES} from './gar.js';
const {pl}=K,{M,R}=Mi,{foes}=H,PI=Math.PI,V=T.Vector3,v1=new V();
/** mission: set by a story mission that wants the war as well */
export const S={peace:{},mission:false,id:null,t:0,rest:0,wars:0,wave:0,beaten:0,chief:null,note:''};
const REALMS={};
/** o: {OX, folk, floor(x,z,y), stance(hero), hot(x,z) places nobody may tread on, ice, who: jobs that fight, party and most: how many come at first and at most, chief: see surtur.js, words} */
export const realm=(id,o)=>{REALMS[id]=o};
/** peace in a realm, or in all of them, for as long as the story wants it */
export function truce(id='all',on=true){if(on)S.peace[id]=true;else delete S.peace[id]}
export const quiet=id=>!!(S.peace.all||S.peace[id]||M.on&&!S.mission);
export const stance=id=>{const r=REALMS[id];return !r||quiet(id)?null:r.stance(H.hero)};
let r=null,mine=null,tick=0,hooks={};export const init=h=>{hooks=h};
const near=(x,z)=>Math.hypot(pl.x-x,pl.z-z),live=()=>foes.filter(f=>f.kind==='giant'&&!f.dead);
// ---- what the elements look like ----
const HOT={spark:[6,1.4,.2],trail:[7,1.8,.3],glow:[6,2.2,.5],dark:[.05,.03,.025],ring:[4,1.1,.25],add:1},COLD={spark:[1.3,1.9,2.6],trail:[1.5,2.1,2.9],glow:[1.0,1.6,2.4],dark:[.62,.70,.80],ring:[1.1,1.8,2.6],add:1};
const el=()=>r.ice?COLD:HOT,ICE=Mi.glow(1.1,2.2,4.2);
/** out of the ground or back into it: a pillar of fire, or a whirl of snow */
function pillar(x,y,z,k=1){const e=el();F.puff(x,y+.6,z,{n:26*k,v:3,r:1.0*k,flat:1,dir:[0,7,0],life:.9,size:1.0*k,grow:1.4,c:e.glow,a:.75,add:r.ice?.2:.9,drag:1.4});F.puff(x,y+.4,z,{n:24*k,v:4,r:1.1*k,flat:1,dir:[0,6,0],life:1.3,size:.16,c:e.spark,a:1,add:1});F.puff(x,y+1,z,{n:8*k,v:1.5,r:1,dir:[0,2.4,0],life:1.8,size:1.5*k,grow:1.2,c:e.dark,a:.35,drag:1});F.ring(x,y+.15,z,4.5*k,{c:e.ring,life:.5})}
// ---- where one can stand ----
/** the height of the ground, in the world's own axes */
const ground=(x,z,y)=>r.floor(x-r.OX,z,y);
/** is there room for a body w wide */
function room(x,y,z,w,L=K.solidsAt(x,z)){for(const o of L){if(o.y1<=y+.75||o.y0>=y+2.6)continue;if(o.poly?K.polyPush(o.poly,x,z,w):x>o.x0-w&&x<o.x1+w&&z>o.z0-w&&z<o.z1+w)return false}return true}
const hot=(x,z)=>!!r.hot?.(x-r.OX,z);
/** a place near the hero, within sight if it can be, open to the sky */
function place(r0,r1,front=true){const gy=ground(pl.x,pl.z,pl.y+.6);for(let i=0;i<46;i++){const a=pl.yaw+(front&&i<26?R(-1.05,1.05):R(-PI,PI)),d=R(r0,r1),x=pl.x+Math.sin(a)*d,z=pl.z-Math.cos(a)*d,y=ground(x,z,Math.max(gy,Math.min(pl.y,gy+3))+2);if(Math.abs(y-gy)>7||hot(x,z)||!room(x,y,z,1.3))continue;let ok=true;for(const [u,v] of[[2,0],[-2,0],[0,2],[0,-2]])if(Math.abs(ground(x+u,z+v,y+2)-y)>1.5||hot(x+u,z+v))ok=false;if(!ok||live().some(f=>Math.hypot(f.p.x-x,f.p.z-z)<4))continue;return[x,y,z]}return null}
const roof=(x,y,z)=>!!K.ray(x,y+2.5,z,[0,1,0],34);
// ---- a giant of the crowd as an enemy ----
/** the poses of wardrobe.js: from above, from the side, straight ahead */
const POSE={stomp:30,slam:30,sweep:32,claw:32,swing:32,spit:34};
function show(f,dt,mode,u,sp){const p=f.giant;f.since=(f.since??99)+dt;let po=29,v=Math.abs(sp),base=POSE[f.act];if(mode==='claw'&&p.job==='spear')base=34;
 if(f.dead){f.down??=0;po=5+clamp(f.down*3.2,.2,1);f.sc=1-clamp((f.down-1.45)/.42,0,1)*.96;v=0;if(f.down>1.2&&Math.random()<dt*40)F.puff(f.p.x+R(-.8,.8),f.p.y+.3,f.p.z+R(-.8,.8),{n:2,v:1,dir:[0,3,0],life:.8,size:r.ice?.5:.24,c:el().spark,a:.8,add:r.ice?.1:1})}
 else if(f.sky>0||mode==='hurt'){po=f.air||f.sky>0?5.42:5.24;v=0}
 else if(mode==='rise'){po=u<.6?20:36;v=0}
 else if(f.yell>0){f.yell-=dt;po=36}
 else if(base&&f.wind>0){po=base+.6*clamp(u*1.2,0,1);v=0}
 else if(f.did&&f.since<.62){let b=POSE[f.did]||30;if(f.did==='claw'&&p.job==='spear')b=34;po=b+.6+.4*clamp(f.since/.11,0,1)}
 f.po=po;f.sv=v}
/** how it gets there: straight on if it can, round whatever stands in the way if it cannot. Not over an edge, not into the fire */
function walk(f){return(vx,vz,dt,sp)=>{const p=f.p,v=Math.hypot(vx,vz);if(v<.02)return;const w=f.wide,a0=Math.atan2(vx,-vz),L=K.solidsAt(p.x,p.z),free=a=>{const s=Math.sin(a),c=-Math.cos(a),q=.45+v*dt,X=p.x+s*q,Z=p.z+c*q;if(!room(X,p.y,Z,w,L))return false;if(f.air)return true;const g=ground(X,Z,p.y+1.1);return g-p.y<.95&&p.y-g<(f.brave?9:2.4)&&!hot(X,Z)};
  let a=null;if(f.air||!sp){if(free(a0))a=a0}else{f.sidew||=Math.random()<.5?1:-1;for(const q of[0,.45,-.45,.95,-.95,1.5,-1.5,2.2]){if(free(a0+q*f.sidew)){a=a0+q*f.sidew;if(q<0&&Math.abs(q)>.6)f.sidew*=-1;break}}if(a!==null&&f.turnA!=null&&a!==a0){f.turnA=a}else f.turnA=a}
  if(a!==null){p.x+=Math.sin(a)*v*dt;p.z-=Math.cos(a)*v*dt}else if(f.air){f.v.x*=.2;f.v.z*=.2}
  /* it gets nowhere, or he is out of reach */if(sp>2){f.jt_=(f.jt_||0)+dt;if(f.jt_>1.1){const d=near(p.x,p.z);f.jam=f.was!=null&&f.was-d<1.2&&d>f.H*.8?(f.jam||0)+1:0;f.was=d;f.jt_=0}}else if(near(p.x,p.z)<f.H*2)f.jam=0}}
const WAY={spear:{moves:['claw','spit'],reach:1.75,speed:8,hp:12},sword:{moves:['claw','stomp','spit'],reach:1.5,speed:8.8,hp:12},axe:{moves:['claw','stomp','spit'],reach:1.65,speed:7,hp:19},smith:{moves:['claw','stomp','spit'],reach:1.4,speed:6.4,hp:17},man:{moves:['claw','stomp','spit'],reach:1.2,speed:7.6,hp:12}};
WAY.warrior=WAY.shield=WAY.axe;WAY.guard=WAY.spear;WAY.work=WAY.man;
const able=p=>!p.out&&!p.foe&&!p.sit&&!p.king&&p.x!=null&&WAY[p.job]&&(!r.who||r.who.includes(p.job));
/** how: 'run' from where it stands, 'sky' it comes down like a burning stone, 'fire' it steps out of the ground. at: where to */
function enlist(p,how='run',at=null,o={}){if(!p.way&&!p.haul&&p.hx==null){p.hx=p.x;p.hz=p.z}const w=WAY[p.job],h=p.h*1.86;let x=p.x+r.OX,y=p.y,z=p.z;if(at){[x,y,z]=at;p.out=0;p.pk=1;p.pc=undefined;p.fall=0}
 const m=new T.Group();m.scale.setScalar(p.h);m.userData={J:{heat:{value:1}},keep:true};
 const f=gar(x,y,z,{mesh:m,H:h,hp:w.hp*(r.ice?1.3:p.h>2.4?1.5:1)*(o.hp||1),speed:w.speed*R(.92,1.08),moves:w.moves,reach:w.reach,dmgK:p.big||r.ice?.85:.7,crew:o.crew||2,floor:r.deep??-1e3,rise:how==='fire'?1.3:0,rest:R(.5,1.6)});
 f.kind='giant';f.giant=p;p.foe=f;f.yaw=p.yaw;f.wide=.62;f.sc=1;f.show=show;f.walk=walk(f);f.floorOf=ground;f.shot=r.ice?ICE:null;f.brave=o.brave;if(r.ice)f.tone={spark:[.55,.75,.95],dust:[.6,.65,.7],ring:[.9,1.6,2.4]};
 f.handAt=(q,s)=>q.set(p.x+r.OX+Math.cos(f.yaw)*s*.35*p.h+Math.sin(f.yaw)*.45*p.h,f.p.y+1.45*p.h,f.p.z+Math.sin(f.yaw)*s*.35*p.h-Math.cos(f.yaw)*.45*p.h);
 f.voice=n=>Sfx.at('roar',f.p.x,f.p.y+h*.8,f.p.z,.42,130,(p.big||r.ice?.74:.95)*R(.94,1.06),.2);
 f.gone_=()=>{pillar(f.p.x,f.p.y,f.p.z,.6);f.gone=true;leave(p);Mi.drop(f);S.beaten++};
 if(at){f.yaw=Math.atan2(pl.x-x,-(pl.z-z))}if(how==='fire'){pillar(x,y,z);f.yell=.6;Sfx.at('boom',x,y,z,.5,120,.8)}
 if(how==='sky')fall(f,x,y,z);else if(how==='run')f.yell=R(.2,.9);return f}
/** the crowd leaves this one out of the picture until nobody looks at its place any more */
function leave(p){p.foe=null;p.out=1;p.outT=0;p.wary=0}
/** down from the sky in a ball of fire (or out of the storm in a cloud of snow). A ring on the ground shows where */
function fall(f,x,y,z,o={}){const T0=o.t||R(1.15,1.7),a=Math.atan2(x-pl.x,z-pl.z)+R(-.5,.5),dx=Math.sin(a)*34,dz=Math.cos(a)*34,hi=o.h||62,brain=f.brain,k=o.k||1,e=el();f.sky=T0;f.quiet=true;f.sc=0;let rg=0,last=null;f.p.y=y+hi;
 f.brain=(dt,...q)=>{f.sky-=dt;const u=clamp(f.sky/T0,0,1),p=f.p;p.set(x+dx*u,y+hi*u+.2,z+dz*u);if((rg-=dt)<=0){rg=.24;F.ring(x,y+.14,z,3.6*k,{c:e.ring,life:.32,a:.8})}
  const c=[p.x,p.y+1.6*k,p.z];if(last){F.streak(last,c,{w:1.5*k,c:e.trail,life:.34,a:.8});F.puff(...c,{n:6,v:2,r:.9*k,life:.55,size:1.9*k,grow:1.2,c:e.trail,a:.8,add:r.ice?.25:.95,drag:1});F.puff(...c,{n:2,v:1.5,r:.8*k,life:1.5,size:2*k,grow:2.2,c:e.dark,a:.45,drag:1})}last=c;f.show(f,dt,'hurt',0,0);
  if(f.sky>0)return;f.sky=0;f.quiet=false;f.sc=1;f.brain=brain;p.set(x,y,z);f.v.set(0,0,0);f.air=false;f.rise=f.rise0=o.up||.85;f.yell=.35;
  F.ring(x,y+.2,z,8*k,{c:e.ring,life:.6});F.dust(x,y,z,2.4*k);F.chips(x,y+.3,z,2.4*k,r.ice?[.7,.8,.9]:[.12,.10,.10],y);if(r.ice)pillar(x,y,z,k);else F.boom(x,y+.6,z,.8*k);B.blast(x,y+.4,z,5*k,10,{up:.8});H.st.shake=Math.max(H.st.shake,clamp(.9-near(x,z)/60,0,.8));hooks.rumble?.(.7,.5,220);Sfx.at('boom',x,y,z,.7,170,.7);
  if(near(x,z)<2.7*k&&Math.abs(pl.y-y)<3)strike(f,{dmg:14,load:30,big:1},pl.x-x,pl.z-z,'fall')}}
// ---- the event that missions.js runs ----
function site(){return null}
const goal=(t,left)=>{M.goal=t;M.pips=left?left:null;M.pipName='Wave'};
/** everyone who still stands goes back to his place, through fire or snow */
function release(){for(const p of r?.folk||[])if(p.foe){const f=p.foe;if(!f.dead&&!(f.sky>0)&&f.sc>.5)pillar(f.p.x,f.p.y,f.p.z,.6);leave(p)}S.chief?.home?.();S.chief=null}
function open(name,play){const my=r,ev={kind:'realm',c:'realm',realm:true,hot:true,name,t:0,site:null,*play(){yield* play(ev)},close(){release();if(mine===ev)mine=null},
  end(won,text){if(won&&ev.won)hooks.toast?.(ev.won);else if(!won&&text)hooks.toast?.(text)},
  knocked(){S.rest=9;S.t=0;Mi.stop();M.hp=100;my.back(ev.war);hooks.toast?.(ev.war?'Struck down. '+my.words.down:'Struck down. You come to yourself where you came in.')}};mine=ev;Mi.open(ev);return ev}
/** the ones who can come: nearest first */
const ready=(max,big)=>r.folk.filter(p=>able(p)&&near(p.x+r.OX,p.z)<max&&Math.abs(p.y-pl.y)<14).sort((a,b)=>near(a.x+r.OX,a.z)-near(b.x+r.OX,b.z));
/** from the far end of the realm, for those who come through the air */
const far=()=>{const L=r.folk.filter(p=>WAY[p.job]&&!p.foe&&!p.sit&&!p.king&&!p.fix&&(p.out?p.outT>1.5:p.x!=null&&near(p.x+r.OX,p.z)>75));return L[Math.random()*L.length|0]};
function wave(n){const L=[],inside=roof(pl.x,ground(pl.x,pl.z,pl.y+.6),pl.z),run=ready(48);let k=Math.min(run.length,inside?n:Math.ceil(n*.4));for(const p of run.slice(0,k))L.push(enlist(p,'run',null,{crew:3,brave:1}));
 for(let i=k;i<n;i++){const p=far(),at=p&&place(inside?7:9,inside?17:24);if(!at)continue;L.push(enlist(p,inside||roof(...at)?'fire':'sky',at,{crew:3,brave:1}))}wary(60);return L}
/** the rest of them raise their weapons and shout, but leave him to the others */
const wary=(d,sec=6)=>{for(const p of r.folk)if(!p.foe&&!p.out&&!p.sit&&p.x!=null&&!p.fall&&near(p.x+r.OX,p.z)<d&&Math.abs(p.y-pl.y)<12)p.wary=Math.max(p.wary||0,R(.6,1)*sec)};
const height=()=>pl.y-ground(pl.x,pl.z,pl.y+.6);
/** those who cannot reach him: they burst into flames and come down beside him */
function chase(brave){for(const f of live()){if(f.lord||f.sky>0||f.air||f.dead)continue;const d=near(f.p.x,f.p.z);if(brave?(f.jam>3||d>62)&&height()<14:false){const at=place(8,20);if(!at)continue;f.jam=0;f.was=null;const inside=roof(...at);pillar(f.p.x,f.p.y,f.p.z,.7);f.act=null;f.wind=0;f.run=0;f.p.set(...at);if(inside){pillar(...at);f.rise=f.rise0=1}else fall(f,...at);return}}}
const wait=function*(s,each){for(let t=0;t<s;t+=Mi.tick){each?.();yield}};
function* war(ev){ev.war=true;const w=r.words,hero=H.HERO[H.hero].name;S.wave=0;M.big=w.war.replace('%',hero);Sfx.cue('roar',.6,.55);wary(90,9);goal(w.war.replace('%',hero));yield* wait(2.4);
 const N=Math.min(3,S.wars),plan=[4+N,5+N,7+N];let skip=false;
 for(let i=0;i<plan.length&&!skip;i++){S.wave=i+1;if(i)M.big=w.more[i-1];yield* fight(ev,()=>wave(plan[i]),w.goal,[i+1,plan.length+(r.chief?1:0)],()=>r.chief&&r.chief.near()&&(skip=true));if(i<plan.length-1||r.chief)yield* wait(skip?.4:3.5,()=>goal(w.next))}
 if(r.chief)yield* lord(ev,3);
 S.wars++;S.rest=100;M.boss=null;M.pips=null;M.goal='';M.big=w.won;yield* wait(3.4)}
/** a wave is fought until nobody is left. Up in the air, or gone, he can catch his breath */
function* fight(ev,make,text,pips,stop){let L=[],t=0,gone=0,cool=0;while(true){const h=height();if(!L.length&&t>=0){if(h<30&&!pl.up){L=make();t=0;if(!L.length)t=-2}else goal(r.words.wait,pips)}t+=Mi.tick;
  const a=L.filter(f=>!f.dead&&foes.includes(f));if(L.length){goal(text,pips);if(!a.length)return;if((cool-=Mi.tick)<0){cool=.5;chase(true)}if(h>70||!a.some(f=>near(f.p.x,f.p.z)<120))gone+=Mi.tick;else gone=0;if(gone>7){for(const f of a){const p=f.giant;if(p){pillar(f.p.x,f.p.y,f.p.z,.6);leave(p)}Mi.drop(f)}L=[];gone=0;t=-1}}
  if(stop?.())return;if(H.hero!==ev.h0&&ev.h0&&r.stance(H.hero)!=='war')return;yield}}
/** their lord rises and comes himself */
function* lord(ev,help=0){const c=r.chief,w=r.words;goal(w.rises);M.big=w.rises;const f=yield* c.come({place,pillar,ground,room,walk,wait,roof,fall:(f,at,o)=>fall(f,...at,o),height});if(!f)return;S.chief=c;M.boss={f,name:c.name};let called=0,cool=0;
 while(!f.dead){goal(w.lord);if(help&&called<2&&f.hp<f.max*(called?.33:.66)){called++;M.big=w.calls;wave(help)}if((cool-=Mi.tick)<0){cool=.5;chase(true);c.chase?.(f)}if(height()>70||near(f.p.x,f.p.z)>170){ev.lost=(ev.lost||0)+Mi.tick;if(ev.lost>9){Mi.lose(w.turns)}}else ev.lost=0;yield}
 M.boss=null;for(const q of live())if(!q.lord&&!q.dead)q.hit(99,'fall');S.beaten++;yield* wait(2.6)}
function* patrol(ev,first){const w=r.words;let L=first.map(p=>enlist(p,'run')),gone=0,look=0;Sfx.at('roar',L[0].p.x,L[0].p.y+3,L[0].p.z,.7,200,.85);M.big=w.seen;while(true){const a=L.filter(f=>!f.dead&&foes.includes(f));if(!a.length)break;goal(w.patrol);
  /* others who see the fight come too */if((look-=Mi.tick)<0){look=.7;if(a.length<(r.most||5)&&L.length<(r.total||8)){const p=seers(r.ice?26:19)[0];if(p)L.push(enlist(p,'run'))}for(const p of r.folk)if(!p.foe&&!p.out&&p.x!=null&&!p.sit&&!p.smith&&near(p.x+r.OX,p.z)<30&&Math.abs(p.y-pl.y)<8)p.wary=1.6}
  if(!a.some(f=>near(f.p.x,f.p.z)<58)||height()>45)gone+=Mi.tick;else gone=0;if(gone>5){S.rest=5;M.goal='';M.big=w.away;yield* wait(1.6);return}
  if(r.chief?.near()){yield* lord(ev,0);S.rest=60;return}if(r.stance(H.hero)==='war'){S.rest=0;return}yield}
 S.rest=R(9,14);M.goal='';M.big=w.beat;yield* wait(2)}
function* audience(ev){yield* lord(ev,0);S.rest=70;M.goal='';M.big=r.words.won;yield* wait(3)}
/** who has the hero before his eyes */
function seers(d){if(pl.ghost||H.st.cloak||K.pl.hidden)return[];return ready(d).filter(p=>{const dx=pl.x-p.x-r.OX,dz=pl.z-p.z,l=Math.hypot(dx,dz)||1,a=Math.atan2(dx,-dz)-p.yaw,w=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));if(l>7&&w>1.25||p.smith&&l>9)return false;const dy=pl.y+1-p.y-3;return !K.ray(p.x+r.OX,p.y+3,p.z,[dx/l,dy/l,dz/l],Math.max(.5,l-1.5))})}
let look=0,seen=0;
/** once a frame. id: the realm he stands in, or null */
export function step(dt,id){tick=dt;if(id!==S.id){if(mine&&M.ev===mine)Mi.stop();mine=null;S.id=id;S.t=0;S.rest=0;S.wars=0;seen=0;if(r)for(const p of r.folk){p.out=0;p.foe=null;p.wary=0}}
 r=REALMS[id]||null;if(!r)return;S.t+=dt;S.rest-=dt;
 /* back at his post when nobody is there to see him come */for(const p of r.folk)if(p.out&&!p.foe){p.outT+=dt;const d=p.x==null?99:Math.hypot(pl.x-(p.hx??p.x)-r.OX,pl.z-(p.hz??p.z));if(p.outT>14&&d>70||p.outT>150&&d>34){p.out=0;p.pc=undefined;p.fall=0;p.a=0;if(p.hx!=null){p.x=p.hx;p.z=p.hz;p.yaw=p.y0;p.hx=p.hz=null}p.y=null}}
 const s=stance(id);if(mine&&M.ev===mine){if(quiet(id)||!s)Mi.stop();return}if(!s||M.ev||pl.up)return;
 if(S.t<3.2||S.rest>0||S.block)return;
 if(s==='war'){if(height()<28){const ev=open(r.words.name,war);ev.h0=H.hero}return}
 if((look-=dt)>0)return;look=.25;if(r.chief?.near()){open(r.words.name,audience);return}const L=seers(24);seen=L.length?seen+.25:Math.max(0,seen-.12);if(seen<.75)return;seen=0;open(r.words.name,ev=>patrol(ev,L.slice(0,r.party||(L[0].big?2:3))))}
/** how the crowd draws somebody who fights: position, pose, speed */
export function pose(p,OX,dt){const f=p.foe;p.x=f.p.x-OX;p.z=f.p.z;p.y=f.p.y;p.yaw=f.yaw;return f}
self.WarDbg={S,REALMS,enlist:(...a)=>enlist(...a),place,live,step,start:n=>{const ev=open('x',n==='lord'?audience:war);ev.h0=H.hero}};
