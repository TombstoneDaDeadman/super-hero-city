// Atlas's opening, the first scene: the robbery of the Harbor Trust Bank. Three men come in like customers, and then they turn on everybody: people on the
// ground, the guard's gun, the drawers, the vault. It ends with them running for the door; from there opening.js goes on. Nobody plays them, it is only watched.
// The hall is bankhall.js, the words are in opening-data.js. Places are metres of the hall: u along the front, w in from the door.
import * as T from 'three';
import {lerp,C} from './util.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as F from './fx.js';
import * as Pe from './people.js';
import * as Mi from './missions.js';
import * as Mv from './foemoves.js';
import * as Th from './thugs.js';
import * as Sfx from './sound.js';
import {guardKit} from './police.js';
import {SAY} from './opening-data.js';
import {talker,shot,man,run,sm,wrap} from './stage.js';
import {V,reset,AT} from './bankhall.js';
const {M,group}=Mi,say=talker(SAY),R=(a,b)=>a+Math.random()*(b-a);
// ---- who is in the bank that morning ----
Object.assign(Th.WHO,{
 guard:{near:['head_m','m_shirt','m_jeans','s_dress','hand_m'],top:['#7f8b96'],leg:['#171b24'],cloth:2,mask:0,bw:1.10,crop:1,kit:guardKit},
 manager:{near:['head_m','m_suit','m_jeans','s_dress','hand_m','h_part','glasses'],top:['#23262e'],leg:['#1d2027'],cloth:2,mask:0,bw:1.03},
 teller:{near:['head_f','f_blouse','f_jeans','s_dress','hand_f','h_bun'],top:['#c9d3cf'],leg:['#1d2230'],cloth:2,mask:0,bw:1.0,f:1},
 clerk:{near:['head_f','f_blazer','f_jeans','s_dress','hand_f','h_bob'],top:['#2c4a40'],leg:['#1d2230'],cloth:2,mask:0,bw:1.0,f:1},
 cust1:{near:['head_f','f_coat','f_jeans','s_fboot','hand_f','h_wavy'],top:['#7a4a34','#4a5a6a'],mask:0,bw:1.0,f:1},
 cust2:{near:['head_m','m_coat','m_jeans','s_dress','hand_m','h_short','beard'],top:['#4a4438','#39424c'],mask:0,bw:1.02},
 cust3:{near:['head_f','f_sweater','f_jeans','s_fsneak','hand_f','h_pony'],top:['#8a3a44','#5a6a8a'],mask:0,bw:1.0,f:1},
 cust4:{near:['head_m','m_shirt','m_jeans','s_sneak','hand_m','h_curl'],top:['#5a7a8a','#8a8f6a'],mask:0,bw:1.04}});
/* the four, who look the same through the whole chapter; the first also without what he pulls over his face */
{const C1=C,look=(top,leg,skin,o={})=>({top:C1(top),leg:C1(leg),skin:C1(skin),hair:C1('#1a1310'),acc:C1('#8d8f92'),face:.8,age:.35,...o}),r1={mask:2,bw:1.08,top:['#fff'],sd:.437,look:look('#2c3326','#15171c','#a8714d')};
Object.assign(Th.WHO,{rob1:{...r1,near:['head_m','m_hoodie','m_jeans','s_boot','hand_m']},rob1c:{...r1,mask:0,near:['head_m','m_hoodie','m_jeans','s_boot','hand_m','h_short','beard']},
 rob2:{near:['head_m','m_hoodie','m_jeans','s_sneak','hand_m','h_short'],top:['#fff'],mask:1,bw:1.02,sd:.713,look:look('#4a1a1a','#1d2432','#8a5a3c')},rob3:{near:['head_m','m_puffer','m_jeans','s_sneak','hand_m','h_cap'],top:['#fff'],mask:1,bw:1.0,sd:.291,look:look('#22283a','#23252b','#c08a66')},rob4:{near:['head_m','m_puffer','m_jeans','s_boot','hand_m','h_beanie','beard'],top:['#fff'],mask:0,bw:1.06,sd:.862,look:look('#3a2c22','#191b20','#b57f5a')}})}
