// What Hela becomes: nine metres of bone in her own black-blue cloth, her white hair and her belt, with a scythe. hela.js decides when; this file is how it looks and moves.
// Model measures: a person of about 1.9 m, looking along -z; the group is scaled up. Bones: herobake/sculpt_risen.py.
import * as T from 'three';
import {patch} from './shaders.js';
import {clamp,lerp,smooth} from './util.js';
import {GEO,unpack,single} from './risen.js';
import {pl,fig} from './player.js';
import * as F from './fx.js';
import {act} from './figure.js';
export const SIZE=4.7;const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2,rn=(a,b)=>a+Math.random()*(b-a);
export const GREEN=[.5,4.2,1.8];
let K_=null;const U={uSw:{value:V()},uT:{value:0},uDn:{value:V(0,-1,0)},uIn:{value:0}};
const STUFF='vec3 cloth(float s,vec2 q){return mix(vec3(.0032,.0038,.0056),vec3(.021,.026,.038),clamp(s,0.,1.))*(.80+.40*vn(q*vec2(150.,170.)));}';
/** torn cloth. aU: round, down (0 to 1); aW: how freely it hangs, seed */
const ROBE={vd:'attribute vec2 aU,aW;varying vec2 vU,vS;uniform vec3 uSw,uDn;uniform float uT;',vc:`vU=aU;vS=aW;{float w=aW.x,a=uT*1.5+aW.y*3.+aU.x*11.;transformed+=uSw*w*w*1.15+vec3(sin(a)+.5*sin(a*2.3+aU.y*6.),.35*sin(a*1.3+2.),cos(a*.9+aU.y*4.))*w*w*.055;vWP=(modelMatrix*vec4(transformed,1.)).xyz;}`,uniforms:U,
 fd:'varying vec2 vU,vS;uniform float uT,uIn;'+STUFF,
 fc:`vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.)N=-N;float a=vU.x*vS.y*7.+vS.y*13.,y=vU.y;/* long tatters, holes, and at the very end only smoke */float tn=vn(vec2(vU.x*34.+vS.y*5.,2.))*.62+vn(vec2(vU.x*97.+vS.y*3.,5.))*.38;float hem=1.02-.34*tn*tn-.05;bool hood=vS.y<2.5;if(hood)hem=2.;if(y>hem)discard;float hole=vn(vec2(vU.x*46.+vS.y,y*7.))*vn(vec2(vU.x*17.,y*13.+vS.y));if(!hood&&hole>.54-.14*y&&y>.45)discard;
 float fr=smoothstep(.10,.0,hem-y);if(uIn>.001&&vn(vec2(vU.x*60.+vS.y,y*40.))<uIn*1.1)discard;
 float s=.36+.50*sin(vU.x*TAU_*13.+1.6*sin(vU.x*21.)+vS.y)+.3*(vn(vec2(vU.x*120.,y*3.))-.5);vec3 c=cloth(s,vec2(vU.x*9.,y*3.));if(!gl_FrontFacing)c*=.35;c*=1.-.5*fr;gR=.84;float rim=pow(clamp(1.-abs(dot(N,V)),0.,1.),3.);
 gE+=c*(.22*uMid+.10*uNight)+(c*.9+vec3(.004,.016,.014))*rim*(.35+.5*uMid);float em=smoothstep(.055,.0,hem-y)*smoothstep(.45,.75,vn(vec2(vU.x*70.,uT*.7+y*9.)));gE+=vec3(.05,.85,.36)*em*.30;diffuseColor.rgb=c;`.replace('TAU_','6.2832')};
