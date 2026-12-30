// The sculpted enemies: fetch a packed creature (herobake/sculpt_foes.py), hang it on its bones, and paint it: fur, hide, scales, horn, iron, lamps.
import * as T from 'three';
import {patch} from './shaders.js';
import {un} from './powerhero.js';
const D={},V3=T.Vector3;
/** fetch one kind; the same promise for everybody who asks */
export function load(k){return(D[k]||={}).job||=(async()=>{const d=(await FILES[k]()).default,o={bones:d.bones,J:d.J};for(const n in d)if(d[n]?.p){const m=d[n],[p,q,i,c,a,j,w]=await Promise.all([un(m.p,Uint16Array),un(m.q,Int8Array),un(m.i,Uint16Array),un(m.c,Uint8Array),un(m.m,Uint8Array),un(m.j,Uint8Array),un(m.w,Uint8Array)]),g=new T.BufferGeometry(),P=new Float32Array(p.length),N=new Float32Array(q.length);for(let x=0;x<p.length;x++){P[x]=p[x]/65535*m.sz+m.lo[x%3];N[x]=q[x]/127}
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('aC',new T.BufferAttribute(c,4,true));g.setAttribute('aK',new T.BufferAttribute(Float32Array.from(a),1));g.setAttribute('skinIndex',new T.BufferAttribute(j,4));g.setAttribute('skinWeight',new T.BufferAttribute(w,4,true));g.setIndex(new T.BufferAttribute(i,1));if(m.l)g.setAttribute('aL',new T.BufferAttribute(await un(m.l,Uint8Array),1,true));o[n]=g}
  D[k].d=o;return o})().catch(e=>{D[k].job=null;throw e})}
