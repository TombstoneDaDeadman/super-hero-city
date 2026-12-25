// The Moon: craters worked out from numbers, the ground under your feet, and the picture of it seen from far away.
import * as T from 'three';
import {clamp,lerp,smooth} from './util.js';
import {patch} from './shaders.js';
export const R=6000; // metres. A small Moon: about ten city lengths across
const h3=(x,y,z,s)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647-1640531527)^Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>15,-2048144789);return((h^h>>>16)>>>0)/4294967296};
function vn(x,y,z,s){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);const a=lerp(lerp(h3(i,j,k,s),h3(i+1,j,k,s),u),lerp(h3(i,j+1,k,s),h3(i+1,j+1,k,s),u),v),b=lerp(lerp(h3(i,j,k+1,s),h3(i+1,j,k+1,s),u),lerp(h3(i,j+1,k+1,s),h3(i+1,j+1,k+1,s),u),v);return lerp(a,b,w)-.5}
// cell size, chance of a crater in a cell, depth against radius
const CR=[[3400,.95,.2],[1200,.95,.27],[420,.92,.32],[130,.85,.34],[38,.75,.32],[13,.5,.28]];
/** height above the mean surface and brightness, at unit direction (x,y,z) of the Moon's own axes; n = how many sizes of crater to count */
const out=[0,0];
export function relief(x,y,z,n=6){const X=x*R,Y=y*R,Z=z*R;let h=vn(X/2600,Y/2600,Z/2600,1)*110+vn(X/620,Y/620,Z/620,2)*34,mare=smooth(.02,.16,vn(X/4300+3,Y/4300,Z/4300,3)+.35*vn(X/1300,Y/1300,Z/1300,4)),al=lerp(.2,.095,mare)+vn(X/300,Y/300,Z/300,5)*.03;h=lerp(h,h*.25-20,mare);
  if(n>3)h+=vn(X/120,Y/120,Z/120,6)*6;if(n>4)h+=vn(X/26,Y/26,Z/26,7)*1.1+vn(X/6,Y/6,Z/6,8)*.18;
  for(let q=0;q<n;q++){const [s,p,dp]=CR[q],i=Math.round(X/s),j=Math.round(Y/s),k=Math.round(Z/s);for(let a=i-1;a<=i;a++)for(let b=j-1;b<=j;b++)for(let c=k-1;c<=k;c++){if(h3(a,b,c,q*7+11)>p*(q<4?1-.45*mare:1))continue;const cx=(a+.3+.4*h3(a,b,c,q*7+12))*s,cy=(b+.3+.4*h3(a,b,c,q*7+13))*s,cz=(c+.3+.4*h3(a,b,c,q*7+14))*s,l=Math.sqrt(cx*cx+cy*cy+cz*cz);if(l>R+s*.5||l<R-s*.5)continue;const m=R/l,dx=X-cx*m,dy=Y-cy*m,dz=Z-cz*m,u=h3(a,b,c,q*7+15),r=s*(.1+.2*u*u),d=Math.sqrt(dx*dx+dy*dy+dz*dz)/r;if(d>2.6)continue;const D=r*dp,age=h3(a,b,c,q*7+16);
    if(d<1){let f=d*d*1.28-1;if(q<2)f=Math.max(f,-.74+.05*d);if(q<2&&u>.35)f+=.34*Math.exp(-d*d*42);h+=f*D*(.45+.55*age)}else h+=.28*D*Math.exp(-(d-1)*3.4)*(1-smooth(1.9,2.6,d))*(.45+.55*age);
    if(age>.86)al+=(d<1?.07:.09*Math.exp(-(d-1)*1.8)*(1-smooth(1.8,2.6,d)))*(q<3?1:.5)}}
  out[0]=h;out[1]=clamp(al,.06,.36);return out}

