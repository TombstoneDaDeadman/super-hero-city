// Thor, god of the storm. No hammer: lightning lives in him. It leaves his hand, leaps from enemy to enemy, falls from the sky where
// he looks, and carries him along when he becomes a bolt himself. A storm overhead (weather.js) makes all of it stronger.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as W from './water.js';
import * as We from './weather.js';
import * as Sp from './space.js';
import {scare} from './people.js';
import {hand,act as arms,joints} from './figure.js';
import {foes,st,aimAt,blast,explode,face as camDir} from './heroes.js';
const {pl}=K,v=new T.Vector3(),w=new T.Vector3(),heat=new WeakMap();
let hooks={rumble:()=>{},toast:()=>{}},cool=0,skyT=0,held=0,clock=0,flying=[],side=1,idle=0,trail=null;
/** the leap as lightning: where from, where to */
export const dash={on:null,cool:0};
export function init(h){hooks=h}
export function reset(){dash.on=null;pl.gone=false;held=cool=skyT=0;flying=[];trail=null}
export const power=()=>1+.5*We.charge();
const open=()=>!pl.up&&!pl.indoor&&!pl.under&&!Sp.S.mode;
const mid=f=>[f.p.x,f.p.y+(f.eye||0),f.p.z];
function spark(p,k=1){F.puff(...p,{n:Math.ceil(7*k),v:7,life:.35,size:.075,c:[4,6.5,12],a:1,add:1,g:12,drag:.8,shape:2});F.puff(...p,{n:1,v:0,life:.1,size:1.1*k,c:[1.5,2.7,6],a:.8,add:1})}
/** a second of lightning is more than a car can take */
function burn(it,dir,k){if(it?.body&&!it.kind)it=it.body;if(!it)return;const mass=it.pos?1300:it.mass,q=heat.get(it),n=(q&&clock-q.at<3?q.n:0)+k;heat.set(it,{n,at:clock});if(mass>600&&(it.pos||it.kind?.startsWith('car'))){if(n>3){heat.delete(it);const b=it.pos?B.wakeCar(it):it.p?it:B.wake(it);if(b){b.smoke=12;explode(b.p.x,b.p.y,b.p.z,6,15,1.1)}}}else if(mass<=600){const b=it.p?it:B.wake(it);if(b){if(b.sleep)B.wake({body:b});const f=clamp(1500/mass,2,11);b.v.x+=dir[0]*f;b.v.z+=dir[2]*f;b.v.y+=f*.5}}}
/** R2: lightning from the hand to whatever he looks at, and on to the next ones. The longer it runs, the farther it jumps */
export function zap(){if(cool>0||st.hold)return;cool=.23;side=held>.3?-side:1;pl.face=pl.yaw;const a=aimAt(95),k=power(),n=1+Math.min(5,Math.floor(held/.35))+(k>1.4?2:0);hand(side,v);const o=[v.x,v.y,v.z],e=[a.x,a.y,a.z],D=Math.hypot(e[0]-o[0],e[1]-o[1],e[2]-o[2])||1,d=[(e[0]-o[0])/D,(e[1]-o[1])/D,(e[2]-o[2])/D];arms[side>0?'zapR':'zapL']=.3;
 We.jag(o,e,{w:.05,n:Math.ceil(clamp(D/1.6,7,24)),j:clamp(D*.016,.1,.55),br:3,life:.17});spark(o,.35);We.flash(...e.map((q,i)=>q-d[i]*3),.42*k);
 let it=a.o?.item||null,best=D;if(!a.f)for(const L of[B.bodies,B.env.traffic])for(const b of L){if(b.gone||b.held)continue;const p=b.p||{x:b.pos[0],y:b.pos[1]+.8,z:b.pos[2]};w.set(p.x-o[0],p.y-o[1],p.z-o[2]);const s=w.x*d[0]+w.y*d[1]+w.z*d[2];if(s>0&&s<best&&Math.hypot(w.x-d[0]*s,w.y-d[1]*s,w.z-d[2]*s)<1.6){best=s;it=b}}
 let hit=0;if(a.f){a.f.hit(2.3*k,'bolt',{dir:[d[0],0,d[2]],f:7,up:.5});spark(mid(a.f),1);hit=1;/* and on to the others */const done=new Set([a.f]);let p=mid(a.f);for(let i=0;i<n;i++){let b=null,m=17;for(const f of foes){if(f.dead||f.quiet||done.has(f)||f.kind==='bomb')continue;const q=mid(f),l=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])-f.R;if(l<m){m=l;b=f}}if(!b)break;done.add(b);const q=mid(b);We.jag(p,q,{w:.036,n:11,j:.34,br:2,life:.2});spark(q,.8);b.hit(1.6*k*Math.pow(.86,i),'bolt',{dir:[0,0,0],f:4,up:.5});p=q;hit++}}
 else if(it){burn(it,d,k);spark(e,1.2)}else if(D<94){spark(e,1);if(K.wet(e[0],e[2])&&e[1]<1){W.disturb(e[0],e[2],1.2,.12);F.spray(e[0],e[1],e[2],.5)}else F.puff(...e,{n:3,v:.7,dir:[0,1.4,0],life:1.1,size:.35,grow:.9,c:[.13,.13,.15],a:.4})}
 scare(e[0],e[2],20,1.5,e[1]);st.shake=Math.max(st.shake,.1+.05*hit);hooks.rumble(.35,.7,110)}
