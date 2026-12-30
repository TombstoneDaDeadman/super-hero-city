// The Ut-Gar as enemies: how they walk, fight, fall, and melt together into one that is as big as a building.
// Any mission or event can use them: gar() adds one, meld() makes the big one.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as Sfx from './sound.js';
import * as Ut from './utgar.js';
import {pose,stride,jolt} from './garmoves.js';
import {foe,drop,shootAt,hurt,M,glow,hook} from './missions.js';
const {pl}=K,{foes}=H,R=(a,b)=>a+Math.random()*(b-a),HEAD=1.86;
/** heights in metres. The trees of the city are 7 to 9 metres tall, and no Ut-Gar is smaller than that */
export const TALL={small:[8.6,9.8],giant:22};
/** the attacks. w wind-up in seconds, r how far it reaches as a share of the height, dmg, load on the Atlas Field, rest after it */
export const MOVES={
 claw:{w:.72,r:.42,arc:1.15,dmg:11,load:26,rest:[1.1,2.1]},
 stomp:{w:.85,r:.36,dmg:14,load:34,rest:[1.4,2.4]},
 spit:{w:.6,dmg:8,load:18,rest:[2.8,4.4]},
 sweep:{w:.82,r:.52,arc:1.35,dmg:16,load:40,rest:[.8,1.5],big:1},
 slam:{w:1.0,r:.36,dmg:20,load:50,rest:[1.1,1.8],big:1},
 charge:{w:.95,dmg:20,load:55,rest:[1.4,1.8],big:1},
 swing:{w:.92,r:.86,arc:1.5,dmg:19,load:50,rest:[1,1.7],big:1}};
const FIRE=glow(9,2.4,.35),turn=(f,x,z,k)=>{const y=Math.atan2(x,-z);f.yaw+=Math.atan2(Math.sin(y-f.yaw),Math.cos(y-f.yaw))*Math.min(1,k)};
const /* the body at that height: a big one that leans over is metres away from its feet */lean=(f,y)=>Math.sin(clamp(f.ln,-.9,.9))*clamp(y-f.p.y,0,f.H*.9),near=(f,x,y,z)=>{const l=lean(f,y);return Math.hypot(x-f.p.x-Math.sin(f.yaw)*l,y-clamp(y,f.p.y+.3,f.p.y+f.H*.95),z-f.p.z+Math.cos(f.yaw)*l)-f.r};
/** o: H height, look, hp, moves, lane [z0,z1] to stay in, floor height under which it is gone, boss */
export function gar(x,y,z,o={}){const h=o.H||R(...TALL.small),f=foe('gar',x,y,z,{mesh:o.mesh||Ut.utgar(o.look||'mid',h/HEAD),hp:11,moves:['claw','stomp'],speed:R(6.4,7.6),...o,H:h,R:h*.17});f.r=h*(o.boss?.19:.165);f.eye=h*.62;f.dist=(X,Y,Z)=>near(f,X,Y,Z);f.h={x:f.r,y:h/2,z:f.r};
 Object.assign(f,{wind:0,stag:0,rest:o.rest??R(.4,1.6),hitT:0,ln:0,ph:R(0,6),dx:0,act:null,rise:o.rise||0,rise0:o.rise||0,seenHit:null,sd:Math.random(),spd:0});f.brain=(dt,dx,dy,dz,D)=>think(f,dt,dx,dy,dz,D);f.onhit=(d,k,q)=>struck(f,d,k,q);
 if(!f.tone)f.m.traverse(q=>{if(q.isMesh)q.castShadow=true});if(f.rise)f.m.position.y=y-h*1.02;return f}
function struck(f,d,k,q){const p=f.p,c=[p.x+(pl.x-p.x)*.12,clamp(pl.y+1.3,p.y+1,p.y+f.H*.9),p.z+(pl.z-p.z)*.12];F.puff(...c,{n:d>3?16:6,v:d>3?9:4,life:.45,size:.13+f.H*.008,c:f.tone?.spark||[6,1.4,.2],a:.9,add:f.tone?0:1,drag:2.5});
 f.jt=-(f.jt||1);if(k!=='beam'&&k!=='fall')jolt(f,d,f.jt);
 if(f.boss){f.boss(d,k,q);return}
 if(f.rise>0)return;const heavy=d>=1.5||k==='heavy'||k==='field';f.stag=Math.max(f.stag,k==='beam'?.1:heavy?.55:.28);f.side=-(f.side||1);if(heavy){f.act=null;f.wind=0;f.rest=Math.max(f.rest,.5)}
 let dir=q?.dir,s=q?.f||0,fin=q?.fin||f.hp<=0,up=q?.up||0;if(!dir&&(k==='blast'||k==='heavy'||k==='body')){const a=Math.atan2(p.x-pl.x,p.z-pl.z);dir=[Math.sin(a),0,Math.cos(a)];s=k==='heavy'?18:11;fin=k==='heavy'||fin}
 if(dir){const v=s*(fin?1.05:.22);f.v.x=dir[0]*v;f.v.z=dir[2]*v;if(fin||up>1){f.v.y=fin?5.5+s*.2:8.5;f.air=true;f.by=k;f.flew=0;M.launched=(M.launched||0)+1}}}
