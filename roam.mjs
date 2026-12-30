// A robot walker roams the whole city and reports every place it sinks, sticks or gets thrown.
// node roam.mjs [seconds per worker] [seed] [hero 0-8] [isle: only across the bridge, black: only on Blackwater Island]   (three browsers side by side)
import {spawn} from 'child_process';import fs from 'fs';
const secs=+(process.argv[2]||45),seed=+(process.argv[3]||1),src=fs.readFileSync('roam.js','utf8');
const run=w=>new Promise(r=>{const f=`/tmp/roam${w}.js`;fs.writeFileSync(f,src.replace('__SEED__',seed*100+w).replace('__SECS__',secs).replace('__W__',w).replace('__HERO__',process.argv[4]||0).replace('=__ISLE__',{isle:'=1',black:'=2'}[process.argv[5]]||'=0'));let o='';const p=spawn('node',['shot.mjs','index.html','160x90','@'+f]);p.stdout.on('data',d=>o+=d);p.on('close',()=>r(o))});
const all=await Promise.all([0,1,2].map(run));let ep=0;const sum={},ex={};
for(const o of all){const m=o.match(/\{"ep".*\}/);if(!m){console.log('NO RESULT',o.slice(-800));process.exitCode=1;continue}const j=JSON.parse(m[0]);ep+=j.ep;console.log('worker',j.ep,'walks',j.steps,'steps');for(const b of j.bad){const k=b[0]+' '+b[1];sum[k]=(sum[k]||0)+1;(ex[k]||=[]).push(b.slice(2).join(' '))}}
console.log(ep,'walks. Problems:',Object.keys(sum).length?'':'none');for(const k of Object.keys(sum).sort((a,b)=>sum[b]-sum[a]))console.log(String(sum[k]).padStart(4),k,'|',ex[k].slice(0,5).join(' | '));if(Object.keys(sum).length)process.exitCode=1;
