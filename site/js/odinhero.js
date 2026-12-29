// Odin as his design sheet shows him: bare to the waist, gold on arms, shins, belt and breast, a gold patch over his left eye, white hair and
// beard laid lock by lock, and a long gold cloak of computed cloth. J.glow is how much of Gungnir's blue light is in him.
import * as T from 'three';
import {patch} from './shaders.js';
import {pic,geo,un,rig,skinned,skin} from './powerhero.js';
import {pl,fig} from './player.js';
import {Coat} from './coat.js';
import {clamp,lerp} from './util.js';
const TALL=1.15;
/** gold that mirrors the sky, on top of what the picture says; and a hero's rim of light */
const GOLD=`vec3 gold(vec3 c,vec3 N,vec3 V,inout float r_,inout float m_,inout vec3 e_){r_=.40;m_=.62;c=min(c*1.25,vec3(.66,.44,.13));e_+=min(envCol(reflect(-V,N),.32),vec3(.75))*(c*1.1+vec3(.02,.013,.003))+c*(.20*uMid+.07*uNight);return c;}`;
const END=`float rim=pow(clamp(1.-abs(dot(N,V)),0.,1.),3.);gE+=c*(.20*uMid+.10*uNight)+(c*.55+vec3(.005,.006,.008))*rim*(.3+.6*uMid)+vec3(.10,.42,.9)*rim*uChg*.4;diffuseColor.rgb=c;`;
// folds of gold cloth: f runs across them, one fold to a unit
const CLOTH=`vec3 folds(float f,float n){float a=fract(f),s=abs(a-.5)*2.;vec3 hi=vec3(.62,.305,.028),mi=vec3(.36,.165,.018),lo=vec3(.085,.038,.008);vec3 c=mix(hi,mi,smoothstep(.22,.55,s+n*.18));c=mix(c,lo,smoothstep(.62,.93,s+n*.10));return c*(.88+.24*n);}`;
const SKIN='vec3(.345,.185,.110)';
const body={...skin,vd:skin.vd+'attribute vec2 aU;varying vec2 vU;',vc:'vU=aU;'+skin.vc.replace('abs(position.x)>.304','abs(position.x)>(position.y<.818?.26:.3035)'),fd:'uniform sampler2D uA,uL,uCl,uB,uG;uniform float uChg;flat varying float vK;varying vec2 vU;varying vec3 vB,vBn;'+GOLD+CLOTH,
 fc:`int k=int(vK+.5);if(k==0&&vU.y>293.)k=5;else if(k==5&&vU.y<291.)k=0;vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.&&(k==7||k==12||k==8))N=-N;vec3 c;vec2 u=vU;float hx=max(length(vBn.xz),1e-4),cz=vBn.z/hx,cs=abs(vBn.x)/hx;float n=vn(vB.xy*vec2(60.,34.)+vB.z*47.);vec3 sk=${SKIN}*(.86+.28*n);bool fl=false;
 if(k==1||k==2||k==3||k==4||k==9){vec2 q=vec2(clamp(u.x*.485+.5,.015,.985),clamp(u.y,.002,.998));c=(k<3?texture2D(uA,q):texture2D(uL,q)).rgb;
  if(k==2){float gd=max(c.r,c.g)>.02?1.:.6;c=gold(c,N,V,gR,gM,gE);}
  else if(k==4){if(vB.y<.030)c=mix(vec3(.30,.17,.03),c,.35);c=gold(c,N,V,gR,gM,gE);}
  else{fl=true;if(k==1&&vB.y>1.36)c=mix(c,sk,smoothstep(1.36,1.42,vB.y));if(k==3&&(vB.y>.93||cz>.55))c=mix(c,sk,.75);if(k==9)c=mix(c,sk,cz>.2||vB.y<.018?1.:.25);if(k==1)c=mix(c,sk,.18);}}
 else if(k==0){vec2 q=vec2((u.x+80.)/160.,(u.y-140.)/160.);c=texture2D(uB,clamp(q,.003,.997)).rgb;float w=max(smoothstep(.70,.92,cs),smoothstep(-.25,.05,cz));if(u.y>292.)w=1.;if(u.y<208.)w=max(w,1.-smoothstep(200.,208.,u.y+abs(u.x)*.52-6.));c=mix(c,sk*mix(1.,.72,smoothstep(.3,.9,n)*.5),w);fl=true;}
 else if(k==6){c=texture2D(uB,clamp(vec2((u.x+80.)/160.,(u.y-140.)/160.),.003,.997)).rgb;{float sk_=smoothstep(.17,.25,c.b/max(c.r,.02))*step(c.r,.5);vec3 g_=vec3(.44,.27,.045)*(.75+.5*n);float l_=1.-smoothstep(.5,1.6,abs(fract((u.x*.5+u.y)/13.)-.5)*13.);g_=mix(g_,vec3(.05,.028,.006),l_*.8);c=mix(c,g_,max(max(smoothstep(.75,.95,cs),step(0.,cz)),max(sk_,.25)));}c=gold(c,N,V,gR,gM,gE);}
 else if(k==11){float r=length(u);c=texture2D(uG,vec2((960.+240.+u.x*222.)/1440.,(240.+u.y*222.)/720.)).rgb;if(r>1.05)c=vec3(.33,.19,.03);c=gold(c,N,V,gR,gM,gE);}
 else if(k==13){c=texture2D(uG,vec2((480.+clamp(u.x,-.97,.97)*440.)/1440.,(360.+clamp(u.y,-.92,.92)*330.)/720.)).rgb;c=mix(c,vec3(.36,.21,.035),.25);c=gold(c,N,V,gR,gM,gE);}
 else if(k==5){float y=u.y;float ln=0.;for(int i=0;i<4;i++){float d=abs(y-(299.+9.6*float(i)));ln=max(ln,1.-smoothstep(.5,1.5,d));}c=mix(vec3(.40,.235,.036),vec3(.13,.07,.014),smoothstep(.45,.8,vn(vec2(u.x*14.,y*.5))))*(.8+.4*n);c=mix(c,vec3(.02,.012,.004),ln*.8);c=gold(c,N,V,gR,gM,gE);}
 else if(k==10){c=mix(vec3(.33,.20,.035),vec3(.10,.055,.012),smoothstep(.4,.9,n));c=gold(c,N,V,gR,gM,gE);gE*=.7;}
 else if(k==7){c=texture2D(uCl,clamp(vec2(u.x*.5+.5,u.y),.006,.994)).rgb;if(cz>.1)c*=.35;gR=.62;gE+=c*pow(clamp(1.-abs(dot(N,V)),0.,1.),2.)*.3*uMid;}
 else if(k==12){float f=(u.x*17.+.6*sin(u.x*5.))/6.28318+.25;c=folds(f,vn(vec2(u.x*9.,u.y*.03)));c*=mix(1.,.62,smoothstep(420.,540.,u.y));gR=.62;}
 else{float f=(u.x*10.5+.35*sin(u.x*3.1))/6.28318+.25;c=folds(f,vn(vec2(u.x*6.,u.y*.04)));gR=.62;}
 if(fl){gR=.50;gE+=c*vec3(1.,.45,.26)*(.03*uDay+.05*uMid);}
 `+END};
