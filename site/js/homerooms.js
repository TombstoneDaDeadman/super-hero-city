// The heroes' homes from the inside, one generator each, furnished from homethings.js and lit by homekit.js. A generator pauses (yield) between
// pieces, so a home can be made ready bit by bit while its owner is still on the way. Which building: homes.js. Coordinates: homekit.js.
import * as P from './plan.js';
import * as T from 'three';
import {Home,MT as X,C,tint,stepLights,lights} from './homekit.js';
import {paneMat} from './shaders.js';
import {lerp,clamp} from './util.js';
import atlas from './home-atlas.js';
import elastic from './home-elastic.js';
const ROOMS={power:{[-1]:atlas},stretch:{[-1]:elastic}};
export const rooms=ROOMS;
/** walls of an upper storey: where the windows of the facade are. o: ox, W, D (how much of the storey belongs to the home), sides: which walls have windows */
export function storey(b,n,o={}){const y=b.y+b.gh+(n-1)*b.fh,t=b.tiers.find(t=>y>=t.y0-.1-(t.y0===b.y?b.gh:0)&&y+b.fh<=t.y1+.1)||b.tiers[0],f0=P.frame(b,t),TW=b.dir<2?t.x1-t.x0:t.z1-t.z0,TD=b.dir<2?t.z1-t.z0:t.x1-t.x0,H=b.fh-.3,ox=o.ox??.25,oz=.25,W=o.W||TW-.5,D=o.D||TD-.5;
 const S=P.STY[b.style].w,bay=P.STY[b.style].bay,y0=Math.max(.02,S[2]*b.fh),y1=Math.min(H-.06,S[3]*b.fh);
 const row=(L,off,len)=>{const n=Math.max(1,Math.round(L/bay)),w=L/n,a=[];for(let i=0;i<n;i++){const p=(i+S[0])*w-off,q=(i+S[1])*w-off;if(p<.12||q>len-.12)continue;a.push({a:p,b:q,y0,y1,kind:'window'})}return a};
 const k=new Home(b,y,(x,z)=>f0(ox+x,z+oz),W,D,H,o);k.open={front:row(TW,ox,W),back:o.sides?.includes('back')?row(TW,ox,W):[],left:o.sides?.includes('left')?row(TD,oz,D):[],right:o.sides?.includes('right')?row(TD,oz,D):[]};return k}
/** a ground floor, with the street door and shop windows of the facade */
export function ground(b,o={}){const q=b.fr||P.front(b),f0=P.frame(b),W=q.rw,D=o.D||q.D-.35,H=q.h,k=new Home(b,b.y,(x,z)=>f0(q.rx+x,z+.3),W,D,H,o);k.open={front:[...q.glass.map(g=>({a:g[0]-q.rx,b:g[2]-q.rx,y0:g[1],y1:Math.min(H-.08,g[3]),kind:'window'})),{a:q.door.x0-q.rx,b:q.door.x1-q.rx,y0:0,y1:Math.min(H-.06,q.door.y1),kind:'open',deep:.3,street:true}],back:[],left:[],right:[]};k.street=true;return k}
/** closes the shell so that nobody leaves through the walls, and makes the room object the game knows */
function finish(k,e,floor,extra={}){const {W,D,H}=k;k.sol(-1,H,-1,W+1,H+.4,D+1);k.sol(-.6,0,-.5,-.02,H,D+.5);k.sol(W+.02,0,-.5,W+.6,H,D+.5);k.sol(-.5,0,D+.02,W+.5,H,D+.6);if(!k.street)k.sol(-.5,0,-.7,W+.5,H,-.26);
 const r=k.done({floor,home:e,kind:'home',...extra});r.f=k.f;const l=k.way||[W/2,D-1];r.lift=k.f(...l);r.name=e.name;r.wayText=k.wayText;
 if(k.panes){const p=[],n=[],i=[];for(const q of k.panes){const b=p.length/3;for(const c of q){const w=k.f(c[0],c[2]);p.push(w[0],k.y+c[1],w[1]);n.push(0,1,0)}i.push(b,b+1,b+2,b,b+2,b+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(i);g.computeBoundingSphere();const m=new T.Mesh(g,paneMat);m.renderOrder=6;r.g.add(m)}return r}
const api={storey,ground};
/** builds and lights the home on this storey; every yield is a good moment to go on later. Returns the room */
export function* make(e,floor=e.floor){const t0=performance.now(),fn=ROOMS[e.hero]?.[floor]||ROOMS[e.hero]?.[-1];if(!fn)return null;const k=yield* fn(e.b,floor,api);const t1=performance.now(),r=finish(k,e,floor);r.split=[Math.round(t1-t0)];yield r;yield* k.bake();r.split.push(Math.round(performance.now()-t1));r.lit=true;return r}
export function now(e,floor){const g=make(e,floor);let s;do s=g.next();while(!s.done);return s.value}
export {stepLights,lights};
