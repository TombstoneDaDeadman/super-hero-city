// What happens in the city between missions: small crimes close by, and now and then an attack on a whole district.
// Nothing here is a duty. An event that is ignored ends by itself, and the player chooses how often they come.
// Each event is a generator that runs in missions.js, with the same enemies and the same rules.
import * as T from 'three';
import {clamp} from './util.js';
import * as P from './plan.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as Pe from './people.js';
import * as Sp from './space.js';
import * as Mi from './missions.js';
const {pl}=K,{M,R,wait,alive,lose,trooper,foe}=Mi,V=T.Vector3,pick=a=>a[Math.random()*a.length|0],from=(x,z)=>Math.hypot(pl.x-x,pl.z-z);
/** seconds between events [least, most], seconds before the first ones, and how strong an attack is */
export const LEVELS=[{name:'Off'},
 {name:'Quiet',crime:[300,420],attack:[1300,1700],first:[150,800],gang:2,waves:2,size:3},
 {name:'Normal',crime:[180,270],attack:[720,900],first:[75,300],gang:3,waves:3,size:4},
 {name:'Intense',crime:[60,100],attack:[270,360],first:[25,100],gang:4,waves:3,size:6}];
export const S={crime:0,attack:0,stopped:{crime:0,attack:0},last:null};
let lv=2,hooks={},turn=0;const stopped=S.stopped;
try{const q=localStorage.getItem('shc-events');if(q!=null)lv=clamp(+q||0,0,3);Object.assign(stopped,JSON.parse(localStorage.getItem('shc-stopped')||'{}'))}catch{}
export const level=()=>lv;
const arm=()=>{const f=LEVELS[lv].first;if(f)[S.crime,S.attack]=f};
export function init(h){hooks=h;arm()}
export function set(n){lv=clamp(n|0,0,3);arm();if(!lv&&M.ev)Mi.stop();try{localStorage.setItem('shc-events',lv)}catch{}}
const strength=()=>LEVELS[lv||2];
/** out in the city, where an event can find you */
const free=()=>!pl.up&&!pl.ride&&!pl.under&&!pl.indoor&&!pl.swim&&!Sp.S.mode&&pl.y<900;

// ---- places ----
const base=(x,z)=>P.onPier(x,z)?P.PIER.y:K.terrain(x,z);
/** a free spot to stand, at most r metres from (x,z): [x,y,z] or null */
function spot(x,z,r,taken=[],gap=1.3){for(let k=0;k<60;k++){const a=R(0,6.283),d=Math.sqrt(Math.random())*r*Math.min(1,.3+k/30),X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;if(taken.some(q=>Math.hypot(q[0]-X,q[2]-Z)<gap)||!K.inland(X,Z))continue;const b=base(X,Z),L=K.solidsAt(X,Z),y=K.groundAt(X,Z,b+.4,L);if(Math.abs(y-b)>.6||!K.clear(X,y+.03,Z,L,.02)||L.some(o=>o.b&&!o.poly&&X>o.x0-.4&&X<o.x1+.4&&Z>o.z0-.4&&Z<o.z1+.4&&o.y1>y+2))continue;const q=[X,y,Z];taken.push(q);return q}return null}
const SHOPS=new Set(['diner','cafe','books','grocery','bar','clothes','laundry','pizza','electronics','records','florist','arcade','pharmacy','noodles','bakery','comics','hardware','bank']);
const OUT=[[0,1],[0,-1],[1,0],[-1,0]];let shops=null;
const outside=b=>{const d=OUT[b.dir];return[b.door[0]+d[0]*2.6,b.door[1]+d[1]*2.6]};
/** the avenue or street next to a spot */
function street(x,z){let i=0,j=0;for(let k=0;k<P.NA;k++)if(Math.abs(P.ax(k)-x)<Math.abs(P.ax(i)-x))i=k;for(let k=0;k<=P.NR;k++)if(Math.abs(P.S[k].z-z)<Math.abs(P.S[j].z-z))j=k;return Math.abs(P.ax(i)-x)<Math.abs(P.S[j].z-z)?P.AVE[i]:P.streetName(j)}
const inPark=(x,z)=>x>P.PARK.x0&&x<P.PARK.x1&&z>P.PARK.z0&&z<P.PARK.z1;
const placeName=(x,z)=>P.onPier(x,z)||P.inFest(x,z)?'at Lantern Pier':inPark(x,z)?'in Sentinel Park':'on '+street(x,z);

