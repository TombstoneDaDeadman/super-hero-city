// Elastic Man as Triune's comic draws him: a sculpted body with the design sheet projected on it. What stretches is in elastic.js.
import * as T from 'three';
import {patch} from './shaders.js';
import {pic,geo,rig,skinned,skin} from './powerhero.js';
import {elastic} from './elastic.js';
const MAP=`vec2 fr=vec2(178.5-abs(vB.x)/uK,728.-vB.y/uK);float sx=848.-vB.z/uK;vec3 a=abs(vBn);float hx=max(length(vBn.xz),1e-4);float cs=clamp(a.x/hx,0.,1.),cz=vBn.z/hx;`;
// honeycomb and seams light up; gold stays metal; leather is black with a soft sheen
const END=`vec3 V=normalize(cameraPosition-vWP);float warm=clamp((c.r-c.b*1.6)*6.,0.,1.),hot=smoothstep(.22,.75,c.r)*warm;float go=warm*(1.-hot);gR=mix(.44,.32,go);gM=.75*go;c*=mix(1.25,1.1,warm);
 gE+=c*warm*(.10+.55*hot+(.25+1.2*hot)*uNight+uHeat*(1.1+2.2*hot))+envCol(reflect(-V,normalize(vWN)),.35)*c*go*.5;float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),3.);gE+=c*(.34*uMid+.10*uNight)+(c*.6+vec3(.012,.012,.013))*rim*(.35+.6*uMid);diffuseColor.rgb=c;`;
const fd=`uniform sampler2D uT,uTo;uniform float uK,uHeat;flat varying float vK;varying vec3 vB,vBn;vec3 tl(float x0,float w,vec2 p){return texture2D(uT,vec2((x0+clamp(p.x,1.,w-1.))/1437.,clamp(p.y/2124.,.001,.999))).rgb;}vec3 tr(float x0,vec2 p){return texture2D(uTo,vec2((x0+clamp(p.x,1.,479.))/960.,clamp(p.y/1716.,.001,.999))).rgb;}`;
const fc=MAP+`int k=int(vK+.5);float y=(fr.y-24.)*3.;vec3 c;
 if(k==0){vec3 f=tr(0.,vec2((fr.x-103.)*6.,(fr.y-118.)*6.)),b=tr(480.,vec2((1166.-abs(vB.x)/uK-1090.)*6.,(fr.y-118.)*6.));c=mix(f,b,step(0.,cz));if(fr.y<122.)c=vec3(.035);}
 else{vec3 f=cz>0.?tl(975.,462.,vec2((1166.-abs(vB.x)/uK-1016.)*3.,y)):tl(0.,525.,vec2((fr.x-8.)*3.,y)),s=tl(525.,450.,vec2((sx-775.)*3.,y));float ws=smoothstep(.62,.80,cs);if(vBn.x*vB.x<0.)ws*=k==3?1.:0.;if(k==2&&fr.y<452.)ws=0.;c=mix(f,s,ws);if(k==3&&vB.y<.022)c=vec3(.03);if(k==1)c=mix(c,vec3(.03),smoothstep(.09,.2,c.b)*step(c.r,.8));}
 `+END;
/* legs that lengthen: the thigh bone carries the stretch, the boot keeps its shape. An arm that elastic.js draws itself is folded away into the elbow */
const LONG=`if(aK>1.5&&abs(uLong.x-1.)>.001&&position.y<.175)transformed.y=.175-(.175-position.y)*uLong.y+(position.z-(-.02))*(position.x>0.?uLong.z:uLong.w);if(aK>.5&&aK<1.5&&position.y<uEl.y-.02&&(position.x>0.?uSev.x:uSev.y)>.5)transformed=vec3(sign(position.x)*uEl.x,uEl.y,uEl.z);
 #ifdef USE_SKINNING`;
