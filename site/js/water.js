import * as Sfx from './sound.js';
// Water that moves: rolling waves on the harbour, and a ripple field around the player that anything can disturb.
// Ripples travel, fade and bounce off the sea wall and the lake shore. waterY() gives the same surface the shader draws.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as P from './plan.js';
import {patch,U} from './shaders.js';
import {spray} from './fx.js';
// direction x,z, wavelength, height, speed
const W=[[.86,.5,46,.17,5.2],[-.42,.91,27,.10,4.1],[.98,-.2,15,.055,3.1],[.25,.97,8.3,.028,2.4]].map(([x,z,l,a,s])=>{const k=6.2832/l;return[x*k,z*k,a,s*k]});
const LAKEY=P.LAKE.y-.35,inLake=(x,z)=>P.G(x,z)<LAKEY+.12&&x>P.PARK.x0&&x<P.PARK.x1&&z>P.PARK.z0&&z<P.PARK.z1;
export const isLake=inLake;
// ---- ripple field ----
const N=176,CS=.4,SPAN=N*CS;let h=new Float32Array(N*N),vel=new Float32Array(N*N),land=new Uint8Array(N*N);const tex=new T.DataTexture(h,N,N,T.RedFormat,T.FloatType);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
let ox=1e9,oz=1e9,mode=0,busy=0,acc=0;const rip={value:new T.Vector4(0,0,0,0)};
const solidAt=(x,z)=>mode===2?!inLake(x,z):P.onLand(x,z);
function centre(x,z){const nx=Math.round((x-SPAN/2)/CS),nz=Math.round((z-SPAN/2)/CS),dx=nx-ox,dz=nz-oz;if(Math.abs(dx)<12&&Math.abs(dz)<12)return;const a=new Float32Array(N*N),b=new Float32Array(N*N),l=new Uint8Array(N*N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const I=i+dx,J=j+dz,k=j*N+i;if(I>=0&&J>=0&&I<N&&J<N){const q=J*N+I;a[k]=h[q];b[k]=vel[q];l[k]=land[q]}else l[k]=solidAt((nx+i)*CS,(nz+j)*CS)?1:0}ox=nx;oz=nz;h.set(a);vel=b;land=l;rip.value.x=ox*CS;rip.value.y=oz*CS}
function wave(){for(let j=1;j<N-1;j++){let k=j*N+1;for(let i=1;i<N-1;i++,k++){if(land[k])continue;const c=h[k];vel[k]=(vel[k]+((land[k-1]?c:h[k-1])+(land[k+1]?c:h[k+1])+(land[k-N]?c:h[k-N])+(land[k+N]?c:h[k+N])-4*c)*.23)*.991}}
  let m=0;for(let j=1;j<N-1;j++){const ej=Math.min(j,N-1-j);let k=j*N+1;for(let i=1;i<N-1;i++,k++){if(land[k])continue;const e=Math.min(ej,i,N-1-i);h[k]=(h[k]+vel[k])*(e<14?.94+.004*e:.9985);if(h[k]>m)m=h[k]}}return m}
/** push the surface down (amount > 0) or up in a soft circle */
export function disturb(x,z,r,amt){if(!mode)return;const cx=x/CS-ox,cz=z/CS-oz,R=Math.max(1.3,r/CS),n=Math.ceil(R*2);for(let j=Math.max(1,Math.floor(cz-n));j<=Math.min(N-2,cz+n);j++)for(let i=Math.max(1,Math.floor(cx-n));i<=Math.min(N-2,cx+n);i++){const k=j*N+i;if(land[k])continue;const d=((i-cx)**2+(j-cz)**2)/(R*R);if(d<4)vel[k]-=amt*(1-d*.62)*Math.exp(-d*1.25)}busy=4}
function ripple(x,z){if(!mode)return 0;const a=x/CS-ox-.0,b=z/CS-oz,i=Math.floor(a),j=Math.floor(b);if(i<0||j<0||i>=N-1||j>=N-1)return 0;const f=a-i,g=b-j,k=j*N+i;return lerp(lerp(h[k],h[k+1],f),lerp(h[k+N],h[k+N+1],f),g)}
/** surface height at a spot over the harbour or the lake */
/** another realm's own water: whether it is deep at a point, and how high it stands (see vanaheim.js) */
export const other={wet:null,y:null};
export function waterY(x,z){if(other.y)return other.y(x,z);if(inLake(x,z))return LAKEY+ripple(x,z);const t=U.uTime.value;let y=0;for(const [a,b,A,w] of W)y+=A*Math.sin(a*x+b*z-w*t);return y+ripple(x,z)}
/** something hits the water */
export function splash(x,z,speed,size=1){Sfx.at('splash',x,waterY(x,z),z,Math.min(.4,Math.abs(speed)/28),55,1,.25);const k=clamp(speed/9,.25,2.6)*clamp(size,.5,2.4)*.8;disturb(x,z,.7*size+.4,clamp(speed*.035,.05,.55));spray(x,waterY(x,z)+.1,z,k)}
export function stepWater(dt,x,y,z){const lake=Math.hypot((x-P.LAKE.x)/(P.LAKE.rx+34),(z-P.LAKE.z)/(P.LAKE.rz+34))<1,sea=x>P.isle.MID?!P.isle.on(x,z,40):x<P.black.MID?!P.black.on(x,z,40):x<P.westX(z)+40||x>P.eastX(z)-40||z<P.LZ0+40||z>P.LZ1-40,m=y>90||other.y?0:lake?2:sea?1:0;
  sheet.position.x=x;sheet.position.z=z;if(m!==mode){mode=m;h.fill(0);vel.fill(0);ox=oz=1e9;busy=0;tex.needsUpdate=true;rip.value.z=0}if(!mode)return;centre(x,z);rip.value.z=SPAN;rip.value.w=mode===2?1:0;
  if(busy<=0)return;acc=Math.min(acc+dt,.05);let n=0,top=0;while(acc>=1/60&&n++<3){acc-=1/60;top=wave()}if(n){busy=top>.0015?4:busy-1;if(busy<=0){h.fill(0);vel.fill(0)}tex.needsUpdate=true}}
