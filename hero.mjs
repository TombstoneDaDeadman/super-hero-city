// pictures of every power: node hero.mjs OUTDIR WxH [names]   (three browsers side by side)
import {spawn} from 'child_process';import fs from 'fs';
const [,,out,size,...want]=process.argv;fs.mkdirSync(out,{recursive:true});
const pre=`G.begin();const pl=G.pl,k=G.key,H=G.H,P=G.P,cam=G.cam;for(const q in k)k[q]=0;if(!H.st.hold)0;const run=(s,f)=>{for(let i=0;i<s*30;i++){f&&f();G.sim(1/30)}};
const car=(n,kd='car0')=>{const it=G.L.items.filter(i=>i.kind===kd&&!i.body)[n],s=Math.abs(Math.sin(it.o.r))<.5;G.drop(it.x+(s?1.9:0),it.z+(s?0:1.9),null,s?-Math.PI/2:0);run(.3);return it};
const street=(kd,d=1.9)=>{const it=G.L.items.filter(i=>i.kind===kd&&!i.body&&Math.abs(Math.sin(i.o.r))<.5).sort((a,b)=>Math.hypot(a.x+78,a.z-150)-Math.hypot(b.x+78,b.z-150))[2];const c=[P.ax(3),P.ax(2),P.ax(4)].sort((a,b)=>Math.abs(a-it.x)-Math.abs(b-it.x))[0],q=Math.sign(c-it.x);G.drop(it.x+q*d,it.z,null,-q*Math.PI/2);run(.3);return it};const from=(yaw,d,h,fov,y=1)=>{cam.position.set(pl.x+Math.sin(yaw)*d,pl.y+h,pl.z-Math.cos(yaw)*d);cam.lookAt(pl.x,pl.y+y,pl.z);if(fov){cam.fov=fov;cam.updateProjectionMatrix()}};`;
const up=(t,y,z,yaw,pitch,more='')=>`H.choose('power');G.now(${t});G.drop(-60,${z},20,${yaw});G.Sp.goMoon(300);G.Sp.reset();pl.fly=true;pl.x=-60;pl.y=${y};pl.z=${z};pl.yaw=pl.face=${yaw};pl.pitch=${pitch};run(1);${more}`;
const far=(t,p,yaw,pitch,more='')=>`H.choose('power');G.now(${t});G.Sp.goMoon(300);G.Sp.reset();pl.fly=true;pl.x=pl.z=0;pl.y=9990;run(.1);pl.y=10010;run(.1);G.Sp.S.p.set(${p});pl.yaw=pl.face=${yaw};pl.pitch=${pitch};run(.6);${more}`;
const moon=(t,yaw,pitch,more='')=>`H.choose('power');G.now(${t});G.Sp.goMoon(5);const y0=pl.yaw;k.KeyC=1;run(2.5);k.KeyC=0;pl.yaw=pl.face=y0+${yaw};pl.pitch=${pitch};run(.6);${more}`;
const S={
 s_climb:[1,up(1,1150,500,.4,.5,`k.KeyW=1;run(.8)`)],s_above:[1,up(1,2700,1150,0,-.72)],s_day:[0,up(0,3300,1300,.1,-.7)],s_night:[3,up(3,2700,1150,0,-.75)],s_high:[1,up(1,7000,2600,0,-.5)],
 s_earth:[1,far(1,'0,24000,0',5.4,-.45)],s_earthday:[0,far(0,'20000,85000,60000',5.6,-.6)],s_moon:[1,far(1,'150000,165000,-150000','.785','.56',`k.KeyW=1;run(.7)`)],
 s_near:[1,`H.choose('power');G.now(1);G.Sp.goMoon(2600);pl.pitch=-.55;run(.5);k.KeyW=1;run(.5)`],s_land:[1,moon(1,0,.13)],s_walk:[1,moon(1,.9,-.12,`k.KeyW=1;run(4)`)],s_jump:[0,moon(0,.35,.2,`k.KeyW=1;run(1);G.jump();run(1.6);from(pl.yaw+2.7,7,-.6,60,1.1)`)],
 s_face:[2,moon(2,2.6,0,`from(pl.yaw+.45,3.4,.9,50,1.25)`)],s_burn:[1,up(1,7000,900,0,-1,`k.KeyW=k.ShiftLeft=1;run(1);from(pl.yaw+1.9,8,3,60,1)`)],
 m_colossus:[1,`H.choose('power');G.Mi.start('power');run(1.2);for(const f of[...H.foes])f.hit(99,'blast');run(3);const g=H.foes.find(f=>f.kind==='colossus');g.p.z-=150;run(2.2);G.Mi.M.hp=100;pl.x+=5;pl.y=g.p.y;pl.z=g.p.z-30;pl.yaw=Math.PI-.12;pl.pitch=.13;run(.5);G.Mi.M.hp=100`],
 m_colossus2:[2,`H.choose('power');G.Mi.start('power');run(1.2);for(const f of[...H.foes])f.hit(99,'blast');run(3);const g=H.foes.find(f=>f.kind==='colossus');g.p.z-=150;run(2.4);pl.x=g.p.x+9;pl.z=g.p.z-26;pl.y=g.p.y+9;pl.fly=true;run(.05);cam.position.set(g.p.x-9,g.p.y+2,g.p.z-32);cam.lookAt(g.p.x+1,g.p.y+12,g.p.z)`],
 m_drones:[1,`H.choose('power');G.Mi.start('power');run(2.6);G.Mi.M.hp=100`],
 m_bomb:[1,`H.choose('speed');G.Mi.start('speed');k.KeyW=k.ShiftLeft=1;run(1.05)`],
 m_sea:[2,`H.choose('speed');G.Mi.start('speed');G.drop(P.westX(300)-20,300,1,-Math.PI/2);k.KeyW=k.ShiftLeft=k.fire=1;for(const f of H.foes)f.p.set(pl.x,pl.y,pl.z);pl.ground=true;run(.2,()=>{for(const f of H.foes)f.p.set(pl.x,pl.y,pl.z)});run(.5,()=>{for(const f of H.foes)f.p.set(pl.x,pl.y,pl.z)});run(1);G.drop(P.westX(300)-240,300,1,-Math.PI/2);let n=0;while(!G.Mi.M.cine&&n++<200)G.sim(1/30);run(.85)`],
 m_roof:[1,`H.choose('vigil');G.Mi.start('vigil');run(.8);const f=H.foes[0];pl.x=G.Mi.M.mark.x;pl.z=G.Mi.M.mark.z;pl.y=G.Mi.M.mark.y;run(.5);const c=cam.position;pl.yaw=Math.atan2(f.p.x-c.x,-(f.p.z-c.z));pl.pitch=.02;k.fire=1;run(.5)`],
 m_rift:[1,`H.choose('magic');G.Mi.start('magic');run(4.5);G.Mi.M.hp=100;pl.pitch=.1`],
 m_great:[1,`H.choose('magic');G.Mi.start('magic');for(let i=0;i<4;i++){run(.8);const f=H.foes.find(f=>f.kind==='rift');if(f&&f.R<9)f.hit(99,'blast')}run(7);G.Mi.M.hp=100;pl.pitch=.28;const t=H.foes.find(f=>f.kind==='rift');pl.x=P.ax(3)+4;pl.z=t.p.z+44;pl.y=G.K.terrain(pl.x,pl.z);pl.yaw=-.05;run(.4)`],
 lift:[1,`H.choose('power');car(60);G.pl.yaw=.2;H.press('a1');run(1.3);from(pl.face+.7,6.5,1.5,50,1.9)`],
 liftcam:[1,`H.choose('power');car(140);H.press('a1');run(1);pl.yaw=0;run(.8)`],
 flycar:[1,`H.choose('power');car(60,'car1');H.press('a1');run(.6);G.jump();run(.3);G.fly();k.Space=1;run(1.5);k.Space=0;k.KeyW=1;run(1.6);from(pl.yaw+1.1,9,2,55,1.6)`],
 throw_:[0,`H.choose('power');street('car0');H.press('a1');run(.8);pl.yaw=0;pl.pitch=.05;run(.4);H.press('fire');run(.45)`],
 tree:[0,`H.choose('power');street('tree',1.6);H.press('a1');run(1.2);from(pl.face+.9,8,2,55,2)`],
 punch:[1,`H.choose('power');car(90);H.press('fire');run(.2);from(pl.yaw+2.2,6,2,55,1)`],
 sprint:[1,`H.choose('speed');G.drop(P.ax(2)+4,700,null,0);k.KeyW=k.ShiftLeft=1;run(1);k.fire=1;run(3.2)`],
 sprint2:[0,`H.choose('speed');G.drop(P.ax(2)+4,700,null,0);k.KeyW=k.ShiftLeft=1;run(2);from(pl.yaw+.9,4.4,.9,55,1)`],
 waterrun:[2,`H.choose('speed');G.drop(P.westX(300)+30,300,null,-Math.PI/2);k.KeyW=k.ShiftLeft=1;run(3);from(pl.yaw+2.5,8,2.4,55,1)`],
 whirl:[0,`H.choose('speed');const it=car(60,'bin');G.pl.x+=1;H.press('a1');run(.35)`],
 climb:[1,`H.choose('vigil');const b=G.doors[867-400];G.toDoor(b);const d=[[0,1],[0,-1],[1,0],[-1,0]][b.dir];pl.x+=Math.abs(d[1])*3;pl.z+=Math.abs(d[0])*3;pl.yaw=Math.atan2(-d[0],d[1]);k.KeyW=1;run(4)`],
 climbside:[1,`H.choose('vigil');const b=G.doors.filter(b=>b.type==='office')[12];G.toDoor(b);const d=[[0,1],[0,-1],[1,0],[-1,0]][b.dir];pl.x+=Math.abs(d[1])*5;pl.z+=Math.abs(d[0])*5;pl.yaw=Math.atan2(-d[0],d[1]);k.KeyW=1;k.ShiftLeft=1;run(4.2);from(pl.yaw+Math.PI-.9,4.5,.6,55,.9)`],
 leap:[1,`H.choose('vigil');const b=G.doors.find(b=>b.top-b.y>50&&!b.special);G.goRoof(b);run(.2);pl.yaw=1.2;k.KeyW=k.ShiftLeft=1;run(1);G.jump();run(.5);from(pl.yaw+1.9,6,1,55,1)`],
 glide:[2,`H.choose('vigil');G.drop(60,-200,140,3.14);pl.ground=false;pl.pitch=-.12;H.st.glide=true;k.Space=1;run(3)`],
 glideside:[1,`H.choose('vigil');G.drop(60,-200,140,3.14);pl.ground=false;H.st.glide=true;k.Space=1;run(3);from(pl.yaw+.8,5,1.5,55,1)`],
 guns:[3,`H.choose('vigil');G.drop(P.ax(3)-12,120,null,.12);k.fire=1;k.aim=1;run(1.2)`],
 gunsfront:[0,`H.choose('vigil');G.drop(P.ax(3)-12,120,null,.12);k.fire=1;run(1);from(pl.yaw+.6,3.2,1.5,50,1.2)`],
 grap:[1,`H.choose('vigil');G.drop(P.ax(3)-3,120,null,.6);pl.pitch=.5;run(.3);H.press('a3');run(.35)`],
 blast:[1,`H.choose('vigil');const it=street('car0',9);pl.pitch=-.1;run(.3);H.explode(it.x,it.y+.3,it.z+1,7.5,17,1.15);run(.24)`],
 smoke:[0,`H.choose('vigil');G.drop(P.ax(3)-12,120,null,.12);pl.pitch=-.1;H.press('a2');run(2)`],
 mind:[3,`H.choose('magic');street('car0',6);pl.pitch=-.05;run(.5);H.press('a1');run(1.5);from(pl.yaw+2.6,6,2,60,1.8)`],
 bolt:[3,`H.choose('magic');G.drop(P.ax(3)-12,120,null,.12);run(.2);H.press('fire');run(.22)`],
 shield:[1,`H.choose('magic');G.drop(P.ax(3)-12,120,null,.12);H.press('a2');run(1);from(pl.yaw+.5,5,1.4,50,1)`],
 blink:[1,`H.choose('magic');G.drop(P.ax(3)-12,120,null,.12);H.press('a3');run(.1)`],
 floaty:[2,`H.choose('magic');G.drop(P.ax(3)-3,120,14,.12);pl.fly=true;run(1);k.KeyW=1;run(.6);from(pl.yaw+.8,4.5,.6,50,1)`],
 swim:[0,`H.choose('vigil');G.drop(P.westX(300)-14,300,3,-Math.PI/2);pl.ground=false;k.KeyW=1;run(4)`],
 sea:[2,`H.choose('power');G.drop(P.westX(300)-60,300,14,.5);pl.fly=true;run(1)`],
 seafly:[1,`H.choose('power');G.drop(P.westX(300)-60,300,2,.3);pl.fly=true;k.KeyW=k.ShiftLeft=1;pl.pitch=0;run(1.2)`],
 lake:[0,`H.choose('vigil');G.drop(P.LAKE.x,P.LAKE.z+P.LAKE.rz-6,null,0);k.KeyW=1;run(2)`],
 crowd:[1,`H.choose('power');G.drop(P.ax(3)-13,P.S[13].z+20,null,0);run(14)`],
 crowd2:[1,`H.choose('power');G.drop(P.ax(4)+13,P.S[15].z+20,null,3.1);run(14);const q=G.Pe.folk.filter(p=>p.on).sort((a,b)=>Math.hypot(a.x-pl.x,a.z-pl.z)-Math.hypot(b.x-pl.x,b.z-pl.z))[1];cam.position.set(q.x+2.4,q.y+1.5,q.z+2.4);cam.lookAt(q.x,q.y+1,q.z)`],
 panic:[1,`H.choose('power');G.drop(P.ax(4)+13,P.S[15].z+26,null,3.1);run(10);H.explode(pl.x-2,pl.y+.3,pl.z+16,7,17);run(1)`],
 f_power:[1,`H.choose('power');G.drop(P.ax(3)-12,120,null,.12);run(3);from(pl.yaw+.5,3,1.3,42,1)`],f_speed:[1,`H.choose('speed');G.drop(P.ax(3)-12,120,null,.12);run(3);from(pl.yaw+.5,3,1.3,42,1)`],
 f_vigil:[1,`H.choose('vigil');G.drop(P.ax(3)-12,120,null,.12);run(3);from(pl.yaw+.5,3,1.3,42,1)`],f_magic:[1,`H.choose('magic');G.drop(P.ax(3)-12,120,null,.12);run(3);from(pl.yaw+.5,3,1.3,42,1)`]};
const list=Object.keys(S).filter(n=>!want.length||want.includes(n)),N=Math.min(3,list.length),t0=Date.now();
await Promise.all(Array.from({length:N},(_,i)=>new Promise(r=>{const js=list.filter((_,j)=>j%N===i).map(n=>`${out}/${n}.jpg::(()=>{${pre}G.setTime(${S[n][0]});${S[n][1]};k.KeyW=k.ShiftLeft=k.fire=k.aim=k.Space=0;G.draw();if(H.st.hold)H.press('a1');G.Mi.stop();cam.fov=62;return '${n} '+G.R.info.render.triangles+' '+[pl.x,pl.y,pl.z,pl.speed].map(v=>v.toFixed(1))+' '+(pl.swim?'swim ':'')+H.st.name})()`);const p=spawn('node',['shot.mjs','index.html',size,...js]);p.stdout.on('data',d=>{for(const l of String(d).split('\n'))if(l&&!/parallel_shader|404/.test(l))console.log(l.slice(0,260))});p.stderr.on('data',d=>console.log(String(d).slice(0,300)));p.on('close',r)})));
console.log(((Date.now()-t0)/1000|0)+' s');
