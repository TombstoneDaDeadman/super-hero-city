(()=>{const P=G.P,o={};o.b=P.buildings.map(b=>({id:b.id,n:b.name||'',t:b.type,e:b.enter?1:0,s:b.special||'',st:P.STY[b.style].n,x:+((b.x0+b.x1)/2).toFixed(1),z:+((b.z0+b.z1)/2).toFixed(1),x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,dir:b.dir,poly:b.poly||0,h:+(b.top-b.y).toFixed(1),fl:Math.max(1,Math.round((b.top-b.y-b.gh)/b.fh)+1),d:P.districtAt(...b.door),door:b.door,hut:b.hut?1:0,tiers:b.tiers.length}));
o.st=G.Tr.stations.map(s=>({n:s.name,l:s.label,line:s.line,x:s.x,z:s.z,yp:s.yp,g:P.G(s.x,s.z)}));o.S=P.S;o.ax=[...Array(8)].map((_,i)=>P.ax(i));o.PARK=P.PARK;o.LAKE=P.LAKE;o.DIAG=P.DIAG;
o.north=P.S.map((s,j)=>P.streetName(j));o.ave=P.AVE;o.grid=[...Array(24)].map((_,r)=>[...Array(7)].map((_,c)=>P.hasBlock(c,r)?P.districtOf(c,r):null));o.strAt=P.S.map((_,j)=>[...Array(7)].map((_,c)=>P.strAt(j,c)));o.aveAt=[...Array(8)].map((_,i)=>[...Array(24)].map((_,r)=>P.aveAt(i,r)));
o.coast=[];for(let z=-995;z<990;z+=15)o.coast.push([z,P.westX(z),P.eastX(z)]);
o.pier=P.PIER.rects;o.gy=P.S.map(s=>+P.G(0,s.z).toFixed(1));o.pop=[G.B.env?.traffic?.length,G.Pe&&Object.keys(G.Pe)];
const M=G.Mi;const n=['drone'];G.begin();G.pickHero('vigil');M.start('vigil');for(let i=0;i<40;i++)G.sim(1/30);o.vm=M.M.mark&&{x:M.M.mark.x,y:M.M.mark.y,z:M.M.mark.z};o.vs=[G.pl.x,G.pl.z];
o.roofs=G.Mi.roofs?G.Mi.roofs().map(b=>b.id):0;return JSON.stringify(o)})()