/* the poses it takes, as in foemoves.js */Object.assign(Mv.GUARD,{idle:[.10,-.10,.25,.10,.10,.25,.05,-.08,-.05,-.08,.0,0,0,0,0],carry:[.06,-.08,.12,.10,.10,.35,.05,-.08,-.05,-.08,.02,0,.04,0,0],roof:[1.9,.05,.9,2.72,.02,.25,.25,-.25,-.2,-.25,-.10,.10,0,0,0],sweep:[.35,-.25,.9,1.42,.0,.15,.25,-.3,-.2,-.25,.06,.25,0,0,0],
 back:[.25,-.15,.6,1.15,.0,.85,.2,-.25,-.15,-.2,.05,.2,0,0,0],give:[2.35,-.45,.9,.35,.18,.9,.06,-.1,-.05,-.1,.04,0,0,0,0],wheel:[1.25,-.16,.55,1.25,.16,.55,.25,-.3,-.2,-.25,.16,0,0,.04,0],till:[.55,-.05,.95,.55,.05,.95,.05,-.1,-.05,-.1,.32,0,0,0,0],load:[.85,-.10,.55,.85,.10,.55,.25,-.35,-.1,-.3,.38,0,0,.03,0],knee:[.5,-.3,1.3,1.75,.1,.35,1.45,-1.55,-.05,-1.6,.15,.1,0,.05,0],desk:[.55,-.02,1.25,.75,-.05,1.05,.05,-.08,-.05,-.1,.16,0,0,0,0]});
