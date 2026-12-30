// Blackline's gadgets beside the smoke bomb and the explosive charge (heroes.js): a weighted net that opens in the air and pins a group to the
// ground, and two shock discs that jump from enemy to enemy and stun them. A disc that hits somebody under the net shocks everybody in it.
import * as T from 'three';
import * as Sfx from './sound.js';
import {clamp,lerp} from './util.js';
import {U,COMMON} from './shaders.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as W from './water.js';
import * as Li from './lightning.js';
import {scare} from './people.js';
import {hand,act as arms} from './figure.js';
import {proud} from './odin.js';
import {foes,hero,st,aimAt,lock,face as camDir} from './heroes.js';
const {pl}=K,V3=T.Vector3,rn=(a,b)=>a+Math.random()*(b-a),BLUE=[.7,2.1,5],DBLUE=[.35,1.1,2.8];
let hooks={rumble:()=>{},toast:()=>{}},clock=0;export function init(h){hooks={...hooks,...h}}
export const extra=new T.Group();
/** verb: the place in the control layout (heroes.js), cool: seconds until it can be thrown again */
export const GADGETS=[
 {id:'discs',name:'Shock discs',line:'Shock discs, they jump from enemy to enemy and stun',verb:'s1',cool:6},
 {id:'net',name:'Net',line:'Net, opens in the air and pins a group down',verb:'s4',cool:9}];
