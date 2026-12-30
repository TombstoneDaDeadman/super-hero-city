// Where the heroes live, and the little house that shows it: on the city map, on the round map and in the world.
// A home is one entry in HOMES: hero (the key in heroes.js), name, place (one short line), b (its building, or a function that finds it once the
// city is planned) and floor (0: ground floor, 1 and up: that storey, reached by the lift or the stairs). add() puts one more on the list from another file.
// The rooms themselves are in homerooms.js; whoever builds rooms of their own (Blackline's hideout) only needs the entry here.
import * as P from './plan.js';
import {clamp} from './util.js';
const mid=b=>[(b.x0+b.x1)/2,(b.z0+b.z1)/2];
/** the enterable building nearest to x,z that passes the test: ids may move when the city grows, places do not */
const by=(x,z,test)=>()=>{let q=null,d=1e9;for(const b of P.buildings){if(!b.enter||b.poly||!test(b))continue;const m=mid(b),e=Math.hypot(m[0]-x,m[1]-z);if(e<d){d=e;q=b}}return q};
export const HOMES=[
 {hero:'power',name:'Atlas’s walk-up',place:'The Heights',floor:4,b:by(-104,-858,b=>b.type==='apts'&&b.W>12)},
 {hero:'stretch',name:'Elastic Man’s lab',place:'Works, Brickhaven',floor:0,b:by(1101,521,b=>b.type==='factory'&&b.dir===0)},
 {hero:'magic',name:'Sigil’s brownstone',place:'Linden Square, Brickhaven',floor:0,b:by(1396,0,b=>b.type==='home'&&b.dir===1&&b.W>8&&b.top-b.y>12)},
 {hero:'speed',name:'Afterburn’s apartment',place:'Old Town',floor:6,b:by(384,435,b=>b.type==='apts'&&b.W>12)},
 {hero:'freya',name:'Freya’s penthouse',place:'Sentinel Park',floor:13,b:by(-210,-109,b=>b.type==='apts'&&b.dir===2)},
 {hero:'vigil',name:'Blackline’s hideout',place:'Foundry District',floor:-1,b:()=>P.buildings.find(b=>b.hide)}];
const found=e=>{if(typeof e.b==='function')e.b=e.b();if(e.b)(e.b.homes||=[]).push(e);return e.b};
let ready=false;
/** one more home. Works before and after the city is planned */
export function add(e){HOMES.push(e);if(ready&&!found(e))HOMES.pop();return e}
/** called once every building stands on the plan */
export function init(){ready=true;for(let i=HOMES.length;i--;)if(!found(HOMES[i])){console.warn('no building for the home of '+HOMES[i].hero);HOMES.splice(i,1)}}
export const of=hero=>HOMES.find(e=>e.hero===hero&&typeof e.b==='object')||null;
/** the home on this storey of a building, if there is one */
export const at=(b,floor)=>b?.homes?.find(e=>e.floor===floor)||null;
export const show={on:true};try{show.on=localStorage.getItem('shc-homes')!=='0'}catch{}
export function setShow(v){show.on=v;try{localStorage.setItem('shc-homes',v?'1':'0')}catch{}}
// ---- the mark ----
/** a small house, r: half its width */
export function icon(g,x,y,r,own=true){g.save();g.translate(x,y);g.lineJoin='round';g.beginPath();g.moveTo(0,-r);g.lineTo(r*1.08,-r*.06);g.lineTo(r*.74,-r*.06);g.lineTo(r*.74,r*.86);g.lineTo(-r*.74,r*.86);g.lineTo(-r*.74,-r*.06);g.lineTo(-r*1.08,-r*.06);g.closePath();g.lineWidth=r*.42;g.strokeStyle='#12141f';g.stroke();g.fillStyle=own?'#ffd27a':'#e9e6df';g.fill();g.fillStyle='#12141f';g.fillRect(-r*.2,r*.22,r*.4,r*.64);g.restore()}
/** on the big map: every home with its name, your own larger and in gold. MP: where the sheet begins, q: how much smaller to draw when the sheet is looked at closely */
export function onMap(g,MP,hero,q=1){g.save();g.textAlign='center';g.textBaseline='top';for(const own of[false,true])for(const e of HOMES){if((e.hero===hero)!==own)continue;const x=e.b.door[0]-MP.x0,y=e.b.door[1]-MP.z0,r=(own?30:21)*q;icon(g,x,y,r,own);g.font=`700 ${(own?36:28)*q}px "Barlow Condensed","Arial Narrow",sans-serif`;g.lineWidth=8*q;g.lineJoin='round';g.strokeStyle='#12141f';g.fillStyle=own?'#ffd27a':'#f4f1ea';const t=e.name.split('’')[0],X=clamp(x,90,MP.w-90);g.strokeText(t,X,y+r+4*q);g.fillText(t,X,y+r+4*q)}g.restore()}
/** on the round map: it waits at the rim while home is further away. s: pixels per metre */
export function onMini(g,w,s,pl,hero){const e=show.on&&of(hero);if(!e)return;const X=(e.b.door[0]-pl.x)*s,Z=(e.b.door[1]-pl.z)*s,c=Math.cos(-pl.yaw),n=Math.sin(-pl.yaw),x=X*c-Z*n,y=X*n+Z*c,l=Math.hypot(x,y),k=Math.min(1,(w/2-22)/(l||1));icon(g,w/2+x*k,w/2+y*k,l>w/2-22?11:14)}
/** in the world: where the mark hangs, or null when it should not show. High over the roof from afar, at the door close by */
export function spot(v,pl,hero){const e=show.on&&of(hero);if(!e)return null;const b=e.b,[x,z]=b.door,d=Math.hypot(x-pl.x,z-pl.z);if(d<5&&Math.abs(pl.y-b.y)<4)return null;const k=clamp((d-50)/120,0,1);v.set(x,b.y+4+(b.top-b.y+8)*k,z);return{e,d}}
export const far=d=>d<950?Math.round(d*3.281/50)*50+' ft':(d/1609.3).toFixed(1)+' mi';
