// What happens in the city between missions: small crimes close by, and now and then an attack on a whole district.
// Nothing here is a duty. An event that is ignored ends by itself, and the player chooses how often they come.
// Each event is a generator that runs in missions.js, with the same enemies and the same rules.
import {result as scoreResult} from './music.js';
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
import * as Pr from './props.js';
import * as Sfx from './sound.js';
import * as W from './wilds.js';
import * as Th from './thugs.js';
import * as Ut from './utgar.js';
import * as Pol from './police.js';
import {FAST,node,ways} from './roads.js';
import {gar,meld,absorb,ash,smoulder} from './gar.js';
const {pl}=K,{M,R,wait,alive,lose,trooper,foe}=Mi,V=T.Vector3,pick=a=>a[Math.random()*a.length|0],from=(x,z)=>Math.hypot(pl.x-x,pl.z-z);
/** how much goes on, picked with a slider. Seconds between events [least, most], seconds before the first ones, how long a crime waits for a hero, how strong it is */
export const LEVELS=[{name:'Off'},
 {name:'Quiet',crime:[150,300],attack:[1300,1700],first:[90,800],wait:110,gang:2,waves:2,size:3},
 {name:'Standard',crime:[35,100],attack:[560,800],first:[30,300],wait:80,gang:3,waves:3,size:4},
 {name:'More',crime:[15,50],attack:[340,500],first:[15,200],wait:60,gang:3,waves:3,size:5},
 {name:'Intense',crime:[4,18],attack:[200,300],first:[6,100],wait:45,gang:4,waves:3,size:6}];
export const S={crime:0,attack:0,stopped:{crime:0,attack:0},last:null};
let lv=2,hooks={},turn=0;const stopped=S.stopped;
try{const q=localStorage.getItem('shc-crime'),old=localStorage.getItem('shc-events');/* the older setting had one step less */if(q!=null)lv=clamp(+q||0,0,4);else if(old!=null)lv=[0,1,2,4][+old]??2;Object.assign(stopped,JSON.parse(localStorage.getItem('shc-stopped')||'{}'))}catch{}
export const level=()=>lv;
const arm=()=>{const f=LEVELS[lv].first;if(f)[S.crime,S.attack]=f};
export function init(h){hooks=h;arm();/* the war machines are met first, so they are fetched first */setTimeout(()=>{W.load('mech').catch(()=>{});Th.load().catch(()=>{})},3000)}
export function set(n){lv=clamp(n|0,0,4);arm();if(!lv&&M.ev)Mi.stop();try{localStorage.setItem('shc-crime',lv)}catch{}}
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
function street(x,z){if(x<P.black.MID)return P.black.roadAt(x,z,14)?.n||P.DNAME[P.districtAt(x,z)];if(x>P.isle.MID){const [i,j]=P.isle.corner(x,z);return Math.abs(P.isle.BX[i]-x)<Math.abs(P.isle.S[j].z-z)?P.isle.AVE[i]:P.isle.streetName(j)}let i=0,j=0;for(let k=0;k<P.NA;k++)if(Math.abs(P.ax(k)-x)<Math.abs(P.ax(i)-x))i=k;for(let k=0;k<=P.NR;k++)if(Math.abs(P.S[k].z-z)<Math.abs(P.S[j].z-z))j=k;return Math.abs(P.ax(i)-x)<Math.abs(P.S[j].z-z)?P.AVE[i]:P.streetName(j)}
const inPark=(x,z)=>x>P.PARK.x0&&x<P.PARK.x1&&z>P.PARK.z0&&z<P.PARK.z1;
const placeName=(x,z)=>P.onPier(x,z)||P.inFest(x,z)?'at Lantern Pier':inPark(x,z)?'in Sentinel Park':'on '+street(x,z);

// ---- the frame around every event ----
/** o: {kind, name, site, won, play(ev)} */
function open(o){const ev={t:0,hot:false,cast:[],...o,play:()=>o.play(ev),
  close(){if(ev.cop&&!ev.cop.gone)Pr.dismiss(ev.cop);ev.cop=null;for(const p of ev.cast)Pe.letGo(p);ev.cast.length=0;const L=LEVELS[lv];if(L.crime){S.crime=Math.max(S.crime,R(...L.crime)*(ev.kind==='attack'?.6:1));if(ev.kind==='attack')S.attack=R(...L.attack);else S.attack=Math.max(S.attack,50)}},
  end(won,text){if(!won){if(text)hooks.toast(text);return}if(ev.kind==='attack')scoreResult(true);stopped[ev.kind]++;try{localStorage.setItem('shc-stopped',JSON.stringify(stopped))}catch{}const n=stopped[ev.kind];hooks.toast(ev.won+(ev.kind==='crime'?' Crimes stopped: ':' Attacks beaten: ')+n+'.');hooks.rumble(.3,.6,200)},
  /* no menu and no starting over: back on your feet a street away */
  knocked(){const s=ev.site,c=[];for(let i=0;i<P.NA;i++)for(let j=0;j<=P.NR;j++)if(P.interAt(i,j))for(const q of[-1,1])c.push([P.ax(i)+q*12.6,P.S[j].z+13]);const [x,z]=c.filter(q=>K.inland(q[0],q[1])).sort((a,b)=>Math.abs(Math.hypot(a[0]-s.x,a[1]-s.z)-85)-Math.abs(Math.hypot(b[0]-s.x,b[1]-s.z)-85))[0];hooks.drop(x,z,null,Math.atan2(s.x-x,-(s.z-z)));M.hurt=0;hooks.toast('Knocked down. Catch your breath and go back in.')}};
 S.last=ev;Mi.open(ev);return ev}
/** the police are after the Vigilante, with live rounds. h.over ends it, h.text is what the player reads then */
export function hunt(h){const ev=open({kind:'crime',c:'hunt',hunt:true,name:'Police',site:site(pl.x,pl.y,pl.z,70),won:'',*play(ev){ev.hot=true;M.big=h.mad?'Officer down':'Shots fired';for(;;){ev.site.set(pl.x,pl.y,pl.z);goal('Get away from the police',null);if(h.over)lose(h.text||'');yield}}}),up=ev.knocked;ev.knocked=()=>{up();h.over=true;h.text='The police shot you down. You got away with your life, a few streets on.'};return ev}
const goal=(t,m)=>{M.goal=t;M.mark=m};
const site=(x,y,z,r)=>Object.assign(new V(x,y,z),{r});

