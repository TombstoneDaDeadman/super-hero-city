// The city's police: officers in uniform, patrol cars that come with sirens when something happens, and what they think of whom.
// The heroes who work in the light hand their criminals over: officers handcuff them, walk them to the car and thank the hero.
// The Vigilante leaves nobody to arrest. They want him to stop, draw their guns and run after him. Sometimes, after a killing, they warn
// him once more and then open fire; always when he lays hands on an officer. They fire at no other hero.
// The gods from Asgard are a riddle to them. Everything here runs beside the city events (events.js) and never decides how one ends.
import * as T from 'three';
import {Builder,C,clamp} from './util.js';
import {outdoor,patch,pool,U as Un} from './shaders.js';
import * as P from './plan.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as Pr from './props.js';
import * as Mi from './missions.js';
import * as Mv from './foemoves.js';
import * as Th from './thugs.js';
import * as Rd from './roads.js';
import * as Sfx from './sound.js';
import {scare} from './people.js';
const {pl}=K,V=T.Vector3,R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),yawTo=(a,b)=>Math.atan2(b.x-a.x,-(b.z-a.z));
export const group=new T.Group();
/** say: what an officer is saying, {who,text}; taken: criminals brought in so far */
export const S={say:null,sayT:0,taken:0,units:[],posts:[],hunt:null};try{S.taken=+localStorage.getItem('shc-custody')||0}catch{}
let hooks={toast(){}};export const init=h=>hooks=h;

// ---- the uniform ----
/** a band round the body: rows of [height, half width, half depth], smooth all round */
function ring(b,rows,c,m,z=0,n=22,a0=0,a1=6.2832){const s=b.p.length/3;rows.forEach(([y,rx,rz],k)=>{const u=rows[Math.max(0,k-1)],v=rows[Math.min(rows.length-1,k+1)],dy=v[0]-u[0],dr=v[1]-u[1],l=Math.hypot(dy,dr)||1;for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,x=Math.cos(a),w=Math.sin(a);b.v(x*rx,y,w*rz+z,x*dy/l,-dr/l,w*dy/l,c,m,0)}});for(let k=0;k<rows.length-1;k++)for(let i=0;i<n;i++){const q=s+k*(n+1)+i;b.i.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2)}}
const NAVY=C('#151d31'),BLK=C('#0b0c0e'),GOLD=C('#c9962e'),STEEL=C('#8b9096');
let parts=null;function kit(){if(parts)return parts;const g=f=>{const b=new Builder();f(b);return b.geo()};
 const cv=document.createElement('canvas');cv.width=512;cv.height=128;const c=cv.getContext('2d');c.fillStyle='#151d31';c.fillRect(0,0,512,128);c.fillStyle='#e9ebe6';c.font='900 104px "Arial Black",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('POLICE',256,68,490);const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const word=patch(new T.MeshStandardMaterial({map}),'polword',{fc:'gR=.8;'}),quad=(w,h,x,y,z,front)=>{const q=new T.PlaneGeometry(w,h);if(front)q.rotateY(Math.PI);q.translate(x,y,z);return q};
 return parts={word,front:quad(.13,.034,.062,1.372,-.1795,true),back:quad(.235,.060,0,1.36,.1725),
  vest:g(b=>{ring(b,[[1.075,.176,.142],[1.09,.186,.152],[1.22,.187,.158],[1.33,.182,.160],[1.385,.150,.155],[1.40,.120,.140]],NAVY,4,.004,26);for(const s of[-1,1]){b.beam([s*.098,1.385,-.142],[s*.112,1.462,-.04],.060,NAVY,4);b.beam([s*.112,1.462,-.04],[s*.115,1.462,.06],.060,NAVY,4);b.beam([s*.115,1.462,.06],[s*.10,1.385,.150],.060,NAVY,4)}
   for(let i=-1;i<2;i++){b.box(i*.080-.032,1.10,-.192,i*.080+.032,1.195,-.150,BLK,4,0,'');b.box(i*.080-.034,1.170,-.196,i*.080+.034,1.20,-.150,NAVY,4,0,'')}
   /* badge on the left, a radio at the shoulder */const s=[];for(let i=0;i<14;i++){const a=i*Math.PI/7+Math.PI/2,r=i%2?.0165:.027;s.push([-.075+Math.cos(a)*r,1.325+Math.sin(a)*r,-.1695])}for(let i=0;i<14;i++){const p=s[i],q=s[(i+1)%14];b.quad([-.075,1.325,-.182],[-.075,1.325,-.182],q,p,GOLD,5)}b.ball(-.075,1.325,-.176,.011,.011,.008,STEEL,5,0,10,6);
   b.box(-.150,1.375,-.150,-.105,1.435,-.112,BLK,5,0,'');b.beam([-.128,1.375,-.135],[-.170,1.20,-.110],.010,BLK,5);b.box(.115,1.30,-.172,.150,1.40,-.140,BLK,5,0,'');b.beam([.142,1.39,-.155],[.145,1.50,-.140],.008,BLK,5)}),
  belt:g(b=>{ring(b,[[.925,.176,.128],[.93,.186,.138],[.975,.184,.136],[.98,.174,.126]],BLK,5,.004,26);b.box(-.028,.928,-.146,.028,.977,-.128,STEEL,5,0,'');
   b.box(.176,.80,-.045,.222,.965,.045,BLK,5,0,'');b.box(.186,.925,-.012,.214,1.02,.050,BLK,5,0,'');/* cuffs, magazines, torch, radio */for(const [x,z,w,h] of[[-.10,-.150,.026,.075],[-.155,-.118,.026,.075],[.10,-.150,.030,.055],[-.10,.140,.034,.060],[.09,.142,.034,.06]])b.box(x-w,.965-h,z-.022,x+w,.985,z+.022,BLK,5,0,'');b.box(-.222,.86,-.03,-.182,.99,.03,BLK,5,0,'');b.beam([-.202,.98,.01],[-.202,1.06,.015],.010,BLK,5);b.cyl(-.17,.78,.97,.09,.016,.018,8,BLK,5)}),
  cap:g(b=>{ring(b,[[1.700,.0835,.1035],[1.745,.0850,.1055]],BLK,4,.006,28);ring(b,[[1.742,.0860,.1065],[1.775,.106,.128],[1.794,.119,.141],[1.804,.116,.138],[1.810,.095,.115],[1.813,.0,.0]],NAVY,4,.004,28);ring(b,[[1.708,.0850,.1050],[1.716,.0852,.1052]],GOLD,5,.006,28);
   /* the peak */const n=16,a0=Math.PI*1.13,a1=Math.PI*1.87;for(const up of[1,0]){let was=null;for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,x=Math.cos(a),z=Math.sin(a),e=Math.sin((i/n)*Math.PI)**.6,p=[x*.084,1.705-(up?0:.004),z*.104+.006],q=[x*(.084+.026*e),1.700-.020*e-(up?0:.004),z*(.104+.050*e)+.006];if(was)up?b.quad(was[1],q,p,was[0],BLK,5):b.quad(was[0],p,q,was[1],BLK,5);was=[p,q]}}
   b.ball(0,1.752,-.118,.017,.021,.009,GOLD,5,0,10,6)})}}
