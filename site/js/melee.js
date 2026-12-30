import * as Sfx from './sound.js';
// Fighting hand to hand: four-hit combos for every hero, charged fists for the magic one.
// A move has a length, the moments it lands, a reach, and what it does to whoever is in the way.
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import {scare} from './people.js';
import {hand,act,joints} from './figure.js';
import {foes,hero,st} from './heroes.js';
import * as Th from './thor.js';
import * as Fr from './freya.js';
import * as Od from './odin.js';
import * as Hl from './hela.js';
import * as Lk from './loki.js';
import * as Rp from './reaper.js';
import * as We from './weather.js';
import * as Fd from './field.js';
const {pl}=K,V=[1.6,.75,3.6];
// n pose, d seconds, at when it lands (share of d), dmg, f push, up lift, max heaviest thing it moves, fin last of the four
export const SETS={
 power:[{n:'jab',d:.27,at:[.45],dmg:1.3,f:8,up:.3},{n:'cross',d:.29,at:[.45],dmg:1.5,f:10,up:.3},{n:'upper',d:.36,at:[.5],dmg:1.9,f:9,up:1.3},{n:'hay',d:.56,at:[.5],dmg:4.6,f:18,up:.45,fin:1}],
 vigil:[{n:'jab',d:.24,at:[.45],dmg:.9,f:4,up:.3,max:130},{n:'elbow',d:.27,at:[.5],dmg:1.1,f:4,up:.3,max:130},{n:'knee',d:.31,at:[.5],dmg:1.3,f:5,up:.6,max:130},{n:'round',d:.5,at:[.55],dmg:2.8,f:8,up:.5,max:320,fin:1}],
 speed:[{n:'armada',d:.40,at:[.3,.58],dmg:.95,f:4,up:.35,max:200,r:1.5},{n:'compasso',d:.42,at:[.34,.64],dmg:1.0,f:5,up:.5,max:200,r:1.6},{n:'martelo',d:.38,at:[.2,.42,.64],dmg:.7,f:4,up:.4,max:200},{n:'heli',d:.62,at:[.26,.46,.66],dmg:1.15,f:11,up:.9,max:1600,r:1.8,fin:1}],
 stretch:[{n:'jab',el:'punch',d:.32,at:[.42],dmg:1.3,f:9,up:.3,reach:3.2,r:1.4,max:500},{n:'cross',el:'whip',d:.46,at:[.36,.58],dmg:.85,f:6,up:.5,reach:2.3,r:2.9,max:200},{n:'hay',el:'blade',d:.44,at:[.5],dmg:2.3,f:8,up:.4,reach:1.7,r:2.2,max:320},{n:'slam',el:'hammer',d:.68,at:[.56],dmg:4.4,f:15,up:1,wide:4.4,reach:2.7,fin:1}],
 thor:[{n:'jab',d:.29,at:[.45],dmg:1.8,f:11,up:.35},{n:'cross',d:.31,at:[.45],dmg:2.1,f:14,up:.35},{n:'upper',d:.38,at:[.5],dmg:2.7,f:12,up:1.5},{n:'clap',d:.66,at:[.52],dmg:5.6,f:21,up:.9,wide:6.4,fin:1}],
 hammer:[{n:'hamA',d:.34,at:[.5],dmg:2.6,f:16,up:.4,reach:1.5,r:1.6},{n:'hamB',d:.35,at:[.5],dmg:2.9,f:18,up:.4,reach:1.5,r:1.7},{n:'hamU',d:.42,at:[.52],dmg:3.6,f:15,up:1.8,reach:1.4,r:1.5},{n:'hamS',d:.74,at:[.55],dmg:7.4,f:25,up:1,wide:7.2,reach:1.5,fin:1}],
 freya:[{n:'bowA',d:.32,at:[.5],dmg:1.6,f:10,up:.35,reach:1.45,r:1.6},{n:'bowB',d:.33,at:[.5],dmg:1.8,f:12,up:.35,reach:1.45,r:1.7},{n:'round',d:.42,at:[.55],dmg:2.1,f:12,up:.9,r:1.5},{n:'bowS',d:.7,at:[.55],dmg:5,f:19,up:.8,wide:5.4,reach:1.2,fin:1}],
 odin:[{n:'odA',d:.34,at:[.5],dmg:4.2,f:19,up:.35,reach:2.2,r:1.5},{n:'odB',d:.36,at:[.5],dmg:4.6,f:21,up:.4,reach:1.8,r:2.2},{n:'odU',d:.42,at:[.52],dmg:5.6,f:18,up:1.9,reach:1.7,r:1.9},{n:'odS',d:.74,at:[.55],dmg:12,f:28,up:1.1,wide:9,reach:1.6,fin:1}],
 hela:[{n:'cross',d:.30,at:[.45],dmg:2.2,f:12,up:.35},{n:'back',d:.31,at:[.45],dmg:2.4,f:14,up:.4,r:1.5},{n:'round',d:.42,at:[.55],dmg:3,f:13,up:1.1,r:1.6},{n:'slam',d:.66,at:[.55],dmg:6,f:21,up:.9,wide:6.4,fin:1}],
 /* as the reaper, with the scythe */reaper:[{n:'rpA',d:.62,at:[.46],dmg:6.5,f:20,up:.5,reach:5,r:5.4},{n:'rpB',d:.60,at:[.46],dmg:7,f:22,up:.5,reach:5,r:5.6},{n:'rpU',d:.66,at:[.48],dmg:8,f:20,up:2,reach:4.6,r:5},{n:'rpS',d:.95,at:[.54],dmg:16,f:30,up:1.2,wide:11,reach:5.5,fin:1}],
 loki:[{n:'jab',d:.25,at:[.45],dmg:1.9,f:7,up:.3,r:1.35},{n:'cross',d:.26,at:[.45],dmg:2.1,f:8,up:.35,r:1.4},{n:'back',d:.29,at:[.45],dmg:2.4,f:10,up:.5,r:1.5},{n:'armada',d:.56,at:[.3,.58],dmg:2.9,f:15,up:.8,wide:3.2,fin:1}],
 /* as a creature: teeth, claws, paws, a club, a coil */wolf:[{n:'wfA',d:.34,at:[.5],dmg:2.9,f:7,up:.3,reach:1.5,r:1.5},{n:'wfB',d:.34,at:[.5],dmg:3.1,f:8,up:.3,reach:1.5,r:1.5},{n:'wfC',d:.48,at:[.52],dmg:3.4,f:13,up:.6,reach:1.6,r:1.9},{n:'wfL',d:.62,at:[.55],dmg:6,f:17,up:.9,reach:1.6,r:2.3,fin:1}],
 troll:[{n:'tlA',d:.62,at:[.5],dmg:5.5,f:18,up:.5,reach:2.6,r:2.8},{n:'tlB',d:.66,at:[.5],dmg:6,f:22,up:.6,reach:2.6,r:3.4},{n:'tlC',d:.66,at:[.5],dmg:6.5,f:24,up:.7,reach:2.8,r:3.4},{n:'tlS',d:.95,at:[.55],dmg:12,f:27,up:1.2,wide:8.5,reach:3.2,fin:1}],
 hunter:[{n:'huA',d:.38,at:[.5],dmg:2.9,f:9,up:.4,reach:1.6,r:1.8},{n:'huB',d:.38,at:[.5],dmg:3.1,f:10,up:.4,reach:1.6,r:1.8},{n:'huC',d:.55,at:[.5],dmg:2.4,f:24,up:.9,reach:2.6,r:3.8},{n:'huD',d:.68,at:[.58],dmg:6.5,f:18,up:.9,wide:4.2,reach:1.8,fin:1}],
 worm:[{n:'woA',d:.56,at:[.5],dmg:5.5,f:14,up:.4,reach:4.2,r:2.6},{n:'woB',d:.56,at:[.5],dmg:5.8,f:15,up:.4,reach:4.2,r:2.6},{n:'woC',d:.66,at:[.5],dmg:5.5,f:24,up:.9,reach:3.6,r:4.8},{n:'woS',d:.92,at:[.55],dmg:11,f:26,up:1.2,wide:8,reach:4.4,fin:1}],
 magic:[{n:'palm',d:.29,at:[.45],dmg:1.2,f:6,up:.4,max:400},{n:'back',d:.3,at:[.45],dmg:1.2,f:6,up:.4,max:400},{n:'upper',d:.34,at:[.5],dmg:1.6,f:7,up:1.2,max:400},{n:'slam',d:.56,at:[.55],dmg:3.2,f:11,up:.9,wide:4.6,fin:1}]};
