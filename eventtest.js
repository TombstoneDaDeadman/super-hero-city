// City events: every hero stops crimes and beats attacks, ignored events end by themselves, and the setting works.
// node shot.mjs index.html 160x90 @eventtest.js      (replace ALL with a hero to test only that one)
(()=>{G.begin();const {pl,key:k,H,Mi,Me,Ev,Pe,P}=G,M=Mi.M,out=[];let bad=0;const only='ALL',ok=(n,v,x='')=>{if(!v)bad++;out.push((v?'ok   ':'FAIL ')+n+' '+x)};
const run=(s,f)=>{for(let i=0;i<s*30;i++){if(f&&f(i))return true;G.sim(1/30);if(!isFinite(pl.x+pl.y+pl.z)){ok('numbers',false);return true}}},toast=()=>document.querySelector('#toast').textContent;
const face=(p,h=0)=>{const c=G.cam.position;pl.yaw=Math.atan2(p.x-c.x,-(p.z-c.z));pl.pitch=Math.max(-1.3,Math.min(1.2,Math.atan2(p.y+h-c.y,Math.hypot(p.x-c.x,p.z-c.z))))};
const reset=()=>{for(const q in k)k[q]=0;Mi.stop();H.st.shield=false;pl.fly=false;G.drop(P.ax(3)-12.6,P.S[13].z+13,null,0);run(.3)};
/** a plain player: walks up and punches, shoots what flies */
const play=(h,limit)=>{let low=100,down=0,t0=toast();const r=run(limit,i=>{if(!M.ev)return true;low=Math.min(low,M.hp);const s=M.ev.site,L=H.foes.filter(f=>!f.dead).sort((a,b)=>a.p.distanceTo(pl)-b.p.distanceTo(pl)),f=L.find(f=>f.run)||L[0];k.KeyW=0;if(!f){k.fire=0;return}const fd=Math.hypot(f.p.x-pl.x,f.p.z-pl.z);if(fd>(M.ev.kind==='crime'?60:70)&&i%30===0){pl.vx=pl.vz=0;pl.x=f.p.x+5;pl.z=f.p.z+3;pl.y=f.p.y+.3;pl.fly=false;down++}
  face(f.p,f.eye||0);k.KeyW=k.ShiftLeft=fd>4?1:0;const air=h!=='speed'&&f.p.y-pl.y>3.2||f.kind==='wisp'||f.kind==='drone'&&fd>6;k.fire=air&&h!=='speed'?1:0;if(h==='magic'&&air&&i%9===0)H.press('fire');if(!air&&i%7===0||f.kind==='colossus'&&fd<9&&i%7===0)H.press('melee');if(h==='speed'&&f.kind==='drone'&&fd<7&&i%20===0)G.jump()});for(const q in k)k[q]=0;return{done:!M.ev,low:Math.round(low),jumps:down,say:toast()}};
Ev.set(2);if(only==='ALL'){
 ok('starts in time',Math.abs(Ev.S.crime-75)<1&&Math.abs(Ev.S.attack-300)<1);reset();Ev.set(2);run(82,()=>!!M.ev);ok('a first crime comes by itself',M.ev?.kind==='crime',M.goal);
 const c0=Ev.S.stopped.crime,n0=pl.x;run(125,()=>!M.ev);ok('ignored, it ends without a menu',!M.ev&&document.querySelector('#brief').hidden&&Ev.S.stopped.crime===c0&&pl.x===n0,toast());ok('nobody left behind',H.foes.length===0&&!Pe.folk.some(p=>p.act&&!p.act.free),H.foes.length);
 Ev.set(0);run(5);Ev.S.crime=Ev.S.attack=-1;run(5);ok('off means off',!M.ev);Ev.set(3);ok('intense comes sooner',Ev.S.crime<=25);
 Ev.call('attack');Mi.start('power');run(1);Ev.S.crime=0;run(1);ok('a mission ends the event and keeps others away',M.on==='power'&&!M.ev);reset();
 Ev.set(2);G.goUp(G.doors[40],1);Ev.S.crime=0;run(3);ok('none while indoors',!M.ev);reset();
 const kinds=[0,0];for(let i=0;i<40;i++){G.drop(P.ax(i%2?2:4)-12.6,P.S[4+i%17].z+13,null,0);const e=Ev.call('crime');if(e){kinds[0]++;run(.1);if(H.foes.some(f=>G.K.terrain(f.p.x,f.p.z)>f.p.y+1||f.p.y>G.K.terrain(f.p.x,f.p.z)+1.5))ok('criminals on the pavement',false,e.name+' '+[e.site.x,e.site.z])}else kinds[1]++;Mi.stop()}ok('crimes are found all over town',kinds[1]<5,kinds.join(' found, not found '));
 for(const [n,x,z] of[['pier',-660,302],['park',P.PARK.x0+110,P.PARK.z0+200]]){G.drop(x,z,n==='pier'?P.PIER.y+.1:null,0);run(.2);const e=Ev.call('crime');ok('crime near the '+n,!!e,M.goal+(e?.site.y??''));Mi.stop()}
 reset();Ev.call('attack',{k:'raid'});M.ev.hot=true;run(.5);M.hp=-1;run(.2);ok('knocked out: back a street away, no menu',!!M.ev&&M.hp>50&&document.querySelector('#brief').hidden&&Math.hypot(pl.x-M.ev.site.x,pl.z-M.ev.site.z)>40,Math.round(Math.hypot(pl.x-M.ev.site.x,pl.z-M.ev.site.z))+' m');
 reset();Ev.call('attack',{k:'raid'});run(235,()=>!M.ev);ok('an ignored attack ends',!M.ev,toast())}
for(const h of only==='ALL'?H.ORDER:[only]){H.choose(h,true);reset();for(let q=0;q<3;q++){reset();const e=Ev.call('crime');if(!e){ok(h+' crime',false,'none');continue}const g=M.goal||e.name,w=play(h,150);ok(h+' '+e.name,w.done&&/stopped/.test(w.say),JSON.stringify(w))}
 for(const a of['raid','swarm','rift','giant']){reset();let e=null;for(let i=0;i<9&&!e;i++){e=Ev.call('attack',{k:a});if(e?.kind!=='attack'||a==='giant'&&!P.AVE.slice(2,5).some(n=>true)){Mi.stop();e=null}}if(!e){ok(h+' '+a,false,'none');continue}run(1);const t=M.time,w=play(h,420);ok(h+' '+a+' in '+e.name,w.done&&/beaten/.test(w.say),JSON.stringify(w)+' '+Math.round(e.t)+' s')}}
reset();run(2);ok('everything cleaned up',H.foes.length===0,Mi.group.children.length+' left in the scene');try{localStorage.removeItem('shc-stopped')}catch{}Ev.set(2);
return '\n'+out.join('\n')+'\n'+bad+' failures'})()