/** hangs the uniform on a body; joints is where the bones are */
Th.WHO.cop.kit=Th.WHO.copf.kit=(b,at)=>{const k=kit(),add=(bone,g,m=outdoor)=>{const q=new T.Mesh(g,m),p=at[bone];q.position.set(-p[0],-p[1],-p[2]);q.castShadow=m===outdoor;q.receiveShadow=true;b[bone].add(q)};add('body',k.vest);add('body',k.front,k.word);add('body',k.back,k.word);add('hips',k.belt);add('head',k.cap)};

/** a guard of a shop or a bank: the belt and the cap, without the vest */export const guardKit=(b,at)=>{const k=kit();for(const [n,g] of[['hips',k.belt],['head',k.cap]]){const q=new T.Mesh(g,outdoor),p=at[n];q.position.set(-p[0],-p[1],-p[2]);q.castShadow=q.receiveShadow=true;b[n].add(q)}};

// ---- one officer ----
/* how they stand and what they do with their hands, for foemoves.js: left arm (raise, out, elbow), right arm, legs, body, lean, step */
Object.assign(Mv.GUARD,{cop:[.30,-.22,1.05,.30,.22,1.05,.10,-.10,-.10,-.10,.0,0,0,0,0],cuffed:[-.62,.02,.62,-.62,-.02,.62,.06,-.12,-.06,-.10,.26,0,0,.06,0],escort:[.20,-.10,.5,1.12,-.12,.30,.10,-.14,-.10,-.10,.04,.12,0,.02,0]});
Object.assign(Mv.HABIT,{salute:[1.9,e=>{P_(3,1.30,e);P_(4,1.16,e);P_(5,2.21,e);Mv.P[16]=.5*e;P_(0,.02,e);P_(1,-.06,e);P_(2,.12,e);return[0,0]}],radio:[2.6,e=>{P_(0,.51,e);P_(1,-.19,e);P_(2,2.27,e);Mv.P[17]=-.95*e;return[.12*e,.35*e]}],halt:[1.8,e=>{P_(0,1.5,e);P_(1,0,e);P_(2,.12,e);return[0,0]}],wave:[2.2,(e,s,u)=>{P_(3,1.25+.25*Math.sin(u*14),e);P_(4,.35,e);P_(5,1.1+.55*Math.sin(u*14+.8),e);return[0,.2*e]}],shake:[1.7,(e,s,u)=>[.16*e,.42*e*Math.sin(u*16)]],nod:[1.1,(e,s,u)=>[.22*e*Math.abs(Math.sin(u*6.3)),0]]});
const P_=(i,x,e)=>{Mv.P[i]+=(x-Mv.P[i])*e};Object.assign(Mv.DOES,{cop:['radio','look','look','roll'],cuffed:['look'],escort:['look']});
const act=(o,h)=>{const X=o.m.userData.J.gait;if(X){X.h=h;X.hu=0}};
function officer(x,y,z,yaw){if(!Th.ready())return null;const m=Th.person(Math.random()<.3?'copf':'cop');m.scale.setScalar(R(.97,1.05));const gun=Th.hold(m,'pistol');gun.visible=false;group.add(m);return{m,gun,p:new V(x,y,z),v:new V(),yaw,pose:'cop',human:true,mode:'walk',hitT:0,t:9,ph:R(0,6),look:null,want:0,go:0,turn:0,side:1,down:0,fall:0,shotT:R(1,3)}}
const discharge=o=>{if(o&&!o.off){o.off=true;group.remove(o.m);o.m.dispose()}};
/** walk towards x,z at sp metres a second, round what stands in the way; true once there */
function walk(o,x,z,sp,dt,stop=.55){const dx=x-o.p.x,dz=z-o.p.z,d=Math.hypot(dx,dz);if(d<stop){o.want=0;return true}o.want=Math.min(sp,Math.max(1.2,d*2.2));o.head=Math.atan2(dx,-dz);if((o.ck=(o.ck||0)+dt)>1.6){o.ck=0;if(o.cx!=null&&Math.hypot(o.p.x-o.cx,o.p.z-o.cz)<.5)o.ghost=1.4;/* wedged between things: squeeze through */o.cx=o.p.x;o.cz=o.p.z}return false}
function stepBody(o,dt){const p=o.p;o.hitT=Math.max(0,o.hitT-dt);o.ghost=Math.max(0,(o.ghost||0)-dt);
 /* something heavy flying past, or a hard landing next to them, knocks them down */if(!(o.fall>0)&&!o.cuffs)for(const b of B.bodies)if(!b.held&&!b.sleep&&!b.gone&&b.mass>60&&b.v.lengthSq()>50&&Math.abs(b.p.y-p.y-1)<2&&Math.hypot(b.p.x-p.x,b.p.z-p.z)<Math.max(b.h.x,b.h.z)*.7+.7){o.fall=3;o.down=0;const l=b.v.length();o.v.set(b.v.x/l*5,2.5,b.v.z/l*5);o.air=true;break}
 let mode=o.mode;if(o.fall>0){o.fall-=dt;o.down+=dt;mode=o.fall>.7?'down':'kneel';o.want=0}else o.down=0;
 o.go+=((o.fall>0||mode==='kneel'?0:o.want)-o.go)*(1-Math.exp(-dt*7));o.want=0;let face=o.look?yawTo(p,o.look):o.face;if(o.go>.35&&!o.back)face=o.head;if(face!=null&&!(o.fall>0))o.yaw+=wrap(face-o.yaw)*Math.min(1,dt*(o.go>1?8:5));
 const a=(o.back?o.head:o.yaw)+o.turn,vx=o.v.x+Math.sin(a)*o.go*(o.go>.05?1:0),vz=o.v.z-Math.cos(a)*o.go*(o.go>.05?1:0),L=K.solidsAt(p.x,p.z),X=p.x+vx*dt,Z=p.z+vz*dt,g=K.groundAt(X,Z,p.y+.45,L);
 if(o.ghost>0){p.x=X;p.z=Z}else if(K.clear(X,Math.max(p.y,g)+.06,Z,L)&&g>-20){p.x=X;p.z=Z;o.turn*=Math.exp(-dt*1.6)}else if(o.go>.1){o.turn+=dt*5*o.side;if(Math.abs(o.turn)>2.4){o.side*=-1;o.turn=0}}
 const gy=o.ghost>0?K.terrain(p.x,p.z):g>-20?g:p.y;o.v.y-=20*dt;p.y+=o.v.y*dt;if(p.y<=gy){p.y+=(gy-p.y)*Math.min(1,dt*18);if(p.y>gy-.02||gy-p.y>.6)p.y=gy;o.v.y=0;o.air=false}const f=Math.exp(-dt*6);if(!o.air){o.v.x*=f;o.v.z*=f}
 const seen=D2(p,pl)<130;o.m.visible=seen&&!o.in;if(!seen)return;const q=o.look||{x:p.x+Math.sin(o.yaw)*5,y:p.y-(o.cuffs?2.5:0),z:p.z-Math.cos(o.yaw)*5},dx=q.x-p.x,dz=q.z-p.z,near=!!o.look||o.pose!=='cop';o.aimY=q.y;if(o.gun)o.gun.visible=o.pose==='gun';
 Mv.pose(o,dt,mode,near,dx,(q.y??p.y)+1.5-p.y-1.6,dz,Math.hypot(dx,dz)||1)}

