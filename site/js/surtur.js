// Surtur on his throne, after Triune's character sheet. Sculpted by herobake/sculpt_surtur.py, hung on bones by foeskin.js.
// He sits, breathes, turns his head after whoever stands before him, and leans forward when somebody comes close.
// When it comes to a fight (realmwar.js) he stands up, or comes down out of the sky, and strikes with the burning sword. Beaten, he goes back into the fire and sits there again after a while.
import * as T from 'three';
import * as FS from './foeskin.js';
import {pl} from './player.js';
import * as F from './fx.js';
import * as Mi from './missions.js';
import * as Sfx from './sound.js';
import {gar} from './gar.js';
const OX=19000,SZ=3.8;
export const load=()=>FS.load('surtur');
export let him=null;
export function build(add,seat){const f=FS.make('surtur',{size:SZ,eye:1.7,grain:1,lod:15,cy:FS.get('surtur').J.sword[0]});f.root.scale.setScalar(SZ);f.root.rotation.order='YXZ';add(f.root);him={f,B:f.B,x:seat[0],y:seat[1],z:seat[2],lk:0,nd:0,ln:0,ro:0,next:8}}
const ease=(a,b,k)=>a+(b-a)*Math.min(1,k);
export function step(dt,time,cam,x,z){if(!him)return;if(him.foe){fight(him,dt,time,cam);return}if(him.away>0){him.away-=dt;him.f.root.visible=false;if(him.away<=0&&Math.hypot(x-him.x,z-him.z)<40&&Math.abs(pl.y-him.y)<14)him.away=4;return}
 const g=him,B=g.B,r=g.f.root,D=Math.hypot(g.x-cam.position.x+OX,g.y+2-cam.position.y,g.z-cam.position.z),on=D<150;r.visible=on;if(!on)return;g.f.lod(D);
 /* he looks along +z, down the hall */const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz),b=Math.sin(time*.85),w=Math.atan2(dx,dz),see=d<48&&Math.abs(pl.y-g.y)<14&&Math.abs(w)<1.7;
 g.lk=ease(g.lk,see?Math.max(-1.05,Math.min(1.05,w)):0,dt*1.7);g.nd=ease(g.nd,see?Math.max(-.6,Math.min(.35,Math.atan2(pl.y+1.6-g.y-2.6,Math.max(3,d)))):-.05,dt*1.7);g.ln=ease(g.ln,see&&d<13?1:0,dt*1.1);
 g.next-=dt;if(g.next<0){g.next=18+Math.random()*20;g.ro=3.2}g.ro=Math.max(0,g.ro-dt);const ro=g.ro>0?Math.min(1,Math.min(g.ro,3.2-g.ro)*2):0;
 r.position.set(g.x,g.y+.11*SZ-.90*SZ,g.z-.02);r.rotation.set(0,Math.PI,0);
 B.body.rotation.set(-.02-.16*g.ln-.012*b,0,0);B.head.rotation.set(g.nd+.10*g.ln+.16*ro+.015*b,g.lk,0);B.jaw.rotation.set(.12-.34*ro+.015*b,0,0);
 for(const [k,q] of[['L',-1],['R',1]]){B['lu'+k].rotation.set(1.52,-q*.10,q*.13);B['ls'+k].rotation.set(-1.50,0,q*.04)}
 /* left hand on the arm of the seat, right hand on the sword that stands before him */
 B.auL.rotation.set(.30+.13*g.ln+.01*b,0,.10);B.afL.rotation.set(.76,0,.10);B.auR.rotation.set(.50+.13*g.ln+.01*b,0,-.20);B.afR.rotation.set(1.02,0,-.02);B.sword.position.set(0,-.007,.10);B.sword.rotation.set(-1.50+.02*g.ln,0,.18)}