/** a swing or stomp lands: does it reach him, does the Field take it */
function land(f,n,mv,dx,dz,D){const p=f.p,d=Math.hypot(dx,dz)||1,up=pl.y-p.y,rr=f.H*(mv.r||.4)*(f.reach||1);let hit=false;
 if(n==='stomp'||n==='slam'){const q=f.spot;F.ring(q[0],q[1]+.15,q[2],rr*1.5,{c:f.tone?.ring||[3,.9,.25],life:.5});F.dust(q[0],q[1],q[2],n==='slam'?3:1.8);F.chips(q[0],q[1]+.2,q[2],n==='slam'?2.4:1.2,[.2,.2,.2],q[1]);B.blast(q[0],q[1]+.4,q[2],rr,n==='slam'?11:7,{up:.8});hit=Math.hypot(pl.x-q[0],pl.z-q[2])<rr&&up<2.2+(n==='slam'?1:0);Sfx.at('boom',...q,.5,120,n==='slam'?.62:.95)}
 else{const a=Math.atan2(dx,-dz)-f.yaw,e=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));hit=d-f.r<rr&&e<mv.arc&&up>-2&&up<f.H*.92;Sfx.at('air',p.x,p.y+f.H*.4,p.z,.5,90,.55);const s=Math.sin(f.yaw),c=-Math.cos(f.yaw),y=clamp(pl.y+1,p.y+1.2,p.y+f.H*.7);for(let i=-3;i<3;i++){const a0=f.yaw+i*mv.arc/3,a1=f.yaw+(i+1)*mv.arc/3,q=f.r+rr*.92;F.streak([p.x+Math.sin(a0)*q,y+i*.12*f.H*.1,p.z-Math.cos(a0)*q],[p.x+Math.sin(a1)*q,y+(i+1)*.12*f.H*.1,p.z-Math.cos(a1)*q],{w:f.H*.035,c:f.tone?[.7,.68,.62]:[2.6,.7,.15],life:.18,a:.6})}if(mv.big)B.blast(p.x+s*rr*.7,p.y+1,p.z+c*rr*.7,rr*.6,12,{up:.5})}
 H.st.shake=Math.max(H.st.shake,clamp((mv.big?.9:.45)-D/90,0,1));if(hit)strike(f,mv,dx,dz,n);else f.missed?.(n);return hit}
/** something of his lands on the hero */
export function strike(f,mv,dx,dz,n){const d=Math.hypot(dx,dz)||1,b=H.block(dx,dz,mv.load);const a=Math.atan2(-dx,dz)-pl.yaw,off=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>1.05;if(b&&b!=='broken'){if(b==='perfect'){H.st.slow=.12;H.st.shake=Math.max(H.st.shake,.5);if(f.countered)f.countered(n);else f.hit(2.5,'field',{dir:[-dx/d,0,-dz/d],f:12,up:1.3,fin:1})}else{pl.vx+=dx/d*(mv.big?13:6);pl.vz+=dz/d*(mv.big?13:6);f.held?.(n)}return b}
 if(off)M.unseen=(M.unseen||0)+1;hurt(mv.dmg*(f.dmgK||1)*(b?.5:1),f.p.x,f.p.z);pl.vx+=dx/d*mv.dmg*.9;pl.vz+=dz/d*mv.dmg*.9;if(mv.big)pl.vy=Math.max(pl.vy,6);f.landed?.(n);return null}