const head={vd:'attribute float aK;flat varying float vK;varying vec3 vB,vBn;',vc:'vB=position;vBn=normal;vK=aK;',fd:'uniform sampler2D uF;uniform float uK,uChg;flat varying float vK;varying vec3 vB,vBn;'+GOLD,
 fc:`int k=int(vK+.5);vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);float hx=max(length(vBn.xz),1e-4),cz=vBn.z/hx,cs=abs(vBn.x)/hx;vec2 f=vec2(-vB.x/uK,728.-vB.y/uK),q=vec2(f.x/1.03+37.,(f.y-96.)/1.0+35.)/vec2(74.,78.);float n=vn(vec2(vB.x*170.+vB.z*190.,vB.y*32.));vec3 c;
 if(k==0){vec3 sk=${SKIN}*(.86+.28*n);c=texture2D(uF,clamp(q,.004,.996)).rgb;c=mix(c,sk,max(smoothstep(.62,.90,cs),step(0.,cz)));if(f.y>128.)c=sk*.8;gR=.5;vec2 e=vec2(f.x+14.,f.y-96.);float ey=cz<0.?1.-smoothstep(1.2,3.4,length(e*vec2(.62,1.2))):0.;gE+=c*vec3(1.,.45,.28)*(.03*uDay+.05*uMid)+vec3(.12,.55,1.)*ey*(.22+.5*uNight+2.6*uChg);}
 else if(k==3){c=texture2D(uF,clamp(q,.004,.996)).rgb;c=mix(c,vec3(.50,.31,.05),.45)*mix(.12,1.,smoothstep(.30,.62,-vBn.z));c=gold(c,N,V,gR,gM,gE);}
 else{float s_=k==1?vn(vec2(vB.x*230.,vB.z*16.+vB.y*7.)):n;c=vec3(.56,.58,.61)*mix(.10,1.,smoothstep(.28,.62,s_))*(k==1?1.:.75);gR=.7;}
 `+END};