// ---- small crimes ----
const LOOKS=Th.GANG,MASKED=Th.GUNMEN;/* who brings what to which crime */const BRING={robbery:['gun','bat','knife','shotgun','heavy'],trouble:['bat','knife','fists','heavy','bat'],arson:['throw','throw','bat','throw','heavy'],shootout:['gun','shotgun','rifle','gun'],terror:['rifle','shield','rifle','shotgun','rifle','gun'],car:['shotgun','gun','bat']};
const bagM=[];function bag(){const g=new T.Mesh(new T.SphereGeometry(.17,14,10),bagM[0]||=new T.MeshStandardMaterial({color:'#4b4536',roughness:.95}));g.scale.set(.8,1.3,1.05);g.position.set(0,-.52,0);g.castShadow=true;return g}
function gang(ev,L,at,n,o={}){const list=[];for(let i=0;i<n;i++){const q=spot(at[0],at[1],o.r||2.6,L,1.15)||spot(at[0],at[1],7,L,.9);if(!q)continue;const looks=o.looks||LOOKS,bring=o.bring||BRING.trouble;let role=bring[(i+(o.k||0))%bring.length],look=looks[(i+(o.k0??=Math.random()*9|0))%looks.length];if(lv===1&&i%2&&!o.armed)role='fists';if(role==='heavy'&&!o.looks)look='brute';if(o.boss&&i===n-1){look='boss';role='shotgun'}const f=trooper(q[0],q[2],{y:q[1],look,human:true,fists:!o.armed&&(i%2===1||lv===1),hp:o.hp||4,dmg:5,blow:6,rate:3.2,speed:R(4.4,5.2),sees:R(11,15)});Th.equip(f,role);if(o.boss&&i===n-1){f.hp=f.max=13;f.big=true}f.calm=o.at||{x:at[0],z:at[1]};f.yaw=Math.atan2(f.calm.x-q[0],-(f.calm.z-q[2]));f.rest=R(.6,1.6);f.wake=()=>{for(const g of list)g.calm=null;ev.hot=true};list.push(f)}return list}
/** wait until the hero arrives; the criminals leave if nobody comes */
/** ends the event without a word once the hero is well away from it */
const left=(ev,d=300)=>{if(from(ev.site.x,ev.site.z)>d)lose('')};
function* unseen(ev,L,text,gone){let t=strength().wait;while(!ev.hot&&alive(L)===L.length){goal(text,ev.site);t-=Mi.tick;if(t<=0)lose(gone);left(ev);ev.each?.();yield}ev.hot=true}
function* thanks(ev){M.goal='';M.mark=null;M.pips=null;for(const p of ev.cast)if(p?.act){p.act.pose=9;p.act.at=pl}Pe.cheer(ev.site.x,ev.site.z,30);yield* wait(4.2)}
function robbery(b){const [x,z]=outside(b),y=base(x,z),d=OUT[b.dir],ev={},name=b.name,big=b.type==='bank';
 return open({kind:'crime',name:'Robbery',site:site(x,y,z,70),won:'The money is back at '+name+'.',*play(ev){const L=[[b.door[0]+d[0]*1.1,y,b.door[1]+d[1]*1.1]],n=strength().gang+(big?1:0),k=pick([0,1,2]);
  const keeper=Pe.cast(L[0][0],L[0][2],Math.atan2(d[0],-d[1]),3);if(keeper)ev.cast.push(keeper);
  const men=gang(ev,L,[x,z],n,{k,bring:BRING.robbery,r:3.4,at:{x:L[0][0],z:L[0][2]}});if(!men.length)lose('');const thief=men[men.length-1],sack=bag();thief.m.userData.J.al.fore.add(sack);
  /* the alarm over the door */let a=0;ev.each=()=>{a+=Mi.tick;if(from(x,z)<160&&a%1<.5)F.puff(b.door[0]+d[0]*.5,b.y+3.3,b.door[1]+d[1]*.5,{once:1,n:1,v:0,r:0,size:1.5,c:[5,.35,.2],a:.8,add:1})};
  try{hooks.rumble(.2,.4,140);Pe.scare(x,z,16,0);yield* unseen(ev,men,(big?'Bank robbery at ':'Robbery at ')+name,'The robbers at '+name+' got away.');
   let t=0;while(alive(men)){t+=Mi.tick;ev.each();if(!thief.dead&&!thief.run&&t>1.6){thief.run=6.6;thief.head=thief.yaw;M.big='He is running with the money'}
    if(thief.run&&!thief.dead){ev.site.set(thief.p.x,thief.p.y,thief.p.z);if(thief.p.distanceTo(pl)>150)ev.lostT=(ev.lostT||0)+Mi.tick;else ev.lostT=0;if(ev.lostT>12)lose('The thief got away with the money.')}
    if(from(ev.site.x,ev.site.z)>320)lose('The robbers got away.');
    const near=men.filter(f=>!f.dead).sort((p,q)=>p.p.distanceTo(pl)-q.p.distanceTo(pl))[0];goal(thief.run&&!thief.dead?'Catch the one with the money':'Stop the robbers',(thief.run&&!thief.dead?thief:near).p);M.pips=[men.length-alive(men),men.length];
    if(thief.dead&&!ev.paid){ev.paid=1;F.puff(thief.p.x,thief.p.y+1,thief.p.z,{n:36,v:4,dir:[0,3,0],life:2.4,size:.14,c:[.32,.5,.3],a:1,g:3,drag:1.6,shape:1,floor:thief.p.y+.03})}yield}
   ev.site.set(x,y,z);yield* thanks(ev)}finally{sack.removeFromParent();sack.geometry.dispose()}}})}
const TROUBLE=[{n:1,text:'Mugging',gone:'The muggers got away.',won:'Nobody gets mugged today.'},{n:2,text:'A gang is threatening people',gone:'The gang moved on.',won:'The gang will think twice.'},{n:1,text:'Someone needs help',gone:'The gang moved on.',won:'Safe and sound.'},{n:2,boss:1,text:'A gang boss is collecting money',gone:'The boss got the money and left.',won:'The boss will not be back.'}];
function trouble(q){const [x,y,z]=q,w=pick(TROUBLE);
 return open({kind:'crime',name:w.text,site:site(x,y,z,70),won:w.won,*play(ev){const L=[];for(let i=0;i<w.n;i++){const s=spot(x,z,.9+i,L,.8);if(s){const p=Pe.cast(s[0],s[2],R(0,6.28),3);if(p)ev.cast.push(p)}}
  const men=gang(ev,L,[x,z],strength().gang,{k:pick([0,1,2]),r:2.8,boss:w.boss});if(!men.length)lose('');yield* unseen(ev,men,w.text+' '+placeName(x,z),w.gone);
  while(alive(men)){if(from(x,z)>300)lose(w.gone);const f=men.filter(f=>!f.dead).sort((p,q)=>p.p.distanceTo(pl)-q.p.distanceTo(pl))[0];goal('Protect them',f.p);M.pips=[men.length-alive(men),men.length];yield}
  yield* thanks(ev)}})}
