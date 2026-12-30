// Hela as Triune's design sheet shows her: a dark hood and mantle, a gathered bodice, bare arms wound with thongs, long gloves, a slit skirt, tall boots, white hair out of the hood,
// black marks on a pale face. Built like the other detailed heroes: hero() gives {root, J, coat} for player.js, throne() the same woman seated on her throne in Niflheim.
import * as T from 'three';
import {patch} from './shaders.js';
import {pic,geo,un,rig,skinned,skin} from './powerhero.js';
import {pl} from './player.js';
import {Coat} from './coat.js';
import {clamp,lerp} from './util.js';
const END=`float rim=pow(clamp(1.-abs(dot(N,V)),0.,1.),3.);gE+=c*(.16*uMid+.08*uNight)+(c*.8+vec3(.006,.010,.020))*rim*(.35+.5*uMid);diffuseColor.rgb=c;`;
// black-blue cloth and worn leather; s: how light the fold is
const STUFF=`vec3 cloth(float s,vec2 q){return mix(vec3(.0045,.0055,.0085),vec3(.024,.030,.047),clamp(s,0.,1.))*(.80+.40*vn(q*vec2(210.,230.)));}vec3 hide(vec3 a,vec2 q){float n=vn(q*31.)*.6+vn(q*97.)*.4;return a*(.55+.9*n);}`;
const SKIN='vec3(.50,.365,.345)';
const body={...skin,vc:skin.vc.replace('aK>.5&&aK<1.5','aK>1.5&&aK<2.5'),fd:'uniform float uK;flat varying float vK;varying vec3 vB,vBn;'+STUFF,
 fc:`int k=int(vK+.5);vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.)N=-N;float x=-vB.x/uK,o=abs(x),y=728.-vB.y/uK,z=848.-vB.z/uK;float n=vn(vB.xy*vec2(60.,40.)+vB.z*47.);vec3 sk=${SKIN}*(.90+.20*n),c;float hx=max(length(vBn.xz),1e-4),cz=vBn.z/hx;float an=ang(vB.x,-vB.z);gR=.62;
 if(k==0){float e=z>848.?(o<8.?mix(226.,216.,o/8.):o<24.?mix(216.,201.,(o-8.)/16.):o<40.?mix(201.,194.,(o-24.)/16.):mix(194.,186.,clamp((o-40.)/14.,0.,1.))):mix(205.,186.,smoothstep(20.,54.,o));
   if(y<e-1.5){c=sk;/* the shadow between and under */c*=1.-.35*smoothstep(26.,4.,o)*smoothstep(200.,216.,y)*step(848.,z);{float w=.5+fwidth(y),d=min(abs(y-156.-(z-850.)*.10),abs(y-161.-(z-850.)*.16));d=min(d,z>850.&&y>162.&&y<202.?abs(o-mix(5.,30.,(y-164.)/36.)):9.);c=mix(c,vec3(.016,.014,.014),1.-smoothstep(w,w+.9,d));}gR=.5;gE+=c*vec3(1.,.55,.45)*.03*uDay;}
   else{float s=.42+.5*sin(y*.34+x*.045+1.3*sin(x*.055))*smoothstep(246.,262.,y)+.35*(n-.5);c=cloth(s,vB.xy);/* seams */float l=min(abs(o-mix(26.,18.,smoothstep(200.,290.,y))),abs(o-50.));c*=1.-.55*(1.-smoothstep(.4,1.2,l));c=mix(c,vec3(.075,.090,.13),(1.-smoothstep(.6,1.8,abs(y-e-1.)))*.6);gR=.7;}}
 else if(k==1){c=sk;if(y<207.)c=cloth(.3,vB.xy);else{/* thongs wound round the arm */float a_=(o-100.)*.45+(z-820.)*.25,w=.55+fwidth(y);float d=min(min(abs(y-214.-a_),abs(y-224.-a_)),min(abs(y-222.+a_),abs(y-234.+a_)));d=min(d,min(abs(y-247.),abs(y-251.5)));c=mix(c,vec3(.016,.014,.014),1.-smoothstep(w,w+.9,d));}gR=.5;gE+=c*vec3(1.,.55,.45)*.03*uDay;}
 else if(k==2){c=hide(vec3(.016,.021,.034),vB.zy+vB.x);float q=fract((y-z*-.30)/18.);c*=.65+.6*smoothstep(.0,.25,q);gR=.42;}
 else if(k==3){c=hide(vec3(.088,.070,.056),vB.zy+vB.x*.7);/* thongs, crossed over the thigh */float t=an*3.2,a=abs(fract((y*.034+t*.5))-.5),b=abs(fract((y*.034-t*.5))-.5);float l=1.-smoothstep(.028,.05,min(a,b));c=mix(c*(1.-.4*(1.-smoothstep(.04,.09,min(a,b)))),vec3(.026,.021,.018),l);gR=.55;}
 else if(k==4){c=hide(vec3(.050,.041,.035),vB.zy+vB.x*.7);c*=.8+.4*sin(y*.30+z*.10)*step(585.,y);if(vB.y<.024)c*=.4;gR=.40;}
 else if(k==5){c=hide(vec3(.060,.045,.034),vB.xy+vB.z);float l=min(abs(y-(300.-5.)),abs(y-305.5));c=mix(c,vec3(.15,.125,.095),(1.-smoothstep(.3,.9,l))*.7*step(.35,fract(an*26.)));gR=.45;}
 else if(k==6){c=vec3(.20,.185,.165)*(.55+.8*n);gM=.8;gR=.38;gE+=envCol(reflect(-V,N),.35)*c*.6;}
 else if(k==7){float s=.45+.45*sin(an*13.*sign(an)+.7*sin(abs(an)*4.+y*.006)+.15)+.3*(vn(vec2(an*22.,y*.02))-.5);c=cloth(s*mix(1.,.65,smoothstep(480.,620.,y)),vB.xy);if(!gl_FrontFacing)c*=.4;gR=.78;}
 else if(k==8){c=cloth(.40+.7*(vn(vec2(an*9.,y*.05))-.4),vB.xy);gR=.8;}
 else{c=vec3(.016,.014,.014);gR=.5;}
 `+END};
