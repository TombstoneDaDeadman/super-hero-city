// The powerhouse as Triune's comic draws him: a sculpted body with the design sheet projected on it, moved by the same joints as the stand-in.
import * as T from 'three';
import {patch} from './shaders.js';
export const un=async(s,A)=>{const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new A(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())};
export const pic=async s=>{const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),t=new T.Texture(await createImageBitmap(new Blob([b],{type:'image/jpeg'})));t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t};
export const geo=async d=>{const g=new T.BufferGeometry(),p=await un(d.p,Int16Array),n=await un(d.q,Int8Array);g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p,v=>v/16000),3));g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(n,v=>v/127),3));g.setIndex(new T.BufferAttribute(await un(d.i,Uint16Array),1));if(d.w){g.setAttribute('skinWeight',new T.BufferAttribute(await un(d.w,Uint8Array),4,true));g.setAttribute('skinIndex',new T.BufferAttribute(await un(d.j,Uint8Array),4));g.setAttribute('aK',new T.BufferAttribute(Float32Array.from(await un(d.k,Uint8Array)),1))}return g};
// where a point of the resting body lies in the pictures (pixels of the design sheet)
const MAP=`vec2 fr=vec2(180.-abs(vB.x)/uK*.5,728.-vB.y/uK*.5),sd=vec2(848.-vB.z/uK*.5,fr.y);vec3 a=abs(vBn);float hx=max(length(vBn.xz),1e-4);float cs=clamp(a.x/hx,0.,1.),cz=vBn.z/hx;`;
const LINE=`float bl=c.b-c.r;float core=smoothstep(.10,.32,bl)*smoothstep(.35,.7,c.b);`;
// fingers close round a grip or into a fist: they turn at the knuckles and once more half way (metres on the resting body)
const GRIP=`if(uGrip>.01&&aK>.5&&aK<1.5&&abs(position.x)>.304&&position.y<.892&&position.y>.6){vec2 q=vec2(abs(position.x),position.y);float a=1.45*uGrip*(1.-smoothstep(.822,.836,q.y)),s=sin(a),c=cos(a);vec2 o=vec2(.336,.830);q-=o;q=vec2(q.x*c+q.y*s,q.y*c-q.x*s)+o;a=1.35*uGrip*(1.-smoothstep(.874,.890,position.y));s=sin(a);c=cos(a);o=vec2(.344,.880);q-=o;q=vec2(q.x*c+q.y*s,q.y*c-q.x*s)+o;transformed.xy=vec2(q.x*sign(position.x),q.y);}`;
export const skin={vd:'uniform float uGrip;attribute float aK;flat varying float vK;varying vec3 vB,vBn;',vc:`
 vB=position;vBn=normal;vK=aK;
 `+GRIP+`
 #ifdef USE_SKINNING
 {vec4 sv=bindMatrix*vec4(transformed,1.);vec4 sk=boneMatX*sv*skinWeight.x+boneMatY*sv*skinWeight.y+boneMatZ*sv*skinWeight.z+boneMatW*sv*skinWeight.w;vWP=(modelMatrix*bindMatrixInverse*sk).xyz;}
 #endif
 `,fd:'uniform sampler2D uT;uniform float uK;flat varying float vK;varying vec3 vB,vBn;vec3 tl(float x0,float w,vec2 p){return texture2D(uT,vec2((x0+clamp(p.x,1.,w-1.))/1836.,clamp(p.y/2130.,.001,.999))).rgb;}',
 fc:MAP+`int k=int(vK+.5);vec3 V=normalize(cameraPosition-vWP);vec2 F=vec2((fr.x-8.)*3.,(fr.y-24.)*3.),S=vec2((sd.x-790.)*3.,F.y);if(k==3){F.y=S.y=min(F.y,(728.-.046/uK*.5-24.)*3.);}vec3 c;gR=.46;
 if(k==4){c=vec3(.36,.022,.026);gR=.62;}
 else if(k==5){c=vec3(.55,.56,.57);gR=.3;gM=.85;}
 else{bool leg=k==2||k==3;float ws=k==0||k==6?0.:smoothstep(.62,.80,cs);if(k==2)ws*=1.-smoothstep(.93,1.0,vB.y);bool bk=cz>.0&&!leg;
  vec3 f=bk?tl(1308.,528.,F):tl(0.,528.,F);vec3 s=leg?tl(918.,390.,S):tl(528.,390.,S);c=mix(f,s,ws);if(k==3&&vB.y<.036)c=vec3(.25,.02,.022)*(fract(atan(vBn.x,abs(vBn.z)+.001)*3.)<.85||vB.y>.02?1.:.5);}
 `+LINE+`float wh=smoothstep(.35,.6,min(c.r,min(c.g,c.b)));gR=mix(gR,.34,wh);if(k<4||k==6)gE+=c*core*(.35+1.5*uNight+.25*(1.-uDay));
 float rim=pow(clamp(1.-dot(normalize(vWN),V),0.,1.),3.);gE+=c*rim*uMid*.35;
 diffuseColor.rgb=c;`};