const HAIR={vd:'attribute vec2 aU,aW;varying vec2 vU,vS;uniform vec3 uSw;uniform float uT;',vc:`vU=aU;vS=aW;{float w=aW.x*aW.x,a=uT*1.9+aW.y*17.;transformed+=(uSw*1.1+vec3(sin(a)+.4*sin(a*2.7),.5*sin(a*1.4+1.),cos(a*1.1))*.075)*w;vWP=(modelMatrix*vec4(transformed,1.)).xyz;}`,uniforms:U,fd:'varying vec2 vU,vS;uniform float uIn;',
 fc:`vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.)N=-N;float r=vS.y*37.,s=vn(vec2(vU.x*5.+r,vU.y*2.2+r)),s2=vn(vec2(vU.x*13.+r,vU.y*1.6));if(abs(vU.x-.5)*2.>1.02-.8*vU.y*vU.y*vU.y-.35*s2*vU.y)discard;vec3 c=vec3(.62,.65,.66)*mix(.16,1.,smoothstep(.25,.6,s))*(.55+.6*s2)*mix(.04,1.,smoothstep(.06,.34,vU.y));gR=.6;float sp=pow(clamp(1.-abs(dot(N,V)),0.,1.),2.);gE+=c*(.20*uMid+.08*uNight)+c*sp*.25*vec3(.6,1.,.8);diffuseColor.rgb=c;`};
