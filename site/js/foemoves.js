// How troopers, war machines and street criminals move: a stance and small habits while they wait, steps that fit the ground they
// cover, and blows with a wind-up you can read, a quick hit and a follow-through. Joints are springs: they start softly, go a touch
// too far and settle. march() in missions.js decides what one does; this only shows it.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import {foot,cadence} from './motion.js';
const {pl}=K,h1=new T.Vector3(),R=(a,b)=>a+Math.random()*(b-a),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
// ---- springs; they hold still at any frame time ----
/** turns joint o towards x, y, z. w: how quick (radians a second), z_: below 1 it goes a little too far */
export function spring(o,x,y,z,dt,w=20,z_=.78){const s=o.sv||=[0,0,0],r=o.rotation,A=dt*w*w,D=1/(1+2*z_*w*dt+dt*A);s[0]=(s[0]+A*(x-r.x))*D;s[1]=(s[1]+A*(y-r.y))*D;s[2]=(s[2]+A*(z-r.z))*D;r.set(r.x+s[0]*dt,r.y+s[1]*dt,r.z+s[2]*dt)}
/** the same for a number f[k] */
export function glide(f,k,x,dt,w=14,z_=.8){const v=k+'_v',A=dt*w*w,a=f[k]||0;f[v]=((f[v]||0)+A*(x-a))/(1+2*z_*w*dt+dt*A);return f[k]=a+f[v]*dt}
/** a knock: the joint starts moving at once */
export const kick=(o,x=0,y=0,z=0)=>{const s=o.sv||=[0,0,0];s[0]+=x;s[1]+=y;s[2]+=z};
// ---- poses: left arm (raise, out, elbow), right arm, left leg (thigh, shin), right leg, body (bend, twist, side), lean, step forward ----
export const GUARD={fists:[1.05,.15,1.75,.85,-.1,1.95,.38,-.42,-.22,-.38,.12,-.25,0,.02,0],bat:[.55,-.1,1.15,.75,.22,1.55,.36,-.36,-.26,-.36,.1,-.3,0,.03,0],knife:[.95,-.35,1.0,.45,.3,1.25,.5,-.68,-.15,-.6,.3,-.35,0,.06,0],heavy:[.35,-.28,.65,.5,.28,.8,.26,-.24,-.26,-.24,.14,-.1,0,.04,0],shield:[.95,0,.62,.55,.22,1.15,.42,-.48,-.3,-.45,.15,-.12,0,.04,0],gun:[1.15,0,.55,1.42,0,.12,.3,-.3,-.24,-.28,.05,.12,0,.02,0]},
 EASY=[.12,-.10,.28,.12,.10,.30,.06,-.10,-.06,-.08,.02,0,0,0,0],
 BLOW={
 over:[[.9,0,.9,2.75,.2,1.35,.35,-.2,-.5,-.35,-.25,-.55,0,-.12,-.14],[.2,-.2,1.2,1.05,-.15,.12,.85,-.85,-.55,-.15,.40,.45,0,.22,.34],[-.1,-.2,.9,.25,-.5,.25,.8,-.9,-.5,-.2,.6,.75,0,.26,.34]],
 side:[[.8,.2,1.2,.95,1.35,1.1,.4,-.4,-.35,-.3,.05,-1.0,-.05,-.06,-.12],[.2,-.3,1.4,1.5,.1,.12,.75,-.75,-.5,-.15,.2,.5,0,.15,.3],[-.1,-.2,1.2,1.4,-1.05,.6,.75,-.8,-.5,-.2,.25,1.05,.05,.14,.3]],
 cross:[[1.2,.1,1.9,-.3,.35,2.1,.4,-.45,-.35,-.45,.05,-.75,0,-.06,-.12],[.7,.1,2.1,1.55,-.1,.05,.75,-.7,-.55,-.1,.2,.75,0,.17,.35],[.8,.1,2,1.4,-.45,.45,.7,-.7,-.5,-.15,.25,.9,0,.15,.3]],
 hook:[[-.1,-.95,1.7,1.1,0,1.9,.2,-.4,-.3,-.45,.05,.75,.05,-.04,-.1],[1.5,.0,.9,.9,0,2,.4,-.42,-.55,-.2,.15,-.6,0,.12,.28],[1.45,.75,1.2,.9,0,1.9,.4,-.45,-.5,-.2,.2,-.95,-.05,.12,.26]],
 stab:[[1.15,-.3,.8,-.65,.2,1.75,.3,-.7,-.4,-.7,.35,-.75,0,.04,-.18],[-.3,-.5,.6,1.5,0,.04,1.0,-.98,-.75,-.1,.35,.6,0,.24,.45],[-.2,-.5,.7,1.35,-.15,.3,.95,-.98,-.7,-.15,.38,.55,0,.2,.4]],
 bash:[[.7,0,1.4,-.3,.2,1.4,.4,-.52,-.4,-.5,.22,.5,0,-.05,-.14],[1.35,.1,.12,0,.3,1,.92,-.88,-.6,-.1,.25,-.5,0,.22,.46],[1.2,.05,.3,.1,.3,1,.85,-.88,-.55,-.15,.25,-.4,0,.16,.4]]},
 SET={fists:['cross','hook'],bat:['over','side'],knife:['stab'],heavy:['over'],shield:['bash']};