/** a lock is drawn as in the comic: white, grey strands along it, a dark line where it lies on the next one. It sways, the tip most */
const lock={vd:'attribute vec4 aL;varying vec4 vL;uniform vec3 uSw;uniform float uT;',vc:`vL=aL;float w_=aL.y*aL.y*(aL.w<.05?1.:aL.w<.105?.55:.85);if(aL.w>=.005)w_*=aL.w<.105?.6:.8;transformed+=(uSw+vec3(sin(uT*1.7+aL.z*19.),sin(uT*1.3+aL.z*31.)*.5,sin(uT*2.1+aL.z*11.))*(.010+.10*length(uSw)))*w_;vWP=(modelMatrix*vec4(transformed,1.)).xyz;`,
 fd:'uniform float uChg;varying vec4 vL;',fc:`vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.)N=-N;float x=vL.x,t=vL.y,r=vL.z*37.;float s=vn(vec2(x*3.4+r,t*2.2+r)),s2=vn(vec2(x*8.+r*3.,t*1.6+r));vec3 c=vec3(.68,.70,.73)*mix(.42,1.,smoothstep(.16,.62,s))*(.80+.32*s2);
 float ink=smoothstep(.50,.66,s2)*smoothstep(.45,.1,s)*.7;c=mix(c,vec3(.035,.038,.045),ink);float e=max(fwidth(x)*.8,.06);c=mix(c,vec3(.022,.024,.030),smoothstep(.86-e*1.6,.98-e*.6,abs(x)));c*=mix(.42,1.,smoothstep(0.,.22,t));gR=.55;
 float sp=pow(clamp(1.-abs(dot(N,V)),0.,1.),2.);gE+=c*(.16*uMid+.05*uNight)+c*sp*(.10*uDay+.45*uMid);`+END};
// ---- the cloak ----
const cloakMat=t=>patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'coatOd',{uniforms:{uC:{value:t}},vd:'attribute vec2 aU;attribute float aS;varying vec2 vU;varying float vS;',vc:'vU=aU;vS=aS;',fd:'uniform sampler2D uC;varying vec2 vU;varying float vS;'+CLOTH,
 fc:`vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.)N=-N;vec3 c;float a=1.-vU.x;if(gl_FrontFacing){c=texture2D(uC,vec2(.5+vS*a*.492,clamp(vU.y,.003,.997))).rgb;float hem=max(smoothstep(.975,.985,vU.y),smoothstep(.022,.012,vU.x));c=mix(c,vec3(.50,.25,.03),hem*.7);c*=1.12;}
  else{c=folds(a*4.6+vS*.3+.25*sin(vU.y*3.),vn(vec2(a*11.,vU.y*2.)))*vec3(.36,.33,.30);}
  gR=.60;float rim=pow(clamp(1.-abs(dot(N,V)),0.,1.),2.6);gE+=c*(.20*uMid+.08*uNight)+c*rim*(.12*uDay+.6*uMid);diffuseColor.rgb=c;`});