for(const k of['idle','carry','roof','sweep','back','give','wheel','till','load','knee','desk'])Mv.DOES[k]=['look'];
const mask=(f,on)=>{const v=f.m.userData.skin.u.uMask.value;if(f.kind==null)f.kind=v.w;v.w=on?f.kind:0};
/** D: the chapter's people and car, o: {cast: who of the townspeople has been borrowed, ring: the alarm bell}. Gives back the three robbers */
export function* heist(D,{cast,ring}){const b=D.bank,y=b.y,at=(u,w)=>[b.x0+.3+w,b.z0+D.rx+u],[dx,dz]=b.door,room=K.active.get(b.id),had=room?.occupants;if(had)room.occupants=[];reset();
 const all=[],bills=[],put=(name,u,w,u2,w2,pose='idle',gun)=>{const [x,z]=at(u,w),[X,Z]=at(u2,w2),f=man(D,name,x,y,z,Math.atan2(X-x,-(Z-z)),pose,gun);f.near=false;f.y=y;all.push(f);return f};
 const see=(f,u,w,h=0,near=true)=>{const [x,z]=at(u,w);f.look={x,y:y+h,z};f.near=near},turn=(f,u,w)=>{const [x,z]=at(u,w);f.to=Math.atan2(x-f.p.x,-(z-f.p.z))},walk=(f,v,...way)=>{f.sp=v;f.way=way.map(a=>at(...a))},place=(f,u,w,u2,w2)=>{[f.p.x,f.p.z]=at(u,w);f.way=null;f.snap=true;if(u2!=null){turn(f,u2,w2);f.yaw=f.to}};
 /** everybody takes a step */const step=dt=>{for(const f of all){if(f.way?.length){if(run(f,...f.way[0],f.sp,dt,f.y))f.way.shift()}else if(f.to!=null)f.yaw+=wrap(f.to-f.yaw)*Math.min(1,dt*7);f.p.y+=(f.y-f.p.y)*Math.min(1,dt*9);if(f.drop>0&&(f.drop-=dt)<=0){f.mode='down';f.down=0;f.to=null;f.way=null}
   if(f.mode==='down'){f.down+=dt;if(f.m.userData.J.gait)f.m.userData.J.gait.fell=1}f.hitT=Math.max(0,f.hitT-dt);const q=f.look||{x:f.p.x+Math.sin(f.yaw)*6,y:f.p.y,z:f.p.z-Math.cos(f.yaw)*6},X=q.x-f.p.x,Z=q.z-f.p.z;f.aimY=q.y;/* after a cut he has been standing like that for a while */const n=f.snap?14:1;f.snap=false;for(let i=0;i<n;i++)Mv.pose(f,n>1?.06:dt,f.mode||'walk',f.near||f.pose!=='idle'&&f.pose!=='carry',X,q.y+1.5-f.p.y-1.6,Z,Math.hypot(X,Z)||1);f.then?.(dt,f.m.userData.J)}for(const g of[bagA,bagB])if(g.parent){/* a full bag hangs straight down */g.parent.updateWorldMatrix(true,false);g.quaternion.setFromRotationMatrix(g.parent.matrixWorld).invert()}};
 const cam=(e,l,f=0)=>{const a=at(e[0],e[2]),c=at(l[0],l[2]);M.cine={p:[a[0],y+e[1],a[1]],l:[c[0],y+l[1],c[1]]};H.st.fov=f},mix=(a,c,u)=>a.map((v,i)=>lerp(v,c[i],u));
 const folk=(u,w,u2,w2,pose)=>{const [x,z]=at(u,w),[X,Z]=at(u2,w2),p=Pe.cast(x,z,Math.atan2(X-x,-(Z-z)),pose);if(p){p.act.y=p.y=y;cast.push(p)}return p};
 const sack=()=>{const g=new T.Group();g.add(...D.bag.children.map(m=>{const c=m.clone();c.position.set(0,0,0);return c}));return g};
 // the three, and everybody else
 const ski=put('rob1',12,1,12,9,'carry','shotgun'),twin=put('rob1c',12,1,12,9,'carry'),hood=put('rob2',8.6,8.5,8.6,12),cap=put('rob3',13.4,.6,13,9),men=[ski,hood,cap],[gun]=ski.m.userData.J.ar.hand.children.slice(-1);const pis=[hood,cap].map(f=>{Th.hold(f.m,'pistol');const g=f.m.userData.J.ar.hand.children.slice(-1)[0];g.visible=false;return g});gun.visible=false;for(const f of men)mask(f,false);
 const bagA=sack(),bagB=sack();twin.m.userData.J.al.hand.add(bagA);hood.m.userData.J.al.hand.add(bagB);bagA.scale.setScalar(.62);bagB.visible=false;
 const guard=put('guard',17.0,2.2,13.5,9),manager=put('manager',4.9,11.4,9,11.4),teller=put('teller',12.2,18.0,12.2,9,'desk'),clerk=put('clerk',18.5,18.0,18.2,9,'desk'),c1=put('cust1',18.6,8.5,18.6,12,'desk'),c2=put('cust2',12.2,15.9,12.2,20),c3=put('cust3',13.2,11.9,13.2,20),c4=put('cust4',9.2,15.8,9.2,20);const folk4=[c1,c2,c3,c4];
 folk(9.2,17.9,9.2,9,0);folk(21.2,15.9,21.2,20,0);folk(21.2,17.9,21.2,9,0);folk(4.2,4.0,9,4.0,0);
 try{
 ski.m.visible=false;place(ski,2,9);ski.near=false;/* an ordinary morning. A car stops, two men get out of it */const park=[dx-7.4,dz+3.1];[twin.p.x,twin.p.z]=[park[0],park[1]];[cap.p.x,cap.p.z]=[park[0]-.6,park[1]+1.3];twin.y=twin.p.y=cap.y=cap.p.y=y-.14;twin.sp=cap.sp=1.55;twin.way=[[dx-1.2,dz+.3],[dx+1.5,dz+.2]];cap.way=[[dx-2.4,dz+.9],[dx+.4,dz+.5]];twin.yaw=cap.yaw=Math.PI/2;say('plan');
 yield* shot(4.0,(t,u,dt)=>{for(const f of[twin,cap])if(f.p.x>dx-3.4)f.y=y;step(dt);M.cine={p:[lerp(dx-1.6,dx-2.3,sm(u)),y+lerp(2.5,1.6,sm(u)),lerp(dz+11.5,dz+6.6,sm(u))],l:[lerp(dx-5.5,dx-1.4,sm(u)),y+1.2,dz+.9]}});
 /* inside: people wait, somebody counts, nobody looks up */twin.y=cap.y=y;twin.p.y=cap.p.y=y;place(twin,13.5,3.2,13.3,12);place(cap,14.6,1.0,13,9);walk(twin,1.35,[13.25,12.9]);walk(cap,1.1,[15.6,3.6]);see(teller,13,13);say('next');walk(c2,1.3,[12.6,14.9],[16.6,11.8],[15.6,1.2]);
 yield* shot(5.2,(t,u,dt)=>{step(dt);if(t>2.6&&!c3.way)walk(c3,1.1,[9.9,11.9],[8.9,14.6]);cam(mix([22.4,3.5,2.3],[20.9,3.1,3.3],sm(u)),mix([12.4,.9,11.4],[12.8,1.1,11.8],u),-6)});
 /* three looks: the one in the queue, the one who pretends to write, the one at the door */see(twin,15.9,3.2,.1);yield* shot(1.9,(t,u,dt)=>{step(dt);if(t>1.1)see(twin,8.6,8.5,0);cam([lerp(12.5,12.6,u),1.66,lerp(15.0,14.8,u)],[13.25,1.58,12.9],-26)});
 see(hood,13.2,12.9);yield* shot(1.35,(t,u,dt)=>{step(dt);if(t>.45&&!hood.nod){hood.nod=1;Mv.kick(hood.m.userData.J.head,-4.2)}cam([lerp(10.0,9.9,u),1.62,lerp(10.2,10.1,u)],[8.6,1.56,8.5],-28)});
 see(cap,17,2.2);see(guard,13.5,8);yield* shot(1.5,(t,u,dt)=>{step(dt);cam([lerp(14.2,14.35,u),1.62,lerp(5.4,5.3,u)],[16.25,1.42,2.9],-20)});
 /* his turn */place(c2,16,3.4);c2.way=null;see(c2,13,0,0,false);place(c3,8.9,14.6,9.2,20);place(twin,12.3,14.9,12.2,20);walk(twin,1.2,[12.2,15.75]);see(twin,12.2,18,-.1);see(teller,12.2,15.6,.1);say('deposit');
 yield* shot(2.9,(t,u,dt)=>{step(dt);cam([lerp(12.95,12.9,u),1.68,lerp(14.6,14.75,u)],[12.1,1.36,18.0],-22)});
 say('withdraw');yield* shot(2.5,(t,u,dt)=>{step(dt);if(t>1.55)twin.pose='till';cam([lerp(11.72,11.78,u),1.60,lerp(18.35,18.1,u)],[12.25,1.50,15.7],-28)});
 /* and then they are no customers any more */twin.m.visible=false;place(twin,2,9);ski.m.visible=true;gun.visible=true;for(const f of men)mask(f,true);for(const g of pis)g.visible=true;bagA.visible=false;ski.pose='roof';place(ski,12.6,14.9,13,6);ski.near=true;ski.look=null;place(c1,17.3,10.7,14,13);place(c2,16.0,7.9,13,12);place(c3,10.7,9.4,13,13);place(c4,13.5,5.9,13,13);hood.pose='sweep';place(hood,9.9,7.6,15,9);see(hood,16,11,-.6);let fired=false;
 const drop=()=>{let i=0;for(const f of[...folk4,clerk]){f.drop=.25+i++*.16;f.near=false}for(const p of cast){p.act.pose=20}teller.pose='yield';see(teller,12.6,15);manager.pose='yield'};
 yield* shot(2.5,(t,u,dt)=>{step(dt);if(t>.55&&!fired){fired=true;V.hole=1;ski.hitT=.1;const g=at(12.9,14.4),c=at(...AT.hole);say('down');const m=[g[0],y+2.55,g[1]];F.puff(...m,{n:8,v:.8,life:.10,size:.9,c:[8,4.2,1.4],a:1,add:1});F.streak(m,[c[0],y+4.4,c[1]],{w:.06,c:[6,3.4,1.2],life:.09});Sfx.at('shot',...m,.9,120,.62);Sfx.at('boom',...m,.25,120,1.5);H.st.shake=.35;F.puff(c[0],y+4.3,c[1],{n:26,v:1.6,dir:[0,-1,0],life:1.9,size:.35,grow:.7,c:[.8,.76,.68],a:.35,g:2.5,drag:1});F.chips(c[0],y+4.3,c[1],1.5,[.72,.68,.6],y+.02);Mv.kick(ski.m.userData.J.ar,2.6);drop()}
   cam(mix([12.1,.95,11.7],[12.15,1.05,12.0],u),[12.6,lerp(1.7,2.0,sm(t*1.6)),14.9],-6)});
 say('hero');ski.pose='sweep';place(ski,12.6,14.6,15,9);see(ski,15,10,-.7);walk(hood,3.6,[11.5,12.2],[18,13.6]);walk(cap,2.4,[17.2,3.4]);cap.pose='back';see(cap,17,2.2);guard.pose='yield';
 yield* shot(3.6,(t,u,dt)=>{step(dt);if(t>.7){const a=ski.p,q=Math.sin(t*2.1);see(ski,13.4+q*4,8.5,-.7);ski.to=Math.atan2(ski.look.x-a.x,-(ski.look.z-a.z))}cam(mix([8.0,2.7,3.0],[8.6,2.4,3.7],sm(u)),[14.4,.75,11.2],-4)});
 /* the guard has been there for twenty years */place(cap,17.6,3.3,17,2.2);place(guard,17.0,2.2,14,7);guard.pose='give';see(guard,13,6,-.2);say('guard');guard.then=(dt,J)=>{if(guard.mode==='kneel')for(const [a,s] of[[J.al,-1],[J.ar,1]]){Mv.spring(a,2.6,0,s*.35,dt,30,.9);Mv.spring(a.fore,.7,0,0,dt,30,.9)}};
 yield* shot(2.9,(t,u,dt)=>{step(dt);if(t>1.5&&guard.pose!=='yield'){guard.pose='yield';guard.mode='walk';cap.pose='sweep'}if(t>2.1)guard.mode='kneel';cam([lerp(14.7,14.9,u),1.45,lerp(4.3,4.4,u)],[17.2,1.28,2.7],-16)});guard.mode='kneel';cap.pose='sweep';
 /* the drawers */place(hood,13.15,17.95,12.2,17.7);hood.pose='back';see(hood,12.2,17.9);bagB.visible=true;place(teller,11.95,17.95,12.3,16);teller.pose='till';teller.near=true;teller.look=null;const J=teller.m.userData.J;let next=.9;teller.then=dt=>{const q=Math.sin((M.time||0)*9);J.al.rotation.x+=q*.10;J.ar.rotation.x-=q*.10};say('drawers');const hand=new T.Vector3();
 yield* shot(4.4,(t,u,dt)=>{step(dt);V.drawer=sm((t-.25)/.35);if((next-=dt)<0&&t<4){next=.28;const g=new T.Mesh(note(),bill());const [x,z]=at(12.2+R(-.2,.2),17.35);g.position.set(x,y+.96,z);group.add(g);bills.push({g,t:0,a:g.position.clone()});Sfx.at('ui',x,y+1,z,.05,20,.6)}hand.setFromMatrixPosition(bagB.matrixWorld);for(const q of bills){q.t+=dt*2.2;const e=Math.min(1,q.t);q.g.position.lerpVectors(q.a,hand,e);q.g.position.y+=Math.sin(e*3.14)*.28-.12*e;q.g.rotation.set(e*3,e*5,e*2);q.g.visible=q.t<1}
   cam([lerp(10.9,11.15,sm(u)),lerp(1.86,1.78,u),lerp(19.5,19.35,u)],[12.5,1.08,17.5],-10)});teller.then=null;for(const q of bills)q.g.removeFromParent();
 /* nobody watches her */clerk.mode=null;clerk.drop=0;clerk.pose='knee';place(clerk,18.55,17.75,18.9,16.9);clerk.near=true;see(clerk,18.9,16.9,-.5);yield* shot(1.9,(t,u,dt)=>{step(dt);if(t>1.0&&!V.alarm){V.alarm=1;Sfx.at('ui',...xyz(at(18.9,16.9),y+.8),.35,30,.8)}cam([lerp(20.1,20.0,u),.62,lerp(18.35,18.25,u)],[18.75,.82,17.0],-12)});clerk.mode='down';clerk.down=1;
 /* the vault */place(manager,13.5,20.75,13.5,22);manager.pose='wheel';manager.near=true;manager.look=null;place(ski,14.75,19.7,13.5,21);ski.pose='sweep';see(ski,13.5,20.9,-.5);place(hood,11.6,18.9,13.5,21);hood.pose='back';see(hood,13.5,21.4);const Jm=manager.m.userData.J;let turn_=0;say('vault');manager.then=(dt)=>{const q=Math.sin(turn_*2);Jm.al.rotation.x+=q*.22;Jm.ar.rotation.x-=q*.22};let l=0;
 yield* shot(6.4,(t,u,dt)=>{if(t>.9)turn_+=dt*(t>4.6?4.2:1.7);V.wheel=turn_*1.3;step(dt);if(t>1.9&&l<1){l=1;say('lock');see(manager,14.6,19.8,0)}if(t>2.6&&l===1&&t<4.6)manager.look=null;if(t>4.5&&l<2){l=2;say('ten',1.9)}cam(mix([16.3,1.75,18.35],[15.8,1.68,18.7],sm(u)),[13.55,1.38,21.1],-10)});manager.then=null;
 /* it opens, and there it all is */manager.pose='yield';place(manager,11.0,19.6,13,20);place(ski,13.95,19.55,13.5,26);place(hood,12.75,19.35,13.5,26);ski.pose=hood.pose='sweep';ski.look=hood.look=null;ski.near=hood.near=false;let saw=0;Sfx.at('metal',...xyz(at(13.5,21.5),y+1),.55,60,.45);
 yield* shot(4.2,(t,u,dt)=>{V.vault=sm(t/2.3);V.wheel=turn_*1.3;step(dt);if(t>1.9&&!saw){saw=1;say('rich');walk(ski,1.3,[13.5,21.2],[13.9,23.6]);walk(hood,1.2,[13.3,20.6],[13.1,22.9])}for(const f of[ski,hood]){const [u_,w_]=uw(f,b,D);f.y=y+(w_>21.4?.2:w_>20.5?.2*(w_-20.5)/.95:0)}cam([lerp(13.3,13.6,u),1.5,lerp(27.6,27.0,u)],[13.5,1.42,21.5],-8)});
 /* as much as two men can carry */bagA.visible=true;bagA.scale.setScalar(1);ski.m.userData.J.al.hand.add(bagA);ski.y=hood.y=y+.2;ski.p.y=hood.p.y=y+.2;const[tu,tw]=AT.table;place(ski,tu+.55,tw-.72,tu+.4,tw+1);place(hood,tu-.75,tw-.72,tu-.5,tw+1);ski.pose=hood.pose='load';ski.near=hood.near=true;ski.look=hood.look=null;gun.visible=false;for(const g of pis)g.visible=false;for(const f of[ski,hood]){const q=f.m.userData.J,o=R(0,3);f.then=()=>{const s=Math.sin(M.time*8.5+o);q.ar.rotation.x+=s*.30;q.ar.fore.rotation.x+=s*.25;q.body.rotation.y-=s*.06}}say('take');
 yield* shot(4.0,(t,u,dt)=>{step(dt);V.cash=t<1.5?1:t<3.1?.5:0;if(Math.random()<dt*12){const[x,z]=at(tu+R(-.7,.7),tw-.3);F.puff(x,y+1.4,z,{n:1,v:.9,dir:[0,.7,0],life:1.1,size:.07,c:[.16,.30,.16],a:1,g:3,drag:1.5,shape:1,floor:y+.22})}cam(mix([11.5,2.1,28.9],[12.0,1.95,29.1],sm(u)),[13.5,1.2,25.9],0)});for(const f of[ski,hood])f.then=null;
 /* and now everybody knows */D.ringing=true;place(cap,15.9,4.2,13.5,12);cap.pose='sweep';cap.near=true;pis[1].visible=true;see(cap,13.5,13);say('alarm');yield* shot(2.3,(t,u,dt)=>{ring(dt);if(t>1)see(cap,13.5,-3);if(t>1)turn(cap,13.5,-3);step(dt);cam([lerp(14.5,14.55,u),1.5,lerp(6.9,6.6,u)],[15.8,1.45,4.1],-18)});
 /* out */gun.visible=pis[0].visible=true;ski.y=hood.y=ski.p.y=hood.p.y=y;ski.look=hood.look=cap.look=null;ski.pose=hood.pose=cap.pose='flee';ski.near=hood.near=cap.near=true;place(hood,21.0,13.6);place(ski,23.0,15.0);walk(hood,6.4,[16.2,7.0],[13.9,1.6],[13.5,-1]);walk(ski,6.4,[17.4,7.6],[14.0,1.6],[13.4,-1]);say('bag');yield* shot(3.1,(t,u,dt)=>{ring(dt);if(t>.9&&!cap.way?.length&&!cap.gone){cap.gone=1;walk(cap,6.2,[13.8,1.4],[13.6,-1])}step(dt);cam([lerp(10.0,10.6,u),lerp(.62,.72,u),lerp(6.4,5.4,u)],[lerp(18.5,13.8,sm(u*1.25)),1.05,lerp(11.5,2.2,sm(u*1.25))],6)});
 return men}finally{H.st.fov=0;for(const q of bills)q.g.removeFromParent();bagA.removeFromParent();bagB.removeFromParent();if(had)room.occupants=had}}
const xyz=([x,z],y)=>[x,y,z],uw=(f,b,D)=>[f.p.z-b.z0-D.rx,f.p.x-b.x0-.3];
let noteG=null,billM=null;const note=()=>noteG||=new T.BoxGeometry(.156,.05,.068),bill=()=>billM||=new T.MeshStandardMaterial({color:'#64805a',roughness:.9});
