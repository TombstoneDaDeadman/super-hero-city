// Are people spread through the park, and do they stay out of trees, rocks and water? node shot.mjs index.html 160x90 @parktest.js
(()=>{G.begin();const {pl,P,Pe}=G,K=P.PARK,out=[];let bad=0;const ok=(n,v,x)=>{if(!v)bad++;out.push((v?'ok   ':'FAIL ')+n+' '+x)};const run=s=>{for(let i=0;i<s*20;i++)G.sim(.05)};
for(const [name,x,z] of[['fountain',14,K.z0+225],['lawn',-60,K.z0+300],['lake',20,K.z1-62]]){G.setTime(0);G.drop(x,z,null,0);
 for(const t of[1,60]){run(t);const f=Pe.folk.filter(p=>p.on&&p.ring&&p.ring.roam&&Math.hypot(p.x-pl.x,p.z-pl.z)<115);
  // the most that stand on any one straight line 1 m wide, along either axis: a rectangle of walkers shows up as a spike
  let line=0;for(const a of['x','z'])for(const p of f)line=Math.max(line,f.filter(q=>Math.abs(q[a]-p[a])<.5).length);
  // share of 40 m squares inside the reach that hold somebody
  let sq=0,full=0;for(let i=-3;i<3;i++)for(let j=-3;j<3;j++){const X=pl.x+i*36+18,Z=pl.z+j*36+18;if(Math.hypot(X-pl.x,Z-pl.z)>95||X<K.x0+18||X>K.x1-18||Z<K.z0+18||Z>K.z1-18||Math.hypot((X-P.LAKE.x)/90,(Z-P.LAKE.z)/66)<1)continue;sq++;if(f.some(p=>Math.abs(p.x-X)<18&&Math.abs(p.z-Z)<18))full++}
  const stuck=f.filter(p=>!p.bench&&!Pe.clearAt(p.x,p.z)).length,sit=f.filter(p=>p.sit).length,walk=f.filter(p=>p.a>.3).length;
  ok(name+' after '+t+' s',f.length>70&&line<f.length*.13+3&&full>=sq*.85&&stuck<=1,JSON.stringify({people:f.length,mostOnOneLine:line,squaresUsed:full+'/'+sq,inTreesOrWater:stuck,sitting:sit,walking:walk}))}}
{const f=()=>Pe.folk.filter(p=>p.on&&p.ring&&p.ring.roam&&Math.hypot(p.x-pl.x,p.z-pl.z)<20);const q=f(),d0=q.map(p=>Math.hypot(p.x-pl.x,p.z-pl.z));Pe.scare(pl.x,pl.z,22);run(3);const g=q.filter((p,i)=>Math.hypot(p.x-pl.x,p.z-pl.z)>d0[i]+2).length;ok('they run from trouble',q.length<3||g>=q.length*.7&&!q.some(p=>p.sit&&p.fear>0),g+'/'+q.length)}
return '\n'+out.join('\n')+'\n'+bad+' failures'})()