// ---- words ----
/** what they say; one line at a time, and only to somebody who can hear it */
function tell(o,L,force=false){if(!force&&S.sayT>-1.2||D2(o.p,pl)>42||Math.abs(pl.y-o.p.y)>30)return false;let t=Array.isArray(L)?pick(L.length>1?L.filter(q=>q!==S.last):L):L;S.last=t;S.say={who:'Police officer',text:t};S.sayT=clamp(1.6+t.length*.045,2.4,5);Sfx.at('ui',o.p.x,o.p.y+1,o.p.z,.10,40,.7);return true}
const GODS=new Set(['thor','freya','odin','hela','loki']);/** 'light': works with them; 'dark': the Vigilante; 'god': nobody knows */
export const trust=(h=H.hero)=>h==='vigil'?'dark':GODS.has(h)?'god':'light';
const LINES={
 come:{light:['Police! We have your back!','Backup is here. Watch the crossfire!'],dark:['It’s him. Eyes open, everybody.','Great. He got here first.'],god:['Is that one with us?','Dispatch, there is someone here in armor. Real armor.']},
 thanks:{light:['Good work. We’ll take them from here.','That’s how it’s done. They’re all ours now.','Nobody hurt. The city owes you one.','Thank you. Get some rest, hero.'],god:['Thank you, I think. Who are you?','They’re not going to believe my report.','We’ll take them from here. My lord? Sir? Whatever you are.']},
 freeze:['Police! Hands where I can see them!','Freeze! Don’t you move!','Step away from them! Now!'],stay:['I said don’t move!','This ends tonight. Hands up!','You are not above the law!','You don’t get to decide who dies!'],lost:['He’s gone. He’s always gone.','Lost him. Check the ones on the ground.','He went up. Forget it, we can’t follow him there.'],
 warn:['Last warning! Stop, or we shoot!','Not one more step! We will shoot!'],open:['He won’t stop. Open fire!','Shots authorized! Bring him down!'],down:['Officer down! Open fire!','He’s attacking us! Shoot!'],
 dead:['Dispatch, no arrests. He got here first.','This one is not getting up. It was him again.','He never leaves us anyone to question.'],
 pass:{light:['Hey, good to see you out here.','Quiet so far. Let’s keep it that way.','My kid has your poster on the wall.','Go get them.'],dark:['Keep walking.','We know what you did.','One of these nights we’ll have proof.','I’m watching you.'],god:['Nice costume. It is a costume, right?','Is that thing real?','Move along, please. Or don’t. Whatever you like.']},
 door:['You have some nerve, coming here.'],gone:['The suspects are gone. Get their description out.'],car:['Hey! That’s our car!','Put that down! That’s city property!'],beast:['Everybody back! Get off the street!','Our guns do nothing! Hold the line!']};

// ---- a call: a car with two officers ----
const human=f=>f.human&&!f.dead,foesNear=(U,r=75)=>H.foes.filter(f=>!f.dead&&f.kind!=='bomb'&&D2(f.p,U.site)<r);
const doorAt=(U,s,back=0)=>{const q=U.q,c=Math.cos(q.h),n=Math.sin(q.h);return{x:q.x+c*1.75*s-n*back,z:q.z-n*1.75*s-c*back}};
/** the stretch of road beside a place, and where to stop on it */
function aim(site,side,far){let best=null,bd=95;for(const [a,b] of Rd.stretches()){const l=Math.hypot(b.x-a.x,b.z-a.z),u=clamp(((site.x-a.x)*(b.x-a.x)+(site.z-a.z)*(b.z-a.z))/l,0,l),d=Math.hypot(a.x+(b.x-a.x)*u/l-site.x,a.z+(b.z-a.z)*u/l-site.z)+(a.i===b.i?0:4);if(d<bd){bd=d;best=[a,b,l,u]}}if(!best)return null;let [a,b,l,u]=best;
 if(side<0){[a,b]=[b,a];u=l-u}/* it comes from a and stops before the place */let s=u-far;if(s<13){if(u+far<l-12)s=u+far;else s=clamp(s,8,l-12)}const at={x:a.x+(b.x-a.x)*s/l,z:a.z+(b.z-a.z)*s/l,o:Rd.keep(a,b)};return{a,b,at}}
/** from the crossing e (see Rd.reach) to the end */
const wayTo=(e,at)=>{const path=[];while(e){path.push(e.q);e=e.from}for(let k=path.length;--k>0;)path[k]={...path[k],o:Rd.keep(path[k-1],path[k])};path.push(at);return path};
/** the place has moved while they were on their way: a thief on the run */
function reroute(U){const A=aim(U.live,U.side??1,U.far??13),last=U.i===U.path.length-1,n=last?{...U.on,o:U.path[U.i].o}:U.path[U.i];if(!A||n.i==null)return;const e=Rd.reach(A.a,A.b,900).find(e=>Rd.same(e.q,n));if(!e)return;const w=wayTo(e,A.at);if(w.length>1&&U.path[U.i-1].i!=null&&w[1].i!=null&&Rd.same(U.path[U.i-1],w[1]))return;/* no turning back on the spot */w[0].o=n.o;w[0]={...w[0],o:n.o};U.path=[U.path[U.i-1],...w];U.i=1;U.on=A.b;U.site.set(U.live.x,U.live.y||0,U.live.z)}
/** a police car on its way to a place. side: from which end of the street, far: how many metres off it stops */
export function send(site,{side=1,far=13,beast=false}={}){const A=aim(site,side,far);if(!A)return null;const {a,b,at}=A;
 const L=Rd.reach(a,b).filter(e=>{const d=D2(e.q,pl);return d>110&&e.d>90&&D2(e.q,at)>110}).sort((p,q)=>p.d-q.d).slice(0,4);if(!L.length)return null;const path=wayTo(pick(L),at);
 const car=Pr.squad(Math.random()<.5?0:1);if(!car)return null;const n=path[1],U={car,site:site.clone?.()||new V(site.x,site.y||0,site.z),path,i:1,q:{x:path[0].x,z:path[0].z,h:Math.atan2(n.x-path[0].x,n.z-path[0].z),v:14,p:0},st:'drive',men:[],on:b,beast,live:site,side,far,t:0,sir:0,taken:0,stuck:0,sw:side*(Math.random()<.5?-.55:.55)};put(U);S.units.push(U);return U}