/** L2: a bolt out of the sky onto the spot he looks at */
export function skyBolt(){if(skyT>0||st.hold)return;if(!open()){hooks.toast(Sp.S.mode?'No clouds up here. Call the lightning down in the city.':'He needs open sky above him for this.');skyT=1;return}
 skyT=.5;const a=aimAt(190),f=a.f,k=power(),x=f?a.x:a.x+(a.nx||0)*.7,z=f?a.z:a.z+(a.nz||0)*.7,y=f?a.y:Math.max(a.y,We.under(x,z));pl.face=pl.yaw;arms.call=.42;We.bolt(x,y,z,{k:k>1.4?1.25:1});
 if(K.wet(x,z)&&y<2)W.splash(x,z,16,2);if(f&&!f.dead)f.hit(4.5*k,'bolt');let car=null,m=3.2;for(const c of B.env.traffic){const d=Math.hypot(c.pos[0]-x,c.pos[2]-z);if(d<m&&Math.abs(c.pos[1]-y)<3){m=d;car=c}}for(const L of[B.bodies,a.o?.item?[a.o.item]:[]])for(const b of L){const p=b.p||b,mass=b.mass;if(mass>600&&b.kind?.startsWith('car')&&Math.hypot(p.x-x,p.z-z)<m){m=Math.hypot(p.x-x,p.z-z);car=b}}if(car)for(let i=0;i<4;i++)burn(car,[0,0,0],1);
 blast(x,y+.4,z,6.5*Math.sqrt(k),17,{up:.95,kind:'bolt'});F.dust(x,y,z,1.4);F.chips(x,y+.2,z,1.4,[.2,.2,.2],y);scare(x,z,34,7,y);const d=Math.hypot(x-pl.x,z-pl.z);st.shake=Math.max(st.shake,clamp(1-d/90,.15,.8));hooks.rumble(clamp(1.1-d/90,.3,1),1,260)}
/** R1: he turns into lightning, and is somewhere else */
export function bolt(){if(dash.cool>0||dash.on||pl.ride||pl.swim&&0)return;const d=camDir();if(pl.ground&&d[1]<.2)d[1]=0;const l=Math.hypot(...d)||1;for(let i=0;i<3;i++)d[i]/=l;const far=(pl.up||pl.indoor?14:We.charge()>.9?70:50),r=K.ray(pl.x,pl.y+1.1,pl.z,d,far+1),max=r?Math.max(0,r.t-.9):far;
 for(let t=max;t>=1.5;t-=.5){const x=pl.x+d[0]*t,z=pl.z+d[2]*t;let y=pl.y+d[1]*t;const L=K.solidsAt(x,z);if(!pl.up&&!K.wet(x,z)&&!Sp.S.mode){const g=K.groundAt(x,z,y+1.4,L);if(g>y-.9||y<g)y=Math.max(y,g)}if(pl.up&&(x<pl.up.x0+.5||x>pl.up.x1-.5||z<pl.up.z0+.5||z>pl.up.z1-.5))continue;if(!K.clear(x,y,z,L,.01))continue;
  if(st.hold)return;dash.cool=.55;dash.on={t:0,T:.09+t*.0016,a:[pl.x,pl.y,pl.z],b:[x,y,z],d,L:t,done:new Set()};pl.gone=true;pl.face=pl.yaw;F.puff(pl.x,pl.y+1.1,pl.z,{n:2,v:0,life:.16,size:3,c:[1.6,2.9,6.5],a:.9,add:1});if(pl.ground)F.ring(pl.x,pl.y+.1,pl.z,4,{c:[1,1.8,4],life:.35});hooks.rumble(.8,.8,160);return}}