// ---- the whole Moon as one picture: which way the ground faces, and how bright it is ----
const W=1024,H=512,hs=new Float32Array(W*H),px=new Uint8Array(W*H*4);let row=0;
export const tex=new T.DataTexture(px,W,H,T.RGBAFormat);tex.wrapS=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;px.fill(128);tex.needsUpdate=true;
/** paints a few rows a frame until the picture is finished */
export function bake(n=5){if(row>H)return true;for(;n--&&row<H;row++){const la=(row+.5)/H*Math.PI,y=-Math.cos(la),r=Math.sin(la);for(let i=0;i<W;i++){const a=(i+.5)/W*Math.PI*2-Math.PI,o=relief(Math.cos(a)*r,y,Math.sin(a)*r,4);hs[row*W+i]=o[0];px[(row*W+i)*4+3]=o[1]*640}}
  if(row<H)return false;row=H+1;const N=new T.Vector3();for(let j=0;j<H;j++){const la=(j+.5)/H*Math.PI,y=-Math.cos(la),r=Math.sin(la),dx=2*Math.PI*2/W*R*Math.max(r,.02),dy=2*Math.PI/H*R;for(let i=0;i<W;i++){const a=(i+.5)/W*Math.PI*2-Math.PI,ca=Math.cos(a),sa=Math.sin(a),gx=(hs[j*W+(i+1)%W]-hs[j*W+(i+W-1)%W])/dx,gy=(hs[Math.min(H-1,j+1)*W+i]-hs[Math.max(0,j-1)*W+i])/dy;/* east = (-sa,0,ca), north = (-y ca, r, -y sa) */N.set(ca*r+sa*gx+y*ca*gy,y-r*gy,sa*r-ca*gx+y*sa*gy).normalize();const k=(j*W+i)*4;px[k]=N.x*127+128;px[k+1]=N.y*127+128;px[k+2]=N.z*127+128}}tex.needsUpdate=true;return true}

// ---- the ground near you: ten rings of squares, each twice as coarse as the one inside it ----
const mat=patch(new T.MeshStandardMaterial({vertexColors:true}),'moon',{vd:'attribute vec2 aP;varying vec2 vP;',vc:'\nvP=aP;',fd:'varying vec2 vP;',fc:/*glsl*/`
 vec3 c=diffuseColor.rgb;vec2 p=vP;float D=distance(cameraPosition,vWP);float n1=1.-smoothstep(12.,46.,D),n2=1.-smoothstep(60.,260.,D),n3=1.-smoothstep(300.,1500.,D);
 // dust, pebbles and pits too small for the mesh
 vec2 e=vec2(.03,0.);float b=vn(p*31.);vec2 k1=mat2(.8,.6,-.6,.8)*p*4.3,k2=mat2(.6,-.8,.8,.6)*p*.83;float a1=fbm(k1),a2=fbm(k2);vec2 g=vec2(fbm(k1+vec2(.16,0.))-a1,fbm(k1+vec2(0.,.16))-a1)*1.15*n1+vec2(fbm(k2+vec2(.16,0.))-a2,fbm(k2+vec2(0.,.16))-a2)*1.*n2+vec2(fbm(p*.13+vec2(.12,0.))-fbm(p*.13),fbm(p*.13+vec2(0.,.12))-fbm(p*.13))*1.3*n3;
 for(int i=0;i<3;i++){float s=i==0?.55:i==1?1.9:6.5;vec2 q=p/s,f=fract(q)-.5,id=floor(q)+float(i)*37.;float k=h21(id);if(k>.34)continue;f-=(vec2(h21(id+3.),h21(id+7.))-.5)*.4;float r=.1+.2*k,d=length(f)/r;float w=(i==0?n1:i==1?n2:n3);g+=normalize(f+1e-5)*(smoothstep(.2,.95,d)*(1.-smoothstep(.95,1.5,d))*.55-.2*smoothstep(.95,1.1,d)*(1.-smoothstep(1.1,1.7,d)))*w;c*=1.-.12*w*(1.-smoothstep(.6,1.,d));}
 float pb=smoothstep(.86,.93,vn(k1*4.+5.))*n1;c*=.86+.2*b*n1+.18*(vn(p*.7)-.5)*n2+.22*(fbm(p*.03)-.5);c=mix(c,c*1.35,pb);
 vec3 N=normalize(vWN),t1=normalize(cross(N,vec3(0.,.3,1.))),t2=cross(t1,N);gN=-(t1*g.x+t2*g.y);gR=1.;diffuseColor.rgb=c;`});