const AIR={n:'cross',d:.3,at:[.45],dmg:2.6,f:5,up:1.6,r:1.6,air:1};
const REACH={loki:16,wolf:22,troll:12,hunter:30,worm:20,hela:17,reaper:26,odin:17,freya:16,thor:17,power:15,speed:26,vigil:6.5,magic:8,stretch:10},RUSH={loki:52,wolf:62,troll:22,hunter:70,worm:46,hela:58,reaper:46,odin:52,freya:48,thor:75,power:52,speed:170,vigil:17,magic:26,stretch:20};
/** what the screen shows: hits in a row, and how full the charge is */
export const combo={n:0,t:0,charge:0};
const heavy=()=>hero==='power'&&Fd.S.on,winds=()=>hero==='odin'&&Od.inHand()||hero==='magic'||hero==='stretch'||hero==='thor'||heavy(),BLU=[.9,2,4.6],HOT=[3.2,1.3,.25],BLUE=[1.5,2.9,7],GOLD=[3.4,1.7,.35],DEAD=[.45,3.2,1.4],form=()=>hero==='hela'&&Hl.reaper()||hero==='loki'&&!!Lk.form(),who=()=>hero==='loki'?Lk.form()||hero:form()?'reaper':hero,GRN=[.5,4.2,1.3],RUNE=[.55,2.3,4.6],tint=()=>hero==='power'?BLU:hero==='odin'?RUNE:hero==='stretch'?HOT:hero==='thor'?BLUE:hero==='freya'?GOLD:hero==='hela'?DEAD:hero==='loki'?GRN:V;
let A=null,chain=0,rest=0,next=false,hooks=null,prev=null;
export const busy=()=>!!A;
/** things to hit that are nobody's enemy, such as the bag in Blackline's hideout: like a foe {p,eye,dist,hit}, but without sparks */
export const targets=[];
export function init(h){hooks=h}
export function reset(){A=null;chain=0;next=false;act.m=null;combo.charge=0}
const able=()=>!pl.ride&&!st.hold&&!st.climb&&!st.zip&&!st.hoist&&!pl.swim;
export function press(){if(!able())return;if(A){next=true;return}begin()}
/** one blow of its own, such as the leap of a wolf. m.far: how far off it looks for somebody, m.v: how fast it gets there */
export function special(m){if(!able()||A)return false;begin(m);return true}
/** the enemy you mean: close, and roughly where you are facing or looking */
function pick(range){let best=null,b=1e9;for(const f of targets.length?[...foes,...targets]:foes){if(f.dead||f.quiet)continue;const c=mid(f),dx=c[0]-pl.x,dy=c[1]-pl.y-1,dz=c[2]-pl.z,d=f.dist(pl.x,pl.y+1,pl.z);if(d>range)continue;if(hero!=='power'&&hero!=='thor'&&hero!=='magic'&&!(form()&&pl.fly)&&Math.abs(dy)>(form()?6:3.4))continue;const a=Math.atan2(dx,-dz),e=Math.abs(Math.atan2(Math.sin(a-pl.yaw),Math.cos(a-pl.yaw)));if(e>1.25&&d>2.6)continue;const w=d+e*4;if(w<b){b=w;best=f}}return best}
const mid=f=>[f.p.x,f.H?clamp(pl.y+(f.H>15&&heavy()?4.5:1),f.p.y+.9,f.p.y+f.H*(f.H>15?.66:.88)):f.kind==='colossus'?clamp(pl.y+1,f.p.y+3,f.p.y+20):f.p.y+(f.eye||0),f.p.z];
function begin(m,k=0){m||=SETS[hero==='thor'&&Th.inHand()?'hammer':hero==='odin'&&!Od.inHand()?'power':who()][chain];chain=m.fin?0:m.air?3:(chain+1)%4;const free=!pl.up&&!pl.indoor&&!pl.under;A={m,t:0,i:0,k,f:pick(free?m.far||REACH[who()]*(k?1.5:1):2.5)};if(!A.f)pl.face=pl.yaw;else if(A.f.H>15&&heavy()&&!pl.fly&&!pl.up){/* nobody wins by punching its toes: he goes up its front as he hits */pl.fly=true;pl.ground=false}prev=null;hooks.rumble(.1,.2,50)}
/** one frame. held: is the button down. Returns where to rush to, or null */
export function step(dt,held){combo.t-=dt;if(combo.t<=0)combo.n=0;act.m=null;
 if(!able()){reset();return null}
 if(!A){combo.charge=0;if(chain&&(rest+=dt)>.6)chain=0;return null}
 rest=0;
 if(A.wait!=null){/* the magic hero gathers power in both fists */A.wait+=dt;const c=combo.charge=clamp(A.wait/1.25,0,1);act.m={n:'charge',u:c};pl.face=pl.yaw;for(const s of hero==='stretch'?[]:[-1,1]){const h=hand(s);F.puff(h.x,h.y,h.z,{n:2,v:.4,r:.03,life:.12,size:.16+.3*c,c:tint().map(v=>v*(1+c)),a:.9,add:1});if(hero==='thor'){if(Math.random()<dt*(10+34*c)){const a=Math.random()*6.283,r=.5+c*1.1;We.jag(()=>hand(s),[h.x+Math.cos(a)*r,h.y+(Math.random()-.4)*r,h.z+Math.sin(a)*r],{w:.007+.007*c,br:2,life:.16,re:.06,rough:.17,halo:.5})}}else if(Math.random()<dt*(20+60*c)){const a=Math.random()*6.283,r=.7+Math.random()*.7,x=h.x+Math.cos(a)*r,y=h.y+(Math.random()-.5)*1.4,z=h.z+Math.sin(a)*r;F.streak([x,y,z],[lerp(x,h.x,.5),lerp(y,h.y,.5),lerp(z,h.z,.5)],{w:.025,c:tint(),life:.09,a:.8})}}
  if(c>=1&&!A.full){A.full=1;F.ring(pl.x,pl.y+.1,pl.z,3.4,{c:tint().map(v=>v*.6),life:.4});hooks.rumble(.3,.8,160)}else if(c>.3)hooks.rumble(c*.12,c*.25,60);
  if(!held){if(hero==='odin'&&c>=1&&Od.ride_()){A=null;combo.charge=0;return null}begin(hero==='power'?{n:'hay',d:.5,at:[.4],dmg:3+8*c,f:13+12*c,up:.6,max:1e9,wide:2+1.5*c,reach:1.35,fin:1,charged:c}:hero==='odin'?{n:'odS',d:.6,at:[.45],dmg:9+13*c,f:20+12*c,up:.9,max:1e9,wide:6+5*c,reach:1.8,fin:1,charged:c}:hero==='stretch'?{n:'hay',el:'mega',d:.55,at:[.45],dmg:2.5+7*c,f:10+10*c,up:.6,max:c>.5?1e9:500,wide:2+2.6*c,reach:2.6+4*c,fin:1,charged:c}:hero==='thor'?{n:Th.inHand()?'hamA':'cross',d:.5,at:[.4],dmg:(4+9*c)*(Th.inHand()?1.3:1),f:14+13*c,up:.6,max:1e9,wide:3+4*c,fin:1,charged:c}:{n:'cross',d:.5,at:[.4],dmg:2.5+7*c,f:10+9*c,up:.5,max:c>.5?1e9:400,wide:2.6+3.4*c,fin:1,charged:c},c)}return null}
 const m=A.m;A.t+=dt;const u=A.t/m.d,f=A.f&&!A.f.dead?A.f:null;act.m={n:m.n,u:Math.min(u,1),i:A.i,at:m.at,el:m.el,c:m.charged,reach:f&&m.reach?clamp(f.dist(pl.x,pl.y+1,pl.z)-.3,.6,m.reach):m.reach,ty:f?mid(f)[1]:null};
 if(f){const c=mid(f);pl.face=Math.atan2(c[0]-pl.x,-(c[2]-pl.z))}
 // leave a trace of the fist or foot in the air
 if(u<.95&&hero!=='stretch'&&!form()){const kick=['round','kicks','spin','knee','armada','compasso','martelo','heli'].includes(m.n),L=joints();for(const s of m.n==='heli'?[-1,1]:kick?[1]:m.n.startsWith('ham')||m.n.startsWith('od')?[1]:m.n.startsWith('bow')?[-1]:m.n==='slam'||m.n==='clap'||m.n==='flurry'?[-1,1]:[m.n==='jab'||m.n==='back'||m.n==='upper'?-1:1]){let h;if(kick){const q=m.n==='knee'||m.n==='heli'&&s<0?L.ll:L.lr;q.shin.updateWorldMatrix(true,false);h=hand(1).set(0,-.42,0).applyMatrix4(q.shin.matrixWorld)}else h=m.n.startsWith('ham')?Th.reach():m.n.startsWith('od')?Od.tip():m.n.startsWith('bow')?Fr.tip():hand(s);const o=prev?.[s];if(o&&Math.hypot(o[0]-h.x,o[1]-h.y,o[2]-h.z)<(hero==='odin'?3.6:2.6))F.streak(o,[h.x,h.y,h.z],{w:hero==='speed'?.11:hero==='freya'?.09:hero==='magic'?.15:hero==='thor'?.12:.07,c:hero==='speed'?[2.2,.62,.06]:hero==='magic'?V:hero==='thor'?BLUE:hero==='freya'?GOLD:hero==='odin'?RUNE:hero==='hela'?DEAD:hero==='loki'?GRN:[.75,.75,.8],a:m.n.startsWith('ham')?.4:hero==='vigil'?.25:hero==='power'||hero==='hela'?.45:.8,life:hero==='speed'?.2:.12});(prev||={})[s]=[h.x,h.y,h.z];if(hero==='magic'||hero==='thor')F.puff(h.x,h.y,h.z,{n:2,v:.5,life:.16,size:.12+.16*(m.charged||0),c:tint(),a:.6,add:1})}}
 while(A.i<m.at.length&&u>=m.at[A.i]){strike(m,A.i===m.at.length-1,f);A.i++}
 let go=null;if(f&&A.i<1){const c=mid(f),left=Math.max(.02,m.d*m.at[0]-A.t),d=f.dist(pl.x,pl.y+1,pl.z)-(m.reach?m.reach*.8:.75);if(d>.05){let x=c[0]-pl.x,y=c[1]-(f.kind==='soldier'?1.15:1)-pl.y,z=c[2]-pl.z;const l=Math.hypot(x,y,z)||1,V_=m.v||RUSH[who()],v=Math.min(V_,d/left);go=[x/l*v,y/l*v,z/l*v];/* wait for the rush to arrive */if(d>V_*left)A.t-=dt*.8;if((A.r=(A.r||0)+dt)>.7)A.f=null}else go=[0,0,0]}
 if(u>=1){const auto=held&&!winds();if(next||auto){next=false;/* the upgrade: after the launcher he goes up after them */begin(heavy()&&Fd.S.upgrade==='air'&&m.n==='upper'&&f?.air?AIR:undefined)}else if(held&&winds()&&!m.charged){A={m,wait:0};chain=0}else A=null;rest=0}
 return go}