const head={vd:'attribute float aK;flat varying float vK;varying vec3 vB,vBn;',vc:'vB=position;vBn=normal;vK=aK;',fd:'uniform sampler2D uF;uniform float uK;flat varying float vK;varying vec3 vB,vBn;'+STUFF,
 fc:`int k=int(vK+.5);vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.)N=-N;float hx=max(length(vBn.xz),1e-4),cz=vBn.z/hx,cs=abs(vBn.x)/hx;vec2 f=vec2(-vB.x/uK,728.-vB.y/uK);float n=vn(vB.xy*60.+vB.z*50.);vec3 c;
 if(k==0){vec3 sk=${SKIN}*(.93+.14*n);c=texture2D(uF,clamp(vec2((f.x+31.)/62.,(f.y-62.)/88.),.004,.996)).rgb*vec3(1.05,.98,.97);float w=max(smoothstep(.80,.97,cs),step(.15,cz));if(f.y>139.)w=1.;c=mix(c,sk,w);if(f.y>143.)c*=.72;gR=.48;float ey=(1.-w)*smoothstep(4.6,2.2,length(vec2(abs(f.x)-13.6,(f.y-95.)*1.7)))*smoothstep(.22,.5,c.g);gE+=vec3(.70,.86,1.)*ey*(.16+.5*uNight)+c*vec3(1.,.55,.45)*.03*uDay;}
 else if(k==1){c=vec3(.30,.31,.33)*(.3+.6*vn(vec2(vB.x*230.,vB.y*20.)));gR=.8;}
 else{c=cloth(.42+.6*(vn(vec2(f.y*.10+vB.z*14.,vB.x*9.))-.4),vB.xy);if(!gl_FrontFacing||dot(vBn,vec3(vB.x*4.,0.,vB.z))<-.0)c*=.45;gR=.8;}
 `+END};
/** white hair, a dark line where one lock lies on the next */
const lock={vd:'attribute vec4 aL;varying vec4 vL;uniform vec3 uSw;uniform float uT;',vc:`vL=aL;float w_=aL.y*aL.y*.8;transformed+=(uSw+vec3(sin(uT*1.7+aL.z*19.),sin(uT*1.3+aL.z*31.)*.5,sin(uT*2.1+aL.z*11.))*(.008+.10*length(uSw)))*w_;vWP=(modelMatrix*vec4(transformed,1.)).xyz;`,
 fd:'varying vec4 vL;',fc:`vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.)N=-N;float x=vL.x,t=vL.y,r=vL.z*37.;float s=vn(vec2(x*3.4+r,t*2.2+r)),s2=vn(vec2(x*8.+r*3.,t*1.6+r));vec3 c=vec3(.70,.71,.74)*mix(.45,1.,smoothstep(.16,.62,s))*(.80+.32*s2);
 float ink=smoothstep(.52,.68,s2)*smoothstep(.45,.1,s)*.6;c=mix(c,vec3(.05,.054,.065),ink);float e=max(fwidth(x)*.8,.06);c=mix(c,vec3(.05,.054,.066),smoothstep(.84-e*1.6,.98-e*.6,abs(x))*.85);c*=mix(.35,1.,smoothstep(0.,.30,t));gR=.55;
 float sp=pow(clamp(1.-abs(dot(N,V)),0.,1.),2.);gE+=c*(.14*uMid+.05*uNight)+c*sp*(.10*uDay+.35*uMid);diffuseColor.rgb=c;`};
