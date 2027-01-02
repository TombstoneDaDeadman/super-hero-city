// Rooms for the story, built with the finer room builder (homekit.js): the bank's hall, the flat Marlon grew up in, the old warehouse from the inside.
// A room is made in small portions, ahead of time; the story asks for it with ready() and waits behind a dark screen if it has to.
// A set that stands in the city (the bank) is there for everybody and takes the place of the plain ground floor; the others are only put up for a scene.
import * as T from 'three';
import * as P from './plan.js';
import {Home} from './homekit.js';
import {paneMat} from './shaders.js';
const REG={},have=new Map(),jobs=[];
/** name: {build: a generator that returns a Home, at(): where, say: [title, place]} */
export const define=(name,o)=>{REG[name]=o};
/** closes the shell and makes the room object the game knows */
function finish(k,o,name){const {W,D,H}=k;k.sol(-1,H,-1,W+1,H+.4,D+1);k.sol(-.6,0,-.5,-.02,H,D+.5);k.sol(W+.02,0,-.5,W+.6,H,D+.5);k.sol(-.5,0,D+.02,W+.5,H,D+.6);if(!k.street)k.sol(-.5,0,-.7,W+.5,H,-.02);
 const r=k.done({floor:0,kind:'set',name:o.say?.[0]||name,home:{name:o.say?.[0]||name,place:o.say?.[1]||'',hero:'',b:k.b}});r.f=k.f;r.words={};r.lift=k.lift?k.f(...k.lift):[1e6,1e6];if(k.people)r.occupants=k.people(r);
 if(k.panes){const p=[],n=[],i=[];for(const q of k.panes){const b=p.length/3;for(const c of q){const w=k.f(c[0],c[2]);p.push(w[0],k.y+c[1],w[1]);n.push(0,1,0)}i.push(b,b+1,b+2,b,b+2,b+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(i);g.computeBoundingSphere();const m=new T.Mesh(g,paneMat);m.renderOrder=6;r.g.add(m)}
 /* a point of the room in the world */r.p=(u,y,w)=>{const a=k.f(u,w);return[a[0],k.y+y,a[1]]};return r}
function* make(name){const o=REG[name],k=yield* o.build(Home,P);yield;const r=finish(k,o,name);yield r;yield* k.bake();r.lit=true;return r}
function want(name){let a=have.get(name);if(!a){a={name,gen:make(name),room:null,done:false};have.set(name,a);jobs.push(a)}return a}
const on=a=>{const s=a.gen.next();if(s.value?.g)a.room=s.value;if(s.done){a.done=true;jobs.splice(jobs.indexOf(a),1)}};
/** works on what has been asked for, for so many milliseconds; true while there is something left */
export function step(ms){const t=performance.now()+ms;while(jobs.length&&performance.now()<t)on(jobs[0]);return jobs.length>0}
export const ask=(...names)=>{for(const n of names)want(n)};
/** the finished room, or null while it is still being made */
export const ready=n=>{const a=have.get(n);return a?.done?a.room:null};
/** how far it is, 0 to 1, for a loading line */
export const left=()=>jobs.length;
/** gives the graphics card its memory back. drop: forget the room as well, it is built again when wanted */
export function free(n,drop=true){const a=have.get(n);if(!a)return;if(a.room)a.room.g.traverse(m=>{m.geometry?.dispose();if(m.material!==paneMat)m.material?.uniforms?.uArt?.value.dispose()});if(drop){if(!a.done)jobs.splice(jobs.indexOf(a),1);have.delete(n)}}
// ---- the ones in the city ----
const CITY=[];export const inCity=(name,find)=>CITY.push({name,find,b:null});
const spot=e=>e.b||=e.find();
/** the ground floor of this building, if a set stands there and is ready */
export const enter=b=>{for(const e of CITY)if(spot(e)===b)return ready(e.name);return null};
/** called now and then with where the player is: makes ready what is near; gives back the building whose room has just been finished */
export function near(x,z,ms){let fresh=null;for(const e of CITY){const b=spot(e),d=Math.hypot(b.door[0]-x,b.door[1]-z),a=have.get(e.name);if(d<190&&!a)want(e.name);if(a?.done&&!e.told){e.told=true;fresh=b}}if(jobs.length)step(ms);return fresh}
