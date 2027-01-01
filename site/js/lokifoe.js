// Loki as the one you fight. He never stays what he was: himself with daggers and three balls of green fire, a wolf, a troll, a winged hunter for those who fly, a dragon at the end,
// and in between several of him at once, of whom only one casts a shadow. His own figure (figure.js borrow) and the same creatures he turns into when he is played (puppet() in wilds.js).
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as P from './plan.js';
import * as Sfx from './sound.js';
import * as Wd from './wilds.js';
import * as Lk from './loki.js';
import {borrow,giveBack} from './figure.js';
import {pose,stride,jolt,learn,stance} from './garmoves.js';
import {strike} from './gar.js';
import {Twin} from './sigillook.js';
import {foe,M,hook,group,PLAY,LIST,wait,say,shootAt,bolts,drop} from './missions.js';
const {pl}=K,PI=Math.PI,R=(a,b)=>a+Math.random()*(b-a),V3=T.Vector3,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),TALL=1.1,G=[.5,4.6,1.3];
LIST.loki={title:'The Trickster',brief:'Loki is standing in the middle of Beacon Avenue, smiling, and he will not say why he came. He wants to see what you can do.',tip:'He changes his shape as the fight goes on, and each shape fights in its own way. When there are several of him, only one throws fire and casts a shadow.'};
/** how much of him is left when he changes again, and into what. echo: how many of him stand there besides himself */
const STAGES=[{to:.84,k:'self'},{to:.67,k:'wolf'},{to:.51,k:'self',echo:2},{to:.35,k:'troll'},{to:.21,k:'self',echo:3},{to:0,k:'worm'}];
/** how much he takes from each hero and gives back, so that it is a fight for a god and for a man */
const POWER={odin:[2.1,1.5],thor:[1.6,1.35],hela:[1.6,1.6],freya:[1.25,1.2],power:[1.15,1],magic:[.9,.95],stretch:[1,.95],speed:[.8,.75],vigil:[.62,.65]};
const SAY={come:'There you are. I was beginning to think this city had no heroes at all.',wolf:'You hit like you mean it. Let us see how you like teeth.',echo:'Which of me would you like to strike first?',troll:'Clever. I am tired of clever.',echo2:'Again! I do love this one.',worm:'Enough games. Every story needs a dragon.',air:'Up there? As you wish.',end:'Well fought. Did you really think that was all of me?'};
const talk=k=>{M.talk={who:'Loki',text:SAY[k],t:Math.max(2.6,SAY[k].length*.062)}};
// ---- how he stands and strikes ----
const BASE={alx:.02,alz:.20,alf:.62,arx:.10,arz:.16,arf:.72,bx:.03,by:-.18,bz:0,ln:.01,dr:.03,hx:0,hy:0,Lz:.13,Ly:0,Rz:-.13,Ry:0};
learn({
 lk_cast:{pre:[[-1,{}],[-.45,{arx:.55,arz:.45,arf:2.0,alx:.6,alz:.35,alf:1.5,by:-.45,bx:-.05,dr:.06,Lz:.18,Rz:-.2}],[0,{arx:1.55,arz:.02,arf:.08,alx:.5,alz:.4,alf:1.3,by:.42,bx:.10,ln:.03,dr:.07,Lz:.28,Rz:-.22}]],post:[[.13,{alx:1.55,alz:.02,alf:.08,arx:.5,arz:.4,arf:1.3,by:-.42,bx:.10,ln:.03,dr:.07,Lz:.28,Rz:-.22}],[.27,{arx:1.55,arz:.02,arf:.08,alx:1.35,alz:.1,alf:.3,by:.2,bx:.12,ln:.04,dr:.07,Lz:.28,Rz:-.22}],[.75,{}]]},
 lk_cutR:{pre:[[-1,{}],[-.4,{arx:1.0,arz:1.15,arf:1.3,alx:.8,alz:.1,alf:1.6,by:-.75,bx:.05,dr:.11,Lz:.22,Rz:-.28}],[0,{arx:1.45,arz:.0,arf:.2,alx:-.2,alz:.4,alf:1.2,by:.55,bx:.20,ln:.10,dr:.13,Lz:.42,Rz:-.32}]],post:[[.1,{arx:1.25,arz:-.55,arf:.35,alx:-.3,alz:.45,alf:1.2,by:.85,bx:.24,ln:.10,dr:.14,Lz:.42,Rz:-.32}],[.5,{}]]},
 lk_cutL:{pre:[[-1,{}],[-.4,{alx:1.0,alz:1.15,alf:1.3,arx:.8,arz:.1,arf:1.6,by:.75,bx:.05,dr:.11,Lz:.24,Rz:-.26}],[0,{alx:1.45,alz:.0,alf:.2,arx:-.2,arz:.4,arf:1.2,by:-.55,bx:.20,ln:.10,dr:.13,Lz:.40,Rz:-.32}]],post:[[.1,{alx:1.25,alz:-.55,alf:.35,arx:-.3,arz:.45,arf:1.2,by:-.85,bx:.24,ln:.10,dr:.14,Lz:.40,Rz:-.32}],[.55,{}]]},
 lk_cross:{pre:[[-1,{}],[-.4,{alx:2.2,alz:.6,alf:1.1,arx:2.2,arz:.6,arf:1.1,bx:-.22,ln:-.04,dr:.08,Lz:.20,Rz:-.26}],[0,{alx:1.1,alz:-.45,alf:.35,arx:1.1,arz:-.45,arf:.35,bx:.38,ln:.12,dr:.18,Lz:.46,Rz:-.36}]],post:[[.14,{alx:.6,alz:-.3,alf:.4,arx:.6,arz:-.3,arf:.4,bx:.5,ln:.11,dr:.2,Lz:.46,Rz:-.36}],[.8,{}]]},
 lk_snap:{pre:[[-1,{}],[-.3,{arx:1.35,arz:.35,arf:1.6,alx:.1,alz:.5,alf:.8,by:-.2,hx:.1}],[0,{arx:1.7,arz:.55,arf:.9,alx:0,alz:.6,alf:.6,by:.1,bx:-.08,hx:.15}]],post:[[.4,{}]]}},BASE);