export const S={wait:{discs:0,net:0},net:null,discs:[],stun:new Map()};
const at=f=>[f.p.x,f.kind==='colossus'?clamp(pl.y+1,f.p.y+3,f.p.y+20):f.p.y+(f.eye||0),f.p.z];
const target=f=>!f.dead&&foes.includes(f)&&!f.quiet&&!/bomb|rift/.test(f.kind);
// ---- the net: a cloth of cords, computed point by point ----
const NR=4.3,CELL=.4,HOLD=6.5,PROUD=2.2,FADE=.7;
let kit=null;
const lit=`vec3 lit(vec3 b,vec3 N){return b*(mix(uMid,uHor,.5+.4*N.y)*1.15+uGlow*max(dot(N,uSun),0.)*(.5+1.9*uDay)+vec3(.10,.09,.08)*uNight);}`;
const TM='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** everything is made once, unseen */
export function prepare(){if(kit)return kit;const id=new Map(),P=[],n=Math.ceil(NR/CELL);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)if(i*i+j*j<=(NR/CELL)**2){id.set(i+','+j,P.length);P.push([i*CELL,j*CELL])}
 const E=[];for(const [k,a]of id){const [i,j]=k.split(',').map(Number);for(const [x,y]of[[1,0],[0,1]]){const b=id.get((i+x)+','+(j+y));if(b!=null)E.push([a,b,CELL,.011])}}
 /* a thicker rope round the edge, with weights on it */const rim=[...id].filter(([k])=>{const [i,j]=k.split(',').map(Number);return[[1,0],[-1,0],[0,1],[0,-1]].some(([x,y])=>!id.has((i+x)+','+(j+y)))}).map(q=>q[1]).sort((a,b)=>Math.atan2(P[a][1],P[a][0])-Math.atan2(P[b][1],P[b][0]));
 rim.forEach((a,k)=>{const b=rim[(k+1)%rim.length];E.push([a,b,Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1])*1.02,.021])});
 const N=P.length,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);const inst=(n,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(E.length*k),k);g.setAttribute(n,a);return a},A=inst('iA',3),C=inst('iB',3),D=inst('iW',1);A.setUsage(T.DynamicDrawUsage);C.setUsage(T.DynamicDrawUsage);E.forEach((e,i)=>D.setX(i,e[3]));g.instanceCount=E.length;
 const u={uPx:{value:900},uO:{value:1},uZ:{value:0}},m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:true,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{...U,...u},vertexShader:`attribute vec3 iA,iB;attribute float iW;uniform float uPx;varying vec3 vP,vS;varying vec4 vQ;void main(){vec3 d=iB-iA;float L=length(d);d=L>1e-4?d/L:vec3(1.,0.,0.);vec3 p=mix(iA,iB,position.x),e=cameraPosition-p;float D=max(length(e),.05);vec3 s=cross(d,e/D);float l=length(s);s=l>1e-3?s/l:vec3(0.,1.,0.);
  /* never thinner than a pixel, but fainter instead */float px=D*2./(projectionMatrix[1][1]*uPx),w=max(iW,px*.75);vQ=vec4(position.y,position.x*L,iW/w,step(.02,iW));vP=p+s*position.y*w;vS=s;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
 fragmentShader:`${COMMON}varying vec3 vP,vS;varying vec4 vQ;uniform float uO,uZ;${lit}void main(){float a=(.35+.65*vQ.z)*uO;if(a<.02)discard;vec3 V=normalize(cameraPosition-vP),N=normalize(vS*vQ.x*.9+V*.6+vec3(0.,.25,0.));float tw=.72+.28*sin(vQ.y*190.+vQ.x*2.6);vec3 b=mix(vec3(.40,.385,.35),vec3(.20,.20,.21),vQ.w)*mix(1.,tw,vQ.z);vec3 c=lit(b,N)*(1.-.35*vQ.x*vQ.x);
  float z=vn(vP.xz*5.+uTime*vec2(9.,-13.))*vn(vP.zy*7.-uTime*11.);c+=vec3(.6,2.,5.5)*uZ*(.10+1.6*z*z);gl_FragColor=vec4(haze(c,vP),1.);${TM}gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`}));m.frustumCulled=false;m.visible=false;m.renderOrder=5;extra.add(m);
 /* the weights: steel with a small blue light */const small=o=>new T.ShaderMaterial({uniforms:{...U,uB:{value:new V3(...o.b)},uE:{value:new V3(...o.e)},uK:{value:1}},vertexShader:`varying vec3 vP,vN,vO;void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
 vO=position;p=modelMatrix*p;vP=p.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`${COMMON}varying vec3 vP,vN,vO;uniform vec3 uB,uE;uniform float uK;${lit}void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP),R=reflect(-V,N);vec3 c=lit(uB,N)+skyCol(vec3(R.x,abs(R.y)+.02,R.z))*.16*(.3+.7*pow(1.-max(dot(N,V),0.),2.));float r=length(vO.xz);c+=uE*uK*(${o.glow});gl_FragColor=vec4(haze(c,vP),1.);${TM}}`});
 const wg=new T.CylinderGeometry(.052,.066,.10,10),we=rim.filter((_,i)=>i%3===0),wm=new T.InstancedMesh(wg,small({b:[.16,.17,.19],e:BLUE,glow:'smoothstep(.02,.012,abs(vO.y))*step(.03,r)*.8'}),we.length);wm.frustumCulled=false;wm.visible=false;wm.instanceMatrix.setUsage(T.DynamicDrawUsage);extra.add(wm);
 /* folded up, as it is thrown */const ball=new T.Mesh(new T.IcosahedronGeometry(.12,1),small({b:[.17,.17,.18],e:BLUE,glow:'smoothstep(.012,.0,abs(vO.y))*.9'}));ball.visible=false;ball.frustumCulled=false;extra.add(ball);
 /* a disc: a ring of steel with six curved teeth, blue light in the groove */const sh=new T.Shape(),R0=.155,TE=6;for(let i=0;i<=TE*8;i++){const q=i/8%1,a=i/(TE*8)*6.2832,r=R0+.05*Math.pow(q,1.7);sh[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}const h=new T.Path();h.absarc(0,0,.062,0,6.2832,true);sh.holes.push(h);const dg=new T.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:true,bevelThickness:.007,bevelSize:.009,bevelSegments:1,curveSegments:20});dg.translate(0,0,-.006);dg.rotateX(-Math.PI/2);
 const dm=small({b:[.045,.048,.055],e:BLUE,glow:'(smoothstep(.011,.004,abs(r-.112))+smoothstep(.016,.0,abs(r-.075))*.5)*1.3'}),blur=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:'varying vec2 vQ;void main(){vQ=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 vQ;void main(){float r=length(vQ)/.3;gl_FragColor=vec4(vec3(.25,.85,2.2)*(smoothstep(1.,.6,r)*smoothstep(.25,.65,r))*.55,1.);${TM}}`}),bg=new T.CircleGeometry(.3,28);bg.rotateX(-Math.PI/2);
 const discs=[0,1].map(()=>{const g=new T.Group(),a=new T.Mesh(dg,dm),b=new T.Mesh(bg,blur);a.scale.setScalar(1.15);a.frustumCulled=b.frustumCulled=false;b.renderOrder=7;g.add(a,b);g.visible=false;extra.add(g);return{g,a}});
 return kit={P,E,rim,we,N,A,C,u,m,wm,ball,discs,x:new Float32Array(N*3),o:new Float32Array(N*3),g:new Float32Array(N),ea:Uint16Array.from(E,e=>e[0]*3),eb:Uint16Array.from(E,e=>e[1]*3),el:Float32Array.from(E,e=>e[2]),ew:(()=>{const w=new Float32Array(N*3).fill(1);for(const i of rim)w[i*3]=.3;return w})(),edge:(()=>{const e=new Uint8Array(N);for(const i of rim)e[i]=1;return e})()}}