// ---- in a fight ----
// How he holds himself: bx by the trunk bent forward and turned to the left; a right arm forward, out, elbow; l the left one the same; w the sword against the forearm;
// r l legs: thigh forward, knee. Lengths in shares of his height.
const N=['bx','by','ax','az','af','lx','lz','lf','w','tR','kR','tL','kL','hx','jw'],P=(...v)=>v,
 READY=P(.16,-.15,.55,.10,.85,.35,.12,.70,1.75,-.22,-.22,.30,-.38,0,.10),
 TB={sweep:[P(.10,-1.0,1.05,1.15,.55,.75,-.10,1.1,1.70,-.40,-.30,.38,-.50,0,.0),P(.38,.95,1.30,-.35,.10,-.45,.50,.60,1.62,-.45,-.20,.52,-.55,0,-.30)],
  swing:[P(.18,-1.25,.95,1.30,.60,1.1,-.30,.9,1.75,-.42,-.40,.42,-.62,0,.0),P(.46,1.10,1.38,-.30,.08,-.45,.60,.60,1.60,-.50,-.22,.58,-.60,0,-.38)],
  slam:[P(-.30,-.12,2.70,.10,.85,2.35,.0,1.05,1.55,-.30,-.25,.42,-.35,.15,-.10),P(.88,.10,1.05,-.12,.12,.70,-.10,.35,1.45,-.55,-.45,.75,-.95,-.10,-.40)],
  charge:[P(.62,-.20,.10,.40,.70,.40,.30,.90,1.35,-.50,-.60,.55,-.80,.10,-.40),P(.62,.10,1.10,.15,.60,.10,.30,.80,1.60,-.40,-.40,.50,-.60,.10,-.40)],
  spit:[P(-.06,.70,.30,.30,.70,2.35,.45,1.70,1.60,-.32,-.25,.36,-.35,.05,-.20),P(.34,-.55,-.10,.30,.60,1.45,-.05,.10,1.60,-.40,-.20,.48,-.50,0,-.42)]},
 ROAR=P(-.24,0,.55,.95,.55,.55,.95,.80,1.95,-.12,-.12,.16,-.20,.35,-.50),KNEEL=P(.40,.10,.60,.10,.60,.70,.05,.90,.95,-.10,-1.45,1.42,-1.42,-.25,.05),AIR=P(-.2,0,1.8,.8,.6,1.4,.8,.6,1.5,.7,-1.0,1.0,-1.2,.2,-.45);