/** one frame of being lightning. True while it lasts */
export function ride(dt){const o=dash.on;if(!o)return false;const t0=clamp(o.t/o.T,0,1);o.t+=dt;const t=clamp(o.t/o.T,0,1),at=q=>[lerp(o.a[0],o.b[0],q),lerp(o.a[1],o.b[1],q)+1.1,lerp(o.a[2],o.b[2],q)],A=at(t0),C=at(t);We.jag(A,C,{w:.13,n:Math.max(4,Math.ceil((t-t0)*o.L/1.4)),j:.5,br:3,life:.36});We.jag(A,C,{w:.05,n:Math.max(4,Math.ceil((t-t0)*o.L/1.3)),j:.9,life:.28});[pl.x,pl.y,pl.z]=[C[0],C[1]-1.1,C[2]];We.flash(C[0],C[1]+2,C[2],.8);
 const k=power(),seg=(t-t0)*o.L;for(const f of[...foes]){if(f.dead||o.done.has(f))continue;let n=99;for(let s=0;s<=seg+.8;s+=.8)n=Math.min(n,f.dist(A[0]+o.d[0]*s,A[1]+o.d[1]*s,A[2]+o.d[2]*s));if(n<2.2){o.done.add(f);f.hit(5*k,'bolt',{dir:[o.d[0],0,o.d[2]],f:13,up:.9,fin:1});spark(mid(f),1.4);st.slow=.3}}
 if(open())for(let s=2;s<seg;s+=7)blast(A[0]+o.d[0]*s,A[1]-.5,A[2]+o.d[2]*s,2.6,9,{dir:o.d,up:.6,max:1700,kind:'none'});scare(C[0],C[2],16,4,pl.y);
 if(t>=1){dash.on=null;pl.gone=false;const u=pl.fly?34:9;pl.vx=o.d[0]*u;pl.vz=o.d[2]*u;pl.vy=pl.fly?o.d[1]*u:0;F.puff(C[0],C[1],C[2],{n:20,v:8,life:.4,size:.1,c:[4,6.5,12],a:1,add:1,drag:2,shape:2});F.puff(...C,{n:2,v:0,life:.15,size:3,c:[1.6,2.9,6.5],a:.9,add:1});if(!pl.fly){F.ring(C[0],pl.y+.1,C[2],5,{c:[1.1,2,4.4],life:.4});F.dust(C[0],pl.y,C[2],.7)}st.shake=Math.max(st.shake,.35)}return true}
