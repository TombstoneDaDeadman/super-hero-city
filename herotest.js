// what each hero can do, checked by doing it: node shot.mjs index.html 160x90 @herotest.js
(()=>{G.begin();const o=[],pl=G.pl,k=G.key,H=G.H,P=G.P,run=(s,f)=>{for(let i=0;i<s*30;i++){f&&f();G.sim(1/30)}},f1=v=>+v.toFixed(1);
const T=(n,f)=>{let r;try{r=f()}catch(e){r=[false,e.message+e.stack.split('\n')[1]]}for(const q in k)k[q]=0;o.push((r[0]?'ok   ':'FAIL ')+n+' '+r.slice(1).join(' '))};
const street=(kd,d=1.9,n=2)=>{const it=G.L.items.filter(i=>i.kind===kd&&!i.body&&Math.abs(Math.sin(i.o.r))<.5).sort((a,b)=>Math.hypot(a.x+78,a.z-150)-Math.hypot(b.x+78,b.z-150))[n];const c=[P.ax(3),P.ax(2),P.ax(4)].sort((a,b)=>Math.abs(a-it.x)-Math.abs(b-it.x))[0],q=Math.sign(c-it.x);G.drop(it.x+q*d,it.z,null,-q*Math.PI/2);run(.3);return it};
for(const kd of['car0','car1','car2','tree','hydrant','bin','mailbox','bench','kiosk'])T('powerhouse lifts '+kd,()=>{G.pickHero('power');const it=street(kd,kd==='kiosk'?2.6:kd.startsWith('car')?1.9:1.1);H.press('a1');run(1.2);const b=H.st.hold;if(!b)return[false,'near '+H.st.near?.name];pl.x=P.ax(3)-1;pl.z=150;pl.y=P.G(pl.x,pl.z);pl.yaw=0;pl.pitch=.1;run(.3);const a=b.p.clone();H.press('fire');let t=0;while(!b.sleep&&!b.gone&&t<15){G.sim(1/30);t+=1/30}return[b.p.distanceTo(a)>8&&b.p.y>P.G(b.p.x,b.p.z)-3,f1(b.p.distanceTo(a))+' m in '+f1(t)+' s']});
T('punch moves a car',()=>{street('car0',1.9,5);const n=G.L.bodies.length;H.press('fire');run(1);return[G.L.bodies.length>n]});
T('take a car out of traffic',()=>{const c=G.Pr.cars.find(c=>c.l.axis==='z'&&Math.abs(c.pos[2])<700),n=G.Pr.cars.length;const b=G.L.wakeCar(c);run(2);return[G.Pr.cars.length===n-1&&!!b]});
T('vigilante cannot lift a car',()=>{G.pickHero('vigil');street('car0',1.9,7);return[!H.st.near]});
T('speedster speed',()=>{G.pickHero('speed');G.drop(P.ax(2)+4,900,null,0);k.KeyW=k.ShiftLeft=1;run(4);const a=pl.speed;k.fire=1;run(5);return[a>50&&pl.speed>180,f1(a),f1(pl.speed)]});
T('speedster runs on water',()=>{G.drop(P.westX(300)+30,300,null,-Math.PI/2);k.KeyW=k.ShiftLeft=1;run(4);const w=G.K.wet(pl.x,pl.z)&&!pl.swim;k.KeyW=0;run(4);const s=pl.swim;k.KeyW=1;run(3);return[w&&s&&!pl.swim,w,s,pl.swim]});
T('slow the world',()=>{k.aim=1;run(1);const s=H.st.slow;k.aim=0;run(2);return[s<.2&&H.st.slow===1,f1(s)]});
T('whirlwind',()=>{street('bin',3);const n=G.L.bodies.length;H.press('a1');run(1);return[G.L.bodies.length>n,G.L.bodies.length-n]});
T('long leap',()=>{G.pickHero('vigil');G.drop(P.ax(3),200,null,0);k.KeyW=k.ShiftLeft=1;run(1);G.jump();const x=pl.x,z=pl.z,y=pl.y;let t=0;while(pl.y>y-.1&&t<4||t<.3){G.sim(1/30);t+=1/30}return[Math.hypot(pl.x-x,pl.z-z)>24,f1(Math.hypot(pl.x-x,pl.z-z))+' m at the same height']});
T('glide',()=>{G.drop(60,-200,140,3.14);pl.ground=false;H.st.glide=true;k.Space=1;pl.pitch=0;const z=pl.z;run(6);return[pl.z-z>90&&140-pl.y<30,f1(pl.z-z)+' m for '+f1(140-pl.y)+' m of height']});
T('grapple',()=>{G.drop(P.ax(3)-3,120,null,.6);pl.pitch=.5;run(.3);const y=pl.y;H.press('a3');run(2);return[pl.y-y>10,f1(pl.y-y)]});
T('pistols knock things about',()=>{const log=[],it=street('mailbox',5);pl.pitch=-.12;run(.2);const n=G.L.bodies.length;for(let i=0;i<24;i++){pl.pitch=-.03-i*.012;k.fire=1;run(.17);const a=H.aimAt(60);log.push([f1(a.x-it.x),f1(a.y-it.y),f1(a.z-it.z),a.o?.item?.name||(a.o&&(a.o.floor?'floor':'solid'))||'none'].join())}return[G.L.bodies.length>n,f1(pl.x-it.x),f1(pl.y-it.y),JSON.stringify(log)]});
T('explosive charge',()=>{street('car0',7,8);pl.pitch=-.08;run(.2);const n=G.L.bodies.length;H.press('a1');run(4);return[G.L.bodies.length>n,G.L.bodies.length-n]});
T('take hold from afar',()=>{G.pickHero('magic');street('car0',8,9);pl.pitch=-.06;run(.5);H.press('a1');run(1);const h=H.st.hold;H.press('fire');run(.2);return[!!h&&!H.st.hold]});
T('teleport',()=>{run(1);G.drop(P.ax(3)-3,120,null,.1);run(.3);const x=pl.x,z=pl.z;H.press('a3');run(.1);return[Math.hypot(pl.x-x,pl.z-z)>8,f1(Math.hypot(pl.x-x,pl.z-z))]});
T('energy bolt',()=>{street('car0',8,3);pl.pitch=-.08;run(.4);const n=G.L.bodies.length;H.press('fire');run(1);return[G.L.bodies.length>n]});
T('shield',()=>{H.press('a2');run(.3);const s=H.st.shield;H.press('a2');return[s]});
T('swim and climb out',()=>{const r=[];for(const h of H.ORDER){G.pickHero(h);G.drop(P.westX(300)-14,300,2,Math.PI/2);pl.ground=false;run(1.5);const s=pl.swim;k.KeyW=1;run(9);k.KeyW=0;r.push(s&&!pl.swim&&!G.K.wet(pl.x,pl.z))}return[r.every(Boolean),r]});
T('people',()=>{G.drop(P.ax(3)-13,94,null,0);run(5);const q=G.Pe.folk.filter(p=>p.on),n=q.filter(p=>Math.hypot(p.x-pl.x,p.z-pl.z)<80).length;H.explode(pl.x,pl.y,pl.z-9);run(.2);return[n>60&&q.some(p=>p.fear>0),n+' near']});
T('changing hero mid-air is safe',()=>{for(const h of['power','vigil','speed','magic','power']){G.drop(60,-200,60,0);pl.ground=false;G.pickHero(h);run(4);if(!isFinite(pl.y)||pl.y<-8)return[false,h]}return[true]});
return o.join('\n')})()