const PS=o=>stance({...BASE,...o}),IDLE=[
 [2.2,(q,s,u)=>{/* turns a hand and looks at it */q[3]+=s*1.0;q[5]+=s*.6;q[11]-=s*.3;q[12]-=s*.25;q[4]+=s*.12*Math.sin(u*9)}],
 [1.7,(q,s,u)=>{/* laughs */q[6]-=s*.14;q[11]+=s*.35;q[6]+=s*.05*Math.sin(u*26);q[1]+=s*.25;q[4]+=s*.25}],
 [2.0,(q,s,u)=>{/* a small bow, one arm wide */q[6]+=s*.45;q[4]+=s*.8;q[3]+=s*.4;q[0]+=s*.9;q[2]+=s*.9;q[11]-=s*.2}]];
const OPEN=PS({alx:.35,alz:1.05,alf:.35,arx:.35,arz:1.05,arf:.35,bx:-.12,hx:.15}),FALL=PS({alx:.8,alz:.9,alf:.6,arx:.8,arz:.9,arf:.6,bx:-.3,ln:-.15,hx:.2,dr:.12});
// ---- his bodies ----
let got=null,kept=null;const pups={},twins=[];
export const load=()=>got||=Promise.all([borrow('loki'),Wd.load('wolf','hunter','troll','worm'),Lk.prepare()]).then(async([b])=>{for(const k in Lk.FORMS){pups[k]||=Wd.puppet(Lk.FORMS[k].kind,{...Lk.FORMS[k],size:Lk.FORMS[k].size*(k==='wolf'?1.15:k==='troll'?1.12:1.1)});const g=new T.Group();g.visible=false;g.add(pups[k].m);await hook().warm?.(g);if(pups[k].m.parent===g)g.remove(pups[k].m)}for(let i=0;i<3;i++)twins[i]||=new Twin('live');kept=b}).catch(e=>{got=null;console.warn('loki',e.message)});
const q1=new V3(),hand=(f,s,o=q1)=>{const a=(s>0?f.J.ar:f.J.al).fore;a.updateWorldMatrix(true,false);return o.set(0,-.32,0).applyMatrix4(a.matrixWorld)};
/** green fire closes round something */
function flare(x,y,z,k=1){F.puff(x,y,z,{n:24*k|0,v:3.6*k,dir:[0,3*k,0],r:.45*k,life:.7,size:.75*k,grow:1.1*k,c:[.12,1.15,.34],a:.55,add:.8,drag:2});F.puff(x,y,z,{n:22*k|0,v:5*k,dir:[0,2.5,0],r:.4*k,life:.8,size:.09,c:[2.2,6.4,2.4],a:1,add:1,drag:1.6,shape:2})}
function make(x,y,z){const b=kept,m=new T.Group();m.add(b.root);b.root.scale.setScalar(1);b.root.position.set(0,0,0);b.root.rotation.set(0,0,0);b.root.visible=true;m.scale.setScalar(TALL);m.userData.keep=true;const J=m.userData.J=b.J;J.base=PS({});J.idle=IDLE;J.quick=1.35;J.leg=[.9602,.427,.372,.1665];
 const k=POWER[H.hero]||[1,1],f=foe('loki',x,y,z,{mesh:m,hp:135*k[0],R:.55,big:true,H:2.0,site:null});
 Object.assign(f,{J,give:k[1],eye:1.2,stage:0,form:null,gap:1.6,wind:0,act:null,late:0,queue:[],ph:0,spd:0,vel:new V3(),ang:R(0,6),hid:0,since:99,aloftT:0,echo:[],balls:[],snapT:6,smile:3,side:1,air:0,yaw:Math.atan2(pl.x-x,-(pl.z-z))});f.goal_=8;
 if(b.coat){b.coat.who={get vx(){return f.vel.x},get vy(){return 0},get vz(){return f.vel.z}};b.coat.o3=m.position;b.coat.reset=true;group.add(b.coat.mesh);f.coat=b.coat}
 m.traverse(q=>{if(q.isMesh)q.castShadow=true});m.dispose=()=>away(f);f.own=f.dist=(X,Y,Z)=>f.hid>0||f.over?99:Math.hypot(X-f.p.x,Y-clamp(Y,f.p.y+.3,f.p.y+1.8),Z-f.p.z)-.5;
 f.brain=(dt,dx,dy,dz)=>brain(f,dt,dx,dy,dz);f.armour=(d,kind,o)=>struck(f,d,kind,o);return f}