// ---- drawing ----
const shore=(()=>{const n=512,J=P.isle,K=P.black,d=new Float32Array(n*6);/* three rows: the city, Brickhaven, Blackwater Island */for(let i=0;i<n;i++){const z=lerp(P.LZ0,P.LZ1,i/(n-1)),o=Math.max(0,J.Z0-z,z-J.Z1)*3,q=Math.min(J.Z1,Math.max(J.Z0,z));d[i*2]=P.westX(z);d[i*2+1]=P.eastX(z);d[(n+i)*2]=J.west(q)+o;d[(n+i)*2+1]=J.east(q)-o;const u=Math.max(0,-500-z,z-540)*3;d[(2*n+i)*2]=K.west(z)+u;d[(2*n+i)*2+1]=K.east(z)-u}const t=new T.DataTexture(d,n,3,T.RGFormat,T.FloatType);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t})();
const f=v=>v.toFixed(5),GL=`uniform sampler2D uRip,uShore;uniform vec4 uRO;uniform float uLake;
 vec3 sea(vec2 p,float k){vec3 r=vec3(0.);float s;${W.map(([a,b,A,w])=>`s=${f(a)}*p.x+${f(b)}*p.y-${f(w)}*uTime;r+=${f(A)}*vec3(sin(s),${f(a)}*cos(s),${f(b)}*cos(s));`).join('')}return r*k;}
 float rip(vec2 p){vec2 q=(p-uRO.xy)/${f(CS)};if(uRO.z<1.||q.x<0.||q.y<0.||q.x>${N-1}.||q.y>${N-1}.)return 0.;return texture2D(uRip,(q+.5)/${N}.).r;}`;