/** the hero is changed or set down elsewhere */
export function reset(){S.net=null;S.discs.length=0;S.stun.clear();for(const k in S.wait)S.wait[k]=0;if(kit)for(const m of[kit.m,kit.wm,kit.ball,...kit.discs.map(d=>d.g)])m.visible=false}
export function press(verb){const q=GADGETS.find(s=>s.verb===verb);if(!q)return false;use(q.id);return true}
export function use(id){const q=GADGETS.find(s=>s.id===id);if(!q||hero!=='vigil'||st.still||pl.ride||pl.up)return false;if(S.wait[id]>0){hooks.toast(q.name+(id==='net'?' is':' are')+' ready again in '+Math.ceil(S.wait[id])+' s.');return false}prepare();(id==='net'?throwNet:throwDiscs)();S.wait[id]=q.cool;return true}
const A=new V3(),MX=new T.Matrix4(),QT=new T.Quaternion(),ONE=new V3(1,1,1),UP=new V3(0,1,0);
const floor=(x,y,z)=>{let g=K.groundAt(x,z,y,K.solidsAt(x,z));if(K.wet(x,z))g=Math.max(g,W.waterY(x,z)-.12);return isFinite(g)&&g>-90?g:-90};
/** how much room an enemy takes under the net: foot, height, radius */
const LOW=/soldier|wolf|hunter|troll/;
function room(f,k=1){const s=f.kind==='soldier'?f.m.scale?.y||1:1;if(f.kind==='soldier')return[f.p.y,lerp(1.84,1.44,k)*s,.40*s];if(f.kind==='colossus')return[f.p.y,17,4.2];if(f.H)return[f.p.y,f.H*(LOW.test(f.kind)?lerp(1,.75,k):1),clamp(f.r||f.R,.4,3.4)];return[f.p.y-f.R*.7,f.R*1.4,f.R*.72]}
function throwNet(){const a=aimAt(34),d=camDir(),l=Math.hypot(d[0],d[2])||1;let f=a.f||(lock.f&&target(lock.f)&&lock.f.p.distanceTo(A.set(pl.x,pl.y,pl.z))<34?lock.f:null),x=a.x,y=a.y,z=a.z,top=-1e9;if(f&&!target(f))f=null;
 if(f){/* into the middle of those who stand together, and where they will be */let n=0,X=0,Y=0,Z=0;for(const q of foes)if(target(q)&&Math.hypot(q.p.x-f.p.x,q.p.z-f.p.z)<NR*1.25&&Math.abs(q.p.y-f.p.y)<6){top=Math.max(top,q.p.y+(q.eye||q.R*.5));if(Math.abs(q.p.y-f.p.y)>3)continue;n++;X+=q.p.x;Y+=q.p.y;Z+=q.p.z}if(n){x=X/n;y=Y/n;z=Z/n}else{x=f.p.x;y=f.p.y;z=f.p.z}}
 else if(!a.o||a.t>33){x=pl.x+d[0]/l*14;z=pl.z+d[2]/l*14;y=floor(x,pl.y+2,z);if(y<pl.y-30)y=pl.y-3}
 hand(1,A,.3);const X=x-A.x,Z=z-A.z,D=Math.hypot(X,Z)||.01,b=Math.min(.9,D*.3),ox=x-X/D*b,oz=z-Z/D*b,/* over their heads, over those who fly there too */oy=Math.max(y+3.7,Math.min(top+1.6,y+8)),t=clamp(D/26,.16,1.3),g=17;arms.throw_=.3;pl.face=Math.atan2(X,-Z);
 S.net={fly:t,t:0,p:A.clone(),v:new V3((ox-A.x)/t,(oy-A.y)/t+g*t/2,(oz-A.z)/t),to:new V3(x,y,z),from:new V3(ox,oy,oz),f,was:f?f.p.clone():null,g,held:new Map(),free:new Set(),end:HOLD,k:0,z:0};Sfx.cue('air',.4,1.1);hooks.rumble(.3,.4,120)}