function away(f){if(!f||f.gone_)return;f.gone_=true;for(const k in pups){pups[k].m.visible=false;pups[k].m.removeFromParent()}for(const t of twins){t.hide();t.g.removeFromParent()}const b=kept;if(b.coat?.mesh.parent===group)b.coat.mesh.removeFromParent();if(b.root.parent===f.m)f.m.remove(b.root);f.m.removeFromParent();if(b.J.face)b.J.face.grin.value=b.J.face.eye.value=0;for(const g of b.J.dag||[])g.visible=false;giveBack(b)}
// ---- changing ----
function shape(f,k){const was=f.form;if(was===k)return;unecho(f);const y=f.p.y;if(was)pups[was].m.visible=false;f.form=k;f.act=null;f.wind=0;f.queue.length=0;f.late=0;f.did=null;f.gap=k?1.0:1.2;const q=k&&Lk.FORMS[k],s=k?q.H:1.9;flare(f.p.x,y+s*.5,f.p.z,k==='wolf'?1.4:k?2:1.3);F.ring(f.p.x,y+.15,f.p.z,k?7:4,{c:[.14,1.8,.5],life:.45});Sfx.at('magic',f.p.x,y+1,f.p.z,.6,90,.8);if(k)Sfx.at(q.voice[0],f.p.x,y+2,f.p.z,.7,160,q.voice[1]);H.st.shake=Math.max(H.st.shake,k?.4:.2);
 f.m.visible=!k;if(f.coat)f.coat.mesh.visible=!k;f.aloft=k==='hunter';if(k){const p=pups[k];p.fresh();group.add(p.m);p.m.visible=true;const w=k==='worm',h=q.H;f.H=h;f.R=k==='wolf'?1:1.3;f.dist=(X,Y,Z)=>{if(f.over)return 99;if(w){let b=1e9;for(const o of p.f.pts){const d=Math.hypot(X-o.x,Y-o.y,Z-o.z);if(d<b)b=d}return Math.min(b,Math.hypot(X-p.f.head.x,Y-p.f.head.y,Z-p.f.head.z))-1.0}const len=k==='troll'?0:1.1,X0=f.p.x+Math.sin(f.yaw)*clamp((X-f.p.x)*Math.sin(f.yaw)-(Z-f.p.z)*Math.cos(f.yaw),-len,len),t=clamp((X-f.p.x)*Math.sin(f.yaw)-(Z-f.p.z)*Math.cos(f.yaw),-len,len),Z0=f.p.z-Math.cos(f.yaw)*t;return Math.hypot(X-X0,Y-clamp(Y,f.p.y+.4,f.p.y+h*.85),Z-Z0)-(k==='troll'?1.1:.65)}}else{f.H=2;f.R=.55;f.dist=f.own;f.coat&&(f.coat.reset=true);f.p.y=ground(f)}}
const ground=f=>{const g=K.groundAt(f.p.x,f.p.z,f.p.y+1.2,K.solidsAt(f.p.x,f.p.z));return g>-20?g:f.p.y};
/** gone, and somewhere else */
function snap(f,x,z){flare(f.p.x,f.p.y+1,f.p.z,1);Sfx.at('air',f.p.x,f.p.y,f.p.z,.5,70,1.4);f.hid=.42;f.to=[x,z];f.m.visible=false;if(f.coat)f.coat.mesh.visible=false}
function arrive(f){const [x,z]=f.to,L=K.solidsAt(x,z);if(K.clear(x,pl.y+.1,z,L,.4)&&Math.abs(K.groundAt(x,z,pl.y+1.2,L)-f.p.y)<3){f.p.x=x;f.p.z=z}f.p.y=ground(f);f.v.set(0,0,0);f.vel.set(0,0,0);f.yaw=Math.atan2(pl.x-f.p.x,-(pl.z-f.p.z));f.m.visible=!f.form;if(f.coat){f.coat.mesh.visible=!f.form;f.coat.reset=true}flare(f.p.x,f.p.y+1,f.p.z,1);Sfx.at('magic',f.p.x,f.p.y+1,f.p.z,.4,70,1.2);f.smile=2}
// ---- several of him ----
function echoes(f,n){unecho(f);for(let i=0;i<n;i++){const a=(i+1)*2*PI/(n+1),e=foe('echo',f.p.x,f.p.y,f.p.z,{mesh:new T.Group(),hp:1,R:.5,eye:1.2});e.a=a;e.tw=twins[i];group.add(e.tw.g);e.dist=(X,Y,Z)=>e.dead||f.hid>0?99:Math.hypot(X-e.p.x,Y-clamp(Y,e.p.y+.3,e.p.y+1.8),Z-e.p.z)-.5;e.brain=()=>{};e.armour=()=>1;e.ondeath=()=>{e.tw.hide();flare(e.p.x,e.p.y+1,e.p.z,1);Sfx.at('magic',e.p.x,e.p.y+1,e.p.z,.4,70,1.5);f.smile=2.5;f.redo=9;e.out=true};f.echo.push(e)}f.redo=0}
function unecho(f){for(const e of f.echo){if(!e.dead)flare(e.p.x,e.p.y+1,e.p.z,.8);e.tw.hide();drop(e)}f.echo.length=0}
const mA=new T.Matrix4(),mB=new T.Matrix4();
function mirror(f,dt){if(!f.echo.length)return;const show=f.hid<=0&&!f.form;const src=[f.m];if(f.coat)src.push(f.coat.mesh);f.m.updateMatrixWorld(true);for(const e of f.echo){if(e.dead){e.tw.hide();continue}/* the same man, turned about the one he is after */const c=Math.cos(e.a),s=Math.sin(e.a),X=f.p.x-f.eyeX,Z=f.p.z-f.eyeZ;e.p.set(f.eyeX+X*c-Z*s,f.p.y,f.eyeZ+X*s+Z*c);e.yaw=f.yaw+e.a;if(!show){e.tw.hide();continue}mA.makeRotationY(-e.a).setPosition(f.eyeX,0,f.eyeZ);mB.makeTranslation(-f.eyeX,0,-f.eyeZ);e.tw.take(src);e.tw.put(mA.multiply(mB))}
 if(f.redo>0&&(f.redo-=dt)<=0&&f.echo.every(e=>e.dead)){const n=f.echo.length;echoes(f,n)}}