// ---- bigger crimes ----
/** the closest of them still standing */
const nearest=L=>L.filter(f=>!f.dead).reduce((a,f)=>!a||f.p.distanceTo(pl)<a.p.distanceTo(pl)?f:a,null);
/** stay next to a spot for some seconds: shut a bomb down, beat out a fire */
function* beside(ev,p,secs,text,each){let t=0;while(t<secs){const near=Math.hypot(pl.x-p.x,pl.z-p.z)<3.4&&Math.abs(pl.y-p.y)<3.5;t=near?t+Mi.tick:Math.max(0,t-Mi.tick*.5);goal(text,p);M.pips=[Math.min(100,Math.round(t/secs*100)),100];each?.(t/secs,near);left(ev);yield}M.pips=null}
/** gunmen hold people at a public place around a bomb that is ticking */
function terror(b){const [x,z]=outside(b),y=base(x,z),d=OUT[b.dir];
 return open({kind:'crime',name:'Terrorist attack',site:site(x,y,z,70),won:'Everyone at '+b.name+' is alive because of you.',*play(ev){
  const L=[],n=strength().gang+1,q=spot(x,z,1.4,L),out=[];if(!q)lose('');const c=ev.site.set(...q),bomb=foe('bomb',...q,{hp:1e9,R:.1});bomb.quiet=true;bomb.m.scale.setScalar(.72);
  for(let i=0;i<3;i++){const s=spot(c.x,c.z,3,L,1.1),p=s&&Pe.cast(s[0],s[2],Math.atan2(s[0]-c.x,-(s[2]-c.z)),3);if(p)ev.cast.push(p)}
  const men=gang(ev,L,[c.x,c.z],n,{looks:MASKED,bring:BRING.terror,armed:true,hp:5,r:6,at:{x:c.x,z:c.z}});if(!men.length)lose('');for(const f of men)f.sees=R(14,20);
  M.big='Terrorist attack';hooks.rumble(.5,.9,500);M.left=lv===4?80:100;M.leftName='bomb';Pe.scare(x,z,45,0);let beep=0,more=lv>1;
  const tick=()=>{M.left-=Mi.tick;if((beep-=Mi.tick)<0){beep=M.left<15?.3:1;Sfx.at('ui',c.x,c.y,c.z,.3,45,2)}if(M.left<=0){for(const p of ev.cast)Pe.letGo(p);ev.cast.length=0;H.explode(c.x,c.y+1,c.z,14,17,2);F.inferno(c.x,c.y,c.z,.6);const D=from(c.x,c.z);if(D<14&&!H.guard(c.x-pl.x,c.z-pl.z))Mi.hurt(clamp(60-D*3,15,55),c.x,c.z);lose('The bomb went off.')}};
  /* the bomb sets the time here */while(!ev.hot&&alive(men)===men.length){goal('Terrorist attack at '+b.name,c);tick();left(ev);yield}ev.hot=true;
  while(alive(men)){tick();left(ev);if(more&&alive(men)<=men.length/2){more=false;M.big='More of them';const a=gang(ev,out,[b.door[0]+d[0]*1.3,b.door[1]+d[1]*1.3],2,{looks:MASKED,bring:BRING.terror,k:3,armed:true,hp:5,r:3});for(const f of a)f.calm=null;men.push(...a)}
   goal('Stop the gunmen',nearest(men)?.p);M.pips=[men.length-alive(men),men.length];yield}
  M.pips=null;for(const p of ev.cast)p.act.pose=0;yield* beside(ev,bomb.p,2.6,'Stand by the bomb to shut it down',(k,near)=>{tick();if(near&&Math.random()<Mi.tick*14)F.sparks(c.x,c.y+.9,c.z,.25)});
  M.left=null;M.leftName='';F.ring(c.x,c.y+.4,c.z,6,{c:[.5,1.8,2],life:.5});hooks.rumble(.4,.7,160);yield* thanks(ev)}})}
/** somebody sets a shop on fire */
const flames=(p,k)=>{if(from(p.x,p.z)>230||Math.random()>Mi.tick*26)return;F.puff(p.x+R(-1.4,1.4),p.y+R(0,1.6),p.z+R(-1.4,1.4),{n:2,v:.5,dir:[0,2.6,0],r:.4,life:.8,size:1.25*k,grow:-.4,c:[3.4,1.15,.24],a:.42*k,add:.85,drag:.8});if(Math.random()<.45)F.puff(p.x,p.y+2.5,p.z,{n:1,v:.7,dir:[.6,4,.3],r:.8,life:5,size:2.4*k,grow:1.6,c:[.05,.05,.052],a:.55*k,drag:.3})};
function arson(b){const [x,z]=outside(b),y=base(x,z),d=OUT[b.dir];
 return open({kind:'crime',name:'Arson',site:site(x,y,z,70),won:b.name+' is still standing.',*play(ev){const L=[],f0=new V(b.door[0]+d[0]*.9,y,b.door[1]+d[1]*.9);L.push([f0.x,y,f0.z]);const men=gang(ev,L,[x+d[0],z+d[1]],strength().gang,{k:pick([0,1,3]),bring:BRING.arson,r:3.2,at:{x:f0.x,z:f0.z}});if(!men.length)lose('');
  let thr=1;ev.each=()=>{flames(f0,1);/* they keep throwing bottles at it */if((thr-=Mi.tick)<0&&!ev.hot){thr=R(1.6,3);const f=pick(men);F.streak([f.p.x,f.p.y+1.7,f.p.z],[f0.x,f0.y+2,f0.z],{w:.12,c:[5,2,.5],life:.25});F.puff(f0.x,f0.y+1.5,f0.z,{n:14,v:4,life:.6,size:1,c:[6,2.2,.5],a:.8,add:.9,drag:2})}};
  Pe.scare(x,z,20,0);yield* unseen(ev,men,'Arson at '+b.name,b.name+' burned out.');while(alive(men)){ev.each();left(ev);goal('Stop the arsonists',nearest(men)?.p);M.pips=[men.length-alive(men),men.length];yield}
  yield* beside(ev,f0,3,'Stand close and put the fire out',(k,near)=>{flames(f0,1-k*.8);if(near&&Math.random()<Mi.tick*12)F.puff(f0.x,f0.y+.6,f0.z,{n:3,v:2,dir:[0,1.5,0],r:1,life:1,size:1.2,c:[.8,.82,.85],a:.3,drag:1})});yield* thanks(ev)}})}
/** two gangs shoot at each other over the heads of everybody */
function shootout(q){const [x,y,z]=q;
 return open({kind:'crime',name:'Shootout',site:site(x,y,z,70),won:'Both gangs are off the street.',*play(ev){const L=[],n=Math.max(2,strength().gang-(lv<3?1:0));let A,B_;for(let i=0;i<16&&!(A&&B_);i++){const a=R(0,6.28),r=6.5;A=spot(x+Math.cos(a)*r,z+Math.sin(a)*r,1.2);B_=spot(x-Math.cos(a)*r,z-Math.sin(a)*r,1.2);if(A&&B_&&K.ray(A[0],A[1]+1.2,A[2],[(B_[0]-A[0])/13,0,(B_[2]-A[2])/13],12))A=null}if(!A||!B_)lose('');
  const one=gang(ev,L,[A[0],A[2]],n,{k:0,bring:BRING.shootout,armed:true,at:{x:B_[0],z:B_[2]}}),two=gang(ev,L,[B_[0],B_[2]],n,{k:1,bring:BRING.shootout,armed:true,at:{x:A[0],z:A[2]}}),men=[...one,...two];if(men.length<2)lose('');const wake=()=>{for(const f of men)f.calm=null;ev.hot=true};for(const f of men)f.wake=wake;
  let t=0;ev.each=()=>{if((t-=Mi.tick)>0||from(x,z)>220)return;t=R(.12,.5);const f=pick(men),o=pick(one.includes(f)?two:one);if(!o||!f.calm)return;const a=[f.p.x+Math.sin(f.yaw)*.8,f.p.y+1.4,f.p.z-Math.cos(f.yaw)*.8],e=[o.p.x+R(-1.6,1.6),o.p.y+R(.4,2.2),o.p.z+R(-1.6,1.6)];F.streak(a,e,{w:.06,c:[6,3,.8],life:.07});F.puff(...a,{n:2,v:.4,life:.08,size:.5,c:[7,3,.8],a:1,add:1});if(Math.random()<.4)F.sparks(...e,.3);Sfx.at('shot',...a,.3,110,R(.9,1.15))};
  Pe.scare(x,z,40,0);yield* unseen(ev,men,'Shootout '+placeName(x,z),'The gangs drove off.');while(alive(men)){left(ev);goal('Stop both gangs',nearest(men)?.p);M.pips=[men.length-alive(men),men.length];yield}yield* thanks(ev)}})}

