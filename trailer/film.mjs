// films the trailer inside the game: node trailer/film.mjs OUTDIR WxH [shot[:from-to[:step]] ...]
import {createRequire} from 'module';const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');import http from 'http';import fs from 'fs';import path from 'path';
const root=path.resolve('site'),mt={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg'};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=u.startsWith('/trailer/')?path.resolve('.'+u):path.join(root,u);if(!fs.existsSync(f)||!fs.statSync(f).isFile()){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':mt[path.extname(f)]||'text/plain'});fs.createReadStream(f).pipe(s)}).listen(0);
await new Promise(r=>srv.once('listening',r));const [,,out,size,...want]=process.argv,[w,h]=size.split('x').map(Number);fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']}),p=await b.newPage({viewport:{width:w,height:h}});p.setDefaultTimeout(110000);
await p.addInitScript('self.__shots=1;self.__stop=0;try{localStorage.setItem("shc-events",0)}catch{}');
p.on('console',m=>{const t=m.text();if(!/GPU stall|GL Driver|404|parallel_shader/.test(t))console.log('LOG',t.slice(0,900))});p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').slice(0,500)));
await p.goto(`http://localhost:${srv.address().port}/index.html`);await p.waitForFunction('window.ready',null,{timeout:60000});await p.evaluate('self.__stop=1');await p.evaluate('G.Fi.load().then(()=>G.Fr.load())');
await p.addScriptTag({type:'module',content:'import * as K from "/trailer/shots.js";self.TR=K;self.TRok=1'});await p.waitForFunction('self.TRok');
for(const q of want){const [n,range,st]=q.split(':'),t0=Date.now();const N=await p.evaluate(n=>TR.start(n),n);let [a,z]=range?range.split('-').map(Number):[0,N-1];z=Math.min(z??a,N-1);const every=+st||1;
 for(let i=0;i<=z;i++){const draw=i>=a&&(i-a)%every===0;const u=await p.evaluate(([i,d])=>TR.frame(i,d),[i,draw]);if(draw)fs.writeFileSync(`${out}/${n}_${String(i).padStart(4,'0')}.jpg`,Buffer.from(u.split(',')[1],'base64'))}
 console.log(n,N,'frames',((Date.now()-t0)/1000).toFixed(1),'s')}
await b.close();srv.close();
