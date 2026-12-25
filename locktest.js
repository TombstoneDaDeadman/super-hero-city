// The vigilante's guns find their own target: node shot.mjs index.html 160x90 @locktest.js
(()=>{G.begin();const {pl,key:k,H,Mi}=G,M=Mi.M,L=H.lock,out=[];let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;out.push((v?'ok   ':'FAIL ')+n+' '+x)},run=(s,f)=>{for(let i=0;i<s*30;i++){if(f&&f(i))return true;M.hp=100;G.sim(1/30)}},turn=q=>Math.abs(Math.atan2(Math.sin(q),Math.cos(q))),off=f=>turn(Math.atan2(f.p.x-pl.x,-(f.p.z-pl.z))-pl.face);
H.choose('vigil',true);Mi.start('vigil','fight');run(3);ok('locks on by itself',!!L.f);
let t=0,sw=0,was=L.f;k.fire=1;run(1,()=>{t++;if(L.f!==was){sw++;was=L.f}});const f=L.f;ok('body faces the target',f&&off(f)<.2,f&&off(f).toFixed(2));ok('does not flicker between targets',sw<=2,sw);
k.fire=0;run(.3);pl.yaw+=Math.PI;run(1);k.fire=1;const n=H.foes.reduce((a,f)=>a+Math.max(0,f.hp),0);run(1.5);ok('hits an enemy behind the camera',H.foes.reduce((a,f)=>a+Math.max(0,f.hp),0)<n);
k.fire=0;k.aim=1;run(2);const g=L.f,c=G.cam.position;ok('view follows while aiming',g&&turn(Math.atan2(g.p.x-c.x,-(g.p.z-c.z))-pl.yaw)<.2);
const q=H.foes.filter(f=>f!==g&&!f.dead&&!f.quiet)[0];if(q){let z=0;run(1.5,()=>{const w=Math.atan2(q.p.x-c.x,-(q.p.z-c.z))-pl.yaw,a=Math.atan2(Math.sin(w),Math.cos(w));pl.yaw+=Math.max(-.12,Math.min(.12,a))+(z++%2?.002:-.002);return L.f===q});ok('looking at another enemy switches',L.f===q)}else ok('second enemy',false);
k.aim=0;k.fire=1;const t0=M.time;run(90,()=>{const a=H.foes.find(f=>!f.dead);k.KeyW=a&&L.f==null?1:0;if(k.KeyW)pl.yaw=Math.atan2(a.p.x-pl.x,-(a.p.z-pl.z));return!M.on});ok('street fight won with guns, no aiming',!M.on&&/done/.test(M.last||M.text||document.querySelector('#goal,#toast')?.parentNode.textContent||''),(M.time-t0).toFixed(0)+' s');
k.fire=k.KeyW=0;for(const h of['power','speed','magic','freya']){H.choose(h,true);Mi.start(h,'fight');run(2);if(L.f)ok('no lock for '+h,false)}
return '\n'+out.join('\n')+'\n'+bad+' failures'})()