const body={...skin,vd:skin.vd+'uniform vec4 uLong;uniform vec2 uSev;uniform vec3 uEl;',vc:skin.vc.replace('#ifdef USE_SKINNING',LONG),fd:fd+'uniform vec2 uCoil;',fc:'if(vK>1.5&&vB.y<uCoil.x&&vB.y>uCoil.y)discard;'+fc};
const face={vd:'varying vec3 vB,vBn;',vc:'vB=position;vBn=normal;',fd:'uniform sampler2D uT;uniform float uK;varying vec3 vB,vBn;vec3 tl(float x0,float w,vec2 p){return texture2D(uT,vec2((x0+clamp(p.x,2.,w-2.))/1624.,clamp(p.y/1024.,.002,.998))).rgb;}',
 fc:MAP+`float y=(fr.y-36.)*8.;vec3 f=tl(0.,784.,vec2((178.5-vB.x/uK-130.)*8.,y)),s=tl(784.,840.,vec2((sx-800.)*8.,y));
 float ws=max(smoothstep(.74,.92,cs),smoothstep(-.12,.1,cz))*(1.-smoothstep(862.,876.,sx));vec3 c=mix(f,s,ws),V=normalize(cameraPosition-vWP);gR=.52;gE+=c*vec3(1.,.42,.24)*(.035*uDay+.05*uMid)+c*(.16*uMid+.05*uNight);float rim=pow(clamp(1.-dot(normalize(vWN),V),0.,1.),3.);gE+=c*rim*.25*uMid;diffuseColor.rgb=c;`};
const hair={vd:'varying vec3 vB;',vc:'vB=position;',fd:'varying vec3 vB;',fc:`vec3 V=normalize(cameraPosition-vWP);float st=.55+.9*vn(vB.xy*vec2(330.,120.)+vB.z*210.);vec3 c=vec3(.070,.040,.024)*st;gR=.8;float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),2.5);gE+=c*rim*(.2+.5*uMid)+c*.10*uMid;diffuseColor.rgb=c;`};
/** build him; the same {root,J} as the stand-in, plus the part that stretches in the place of a cape */
export async function hero(){const D=await import('./stretchhero-data.js'),d=D.default,[gb,gh,gr,tb,tt,th]=await Promise.all([geo(d.body),geo(d.head),geo(d.hair),pic(D.bodyPic),pic(D.torsoPic),pic(D.headPic)]),m=d.J,{root,J,bone}=rig(m,.13,.045);
 root.updateMatrixWorld(true);J.wl=[J.ar,J.al].map((a,i)=>a.fore.worldToLocal(new T.Vector3((i?-1:1)*m.wr[0],.99,m.wr[2])));
 J.long={value:new T.Vector4(1,1,0,0)};J.cut={value:new T.Vector2()};/* between these heights his legs are springs, drawn by elastic.js */J.coil={value:new T.Vector2(-1,-1)};J.heat={value:0};const U={uK:{value:d.K},uGrip:J.grip,uHeat:J.heat,uT:{value:tb},uTo:{value:tt}},M=(k,o)=>patch(new T.MeshStandardMaterial(),k,o);
 const L=[skinned(gb,M('elBody',{...body,uniforms:{...U,uLong:J.long,uSev:J.cut,uCoil:J.coil,uEl:{value:new T.Vector3(...m.el)}}}),root,bone)];
 for(const [g,q] of[[gh,M('elHead',{...face,uniforms:{...U,uT:{value:th}}})],[gr,M('elHair',hair)]]){const e=new T.Mesh(g,q);e.position.set(-m.hd[0],-m.hd[1],-m.hd[2]);J.head.add(e);L.push(e)}
 for(const e of L)e.castShadow=e.receiveShadow=true;J.eye=[.0375,(728-93.5)*d.K-m.hd[1],(848-886)*d.K-m.hd[2]];
 /* loose hands for the ends of stretched arms: cut from the same body, wrist at the origin */
 const src=gb.attributes,ix=gb.index.array;J.fist=[1,-1].map(s=>{const map=new Map(),P=[],N=[],K=[],I=[],ok=i=>src.aK.array[i]===1&&src.position.array[i*3]*s>0&&src.position.array[i*3+1]<.985;for(let t=0;t<ix.length;t+=3)if(ok(ix[t])&&ok(ix[t+1])&&ok(ix[t+2]))for(let q=0;q<3;q++){const i=ix[t+q];if(!map.has(i)){map.set(i,P.length/3);for(let e=0;e<3;e++){P.push(src.position.array[i*3+e]);N.push(src.normal.array[i*3+e])}K.push(1)}I.push(map.get(i))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('aK',new T.Float32BufferAttribute(K,1));g.setIndex(I);const grip={value:0},e=new T.Mesh(g,M('elFist',{...skin,fd,fc:fc+'if(warm<.5){diffuseColor.rgb=min(diffuseColor.rgb,vec3(.045));gR=.5;gE*=.45;}',uniforms:{...U,uGrip:grip}}));e.position.set(-s*m.wr[0],-.99,-m.wr[2]);e.castShadow=true;e.frustumCulled=false;const h=new T.Group();h.add(e);h.userData.grip=grip;return h});
 return{root,J,coat:elastic}}
