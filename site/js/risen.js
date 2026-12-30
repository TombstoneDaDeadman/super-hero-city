// Hela's dead: how they look and move. Every bone is one InstancedMesh, so forty of them cost a dozen draws. What they do is in hela.js.
// The shapes are made by herobake/sculpt_risen.py. The bone material here is also the reaper's.
import * as T from 'three';
import {patch} from './shaders.js';
import {un} from './powerhero.js';
import {clamp,lerp,smooth} from './util.js';
const TAU=Math.PI*2;
export const GEO={};let got=null;
export function unpack(){return got||=(async()=>{const D=(await import('./risen-data.js')).default;for(const k in D){const d=D[k],g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(Float32Array.from(await un(d.p,Int16Array),v=>v/16000),3));g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(await un(d.q,Int8Array),v=>v/127),3));g.setIndex(new T.BufferAttribute(await un(d.i,Uint16Array),1));
 const m=await un(d.k,Uint8Array),a=await un(d.a,Uint8Array),o=new Float32Array(d.n*2);for(let i=0;i<d.n;i++){o[i*2]=m[i];o[i*2+1]=a[i]/255}g.setAttribute('aM',new T.BufferAttribute(o,2));GEO[k]=g}return GEO})()}
/** bone, iron, cloth, wood, teeth, the light in the eyes, horn. aI: which one it is, how strongly it glows, how much flesh is left */
const BONE={vd:'attribute vec2 aM;varying vec2 vM;varying vec3 vB,vI;\n#ifdef USE_INSTANCING\nattribute vec3 aI;\n#else\nuniform vec3 uI;\n#endif\n',vc:'vM=aM;vB=position;\n#ifdef USE_INSTANCING\nvI=aI;\n#else\nvI=uI;\n#endif\n',fd:'varying vec2 vM;varying vec3 vB,vI;',
 fc:`int k=int(vM.x+.5);vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.)N=-N;float ao=vM.y,s=vI.x*17.;vec2 q=vB.xy*vec2(38.,31.)+vB.z*41.+s;
#ifndef USE_INSTANCING
q=vB.xy*vec2(17.,13.)+vB.z*15.;
#endif
float n=vn(q),n2=vn(q*3.7+4.);vec3 c;float rim=pow(clamp(1.-abs(dot(N,V)),0.,1.),2.6);
 if(k==0||k==4){c=mix(vec3(.150,.108,.062),vec3(.66,.59,.44),clamp(.18+1.0*n*ao+.35*n2-.1,0.,1.));c=mix(c,c*vec3(.55,.85,.62),smoothstep(.55,.8,vn(q*.6+9.))*.6);c=mix(c,mix(vec3(.030,.040,.036),vec3(.115,.150,.135),n),vI.z*smoothstep(.30,.55,vn(q*.45+2.)+.25*vI.z)*.92);c*=.16+.95*ao*ao;gR=.62;if(k==4){c*=1.15;gR=.35;}}
 else if(k==1){c=mix(vec3(.085,.040,.020),vec3(.23,.235,.24),smoothstep(.35,.75,n*.6+n2*.4));gM=.65*smoothstep(.4,.7,n);gR=.45+.3*n2;c*=.35+.7*ao;
#ifndef USE_INSTANCING
if(vB.z<-.98&&vB.y<-.05){/* the blade of the scythe: dark steel, pale and glowing where it is ground */float e=1.-smoothstep(.0016,.0062,abs(vB.x)),l=vn(vec2(vB.y*3.+vB.z*2.,abs(vB.x)*900.));c=mix(c,mix(vec3(.030,.034,.038),vec3(.12,.13,.14),l*.7+.3*n)*(.6+.6*n2),smoothstep(-.05,-.20,vB.y+.10*(n-.5)));gM=.85;gR=.30+.25*n;c=mix(c,vec3(.52,.62,.60),e*.8);gE+=vec3(.10,1.5,.70)*e*e*(.55+.45*vn(vB.yz*9.));}
#endif
}
 else if(k==2){c=mix(vec3(.016,.017,.020),vec3(.100,.098,.100),n*.6+.5*vn(vec2(q.x*2.2,q.y*.2)));c*=.5+.6*ao;gR=.88;if(!gl_FrontFacing)c*=.5;}
 else if(k==3){c=mix(vec3(.026,.017,.011),vec3(.115,.074,.044),vn(vec2(q.x*1.7,q.y*.35+vB.z*4.)));c*=.4+.7*ao;gR=.7;}
 else if(k==6){c=mix(vec3(.06,.05,.04),vec3(.36,.31,.22),clamp(n*.8+vB.y*1.2-.1,0.,1.));gR=.4;}
 else{c=vec3(.05);gE+=vec3(.55,5.2,2.2)*(.6+vI.y);}
 if(k!=5){/* what holds them up shines out of the hollows */gE+=vec3(.03,.50,.22)*pow(1.-ao,2.5)*vI.y*(k==0?.55:.03)+vec3(.05,.42,.20)*rim*vI.y*.08+c*(.16*uMid+.09*uNight);}diffuseColor.rgb=c;`};