// ---- the frame around every event ----
/** o: {kind, name, site, won, play(ev)} */
function open(o){const ev={t:0,hot:false,cast:[],...o,play:()=>o.play(ev),
  close(){for(const p of ev.cast)Pe.letGo(p);ev.cast.length=0;const L=LEVELS[lv];if(L.crime){S.crime=Math.max(S.crime,R(...L.crime)*(ev.kind==='attack'?.6:1));if(ev.kind==='attack')S.attack=R(...L.attack);else S.attack=Math.max(S.attack,50)}},
  end(won,text){if(!won){if(text)hooks.toast(text);return}stopped[ev.kind]++;try{localStorage.setItem('shc-stopped',JSON.stringify(stopped))}catch{}const n=stopped[ev.kind];hooks.toast(ev.won+(ev.kind==='crime'?' Crimes stopped: ':' Attacks beaten: ')+n+'.');hooks.rumble(.3,.6,200)},
  /* no menu and no starting over: back on your feet a street away */
  knocked(){const s=ev.site,c=[];for(let i=0;i<P.NA;i++)for(let j=0;j<=P.NR;j++)if(P.interAt(i,j))for(const q of[-1,1])c.push([P.ax(i)+q*12.6,P.S[j].z+13]);const [x,z]=c.filter(q=>K.inland(q[0],q[1])).sort((a,b)=>Math.abs(Math.hypot(a[0]-s.x,a[1]-s.z)-85)-Math.abs(Math.hypot(b[0]-s.x,b[1]-s.z)-85))[0];hooks.drop(x,z,null,Math.atan2(s.x-x,-(s.z-z)));M.hurt=0;hooks.toast('Knocked down. Catch your breath and go back in.')}};
 S.last=ev;Mi.open(ev);return ev}
const goal=(t,m)=>{M.goal=t;M.mark=m};
const site=(x,y,z,r)=>Object.assign(new V(x,y,z),{r});

