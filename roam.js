(()=>{let s=__SEED__;const R=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff},r=(a,b)=>a+(b-a)*R(),pick=a=>a[Math.floor(R()*a.length)];
const pl=G.pl,k=G.key,P=G.P,Tr=G.Tr,DT=[1/60,1/30,.05],bad=[];G.begin();G.pickHero(['power','speed','vigil','magic','stretch','thor','freya','odin'][__HERO__]);const clr=()=>{for(const q in k)k[q]=0};let ep=0,steps=0;const end=Date.now()+__SECS__*1000;
const inSub=()=>Math.abs(pl.x-183)<14&&Tr.sub.some(q=>Math.abs(pl.z-q.z)<43);
const f1=v=>+v.toFixed(1);let sc='',seen=new Set();const rep=(k,x='')=>{if(seen.has(k))return;seen.add(k);bad.push([k,sc,f1(pl.x),f1(pl.y),f1(pl.z),x])};
let shore=0;const deep=()=>{if(pl.ride)return null;const L=G.K.solidsAt(pl.x,pl.z);for(const o of L)if(!o.car&&!o.poly&&o.y1>pl.y+.55&&o.y0<pl.y+1.6&&pl.x>o.x0+.02&&pl.x<o.x1-.02&&pl.z>o.z0+.02&&pl.z<o.z1-.02)return o;return null};
let sink=0;const step=()=>{const x=pl.x,y=pl.y,z=pl.z,v=Math.hypot(pl.vx,pl.vz),vy=pl.vy,rd=pl.ride,up=pl.up,wt=pl.swim;const dt=DT[steps%3];G.sim(dt);steps++;if(G.H.st.climb||G.H.st.hoist||G.H.st.zip||rd||pl.ride||up!==pl.up||wt!==pl.swim||pl.swim){sink=0;return}
 const d=Math.hypot(pl.x-x,pl.z-z),m=Math.max(v,Math.hypot(pl.vx,pl.vz))*dt;if(d>m+.75&&!G.Bn.S.out&&!(inSub()&&Math.abs(pl.x-183)<4.6))rep(Tr.trains.some(t=>t.cars.some(c=>Math.hypot(c.pos[0]-pl.x,c.pos[2]-pl.z)<14))?'pushed by a train':d<1.7&&G.Pr.cars.some(c=>Math.hypot(c.pos[0]-pl.x,c.pos[2]-pl.z)<5)?'nudged by a car':'thrown sideways',f1(d)+'m');if(pl.y-y>Math.max(0,vy,pl.vy)*dt+(v>16&&pl.skim?6:1.15))rep('thrown up',f1(pl.y-y)+'m');
 if(!pl.up){const t=G.K.terrain(pl.x,pl.z);if(pl.y<t-.6&&!inSub()&&!pl.indoor)sink++;else sink=0;if(sink>3&&!(Math.abs((G.Tr.tunnel(pl.x,pl.z,{})||{d:99}).d)<3.6))rep('under the ground',f1(pl.y-t))}else if(pl.y<pl.up.y-.2)rep('under the floor');
 const o=!pl.phase&&/* Afterburn runs through walls */deep();if(o)rep('inside a wall',[o.x0,o.y0,o.z0,o.x1,o.y1,o.z1].map(f1).join())};
const go=(sec,o={})=>{let h=r(0,6.28),t=0;for(let i=0;i<sec*30;i++){if((t-=1/30)<=0){t=r(.4,2);h=o.home&&R()<.5?Math.atan2(o.home[0]-pl.x,-(o.home[1]-pl.z)):r(0,6.28);k.ShiftLeft=R()<(o.run??.4)?1:0;k.KeyW=1}pl.yaw=h;if(o.pitch!=null)pl.pitch=o.pitch;if(R()<(o.jump??.015)&&pl.ground)G.jump();step()}clr()};
// can the character still get away from here on foot, or with a jump?
const free=()=>{if(pl.ride)return;for(let i=0;i<20;i++)step();let best=0;for(const j of[0,1])for(let q=0;q<8;q++){const s0=[pl.x,pl.y,pl.z];pl.yaw=q*.785+.2;k.KeyW=1;if(j)G.jump();for(let i=0;i<20;i++){step();if(pl.ride)return clr()}clr();best=Math.max(best,Math.hypot(pl.x-s0[0],pl.z-s0[1+1]));if(best>.7)return;if(pl.fly)G.fly()}rep('stuck',f1(best)+'m'+(pl.up?' up':pl.indoor?' in':''))};
const doors=G.doors,land=()=>{for(;;){const z=r(P.LZ0+5,P.LZ1-5),x=r(P.westX(z)+2,P.eastX(z)-2);if(!P.buildings.some(b=>x>b.x0-.5&&x<b.x1+.5&&z>b.z0-.5&&z<b.z1+.5))return[x,z]}};
const S={
 street(){const p=land();G.drop(p[0],p[1],null,0);go(9,{run:.7});free()},
 walls(){const b=pick(P.buildings),e=.45,q=R()<.5?[r(b.x0,b.x1),R()<.5?b.z0-e:b.z1+e]:[R()<.5?b.x0-e:b.x1+e,r(b.z0,b.z1)];if(P.buildings.some(o=>q[0]>o.x0-.3&&q[0]<o.x1+.3&&q[1]>o.z0-.3&&q[1]<o.z1+.3))return;G.drop(q[0],q[1],null,0);go(5,{home:[(b.x0+b.x1)/2,(b.z0+b.z1)/2],run:.6});free()},
 rooms(){const b=pick(doors);G.toDoor(b);pl.x=b.door[0];pl.z=b.door[1];pl.y=b.y+.1;for(let i=0;i<14;i++)step();const a=G.K.active.get(b.id);go(9,{home:a?[(a.x0+a.x1)/2,(a.z0+a.z1)/2]:b.door,jump:.03});free()},
 upstairs(){const b=pick(doors);if(b.special==='glasstower'||G.I.floorsOf(b)<1)return;G.goUp(b,1+Math.floor(R()*G.I.floorsOf(b)));go(6,{jump:.04,home:[(pl.up.x0+pl.up.x1)/2,(pl.up.z0+pl.up.z1)/2]});if(pl.up&&(pl.x<pl.up.x0-.5||pl.x>pl.up.x1+.5||pl.z<pl.up.z0-.5||pl.z>pl.up.z1+.5))rep('out of the room');free()},
 roofs(){const b=pick(doors);G.goRoof(b);go(8,{run:.6});free()},
 dive(){const b=pick(P.buildings);G.drop((b.x0+b.x1)/2+r(-60,60),(b.z0+b.z1)/2+r(-60,60),r(20,150),0);G.fly();if(!pl.fly)pl.fly=true;for(let q=0;q<3;q++){const h=Math.atan2((b.x0+b.x1)/2-pl.x,-((b.z0+b.z1)/2-pl.z));const p=r(-1.3,.1);k.KeyW=1;k.ShiftLeft=1;for(let i=0;i<70;i++){pl.yaw=h+(q?r(-.1,.1)+q:0);pl.pitch=p;step()}}clr();if(pl.fly)pl.fly=false;for(let i=0;i<200&&!pl.ground;i++)step();free()},
 subway(){const q=pick(Tr.sub),a=R()<.5?-1:1;if(R()<.5)G.drop(183+a*11.7,q.z+r(10,14),null,0);else{G.drop(183+a*7,q.z+r(-30,30),q.y+.05,0);pl.under=true}go(12,{home:[183+a*r(0,11.7),q.z+r(-40,14)],run:.5});free()},
 skyrail(){const q=pick(Tr.skySt),z=q.axis==='z',a=R()<.5?-1:1,c=a*5.5,t=r(-20,20);if(R()<.6)G.drop(q.x+(z?c:t),q.z+(z?t:c),q.y+.05,0);else G.drop(q.x+(z?a*10.7:23.5),q.z+(z?23.5:a*10.7),null,0);go(12,{home:[q.x+(z?a*10.7:r(-22,22)),q.z+(z?r(-22,22):a*10.7)],run:.5});free()},
 edge(){const z=r(P.LZ0+8,P.LZ1-8),w=R()<.5,x=w?P.westX(z)+3:P.eastX(z)-3;G.drop(x,z,null,0);go(7,{home:[w?x-60:x+60,z],run:.8});free()},
 bridge(){const z=P.S[P.TRANSIT.bridgeJ].z;G.drop(r(P.ax(6)+15,1000),z+r(-6,6),40,0);for(let i=0;i<120&&!pl.ground;i++)step();go(8,{run:.9});free()}};
const W=[['street','walls','street','dive','edge'],['rooms','rooms','roofs','upstairs','walls'],['subway','skyrail','bridge','dive','roofs']][__W__];
while(Date.now()<end){sc=W[ep%W.length];seen=new Set();sink=0;clr();try{S[sc]()}catch(e){rep('error',e.message+(e.stack||'').split('\n')[1])}ep++}
return JSON.stringify({ep,steps,bad})})()