/** a police car that is there already, for instance after a chase */
export function arrive(car,q,site){const U={car,site:new V(site.x,site.y||0,site.z),path:[],i:0,q:{x:q.x,z:q.z,h:q.h,v:0,p:q.p||0},st:'stop',men:[],on:null,t:0,sir:0,taken:0,stuck:0,sw:0};put(U);S.units.push(U);return U}
const base=(x,z)=>K.terrain(x,z);
function put(U){const q=U.q,s=Math.sin(q.h),c=Math.cos(q.h),y=base(q.x,q.z);q.p=Math.atan2(base(q.x+s*1.5,q.z+c*1.5)-base(q.x-s*1.5,q.z-c*1.5),3);const k=U.car;k.pos[0]=q.x;k.pos[1]=y;k.pos[2]=q.z;k.yaw=q.h;k.pitch=q.p;k.v=q.v}
/** the free road in front of the car, and how fast whatever is there moves */
function ahead(U){const q=U.q,s=Math.sin(q.h),c=Math.cos(q.h);let g=99;for(const o of Pr.cars){if(o===U.car)continue;const dx=o.pos[0]-q.x,dz=o.pos[2]-q.z;if(dx*dx+dz*dz>420)continue;const u=dx*s+dz*c,w=Math.abs(dx*c-dz*s);if(u>1&&w<1.75)g=Math.min(g,u-5+Math.max(0,o.v||0)*.5)}for(const b of B.bodies)if(!b.held&&!b.gone&&b.mass>200){const dx=b.p.x-q.x,dz=b.p.z-q.z,u=dx*s+dz*c,w=Math.abs(dx*c-dz*s);if(u>1&&u<20&&w<2)g=Math.min(g,u-4.6)}{const dx=pl.x-q.x,dz=pl.z-q.z,u=dx*s+dz*c,w=Math.abs(dx*c-dz*s);if(u>0&&u<14&&w<1.5&&Math.abs(pl.y-base(q.x,q.z))<2)g=Math.min(g,u-3.6)}return g}
function drive(U,dt,top){const q=U.q,to=U.path[U.i],was=U.path[U.i-1];if(!to)return true;const last=U.i===U.path.length-1,d=Math.hypot(to.x-q.x,to.z-q.z);if(!last&&d<10){U.i++;return false}
 const lx=to.x-was.x,lz=to.z-was.z,l=Math.hypot(lx,lz)||1,ox=-lz/l*(to.o||0),oz=lx/l*(to.o||0),done=((q.x-was.x)*lx+(q.z-was.z)*lz)/l,u=clamp(done+8,0,l+(last?6:0));let h=Math.atan2(was.x+lx/l*u+ox-q.x,was.z+lz/l*u+oz-q.z);const rest=l-done;if(last&&U.st==='drive'&&rest<8)h=Math.atan2(lx,lz)+U.sw*(1-rest/8);const e=wrap(h-q.h);q.h+=clamp(e,-2.2*dt,2.2*dt);
 const g=ahead(U);let tv=top*(1-.6*Math.min(1,Math.abs(e)/.7));if(last&&U.st==='drive')tv=Math.min(tv,Math.sqrt(9*Math.max(0,rest-.2)));if(g<14)tv=Math.min(tv,Math.sqrt(8*Math.max(0,g)));if(tv<1&&rest>1.5)U.stuck+=dt;else U.stuck=Math.max(0,U.stuck-dt);if(U.stuck>3)tv=Math.max(tv,3.5);/* crawls past in the end */
 q.v+=clamp(tv-q.v,-11*dt,5*dt);if(U.stuck>2&&U.st==='drive'&&D2(q,U.site)<55)return true;q.x+=Math.sin(q.h)*q.v*dt;q.z+=Math.cos(q.h)*q.v*dt;return last&&(rest<.7||rest<3&&q.v<.4)}
