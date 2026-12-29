(async()=>{/* somebody who plays Atlas's opening. self.bot(): one frame's worth of input; self.until(part, seconds): plays on to that moment */
const U=await import('/js/thugs.js');await U.load();await G.Fi.load();G.begin();G.pickHero('power');let seed=7;Math.random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const pl=G.pl,k=G.key,H=G.H,M=G.Mi.M,S=G.Op.S,log=self.LOG=[];let T=0,worst=0,sum=0,n=0,last='',lt='',grabT=0,det=0,still=0;
const face=(p,h=0)=>{const c=G.cam.position;pl.yaw=Math.atan2(p.x-c.x,-(p.z-c.z));pl.pitch=Math.max(-1.3,Math.min(1.2,Math.atan2(p.y+h-c.y,Math.hypot(p.x-c.x,p.z-c.z))))};
self.bot=()=>{for(const q in k)k[q]=0;if(M.cine||H.st.still||!M.mark&&!M.boss)return;const D=S.D,m=M.mark,d=m?Math.hypot(m.x-pl.x,m.z-pl.z):0,part=S.part;grabT-=1/30;
 /* something is between him and the car, the sky rail perhaps: out to the side, down, and in from there */if(det>0){det-=1/30;pl.yaw=-Math.PI/2;pl.pitch=0;if(det>1.4)k.KeyW=1;else k.KeyC=pl.y-m.y>1.5?1:0;return}if(m&&!H.st.hold&&(part==='lift'||part==='carry')&&d<8&&pl.y-m.y>3&&pl.speed<1){if(++still>20){still=0;det=2.4}}else still=0;
 if(part==='catch'){face(m,3);k.KeyW=1;if(d>70)k.ShiftLeft=1}
 else if(part==='blast'){face(D.f.p,.8);k.fire=1}
 else if(!H.st.hold&&(part==='lift'||part==='carry')){if(d>4.6){face(m,d>14?6:1.2);k.KeyW=d>9||pl.speed<5?1:0}else if(pl.y-m.y>1.2){k.KeyC=1;face(m,.5)}else{face(m,.5);if(!H.st.near&&d>2)k.KeyW=1;if(H.st.near&&grabT<0){grabT=1;H.press('tri')}}}
 else if(part==='carry'){if(!pl.fly)G.fly();if(d>9){face(m,14);pl.pitch=Math.max(pl.pitch,-.05);k.KeyW=1;if(pl.y<12)k.Space=1}else if(pl.y-m.y>.9){k.KeyC=1;if(pl.ground&&grabT<0){grabT=1;H.press('tri')}}else if(grabT<0){grabT=1;H.press('tri')}}
 else if(part==='fly'){face(m,d>20?8:1);if(d>3.5)k.KeyW=pl.speed<Math.max(6,d*.8)?1:0;else k.KeyC=1}};
self.frame=(dt=1/30)=>{bot();const t0=performance.now();G.sim(dt);const d=performance.now()-t0;sum+=d;n++;if(d>worst){worst=d;self.WAT=S.part+' '+M.time.toFixed(1)}T+=dt;if(S.part!==last){last=S.part;log.push(M.time.toFixed(1)+' == '+last)}if(M.talk&&M.talk.text!==lt){lt=M.talk.text;log.push(M.time.toFixed(1)+' '+M.talk.who+': '+lt)}};
self.stats=()=>'frames '+n+' mean '+(sum/n).toFixed(1)+' worst '+worst.toFixed(0)+' at '+self.WAT;
self.until=async(part,sec=0,max=150)=>{const t1=T+max;let i=0;while(T<t1&&M.on&&!(S.part===part&&M.time-S.parts[part]>=sec)){frame();if(++i%60===0)await new Promise(r=>setTimeout(r))}const c=G.cam;G.draw();return part+' '+sec+' | '+S.part+' at '+M.time.toFixed(1)+' on '+M.on+' pl '+[pl.x,pl.y,pl.z].map(v=>v.toFixed(0))+' cam '+c.position.toArray().map(v=>v.toFixed(1))};
self.start=()=>{document.querySelector('#start').hidden=true;G.Mi.start('power','opening');return'started'};return start()})()