// ---- small crimes ----
const LOOKS=['crook1','crook2','crook3'];
const bagM=[];function bag(){const g=new T.Mesh(new T.SphereGeometry(.17,14,10),bagM[0]||=new T.MeshStandardMaterial({color:'#4b4536',roughness:.95}));g.scale.set(.8,1.3,1.05);g.position.set(0,-.52,0);g.castShadow=true;return g}
function gang(ev,L,at,n,o={}){const list=[];for(let i=0;i<n;i++){const q=spot(at[0],at[1],o.r||2.6,L,1.15)||spot(at[0],at[1],7,L,.9);if(!q)continue;const f=trooper(q[0],q[2],{y:q[1],look:LOOKS[(i+(o.k||0))%3],human:true,fists:i%2===1||lv===1,hp:4,dmg:5,blow:6,rate:3.2,speed:R(4.4,5.2),sees:R(11,15)});f.calm=o.at||{x:at[0],z:at[1]};f.yaw=Math.atan2(f.calm.x-q[0],-(f.calm.z-q[2]));f.rest=R(.6,1.6);f.wake=()=>{for(const g of list)g.calm=null;ev.hot=true};list.push(f)}return list}
/** wait until the hero arrives; the criminals leave if nobody comes */
function* unseen(ev,L,text,secs,gone){let t=secs;while(!ev.hot&&alive(L)===L.length){goal(text,ev.site);t-=Mi.tick;if(t<=0)lose(gone);ev.each?.();yield}ev.hot=true}
function* thanks(ev){M.goal='';M.mark=null;M.pips=null;for(const p of ev.cast)if(p?.act){p.act.pose=9;p.act.at=pl}Pe.cheer(ev.site.x,ev.site.z,30);yield* wait(4.2)}
function robbery(b){const [x,z]=outside(b),y=base(x,z),d=OUT[b.dir],ev={},name=b.name,big=b.type==='bank';
 return open({kind:'crime',name:'Robbery',site:site(x,y,z,70),won:'The money is back at '+name+'.',*play(ev){const L=[[b.door[0]+d[0]*1.1,y,b.door[1]+d[1]*1.1]],n=strength().gang+(big?1:0),k=pick([0,1,2]);
  const keeper=Pe.cast(L[0][0],L[0][2],Math.atan2(d[0],-d[1]),3);if(keeper)ev.cast.push(keeper);
  const men=gang(ev,L,[x,z],n,{k,r:3.4,at:{x:L[0][0],z:L[0][2]}});if(!men.length)lose('');const thief=men[men.length-1],sack=bag();thief.m.userData.J.al.fore.add(sack);
  /* the alarm over the door */let a=0;ev.each=()=>{a+=Mi.tick;if(from(x,z)<160&&a%1<.5)F.puff(b.door[0]+d[0]*.5,b.y+3.3,b.door[1]+d[1]*.5,{once:1,n:1,v:0,r:0,size:1.5,c:[5,.35,.2],a:.8,add:1})};
  try{hooks.rumble(.2,.4,140);Pe.scare(x,z,16,0);yield* unseen(ev,men,(big?'Bank robbery at ':'Robbery at ')+name,110,'The robbers at '+name+' got away.');
   let t=0;while(alive(men)){t+=Mi.tick;ev.each();if(!thief.dead&&!thief.run&&t>1.6){thief.run=6.6;thief.head=thief.yaw;M.big='He is running with the money'}
    if(thief.run&&!thief.dead){ev.site.set(thief.p.x,thief.p.y,thief.p.z);if(thief.p.distanceTo(pl)>150)ev.lostT=(ev.lostT||0)+Mi.tick;else ev.lostT=0;if(ev.lostT>12)lose('The thief got away with the money.')}
    if(from(ev.site.x,ev.site.z)>320)lose('The robbers got away.');
    const near=men.filter(f=>!f.dead).sort((p,q)=>p.p.distanceTo(pl)-q.p.distanceTo(pl))[0];goal(thief.run&&!thief.dead?'Catch the one with the money':'Stop the robbers',(thief.run&&!thief.dead?thief:near).p);M.pips=[men.length-alive(men),men.length];
    if(thief.dead&&!ev.paid){ev.paid=1;F.puff(thief.p.x,thief.p.y+1,thief.p.z,{n:36,v:4,dir:[0,3,0],life:2.4,size:.14,c:[.32,.5,.3],a:1,g:3,drag:1.6,shape:1,floor:thief.p.y+.03})}yield}
   ev.site.set(x,y,z);yield* thanks(ev)}finally{sack.removeFromParent();sack.geometry.dispose()}}})}
const TROUBLE=[{n:1,text:'Mugging',gone:'The muggers got away.',won:'Nobody gets mugged today.'},{n:2,text:'A gang is threatening people',gone:'The gang moved on.',won:'The gang will think twice.'},{n:1,text:'Someone needs help',gone:'The gang moved on.',won:'Safe and sound.'}];
function trouble(q){const [x,y,z]=q,w=pick(TROUBLE);
 return open({kind:'crime',name:w.text,site:site(x,y,z,70),won:w.won,*play(ev){const L=[];for(let i=0;i<w.n;i++){const s=spot(x,z,.9+i,L,.8);if(s){const p=Pe.cast(s[0],s[2],R(0,6.28),3);if(p)ev.cast.push(p)}}
  const men=gang(ev,L,[x,z],strength().gang,{k:pick([0,1,2]),r:2.8});if(!men.length)lose('');yield* unseen(ev,men,w.text+' '+placeName(x,z),100,w.gone);
  while(alive(men)){if(from(x,z)>300)lose(w.gone);const f=men.filter(f=>!f.dead).sort((p,q)=>p.p.distanceTo(pl)-q.p.distanceTo(pl))[0];goal('Protect them',f.p);M.pips=[men.length-alive(men),men.length];yield}
  yield* thanks(ev)}})}