function getOut(U){U.men=[1,-1].map((s,k)=>{const d=doorAt(U,s,-.3),y=K.groundAt(d.x,d.z,base(d.x,d.z)+.4,K.solidsAt(d.x,d.z)),o=officer(d.x,y,d.z,Math.PI-U.q.h);if(o){o.k=k;o.s=s;o.run=duty(o,U)}return o}).filter(Boolean);U.lead=U.men[0]}
let tick=0;function* wait(s){while((s-=tick)>0)yield}
const smokes=[];const hidden=d=>d>4&&smokes.some(q=>clock-q.t<7&&Math.hypot(q.x-pl.x,q.z-pl.z)<5.5&&Math.abs(q.y-pl.y)<5);
const seeHero=(o,far)=>{const d=D2(o.p,pl);return d<far&&pl.y-o.p.y<(S.hunt?32:6)&&!pl.up&&(!pl.indoor||d<14)&&!hidden(d)&&!K.ray(o.p.x,o.p.y+1.6,o.p.z,[(pl.x-o.p.x)/(d||1),(pl.y-o.p.y-.3)/(d||1),(pl.z-o.p.z)/(d||1)],Math.max(0,d-.6))};
/** the shift of one officer, from getting out of the car to getting in again */
function* duty(o,U){
 {/* behind the car, with the car between them and the trouble */const q=U.q,a=Math.atan2(q.x-U.site.x,q.z-U.site.z),x=q.x+Math.sin(a)*2.3+Math.cos(a)*1.15*o.s,z=q.z+Math.cos(a)*2.3-Math.sin(a)*1.15*o.s;let t=4;if(foesNear(U).length)o.pose='gun';while(t>0&&!walk(o,x,z,4.6,tick)){t-=tick;yield}}
 if(o===U.lead&&U.beast)tell(o,LINES.beast);else if(o===U.lead)tell(o,LINES.come[trust()]);let calm=0;
 while(calm<1){const L=foesNear(U),ev=Mi.M.ev?.hunt?null:Mi.M.ev;if(!L.length&&(!ev||ev.kind==='crime'&&ev.hot&&!Mi.M.left||D2(ev.site,U.site)>120)){calm+=tick;yield;continue}calm=0;const f=L.reduce((a,q)=>!a||D2(q.p,o.p)<D2(a.p,o.p)?q:a,null);o.pose='gun';o.look=f?f.p:U.site;
  /* too close for comfort */if(f&&U.beast&&D2(f.p,o.p)<13){o.pose='cop';o.look=null;const a=Math.atan2(o.p.x-f.p.x,o.p.z-f.p.z);walk(o,o.p.x+Math.sin(a)*9,o.p.z+Math.cos(a)*9,6,tick);yield;continue}
  /* a shot now and then once the fight is on; it hurts, but the last blow is the hero's */if(f&&ev?.hot&&(o.shotT-=tick)<0&&Math.abs(wrap(yawTo(o.p,f.p)-o.yaw))<.2){o.shotT=R(1.8,4.4);shoot(o,f)}if(ev?.hot&&o===U.lead&&U.beast&&Math.random()<tick*.06)tell(o,LINES.beast);yield}
 o.look=null;yield* wait(.4+o.k*.5);if(U.beast){o.pose='cop';o.look=pl;if(D2(o.p,pl)<30&&o===U.lead){act(o,trust()==='light'?'salute':'nod');tell(o,trust()==='dark'?LINES.pass.dark:LINES.thanks[trust()])}yield* wait(3)}
 else{if(o===U.lead&&!U.thanked&&trust()!=='dark'&&D2(o.p,pl)<40&&Mi.lying.some(q=>q.f?.human&&!q.seen&&D2(q.f.p,U.q)<REACH)){const t=trust();for(const m of U.men){m.pose='cop';m.look=pl}yield* wait(.5);for(const m of U.men)act(m,t==='light'?'salute':'nod');U.thanked=tell(o,LINES.thanks[t],true);yield* wait(1.2);for(const m of U.men)if(!m.busy)m.look=null}
  for(;;){for(;;){if(wanted(o,U)){yield* challenge(o,U);continue}const q=claim(U,o);if(!q)break;yield* (q.by==='vigil'?inspect:arrest)(o,U,q)}
  /* wait until the partner is done */o.pose='cop';while(U.men.some(m=>m!==o&&m.busy)&&!wanted(o,U)){o.look=D2(o.p,pl)<25?pl:null;yield}if(!wanted(o,U))break}
  if(!U.bye){U.bye=true;const t=trust(),near=D2(o.p,pl)<32&&Math.abs(pl.y-o.p.y)<14;if(waiting(U)&&!U.robbed&&U.t<240&&(U.trips||0)<3)U.bye=true;/* the count comes at the end */else if(U.taken){S.taken+=U.taken;try{localStorage.setItem('shc-custody',S.taken)}catch{}hooks.toast((U.taken===1?'One criminal':U.taken+' criminals')+' in custody. Brought in so far: '+S.taken+'.');if(near&&t!=='dark'&&!U.thanked)tell(o,LINES.thanks[t],true)}else if(!U.bodies)tell(o,LINES.gone)}
  yield* wait(2.4)}
 o.pose='cop';o.look=null;if(!U.car.gone){const d=()=>doorAt(U,o.s,-.3);let t=22;while(t>0&&!walk(o,d().x,d().z,2.3,tick,.45)){t-=tick;yield}o.in=true;o.m.visible=false}o.home=true;while(true)yield}
function shoot(o,f){const y=o.p.y+1.42,D=Math.hypot(f.p.x-o.p.x,f.p.z-o.p.z)||1,a=[o.p.x+Math.sin(o.yaw)*.75,y,o.p.z-Math.cos(o.yaw)*.75],big=f.H||f.R*2||1.8,to=[f.p.x+R(-.25,.25),f.p.y+(f.kind==='soldier'?R(.8,1.5):Math.min(big*.6,5)),f.p.z+R(-.25,.25)];if(D>58||K.ray(...a,[(to[0]-a[0])/D,(to[1]-a[1])/D,(to[2]-a[2])/D],D-1.2))return;/* never through a hero */const u=((pl.x-a[0])*(to[0]-a[0])+(pl.z-a[2])*(to[2]-a[2]))/(D*D);if(u>0&&u<1.1&&Math.hypot(a[0]+(to[0]-a[0])*u-pl.x,a[2]+(to[2]-a[2])*u-pl.z)<1.1)return;
 o.hitT=.25;F.streak(a,to,{w:.045,c:[6,3.4,1.2],life:.06});F.puff(...a,{n:2,v:.4,life:.08,size:.4,c:[7,3.6,1.1],a:1,add:1});Sfx.at('shot',...a,.24,110,R(1,1.15));F.sparks(...to,.2);if(f.kind==='soldier'&&f.human&&f.hp>1.6)f.hit(.4,'shot')}
const REACH=60;/** the next one on the ground who has not been seen to yet */
function claim(U,o){let best=null,d=75;for(const q of Mi.lying)if(!q.held&&!q.seen&&q.f?.human&&D2(q.f.p,U.q)<REACH){const e=D2(q.f.p,o.p);if(e<d){d=e;best=q}}if(best){best.held=true;o.busy=best}return best}
const wanted=(o,U)=>trust()==='dark'&&(!U.lost||!!S.hunt)&&(seeHero(o,45)||D2(o.p,pl)<30&&Math.abs(pl.y-o.p.y)<4&&!pl.up&&!pl.indoor);
function* arrest(o,U,q){const f=q.f,p=f.p;o.pose='cop';let t=20;while(t>0&&!walk(o,p.x,p.z,D2(o.p,p)>9?4.6:2.6,tick,1.05)){t-=tick;yield}o.look=p;o.mode='kneel';yield* wait(1.0);Sfx.at('metal',p.x,p.y+.5,p.z,.16,30,1.9);
 /* handcuffs on, up on the knees, then on the feet */f.m.userData.off?.();f.m.userData.off=null;Object.assign(f,{cuffs:true,pose:'cuffed',role:null,two:false,over:false,wind:0,stag:0,air:false,mode:'kneel',go:0,want:0,turn:0,side:1,fall:0,down:0,look:null,face:o.yaw,gun:null,calm:null,run:0,off:false});f.v.set(0,0,0);o.cap=f;yield* wait(1.0);o.mode='walk';o.look=null;yield* wait(.4);f.mode='walk';yield* wait(.5);o.pose='escort';
 const s=o.s;t=45;/* to the back door, the officer one step behind with a hand on the shoulder */while(t>0&&!U.car.gone){t-=tick;const d=doorAt(U,s,1.15);if(walk(f,d.x,d.z,D2(p,d)>22?3:2.2,tick,.5))break;const bx=p.x-Math.sin(f.yaw)*.78+Math.cos(f.yaw)*.10,bz=p.z+Math.cos(f.yaw)*.78+Math.sin(f.yaw)*.10,e=Math.hypot(bx-o.p.x,bz-o.p.z);if(e>.12){walk(o,bx,bz,clamp(e*4,.5,5),tick,.1);o.want=clamp(e*4,.5,5)}o.face=f.yaw;if(D2(o.p,p)>4)o.ghost=.5;yield}
 if(!U.car.gone){f.mode='kneel';yield* wait(.45);Sfx.at('door',p.x,p.y+1,p.z,.3,40,1.2);const i=Mi.lying.indexOf(q);if(i>=0)Mi.lying.splice(i,1);Mi.away(f.m);U.taken++}else{f.mode='kneel';q.seen=true}o.cap=U.car.gone?f:null;o.pose='cop';o.busy=null;o.face=null;yield* wait(.3)}