// ---- the getaway car ----
const put=(m,q)=>{m.position.set(q.x,q.y,q.z);m.rotation.set(-q.p,q.h,0,'YXZ')};
function getaway(){let a=null;const L=[];for(const i of FAST)for(let j=1;j<P.NR;j++){const q=node(i,j);if(q){const d=from(q.x,q.z);if(d>60&&d<230&&ways(q).length>1)L.push(q)}}if(!L.length)return null;a=pick(L);const k=pick([0,1,2]),col=pick([[.02,.02,.024],[.16,.012,.012],[.03,.05,.1]]);
 return open({kind:'crime',name:'Getaway car',site:site(a.x,base(a.x,a.z),a.z,70),won:'They won’t get away this time.',*play(ev){
  let to=pick(ways(a)),was=a;const q={x:a.x,z:a.z,y:ev.site.y,h:Math.atan2(to.x-a.x,to.z-a.z),p:0,v:6},top=clamp(H.HERO[H.hero].run*.8,10,22),car=foe('getaway',q.x,q.y,q.z,{mesh:Pr.oneCar(k,col),hp:7,R:1.4,eye:.8});
  car.dist=(X,Y,Z)=>{const s=Math.sin(q.h),c=Math.cos(q.h),dx=X-q.x,dz=Z-q.z,u=dx*s+dz*c,w=dx*c-dz*s;return Math.hypot(Math.max(0,Math.abs(u)-2.4),Math.max(0,Math.abs(w)-1),Math.max(0,Math.abs(Y-q.y-.8)-.8))-.1};
  car.onhit=()=>{ev.hot=true;q.v*=.82;F.sparks(car.p.x,car.p.y+.9,car.p.z,.6)};const cop=Pr.squad(pick([0,1])),trail=[];ev.cop=cop;
  let t=0,left_=strength().wait+45,bump=0,crash=0,shot=2,sir=0;ev.pursuing=true;M.big='Getaway car';
  while(!car.dead){const dt=Mi.tick;t+=dt;left_-=dt;const D=from(q.x,q.z);if(D<45)ev.hot=true;if(left_<=0||D>380)lose(D>380?'':'The getaway car is gone.');
   /* which way at the next crossing: past the hero at first, later away from them */
   if(Math.hypot(to.x-q.x,to.z-q.z)<11){let o=ways(to).filter(n=>n.i!==was.i||n.j!==was.j);if(!o.length)o=[was];const want=ev.hot?120:35;o=o.map(n=>[Math.abs(from(n.x,n.z)-want)+R(0,45),n]).sort((a,b)=>a[0]-b[0]);was=to;to=o[0][1]}
   {const lx=to.x-was.x,lz=to.z-was.z,l=Math.hypot(lx,lz),u=clamp(((q.x-was.x)*lx+(q.z-was.z)*lz)/l+9,0,l),h=Math.atan2(was.x+lx/l*u-q.x,was.z+lz/l*u-q.z),e=Math.atan2(Math.sin(h-q.h),Math.cos(h-q.h));q.h+=clamp(e,-2.6*dt,2.6*dt);q.v+=(top*(1-.55*Math.min(1,Math.abs(e)/.7))-q.v)*(1-Math.exp(-dt*1.6));if(Math.abs(e)>.35&&D<120&&Math.random()<dt*20)F.dust(q.x,q.y,q.z,.35)}
   const s=Math.sin(q.h),c=Math.cos(q.h);q.x+=s*q.v*dt;q.z+=c*q.v*dt;q.y=base(q.x,q.z);q.p=Math.atan2(base(q.x+s*1.5,q.z+c*1.5)-base(q.x-s*1.5,q.z-c*1.5),3);car.p.set(q.x,q.y,q.z);car.v.set(s*q.v,0,c*q.v);ev.site.copy(car.p);put(car.m,q);
   /* a police car stays on their tail */trail.push({...q,t});while(trail.length>1&&trail[1].t<t-1.6)trail.shift();if(t>1.6&&cop&&!cop.gone){const o=trail[0];cop.pos=[o.x,o.y,o.z];cop.yaw=o.h;cop.pitch=o.p;cop.v=o.v}
   if((sir-=dt)<0){sir=5;Sfx.at('siren',q.x,q.y,q.z,.28,190)}
   /* whatever is in the way gets pushed aside */if((crash-=dt)<0&&D<200){crash=.12;B.blast(q.x+s*3.2,q.y+.5,q.z+c*3.2,1.7,6,{up:.35})}
   if((shot-=dt)<0){shot=R(2,3.4);if(D<42&&D>5){const dy=pl.y+1-q.y-1.2;if(!K.ray(q.x,q.y+1.9,q.z,[(pl.x-q.x)/D,dy/D,(pl.z-q.z)/D],D-1))Mi.shootAt({p:new V(q.x,q.y+1.6,q.z)},{speed:26,dmg:5})}}
   /* standing in the road: the strong ones stop it dead */bump-=dt;{const dx=pl.x-q.x,dz=pl.z-q.z,u=dx*s+dz*c,w=Math.abs(dx*c-dz*s);if(u>.5&&u<3.4&&w<1.5&&Math.abs(pl.y-q.y)<1.5&&bump<0&&q.v>4){bump=1.5;H.st.shake=.8;hooks.rumble(1,.8,300);if(H.strong()){M.big='Stopped cold';car.hit(99,'heavy')}else if(!H.guard(q.x-pl.x,q.z-pl.z)){Mi.hurt(16,q.x,q.z);q.v*=.5}else{car.hit(3,'shield');q.v*=.3}}}
   goal(ev.hot?'Stop the getaway car':'Getaway car '+placeName(q.x,q.z),car.p);M.boss=ev.hot?{f:car,name:'Getaway car'}:null;yield}
  // it is a wreck now, and can be picked up like any other car
  ev.pursuing=false;M.boss=null;ev.hot=true;const wreck=(m,o,k,v,col)=>{const w=B.spareCar({geo:m.geometry,mat:m.material,col:new T.Color(...col),k,x:o.x,y:o.y+.05,z:o.z,r:o.h});w.v.set(Math.sin(o.h)*v,1,Math.cos(o.h)*v);return w},w=wreck(car.m,q,k,Math.min(q.v*.5,5),col);w.smoke=9;w.w.y=R(-.8,.8);if(cop&&!cop.gone&&t>1.6)Pol.arrive(cop,trail[0],w.p);else if(cop&&!cop.gone)Pr.dismiss(cop);ev.cop=null;
  yield* wait(.7);const x=w.p.x,z=w.p.z,L2=[[x,0,z]],men=gang(ev,L2,[x,z],Math.min(3,strength().gang),{r:4.5,armed:true,k,bring:BRING.car});for(const f of men)f.calm=null;ev.site.set(x,base(x,z),z);
  while(alive(men)){left(ev);goal('They are out of the car',nearest(men)?.p);M.pips=[men.length-alive(men),men.length];yield}yield* thanks(ev)}})}