function open(){const n=S.net,{P,x,o,edge}=kit,c=n.p;n.fly=0;n.t=0;n.k=0;kit.ball.visible=false;if(n.d)n.to.addScaledVector(n.d,.3);const d=A.set(n.to.x-c.x,n.to.y-c.y,n.to.z-c.z);if(d.length()<.5)d.set(0,-1,0);d.y-=1.2;const v=d.clone().normalize().multiplyScalar(9),w=d.normalize(),s=new V3().crossVectors(w,Math.abs(w.y)>.95?new V3(1,0,0):UP).normalize(),q=new V3().crossVectors(s,w),h=1/60;
 for(let i=0;i<kit.N;i++){const [a,b]=P[i],e=.10,j=i*3,k=(edge[i]?1:.96)*rn(.94,1.05)/.24;for(let r=0;r<3;r++){const K_=r===0?'x':r===1?'y':'z';x[j+r]=c[K_]+(s[K_]*a+q[K_]*b)*e;o[j+r]=x[j+r]-(v[K_]+(s[K_]*a+q[K_]*b)*k)*h}kit.g[i]=-1e3}
 /* house fronts round it, which cords cannot pass */n.walls=[];for(const [X,Z]of[[1,0],[-1,0],[0,1],[0,-1]]){const y=n.to.y+1.4,r=K.ray(c.x,Math.max(c.y,y),c.z,[X,0,Z],NR+2),q=r?.o;if(q&&!q.car&&q.y1-q.y0>3&&(X?q.z1-q.z0:q.x1-q.x0)>2.5)n.walls.push([X?0:2,X||Z,X?r.x-X*.06:r.z-Z*.06])}
 kit.u.uO.value=1;kit.u.uZ.value=0;kit.m.visible=kit.wm.visible=true;Sfx.at('air',c.x,c.y,c.z,.5,80,.7);Sfx.at('rubber',c.x,c.y,c.z,.3,60,.6);F.puff(c.x,c.y,c.z,{n:10,v:4,life:.3,size:.09,c:BLUE,a:1,add:1});scare(n.to.x,n.to.z,16,0,n.to.y);
 /* officers are caught like anybody else, and take it badly */let hits=0;hits=B.heard({kind:'net',x:n.to.x,y:n.to.y+1,z:n.to.z,R:3.2});if(hits)n.cops=hits}
/** one enemy is caught */
function take(f){const n=S.net,big=proud(f);/* one knot of the net stays on his head, so that it cannot slide off him */let kn=-1,best=1e9;const top=room(f)[0]+room(f)[1]*.6;for(let j=0;j<kit.N*3;j+=3){const d=Math.hypot(kit.x[j]-f.p.x,kit.x[j+2]-f.p.z)+(kit.x[j+1]<top?1:0)+(kit.edge[j/3]?.9:0);if(d<best&&![...n.held.values()].some(h=>h.kn===j)){best=d;kn=j}}
 n.held.set(f,{kn:best<3&&room(f)[1]<2.7?kn:-1,x:f.p.x,y:f.p.y,z:f.p.z,t:big?PROUD:99,big,vy:0});f.hit(1,'beam');const [y,h]=room(f);F.dust(f.p.x,y,f.p.z,.5);Sfx.at('hit0',f.p.x,y+1,f.p.z,.3,60,.8);hooks.rumble(.4,.4,120);if(n.held.size===1)st.shake=Math.max(st.shake,.12)}
function pin(f,h,dt){const drone=f.kind==='drone',fl=floor(h.x,h.y+.5,h.z)+(drone?f.R*.7:0);if(!h.big||drone){if(h.y>fl){h.vy-=22*dt;h.y=Math.max(fl,h.y+h.vy*dt);if(h.y<=fl&&h.vy<-3)F.dust(h.x,fl,h.z,.6)}else h.y=Math.max(h.y,Math.min(fl,h.y+.4))}
 if(f.kind!=='colossus'){f.p.set(h.x,h.y,h.z);f.air=false}f.v?.set(0,0,0);f.wind=0;f.t=Math.max(f.t||0,.45);f.rest=Math.max(f.rest||0,.4);if(LOW.test(f.kind)){/* a blow makes him flinch, not stand up */f.kneel=.12;f.stag=Math.min(f.stag||0,.06)}else f.stag=Math.max(f.stag||0,.22);if(drone&&f.home)f.home.set(h.x,Math.max(f.home.y,h.y),h.z)}