/** a shop or a spot on the pavement, near enough to be on your way */
function crime(){shops||=P.buildings.filter(b=>b.enter&&b.name&&!b.poly&&!b.special&&SHOPS.has(b.type));const ok=(x,z)=>{const d=from(x,z);return d>45&&d<(pl.fly||H.hero==='speed'?230:150)};
 if(Math.random()<.6){const c=shops.filter(b=>ok(...outside(b)));for(let k=0;k<8&&c.length;k++){const b=pick(c),[x,z]=outside(b);if(spot(x,z,2.6)&&spot(x,z,2.6))return robbery(b)}}
 for(let k=0;k<80;k++){const a=R(0,6.283),l=R(45,150),x=pl.x+Math.cos(a)*l,z=pl.z+Math.sin(a)*l;if(!P.onPier(x,z)&&!P.inFest(x,z)&&!inPark(x,z)&&(!P.blocks.some(b=>!b.site&&!b.polys&&x>b.pad[0]+1&&x<b.pad[2]-1&&z>b.pad[1]+1&&z<b.pad[3]-1)||P.buildings.some(b=>x>b.x0-1.4&&x<b.x1+1.4&&z>b.z0-1.4&&z<b.z1+1.4)))continue;
  if(inPark(x,z)&&!Pe.clearAt(x,z))continue;const q=spot(x,z,1.5),open=q&&!K.ray(x,q[1]+1,z,[0,1,0],12)&&[0,1,2,3].filter(k=>!K.ray(x,q[1]+1.1,z,[Math.cos(k*1.571),0,Math.sin(k*1.571)],9)).length>1;if(open)return trouble(q)}
 return null}

// ---- attacks on a district ----
/** crossings that leave room to fight: none under the sky rail or beside subway stairs, and two squares without traffic */
function crossings(){const o=[];for(const i of[0,2,3,4,7])for(let j=2;j<=P.NR-2;j++)if(j!==3&&j!==20&&P.aveAt(i,j-1)&&P.aveAt(i,j)&&K.inland(P.ax(i)+24,P.S[j].z)&&K.inland(P.ax(i)-24,P.S[j].z))o.push({x:P.ax(i),z:P.S[j].z,d:P.DNAME[P.districtAt(P.ax(i)+(i>3?-20:20),P.S[j].z+20)],at:P.AVE[i]+' and '+P.streetName(j),ave:i>1&&i<5&&Math.abs(j-3)>2&&Math.abs(j-20)>2});
 o.push({x:-484,z:302,d:'Lantern Pier',at:'the festival plaza'});return o}
const ENEMY=[{k:'raid',text:'War machines are attacking '},{k:'swarm',text:'Gun drones are attacking '},{k:'rift',text:'Something is tearing the air open at '},{k:'giant',text:'A Colossus is loose at '}];
let lastD='',lastK='';
function sky(ev,n,o={}){const L=[],taken=[];for(let i=0;i<n;i++){const q=spot(ev.site.x,ev.site.z,15,taken,2.4);if(!q)continue;const f=trooper(q[0],q[2],{y:q[1]+70+i*13,hp:4,site:ev.site,...o});f.v.y=-34;f.air=true;L.push(f)}return L}
function swarm(ev,n,o={}){return Array.from({length:n},(_,i)=>{const a=i/n*6.283+R(0,.6),r=R(6,13),x=ev.site.x+Math.cos(a)*r,z=ev.site.z+Math.sin(a)*r;return foe('drone',x,base(x,z)+R(2.3,3.6),z,{hp:3,R:1.1,rate:4.6,orbit:2.2,dmg:6,range:55,site:ev.site,...o})})}
/** the officer: half as tall again, hard to stagger, and slams the ground */
function captain(ev){const [f]=sky(ev,1,{hp:26,speed:4.2,dmg:9});if(!f)return null;const k=1.55;f.big=true;f.blow=15;f.m.scale.setScalar(k);f.eye=1.15*k;f.R=.7;f.dist=(X,Y,Z)=>Math.hypot(X-f.p.x,Y-clamp(Y,f.p.y+.4,f.p.y+1.75*k),Z-f.p.z)-.62;f.slam=4;return f}
function slam(f){if(f.dead||f.air||(f.slam-=Mi.tick)>0)return;const p=f.p,d=from(p.x,p.z);if(d>9){f.slam=.6;return}if(!f.up){/* a warning first */f.up=1;f.slam=.75;F.ring(p.x,p.y+.15,p.z,7.5,{c:[3,.5,.3],life:.7});return}f.up=0;f.slam=R(4.5,6.5);F.ring(p.x,p.y+.2,p.z,9,{c:[2.6,1.2,.6],life:.45});F.dust(p.x,p.y,p.z,2.4);B.blast(p.x,p.y+.4,p.z,7,11,{up:.8});Pe.scare(p.x,p.z,30,7);H.st.shake=Math.max(H.st.shake,.6);hooks.rumble(.9,.6,260);if(d<7.2&&pl.y<p.y+1.4&&!H.guard(p.x-pl.x,p.z-pl.z))Mi.hurt(16,p.x,p.z)}
function trails(L){for(const f of L)if(f.air&&f.v.y<-20&&!f.dead)F.streak([f.p.x,f.p.y+9,f.p.z],[f.p.x,f.p.y+1,f.p.z],{w:.5,c:[5,1.6,.5],life:.09,a:.7})}
function giant(ev){const s=ev.site,dir=pl.z<s.z?-1:1,z=s.z-dir*46,g=foe('colossus',s.x,base(s.x,z),z,{hp:14,R:4,dir});g.m.rotation.y=dir>0?Math.PI:0;g.eye=11*Mi.BIG;g.dist=(X,Y,Z)=>Math.hypot(X-g.p.x,Y-clamp(Y,g.p.y+1,g.p.y+14.5*Mi.BIG),Z-g.p.z)-3.6;
 /* cars are still the best answer, but every hero can bring it down */g.armour=(d,k)=>k==='heavy'?1.6:Math.min(.9,d*.13);g.onhit=d=>{if(d>=.6){if(!(g.stag>0))g.stag=d>1?1.3:.35;F.sparks(g.p.x,clamp(pl.y+1,g.p.y+2,g.p.y+20),g.p.z,1)}};return g}
