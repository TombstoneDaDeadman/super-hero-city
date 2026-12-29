(async()=>{/* plays the bridge fight from start to finish. MODE: play, lose (knocked out and deck checks) ; LIMIT in seconds of play */
const U=await import('/js/utgar.js');await U.load();G.begin();const pl=G.pl,k=G.key,H=G.H,M=G.Mi.M,Br=G.Br,Fd=G.Fd,f1=v=>+(+v).toFixed(1),log=[],LIM=+'LIMIT',MODE='MODE';let seed=7;Math.random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
G.pickHero('power');G.Mi.start('power','bridge');let last='',lw=0,ltalk='',maxF=0,mt=0,worst=0,sims=0,T=0;const waves={};
const step=()=>{const t0=performance.now();G.sim(1/30);const d=performance.now()-t0;mt+=d;sims++;if(d>worst){worst=d;G.wt=f1(M.time)+' w'+Br.S.wave}T+=1/30;maxF=Math.max(maxF,H.foes.filter(f=>!f.dead).length);if(Br.S.wave!==lw){lw=Br.S.wave;waves[lw]=f1(M.time);log.push('--- wave '+lw+' at '+f1(M.time))}if(M.goal!==last){last=M.goal;log.push(f1(M.time)+' '+M.goal+' | hp '+f1(M.hp)+' field '+f1(Fd.S.charge)+' foes '+H.foes.map(f=>f.kind+f1(f.hp)).join())}if(M.talk&&M.talk.text!==ltalk){ltalk=M.talk.text;log.push('     '+M.talk.who+': '+ltalk)}};
const run=s=>{for(let i=0;i<s*30&&M.on;i++)step()};const quiet=()=>{for(const q in k)k[q]=0};
const face=(p,h=0)=>{const c=G.cam.position;pl.yaw=Math.atan2(p.x-c.x,-(p.z-c.z));pl.pitch=Math.max(-1.2,Math.min(1.1,Math.atan2(p.y+h-c.y,Math.hypot(p.x-c.x,p.z-c.z))))};
const aim=(a)=>{if('KeyRight' in {})0;k.aim=a?1:0};let trace=[];
const S=Br.S;try{while(M.on&&T<LIM&&!(UNTIL)){quiet();const menu=document.querySelector('#menu');if(!menu.hidden){log.push('menu: '+menu.innerText.replace(/\n+/g,' / '));menu.querySelector('div button').click();run(.1);continue}
 const live=H.foes.filter(f=>!f.dead&&!f.quiet&&!(f.rise>0)),b=live.sort((a,c)=>a.p.distanceTo(pl)-c.p.distanceTo(pl))[0],mk=M.mark,g=Br.S.brute;
 if(/Hold brace and take/.test(M.goal)){aim(1);if(mk||b)face(b.p,4);step();continue}
 if(/Let the force/.test(M.goal)){aim(0);H.press('a3');run(.3);continue}
 if(/failing support|Hold brace|Wrong side/.test(M.goal)&&mk){const d=Math.hypot(mk.x-pl.x,mk.z-pl.z);if(pl.fly)G.fly();if(d>2.2){pl.yaw=Math.atan2(mk.x-pl.x,-(mk.z-pl.z));k.KeyW=1;aim(0)}else aim(1);step();continue}
 if(g&&!g.dead){const wind=g.wind>0&&g.act,d=g.dist(pl.x,pl.y+1,pl.z);trace.push(g.act||'-');if(wind&&g.wind<.24&&(d<14)){pl.yaw=Math.atan2(g.p.x-pl.x,-(g.p.z-pl.z));aim(1);run(.36);aim(0);continue}if(g.run>0&&d<16){pl.yaw=Math.atan2(g.p.x-pl.x,-(g.p.z-pl.z));aim(1);step();continue}
  const l=live.filter(f=>f.goal)[0];if(l){const D=l.dist(pl.x,pl.y+1,pl.z);face(l.p,4);if(D<14)H.press('melee');else{k.KeyW=1;k.ShiftLeft=1}step();continue}
  if(Fd.S.charge>85&&d<10){H.press('a3');run(.2);continue}}
 if(b){const d=b.dist(pl.x,pl.y+1,pl.z);if(b.kind==='drone'){face(b.p);k.fire=1;step();continue}pl.yaw=Math.atan2(b.p.x-pl.x,-(b.p.z-pl.z));if(d<13){H.press('melee');run(.12)}else{k.KeyW=1;step()}continue}
 step()}}catch(e){log.push('ERROR '+e.stack.slice(0,900))}
if('UNTIL'!=='false'){AFTER;G.draw()}const br=document.querySelector('#brief');const cnt={};trace.forEach((a,i)=>{if(a!==trace[i-1])cnt[a]=(cnt[a]||0)+1});
return'on '+M.on+' T'+f1(T)+' waves '+JSON.stringify(waves)+' most foes '+maxF+' sim ms avg '+f1(mt/sims)+' worst '+f1(worst)+' @'+G.wt+' moves '+JSON.stringify(cnt)+'\nstats '+JSON.stringify(Br.S.stats)+' story '+localStorage.getItem('shc-story')+' best '+localStorage.getItem('shc-best')+'\nend '+(br.hidden?'-':br.innerText.replace(/\n+/g,' / '))+' bodies '+G.L.bodies.length+' foes '+H.foes.length+'\n'+log.slice(0,90).join('\n')})()
