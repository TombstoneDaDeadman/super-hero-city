// How a realm is made ready while the game goes on: built in small portions, handed to the graphics card in small portions, and its shaders
// translated beforehand for the way the game really draws. Every realm should be loaded through these, so that no portal makes the picture stop.
import * as T from 'three';
// Shared collision grid. Leave the full flight radius clear of the city and other realms.
export const ASGARD_X=30000;
/** the most time, in ms, that building may take out of one frame, for everything together that is being loaded; `now`: somebody is waiting at the portal, so it may take more, and whatever nobody waits for stands still */
export const pace={ms:4,mb:3,worst:0,now:false};
/* gap: how long a frame takes without the work done here: the quickest of the last eight. Where frames are slow anyway the portions grow with it, or the way would never open.
   It must never contain the work itself: then the portions make frames long, long frames make the portions bigger, and with three loads at once the picture stands still. */
let gap=16;const lately=[];const share=n=>n*Math.max(pace.now?3:1,gap/16*(pace.now?1.5:.6));
let queue=[],asked=false,used=0,last=0,call=-1e9;
/** is something being loaded at this moment, and how long a frame would take without it */
export const busy=()=>queue.length>0||performance.now()-call<1500;
export const bare=()=>gap;
const chan=new MessageChannel(),after=[];chan.port1.onmessage=()=>after.shift()?.();const soon=f=>{after.push(f);chan.port2.postMessage(0)};
/* the work of whoever has his turn ends when he asks for the next frame, or when he waits for something else */let from=0;const done=()=>{if(from){used+=performance.now()-from;from=0}};
/** one after the other, whoever waited longest first, until the time for this frame is used up; the rest have their turn in the next one */
function turn(){asked=false;const n=performance.now();if(last){const g=n-last-used;if(g>0&&n-last<4e3){lately.push(g);if(lately.length>8)lately.shift();gap=Math.min(1500,Math.max(4,Math.min(...lately)))}}last=n;used=0;let left=queue.length;
 const next=()=>{while(left>0&&used<share(pace.ms)){left--;const w=queue.shift();if(!w)break;if((pace.now||pace.deferBackground?.())&&w.low?.()){queue.push(w);continue}from=performance.now();w.r();soon(()=>{done();next()});return}if(queue.length)ask();else last=0};next()}
function ask(){if(asked)return;asked=true;let d=false;const f=()=>{if(!d){d=true;turn()}};requestAnimationFrame(()=>setTimeout(f,0));setTimeout(f,document.hidden?120:2500)}
/** waits until the next frame has been drawn and it is this one's turn. low: says whether it can wait while somebody stands at a portal */
export const frame=low=>new Promise(r=>{done();call=performance.now();queue.push({r,low});ask()});
/** waits as long as somebody is waiting at a portal */
export async function idle(){while(pace.now)await new Promise(r=>setTimeout(r,200))}
/** runs a generator that yields between small jobs, and stops for a frame whenever the time is used up */
export async function slices(it){await frame();let t=performance.now(),q=t;for(;;){const r=it.next(),n=performance.now();pace.worst=Math.max(pace.worst,n-q);if(r.done)return r.value;q=n;if(n-t>share(pace.ms)){await frame();q=t=performance.now()}}}
const plain=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false,side:T.DoubleSide});let tiny=null;const darks={},dark=side=>darks[side]||=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side});
const size=o=>{const g=o.geometry;let n=g.index?.array.byteLength||0;for(const k in g.attributes)n+=g.attributes[k].array.byteLength;return n};
const things=root=>{const L=[];root.traverse(o=>{if(o.geometry&&(o.isMesh||o.isPoints))L.push(o)});return L};
/** shaders: made for the right target, and translated by the browser on the side. Only while they are being asked for may the realm count as visible. A few at a time: asking for thirty in one frame is a stop of its own.
    as: puts something in place for just that moment, and gives back what undoes it */