/** a sheet P(u,v) with the freedom w(u,v) */
function sheet(P,W,nu,nv,seed,wrap){const p=[],u_=[],w_=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv;p.push(...P(u,v));u_.push(u,v);w_.push(W(u,v),seed);if(i&&j){const k=i*(nv+1)+j,n=nv+1;ix.push(k-n-1,k-1,k-n,k-1,k,k-n)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('aU',new T.Float32BufferAttribute(u_,2));g.setAttribute('aW',new T.Float32BufferAttribute(w_,2));g.setIndex(ix);g.computeVertexNormals();
 if(wrap){const n=g.attributes.normal,q=V(),r=V();for(let j=0;j<=nv;j++){const b=nu*(nv+1)+j;q.fromBufferAttribute(n,j).add(r.fromBufferAttribute(n,b)).normalize();n.setXYZ(j,q.x,q.y,q.z);n.setXYZ(b,q.x,q.y,q.z)}}return g}
const tagged=(g,k)=>{const n=g.attributes.position.count,a=new Float32Array(n*2);for(let i=0;i<n;i++){a[i*2]=k;a[i*2+1]=.85}g.setAttribute('aM',new T.BufferAttribute(a,2));return g};
export async function load(){if(K_)return K_;await unpack();const root=new T.Group(),float=new T.Group(),body=new T.Group(),head=new T.Group();root.add(float);float.add(body);body.add(head);root.scale.setScalar(SIZE);root.visible=false;
 const bone=single([.37,.8,.0]),iron=single([.7,.9,0]),robe=patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'thRobe',ROBE),hairM=patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'thRobeHair',HAIR);
 const add=(p,g,m,x=0,y=0,z=0,s=1)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.setScalar(s);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;p.add(o);return o};
 body.position.set(0,1.02,0);add(body,GEO.rribs,bone,0,.0,0,1.12);head.position.set(0,.650,-.045);add(head,GEO.rskull,bone,0,-.012,-.040,1.42);
 // the hood: from the edge over the brow back to the nape
 {const P=(u,v)=>{const a=lerp(-.62,Math.PI+.62,u),e=Math.pow(v,1.25),c=Math.cos(a),s=Math.sin(a),w=lerp(.200,.02,Math.pow(v,3.4))*(1+.10*Math.sin(v*3.14)),h=lerp(.200,.06,Math.pow(v,3.2))*(1+.30*Math.sin(v*2.9)),peak=Math.max(0,s)**4,z=lerp(-.215-.085*peak+.03*Math.max(0,-s),.215,e),f=.006*Math.sin(a*9+v*5)*Math.min(1,v*4);return[(w+f)*c*(s<0?1.10:1),.135+(h+f)*s*(s<0?.95:1)+.045*peak*(1-v*.3)-.05*v*v,z]};
  head.add(add(head,sheet(P,(u,v)=>0,44,20,1.7),robe));
  /* the rolled edge */const R=(u,v)=>{const p=P(u,.0),a=v*TAU,c=lerp(-.62,Math.PI+.62,u),o=.0105;return[p[0]+Math.cos(c)*Math.cos(a)*o,p[1]+Math.sin(c)*Math.cos(a)*o,p[2]+Math.sin(a)*o]};add(head,sheet((u,v)=>R(u,v),()=>0,44,6,2.2),robe)}
 // white hair out of the hood, down over the ribs
 {const p=[],u_=[],w_=[],ix=[];let seed=5;const r=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};for(let q=0;q<40;q++){const s=q%2?1:-1,L=.62+.62*r(),x0=s*(.112+.060*r()),y0=.235-.13*r(),z0=-.115-.06*r(),dx=s*(.05+.20*r()),dz=-.05-.13*r(),wd=.013+.026*r(),n=14,b=p.length/3,sd=r(),cu=(r()-.5)*.10;for(let i=0;i<=n;i++){const t=i/n,x=x0+dx*Math.sin(t*1.5)+cu*Math.sin(t*6+sd*6),y=y0-L*Math.pow(t,1.1),z=z0+dz*Math.sin(Math.min(1,t*1.6)*1.57)+.05*t+.02*Math.sin(t*7+sd*9),w=wd*(.35+.65*Math.min(1,t*5))*(1-.45*t);for(const e of[-1,0,1]){p.push(x+e*w*.95,y,z-(e?0:.010)+e*w*.25*s);u_.push((e+1)/2,t);w_.push(t,sd)}if(i<n)for(const e of[0,1]){const k=b+i*3+e;ix.push(k,k+3,k+1,k+1,k+3,k+4)}}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('aU',new T.Float32BufferAttribute(u_,2));g.setAttribute('aW',new T.Float32BufferAttribute(w_,2));g.setIndex(ix);g.computeVertexNormals();add(head,g,hairM)}
 // mantle over the shoulders, open in front
 const open=(u,g)=>lerp(-Math.PI+g,Math.PI-g,u)+Math.PI;/* angle, 0 is ahead */const pt=(a,rx,rz,y,cz=0)=>[Math.sin(a)*rx,y,-Math.cos(a)*rz+cz];
 add(body,sheet((u,v)=>{const a=open(u,lerp(.75,.62,v)),s=Math.abs(Math.sin(a)),rx=lerp(.135,.335,Math.pow(v,.62)),rz=lerp(.120,.205,Math.pow(v,.7)),y=lerp(.665,.20,Math.pow(v,1.65))-.05*(1-s)*v,f=1+.045*Math.sin(a*11)*v;return pt(a,rx*f,rz*f,y,.030)},(u,v)=>v*.45,72,16,3.1),robe);
 /* the hood's own collar: falls from inside the hood over the mantle, so that no neck shows from behind */
 add(body,sheet((u,v)=>{const a=open(u,1.25),f=1+(.015+.03*v)*Math.sin(a*13)+.02*Math.sin(a*5+v*4),b=Math.pow(v,1.3);return pt(a,lerp(.125,.245,b)*f,lerp(.060,.190,Math.pow(v,.55))*f,lerp(.815,.545,Math.pow(v,1.25))-.03*Math.sin(a*3)*v,.028)},()=>0,60,12,2.3),robe);
 // the long cloak behind her
 add(body,sheet((u,v)=>{const g=lerp(1.15,.85,v),a=open(u,g),rx=lerp(.255,.82,Math.pow(v,.85)),rz=lerp(.165,.74,Math.pow(v,.95)),y=lerp(.52,-1.10-.05*Math.sin(a*5),v),f=1+(.05+.10*v)*Math.sin(a*14+1.5*Math.sin(a*3))+.05*v*Math.sin(a*5+1);return pt(a,rx*f,rz*f,y,.05+.10*v)},(u,v)=>v,110,34,4.7),robe);
 // her skirt, slit in front
 add(body,sheet((u,v)=>{const a=open(u,lerp(.02,.26,v)),rx=lerp(.150,.47,Math.pow(v,.85)),rz=lerp(.120,.44,Math.pow(v,.85)),y=lerp(.135,-1.04,v),f=1+(.03+.07*v)*Math.sin(a*12+2*Math.sin(a*2));return pt(a,rx*f,rz*f,y,.02)},(u,v)=>v*.85,96,28,6.3),robe);
 // the belt and its round clasp
 {const g=tagged(new T.TorusGeometry(1,.17,8,48),3);g.rotateX(Math.PI/2);g.scale(.160,.17,.130);g.computeVertexNormals();add(body,g,iron,0,.125,.015);const h=tagged(new T.TorusGeometry(.044,.013,10,28),1);add(body,h,iron,0,.125,-.128);const d=tagged(new T.SphereGeometry(.032,16,10).scale(1,1,.4),1);add(body,d,iron,0,.125,-.128);const e=tagged(new T.TorusGeometry(1,.12,6,48),3);e.rotateX(Math.PI/2);e.scale(.185,.15,.150);const o=add(body,e,iron,.01,.065,.012);o.rotation.z=-.20}
 // arms
 const arm=s=>{const up=new T.Group(),lo=new T.Group(),hd=new T.Group();for(const q of[up,lo,hd])float.add(q);add(up,GEO.rhumerus,bone,0,0,0,1.18);add(lo,GEO.rforearm,bone,0,0,0,1.24);const c=add(hd,GEO.claw,bone,0,0,0,1.16);if(s<0)c.scale.x*=-1;
  /* sleeves: the upper one close, the lower one wide and in rags */add(up,sheet((u,v)=>{const a=u*TAU,r=lerp(.072,.062,v)*(1+.10*Math.sin(a*5+v*9));return[Math.cos(a)*r,.05-v*.36,Math.sin(a)*r]},(u,v)=>0,20,8,8.1+s,true),robe);add(lo,sheet((u,v)=>{const a=u*TAU,r=lerp(.060,.150,Math.pow(v,1.3)),back=Math.max(0,Math.sin(a));return[Math.cos(a)*r*.75,.03-v*.25-.05*v*(1-back),Math.sin(a)*r*.8+back*v*.16]},(u,v)=>v*.6,30,10,9.4+s,true),robe);return{up,lo,hd,s,S:V(s*.200,.590,.012)}};
 const AR=arm(1),AL=arm(-1),sc=new T.Group();float.add(sc);const blade=add(sc,GEO.scythe,iron);K_={root,float,body,head,AR,AL,sc,blade,robe,hairM,bone};return K_}