// ---- what he feels ----
function struck(f,d,k,q){if(f.over||f.hid>0||k==='fall')return 0;if(k==='body'||k==='heavy')d=Math.min(d*1.5,14);if(k==='beam')d*=.55;const st=STAGES[f.stage],floor=f.max*st.to,left=Math.max(0,f.hp-floor);if(!f.form){f.jt=-(f.jt||1);jolt(f,d*.6,f.jt);if(f.echo.some(e=>!e.dead)){/* found him */for(const e of f.echo)if(!e.dead){flare(e.p.x,e.p.y+1,e.p.z,.8);e.dead=true;e.tw.hide()}f.redo=11;H.st.slow=Math.min(H.st.slow,.35);M.big='That was the real one'}
  if(q?.fin&&q.dir&&f.wind<=0){f.v.x+=q.dir[0]*9;f.v.z+=q.dir[2]*9;f.stag=.4}}
 if(!f.form&&f.pest!=null&&++f.pest>=4&&f.gap>.2){f.pest=0;f.snapT=0}
 if(d>=left){/* he has had enough of this shape */if(left>0)f.next=true;return Math.max(0,st.to>0?left-.001:left-.5)}return d}
function onward(f){f.next=false;f.stage++;const s=STAGES[f.stage];if(!s){f.over=true;return}const n=f.stage;if(s.k==='self'){shape(f,null);talk(n===2?'echo':'echo2');f.want=s.echo;snap(f,pl.x+R(-6,6),pl.z+(f.p.z>pl.z?-8:8))}else{talk(s.k);shape(f,s.k)}M.hp=Math.min(100,M.hp+35)}
// ---- his fire ----
function ball(f,s,i){const h=hand(f,s,new V3()),q=shootAt({p:{x:h.x,y:h.y+.1,z:h.z},...{}},{speed:25,dmg:6.5*f.give,mat:Lk.flame().m});q.m.geometry=Lk.flame().g;q.m.scale.setScalar(.34);const w=[-1,1,0][i%3]*.20,x=q.v.x,z=q.v.z,c=Math.cos(w),n=Math.sin(w);q.v.x=x*c-z*n;q.v.z=x*n+z*c;q.v.y+=2;q.green=1;f.balls.push(q);F.puff(h.x,h.y,h.z,{n:8,v:2,life:.28,size:.32,c:G,a:.7,add:1});Sfx.at('magic',h.x,h.y,h.z,.35,90,1+.15*i);f.J.face&&(f.J.face.eye.value=1)}
function stepBalls(f,dt){for(let i=f.balls.length-1;i>=0;i--){const q=f.balls[i],p=q.m.position;if(!bolts.includes(q)){f.balls.splice(i,1);F.puff(p.x,p.y,p.z,{n:12,v:4.4,life:.35,size:.55,grow:1,c:[.16,1.9,.48],a:.6,add:.9,drag:3});F.puff(p.x,p.y,p.z,{n:12,v:6,life:.6,size:.08,c:[2.2,6.4,2.4],a:1,add:1,g:9,drag:1,shape:2});continue}
  if(q.mine)q.m.material=Lk.flame().m;else if(q.t<.95){const X=pl.x-p.x,Y=pl.y+1-p.y,Z=pl.z-p.z,l=Math.hypot(X,Y,Z)||1,s=q.v.length(),k=1-Math.exp(-dt*2.6);if(l>4)q.v.lerp(q1.set(X/l*s,Y/l*s,Z/l*s),k).setLength(s)}
  F.puff(p.x,p.y,p.z,{n:1,v:.4,r:.06,dir:[0,.9,0],life:.34,size:.34,grow:-.6,c:[.10,1.2,.30],a:.4,add:1})}}
