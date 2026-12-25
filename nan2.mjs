globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{},set:()=>true})})};console.error=()=>{};
const {Builder}=await import('./site/js/util.js');const ov=Builder.prototype.v;let c=0;Builder.prototype.v=function(x,y,z,...r){if(!(x+y+z+r[0]+r[1]+r[2]+r[3][0]<1e9)&&c++<3)console.log(new Error('NaN').stack.split('\n').slice(2,6).join('|'));return ov.call(this,x,y,z,...r)};
const P=await import('./site/js/plan.js');const Tr=await import('./site/js/transit.js');const B=await import('./site/js/build.js');P.layout();
B.ground();for(const b of P.buildings)B.building(b);for(const b of P.blocks)if(b.site)B.site(b);B.surroundings();Tr.buildTransit();B.flush();
console.log('trains',Tr.trains.length,Tr.subLine.L|0,Tr.skyLines.map(l=>l.L|0),'nan',c, Tr.skySt.map(s=>s.name+' '+(s.y-P.G(s.x,s.z)).toFixed(1)).join(', '));console.log(Tr.sub.map(s=>[s.name,s.y.toFixed(1),s.c.toFixed(1)].join(' ')).join('; '));
for(let i=0;i<20000;i++)Tr.stepTrains(1/30,{x:0,y:0,z:0});console.log(Tr.trains.map(t=>t.s|0).join(' '));
let sky=new Set();