// ---- something that does not belong here ----
/** where they stand when it begins, r metres round the spot; a tear in the air if somebody can see it */
function ringOf(ev,n,r0,r1,make){const L=[],taken=[];for(let i=0;i<n;i++){let q=null;for(let k=0;k<30&&!q;k++){const a=i/n*6.283+R(-.5,.5)+k*.7,d=R(r0,r1),t=spot(ev.site.x+Math.cos(a)*d,ev.site.z+Math.sin(a)*d,2.5,taken,2.2);if(t)q=t}if(!q)continue;const f=make(q,i);if(f){f.site=ev.site;L.push(f);if(from(q[0],q[2])<190)W.tear(q[0],q[1],q[2],Math.min(5,f.H?f.H*.5:1.6))}}return L}
const pack=(ev,n,o={})=>ringOf(ev,n,5,13,(q,i)=>W.wolf(...q,{...o})),flock=(ev,n,o={})=>ringOf(ev,n,3,11,(q,i)=>W.hunter(q[0],q[1]+R(7,12),q[2],{...o})),raiders=(ev,n,o={})=>ringOf(ev,n,5,12,(q,i)=>W.troll(...q,{arms:['club','axe','spear'][i%3],rise:0,...o})),machines=(ev,n)=>ringOf(ev,n,3,9,(q,i)=>Th.machine(q[0],q[2],{y:q[1],hp:4,role:['bat','gun','shield','knife'][i%4]})),ogres=(ev,n,o={})=>ringOf(ev,n,8,14,(q,i)=>gar(...q,{hp:12,rise:1.1+i*.35,moves:i%3===2?['claw','stomp','spit']:['claw','stomp'],...o}));
const LOOSE=[{k:'wolf',n:3,make:pack,text:'Giant wolves are hunting ',won:'The wolves are gone.'},{k:'hunter',n:2,make:flock,text:'Winged hunters are diving ',won:'The sky is clear again.'},{k:'troll',n:2,make:raiders,text:'Trolls are smashing things ',won:'The trolls are beaten.'},{k:'mech',n:3,make:machines,text:'War machines are marching ',won:'Scrap metal.'}];let lastLoose='';
function loose(q,k){const [x,y,z]=q,w=k?LOOSE.find(w=>w.k===k):pick(LOOSE.filter(w=>w.k!==lastLoose&&W.has(w.k)));if(!w||!W.has(w.k))return null;lastLoose=w.k;return open({kind:'crime',name:w.text+placeName(x,z),site:site(x,y,z,60),won:w.won,*play(ev){const L=w.make(ev,Math.max(1,w.n+(lv>3?1:lv<2?-1:0)));if(!L.length)lose('');if(w.k!=='mech')Sfx.at({wolf:'howl',hunter:'screech',troll:'roar'}[w.k],x,y+4,z,.9,320);Pe.scare(x,z,45,6);let t=strength().wait+20;
  while(alive(L)){if(!ev.hot){t-=Mi.tick;if(alive(L)<L.length||from(x,z)<24)ev.hot=true;if(t<=0)lose('They moved on.');if(Math.random()<Mi.tick*.5)Pe.scare(x,z,30,6)}left(ev);goal(ev.hot?'Beat them':w.text+placeName(x,z),nearest(L).p);M.pips=[L.length-alive(L),L.length];yield}yield* thanks(ev)}})}

// ---- which crime, and where ----
const PUBLIC=new Set(['bank','hotel','museum','library','cityhall','hospital','press','tower','glasstower','gallery','electronics','arcade','diner','office']);let halls=null;
const doorstep=(L,ok,r)=>{const c=L.filter(b=>ok(...outside(b)));for(let k=0;k<8&&c.length;k++){const b=pick(c),[x,z]=outside(b);if(spot(x,z,r)&&spot(x,z,r))return b}return null};
/** a spot on the pavement or in the park */
function corner(){for(let k=0;k<80;k++){const a=R(0,6.283),l=R(45,150),x=pl.x+Math.cos(a)*l,z=pl.z+Math.sin(a)*l;if(!P.onPier(x,z)&&!P.inFest(x,z)&&!inPark(x,z)&&(!P.blocks.some(b=>!b.site&&!b.polys&&x>b.pad[0]+1&&x<b.pad[2]-1&&z>b.pad[1]+1&&z<b.pad[3]-1)||P.buildings.some(b=>x>b.x0-1.4&&x<b.x1+1.4&&z>b.z0-1.4&&z<b.z1+1.4)))continue;
  if(inPark(x,z)&&!Pe.clearAt(x,z))continue;const q=spot(x,z,1.5),open=q&&!K.ray(x,q[1]+1,z,[0,1,0],12)&&[0,1,2,3].filter(k=>!K.ray(x,q[1]+1.1,z,[Math.cos(k*1.571),0,Math.sin(k*1.571)],9)).length>1;if(open)return q}return null}
/** kind: how often it is drawn, and how it starts */
const CRIMES={robbery:[3,ok=>{const b=doorstep(shops,ok,2.6);return b&&robbery(b)}],trouble:[3,()=>{const q=corner();return q&&trouble(q)}],getaway:[2,()=>getaway()],arson:[1.6,ok=>{const b=doorstep(shops,ok,2.6);return b&&arson(b)}],shootout:[1.6,()=>{const q=corner();return q&&shootout(q)}],loose:[2.6,o=>{const q=corner();return q&&loose(q,o.k)}],terror:[1.6,ok=>{const b=doorstep(halls,ok,3);return b&&terror(b)}]};
const lately=[];
/** draws a crime at random, near enough to be on your way. The last two kinds do not come again at once */
function crime(o={}){shops||=P.buildings.filter(b=>b.enter&&b.name&&!b.poly&&!b.special&&SHOPS.has(b.type));halls||=P.buildings.filter(b=>b.enter&&b.name&&!b.poly&&b.door&&PUBLIC.has(b.type));const ok=(x,z)=>{const d=from(x,z);return d>45&&d<(pl.fly||H.hero==='speed'?230:150)};
 let L=Object.keys(CRIMES).filter(k=>o.c?k===o.c:!lately.includes(k));while(L.length){let r=Math.random()*L.reduce((s,k)=>s+CRIMES[k][0],0),k=L.find(k=>(r-=CRIMES[k][0])<0)||L[0];const e=CRIMES[k][1](k==='loose'?o:ok);if(e){e.c=k;lately.push(k);if(lately.length>2)lately.shift();return e}L=L.filter(q=>q!==k)}
 return o.c||!lately.length?null:(lately.length=0,crime(o))}