/** something he has thrown carries lightning with it until it lands */
export function charged(b){flying.push({b,t:0,s:b.v.length()})}
/** after the clap or a full thunder punch */
export function thunder(x,y,z,k=1){const n=Math.round(5+4*k);for(let i=0;i<n;i++){const a=i/n*6.283+Math.random()*.5,r=(3.4+2.6*k)*(.7+Math.random()*.5);We.jag([x,y,z],[x+Math.cos(a)*r,y-.7+Math.random()*.8,z+Math.sin(a)*r],{w:.026+.012*k,n:11,j:.3,br:2,life:.24})}We.flash(x,y+2,z,.9*k);F.ring(x,y-.8,z,11*k,{c:[1.4,2.4,5],life:.5});F.puff(x,y,z,{n:2,v:0,life:.13,size:2.2*k,c:[1,1.8,4],a:.55,add:1})}
/** called up when he changes the weather */
export function call(){arms.call=1;const p=[pl.x,pl.y+2.4,pl.z];if(open()){const s=[pl.x+(Math.random()-.5)*12,pl.y+150,pl.z+(Math.random()-.5)*12];We.jag(s,p,{w:.07,n:60,j:4.5,br:10,life:.35});We.flash(pl.x,pl.y+30,pl.z,1.2);We.now.fla=Math.max(We.now.fla,.6);F.ring(pl.x,pl.y+.15,pl.z,8,{c:[1.1,2,4.4],life:.6})}hooks.rumble(.6,.9,350)}
export function step(dt,I){clock+=dt;cool=Math.max(0,cool-dt);skyT=Math.max(0,skyT-dt);dash.cool=Math.max(0,dash.cool-dt);const free=!st.hold&&!pl.ride&&!pl.swim;
 if(I.fire&&free&&!pl.up){held+=dt;zap()}else held=0;if(I.aim&&free&&!pl.up&&skyT<=0&&open())skyBolt();
 for(let i=flying.length-1;i>=0;i--){const o=flying[i],b=o.b;o.t+=dt;const s=b.v.length();if(Math.random()<dt*30){const r=()=>(Math.random()-.5)*2;We.jag([b.p.x+r()*b.h.x,b.p.y+r()*b.h.y,b.p.z+r()*b.h.z],[b.p.x+r()*b.h.x*1.4,b.p.y+r()*b.h.y*1.6,b.p.z+r()*b.h.z*1.4],{w:.03,n:4,j:.25,life:.12})}
  if(b.gone||o.t>4){flying.splice(i,1)}else if(o.t>.08&&s<o.s*.72){flying.splice(i,1);thunder(b.p.x,b.p.y+.6,b.p.z,.9);blast(b.p.x,b.p.y,b.p.z,6,12,{up:.8,kind:'bolt'});st.shake=Math.max(st.shake,.4)}else o.s=lerp(o.s,s,.3)}
 joints().storm=Math.max(held>0||skyT>0?.8:0,arms.call>0||dash.on?1:0,We.charge()*.22,pl.fly?clamp((pl.speed-20)/120,0,.6):0);
 // lightning runs over him: a little at rest, a lot when he moves fast
 const f=clamp((pl.speed-16)/90,0,1),q=(idle-=dt)<=0;if(q&&!pl.gone){idle=lerp(lerp(.9,.35,We.charge()),.035,Math.max(f,I.run&&pl.speed>14?.6:0));const L=joints(),s=Math.random()<.5?-1:1;if(f>.02||pl.speed>14&&I.run){const a=[(Math.random()-.5)*.8,.3+Math.random()*1.6,(Math.random()-.5)*.8];const X=pl.x+pl.vx*dt,Y=pl.y+pl.vy*dt,Z=pl.z+pl.vz*dt;We.jag([X+a[0],Y+a[1],Z+a[2]],[X+a[0]*2-pl.vx*.03+(Math.random()-.5),Y+a[1]+(Math.random()-.5)-pl.vy*.03,Z+a[2]*2-pl.vz*.03],{w:.022,n:5,j:.16,life:.12})}else{hand(s,v);const e=L[s<0?'al':'ar'];w.setFromMatrixPosition(e.fore.matrixWorld);We.jag([v.x,v.y,v.z],[w.x+(Math.random()-.5)*.16,w.y,w.z+(Math.random()-.5)*.16],{w:.012,n:5,j:.05,life:.12,a:.8})}}
 if(pl.fly&&f>.15||!pl.fly&&I.run&&pl.speed>15&&pl.ground){const p=[pl.x+pl.vx*dt,pl.y+.7+pl.vy*dt,pl.z+pl.vz*dt];if(trail&&Math.hypot(trail[0]-p[0],trail[1]-p[1],trail[2]-p[2])<24)for(const s of[-.28,.28]){const c=Math.cos(pl.face)*s,z=Math.sin(pl.face)*s;F.streak([trail[0]+c,trail[1],trail[2]+z],[p[0]+c,p[1],p[2]+z],{w:.05+.05*f,c:[.7,1.5,3.8],a:.22+.2*f,life:.3})}if(trail&&f>.15&&Math.hypot(trail[0]-p[0],trail[1]-p[1],trail[2]-p[2])<24)We.jag([trail[0],trail[1],trail[2]],p,{w:.022+.02*f,n:5,j:.3,life:.3,a:.8});trail=p}else trail=null}