/** the last blow of a combo sends them into the next one, if somebody stands roughly that way */
function bowl(q,d){let b=null,w=.75;for(const o of foes){if(o===q||o.dead||o.quiet||o.kind!=='soldier'&&!o.H&&!o.brain)continue;const x=o.p.x-q.p.x,z=o.p.z-q.p.z,l=Math.hypot(x,z);if(l<1||l>(o.H?24:15))continue;const a=Math.acos(clamp((x*d[0]+z*d[2])/l,-1,1));if(a<w){w=a;b=[x/l,0,z/l]}}return b||d}
function strike(m,last,f){const dir=[Math.sin(pl.face),0,-Math.cos(pl.face)],rc=m.n==='clap'?.2:m.reach||1.05,x=pl.x+dir[0]*rc,y=pl.y+1.1,z=pl.z+dir[2]*rc,fin=m.fin&&last;let n=0,at=null,soft=false;const R=m.wide||m.r||1.15;
 for(const q of[...foes]){if(q.dead)continue;const d=q.dist(x,y,z);if(d>R&&!(q===f&&d<2))continue;const c=mid(q),ax=c[0]-pl.x,az=c[2]-pl.z,l=Math.hypot(ax,az)||1;let d1=[ax/l,0,az/l];if(fin&&heavy())d1=bowl(q,d1);if(form()&&q.plate>0)/* no riot shield holds against the scythe */q.plate=.1;q.hit(m.dmg*(hero==='odin'?Od.might(q):hero==='loki'?Lk.might():1),'punch',{dir:d1,f:m.f,up:m.up,fin,heavy:m.charged||form()});if(hero==='hela'&&(fin||form()))Hl.reap(q);Fd.gain(Fd.TUNE.hit*(fin?2:1));n++;at=[lerp(c[0],pl.x,.35),lerp(c[1],pl.y+1.2,.3),lerp(c[2],pl.z,.35)]}
 for(const q of targets){const d=q.dist(x,y,z);if(d>R&&!(q===f&&d<2))continue;q.hit(m.dmg,'punch',{dir,f:m.f,fin});n++;soft=!at}
 {const k=B.heard({kind:'punch',x,y,z,R,dir,fin});if(k){n+=k;at||=[x,y,z]}}
 if(!pl.up&&!pl.indoor&&!pl.under){const k=B.blast(x+dir[0]*.6,pl.y+1,z+dir[2]*.6,m.wide?m.wide*.85:hero==='power'||hero==='thor'||hero==='freya'||hero==='odin'||(hero==='hela'||hero==='loki')&&!form()?2.7:m.r||1.9,m.f,{dir:m.wide?null:dir,up:m.up,max:m.max});if(k&&!at)at=[x+dir[0]*.7,y,z+dir[2]*.7];n+=k;scare(x,z,n?22:9,m.wide&&fin?3:0,pl.y)}
 Sfx.cue(hero==='stretch'?'rubber':'air',.22,hero==='speed'?1.65:fin?.75:1);
 if(n){Sfx.cue('hit'+combo.n%3,fin?.63:.49,fin?.76:1);
 if(hero==='thor'&&Th.inHand()||hero==='odin'&&Od.inHand())Sfx.cue('metal',.24,.8);
 if(hero==='magic')Sfx.cue('magic',.13,1.65);
 combo.n+=n;combo.t=2.4;st.slow=fin?.1:Math.min(st.slow,.45);st.shake=Math.max(st.shake,fin?.5:hero==='speed'?.12:.22);hooks.rumble(fin?1:.5,fin?.8:.5,fin?240:90);if(!soft){const c=hero==='thor'?[2.4,4,8]:hero==='odin'?[1.2,3.6,6.4]:hero==='freya'?[4.4,2.4,.6]:hero==='magic'?[2.4,1.1,5]:hero==='hela'?[.9,4.4,2]:hero==='loki'?[1,4.8,1.6]:hero==='stretch'?[4,1.8,.5]:hero==='speed'?[3,1.7,.8]:[3.4,2.6,1.7];F.puff(...at,{n:fin?12:6,v:fin?9:5,life:.2,size:fin?.11:.08,c,a:.7,add:1,drag:4});F.puff(...at,{n:1,v:0,life:.08,size:fin?.45:.28,c:c.map(v=>v*.4),a:.6,add:1});F.sparks(...at,fin?.7:.3,[dir[0]*5,2,dir[2]*5])}}
 if(fin&&hero==='thor'){const k=m.charged==null?.9:.5+.8*m.charged;if(m.charged!=null){for(let i=0;i<3+4*m.charged;i++)We.jag([x,y,z],[x+dir[0]*(5+9*m.charged)+(Math.random()-.5)*5,y+(Math.random()-.3)*2,z+dir[2]*(5+9*m.charged)+(Math.random()-.5)*5],{w:.024,br:4,life:.28,re:.1,rough:.13});if(m.charged>.85&&f&&!pl.up&&!pl.indoor&&!pl.under)We.bolt(...mid(f),{k:1})}if(m.n==='hamS'){const X=pl.x+dir[0]*1.5,Z=pl.z+dir[2]*1.5;if(!pl.up&&!pl.indoor&&!pl.under)We.bolt(X,pl.y+.1,Z,{k:.9});if(pl.ground)F.chips(X,pl.y+.2,Z,1.8,[.22,.21,.2],pl.y)}Th.thunder(m.charged==null?pl.x+dir[0]*(m.n==='hamS'?1.5:.7):x,y,m.charged==null?pl.z+dir[2]*(m.n==='hamS'?1.5:.7):z,k);st.shake=Math.max(st.shake,.55)}
 if(fin&&hero==='freya')Fr.wave(x,pl.y,z);if(fin&&hero==='odin')Od.wave(x,pl.y,z);if(fin&&hero==='hela')Hl.wave(x,pl.y,z);if(hero==='loki'){if(fin)Lk.wave(x,pl.y,z);Lk.blow(m,n,x,y,z,fin)}
 if(fin){const c=hero==='hela'?[.14,1.5,.7]:hero==='loki'?[.14,1.7,.45]:hero==='odin'?[.2,1,2.4]:hero==='freya'?[2,.95,.18]:hero==='thor'?[1.3,2.4,5]:hero==='magic'?[1.6,.75,3.4]:hero==='stretch'?[2,.85,.2]:hero==='speed'?[1.7,.7,.15]:[1.4,1.3,1.1];if(m.wide){F.ring(x,pl.y+.15,z,m.wide*1.7,{c,life:.45});F.puff(x,pl.y+.6,z,{n:14+26*(m.charged||0),v:9,life:.5,size:.22,c:tint(),a:.7,add:1,drag:3});if(m.charged>.6){F.ring(x+dir[0],y,z+dir[2],5,{rx:Math.PI/2,ry:-pl.face,c,life:.35});F.boom(x+dir[0]*1.4,y,z+dir[2]*1.4,.35);st.shake=.7}}else if(hero==='power'||n&&!soft)F.ring(x+dir[0]*.5,y,z+dir[2]*.5,hero==='power'?3:1.8,{rx:Math.PI/2,ry:-pl.face,c,life:.3,a:.5});if(hero==='power'&&pl.ground)F.dust(pl.x,pl.y,pl.z,.8)}}