const cur=Float32Array.from(READY),want=Float32Array.from(READY),mix=(a,b,k)=>a.forEach((v,i)=>want[i]=v+(b[i]-v)*k),set=a=>a.forEach((v,i)=>want[i]=v),blade=new T.Vector3();
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/** gar.js asks for this once a frame: which movement, how far, how fast he walks */
function show(f,dt,mode,u,sp){f.since=(f.since??99)+dt;f.m_=mode;f.u_=u;f.sv=sp;if(f.yell>0)f.yell-=dt}
function fight(g,dt,time,cam){const f=g.foe,B=g.B,r=g.f.root,p=f.p,D=Math.hypot(p.x-cam.position.x,p.y+3-cam.position.y,p.z-cam.position.z);r.visible=f.sc>.02;if(!r.visible)return;g.f.lod(D);
 let k=9,mode=f.m_||'walk',v=Math.abs(f.sv||0),t=TB[mode];const b=Math.sin(time*1.1);
 if(g.up>0){g.up-=dt;set(g.up>1.3?READY:ROAR);k=g.up>1.3?2.6:5;v=0}else if(f.dead){set(KNEEL);k=6;v=0}else if(mode==='hurt'&&f.sky>0){set(AIR);v=0}else if(mode==='rise'){set(f.u_<.5?KNEEL:ROAR);k=f.u_<.12?30:6;v=0}else if(f.yell>0){set(ROAR);k=6;v=0}
 else if(t){mix(READY,t[0],sm(0,.62,f.u_));if(f.u_>.92)mix(t[0],t[1],.3);k=12;v=0}
 else if(mode==='run'){set(TB.charge[0]);k=10}
 else if(f.did&&TB[f.did]&&f.since<.95){const a=TB[f.did][1];mix(a,READY,sm(.55,.95,f.since));k=f.since<.3?24:8;if(f.since<.55)v=0}
 else{set(READY);want[0]+=.02*b;want[3]+=.03*b;want[6]+=.03*b}
 if(v>.4){/* the walk: hips, knees, and the arms a little */const run=mode==='run',w=v/SZ;g.ph=(g.ph||0)+dt*Math.min(9,w*(run?1.55:2.75));const s=Math.sin(g.ph)*(run?1.5:1),c=Math.cos(g.ph)*(run?1.5:1);for(const [i,q] of[[11,-1],[9,1]]){const u=s*q,e=c*q;want[i]=.42*u+.08+.18*Math.max(0,e);want[i+1]=-.14-.62*Math.max(0,e)-.12*Math.max(0,u)}want[2]+=-.16*s;want[5]+=.26*s;want[1]+=.09*s;k=Math.max(k,14)}
 const h=1-Math.exp(-dt*k);for(let i=0;i<N.length;i++)cur[i]+=(want[i]-cur[i])*h;const c=cur;
 /* he keeps his eyes on the hero */const dx=pl.x-p.x,dz=pl.z-p.z,a=Math.atan2(dx,-dz)-f.yaw,look=Math.max(-1,Math.min(1,Math.atan2(Math.sin(a),Math.cos(a)))),nod=Math.max(-.6,Math.min(.5,Math.atan2(pl.y+1.4-p.y-SZ*1.7,Math.max(3,Math.hypot(dx,dz)))));
 g.lk=ease(g.lk,f.dead?0:-look-c[1]*.7,dt*6);g.nd=ease(g.nd,f.dead?-.3:nod+c[0]*.6,dt*6);
 B.body.rotation.set(-c[0],c[1],0,'YXZ');B.head.rotation.set(Math.max(-.8,Math.min(.8,g.nd+c[13]*.6)),Math.max(-1.1,Math.min(1.1,g.lk)),0,'YXZ');B.jaw.rotation.set(c[14],0,0);
 B.auR.rotation.set(c[2],0,c[3]-.18);B.afR.rotation.set(c[4],0,0);B.auL.rotation.set(c[5],0,.18-c[6]);B.afL.rotation.set(c[7],0,0);B.sword.position.set(0,-.007,0);B.sword.rotation.set(c[8],0,.06);
 B.luR.rotation.set(c[9],0,.07);B.lsR.rotation.set(c[10],0,-.05);B.luL.rotation.set(c[11],0,-.07);B.lsL.rotation.set(c[12],0,.05);
 const foot=(a,b)=>.90-.395*Math.cos(a)-.505*Math.cos(a+b),low=Math.min(foot(c[9],c[10]),foot(c[11],c[12]));g.lo=ease(g.lo||0,low,dt*20);
 const sc=SZ*f.sc;r.scale.setScalar(sc);r.position.set(p.x-OX,p.y-g.lo*sc,p.z);r.rotation.set(0,-f.yaw,0);
 /* the sword burns */if(f.sc>.5&&D<140){r.updateMatrixWorld(true);for(let i=0;i<7;i++){blade.set(0,-.12-Math.random()*.82,0);B.sword.localToWorld(blade);F.puff(blade.x,blade.y,blade.z,{n:1,v:.35,r:.10,dir:[0,2.2,0],life:.34,size:.36,grow:-.6,c:[4.2,1.1,.16],a:.5,add:1})}if(TB[mode]||f.since<.3)F.puff(blade.x,blade.y,blade.z,{n:3,v:1.5,life:.5,size:.2,c:[7,2,.4],a:.9,add:1})}
 if(f.dead&&Math.random()<dt*50)F.puff(p.x+(Math.random()-.5)*3,p.y+Math.random()*4,p.z+(Math.random()-.5)*3,{n:3,v:1.5,dir:[0,4,0],life:1.2,size:.3,c:[6,1.6,.3],a:.9,add:1})}
