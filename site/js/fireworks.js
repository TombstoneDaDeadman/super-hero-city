import * as Sfx from './sound.js';
// Fireworks over the harbour, and the plaza fountain. Every star is worked out on the graphics card from the moment its shell bursts.
import * as T from 'three';
import {RNG,clamp,lerp} from './util.js';
import {U} from './shaders.js';
import {world} from './build.js';
import * as F from './fx.js';
const S=28,STARS=210,LAG=8,BASE=[-930,2.6,302];
const uA={value:Array.from({length:S},()=>new T.Vector4(0,-999,0,-99))},uB={value:Array.from({length:S},()=>new T.Vector4())},uC={value:Array.from({length:S},()=>new T.Vector4())};
export const show={on:false,t:0,next:55,auto:true,shells:0};let pts,cues=[],now=0;
const COL={red:[1,.12,.1],gold:[1,.62,.2],green:[.2,1,.35],blue:[.22,.42,1],violet:[.62,.2,1],white:[1,.95,.85],pink:[1,.32,.62],cyan:[.2,.85,1],amber:[1,.45,.08]};
export function init(){const n=S*STARS*LAG,d=new Float32Array(n*4),e=new Float32Array(n*2),r=RNG(99);let k=0;for(let s=0;s<S;s++)for(let i=0;i<STARS;i++){/* even spread over a ball */const y=1-2*(i+.5)/STARS,q=Math.sqrt(1-y*y),a=i*2.39996+s,w=r();for(let l=0;l<LAG;l++){d.set([Math.cos(a)*q,y,Math.sin(a)*q,w],k*4);e.set([s,l],k*2);k++}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aD',new T.BufferAttribute(d,4));g.setAttribute('aE',new T.BufferAttribute(e,2));
 const m=new T.ShaderMaterial({uniforms:{uTime:U.uTime,uA,uB,uC,uPx:{value:900}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute vec4 aD;attribute vec2 aE;uniform float uTime,uPx;uniform vec4 uA[${S}],uB[${S}],uC[${S}];varying vec3 vC;
 void main(){int i=int(aE.x+.5);vec4 A=uA[i],B=uB[i],C=uC[i];float ty=B.w,sz=C.w,r=aD.w,t=uTime-A.w,lag=aE.y;vec3 p,d=aD.xyz;float br=0.,s=1.;
  if(t<0.&&t>-2.2){ /* the climb: a thin comet */float k=t-lag*.035-r*.12;float u=clamp(1.+k/2.2,0.,1.);if(r<.12){p=mix(vec3(${BASE[0].toFixed(1)},${BASE[1].toFixed(1)},${BASE[2].toFixed(1)}),A.xyz,vec3(u,1.-(1.-u)*(1.-u),u));br=(1.-lag/${LAG}.)*.5;s=.55;}}
  else if(t>=0.){float life=ty==2.?4.6:ty==4.?3.6:ty==1.?3.:2.3;life*=.85+.3*r;float tt=t-lag*(ty==2.?.085:ty==1.?.05:.03);if(t<life+.3&&tt>0.){float v=sz,dr=1.55,g=3.2;
    if(ty==1.)v*=1.12;if(ty==2.){v*=.78;dr=1.15;g=5.2;}if(ty==3.){float a=atan(d.z,d.x);d=vec3(cos(a),0.,sin(a));float c=cos(A.x*.7+1.),q=sin(A.x*.7+1.);d=vec3(d.x,d.z*q,d.z*c);if(r<.3)d=aD.xyz*.4;}
    if(ty==4.){float a=floor(r*7.)*.8976;d=normalize(vec3(cos(a),.55,sin(a)))*(.85+.15*fract(r*97.))+aD.xyz*.05;g=5.5;dr=1.;}if(ty==5.){float a=fract(r*17.31)*6.2832;d=vec3(16.*sin(a)*sin(a)*sin(a),13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a),0.)/17.;d=vec3(0.,d.y,d.x);}
    if(ty==0.)v*=r<.28?.5:.94+.1*r;float e=(1.-exp(-dr*tt))/dr;p=A.xyz+d*v*e*2.5-vec3(0.,g*tt*tt*.5*(ty==2.?.75:1.),0.);
    float f=clamp(1.-t/life,0.,1.);br=pow(f,.8)*pow(1.-lag/${LAG}.,1.6)*1.45;if(ty==6.)br*=step(.55,fract(sin(floor(uTime*14.)+r*911.)*43.7))*2.4;if(t>life*.6)br*=.6+.8*step(.4,fract(sin(floor(uTime*18.)+r*531.)*91.7));s=.8+.5*f;}}
  vec3 c=B.xyz;if(ty==0.&&r<.28)c=C.xyz;else c=mix(c,C.xyz,smoothstep(.35,.9,t/2.4));c=mix(vec3(1.,.95,.85),c,smoothstep(0.,.12,t));c=max(mix(vec3(dot(c,vec3(.33))),c,1.6),0.);if(t<0.)c=vec3(1.,.7,.35);vC=c*br;
  vec4 q=viewMatrix*vec4(p,1.);gl_Position=br<.004?vec4(9.,9.,9.,1.):projectionMatrix*q;gl_PointSize=clamp(uPx*s*1.7/max(-q.z,1.),1.6,26.);}`,
  fragmentShader:`varying vec3 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(vC*(exp(-r*3.5)*2.1+exp(-r*20.)*1.4),1.);}`});pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=8;pts.visible=false;pts.userData.dyn=1;world.add(pts)}
let slot=0;function shell(dt,x,y,z,type,c1,c2,size){const i=slot++%S;y=y*1.12+22;z*=1.35;uA.value[i].set(BASE[0]+x,y,BASE[2]+z,now+dt+2.2);uB.value[i].set(...COL[c1],type);uC.value[i].set(...COL[c2],size);cues.push({t:now+dt+2.2,i,c:COL[c1],p:[BASE[0]+x,y,BASE[2]+z],k:size/40});show.shells++}
/** a show of a little over a minute: opening, set pieces, a quiet passage of golden willows, then the finale */
let script=[];
export function start(){const r=RNG(Math.floor(now*7)+5),q=[],add=(t,...a)=>q.push([t,...a]),K=Object.keys(COL),c=()=>r.p(K);
 for(let i=0;i<5;i++)add(i*.45,-6,96+i*9,(i-2)*34,0,['red','white','blue','white','red'][i],'gold',34);
 for(let t=4;t<20;t+=1.25)add(t,r.r(-24,24),r.r(95,150),r.r(-80,80),r.p([0,0,1,3,6]),c(),c(),r.r(32,46));
 for(const z of[-46,0,46])add(21,0,128,z,5,z?'pink':'red',z?'pink':'red',26);for(let i=0;i<4;i++)add(24.5+i*.35,0,110,(i-1.5)*46,4,'amber','green',30);
 for(let i=0;i<9;i++)add(28+i*1.35,r.r(-15,15),r.r(140,172),r.r(-90,90),2,'gold','amber',r.r(38,48));
 for(let t=42;t<54;t+=.75)add(t,r.r(-30,30),r.r(90,165),r.r(-100,100),r.p([0,1,3,4,6]),c(),c(),r.r(34,50));
 for(let t=55;t<65;t+=.3)add(t,r.r(-36,36),r.r(85,175),r.r(-125,125),r.p([0,0,1,1,6,3]),c(),c(),r.r(36,56));for(let i=0;i<5;i++)add(66.4+i*.05,0,165-Math.abs(i-2)*12,(i-2)*52,2,'gold','white',60);
 script=q.sort((a,b)=>a[0]-b[0]);show.on=true;show.t=0;show.shells=0}
export function stop(){show.on=false;script=[];cues=[];for(const a of uA.value)a.w=-99}
const fl=U.uFlC.value,fp=U.uFlP.value;let left=0;
export function step(dt,time,cam,busy,H){now=time;if(!pts)return;const dark=U.uNight.value;pts.material.uniforms.uPx.value=H*.9;
 if(show.on){show.t+=dt;while(script.length&&script[0][0]<=show.t)shell(0,...script.shift().slice(1));if(!script.length&&show.t>76){show.on=false;show.next=240}}else if(!busy&&show.auto&&dark>.5){show.next-=dt;if(show.next<=0)start()}
 fl.multiplyScalar(Math.exp(-dt*2.6));if(fl.r+fl.g+fl.b<.004)fl.setRGB(0,0,0);for(let i=cues.length-1;i>=0;i--){const c=cues[i];if(now<c.t)continue;Sfx.at('boom',...c.p,.32,800,1.85,.28,true);cues.splice(i,1);left=7;const g=.55*(.25+dark)*c.k;fl.setRGB(Math.min(2.2,fl.r+c.c[0]*g),Math.min(2.2,fl.g+c.c[1]*g),Math.min(2.2,fl.b+c.c[2]*g));fp.set(...c.p);F.puff(c.p[0],c.p[1],c.p[2],{n:5,v:9,r:6,life:7,size:14,grow:3.5,c:[.1+c.c[0]*.05,.1+c.c[1]*.05,.12+c.c[2]*.05],a:.13,drag:1.4,dir:[1.5,-.5,.5]})}
 left-=dt;pts.visible=show.on||left>0}
// ---- fountain ----
export function fountain(x,y,z){const n=900,a=new Float32Array(n*4),r=RNG(4);for(let i=0;i<n;i++)a.set([r(),r(),i%13,r()],i*4);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aD',new T.BufferAttribute(a,4));g.boundingSphere=new T.Sphere(new T.Vector3(0,3,0),12);
 const m=new T.ShaderMaterial({uniforms:{uTime:U.uTime,uDay:U.uDay,uNight:U.uNight},transparent:true,depthWrite:false,vertexShader:`attribute vec4 aD;uniform float uTime;varying float vA;varying vec3 vK;void main(){float T=1.55,t=fract(uTime/T+aD.x)*T;vec3 p;if(aD.z<1.){float a=aD.y*6.283;p=vec3(cos(a)*t*.55,3.+6.8*t-4.9*t*t,sin(a)*t*.55);}else{float a=aD.z/12.*6.283;vec2 d=vec2(cos(a),sin(a));p=vec3(d.x*(5.6-t*2.7+(aD.y-.5)*.2),6.6*t-4.9*t*t+(aD.w-.5)*.15,d.y*(5.6-t*2.7+(aD.y-.5)*.2));}vA=step(0.,p.y)*(.5+.5*aD.w);vK=.5+.5*cos(6.283*(uTime*.05+aD.z*.04+vec3(0.,.33,.67)));vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(110./-q.z,1.,14.);}`,
  fragmentShader:`uniform float uDay,uNight;varying float vA;varying vec3 vK;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(mix(vec3(.72,.82,.9)*(.35+uDay*.7),vK*1.4+.2,uNight*.6),vA*(1.-r)*.5);}`});const p=new T.Points(g,m);p.position.set(x,y,z);p.userData.dyn=1;p.renderOrder=6;world.add(p)}