export const waterMat=lake=>patch(new T.MeshStandardMaterial({color:'#0b1a22'}),'water'+lake,{uniforms:{uRip:{value:tex},uRO:rip,uShore:{value:shore},uLake:{value:lake},uBo:U.uBo},vd:'uniform float uTime;varying float vH;'+GL,
 vc:`{vec2 p=vWP.xz;float D=distance(p,cameraPosition.xz),k=uLake>.5?0.:1.-smoothstep(260.,900.,D);vH=sea(p,k).x+(uRO.w>.5==uLake>.5?rip(p):0.);transformed.y+=vH;vWP.y+=vH;}`,
 fd:'varying float vH;uniform vec4 uBo[10];'+GL,fc:/*glsl*/`
 vec3 P=vWP;if(uLake<.5&&abs(P.x)<320.&&P.z>-900.&&P.z<855.||uLake<.5&&P.x>1010.&&P.x<1890.&&P.z>-480.&&P.z<760.||uLake<.5&&(P.x>-1850.&&P.x<-1450.&&P.z>-380.&&P.z<450.||P.x>-1460.&&P.x<-1246.&&P.z>-20.&&P.z<410.))discard;vec3 V=normalize(P-cameraPosition);float D=distance(cameraPosition,P),t=uTime;vec2 p=P.xz;float kk=1./(1.+D*.006);
 vec2 g=vec2(vn(p*.11+t*.35)-vn(p*.11+vec2(1.3,0.)+t*.35),vn(p*.11+t*.35)-vn(p*.11+vec2(0.,1.3)+t*.35))*.5+kk*vec2(vn(p*.6-t*.7)-vn(p*.6+vec2(.9,0.)-t*.7),vn(p*.6-t*.7)-vn(p*.6+vec2(0.,.9)-t*.7))*.5
  +kk*kk*vec2(vn(p*2.7+t*1.3)-vn(p*2.7+vec2(.8,0.)+t*1.3),vn(p*2.7+t*1.3)-vn(p*2.7+vec2(0.,.8)+t*1.3))*.4;
 g*=(uLake>.5?.55:1.)/(1.+D*.0016);vec2 sl=uLake>.5?vec2(0.):sea(p,1.-smoothstep(500.,1600.,D)).yz;float curl=0.,rh=0.;if(uRO.w>.5==uLake>.5&&uRO.z>1.){float e=${f(CS)};rh=rip(p);float a=rip(p+vec2(e,0.)),b=rip(p-vec2(e,0.)),c=rip(p+vec2(0.,e)),d=rip(p-vec2(0.,e));sl+=vec2(a-b,c-d)/(2.*e);curl=length(vec2(a-b,c-d))/(2.*e);}
 vec3 N=normalize(vec3(g.x*.3-sl.x,1.,g.y*.3-sl.y));vec3 R=reflect(V,N);R.y=abs(R.y);float F=.03+.97*pow(clamp(1.-max(-dot(V,N),0.),0.,1.),5.);vec3 c=skyCol(R);
 c+=uGlow*pow(max(dot(R,uSun),0.),180.)*2.5;if(uFlC.r+uFlC.g+uFlC.b>.001){float q=max(dot(R,normalize(uFlP-P)),0.);c+=uFlC*(pow(q,70.)*5.+pow(q,9.)*.35);}gW=curl>.12?.9:.95;vec3 deep=vec3(.006,.018,.022)+vec3(.004,.03,.03)*clamp(vH*1.6+.35,0.,1.)*max(0.,.35+dot(N,uSun));gE=c*clamp(F,0.,.9)+deep*(uDay+.25);
 // foam: along the wall, on crests and wherever the surface is churned up
 float edge=99.;if(uLake<.5&&P.z>-1000.&&P.z<990.){vec2 s=texture2D(uShore,vec2((P.z+1000.)/1990.*(511./512.)+.5/512.,P.x>770.?.5:P.x<-1120.?.833333:.166667)).rg;edge=P.x>770.||P.x<-1120.?max(0.,max(s.x-P.x,P.x-s.y)):max(0.,P.x<0.?s.x-P.x:P.x-s.y);}
 if(uLake<.5&&P.x<-520.&&P.x>-815.&&P.z>229.&&P.z<375.&&(P.x>-761.&&P.x<-599.||abs(P.z-302.)<20.)){vec2 q=vec2(mod(P.x+763.,8.)-4.,mod(P.z-227.,8.)-4.);edge=min(edge,max(0.,length(q)-.25)*1.7+.7);} // around the pier's piles
 float wk=0.;if(uLake<.5&&D<900.)for(int i=0;i<10;i++){vec4 b=uBo[i];if(b.w<=0.)continue;vec2 q=P.xz-b.xy,h=vec2(sin(b.z),cos(b.z));float l=-dot(q,h),w=abs(dot(q,vec2(h.y,-h.x)));if(l<-9.||l>95.||w>40.)continue;float a=max(l+7.,0.),e=a*.2+.9;wk=max(wk,(smoothstep(1.8+a*.03,0.,abs(w-e))*.9+smoothstep(e,0.,w)*.75*exp(-a*.03))*exp(-a*.026)*min(1.,b.w*.16)*smoothstep(-9.,-3.,l));}
 float fn=fbm(p*1.3+vec2(t*.25,-t*.2))*.75+vn(p*6.-t*.6)*.3;float fo=smoothstep(3.2,0.,edge+sin(t*.8+P.z*.11)*.7)*smoothstep(.38,.72,fn)+smoothstep(.1,.42,curl+abs(rh)*.35)*smoothstep(.3,.66,fn)+(uLake>.5?0.:smoothstep(.22,.36,vH-rh)*smoothstep(.55,.8,fn)*.5*kk);fo=clamp(fo+wk*smoothstep(.22,.62,fn),0.,1.);
 float gl=smoothstep(.62,.9,vn(vec2(P.x*.05+P.z*.02,P.z*.012)))*vn(p*.35+t*.2);gE+=vec3(1.,.6,.25)*gl*.035*uNight*(1.-uLake);gE*=1.-fo*.7;gW*=1.-fo*.8;gR=1.;diffuseColor.rgb=vec3(.62,.68,.7)*fo;`});
/** rings of vertices around the viewer, close together near and far apart at the horizon */
export const sheet=(()=>{const R=[0];for(let i=1;i<118;i++)R.push(.45*(Math.pow(1.0745,i)-1)/.0745);const A=132,p=[],n=[],ix=[];for(const r of R)for(let a=0;a<A;a++){const q=a/A*6.28319;p.push(Math.cos(q)*r,0,Math.sin(q)*r);n.push(0,1,0)}for(let i=0;i<R.length-1;i++)for(let a=0;a<A;a++){const b=(a+1)%A,k=i*A;ix.push(k+a,k+b,k+A+a,k+b,k+A+b,k+A+a)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);g.computeBoundingSphere();const m=new T.Mesh(g,waterMat(0));m.frustumCulled=false;m.receiveShadow=true;return m})();