/** the wrist: at rest a weapon stands across the forearm, in a blow it lies along it. Waiting, wound up, hitting, after */
const WRIST={over:[-.95,-1.25,-1.0],side:[-1.1,-1.35,-1.1],stab:[-.9,-1.45,-1.3],bash:[-.3,-.3,-.3]},REST={bat:-.1,knife:-.95,heavy:-.35,shield:-.3};
/** turns the upper arm about itself: P[16] right, P[17] left */const kind=f=>f.pose||(f.role&&GUARD[f.role]?f.role:f.over?'bat':f.fists===true||!f.role?'fists':'bat');
export const P=new Array(15);const mix=(A,B,u)=>{for(let i=0;i<15;i++)P[i]=lerp(A[i],B[i],u)},put=A=>{for(let i=0;i<15;i++)P[i]=A[i]};
/** small things one does while waiting: [seconds, what changes at the height of it] */
export const HABIT={
 neck:[1.5,(e,s)=>{P[12]+=.10*e*s;P[15]=.0;return[.15*e,.55*e*s]}],
 come:[1.3,(e,s,u)=>{P[0]=lerp(P[0],1.45,e);P[1]=lerp(P[1],-.1,e);P[2]=lerp(P[2],.5+.7*Math.max(0,Math.sin(u*19)),e);return[-.12*e,0]}],
 tap:[1.7,(e,s,u)=>{P[0]=lerp(P[0],.75,e);P[1]=lerp(P[1],.35,e);P[2]=lerp(P[2],1.25,e);P[3]=lerp(P[3],.85+.28*Math.sin(u*19),e);P[4]=lerp(P[4],-.25,e);P[5]=lerp(P[5],1.1,e);return[.1*e,0]}],
 roll:[1.2,(e,s,u)=>{P[3]=lerp(P[3],.35,e);P[4]=lerp(P[4],.55+.2*Math.sin(u*12),e);P[5]=lerp(P[5],1.3+.5*Math.sin(u*12+1.5),e);P[11]-=.15*e;return[0,0]}],
 look:[2.2,(e,s,u)=>{const q=Math.sin(u*6.28);P[11]+=.25*q;return[0,.9*q]}],
 check:[1.6,(e)=>{P[3]=lerp(P[3],.75,e);P[5]=lerp(P[5],1.1,e);P[0]=lerp(P[0],.8,e);P[2]=lerp(P[2],1.2,e);return[.4*e,.15*e]}]},
 DOES={fists:['neck','come','roll'],bat:['tap','roll','neck','come'],knife:['roll','come','look'],heavy:['neck','roll'],shield:['neck','look'],gun:['look','check']};
