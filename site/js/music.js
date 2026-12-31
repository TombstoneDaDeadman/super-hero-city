const files=['heroic-ascension-1','heroic-ascension-2',...Array.from({length:15},(_,i)=>'score-'+(i+1))];
export const LEVELS=[['off',0],['quiet',.12],['soft',.22],['louder',.4]];
let level=2,ctx,master,want=false,cur=-1,target=1,sting=0,duck=false,loading=false;
let original=0, fade=2, last=-1, blockedUntil=0;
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
export function scene(id,s){target=id;fade=s;last=-1;tick()}
export function result(won){if(!allowed())return;sting=won?12:15;target=1;last=-1;fade=.24;tick()}
export function interrupt(){if(sting){sting=0;last=-1;fade=.35;tick()}}
async function player(i){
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
async function play(i,restart){
  loading=true;
  try{
    const p=await player(i);
    if(!allowed()||last!==i)return;
    clearTimeout(p.stop);
    if(restart||p.el.ended||p.el.duration-p.el.currentTime<4)p.el.currentTime=0;
    await p.el.play();
    if(!allowed()||last!==i){p.el.pause();return}
    const old=P[cur],s=fade;
    if(old&&old!==p){
      ramp(old.g,0,s);
      old.stop=setTimeout(()=>{if(P[cur]!==old)old.el.pause()},s*1000+40);
    }
    cur=i;
    ramp(p.g,1,sting?.025:s);
    fade=2;
  }catch(e){
    if(allowed()){failed.set(i,Date.now()+30000);blockedUntil=Date.now()+350}
  }finally{loading=false}
}
function tick(){
  if(!allowed()||ctx?.state!=='running'||Date.now()<blockedUntil)return;
  const p=P[cur];
  if(sting && (failed.get(sting+1)>Date.now() || cur===sting+1&&p?.el.ended)){sting=0;last=-1;fade=1.4}
  const id=sting||target;
  if(last<0)last=id+1;
  if(!sting && p && cur===last && (p.el.ended||p.el.duration-p.el.currentTime<2.5)){
    // Alternate the two existing themes with patrol. Other locations keep their identity.
    if(id===1){last=cur===2?original:2;if(last<2)original=1-original}
    else if(cur!==id+1)last=id+1;
    else if(!p.el.ended)return;
    fade=1.3;
  }
  if(failed.get(last)>Date.now())last=[0,1,2].find(i=>!(failed.get(i)>Date.now()))??-1;
  if(loading||last<0)return;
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
export function next(){
  level=(level+1)%LEVELS.length;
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
