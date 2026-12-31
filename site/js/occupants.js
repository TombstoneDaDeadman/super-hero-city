import {RNG} from './util.js';

// The crime dispatcher and room builder must agree on which shops can be robbed.
export const SHOPS=new Set(['diner','cafe','books','grocery','bar','clothes','laundry','pizza','electronics','records','florist','arcade','pharmacy','noodles','bakery','comics','hardware','bank']);
export const alarms=new Set();

// Coordinates are local to the furnished floor. Use its transform for both
// positions and sight lines, including shops whose entrance faces sideways.
export function occupants(k,W,D,R,door){
  const {type,id,y}=k.b,people=[],cx=W/2;
  if(type!=='police'&&!SHOPS.has(type))return people;
  const rng=RNG(id*317+75);
  function place(role,u,v,tx,tz,range=0){
    for(let i=0;i<=(range?48:0);i++){
      const r=range*Math.sqrt(i/48),a=i*2.4;
      const X=u+r*Math.cos(a),Z=v+r*Math.sin(a);
      if(X<.48||X>W-.48||Z<.55||Z>R-.46)continue;
      if(Z<2.55&&Math.abs(X-door)<1.16)continue;
      if(R<D&&Z>R-1.35&&Math.abs(X-cx-(W>9?1.5:0))<1)continue;
      if(!k.b.noLift&&Z>D-3&&X>W-2.65)continue;
      const [x,z]=k.m(X,Z);
      if(k.col.some(c=>c.y1>y+.08&&c.y0<y+1.95&&x>c.x0-.39&&x<c.x1+.39&&z>c.z0-.39&&z<c.z1+.39))continue;
      if(k.seats?.some(([sx,sz])=>Math.hypot(x-sx,z-sz)<.78))continue;
      if(people.some(p=>Math.hypot(x-p.x,z-p.z)<1.12))continue;
      const [fx,fz]=k.m(tx,tz);
      people.push({role,x,y,z,yaw:Math.atan2(fx-x,z-fz),look:rng(),ph:rng()*6,h:rng.r(.95,1.045),dim:true});
      return true;
    }
    return false;
  }
  if(type==='police'){
    const desk=D*.42;
    for(const x of [cx-1.5,cx+1.5])place('officer',x,desk+1.48,x,0);
    place('visitor',cx-1.5,desk-.78,cx-1.5,desk);
    place('visitor',W-2.2,4,W-1,4);
    for(const x of [cx-5.25,cx+5.25])place('officer',x,D*.6+.8,cx,D*.6);
  }else if(type==='bank'){
    const n=Math.max(1,Math.floor((W-5)/1.6));
    for(const i of new Set([Math.floor((n-1)/2),n-1])){
      const x=2.3+1.6*i;
      place('teller',x,D-1.32,x,0,.45);
      place('client',x,D-3.32,x,D,.48);
    }
    for(const z of [D-5,D-6.55])if(z>2.6)place('client',cx-1,z,cx-1,D);
  }else{
    const [u,v,o,d]=k.service||[cx-.6,R-2.7,0,.8];
    if(type==='laundry'||type==='arcade'){
      place('clerk',cx+1.5,2.6,door,0,2);
    }else if(o===1){
      place('clerk',u+.62,v,u-1,v,.55);
      place('customer',u-d-(['bar','diner'].includes(type)?1.22:.62),v,u,v,1);
    }else{
      const station=type==='florist'?u-.6:u;
      place('clerk',station,v+d+.54,station,0,.52);
      place('customer',u,v-(type==='noodles'?1.32:.68),u,v,1);
    }
    const target=type==='grocery'?4:W*R>115?3:2;
    for(let i=0;i<12&&people.length<target;i++){
      const x=i===0&&type==='grocery'?1.45:rng.r(1.2,W-1.2);
      const z=rng.r(2.7,R-2);
      place('customer',x,z,x<cx?0:W,z,1.65);
    }
  }
  return people;
}
