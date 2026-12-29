// Odin's portals in the air and in space: node shot.mjs index.html 160x90 @airportaltest.js
(async()=>{G.begin();const out=[],{pl,Po,Sp,H}=G,k=G.key,q=s=>document.querySelector(s),run=(s,f)=>{for(let i=0;i<s*30;i++){f&&f();G.sim(1/30)}},key=c=>{dispatchEvent(new KeyboardEvent('keydown',{code:c}));dispatchEvent(new KeyboardEvent('keyup',{code:c}))};let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;out.push((v?'ok   ':'FAIL ')+n+' '+x)},f=v=>Math.round(v*10)/10;
G.Ev.set(0);G.now?.(0);await G.Fi.load();G.pickHero('odin');await G.Od.load();const [A,B]=Po.ends,X=G.P.ax(3);
const cut=r=>{if(Po.open()){key('KeyV');run(.6)}key('KeyV');if(q('#tree').hidden)return'no tree: '+q('#toast').textContent;const wasOn=!G.Yg.NODES;q('#tree [data-realm='+r+']').click();if(!q('#tree').hidden){key('Escape');return'cannot choose '+r}run(2.6);return Po.open()||'not open: '+q('#toast').textContent};
const fly=(e,s=5)=>{for(const i in k)k[i]=0;const h=Po.here();let i=0;for(;i<s*30;i++){pl.yaw=Math.atan2(e.x-pl.x,-(e.z-pl.z));pl.pitch=0;k.KeyW=1;G.sim(1/30);if(Po.here()!==h)break}k.KeyW=0;return i<s*30};
// in the air over the city
const up=y=>{G.Sp.reset();G.drop(X,120,null,Math.PI);run(.3);pl.fly=true;pl.ground=false;pl.y=y;run(.4)};
for(const y of[60,400,2500,6000]){up(y);const y0=pl.y,o=cut('moon');ok('in the air at '+y+' m',o===true&&Math.abs(A.y+.8-pl.y)<1&&pl.fly,o+' '+f(pl.y));const th=fly(A)&&Po.here()==='moon';run(1.5);ok(' to the Moon, on his feet',th&&pl.ground);const b=fly(B,6)&&Po.here()==='earth';ok(' and back into the sky, flying',b&&pl.fly&&Math.abs(pl.y-y0)<4,f(pl.y)+' '+Sp.S.mode);run(1);ok(' he stays up',pl.fly&&Math.abs(pl.y-y0)<5,f(pl.y))}
// flying fast when he calls it
up(300);k.KeyW=k.ShiftLeft=1;run(2);k.KeyW=k.ShiftLeft=0;ok('from full flight too',cut('sun')===true&&fly(A)&&Po.here()==='sun');run(1);
// over water
G.Sp.reset();G.drop(-1100,0,null,0);run(2);ok('out of the water',cut('moon')===true,[pl.swim,pl.fly,f(pl.y)].join());
// in space
const space=()=>{Sp.drift(20000,90000,-30000,1);run(.5)};space();ok('in space',Po.here()==='space'&&Sp.S.mode===2);k.KeyW=k.ShiftLeft=1;run(3);k.KeyW=k.ShiftLeft=0;const P0=Sp.S.p.clone(),o=cut('moon');ok('he opens one in space, at speed',o===true&&A.realm==='space',o);ok('close in front of him, and it stays there',Math.hypot(A.x-pl.x,A.y-pl.y,A.z-pl.z)<9,f(Math.hypot(A.x-pl.x,A.y-pl.y,A.z-pl.z)));const at=Sp.S.p.clone();{const d=()=>Math.hypot(A.x-pl.x,A.z-pl.z),d0=d();pl.yaw=A.yaw+Math.PI;k.KeyW=1;run(.4);k.KeyW=0;ok('flying away leaves it behind',d()>d0+3,f(d0)+' '+f(d()));run(1)}
{const near=()=>{const d=A;return Math.hypot(d.x-pl.x,d.z-pl.z)};ok('through it to the Moon',near()<4000&&(()=>{Sp.drift(A.p.x-Math.sin(A.yaw)*6,A.p.y+.8,A.p.z+Math.cos(A.yaw)*6,A.yaw);run(.1);return fly(A,6)&&Po.here()==='moon'})(),Po.here()+' '+f(near()))}run(1.5);ok('standing there',pl.ground);
G.pickHero('freya');await G.Fr.load();run(.3);const t=fly(B,2);ok('who cannot fly in space is kept from it',!t&&Po.here()==='moon'&&/Only Atlas/.test(q('#toast').textContent),q('#toast').textContent);run(2.2);G.pickHero('odin');run(.3);pl.yaw=0;ok('Odin goes back out',fly(B,8)&&Po.here()==='space'&&pl.fly&&Sp.S.p.distanceTo(at)<4000,Po.here()+' '+f(Sp.S.p.distanceTo(at)));run(1);ok('and flies on',isFinite(pl.x+Sp.S.p.x)&&Sp.S.mode===2);key('KeyV');run(1);ok('closes it there',!Po.open()&&!A.m.visible&&!B.m.visible);
space();ok('from space home to Midgard',cut('earth')===true&&fly(A,6)&&Po.here()==='earth',Po.here());run(4);ok('safe on the street',pl.ground&&Sp.S.mode===0,f(pl.y));
await G.getAsgard();space();ok('from space to Asgard',cut('asgard')===true&&fly(A,6)&&Po.here()==='asgard',Po.here());run(1);{ok('back to the stars',fly(B,8)&&Po.here()==='space',Po.here())}
G.toAsgard(0);run(.5);H.jump();k.Space=1;run(1.2);k.Space=0;run(.5);ok('in the air in Asgard',cut('moon')===true&&A.y>14.5,f(A.y));Sp.land('moon');H.jump();k.Space=1;run(1.5);k.Space=0;run(.5);ok('above the Moon',cut('sun')===true&&A.y>Sp.ground()+3&&fly(A,6)&&Po.here()==='sun',f(A.y));
// Freya still needs the ground
G.Sp.reset();G.pickHero('freya');G.drop(X-12,120,null,Math.PI);run(1);Po.close();H.jump();run(.4);key('KeyV');ok('Freya still needs firm ground',q('#tree').hidden);
out.push(bad+' failures');return out.join('\n')})()