// ---- attacks on a district ----
/** crossings that leave room to fight: none under the sky rail or beside subway stairs, and two squares without traffic */
function crossings(){const o=[];for(const i of[0,2,3,4,7])for(let j=2;j<=P.NR-2;j++)if(j!==3&&j!==20&&P.aveAt(i,j-1)&&P.aveAt(i,j)&&K.inland(P.ax(i)+24,P.S[j].z)&&K.inland(P.ax(i)-24,P.S[j].z))o.push({x:P.ax(i),z:P.S[j].z,d:P.DNAME[P.districtAt(P.ax(i)+(i>3?-20:20),P.S[j].z+20)],at:P.AVE[i]+' and '+P.streetName(j),ave:i>1&&i<5&&Math.abs(j-3)>2&&Math.abs(j-20)>2});const J=P.isle;for(let i=1;i<J.NB;i++)for(let j=1;j<J.NR;j++)o.push({x:J.BX[i],z:J.S[j].z,d:P.DNAME[P.districtAt(J.BX[i]+(i>3?-20:20),J.S[j].z+20)],at:J.AVE[i]+' and '+J.streetName(j),ave:j===J.MAIN});
 o.push({x:-484,z:302,d:'Lantern Pier',at:'the festival plaza'});return o}
const ENEMY=[{k:'raid',text:'War machines are attacking '},{k:'swarm',text:'Gun drones are attacking '},{k:'rift',text:'Something is tearing the air open at '},{k:'giant',text:'A Colossus is loose at '},
 {k:'wolves',need:'wolf',n:6,text:'A wolf pack is hunting at '},{k:'hunters',need:'hunter',n:5,text:'Winged hunters are circling over '},{k:'trolls',need:'troll',n:6,text:'Trolls are raiding '},{k:'worm',need:'worm',n:2,text:'Something is moving under the street at '},{k:'utgar',need:'utgar',text:'The Ut-Gar are climbing out of the ground at '}];
const CREATURE=new Set(['wolves','hunters','trolls','worm','utgar']),has=e=>!e.need||(e.need==='utgar'?Ut.ready():W.has(e.need)),fetch_=e=>!e.need?Promise.resolve():e.need==='utgar'?Ut.load():W.load(e.need);
let lastD='';const lastK=[];
function sky(ev,n,o={}){const L=[],taken=[];for(let i=0;i<n;i++){const q=spot(ev.site.x,ev.site.z,15,taken,2.4);if(!q)continue;const f=Th.machine(q[0],q[2],{y:q[1]+70+i*13,hp:4,site:ev.site,role:['bat','gun','knife','shield','bat','gun'][(i+(ev.mix??=Math.random()*4|0))%6],...o});f.v.y=-34;f.air=true;L.push(f)}return L}
function swarm(ev,n,o={}){return Array.from({length:n},(_,i)=>{const a=i/n*6.283+R(0,.6),r=R(6,13),x=ev.site.x+Math.cos(a)*r,z=ev.site.z+Math.sin(a)*r;return foe('drone',x,base(x,z)+R(2.3,3.6),z,{hp:3,R:1.1,rate:4.6,orbit:2.2,dmg:6,range:55,site:ev.site,...o})})}
/** the officer: half as tall again, hard to stagger, and slams the ground */
function captain(ev){const [f]=sky(ev,1,{hp:26,role:'heavy',dmg:9});if(!f)return null;const k=1.55;f.big=true;f.blow=15;f.m.scale.setScalar(k);f.eye=1.15*k;f.R=.7;f.dist=(X,Y,Z)=>Math.hypot(X-f.p.x,Y-clamp(Y,f.p.y+.4,f.p.y+1.75*k),Z-f.p.z)-.62;f.slam=4;return f}
function slam(f){if(f.dead||f.air||(f.slam-=Mi.tick)>0)return;const p=f.p,d=from(p.x,p.z);if(d>9){f.slam=.6;return}if(!f.up){/* a warning first */f.up=1;f.slam=.75;F.ring(p.x,p.y+.15,p.z,7.5,{c:[3,.5,.3],life:.7});return}f.up=0;f.slam=R(4.5,6.5);F.ring(p.x,p.y+.2,p.z,9,{c:[2.6,1.2,.6],life:.45});F.dust(p.x,p.y,p.z,2.4);B.blast(p.x,p.y+.4,p.z,7,11,{up:.8});Pe.scare(p.x,p.z,30,7);H.st.shake=Math.max(H.st.shake,.6);hooks.rumble(.9,.6,260);if(d<7.2&&pl.y<p.y+1.4&&!H.guard(p.x-pl.x,p.z-pl.z))Mi.hurt(16,p.x,p.z)}
function trails(L){for(const f of L)if(f.air&&f.v.y<-20&&!f.dead)F.streak([f.p.x,f.p.y+9,f.p.z],[f.p.x,f.p.y+1,f.p.z],{w:.5,c:[5,1.6,.5],life:.09,a:.7})}
function giant(ev){const s=ev.site,dir=pl.z<s.z?-1:1,z=s.z-dir*46,g=foe('colossus',s.x,base(s.x,z),z,{hp:14,R:4,dir});g.m.rotation.y=dir>0?Math.PI:0;g.eye=11*Mi.BIG;g.dist=(X,Y,Z)=>Math.hypot(X-g.p.x,Y-clamp(Y,g.p.y+1,g.p.y+14.5*Mi.BIG),Z-g.p.z)-3.6;
 /* cars are still the best answer, but every hero can bring it down */g.armour=(d,k)=>k==='heavy'?1.6:Math.min(.9,d*.13);g.onhit=d=>{if(d>=.6){if(!(g.stag>0))g.stag=d>1?1.3:.35;F.sparks(g.p.x,clamp(pl.y+1,g.p.y+2,g.p.y+20),g.p.z,1)}};return g}