const cloakMat=()=>patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'coatHl',{vd:'attribute vec2 aU;attribute float aS;varying vec2 vU;varying float vS;',vc:'vU=aU;vS=aS;',fd:'varying vec2 vU;varying float vS;'+STUFF,
 fc:`vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.)N=-N;float a=1.-vU.x;float rag=.965-.05*vn(vec2(a*9.+vS*4.,3.))-.035*vn(vec2(a*31.+vS*9.,7.));if(vU.y>rag)discard;float s=.45+.42*sin(a*27.+vS+1.2*sin(a*6.+vU.y*2.))+.3*(vn(vec2(a*40.,vU.y*3.))-.5);vec3 c=cloth(s,vec2(a*1.4,vU.y*1.5));if(!gl_FrontFacing)c*=.45;gR=.82;${END}`});
/** where the cloak rests: side s, u from the edge at the shoulder to the middle of the back, v down to the hem */
function lie(s,u,v,o,K){const a=1-u,e=Math.pow(v,1.2),y0=170+12*a*a,x0=92*Math.sin(a*1.5708),z0=776+46*Math.pow(a,3),x1=170*Math.sin(a*1.5),z1=706+74*Math.pow(a,2.2),y1=668-22*a*a,f=Math.sin(a*13+s)*6*v;return o.set(s*lerp(x0,x1,e)*K,(728-lerp(y0,y1,v))*K,(848-lerp(z0,z1,e)-f)*K)}
class Cloak extends Coat{constructor(J,K,hair){super(J,{tab:[[160,90,90,810,96,770],[690,165,165,770,170,706]],top:170,slit:900,gap:0,close:12,fold:.016,hem:()=>668,mat:cloakMat});this.hair=hair;const M=12,N=8,o=new T.Vector3();
  for(let q=0;q<this.c;q++)for(let i=0;i<M;i++){lie(q<N?1:-1,(q%N)/(N-1),i/(M-1),o,K);const k=(q*M+i)*3;this.r[k]=o.x;this.r[k+1]=o.y-.98;this.r[k+2]=o.z}
  const r=this.r,d=(a,b)=>Math.hypot(r[a*3]-r[b*3],r[a*3+1]-r[b*3+1],r[a*3+2]-r[b*3+2]);for(let q=0;q<this.c;q++)for(let i=0;i<M;i++){const k=q*M+i;if(i)this.dv[k]=d(k,k-1);if(q%N)this.dh[k]=d(k,k-M)}
  const S=new Float32Array(this.mesh.geometry.attributes.position.count);S.fill(1);S.fill(-1,S.length/2);this.mesh.geometry.setAttribute('aS',new T.BufferAttribute(S,1));this.sw=new T.Vector3();this.sv=new T.Vector3();this.a=new T.Vector3();this.iq=new T.Quaternion()}
 step(dt,glide){super.step(dt,glide);if(dt<1e-4)return;const h=this.J.head,a=this.a;h.updateWorldMatrix(true,false);h.getWorldQuaternion(this.iq).invert();const sp=Math.hypot(pl.vx,pl.vy,pl.vz),f=Math.min(1,16/(sp||1))*.013;a.set(-pl.vx*f,-1-pl.vy*f,-pl.vz*f).applyQuaternion(this.iq);a.y+=1;a.multiplyScalar(.55);if(a.lengthSq()>.12)a.setLength(.35);a.z=clamp(a.z,-.10,.03);
  this.sv.addScaledVector(a.sub(this.sw),dt*70).multiplyScalar(Math.exp(-dt*7));this.sw.addScaledVector(this.sv,dt);if(this.sw.lengthSq()>.2)this.sw.setLength(.44);this.hair.uSw.value.copy(this.sw);this.hair.uT.value+=dt*(1+Math.min(sp,30)*.25)}}
