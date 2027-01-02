// node shot.mjs index.html 320x180 @asgardpeople.js
(async()=>{
 if(!document.body.classList.contains('play'))G.begin();
 const As=await G.getAsgard(),F=await import('./js/asgard-folk.js');
 const W=await import('./js/wardrobe.js'),geo=W.pieces();
 const failures=[];
 let checks=0;
 function check(test,what){checks++;if(!test)failures.push('FAIL '+what)}
 const seen=new Set();
 for(const {wear} of F.folk){
  seen.add(wear.far);
  const head=wear.f?'as_head_f':'as_head_m';
  check(wear.near.includes(head)&&geo[head].i.length>=24000,head);
  check(wear.near.some(n=>n.endsWith('_boot')||n.endsWith('_fboot')),'boots '+wear.far);
  check(wear.near.every(n=>geo[n]),'missing piece '+wear.far);
 }
 check(seen.size===6,'all six outfits');
 for(const name of seen){
  const {p,i,a}=geo[name];
  check(p.every(Number.isFinite)&&i.every(n=>3*n<p.length),name+' packed mesh');
  check(p.some((y,k)=>k%3===1&&y<.02&&a[(k-1)/3*4]===52),name+' distant shoes');
  check(i.length/3<3200,name+' distant budget');
 }
 for(const name of ['as_head_m','as_head_f']){
  const {p}=geo[name];
  for(const sign of [-1,1]){
   // Both ears and both cheeks need sculpted geometry.
   check(p.some((x,i)=>i%3===0&&x*sign>.072&&p[i+1]<1.65&&p[i+1]>1.585),name+' ear '+sign);
   check(p.some((x,i)=>i%3===0&&x*sign>.035&&p[i+1]<1.62&&p[i+1]>1.60&&p[i+2]<-.072),name+' cheek '+sign);
  }
 }
 G.toAsgard(0,'courts');
 for(let i=0;i<8;i++)G.sim(.05);
 // Put a late-spawning sentry first in the frame. Fill the nearby limit
 // with stationary citizens, then restore positions even on failure.
 const cam=G.cam.clone(), post=F.folk.find(p=>p.post&&p.z===-50);
 const extras=F.folk.filter(p=>p.still&&p.talk).slice(0,28);
 const saved=extras.map(({x,z,ry})=>({x,z,ry}));
 try{
  extras.forEach((p,i)=>Object.assign(p,{x:post.x,z:post.z-4-i*.20,ry:post.y}));
  cam.position.set(As.OX+post.x,post.y+1,post.z+1);
  cam.lookAt(As.OX+post.x,post.y+1,post.z);
  F.step(.01,0,cam,0,0);
  check(post.near,'closest sentry gets a detailed model');
  check(F.folk.filter(p=>p.near&&p.on).length===24,'near instance budget');
 }finally{
  extras.forEach((p,i)=>Object.assign(p,saved[i]));
  G.sim(.05);
 }
 return failures.concat(checks+' checks, '+failures.length+' failed').join('\n')
})()
