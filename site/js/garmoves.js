// How the Ut-Gar (and whatever else is built with gar()) hold themselves and move.
// Three layers: poses in time for every attack, a walk whose feet stay where they are put, and springs on every joint, so that
// weight arrives late, goes a little too far and settles. The blow of an attack always lands at time 0 of its table.
import {clamp,lerp} from './util.js';
import * as K from './player.js';
const {pl}=K,PI=Math.PI,N=['alx','alz','alf','arx','arz','arf','bx','by','bz','ln','dr','hx','hy','Lz','Ly','Rz','Ry'],n=N.length,ID={};N.forEach((k,i)=>ID[k]=i);
/* al, ar: left and right arm. x forward and up, z away from the body, f bend of the elbow. bx by bz: chest bent forward, turned to the left, tipped.
   ln the whole body leaning, dr hips lowered, hx hy head up and turned. L, R: where the feet are, z forward, y off the ground. Lengths for a body 1.86 tall */
const G={alx:.22,alz:.24,alf:.75,arx:.22,arz:.24,arf:.75,bx:.16,by:0,bz:0,ln:.03,dr:.07,hx:0,hy:0,Lz:.13,Ly:0,Rz:-.13,Ry:0},P=(o={},b=G)=>{const q={...b,...o};return Float32Array.from(N,k=>q[k])};
const rest=P();
/** pre: share of the wind-up, -1 to 0. post: seconds after the blow */
const T={
 claw:{pre:[[-1,{}],[-.5,{arx:1.9,arz:.75,arf:1.5,alx:.7,alz:.45,alf:1,by:-.55,bx:-.08,bz:-.06,dr:.10,Lz:.10,Rz:-.26}],[-.2,{arx:2.45,arz:.85,arf:1.7,alx:.9,alz:.5,alf:1,by:-.78,bx:-.18,bz:-.10,dr:.13,Lz:.16,Ly:.07,Rz:-.28}],[0,{arx:1.25,arz:.15,arf:.25,alx:-.2,alz:.5,alf:.9,by:.40,bx:.44,dr:.16,ln:.08,Lz:.40,Rz:-.26}]],
  post:[[.13,{arx:.55,arz:-.35,arf:.2,alx:-.45,alz:.55,alf:.9,by:.88,bx:.56,bz:.08,dr:.19,ln:.10,Lz:.40,Rz:-.26}],[.42,{arx:.40,arz:-.25,arf:.4,alx:-.3,alz:.5,alf:.9,by:.76,bx:.46,dr:.17,ln:.06,Lz:.40,Rz:-.26}],[.95,{}]]},
 sweep:{pre:[[-1,{}],[-.5,{arx:.8,arz:1.35,arf:.7,alx:.9,alz:.1,alf:1.1,by:-.85,bx:.10,bz:-.08,dr:.15,Lz:.22,Rz:-.28}],[-.2,{arx:.9,arz:1.6,arf:.8,alx:1.0,alz:0,alf:1.1,by:-1.1,bx:.08,bz:-.12,dr:.20,Lz:.24,Rz:-.30}],[0,{arx:1.35,arz:.45,arf:.12,alx:0,alz:.6,alf:.8,by:.30,bx:.34,dr:.18,ln:.06,Lz:.34,Rz:-.28}]],
  post:[[.16,{arx:1.2,arz:-.45,arf:.15,alx:-.4,alz:.7,alf:.8,by:1.05,bx:.36,bz:.10,dr:.17,ln:.06,Lz:.34,Rz:-.28}],[.5,{arx:.9,arz:-.4,arf:.5,alx:-.3,alz:.6,alf:.8,by:.92,bx:.30,dr:.15,Lz:.34,Rz:-.28}],[1.1,{}]]},
 swing:{pre:[[-1,{}],[-.55,{arx:.75,arz:1.2,arf:.6,alx:1.25,alz:-.35,alf:.8,by:-.95,bx:.16,bz:-.08,dr:.17,Lz:.20,Rz:-.34}],[-.22,{arx:.85,arz:1.5,arf:.8,alx:1.35,alz:-.5,alf:.8,by:-1.28,bx:.12,bz:-.15,dr:.24,Lz:.26,Rz:-.38,hy:.5}],[-.08,{arx:1.15,arz:1.3,arf:.5,alx:1.1,alz:-.1,alf:.7,by:-.45,bx:.26,dr:.23,ln:.05,Lz:.42,Rz:-.36,hy:.2}],[0,{arx:1.42,arz:.5,arf:.10,alx:.4,alz:.6,alf:.6,by:.35,bx:.38,dr:.22,ln:.09,Lz:.44,Rz:-.34}]],
  post:[[.18,{arx:1.35,arz:-.35,arf:.10,alx:-.3,alz:.85,alf:.6,by:1.22,bx:.40,bz:.12,dr:.20,ln:.09,Lz:.44,Rz:-.32,hy:-.4}],[.55,{arx:1.0,arz:-.35,arf:.45,alx:-.35,alz:.7,alf:.7,by:1.12,bx:.34,bz:.10,dr:.18,ln:.04,Lz:.44,Rz:-.30,hy:-.3}],[1.25,{}]]},
 stomp:{pre:[[-1,{}],[-.45,{alx:.5,alz:.9,alf:.8,arx:.3,arz:.9,arf:.8,bx:-.06,bz:-.09,ln:-.03,dr:.04,Lz:.22,Ly:.34,Rz:-.04}],[-.16,{alx:.7,alz:1.1,alf:.8,arx:.4,arz:1.1,arf:.8,bx:-.16,bz:-.11,ln:-.06,dr:.03,Lz:.26,Ly:.46,Rz:-.04}],[0,{alx:.1,alz:.7,alf:.5,arx:.1,arz:.7,arf:.5,bx:.36,ln:.08,dr:.17,Lz:.36,Rz:-.18}]],
  post:[[.12,{alx:-.1,alz:.55,alf:.4,arx:-.1,arz:.55,arf:.4,bx:.46,ln:.08,dr:.24,Lz:.36,Rz:-.18}],[.4,{alx:.1,alz:.4,alf:.6,arx:.1,arz:.4,arf:.6,bx:.34,ln:.05,dr:.17,Lz:.36,Rz:-.18}],[.85,{}]]},
 slam:{pre:[[-1,{}],[-.55,{alx:2.2,alz:.5,alf:1.2,arx:2.2,arz:.5,arf:1.2,bx:-.16,ln:-.02,dr:.09,Lz:.16,Rz:-.22}],[-.2,{alx:2.85,alz:.35,alf:.9,arx:2.85,arz:.35,arf:.9,bx:-.36,ln:-.08,dr:.04,hx:.2,Lz:.20,Rz:-.24}],[0,{alx:1.3,alz:.10,alf:.15,arx:1.3,arz:.10,arf:.15,bx:.78,ln:.14,dr:.28,Lz:.36,Rz:-.32}]],
  post:[[.10,{alx:1.0,alz:.12,alf:.10,arx:1.0,arz:.12,arf:.10,bx:.95,ln:.16,dr:.34,Lz:.36,Rz:-.32}],[.55,{alx:.95,alz:.16,alf:.25,arx:.95,arz:.16,arf:.25,bx:.82,ln:.12,dr:.29,Lz:.36,Rz:-.32}],[1.2,{}]]},
 spit:{pre:[[-1,{}],[-.4,{arx:2.0,arz:.6,arf:1.7,alx:1.2,alz:.2,alf:.4,by:-.6,bx:-.10,dr:.10,Lz:.22,Rz:-.22}],[-.16,{arx:2.4,arz:.6,arf:1.9,alx:1.35,alz:.2,alf:.3,by:-.75,bx:-.18,dr:.12,Lz:.26,Rz:-.24}],[0,{arx:1.75,arz:.1,arf:.2,alx:.1,alz:.5,alf:.8,by:.35,bx:.30,dr:.13,Lz:.32,Rz:-.24}]],
  post:[[.14,{arx:1.0,arz:-.2,arf:.2,alx:-.2,alz:.5,alf:.8,by:.70,bx:.42,dr:.14,Lz:.32,Rz:-.24}],[.4,{arx:.8,arz:-.1,arf:.5,by:.5,bx:.32,dr:.12,Lz:.32,Rz:-.24}],[.8,{}]]},
 /* head down, one foot scrapes the ground twice, then everything loads onto the back leg */
 charge:{pre:[[-1,{}],[-.74,{alx:-.4,alz:.5,arx:-.4,arz:.5,bx:.55,dr:.16,Lz:.24,Rz:-.02,Ry:.10}],[-.58,{alx:-.6,alz:.55,arx:-.5,arz:.55,bx:.62,dr:.18,Lz:.24,Rz:-.42,Ry:.01}],[-.44,{alx:-.6,alz:.55,arx:-.6,arz:.55,bx:.62,dr:.17,Lz:.24,Rz:-.02,Ry:.10}],[-.28,{alx:-.7,alz:.6,arx:-.7,arz:.6,bx:.70,dr:.22,Lz:.22,Rz:-.44,Ry:.01}],[-.1,{alx:-.9,alz:.6,arx:-.9,arz:.6,bx:.66,ln:-.04,dr:.30,Lz:.18,Rz:-.44}],[0,{alx:-.7,alz:.4,alf:1.2,arx:.8,arz:.3,arf:1.3,bx:.74,ln:.14,dr:.22,Lz:.36,Rz:-.46}]],
  /* and how it stops: heels in, leaning back */post:[[.01,{alx:.6,alz:.9,alf:.6,arx:.6,arz:.9,arf:.6,bx:.10,ln:-.16,dr:.26,Lz:.46,Rz:.22}],[.42,{alx:.7,alz:.9,alf:.6,arx:.7,arz:.9,arf:.6,bx:.02,ln:-.16,dr:.26,Lz:.46,Rz:.20}],[.75,{bx:.40,ln:.05,dr:.16,Lz:.30,Rz:-.04}],[1.25,{}]]},
 /* tears a piece out of the road: bends down, strains, comes up with it */
 rip:{pre:[[-1,{}],[-.68,{alx:1.0,alz:.05,alf:.15,arx:1.0,arz:.05,arf:.15,bx:1.02,ln:.10,dr:.34,Lz:.24,Rz:-.20}],[-.3,{alx:.9,alz:.05,alf:.45,arx:.9,arz:.05,arf:.45,bx:.92,ln:.0,dr:.36,Lz:.24,Rz:-.20}],[-.1,{alx:1.3,alz:.4,alf:.9,arx:1.9,arz:.4,arf:.9,bx:.1,ln:-.06,dr:.14,Lz:.24,Rz:-.20}],[0,{alx:.5,alz:.9,alf:.8,arx:2.5,arz:.5,arf:.6,bx:-.25,ln:-.05,dr:.08,hx:.3,Lz:.24,Rz:-.20}]],post:[[.5,{}]]},
 roar:{pre:[[-1,{alx:.7,alz:.0,alf:1.5,arx:.7,arz:.0,arf:1.5,bx:.75,dr:.26}],[-.5,{alx:.7,alz:.1,alf:1.6,arx:.7,arz:.1,arf:1.6,bx:.6,dr:.22}],[0,{alx:.3,alz:1.25,alf:.9,arx:.3,arz:1.25,arf:.9,bx:-.38,ln:-.05,dr:.08,hx:.55,Lz:.2,Rz:-.2}]],post:[[.6,{}]]}};
