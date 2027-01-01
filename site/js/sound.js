import {voices as creatures} from './voices.js';
// Sound effects run independently of music, including when music is disabled.
const files='storm city air step0 step1 step2 step3 hit0 hit1 hit2 beam hum rain wind arc shot boom bow metal magic rubber ui door cats splash rail water car park siren snow'.split(' ');
const buffers=new Map(), loops=new Map(), last=new Map();
const levels=[0,.42,.75,1];
let level=2,ctx,bus,started=false,listener,voices=0;
const limit=x=>Math.min(1,Math.max(0,x));
const select=globalThis.document?.querySelector('#effects');
try{
  const saved=localStorage.getItem('shc-effects');
  if(saved!==null&&levels[+saved]!=null)level=+saved;
}catch{}
if(select){
  select.value=level;
  select.onchange=()=>{
    level=+select.value;
    try{localStorage.setItem('shc-effects',level)}catch{}
    wake();
    if(bus)bus.gain.setTargetAtTime(levels[level],ctx.currentTime,.04);
    cue('ui',.14,1.3);
  };
}
async function load(name){
  try{
    const r=await fetch(new URL('../sfx/'+name+'.mp3',import.meta.url));
    if(!r.ok)throw Error(r.status);
    buffers.set(name,await ctx.decodeAudioData(await r.arrayBuffer()));
  }catch(e){console.warn('Sound unavailable:',name,e.message)}
}
let paused=false;
export function pause(on){
  paused=on;
  if(on)ctx?.suspend().catch(()=>{});
  else wake();
}
function wake(){
  if(paused||!started||!level||document.hidden)return;
  try{
    if(!ctx){
      ctx=new (self.AudioContext||self.webkitAudioContext)();
      bus=ctx.createGain();
      bus.gain.value=levels[level];
      const comp=ctx.createDynamicsCompressor();
      comp.threshold.value=-12;
      comp.knee.value=8;
      comp.ratio.value=6;
      bus.connect(comp).connect(ctx.destination);
      setTimeout(()=>{try{for(const [n,b] of creatures(ctx))buffers.set(n,b)}catch(e){console.warn(e)}},600);
      for(const name of files){
        const ready=load(name);
        if(name==='storm')stormReady=ready;
      }
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }catch{}
}
export function start(){started=true;wake()}
if(globalThis.document){
for(const event of ['pointerdown','keydown'])addEventListener(event,wake,{passive:true});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)ctx?.suspend().catch(()=>{});
  else wake();
});
document.addEventListener('click',e=>{
  if(e.target.closest?.('button')&&!e.target.closest('#pad, #bSky'))cue('ui',.09,1.65);
});
}
function source(name,volume,rate,pan){
  const s=ctx.createBufferSource(),g=ctx.createGain();
  s.buffer=buffers.get(name);
  s.playbackRate.value=rate;
  g.gain.value=volume;
  s.connect(g);
  if(pan&&ctx.createStereoPanner){
    const p=ctx.createStereoPanner();
    p.pan.value=pan;
    g.connect(p).connect(bus);
  }else g.connect(bus);
  return {s,g};
}
// Give each weather change its own immediate strike, even during other thunder.
let stormReady,clap;
export async function weatherClap(){
  if(!level||!stormReady||document.hidden)return;
  await stormReady;
  if(!level||!buffers.has('storm')||document.hidden)return;
  const t=ctx.currentTime;
  if(clap){
    clap.g.gain.setTargetAtTime(0,t,.08);
    clap.s.stop(t+.4);
  }
  const next=source('storm',.86,.91+Math.random()*.08,0);
  clap=next;
  next.s.onended=()=>{if(clap===next)clap=null};
  next.s.start();
}
// Cooldowns and the global voice ceiling keep chain hits and debris bounded.
export function cue(name,volume=.35,rate=1,gap=.075,pan=0,delay=0){
  if(paused||!level||!buffers.has(name)||ctx.state!=='running'||voices>=22||document.hidden)return;
  const t=ctx.currentTime;
  if(t-(last.get(name)??-Infinity)<gap)return;
  last.set(name,t);
  const {s}=source(name,volume,rate*(.95+Math.random()*.1),pan);
  s.onended=()=>voices--;
  voices++;
  s.start(t+delay);
}
export function at(name,x,y,z,volume=.4,range=75,rate=1,gap=.1,travel=false){
  if(!listener)return;
  const dx=x-listener.x,dz=z-listener.z,d=Math.hypot(dx,y-listener.y,dz);
  if(!(d<range))return;
  const pan=(dx*Math.cos(listener.yaw)+dz*Math.sin(listener.yaw))/Math.max(5,d);
  cue(name,volume*(1-d/range),rate,gap,pan,travel?d/343:0);
}
function bed(name,volume,rate=1){
  if(!buffers.has(name))return;
  let a=loops.get(name);
  if(!a){
    if(volume<.001)return;
    a=source(name,0,rate,0);
    a.s.loop=true;
    a.s.start();
    loops.set(name,a);
  }
  const t=ctx.currentTime;
  a.g.gain.setTargetAtTime(volume,t,name==='hum' ? 0.04:.23);
  a.s.playbackRate.setTargetAtTime(rate,t,.14);
}
let prev={},stride=0,scan=0,rail=0,traffic=0,foot=0;
export function step(dt,p,H,weather,trains,cars,space,water,menu,charge,freya,park,realm=null){
  listener=p;const far=realm!=null;if(far)space=0;
  if(!level||ctx?.state!=='running'||document.hidden)return;
  const st=H.st,speed=Math.hypot(p.vx,p.vz),moving=Math.hypot(speed,p.vy);
  const inside=p.up||p.indoor||p.under, sky=space?0:limit(1-p.y/530);
  const outside=sky*(inside ? 0.14:1)*(menu ? 0.35:1);
  const beam=H.beam.on&&!menu,slow=st.slow<.6;
  if((scan-=dt)<=0){
    scan=.14;rail=traffic=0;
    if(!space){
      const distance=([x,y,z])=>Math.hypot(x-p.x,y-p.y,z-p.z);
      for(const t of trains)for(const c of t.cars)
        rail=Math.max(rail,limit(1-distance(c.pos)/53)*limit(t.v/9));
      if(!inside&&p.y<45)for(const c of cars){
        if(c.v<2||Math.abs(c.pos[0]-p.x)>22)continue;
        const d=distance(c.pos);
        traffic=Math.max(traffic,limit(1-d/22));
        if(d<8&&c.v>6&&!menu)at('car',...c.pos,.15,25,1,17);
      }
    }
  }
  const green=!far&&p.x>park.x0&&p.x<park.x1&&p.z>park.z0&&p.z<park.z1;
  bed('park',green?outside*.21*(1-weather.r)*(1-weather.s):0);
  bed('city',far?0:outside*(green ? 0.45:1)*(.18+.12*traffic)*(1-.52*weather.s)*(water ? 0.32:1),slow ? 0.76:1);
  bed('rain',outside*weather.r*.47);
  // hail is the rain, faster and harder; a tornado roars with the wind, far lower
  if(!buffers.has('hail')&&buffers.has('rain'))buffers.set('hail',buffers.get('rain'));if(!buffers.has('roar')&&buffers.has('wind'))buffers.set('roar',buffers.get('wind'));
  bed('hail',outside*weather.h*.5,1.75);bed('roar',(inside?.3:1)*(menu?.35:1)*Math.min(.75,weather.tor*.7+weather.gale*.4),.52+weather.gale*.25);
  if(weather.h>.5&&!inside&&!menu&&Math.random()<dt*9)cue(Math.random()<.3?'metal':'hit0',.035+.04*Math.random(),2.1+Math.random(),.05,Math.random()*1.4-.7);
  bed('wind',outside*(weather.w*.32+.09*weather.s+limit(p.y/210)*.12+(far?.07:0)));
  bed('water',outside*(far?.34*realm:water||p.swim ? 0.28:0));
  bed('rail',sky*(p.ride?.seat ? 0.55:rail)*(menu ? 0.09:.29));
  bed('hum',beam ? 0.33:st.shield ? 0.08:charge*.14,beam?1:st.shield ? 0.55:.65+charge*.65);
  {const m=H.bike?.();let g=0,r=1;if(m?.go){g=(m.on?1:limit(1-Math.hypot(m.x-p.x,m.y-p.y,m.z-p.z)/60))*(menu?.25:1)*(slow?.7:1);r=.62+Math.min(1.9,m.v/34)}
   bed('moto',m?g*(.10+.13*limit(m.v/50)):0,r);bed('motojet',m?g*m.jet*.30:0,.8+limit((m?.v||0)/80)*.7);bed('skid',m?.slide?g*.12:0,.8+limit((m?.v||0)/50)*.4)}
  const rush=p.fly||st.glide||st.zip||speed>16;
  // A second wind layer follows movement even in clear weather.
  if(!buffers.has('rush')&&buffers.has('wind'))buffers.set('rush',buffers.get('wind'));
  bed('rush',rush&&!menu?(.04+.29*limit(moving/55))*(space ? 0.33:1):0,.8+limit(moving/75));
  if(!menu){
    if((p.ground||st.climb||p.swim)&&!p.fly&&!p.ride&&!p.bike&&(st.climb?moving:speed)>.7){
      stride-=dt;
      if(stride<=0){
        stride=p.swim ? 0.65:Math.max(.105,1.65/Math.max(3,moving));
        const snowy=!inside&&weather.lie>.3;
        cue(p.swim?'splash':snowy?'snow':'step'+(foot++%4),p.swim ? 0.09:.21,snowy?1.15:1);
        if(!inside&&weather.wet>.55&&!p.swim)cue('splash',.035,2.4,.22);
      }
    }else stride=0;
    if(beam&&!prev.beam)cue('beam',.32);
    if(H.beam.out&&!prev.hot)cue('arc',.24,.62);
    if(st.shield!==prev.shield&&(prev.shield||st.shield))cue(H.hero==='stretch'?'rubber':'magic',.23,st.shield?1.3:.7);
    if(st.zip&&!prev.zip)cue(H.hero==='stretch'?'rubber':'bow',.4,.8);
    if(st.hold&&!prev.hold)cue('door',.25,1.25);
    if(p.fly&&!prev.fly)cue('air',.4,.65);
    if(moving>26&&!prev.fast&&!p.bike)cue('boom',.16,1.65,.9);
    if(p.ride!==prev.ride&&(p.ride||prev.ride))cue('door',.3);
    if(p.up!==prev.up&&(p.up||prev.up))cue('ui',.17,.85);
    if(H.lock.f&&H.lock.f!==prev.target)cue('ui',.11,1.85);
    if(prev.hero&&H.hero!==prev.hero)cue('air',.28,1.25);
    if((freya.sight>0&&!prev.sight)||(H.hero==='speed'&&slow&&!prev.slow))cue('magic',.18,.62,1);
  }
  prev={beam,hot:H.beam.out,shield:st.shield,zip:st.zip,hold:st.hold,fly:p.fly,fast:moving>26,
    ride:p.ride,up:p.up,target:H.lock.f,hero:H.hero,sight:freya.sight>0,slow};
}