export function begin(f,n){const mv=MOVES[n];f.act=n;f.wind=mv.w*(f.quick||1);f.wind0=f.wind;f.spot=null;if(n==='stomp'||n==='slam')f.spot=[pl.x,f.p.y,pl.z];if(f.voice)f.voice(n);else Sfx.at('boom',f.p.x,f.p.y+f.H*.7,f.p.z,mv.big?.35:.16,100,mv.big?.42:.75,.2)}
/** nobody stands inside one: it pushes him out in front */
export function shove(f,dt){const p=f.p,l=lean(f,pl.y+1),X0=pl.x-p.x-Math.sin(f.yaw)*l,Z0=pl.z-p.z+Math.cos(f.yaw)*l,d=Math.hypot(X0,Z0)||.01,up=pl.y-p.y;if(f.dead||f.air||f.rise>0||up<-2||up>f.H*.86)return;const w=f.r+(f.boss?1.3:.45);if(d<w){const k=(w-d)*Math.min(1,dt*14),X=pl.x+X0/d*k,Z=pl.z+Z0/d*k;if(K.clear(X,pl.y+.05,Z,K.solidsAt(X,Z))){pl.x=X;pl.z=Z}}}
const heavies=()=>{let n=0;for(const q of foes)if(q.H&&!q.dead&&q.wind>0)n++;return n};
/** in a host, those who strike and those who throw are counted apart: is it this one's turn */
const turnOf=(f,n)=>{let k=0;const s=n==='spit';for(const q of foes)if(q.H&&!q.dead&&q.wind>0&&(q.act==='spit')===s)k++;return k<(s?f.shots:f.crew)};
/** a body of another kind brings its own: show (draws it), handAt (its fist), floorOf (height of the ground), walk (how it finds its way), crew (how many may strike at once), shots (how many may throw at once), keepoff (it waits that far away for its turn), hush (its steps are heard only so far away) */
function think(f,dt,dx,dy,dz,D){const p=f.p,J=f.m.userData.J,sc=f.H/1.8,d=Math.hypot(dx,dz)||1,up=pl.y-p.y;let sp=0,mode='walk',u=0;f.strafe=0;
 if(f.rise>0){/* it climbs out of the tear */f.rise=Math.max(0,f.rise-dt);const k=clamp(1-f.rise/f.rise0,0,1);mode='rise';u=k;if(Math.random()<dt*30)F.puff(p.x+R(-2,2),p.y+R(0,f.H*k),p.z+R(-2,2),{n:1,v:1.5,dir:[0,2,0],life:.9,size:.2,c:[6,1.1,.2],a:.9,add:1})}
 else if(f.dead){f.down=(f.down||0)+dt;mode='down';J.heat.value=Math.max(0,1.2-f.down*.7);if(f.down>1.9&&!f.air||p.y<(f.floor??-3)){if(f.gone_)f.gone_();else gone(f);return}}
 else if(f.stag>0||f.air){f.stag-=dt;mode='hurt'}
 else if(f.goal){/* called to the big one, or simply sent somewhere */const X=f.goal.x-p.x,Z=f.goal.z-p.z,l=Math.hypot(X,Z);turn(f,X,Z,dt*3);sp=l>f.goal.r?f.speed*1.15:0;if(!sp){f.arrived?.();if(f.gone)return}}
 else if(f.wind>0){mode=f.act;f.wind-=dt;u=1-Math.max(0,f.wind)/f.wind0;const mv=MOVES[f.act];if(f.act!=='stomp'&&f.act!=='slam')turn(f,dx,dz,dt*(f.wind>.25?4:.6));else{turn(f,f.spot[0]-p.x,f.spot[2]-p.z,dt*4);if((f.tick=(f.tick||0)-dt)<=0){f.tick=.22;F.ring(f.spot[0],f.spot[1]+.12,f.spot[2],f.H*mv.r,{c:f.tone?.ring||[3.4,.7,.15],life:.3,a:.8})}}
  J.heat.value=1+u*1.6;if(!f.tone){const v=hand(f,1);F.puff(v.x,v.y,v.z,{n:1,v:.4,life:.16,size:.12*sc*(.5+u),c:[8,1.8,.3],a:.7,add:1})}
  if(f.wind<=0){const n=f.act;f.since=0;f.did=n;f.rest=R(...mv.rest);J.heat.value=1;if(n==='spit')spit(f,mv);else if(n==='charge'){f.run=1.5;f.since=99}else land(f,n,mv,dx,dz,D);f.act=null}}
 else if(f.run>0){/* the big one comes through like a train */f.run-=dt;sp=19;f.spd=lerp(f.spd,19,1-Math.exp(-dt*7));mode='run';if((f.tick=(f.tick||0)-dt)<=0){f.tick=.09;F.dust(p.x,p.y,p.z,1.6)}for(const b of B.bodies)if(!b.held&&Math.hypot(b.p.x-p.x,b.p.z-p.z)<f.r+2.4&&Math.abs(b.p.y-p.y)<4){if(b.sleep)B.wake({body:b});b.by=f;b.v.set(Math.sin(f.yaw)*15,8,-Math.cos(f.yaw)*15+R(-6,6))}
  if(!f.rammed&&f.dist(pl.x,pl.y+1,pl.z)<1.5){f.rammed=true;const b=strike(f,MOVES.charge,Math.sin(f.yaw),-Math.cos(f.yaw),'charge');if(b)f.run=0}if(f.run<=0){if(!f.rammed)f.ran?.();f.rammed=false;f.rest=1.6;/* heels in */f.since=0;f.did='charge';f.v.x+=Math.sin(f.yaw)*13;f.v.z-=Math.cos(f.yaw)*13;f.spd=0;F.dust(p.x,p.y,p.z,3)}}
 else if(f.site&&Math.hypot(pl.x-f.site.x,pl.z-f.site.z)>f.site.r){/* he is not here yet: it breaks what it finds */if((f.wt=(f.wt||0)-dt)<=0||!f.wp){f.wt=R(3,7);const a=R(0,6.28),r=R(3,15);f.wp=[f.site.x+Math.cos(a)*r,f.site.z+Math.sin(a)*r]}const X=f.wp[0]-p.x,Z=f.wp[1]-p.z;turn(f,X,Z,dt*3);sp=Math.hypot(X,Z)>2?f.speed*.5:0}
 else{turn(f,dx,dz,dt*(f.boss?2.4:4));f.rest-=dt;const reach=f.H*.34*(f.reach||1)+f.r,spits=f.moves.includes('spit');if(f.keepoff&&d<f.keepoff+1.5){sp=d<f.keepoff?0:f.speed*.35;/* and moves round him to its own side of the ring */if(f.slot!=null){const a=f.slot-Math.atan2(-dx,dz),q=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(q)*d>1.4)f.strafe=-Math.sign(q)*Math.min(3.4,Math.abs(q)*d*.8)}}else if(f.ranged)sp=d<f.H*1.7?-3.5:d>f.H*3.2?f.speed:0;else if(d>reach)sp=d>reach+3||f.rest<=.3?f.speed:f.speed*.3;else if(d<f.r*1.2)sp=-3;
  /* no more than two wind up at the same time */if(f.rest<=0&&(f.shots||heavies()<(f.crew||2))){const n=f.choose?f.choose(d,up):up>f.H||d>f.H*2.6?spits||D<70?'spit':null:d<reach+1.6?f.ranged&&d>f.H?'spit':up<1.5&&Math.random()<.4?'stomp':'claw':f.ranged?'spit':null;if(n&&(!f.shots||turnOf(f,n)))begin(f,n);else if(f.shots)f.rest=R(.12,.4)}}
 /* it gathers speed and loses it again, and stands still while a blow swings out */if(mode==='walk'){const k=f.since<.9?clamp((f.since-.35)/.5,0,1):1;f.spd=lerp(f.spd,sp*k,1-Math.exp(-dt*5))}else if(mode!=='run')f.spd=lerp(f.spd,0,1-Math.exp(-dt*12));sp=Math.abs(f.spd)<.05?0:f.spd;
 shove(f,dt);
 // where it goes
 let vx=f.v.x,vz=f.v.z;if(sp){vx+=Math.sin(f.yaw)*sp;vz-=Math.cos(f.yaw)*sp}if(f.strafe){vx+=Math.cos(f.yaw)*f.strafe;vz+=Math.sin(f.yaw)*f.strafe}if(!f.air&&!f.boss&&!f.goal)for(const q of foes)if(q!==f&&q.H&&!q.dead){const X=p.x-q.p.x,Z=p.z-q.p.z,l=Math.hypot(X,Z),w=f.r+q.r+1.6;if(l<w&&l>.01){vx+=X/l*3.4*(1-l/w)*2;vz+=Z/l*3.4*(1-l/w)*2}}
 /* thrown at others, it takes them along */if(f.air){const s=Math.hypot(f.v.x,f.v.z);f.flew+=dt;if(s>5)for(const q of[...foes])if(q!==f&&!q.dead&&q.H&&q.hitBy!==f&&!q.rise&&Math.hypot(q.p.x-p.x,q.p.z-p.z)<f.r+q.r+1.1&&Math.abs(q.p.y-p.y)<q.H*.8){q.hitBy=f;q.hit(q.frail||5,'punch',{dir:[f.v.x/s,0,f.v.z/s],f:s*.8,up:1.1,fin:s>8});M.bowled=(M.bowled||0)+1;if(q.frail){F.sparks(p.x,p.y+f.H*.4,p.z,.6);F.dust(p.x,p.y+.4,p.z,.6)}else F.boom(p.x,p.y+f.H*.4,p.z,.5);Sfx.cue('hit1',.5,.7);H.st.shake=Math.max(H.st.shake,.45);f.v.x*=.7;f.v.z*=.7}}else f.hitBy=null;
 if(f.walk)f.walk(vx,vz,dt,sp);else{const L=K.solidsAt(p.x,p.z).filter(o=>!o.item&&!o.car&&!o.dyn),X=p.x+vx*dt,g=K.groundAt(X,p.z,p.y+.5,L);let Z=p.z+vz*dt;if(f.lane&&!f.air&&p.z>f.lane[0]-1&&p.z<f.lane[1]+1)Z=clamp(Z,f.lane[0],f.lane[1]);const ok=f.lane?!f.ends||f.air||X>f.ends[0]&&X<f.ends[1]:K.clear(X,Math.max(p.y,g)+.06,Z,L);if(ok){p.x=X;p.z=Z}else if(!f.lane)p.z=Z}
 f.v.y-=22*dt;p.y+=f.v.y*dt;const gg=f.floorOf?f.floorOf(p.x,p.z,p.y+.8):K.groundAt(p.x,p.z,p.y+.8,K.solidsAt(p.x,p.z).filter(o=>!o.item&&!o.car&&!o.dyn));if(gg>-20&&p.y<=gg){if(f.air&&f.v.y<-3){F.dust(p.x,gg,p.z,2.2);F.ring(p.x,gg+.2,p.z,f.H*.6,{c:[1.6,.7,.4],life:.4});Sfx.at('boom',p.x,gg,p.z,.4,110,.9,.2);H.st.shake=Math.max(H.st.shake,clamp(.6-D/80,0,.6))}p.y=gg;f.v.y=0;f.air=false}const fr=Math.exp(-dt*(f.air?.35:5));f.v.x*=fr;f.v.z*=fr;if(p.y<(f.floor??-3)&&!f.dead){M.over=(M.over||0)+1;f.hit(999,'fall')}
 /* steps that can be felt */const ph0=f.ph;f.ph+=dt*sp/stride(sp,f.m.scale.x,mode==='run')[1];if(sp&&D<(f.hush||1e3)&&Math.floor(ph0/Math.PI)!==Math.floor(f.ph/Math.PI)){const s=(Math.floor(f.ph/Math.PI)&1?1:-1)*f.H*.07,X=p.x+Math.cos(f.yaw)*s,Z=p.z+Math.sin(f.yaw)*s;F.dust(X,p.y,Z,.22*sc);Sfx.at('boom',X,p.y,Z,clamp(.04*sc,.05,.4),90,f.boss?.5:1.15,.12);const k=clamp(1-D/(f.H*4),0,1)*.045*sc;H.st.shake=Math.max(H.st.shake,Math.min(k,.6))}
 (f.show||pose)(f,dt,mode,u,sp)}