/** the Vigilante was here: nobody left to arrest */
function* inspect(o,U,q){const p=q.f.p;o.pose='cop';let t=20;while(t>0&&!walk(o,p.x,p.z,D2(o.p,p)>9?4.4:2.2,tick,1.0)){if(wanted(o,U)){/* he is still here */q.held=false;o.busy=null;return}t-=tick;yield}U.bodies=(U.bodies||0)+1;o.look=p;o.mode='kneel';yield* wait(1.7);o.mode='walk';yield* wait(.7);act(o,'shake');yield* wait(1.2);o.look=null;if(!U.told){U.told=true;act(o,'radio');tell(o,LINES.dead);yield* wait(2.4)}q.held=false;q.seen=true;o.busy=null}
// ---- shooting at the Vigilante ----
const killed=U=>Mi.lying.some(q=>q.by==='vigil'&&q.f?.human&&D2(q.f.p,U.q)<110);
/** stop, then a last warning, then they fire if he does not stand still. After a killing that is more often than not, never without one */
function escalate(o,U,t,see){if(S.hunt||trust()!=='dark'||Mi.M.on)return;if(U.plan==null&&t>4&&see)U.plan=killed(U)&&(S.sure??Math.random()<.6);if(!U.plan||t<4.5)return;if(!U.wp){if(!see||!tell(o,LINES.warn,true))return;U.wp={x:pl.x,z:pl.z,y:pl.y,t:2.2};return}if((U.wp.t-=tick)<0&&see&&Math.hypot(pl.x-U.wp.x,pl.y-U.wp.y,pl.z-U.wp.z)>2.5){tell(o,LINES.open,true);open(false)}}
/** from now on they shoot, until he is out of sight */
function open(mad){if(S.hunt){S.hunt.mad||=mad;return}if(Mi.M.on||pl.up)return;const h=S.hunt={t:0,seen:0,mad,over:false,cars:0};if(!Mi.M.ev&&hooks.hunt)h.ev=hooks.hunt(h)}
function fire(o,see){if(!see)return;S.hunt.seen=0;if((o.shotT-=tick)>0||Math.abs(wrap(yawTo(o.p,pl)-o.yaw))>.3||o.fall>0)return;o.shotT=R(1,2.2);const D=D2(o.p,pl)||1,y=o.p.y+1.42,a=[o.p.x+Math.sin(o.yaw)*.75,y,o.p.z-Math.cos(o.yaw)*.75],v=Math.hypot(pl.vx,pl.vy||0,pl.vz),hit=Math.random()<clamp(.62-D*.009-v*.02,.06,.6),m=hit?0:R(.6,1.5)*(Math.random()<.5?-1:1),c=Math.cos(o.yaw),s=Math.sin(o.yaw),k=hit?1:1.6,to=[pl.x+c*m,pl.y+R(.8,1.5)+(hit?0:R(-.3,.8)),pl.z+s*m],e=a.map((q,i)=>q+(to[i]-q)*k);
 o.hitT=.25;F.streak(a,e,{w:.045,c:[6,3.4,1.2],life:.07});F.puff(...a,{n:2,v:.4,life:.08,size:.4,c:[7,3.6,1.1],a:1,add:1});Sfx.at('shot',...a,.3,120,R(1,1.15));if(!(S.hunt.fear>clock)){S.hunt.fear=clock+1.5;scare(pl.x,pl.z,28,0,pl.y)}if(hit){F.sparks(...to,.35);Mi.hurt(5,o.p.x,o.p.z)}else F.sparks(...e,.2)}
function stepHunt(dt){const h=S.hunt;if(!h)return;h.t+=dt;h.seen+=dt;const off=trust()!=='dark'||pl.up||Mi.M.on;if(off||h.seen>6||h.t>120||h.ev&&Mi.M.ev!==h.ev&&!h.over){h.over=true;h.text=off?'':'You lost the police.'}if(h.over){S.hunt=null;for(const U of S.units){U.lost=true;U.plan=false;if(U.live===pl)U.live=null}return}
 /* others come to help */if(h.t>3+h.cars*9&&h.cars<2&&S.units.length<3){h.cars++;const U=send({x:pl.x,y:pl.y,z:pl.z},{side:h.cars%2?1:-1});if(U)U.live=pl}}
/** what the hero does near officers: they are knocked down by it, and if it was the Vigilante's doing they shoot back */
const force=()=>[...S.units.flatMap(U=>U.men.filter(o=>!o.in)),...S.posts];
B.ears.push(q=>{if(q.kind==='smoke'){smokes.push({x:q.x,y:q.y,z:q.z,t:clock});if(smokes.length>6)smokes.shift();return 0}const dark=trust()==='dark'&&!pl.up;if(Mi.M.on||!dark&&q.kind!=='blast')return 0;let n=0;for(const o of force()){if(o.fall>0)continue;const x=o.p.x,y=o.p.y+1.1,z=o.p.z;let dx,dz;
 if(q.kind==='shot'){const s=(x-q.o.x)*q.d.x+(y-q.o.y)*q.d.y+(z-q.o.z)*q.d.z;if(s<0||s>q.t+.4||Math.hypot(q.o.x+q.d.x*s-x,(q.o.y+q.d.y*s-y)*.45,q.o.z+q.d.z*s-z)>.42)continue;dx=q.d.x;dz=q.d.z;F.sparks(x,y,z,.4)}else{if(Math.hypot(x-q.x,y-q.y,z-q.z)>q.R*(q.kind==='blast'?.8:1)+.3)continue;const l=Math.hypot(x-pl.x,z-pl.z)||1;if(q.kind==='blast'){const e=Math.hypot(x-q.x,z-q.z)||1;dx=(x-q.x)/e;dz=(z-q.z)/e}else{dx=(x-pl.x)/l;dz=(z-pl.z)/l}}
 n++;o.fall=R(5,7);o.down=0;o.air=true;const f=q.kind==='shot'?2:q.kind==='blast'?6:q.fin?5:2.5;o.v.set(dx*f,q.kind==='shot'?1:2.4,dz*f);if(q.kind==='shot')break}
 if(n&&dark&&(q.kind!=='blast'||!H.foes.some(f=>!f.dead&&D2(f.p,pl)<60))){const w=force().filter(o=>!(o.fall>0)).sort((a,b)=>D2(a.p,pl)-D2(b.p,pl))[0];if(w&&!S.hunt?.mad)tell(w,LINES.down,true);open(true)}return n});
