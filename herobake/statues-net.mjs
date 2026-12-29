// part of statues.py: "node statues-net.mjs net NAME CELL OUT" writes a dense net, "... dress NAME IN" reads a thinned one and writes its shading
import fs from 'fs';import * as S from './asgard-statues.mjs';
const [,,what,name,a,b]=process.argv,[fig,mod]=name.split('.');const all=S.FIG[fig].filter(p=>mod!=='head'||!p.spear),o=mod==='stump'?{to:.86}:mod==='head'?{from:1.52}:{};
const sets={metal:all.filter(p=>p.k!==19),light:all.filter(p=>p.k===19)};
if(what==='net')for(const [k,P] of Object.entries(sets)){const {pos,ix}=S.sculpt(P,+a,o);fs.writeFileSync(`${b}/${name}.${k}.p`,Buffer.from(new Float32Array(pos).buffer));fs.writeFileSync(`${b}/${name}.${k}.i`,Buffer.from(new Uint32Array(ix).buffer))}
else{const buf=fs.readFileSync(a),pos=new Float32Array(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length));const r=S.dress(S.lim(sets[b],o),pos);fs.writeFileSync(a+'.d',Buffer.from(new Float32Array([...r.nor,...r.col,...r.ao]).buffer))}