/** f: the trooper, mode: walk wind hurt kneel down menace, near: he has seen the hero and is close to him */
const S1={},S2={};
export function pose(f,dt,mode,near,dx,dy,dz,D){let low_=0,lm=0;/* how far the hips sink while walking */P[16]=P[17]=0;const J=f.m.userData.J,p=f.p,sc=f.m.scale.y,X=J.gait||={ph:R(0,6),t:R(0,9),w:0,s:Math.random()<.5?-1:1,n:0,hab:R(1,4),x:p.x,z:p.z,yaw:f.yaw,vf:0,vs:0,yr:0};dt=Math.max(dt,.002);
 /* a body used again starts in another place */if(Math.abs(p.x-X.x)+Math.abs(p.z-X.z)>6){X.x=p.x;X.z=p.z;X.yaw=f.yaw}
 const sn=Math.sin(f.yaw),cs=Math.cos(f.yaw),gx=(p.x-X.x)/dt,gz=(p.z-X.z)/dt,k=1-Math.exp(-dt*11);X.x=p.x;X.z=p.z;X.vf+=(clamp((gx*sn-gz*cs)/sc,-12,12)-X.vf)*k;X.vs+=(clamp((gx*cs+gz*sn)/sc,-12,12)-X.vs)*k;X.yr+=(clamp(wrap(f.yaw-X.yaw)/dt,-8,8)-X.yr)*k;X.yaw=f.yaw;X.t+=dt;
 const G=GUARD[kind(f)],v=Math.hypot(X.vf,X.vs),still=1-ease((v-.25)/.9),t=X.t;let w=18,z_=.8,wr=lerp(-.5,REST[kind(f)]||0,X.w),hx=0,hy=0,roll=0,leg=true;P[15]=0;
 if(mode!=='down'&&mode!=='hurt')X.fell=null;
 if(mode==='walk'||mode==='menace'){
  /* ready: weight on both feet, a little bounce. Not ready: hanging arms, weight on one leg and then on the other */X.w+=((near?1:0)-X.w)*(1-Math.exp(-dt*4));mix(EASY,G,X.w);const br=Math.sin(t*(near?2.7:1.7)),sh=clamp(Math.sin(t*.5+X.s)*2.4,-1,1)*still;
  P[10]+=br*.022;P[0]+=br*.03;P[3]-=br*.03;P[2]+=br*.03;P[5]+=br*.03;P[12]+=sh*.05*(1-X.w*.5);roll=-sh*.035;if(sh>0){P[6]+=.10*sh;P[7]-=.22*sh}else{P[8]-=.10*sh;P[9]+=.22*sh}
  if(near&&!f.pose){const b=Math.sin(t*5.2)*still;P[7]-=.07*(1+b);P[9]-=.07*(1+b);P[6]+=.035*(1+b);P[8]+=.035*(1+b);P[11]+=Math.sin(t*1.3)*.09*still}
  if(mode==='menace'){const q=Math.sin(t*3);if(f.fists||!f.pose){P[0]=.9+q*.25;P[2]=1.1-q*.4;P[11]+=q*.12;P[10]+=.12;hx=-.1+q*.08}else{P[0]=.3;P[2]=1.2;P[3]=1.5+q*.05;P[5]=.12;P[11]=.35}}
  else{/* a habit now and then */if(still>.8&&!(f.hitT>0)){if(X.h){X.hu+=dt/HABIT[X.h][0];if(X.hu>=1)X.h=null;else{const q=HABIT[X.h][1](Math.sin(X.hu*3.14)**.7,X.s,X.hu);hx=q[0];hy=q[1]}}else if((X.hab-=dt)<0){X.hab=R(1.5,5);const L=DOES[kind(f)]||DOES.fists;X.h=near?L[Math.random()*L.length|0]:Math.random()<.6?'look':'neck';X.hu=0;X.s=-X.s}}else X.h=null;
   if(f.pose==='gun'){if(near){const u=clamp(Math.atan2((f.aimY??pl.y)-p.y,D),-.6,1.1);if(!X.h||X.h==='look'){P[0]+=u;P[3]+=u}}if(f.hitT>0&&!X.shot){X.shot=1;/* the shot goes up into the shoulder */kick(J.ar,3.6);kick(J.al,2.6);kick(J.body,1.2,-1);J.head&&kick(J.head,1)}else if(f.hitT<=0)X.shot=0}
   if(f.lob){if(f.hitT>0){P[3]=.5;P[5]=.2;P[11]=.6;P[10]=.35;P[6]=.7;P[7]=-.6;w=30}else if(f.t<.6&&near){P[3]=2.5;P[4]=.3;P[5]=1.1;P[11]=-.6;P[10]=-.2;P[0]=1.3;P[2]=.2}}}
  /* steps: long and quick enough for the ground they cover, forwards, backwards and sideways */const turn=still*clamp(Math.abs(X.yr)-1,0,2)*.3,V=Math.max(v,turn);if(V>.12){const A=clamp(.20+.12*V,0,.88)*Math.min(1,V/.35),run=ease((V-2.2)/2.3),cf=v>.12?X.vf/v:0,cl=v>.12?X.vs/v:.3,mv=1-still*.75;
    /* the same steps as the heroes: feet are places on the ground, the hips glide as high as both legs reach, and hip and knee follow from that */
    X.ph+=dt*6.283*cadence(V);const a=X.ph+1.571,u=X.ph/6.283,b2=lerp(.6,.26,run);if(!X.hp){/* the legs this figure has: height of the hip, thigh, shin down to the ankle */X.hp=0;for(let o=J.ll;o&&o!==f.m;o=o.parent)X.hp+=o.position.y;X.th=-J.ll.shin.position.y;X.sh=Math.min(X.hp-X.th-.09,.45)}const {hp,th,sh}=X,R2=(th+sh)*.991;let H=hp+lerp(-.024,-.075,run)+Math.cos(12.566*(u-b2*.5))*lerp(.016*Math.min(1,V),-.026,run),e=Math.exp(-70*H);
    foot(u,V,1,S1);foot(u+.5,V,1,S2);for(const q of[S1,S2])e+=Math.exp(-70*(.09+q.y+Math.sqrt(Math.max(.2,R2*R2-q.z*q.z))+.45*q.free));H=Math.max(H-.2,-Math.log(e)/70);low_=hp-H;lm=mv;
    const l=f.ln||0,c=Math.cos(l),s=Math.sin(l);for(const [q,i]of[[S1,6],[S2,8]]){const F=-q.z*cf+hp*s,Y=.09+q.y+low_,y=hp-(F*s+Y*c),z=F*c-Y*s,D=clamp(Math.hypot(y,z),.3,R2),k=Math.acos(clamp((th*th+D*D-sh*sh)/(2*th*D),-1,1)),k2=Math.acos(clamp((D*D-th*th-sh*sh)/(2*th*sh),-1,1));P[i]=lerp(P[i],Math.atan2(z,y)+k,mv);P[i+1]=lerp(P[i+1],-k2,mv)}
    X.l1=-S1.z*cl*mv;X.l2=-S2.z*cl*mv;
    const am=mv*(near&&f.pose?.12:near?.45:.9)*A;P[0]-=Math.sin(a)*am*cf;P[3]+=Math.sin(a)*am*cf;P[2]+=run*.5*(near?.2:1);P[5]+=run*.5*(near?.2:1);P[11]+=Math.sin(a)*.24*A*cf*mv;P[12]+=Math.cos(a)*.05*mv;P[13]+=clamp(X.vf*.034,-.12,.24);roll+=clamp(X.yr*X.vf*.012,-.2,.2)-clamp(X.vs*.03,-.12,.12)}else X.l1=X.l2=0;
  if(X.cut>0){/* what is left of the blow */X.cut-=dt;const B=BLOW[X.b],e=1-X.cut/.42;w=e<.35?30:15;if(e<.45)put(B[2]);else mix(B[2],P.slice(),ease((e-.45)/.55));const q=WRIST[X.b];if(q)wr=lerp(q[2],wr,ease((e-.45)/.55));X.l1=X.l2=0;if(e<.3)trail(f,J,sc)}
 }
 if(mode==='wind'){if(!X.in){X.in=1;X.h=null;const L=SET[kind(f)]||SET.fists;X.b=L[X.n++%L.length]}const B=BLOW[X.b],left=f.wind;/* back, and held there: now is the time to brace. The blow itself starts just before it lands */if(left>.10){const u=1-left/(f.wind0||.55);put(B[0]);w=16;z_=.72;wr=WRIST[X.b]?.[0]||0;P[12]+=Math.sin(t*46)*.012*u;P[14]-=.05*u}else{put(B[1]);w=40;z_=.85;wr=WRIST[X.b]?.[1]||0;trail(f,J,sc)}X.l1=X.l2=0;X.cut=.42}else{if(X.in&&mode!=='walk')X.cut=0;X.in=0}
 if(mode==='kneel'){put([.35,-.05,.5,.35,.05,.5,1.5,-1.55,-.05,-1.6,.35,0,0,.08,0]);P[10]+=Math.sin(t*2)*.03;hx=-.35;X.l1=X.l2=0;w=13}
 if(mode==='hurt'){X.l1=-.12;X.l2=.12;const s=f.side||1;if(f.air){const q=Math.sin(t*11);put([1.2+q*.4,-.9,.5,1.0-q*.4,.9,.6,.55+q*.3,-.7,.2-q*.3,-.9,-.25,.3*s,.1*s,-.95,0]);w=13;roll=.35*s;hx=.3}else{put([.5,-.55,.7,.35,.55,.8,.15,-.5,-.55,-.35,-.28,.55*s,.14*s,-.24,-.12]);w=20;z_=.6;hx=.25;hy=.5*s}
  if(!X.ow){X.ow=1;kick(J.body,3.5,5*s,2*s);if(J.head)kick(J.head,7,6*s,3*s);kick(J.al,-3,0,-4);kick(J.ar,-3,0,4)}}else X.ow=0;
 let back=0;if(mode==='down'){X.fell||=/* on the back when it came from the front, else on the face */(X.vf>1.5?1:-1);X.l1=-.14;X.l2=.2;const s=f.side||1,e=ease(f.down*2.6);if(X.fell<0)mix([.6,-.6,.8,.5,.6,.9,.5,-.9,.2,-.9,-.2,.2*s,0,-.7,0],[-.12,-1.0,.35,.15,.85,.75,.28,-.5,-.04,-.12,-.03,.12*s,.06*s,-1.52,0],e);else mix([1.0,-.3,.9,.9,.3,1,.5,-1.1,.1,-1.0,.3,0,0,.6,0],[2.3,-.5,.9,.6,.5,.7,-.05,-.12,.12,-.35,-.03,.1*s,0,1.5,0],e);w=12;z_=.7;hy=.55*s*e;back=e;if(e>=1&&!X.thud){X.thud=1;kick(J.al,1.6);kick(J.ar,1.2);if(J.head)kick(J.head,1.5)}}else X.thud=0;
 /* he looks at the hero */if(near&&J.head&&mode!=='down'&&mode!=='hurt'&&mode!=='kneel'){hy+=clamp(wrap(Math.atan2(dx,-dz)-f.yaw),-1.1,1.1)*-.9-P[11]*.8;hx+=clamp(Math.atan2(dy,Math.hypot(dx,dz)),-.5,.8)*.7+P[10]*.6+P[13]*.7}
 const two=f.two&&(mode==='walk'||mode==='menace')?.55*(near?1:.6):0;spring(J.al,P[0],P[17],P[1]+two,dt,w,z_);spring(J.al.fore,P[2],0,0,dt,w*1.1,z_);spring(J.ar,P[3],P[16],P[4],dt,w,z_);spring(J.ar.fore,P[5],0,0,dt,w*1.1,z_);if(J.ar.hand&&f.role&&f.pose!=='gun')spring(J.ar.hand,wr,0,0,dt,w*1.2,.85);const lw=lm>.3?lerp(w,70,lm):w;spring(J.ll,P[6],0,X.l1||0,dt,lw,.9);spring(J.ll.shin,P[7],0,0,dt,lw,.9);spring(J.lr,P[8],0,X.l2||0,dt,lw,.9);spring(J.lr.shin,P[9],0,0,dt,lw,.9);spring(J.body,-P[10],P[11],P[12],dt,w*.8,z_);if(J.head)spring(J.head,hx,hy,0,dt,13,.75);
 const ln=glide(f,'ln',P[13],dt,mode==='down'?11:w*.7,.75),rl=glide(f,'rl',roll,dt,9,.9),st=glide(f,'stp',P[14],dt,w*.9,.9);
 /* the lower foot, or the knee, stands on the ground whatever the legs do */const reach=(a,b)=>{const x=a.rotation.x,y=x+b.rotation.x,k=Math.cos(x)*.42;return Math.max((k+Math.cos(y)*.5+Math.max(-.17*Math.sin(y),.07*Math.sin(y)))*Math.cos(a.rotation.z),k+.05)},low=f.air?0:(.92-Math.max(reach(J.ll,J.ll.shin),reach(J.lr,J.lr.shin)))*Math.max(0,Math.cos(ln));
 const lo=f.air?0:lerp(low,low_,lm);f.low=(f.low||0)+(lo-(f.low||0))*(1-Math.exp(-dt*lerp(35,17,lm)));f.m.rotation.set(-ln,-f.yaw,rl,'YXZ');f.m.position.set(p.x+sn*st*sc,p.y-f.low*sc+.14*back,p.z-cs*st*sc)}
/** the path of the fist or the weapon hangs in the air for a moment */
function trail(f,J,sc){const h=J.ar.hand||J.ar.fore;if(!h||f.pose==='shield')return;const a=J.gait;h.updateWorldMatrix(true,false);h1.set(0,-.12,-(kind(f)==='fists'?0:kind(f)==='knife'?.16:.55)).applyMatrix4(h.matrixWorld);if(a.tr&&a.t-a.trT<.12){const d=Math.hypot(h1.x-a.tr[0],h1.y-a.tr[1],h1.z-a.tr[2]);if(d>.05&&d<3)F.streak(a.tr,[h1.x,h1.y,h1.z],{w:(kind(f)==='fists'?.035:.05)*sc,c:f.human?[1.1,1.05,.95]:[2.6,.7,.4],life:.16,a:.4})}a.tr=[h1.x,h1.y,h1.z];a.trT=a.t}