function stepNet(dt){const n=S.net;if(!n)return;const c=n.p;
 if(n.fly>0){/* it goes where he goes */if(n.f&&target(n.f)){A.subVectors(n.f.p,n.was);n.was.copy(n.f.p);if(A.length()<2){n.to.add(A);n.from.add(A);n.d=(n.d||new V3()).lerp(A.divideScalar(dt||1),.3)}const t=Math.max(n.fly,.06);n.v.set((n.from.x-c.x)/t,(n.from.y-c.y)/t+n.g*t/2,(n.from.z-c.z)/t);if(n.v.length()>60)n.v.setLength(60)}const o=[c.x,c.y,c.z],D=n.v.length()||1,d=[n.v.x/D,n.v.y/D,n.v.z/D],h=K.ray(...o,d,D*dt+.3),near=foes.some(f=>target(f)&&f.dist(c.x,c.y,c.z)<.8);c.addScaledVector(n.v,dt);n.v.y-=n.g*dt;n.fly-=dt;if(h){c.set(h.x+h.nx*.5,h.y+h.ny*.5,h.z+h.nz*.5);n.to.set(h.x+h.nx*1.6,h.y-1,h.z+h.nz*1.6)}const b=kit.ball;b.visible=true;b.position.copy(c);b.rotation.set(clock*13,clock*9,0);F.streak(o,[c.x,c.y,c.z],{w:.05,c:DBLUE,life:.16,a:.6});if(h||near||n.fly<=0)open();return}
 n.t+=dt;const {x,o,g,P,E,N,edge,we,ea,eb,el,ew}=kit,M=E.length,over=n.t>n.end;
 if(!over)for(const [f,h]of n.held){if(f.dead||!foes.includes(f)){n.held.delete(f);continue}h.t-=dt;if(h.t<=0){/* the strong ones tear themselves out */n.held.delete(f);n.free.add(f);const [y,H]=room(f);F.puff(f.p.x,y+Math.min(H*.6,6),f.p.z,{n:16,v:6,life:.5,size:.09,c:[.5,.48,.44],a:1,g:9,shape:1});Sfx.at('rubber',f.p.x,y,f.p.z,.4,80,.5);continue}pin(f,h,dt)}
 else if(!n.gone){n.gone=true;/* they throw it off */for(let i=0;i<N;i++){const j=i*3;o[j+1]=x[j+1]-rn(.02,.07);o[j]=x[j]-rn(-.03,.03);o[j+2]=x[j+2]-rn(-.03,.03)}n.held.clear()}
 /* who is near enough to touch it */let mx=0,mz=0,my=0;for(let i=0;i<N;i+=7){mx+=x[i*3];my+=x[i*3+1];mz+=x[i*3+2]}const k=Math.ceil(N/7);mx/=k;my/=k;mz/=k;n.c=[mx,my,mz];const L=[];if(!over)for(const f of foes)if(target(f)&&!n.free.has(f)&&Math.hypot(f.p.x-mx,f.p.z-mz)<NR+3.5){const q=n.held.get(f),[y,h,r]=room(f,q?q.k=Math.min(1,(q.k||0)+dt*3.5):0),s=q&&!q.big?1+.10*Math.max(0,Math.sin(clock*9+f.ph*3))*Math.max(0,Math.sin(clock*2.3+f.ph)):1,l=f.kind==='soldier'&&q?.24*q.k:0;L.push({f,q,x:f.p.x+Math.sin(f.yaw)*l,z:f.p.z-Math.cos(f.yaw)*l,a:y+Math.min(r,h/2),b:y+Math.max(h-r,h/2),c:h>2.6?-1e9:y+h*.62,r:r*s+.02,n:0})}
 const steps=clamp(Math.round(dt*60),1,4),h=dt/steps,busy=n.t<2.6||over||L.some(q=>q.q);
 if(n.t<4)for(let i=n.k=(n.k+1)%3;i<N;i+=3)g[i]=floor(x[i*3],x[i*3+1]+.7,x[i*3+2])+.02;if(n.t<=dt*1.5)for(let i=0;i<N;i++)g[i]=floor(x[i*3],x[i*3+1]+.7,x[i*3+2])+.02;
 if(busy)for(let s=0;s<steps;s++){const damp=Math.exp(-h*(n.t<.3?.6:1.5)),G=16*h*h,snug=n.held.size&&n.t>1.1&&!over;
  for(let i=0;i<N;i++){const j=i*3;for(let r=0;r<3;r++){const v=clamp((x[j+r]-o[j+r])*damp,-.7,.7);o[j+r]=x[j+r];x[j+r]+=v}x[j+1]-=edge[i]?G*1.35:G}
  if(snug)for(let i=0;i<N;i++){/* the weights draw it in round whoever is caught */const j=i*3;if(x[j+1]>g[i]+.25)continue;let e=1e9,c=null;for(const q of L)if(q.q){const D=Math.hypot(x[j]-q.x,x[j+2]-q.z)-q.r;if(D<e){e=D;c=q}}if(!c||e<.35)continue;const X=c.x-x[j],Z=c.z-x[j+2],l=Math.hypot(X,Z)||1,m=Math.min(1.7,(e-.35)*2.2)*h;x[j]+=X/l*m;x[j+2]+=Z/l*m;o[j]+=X/l*m;o[j+2]+=Z/l*m}
  const IT=n.t<1.1?12:8;for(let it=0;it<IT;it++){for(let e=0;e<M;e++){const i=ea[e],j=eb[e],len=el[e],X=x[j]-x[i],Y=x[j+1]-x[i+1],Z=x[j+2]-x[i+2],D2=X*X+Y*Y+Z*Z;if(D2<=len*len)continue;const D=Math.sqrt(D2),wa=ew[i],wb=ew[j],q=(D-len)/D/(wa+wb),p=q*wa,r=q*wb;x[i]+=X*p;x[i+1]+=Y*p;x[i+2]+=Z*p;x[j]-=X*r;x[j+1]-=Y*r;x[j+2]-=Z*r}
   /* bodies: the cords must not pass through them either, so their middles are looked at too */if(L.length&&it%4===3){for(const q of L)for(let e=0;e<M;e++){const i=ea[e],j=eb[e],X=(x[i]+x[j])/2-q.x,Z=(x[i+2]+x[j+2])/2-q.z,w=q.r+.03;if(X*X+Z*Z>w*w)continue;const my=(x[i+1]+x[j+1])/2,Y=my-clamp(my,q.a,q.b),D=Math.sqrt(X*X+Y*Y+Z*Z)||.001;if(D>=w)continue;const m=w/D-1;x[i]+=X*m;x[i+1]+=Y*m;x[i+2]+=Z*m;x[j]+=X*m;x[j+1]+=Y*m;x[j+2]+=Z*m}
    for(let i=0;i<N;i++){const j=i*3;for(const q of L){const X=x[j]-q.x,Z=x[j+2]-q.z,w=q.r+.03;if(X*X+Z*Z>w*w)continue;const y=clamp(x[j+1],q.a,q.b),Y=x[j+1]-y,D=Math.sqrt(X*X+Y*Y+Z*Z)||.001;if(D>=w)continue;/* only from above: a cord at his feet does not hold him */if(x[j+1]>q.c)q.n++;const m=w/D,k=Y>.1?.9:.5;x[j]=q.x+X*m;x[j+1]=y+Y*m;x[j+2]=q.z+Z*m;for(let r=0;r<3;r++)o[j+r]=lerp(o[j+r],x[j+r],k)}}}}
  for(const q of L)if(q.q?.kn>=0){const j=q.q.kn,m=1-Math.exp(-h*14);x[j]+=(q.x-x[j])*m;x[j+2]+=(q.z-x[j+2])*m;x[j+1]+=(q.b+q.r+.03-x[j+1])*m;for(let r=0;r<3;r++)o[j+r]=x[j+r]}
  for(let i=0;i<N;i++){const j=i*3;
   for(const [r,s,w]of n.walls)if((x[j+r]-w)*s>0){x[j+r]=w;o[j+r]=w}
   if(x[j+1]<g[i]){x[j+1]=g[i];o[j]=lerp(o[j],x[j],.75);o[j+1]=g[i];o[j+2]=lerp(o[j+2],x[j+2],.75);if(edge[i]&&!n.land){n.land=true;Sfx.at('metal',x[j],x[j+1],x[j+2],.22,60,1.5);F.dust(mx,g[i],mz,1)}}}}
 /* whoever is under it but not touched yet */if(n.t>.45&&n.t<n.end-1.4)for(const q of L)if(!q.q&&!q.n)for(let j=0;j<N*3;j+=3)if(x[j+1]>q.b&&Math.abs(x[j]-q.x)<.6&&Math.abs(x[j+2]-q.z)<.6){q.n=9;break}
 /* and whoever stands in the middle of it when it comes down: nobody slips through at the edge */if(n.t>.5&&n.t<1.1)for(const q of L)if(!q.q&&Math.hypot(q.x-mx,q.z-mz)<3.5&&q.a<my+2.5&&q.b>my-2.5)q.n=9;
 if(!over&&n.t<n.end-1.4)for(const q of L)if(!q.q&&q.n>0)take(q.f);
 /* the picture */const {A:a_,C:c_,u,m,wm}=kit,a=a_.array,b=c_.array;for(let e=0;e<E.length;e++){const i=E[e][0]*3,j=E[e][1]*3,q=e*3;for(let r=0;r<3;r++){a[q+r]=x[i+r];b[q+r]=x[j+r]}}a_.needsUpdate=c_.needsUpdate=true;we.forEach((i,k)=>{const j=i*3;MX.compose(A.set(x[j],x[j+1]+.05,x[j+2]),QT.setFromAxisAngle(UP,k),ONE);wm.setMatrixAt(k,MX)});wm.instanceMatrix.needsUpdate=true;
 u.uPx.value=innerHeight*Math.min(devicePixelRatio||1,1.5);n.z=Math.max(0,n.z-dt*.8);u.uZ.value=Math.min(1,n.z);if(n.z>.1&&n.held.size>1&&Math.random()<dt*16){const V=[...n.held.keys()],i=Math.floor(rn(0,V.length)),p=q=>{const [y,h]=room(q);return[q.p.x+rn(-.3,.3),y+h*rn(.5,1),q.p.z+rn(-.3,.3)]};Li.strike(p(V[i]),p(V[(i+1)%V.length]),{w:.012,br:1,life:.13,halo:.5})}
 if(over){u.uO.value=1-clamp((n.t-n.end)/FADE,0,1);wm.visible=u.uO.value>.5;if(u.uO.value<=0){S.net=null;m.visible=wm.visible=false}}else if(!n.held.size&&n.t>3.2)n.end=Math.min(n.end,n.t)}