/** guns on the Vigilante. They order him to stop and run after him */
function* challenge(o,U){o.pose='gun';o.busy=true;/* one of the two does the talking */const first=()=>U.men.find(m=>m.busy===true&&!(m.fall>0))===o;let lead=first();if(lead&&!S.hunt)tell(o,LINES.freeze,true);let gone=0,t=0,say=4.5;while(t<38||S.hunt){t+=tick;lead=first();const see=trust()==='dark'&&seeHero(o,S.hunt?70:48),d=D2(o.p,pl);if(lead)escalate(o,U,t,see);if(S.hunt&&trust()==='dark')fire(o,see);if(see){gone=0;o.look=pl}else gone+=tick*(d<26&&Math.abs(pl.y-o.p.y)<5&&!pl.up&&!pl.indoor&&trust()==='dark'?.25:1);/* round a corner is not gone yet */if(gone>(S.hunt?4.5:2.2))break;if(lead&&!U.plan&&(say-=tick)<0){say=R(5,8);tell(o,LINES.stay)}/* close in, one from each side */if(d>(!see?3:S.hunt?13:9)&&D2(o.p,U.q)<(S.hunt?90:60)){const a=Math.atan2(o.p.x-pl.x,o.p.z-pl.z)+o.s*.25;const n=see?8:2;walk(o,pl.x+Math.sin(a)*n,pl.z+Math.cos(a)*n,d>16||!see?5.6:2.2,tick);o.back=see&&d<16;if(o.back)o.head??=0}yield}
 o.back=false;o.busy={};if(!S.hunt&&!U.men.some(m=>m!==o&&m.busy===true))U.lost=true;o.pose='cop';o.look=null;if(!S.hunt&&lead&&trust()==='dark'){tell(o,LINES.lost,true);act(o,'shake')}yield* wait(1.4+o.k*.4);o.busy=null}
function drop(U,i){for(const o of U.men){if(o.cap){o.cap=null}if(o.busy&&o.busy!==true)o.busy.held=false;discharge(o)}if(!U.car.gone)Pr.dismiss(U.car);if(i==null)i=S.units.indexOf(U);if(i>=0)S.units.splice(i,1)}
/** the crossing in front of a car */
const crossing=q=>{const s=Math.sin(q.h),c=Math.cos(q.h),L=Rd.stretches().flat().sort((a,b)=>D2(a,q)-D2(b,q));return L.find(a=>(a.x-q.x)*s+(a.z-q.z)*c>8)||L[0]};
/** criminals on the ground that nobody has fetched yet, the nearest one to a car */
const waiting=(U,far=330)=>Mi.lying.reduce((b,q)=>{if(!q.f?.human||q.held||q.seen)return b;const d=D2(q.f.p,U.q);return d<far&&(!b||d<b.d)?{d,p:q.f.p}:b},null);
function stepUnit(U,dt){U.t+=dt;const q=U.q,D=D2(q,pl);if(U.car.gone&&!U.robbed){/* somebody has lifted it */U.robbed=true;if(!U.men.length&&U.st!=='leave')getOut(U);if(U.lead)tell(U.lead,LINES.car,true);U.st=U.st==='leave'?'end':'stop'}
 if(D>380||U.st==='end'){drop(U);return}
 if(U.st==='drive'){if((U.sir-=dt)<0){U.sir=5;Sfx.at('siren',q.x,base(q.x,q.z),q.z,.26,210)}if((U.re=(U.re||0)-dt)<0){U.re=1;/* the fight is over: to those who are lying there */if(!U.beast&&!H.foes.some(f=>human(f)&&f.kind!=='bomb')){const w=waiting(U);if(w)U.live=w.p}if(U.live&&D2(U.live,U.site)>30)reroute(U)}if(drive(U,dt,23)&&!(U.live&&D2(U.live,U.site)>30&&U.t-(U.t0||0)<75&&!(U.live===pl&&D2(U.q,pl)<40))){U.st='stop';q.v=0}put(U)}
 else if(U.st==='stop'){q.v=Math.max(0,q.v-12*dt);if(!U.robbed)put(U);if(!U.men.length&&Th.ready()&&(U.w=(U.w||0)+dt)>.5)getOut(U);if(U.men.length&&U.men.every(o=>o.home)){if(U.robbed){if(D>70)U.st='end'}else if((U.w2=(U.w2||0)+dt)>1){const more=!U.beast&&waiting(U);if(more&&U.t<240&&(U.trips=(U.trips||0)+1)<4){/* the others lie further on */for(const o of U.men)discharge(o);U.men=[];U.w=U.w2=0;U.bye=U.lost=false;U.live=more.p;const n=crossing(q);U.path=[{x:q.x,z:q.z},{...n,o:0},{...n,o:0}];U.i=1;U.on=n;U.site.set(q.x,0,q.z);U.st='drive';U.re=0;U.t0=U.t;return}U.st='leave';for(const o of U.men)discharge(o);U.men=[];U.car.tc.r=0;/* on to the next crossing and away */const s=Math.sin(q.h),c=Math.cos(q.h);let n=crossing(q),was=null;U.path=[{x:q.x,z:q.z}];U.i=1;for(let k=0;k<7&&n;k++){U.path.push({x:n.x,z:n.z,o:was?Rd.keep(was,n):Math.abs(s)>.7?Rd.keep(n,{i:9}):Rd.keep(n,n)});const o=Rd.ways(n,true).filter(a=>!was||!Rd.same(a,was)).sort((a,b)=>(a.i===n.i?0:1)-(b.i===n.i?0:1));was=n;n=o[0]}}}}
 else if(U.st==='leave'){if(drive(U,dt,11)||D>190)U.st='end';put(U)}
 for(const o of U.men){if(!(o.fall>0))o.run?.next();if(!o.in)stepBody(o,dt);if(o.cap&&!o.cap.gone_)stepBody(o.cap,dt)}}

// ---- officers on their beat: at the station's door and beside cars at the kerb ----
let beats=null;function places(){const L=[],st=P.buildings.find(b=>b.special==='police'),d=[[0,1],[0,-1],[1,0],[-1,0]][st.dir],ok=(x,z)=>{const g=K.terrain(x,z);return g-P.G(x,z)>-.5&&K.clear(x,g+.06,z,K.solidsAt(x,z),.05)};for(const s of[-1,1])L.push({x:st.door[0]+d[0]*2.4+d[1]*s*3.1,z:st.door[1]+d[1]*2.4+d[0]*s*3.1,yaw:Math.atan2(d[0],-d[1]),door:true});
 for(const c of Pr.parkedPolice){const n=[Math.cos(c.r),-Math.sin(c.r)];for(const s of[-1,1]){const x=c.x+n[0]*2.5*s,z=c.z+n[1]*2.5*s;/* the side where the pavement is */const on=P.blocks.some(b=>x>b.pad[0]+.3&&x<b.pad[2]-.3&&z>b.pad[1]+.3&&z<b.pad[3]-.3);if(on){L.push({x,z,yaw:Math.atan2(-n[0]*s,n[1]*s),car:c});break}}}return L.filter(q=>q.door||ok(q.x,q.z))}
