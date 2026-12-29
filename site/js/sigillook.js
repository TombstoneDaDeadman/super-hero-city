// What Sigil's magic looks like: roots that break out of the street, the golden lotus, the seals on the ground, the gravity well,
// and copies of herself (alive, frozen, or as a spirit). The rules are in sigil.js.
import * as T from 'three';
import {clamp,lerp,RNG} from './util.js';
import {U,COMMON} from './shaders.js';
import {glow} from './runes.js';
const TM='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n',V3=T.Vector3;
const over={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
const inst=(g,n,k,N)=>{const a=new T.InstancedBufferAttribute(new Float32Array(N*k),k);g.setAttribute(n,a);return a};
// ---- roots ----
/** up to N roots. Each has a kind: 0 an arch from A to B, 1 a claw from A that bends towards B, 2 a coil round A with B = (radius, height, turns) */
export function roots(N=96){const S=30,Q=7,p=[],ix=[];for(let i=0;i<=S;i++)for(let j=0;j<=Q;j++){p.push(i/S,j/Q,0);if(i<S&&j<Q){const a=i*(Q+1)+j;ix.push(a,a+1,a+Q+1,a+1,a+Q+2,a+Q+1)}}
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);const A=inst(g,'iA',4,N),B=inst(g,'iB',4,N),C=inst(g,'iC',4,N);g.instanceCount=0;
 const u={uAge:{value:0},uOut:{value:0}},m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,...u},vertexShader:`attribute vec4 iA,iB,iC;uniform float uAge,uOut;varying vec3 vP,vN;varying vec3 vR;
 vec3 path(float t){vec3 a=iA.xyz,b=iB.xyz;float h=iC.x,s=iC.y;
  if(iA.w<.5){vec3 d=b-a,q=vec3(-d.z,0.,d.x);vec3 p=mix(a,b,t);p.y+=h*sin(3.1416*t)-.22*(1.-sin(3.1416*t));return p+q*(sin(t*8.+s)*.07+sin(t*19.+s*2.)*.022);}
  if(iA.w<1.5){vec3 d=b-a,q=vec3(-d.z,0.,d.x);float k=t*2.5;return a+d*(1.-cos(k))*.42+vec3(0.,h*sin(k*.86)-.2*(1.-t),0.)+q*sin(t*7.+s)*.10*t;}
  float an=s+t*b.z*6.2832,r=b.x*(1.+1.3*(1.-smoothstep(0.,.22,t)))*(1.+.10*sin(t*17.+s*3.));return a+vec3(cos(an)*r,t*b.y-.22*(1.-smoothstep(0.,.1,t)),sin(an)*r);}
 void main(){float gr=clamp((uAge-iC.z)/iC.w,0.,1.);gr=(1.-pow(1.-gr,3.))*(1.-uOut);float t=position.x*max(gr,.001),an=position.y*6.2832;vec3 T0=normalize(path(t+.006)-path(max(t-.006,0.))+vec3(0.,1e-5,0.)),X=normalize(cross(T0,vec3(.31,.9,.22))),Y=cross(T0,X);
  float tip=1.-position.x,w=iB.w*(.18+.82*pow(tip,.55))*step(.002,gr)*(1.+.22*sin(t*31.+iC.y)+.14*sin(an*3.+t*22.));if(position.x>.995)w=0.;vec3 n=X*cos(an)+Y*sin(an);vN=n;vP=path(t)+n*w;vR=vec3(t,position.y,tip);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
 fragmentShader:`${COMMON}varying vec3 vP,vN,vR;uniform float uOut;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);float r=vn(vec2(vR.y*17.,vR.x*26.))*.6+vn(vec2(vR.y*41.,vR.x*60.))*.4;
  float gz=vn(vec2(vR.y*34.+sin(vR.x*23.)*.8,vR.x*9.)),g2=vn(vec2(vR.y*34.+.7+sin(vR.x*23.)*.8,vR.x*9.));N=normalize(N+cross(N,vec3(.1,1.,.2))*(gz-g2)*1.1);vec3 b=mix(vec3(.022,.013,.010),vec3(.135,.080,.050),r*r*1.4)*(.45+.75*smoothstep(.25,.65,gz));vec3 am=mix(uMid,uHor,.5+.4*N.y)*(.65+.35*N.y);vec3 c=b*(am*1.25+uGlow*max(dot(N,uSun),0.)*(.5+1.9*uDay));
  float q=vn(vec2(vR.y*6.2832*1.1+sin(vR.x*19.)*.6,vR.x*13.));float v=1.-smoothstep(.0,.030,abs(q-.52));v+=.25*(1.-smoothstep(.0,.11,abs(q-.52)));float pu=.45+.55*sin(vR.x*17.-uTime*7.);
  c+=vec3(2.7,1.15,.20)*v*(.30+.8*pu*pu)*(.35+.65*vR.z)+vec3(.55,.24,.05)*pow(1.-vR.z,9.)+vec3(.30,.15,.05)*pow(1.-abs(dot(N,V)),3.)*.35;gl_FragColor=vec4(haze(c,vP),1.);${TM}}`}));m.frustumCulled=false;m.visible=false;
 let n=0;return{m,u,clear(){n=0;g.instanceCount=0},add(kind,a,b,w,h,seed,delay=0,T_=.45){if(n>=N)return;A.setXYZW(n,...a,kind);B.setXYZW(n,...b,w);C.setXYZW(n,h,seed,delay,T_);n++;g.instanceCount=n;A.needsUpdate=B.needsUpdate=C.needsUpdate=true},get n(){return n}}}
// ---- seals, painted once ----
const sheet=n=>{const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,n,n);g.translate(n/2,n/2);g.scale(n/2,n/2);g.strokeStyle=g.fillStyle='#fff';g.lineCap=g.lineJoin='round';return[c,g]},tex=c=>{const t=new T.CanvasTexture(c);t.anisotropy=8;return t};
let lotusT=null,treeT=null;
/** the lotus in its circle, as on her chest */
export function lotusTex(){if(lotusT)return lotusT;const [c,g]=sheet(1024),pe=(a,r0,r1,w)=>{const s=Math.sin(a),k=-Math.cos(a),X=(r,o)=>[s*r+k*o,k*r-s*o];g.beginPath();g.moveTo(...X(r0,0));g.quadraticCurveTo(...X((r0+r1)*.5,w),...X(r1,0));g.quadraticCurveTo(...X((r0+r1)*.5,-w),...X(r0,0));g.stroke()};
 g.lineWidth=.014;for(const r of[.955,.40])circ(g,r);g.lineWidth=.006;for(const r of[.91,.43])circ(g,r);g.lineWidth=.011;for(let i=0;i<8;i++)pe(i*Math.PI/4,.0,.40,.20);for(let i=0;i<16;i++)pe(i*Math.PI/8,.43,.91,.25);g.lineWidth=.005;for(let i=0;i<16;i++)pe((i+.5)*Math.PI/8,.43,.80,.12);for(let i=0;i<48;i++){const a=i*Math.PI/24,r=i%2?.932:.933;g.beginPath();g.arc(Math.sin(a)*r,Math.cos(a)*r,i%3?.006:.012,0,7);g.fill()}return lotusT=tex(c)}
const circ=(g,r)=>{g.beginPath();g.arc(0,0,r,0,7);g.stroke()};
/** the tree from her back, seen from above: cracks that branch outwards */
export function treeTex(){if(treeT)return treeT;const [c,g]=sheet(1024),R=RNG(71);const go=(x,y,a,l,w)=>{while(l>0){const s=.035,X=x+Math.cos(a)*s,Y=y+Math.sin(a)*s;if(X*X+Y*Y>.93)return;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();x=X;y=Y;l-=s;a+=R.r(-.36,.36);const o=Math.atan2(y,x);a+=Math.atan2(Math.sin(o-a),Math.cos(o-a))*.10;w*=.955;if(R.c(.27)&&w>.0032)go(x,y,a+R.r(.4,.85)*(R.c(.5)?1:-1),l*.8,w*.66)}};
 for(let i=0;i<11;i++)go(0,0,i/11*6.283+R.r(-.2,.2),1.1,.021);return treeT=tex(c)}
const flat=new T.PlaneGeometry(2,2);flat.rotateX(-Math.PI/2);
/** a seal that lies on the ground, radius 1. c1: glow, c2: the brightest lines; grows from the middle with uK */
export function seal(t,c1,c2){const u={uR:{value:t},uK:{value:0},uA:{value:0},uT:{value:0},uSp:{value:0},uC:{value:new V3(...c1)},uD:{value:new V3(...c2)}},m=new T.Mesh(flat,glow({uniforms:u,vertexShader:'varying vec2 vQ;void main(){vQ=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 vQ;uniform sampler2D uR;uniform float uK,uA,uT,uSp;uniform vec3 uC,uD;void main(){float r=length(vQ);if(r>1.)discard;float a=uT*uSp,c=cos(a),s=sin(a);vec2 q=vec2(vQ.x*c-vQ.y*s,vQ.y*c+vQ.x*s);float v=texture2D(uR,q*.5+.5).r,f=smoothstep(uK,uK-.18,r),w=.7+.3*sin(r*15.-uT*6.);vec3 o=mix(uC,uD,v*w)*v*w*f+uC*.11*smoothstep(1.,.1,r)*f+uD*.7*v*exp(-abs(r-uK)*14.)*step(uK,1.2);gl_FragColor=vec4(o*uA,1.);${TM}}`}));m.visible=false;m.renderOrder=6;m.frustumCulled=false;return{m,u}}
// ---- the lotus ----
export function lotus(){const W=8,L=14,p=[],ix=[];for(let i=0;i<=L;i++)for(let j=0;j<=W;j++){p.push(j/W*2-1,i/L,0);if(i<L&&j<W){const a=i*(W+1)+j;ix.push(a,a+1,a+W+1,a+1,a+W+2,a+W+1)}}
 const R=[[9,5.6,1.60,1.86,0],[9,4.7,1.40,1.42,.5],[8,3.6,1.15,.96,0],[7,2.4,.80,.55,.5]],n=R.reduce((s,r)=>s+r[0],0),g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);const A=inst(g,'iA',4,n),D=inst(g,'iD',1,n);let k=0;R.forEach(([c,l,w,o,h],r)=>{for(let i=0;i<c;i++){A.setXYZW(k,(i+h)/c*6.2832,l,w,o);D.setX(k,(3-r)*.07);k++}});g.instanceCount=n;
 const u={uO:{value:0},uA:{value:0}},m=new T.Mesh(g,new T.ShaderMaterial({...over,uniforms:{...U,...u},vertexShader:`attribute vec4 iA;attribute float iD;uniform float uO;varying vec3 vP,vI;void main(){float o=clamp((uO-iD)*1.28,0.,1.25),th=mix(.05,iA.w,o),b=mix(-.35,.42-.75*(1.-min(o,1.)),min(o,1.));b=abs(b)<.02?.02:b;float v=position.y,x=position.x,a=th*.72;float r=iA.y*(cos(a)-cos(a+b*v))/b+.25,y=iA.y*(sin(a+b*v)-sin(a))/b;float w=iA.z*pow(v+.02,.62)*pow(1.-v,.52)*1.42,an=a+b*v,cu=x*x*w*.34;r-=cos(an)*cu;y+=sin(an)*cu;float c=cos(iA.x),s=sin(iA.x);vec3 q=vec3(c*r-s*x*w,y,s*r+c*x*w);q.y*=min(1.,uO*4.);vec4 P=modelMatrix*vec4(q,1.);vP=P.xyz;vI=vec3(x,v,iA.w);gl_Position=projectionMatrix*viewMatrix*P;}`,
 fragmentShader:`${COMMON}varying vec3 vP,vI;uniform float uA;void main(){vec3 N=normalize(cross(dFdx(vP),dFdy(vP))+vec3(0.,1e-7,0.)),V=normalize(cameraPosition-vP);float f=1.-abs(dot(N,V)),v=vI.y,x=abs(vI.x);float ve=1.-smoothstep(.0,.09,abs(fract(vI.x*3.5+.5)-.5))*1.;ve*=(1.-v)*.8;float ed=smoothstep(.80,1.,x);float gl=.8+.2*sin(v*9.-uTime*5.+vI.z*3.);
  vec3 c=mix(vec3(1.5,.36,.95),vec3(1.65,.70,.10),smoothstep(.05,.55,v))*(.35+.5*v)*gl;c+=vec3(2.6,1.45,.42)*(ed*.75+pow(f,2.2)*.55+ve*.35)+vec3(3.,2.1,1.)*smoothstep(.86,1.,v)*.6;float al=(.34+.22*v+.38*ed+.25*f*f)*uA;gl_FragColor=vec4(c*.46,1.);${TM}gl_FragColor=vec4(gl_FragColor.rgb*uA*(.55+.45*al),clamp(al,0.,.9));}`}));m.frustumCulled=false;m.visible=false;m.renderOrder=7;return{m,u}}