function* fightAll(ev,L,text,each){const n=L.length;while(alive(L)){trails(L);each?.();const a=L.filter(f=>!f.dead),near=a.reduce((x,f)=>f.p.distanceTo(pl)<x.p.distanceTo(pl)?f:x);goal(text,from(ev.site.x,ev.site.z)>ev.site.r?ev.site:near.p);M.pips=n>1?[n-a.length,n]:null;clock(ev);yield}M.pips=null}
const clock=ev=>{ev.left-=Mi.tick;M.left=Math.max(0,ev.left);if(ev.left<=0)lose('The attackers pulled out of '+ev.name+' before you could finish them.')};
function* rest(ev,s,text=''){M.goal=text;M.mark=null;M.hp=Math.min(100,M.hp+30);yield* wait(s)}
function assault(c,e){const q=[c.x,base(c.x,c.z),c.z],L=strength();lastD=c.d;lastK=e.k;
 return open({kind:'attack',name:c.d,site:site(...q,75),won:c.d+' is safe.',*play(ev){const s=ev.site,n=L.size;M.big=c.d+' is under attack';hooks.rumble(.5,.9,500);M.leftName='';ev.left=lv===3?170:230;
  /* the first of them are there already, and it can be seen from far away */
  let first=[],g=null;/* the speedster has only fists against wisps, so fewer come at once */const calm=H.hero==='speed',rift=(hp,r,y,o={})=>{const f=foe('rift',s.x,q[1]+y,s.z,{hp,R:r,rate:calm?8:4.2,most:calm?2:n-1,site:s,...o});f.t=1.5;return f};
  if(e.k==='swarm')first=swarm(ev,n);else if(e.k==='rift')first=[rift(12,2.4,2.7)];else first=sky(ev,n);if(e.k==='giant')g=giant(ev);const walk=()=>{if(g&&!g.dead&&Math.abs(g.p.z-s.z)>50)g.dir=g.p.z>s.z?-1:1};
  let smoke=0,bang=2;while(from(s.x,s.z)>s.r||pl.y>s.y+120){goal(e.text+c.at,s);trails(first);walk();smoke-=Mi.tick;bang-=Mi.tick;const d=from(s.x,s.z);if(d<900){if(smoke<0){smoke=.28;F.puff(s.x+R(-5,5),s.y+3,s.z+R(-5,5),{n:3,v:2.5,dir:[5,17,1.5],life:10,size:13,grow:2.4,c:e.k==='rift'?[.2,.1,.32]:[.07,.065,.065],a:1,drag:.16})}
    if(bang<0){bang=R(1.6,4);const X=s.x+R(-14,14),Z=s.z+R(-14,14);if(d<260){F.boom(X,base(X,Z)+.4,Z,.9);B.blast(X,s.y+.4,Z,5,10,{up:.8});Pe.scare(s.x,s.z,60,3)}else F.puff(X,s.y+2,Z,{n:4,v:7,life:.4,size:7,c:[6,2.4,.6],a:.8,add:1})}}
   if(alive(first)<first.length)break;clock(ev);yield}
  // the fight
  ev.hot=true;ev.left=Math.max(ev.left,lv===3?240:270);M.leftName='';Pe.scare(s.x,s.z,70,0);
  if(e.k==='rift'){M.boss={f:first[0],name:'Rift'};yield* fightAll(ev,first,'Close the rift');M.boss=null;yield* rest(ev,1.6,'More are opening');
   const two=[-1,1].map(k=>foe('rift',s.x+k*7,q[1]+2.9,s.z+k*9,{hp:11,R:2.4,rate:calm?9:5,most:calm?2:n,site:s}));yield* fightAll(ev,two,'Close both rifts');yield* rest(ev,1.6);
   if(L.waves>2){M.big='The big one';H.st.shake=.8;const f=rift(34,4.2,3.9,{rate:calm?6:2.8,most:calm?3:n+1,pulse:true});M.boss={f,name:'Great Rift'};yield* fightAll(ev,[f],'Close the Great Rift');M.boss=null}for(const f of[...H.foes])if(f.kind==='wisp')f.hit(9)}
  else{yield* fightAll(ev,first,e.k==='swarm'?'Bring the drones down':'Fight them off',walk);
   if(L.waves>2){yield* rest(ev,1.5,'More are coming');const mix=[...sky(ev,e.k==='swarm'?2:n-1),...swarm(ev,e.k==='swarm'?n-1:2)];yield* fightAll(ev,mix,'Fight them off',walk)}
   yield* rest(ev,1.4);
   if(g){M.boss={f:g,name:'Colossus'};M.big='Bring it down';yield* fightAll(ev,[g],H.strong()||H.hero==='magic'||H.hero==='stretch'?'Throw cars at it, or hit it with everything':'Hit it with everything you have',walk);M.boss=null;M.mark=null;M.goal='';M.left=null;M.slow=.3;for(let i=0;i<5;i++){F.boom(g.p.x+R(-4,4),g.p.y+R(4,18),g.p.z+R(-3,3),2);H.st.shake=1;yield* wait(.09)}M.slow=1;hooks.rumble(1,1,700);yield* wait(2.2);F.inferno(g.p.x,g.p.y+1,g.p.z,.6);H.st.shake=1}
   else{const f=captain(ev);if(f){M.big='Their captain is here';M.boss={f,name:'Captain'};const help=L.size>5?sky(ev,2):[];yield* fightAll(ev,[f,...help],'Beat the captain',()=>slam(f));M.boss=null}}}
  M.left=null;M.goal='';M.mark=null;M.pips=null;M.big=c.d+' is safe';H.st.shake=Math.max(H.st.shake,.3);yield* wait(.8);Pe.cheer(pl.x,pl.z,60);yield* wait(3)}})}
