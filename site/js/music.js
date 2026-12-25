// Background music: Triune's two tracks take turns, softly, with a short overlap. Nothing loads before the game starts,
// and nothing plays before the browser allows sound (it wants a click, key or button first).
const TRACKS=['music/heroic-ascension-1.mp3','music/heroic-ascension-2.mp3'],OVER=3.5;
/** loudness steps. Both tracks measure about -15 LUFS, so soft lands near -28, well in the background */
export const LEVELS=[['off',0],['quiet',.12],['soft',.22],['louder',.4]];
let level=2,ctx=null,master=null,want=false,cur=-1,loading=false;const P=[];
try{const n=localStorage.getItem('shc-music');if(n!=null&&LEVELS[+n])level=+n}catch{}
export const state=()=>({level:LEVELS[level][0],gain:master?.gain.value??0,cur,playing:P.map(p=>!!p&&!p.el.paused),at:P.map(p=>p?.el.currentTime),ctx,master,P});
const label=()=>{for(const b of document.querySelectorAll('.music'))b.firstChild.textContent='Music: '+LEVELS[level][0]};
const ramp=(g,v,s)=>{const t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+s)};
/* fetched whole and played from memory: works in every frame the page can sit in, and never stops for the network */
async function load(i){if(P[i])return P[i];const r=await fetch(new URL('../'+TRACKS[i],import.meta.url));if(!r.ok)throw Error('music '+r.status);const el=new Audio(URL.createObjectURL(new Blob([await r.arrayBuffer()],{type:'audio/mpeg'}))),g=ctx.createGain();g.gain.value=0;ctx.createMediaElementSource(el).connect(g).connect(master);return P[i]={el,g:g.gain}}
async function play(i,fade){const p=await load(i);if(p.el.ended||p.el.currentTime>p.el.duration-OVER)p.el.currentTime=0;await p.el.play();cur=i;ramp(p.g,1,fade)}
async function kick(){if(!want||!level||document.hidden||loading)return;loading=true;try{
  if(!ctx){ctx=new(self.AudioContext||self.webkitAudioContext)();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)}
  if(ctx.state!=='running')await Promise.race([ctx.resume(),new Promise(r=>setTimeout(r,300))]);
  if(ctx.state==='running'){const p=P[cur];if(!p)await play(Math.random()<.5?0:1,2.5);else if(p.el.paused&&!p.el.ended)await play(cur,.6);ramp(master.gain,LEVELS[level][1],.6)}}catch(e){fails++}loading=false}
let fails=0;
/** four times a second: start when allowed, and hand over to the other track just before one ends */
function tick(){const p=P[cur];if(!want||!level||document.hidden||loading||fails>40)return;if(ctx?.state!=='running'||!p||p.el.paused&&!p.el.ended){kick();return}
  if(p.el.ended||p.el.currentTime>p.el.duration-OVER){loading=true;ramp(p.g,0,OVER);play(1-cur,.4).catch(()=>fails++).finally(()=>loading=false)}}
const hush=()=>{for(const p of P)p?.el.pause();ctx?.suspend()};
export function start(){want=true;kick()}
export function next(){level=(level+1)%LEVELS.length;try{localStorage.setItem('shc-music',level)}catch{}label();if(level)kick();else if(ctx){ramp(master.gain,0,.25);setTimeout(()=>{if(!level)hush()},300)}return LEVELS[level][0]}
label();for(const b of document.querySelectorAll('.music'))b.onclick=next;setInterval(tick,250);for(const e of['pointerdown','keydown'])addEventListener(e,()=>{if(ctx?.state!=='running')kick()},{passive:true});
document.addEventListener('visibilitychange',()=>document.hidden?hush():kick());