for(const k in T){if(k!=='charge')T[k].post.unshift([0,T[k].pre[T[k].pre.length-1][1]]);for(const s of['pre','post'])T[k][s]=T[k][s].map(([t,o])=>[t,P(o)])}
/** moves for a body that is not an Ut-Gar: tables like the ones above, with a stance of their own to start from. The same stance goes into J.base */
export const stance=o=>P(o);export function learn(tab,base){for(const k in tab){const t=tab[k];t.post.unshift([0,t.pre[t.pre.length-1][1]]);T[k]={pre:t.pre.map(([a,o])=>[a,P(o,base)]),post:t.post.map(([a,o])=>[a,P(o,base)])}}}
const KNEEL=P({alx:.75,alz:.35,alf:.25,arx:.95,arz:.15,arf:.5,bx:.52,by:.10,dr:.44,hx:-.35,Lz:.36,Rz:-.42}),HURT=P({alx:-.3,alz:.75,alf:.6,arx:-.3,arz:.75,arf:.6,bx:-.30,ln:-.10,dr:.13,hx:.35,Lz:.06,Rz:-.34}),AIR=P({alx:1.0,alz:1.2,alf:.5,arx:.8,arz:1.2,arf:.5,bx:.35,ln:-1.0,dr:0,hx:-.4,Lz:.35,Ly:.22,Rz:.12,Ry:.10}),DOWN=P({alx:.2,alz:1.3,alf:.3,arx:.4,arz:1.1,arf:.5,bx:-.06,ln:-1.5,dr:0,hx:-.1,Lz:.10,Ly:.04,Rz:-.04}),CLIMB=P({alx:2.5,alz:.4,alf:.7,arx:2.0,arz:.4,arf:1.1,bx:.45,ln:.10,dr:.30,hx:.3,Lz:.32,Ly:.24,Rz:-.2});
/** smooth through all of them, with no stop at the ones in between */
const out=new Float32Array(n);function at(L,t){let i=0;while(i<L.length-2&&t>L[i+1][0])i++;const [t1,a]=L[i],[t2,b]=L[i+1],h=t2-t1,u=clamp((t-t1)/h,0,1),p0=L[i-1],p3=L[i+2],u2=u*u,u3=u2*u;for(let j=0;j<n;j++){let m1=0,m2=0;if(p0){const s=(a[j]-p0[1][j])/(t1-p0[0]),q=(b[j]-a[j])/h;m1=s*q>0?2*s*q/(s+q):0}if(p3){const s=(b[j]-a[j])/h,q=(p3[1][j]-b[j])/(p3[0]-t2);m2=s*q>0?2*s*q/(s+q):0}out[j]=(2*u3-3*u2+1)*a[j]+(u3-2*u2+u)*h*m1+(3*u2-2*u3)*b[j]+(u3-u2)*h*m2}return out}
/* small things one of them does while it waits: [seconds, what is added at strength s, time u from 0 to 1] */
const bell=u=>Math.sin(PI*clamp(u,0,1)),IDLE=[
 [1.7,(q,s,u)=>{/* rolls its shoulders */q[1]+=s*.45;q[4]+=s*.45;q[0]+=s*.25*Math.sin(u*9);q[3]-=s*.25*Math.sin(u*9);q[6]-=s*.18;q[8]+=.10*s*Math.sin(u*6.3)}],
 [1.5,(q,s,u)=>{/* tosses its horns */q[11]+=s*(.45*Math.sin(u*12)+.1);q[8]+=s*.07*Math.sin(u*12+1);q[6]-=s*.06}],
 [2.2,(q,s,u)=>{/* looks to both sides */q[12]+=s*.95*Math.sin(u*6.28);q[7]+=s*.22*Math.sin(u*6.28-.4)}],
 [1.6,(q,s,u)=>{/* opens and lifts one claw */q[3]+=s*.95;q[5]+=s*.55;q[4]+=s*.15;q[11]-=s*.3;q[12]-=s*.2;q[7]-=s*.15}],
 [1.5,(q,s,u)=>{/* leans in and growls */q[6]+=s*.30;q[10]+=s*.06;q[1]+=s*.35;q[4]+=s*.35;q[0]-=s*.2;q[3]-=s*.2;q[11]+=s*.25;q[8]+=s*.02*Math.sin(u*80)}]];
