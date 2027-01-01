const files=['heroic-ascension-1','heroic-ascension-2',...Array.from({length:15},(_,i)=>'score-'+(i+1))];
export const LEVELS=[['off',0],['quiet',.12],['soft',.22],['louder',.4]];
let level=2,ctx,master,want=false,cur=-1,target=1,sting=0,duck=false,loading=false;
let original=0, style="travel", last=-1, blockedUntil=0;
const P=[],failed=new Map();
try{const n=localStorage.getItem('shc-music');if(n!=null&&LEVELS[+n])level=+n}catch{}
export const state=()=>({level:LEVELS[level][0],gain:master?.gain.value??0,cur,playing:P.map(p=>!!p&&!p.el.paused),at:P.map(p=>p?.el.currentTime),ctx,master,P,target,sting,track:files[cur]});
const label=()=>{for(const b of document.querySelectorAll('.music'))b.firstChild.textContent='Music: '+LEVELS[level][0]};
const allowed=()=>want&&level&&!document.hidden;
function ramp(g,v,s){
  const t=ctx.currentTime;
  g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+s);
}
function volume(){if(master)ramp(master.gain,LEVELS[level][1]*(duck?.48:1),duck?.18:.65)}
export function dialogue(on){if(duck!==on){duck=on;volume()}}
export const currentScene=()=>target;
// Estimated pulse and offset in the delivered recordings, indexed like files.
// This times departures only. The mixes run at their natural speeds.
const grid=[[94,.16],[187,.24],[96,.16],[149.4,0],[129.8,.36],[95,.11],
  [137,.41],[96.7,.42],[80,0],[127.36,.46],[150.2,.18],[80,.09],
  [142,.01],null,[145.1,.4],[140,.01],null];
const pending=new Map();
export function prepare(id){
  if(allowed()&&ctx)player(id+1).catch(()=>{});
}
export function scene(id,kind){
  cancelWait?.();target=id;style=kind;last=-1;tick();
}
function exitDelay(kind){
  const pulse=grid[cur],old=P[cur];
  if(!pulse||!old||old.el.paused||kind==='portal'||kind==='result')return 0;
  const [bpm,start]=pulse;
  const beat=60/bpm;
  const span=beat*(kind==='action'?1:4);
  const t=old.el.currentTime-start;
  let delay=((span-t%span)%span);
  if(delay>1.45)delay%=beat*2;
  if(kind==='action'&&delay>.45)delay=0;
  return delay<.05||old.el.duration-old.el.currentTime<delay+.4?0:delay;
}
// Ease between unrelated full mixes. Reduce outgoing percussion before bringing
// up another rhythm. A brief overlap is enough for stings and combat.
const fades={travel:[2.7,3.6],portal:[1.55,1.4],action:[.72,.55],
  release:[2.8,4.4],result:[.48,.09],rotation:[2,2.2]};