export const netted=f=>!!S.net?.held.has(f);
// ---- the shock discs ----
const SPEED=40,JUMP=19,MOST=5,STUN=3;
function clearTo(p,m,R){const X=m[0]-p.x,Y=m[1]-p.y,Z=m[2]-p.z,D=Math.hypot(X,Y,Z)||1,h=K.ray(p.x,p.y,p.z,[X/D,Y/D,Z/D],D);return!h||h.t>D-R-.6}
/** the best one to jump to: near, in sight, and not one the other disc has had already */
function next(d,far){let b=1e9,r=null;for(const f of foes){if(!target(f)||f.kind==='getaway'||d.hits.has(f))continue;const m=at(f),D=Math.hypot(m[0]-d.p.x,m[1]-d.p.y,m[2]-d.p.z)-f.R;if(D>far)continue;const s=D+(S.discs.some(q=>q!==d&&(q.hits.has(f)||q.f===f))?30:0);if(s<b&&clearTo(d.p,m,f.R)){b=s;r=f}}return r}
function throwDiscs(){const a=aimAt(60);let f=a.f&&target(a.f)?a.f:lock.f&&target(lock.f)?lock.f:null;S.discs.length=0;arms.throw_=.3;const yaw=f?Math.atan2(f.p.x-pl.x,-(f.p.z-pl.z)):pl.yaw;pl.face=yaw;
 [1,-1].forEach((s,i)=>{const p=new V3();hand(s,p,.3);const c=f?at(f):[a.x,a.y,a.z],v=new V3(c[0]-p.x,c[1]-p.y,c[2]-p.z).normalize().applyAxisAngle(UP,(f?-.55:-.05)*s).multiplyScalar(SPEED);const d={i,p,v,f,free:!f,hits:new Set(),t:0,leg:0,n:0,walls:0,back:false};S.discs.push(d);if(i&&f){const g=S.discs[0];g.hits.add(f);const o=next({p:f.p.clone().setY(at(f)[1]),hits:new Set([f])},JUMP);g.hits.delete(f);if(o)d.f=o}});
 Sfx.cue('metal',.3,1.9);Sfx.cue('air',.35,1.5);hooks.rumble(.35,.5,130);scare(pl.x+Math.sin(yaw)*8,pl.z-Math.cos(yaw)*8,18,0,pl.y)}
