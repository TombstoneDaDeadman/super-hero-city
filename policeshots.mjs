// pictures of the police: node policeshots.mjs SCALE [names]
import fs from 'fs';
const src=fs.readFileSync('eventshots.mjs','utf8'),a=src.indexOf('const J={'),b=src.indexOf('for(const [n,[cine,e]]');
const J=fs.readFileSync('policeshots.txt','utf8');
fs.writeFileSync('/tmp/_ps.mjs',(src.slice(0,a)+'const J={'+J+'};\n'+src.slice(b)).replace("'shots/ev'","'shots/pol'"));
await import('/tmp/_ps.mjs');
