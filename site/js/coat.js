// The skirt of a long open coat: two panels of cloth that hang from the waist, meet at the back down to a slit, move with the wind of running
// and are pushed aside by the legs. Gliding, the hero holds the hems and the panels become wings.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import {patch} from './shaders.js';
import {pl,fig} from './player.js';
const N=8,M=12,N2=29,M2=34,K=.00555/2,V3=T.Vector3;
// the resting shape, measured on the design sheet: height; front edge (right, left panel) and its depth; half width; depth of the back
const TAB=[[322,40,46,898,67.5,794],[345,45,54,893,76,788],[380,56,61,889,84,783],[400,62,65,887,88,782],[440,72,72,884,98,777],[500,84,83,878,110,767],[560,98,97,868,123,754],[600,106,105,861,132,745],[650,116,112,854,137,737]];
const row=(TAB,y)=>{let i=0;while(i<TAB.length-2&&TAB[i+1][0]<y)i++;const a=TAB[i],b=TAB[i+1],k=clamp((y-a[0])/(b[0]-a[0]),0,1);return a.map((v,q)=>lerp(v,b[q],k))};
const cat=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
/** a place on the resting coat: panel side s, u from the front edge to the slit, v from the waist to the hem */
function rest(C,s,u,v,o){const hem=C.hem(s,u),y=C.top+v*(hem-C.top),[,xr,xl,zf,w,zb]=row(C.tab,y),xf=s>0?xr:xl,gap=Math.max(0,y-C.slit)*C.gap,P=[[xf-14,zf+3],[xf,zf],[w,zf*.5+zb*.5],[w*.66,zb+(zf-zb)*.1],[gap,zb],[gap-w*.5,zb+2]],U=[0,.42,.74,1];
 let i=0;while(i<2&&U[i+1]<u)i++;const t=(u-U[i])/(U[i+1]-U[i]),q=k=>cat(P[i][k],P[i+1][k],P[i+2][k],P[i+3][k],t);return o.set(s*q(0)*K,(728-y)*K,(848-q(1))*K)}
const PLAIN={uLook:{value:0},uAcc:{value:new T.Vector3()}};let mat=null;/** more things that hold the cloth off, such as the back of a motorcycle: {a, b, r} */export const tail=[];
const leather=(uniforms=PLAIN)=>patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'coat',{uniforms,vd:'attribute vec2 aU;varying vec2 vU;',vc:'vU=aU;',fd:'varying vec2 vU;uniform float uLook;uniform vec3 uAcc;float ln(float a,float b,float w){return 1.-smoothstep(w*.4,w,abs(a-b));}',fc:`float w=max(fwidth(vU.x)*1.2,.0035),h=max(fwidth(vU.y)*1.2,.0028);
   float sew=max(max(ln(vU.x,.345,w),ln(vU.x,.70,w)),max(ln(vU.x,.028,w),ln(vU.y,.978,h))),lit=max(max(ln(vU.x,.345+w*1.3,w),ln(vU.x,.70+w*1.3,w)),max(ln(vU.x,.028-w*1.3,w),ln(vU.y,.978+h*1.3,h)));
   vec3 c;if(gl_FrontFacing==false){float hem=max(step(vU.x,.02),step(.982,vU.y));c=mix(vec3(.012,.028,.125),vec3(.045),hem);c*=.85+.3*vn(vec2(vU.x*90.,vU.y*40.));gR=.75;}
   else{c=vec3(.041,.041,.042)*(.72+.42*vn(vec2(vU.x*17.,vU.y*7.))+.16*vn(vec2(vU.x*210.,vU.y*260.)));c=mix(c,vec3(.010),sew*.85);c+=lit*.035;c*=mix(.35,1.,smoothstep(.0,.012,vU.y));gR=.46;}
   float ek=1.;if(uLook>.5){/* his other suits: a piping in their colour down the open edge, no blue inside */float l=gl_FrontFacing?dot(c,vec3(.333)):.012+.004*vn(vec2(vU.x*90.,vU.y*40.)),pi=smoothstep(.040,.036,vU.x);if(uLook>2.5){c=gl_FrontFacing?vec3(.62,.63,.66)*mix(.45,1.,smoothstep(.010,.024,l)):vec3(.40,.41,.44)*(.8+16.*l);ek=.16;}else c=vec3(l*.62);if(pi>0.&&vU.y<.985){float h=1.-pow(abs(vU.x/.020-1.),2.);vec3 q=uAcc*(.55+.6*max(h,0.));q*=smoothstep(.040,.034,vU.x);c=mix(c,q,pi);gR=.4;}}
   gE+=ek*c*(.42*uMid+.10*uNight)+ek*c*pow(clamp(1.-abs(dot(normalize(vWN),normalize(cameraPosition-vWP))),0.,1.),3.)*(.2+.4*uMid);diffuseColor.rgb=c;`});
