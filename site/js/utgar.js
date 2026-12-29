// The Ut-Gar: horned, huge, with fire under the skin. Triune's picture of them (hero-reference/utgar-comic) on the body from the trailer.
// They bend at the same joints as every other figure, so march() in missions.js can walk them.
import * as T from 'three';
import {patch} from './shaders.js';
import {geo,pic,rig,skinned} from './powerhero.js';
const V3=T.Vector3,clock={value:0};let D=null,job=null;
/** seven horns on each side: two that carry, the others like flames that stand on them. Points in metres on the resting head, right side */
const HORNS=[{p:[[.045,.150,-.050],[.105,.200,-.050],[.190,.205,-.030],[.262,.165,-.020],[.312,.175,-.030],[.335,.250,-.035],[.322,.345,-.020],[.345,.435,-.005]],r:.047,n:26},
 {p:[[.118,.205,-.045],[.128,.290,-.050],[.160,.355,-.040],[.150,.430,-.020]],r:.026,n:14},{p:[[.200,.200,-.030],[.215,.285,-.020],[.198,.350,.0],[.222,.420,.015]],r:.022,n:12},{p:[[.280,.175,-.022],[.262,.255,-.030],[.285,.310,-.030]],r:.016,n:9},
 {p:[[.326,.225,-.034],[.385,.285,-.030],[.380,.350,-.020]],r:.015,n:9},{p:[[.045,.190,-.030],[.050,.265,-.035],[.030,.320,-.020],[.045,.380,-.005]],r:.019,n:12}];
function horns(seg){const P=[],N=[],I=[],H=[];for(const s of[1,-1])for(const h of HORNS){const c=new T.CatmullRomCurve3(h.p.map(p=>new V3(p[0]*s,p[1],p[2]))),n=h.n,f=c.computeFrenetFrames(n),b0=P.length/3,q=new V3(),k=new V3();for(let i=0;i<=n;i++){const u=i/n;c.getPointAt(u,q);const r=h.r*Math.pow(1-u,.72)*(1+.10*Math.sin(u*38))+.0012;for(let j=0;j<=seg;j++){const a=j/seg*6.2832,l=1+.14*Math.sin(a*3+u*9);k.copy(f.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i],Math.sin(a));P.push(q.x+k.x*r*l,q.y+k.y*r*l,q.z+k.z*r*l);N.push(k.x,k.y,k.z);H.push(u);if(i<n&&j<seg){const v=b0+i*(seg+1)+j;I.push(v,v+1,v+seg+1,v+1,v+seg+2,v+seg+1)}}}}return{P,N,I,H}}
/** the head with its horns in one shape */
function crown(g,hd,seg){const n=g.attributes.position.count,h=horns(seg),m=h.H.length,o=new T.BufferGeometry(),cat=(a,b,k)=>{const r=new Float32Array((n+m)*k);r.set(a);r.set(b,n*k);return r};for(let i=0;i<m;i++){h.P[i*3]+=hd[0];h.P[i*3+1]+=hd[1];h.P[i*3+2]+=hd[2]}
 o.setAttribute('position',new T.BufferAttribute(cat(g.attributes.position.array,h.P,3),3));o.setAttribute('normal',new T.BufferAttribute(cat(g.attributes.normal.array,h.N,3),3));o.setAttribute('aK',new T.BufferAttribute(cat(g.attributes.aK.array,new Array(m).fill(14),1),1));o.setAttribute('aHn',new T.BufferAttribute(cat(new Float32Array(n),h.H,1),1));o.setIndex([...g.index.array,...h.I.map(v=>v+n)]);return o}
/** fetch and unpack; the same promise for everybody who asks */
export const load=()=>job||=(async()=>{const M=await import('./utgar-data.js'),d=M.default,[bb,bh,mb,mh,t]=await Promise.all([geo(d.big[0]),geo(d.big[1]),geo(d.mid[0]),geo(d.mid[1]),pic(M.pic)]);
 // a cut-out of the picture: place in it, first pixel on the sheet, enlargement
 let fn='';for(const n in d.at){const[x,y,w,h,ox,oy,k]=d.at[n].map(v=>v.toFixed(1));fn+=`vec3 ${n}(vec2 p){vec2 q=clamp((p-vec2(${ox},${oy}))*${k},vec2(2.),vec2(${w},${h})-2.)+vec2(${x},${y});return texture2D(uT,q/vec2(${d.size.map(v=>v.toFixed(1))})).rgb;}\n`}
 return D={big:[bb,crown(bh,d.J.hd,12)],mid:[mb,crown(mh,d.J.hd,7)],J:d.J,K:d.K,t,fn}})().catch(e=>{job=null;throw e});
