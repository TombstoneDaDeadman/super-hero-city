// How people use the park: they stroll the painted paths, cut across the lawns, stand about in small groups, sit on the grass and on the benches.
import {RNG,clamp} from './util.js';
import * as P from './plan.js';
import {near} from './build.js';
import {benches} from './props.js';
const {G,PARK:K,LAKE:L}=P,R=RNG(9177),FX=0,FZ=K.z0+225;
export const ring={pad:[K.x0,K.z0,K.x1,K.z1],c:-9,r:-9,w:1.7,park:1,fest:1,roam:1};
// the stone outcrops, as build.js lays them
const rocks=[];{const Q=RNG(9);for(const [rx,rz,k] of[[-95,K.z0+95,8],[70,K.z0+60,4],[-120,K.z1-190,4],[110,K.z0+190,4]])for(let i=0;i<k;i++){const a=Q()*6.3,q=Q.r(2,24),s=Q.r(2,5);rocks.push([rx+Math.cos(a)*q,rz+Math.sin(a)*q,s*1.5+.4])}}
/** can somebody stand here? */
export function clear(x,z,m=.4){if(x<K.x0+6||x>K.x1-6||z<K.z0+6||z>K.z1-6||Math.hypot(x-FX,z-FZ)<6.6+m)return false;const e=Math.hypot((x-L.x)/(L.rx+3),(z-L.z)/(L.rz+3));if(e<1||e<1.3&&G(x,z)+.15<L.y-.30)return false;/* the water reaches further where the bank is low */
 for(const r of rocks)if(Math.hypot(x-r[0],z-r[1])<r[2]+m)return false;const g=G(x,z);for(const s of near(x,z))if(x>s.x0-m&&x<s.x1+m&&z>s.z0-m&&z<s.z1+m&&s.y1>g+.3&&s.y0<g+1.8)return false;return true}
const way=(x,z,a,b)=>{const l=Math.hypot(a-x,b-z),n=Math.ceil(l/.45);for(let i=1;i<=n;i++)if(!clear(x+(a-x)*i/n,z+(b-z)*i/n,.3))return false;return true};
// path network: the same curves the ground is painted with, one node every 6 m
const N=[];function chain(pts,loop){let last=null,first=null,acc=1e9,p=null;for(const q of pts){if(p)acc+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q;if(acc<6)continue;acc=0;if(!clear(q[0],q[1],-.2)){last=null;continue}const n={x:q[0],z:q[1],e:[]};N.push(n);if(last){last.e.push(n);n.e.push(last)}first||=n;last=n}if(loop&&last&&first!==last){last.e.push(first);first.e.push(last)}}
export function plan(){const {x0,x1,z0,z1}=K,curve=p=>{const o=[];let a=p[0];for(let i=1;i<p.length-1;i++){const c=p[i],b=[(c[0]+p[i+1][0])/2,(c[1]+p[i+1][1])/2];for(let t=0;t<1;t+=.01){const u=1-t;o.push([u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]])}a=b}const q=p[p.length-1];for(let t=0;t<=1;t+=.01)o.push([a[0]+(q[0]-a[0])*t,a[1]+(q[1]-a[1])*t]);return o},oval=(x,z,a,b)=>Array.from({length:400},(_,i)=>[x+Math.cos(i/400*6.2832)*a,z+Math.sin(i/400*6.2832)*b]);
 for(const p of[[[x0,z1-60],[x0+60,z1-40],[0,z1-60],[x1-50,z1-30],[x1,z1-70]],[[x0,z0+60],[x0+80,z0+160],[-90,z0+210],[-80,z1-130],[-60,z1]],[[x1,z0+80],[x1-90,z0+130],[x1-60,z0+250],[x1-50,z1-140],[x1-70,z1]],[[x0+80,z0],[-20,z0+70],[40,z0+150],[x1-60,z0+200],[x1,z0+230]],[[x0,z0+260],[x0+90,z0+230],[0,FZ],[x1-60,z0+260]]])chain(curve(p));
 chain(oval(L.x,L.z,L.rx+7.9,L.rz+7.9),1);chain(oval(FX,FZ,11,11),1);
 for(const a of N)for(const b of N)if(a!==b&&!a.e.includes(b)&&Math.hypot(a.x-b.x,a.z-b.z)<6.2)a.e.push(b);return N.length}
