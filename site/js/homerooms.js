// The heroes' homes from the inside, one generator each, furnished from homethings.js and lit by homekit.js. A generator pauses (yield) between
// pieces, so a home can be made ready bit by bit while its owner is still on the way. Which building: homes.js. Coordinates: homekit.js.
import * as P from './plan.js';
import * as T from 'three';
import {Home,MT as X,C,tint,stepLights,lights} from './homekit.js';
import {paneMat} from './shaders.js';
import {lerp,clamp} from './util.js';
import atlas from './home-atlas.js';
import elastic from './home-elastic.js';
import burn from './home-burn.js';
import freya from './home-freya.js';
import {parlor,attic} from './home-sigil.js';
const ROOMS={power:{[-1]:atlas},stretch:{[-1]:elastic},magic:{0:parlor,1:attic},speed:{[-1]:burn},freya:{[-1]:freya}};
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
 const r=k.done({floor,home:e,kind:'home',...extra});r.f=k.f;const l=k.way||[W/2,D-1];r.lift=k.f(...l);r.name=e.name;r.wayText=k.wayText;r.words=k.words||{};if(e.b.noLift)r.lift=[1e6,1e6];
 if(k.panes){const p=[],n=[],i=[];for(const q of k.panes){const b=p.length/3;for(const c of q){const w=k.f(c[0],c[2]);p.push(w[0],k.y+c[1],w[1]);n.push(0,1,0)}i.push(b,b+1,b+2,b,b+2,b+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(i);g.computeBoundingSphere();const m=new T.Mesh(g,paneMat);m.renderOrder=6;r.g.add(m)}return r}
export const api={storey,ground};
/** builds and lights the home on this storey; every yield is a good moment to go on later. Returns the room */
const KEEP=4;let seq=0;
export function* make(e,floor=e.floor){const t0=performance.now(),fn=ROOMS[e.hero]?.[floor]||ROOMS[e.hero]?.[-1];if(!fn)return null;const k=yield* fn(e.b,floor,api);yield;const t1=performance.now(),r=finish(k,e,floor);r.split=[Math.round(t1-t0)];yield r;yield* k.bake();r.split.push(Math.round(performance.now()-t1));r.lit=true;return r}
export function now(e,floor){const g=make(e,floor);let s;do s=g.next();while(!s.done);return s.value}
// ---- rooms in the game: made ready ahead of time, a little in every frame ----
const have=new Map(),jobs=[];const key=(e,f)=>e.hero+f,has=(e,f)=>!!(ROOMS[e.hero]?.[f]||f===e.floor&&ROOMS[e.hero]?.[-1]);
/** does this storey belong to a home with rooms of its own? Sigil's goes on upstairs */
export const own=(b,f)=>b.homes?.find(e=>has(e,f))||null;
function want(e,f){const n=key(e,f);let a=have.get(n);if(!a){a={gen:make(e,f),room:null,done:false};have.set(n,a);jobs.push(a)}a.used=++seq;return a}
const on=a=>{const s=a.gen.next();if(s.value?.g)a.room=s.value;if(s.done){a.done=true;const i=jobs.indexOf(a);if(i>=0)jobs.splice(i,1)}};
/** the room, at once. If its light is not worked out yet it comes in while you stand there */
export function enter(b,f){const e=own(b,f);if(!e)return null;const a=want(e,f);while(!a.room)on(a);const i=jobs.indexOf(a);if(i>0){jobs.splice(i,1);jobs.unshift(a)}a.inside=true;tidy(seq);return a.room}
/** the least used go when there are too many, but none used since `t` */
function tidy(t){if(have.size<=KEEP)return;const old=[...have].filter(q=>q[1].done&&!q[1].inside&&q[1].used<t).sort((p,q)=>p[1].used-q[1].used);while(have.size>KEEP&&old.length){const [n,o]=old.shift();free(o.room);have.delete(n)}}
/** gives the graphics card its memory back; the room itself stays and can be entered again */
export function free(r){r.g.traverse(m=>{m.geometry?.dispose();m.material?.uniforms?.uArt?.value.dispose()})}
export function left(r){for(const a of have.values())if(a.room===r)a.inside=false;free(r)}
/** soon=[home,...]: whose rooms to get ready, the nearest first. ms: how long this frame may take. here: the room you stand in, which may take longer */
export function ahead(soon,ms,here){const t0=seq;for(const e of soon)for(const f of Object.keys(ROOMS[e.hero]||{}))want(e,f<0?e.floor:+f);tidy(t0+1);if(!jobs.length)return;const a=jobs[0],t=performance.now()+(here&&a.room===here?12:ms);do on(a);while(!a.done&&performance.now()<t)}
export const state=()=>[...have].map(([n,a])=>n+(a.done?' ready':a.room?' light':' building')+(a.inside?' in':''));
export {stepLights,lights};