function* fightAll(ev,L,text,each){const n=L.length;while(alive(L)){trails(L);each?.();const a=L.filter(f=>!f.dead),near=a.reduce((x,f)=>f.p.distanceTo(pl)<x.p.distanceTo(pl)?f:x);goal(text,from(ev.site.x,ev.site.z)>ev.site.r?ev.site:near.p);M.pips=n>1?[n-a.length,n]:null;clock(ev);yield}M.pips=null}
const clock=ev=>{ev.left-=Mi.tick;M.left=Math.max(0,ev.left);if(ev.left<=0)lose('The attackers pulled out of '+ev.name+' before you could finish them.')};
function* rest(ev,s,text=''){M.goal=text;M.mark=null;M.hp=Math.min(100,M.hp+30);yield* wait(s)}
function assault(c,e){const q=[c.x,base(c.x,c.z),c.z],L=strength();lastD=c.d;lastK.push(e.k);if(lastK.length>4)lastK.shift();
 return open({kind:'attack',name:c.d,site:site(...q,75),won:c.d+' is safe.',*play(ev){const s=ev.site,n=L.size;M.big=c.d+' is under attack';hooks.rumble(.5,.9,500);M.leftName='';ev.left=lv===4?170:230;
  if(CREATURE.has(e.k)){yield* creatures(ev,e,c,L);return}
  /* the first of them are there already, and it can be seen from far away */
  let first=[],g=null;/* the speedster has only fists against wisps, so fewer come at once */const calm=H.hero==='speed',rift=(hp,r,y,o={})=>{const f=foe('rift',s.x,q[1]+y,s.z,{hp,R:r,rate:calm?8:4.2,most:calm?2:n-1,site:s,...o});f.t=1.5;return f};
  if(e.k==='swarm')first=swarm(ev,n);else if(e.k==='rift')first=[rift(12,2.4,2.7)];else first=sky(ev,n);if(e.k==='giant')g=giant(ev);const walk=()=>{if(g&&!g.dead&&Math.abs(g.p.z-s.z)>50)g.dir=g.p.z>s.z?-1:1};
  let smoke=0,bang=2;while(from(s.x,s.z)>s.r||pl.y>s.y+120){goal(e.text+c.at,s);trails(first);walk();smoke-=Mi.tick;bang-=Mi.tick;const d=from(s.x,s.z);if(d<900){if(smoke<0){smoke=.28;F.puff(s.x+R(-5,5),s.y+3,s.z+R(-5,5),{n:3,v:2.5,dir:[5,17,1.5],life:10,size:13,grow:2.4,c:e.k==='rift'?[.2,.1,.32]:[.07,.065,.065],a:1,drag:.16})}
    if(bang<0){bang=R(1.6,4);const X=s.x+R(-14,14),Z=s.z+R(-14,14);if(d<260){F.boom(X,base(X,Z)+.4,Z,.9);B.blast(X,s.y+.4,Z,5,10,{up:.8});Pe.scare(s.x,s.z,60,3)}else F.puff(X,s.y+2,Z,{n:4,v:7,life:.4,size:7,c:[6,2.4,.6],a:.8,add:1})}}
   if(alive(first)<first.length&&from(s.x,s.z)<300)break;if(!alive(first))break;clock(ev);yield}
  // the fight
  ev.hot=true;ev.left=Math.max(ev.left,lv===4?240:270);M.leftName='';Pe.scare(s.x,s.z,70,0);
  if(e.k==='rift'){M.boss={f:first[0],name:'Rift'};yield* fightAll(ev,first,'Close the rift');M.boss=null;yield* rest(ev,1.6,'More are opening');
   const two=[-1,1].map(k=>foe('rift',s.x+k*7,q[1]+2.9,s.z+k*9,{hp:11,R:2.4,rate:calm?9:5,most:calm?2:n,site:s}));yield* fightAll(ev,two,'Close both rifts');yield* rest(ev,1.6);
   if(L.waves>2){M.big='The big one';H.st.shake=.8;const f=rift(34,4.2,3.9,{rate:calm?6:2.8,most:calm?3:n+1,pulse:true});M.boss={f,name:'Great Rift'};yield* fightAll(ev,[f],'Close the Great Rift');M.boss=null}for(const f of[...H.foes])if(f.kind==='wisp')f.hit(9)}
  else{yield* fightAll(ev,first,e.k==='swarm'?'Bring the drones down':'Fight them off',walk);
   if(L.waves>2){yield* rest(ev,1.5,'More are coming');const mix=[...sky(ev,e.k==='swarm'?2:n-1),...swarm(ev,e.k==='swarm'?n-1:2)];yield* fightAll(ev,mix,'Fight them off',walk)}
   yield* rest(ev,1.4);
   if(g){M.boss={f:g,name:'Colossus'};M.big='Bring it down';yield* fightAll(ev,[g],H.strong()||H.hero==='magic'||H.hero==='stretch'?'Throw cars at it, or hit it with everything':'Hit it with everything you have',walk);M.boss=null;M.mark=null;M.goal='';M.left=null;M.slow=.3;for(let i=0;i<5;i++){F.boom(g.p.x+R(-4,4),g.p.y+R(4,18),g.p.z+R(-3,3),2);H.st.shake=1;yield* wait(.09)}M.slow=1;hooks.rumble(1,1,700);yield* wait(2.2);F.inferno(g.p.x,g.p.y+1,g.p.z,.6);H.st.shake=1}
   else{const f=captain(ev);if(f){M.big='Their captain is here';M.boss={f,name:'Captain'};const help=L.size>5?sky(ev,2):[];yield* fightAll(ev,[f,...help],'Beat the captain',()=>slam(f));M.boss=null}}}
  M.left=null;M.goal='';M.mark=null;M.pips=null;M.big=c.d+' is safe';H.st.shake=Math.max(H.st.shake,.3);yield* wait(.8);Pe.cheer(pl.x,pl.z,60);yield* wait(3)}})}