export const ready=()=>!!D;
const FD=`uniform sampler2D uT;uniform float uK,uHeat,uTt,uSd;varying float vK,vHn;varying vec3 vB,vBn;const float vSd=.5;`;
const FC=`int k=int(vK+.5);float ax=abs(vB.x)/uK;vec2 fr=vec2(181.-ax,728.-vB.y/uK);float fx=181.-vB.x/uK,bx=1165.+vB.x/uK,mx=1165.-ax,sx=840.-vB.z/uK;vec3 bn=normalize(vBn);float hx=max(length(bn.xz),1e-4),cs=clamp(abs(bn.x)/hx,0.,1.),cz=bn.z/hx;bool inner=bn.x*vB.x<0.;
 float nz=vn(vec2(vB.y*90.+vB.x*37.,vB.z*90.+vB.x*61.)),n2=vn(vec2(vB.y*24.+vB.x*13.,vB.z*24.));vec3 skin=vec3(.088,.062,.078)*(.55+.55*nz+.35*n2),c;float iron=0.;
 if(k==0){c=cz>0.?tB(vec2(bx,fr.y)):tF(vec2(fx,fr.y));vec3 s=skin;if(fr.y>320.&&fr.y<354.)s=vec3(.062,.042,.030)*(.6+.7*nz)*(1.+1.6*smoothstep(2.6,1.2,min(abs(fr.y-323.),abs(fr.y-350.))));else if(fr.y>308.&&fr.y<354.)s=vec3(.12,.020,.018)*(.5+.8*nz);c=mix(c,s,smoothstep(.80,.95,cs));if(fr.y<198.&&cz<0.)c=mix(c,skin,smoothstep(200.,190.,fr.y)*step(12.,ax));iron=.6;}
 else if(k==5){c=tF(vec2(fx,fr.y));c=mix(c,vec3(.10),smoothstep(.5,.9,cs));iron=1.;}
 else if(k==7){vec3 f=cz>0.?kB(vec2(bx,fr.y)):kF(vec2(fx,fr.y)),s=kS(vec2(sx,fr.y));c=mix(f,s,smoothstep(.62,.80,cs));float hi=max(c.r,max(c.g,c.b));c=mix(c,vec3(.05,.035,.03)*(.5+nz),smoothstep(.22,.40,hi)*step(400.,fr.y));if(!gl_FrontFacing)c*=.35;iron=.6;}
 else if(k==8){vec3 f=cz>0.?pB(vec2(mx,fr.y)):pF(fr),s=pS(vec2(sx,fr.y));c=mix(f,s,inner?0.:smoothstep(.55,.80,cs));vec3 up=vec3(.085,.085,.084)*(.45+.9*nz);c=mix(c,up,smoothstep(.55,.9,bn.y)*.8);iron=1.;}
 else if(k<=4){vec3 f=cz>0.?lB(vec2(mx,fr.y)):lF(fr),s=lS(vec2(sx,fr.y));c=mix(f,s,inner?0.:smoothstep(.60,.80,cs));if(k==3&&fr.y<560.&&(cz>-.2||inner))c=mix(c,skin*.8,smoothstep(575.,545.,fr.y));if(inner&&cs>.75)c=mix(c,skin,.8);iron=k==2?1.:0.;}
 else{vec3 fur=vec3(.24,.235,.225)*(.35+.9*vn(vec2(atan(vB.x,-(vB.z+.001))*46.,vB.y*9.)))*(.6+.6*nz);if(k==12){vec3 f=cz>0.?nB(vec2(mx,fr.y)):nF(fr),s=nS(vec2(sx,fr.y));c=mix(f,s,smoothstep(.50,.78,cs));if(inner)c=mix(c,vec3(.075,.045,.038)*(.5+nz),.65*cs);iron=.3;}
  else if(k==14){float rg=.5+.5*sin(vHn*46.+n2*5.);c=mix(vec3(.020,.016,.019),vec3(.075,.058,.062),rg*.6+nz*.4)*(.6+.6*n2);c=mix(c,vec3(.30,.07,.03),smoothstep(.72,1.,vHn)*.5);}else if(k==11){c=cz>.1?hB(vec2(bx,fr.y)):hF(vec2(fx,fr.y));c=mix(c,fur,cz>.1?smoothstep(.7,.95,cs)*.8:smoothstep(.45,.75,cs));if(c.r-c.b>.10)c=fur;}
  else{vec3 f=hF(vec2(fx,fr.y)),s=hS(vec2(sx,fr.y));c=mix(f,s,sx>866.?smoothstep(.72,.92,cs):0.);if(cz>.05||sx<862.)c=mix(skin*1.1,c,.15);if(fr.y>172.&&ax<22.)c=skin*.8;}}
 float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),hot=smoothstep(.22,.55,c.r-c.b*1.15)*step(c.g*1.25,c.r),fe=iron*(1.-smoothstep(.18,.42,(hi-lo)/(hi+.004)))*smoothstep(.012,.05,hi);
 float puls=.75+.25*sin(uTt*3.1+vB.y*5.+(uSd+vSd)*6.);vec3 V=normalize(cameraPosition-vWP);float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),3.);gR=mix(.60,.36,fe);gM=.55*fe;
 if(k!=8&&k!=14&&k!=10&&k!=7)c=mix(c,c*vec3(1.02,.74,.90)*.86,.8);
 /* the fire under the skin shows on chest and forearms */
 float ck=0.;if(k==0||k==1||k==3||k==4){vec2 cp=k==0?vec2(vB.x*9.,vB.y*7.):vec2(vB.y*9.,vB.z*16.+vB.x*8.);float wv=vn(cp*1.7)*1.3;float r1=1.-abs(vn(cp*vec2(1.9,.9)+wv)*2.-1.),r2=1.-abs(vn(cp*vec2(3.7,2.1)-wv+7.)*2.-1.);
  float arm=smoothstep(1.22,1.02,vB.y)*step(.24,abs(vB.x)),ch=k==0?smoothstep(.98,1.12,vB.y)*smoothstep(1.46,1.30,vB.y)*smoothstep(.2,.02,ax*uK)*step(cz,-.1):0.;float zone=max(arm*step(.80,vB.y),ch);ck=(smoothstep(.93,.995,r1)+.6*smoothstep(.94,1.,r2))*zone*smoothstep(.35,.75,vn(cp*.6+3.));gE+=vec3(1.1,.07,.02)*zone*smoothstep(.55,1.,r1)*.10*uHeat;}
 gE+=vec3(6.,1.05,.16)*ck*uHeat*(.7+.3*sin(uTt*2.3+vB.y*9.+(uSd+vSd)*6.));
 c*=1.+.45*(vSd-.5);gE+=c*vec3(7.,4.6,3.)*hot*uHeat*puls;gE+=envCol(reflect(-V,normalize(vWN)),.34)*c*fe*.8;
 if(k==10){vec2 e=vec2(ax-13.3,fr.y-124.3);gE+=vec3(9.,1.5,.15)*exp(-dot(e*vec2(.55,1.),e*vec2(.55,1.))*.42)*step(cz,0.)*uHeat;}
 gE+=c*(.16*uMid+.08*uNight)+(c*.9+vec3(.055,.010,.007))*rim*(.5+.5*uHeat);diffuseColor.rgb=c;`;