// ---- what he wants ----
const MOVES={cast:{w:.6,late:1.0},cutR:{w:.44,r:2.2,dmg:8,late:.16,go:12},cutL:{w:.34,r:2.2,dmg:8,late:.2,go:9},cross:{w:.5,r:2.6,dmg:13,late:.9,go:14}};
const hits=(f,mv,r,h=2.4)=>{const X=pl.x-f.p.x,Z=pl.z-f.p.z,d=Math.hypot(X,Z);if(d<r&&Math.abs(pl.y-f.p.y)<h&&Math.abs(wrap(Math.atan2(X,-Z)-f.yaw))<(mv.round?4:1.3))return strike(f,{dmg:mv.dmg*f.give,load:mv.load??mv.dmg},X,Z,mv.n||'cut')};
function walk(f,dt){const p=f.p;p.x+=0;const vx=f.vel.x+f.v.x,vz=f.vel.z+f.v.z,k=Math.exp(-dt*5);f.v.x*=k;f.v.z*=k;const step=(a,b)=>{const X=p.x+a*dt,Z=p.z+b*dt,L=K.solidsAt(X,Z),g=K.groundAt(X,Z,p.y+(f.form?1.4:.6),L);if(g>-20&&Math.abs(g-p.y)<(f.form?2:1.1)&&K.clear(X,Math.max(p.y,g)+.08,Z,L)){p.x=X;p.z=Z;p.y=lerp(p.y,g,1-Math.exp(-dt*14));return true}return false};if(!step(vx,vz)&&!step(vx,0)&&!step(0,vz)){f.stuck=(f.stuck||0)+dt;f.ang+=dt*3;f.side=Math.sin(f.ang)>0?1:-1}else f.stuck=0}
/** whether something solid stands between that place, or where he is now, and the hero */
function blind(f,x=f.p.x,z=f.p.z){const X=pl.x-x,Y=pl.y+1-f.p.y-1.35,Z=pl.z-z,l=Math.hypot(X,Y,Z)||1,w=K.ray(x,f.p.y+1.35,z,[X/l,Y/l,Z/l],l);return!!w&&w.t<l-.9}
function self_(f,dt,dx,dz,d,up){let mode='walk',u=0,turn=8;f.gap-=dt;f.snapT-=dt;f.pest??=0;const st=STAGES[f.stage];
 if(f.want&&f.hid<=0){echoes(f,f.want);f.want=0}
 if(f.stag>0){f.stag-=dt;f.vel.multiplyScalar(Math.exp(-dt*6));mode='hurt'}
 else if(f.wind>0){const n=f.act,mv=MOVES[n];f.wind-=dt;u=1-Math.max(0,f.wind)/mv.w;mode='lk_'+n;if(mv.go&&u>.35){const s=Math.min(mv.go,Math.max(0,d-1.3)/Math.max(f.wind,.05));f.vel.set(dx/d*s,0,dz/d*s)}else f.vel.multiplyScalar(Math.exp(-dt*7));
  const c=n==='cast'?[1,-1]:n==='cross'?[1,-1]:n==='cutR'?[1]:[-1];for(const s of c){const h=hand(f,s);F.puff(h.x,h.y,h.z,{once:1,n:1,v:0,r:0,size:.14+.34*u,c:G,a:.3+.5*u,add:1})}
  if(f.wind<=0){f.did='lk_'+n;f.since=0;f.act=null;f.late=mv.late;if(n==='cast')f.pop=0;else{const h=hand(f,n==='cutL'?-1:1);Sfx.at('air',h.x,h.y,h.z,.4,60,1.2);const a=f.yaw;for(let i=0,o=null;i<6;i++){const b=a+(n==='cutL'?1:-1)*(-.9+i*.36),e=[f.p.x+Math.sin(b)*1.8,f.p.y+1.25+(n==='cross'?.5-i*.2:0),f.p.z-Math.cos(b)*1.8];if(o)F.streak(o,e,{w:.07,c:G,a:.8,life:.2});o=e}hits(f,{...mv,n},mv.r)}}}
 else if(f.pop!=null){/* pop, pop, pop */mode='walk';f.popT=(f.popT||0)-dt;f.vel.multiplyScalar(Math.exp(-dt*6));if(f.popT<=0){ball(f,f.pop%2?-1:1,f.pop);f.popT=.15;if(++f.pop>=3){f.pop=null;f.gap=R(.7,1.5)}}}
 else if(f.late>0){f.late-=dt;f.vel.multiplyScalar(Math.exp(-dt*5));turn=3;if(f.late<=0&&f.queue.length){const n=f.queue.shift();f.act=n;f.wind=MOVES[n].w}}
 else{/* he keeps his distance, walks round, and picks his moment */const w=d>13?7:d<5?-3.5:0,s=(d<18?3.0:0)*f.side;if(Math.random()<dt*.25)f.side*=-1;f.vel.lerp(q1.set(dx/d*w-dz/d*s,0,dz/d*w+dx/d*s),1-Math.exp(-dt*5));
  if(f.stuck>.6||f.snapT<=0&&d<9||d>34){f.snapT=R(6,9);const a=Math.random()<.6?/* right behind you */pl.yaw+PI+R(-.5,.5):R(0,6.28),r=d>34?9:2.6;snap(f,pl.x+Math.sin(a)*r,pl.z-Math.cos(a)*r);f.gap=.1;f.stuck=0}
  else if(f.gap<=0&&d>=6.5&&blind(f)){/* a car or a corner in the way: he is suddenly somewhere else, where he can see you */let X,Z,n=0;do{const a=R(0,6.28),r=R(7.5,11);X=pl.x+Math.sin(a)*r;Z=pl.z-Math.cos(a)*r}while(blind(f,X,Z)&&++n<12);snap(f,X,Z);f.gap=.35;f.stuck=0}
  else if(f.gap<=0){f.smile=1.5;if(d<6.5&&up<3){f.act='cutR';f.queue=Math.random()<.6?['cutL','cross']:['cross']}else f.act='cast';f.wind=MOVES[f.act].w;f.gap=R(1.0,1.9)}}
 if(turn)f.yaw+=wrap(Math.atan2(dx,-dz)-f.yaw)*Math.min(1,dt*turn);walk(f,dt);
 const sp=Math.hypot(f.vel.x,f.vel.z);if(mode==='walk'){const fw=Math.sin(f.yaw)*f.vel.x-Math.cos(f.yaw)*f.vel.z;f.spd=Math.abs(fw)>.15?(fw<0?-1:1)*sp:sp*.6;if(sp>5.5)mode='run';f.ph+=dt*f.spd/stride(f.spd,TALL,mode==='run')[1]}
 return[mode,u]}