const FILES={wolf:()=>import('./wolf-data.js'),hunter:()=>import('./hunter-data.js'),troll:()=>import('./troll-data.js'),worm:()=>import('./worm-data.js'),mech:()=>import('./mech-data.js'),frost:()=>import('./frost-data.js'),surtur:()=>import('./surtur-data.js')};
export const has=k=>!!D[k]?.d,get=k=>D[k].d;
const VC=`vB=position;vBn=normal;vK=aK;vC=aC;
#ifdef USE_SKINNING
{vec4 sv=bindMatrix*vec4(transformed,1.);vec4 s_=boneMatX*sv*skinWeight.x+boneMatY*sv*skinWeight.y+boneMatZ*sv*skinWeight.z+boneMatW*sv*skinWeight.w;vWP=(modelMatrix*bindMatrixInverse*s_).xyz;}
#endif
`;
const FC=`int k=int(vK+.5);vec3 c=vC.rgb*vC.rgb,wn=normalize(vWN),V=normalize(cameraPosition-vWP);float ao=vC.a,dq=length(cameraPosition-vWP)/uSz,h=0.,amt=0.,rim=pow(clamp(1.-abs(dot(wn,V)),0.,1.),3.),nr=1.-smoothstep(5.,18.,dq);c=mix(c,c*uTin,step(vK,1.5)+step(7.5,vK)*step(vK,8.5));
 if(k==1){/* fur: strands that run along the body */vec3 q=vB*uGr;float a=vn(vec2(ang(q.x,q.y-1.4*uGr)*26.+q.z*3.,q.z*7.+q.y*5.)),b=vn(vec2(q.x*120.+q.z*17.,q.y*90.-q.z*34.)),s=.5*a+.5*b;h=s;amt=.030*nr;c*=mix(1.,.48+1.05*s,nr);gR=.78;gE+=c*rim*(uMid*.9+vec3(.02));}
 else if(k==0){/* hide: pores, folds, sweat */vec3 q=vB*uGr;float a=vn(q.xy*34.+q.z*27.),b=vn(q.yz*83.+q.x*61.),w=1.-abs(vn(q.xy*9.+q.zx*7.)*2.-1.);h=a*.6+b*.25-w*w*.5;amt=.026*nr;c*=mix(1.,.66+.45*a+.3*b,nr);c*=1.-.35*smoothstep(.85,1.,w)*nr;gR=mix(.80,.48,a*.7);gE+=c*rim*uMid*.5;}
 else if(k==8){vec2 p=vec2(ang(vB.x,vB.y-uCy)*uSc.x,vB.z*uSc.y);p.x+=.5*mod(floor(p.y),2.);vec2 i=floor(p),f=fract(p)-vec2(.5,.35);float d=length(f*vec2(1.,.8)),id=h21(i);h=smoothstep(.62,.2,d);amt=.05*nr*uSz;c*=mix(1.,(.50+.75*h)*(.75+.5*id),nr);gR=mix(.65,.30,h*id);gE+=envCol(reflect(-V,wn),.3)*h*.035+c*rim*uMid*.5;}
 else if(k==2){float a=vn(vB.xy*70.+vB.z*55.);c*=.7+.6*a;gR=.38;gE+=c*rim*uMid*.6;}
 else if(k==3){gR=.28;c*=.8+.4*vn(vB.xy*90.+vB.z*70.);}
 else if(k==4){gR=.1;gE+=c*uEye;}
 else if(k==5){gR=.2;c*=.8+.4*vn(vB.xz*60.);}
 else if(k==6||k==13){vec3 q=vB*uGr;float a=vn(q.xy*46.+q.z*39.),b=vn(vec2(q.x+q.z,q.y)*vec2(300.,120.));h=a+(k==13?b*.5:0.);amt=.012*nr;c*=.6+.5*a+.25*b*nr;gR=k==6?.62:.9;}
 else if(k==7){vec3 q=vB*uGr;float a=vn(q.xy*22.+q.z*18.),b=vn(q.xy*95.+q.z*77.),r=smoothstep(.50,.72,a*.7+b*.3);h=b+a;amt=.010*nr;c=mix(c*(.8+.4*b),vec3(.105,.042,.016)*(.6+.7*b),r*.75);gM=.85*(1.-r);gR=mix(.38,.85,r);gE+=envCol(reflect(-V,wn),.35)*c*(1.-r)*.45;}
 else if(k==9){/* skin of a wing: veins, light through it */vec2 q=vec2(vB.x,vB.z)*uGr;float v=1.-abs(vn(q*vec2(1.6,4.2)+vn(q*2.)*1.4)*2.-1.),a=vn(q*22.);v=smoothstep(.90,.99,v);c*=.7+.5*a;c=mix(c,c*vec3(.45,.30,.32),v*.8);gR=.6;c*=vec3(.50,.55,.62);gE+=c*(uGlow*.55*pow(clamp(dot(-V,uSun),0.,1.),2.)+uMid*.22)*(1.-v*.7);h=a*.4+v;amt=.012*nr;}
 else if(k==10){vec3 q=vB*uGr;float a=vn(q.xy*13.+q.z*11.),b=vn(vec2(q.y*160.,(q.x+q.z)*9.)),e=smoothstep(.55,.95,ao),wr=smoothstep(.62,.80,a*.55+b*.25+e*.22);c=mix(c*(.8+.35*a),vec3(.30,.31,.32),wr*.65);c*=1.-.30*smoothstep(.55,.8,vn(vec2((q.x-q.z)*7.,q.y*1.4)));gM=.35+.5*wr;gR=.42+.2*a;gE+=envCol(reflect(-V,wn),.4)*(c*.6+.006);}
 else if(k==11){float a=vn(vB.xy*40.+vB.z*33.);c*=.75+.5*a;gM=.8;gR=.42;gE+=envCol(reflect(-V,wn),.4)*c*.8;}
 else if(k==12){gR=.1;gE+=c*uEye*(.8+.2*sin(uTime*9.+vB.x*20.));}
 else if(k==14){/* a crystal of ice: flat faces, light inside, frost at the root */vec3 q=vB*uGr;float a=vn(q.xy*24.+q.z*21.),b=vn(q.yz*70.+q.x*55.),f=abs(dot(wn,V));c*=.55+.6*a+.25*b;gR=.10+.25*b;vec3 e=envCol(reflect(-V,wn),.25);gE+=e*(.10+.55*rim)*.45+c*(uMid*.75+vec3(.010,.030,.042))*(.45+.9*f)*(.6+.8*a)+c*uGlow*.10*pow(clamp(dot(-V,uSun),0.,1.),2.);}
 else if(k==15){/* skin of frost: rime in the hollows, small cracks */vec3 q=vB*uGr;float a=vn(q.xy*30.+q.z*26.),b=vn(q.yz*110.+q.x*90.),w=1.-abs(vn(q.xy*14.+q.zx*11.)*2.-1.);h=a*.5+b*.35-w*w*w*.7;amt=.022*nr;c*=mix(1.,.72+.38*a+.22*b,nr);c=mix(c,c*vec3(.35,.55,.75),smoothstep(.90,.985,w)*.8*nr);gR=mix(.62,.34,a*.8);gE+=c*rim*(uMid*.9+vec3(.01,.02,.03))+envCol(reflect(-V,wn),.5)*b*.018;}
 else if(k==16){/* something that burns from inside: antlers, a blade */vec3 q=vB*uGr;float a=vn(vec2(q.x*30.+q.z*24.,q.y*16.-uTime*.7)),b=vn(vec2(q.x*90.+q.z*80.,q.y*30.));gR=.45;gE+=c*(.35+1.25*a+.35*b)*uEye*.40*(.92+.08*sin(uTime*6.+q.y*8.));c*=.4;}
 else if(k==17){/* hair with the fire in it */vec3 q=vB*uGr;float a=vn(vec2(ang(q.x,q.z-.03)*22.+q.y*4.,q.y*9.+q.z*8.)),b=vn(vec2(ang(q.x,q.z-.03)*70.+q.y*9.,q.y*20.+q.z*12.)),s=.55*a+.45*b;h=s;amt=.028*nr;c*=.35+1.25*s;gR=.6;gE+=c*c*(1.1+.3*sin(uTime*1.7+q.y*6.))*1.9+c*rim*.35;}
 else if(k==18){/* flames: they climb along the blade and are eaten away at their edge */vec3 q=vB*uGr;float n=vn(vec2(q.x*34.+q.z*30.,q.y*22.-uTime*3.4)),m=vn(vec2(q.x*70.-uTime,q.y*50.-uTime*5.5));float e=abs(q.x-uCy);if(.62*n+.38*m<smoothstep(.055,.135,e)*.62-.02)discard;gE+=c*(.45+1.5*n*n)*uEye*.60;c*=.2;gR=1.;}
 if(k==10||k==7||k==11){/* plates have flat faces and hard edges */vec3 nf=cross(dFdx(vWP),dFdy(vWP));if(dot(nf,nf)>1e-16){nf=normalize(nf);if(dot(nf,V)<0.)nf=-nf;gN=(nf-wn)*(k==11?.6:.9);}}
 if(amt>0.&&nr>0.&&k!=7&&k!=10){vec3 sx=dFdx(vWP),sy=dFdy(vWP),r1=cross(sy,wn),r2=cross(wn,sx);float dt=dot(sx,r1);if(abs(dt)>1e-14)gN=clamp(-sign(dt)*(dFdx(h)*r1+dFdy(h)*r2)*amt/abs(dt),vec3(-.7),vec3(.7));}
 c*=mix(.30,1.,ao);gE*=mix(.35,1.,ao);if(k==4||k==12)gE=vC.rgb*vC.rgb*uEye;if(k==16||k==18)gE/=mix(.35,1.,ao);gE+=c*(.13*uMid+.06*uNight)+uHit*(vec3(.9,.25,.12)*(.12+rim)*2.)+uMag*vec3(.05,.62,.18)*(rim*.75+.004);if(uBurn>0.){float n=fbm(vB.xy*3.*uGr+vB.z*2.7*uGr);if(n<uBurn)discard;gE+=vec3(7.,2.,.5)*smoothstep(uBurn+.07,uBurn,n);}diffuseColor.rgb=c;`;