// ---- the gravity well ----
export function well(){const G=new T.Group(),u={uT:{value:0},uA:{value:0}},vs='varying vec3 vN,vP,vO;void main(){vO=position;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}',NO='float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
 const s=new T.Mesh(new T.SphereGeometry(1,40,26),new T.ShaderMaterial({...over,side:T.FrontSide,uniforms:u,vertexShader:vs,fragmentShader:`varying vec3 vN,vP,vO;uniform float uT,uA;void main(){float d=abs(dot(normalize(vN),normalize(vP))),f=1.-d;float core=smoothstep(.35,.95,d);vec3 c=vec3(1.0,.42,2.6)*pow(f,2.)*1.5+vec3(3.2,1.7,.5)*smoothstep(.72,.93,f)*(1.-smoothstep(.93,1.,f))*.9;gl_FragColor=vec4(c,1.);${TM}gl_FragColor=vec4(gl_FragColor.rgb*uA,(core*.94+f*f*.25)*uA);}`}));
 const r=new T.Mesh(new T.RingGeometry(.9,3.4,72,6),glow({uniforms:u,vertexShader:vs,fragmentShader:`varying vec3 vN,vP,vO;uniform float uT,uA;${NO}void main(){float r=length(vO.xy),a=atan(vO.y,vO.x),k=a+5.2/(r+.3)+uT*3.2;vec2 q=vec2(cos(k),sin(k))*r;float w=n(q*2.1)*.6+n(q*5.3+uT)*.4;float e=smoothstep(.9,1.15,r)*smoothstep(3.4,1.5,r);vec3 c=mix(vec3(2.6,1.25,.30),vec3(.75,.30,2.3),smoothstep(1.1,2.5,r))*smoothstep(.38,.8,w)*e*1.25;gl_FragColor=vec4(c*uA,1.);${TM}}`}));
 r.rotation.x=1.18;const r2=r.clone();r2.rotation.set(1.9,.75,0);r2.scale.setScalar(.72);for(const m of[s,r,r2]){m.frustumCulled=false;m.renderOrder=m===s?7:8;G.add(m)}G.visible=false;return{m:G,s,r,r2,u}}