let mats=null;export const mat=()=>mats||=patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'thRisen',BONE);
/** the same for something that is there once; I: its [seed, glow, flesh] */
export const single=(I)=>{const m=patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'thRisen1',{...BONE,uniforms:{uI:{value:new T.Vector3(...I)}}});return m};
// ---- the army ----
export const CAP=44;const PART={skull:1,torso:1,rag:1,humerus:2,forearm:2,femur:2,shin:2,sword:1,axe:1,shield:1,helmet:1};
const HIP=.905,TH=.430,SH=.425,FT=.050,M0=new T.Matrix4(),M1=new T.Matrix4(),M2=new T.Matrix4(),M3=new T.Matrix4(),W=new T.Matrix4(),P=new T.Vector3(),Q=new T.Quaternion(),S1=new T.Vector3(1,1,1),E=new T.Euler();
const loc=(o,x,y,z,rx,ry=0,rz=0)=>o.compose(P.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')),S1);
export class Army{
 constructor(){this.g=new T.Group();this.m={};const mt=mat();for(const k in PART){const g=GEO[k].clone(),n=CAP*PART[k],m=new T.InstancedMesh(g,mt,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);const a=new T.InstancedBufferAttribute(new Float32Array(n*3),3);a.setUsage(T.DynamicDrawUsage);g.setAttribute('aI',a);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;m.userData.a=a;this.m[k]=m;this.g.add(m)}}
 begin(){for(const k in this.m)this.m[k].count=0}
 put(k,M,u,i=0){const m=this.m[k],n=m.count;if(n>=CAP*PART[k])return;if(u.fall>=0)this.burst(M,u,k,i);m.setMatrixAt(n,M);m.userData.a.setXYZ(n,u.seed,u.glow,u.kind);m.count=n+1}
 /** what keeps them together has gone: every bone falls by itself */
 burst(M,u,k,i){const t=u.fall,e=M.elements,h=Math.sin((u.seed*91+k.length*7.3+k.charCodeAt(1)*3.1+i*5.7))*43758.5453,r=h-Math.floor(h),r2=(r*7.13)%1,r3=(r*31.7)%1,x=e[12],y=e[13],z=e[14],vx=(r-.5)*3.2+u.kx,vz=(r2-.5)*3.2+u.kz,T_=(2+r3*2.2);let Y=y+(T_*t-9.8*t*t)-u.y,k_=Math.min(1,t*2.6);const lie=.045;if(Y<lie){Y=lie}const land=Math.min(t,.75);M0.makeRotationFromEuler(E.set((r-.5)*9*k_,(r2-.5)*8*k_,(r3-.5)*9*k_));e[12]=e[13]=e[14]=0;M.premultiply(M0);e[12]=x+vx*land;e[13]=u.y+Y-Math.max(0,t-2.2)*.25;e[14]=z+vz*land}
 /** u: {x,y,z,yaw,s,seed,glow,kind 0 bones 1 draugr,axe,shield,sp speed,ph steps,hit -1 or 0 to 1 through a blow,up 0 to 1 out of the ground,fall -1 or seconds since it broke,jolt,t} */
 add(u){const s=u.s,run=smooth(1.6,5,u.sp),mv=smooth(.15,1.2,u.sp),c=u.ph*TAU,rise=1-smooth(0,1,u.up),hit=u.hit>=0?u.hit:-1,id=1-mv,b=Math.sin(u.t*1.7+u.seed*9);
  /* legs */const leg=o=>{const v=Math.sin(c+o),w=Math.cos(c+o),a=v*lerp(.42,.86,run)*mv+.06*id+run*.12,k=-(.10+(.35+.95*run)*Math.max(0,w)*mv+.12*id);return[a+rise*.9,k-rise*1.3]};const L=leg(0),R=leg(Math.PI),reach=q=>TH*Math.cos(q[0])+SH*Math.cos(q[0]+q[1])+FT;let hip=Math.max(reach(L),reach(R))+run*.03*Math.abs(Math.sin(c));
  /* the blow: drawn back over the head, down, and back */const wd=hit<0?0:hit<.42?smooth(0,.42,hit):1-smooth(.62,1,hit),dn=hit<0?0:smooth(.42,.58,hit)*(1-smooth(.72,1,hit));
  const lean=-(.10+.24*run*mv+.10*b*.15)+wd*.12*(1-dn)-dn*.42-u.jolt*.5-rise*.35,tw=Math.sin(c)*.16*mv-(wd-dn*1.7)*.45+Math.sin(u.t*.9+u.seed*5)*.05*id;
  M1.compose(P.set(u.x,u.y-1.95*s*rise,u.z),Q.setFromEuler(E.set(0,-u.yaw,Math.sin(u.t*23)*.05*rise*u.up*4*(u.up>0&&u.up<1?1:0),'YXZ')),S1.set(s,s,s));S1.set(1,1,1);
  M2.multiplyMatrices(M1,loc(M0,0,hip,0,lean,tw,Math.cos(c)*.04*mv+b*.02));/* the trunk */
  W.copy(M2);this.put('torso',W,u);W.copy(M2);this.put('rag',W,u);
  W.multiplyMatrices(M2,loc(M0,0,.585,.012,-lean*.75+.10*Math.sin(u.t*1.3+u.seed*7)*id+u.jolt*.6,-tw*.8+u.look+.10*Math.sin(u.t*31)*u.rattle,.10*Math.sin(u.t*.8+u.seed*3)*id));M3.copy(W);this.put('skull',W,u);if(u.kind)this.put('helmet',M3,u);
  /* arms: the right one with the weapon */const sw=Math.sin(c);const ra=lerp(lerp(.35+.05*b,.75-.35*sw,mv),2.75,wd*(1-dn))-dn*1.05*0+(dn?lerp(0,.95-lerp(.35,.75,mv),dn):0),re=lerp(lerp(1.05,1.25,run),.95,wd)*(1-dn*.75)+.02,la=lerp(lerp(.20-.04*b,.45+.45*sw,mv),.6,wd),le=lerp(lerp(.45,1.15,run),1.2,wd),up=rise*2.5;
  for(const i of[1,0]){const q=i?1:-1,a=(i?ra:la)+up*(i?1:.8)+(u.shield&&!i?.55*(mv+wd)*.6+.25:0),e=(i?re:le)*(1-rise*.8)+(u.shield&&!i?.35:0);M3.multiplyMatrices(M2,loc(M0,q*.182,.512,.012,a-lean*.5,(i?-1:1)*(u.shield&&!i?-.35:.05)-(i?dn*.35:0),q*(.16+.10*mv+(i?wd*.25:0))));W.copy(M3);this.put('humerus',W,u,i);M3.multiply(loc(M0,0,-.285,0,e,0,0));W.copy(M3);this.put('forearm',W,u,i);
   if(i){W.multiplyMatrices(M3,loc(M0,0,-.330,0,-.28+dn*.35,0,0));this.put(u.axe?'axe':'sword',W,u)}else if(u.shield){W.multiplyMatrices(M3,loc(M0,-.055,-.16,0,0,0,0));this.put('shield',W,u)}}
  for(const i of[1,0]){const q=i?1:-1,l=i?R:L;M3.multiplyMatrices(M1,loc(M0,q*.088,hip,0,l[0],-q*.06,q*.03));W.copy(M3);this.put('femur',W,u,i);M3.multiply(loc(M0,0,-TH,0,l[1],0,0));W.copy(M3);this.put('shin',W,u,i)}}
 end(){for(const k in this.m){const m=this.m[k];m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.userData.a.needsUpdate=true}}}}