// ---- how it moves ----
const L1=.285*1.18,L2=.245*1.24+.104*1.16;
/* p: middle of the scythe, a: where its head points, b: where the blade points, tw and ln: the trunk, l: the left hand holds it too */
const KEY=(p,a,b,tw,ln,l=1,dy=0)=>[...p,...a,...b,tw,ln,l,dy];
const REST=KEY([.40,.98,-.20],[.10,1,-.10],[-.85,0,-.55],0,-.05,0),FLY=KEY([.34,.92,-.12],[.25,.42,.95],[-.5,.8,-.2],-.15,-.45,0),
 A={rpA:[KEY([.38,1.10,.02],[.92,.30,.45],[.2,.1,-1],-.95,-.02),KEY([.10,.98,-.40],[.30,-.12,-1],[-1,-.05,-.2],.15,-.30),KEY([-.26,1.00,-.18],[-.95,-.05,-.15],[-.1,0,1],1.0,-.18)],
  rpB:[KEY([-.30,1.10,.0],[-.92,.35,.40],[-.2,.1,-1],.95,-.02),KEY([.0,.98,-.40],[-.25,-.05,-1],[1,-.05,-.2],-.10,-.30),KEY([.34,1.02,-.12],[.95,.05,-.10],[.1,0,1],-1.0,-.15)],
  rpU:[KEY([.24,.86,.05],[.35,-.75,.55],[-.2,-.4,-.9],-.7,-.35,1,-.12),KEY([.10,.95,-.42],[.05,-.10,-1],[0,1,-.1],0,-.15),KEY([.05,1.32,-.16],[-.10,1,-.05],[0,.05,1],.35,.16,1,.14)],
  rpS:[KEY([.10,1.42,.06],[.0,.80,.75],[0,.6,-.9],-.15,.28,1,.24),KEY([.05,1.22,-.36],[0,.35,-1],[0,-1,-.4],0,-.25,1,.05),KEY([.02,.80,-.50],[0,-.42,-1],[0,-1,.45],.05,-.62,1,-.22)]};