/** speed of each spring in rad/s, and how much it is damped: arms and head come later than the trunk */
const W=Float32Array.of(15,13,12,15,13,12,17,17,14,14,17,12,11,24,26,24,26),Z=Float32Array.of(.72,.74,.62,.72,.74,.62,.82,.80,.78,.86,.80,.62,.72,1,1,1,1);
const LEG=[.952,.408,.377,.1665];/* hip, thigh, shin, ankle above the ground. A body with other legs says so in J.leg */
const q=new Float32Array(n);
/** how far it gets for each radian of its walk: the feet push exactly as fast as the ground goes by */
export const stride=(v,S,run)=>{const r=Math.abs(v)/S,A=run?.42:clamp(.17+.085*r,.17,.36);return[A,4*A*S*(run?1.5:1)/(2*PI)]};
/** a blow is felt: the chest gives way, the head snaps, now to one side, now to the other */
export function jolt(f,d,side=1){const v=f.pv;if(!v)return;const k=clamp(d*.5+.6,.8,3.4)*(f.boss?.55:1);v[6]-=3.4*k;v[7]+=3.6*k*side;v[8]-=1.5*k*side;v[11]+=4.2*k;v[12]+=3*k*side;v[0]-=2*k;v[3]-=2*k;v[1]+=1.6*k;v[4]+=1.6*k}
/** mode: walk, run, an attack with u from 0 to 1, hurt, kneel, rise, down, roar, rip. sp: metres per second along its own forward */
export function pose(f,dt,mode,u,sp){if(!(dt>0))dt=1e-4;const J=f.m.userData.J,S=f.m.scale.x||1,X=f.px||(f.px=Float32Array.from(rest)),V=f.pv||(f.pv=new Float32Array(n)),t=f.lt=(f.lt||Math.random()*20)+dt;let grounded=true,y0=0,hard=1;f.since=(f.since??99)+dt;const post=T[f.did]?.post,plen=post?post[post.length-1][0]:0;
 // turning on the spot takes steps too
 let dy=f.yaw-(f.yw0??f.yaw);f.yw0=f.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy))/dt;f.tr=lerp(f.tr||0,dy,1-Math.exp(-dt*8));
 if(mode==='kneel'||mode==='hurt'||mode==='down'||mode==='rise')f.since=99;
 if(f.aloft)grounded=false;if(mode==='as'){q.set(f.as);hard=f.asHard||1}else if(T[mode]){q.set(at(T[mode].pre,-1+clamp(u,0,1)));hard=u>.7?2.3:1.25;if(mode==='rip'&&u>.35&&u<.72){q[7]+=.05*Math.sin(t*41);q[10]+=.012*Math.sin(t*53)}if(mode==='roar')q[7]+=.04*Math.sin(t*37)*u}
 else if(mode==='kneel'){q.set(KNEEL);const b=Math.sin(t*3.4);q[6]+=.07*b;q[1]+=.05*b;q[11]+=.08*Math.sin(t*2.1);q[8]+=.04*Math.sin(t*1.7)}
 else if(mode==='down'){q.set(DOWN);if((f.down||0)<.25)q[9]=-.7;hard=.8}
 else if(mode==='rise'){const e=u*u*(3-2*u);for(let i=0;i<n;i++)q[i]=lerp(CLIMB[i],rest[i],clamp(e*1.5-.5,0,1));q[0]+=.35*Math.sin(u*11)*(1-e);q[3]-=.35*Math.sin(u*11)*(1-e);y0=-f.H*1.02*(1-e)}
 else if(mode==='hurt'){q.set(f.air?AIR:HURT);const s=f.side||1;if(f.air){grounded=false;q[0]+=.6*Math.sin(t*9);q[3]+=.6*Math.sin(t*9+2);q[13]+=.2*Math.sin(t*8);q[15]-=.2*Math.sin(t*8)}else{q[7]=.42*s;q[8]=-.10*s}}
 else{/* on its feet: rest, walk or run, and what is left of the last blow */const run=mode==='run',v=Math.abs(sp),still=1-clamp(v/1.2,0,1),tw=clamp((Math.abs(f.tr)-.35)*1.4,0,1)*still,m=Math.max(1-still,tw);q.set(J.base||rest);
  const A=run?.42:stride(sp,S)[0]*(1-still)+.09*tw,ph=f.ph+(tw?(f.tp=(f.tp||0)+dt*5.2/Math.sqrt(S/4.8)*tw):0),foot=p=>{p=((p%(2*PI))+2*PI)%(2*PI);if(p<PI)return[A*(1-2*p/PI),0];const k=(p-PI)/PI,e=k*k*(3-2*k);return[A*(2*e-1),(run?.30:.07+A*.34)*Math.pow(Math.sin(PI*k),1.4)]},[a,b]=foot(ph),[c,d]=foot(ph+PI),w=Math.sin(ph),w2=Math.cos(2*ph),fw=sp<0?-1:1;
  q[13]=lerp(q[13],a+.02,m);q[14]=b*m;q[15]=lerp(q[15],c+.02,m);q[16]=d*m;const reach=LEG[1]+LEG[2],low=reach-Math.sqrt(reach*reach-A*A*.72);q[10]=lerp(q[10],Math.max(.06,low+.035)+(run?.05:.012)*w2,m);
  /* hips over the foot that carries, shoulders against the hips, arms late */const g=(1-still);q[8]+=(run?.05:.07)*Math.sin(ph-.35)*m;q[7]+=Math.cos(ph)*(run?.30:.17)*g*fw;q[6]+=(run?.50:.05+.03*v/S)*g+(run?.07:.03)*w2*g;q[9]+=(run?.12:.02)*g;
  const arm=(run?.95:.30+A*.55)*g*Math.cos(ph-.3);q[0]-=arm;q[3]+=arm;if(run){q[2]=1.25-.3*Math.cos(ph);q[5]=1.25+.3*Math.cos(ph);q[0]+=.3;q[3]+=.3;hard=1.3}else{q[2]+=.18*w*g;q[5]-=.18*w*g}
  /* at rest: breath, weight from one leg to the other, and every few seconds something of its own */const s=still*(1-tw),br=Math.sin(t*1.9),sw=Math.sin(t*.63+(f.sd||0)*7);q[6]+=.07*br*s;q[1]+=.08*br*s;q[4]+=.08*br*s;q[11]+=.05*br*s;q[2]+=.06*Math.sin(t*1.9-.8)*s;q[5]+=.06*Math.sin(t*1.9-.8)*s;q[8]+=.075*sw*s;q[7]+=.06*Math.sin(t*.47)*s;q[10]+=(.02+.016*sw*sw-.008*br)*s;q[12]+=.10*Math.sin(t*.8)*s;
  if(!run&&f.since>plen+.2){f.idT=(f.idT??.6+Math.random()*1.4)-dt;if(f.idT<0&&!f.id){{const I=J.idle||IDLE;f.id=I[Math.floor(Math.random()*I.length)]};f.iu=0}if(f.id){f.iu+=dt/f.id[0];f.id[1](q,bell(f.iu)*(.45+.55*still),f.iu);if(f.iu>=1){f.id=null;f.idT=.8+Math.random()*2}}}else f.id=null;
  if(post&&f.since<plen){const k=1-clamp((f.since-plen*.55)/(plen*.45),0,1)*m,o=at(post,f.since);for(let i=0;i<n;i++)q[i]=lerp(q[i],o[i],k);hard=f.since<.3?2.1:1.1}}
 // the head keeps its eyes on him, whatever the chest does
 {const E=f.eyes||pl,X0=E.x-f.p.x,Z0=E.z-f.p.z,D=Math.hypot(X0,Z0);if(mode!=='down'&&!f.air){const a=Math.atan2(X0,-Z0)-f.yaw,h=-Math.atan2(Math.sin(a),Math.cos(a));const el=clamp(Math.atan2(E.y+1.6-f.p.y-f.H*.9,D),-.75,.6);const w=mode==='kneel'||mode==='roar'?.35:1;q[11]+=el*w+(q[9]*.6+q[6]*.75)*w;q[12]+=clamp(h,-.9,.9)*w-q[7]*.7*w}q[11]=clamp(q[11],-.9,1.1);q[12]=clamp(q[12],-1.15,1.15)}
 // springs. A slow giant has slower ones
 {const big=J.quick||(f.boss?.80:1),N0=Math.ceil(dt/.011),h=dt/N0;for(let s=0;s<N0;s++)for(let i=0;i<n;i++){const w=Math.min(62,W[i]*hard*big);V[i]+=((q[i]-X[i])*w*w-2*Z[i]*w*V[i])*h;X[i]+=V[i]*h}}
 // joints
 const L=J.leg||LEG,z0=(o,b)=>{if(o.userData.z0==null)o.userData.z0=b;return o.userData.z0};z0(J.al,J.al.rotation.z);z0(J.ar,J.ar.rotation.z);
 J.al.rotation.x=X[0];J.al.rotation.z=J.al.userData.z0-X[1]+.24;J.al.fore.rotation.x=Math.max(.02,X[2]);J.ar.rotation.x=X[3];J.ar.rotation.z=J.ar.userData.z0+X[4]-.24;J.ar.fore.rotation.x=Math.max(.02,X[5]);
 J.body.rotation.set(-X[6],X[7],X[8],'YXZ');J.head.rotation.set(X[11],X[12],0,'YXZ');
 const th=X[9],cs=Math.cos(th),sn=Math.sin(th),leg=(o,z,y)=>{let fz=z,fy=L[3]+Math.max(0,y);if(grounded&&mode!=='down'){const wy=fy+X[10],wz=z;fz=wz*cs-wy*sn;fy=wy*cs+wz*sn}const D0=Math.max(.05,L[0]-fy),D=clamp(Math.hypot(fz,D0),.2,L[1]+L[2]-.002),a=Math.atan2(fz,D0),k=Math.acos(clamp((L[1]*L[1]+D*D-L[2]*L[2])/(2*L[1]*D),-1,1)),b=PI-Math.acos(clamp((L[1]*L[1]+L[2]*L[2]-D*D)/(2*L[1]*L[2]),-1,1));o.rotation.x=a+k;o.shin.rotation.x=-.12-b};leg(J.ll,X[13],X[14]);leg(J.lr,X[15],X[16]);
 f.ln=X[9]+.5*X[6];f.m.rotation.set(-X[9],-f.yaw,0,'YXZ');f.m.position.copy(f.p);f.m.position.y+=y0-(grounded&&mode!=='down'?X[10]*S:0)+(mode==='down'?f.H*.06*clamp((f.down||0)*2.4,0,1):0)}