const head={vd:'varying vec3 vB,vBn;',vc:'vB=position;vBn=normal;',fd:'uniform sampler2D uT;uniform float uK;uniform vec3 uO;varying vec3 vB,vBn;vec3 tl(float x0,float w,vec2 p){return texture2D(uT,vec2((x0+clamp(p.x,2.,w-2.))/1928.,clamp(p.y/1040.,.002,.998))).rgb;}',
 fc:MAP+`float y=(fr.y-30.)*8.;vec3 f=tl(0.,544.,vec2((fr.x-116.)*8.,y)),s=tl(544.,840.,vec2((sd.x-800.)*8.,y)),b=tl(1384.,544.,vec2((48.5-abs(vB.x)/uK*.5)*8.,y));
 float ws=smoothstep(.66,.84,cs);vec3 c=mix(cz>0.?b:f,s,ws);`+LINE+`gR=.55;gE+=c*core*(.3+1.4*uNight);gE+=c*vec3(1.,.4,.2)*.03*uDay;diffuseColor.rgb=c;`};
const hair={vd:'varying vec3 vB;',vc:'vB=position;',fd:'varying vec3 vB;',fc:`float n=vn(vB.xy*420.+vB.z*300.);vec3 c=vec3(.012,.011,.010)*(.6+.9*n);gR=.9;diffuseColor.rgb=c;`};
/** the skeleton of a sculpted hero, resting as he stands on his design sheet: {root, J: the joints every pose moves, bone: list for the skin} */
export function rig(m,r1=.205,r3=.06,wide=.07){const root=new T.Group(),J={},v=a=>new T.Vector3(...a),grp=(par,p)=>{const g=new T.Group();g.position.copy(p);par.add(g);return g},B0=new T.Vector3(0,.98,0);J.body=grp(root,B0);J.head=grp(J.body,v(m.hd).sub(B0));
 const X=(p,s)=>v(p).multiply(new T.Vector3(s,1,1)),bone=[root,J.body];
 /* the sheet shows him with arms and legs a little apart; a fixed holder keeps part of that in every pose */
 const limb=(par,off,a,b,s,hold,r1,r2)=>{const h=grp(par,X(a,s).sub(off));h.rotation.z=s*hold;const u=grp(h,new T.Vector3());u.rotation.z=s*r1;root.updateMatrixWorld(true);const f=grp(u,u.worldToLocal(X(b,s)));f.rotation.x=r2;return[u,f]};
 for(const s of[1,-1]){const [a,f]=limb(J.body,B0,m.sh,m.el,s,wide,r1,.3);a.fore=f;J[s>0?'ar':'al']=a;bone.push(a,f)}
 for(const s of[1,-1]){const [a,f]=limb(root,new T.Vector3(),m.hip,m.kn,s,.045,r3,-.12);a.shin=f;J[s>0?'lr':'ll']=a;bone.push(a,f)}
 fine(m,root,J,bone);root.updateMatrixWorld(true);J.hand=.31;J.grip={value:0};return{root,J,bone}}
