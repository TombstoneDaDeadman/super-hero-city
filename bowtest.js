// Before the fall Asgard bows to Odin, and to nobody else: node shot.mjs index.html 160x90 @bowtest.js
(async()=>{const out=[];let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;out.push((v?'ok   ':'FAIL ')+n+' '+x)},{H,pl}=G,k=G.key,run=(s,f)=>{for(let i=0;i<s*30;i++){f&&f();G.sim(1/30)}},calm=()=>{for(const i in k)k[i]=0};
G.Ev.set(0);G.begin();const As=await G.getAsgard(),{folk}=await import('./js/asgard-folk.js');await G.Fi.load();G.pickHero('odin');await G.Od.load();
const bows=p=>p.rk&&p.rv>0&&p.pc>=19&&p.pc<=22,at=(x,z,v=0)=>{calm();G.toAsgard(v);G.drop(As.OX+x,z,As.ground(As.OX+x,z)+.05,0,'asgard');run(.3)},far=()=>{at(0,300);run(1)};
// walks up the avenue
const walk=(v=0,s=16)=>{far();at(0,-52,v);pl.yaw=0;const seen=new Set(),twice=new Set(),up=new Set();let over=0,most=0;k.KeyW=1;run(s,()=>{pl.yaw=0;let n=0;for(const p of folk){if(!p.on)continue;if(bows(p)){n++;if(up.has(p))twice.add(p);seen.add(p);if(p.a>.35&&p.rv>1.6)over++}else if(seen.has(p))up.add(p)}most=Math.max(most,n)});calm();return{seen,twice,up,over,most}};
let r=walk();const by=q=>[...r.seen].filter(p=>p.rk===q).length;ok('they bow as he walks by',r.seen.size>12,r.seen.size+' bowed, '+r.most+' at once: '+[19,21,20,22].map(by).join());ok('the guards at their posts kneel',[...r.seen].filter(p=>p.post).every(p=>p.rk===20)&&by(20)>0,by(20));ok('the guards on their rounds bow with the spear',by(22)>0,by(22));ok('nobody walks while bowing',r.over===0,r.over);ok('nobody bows twice in passing',r.twice.size===0,r.twice.size);ok('and they go on afterwards',r.up.size>r.seen.size*.5,r.up.size);
if(r.seen.size){const p=[...r.seen].find(p=>!p.post&&p.way);const s=p.s;far();run(3);ok('they walk again',Math.abs(p.s-s)>.5||p.a>.2)}
{at(-7.6+2,166+6);run(2.5);const g=folk.find(p=>p.post&&Math.hypot(p.x+7.6,p.z-166)<.5);const f=Math.atan2(pl.x-As.OX-g.x,-(pl.z-g.z)),e=Math.atan2(Math.sin(f-g.yaw),Math.cos(f-g.yaw));ok('a kneeling guard faces him',bows(g)&&g.pc===20&&Math.abs(e)<.35,e.toFixed(2));run(14);ok('and does not kneel for ever',!bows(g)&&g.pc===13,g.pc)}
{far();at(0,-60);H.jump();run(.8);k.KeyW=1;pl.pitch=0;let n=new Set();run(3,()=>folk.forEach(p=>bows(p)&&n.add(p)));calm();ok('they bow when he flies low over them too',n.size>3&&pl.fly,n.size)}
{far();at(0,-60);const t=folk.filter(p=>p.on&&p.way);k.KeyW=k.ShiftLeft=1;let falls=0;run(5,()=>{pl.yaw=0;falls=Math.max(falls,t.filter(p=>p.fall>0).length)});calm();ok('he does not knock his own people over',falls===0,falls)}
{r=walk(2,8);ok('not in the healing version',r.seen.size===0,r.seen.size)}
{far();at(0,-60);As.scare(pl.x-As.OX,pl.z,30);run(1);const n=folk.filter(p=>p.fear&&bows(p)).length;ok('whoever is afraid runs and does not bow',n===0,n)}
for(const h of['thor','freya','power']){G.pickHero(h);r=walk(0,5);ok('nobody bows to '+H.cur().name,H.hero===h&&r.seen.size===0,r.seen.size)}
{G.pickHero('odin');at(0,-60);run(1.5);const n=folk.filter(bows).length;G.pickHero('thor');run(1.2);ok('they stop when he turns into somebody else',n>0&&folk.filter(bows).length===0,[n,folk.filter(bows).length,H.hero,folk.filter(bows).map(p=>[p.rv.toFixed(1),p.pose,p.on].join(' '))].join())}
out.push(bad+' failures');return out.join('\n')})()