const L=10,N=48,M=N+3,C0=.7;const lv=[];export const ground=new T.Group();ground.visible=false;ground.matrixAutoUpdate=false;
for(let k=0;k<L;k++){const g=new T.BufferGeometry(),n=(N+1)**2,ix=[];for(const [a,s] of[['position',3],['normal',3],['color',3],['aP',2]])g.setAttribute(a,new T.BufferAttribute(new Float32Array(n*s),s).setUsage(T.DynamicDrawUsage));for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(k&&i>=14&&i<N-14&&j>=14&&j<N-14)continue;const a=j*(N+1)+i;ix.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}const full=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;full.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}g.setIndex(ix);const m=new T.Mesh(g,mat);m.frustumCulled=false;m.receiveShadow=true;m.castShadow=k<4;ground.add(m);lv.push({m,g,ring:g.index,full:new T.Uint16BufferAttribute(full,1),i:1e9,j:1e9,h:new Float32Array(M*M),c:C0*2**k})}
const m4=new T.Matrix4(),D0=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),v=new T.Vector3();
const dir=(a,b)=>{v.copy(D0).multiplyScalar(R).addScaledVector(A,a).addScaledVector(B,b).normalize();return v};
/** u: the point of the Moon you are over, in its own axes. Rebuilds only the rings whose squares changed */
export function lay(u,alt,all){if(!D0.lengthSq()||u.dot(D0)<Math.cos(1300/R)){D0.copy(u);A.set(0,1,0).cross(D0);if(A.lengthSq()<.01)A.set(1,0,0).cross(D0);A.normalize();B.crossVectors(D0,A).normalize();for(const l of lv)l.i=1e9;ra=1e9;all=true}
  const s=R/u.dot(D0),a=u.dot(A)*s,b=u.dot(B)*s;let made=0;const first=clamp(Math.floor(Math.log2(Math.max(1,alt)/90)),0,4);
  for(let k=L-1;k>=0;k--){const l=lv[k];l.m.visible=k>=first;if(k<first)continue;/* the innermost one shown has no hole in it */const ix=k===first?l.full:l.ring;if(l.g.index!==ix)l.g.setIndex(ix);const c=l.c,i0=Math.round(a/c/2)*2,j0=Math.round(b/c/2)*2;if(i0===l.i&&j0===l.j)continue;if(!all&&made>1)continue;made++;l.i=i0;l.j=j0;build(l,k)}
  rocks.visible=alt<260;if(rocks.visible)scatter(a,b);return made}