/** one body. o: tint [r,g,b], eye (how bright), size of the finished creature, grain of the skin, cy and sc for scales. Gives {root, B: bones by name, u, mesh, far} */
export function make(k,o={}){const d=get(k),root=new T.Group(),B={},list=[];for(const [n,p,at] of d.bones){const b=new T.Group(),hold=new T.Group(),q=p?d.bones.find(z=>z[0]===p)[2]:[0,0,0];hold.position.set(at[0]-q[0],at[1]-q[1],at[2]-q[2]);hold.add(b);b.userData.hold=hold;b.userData.at=hold.position.clone();(p?B[p]:root).add(hold);B[n]=b;list.push(b)}root.updateMatrixWorld(true);
 const u={uTin:{value:new V3(...(o.tint||[1,1,1]))},uEye:{value:o.eye??3},uSz:{value:o.size||1},uGr:{value:o.grain||1},uCy:{value:o.cy||0},uSc:{value:new T.Vector2(...(o.sc||[8,8]))},uHit:{value:0},uBurn:{value:0},/* green, when it is Loki who looks like this */uMag:{value:0}},mat=patch(new T.MeshStandardMaterial({side:o.side??T.FrontSide}),'thFoe',{uniforms:u,vd:'attribute float aK;attribute vec4 aC;flat varying float vK;varying vec4 vC;varying vec3 vB,vBn;',vc:VC,fd:'uniform vec3 uTin;uniform vec2 uSc;uniform float uEye,uSz,uGr,uCy,uHit,uBurn,uMag;flat varying float vK;varying vec4 vC;varying vec3 vB,vBn;',fc:FC});
 const sk=new T.Skeleton(list),add=(g,q=mat)=>{const m=new T.SkinnedMesh(g,q);root.add(m);m.updateMatrixWorld(true);m.bind(sk,m.matrixWorld);m.frustumCulled=false;m.receiveShadow=true;return m},mesh=add(d[o.part||'near']),far=d.far&&!o.part?add(d.far):null;mesh.castShadow=true;if(far)far.castShadow=true;
 /* fur: the light copy drawn many times, each a little further out, with only the hairs left standing */let coat=null;if(o.fur){d.shell||=(()=>{const g=new T.InstancedBufferGeometry();for(const a in d.far.attributes)g.setAttribute(a,d.far.attributes[a]);g.setIndex(d.far.index);const n=new Float32Array(LAY);for(let i=0;i<LAY;i++)n[i]=(i+1)/LAY;g.setAttribute('aS',new T.InstancedBufferAttribute(n,1));g.instanceCount=LAY;return g})();u.uFur={value:o.fur};coat=add(d.shell,patch(new T.MeshStandardMaterial(),'thFoeF',{uniforms:u,vd:'uniform float uFur;attribute float aK,aL,aS;attribute vec4 aC;varying vec4 vC;varying vec3 vB,vBn;varying float vS,vLn;',vc:FV,fd:'uniform vec3 uTin;uniform float uSz,uGr,uHit,uBurn,uMag;varying vec4 vC;varying vec3 vB,vBn;varying float vS,vLn;',fc:FF}));coat.castShadow=false}
 const F={root,B,u,mesh,far,coat,mat,sk,lod(D){const n=D<(o.lod||34)*(o.size||1);mesh.visible=n||!far;if(far)far.visible=!n;if(coat)coat.visible=D<(o.lod||34)*.55*(o.size||1)},dispose(){root.removeFromParent();mat.dispose();coat?.material.dispose();sk.dispose()}};F.lod(0);return F}
