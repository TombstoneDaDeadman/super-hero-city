// The Blackwater ferry: two double-ended boats that leave both shores at the same moment and pass each other half way. A boat is not a ride you sit down
// in: it is a floor that moves. Whoever stands on it is carried along and can walk, climb, fight, jump or fly off as on any street.
import * as T from 'three';
import {Builder,C,lerp,clamp,smooth} from './util.js';
import * as P from './plan.js';
import {addMesh,box,chunk,movers,sign} from './build.js';
import {outdoor} from './shaders.js';
import {hails} from './harbor.js';
import {pl} from './player.js';
import {S as bike} from './moto.js';
const L2=23,W2=6,DECK=3.45,TOP=6.4,EDGE=14,V=12,STOP=20,RAMP=11;
export const boats=[];let A=0,Z=0,len=0,trip=0;
const X0=()=>P.westX(P.FERRY)-EDGE,X1=-1240;
/** how far a crossing has come after t seconds: slow away from the dock and slow into the next */
function way(t){const a=V/RAMP,d=.5*a*RAMP*RAMP;if(t<RAMP)return .5*a*t*t;if(t>trip-RAMP){const q=trip-t;return len-.5*a*q*q}return d+(t-RAMP)*V}
/** the lane from the city (f=0) to the island (f=1) */
const lane=(f,side)=>[lerp(A,Z,f),lerp(P.FERRY,20,smooth(.1,.9,f))+side*13*smooth(0,.3,f)*smooth(1,.7,f)];
export const line=()=>{A=X0()-L2-.12;Z=X1+L2+.12;return[...Array(21)].map((_,i)=>lane(i/20,0))};
export const pier=()=>[P.westX(P.FERRY)+7,P.FERRY,null,-Math.PI/2];
/** the boat he stands on */
export const on=()=>boats.find(b=>b.has);
export function say(b){const n=b.west?'Blackwater Island':'the city';return{t:'Blackwater Ferry',u:b.wait>0?'Leaves for '+n+' in '+Math.ceil(b.wait)+' s':'On the way to '+n}}
function vessel(name){const B=new Builder(),sol=[],hull='#1f4b4f',cream='#e9e2d0',dk='#565d5e',q=(x0,y0,z0,x1,y1,z1,c,m=13,e=0,s='',k=0)=>{B.box(x0,y0,z0,x1,y1,z1,C(c),m,e,s);if(k)sol.push([x0,y0,z0,x1,y1,z1])},S=(...a)=>sol.push(a);
 const w=x=>{const u=Math.abs(x);return u<15?W2:lerp(W2,4.5,((u-15)/(L2-15))**1.6)},N=24;
 for(let i=0;i<N;i++){const a=lerp(-L2,L2,i/N),b=lerp(-L2,L2,(i+1)/N),wa=w(a),wb=w(b),u=x=>Math.max(.12,1-Math.pow(Math.abs(x)/L2,3)*.92);for(const s of[-1,1]){const pr=[[DECK,1,dk],[2.5,1,hull],[1.1,.97,hull],[.35,.93,'#e9e2d0'],[.2,.92,'#6e2a22'],[-1.6,.5,'#6e2a22']];for(let j=0;j<5;j++){const [y0,k0]=pr[j],[y1,k1]=pr[j+1],p=(x,W,y,k)=>[x*(y<1.2?.985-(1.2-y)*.03*(Math.abs(x)/L2)**2:1),y,s*W*lerp(k,k*u(x),clamp((1.4-y)/3,0,1))];const q4=[p(a,wa,y1,k1),p(b,wb,y1,k1),p(b,wb,y0,k0),p(a,wa,y0,k0)];B.quad(...(s>0?q4:[q4[1],q4[0],q4[3],q4[2]]),C(pr[j][2]),13)}B.beam([a,2.6,s*(wa+.08)],[b,2.6,s*(wb+.08)],.26,C('#191a1b'),4)}
  B.quad([a,DECK,wa],[b,DECK,wb],[b,DECK,-wb],[a,DECK,-wa],C(dk),5);if(Math.abs(a)<14)for(const z of[-.06])B.box(a+.4,DECK,z,a+1.5,DECK+.012,.06,C('#e6c23a'),0)}
 for(const s of[-1,1])B.quad(...(s>0?[[L2,.2,4.1],[L2,.2,-4.1],[L2,DECK,-4.5],[L2,DECK,4.5]]:[[-L2,.2,-4.1],[-L2,.2,4.1],[-L2,DECK,4.5],[-L2,DECK,-4.5]]),C(hull),13);
 for(const [a,b,c] of[[-15,15,W2],[15,19,5.6],[-19,-15,5.6],[19,L2,4.7],[-L2,-19,4.7]])S(a,-3,-c,b,DECK,c);
 // bulwarks at the ends, open in the middle where people and cars come aboard
 for(const e of[-1,1])for(const s of[-1,1])for(let i=0;i<4;i++){const a=15+i*1.7,b=a+1.7,za=w(a)-.1,zb=w(b)-.1;B.beam([e*a,DECK+1.1,s*za],[e*b,DECK+1.1,s*zb],.09,C(cream),5);B.quad(...((e*s>0)?[[e*a,DECK,s*za],[e*b,DECK,s*zb],[e*b,DECK+.8,s*zb],[e*a,DECK+.8,s*za]]:[[e*b,DECK,s*zb],[e*a,DECK,s*za],[e*a,DECK+.8,s*za],[e*b,DECK+.8,s*zb]]),C(cream),13);B.quad(...((e*s>0)?[[e*b,DECK,s*zb],[e*a,DECK,s*za],[e*a,DECK+.8,s*za],[e*b,DECK+.8,s*zb]]:[[e*a,DECK,s*za],[e*b,DECK,s*zb],[e*b,DECK+.8,s*zb],[e*a,DECK+.8,s*za]]),C(cream),13);const [x0,x1]=e>0?[a,b]:[-b,-a],m=Math.min(za,zb);S(x0,DECK,s>0?m-.05:-Math.max(za,zb)-.05,x1,DECK+1.1,s>0?Math.max(za,zb)+.05:-m+.05)}
 // the two long cabins: a sill, posts, windows, seats along both walls
 for(const s of[-1,1]){const z=(a,b)=>s>0?[a,b]:[-b,-a],wall=(u,out)=>{const [a,b]=z(u-.07,u+.07);q(-13,DECK,a,13,DECK+.95,b,cream,13,0,'',1);q(-13,DECK+2.35,a,13,TOP-.1,b,cream,13);for(let i=0;i<=10;i++)q(-13+i*2.6-.12,DECK+.95,a,-13+i*2.6+.12,DECK+2.35,b,cream,13);S(-13,DECK+.95,a,13,TOP,b);if(out){const [c,d]=z(u+.07,u+.1);q(-13,DECK+1.9,c,13,DECK+2.05,d,'#b3352a',13)}};wall(5.75,1);wall(3.3);
  for(const e of[-13,13]){const [a,b]=z(4.95,5.75),[c,d]=z(3.3,3.85);q(e-.06,DECK,a,e+.06,TOP-.1,b,cream,13,0,'',1);q(e-.06,DECK,c,e+.06,TOP-.1,d,cream,13,0,'',1);const [f,g]=z(3.3,5.75);q(e-.06,DECK+2.2,f,e+.06,TOP-.1,g,cream,13)}
  for(let i=0;i<9;i++){const x=-11.6+i*2.6,[a,b]=z(5.15,5.65);q(x,DECK+.38,a,x+2.2,DECK+.45,b,'#a9713d',6);const [c,d]=z(5.58,5.66);q(x,DECK+.45,c,x+2.2,DECK+.92,d,'#a9713d',6);for(const u of[.1,2])q(x+u,DECK,a,x+u+.08,DECK+.38,b,'#2a2f33',5);const [f,g]=z(5.12,5.66);S(x,DECK,f,x+2.2,DECK+.45,g)}
  for(let i=0;i<5;i++){const [a,b]=z(4.3,4.62);q(-10.6+i*5.2,TOP-.2,a,-9.4+i*5.2,TOP-.13,b,'#fff0cc',10,2.4)}}
 // the upper deck over it all, with a rail, seats and stairs at both ends
 q(-14,TOP-.12,-W2,14,TOP+.05,W2,'#6d5a44',15,0,'');S(-14,TOP-.12,-W2,14,TOP+.05,W2);q(-14.05,TOP-.22,-W2-.05,14.05,TOP+.02,W2+.05,cream,13,0,'tb');for(let i=0;i<4;i++)q(-9+i*6-.6,TOP-.2,-.2,-9+i*6+.6,TOP-.13,.2,'#fff0cc',10,2.4);
 const rail=(x0,z0,x1,z1)=>{const Lr=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(Lr/2));for(const h of[.4,.75,1.1])B.beam([x0,TOP+h,z0],[x1,TOP+h,z1],h>1?.08:.04,C(cream),5);for(let i=0;i<=n;i++)B.beam([lerp(x0,x1,i/n),TOP,lerp(z0,z1,i/n)],[lerp(x0,x1,i/n),TOP+1.1,lerp(z0,z1,i/n)],.05,C(cream),5);S(Math.min(x0,x1)-.05,TOP,Math.min(z0,z1)-.05,Math.max(x0,x1)+.05,TOP+1.1,Math.max(z0,z1)+.05)};
 for(const s of[-1,1])rail(-14,s*(W2-.1),14,s*(W2-.1));
 for(const e of[-1,1]){/* the stairs come up along the end of the cabins, on opposite sides */const g0=e*2.9,g1=e*1.7;rail(e*13.95,-W2+.1,e*13.95,Math.min(g0,g1));rail(e*13.95,Math.max(g0,g1),e*13.95,W2-.1);const n=10;for(let i=0;i<n;i++){const x=e*(14+(n-i-1)*.34),y=DECK+(i+1)*(TOP+.05-DECK)/n,a=Math.min(x,x+e*.36),b=Math.max(x,x+e*.36),za=Math.min(g0,g1),zb=Math.max(g0,g1);q(a,y-.06,za,b,y,zb,'#4a5254',5,0,'');S(a,y-.3,za,b,y,zb)}for(const zz of[g0,g1]){B.beam([e*17.4,DECK+.1,zz],[e*14,TOP,zz],.12,C('#4a5254'),5);B.beam([e*17.4,DECK+1.05,zz],[e*14,TOP+1.05,zz],.06,C(cream),5)}}
 for(let i=0;i<6;i++)for(const s of[-1,1]){const x=-12.2+i*4.2+(i>2?1.4:0),z=s*4.2;q(x,TOP+.42,z-.45,x+1.8,TOP+.48,z+.45,'#a9713d',6);q(x,TOP+.48,z-.04,x+1.8,TOP+.95,z+.04,'#a9713d',6);for(const u of[.1,1.6])q(x+u,TOP,z-.35,x+u+.08,TOP+.42,z+.35,'#2a2f33',5);S(x,TOP,z-.45,x+1.8,TOP+.48,z+.45)}
 // two wheelhouses, one for each way, and the funnel between them
 for(const e of[-1,1]){const x=e*9.2;q(x-1.7,TOP,-1.9,x+1.7,TOP+1.2,1.9,cream,13,0,'');q(x-1.6,TOP+1.2,-1.8,x+1.6,TOP+2.25,1.8,'#1b2c34',11);for(const a of[-1.65,1.65])for(const b of[-1.85,-.62,.62,1.85])q(x+a-.07,TOP+1.2,b-.07,x+a+.07,TOP+2.25,b+.07,cream,13);q(x-2.1,TOP+2.25,-2.3,x+2.1,TOP+2.42,2.3,cream,13,0,'');S(x-1.7,TOP,-1.9,x+1.7,TOP+2.42,1.9);B.cyl(x,TOP+2.4,TOP+6,0,.07,.04,8,C(cream),5);B.ball(x,TOP+6,0,.13,.13,.13,C('#fff0cc'),10,6);B.beam([x,TOP+4.4,-1.1],[x,TOP+4.4,1.1],.07,C(cream),5);B.ball(x,TOP+2.6,-2.1,.12,.12,.12,C(e>0?'#ff3a2a':'#3aff6a'),14,3);B.ball(x,TOP+2.6,2.1,.12,.12,.12,C(e>0?'#3aff6a':'#ff3a2a'),14,3)}
 B.cyl(0,TOP,TOP+5,0,1.25,1.1,20,C('#b3352a'),13);B.cyl(0,TOP+3.7,TOP+5.05,0,1.14,1.12,20,C('#1b1b1d'),13);B.cyl(0,TOP+2.9,TOP+3.7,0,1.2,1.17,20,C(cream),13);S(-1.05,TOP,-1.05,1.05,TOP+5,1.05);
 for(const s of[-1,1])for(let i=0;i<4;i++){const x=-7.5+i*5,z=s*(W2+.12);const n=12;for(let k=0;k<n;k++){const a=k/n*6.283,b=(k+1)/n*6.283;B.beam([x+Math.cos(a)*.38,TOP+.58+Math.sin(a)*.38,z],[x+Math.cos(b)*.38,TOP+.58+Math.sin(b)*.38,z],.13,C(k%3?'#e8622a':'#f4f0e6'),4)}}
 const m=addMesh(B.geo(),outdoor,{cast:true});m.userData.dyn=1;m.matrixAutoUpdate=true;m.frustumCulled=true;
 // the name on both sides
 const t=document.createElement('canvas');t.width=512;t.height=64;const c=t.getContext('2d');c.fillStyle=hull;c.fillRect(0,0,512,64);c.fillStyle='#e9e2d0';c.font='700 44px Georgia,serif';c.textAlign='center';c.textBaseline='middle';c.fillText(name.toUpperCase(),256,34);const tx=new T.CanvasTexture(t);tx.colorSpace=T.SRGBColorSpace;const mt=new T.MeshStandardMaterial({map:tx,roughness:.5});for(const s of[-1,1]){const p=new T.Mesh(new T.PlaneGeometry(9,1.12),mt);p.position.set(0,1.82,s*(W2+.03));if(s<0)p.rotation.y=Math.PI;m.add(p)}
 return{m,sol}}