function build(l,k){const c=l.c,h=l.h,P=l.g.attributes.position.array,Q=l.g.attributes.normal.array,K=l.g.attributes.color.array,U=l.g.attributes.aP.array,n=k<2?6:k<4?6:k<6?5:4,o=l.al||(l.al=new Float32Array(M*M)),ps=l.ps||(l.ps=new Float32Array(M*M*3));
  for(let j=0;j<M;j++)for(let i=0;i<M;i++){const q=j*M+i,a=(l.i+i-1-N/2)*c,b=(l.j+j-1-N/2)*c,d=dir(a,b),r=relief(d.x,d.y,d.z,n),e=R+r[0];o[q]=r[1];ps[q*3]=d.x*e;ps[q*3+1]=d.y*e;ps[q*3+2]=d.z*e}
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const q=(j+1)*M+i+1,w=j*(N+1)+i,x=q+1,y=q-1,z=q+M,t=q-M,ax=ps[x*3]-ps[y*3],ay=ps[x*3+1]-ps[y*3+1],az=ps[x*3+2]-ps[y*3+2],bx=ps[z*3]-ps[t*3],by=ps[z*3+1]-ps[t*3+1],bz=ps[z*3+2]-ps[t*3+2];let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;let m=1/Math.hypot(nx,ny,nz);if(nx*ps[q*3]+ny*ps[q*3+1]+nz*ps[q*3+2]<0)m=-m;Q[w*3]=nx*m;Q[w*3+1]=ny*m;Q[w*3+2]=nz*m;P[w*3]=ps[q*3];P[w*3+1]=ps[q*3+1];P[w*3+2]=ps[q*3+2];K[w*3]=o[q];K[w*3+1]=o[q]*.975;K[w*3+2]=o[q]*.94;U[w*2]=(l.i+i-N/2)*c;U[w*2+1]=(l.j+j-N/2)*c}
  for(const a in l.g.attributes)l.g.attributes[a].needsUpdate=true}
// ---- boulders thrown out by the craters ----
const rockGeo=()=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,q=new T.Vector3();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const k=1+.55*vn(q.x*1.3+9,q.y*1.3,q.z*1.3,31)+.3*vn(q.x*3.1,q.y*3.1,q.z*3.1,32);q.multiplyScalar(k);q.y*=.72;p.setXYZ(i,q.x,q.y,q.z)}g.computeVertexNormals();return g};
const RK=500,rocks=new T.InstancedMesh(rockGeo(),new T.MeshStandardMaterial({color:'#8f8b84',roughness:1}),RK);rocks.count=0;rocks.frustumCulled=false;rocks.castShadow=rocks.receiveShadow=true;ground.add(rocks);export const big=[];let ra=1e9,rb=1e9;const qa=new T.Quaternion(),qb=new T.Quaternion(),up=new T.Vector3(0,1,0),sc=new T.Vector3(),pp=new T.Vector3();
function scatter(a,b){if(Math.hypot(a-ra,b-rb)<14)return;ra=a;rb=b;big.length=0;let n=0;const c=5,I=Math.round(a/c),J=Math.round(b/c),W=24;for(let j=-W;j<=W;j++)for(let i=-W;i<=W;i++){const x=I+i,y=J+j,h=h3(x,y,D0.x*1e3|0,41);if(h>.17||i*i+j*j>W*W||n>=RK)continue;const u=h3(x,y,1,42),r=.1+.32*u*u+(u>.94?1.3*h3(x,y,2,43):0),d=dir((x+h3(x,y,3,44))*c,(y+h3(x,y,4,45))*c),o=relief(d.x,d.y,d.z);pp.copy(d).multiplyScalar(R+o[0]+r*.25);qa.setFromUnitVectors(up,d);qb.setFromAxisAngle(up,h*200);qa.multiply(qb);sc.set(r,r*(.7+.5*h3(x,y,5,46)),r*(.8+.4*h3(x,y,6,47)));m4.compose(pp,qa,sc);rocks.setMatrixAt(n++,m4);if(r>.55)big.push({p:pp.clone(),r})}rocks.count=n;rocks.instanceMatrix.needsUpdate=true}
// ---- footprints stay where you leave them: there is no wind to clear them ----
const FP=260;const prints=new T.InstancedMesh(new T.PlaneGeometry(.17,.36).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:'#2a2927',roughness:1,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),FP);prints.count=0;prints.frustumCulled=false;prints.receiveShadow=true;ground.add(prints);let pn=0;const one=new T.Vector3(1,1,1);
/** p: place, q: which way it lies, both in the Moon's own axes */
export function footprint(p,q){m4.compose(p,q,one);prints.setMatrixAt(pn%FP,m4);pn++;prints.count=Math.min(pn,FP);prints.instanceMatrix.needsUpdate=true}
