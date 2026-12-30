// The voices of the creatures, made from arithmetic: growl, howl, screech, roar, bite. No recordings.
const SR=24000,N=()=>Math.random()*2-1;
/** two resonances that move like a throat: filters a signal in place */
function throat(d,f1,f2,q=6){for(const [f,g] of[[f1,1],[f2,.6]]){let a=0,b=0;const o=new Float32Array(d.length);for(let i=0;i<d.length;i++){const u=i/d.length,w=2*Math.sin(Math.PI*Math.min(.2,f(u)/SR)),h=d[i]-a-b/q;b+=w*h;a+=w*b;o[i]=b*g}if(f===f1)d.first=o;else for(let i=0;i<d.length;i++)d[i]=d.first[i]+o[i]}return d}
const shape=(d,a,r)=>{const n=d.length;let m=0;for(let i=0;i<n;i++){const u=i/n;d[i]*=Math.min(1,u/a)*Math.min(1,(1-u)/r);m=Math.max(m,Math.abs(d[i]))}for(let i=0;i<n;i++)d[i]=Math.tanh(d[i]/m*1.6)*.8;return d};
/** the cords: a rough tone whose pitch f(u) shakes, mixed with breath */
function cords(sec,f,o){const n=sec*SR|0,d=new Float32Array(n);let p=0,j=0,s=0,k=0;for(let i=0;i<n;i++){const u=i/n;if(i%90===0)j=N()*o.jit;s+=(j-s)*.01;p+=f(u)*(1+s)/SR;const x=p%1;k+=(N()-k)*(o.air2??.5);d[i]=((x<.35?1-x*4:-.4+x*.5)*(1-o.air)+k*o.air*1.6)*(o.am?1-o.am*.5*(1+Math.sin(6.283*i/SR*o.rate)):1)}return d}
export function voices(ctx){const out=new Map(),put=(k,d)=>{const b=ctx.createBuffer(1,d.length,SR);b.copyToChannel(Float32Array.from(d),0);out.set(k,b)};
 put('growl',shape(throat(cords(1.25,u=>58+16*Math.sin(u*3.1),{jit:.5,air:.35,am:.75,rate:27}),u=>330+170*Math.sin(u*3),u=>980),.12,.35));
 put('howl',shape(throat(cords(2.7,u=>{const a=Math.min(1,u/.22);return(235+190*a*a*(3-2*a)-(u>.7?(u-.7)*330:0))*(1+.012*Math.sin(u*95))},{jit:.02,air:.10}),u=>520+260*Math.min(1,u*4),u=>1150,9),.10,.40));
 put('screech',shape(throat(cords(.95,u=>980+760*Math.sin(Math.min(1,u*1.5)*2.2)-u*320,{jit:.22,air:.42,am:.7,rate:74,air2:.9}),u=>1900+700*u,u=>3300,4),.04,.5));
 put('roar',shape(throat(cords(1.8,u=>72+44*Math.sin(Math.min(1,u*1.7)*2.4)-u*22,{jit:.45,air:.45,am:.55,rate:33,air2:.7}),u=>420+420*Math.sin(u*2.8),u=>1300-u*350,5),.07,.45));
 {const n=.28*SR|0,d=new Float32Array(n);for(let i=0;i<n;i++){const t=i/SR;d[i]=N()*Math.exp(-t*30)*.5+(t>.05?N()*Math.exp(-(t-.05)*60):0)+Math.sin(6.283*150*t)*Math.exp(-t*26)}put('bite',shape(d,.005,.3))}
 /* the motorcycle: two seconds that join up with themselves. Electric: whole numbers of waves, a whine on a low growl */
 {const n=2*SR,TW=6.28318530718,w=(f,t)=>Math.sin(TW*f*t),put2=(k,d,g)=>{let m=0;for(const q of d)m=Math.max(m,Math.abs(q));put(k,d.map(q=>q/m*g))},d=new Float32Array(n);
  for(let i=0;i<n;i++){const t=i/SR,b=.018*w(3,t);let a=0;for(let h=1;h<9;h++)a+=w(55*h,t+b/55)/Math.pow(h,1.15)*(h%2?1:.6);const wh=w(660,t+b/300)*.20+w(1320.5,t)*.09+w(1985,t)*.05;d[i]=Math.tanh(a*1.15*(1+.22*w(27.5,t)))*.7+wh*(1+.35*w(13.5,t))}put2('moto',d,.7);
  /* noise that is filtered and laid over its own beginning */const loop=(k,f,q,g,am)=>{const m=SR>>2,x=new Float32Array(n+m);let a=0,b=0;const u=2*Math.sin(Math.PI*f/SR);for(let i=0;i<n+m;i++){const h=N()-a-b/q;b+=u*h;a+=u*b;x[i]=(b*.8+a*.5)*(1+am*Math.sin(TW*44*i/SR))}const o=new Float32Array(n);for(let i=0;i<n;i++){const c=i<m?i/m:1;o[i]=x[i]*Math.sqrt(c)+(i<m?x[n+i]*Math.sqrt(1-c):0)}put2(k,o,g)};loop('motojet',420,1.1,.8,.12);loop('skid',1250,5,.7,.3);
  /* it wakes up: a tone that climbs */const e=new Float32Array(.75*SR|0);let p=0;for(let i=0;i<e.length;i++){const s=i/e.length;p+=(90+520*s*s*(3-2*s))/SR;e[i]=(w(1,p)+.4*w(2,p)+.25*w(3.01,p))*(1+.3*N()*(1-s))}put('moto_on',shape(e,.05,.45))}
 return out}