/** electricity goes through him: he cannot move */
function shock(f,t){if(!target(f)&&!f.dead||f.kind==='jammer')return;const h=S.stun.get(f)||{x:f.p.x,y:f.p.y,z:f.p.z,z_:0};h.t=Math.max(h.t||0,proud(f)?.7:t);S.stun.set(f,h)}
function strike(d,f){const m=at(f),v=d.v.clone().normalize();d.hits.add(f);d.n++;f.hit(d.n>1?2:2.5,'disc');Sfx.at('arc',...m,.55,110,rn(.9,1.2));Sfx.at('metal',...m,.2,80,2.1);F.sparks(...m,.5);F.puff(...m,{n:16,v:6,life:.35,size:.09,c:BLUE,a:1,add:1,shape:2});F.puff(...m,{n:1,v:0,life:.12,size:1.5,c:DBLUE,a:.7,add:1});hooks.rumble(.5,.5,100);st.shake=Math.max(st.shake,.12);
 if(S.net?.held.has(f)){/* the net carries it to everybody in it */S.net.z=2;for(const q of[...S.net.held.keys()])if(q!==f){q.hit(1.5,'disc');shock(q,STUN)}}shock(f,STUN);
 d.f=d.n<MOST?next(d,JUMP):null;d.leg=0;if(d.f)Li.strike(m,at(d.f),{w:.014,br:2,life:.12,halo:.6});else d.back=true;
 /* off him to the side, then round towards the next */d.v.copy(v.multiplyScalar(-.35)).add(A.set(rn(-.5,.5),rn(.15,.45),rn(-.5,.5)));if(d.f){const c=at(d.f);d.v.normalize().add(A.set(c[0]-d.p.x,c[1]-d.p.y,c[2]-d.p.z).normalize().multiplyScalar(1.1))}d.v.setLength(SPEED)}