const ACTS={wolf:{near:[['wfA',.62,.55,3.3,8],['wfB',.55,.55,3.3,8],['wfC',.8,.55,3.6,11]],nearR:3.1,far:['wfL',1.05,.6,3.0,13],farR:[5,13],run:15,gap:[.35,.9]},
 troll:{near:[['tlB',1.15,.58,5.0,13],['tlA',1.0,.58,4.6,11],['tlS',1.5,.6,7.5,18,1]],nearR:4.2,run:7.5,gap:[.5,1.1]},
 hunter:{near:[],nearR:0,far:['huD',1.2,.62,3.4,11],farR:[0,40],run:17,gap:[1.4,2.4]},
 worm:{near:[['woA',1.0,.58,7.2,12],['woB',.95,.58,7.2,12],['woC',1.25,.55,8.0,12,1],['woS',1.5,.6,8.6,19,1]],nearR:6.4,run:9,gap:[.6,1.3],breath:[6,24]}};
/** one frame as a creature */
function beast(f,dt,dx,dz,d,up){const k=f.form,A=ACTS[k],p=pups[k],pos=f.p;let speed=0,act=null;f.gap-=dt;const turnTo=r=>f.yaw+=wrap(Math.atan2(dx,-dz)-f.yaw)*Math.min(1,dt*r);
 if(f.act){const a=f.act;f.u=(f.u||0)+dt/a[1];const at=a[2];act={n:a[0],u:Math.min(1,f.u),at:[at],i:f.n||0};if(f.u<at*.8)turnTo(k==='troll'?3:7);
  if(a[0]==='wfL'&&f.u>.3&&f.u<at){const s=Math.min(30,Math.max(0,d-1)/Math.max((at-f.u)*a[1],.05));f.vel.set(dx/d*s,0,dz/d*s)}else if(a[0]==='huD'){const s=f.u<at?Math.min(34,Math.max(0,Math.hypot(dx,dz)-1)/Math.max((at-f.u)*a[1],.06)):14;if(f.u>.25){f.vel.set(dx/d*s,f.u<at?clamp((pl.y+.3-pos.y)/Math.max((at-f.u)*a[1],.08),-34,20):13,dz/d*s)}else f.vel.multiplyScalar(Math.exp(-dt*4))}else f.vel.multiplyScalar(Math.exp(-dt*6));
  if(!f.done&&f.u>=at){f.done=true;const X=pos.x+Math.sin(f.yaw)*Math.min(d,a[3]*.6),Z=pos.z-Math.cos(f.yaw)*Math.min(d,a[3]*.6);Sfx.at(/^tl/.test(a[0])?'air':'bite',X,pos.y+1.4,Z,.6,90,k==='wolf'?.9:.65);hits(f,{dmg:a[4],n:a[0],round:a[5]},a[3],k==='hunter'?3.4:k==='worm'?5:3.2);if(/S$/.test(a[0])){F.ring(X,pos.y+.15,Z,a[3]*1.5,{c:[.14,1.7,.45],life:.5});F.dust(X,pos.y,Z,3);F.chips(X,pos.y+.2,Z,2,[.2,.2,.2],pos.y);B.blast(X,pos.y+.5,Z,a[3]*.8,12,{up:.8,max:2700,kind:'none'});Sfx.at('boom',X,pos.y,Z,.8,170,.6);H.st.shake=Math.max(H.st.shake,.7);hook().rumble(1,.8,350)}}
  if(f.u>=1){f.act=null;f.n=(f.n||0)+1;f.gap=R(...A.gap)}}
 else if(f.breath>0){f.breath-=dt;turnTo(1.5);f.vel.multiplyScalar(Math.exp(-dt*5));fire(f,dt,p);if(f.breath<=0)f.gap=R(...A.gap)}
 else{turnTo(k==='troll'?4:6);
  if(k==='hunter'){f.ang+=dt*.8;const X=pl.x+Math.cos(f.ang)*13-pos.x,Z=pl.z+Math.sin(f.ang)*13-pos.z,Y=pl.y+6+Math.sin(f.ang*2)*2-pos.y,l=Math.hypot(X,Y,Z)||1,s=Math.min(A.run,l*2);f.vel.lerp(q1.set(X/l*s,Y/l*s,Z/l*s),1-Math.exp(-dt*2.4))}
  else{const near=A.nearR*.8,s=d>near?Math.min(A.run*(d>9?1:.6),(d-near)*3):d<near*.5?-2:0;f.vel.lerp(q1.set(dx/d*s-dz/d*f.side*(d<12&&k==='wolf'?4:0),0,dz/d*s+dx/d*f.side*(d<12&&k==='wolf'?4:0)),1-Math.exp(-dt*(k==='troll'?3:5)));if(Math.random()<dt*.4)f.side*=-1}
  if(f.gap<=0){const go=a=>{f.act=a;f.u=0;f.done=false;const v=Lk.FORMS[k].voice;if(Math.random()<.6)Sfx.at(v[0],pos.x,pos.y+2,pos.z,.5,130,v[1]*R(.95,1.1))};if(A.breath&&d>A.breath[0]&&d<A.breath[1]&&Math.random()<.7){f.breath=2.2;f.burnT=.5;Sfx.at('roar',pos.x,pos.y+3,pos.z,.7,170,.6)}else if(d<A.nearR&&Math.abs(up)<4)go(A.near[Math.random()*A.near.length|0]);else if(A.far&&d>A.farR[0]&&d<A.farR[1])go(A.far);else f.gap=.15}}
 if(k==='hunter'){pos.addScaledVector(f.vel,dt);const g=K.groundAt(pos.x,pos.z,pos.y+2,K.solidsAt(pos.x,pos.z));pos.y=Math.max(pos.y,g+.6)}else{walk(f,dt);if(f.stuck>1.2){f.stuck=0;f.p.x=pl.x+R(-5,5);f.p.z=pl.z+(f.p.z>pl.z?9:-9);f.p.y=ground(f);p.fresh();flare(f.p.x,f.p.y+1.5,f.p.z,1.6)}}
 speed=Math.hypot(f.vel.x,f.vel.z);const l=Math.hypot(dx,up,dz)||1;if(k==='hunter'&&!f.act&&speed>3)f.yaw+=wrap(Math.atan2(f.vel.x,-f.vel.z)-f.yaw)*Math.min(1,dt*7);
 p.step(dt,{x:pos.x,y:pos.y,z:pos.z,vx:f.vel.x,vy:f.vel.y,vz:f.vel.z,speed,yaw:f.yaw,look:[dx/l,up/l,dz/l],fly:k==='hunter',ground:k!=='hunter',swim:false,act,breath:f.breath>0?1:0,howl:0,hid:false,seen:true,dist:d});p.f.q&&0;p.q.u.uHit.value=f.flash*.7;if(Math.random()<dt*22)F.puff(pos.x+R(-1,1)*f.H*.3,pos.y+R(.1,.9)*f.H,pos.z+R(-1,1)*f.H*.3,{n:1,v:.3,dir:[0,1.5,0],life:1,size:.09,c:G,a:.9,add:1})}
