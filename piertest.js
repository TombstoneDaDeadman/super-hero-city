/* the waterfront: walking the pier, its railings, ramps and rides, swimming underneath, the boats' decks and the fireworks */
(()=>{const {pl,K,P,sim,drop,key,Fw,RIDES}=G,O=[],Y=P.PIER.y;G.now(0);document.querySelector('#start').hidden=true;G.begin();G.pickHero('power');const ok=(n,c,x)=>{if(!c)O.push('FAIL '+n+' '+(x??''));};let N=0;const chk=(n,c,x)=>{N++;ok(n,c,x)};
 const go=(sec,yaw,k={})=>{pl.yaw=yaw;Object.assign(key,{KeyW:1},k);for(let i=0;i<sec*20;i++)sim(.05);for(const q in key)key[q]=0;sim(.05)},at=()=>[pl.x,pl.y,pl.z].map(v=>v.toFixed(1)).join();
 // from the street to the pier head on foot
 drop(-440,313.4,null,-Math.PI/2);go(28,-Math.PI/2,{ShiftLeft:1});chk('walk out along the pier',P.onPier(pl.x,pl.z)&&Math.abs(pl.y-Y)<.8,at());
 // railings on every side hold a walker
 for(const [x,z,yaw,n] of[[-560,290.5,0,'neck north'],[-560,313.5,Math.PI,'neck south'],[-680,370,Math.PI,'south edge'],[-757,250,-Math.PI/2,'west edge'],[-603,350,Math.PI/2,'east edge'],[-811,306,-Math.PI/2,'pier head'],[-604,240,0,'north edge']]){drop(x,z,null,yaw);chk(n+' stands',Math.abs(pl.y-Y)<.1,at());go(3,yaw);chk(n+' holds',P.onPier(pl.x,pl.z)&&pl.y>Y-.1,at())}
 // on land the railing still holds, and the gates let you through
 drop(P.westX(60)+4,60,null,-Math.PI/2);go(3,-Math.PI/2);chk('promenade railing',P.onLand(pl.x,pl.z),at());
 // under the pier
 drop(-640,330,.2,0);pl.y=-.4;for(let i=0;i<20;i++)sim(.05);chk('swim under the deck',pl.y<1&&pl.swim,at());
 // decks, roofs, boats
 for(const [n,x,z,y0,y1] of[['market hall floor',-483.5,257,3.5,4],['market hall roof',-478,250,9,14.5],['marina dock',-560,436,.6,.9],['tall ship deck',-534,168,2.9,3.2],['dinner boat roof',-566,277.5,9.5,10.2],['wheel deck',-737,302,Y+.9,Y+1],['coaster platform',-649,271,Y+1,Y+1.2],['stage',-778,302,Y+.6,Y+.8],['coaster crest',-742,260,28,33]]){drop(x,z,y1+2.5,0);pl.fly=false;for(let i=0;i<60;i++)sim(.05);chk(n,pl.y>y0-.06&&pl.y<y1+.06,at())}
 // walk into the market hall through its doors
 drop(-467,254,null,-Math.PI/2);go(6,-Math.PI/2);chk('through the market hall',pl.x<-484,at());
 // marina gangway down and back up
 drop(P.westX(436)+3,436,null,-Math.PI/2);go(8,-Math.PI/2);chk('gangway down',pl.y<1&&pl.y>.6,at());go(10,Math.PI/2);chk('gangway up',pl.y>3.3,at());
 drop(P.westX(156)+4,156,null,-Math.PI/2);go(5,-Math.PI/2);chk('aboard the tall ship',Math.abs(pl.y-3)<.3&&!P.onLand(pl.x,pl.z),at());
 // every ride
 for(const r of RIDES){drop(r.at[0],r.at[1],r.y,0);pl.y=r.y;sim(.05);let t=0;for(;t<130&&!(G.act()?.go&&(!r.ready||r.ready()));t+=.1)sim(.1);chk(r.name+' offers a seat',!!G.act()?.go,at()+' '+G.act()?.text);if(!G.act()?.go)continue;G.openLift();chk(r.name+' boards',pl.ride?.seat===r);let top=0,bad=0,far=0,s=0,px=pl.x,py=pl.y,pz=pl.z,vm=0;for(;s<150&&pl.ride;s+=.05){sim(.05);if(!pl.ride)break;const d=Math.hypot(pl.x-px,pl.y-py,pl.z-pz)/.05;vm=Math.max(vm,d);px=pl.x;py=pl.y;pz=pl.z;top=Math.max(top,pl.y-Y);if(!isFinite(pl.x+pl.y))bad++;if(r.name==='Skylark Wheel'&&s>100)break}
  if(pl.ride){G.openLift()}chk(r.name+' lets you off',!pl.ride&&P.onPier(pl.x,pl.z)&&pl.y>Y-.1&&pl.y<Y+2,at());O.push(r.name+': '+s.toFixed(0)+' s, up to '+top.toFixed(0)+' m, '+vm.toFixed(0)+' m/s');chk(r.name+' steady',!bad&&vm<40,vm)}
 // the show
 drop(-778.5,305,null,-Math.PI/2);sim(.05);chk('fireworks offered',G.act()?.text==='Start the fireworks',G.act()?.text);G.openLift();for(let i=0;i<900;i++)sim(.1);chk('show ran and ended',!Fw.show.on&&Fw.show.shells>70,Fw.show.shells);
 // crowd
 G.setTime(0);drop(-660,284,null,0);for(let i=0;i<60;i++)sim(.05);const f=G.Pe.folk.filter(p=>p.on),on=f.filter(p=>P.onPier(p.x,p.z)).length,wet=f.filter(p=>!P.onLand(p.x,p.z)&&!P.onPier(p.x,p.z)).length;chk('crowd on the pier',on>90,on);chk('nobody walks on water',wet===0,wet);
 // a thrown car stays on the deck
 return N+' checks, '+O.filter(o=>o.startsWith('FAIL')).length+' failures\n'+O.join('\n')})()
