import {layout,buildings,blocks,S,front,NR} from './site/js/plan.js';
layout();const e=buildings.filter(b=>b.enter).length;console.log(buildings.length,e,(e/buildings.length*100).toFixed(1)+'%',blocks.length,Math.max(...buildings.map(b=>b.top)));
const o={};for(const b of buildings){(o[b.type]??=0);o[b.type]++}console.log(o);
const bad=buildings.filter(b=>b.enter&&(b.W<7||b.D<10));console.log('small',bad.length,bad[0]);
let ov=0;for(let i=0;i<buildings.length;i++)for(let j=i+1;j<buildings.length;j++){const a=buildings[i],b=buildings[j];if(a.poly||b.poly)continue;if(a.x0<b.x1-.01&&b.x0<a.x1-.01&&a.z0<b.z1-.01&&b.z0<a.z1-.01)ov++}console.log('overlaps',ov, buildings.some(b=>Number.isNaN(b.top)));
console.log(S.map(s=>s.z|0).join(' '),buildings.filter(b=>b.poly).length);