const vM=new V3();
/** the dragon's green fire: a cone, slow to turn, so that one can run out of it */
function fire(f,dt,p){f.burnT-=dt;p.mouth(vM);const d=[Math.sin(f.yaw),0,-Math.cos(f.yaw)],D=Math.hypot(pl.x-vM.x,pl.z-vM.z)||1;d[1]=clamp((pl.y+.8-vM.y)/D,-.6,1);const l=Math.hypot(...d);for(let i=0;i<3;i++)d[i]/=l;if(f.burnT>0){/* it can be seen coming */F.puff(vM.x,vM.y,vM.z,{once:1,n:1,v:0,r:0,size:1.6*(1-f.burnT),c:G,a:.7,add:1});return}
 const L=22,w=K.ray(vM.x,vM.y,vM.z,d,L),far=w?w.t:L;for(let n=dt*95+Math.random();n>=1;n--){const v=R(22,32),j=()=>R(-.13,.13);F.puff(vM.x,vM.y,vM.z,{n:1,v:.5,r:.12,dir:[(d[0]+j())*v,(d[1]+j())*v+1,(d[2]+j())*v],life:Math.max(.12,far/v*R(.7,1)),size:.45,grow:4.4,c:Math.random()<.3?[1.1,4.6,1.1]:[.16,2.0,.42],a:.42,add:.92,drag:.5})}
 if((f.tick=(f.tick||0)-dt)<=0){f.tick=.3;const e=[pl.x-vM.x,pl.y+1-vM.y,pl.z-vM.z],s=e[0]*d[0]+e[1]*d[1]+e[2]*d[2],q=Math.hypot(e[0]-d[0]*s,e[1]-d[1]*s,e[2]-d[2]*s);if(s>0&&s<far+1.5&&q<.7+s*.13)strike(f,{dmg:4*f.give,load:3},pl.x-f.p.x,pl.z-f.p.z,'breath');Sfx.at('air',vM.x,vM.y,vM.z,.5,90,.6)}}