/** where the cloak rests: side s, u from the edge at the shoulder to the middle of the back, v down to the hem. Pixels of the sheet */
function lie(s,u,v,o,K){const a=1-u,e=Math.pow(v,1.25),y0=147+25*Math.pow(a,2.2),x0=119*Math.sin(a*1.5708),z0=764+38*Math.pow(a,3),x1=196*Math.sin(a*1.5),z1=700+62*Math.pow(a,2.2),y1=657-14*a*a;const f=Math.sin(a*13+s)*7*v;return o.set(s*lerp(x0,x1,e)*K,(728-lerp(y0,y1,v))*K,(848-lerp(z0,z1,e)-f)*K)}
class Cloak extends Coat{constructor(J,mat,K,hair){super(J,{tab:[[140,118,118,800,122,764],[660,190,190,760,196,700]],top:147,slit:900,gap:0,close:12,fold:.018,hem:()=>657,mat:()=>mat});this.hair=hair;const M=12,N=8,o=new T.Vector3();
  for(let q=0;q<this.c;q++)for(let i=0;i<M;i++){lie(q<N?1:-1,(q%N)/(N-1),i/(M-1),o,K);const k=(q*M+i)*3;this.r[k]=o.x;this.r[k+1]=o.y-.98;this.r[k+2]=o.z}
  const r=this.r,d=(a,b)=>TALL*Math.hypot(r[a*3]-r[b*3],r[a*3+1]-r[b*3+1],r[a*3+2]-r[b*3+2]);for(let q=0;q<this.c;q++)for(let i=0;i<M;i++){const k=q*M+i;if(i)this.dv[k]=d(k,k-1);if(q%N)this.dh[k]=d(k,k-M)}
  const S=new Float32Array(this.mesh.geometry.attributes.position.count);S.fill(1);S.fill(-1,S.length/2);this.mesh.geometry.setAttribute('aS',new T.BufferAttribute(S,1));this.sw=new T.Vector3();this.sv=new T.Vector3();this.a=new T.Vector3();this.iq=new T.Quaternion()}
 step(dt,glide){super.step(dt,glide);if(dt<1e-4)return;/* the hair follows late, and hangs down however he leans */const h=this.J.head,a=this.a;h.updateWorldMatrix(true,false);h.getWorldQuaternion(this.iq).invert();const sp=Math.hypot(pl.vx,pl.vy,pl.vz),f=Math.min(1,16/(sp||1))*.013;a.set(-pl.vx*f,-1-pl.vy*f,-pl.vz*f).applyQuaternion(this.iq);a.y+=1;a.multiplyScalar(.62);if(a.lengthSq()>.12)a.setLength(.35);a.z=Math.max(a.z,-.06);
  this.sv.addScaledVector(a.sub(this.sw),dt*70).multiplyScalar(Math.exp(-dt*7));this.sw.addScaledVector(this.sv,dt);if(this.sw.lengthSq()>.2)this.sw.setLength(.44);this.hair.uSw.value.copy(this.sw);this.hair.uT.value+=dt*(1+Math.min(sp,30)*.25)}}
/** build him; the same {root,J} as the stand-in, plus the cloak that takes the place of a cape */
export async function hero(){const D=await import('./odinhero-data.js'),d=D.default,[gb,gh,gl,...t]=await Promise.all([geo(d.body),geo(d.head),geo(d.locks),...['arm','leg','cloth','cloak','breast','gold','face'].map(n=>pic(D[n+'Pic']))]),m=d.J,{root,J,bone}=rig(m,.12,.055,.17);J.glow={value:0};
 gb.setAttribute('aU',new T.BufferAttribute(await un(d.body.u,Float32Array),2));gl.setAttribute('aL',new T.BufferAttribute(Float32Array.from(await un(d.locks.u,Int8Array),v=>v/100),4));if(!gh.attributes.aK)gh.setAttribute('aK',new T.BufferAttribute(Float32Array.from(await un(d.head.k,Uint8Array)),1));
 const U={uK:{value:d.K},uGrip:J.grip,uChg:J.glow},hair={uSw:{value:new T.Vector3()},uT:{value:0}},L=[skinned(gb,patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'thOdin',{...body,uniforms:{...U,uA:{value:t[0]},uL:{value:t[1]},uCl:{value:t[2]},uB:{value:t[4]},uG:{value:t[5]}}}),root,bone)];
 for(const [g,q]of[[gh,patch(new T.MeshStandardMaterial(),'thOdinHead',{...head,uniforms:{...U,uF:{value:t[6]}}})],[gl,patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'thOdinHair',{...lock,uniforms:{...U,...hair}})]]){const e=new T.Mesh(g,q);e.position.set(-m.hd[0],-m.hd[1],-m.hd[2]);J.head.add(e);L.push(e)}
 for(const q of L){q.castShadow=q.receiveShadow=true;q.frustumCulled=false}J.eye=[.0395,(728-96)*d.K-m.hd[1],(848-890)*d.K-m.hd[2]];
 return{root,J,coat:new Cloak(J,cloakMat(t[3]),d.K,hair)}}