/** cut of the vigilante's coat; another hero hands in another cut and cloth */
const CUT={tab:TAB,top:322,slit:432,gap:.085,close:4,fold:.011,hem:(s,u)=>lerp(647,606,Math.pow(u,.8)),mat:()=>mat||=leather()};
/** the coat of his other suits: closed a little less far down, and as long as the boots allow */
export const cuts=U=>{const m=leather(U);return[{...CUT,mat:()=>m},{...CUT,slit:404,hem:(s,u)=>lerp(652,644,u),mat:()=>m}]};
export class Coat{constructor(J,cut=CUT){this.J=J;this.cut=cut;const c=N*2;this.c=c;this.n=c*M;this.p=new Float32Array(this.n*3);this.v=new Float32Array(this.n*3);this.r=new Float32Array(this.n*3);this.g=new Float32Array(this.n*3);this.ox=new Float32Array(this.n*3);this.top=new V3;this.wing=0;this.t=0;this.reset=true;
  const o=new V3;for(let q=0;q<c;q++){const s=q<N?1:-1,u=(q%N)/(N-1);for(let i=0;i<M;i++){rest(cut,s,u,i/(M-1),o);const k=(q*M+i)*3;this.r[k]=o.x;this.r[k+1]=o.y-.98;this.r[k+2]=o.z}}
  this.dv=new Float32Array(this.n);this.dh=new Float32Array(this.n);const d=(a,b)=>Math.hypot(this.r[a*3]-this.r[b*3],this.r[a*3+1]-this.r[b*3+1],this.r[a*3+2]-this.r[b*3+2]);for(let q=0;q<c;q++)for(let i=0;i<M;i++){const k=q*M+i;if(i)this.dv[k]=d(k,k-1);if(q%N)this.dh[k]=d(k,k-M)}
  // the drawn mesh is finer than the cloth that is computed
  const g=new T.BufferGeometry(),uv=[],at=[],ix=[];for(let s=0;s<2;s++)for(let a=0;a<N2;a++)for(let b=0;b<M2;b++){uv.push(a/(N2-1),b/(M2-1));rest(cut,s?-1:1,a/(N2-1),b/(M2-1),o);at.push(o.x/K,728-o.y/K,848-o.z/K);if(a&&b){const k=(s*N2+a)*M2+b,f=[k-M2-1,k-1,k-M2,k-1,k,k-M2];ix.push(...(s?f.reverse():f))}}
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(2*N2*M2*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(2*N2*M2*3),3));g.setAttribute('aU',new T.Float32BufferAttribute(uv,2));g.setAttribute('aR',new T.Float32BufferAttribute(at,3));g.setIndex(ix);
  this.mesh=new T.Mesh(g,cut.mat());this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.receiveShadow=true;this.w=new V3;this.q=[0,0,0,0,0,0].map(()=>new V3);this.leg=[0,0,0,0].map(()=>({a:new V3,b:new V3,r:0}))}
 step(dt,glide){if(dt<1e-4)return;const {J,p,v,r,g,n,c,dv,dh}=this,[H,A,B,C]=this.q;this.t+=dt;fig.updateMatrixWorld(true);const m=J.body.matrixWorld.elements;this.wing=lerp(this.wing,glide?1:0,1-Math.exp(-dt*9));const W=this.wing;
  // where each point would like to be
  for(let k=0;k<n;k++){const x=r[k*3],y=r[k*3+1],z=r[k*3+2];for(let a=0;a<3;a++)g[k*3+a]=m[a]*x+m[4+a]*y+m[8+a]*z+m[12+a]}
  if(W>.01)for(let s=0;s<2;s++){const arm=s?J.al:J.ar,sg=s?-1:1;H.set(0,-J.hand,.02).applyMatrix4(arm.fore.matrixWorld);B.set(sg*.07,-.80,.10).applyMatrix4(J.body.matrixWorld);C.set(sg*.56,-.52,.08).applyMatrix4(J.body.matrixWorld);
   for(let q=0;q<N;q++){const u=q/(N-1),a=(1-u)*(1-u),b=2*u*(1-u),e=u*u,k0=(s*N+q)*M;A.set(0,0,0).addScaledVector(H,a).addScaledVector(C,b).addScaledVector(B,e);for(let i=1;i<M;i++){const f=i/(M-1),k=(k0+i)*3,bow=Math.sin(f*Math.PI)*(.05+.018*Math.sin(this.t*17+q*1.7+i*.6));for(let d=0;d<3;d++){const w=lerp(g[k0*3+d],A.getComponent(d),f)+m[8+d]*bow;g[k+d]=lerp(g[k+d],w,W)}}}}
  const top=A.set(m[12],m[13],m[14]);if(this.reset||top.distanceToSquared(this.top)>40){p.set(g);v.fill(0);this.reset=false;this.top.copy(top)}
  const sx=top.x-this.top.x,sy=top.y-this.top.y,sz=top.z-this.top.z;this.top.copy(top);for(let k=0;k<n*3;k+=3){p[k]+=sx;p[k+1]+=sy;p[k+2]+=sz}
  const L=this.leg;let q=0;for(const l of[J.lr,J.ll]){const a=L[q++],b=L[q++];a.a.set(0,-.06,0).applyMatrix4(l.matrixWorld);a.b.set(0,0,0).applyMatrix4(l.shin.matrixWorld);a.r=.108;b.a.copy(a.b);b.b.set(0,-.42,.01).applyMatrix4(l.shin.matrixWorld);b.r=.088}
  const all=tail.length?[...L,...tail]:L,v0=Math.hypot(pl.vx,pl.vy,pl.vz),/* in space he is a thousand times faster; the cloth streams no harder for it */sp=Math.min(v0,110),f=Math.min(1,22/(v0||1)),ax=-pl.vx*f,ay=-pl.vy*f,az=-pl.vz*f,h=dt/3,floor=pl.ground?pl.y+.035:-1e9;
  for(let s=0;s<3;s++){for(let k=0;k<n;k++){const i=k%M,e=k*3;if(!i){p[e]=g[e];p[e+1]=g[e+1];p[e+2]=g[e+2];continue}const y=i/(M-1),pull=lerp(lerp(95,30,y),240,W),gu=Math.sin(this.t*(5+sp*.35)+i*.7+((k/M)|0)*.9)*Math.min(4.5,.25+sp*.16)*y,air=(1-W)*1.05*y,dmp=Math.exp(-h*lerp(5.5,17,W));
    v[e]=(v[e]+((g[e]-p[e])*pull+ax*air+m[0]*gu*.4+m[8]*gu)*h)*dmp;v[e+1]=(v[e+1]+((g[e+1]-p[e+1])*pull+ay*air+sp*.10*y*(1-W))*h)*dmp;v[e+2]=(v[e+2]+((g[e+2]-p[e+2])*pull+az*air+m[2]*gu*.4+m[10]*gu)*h)*dmp;
    this.ox[e]=p[e];this.ox[e+1]=p[e+1];this.ox[e+2]=p[e+2];p[e]+=v[e]*h;p[e+1]+=v[e+1]*h;p[e+2]+=v[e+2]*h}
   const link=(a,b,l,wa,st)=>{const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6,k=(d-l)/d*st;p[a]+=x*k*wa;p[a+1]+=y*k*wa;p[a+2]+=z*k*wa;p[b]-=x*k*(1-wa);p[b+1]-=y*k*(1-wa);p[b+2]-=z*k*(1-wa)},st=1-W;
   for(let it=0;it<2&&st>.03;it++){for(let k=0;k<n;k++)if((k/M|0)%N&&k%M)link((k-M)*3,k*3,dh[k],.5,.55*st);
    if(W<.5)for(let k=0;k<n;k++){const i=k%M;if(i<2)continue;const e=k*3;for(const l of all){const bx=l.b.x-l.a.x,by=l.b.y-l.a.y,bz=l.b.z-l.a.z,x=p[e]-l.a.x,y=p[e+1]-l.a.y,z=p[e+2]-l.a.z,t=clamp((x*bx+y*by+z*bz)/(bx*bx+by*by+bz*bz),0,1),dx=x-bx*t,dy=y-by*t,dz=z-bz*t,d=dx*dx+dy*dy+dz*dz;if(d<l.r*l.r){const o=(l.r/(Math.sqrt(d)||1e-4)-1);p[e]+=dx*o;p[e+1]+=dy*o;p[e+2]+=dz*o}}}
    for(let k=0;k<n;k++)if(k%M)link((k-1)*3,k*3,dv[k],k%M===1?0:.25,.9*st)}
   /* the back of the coat stays closed above the slit */for(let i=1;i<this.cut.close&&st>.03;i++){const a=((N-1)*M+i)*3,b=((2*N-1)*M+i)*3;for(let d=0;d<3;d++){const q=(p[a+d]+p[b+d])/2;p[a+d]=p[b+d]=q}}
   for(let k=0;k<n*3;k+=3){if(p[k+1]<floor)p[k+1]=floor;for(let d=0;d<3;d++){const q=(p[k+d]-this.ox[k+d])/h;v[k+d]=q>30?30:q<-30?-30:q}}}
  // draw
  const P=this.mesh.geometry.attributes.position.array,O=fig.position;this.mesh.position.copy(O);const at=(q,i,d,b)=>{q=q<0?0:q>N-1?N-1:q;i=i<0?0:i>M-1?M-1:i;return p[((b+q)*M+i)*3+d]},o=[O.x,O.y,O.z],tmp=this.tmp||=new Float32Array(N*M2*3);
  for(let s=0;s<2;s++){const b=s*N;for(let q=0;q<N;q++)for(let j=0;j<M2;j++){const y=j/(M2-1)*(M-1),i=Math.min(M-2,y|0),t=y-i;for(let d=0;d<3;d++)tmp[(q*M2+j)*3+d]=cat(at(q,i-1,d,b),at(q,i,d,b),at(q,i+1,d,b),at(q,i+2,d,b),t)-o[d]}
   const G=(q,j,d)=>tmp[((q<0?0:q>N-1?N-1:q)*M2+j)*3+d];for(let a=0;a<N2;a++){const x=a/(N2-1)*(N-1),i=Math.min(N-2,x|0),t=x-i,u=a/(N2-1);for(let j=0;j<M2;j++){const e=((s*N2+a)*M2+j)*3,y=j/(M2-1),fold=Math.sin(u*19+s*1.3+Math.sin(this.t*.8)*.3)*this.cut.fold*y*(1-W)*Math.sin(Math.PI*Math.min(1,u*1.02));for(let d=0;d<3;d++)P[e+d]=cat(G(i-1,j,d),G(i,j,d),G(i+1,j,d),G(i+2,j,d),t);P[e]+=m[0]*fold*(s?-1:1);P[e+2]+=m[10]*fold}}}
  this.mesh.geometry.attributes.position.needsUpdate=true;this.mesh.geometry.computeVertexNormals();{/* a crumpled spot has no direction; a real graphics card would turn that into a broken pixel */const q=this.mesh.geometry.attributes.normal.array;for(let k=0;k<q.length;k+=3)if(!(q[k]*q[k]+q[k+1]*q[k+1]+q[k+2]*q[k+2]>.25))q[k+1]=1}this.mesh.visible=fig.visible}}