/** seconds he needs in the fire before he can come again. Nobody can kill him */
const RECHARGE=120;
const MV=['sweep','slam','swing','charge','spit'];
/** his part in realmwar.js. floor: height of the ground in the realm's own axes */
export function chief(floor){let o=null;const make=(x,y,z,yaw)=>{const m=new T.Group();m.scale.setScalar(SZ);m.userData={J:{heat:{value:1}},keep:true};const h=SZ*1.86;
  const f=gar(x,y,z,{mesh:m,H:h,hp:230*(o.k||1),speed:7.6,moves:MV,reach:1.2,volley:3,crew:3,rest:1.6,floor:-1e3,boss:d=>{if(d>5&&f.wind>.3){f.act=null;f.wind=0;f.rest=.8}}});
  Object.assign(f,{kind:'giant',giant:null,chief:true,yaw,wide:1.15,sc:1,show,brave:1,since:99,walk:null,floorOf:o.ground,lord:1});f.walk=o.walk(f);f.armour=d=>d*.8;
  f.choose=(d,up)=>up>h*.9||d>24?'spit':d>12?(Math.random()<.45&&up<3?'charge':Math.random()<.5?'spit':null):up<2&&Math.random()<.36?'slam':Math.random()<.5?'swing':'sweep';
  f.handAt=(q,s)=>{const B=him.B;q.set(0,-.42,0);return (s>0?B.afL:B.afR).localToWorld(q)};
  f.voice=n=>Sfx.at('roar',f.p.x,f.p.y+6,f.p.z,.7,200,n==='slam'||n==='charge'?.5:.58,.3);
  f.gone_=()=>{o.pillar(f.p.x,f.p.y,f.p.z,2.6);F.boom(f.p.x,f.p.y+3,f.p.z,1.6);f.gone=true;Mi.drop(f);home(RECHARGE)};him.foe=f;him.f.root.scale.setScalar(SZ);return f};
 const home=(t=6)=>{if(!him.foe)return;if(!him.foe.gone)o?.pillar(him.foe.p.x,him.foe.p.y,him.foe.p.z,2);him.foe=null;him.away=t;him.up=0;him.f.root.scale.setScalar(SZ);him.f.root.visible=false};
 return{name:'Surtur',home,/* is he back from the fire */ready:()=>!!him&&!(him.away>0)&&!him.foe,near:()=>him&&!(him.away>0)&&Math.hypot(pl.x-OX-him.x,pl.z-him.z)<27&&Math.abs(pl.y-him.y)<9,
  /** from the throne, when the hero stands before it; otherwise out of the sky */
  *come(q){o=q;cur.set(READY);if(this.near()){const z=him.z+3.4,y=floor(him.x,z,him.y+1);const f=make(him.x+OX,y,z,Math.PI),br=f.brain;/* the seat first */[.05,0,.5,.1,1.0,.3,.1,.76,1.5,1.52,-1.5,1.52,-1.5,0,.1].forEach((v,i)=>cur[i]=v);him.up=3;f.quiet=true;f.brain=(dt)=>{const u=Math.max(0,Math.min(1,(3-him.up)/1.3));f.p.z=him.z+(z-him.z)*u*u*(3-2*u)};Sfx.at('roar',f.p.x,y+6,f.p.z,.9,260,.5);while(him.up>0){Mi.M.boss={f,name:'Surtur'};yield}f.brain=br;f.quiet=false;f.p.z=z;f.m_='walk';return f}
   Sfx.cue('roar',.8,.42);yield* q.wait(1.2);let at=null;while(!(at=q.height()<40&&(q.place(14,26)||q.place(9,38,false))))yield;const f=make(...at,0);f.yaw=Math.atan2(pl.x-at[0],-(pl.z-at[2]));q.fall(f,at,{k:2.3,t:2.3,h:130,up:1.9});return f},
  chase(f){if(f.sky>0||f.act||f.run>0||f.dead)return;const d=Math.hypot(f.p.x-pl.x,f.p.z-pl.z);if((d>52||f.jam>3)&&o.height()<14){const at=o.place(12,26);if(!at)return;f.jam=0;f.was=null;if(o.roof(...at)){o.pillar(f.p.x,f.p.y,f.p.z,2);f.p.set(...at);o.pillar(...at,2);f.rise=f.rise0=1.4;return}o.pillar(f.p.x,f.p.y,f.p.z,2);o.fall(f,at,{k:2.3,t:1.7,h:90,up:1.2})}}}}
