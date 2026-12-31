// Run with node shot.mjs index.html 640x360 @undersidetest.js
(async()=>{
  const T=await import('three'),{B,P,Tr,pl,key}=G;
  const subway=B.world.getObjectByName('Meridian stations and tunnels');
  const rail=B.world.getObjectByName('Skyline viaduct');
  const bridge=B.world.getObjectByName('River bridge and shores');
  const ray=new T.Raycaster(),fail=[];
  let samples=0;
  function probe(mesh,x,y,z,dx,dy,range,expected=true){
    ray.set(new T.Vector3(x,y,z),new T.Vector3(dx,dy,0));
    ray.far=range;
    samples++;
    if(!!ray.intersectObject(mesh,false).length!==expected)fail.push([mesh.name,x,y,z,dx,dy]);
  }
  for(const s of Tr.sub)for(const k of [-1,1]){
    const x=P.ax(P.TRANSIT.sub.ave)+k*11.7;
    for(const dz of [-3,-1,1,3,5,7]){
      const z=s.z+dz,y=P.G(x,z)-.35;
      for(const dir of [-1,1])probe(subway,x,y,z,dir,0,1.13);
      probe(subway,x,y,z,0,1,2,false); // actual stair opening
    }
    probe(subway,x-k*3,s.y+1.6,s.z,0,1,4);
  }
  const bz=P.S[P.TRANSIT.bridgeJ].z;
  for(const [end,dir] of [[P.ax(7)-P.ROAD-4,-1],[1030,1]]){
    for(const d of [.1,8,18,25.61,25.95])for(const dz of [-6,0,6]){
      const x=end+dir*d,y=B.bridgeY.f(x);
      probe(bridge,x,y-2,bz+dz,0,1,.75);
      probe(bridge,x,y+.5,bz+dz,0,-1,.55);
    }
  }
  for(const x of [415,520,730,970,1029])probe(bridge,x,B.bridgeY.f(x)-4,bz,0,1,3);
  for(const s of Tr.skySt)for(const offset of [-2.2,-1.15,0,1.15,2.2]){
    const x=s.x+(s.axis==='z'?offset:10),z=s.z+(s.axis==='z'?10:offset);
    probe(rail,x,s.y-3,z,0,1,1.7);
    probe(rail,x,s.y,z,0,-1,1.4);
  }
  G.begin();
  for(const s of Tr.sub)
  for(const k of [-1,1]){
    G.drop(P.ax(P.TRANSIT.sub.ave)+k*11.7,s.z+11,null,0);
    key.KeyW=1;
    try{
      for(let i=0;i<200&&pl.z>s.z-6;i++)G.sim(.033);
      if(pl.z>s.z-5||Math.abs(pl.y-s.y)>.4)fail.push(['descent',s.name,k,pl.z-s.z,pl.y-s.y]);
      pl.yaw=Math.PI;
      for(let i=0;i<200&&pl.z<s.z+11;i++)G.sim(.033);
      if(pl.z<s.z+10||pl.under)fail.push(['ascent',s.name,k,pl.z-s.z,pl.y-s.y]);
    }finally{key.KeyW=0}
  }
  if(fail.length)throw Error(JSON.stringify([fail.length,fail.slice(0,10)]));
  return {samples,stations:Tr.sub.length,elevated:Tr.skySt.length,roundTrips:Tr.sub.length*2};
})()
