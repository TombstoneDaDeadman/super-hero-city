// Does the traffic look like traffic? node shot.mjs index.html 160x90 @traffictest.js
// Counts rows of cars driving side by side, and checks for crashes, red lights run, and streets that seize up.
(()=>{const {Pr,P}=G,cs=Pr.cars,out=[];let bad=0;const ok=(n,v,x)=>{if(!v)bad++;out.push((v?'ok   ':'FAIL ')+n+' '+x)};
const dt=.05,T0=80,T1=320;let rows4=0,rows3=0,chance=0,moving=0,all=0,N=0,hit=0,near=1e9,red=0,hist={},swaps=0,jerk=0,maxStop=0;const was=new Map(),still=new Map(),px=new Map();
const wide=()=>{const m={};for(const c of cs)if(c.l.axis==='z'){const k=Math.round(c.l.lo)+'|'+(Math.floor((c.l.c+500)/40));(m[k]||=[]).push(c)}return Object.values(m)};
for(let i=0,t=0;t<T1;i++,t=i*dt){Pr.stepTraffic(dt,t,null,null);if(t<T0){for(const c of cs)was.set(c,c.l);continue}
 const ph=Pr.phase(t);for(const c of cs){const a=c.l.axis,go=a==='z'?ph.ave:ph.str;if(was.get(c)!==c.l){swaps++;was.set(c,c.l)}const s0=px.get(c);if(s0!=null&&Math.abs(c.s-s0)<3&&go===0)for(const [p,h] of c.l.stops){const f=(p-c.s)*c.l.dir-h-2.4,g=(p-s0)*c.l.dir-h-2.4;if(g>=0&&f<0)red++}px.set(c,c.s);const w=c.v<.2?(still.get(c)||0)+dt:0;still.set(c,w);maxStop=Math.max(maxStop,w)}
 if(i%10)continue;N++;for(const c of cs){all++;if(c.v>1)moving++}
 for(const g of wide()){const mv=g.filter(c=>c.v>4);for(const c of mv){const r=mv.filter(o=>(c.s-o.s)*c.l.dir>=0&&Math.abs(c.s-o.s)<4),n=new Set(r.map(o=>o.l)).size;if(n>=4)rows4++;else if(n===3)rows3++}}
 if(i%40===0)for(let a=0;a<cs.length;a++)for(let b=a+1;b<cs.length;b++){const A=cs[a],B=cs[b];if(A.l.axis!==B.l.axis)continue;const z=A.l.axis==='z',al=z?Math.abs(A.pos[2]-B.pos[2]):Math.abs(A.pos[0]-B.pos[0]),la=z?Math.abs(A.pos[0]-B.pos[0]):Math.abs(A.pos[2]-B.pos[2]);if(la<1.75){const H=c=>c.k===3?1.1:c.k===2?3.15:2.4,need=H(A)+H(B);if(al<need)hit++;near=Math.min(near,al-need)}}}
ok('rows of four side by side',rows4/N<.35,(rows4/N).toFixed(2)+' in the whole city at any moment');ok('rows of three',rows3/N<3.5,(rows3/N).toFixed(2));ok('cars inside each other',!hit,hit+' closest '+near.toFixed(2)+' m');ok('red lights run',!red,red);ok('traffic keeps moving',moving/all>.4&&maxStop<75,(moving/all*100).toFixed(0)+'% moving, longest wait '+maxStop.toFixed(0)+' s');ok('lane changes',swaps>20,swaps+' in 4 minutes');
return '\n'+out.join('\n')+'\n'+bad+' failures'})()