/** wolves, hunters, trolls, the lindworm, the Ut-Gar: each attack has a beginning, a middle and somebody who leads it */
function* creatures(ev,e,c,L){const s=ev.site,n=L.size,k=e.k,three=L.waves>2;let ok=has(e),bad=0;if(!ok)fetch_(e).then(()=>{ok=true},()=>{bad=1});while(!ok){if(bad)lose('');goal(e.text+c.at,s);clock(ev);yield}
 const cry={wolves:'howl',hunters:'screech',trolls:'roar',worm:'roar',utgar:'roar'}[k];if(k==='utgar')ash.length=0;
 let first=k==='wolves'?pack(ev,n):k==='hunters'?flock(ev,Math.max(2,n-1)):k==='trolls'?raiders(ev,Math.max(2,n-1)):k==='utgar'?ogres(ev,Math.max(2,n-2)):[W.worm(s.x,s.y,s.z,{size:1.1,hp:26,site:s})];if(!first.length)lose('');
 let smoke=0,yell=1;while(from(s.x,s.z)>s.r||pl.y>s.y+120){goal(e.text+c.at,s);clock(ev);smoke-=Mi.tick;yell-=Mi.tick;const d=from(s.x,s.z);if(smoke<0&&d<900){smoke=.28;F.puff(s.x+R(-5,5),s.y+3,s.z+R(-5,5),{n:3,v:2.5,dir:[5,17,1.5],life:10,size:13,grow:2.4,c:k==='utgar'?[.16,.05,.03]:[.10,.14,.17],a:1,drag:.16})}if(yell<0){yell=R(4,8);Sfx.at(cry,s.x,s.y+5,s.z,.9,520,R(.8,1));Pe.scare(s.x,s.z,60,3)}if(alive(first)<first.length&&from(s.x,s.z)<300)break;if(!alive(first))break;yield}
 ev.hot=true;ev.left=Math.max(ev.left,lv===4?270:310);Pe.scare(s.x,s.z,70,0);const each=()=>{if(k==='utgar')smoulder(Mi.tick)},lead=function*(f,name,text,rest_=[]){M.boss={f,name};M.big=name;yield* fightAll(ev,[f,...rest_],text,each);M.boss=null};
 if(k==='wolves'){yield* fightAll(ev,first,'Beat the pack',each);yield* rest(ev,1.4,'Something answers the howl');if(three){yield* fightAll(ev,pack(ev,n+1),'Beat the pack',each);yield* rest(ev,1.4)}const [a]=pack(ev,1,{alpha:true}),h=[];if(a){W.howl(a);a.pack=()=>h.push(...pack(ev,Math.max(1,n-2)));yield* lead(a,'The alpha','Beat the alpha',pack(ev,1));yield* fightAll(ev,h,'Beat the last of them',each)}}
 if(k==='hunters'){yield* fightAll(ev,first,'Bring the hunters down',each);yield* rest(ev,1.4,'More wings');if(three){yield* fightAll(ev,flock(ev,n),'Bring the hunters down',each);yield* rest(ev,1.4)}const [a]=flock(ev,1,{boss:true});if(a)yield* lead(a,'The pack hunter','Hit it when it lands',flock(ev,1))}
 if(k==='trolls'){yield* fightAll(ev,first,'Stop the raid',each);yield* rest(ev,1.4,'Bigger ones');if(three){yield* fightAll(ev,[...raiders(ev,1,{big:true,arms:'club'}),...raiders(ev,Math.max(2,n-2))],'Stop the raid',each);yield* rest(ev,1.4)}const [a]=raiders(ev,1,{big:true,arms:'axe',H:6.4,hp:46,speed:5.4,tint:[.72,.62,.60],moves:['sweep','stomp','slam','charge']});if(a){a.armour=d=>d*.8;yield* lead(a,'The war leader','Beat the war leader',raiders(ev,1))}}
 if(k==='worm'){yield* fightAll(ev,first,'Hit it when it stands up',each);yield* rest(ev,1.6,'The street is still shaking');if(three){yield* fightAll(ev,[-1,1].map(q=>W.worm(s.x+q*14,s.y,s.z+q*9,{size:.95,hp:20,site:s,leaps:q>0?2:0})),'There are two of them',each);yield* rest(ev,1.6)}const a=W.worm(s.x,s.y,s.z-24,{size:1.6,hp:64,dmg:17,site:s});yield* lead(a,'The lindworm','Hit it when it stands up')}
 if(k==='utgar'){yield* fightAll(ev,first,'Bring the Ut-Gar down',each);yield* rest(ev,1.4,'The ash is moving');if(three){yield* fightAll(ev,ogres(ev,n-1),'Bring the Ut-Gar down',each)}
  /* they were never many. They were pieces */M.goal='';M.mark=null;M.big='They are melting together';const m=meld([s.x,s.y,s.z],ash.slice(-8),()=>Mi.tick,{hp:120,moves:['sweep','slam','charge','spit'],speed:6,site:s,boss:(d,k_,q)=>{const f=big;if(d>5&&f.wind>.25){f.act=null;f.wind=0;f.rest=.7}}});let big=null,r;while(!(r=m.next()).done){clock(ev);yield}big=r.value;ash.length=0;big.armour=(d,k_)=>k_==='heavy'?d*2.2:d*.85;let late=[],called=false;M.boss={f:big,name:'Ut-Gar, many in one'};
  while(!big.dead||alive(late)){if(!called&&big.hp<big.max*.5&&!big.dead){called=true;M.big='It is calling more';late=ogres(ev,2,{hp:9});for(const q of late){q.goal={get x(){return big.p.x},get z(){return big.p.z},get r(){return big.r+q.r+1}};q.arrived=()=>{if(big.dead||q.dead)return;absorb(q,big);big.hp=Math.min(big.max,big.hp+14)}}}
   if(big.dead){M.boss=null;for(const q of late)q.goal=null}const a=[big,...late].filter(f=>!f.dead);if(a.length){goal(alive(late)&&!big.dead?'Do not let the others reach it':'Bring it down',a[a.length-1].p)}clock(ev);yield}M.boss=null;ash.length=0}
 M.left=null;M.goal='';M.mark=null;M.pips=null;M.big=c.d+' is safe';yield* wait(1);Pe.cheer(pl.x,pl.z,60);yield* wait(3)}
/** which attack comes next is settled beforehand, so that its bodies can be fetched and made in time */
const draw=()=>pick(ENEMY.filter(e=>!lastK.includes(e.k)&&(e.k!=='giant'||lv>1)));
function attack(o={}){let c=crossings().filter(c=>{const d=from(c.x,c.z);return o.d?c.d===o.d:d>170&&d<620&&c.d!==lastD});if(!c.length)return null;const d=pick([...new Set(c.map(q=>q.d))]);c=pick(c.filter(q=>q.d===d));let e=o.k?ENEMY.find(e=>e.k===o.k):S.next||draw();if(!o.k)S.next=null;if(!o.k&&e.k==='giant'&&!c.ave)e=ENEMY[0];return assault(c,e)}

// ---- when ----
/** start one now. kind 'crime' or 'attack', otherwise they take turns */
export function call(kind,o){if(M.on||M.ev||!free())return null;kind||=turn++%2?'crime':'attack';return(kind==='attack'?attack(o)||crime():crime(o)||attack(o))}
export function step(dt){Mi.stepLying(dt);Th.step(dt);W.mend(dt);const ev=M.ev;if(ev){ev.t+=dt;if(!ev.realm&&(Sp.S.mode>1||pl.y>2400))Mi.stop();return}if(!lv)return;
 if(M.on){S.crime=Math.max(S.crime,45);S.attack=Math.max(S.attack,80);return}
 S.crime-=dt;S.attack-=dt;/* bodies are made one at a time beforehand, so nothing stutters when it starts */if(++n%20===0){const e=S.next||=S.attack<60?draw():null;if(e&&S.attack<45){if(!has(e))fetch_(e).catch(()=>{});else if(!e.need)W.stock('mech',strength().size+1)&&W.warm('mech');else if(e.need!=='utgar')W.stock(e.need,Math.min(e.n,strength().size+1))&&W.warm(e.need)}if(S.crime<25&&!Th.stock()){}else if(Th.ready()&&!e&&Th.warm(),!e)/* one more kind of creature for the small events, fetched while nothing else is going on */for(const k of['mech','wolf','hunter','troll'])if(!W.has(k)){if(S.idle!==k){S.idle=k;W.load(k).catch(()=>{})}break}else if(!W.stock(k,k==='troll'||k==='hunter'?2:3))break;else W.warm(k)}
 if(S.attack<=0){if(!free()||!attack())S.attack=8}else if(S.crime<=0){if(!free()||!crime())S.crime=8}}
let n=0;
