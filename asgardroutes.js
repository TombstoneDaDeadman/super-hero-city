// Exercise rendered surfaces as well as collision. A one-sided wall across
// a road is invisible to movement-only tests. Run with @asgardroutes.js.
(async()=>{
 if(!document.body.classList.contains('play'))G.begin();
 const T=await import('three'),As=await G.getAsgard(),{pl,key}=G,{OX}=As;
 const failures=[];let count=0;
 function check(label,value,detail){count++;if(!value)failures.push([label,detail])}
 G.pickHero('odin');await G.Od.load();
 G.toAsgard(0,'courts');
 const ray=new T.Raycaster(),stone=[];
 As.group.updateMatrixWorld(true);
 As.group.traverse(o=>{
  if(o.isMesh&&!o.isInstancedMesh&&o.visible&&o.material===As.X.solidMat)stone.push(o)
 });
 const hits=(x,y,z,dx,dy,dz,distance)=>{
  ray.set(new T.Vector3(OX+x,y,z),new T.Vector3(dx,dy,dz));
  ray.far=distance;
  return ray.intersectObjects(stone,false)
 };
 for(const x of[-4,0,4]){
  for(const sign of[-1,1]){
   const wall=hits(x,4,-42-sign*5,0,0,sign,10);
   check('clear view across white bridge '+[x,sign],!wall.length,wall[0]?.point)
  }
  const gaps=[];
  for(let j=-197;j<=317;j++){
   const z=j+.173,y=z>=58?14:z<=-42?2:2+(z+42)*.12;
   if(!hits(x,y+.22,z,0,-1,0,.32).length)gaps.push(z)
  }
  check('continuous rendered road '+x,!gaps.length,gaps.slice(0,10))
 }
 const route=(label,x,y,z,u,w,fly=false,boost=false)=>{
  G.drop(OX+x,z,y,Math.atan2(u-x,z-w),'asgard');
  if(fly){G.fly();pl.vy=0}
  key.KeyW=1;key.ShiftLeft=+boost;
  let stuck=0,dist=Math.hypot(u-x,w-z),limit=1500;
  while(dist>(boost?5:1.1)&&limit--&&stuck<20){
   G.sim(.04);
   const d=Math.hypot(u+OX-pl.x,w-pl.z);
   stuck=d>=dist-.01?stuck+1:0;dist=d
  }
  key.KeyW=key.ShiftLeft=0;
  check(As.STATES[As.S.state]+' '+label,dist<=(boost?5:1.1)&&G.Sp.S.on==='asgard'&&
   (fly?pl.fly&&Math.abs(pl.y-y)<.5:pl.ground&&Math.abs(pl.y-y)<.5),[pl.x-OX,pl.y,pl.z,pl.fly])
 };
 for(const state of[0,1,2]){
  G.toAsgard(state,'courts');
  for(const s of[-1,1]){
   for(const z of state===0?[-113,-168]:[-113])route('footbridge '+[s,z],s*20,6.4,z,-s*20,z);
   route('between palace ribs '+s,s*26,118,-470,s*47,-470,true);
   route('beyond old flight limit '+s,0,310,-120,s*1570,-120,true,true)
  }
  route('under gate vault',0,30,206,0,158,true);
  route('under great hall arch',0,41.5,-283,0,-310,true);
  route('above the gate court',0,73,235,0,-260,true,true);
  route('under white bridge',-17,1,8,17,8,true);
  route('through the gate',0,19,216,0,144,true);
  route('white bridge to avenue',-3,6,-25,-3,-64,true);
  route('under first footbridge',0,4,-94,0,-130,true);
  route('between the blades',0,151,-420,0,-520,true);
  route('lookout through both arches',-158,56,-45,-158,-15,true);
  route('across the covered bend',-173.2,38.54,-20.36,-158,-30);
  route('leaving the bend',-158,38.54,-30,-151,-51);
  route('open sky above far west island',-1350,260,-300,-1350,-450,true)
 }
 const outside=[],M=new T.Matrix4(),p=new T.Vector3();
 As.group.traverse(o=>{
  if(!o.isInstancedMesh||o.material!==As.X.farMat)return;
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,M);p.setFromMatrixPosition(M);
   if(Math.hypot(p.x,p.z+120)>1150)outside.push([p.x,p.z])
  }
 });
 check('all distant towers inside flight envelope',outside.length&&outside.every(([x,z])=>Math.hypot(x,z+120)+50<As.FLIGHT_RADIUS),outside.length);
 const faults=outside.filter(([x,z])=>As.level(x,z)<-52);
 check('outer tower sites stand above the mist',!faults.length,faults.slice(0,5));
 check('island supports a landing',As.level(245,-120)>-52,As.level(245,-120));
 return [count+' checks, '+failures.length+' failed',outside.length+' towers outside old boundary',...failures]
})()