export async function shaders(R,scene,cam,root,rt=null,low,as){const seen=new Set(),jobs=[];await frame(low);let t=performance.now();for(const o of things(root)){const k=[].concat(o.material).map(m=>m.uuid).join()+(o.isInstancedMesh?'i':'')+(o.isSkinnedMesh?'s':'')+(o.receiveShadow?'r':'');if(seen.has(k))continue;seen.add(k);const was=R.getRenderTarget(),v=root.visible,c=o.children,undo=as?.();try{R.setRenderTarget(rt);root.visible=true;o.children=[];jobs.push(R.compileAsync(o,cam,scene).catch(()=>{}))}finally{o.children=c;root.visible=v;R.setRenderTarget(was);undo?.()}if(performance.now()-t>share(pace.ms)){await frame(low);t=performance.now()}}await Promise.all(jobs)}
/** root: everything of the realm, already part of the scene and hidden; rt: the target the game draws the scene into (null: the screen); low: see frame */
export async function warm(R,scene,cam,root,rt=null,low){tiny||=new T.WebGLRenderTarget(4,4);const sent=new Set(),L=things(root);await shaders(R,scene,cam,root,rt,low);
 // pictures: one per frame, before anything is drawn with them
 {const P=R.properties,T_=new Set();for(const o of L)for(const m of[].concat(o.material)){const u=P.get(m).uniforms;for(const k in u||{})for(const t of[].concat(u[k]?.value))if(t?.isTexture&&t.version>0&&t.image&&!t.isRenderTargetTexture&&P.get(t).__version!==t.version)T_.add(t)}for(const t of T_){R.initTexture(t);await frame(low)}}
 // shapes: each is drawn once, into a picture of four by four points
 root.updateMatrixWorld(true);let sum=0;for(const o of L){const n=sent.has(o.geometry)?0:size(o),i=o.instanceMatrix?.array.byteLength||0;sent.add(o.geometry);
  if(o.isMesh){const s={m:o.material,f:o.frustumCulled,v:o.visible,c:o.children},was=R.getRenderTarget(),sh=R.shadowMap.enabled,ac=R.autoClear;o.material=plain;o.frustumCulled=false;o.visible=true;o.children=[];try{R.shadowMap.enabled=false;R.autoClear=false;R.setRenderTarget(tiny);R.render(o,cam);if(o.customDepthMaterial){o.material=o.customDepthMaterial;R.render(o,cam)}}finally{R.setRenderTarget(was);R.shadowMap.enabled=sh;R.autoClear=ac;o.material=s.m;o.frustumCulled=s.f;o.visible=s.v;o.children=s.c}}
  sum+=n+i+2e4;if(sum>share(pace.mb)*1e6){sum=0;await frame(low)}}
 // and one true drawing of each kind, very small: some drivers finish a shader only when it is first used
 {const seen=new Set(),small=rt?rt.clone():tiny;if(rt)small.setSize(4,4);const live=o=>{for(let p=o;p&&p!==root;p=p.parent)if(p===o?false:!p.visible)return false;return true};
  for(const o of L){const k=o.material.uuid+(o.isInstancedMesh?'i':'');if(seen.has(k)||!live(o))continue;seen.add(k);const hid=[],sm=R.shadowMap,q=[sm.autoUpdate,sm.needsUpdate,R.getRenderTarget(),o.frustumCulled],hide=(c,v)=>{hid.push([c,c.visible]);c.visible=v};
   for(const c of scene.children)if(!c.isLight&&c!==root)hide(c,false);hide(root,true);for(const c of L)hide(c,c===o);o.frustumCulled=false;
   const own=o.material;try{sm.autoUpdate=sm.needsUpdate=false;R.setRenderTarget(small);R.render(scene,cam);/* and as it is drawn into the shadow map */if(o.castShadow&&o.isMesh&&!o.customDepthMaterial){o.material=dark(own.shadowSide??[T.BackSide,T.FrontSide,T.DoubleSide][own.side]);R.setRenderTarget(tiny);R.render(scene,cam)}}finally{o.material=own;R.setRenderTarget(q[2]);sm.autoUpdate=q[0];sm.needsUpdate=q[1];o.frustumCulled=q[3];for(const [c,v] of hid.reverse())c.visible=v}await frame(low)}
  if(rt)small.dispose()}}
