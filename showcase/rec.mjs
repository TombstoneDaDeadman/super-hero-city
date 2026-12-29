// films the city with nobody in it but the townspeople: node showcase/rec.mjs OUTDIR WxH shot[:from-to[:step]] ...
import {createRequire} from 'module';const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');import http from 'http';import fs from 'fs';import path from 'path';
const root=path.resolve('site'),mt={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg'};
/** for the film only: detail that the game saves far away, because there is no hurry here */
const FILM={'js/props.js':[['CAR=75,TINY=190','CAR=170,TINY=900'],['far?900:260','far?5000:1400']],'js/people.js':[['const NC=26','const NC=90']],'js/relief.js':[['const R0=52,R1=78,CAP={box:14000,metal:9000,ac:500,pot:300,pipe:400}','const R0=150,R1=190,CAP={box:90000,metal:60000,ac:4000,pot:3000,pipe:3000}']],'js/lod.js':[['Math.max(.0008,','Math.max(.0004,']]};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=u.startsWith('/showcase/')?path.resolve('.'+u):path.join(root,u);if(!fs.existsSync(f)||!fs.statSync(f).isFile()){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':mt[path.extname(f)]||'text/plain'});const k=FILM[path.relative(root,f)];if(!k)return fs.createReadStream(f).pipe(s);let c=fs.readFileSync(f,'utf8');for(const [a,b] of k){if(!c.includes(a))console.log('LOG no longer in',f,a);c=c.replace(a,b)}s.end(c)}).listen(0);
await new Promise(r=>srv.once('listening',r));const [,,out,size,...want]=process.argv,[w,h]=size.split('x').map(Number);fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']}),p=await b.newPage({viewport:{width:w,height:h}});p.setDefaultTimeout(170000);
await p.addInitScript('self.__shots=1;self.__stop=0;try{localStorage.setItem("shc-events",0)}catch{}');
p.on('console',m=>{const t=m.text();if(!/GPU stall|GL Driver|404|parallel_shader/.test(t))console.log('LOG',t.slice(0,900))});p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').slice(0,500)));
const T0=Date.now();await p.goto(`http://localhost:${srv.address().port}/index.html`);await p.waitForFunction('window.ready',null,{timeout:160000});await p.evaluate('self.__stop=1');
await p.addScriptTag({type:'module',content:'import * as K from "/showcase/shots.js";self.TR=K;self.TRok=1'});await p.waitForFunction('self.TRok');console.log('ready',((Date.now()-T0)/1000).toFixed(1),'s');
for(const q of want){const [n,range,st]=q.split(':'),t0=Date.now();console.log(n,"clear by",await p.evaluate(n=>TR.check(n),n));const N=await p.evaluate(n=>TR.start(n),n);let [a,z]=range?range.split('-').map(Number):[0,N-1];z=Math.min(z??a,N-1);const every=+st||1;let c=0;
 for(let i=a;i<=z;i+=every){const f=`${out}/${n}_${String(i).padStart(4,'0')}.jpg`;const have=process.env.KEEP&&fs.existsSync(f),u=await p.evaluate(([i,e,d])=>TR.frame(i,e,d),[i,every,!have]);if(have)continue;fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));c++}
 console.log(n,N,'frames,',c,'drawn',((Date.now()-t0)/1000).toFixed(1),'s',await p.evaluate(()=>JSON.stringify(G.info())))}
await b.close();srv.close();