function attack(o={}){let c=crossings().filter(c=>{const d=from(c.x,c.z);return o.d?c.d===o.d:d>170&&d<620&&c.d!==lastD});if(!c.length)return null;const d=pick([...new Set(c.map(q=>q.d))]);c=pick(c.filter(q=>q.d===d));const e=o.k?ENEMY.find(e=>e.k===o.k):pick(ENEMY.filter(e=>e.k!==lastK&&(e.k!=='giant'||c.ave&&lv>1)));return assault(c,e)}

// ---- when ----
/** start one now. kind 'crime' or 'attack', otherwise they take turns */
export function call(kind,o){if(M.on||M.ev||!free())return null;kind||=turn++%2?'crime':'attack';return(kind==='attack'?attack(o)||crime():crime()||attack(o))}
export function step(dt){Mi.stepLying(dt);const ev=M.ev;if(ev){ev.t+=dt;if(Sp.S.mode>1||pl.y>2400)Mi.stop();return}if(!lv)return;
 if(M.on){S.crime=Math.max(S.crime,45);S.attack=Math.max(S.attack,80);return}
 S.crime-=dt;S.attack-=dt;/* bodies are made one at a time beforehand, so nothing stutters when it starts */if(S.attack<20&&(n++%20)===0)Mi.stock('bot',strength().size)&&Mi.stock('drone',3);else if(S.crime<15&&n++%20===0)for(const k of LOOKS)if(!Mi.stock(k,2))break;
 if(S.attack<=0){if(!free()||!attack())S.attack=8}else if(S.crime<=0){if(!free()||!crime())S.crime=8}}
let n=0;