/** the soles lie flat on the street */
const fq=new T.Quaternion(),fr=new T.Quaternion(),fe=new T.Euler(0,0,0,'YXZ'),fv=new V3();
function soles(f){const J=f.J;f.m.updateMatrixWorld(true);for(const l of[J.ll,J.lr]){const o=l.shin.foot;if(!o)return;o.getWorldPosition(fv);const h=(fv.y-f.p.y)/TALL,k=clamp((.42-h)/.24,0,1),q0=o.userData.q0;l.shin.getWorldQuaternion(fq).invert();fe.set(0,f.m.rotation.y,0);fr.setFromEuler(fe);fq.multiply(fr);if(q0)fq.multiply(o.userData.rest||fr.identity());o.quaternion.copy(q0||fr.identity());const a=o.quaternion.angleTo(fq);o.quaternion.slerp(fq,k*Math.min(1,1.05/(a||1)))}}
/** one frame of him */
function brain(f,dt){Lk.burn(dt);/* whoever stands behind a copy or cannot be seen: he goes for what he sees */const dx=pl.x-f.p.x,dz=pl.z-f.p.z,up=pl.y-f.p.y,d=Math.hypot(dx,dz)||.01;f.eyeX=pl.x;f.eyeZ=pl.z;stepBalls(f,dt);let mode='walk',u=0;f.smile-=dt;const J=f.J;
 if(f.over){f.vel.set(0,0,0);if(f.form)shape(f,null);mode=f.end||'kneel'}
 else{if(f.hid>0){f.hid-=dt;if(f.hid<=0)arrive(f);else{mirror(f,dt);return}}
  if(f.next)onward(f);if(f.over)return;
  /* somebody who stays up in the air gets company there */const s=STAGES[f.stage].k,air=pl.fly&&pl.y-(f.form==='hunter'?f.low:f.low=f.p.y)>4.5;f.aloftT=clamp(f.aloftT+(air?dt:-dt*1.5),0,4);if(f.form!=='hunter'&&s!=='worm'&&f.aloftT>=3.2&&!f.act&&f.wind<=0&&f.pop==null){shape(f,'hunter');talk('air')}else if(f.form==='hunter'&&f.aloftT<=0&&!f.act){shape(f,s==='self'?null:s);f.want=STAGES[f.stage].echo||0}
  if(f.form){beast(f,dt,dx,dz,d,up);return}[mode,u]=self_(f,dt,dx,dz,d,up)}
 pose(f,dt,mode,u,f.spd);soles(f);if(J.grip)J.grip.value=lerp(J.grip.value,f.pop!=null||f.act==='cast'?.1:1,1-Math.exp(-dt*14));if(J.face){J.face.grin.value=lerp(J.face.grin.value,f.over&&!f.laugh?0:f.smile>0||f.act||f.laugh?1:.15,1-Math.exp(-dt*7));J.face.eye.value=lerp(J.face.eye.value,f.act||f.pop!=null?1:0,1-Math.exp(-dt*5));f.bl=(f.bl??3)-dt;if(f.bl<-.16)f.bl=R(2,5);J.face.lid.value=f.bl<0?Math.sin(clamp(-f.bl/.16,0,1)*PI):0}for(const g of J.dag||[])g.visible=!f.over&&(/^c[ur]/.test(f.act||'')||/^lk_c[ur]/.test(f.did||'')&&f.since<.5);if(f.coat)f.coat.step(Math.min(dt,.05));mirror(f,dt)}
/** the fight, as a mission for every hero but himself */
export function* play(){const x=P.ax(3),z=P.S[13].z;hook().drop(x,z+18,null,Math.PI);let f=null;load();try{while(!kept){say('Somebody is waiting on Beacon Avenue');yield}
 f=make(pl.x,pl.y,pl.z+11);f.p.y=ground(f);f.gap=3.4;flare(f.p.x,f.p.y+1,f.p.z,1.8);F.ring(f.p.x,f.p.y+.1,f.p.z,6,{c:[.14,1.8,.5],life:.5});M.boss={f,name:'Loki'};M.big='The Trickster';talk('come');
 const HINT={self:'Strike Loki. Mind the fire: three at a time',wolf:'The wolf is Loki. Watch for the leap',troll:'The troll is Loki. Stay clear when the club goes up',hunter:'He has followed you into the air',worm:'The dragon is Loki. Get out of its breath'};
 while(!f.over){if(M.talk&&(M.talk.t-=1/60)<=0)M.talk=null;say(f.echo.some(e=>!e.dead)?'Only the real Loki throws fire and casts a shadow':HINT[f.form||'self'],f.p);yield}
 M.boss=null;M.goal='';M.mark=null;M.slow=.35;H.st.shake=.8;hook().rumble(1,1,600);yield* wait(.5);M.slow=1;f.end='kneel';yield* wait(1.5);f.laugh=true;f.end='as';f.as=OPEN;talk('end');yield* wait(3.2);flare(f.p.x,f.p.y+1,f.p.z,2);Sfx.cue('magic',.5,.7);f.m.visible=false;if(f.coat)f.coat.mesh.visible=false;f.brain=()=>{};yield* wait(1.2)}finally{M.talk=null;if(f)away(f)}}
PLAY.loki=play;