const free={big:[],mid:[]};
/** one of them. size 1 is a tall man; look: mid or big */
export function utgar(look='mid',size=1.15){const old=free[look].pop();if(old){old.scale.setScalar(size);old.userData.J.heat.value=1;return old}const{root,J,bone}=rig(D.J,.13,.055,.10),u={uHeat:{value:1},uTt:clock,uSd:{value:Math.random()},uT:{value:D.t},uK:{value:D.K}};
 const sk=`vB=position;vBn=normal;vK=aK;vHn=0.;\n#ifdef USE_SKINNING\n{vec4 sv=bindMatrix*vec4(transformed,1.);vec4 s_=boneMatX*sv*skinWeight.x+boneMatY*sv*skinWeight.y+boneMatZ*sv*skinWeight.z+boneMatW*sv*skinWeight.w;vWP=(modelMatrix*bindMatrixInverse*s_).xyz;}\n#else\nvHn=aHn;\n#endif\n`;
 const mt=key=>patch(new T.MeshStandardMaterial({side:T.DoubleSide}),key,{uniforms:u,vd:'attribute float aK;\n#ifndef USE_SKINNING\nattribute float aHn;\n#endif\nvarying float vK,vHn;varying vec3 vB,vBn;',vc:sk,fd:FD+D.fn,fc:FC});
 const b=skinned(D[look][0],mt('thUtB'),root,bone),h=new T.Mesh(D[look][1],mt('thUtH')),hd=D.J.hd;h.position.set(-hd[0],-hd[1],-hd[2]);J.head.add(h);for(const q of[b,h]){q.castShadow=q.receiveShadow=true;q.frustumCulled=false}
 J.heat=u.uHeat;const g=new T.Group();g.add(root);g.userData.J=J;g.userData.ut=look;g.scale.setScalar(size);return g}
/** give a body back, to be used again */
export function away(g){const k=g.userData.ut;if(!k)return false;g.removeFromParent();for(const o of[...g.userData.J.ar.fore.children])if(o.userData.held)o.removeFromParent();free[k].push(g);return true}
export function step(t){clock.value=t}
/** throw the spare bodies away when the mission is over, but keep the picture and the shapes */
export function rest(){for(const k in free){for(const g of free[k].splice(k==='big'?1:6))g.traverse(o=>{o.material?.dispose();o.skeleton?.dispose()})}}
