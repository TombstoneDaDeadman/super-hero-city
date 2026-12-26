// Freya's second jump and her portals, with every hero: node shot.mjs index.html 160x90 @portaltest.js
(async()=>{G.begin();const out=[];let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;out.push((v?'ok   ':'FAIL ')+n+' '+x)},{H,pl,Fr,Po,Sp,K,Mi}=G,k=G.key,f1=v=>+v.toFixed(1),x=G.P.ax(3),run=(s,f)=>{for(let i=0;i<s*30;i++){f&&f();G.sim(1/30)}},q=s=>document.querySelector(s),press=c=>{dispatchEvent(new KeyboardEvent('keydown',{code:c}));dispatchEvent(new KeyboardEvent('keyup',{code:c}))},calm=()=>{for(const i in k)k[i]=0};
G.Ev.set(0);G.now?.(0);await G.Fi.load();G.pickHero('freya');await Fr.load();
const put=(z=120)=>{calm();G.drop(x-12,z,null,Math.PI);run(.4)};
// ---- second jump ----
put();let y0=pl.y,top=0;H.jump();run(5,()=>top=Math.max(top,pl.y-y0));const one=top;put();y0=pl.y;top=0;H.jump();run(.9);H.jump();run(8,()=>top=Math.max(top,pl.y-y0));ok('one jump about 12 m',one>10&&one<14,f1(one));ok('two jumps over 35 m',top>35&&top<48,f1(top));
put();H.jump();run(.5);H.jump();run(.5);const v=pl.vy;H.jump();ok('no third jump',pl.vy<=v,f1(v)+' '+f1(pl.vy));run(9);ok('down again',pl.ground);
{const hs=G.P.buildings.map(b=>b.top-b.y).filter(isFinite).sort((a,b)=>a-b),n=hs.filter(h=>h<top).length;ok('higher than most buildings',n/hs.length>.6,Math.round(n/hs.length*100)+'% of '+hs.length)}
put();H.jump();run(1);H.jump();k.Space=1;run(3.2);ok('hold to glide after it',H.st.glide,f1(pl.y-y0));calm();run(12);
// ---- opening one ----
const go=(name,by='KeyP')=>{by==='KeyP'?press(by):G.portal();const b=[...q('#menu').querySelectorAll('button')].find(b=>b.textContent.toLowerCase()===name.toLowerCase());if(!b)return'no button '+q('#menu').hidden+' '+q('#toast').textContent;b.click();run(.5);const drew=Fr.S.t>0;run(1.6);return drew&&Po.open()};
const walk=(e,s=2.5)=>{/* turn to it and walk */calm();const w=Po.here();let i=0;for(;i<s*30;i++){const b=e;pl.yaw=Math.atan2(b.x-pl.x,-(b.z-pl.z));k.KeyW=1;const X=pl.x,Z=pl.z,h=Po.here();G.sim(1/30);if(Po.here()!==h||Math.hypot(pl.x-X,pl.z-Z)>12)break}calm();return i<s*30},[A,B]=Po.ends;
put();const o1=go('the Moon');ok('P, choose the Moon, she draws and the arrow opens it',o1===true,o1);const d=Math.hypot(A.x-pl.x,A.z-pl.z);ok('it opens close to her',d>3&&d<6.5,f1(d));const home=[pl.x,pl.z];ok('walks through to the Moon',walk(A)&&Po.here()==='moon'&&pl.ground&&!pl.fly);run(.5);ok('feet on the ground',Math.abs(pl.y-Sp.ground())<.3);ok('a way back stands there',B.on&&B.m.visible&&B.u.uL.value===2,f1(Math.hypot(B.x-pl.x,B.z-pl.z)));
run(3);ok('stays there',Po.here()==='moon'&&pl.ground);H.jump();let hi=0;const g0=pl.y;run(4,()=>hi=Math.max(hi,pl.y-g0));ok('jumps higher on the Moon',hi>30,f1(hi));run(12);ok('and comes down',pl.ground&&Po.here()==='moon');
// ---- every hero, there and back ----
const far=w=>{Sp.land(w);const e=B;return e};
for(const w of['moon','sun']){G.pickHero('freya');put();const o=go(w==='moon'?'the Moon':'the Sun');for(const h of H.ORDER){G.pickHero(h);put.call;calm();const s=Po.ends[0],c=Math.sin(s.yaw),n=-Math.cos(s.yaw);G.drop(s.x-c*4,s.z-n*4,s.y+.02,s.yaw);run(.2);const there=o===true&&walk(A)&&Po.here()===w;run(1.5);const stand=pl.ground&&isFinite(pl.y)&&Po.here()===w;const back=walk(B,6)&&Po.here()==='earth';run(1);ok(h+' to the '+w+' and back',there&&stand&&back&&pl.ground&&Math.hypot(pl.x-s.x,pl.z-s.z)<7,[there,stand,back,f1(Math.hypot(pl.x-s.x,pl.z-s.z))].join())}}
// ---- changing hero there ----
G.pickHero('freya');put();go('the Moon');walk(A);run(.5);G.pickHero('vigil');ok('change hero on the Moon',H.hero==='vigil');run(1);G.pickHero('thor');H.fly();run(2,()=>k.Space=1);calm();G.pickHero('speed');ok('not while flying',H.hero==='thor');Sp.land('moon');run(.5);G.pickHero('freya');ok('Freya again, standing',H.hero==='freya'&&pl.ground,f1(pl.y));
G.pickHero('magic');H.fly();k.Space=k.ShiftLeft=1;run(40);calm();ok('Magic hovers but cannot leave the Moon',Po.here()==='moon'&&pl.y<=901,f1(pl.y));Sp.land('moon');G.pickHero('freya');run(.5);
// ---- from the Moon to the Sun, and home ----
const o2=go('the Sun');ok('from the Moon to the Sun',o2===true&&A.realm==='moon'&&walk(A)&&Po.here()==='sun',o2);run(1);ok('and back to the Moon',walk(B,6)&&Po.here()==='moon');run(.5);const o3=go('Lantern Pier');ok('from the Moon to the pier',o3===true&&walk(A,6)&&Po.here()==='earth'&&G.P.onPier(pl.x,pl.z),o3);run(.5);
// ---- across the city ----
for(const g of G.GATES.filter(g=>g.realm==='earth')){put();const o=go(g.name),w=walk(A);run(1);const e=Math.hypot(B.x-pl.x,B.z-pl.z);ok('to '+g.name,o===true&&w&&pl.ground&&K.clear(pl.x,pl.y+.05,pl.z,K.solidsAt(pl.x,pl.z))&&e<6,[f1(pl.x),f1(pl.y),f1(pl.z)].join());const b=walk(B,4);run(.5);ok(' and back',b&&Math.hypot(pl.x-A.x,pl.z-A.z)<6)}
// ---- when it may not ----
put();H.jump();run(.4);press('KeyP');ok('not in the air',q('#menu').hidden);run(4);G.pickHero('power');press('KeyP');ok('only Freya opens them',q('#menu').hidden);G.pickHero('freya');put();go('the Moon');Mi.start('freya','fight');run(1);ok('a mission closes it',!Po.open());press('KeyP');ok('and none opens in a mission',q('#menu').hidden);Mi.stop();
ok('may not fly to space',!Sp.S.free);out.push(bad+' failures');return out.join('\n')})()