const LAY=16;
/* the hair leaves along the skin and falls back and down */const FV=`vB=position;vBn=normal;vC=aC;vS=aS;vLn=aL;{float l=uFur*aL;vec3 fl=normalize(vec3(0.,-.55,1.)-normal*dot(normal,vec3(0.,-.55,1.))*.8+1e-4);vec3 q=normal*l*aS*.8+fl*l*aS*aS*1.0;
#ifdef USE_SKINNING
transformed+=q;
{vec4 sv=bindMatrix*vec4(transformed,1.);vec4 s_=boneMatX*sv*skinWeight.x+boneMatY*sv*skinWeight.y+boneMatZ*sv*skinWeight.z+boneMatW*sv*skinWeight.w;vWP=(modelMatrix*bindMatrixInverse*s_).xyz;}
#endif
}`;
const FF=`if(vLn<.04)discard;vec3 q=vB*uGr*62.,n=normalize(vBn);q+=(vn(vB.xy*21.*uGr+vB.z*17.*uGr)-.5)*2.6;vec3 i=floor(q),f=fract(q)-.5;float id=h21(i.xy+i.z*37.7),id2=h21(i.yz+i.x*21.3+5.);f-=n*dot(f,n);f+=(vec3(id,id2,fract(id*7.7))-.5)*.35;float len=.45+.55*id2;float t=vS/len;if(t>1.||length(f)>.56*(1.-t*.80))discard;
 vec3 c=vC.rgb*vC.rgb*uTin;float cl=vn(vB.xy*9.*uGr+vB.z*7.*uGr);c*=(.26+1.05*t)*(.72+.5*id)*(.75+.5*cl);c*=mix(.4,1.,vC.a);vec3 wn=normalize(vWN),V=normalize(cameraPosition-vWP);float rim=pow(clamp(1.-abs(dot(wn,V)),0.,1.),2.5);gE+=c*(rim*1.2+.13)*uMid+uHit*(vec3(.9,.25,.12)*(.12+rim)*2.)+uMag*vec3(.05,.62,.18)*(rim*.55+.004)*t;gN=(vec3(id,id2,fract(id*5.3))-.5)*.75;gR=.62;if(uBurn>0.&&fbm(vB.xy*3.*uGr+vB.z*2.7*uGr)<uBurn+.05)discard;diffuseColor.rgb=c;`;

