import * as Island from './black.js';
import * as Mu from './music.js';

// Called after mission, event and realm simulation. Timers use real seconds.
let pending=1, stable=0, active=1, nextSample=0, lastRun=null;
export function update(dt,pl,H,M,bike,den,room,space,war,bridge,boost){
  nextSample-=dt;
  if(nextSample>0)return;
  const elapsed=Math.min(.3,.1-nextSample);
  nextSample=.1;
  const ev=M.ev, story=M.kind||M.on, realm=space.mode===4;
  const run=ev||M.on;
  if(run && run!==lastRun)Mu.interrupt();
  lastRun=run;
  Mu.dialogue(!!M.talk);
  const goal=ev?.site;
  const distance=goal?Math.hypot(pl.x-goal.x,pl.y-goal.y,pl.z-goal.z):Infinity;
  function cue(){
    if(ev?.realm && (war.live || war.chief || !ev.war))return 10;
    if(ev?.hunt || ev?.pursuing && ev.hot || story==='speed' && M.left!=null)return 7;
    if(story==='bridge' && (bridge.brute&&!bridge.brute.dead || bridge.beast&&!bridge.beast.dead || M.boss))return 6;
    if(M.boss && (M.boss.f?.kind==='colossus'||/great rift/i.test(M.boss.name)))return 6;
    if(run && (M.hurt>0 || ev?.hot&&!ev.realm || H.foes.some(f=>!f.dead&&!f.calm&&f.kind!=='bomb'&&f.dist(pl.x,pl.y+1,pl.z)<30)))return realm?10:5;
    if(story==='bridge'||story==='magic'||story==='vigil'||distance<95)return 4;
    if(space.mode===2||space.mode===3)return 8;
    if(den.on||pl.up?.home||room?.home)return 11;
    if(realm)return space.on==='helheim'||space.on==='niflheim'?14:9;
    if(Island.on(pl.x,pl.z)&&!pl.fly)return 14;
    if(bike.on||H.st.glide)return 2;
    if((pl.fly && (pl.speed>75 || boost&&pl.speed>38)) || H.hero==='speed'&&pl.speed>32)return 13;
    if(pl.fly||space.mode===1)return 3;
    return 1;
  }
  const id=cue(); if(Mu.currentScene()!==active)active=Mu.currentScene();
  if(id!==pending){pending=id;stable=0}
  stable+=elapsed;
  const urgent=[5,6,7,10].includes(id);
  const wait=urgent?0:[5,6,7,10].includes(active)?4:id===13?2.5:id===4?.6:1.6;
  if(id!==active&&stable>=wait){
    active=id;
    Mu.scene(id,urgent?.42:id===4?1.3:2.6);
  }
}