async function make(){const D=await import('./helahero-data.js'),d=D.default,[gb,gs,gh,gl,ge,t]=await Promise.all([geo(d.body),geo(d.skirt),geo(d.head),geo(d.locks),geo(d.seat),pic(D.facePic)]),m=d.J,{root,J,bone}=rig(m,.12,.055,.12);
 gl.setAttribute('aL',new T.BufferAttribute(Float32Array.from(await un(d.locks.u,Int8Array),v=>v/100),4));gh.setAttribute('aK',new T.BufferAttribute(Float32Array.from(await un(d.head.k,Uint8Array)),1));
 const U={uK:{value:d.K},uGrip:J.grip},hair={uSw:{value:new T.Vector3()},uT:{value:0}},mat=patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'thHela',{...body,uniforms:U}),L=[skinned(gb,mat,root,bone),skinned(gs,mat,root,bone)];
 for(const [g,q] of[[gh,patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'thHelaHead',{...head,uniforms:{...U,uF:{value:t}}})],[gl,patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'thHelaHair',{...lock,uniforms:{...U,...hair}})]]){const e=new T.Mesh(g,q);e.position.set(-m.hd[0],-m.hd[1],-m.hd[2]);J.head.add(e);L.push(e)}
 for(const q of L){q.castShadow=q.receiveShadow=true;q.frustumCulled=false}J.eye=[.0375,(728-95)*d.K-m.hd[1],(848-890)*d.K-m.hd[2]];return{d,root,J,hair,skirt:L[1],seat:ge,mat}}
/** the figure for playing; the same {root, J} as every hero, plus the cloak */
export async function hero(){const {d,root,J,hair}=await make();return{root,J,coat:new Cloak(J,d.K,hair)}}
/** cloth that lies still, coloured like her dress: a grid of points P(u,v) */
export const drapeMat=()=>patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'hlDrape',{vd:'varying vec3 vB;',vc:'vB=position;',fd:'varying vec3 vB;'+STUFF,fc:`vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.)N=-N;vec3 c=cloth(.30+.45*N.y+.35*(vn(vB.xy*7.+vB.z*6.)-.5),vB.xy+vB.z);gR=.82;${END}`});
export function sheet(P,nu,nv){const p=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){p.push(...P(i/nu,j/nv));if(i&&j){const k=i*(nv+1)+j,w=nv+1;ix.push(k-w-1,k-1,k-w,k-1,k,k-w)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g}
/** she sits: hands on the arms of the throne. The floor under her feet is at y 0 of the group, she looks along -z, sizes as on the sheet. step(dt, t, yaw): yaw is where she looks, from straight ahead */
export async function throne(){const {d,root,J,hair,skirt,seat}=await make(),g=new T.Group(),mt=drapeMat();skirt.visible=false;root.position.y=-d.SEAT;g.add(root);const q=new T.Mesh(seat,mt);root.add(q);
 J.body.rotation.x=.05;for(const [l,s] of[[J.lr,1],[J.ll,-1]]){l.rotation.x=1.50;l.rotation.z=s*-.03;l.shin.rotation.x=-1.52}for(const [a,s] of[[J.ar,1],[J.al,-1]]){a.rotation.x=.62;a.rotation.z=s*.60;a.fore.rotation.x=.55;a.fore.rotation.z=s*-.05}J.grip.value=.25;
 // the cloak: from the shoulders over the arms of the throne and out over the floor on both sides
 for(const s of[1,-1]){const P=(u,v)=>{/* u: from the front edge to the back, v: from the shoulder outwards and down */const pt=[[.15,1.10,.06],[.30,.97,.10],[.42,.82,.08],[.52,.80,.06],[.66,.76,.05],[.76,.46,.05],[.90,.20,.03],[1.25,.07,.0],[2.0,.012,-.04]],k=v*(pt.length-1),i=Math.min(pt.length-2,k|0),f=k-i,e=f*f*(3-2*f),b=pt[i].map((a,j)=>lerp(a,pt[i+1][j],lerp(f,e,.3)));const wd=lerp(.26,.86,Math.pow(v,.8)),w=Math.sin(u*17+v*5+s)*.5+Math.sin(u*31-v*4)*.25;return[s*(b[0]+w*.07*v*(v>.55?1.3:.4)),Math.max(.008,b[1]+w*(v<.55?.012:.045)*Math.min(1,v*3)),b[2]+lerp(-wd*.55,wd,u)+(v>.8?(v-.8)*(u-.4)*1.5:0)]};const o=new T.Mesh(sheet(P,52,44),mt);g.add(o)}
 g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});const h0=J.head.rotation.clone();let y=0;return{g,J,root,step(dt,t,yaw){hair.uT.value+=dt;y+=(clamp(yaw,-.75,.75)-y)*(1-Math.exp(-dt*2.2));J.head.rotation.set(h0.x-.02+.012*Math.sin(t*.7),y,0);if(J.chest)J.chest.scale.setScalar(1+.010*Math.sin(t*1.25))}}}