/* ---- an aura: the same body once more, a little larger, seen from behind, so that only what stands out round it shows; green fire that runs upwards ---- */
const auraU={uT:{value:0}};export const burnOn=dt=>{auraU.uT.value+=dt};
/** q: what make() gave back. w: how far it reaches in metres. Gives back the mesh; its uA says how strong it is */
const soft=new WeakMap();/** the same shape with one normal at each place, or the shell would tear open along every edge */
function closed(g){let n=soft.get(g);if(n)return n;const p=g.attributes.position,q=g.attributes.normal,M=new Map(),N=p.count,at=new Int32Array(N),S=[];for(let i=0;i<N;i++){const k=Math.round(p.getX(i)*400)+','+Math.round(p.getY(i)*400)+','+Math.round(p.getZ(i)*400);let j=M.get(k);if(j===undefined){j=S.length/3;M.set(k,j);S.push(0,0,0)}at[i]=j;S[j*3]+=q.getX(i);S[j*3+1]+=q.getY(i);S[j*3+2]+=q.getZ(i)}const A=new Float32Array(N*3);for(let i=0;i<N;i++){const j=at[i]*3,l=Math.hypot(S[j],S[j+1],S[j+2]);if(l>1e-4)for(let c=0;c<3;c++)A[i*3+c]=S[j+c]/l;else{A[i*3]=q.getX(i);A[i*3+1]=q.getY(i);A[i*3+2]=q.getZ(i)}}
 n=new T.BufferGeometry();n.index=g.index;for(const k of['position','skinIndex','skinWeight'])n.setAttribute(k,g.attributes[k]);n.setAttribute('normal',new T.BufferAttribute(A,3));n.boundingSphere=g.boundingSphere;soft.set(g,n);return n}
export function aura(q,w=.2,geo){const u={uT:auraU.uT,uA:{value:0},uW:{value:w}},m=new T.SkinnedMesh(closed(geo||q.far?.geometry||q.mesh.geometry),new T.ShaderMaterial({uniforms:u,side:T.BackSide,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:`#include <common>
 #include <skinning_pars_vertex>
 uniform float uT,uW;varying vec3 vN,vP,vW;float hh(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){
 #include <skinbase_vertex>
 #include <beginnormal_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.);vec3 n=mat3(modelMatrix)*objectNormal;float l=length(n);n=l>1e-6?n/l:vec3(0.,1.,0.);float f=nn(w.xyz*(.55/uW)-vec3(0.,uT*3.2,0.));w.xyz+=n*uW*(.55+.75*f)+vec3(0.,1.,0.)*uW*1.5*f*f*smoothstep(-.3,.9,n.y);vW=w.xyz;vec4 p=viewMatrix*w;vP=p.xyz;vN=mat3(viewMatrix)*n;/* put further away along the line of sight: then the body always stands in front of it */gl_Position=projectionMatrix*vec4(p.xyz*(1.+uW*7./max(.5,length(p.xyz))),1.);}`,
 fragmentShader:`varying vec3 vN,vP,vW;uniform float uT,uA,uW;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float l=length(vN),e=l>1e-5?abs(dot(vN/l,normalize(vP))):0.;vec2 q=vec2(vW.x+vW.z,vW.y)/uW;float a=n(q*vec2(.7,.34)-vec2(0.,uT*2.6))*.6+n(q*vec2(1.7,.8)-vec2(0.,uT*4.4))*.4;float k=smoothstep(.0,.62,e)*smoothstep(.22,.72,a+e*.35);vec3 c=mix(vec3(.004,.10,.03),vec3(.02,.36,.10),k)*k+vec3(.10,.42,.17)*pow(k,5.)*.5;gl_FragColor=vec4(c*uA,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));q.root.add(m);m.bind(q.sk,q.mesh.bindMatrix);m.frustumCulled=false;m.renderOrder=6;m.userData.uA=u.uA;return m}