const cur=[...REST],tmp=[],P0=V(),P1=V(),P2=V(),P3=V(),X=V(),Y=V(),Z=V(),q0=new T.Quaternion(),q1=new T.Quaternion(),m4=new T.Matrix4(),sw=V(),sv=V();
let grown=0,bob=0,t=0,old=null,wasOn=false;export const tip=()=>{const k=K_;k.blade.updateWorldMatrix(true,false);return k.blade.localToWorld(P0.set(0,-1.25,-1.02)).clone()};
const mix=(a,b,k,o)=>{for(let i=0;i<13;i++)o[i]=lerp(a[i],b[i],k);return o};
/** turn a limb so that it hangs from s to e; pole: where the elbow goes */
function bend(a,S,H,pole){X.copy(H).sub(S);let d=X.length();const m=(L1+L2)*.995;if(d>m){H=P3.copy(S).addScaledVector(X,m/d);d=m;X.copy(H).sub(S)}X.normalize();const c=clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1),h=L1*Math.sqrt(1-c*c);Y.copy(pole).addScaledVector(X,-pole.dot(X)).normalize();const E=P2.copy(S).addScaledVector(X,L1*c).addScaledVector(Y,h);
 a.up.position.copy(S);a.up.quaternion.setFromUnitVectors(Z.set(0,-1,0),X.copy(E).sub(S).normalize());a.lo.position.copy(E);a.lo.quaternion.setFromUnitVectors(Z.set(0,-1,0),X.copy(H).sub(E).normalize());return X}