const spot=(x,z,r)=>{for(let k=0;k<12;k++){const a=R()*6.283,q=Math.sqrt(R())*r,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;if(clear(X,Z,.6))return[X,Z]}return null};
const nodeNear=(x,z,r,ok,away)=>{const o=N.filter(n=>Math.hypot(n.x-x,n.z-z)<r&&(!ok||ok(n)));if(!o.length)return null;/* from trouble, straight away rather than past it */if(away){const l=Math.hypot(x-away[0],z-away[1])||1,ax=(x-away[0])/l,az=(z-away[1])/l,q=o.filter(n=>((n.x-x)*ax+(n.z-z)*az)>.5*Math.hypot(n.x-x,n.z-z));if(q.length)return R.p(q)}return R.p(o)};
/** settle at the spot just reached: stand, talk, or sit on the grass */
function settle(p){p.idle=R.r(25,140);p.sit=R.c(.45)?2:0;p.ip=p.sit||R.c(.75)?0:4;p.pose=p.sit?6+p.sit:p.ip}
/** put p at (x,z) in the park, as whoever would be there; false when the place is taken by a tree or water */
export function put(p,x,z,folk){p.sit=0;p.ip=0;p.node=p.from=null;p.bench=null;p.then=0;const u=R();
 if(u<.12){const b=benches.filter(b=>!b.lost&&Math.hypot(b.x-x,b.z-z)<40),e=b.length?R.p(b):null;if(!e)return false;const s=R.p([-.55,.05,.6]),X=e.x+Math.cos(e.r)*s,Z=e.z-Math.sin(e.r)*s;if(folk.some(q=>q.on&&q!==p&&q.bench===e&&Math.hypot(q.x-X,q.z-Z)<.5))return false;p.x=X;p.z=Z;p.bench=e;p.sit=1;p.pose=7;p.yaw=Math.PI-e.r+R.r(-.15,.15);p.idle=R.r(40,300);p.to=[X,Z];return true}
 if(u<.5){const n=N.filter(n=>Math.hypot(n.x-x,n.z-z)<9);if(!n.length)return false;const a=R.p(n),b=a.e.length?R.p(a.e):a,t=R();p.off=R.r(-1.5,1.5);const l=Math.hypot(b.x-a.x,b.z-a.z)||1,X=a.x+(b.x-a.x)*t-(b.z-a.z)/l*p.off,Z=a.z+(b.z-a.z)*t+(b.x-a.x)/l*p.off;if(!clear(X,Z))return false;p.x=X;p.z=Z;p.from=a;p.node=b;p.idle=0;p.to=[b.x,b.z];if(!way(X,Z,b.x,b.z))return false;p.yaw=Math.atan2(b.x-X,-(b.z-Z));return true}
 if(u<.8){/* join somebody already standing or sitting on the grass */const h=folk.find(q=>q!==p&&q.on&&q.gr&&q.idle>5&&q.gr.n<q.gr.m&&Math.hypot(q.x-x,q.z-z)<45);if(h){const g=h.gr,a=g.a+6.283*g.n/g.m,r=g.r,X=g.x+Math.cos(a)*r,Z=g.z+Math.sin(a)*r;g.n++;if(!clear(X,Z))return false;p.x=X;p.z=Z;p.gr=g;settle(p);p.idle=h.idle+R.r(-3,3);p.sit=g.sit;p.pose=g.sit?8:0;p.ip=0;p.yaw=Math.atan2(g.x-X,-(g.z-Z))+R.r(-.25,.25);p.to=[X,Z];return true}}
 if(!clear(x,z,.6))return false;p.x=x;p.z=z;p.to=[x,z];settle(p);p.yaw=R()*6.283;if(R.c(.65)){const r=R.r(.6,.85)+(p.sit?.25:0),a=R()*6.283;p.gr={x:x-Math.cos(a)*r,z:z-Math.sin(a)*r,a,r,n:1,m:R.i(2,4),sit:p.sit};p.ip=0;if(!p.sit)p.pose=0;p.yaw=Math.atan2(p.gr.x-x,-(p.gr.z-z))}return true}
/** where to next; away is a spot to get away from */
export function next(p,away){if(away)p.flee=away;else if(p.fear>0)away=p.flee;p.sit=0;p.ip=0;p.gr=null;if(p.bench){/* a pace forward, off the seat */const b=p.bench;p.bench=null;p.to=[p.x+Math.sin(b.r)*.9,p.z+Math.cos(b.r)*.9];p.then=0;return}
 if(p.then&&!away){p.then=0;settle(p);return}p.then=0;
 const far=n=>!away||Math.hypot(n.x-away[0],n.z-away[1])>Math.hypot(p.x-away[0],p.z-away[1])+1;let n=null;
 if(!away&&R()<.05){const s=spot(p.x,p.z,40);if(s&&way(p.x,p.z,...s)){p.to=s;p.then=1;p.node=p.from=null;return}}
 if(p.node&&Math.hypot(p.node.x-p.x,p.node.z-p.z)<5){let o=p.node.e.filter(e=>e!==p.from&&far(e));if(o.length&&(away||R()>.03))for(let k=0;k<5&&!n;k++){const e=R.p(o),l=Math.hypot(e.x-p.node.x,e.z-p.node.z)||1,f=clamp((p.off||0)+R.r(-.4,.4),-1.7,1.7)*(k<3?1:0),t=[e.x-(e.z-p.node.z)/l*f,e.z+(e.x-p.node.x)/l*f];if(way(p.x,p.z,...t)){n=e;p.off=f;p.from=p.node;p.node=e;p.to=t}}if(n)return}
 // cut across the grass to a path
 for(let k=0;k<8;k++){n=nodeNear(p.x,p.z,k<4?55:22,far,away);if(n&&n!==p.node&&way(p.x,p.z,n.x,n.z)){p.from=p.node=n;p.to=[n.x+R.r(-.8,.8),n.z+R.r(-.8,.8)];if(!clear(...p.to))p.to=[n.x,n.z];p.off=R.r(-1.5,1.5);return}}
 for(let k=0;k<12;k++){const s=spot(p.x,p.z,12);if(s&&far({x:s[0],z:s[1]})&&way(p.x,p.z,...s)){p.to=s;p.node=null;return}}
 /* at the edge of the water, or against a trunk: back to the nearest path, whatever it takes */if(!clear(p.x,p.z,.05)){n=N.reduce((a,b)=>Math.hypot(b.x-p.x,b.z-p.z)<Math.hypot(a.x-p.x,a.z-p.z)?b:a);p.from=p.node=n;p.to=[n.x,n.z];p.idle=0;return}
 p.to=[p.x,p.z];p.idle=away?0:R.r(4,9)}
/** the bench under a sitter can be picked up and thrown */
export const benchGone=b=>b.lost||(b.lost=!near(b.x,b.z).includes(b.sol));