// ---- copies of herself ----
/** light without a body */
const ghostU={uT:{value:0},uA:{value:1}};const ghostM=new T.ShaderMaterial({transparent:true,depthWrite:true,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:ghostU,vertexShader:`#include <common>
 #include <skinning_pars_vertex>
 varying vec3 vN,vP,vW;void main(){
 #include <skinbase_vertex>
 #include <beginnormal_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.);vW=w.xyz;vec4 p=viewMatrix*w;vP=p.xyz;vN=normalMatrix*objectNormal;gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec3 vN,vP,vW;uniform float uT,uA;void main(){float l=length(vN);float f=1.-abs(dot(l>1e-5?vN/l:vec3(0.,0.,1.),normalize(vP)));float b=.75+.25*sin(vW.y*22.-uT*7.);vec3 c=vec3(.22,.13,.62)*(.35+.4*b)+vec3(1.1,.62,2.7)*pow(f,1.7)*b+vec3(3.,1.6,.45)*pow(f,5.);gl_FragColor=vec4(c,1.);${TM}gl_FragColor=vec4(gl_FragColor.rgb*uA,(.30+.45*f)*uA);}`});
export const ghost=ghostU;
/** a second picture of a figure that is drawn anyway. how: 'live' moves with it, 'frozen' keeps the pose of the moment, 'spirit' is made of light */
export class Twin{constructor(how='live',mat=null){this.how=how;this.mat=mat;this.g=new T.Group();this.g.matrixAutoUpdate=false;this.g.visible=false;this.key='';this.L=[];this.M=new T.Matrix4()}
 /** roots: the groups the figure hangs in */
 take(roots){this.cl={};const src=[];for(const r of roots){r.updateMatrixWorld(true);r.traverse(o=>{if(o.isMesh&&o.geometry){src.push(o);this.cl[o.uuid]=r!==roots[0]}})}const key=src.map(o=>o.uuid).join();if(key!==this.key){this.key=key;for(const q of this.L)if(q.own)q.m.geometry.dispose();this.g.clear();this.L=src.map(o=>{const fz=this.how==='frozen',mat=this.mat||(this.how==='spirit'?ghostM:o.material);let m,sk=null,own=false,geo=o.geometry;
    if(fz&&!o.isSkinnedMesh&&o.geometry.attributes.position.version>1){/* cloth: its shape is computed anew every frame */geo=o.geometry.clone();own=true}
    if(o.isSkinnedMesh){m=new T.SkinnedMesh(geo,mat);m.bindMode='detached';sk=fz?new T.Skeleton(o.skeleton.bones,o.skeleton.boneInverses):o.skeleton;m.bind(sk,o.bindMatrix);if(fz){sk.fix=()=>T.Skeleton.prototype.update.call(sk);sk.update=()=>{}}}else m=new T.Mesh(geo,mat);
    m.frustumCulled=false;m.matrixAutoUpdate=false;m.receiveShadow=true;m.castShadow=false;m.renderOrder=this.how==='spirit'?6:0;this.g.add(m);return{o,m,sk,own,W:new T.Matrix4()}})}
  if(this.how==='frozen')for(const q of this.L){q.sk?.fix();q.W.copy(q.o.matrixWorld);if(q.own)for(const k of['position','normal']){const a=q.m.geometry.attributes[k];a.array.set(q.o.geometry.attributes[k].array);a.needsUpdate=true}}
  this.g.visible=true;return this}
 /** move it: M takes the place of the original to the place of the copy */
 put(M){this.M.copy(M);for(const q of this.L){q.m.visible=this.cl[q.o.uuid]/* her coat hides itself when she is not to be seen: spirit, first person */||q.o.visible&&(q.o.parent?.visible??true);q.m.matrix.multiplyMatrices(M,q.sk?q.o.bindMatrix:this.how==='frozen'?q.W:q.o.matrixWorld);q.m.matrixWorldNeedsUpdate=true}}
 hide(){this.g.visible=false}}
const a_=new T.Matrix4(),b_=new T.Matrix4(),c_=new T.Matrix4();
/** from somebody at p, facing f, to q, facing h */
export function shift(o,px,py,pz,f,qx,qy,qz,h,s=1){return o.makeTranslation(qx,qy,qz).multiply(a_.makeRotationY(f-h)).multiply(b_.makeScale(s,s,s)).multiply(c_.makeTranslation(-px,-py,-pz))}