export {pose};
const tmp=new T.Vector3();export function hand(f,s=1){if(f.handAt)return f.handAt(tmp,s);const J=f.m.userData.J;(s>0?J.ar:J.al).fore.updateWorldMatrix(true,false);return tmp.set(0,-.30,0).applyMatrix4((s>0?J.ar:J.al).fore.matrixWorld)}
/** fire out of the fist */
function spit(f,mv){const h=hand(f,1).clone(),n=f.volley||1;if(f.throwIt){f.throwIt(h,mv);return}for(let i=0;i<n;i++){const q=shootAt({p:h},{speed:f.boss?34:27,dmg:mv.dmg*(f.shots?f.dmgK:1),mat:f.shot||FIRE});if(q){q.m.scale.setScalar(f.boss?4.5:2.2);if(i)q.v.applyAxisAngle(new T.Vector3(0,1,0),(i%2?1:-1)*.12*Math.ceil(i/2))}}F.puff(h.x,h.y,h.z,{n:12,v:5,life:.3,size:.5,c:[7,1.8,.3],a:.9,add:1})}
/** what is left when one has fallen: embers. Nothing else, so that the big one has something to be made of */
export const ash=[];
function gone(f){const p=f.p;F.puff(p.x,p.y+.8,p.z,{n:34,v:3,r:f.H*.24,flat:1,dir:[0,2.4,0],life:2,size:1.5,grow:1.2,c:[.03,.025,.03],a:.6,drag:1});F.puff(p.x,p.y+.8,p.z,{n:44,v:3,r:f.H*.24,flat:1,dir:[0,4,0],life:1.7,size:.16,c:[7,1.4,.25],a:1,add:1});if(p.y>(f.floor??-3))ash.push([p.x,p.y,p.z]);f.gone=true;drop(f)}
export function smoulder(dt){for(const a of ash)if(Math.random()<dt*7)F.puff(a[0]+R(-1.6,1.6),a[1]+.15,a[2]+R(-1.6,1.6),{n:1,v:.2,dir:[0,.9,0],life:1.3,size:.13,c:[6,1.1,.2],a:.9,add:1})}
/** the ash of the fallen runs together and stands up as one. A generator: every yield is one frame. at [x,y,z]; from: list of places */
export function* meld(at,from,tick,o={}){const [x,y,z]=at,Hh=o.H||TALL.giant,sec=o.sec||3.2;let t=0,f=null;Sfx.cue('boom',.4,.35);while(t<sec){const dt=tick();t+=dt;const u=t/sec;for(const a of from){const k=clamp(u*1.5-R(0,.5),0,1),q=k*k*(3-2*k),X=lerp(a[0],x,q),Z=lerp(a[2],z,q),Y=y+.3+Math.sin(q*Math.PI)*2.4;F.puff(X,Y,Z,{n:2,v:1.2,r:.8,life:.5,size:.34,c:[7,1.5,.25],a:.9,add:1});if(Math.random()<.35)F.puff(X,Y,Z,{n:1,v:.8,r:1,life:1.2,size:1.6,grow:1,c:[.03,.02,.025],a:.5})}
   F.puff(x+R(-3,3)*(1-u*.4),y+R(0,Hh*u),z+R(-3,3)*(1-u*.4),{n:4,v:3,dir:[0,3,0],life:.6,size:.6+u*.6,c:[7,1.6,.3],a:.8,add:1});F.puff(x+R(-3,3),y+R(0,Hh*u*.8),z+R(-3,3),{n:2,v:2,life:1,size:2.6,grow:1.2,c:[.03,.02,.025],a:.6});if(u>.28&&!f){f=gar(x,y,z,{look:'big',...o,H:Hh,hold:1});f.m.position.copy(f.p);f.brain0=f.brain;f.brain=()=>{};f.quiet=true}
   if(f){const g=clamp((u-.28)/.72,0,1),e=g*g*(3-2*g);f.yaw=Math.atan2(pl.x-x,-(pl.z-z));f.m.scale.setScalar(Hh/HEAD*lerp(.12,1,e));f.p.set(x,y,z);f.m.userData.J.heat.value=3-2*e;pose(f,dt,e<.62?'kneel':'roar',e<.62?0:(e-.62)/.38,0)}H.st.shake=Math.max(H.st.shake,.25+u*.35);hook().rumble(.3+u*.5,.4,90);yield}
 f.brain=f.brain0;f.quiet=false;F.ring(x,y+.4,z,30,{c:[4,1.1,.3],life:.9});F.boom(x,y+Hh*.5,z,1.6);B.blast(x,y+.5,z,12,14,{up:.9});Sfx.cue('boom',.8,.4);H.st.shake=1;hook().rumble(1,1,800);f.rest=1.2;return f}
/** a small one goes into a big one */
export function absorb(small,big){const p=small.p,q=big.p;for(let i=0;i<40;i++){const u=i/40;F.puff(lerp(p.x,q.x,u),lerp(p.y+4,q.y+big.H*.45,u),lerp(p.z,q.z,u),{n:1,v:2,life:.7,size:.6,c:[7,1.6,.3],a:.9,add:1})}F.ring(q.x,q.y+.5,q.z,16,{c:[4,1.1,.3],life:.6});Sfx.at('boom',q.x,q.y,q.z,.6,140,.5);small.dead=true;small.gone=true;drop(small);big.H*=1.05;big.r=big.H*.19;big.eye=big.H*.62;big.m.scale.setScalar(big.H/HEAD)}