function envelope(g,to,seconds){
  const t=ctx.currentTime,from=g.value;
  g.cancelScheduledValues(t);g.setValueAtTime(from,t);
  for(let i=1;i<=16;i++){
    const x=i/16;
    const w=to?Math.sin(x*Math.PI/2):1-Math.cos(x*Math.PI/2);
    g.linearRampToValueAtTime(from+(to-from)*w,t+x*seconds);
  }
}
export function result(won){if(!allowed())return;cancelWait?.();sting=won?12:15;target=[5,6,7].includes(target)?1:target===10?9:target;last=-1;style="result";tick()}
export function interrupt(){if(sting){sting=0;last=-1;style="action";tick()}}
async function player(i){
  if(P[i])return P[i];
  if(!pending.has(i))pending.set(i,load(i).finally(()=>pending.delete(i)));
  return pending.get(i);
}
async function load(i){
  if(P[i])return P[i];
  const response=await fetch(new URL('../music/'+files[i]+'.mp3',import.meta.url));
  if(!response.ok)throw Error('Missing music '+i);
  const el=new Audio(URL.createObjectURL(await response.blob()));
  const node=ctx.createGain();node.gain.value=0;
  ctx.createMediaElementSource(el).connect(node).connect(master);
  el.addEventListener('ended',tick);
  el.addEventListener('error',()=>{failed.set(i,Date.now()+30000);if(cur===i)cur=-1});
  return P[i]={el,g:node.gain,stop:0};
}
let cancelWait=null;
function waitForExit(delay){
  return new Promise(done=>{
    const timer=setTimeout(finish,delay*1000);
    function finish(){clearTimeout(timer);cancelWait=null;done()}
    cancelWait=finish;
  });
}
async function play(i,restart){
  const kind=sting?"result":style;
  loading=true;
  try{
    const p=await player(i);
    if(!allowed()||last!==i)return;
    const delay=exitDelay(kind);
    if(delay)await waitForExit(delay);
    if(!allowed()||last!==i)return;
    clearTimeout(p.stop);
    // Begin the realm theme at the first low accent. On other returns align
    // the saved position to a four-pulse boundary instead of an arbitrary cut.
    if(kind==='portal'&&i===10&&cur!==i)p.el.currentTime=5.25;
    else if(cur!==i && p.el.paused && p.el.currentTime>2 && grid[i]){
      const [bpm,start]=grid[i],span=240/bpm;
      p.el.currentTime=start+span*Math.floor((p.el.currentTime-start)/span);
    }
    if(restart||p.el.ended||p.el.duration-p.el.currentTime<4)p.el.currentTime=0;
    await p.el.play();
    if(!allowed()||last!==i){p.el.pause();return}
    const old=P[cur],[s,up]=fades[kind]||fades.travel;
    if(old&&old!==p){
      envelope(old.g,0,s);
      old.stop=setTimeout(()=>{if(P[cur]!==old)old.el.pause()},s*1000+40);
    }
    cur=i;
    envelope(p.g,1,up);
    style="travel";
  }catch(e){
    if(allowed()){failed.set(i,Date.now()+30000);blockedUntil=Date.now()+350}
  }finally{loading=false}
}
function tick(){
  if(!allowed()||ctx?.state!=='running'||Date.now()<blockedUntil)return;
  const p=P[cur];
  if(sting && (failed.get(sting+1)>Date.now() || cur===sting+1&&p?.el.ended)){sting=0;last=-1;style="release"}
  const id=sting||target;
  if(last<0)last=id+1;
  if(loading)return;
  if(!sting && p && cur===last && (p.el.ended||p.el.duration-p.el.currentTime<2.5)){
    // Alternate the two existing themes with patrol. Other locations keep their identity.
    if(id===1){last=cur===2?original:2;if(last<2)original=1-original}
    else if(cur!==id+1)last=id+1;
    else if(!p.el.ended)return;
    style="rotation";
  }
  if(failed.get(last)>Date.now())last=[0,1,2].find(i=>!(failed.get(i)>Date.now()))??-1;
  if(last<0)return;
  if(last!==cur||p?.el.paused||p?.el.ended)play(last,last===cur&&p?.el.ended||!!sting&&last!==cur);
}
async function kick(){
  if(!allowed())return;
  if(!ctx){ctx=new(self.AudioContext||self.webkitAudioContext)();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)}
  if(ctx.state!=='running')await ctx.resume().catch(()=>{});
  if(allowed()){volume();tick()}
}
function hush(){for(const p of P)p?.el.pause();ctx?.suspend()}
export function start(){want=true;kick()}
export function next(direction=1){
  return setVolume((level+(direction===-1?-1:1)+LEVELS.length)%LEVELS.length);
}
export function setVolume(n){
  level=n;
  try{localStorage.setItem('shc-music',level)}catch{}
  label();
  if(level)kick();else if(ctx){sting=0;last=-1;ramp(master.gain,0,.2);setTimeout(()=>{if(!level)hush()},240)}
  return LEVELS[level][0];
}
label();
for(const b of document.querySelectorAll('.music'))b.onclick=next;
setInterval(tick,150);
for(const e of ['pointerdown','keydown'])addEventListener(e,()=>{if(ctx?.state!=='running')kick()},{passive:true});
document.addEventListener('visibilitychange',()=>document.hidden?hush():kick());
