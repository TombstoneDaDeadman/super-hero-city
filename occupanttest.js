// node shot.mjs index.html 640x360 @occupanttest.js
(async()=>{
  const {SHOPS,alarms}=await import('/js/occupants.js');
  const {P,K,I,Mi,Ev}=G;
  const counts={},bad=[];
  const check=(value,msg)=>{if(!value)bad.push(msg)};
  G.quality(3);G.begin();G.sim(.016);
  for(const b of P.buildings){
    if(!b.enter||(!SHOPS.has(b.type)&&b.type!=='police'))continue;
    const room=I.groundFloor(b),a=room.occupants;
    counts[b.type]=(counts[b.type]||0)+1;
    check(a.some(p=>['officer','teller','clerk'].includes(p.role)),b.id+' staff '+b.type);
    check(a.some(p=>['visitor','client','customer'].includes(p.role)),b.id+' public '+b.type);
    for(const [i,p] of a.entries()){
      check(Number.isFinite(p.x+p.z+p.yaw)&&p.y===b.y&&p.x>room.x0&&p.x<room.x1&&p.z>room.z0&&p.z<room.z1,b.id+' bounds');
      check(!room.col.some(c=>c.y1>b.y+.08&&c.y0<b.y+1.95&&p.x>c.x0-.38&&p.x<c.x1+.38&&p.z>c.z0-.38&&p.z<c.z1+.38),b.id+' furniture');
      check(a.slice(0,i).every(q=>Math.hypot(q.x-p.x,q.z-p.z)>1.1),b.id+' overlap');
      check(Math.hypot(b.door[0]-p.x,b.door[1]-p.z)>1.1,b.id+' entrance');
    }
    room.g.traverse(m=>m.geometry?.dispose());
  }
  const visit=b=>{G.toDoor(b);G.sim(.016);G.goLobby(b);G.sim(.016);return K.active.get(b.id).occupants};
  const police=P.buildings.find(b=>b.type==='police');
  const first=visit(police);
  check(first.length===6&&first.every(p=>Number.isFinite(p.pk)), 'station render');
  visit(P.buildings.find(b=>b.enter&&b.type==='grocery'));
  check(!K.active.has(police.id),'unload');
  const second=visit(police);
  check(first!==second&&second.every((p,i)=>p.x===first[i].x&&p.z===first[i].z),'rebuild');
  Mi.stop();
  G.toDoor(police);
  for(let i=0;i<10;i++)G.sim(.05);
  const ev=Ev.call('crime',{c:'robbery'});
  for(let i=0;i<10;i++)G.sim(.05);
  check(ev?.c==='robbery'&&alarms.size===1,'start robbery');
  if(alarms.size){
    const shop=P.buildings.find(b=>alarms.has(b.id));
    const a=visit(shop);
    for(let i=0;i<20;i++)G.sim(.05);
    check(a.every(p=>p.pc===3),'reaction');
    Mi.stop();
    for(let i=0;i<20;i++)G.sim(.05);
    check(!alarms.size&&a.every(p=>p.pc!==3),'recovery');
  }
  if(bad.length)throw Error(JSON.stringify({counts,bad:bad.slice(0,25)}));
  return counts;
})()
