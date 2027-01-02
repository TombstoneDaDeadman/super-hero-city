// The finer room builder, for places worth a closer look: the heroes' homes. Unlike the quick rooms of interiors.js, everything here is lit once by the
// lamps and windows that are really there. bake() lays the room out as small cubes, sends rays from every corner of every shape to lamps, windows and
// the sun, and keeps what arrives: soft shadows, daylight falling in, colour thrown back by walls. It runs in small portions, so the picture never stops.
//
// Room coordinates as in interiors.js: x to the right along the front, y up, z inward. at(x,z,o,fn) places an object: its back stands at x,z and its front
// looks inward (o 0), left (1), to the street (2) or right (3); fractions turn it a little. Inside fn: u to the right as seen from the front, y up, w to the front.
import * as T from 'three';
import {C,tint,RNG,lerp,clamp} from './util.js';
import {U,COMMON} from './shaders.js';
/** materials. Wood runs along the longest side by itself */
export const MT={paint:0,wood:1,woodY:2,woodW:3,cloth:4,wool:5,leather:6,brushed:7,metal:8,gloss:9,glow:10,marble:11,brick:12,tile:13,boards:14,herring:15,concrete:16,leaf:17,art:18,screen:19,gold:20,book:21,flame:22,rough:23,water:24,velvet:25,lamp:26};
const X=MT,NL=8;
const VS=/*glsl*/`attribute vec3 color,aQ,aB;attribute vec2 aM;attribute vec4 aD;varying vec3 vC,vP,vN,vQ,vB;varying vec2 vM,vU;varying vec4 vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vC=color;vQ=aQ;vB=aB;vM=aM;vU=uv;vD=aD;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=/*glsl*/`varying vec3 vC,vP,vN,vQ,vB;varying vec2 vM,vU;varying vec4 vD;uniform sampler2D uArt;uniform float uOn;uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];uniform vec3 uRoom;uniform float uFla;uniform vec4 uVio;${COMMON}
 float gridl(float x,float w,float f){return 1.-smoothstep(w,w+f*1.5,abs(fract(x)-.5)<.5?min(fract(x),1.-fract(x)):1.);}
 void main(){int m=int(vM.x+.5);vec3 c=vC,N=normalize(vN),V=normalize(cameraPosition-vP);if(dot(N,V)<0.&&m==17)N=-N;float D=distance(cameraPosition,vP),nr=1.-smoothstep(3.,11.,D);
  vec3 a=abs(N);vec2 q=a.y>.6?vP.xz:a.x>.6?vP.zy:vP.xy;vec3 e=vec3(0.);float sp=.06,gl=16.,met=0.,fz=1.,al=1.;vec3 bn=vec3(0.);
  if(m>=1&&m<=3){vec3 o=vQ;float g=m==1?o.x:m==2?o.y:o.z;vec2 k=m==1?o.yz:m==2?o.xz:o.xy;float rn=k.x*7.+k.y*9.;float w=vn(vec2(g*1.3,rn))*1.7+vn(vec2(g*4.,rn*5.))*.35;float ring=.5+.5*sin((k.x+k.y)*70.+w*7.);c*=.84+.2*ring*(.5+.5*nr)+.3*nr*(vn(vec2(g*9.,(k.x+k.y)*260.))-.5);sp=.22;gl=34.;}
  else if(m==4){vec2 t=q*1300.;float wf=1.-smoothstep(.4,1.4,max(fwidth(t.x),fwidth(t.y)));c*=.9+.14*vn(q*26.)+.1*(vn(q*140.)-.5)*nr+.3*wf*(.5-.5*sin(t.x)*sin(t.y))-.12*wf;sp=.0;fz=1.25;}
  else if(m==5){c*=.72+.34*vn(q*95.)*nr+.2*vn(q*19.)+.12*(1.-nr);sp=0.;fz=1.3;}
  else if(m==6){float k=vn(q*150.)*.6+vn(q*60.)*.4;c*=.86+.24*k*nr+.1*(1.-nr);bn=(k-.5)*.25*nr*vec3(1.);sp=.32;gl=22.;}
  else if(m==7){sp=.5;gl=30.;met=.55;c*=.9+.16*vn(vec2(vQ.x*4.,(vQ.y+vQ.z)*220.))*nr;}
  else if(m==8){sp=.9;gl=90.;met=.9;}
  else if(m==20){sp=.9;gl=46.;met=.85;c*=.92+.16*vn(q*30.);}
  else if(m==9){sp=.6;gl=120.;}
  else if(m==10){e=c*vM.y;c*=.15;}
  else if(m==26){e=c*vM.y*uOn;c*=.7;sp=0.;}
  else if(m==22){float f=.72+.28*vn(vec2(uTime*7.,vQ.x*31.+vQ.z*17.));e=c*vM.y*f*(.35+.65*uOn);c*=.1;}
  else if(m==11){float k=fbm(q*1.6+fbm(q*3.4)*1.5);c*=.86+.26*k;c*=1.-.3*(1.-smoothstep(0.,.045,abs(k-.5)));sp=.5;gl=110.;al=.45;}
  else if(m==12){vec2 b=q/vec2(.215,.075);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float fw=max(fwidth(b.x),fwidth(b.y)),mo=max(1.-smoothstep(.03,.05+fw,min(f.x,1.-f.x)),1.-smoothstep(.07,.12+fw,min(f.y,1.-f.y)))*(1.-smoothstep(.3,.9,fw));float bh=h21(floor(b)+3.);c*=.62+.62*bh*bh+.3*nr*(vn(q*70.)-.5)+.25*(vn(q*2.3)-.5);c=mix(c,vec3(dot(c,vec3(.4))),.35*h21(floor(b)+40.));c=mix(c,vec3(.2,.17,.14)*(.8+.4*vn(q*30.)),mo*.8);sp=.02;}
  else if(m==13){vec2 b=q/max(vM.y,.05),f=fract(b);float fw=max(fwidth(b.x),fwidth(b.y)),g=(1.-smoothstep(.018,.03+fw,min(min(f.x,1.-f.x),min(f.y,1.-f.y))))*(1.-smoothstep(.2,.6,fw));c*=.94+.1*h21(floor(b));c=mix(c,c*.6+.03,g);sp=.55*(1.-g);gl=90.;al=.6;}
  else if(m==14){vec2 b=q.yx/vec2(1.7,.135);b.x+=h11(floor(b.y))*3.;vec2 f=fract(b);float r=h21(floor(b)),fw=fwidth(b.y);float w=vn(vec2(q.y*1.1+r*40.,q.x*16.+r*9.));c*=.7+.42*r+.2*w+.2*nr*(vn(vec2(q.y*7.,q.x*240.))-.5);c*=1.-.42*(1.-smoothstep(.012,.02+fw,min(f.y,1.-f.y)))*(1.-smoothstep(.2,.7,fw))-.5*nr*(1.-smoothstep(.002,.004,min(f.x,1.-f.x)));sp=.35;gl=44.;al=.86;}
  else if(m==15){vec2 p=q*mat2(.7071,.7071,-.7071,.7071)/.11;float L=5.;vec2 i=floor(p);float s=mod(i.x-i.y,L*2.);bool h=s<L;float g=h?p.x:p.y,x=h?p.y:p.x;vec2 id=h?vec2(i.x-s,i.y):vec2(i.x,i.y-(s<0.?0.:(L*2.-1.-s)));float r=h21(id+(h?0.:77.)),f=fract(x),fw=fwidth(x);float en=h?p.x-id.x:p.y-id.y;c*=.72+.4*r+.18*vn(vec2(g*.5+r*30.,x*3.+r*20.))+.16*nr*(vn(vec2(g,x*22.))-.5);c*=1.-.5*(1.-smoothstep(.03,.05+fw,min(f,1.-f)))*(1.-smoothstep(.2,.7,fw))-.4*(1.-smoothstep(.03,.05+fw,min(abs(en),abs(L-en))))*(1.-smoothstep(.2,.7,fw));sp=.45;gl=60.;al=.78;}
  else if(m==16){c*=.76+.36*fbm(q*1.7)+.12*nr*(vn(q*48.)-.5);c*=1.-.25*(1.-smoothstep(0.,.012,abs(fbm(q*.9+3.)-.5)))*nr;sp=.12;gl=20.;al=.85;}
  else if(m==17){float v=abs(vU.x-.5);c*=.72+.5*vU.y;c*=1.-.25*(1.-smoothstep(.0,.05,v))+.1*sin(vU.y*50.+v*30.)*nr;sp=.25;gl=30.;}
  else if(m==18){c=texture2D(uArt,vU).rgb*vC;sp=vM.y;gl=40.;}
  else if(m==19){vec3 t=texture2D(uArt,vU).rgb;e=t*vM.y*(.96+.04*sin(vU.y*900.+uTime*9.));c=t*.1;sp=.4;gl=80.;}
  else if(m==21){float y=vU.y;float b=step(abs(abs(y-.5)-.36),.012)+step(abs(abs(y-.5)-.31),.006);float t=step(abs(y-.6),.1)*step(.25,vU.x)*step(vU.x,.75)*step(.35,h11(floor(y*46.)+vQ.x*7.));c=mix(c,c.r>.5?vec3(.12,.09,.06):vec3(.72,.52,.22),clamp(b+t,0.,1.)*.8*nr);c*=.9+.2*vn(q*40.);sp=.14;gl=20.;}
  else if(m==23){c*=.8+.35*vn(q*9.)*vn(q*31.)+.1;sp=0.;}
  else if(m==24){float w1=vn(q*7.+uTime*.35)-vn(q*7.-uTime*.3+5.);bn=vec3(w1,0.,vn(q*9.-uTime*.4)-.5)*.35;sp=1.;gl=140.;c*=.6;al=.3;}
  else if(m==25){fz=1.;c*=.75+.25*vn(q*60.);c+=vC*1.3*pow(1.-max(dot(N,V),0.),2.5);sp=0.;}
  else {c*=.965+.07*vn(q*2.6)+.05*nr*(vn(q*90.)-.5);}
  N=normalize(N+bn);
  float day=uDay*uDay;vec3 sky=mix(uHor,uZen,.35)*(.35+1.25*day)+vec3(.02,.018,.022)+vec3(.7,.75,1.)*uFla;
  vec3 sunC=mix(vec3(1.9,.85,.42),vec3(2.7,2.35,1.9),smoothstep(.15,.6,uSun.y))*smoothstep(-.02,.1,uSun.y)*(1.-smoothstep(.8,1.,uNight));float s=mix(vD.z,vD.y,smoothstep(.3,.6,uSun.y));
  vec3 li=min(vB,vec3(3.2))*uOn+sky*vD.x+sunC*s+.012;
  if(uVio.w>0.){vec3 vl=uVio.xyz-vP;float vd=dot(vl,vl);li+=vec3(.62,.24,1.35)*uVio.w*(.25+.75*max(dot(N,vl)/sqrt(vd+.001),0.))/(1.+vd*.55);}
  vec3 col=c*li*(1.-met*.6);if(fz>1.)col+=c*li*(fz-1.)*pow(1.-max(dot(N,V),0.),3.)*1.6;
  /* shine: the room's own lamps, the daylight at a low angle, and for metal a room that is dark below and light above */
  vec3 R=reflect(-V,N),h=vec3(0.);float vis=clamp(dot(li,vec3(.4))*2.2,0.,1.)*vD.w;
  if(sp>0.)for(int i=0;i<${NL};i++){vec3 L=uLP[i].xyz-vP;float d=length(L);L/=d;float k=pow(max(dot(R,L),0.),gl);h+=uLC[i]*k*uLP[i].w/(1.+d*d*.35);}
  col+=mix(vec3(1.),c*1.6,met)*h*sp*uOn*vis*(gl>60.?1.6:.7);
  float fr=pow(1.-max(dot(N,V),0.),4.);vec3 env=mix(uRoom*.35,uRoom*1.15,smoothstep(-.5,.7,R.y))*(uOn*.8+.12)+sky*.25;env*=.55+.9*vn(R.xz*2.3+R.y*1.7);
  col+=env*mix(vec3(fr*sp*.8),c*1.5,met)*(.3+.7*vD.w)*clamp(dot(li,vec3(.9)),.12,1.2);
  col=mix(vec3(dot(col,vec3(.3,.55,.15))),col,.84);gl_FragColor=vec4(col+e,N.y>.5?al:1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
export const lit={on:1};const mats=[];
function material(art,lamps,room){const LP=[],LC=[];const big=[...lamps].sort((a,b)=>b.p-a.p);for(let i=0;i<NL;i++){const l=big[i];LP.push(l?new T.Vector4(...l.w,l.p):new T.Vector4(0,-99,0,0));LC.push(new T.Vector3(...(l?l.c:[0,0,0])))}const m=new T.ShaderMaterial({uniforms:{...U,uArt:{value:art},uOn:{value:lit.on},uLP:{value:LP},uLC:{value:LC},uRoom:{value:new T.Vector3(...room)}},vertexShader:VS,fragmentShader:FS});mats.push(m);return m}
/** lamps on or off, everywhere; fades */
let onTo=1;export const lights=v=>{if(v!=null)onTo=v?1:0;return onTo>0};export function stepLights(dt){if(lit.on===onTo)return;lit.on=Math.abs(lit.on-onTo)<.01?onTo:lerp(lit.on,onTo,1-Math.exp(-dt*9));for(const m of mats)m.uniforms.uOn.value=lit.on}
const SUN=[[215,44],[243,11]].map(([a,e])=>{const A=a*Math.PI/180,E=e*Math.PI/180;return[A,E]});
const I3=[1,0,0,0,1,0,0,0,1,0,0,0];
export class Home{
 /** f: room to world, as P.frame gives it */
 constructor(b,y,f,W,D,H,o={}){Object.assign(this,{b,y,f,W,D,H});this.r=RNG(o.seed||b.id*31+7);this.p=[];this.n=[];this.c=[];this.m=[];this.uv=[];this.q=[];this.i=[];this.ghost=[];this.col=[];this.lamps=[];this.win=[];this.M=I3;this.det=1;this.room=o.room||[.5,.42,.34];this.cell=o.cell||.2;this.moving=[];this.spots=[];
  this.cv=document.createElement('canvas');this.cv.width=this.cv.height=o.sheet||2048;this.g=this.cv.getContext('2d');this.g.fillStyle='#fff';this.g.fillRect(0,0,this.cv.width,this.cv.width);this.sx=0;this.sy=0;this.sh=0}
 // ---- placing ----
 P(u,y,w){const M=this.M;return[M[0]*u+M[1]*y+M[2]*w+M[9],M[3]*u+M[4]*y+M[5]*w+M[10],M[6]*u+M[7]*y+M[8]*w+M[11]]}
 N(u,y,w){const M=this.M;return[M[0]*u+M[1]*y+M[2]*w,M[3]*u+M[4]*y+M[5]*w,M[6]*u+M[7]*y+M[8]*w]}
 with(A,det,fn){const M=this.M,d=this.det,o=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)o[r*3+c]=M[r*3]*A[c]+M[r*3+1]*A[3+c]+M[r*3+2]*A[6+c];for(let r=0;r<3;r++)o[9+r]=M[r*3]*A[9]+M[r*3+1]*A[10]+M[r*3+2]*A[11]+M[9+r];this.M=o;this.det=d*det;fn(this);this.M=M;this.det=d;return this}
 at(x,z,o,fn,y=0){const t=o*Math.PI/2,s=Math.sin(t),c=Math.cos(t);return this.with([-c,0,-s,0,1,0,-s,0,c,x,y,z],-1,fn)}
 /** inside an object: move, turn (degrees; ry seen from above, against the clock) and scale */
 tr({u=0,y=0,w=0,rx=0,ry=0,rz=0,s=1},fn){const k=Math.PI/180,a=rx*k,b=ry*k,g=rz*k,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g);return this.with([(cb*cg+sb*sa*sg)*s,(-cb*sg+sb*sa*cg)*s,sb*ca*s,ca*sg*s,ca*cg*s,-sa*s,(-sb*cg+cb*sa*sg)*s,(sb*sg+cb*sa*cg)*s,cb*ca*s,u,y,w],1,fn)}
 // ---- shapes ----
 vert(P,N,c,m,e,u,v,q){const a=this.P(...P),n=this.N(...N),L=Math.hypot(...n)||1;this.p.push(a[0],a[1],a[2]);this.n.push(n[0]/L,n[1]/L,n[2]/L);this.c.push(c[0],c[1],c[2]);this.m.push(m,e);this.uv.push(u,v);this.q.push(q[0],q[1],q[2]);return this.p.length/3-1}
 tri(a,b,c){this.det<0?this.i.push(a,b,c):this.i.push(a,c,b)}
 /** any surface: fn(s,t) gives the point, s to the right and t up as seen from its front. o: e glow, uv [u0,v0,u1,v1] on the picture sheet, two: both sides, ghost: throws no shadow, nrm(s,t) */
 surf(nu,nv,fn,c,m=0,o={}){const col=typeof c==='string'?C(c):c,b=this.p.length/3,i0=this.i.length,g=[],q0=o.q||[0,0,0],W=o.uv||[0,0,1,1];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)g.push(fn(i/nu,j/nv));const G=(i,j)=>g[clamp(j,0,nv)*(nu+1)+clamp(i,0,nu)];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=G(i,j);let n;if(o.nrm)n=o.nrm(i/nu,j/nv);else{const wr=o.wrap,a=wr&&i===0?G(nu-1,j):G(i-1,j),d=wr&&i===nu?G(1,j):G(i+1,j),e=G(i,j-1),f=G(i,j+1),A=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],B=[f[0]-e[0],f[1]-e[1],f[2]-e[2]];n=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]];if(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]<1e-14)n=o.up||[0,1,0]}
   const cc=o.tint?o.tint(i/nu,j/nv,col):col;this.vert(p,n,cc,m,o.e||0,lerp(W[0],W[2],i/nu),lerp(W[1],W[3],j/nv),[p[0]+q0[0],p[1]+q0[1],p[2]+q0[2]])}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=b+j*(nu+1)+i;this.tri(k,k+1,k+nu+2);this.tri(k,k+nu+2,k+nu+1)}
  if(o.two){const n0=b,cnt=this.p.length/3-b;const b2=this.p.length/3;for(let k=0;k<cnt;k++){const a=n0+k;for(let d=0;d<3;d++){this.p.push(this.p[a*3+d]-this.n[a*3+d]*.002);this.n.push(-this.n[a*3+d]);this.c.push(this.c[a*3+d]);this.q.push(this.q[a*3+d])}this.m.push(this.m[a*2],this.m[a*2+1]);this.uv.push(this.uv[a*2],this.uv[a*2+1])}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=b2+j*(nu+1)+i;this.tri(k,k+nu+2,k+1);this.tri(k,k+nu+1,k+nu+2)}}
  if(o.ghost||m===X.lamp||m===X.flame)this.ghost.push([i0,this.i.length]);return this}
 quad(a,b,c,d,col,m=0,o={}){const L=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]),k=o.cell||this.cell,nu=clamp(Math.ceil(L(a,b)/k-.3),1,140),nv=clamp(Math.ceil(L(a,d)/k-.3),1,140),U1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],V=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],n=[U1[1]*V[2]-U1[2]*V[1],U1[2]*V[0]-U1[0]*V[2],U1[0]*V[1]-U1[1]*V[0]];return this.surf(nu,nv,(s,t)=>[0,1,2].map(i=>lerp(lerp(a[i],b[i],s),lerp(d[i],c[i],s),t)),col,m,{...o,nrm:()=>n})}
 /** a plain box. skip: the sides to leave out, b bottom t top n back s front w left e right */
 box(x0,y0,z0,x1,y1,z1,c,m=0,o={}){if(x0>x1)[x0,x1]=[x1,x0];if(y0>y1)[y0,y1]=[y1,y0];if(z0>z1)[z0,z1]=[z1,z0];const k=o.skip??'b',w=x1-x0,h=y1-y0,d=z1-z0;if(m===X.wood)m=h>w&&h>d?X.woodY:d>w?X.woodW:X.wood;const r=this.r;o={...o,q:o.q||[r()*9,r()*9,r()*9]};
  if(!k.includes('s'))this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],c,m,o);const p=o.uv?{...o,uv:null}:o;if(!k.includes('n'))this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],c,m,p);if(!k.includes('e'))this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],c,m,p);if(!k.includes('w'))this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],c,m,p);if(!k.includes('t'))this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],c,m,p);if(!k.includes('b'))this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],c,m,p);return this}
 /** a box with rounded edges. r: radius, puff: how far cushions bulge, seg: smoothness */
 round(x0,y0,z0,x1,y1,z1,r,c,m=0,o={}){const H=[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2],O=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],S=o.seg||2,R=Math.min(r,...H),pf=o.puff||0,mm=m===X.wood?(H[1]>H[0]&&H[1]>H[2]?X.woodY:H[2]>H[0]?X.woodW:X.wood):m,rn=this.r,q0=[rn()*9,rn()*9,rn()*9];
  const axis=(h)=>{const a=[];for(let j=0;j<=S;j++)a.push([-(h-R),-Math.tan(Math.PI/4*(1-j/S))]);const n=pf?4:Math.ceil((2*h-2*R)/.2);for(let j=1;j<n;j++)a.push([lerp(-(h-R),h-R,j/n),0]);for(let j=0;j<=S;j++)a.push([h-R,Math.tan(Math.PI/4*j/S)]);return a};
  const F=[[0,1,2,1,'s'],[0,1,2,-1,'n'],[2,1,0,1,'e'],[2,1,0,-1,'w'],[0,2,1,1,'t'],[0,2,1,-1,'b']];for(const [a,b,f,sg,nm] of F){if((o.skip??'').includes(nm))continue;const A=axis(H[a]),B=axis(H[b]),sa=(nm==='s'||nm==='w')?1:nm==='t'?1:nm==='b'?1:-1,sb=nm==='t'?-1:1;const at=(s,t)=>{const p=A[Math.round(s*(A.length-1))],q=B[Math.round(t*(B.length-1))],d=[0,0,0],k=[0,0,0];d[a]=p[1]*sa;d[b]=q[1]*sb;d[f]=sg;k[a]=p[0]*sa;k[b]=q[0]*sb;k[f]=sg*(H[f]-R);const L=Math.hypot(...d),x=[0,1,2].map(i=>k[i]+d[i]/L*R);if(pf){/* nothing at the seams, or the faces come apart */const g=(1-(2*s-1)**2)*(1-(2*t-1)**2);x[f]+=sg*pf*Math.pow(Math.max(0,g),.6)*(f===1?1:.6)}return[x.map((v,i)=>v+O[i]),d]};
   this.surf(A.length-1,B.length-1,(s,t)=>at(s,t)[0],c,mm,{...o,q:q0,uv:null,...(pf?{}:{nrm:(s,t)=>at(s,t)[1]})})}return this}
 /** turned shape round the upright axis through u,w. prof: [radius, height] from bottom to top along the outside */
 lathe(u,y,w,prof,c,m=0,o={}){const S=o.seg||18;return this.surf(S,prof.length-1,(s,t)=>{const p=prof[Math.round(t*(prof.length-1))],a=s*Math.PI*2;return[u+Math.sin(a)*p[0]*(o.sx||1),y+p[1],w+Math.cos(a)*p[0]*(o.sz||1)]},c,m,{wrap:true,q:[this.r()*9,0,this.r()*9],...o})}
 cyl(u,y0,y1,w,r0,r1,c,m=0,o={}){const S=o.seg||16,h=y1-y0;this.surf(S,Math.max(1,Math.ceil(h/.5)),(s,t)=>{const a=s*Math.PI*2,r=lerp(r0,r1,t);return[u+Math.sin(a)*r,lerp(y0,y1,t),w+Math.cos(a)*r]},c,m===X.wood?X.woodY:m,{nrm:s=>[Math.sin(s*Math.PI*2),(r0-r1)/(h||1),Math.cos(s*Math.PI*2)],q:[this.r()*9,0,this.r()*9],...o});if(o.cap!==false&&r1>.004)this.disc(u,y1,w,r1,c,m,{...o,seg:S});if(o.low)this.disc(u,y0,w,r0,c,m,{...o,seg:S,down:true});return this}
 disc(u,y,w,r,c,m=0,o={}){const S=o.seg||16,d=o.down?-1:1,R=Math.max(1,Math.ceil(r/.25));return this.surf(S,R,(s,t)=>{const a=s*Math.PI*2*d,k=r*(1-t);return[u+Math.sin(a)*k,y,w+Math.cos(a)*k]},c,m,{...o,nrm:()=>[0,d,0]})}
 ball(u,y,w,r,c,m=0,o={}){const S=o.seg||12,V=Math.max(4,Math.round(S*.6)),ry=o.ry||r,rz=o.rz||r;return this.surf(S,V,(s,t)=>{const a=s*Math.PI*2,b=(t-.5)*Math.PI,k=Math.cos(b);return[u+Math.sin(a)*k*r,y+Math.sin(b)*ry,w+Math.cos(a)*k*rz]},c,m,{...o,nrm:(s,t)=>{const a=s*Math.PI*2,b=(t-.5)*Math.PI,k=Math.cos(b);return[Math.sin(a)*k/r,Math.sin(b)/ry,Math.cos(a)*k/rz]}})}
 /** a pipe, cord, branch or bent rod through the points; r a number or a function of 0..1 */
 tube(pts,r,c,m=0,o={}){const S=o.seg||8,n=pts.length,fr=[];let N0=null;for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...t)||1;for(let j=0;j<3;j++)t[j]/=L;if(!N0)N0=Math.abs(t[1])>.9?[1,0,0]:[0,1,0];const d=N0[0]*t[0]+N0[1]*t[1]+N0[2]*t[2];let e=[N0[0]-d*t[0],N0[1]-d*t[1],N0[2]-d*t[2]];const l=Math.hypot(...e)||1;e=e.map(v=>v/l);N0=e;fr.push([e,[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]])}const R=typeof r==='function'?r:()=>r;
  return this.surf(S,n-1,(s,t)=>{const i=Math.round(t*(n-1)),a=s*Math.PI*2,[e,f]=fr[i],k=R(t),x=Math.cos(a)*k,y=Math.sin(a)*k;return[0,1,2].map(j=>pts[i][j]+e[j]*x+f[j]*y)},c,m,{wrap:true,q:[this.r()*9,0,0],...o,nrm:(s,t)=>{const i=Math.round(t*(n-1)),a=s*Math.PI*2,[e,f]=fr[i];return[0,1,2].map(j=>e[j]*Math.cos(a)+f[j]*Math.sin(a))}})}
 bar(a,b,r,c,m=0,o={}){return this.tube([a,b],r,c,m,o)}
 ring(u,y,w,R,r,c,m=0,o={}){const S=o.seg||24,p=[],d=o.arc||1;for(let i=0;i<=S;i++){const a=i/S*Math.PI*2*d+(o.from||0);p.push(o.flat?[u+Math.cos(a)*R,y,w+Math.sin(a)*R]:[u+Math.cos(a)*R,y+Math.sin(a)*R,w])}return this.tube(p,r,c,m,{...o,seg:o.s||8})}
 // ---- pictures ----
 /** a place w by h pixels on the room's picture sheet, painted by draw(g,w,h). Gives back the uv rectangle */
 art(w,h,draw){const S=this.cv.width,B=5;if(this.sx+w+2*B>S){this.sx=0;this.sy+=this.sh+2*B;this.sh=0}if(this.sy+h+2*B>S){console.warn('picture sheet is full');return[0,0,.01,.01]}/* drawn on a small sheet first: copying the big one onto itself is slow */const g=this.g,x=this.sx+B,y=this.sy+B,c=this.small||=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);g.drawImage(c,x,y);/* carry the edges on, or the neighbours shine through from afar */g.drawImage(c,0,0,w,1,x,y-B,w,B);g.drawImage(c,0,h-1,w,1,x,y+h,w,B);g.drawImage(c,0,0,1,h,x-B,y,B,h);g.drawImage(c,w-1,0,1,h,x+w,y,B,h);this.sx+=w+2*B;this.sh=Math.max(this.sh,h);return[(x+.5)/S,1-(y+h-.5)/S,(x+w-.5)/S,1-(y+.5)/S]}
 /** picture uv on an upright rectangle, w in front of the wall */
 pic(uv,u0,y0,u1,y1,w,o={}){return this.quad([u0,y0,w],[u1,y0,w],[u1,y1,w],[u0,y1,w],o.c||'#ffffff',o.screen?X.screen:X.art,{uv,e:o.screen?o.screen:o.sp??.05,cell:.3,ghost:true,...o.o})}
 /** the same lying flat: u to the right, the top of the picture away from you */
 flat(uv,u0,w1,u1,w0,y,o={}){return this.quad([u0,y,w1],[u1,y,w1],[u1,y,w0],[u0,y,w0],o.c||'#ffffff',X.art,{uv,e:o.sp||0,cell:o.cell||.2,ghost:true})}
 // ---- light, solids ----
 light(u,y,w,c,p,o={}){const a=this.P(u,y,w);this.lamps.push({p,c:(typeof c==='string'?C(c):c).map(v=>Math.pow(v,.55)),at:a,r:o.r??.08});return this}
 sol(u0,y0,w0,u1,y1,w1,o={}){const c=[[u0,w0],[u1,w0],[u0,w1],[u1,w1]].map(a=>this.P(a[0],0,a[1])),a=this.P(0,y0,0)[1],b=this.P(0,y1,0)[1],xs=c.map(v=>v[0]),zs=c.map(v=>v[2]),p=this.f(Math.min(...xs),Math.min(...zs)),q=this.f(Math.max(...xs),Math.max(...zs));this.col.push({x0:Math.min(p[0],q[0]),x1:Math.max(p[0],q[0]),z0:Math.min(p[1],q[1]),z1:Math.max(p[1],q[1]),y0:this.y+a,y1:this.y+b});return this}
 /** something to do here: text on the button, go(api) */
 spot(u,w,r,text,go){const a=this.P(u,0,w),p=this.f(a[0],a[2]);this.spots.push({x:p[0],z:p[1],r,text,go});return this}
 /** the shapes made by fn become a mesh of their own that step(mesh,time) may move; it turns round u,y,w */
 move(u,y,w,fn,step){const s={};for(const k of['p','n','c','m','uv','q','i','ghost']){s[k]=this[k];this[k]=[]}fn(this);const a=this.P(u,y,w),o={at:a,step};for(const k of['p','n','c','m','uv','q','i','ghost']){o[k]=this[k];this[k]=s[k]}this.moving.push(o);return this}
 // ---- finish ----
 buffers(o,at){const n=o.p.length/3,F=n=>new T.BufferAttribute(n,0),p=new Float32Array(n*3),nn=new Float32Array(n*3);const O=this.f(0,0),A=this.f(1,0),B=this.f(0,1),a=[A[0]-O[0],A[1]-O[1]],b=[B[0]-O[0],B[1]-O[1]];const c=at?[at[0],at[1],at[2]]:null,w=c?[O[0]+a[0]*c[0]+b[0]*c[2],this.y+c[1],O[1]+a[1]*c[0]+b[1]*c[2]]:[0,0,0];
  for(let i=0;i<n;i++){const x=o.p[i*3],y=o.p[i*3+1],z=o.p[i*3+2],u=o.n[i*3],v=o.n[i*3+1],t=o.n[i*3+2];p[i*3]=O[0]+a[0]*x+b[0]*z-w[0];p[i*3+1]=this.y+y-w[1];p[i*3+2]=O[1]+a[1]*x+b[1]*z-w[2];nn[i*3]=a[0]*u+b[0]*t;nn[i*3+1]=v;nn[i*3+2]=a[1]*u+b[1]*t}
  void F;const g=new T.BufferGeometry(),s=(k,v,z)=>g.setAttribute(k,new T.BufferAttribute(v instanceof Float32Array?v:new Float32Array(v),z));s('position',p,3);s('normal',nn,3);s('color',o.c,3);s('aM',o.m,2);s('uv',o.uv,2);s('aQ',o.q,3);s('aB',new Float32Array(n*3).fill(.35),3);const d=new Float32Array(n*4);for(let i=0;i<n;i++)d.set([.3,0,0,1],i*4);s('aD',d,4);g.setIndex(new T.BufferAttribute(new Uint32Array(o.i),1));g.computeBoundingSphere();return{g,w}}
 /** the finished room, not lit yet: run bake() for that */
 done(extra={}){/* the sheet is only as high as it was filled */{const S=this.cv.width,h2=Math.max(8,Math.min(S,Math.ceil((this.sy+this.sh+12)/8)*8)),c=document.createElement('canvas');c.width=S;c.height=h2;c.getContext('2d').drawImage(this.cv,0,0);for(const o of[this,...this.moving])for(let i=0;i<o.m.length;i+=2)if(o.m[i]===X.art||o.m[i]===X.screen)o.uv[i+1]=1-(1-o.uv[i+1])*S/h2;this.cv.width=this.cv.height=1;if(this.small)this.small.width=1;this.small=null;this.cv=c}const tx=this.tx=new T.CanvasTexture(this.cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;for(const l of this.lamps){const p=this.f(l.at[0],l.at[2]);l.w=[p[0],this.y+l.at[1],p[1]]}const mat=material(tx,this.lamps,this.room),G=new T.Group(),{g}=this.buffers(this);const main=new T.Mesh(g,mat);G.add(main);this.geos=[[this,g]];const mv=this.moving.map(o=>{const {g,w}=this.buffers(o,o.at),m=new T.Mesh(g,mat);m.position.set(...w);m.userData.home=w;G.add(m);this.geos.push([o,g]);return[m,o.step]});
  const a=this.f(0,0),d=this.f(this.W,this.D);return{g:G,col:this.col,W:this.W,D:this.D,H:this.H,x0:Math.min(a[0],d[0]),x1:Math.max(a[0],d[0]),z0:Math.min(a[1],d[1]),z1:Math.max(a[1],d[1]),y:this.y,b:this.b,spots:this.spots,tris:this.i.length/3,step(t,dt){for(const [m,s] of mv)s(m,t,dt)},...extra}}
 // ---- the light ----
 /** a generator: every yield is a good moment to go on later */
 *bake(){const W=this.W,D=this.D,H=this.H,v=Math.max(.04,Math.cbrt(W*D*H/8e6)),x0=-.5,y0=-.25,z0=-.5,nx=Math.ceil((W+1)/v),ny=Math.ceil((H+.5)/v),nz=Math.ceil((D+1)/v),g=new Uint8Array(nx*ny*nz),R=RNG(99);
  // fill the cubes
  for(const [o] of this.geos){if(o!==this)continue;let gi=0;const gh=o.ghost,P=o.p;for(let i=0;i<o.i.length;i+=3){while(gi<gh.length&&i>=gh[gi][1])gi++;if(gi<gh.length&&i>=gh[gi][0]){i=gh[gi][1]-3;continue}const a=o.i[i]*3,b=o.i[i+1]*3,c=o.i[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],n=Math.max(1,Math.ceil(Math.max(Math.hypot(ux,uy,uz),Math.hypot(vx,vy,vz))/(v*.8)));
    for(let s=0;s<=n;s++)for(let t=0;t<=n-s;t++){const p=s/n,q=t/n,X=((P[a]+ux*p+vx*q-x0)/v)|0,Y=((P[a+1]+uy*p+vy*q-y0)/v)|0,Z=((P[a+2]+uz*p+vz*q-z0)/v)|0;if(X>=0&&Y>=0&&Z>=0&&X<nx&&Y<ny&&Z<nz)g[(Z*ny+Y)*nx+X]=1}if(i%9000===0)yield}}
  /* is the way free from a along d (unit) for a length of L? leaving the room counts as free */
  const free=(ax,ay,az,dx,dy,dz,L)=>{const s=v*.95,n=(L/s)|0;let x=(ax-x0)/v,y=(ay-y0)/v,z=(az-z0)/v,in_=2;dx*=.95;dy*=.95;dz*=.95;for(let i=0;i<n;i++){const X=x|0,Y=y|0,Z=z|0;if(x<0||y<0||z<0||X>=nx||Y>=ny||Z>=nz)return 1;if(g[(Z*ny+Y)*nx+X]){if(in_--<=0)return 0}else in_=0;x+=dx;y+=dy;z+=dz}return 1};
  const dirs=[];for(let i=0;i<18;i++){const u=(i+.5)/18,a=i*2.39996,r=Math.sqrt(u);dirs.push([Math.cos(a)*r,Math.sin(a)*r,Math.sqrt(1-u)])}
  const pts=[];for(const q of this.win){const nu=this.win.length>14?1:Math.max(1,Math.min(3,Math.round(q.w/.7))),nv=this.win.length>14?2:Math.max(1,Math.min(3,Math.round(q.h/.8)));for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)pts.push([q.x+q.ux*q.w*((i+.5)/nu-.5),q.y+q.h*((j+.5)/nv-.5),q.z+q.uz*q.w*((i+.5)/nu-.5),q.nx,q.nz,q.w*q.h/nu/nv])}
  /* the sun in room coordinates */const O=this.f(0,0),A=this.f(1,0),B=this.f(0,1),ax=[A[0]-O[0],A[1]-O[1]],bz=[B[0]-O[0],B[1]-O[1]],suns=[0,1].map(i=>{const s=SUNW[i];return[s.x*ax[0]+s.z*ax[1],s.y,s.x*bz[0]+s.z*bz[1]]});
  // what falls on every corner straight from lamps, windows and sun
  const cs=.8,cx=Math.ceil(W/cs)+1,cy=Math.ceil(H/cs)+1,cz=Math.ceil(D/cs)+1,vol=new Float32Array(cx*cy*cz*5),out=[];
  for(const [o,geo] of this.geos){const n=o.p.length/3,P=o.p,N=o.n,L=new Float32Array(n*3),Q=new Float32Array(n*4),area=new Float32Array(n);out.push([o,geo,L,Q]);if(o===this)for(let i=0;i<o.i.length;i+=3){const a=o.i[i]*3,b=o.i[i+1]*3,c=o.i[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],s=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/6;area[a/3]+=s;area[b/3]+=s;area[c/3]+=s}
   for(let i=0;i<n;i++){if(i%250===249)yield;const X=P[i*3],Y=P[i*3+1],Z=P[i*3+2],a=N[i*3],b=N[i*3+1],c=N[i*3+2];const px=clamp(X+a*v*1.6,.02,W-.02),py=clamp(Y+b*v*1.6,.02,H-.02),pz=clamp(Z+c*v*1.6,.02,D-.02);let r0=0,r1=0,r2=0;const leaf=o.m[i*2]===X_LEAF;
    for(const l of this.lamps){let dx=l.at[0]-X,dy=l.at[1]-Y,dz=l.at[2]-Z,d2=dx*dx+dy*dy+dz*dz;const k0=l.p/(d2+.12);if(k0<.006)continue;let vis=0,co=0,sn=0;for(let s=0;s<6;s++){if(s===2&&(vis===0||vis===2))break;sn++;const jx=l.at[0]+(R()-.5)*2*l.r-px,jy=l.at[1]+(R()-.5)*2*l.r-py,jz=l.at[2]+(R()-.5)*2*l.r-pz,d=Math.hypot(jx,jy,jz)||1,cs=(jx*a+jy*b+jz*c)/d,k=leaf?Math.abs(cs)*.7+.3:cs;if(k<=0)continue;if(free(px,py,pz,jx/d,jy/d,jz/d,d-v*2.2)){vis++;co+=k}}if(!vis)continue;const k=k0*co/sn;r0+=l.c[0]*k;r1+=l.c[1]*k;r2+=l.c[2]*k}
    let day=0;for(const w of pts){const dx=w[0]-px,dy=w[1]-py,dz=w[2]-pz,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)||1,cs=(dx*a+dy*b+dz*c)/d,cw=-(dx*w[3]+dz*w[4])/d;if(cw<=0||cs<=0&&!leaf)continue;const k=(leaf?Math.abs(cs)*.6+.3:cs)*cw*w[5]/(d2+.15);if(k<.0008)continue;if(free(px,py,pz,dx/d,dy/d,dz/d,d-v*1.5))day+=k}
    let s0=0,s1=0;if(pts.length)for(let q=0;q<2;q++){const s=suns[q],k=s[0]*a+s[1]*b+s[2]*c;if(k>0&&free(px,py,pz,s[0],s[1],s[2],40))q?s1=k:s0=k}
    let ao=0;{const t=Math.abs(b)>.9?[1,0,0]:[0,1,0];let ex=t[1]*c-t[2]*b,ey=t[2]*a-t[0]*c,ez=t[0]*b-t[1]*a;const l=Math.hypot(ex,ey,ez)||1;ex/=l;ey/=l;ez/=l;const fx=b*ez-c*ey,fy=c*ex-a*ez,fz=a*ey-b*ex;for(const d of dirs)if(free(px,py,pz,ex*d[0]+fx*d[1]+a*d[2],ey*d[0]+fy*d[1]+b*d[2],ez*d[0]+fz*d[1]+c*d[2],.85))ao++;ao=.18+.82*ao/dirs.length}
    L[i*3]=r0;L[i*3+1]=r1;L[i*3+2]=r2;Q[i*4]=day;Q[i*4+1]=s0;Q[i*4+2]=s1;Q[i*4+3]=ao;
    if(o===this&&area[i]){const gx=clamp(X/cs|0,0,cx-1),gy=clamp(Y/cs|0,0,cy-1),gz=clamp(Z/cs|0,0,cz-1),k=((gz*cy+gy)*cx+gx)*5,A=area[i],r=o.c;vol[k]+=r0*r[i*3]*A;vol[k+1]+=r1*r[i*3+1]*A;vol[k+2]+=r2*r[i*3+2]*A;vol[k+3]+=(day+s0*.6)*(r[i*3]*.3+r[i*3+1]*.6+r[i*3+2]*.1)*A;vol[k+4]+=A}}}
  // what comes back from walls, floor and furniture
  let cur=vol;for(let it=0;it<4;it++){const nw=new Float32Array(vol.length);for(let z=0;z<cz;z++)for(let y=0;y<cy;y++)for(let x=0;x<cx;x++){const k=((z*cy+y)*cx+x)*5;for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const X=x+a,Y=y+b,Z=z+c;if(X<0||Y<0||Z<0||X>=cx||Y>=cy||Z>=cz)continue;const q=((Z*cy+Y)*cx+X)*5,w=1/(1+Math.abs(a)+Math.abs(b)+Math.abs(c));for(let d=0;d<5;d++)nw[k+d]+=cur[q+d]*w}}cur=nw;yield}
  const S=[0,0,0,0,0];for(let i=0;i<cur.length;i++)S[i%5]+=cur[i];const avg=d=>S[d]/(S[4]||1),BO=1.5;
  for(const [o,geo,L,Q] of out){const n=o.p.length/3,P=o.p,N=o.n;for(let i=0;i<n;i++){if(i%6000===5999)yield;const fx=clamp((P[i*3]+N[i*3]*.4)/cs-.5,0,cx-1.001),fy=clamp((P[i*3+1]+N[i*3+1]*.4)/cs-.5,0,cy-1.001),fz=clamp((P[i*3+2]+N[i*3+2]*.4)/cs-.5,0,cz-1.001),ix=fx|0,iy=fy|0,iz=fz|0,s=[0,0,0,0,0];for(let k=0;k<8;k++){const a=k&1,b=k>>1&1,c=k>>2,w=(a?fx-ix:1-fx+ix)*(b?fy-iy:1-fy+iy)*(c?fz-iz:1-fz+iz),q=((Math.min(iz+c,cz-1)*cy+Math.min(iy+b,cy-1))*cx+Math.min(ix+a,cx-1))*5;for(let d=0;d<5;d++)s[d]+=cur[q+d]*w}
    const ao=Q[i*4+3],A=s[4]||1;for(let d=0;d<3;d++)L[i*3+d]+=(s[d]/A*.65+avg(d)*.35)*BO*ao;Q[i*4]+=(s[3]/A*.65+avg(3)*.35)*BO*ao}
   geo.setAttribute('aB',new T.BufferAttribute(L,3));geo.setAttribute('aD',new T.BufferAttribute(Q,4))}
  /* the lists have done their work */for(const [o] of this.geos)for(const k of['p','n','c','m','uv','q','i'])o[k]=[];this.geos=null}
}
const X_LEAF=MT.leaf,SUNW=SUN.map(([a,e])=>new T.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)));
export {C,tint};
