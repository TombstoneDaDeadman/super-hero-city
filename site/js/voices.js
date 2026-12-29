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
 return out}