/** on: is she the reaper now; seen: false in first person. ln: how fast 0 to 1 */
export function step(dt,on,seen=true){if(!K_)return;const k=K_;t+=dt;grown=clamp(grown+(on?dt*1.5:-dt*2.6),0,1);k.root.visible=grown>.01&&seen;if(grown<=.01){wasOn=false;return}
 const sp=Math.hypot(pl.vx,pl.vz),f=smooth(3,40,sp),air=!pl.ground,g=smooth(0,1,grown);U.uT.value=t;U.uIn.value=on?1-smooth(.1,.9,grown):1-g;
 k.root.position.set(pl.x,pl.y,pl.z);k.root.rotation.set(0,-lerpYaw(dt),0);k.root.scale.setScalar(SIZE*lerp(.22,1,g*(2-g)));
 /* cloth and hair stay behind */const c=Math.cos(yaw),s=Math.sin(yaw),fx=pl.vx*c+pl.vz*s,fz=-pl.vx*s+pl.vz*c,lim=v=>v/(1+Math.abs(v)/22)*.030;sw.set(-lim(fx),-lim(pl.vy)*.7,-lim(fz));sv.addScaledVector(X.copy(sw).sub(U.uSw.value),dt*34).multiplyScalar(Math.exp(-dt*6));U.uSw.value.addScaledVector(sv,dt);
 const m=act.m,M=m&&A[m.n];let want=tmp;if(M){const u=m.u,h=m.at[0];if(u<h*.72)mix(REST,M[0],smooth(0,h*.6,u),want);else if(u<h)mix(M[0],M[1],Math.pow((u-h*.72)/(h*.28),1.4),want);else if(u<h+.16)mix(M[1],M[2],1-Math.pow(1-(u-h)/.16,2),want);else mix(M[2],REST,smooth(h+.30,1.08,u)*.75,want)}
 else if(m?.n==='rpC'){mix(REST,A.rpS[0],smooth(0,.8,m.u),want)}else mix(REST,FLY,air?f:f*.5,want);
 const e=1-Math.exp(-dt*(M?38:7));for(let i=0;i<13;i++)cur[i]=lerp(cur[i],want[i],e);
 const q=Math.sin(t*1.25);k.float.position.y=.09+.035*q+cur[12]*1;k.float.rotation.set(0,0,Math.sin(t*.8)*.015);
 k.body.rotation.set(cur[10]-f*.20*(M?0:1)+.015*Math.sin(t*1.1),cur[9]*.75,Math.sin(t*.9)*.02,'YXZ');k.head.rotation.set(-cur[10]*.75+clamp(pl.pitch,-.6,.5)*.5+f*.12+.02*q,clamp(-cur[9]*.6,-.7,.7)+.05*Math.sin(t*.7),.03*Math.sin(t*.6));k.body.updateMatrix();
 /* the scythe, then the hands to it */Z.set(-cur[3],-cur[4],-cur[5]).normalize();Y.set(-cur[6],-cur[7],-cur[8]);Y.addScaledVector(Z,-Y.dot(Z)).normalize();X.crossVectors(Y,Z);m4.makeBasis(X,Y,Z);k.sc.quaternion.setFromRotationMatrix(m4);k.sc.position.set(cur[0],cur[1]+.02*q,cur[2]);const Za=Z.clone(),Ya=Y.clone();
 for(const a of[k.AR,k.AL]){const S=P0.copy(a.S).applyMatrix4(k.body.matrix),r=a.s>0,w=r?1:cur[11];const H=P1.copy(k.sc.position).addScaledVector(Za,r?-.22:.40);if(w<1){/* the free hand, open and hungry */const F_=X.set(-.36-.03*q,.98+.04*Math.sin(t*1.4),-.30+.22*f);H.lerp(F_,1-w)}
  const pole=P2.set(a.s*.75,-.55,.55).clone(),d=bend(a,S,H.clone(),pole).clone();a.hd.position.copy(H);/* the wrist is where the arm comes from; the fingers go round the shaft */const zz=r||w>.5?Za.clone():V(0,.25,1).normalize(),yy=d.multiplyScalar(-1);yy.addScaledVector(zz,-yy.dot(zz)).normalize();const xx=V().crossVectors(yy,zz);m4.makeBasis(xx,yy,zz);a.hd.quaternion.setFromRotationMatrix(m4)}
 k.root.updateMatrixWorld(true);if(!seen)return;
 /* light in the eyes, smoke at the hem */for(const i of[-1,1]){P0.set(i*.0455,.133,-.155).applyMatrix4(k.head.matrixWorld);F.puff(P0.x,P0.y,P0.z,{once:1,n:1,v:0,r:0,size:.50+.08*q,c:GREEN,a:.30,add:1});F.puff(P0.x,P0.y,P0.z,{once:1,n:1,v:0,r:0,size:.155,c:[1.5,6,3],a:.8,add:1})}
 for(let n=dt*46+Math.random();n>=1;n--){const a=rn(0,TAU),r=rn(.8,2.7);F.puff(pl.x+Math.cos(a)*r,pl.y+rn(.1,1.1),pl.z+Math.sin(a)*r,{n:1,v:.7,dir:[-pl.vx*.05,rn(-.2,.8),-pl.vz*.05],life:rn(.8,1.7),size:rn(.9,1.8),grow:1.1,c:[.012,.018,.020],a:.42,drag:.8})}
 for(let n=dt*9+Math.random();n>=1;n--){const a=rn(0,TAU),r=rn(.8,2.6);F.puff(pl.x+Math.cos(a)*r,pl.y+rn(.1,2),pl.z+Math.sin(a)*r,{n:1,v:.3,dir:[0,1.6,0],life:1.4,size:.09,c:GREEN,a:.9,add:1})}
 if(M&&m.u>.30&&m.u<.72){const p=tip();if(old&&p.distanceTo(old)<14){F.streak([old.x,old.y,old.z],[p.x,p.y,p.z],{w:.9,c:[.03,.05,.05],a:.5,add:0,life:.3});F.streak([old.x,old.y,old.z],[p.x,p.y,p.z],{w:.30,c:[.16,1.4,.65],a:.6,life:.2,th:.6})}old=p}else old=null}
let yaw=0;function lerpYaw(dt){if(!wasOn){wasOn=true;yaw=pl.face;old=null}const d=Math.atan2(Math.sin(pl.face-yaw),Math.cos(pl.face-yaw));yaw+=d*(1-Math.exp(-dt*(act.m?22:9)));return yaw}
export const drop=()=>{grown=0;wasOn=false;old=null;if(K_)K_.root.visible=false};