function* beat(o,b){let said=0,sal=0;for(;;){const d=D2(o.p,pl),t=trust(),see=d<(S.hunt?45:20)&&Math.abs(pl.y-o.p.y)<(S.hunt?30:5)&&!pl.under&&!pl.indoor;said-=tick;if(!see){o.look=null;o.face=b.yaw;o.pose='cop';sal=0;if(D2(o.p,b)>1)walk(o,b.x,b.z,1.8,tick);yield;continue}o.look=pl;if(S.hunt&&t==='dark'){o.pose='gun';fire(o,seeHero(o,45));yield;continue}if(t==='dark')o.pose=d<(b.door?13:6)?'gun':'cop';else o.pose='cop';if(!sal&&d<12){sal=1;yield* wait(.5);act(o,t==='light'?'salute':t==='god'?'nod':'halt')}if(d<9&&said<0){if(tell(o,t==='dark'&&b.door&&Math.random()<.5?LINES.door:LINES.pass[t]))said=R(16,30)}yield}}
let bt=0;function stepBeats(dt){if((bt-=dt)<0){bt=.6;beats||=places();const near=beats.map(b=>[D2(b,pl),b]).filter(a=>a[0]<85).sort((a,b)=>a[0]-b[0]).slice(0,4).map(a=>a[1]);for(const o of[...S.posts])if(!near.includes(o.b)&&D2(o.p,pl)>78){discharge(o);S.posts.splice(S.posts.indexOf(o),1)}if(S.posts.length<4&&Th.ready()&&pl.y<120){const b=near.find(b=>!S.posts.some(o=>o.b===b));if(b){const o=officer(b.x,K.terrain(b.x,b.z),b.z,b.yaw);if(o){o.b=b;o.run=beat(o,b);S.posts.push(o)}}}}
 for(const o of S.posts){if(!(o.fall>0))o.run.next();stepBody(o,dt)}}

/** officers of a mission who wave the people on, until release() */
export const guides=[];export function guide(x,z,yaw){guides.push({x,z,yaw,o:null,t:R(.2,1.5)})}
export function release(){for(const g of guides)discharge(g.o);guides.length=0}
function stepGuides(dt){for(const g of guides){if(!g.o){if(!Th.ready())continue;g.o=officer(g.x,K.terrain(g.x,g.z),g.z,g.yaw);if(!g.o)continue;g.o.face=g.yaw}if((g.t-=dt)<0&&!(g.o.fall>0)){g.t=R(2.3,3.2);act(g.o,Math.random()<.8?'wave':'radio')}if(D2(g.o.p,g)>1)walk(g.o,g.x,g.z,2,dt);stepBody(g.o,dt)}}

// ---- the light of the sirens on the street ----
let glow=null;const M4=new T.Matrix4(),QI=new T.Quaternion(),VS=new V(),VP=new V(),CO=new T.Color();
function lights(time){if(!glow){const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);glow=new T.InstancedMesh(g,pool,8);glow.frustumCulled=false;glow.renderOrder=3;glow.setColorAt(0,CO);group.add(glow)}let n=0;const k=.35+2.6*Un.uNight.value;for(const U of S.units){if(U.car.gone||U.car.tc.r<.5||D2(U.q,pl)>110)continue;const f=(time*1.55)%1;for(const s of[1,-1]){const a=(f+(s>0?0:.5))%1<.42&&(f*7.2+(s>0?0:3.6))%1>.35?1:.12,x=U.q.x+Math.cos(U.q.h)*2.6*s,z=U.q.z-Math.sin(U.q.h)*2.6*s;M4.compose(VP.set(x,P.G(x,z)+.07,z),QI,VS.set(13,1,13));glow.setMatrixAt(n,M4);glow.setColorAt(n++,s>0?CO.setRGB(k*a,k*a*.03,k*a*.02):CO.setRGB(k*a*.03,k*a*.09,k*a*1.25))}}glow.count=n;glow.visible=n>0;glow.instanceMatrix.needsUpdate=glow.instanceColor.needsUpdate=true}

// ---- every frame ----
export function clear(){while(S.units.length)drop(S.units[0]);for(const o of S.posts)discharge(o);S.posts.length=0;S.say=null}
let cur=null,eta=0,sent=0,clock=0;
/** away: the hero is on another world. An event that goes on for a while brings a car, one with many criminals or a monster brings two */
export function step(dt,away){tick=dt;clock+=dt;S.sayT-=dt;if(S.sayT<=0)S.say=null;stepGuides(dt);if(away||Mi.M.on||pl.y>1200){if(S.units.length||S.posts.length)clear();cur=null;if(S.hunt){S.hunt.over=true;S.hunt=null}return}
 stepHunt(dt);const ev=Mi.M.ev?.hunt?null:Mi.M.ev;if(ev!==cur){/* it was over before they came: they still fetch whoever is lying there */if(cur&&!sent&&cur.c!=='loose'&&cur.kind==='crime'&&!ev){const q=Mi.lying.find(q=>q.f?.human&&!q.held&&!q.seen&&D2(q.f.p,pl)<90);if(q)send(q.f.p)}cur=ev;sent=0;eta=R(3,6)}
 if(ev&&ev.site&&ev.c!=='getaway'&&!pl.up){const beast=ev.kind==='attack'||ev.c==='loose',most=beast||ev.c==='terror'||ev.c==='shootout'||ev.name==='Bank'?2:1,D=D2(ev.site,pl);if(D<(beast?300:240)&&sent<most&&S.units.length<3&&(eta-=dt)<0){eta=R(2,4);send(ev.site,{side:sent%2?-1:1,far:beast?33:13,beast})?sent++:eta=6}}
 /* who is lying there waits for them */for(const q of Mi.lying)if(q.f?.human&&!q.seen&&S.units.some(U=>U.st!=='leave'&&!U.beast&&!U.robbed&&D2(U.q,q.f.p)<330))q.t=Math.min(q.t,2);for(const U of[...S.units])stepUnit(U,dt);stepBeats(dt);lights(clock)}
/** for a story that needs officers, or people in their custody, who do more than wave: hire one, walk() and act() it, stepBody() every frame, discharge() it at the end */
export{officer as hire,discharge,walk,stepBody,act as gesture};