export function ferry(){A=X0()-L2-.12;Z=X1+L2+.12;len=Math.abs(Z-A);trip=(len-V*RAMP)/V+2*RAMP;
 // the landing on the city side: a deck on piles, a gate with the name, posts that guide the bow in
 const z=P.FERRY,x1=P.westX(z)+.6,x0=X0(),y=P.G(x1+2,z)+.02,O=chunk(x0,z).o,c=C('#33484a');O.box(x0,y-.45,z-5,x1,y,z+5,C('#8d7a62'),15,0,'');O.box(x0,y-1.1,z-4.8,x1-1,y-.45,z+4.8,C('#4a4038'),6);box(x0,-3,z-5,x1,y,z+5);O.box(x0-.12,y-.9,z-4.6,x0,y-.02,z+4.6,C('#1b1b1d'),4);
 for(let i=0;i<4;i++)for(const s of[-1,1])O.cyl(lerp(x0+.8,x1-2,i/3),-5,y+(i===0?1.6:.1),z+s*5.1,.3,.28,9,C('#5a4632'),19);for(const s of[-1,1]){for(const h of[.55,1.08])O.beam([x0+.8,y+h,z+s*4.9],[x1-.3,y+h,z+s*4.9],.07,C('#ece7db'),5);for(let i=0;i<=6;i++)O.beam([lerp(x0+.8,x1-.3,i/6),y,z+s*4.9],[lerp(x0+.8,x1-.3,i/6),y+1.08,z+s*4.9],.06,C('#ece7db'),5);box(x0+.6,y-1,z+s*4.9-.06,x1,y+1.08,z+s*4.9+.06);O.box(x1+1.2,y-.3,z+s*3.6-.18,x1+1.56,y+5.2,z+s*3.6+.18,c,5);box(x1+1.2,y-.3,z+s*3.6-.18,x1+1.56,y+5.2,z+s*3.6+.18);
  for(const d of[4,14,24]){const X=x0-d,Zz=z+s*(6.5+d*.07);for(const [a,b] of[[-.5,-.4],[.5,-.4],[0,.5]])O.cyl(X+a,-5,5,Zz+s*b,.38,.34,9,C('#5a4632'),19);O.cyl(X,4,4.6,Zz+s*.05,1,1,12,C('#2a2f33'),5)}}
 O.box(x1+1,y+3.9,z-4.6,x1+1.7,y+5.5,z+4.6,c,5,0,'');sign('BLACKWATER FERRY',[x1+1.76,y+4.15,z+4.3],[0,-8.6],1.1,['#173a52','#f2ead6']);sign('WELCOME TO THE CITY',[x1+.94,y+4.15,z-4.3],[0,8.6],1.1,['#173a52','#f2ead6']);
 for(const [i,n] of['Marigold','Second Tide'].entries()){const b={...vessel(n),t:0,west:!i,wait:STOP*.6,x:0,z:0,has:false,l:[]};b.l=b.sol.map(s=>({s,y0:s[1],y1:s[4],x0:0,x1:0,z0:0,z1:0,ferry:b}));b.box={l:b.l,x0:0,x1:0,z0:0,z1:0};movers.push(b.box);boats.push(b);place(b);hails.push(b);b.L=46;b.v=0}
 }