/** ankles and a chest that breathes: bones the sculpted skin was not made with, see refine() */
const ANKLE=.105;function fine(m,root,J,bone){root.updateMatrixWorld(true);const q=new T.Quaternion();for(const s of[1,-1]){const n=(s>0?J.lr:J.ll).shin,f=grp_(n,n.worldToLocal(new T.Vector3(s*(m.an[0]+.004),ANKLE,m.an[2]*.62)));f.quaternion.copy(n.getWorldQuaternion(q).invert());f.userData.q0=f.quaternion.clone();n.foot=f;bone.push(f)}J.chest=grp_(J.body,new T.Vector3(0,.33,.07));bone.push(J.chest)}
const grp_=(par,p)=>{const g=new T.Group();g.position.copy(p);par.add(g);return g};
/** hand the weight of the shoes to the ankles and that of the ribs to the chest */
function refine(g){if(g.userData.fine)return;g.userData.fine=1;const P=g.attributes.position.array,W=g.attributes.skinWeight.array,J=g.attributes.skinIndex.array,st=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
 for(let i=0,n=P.length/3;i<n;i++){const y=P[i*3+1];let from=-1,to=0,k=0;if(y<.16){k=1-st(.075,.145,y);from=7}else if(y>1.08&&y<1.52){k=st(1.08,1.26,y)*(1-st(1.40,1.52,y));from=1;to=12}if(k<.01)continue;
  for(let e=0;e<4;e++){const j=J[i*4+e],w=W[i*4+e];if(!w||j!==from&&!(from===7&&j===9))continue;const t=to||(j===7?10:11),mv=Math.round(w*k);if(!mv)continue;if(mv>=w){J[i*4+e]=t;continue}let f=-1;for(let q=0;q<4;q++)if(!W[i*4+q]){f=q;break}if(f<0)continue;J[i*4+f]=t;W[i*4+f]=mv;W[i*4+e]=w-mv;break}}}
/** a mesh that bends with the skeleton */
export function skinned(g,mat,root,bone){if(bone.length>12)refine(g);const sm=new T.SkinnedMesh(g,mat);root.add(sm);sm.updateMatrixWorld(true);sm.bind(new T.Skeleton(bone),sm.matrixWorld);sm.frustumCulled=false;return sm}
/** build him; gives back the same {root,J} the stand-in has, so every pose and power works on both */
export async function hero(){const D=(await import('./powerhero-data.js')),d=D.default,[gb,gh,gr,tb,th]=await Promise.all([geo(d.body),geo(d.head),geo(d.hair),pic(D.bodyPic),pic(D.headPic)]);
 const m=d.J,{root,J,bone}=rig(m);const M=(o,key,t)=>patch(new T.MeshStandardMaterial(),key,{...o,uniforms:{uGrip:J.grip,uT:{value:t},uK:{value:d.K}}});
 const sm=skinned(gb,M(skin,'phBody',tb),root,bone);const hs=[sm];
 for(const [g,q] of[[gh,M(head,'phHead',th)],[gr,M(hair,'phHair',th)]]){const e=new T.Mesh(g,q);e.position.set(-m.hd[0],-m.hd[1],-m.hd[2]);J.head.add(e);hs.push(e)}
 const cm=patch(new T.MeshStandardMaterial(),'phClasp',{vd:'varying vec3 vB;',vc:'vB=position;',fd:'varying vec3 vB;',fc:'float r=length(vB.xy);vec3 V=normalize(vWP-cameraPosition);vec3 c=vec3(.46,.47,.49)*(1.-.55*(1.-smoothstep(.0,.06,abs(r-.74))));gM=.8;gR=.32;gE+=envCol(reflect(V,normalize(vWN)),.3)*.35;diffuseColor.rgb=c;'});
 for(const s of[1,-1]){const e=new T.Mesh(new T.SphereGeometry(1,24,14),cm);e.scale.set(.028,.026,.012);e.position.set(s*m.cl[0],m.cl[1]-.98,m.cl[2]);e.rotation.set(-.35,s*-.32,0,'YXZ');J.body.add(e);hs.push(e)}
 for(const e of hs)e.castShadow=e.receiveShadow=true;J.eye=[.0425,Math.round(0)+(1416-147)*d.K-m.hd[1],(936-1012)*d.K-m.hd[2]];return{root,J}}
