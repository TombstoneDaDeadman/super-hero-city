import {Builder} from './site/js/util.js';console.error=()=>{};const ov=Builder.prototype.v;Builder.prototype.v=function(x,y,z,...r){if(!(x+y+z+r[0]+r[1]+r[2]+r[3][0]<1e9))throw Error('NaNv');return ov.call(this,x,y,z,...r)};
import {layout,buildings} from './site/js/plan.js';import {groundFloor,upperFloor,floorsOf} from './site/js/interiors.js';layout();const seen={};let tri=0,mx=0,n=0,t=Date.now(),bad=0;
for(const b of buildings){if(!b.enter)continue;try{const r=groundFloor(b);const c=r.g.children[0].geometry.index.count/3;tri+=c;mx=Math.max(mx,c);n++;if(r.g.children[0].geometry.attributes.position.array.some(Number.isNaN))throw Error('nan');
 const F=floorsOf(b);if(F>0&&b.special!=='glasstower')for(const q of[1,F]){const u=upperFloor(b,q);if(u.g.children[0].geometry.attributes.position.array.some(Number.isNaN))throw Error('nan up');}
}catch(e){const k=b.type+e.message;if(!seen[k]){seen[k]=1;console.log(b.type,e.message,e.stack.split('\n').slice(3,8).map(l=>l.match(/at (\S+).*:(\d+:\d+)/)?.slice(1).join(' ')).join(' < '))}bad++}}
console.log(n,'interiors',bad,'bad avg tris',tri/n|0,'max',mx,(Date.now()-t)/n,'ms each');
