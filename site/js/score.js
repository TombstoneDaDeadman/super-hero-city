import * as Island from './black.js';
import * as Mu from './music.js';

// Called after mission, event and realm simulation. Timers use real seconds.
const combat=id=>[5,6,7,10].includes(id);
const realmTheme=id=>id==='helheim'||id==='niflheim'?14:9;
let pending=1,since=0,changed=0,lastRun=null,nextSample=0;
export function prepare(id){Mu.prepare(realmTheme(id))}
export function arrive(id){
  pending=realmTheme(id);
  since=changed=performance.now();
  Mu.interrupt();
  Mu.scene(pending,'portal');
}
export function update(dt,pl,H,M,bike,den,room,space,war,bridge,boost,now=performance.now()){
  // Simulation time slows during combat and on heavy frames. Audio does not.
  if(now<nextSample)return;
  nextSample=now+85;
  const ev=M.ev, story=M.on&&(M.kind||M.on), realm=space.mode===4;
  const active=Mu.currentScene();
  const run=ev||M.on;
  if(run && run!==lastRun)Mu.interrupt();
  lastRun=run;
  Mu.dialogue(!!M.talk);
  const goal=ev?.site;
  const distance=goal?Math.hypot(pl.x-goal.x,pl.y-goal.y,pl.z-goal.z):Infinity;
  function cue(){
    if(realm){
      if(ev?.realm && (war.live || war.chief || !ev.war))return 10;
      if(M.on && (M.boss||M.hurt>0||H.foes.some(f=>!f.dead&&!f.calm&&f.dist(pl.x,pl.y+1,pl.z)<30)))return 10;
      return realmTheme(space.on);
    }
    if(space.mode===2||space.mode===3)return 8;
    if(ev?.hunt || ev?.pursuing && ev.hot || story==='speed' && M.left!=null)return 7;
    if(story==='bridge' && (bridge.brute&&!bridge.brute.dead || bridge.beast&&!bridge.beast.dead || M.boss))return 6;
    if(M.boss && (M.boss.f?.kind==='colossus'||M.boss.f?.kind==='loki'||/great rift/i.test(M.boss.name)))return 6;
    if(run && (M.hurt>0 || ev?.hot&&!ev.realm || H.foes.some(f=>!f.dead&&!f.calm&&f.kind!=='bomb'&&f.dist(pl.x,pl.y+1,pl.z)<30)))return realm?10:5;
    if(story==='bridge'||story==='magic'||story==='vigil'||distance<95)return 4;
    if(den.on||pl.up?.home||room?.home)return 11;

    if(Island.on(pl.x,pl.z)&&!pl.fly)return 14;
    if(bike.on||H.st.glide)return 2;
    if((pl.fly && (pl.speed>(active===13?55:75) || boost&&pl.speed>38)) || H.hero==='speed'&&pl.speed>(active===13?24:32))return 13;
    if(pl.fly||space.mode===1)return 3;
    return 1;
  }
  const id=cue();
  if(id!==pending){pending=id;since=now}
  if(active===id)return;
  const urgent=combat(id);
  // Don't play three intros in a single takeoff, or abandon a fight between waves.
  const wait=urgent?(active===6&&id===5?3700:0):
    combat(active)?6200:id===8?450:id===4?1100:id===13?2700:
    active===13||id===1?3900:1800;
  if(now-since<wait)return;
  if(!urgent && id!==8 && id!==4 && changed && now-changed<6500)return;
  changed=now;
  Mu.scene(id,urgent?'action':combat(active)?'release':'travel');
}
