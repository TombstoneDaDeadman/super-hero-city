// Places where people go about without a pavement to follow: the village by the ferry, the prison yard, the shipyard, a wood, a square.
// Each is a net of open spots with a clear way between neighbours. Everybody has somewhere to go: a door, the railing, friends who stand talking.
import {RNG} from './util.js';
import * as P from './plan.js';
import {near} from './build.js';
import {benches} from './props.js';
import {onPath} from './woods.js';
const {G}=P,J=P.black,R=RNG(5573),TAU=6.2832;
const hyp=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const free=(x,z,m)=>{const g=G(x,z);for(const s of near(x,z))if(x>s.x0-m&&x<s.x1+m&&z>s.z0-m&&z<s.z1+m&&s.y1>g+.3&&s.y0<g+1.8)return false;return true};
class Net{
 /** o: box, ok(x,z) for the ground that belongs to it, w how busy, max how many at most, step between spots, dear(x,z) how little they like it there, go: places worth a visit [x,z,yaw] */
 constructor(o){Object.assign(this,o);this.N=[];const [x0,z0,x1,z1]=o.box,s=o.step||6.5;
  for(let z=z0+s/2;z<z1;z+=s)for(let x=x0+s/2;x<x1;x+=s)for(let k=0;k<3;k++){const X=x+R.r(-.4,.4)*s,Z=z+R.r(-.4,.4)*s;if(this.clear(X,Z,.55)){this.N.push({x:X,z:Z,e:[],c:o.dear?o.dear(X,Z):1});break}}
  /* the visits are spots of the net as well */this.go=(o.go||[]).filter(g=>this.clear(g[0],g[1],.3)).map(([x,z,yaw])=>{const n={x,z,yaw,e:[],c:2};this.N.push(n);return n});
  const C=new Map(),h=s*1.75,key=(x,z)=>Math.floor(x/h)*4096+Math.floor(z/h);for(const n of this.N){const k=key(n.x,n.z);C.has(k)?C.get(k).push(n):C.set(k,[n])}this.C=C;this.h=h;this.key=key;
  for(const n of this.N)for(const m of this.about(n.x,n.z))if(m!==n&&!n.e.includes(m)&&hyp(n,m)<h&&this.way(n.x,n.z,m.x,m.z)){n.e.push(m);m.e.push(n)}
  /* only the largest piece that hangs together */let best=[];const seen=new Set();for(const n of this.N){if(seen.has(n))continue;const q=[n];seen.add(n);for(const a of q)for(const b of a.e)if(!seen.has(b)){seen.add(b);q.push(b)}if(q.length>best.length)best=q}const B=new Set(best);this.N=best;this.go=this.go.filter(g=>B.has(g));for(const [k,l] of C)C.set(k,l.filter(n=>B.has(n)));
  this.seats=benches.filter(b=>b.x>x0&&b.x<x1&&b.z>z0&&b.z<z1);
  this.ring={pad:o.box,c:-9,r:-9,w:o.w||1,park:1,fest:1,roam:1,net:this,d:o.d,max:o.max||1e9,n:0,len:this.N.length*(o.busy||1)}}
 about(x,z){const o=[],h=this.h;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=this.C.get(this.key(x+i*h,z+j*h));if(l)o.push(...l)}return o}
 clear(x,z,m=.3){const b=this.box;return x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&this.ok(x,z)&&free(x,z,m)}
 way(x,z,a,b){const n=Math.ceil(Math.hypot(a-x,b-z)/.45);for(let i=1;i<=n;i++)if(!this.clear(x+(a-x)*i/n,z+(b-z)*i/n,.28))return false;return true}
 nearest(x,z){let m=null,d=1e9;for(const n of this.about(x,z)){const e=Math.hypot(n.x-x,n.z-z);if(e<d&&this.way(x,z,n.x,n.z)){d=e;m=n}}return m}
 /** the way from one spot to another, as a list; not always the shortest, nobody measures */
 path(a,b){const D=new Map([[a,0]]),F=new Map(),Q=[[hyp(a,b),a]],done=new Set();let g=0;while(Q.length&&g++<900){let k=0;for(let i=1;i<Q.length;i++)if(Q[i][0]<Q[k][0])k=i;const n=Q[k][1];Q[k]=Q[Q.length-1];Q.pop();if(done.has(n))continue;done.add(n);if(n===b){const o=[b];let q=b;while(F.has(q)&&F.get(q)!==a){q=F.get(q);o.push(q)}return o.reverse()}for(const m of n.e){const d=D.get(n)+hyp(n,m)*m.c;if(d<(D.get(m)??1e9)){D.set(m,d);F.set(m,n);Q.push([d+hyp(m,b),m])}}}return null}
 /** how long, and how */
 settle(p,q){p.idle=R.r(...q||[14,70]);p.sit=0;p.ip=R.c(.8)?0:4;p.pose=p.ip}
 /** a place in a group: somebody alone at a clear spot starts one, others join */
 join(p,g){const a=g.a+TAU*g.n/g.m+R.r(-.2,.2),X=g.x+Math.cos(a)*g.r,Z=g.z+Math.sin(a)*g.r;if(g.n>=g.m||!this.clear(X,Z,.25))return null;g.n++;return[X,Z]}
 meet(p,g){p.gr=g;p.sit=g.sit;p.ip=0;p.pose=g.sit?8:0;p.yaw=Math.atan2(g.x-p.x,-(g.z-p.z))+R.r(-.25,.25);p.idle=Math.max(8,g.t-this.now)+R.r(-6,12)}
 found(x,z){const a=R()*TAU,r=R.r(.62,.88);return{x:x-Math.cos(a)*r,z:z-Math.sin(a)*r,a,r,n:1,m:R.p([2,2,2,3,3,4]),sit:0,t:this.now+R.r(35,150)}}
 now=0;
 taken(n,folk,p){return folk.some(q=>q!==p&&q.on&&q.ring===this.ring&&(q.aim===n||Math.hypot(q.x-n.x,q.z-n.z)<1.6))}
 /** put somebody down between min and max metres from (x,z), as whoever would be there */
 put(p,x,z,min,max,folk){if(!this.N.length)return false;const n=R.p(this.N),d=Math.hypot(n.x-x,n.z-z);this.folk=folk;if(d<min||d>max)return false;p.sit=p.ip=0;p.bench=p.gr=p.aim=p.path=p.meetAt=null;p.node=n;const u=R();
  if(u<.3){const h=folk.find(q=>q!==p&&q.on&&q.ring===this.ring&&q.gr&&q.gr.n<q.gr.m&&q.idle>5&&(d=>d>min&&d<max)(Math.hypot(q.x-x,q.z-z)));if(h){const s=this.join(p,h.gr);if(s){[p.x,p.z]=s;p.to=s;this.meet(p,h.gr);return true}}}
  if(this.taken(n,folk,p)||folk.some(q=>q!==p&&q.on&&q.ring===this.ring&&Math.hypot(q.x-n.x,q.z-n.z)<4))return false;
  p.x=n.x;p.z=n.z;p.to=[n.x,n.z];if(u<.42){this.settle(p);p.idle*=R();p.yaw=n.yaw??R()*TAU;return true}
  if(u<.54){p.gr=this.found(n.x,n.z);this.meet(p,p.gr);return true}
  if(u<.62&&this.seats.length&&this.toSeat(p,folk)&&p.to){const b=p.seat;p.path=null;this.arrive(p);return !!b}
  this.next(p);p.yaw=Math.atan2(p.to[0]-p.x,-(p.to[1]-p.z));return true}
 toSeat(p,folk){const b=R.p(this.seats);if(b.lost||folk.some(q=>q!==p&&q.on&&(q.bench===b||q.seat===b)&&R.c(.6)))return false;const s=R.p([-.55,.05,.6]),X=b.x+Math.cos(b.r)*s,Z=b.z-Math.sin(b.r)*s;if(folk.some(q=>q.on&&q!==p&&q.bench===b&&Math.hypot(q.x-X,q.z-Z)<.5))return false;p.seat=b;p.seatAt=[X,Z];return true}
 /** he is where he wanted to be */
 arrive(p){const a=p.aim;p.aim=null;if(p.seat){const b=p.seat;p.seat=null;[p.x,p.z]=p.seatAt;p.to=[p.x,p.z];p.bench=b;p.sit=1;p.pose=7;p.yaw=Math.PI-b.r+R.r(-.15,.15);p.idle=R.r(40,240);return}
  if(p.meetAt){const g=p.meetAt;p.meetAt=null;if(this.now<g.t&&g.n>1&&Math.hypot(p.x-g.x,p.z-g.z)<2.5){this.meet(p,g);return}g.n--}
  if(a?.yaw!=null){p.yaw=a.yaw+R.r(-.5,.5);this.settle(p,[12,80]);return}if(R.c(.45))this.settle(p,[4,30]);else this.next(p)}
 /** where to next; away is a spot to get away from */
 next(p,away){const folk=this.folk||[];if(away)p.flee=away;else if(p.fear>0)away=p.flee;p.sit=0;p.ip=0;p.pose=0;
  if(p.gr){/* the last ones do not stay behind on their own for long */p.gr.n--;p.gr=null}
  if(away){if(p.meetAt){p.meetAt.n--;p.meetAt=null}p.path=p.aim=p.seat=null}
  if(p.bench){const b=p.bench;p.bench=null;p.to=[p.x+Math.sin(b.r)*.9,p.z+Math.cos(b.r)*.9];p.path=null;return}
  if(p.path&&p.path.length)return this.leg(p);
  if(p.path&&!away){if(p.last){p.to=p.last;p.last=null;return}p.path=null;this.arrive(p);return}
  p.last=null;
  const s=p.node&&Math.hypot(p.node.x-p.x,p.node.z-p.z)<1.2?p.node:this.nearest(p.x,p.z);if(!s){/* off the net: back to it */const n=this.about(p.x,p.z).sort((a,b)=>hyp(a,p)-hyp(b,p))[0]||R.p(this.N);p.node=n;p.to=[n.x,n.z];p.idle=0;return}
  let g=null;const far=n=>Math.hypot(n.x-p.x,n.z-p.z);
  if(away){const d0=Math.hypot(p.x-away[0],p.z-away[1]);let b=-1e9;for(let k=0;k<14;k++){const n=R.p(this.N),v=Math.hypot(n.x-away[0],n.z-away[1])-d0-.35*far(n);if(v>b&&far(n)>8){b=v;g=n}}}
  else{const u=R();if(u<.26){/* over to people who stand talking */const h=folk.find(q=>q!==p&&q.on&&q.ring===this.ring&&q.gr&&q.gr.n<q.gr.m&&q.gr.t-this.now>25&&far(q)<60),j=h&&this.join(p,h.gr),n=j&&this.nearest(...j);if(n){p.meetAt=h.gr;p.last=j;g=n}else if(j)h.gr.n--}
   else if(u<.34&&this.seats.length&&this.toSeat(p,folk)){const b=p.seat,q=[b.x+Math.sin(b.r)*.95,b.z+Math.cos(b.r)*.95],n=this.nearest(...q);if(n&&far(n)<90){g=n;p.last=q}else p.seat=null}
   if(!g&&u<.74&&this.go.length)for(let k=0;k<6&&!g;k++){const n=R.p(this.go);if(far(n)>9&&far(n)<130&&!this.taken(n,folk,p))g=n}
   for(let k=0;k<12&&!g;k++){const n=R.p(this.N);if(far(n)>14&&far(n)<85)g=n}}
  const w=g&&g!==s&&this.path(s,g);if(!w){if(p.meetAt){p.meetAt.n--;p.meetAt=null}p.last=p.seat=null;if(g===s){p.path=[];p.aim=g;p.to=[g.x,g.z];return}p.to=[s.x,s.z];p.idle=away?0:R.r(3,9);return}
  p.aim=g;p.path=w;this.leg(p)}
 /** look for another way, from where he is now */
 again(p){if(p.meetAt){p.meetAt.n--;p.meetAt=null}p.path=p.aim=p.seat=p.last=null;this.next(p)}
 /** the next leg: as far along as he can see the way open, a little to one side */
 leg(p){const w=p.path;let k=0;while(k<w.length-1&&k<5&&w[k].c<=w[k+1].c+.01&&this.way(p.x,p.z,w[k+1].x,w[k+1].z))k++;const n=w[k];w.splice(0,k+1);p.node=n;p.to=[n.x,n.z];if(w.length){const X=n.x+R.r(-1,1),Z=n.z+R.r(-1,1);if(this.way(p.x,p.z,X,Z)&&this.way(X,Z,n.x,n.z))p.to=[X,Z]}}
}
export const nets=[];
/** once everything stands: lay the nets, and hand back what people.js needs */
export function plan(){const add=o=>{nets.push(new Net(o));return nets[nets.length-1]},F=J.FLAT,houses=P.buildings.filter(b=>b.x1<J.MID),D=[[0,1],[0,-1],[1,0],[-1,0]],W=Math.PI/2;
 /* before a door, back to it or on the way in */const doors=f=>houses.filter(f).map(b=>{const d=D[b.dir],o=b.raise?4.2:2.2,s=R.c(.5)?1.3:-1.3;return[b.door[0]+d[0]*o+d[1]*s,b.door[1]+d[1]*o+d[0]*s,Math.atan2(d[0],-d[1])]});
 const rail=(x,z0,z1,n,yaw)=>Array.from({length:n},(_,i)=>[x,z0+(z1-z0)*(i+.5)/n,yaw]),row=(z,x0,x1,n,yaw)=>Array.from({length:n},(_,i)=>[x0+(x1-x0)*(i+.5)/n,z,yaw]);
 const [ax,az,bx,bz]=F.landing,land=(x,z)=>x<-1247.4&&J.shoreD(x,z)>4;
 add({d:'landing',box:[ax-18,az-6,-1247,bz+4],ok:land,max:38,w:1.7,busy:2,dear:(x,z)=>J.roadAt(x,z,.4)?2.6:z>3&&z<33?1:1.5,go:[...doors(b=>b.z0>-60&&b.z1<92&&b.x0>-1450),...rail(-1248.2,-34,8,5,W),...rail(-1248.2,34,88,6,W),[-1258,15,W],[-1259,26,W],[-1262,11,W]]});
 /* the penitentiary: men in the yard, guards along the wire, by the doors and at the gate */const jail=(x,z)=>x>-1788&&x<-1492&&z>-390&&z<-152,yd=[-1742,-286,-1580,-200];
 add({d:'prisonyard',box:[yd[0]+.7,yd[1]+.7,yd[2]-.7,yd[3]-.7],ok:()=>true,w:1.7,step:5.5,go:[...row(-284.4,-1735,-1590,7,0),...row(-201.6,-1735,-1640,5,Math.PI),...rail(-1740.6,-280,-215,3,-W),...rail(-1581.6,-275,-210,3,W),[-1634,-257,0],[-1627,-257,0],[-1620,-259,0],[-1605,-256.6,0],[-1600,-256.6,0],[-1726,-236,W],[-1726,-250,W]]});
 add({d:'jail',box:[-1788,-390,-1492,-152],ok:(x,z)=>jail(x,z)&&!(x>yd[0]-.6&&x<yd[2]+.6&&z>yd[1]-.6&&z<yd[3]+.6),w:1.7,go:[...row(-197.6,-1735,-1590,8,0),...row(-288.4,-1735,-1590,6,Math.PI),...rail(-1577.6,-280,-210,4,-W),...rail(-1744.6,-280,-210,3,W),[-1630,-156,Math.PI],[-1620,-156,Math.PI],...doors(b=>jail(b.door[0],b.door[1]))]});
 /* the yard: at the rail over the dock, by the stacks, round the hull on the slip */const DR=J.DRY;
 add({d:'shipyard',box:[-1620,103,-1250,420],ok:(x,z)=>!J.inDry(x,z,1.1),w:1.7,busy:.7,step:8,go:[...row(DR.z0-1.5,DR.x0+8,DR.x1-10,9,Math.PI),...row(DR.z1+1.5,DR.x0+24,DR.x1-10,8,0),...row(298.5,-1396,-1310,6,Math.PI),...row(325.5,-1396,-1310,6,0),...doors(b=>b.x1>-1625&&b.z0>104&&b.z1<425&&b.x0>-1620),[-1348,187,Math.PI],[-1343,187.4,Math.PI],[-1478,219,0],[-1352,161,0],[-1500,206,W],[-1410,153,0],[-1390,355,0],[-1470,375,W]]});
 /* a few who came to look: on the lookout trails and at the fence of the station */const trail=(x,z)=>{const r=J.roadAt(x,z,.7);return !!r&&(r.dirt||r.n==='Quarantine Rd')};
 add({d:'trail',box:[-1930,-140,-1500,205],ok:trail,max:11,w:1.7,step:2.6,go:[[-1870,-129,0],[-1871.5,-130,-W],[-1905,-60,-W],[-1899,20,-W]]});add({d:'trail',box:[-1790,336,-1590,506],ok:trail,max:6,w:1.7,step:2.6,go:[[-1601,500,Math.PI],[-1604,499,W]]});
 /* over in Brickhaven: Cannon Woods and Linden Square */for(const [a,b] of[[-505,-345],[-338,-169]])add({box:[1873,a,1950,b],ok:onPath,w:1.7,step:4.5,busy:1.2,max:26});
 const q=P.blocks.find(b=>b.d==='square');if(q)add({box:[q.x0+1,q.z0+1,q.x1-1,q.z1-1],ok:()=>true,w:1.7,busy:1.6,max:60});
 return nets}
export const tick=dt=>{for(const n of nets)n.now+=dt};
/** ground of a village, yard or prison that has a net instead of a pavement */export const laid=new Set(['landing','prisonyard','shipyard']);