function place(b){const f=clamp(way(b.t)/len,0,1),[x,z]=lane(b.west?f:1-f,b.west?1:-1);b.x=x;b.z=z;b.m.position.set(x,0,z);b.yaw=b.west?-Math.PI/2:Math.PI/2;b.box.x0=x-L2-4;b.box.x1=x+L2+4;b.box.z0=z-W2-4;b.box.z1=z+W2+4;for(const o of b.l){const s=o.s;o.x0=x+s[0];o.x1=x+s[3];o.z0=z+s[2];o.z1=z+s[5]}}
/** both boats go on; he goes with the one he stands on, also while he jumps on it */
export function step(dt,eye,play){for(const b of boats){const ox=b.x,oz=b.z;if(b.wait>0){b.wait-=dt;if(b.wait<=0)b.t=0;b.v=0}else{b.t+=dt;b.v=V*clamp(Math.min(b.t,trip-b.t)/RAMP,0,1);if(b.t>=trip){b.t=0;b.west=!b.west;b.wait=STOP}}
  const inside=play&&!pl.up&&!pl.ride&&!pl.swim&&Math.abs(pl.x-ox)<L2&&Math.abs(pl.z-oz)<W2+.1&&pl.y>DECK-.3&&pl.y<TOP+9,was=b.has;b.has=inside&&!pl.fly&&(pl.ground||was);place(b);if(b.has){pl.x+=b.x-ox;pl.z+=b.z-oz}/* and so does the motorcycle, ridden or parked */if(bike.out&&Math.abs(bike.x-ox)<L2&&Math.abs(bike.z-oz)<W2&&bike.y>DECK-.3&&bike.y<TOP+3){bike.x+=b.x-ox;bike.z+=b.z-oz}
  b.m.visible=Math.hypot(b.x-eye.x,b.z-eye.z)<2600}}
