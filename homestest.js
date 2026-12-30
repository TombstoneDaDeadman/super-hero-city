// The heroes' homes: every one opens, can be walked through, has its places to use, and gets ready without holding the game up. node shot.mjs index.html 160x90 @homestest.js
(()=>{const {pl,K,Ho,Hr,H}=G,out=[];let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;out.push((v?'ok   ':'FAIL ')+n+' '+x)};G.begin();
const run=s=>{for(let i=0;i<s*30;i++)G.sim(1/30)};let nan=0;
for(const e of Ho.HOMES){if(e.go||!Hr.rooms[e.hero])continue;const b=e.b,fl=e.hero==='magic'?[0,1]:[e.floor];
 for(const f of fl){const n=e.hero+(fl.length>1?'@'+f:'');/* ready ahead of time: how long the longest piece takes */let big=0,sum=0,steps=0;const g=Hr.make(e,f);let s,r=null;do{const t=performance.now();s=g.next();const d=performance.now()-t;big=Math.max(big,d);sum+=d;steps++;if(s.value?.g)r=s.value}while(!s.done);
  r.g.traverse(m=>{if(m.geometry){m.geometry.computeBoundingBox();const q=m.geometry.boundingBox;if(!isFinite(q.min.x+q.max.y+q.max.z))nan++}});Hr.free(r);
  ok(n+' is built in small pieces',steps>20,steps+' pieces, longest '+big.toFixed(0)+' ms, all '+(sum/1000).toFixed(1)+' s, '+r.tris+' triangles, '+r.col.length+' solid');
  if(f>0){G.goUp(b,f);ok(n+' is the home upstairs',pl.up?.home===e)}else G.goLobby(b);
  const rm=f>0?pl.up:K.active.get(b.id);ok(n+' room',rm?.home===e&&rm.name===e.name,rm?.name);if(rm?.home!==e)continue;run(.3);
  const x0=pl.x,z0=pl.z,y=b.y+(f>0?pl.y-b.y:0)+.02,S=.14,seen=new Set(),q=[[0,0]],free=[];seen.add('0,0');
  while(q.length&&seen.size<30000){const [i,j]=q.pop(),x=x0+i*S,z=z0+j*S;if(x<rm.x0-.2||x>rm.x1+.2||z<rm.z0-.2||z>rm.z1+.2||!K.clear(x,y,z,K.solidsAt(x,z)))continue;free.push([x,z]);for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+a)+','+(j+c);if(!seen.has(k)){seen.add(k);q.push([i+a,j+c])}}}
  const area=free.length*S*S;ok(n+' can be walked through',area>rm.W*rm.D*.25,area.toFixed(0)+' of '+(rm.W*rm.D).toFixed(0)+' square metres');
  const miss=[];let hit=0;for(const s of rm.spots){const p=free.filter(a=>Math.hypot(a[0]-s.x,a[1]-s.z)<s.r*.9);if(!p.length){miss.push(s.text);continue}if(s.go!=='rest'&&s.go!=='lights'&&!rm.words[s.go])miss.push('no words: '+s.go);p.sort((a,c)=>Math.hypot(a[0]-s.x,a[1]-s.z)-Math.hypot(c[0]-s.x,c[1]-s.z));pl.x=p[0][0];pl.z=p[0][1];pl.y=y-.02;pl.vx=pl.vz=0;pl.ground=true;G.look();if(G.act()?.text===s.text)hit++;else miss.push(s.text+' shows '+G.act()?.text)}
  ok(n+' places to use',!miss.length&&rm.spots.length,hit+' of '+rm.spots.length+' '+miss.join(' | '));
  if(!b.noLift||e.hero==='magic'){const p=free.filter(a=>Math.hypot(a[0]-rm.lift[0],a[1]-rm.lift[1])<1.7)[0];if(p){pl.x=p[0];pl.z=p[1];G.look()}ok(n+' way out',!!p&&G.act()?.text===rm.wayText,G.act()?.text);if(p&&e.hero==='magic'){G.act().go();ok(n+' stairs',f?!pl.up:pl.up?.home===e)}}
 }}
ok('no broken shapes',!nan);G.Hr.lights(true);return '\n'+out.join('\n')+'\n'+(bad?bad+' FAILED':'all good')})()
