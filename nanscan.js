// looks for invalid pixels (NaN, infinity) in the raw picture: node shot.mjs index.html 960x540 @nanscan.js
(()=>{const R=G.R,out=[],scan=(rt,w,h)=>{const a=new Uint16Array(w*h*4);R.readRenderTargetPixels(rt,0,0,w,h,a);let n=0,m=0,at=null;for(let i=0;i<a.length;i++){const e=a[i]&0x7c00;if(e===0x7c00){n++;if(!at)at=[(i>>2)%w,(i>>2)/w|0,i&3,(a[i]&0x3ff)?'nan':a[i]&0x8000?'-inf':'inf']}if(a[i]&0x8000&&a[i]!==0x8000)m++}return[n,m,at&&at.join('/')]};
const s=G.pass(),go=n=>{G.draw();const a=scan(s.rt,s.rt.width,s.rt.height),b=scan(s.a,s.a.width,s.a.height);out.push([n,'scene bad',a[0],a[2],'neg',a[1],'| ao bad',b[0],b[2]].join(' '))};
for(const p of[1,0,2,3]){G.setTime?.(p);for(let k=0;k<8;k++){for(let i=0;i<60;i++)G.sim(.1);go('title preset '+p+' '+G.cam.position.toArray().map(v=>v|0))}}
G.begin();const V=[[-490,7,302,-560,9,302],[-600,5,340,-700,20,302],[-440,40,440,-660,12,300],[-89,8,70,-92,7.6,65],[170,6,87,170,8,0],[0,24,-60,0,8,40]];for(const p of[1,3])for(const v of V){G.now(p);G.drop(v[0],v[2],null,0);for(let i=0;i<20;i++)G.sim(.05);G.cam.position.set(v[0],v[1],v[2]);G.cam.lookAt(v[3],v[4],v[5]);go('view '+p+' '+v)}
return out.join('\n')})()