function stepDiscs(dt){for(let i=S.discs.length-1;i>=0;i--){const d=S.discs[i],p=d.p,k=kit.discs[d.i];d.t+=dt;d.leg+=dt;if(d.f&&(!target(d.f)||!foes.includes(d.f)))d.f=next(d,JUMP);if(!d.f&&!d.free)d.back=true;if(d.leg>1.5&&!d.back){d.back=true;d.f=null}
  const go=d.back?[pl.x,pl.y+1.15,pl.z]:d.f?at(d.f):null;if(go){A.set(go[0]-p.x,go[1]-p.y,go[2]-p.z);const D=A.length();if(d.back&&(D<1.3||d.t>9)){S.discs.splice(i,1);k.g.visible=false;if(D<4){Sfx.cue('metal',.2,2.3);hooks.rumble(.15,.35,70);arms.cast=Math.max(arms.cast,.12)}continue}
   const s=d.back?Math.max(SPEED,D*1.6):SPEED;d.v.normalize().lerp(A.normalize(),1-Math.exp(-dt*(7+d.leg*26))).setLength(s)}
  const o=[p.x,p.y,p.z],L=d.v.length()*dt,u=[d.v.x,d.v.y,d.v.z].map(q=>q/(d.v.length()||1)),h=d.back?null:K.ray(...o,u,L+.2);
  let f=null,t=h?h.t:L+.2;if(!d.back)for(const q of foes){if(!target(q)||d.hits.has(q))continue;for(let s=0;s<=t+.3;s+=.35)if(q.dist(o[0]+u[0]*s,o[1]+u[1]*s,o[2]+u[2]*s)<.35){t=s;f=q;break}}
  if(f){p.set(o[0]+u[0]*t,o[1]+u[1]*t,o[2]+u[2]*t);strike(d,f)}
  else if(h){p.set(h.x+h.nx*.12,h.y+h.ny*.12,h.z+h.nz*.12);const q=2*(d.v.x*h.nx+d.v.y*h.ny+d.v.z*h.nz);d.v.x-=q*h.nx;d.v.y-=q*h.ny;d.v.z-=q*h.nz;F.sparks(h.x,h.y,h.z,.5,[h.nx*4,h.ny*4+1,h.nz*4]);Sfx.at('metal',h.x,h.y,h.z,.3,80,1.7);if(++d.walls>3)d.back=true;else if(d.free){const n=next(d,JUMP);if(n){d.free=false;d.f=n;d.leg=0}}}
  else{p.set(o[0]+u[0]*L,o[1]+u[1]*L,o[2]+u[2]*L);if(d.free&&!d.back)B.heard({kind:'shot',o:new V3(...o),d:new V3(...u),t:L})}
  F.streak(o,[p.x,p.y,p.z],{w:.075,c:DBLUE,life:.2,a:.75});F.streak(o,[p.x,p.y,p.z],{w:.02,c:BLUE,life:.28,a:.9});const g=k.g;g.visible=true;g.position.copy(p);k.a.rotation.y=-d.t*46;g.rotation.set(clamp(-u[1],-.6,.6)*.6,0,.32*(d.i?-1:1))}
 for(const [f,h]of S.stun){h.t-=dt;if(f.dead||h.t<=0||!foes.includes(f)){S.stun.delete(f);continue}if(!S.net?.held.has(f)){const big=proud(f);if(!big&&f.kind!=='drone'){if(!f.air){f.p.x=h.x;f.p.z=h.z}else{h.x=f.p.x;h.z=f.p.z}h.y=f.p.y}else if(f.kind==='drone'){const g=floor(h.x,h.y+.5,h.z)+f.R*.8;h.y=Math.max(Math.min(h.y,Math.max(g,h.y)),h.y-dt*1.6,g);f.p.set(h.x+rn(-.05,.05),h.y,h.z+rn(-.05,.05))}if(f.v&&!f.air){f.v.x=f.v.z=0}f.stag=Math.max(f.stag||0,.22);f.wind=0;f.t=Math.max(f.t||0,.45);f.rest=Math.max(f.rest||0,.4)}
  if((h.z_-=dt)<0){h.z_=rn(.07,.2);const [y,H,r]=room(f),q=()=>{const a=rn(0,6.283);return[f.p.x+Math.cos(a)*r*.9,y+rn(.1,1)*Math.min(H*(f.kind==='soldier'?1.35:1),7),f.p.z+Math.sin(a)*r*.9]};if(Math.hypot(f.p.x-pl.x,f.p.z-pl.z)<60)Li.strike(q(),q(),{w:.010,br:1,life:.12,rough:.24,halo:.6});if(f.side)f.side=-f.side;if(Math.random()<.3)F.puff(...q(),{n:3,v:2.5,life:.3,size:.06,c:BLUE,a:1,add:1,shape:2})}}}
// ---- every frame ----
export function step(dt){clock+=dt;for(const k in S.wait)S.wait[k]=Math.max(0,S.wait[k]-dt);if(S.net?.c&&Math.hypot(S.net.c[0]-pl.x,S.net.c[2]-pl.z)>260){S.net=null;kit.m.visible=kit.wm.visible=false}stepNet(dt);if(S.discs.length||S.stun.size)stepDiscs(dt)}
