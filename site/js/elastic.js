// Elastic Man's one power: his own body, longer, bigger or in another shape. Draws the arms while they stretch, the shapes his hands take
// (fist, sword, hammer, whip, shield), and lengthens the legs and body when he grows tall or springs.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import {patch} from './shaders.js';
import {pl,fig} from './player.js';
import {joints,act} from './figure.js';
import {st} from './heroes.js';
import {geo,un} from './powerhero.js';
import FIST from './fist-data.js';
const V3=T.Vector3,UP=new V3(0,1,0),NR=44,NS=12,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const HEX=`varying vec2 vU,vE;uniform float uHeat;
float hexD(vec2 p){vec2 s=vec2(1.,1.7320508);vec4 i=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-i.xy*s,p-(i.zw+.5)*s);vec2 q=dot(h.xy,h.xy)<dot(h.zw,h.zw)?h.xy:h.zw;q=abs(q);return .5-max(dot(q,s*.5),q.x);}`;
let mat=null;const heat={value:0};
/* aU: place on the honeycomb. aE: x 0 honeycomb, 1 a gold line, 2 plain leather; y how close to the end of the arm */
const material=()=>mat||=patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'elastic',{uniforms:{uHeat:heat},vd:'attribute vec2 aU,aE;varying vec2 vU,vE;',vc:'vU=aU;vE=aE;',fd:HEX,
 fc:`float d=hexD(vU),fw=max(fwidth(vU.x)+fwidth(vU.y),.001),ln=mix(1.-smoothstep(.045,.06+fw*.6,d),.20,smoothstep(.18,.6,fw)),go=1.-smoothstep(.25,.55,abs(vE.x-1.)),z=smoothstep(.10,.20,vE.y)*(1.-smoothstep(1.1,1.4,vE.x)),ring=1.-smoothstep(.0,.03,abs(vE.y-.10));
 float h=smoothstep(.15,1.,vE.y)*(.45+.9*uHeat);vec3 V=normalize(cameraPosition-vWP);vec3 c=mix(vec3(.030,.030,.031),mix(vec3(.055,.024,.014),vec3(.50,.25,.07),ln),z);vec3 gold=vec3(.62,.36,.10);go=max(go,ring);c=mix(c,gold,go);gR=mix(.42,.3,go);gM=.75*go;
 gE+=z*(1.-go)*(vec3(1.,.36,.05)*ln*(.10+.95*h+.6*uNight)+vec3(.75,.13,.012)*(1.-ln)*h*h*.17);gE+=go*vec3(1.,.45,.10)*(.12+uHeat*.9)+envCol(reflect(-V,normalize(vWN)),.35)*c*go*.5;
 float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),3.);gE+=c*(.34*uMid+.10*uNight)+(c*.6+vec3(.012))*rim*(.3+.6*uMid);diffuseColor.rgb=c;`});
const geom=(P,U,E,I)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aU',new T.Float32BufferAttribute(U,2));g.setAttribute('aE',new T.Float32BufferAttribute(E,2));g.setIndex(I);g.computeVertexNormals();return g};
/** a body made of cross-sections. rows: [place along it, half thickness, half width, offset]; pw: 1 a diamond, 2 round, 8 a block; ax: 'y' runs down from the wrist, 'z' across it */
function loft(rows,pw,edge,ax='y',cell=.05,n=20){const P=[],U=[],E=[],I=[];rows.forEach(([a,hx,hz,off=0],r)=>{for(let j=0;j<=n;j++){const t=j/n*Math.PI*2,c=Math.cos(t),s=Math.sin(t),q=1/Math.pow(Math.pow(Math.abs(c),pw)+Math.pow(Math.abs(s),pw),1/pw),x=c*q*hx,z=s*q*hz+off;ax==='y'?P.push(x,-a,z):P.push(x,z-rows.y0,a);U.push(j/n*Math.max(4,Math.round((hx+hz)*4/cell)),a/cell);E.push(edge(a,Math.abs(s*q),r),1);if(r&&j){const k=r*(n+1)+j,w=n+1;I.push(k-w-1,k-1,k-w,k-w,k-1,k)}}});return geom(P,U,E,I)}
function shapes(){const m=material(),G=(...L)=>{const g=new T.Group();for(const q of L){const e=new T.Mesh(q,m);e.castShadow=true;e.frustumCulled=false;g.add(e)}g.visible=false;return g};
 const bl=[];for(let i=0;i<=22;i++){const t=i/22,a=t*1.9;bl.push([a,lerp(.045,.020,sm(0,.2,t))*(t>.86?Math.max(.05,(1-t)/.14):1),t<.18?lerp(.045,.125,sm(0,.18,t)):.125*Math.pow(Math.max(0,1-Math.pow((t-.18)/.82,2.6)),.8)+.002,.12*t*t])}
 const blade=G(loft(bl,1.15,(a,w)=>a>.2?2*sm(.42,.62,w):0,'y',.085,48));
 const hd=[[-.40,.002,.002],[-.395,.19,.19],[-.36,.225,.225],[-.27,.225,.225],[-.255,.205,.205],[0,.20,.20],[.255,.205,.205],[.27,.225,.225],[.36,.225,.225],[.395,.19,.19],[.40,.002,.002]];hd.y0=.62;const hammer=G(loft([[0,.045,.045],[.2,.038,.038],[.6,.04,.04]],2,()=>0),loft(hd,6,(a)=>Math.abs(a)>.385?2:Math.abs(a)>.262?1:0,'z',.11,28));
 /* a six-sided shield, bulging towards the danger */const P=[],U=[],E=[],I=[],N=48,R=14;for(let r=0;r<=R;r++)for(let j=0;j<=N;j++){const t=j/N*Math.PI*2,k=r/R,w=((t%(Math.PI/3))+Math.PI/3)%(Math.PI/3)-Math.PI/6,h=Math.min(1,.93/Math.cos(w)),x=Math.cos(t)*k*h,z=Math.sin(t)*k*h;P.push(x,-.26*(1-k*k)+(k>.97?-.02:0),z);U.push(x/.15,z/.15);E.push(r===R?2:0,1);if(r&&j){const q=r*(N+1)+j;I.push(q-N-2,q-1,q-N-1,q-N-1,q-1,q)}}const shield=G(geom(P,U,E,I));return{blade,hammer,shield}}
/* the big fist is sculpted (herobake/fist_stretch.py) and arrives a moment later */
const fists=[];(async()=>{const g=await geo(FIST),p=g.attributes.position,n=p.count,e=await un(FIST.e,Uint8Array),U=new Float32Array(n*2),E=new Float32Array(n*2);for(let i=0;i<n;i++){U[i*2]=p.getZ(i)/.017;U[i*2+1]=p.getY(i)/.017;E[i*2]=e[i]/100;E[i*2+1]=.85}g.setAttribute('aU',new T.BufferAttribute(U,2));g.setAttribute('aE',new T.BufferAttribute(E,2));for(const m of fists){m.geometry=g}fists.done=g})();
const OPEN=[0,0,0];
class Arm{constructor(s){this.s=s;this.on=false;this.e=new V3();this.d=new V3(0,-1,0);this.z=new V3(1,0,0);this.k=1;this.thin=1;this.bend=new V3();this.shot=null;this.morph={blade:0,hammer:0};const I=[],w=NS+1;for(let i=1;i<NR;i++)for(let j=1;j<w;j++){const k=i*w+j;I.push(k-w-1,k-1,k-w,k-w,k-1,k)}const z=n=>new Float32Array(n);this.g=new T.BufferGeometry();this.g.setAttribute('position',new T.BufferAttribute(z(NR*w*3),3));this.g.setAttribute('normal',new T.BufferAttribute(z(NR*w*3),3));this.g.setAttribute('aU',new T.BufferAttribute(z(NR*w*2),2));this.g.setAttribute('aE',new T.BufferAttribute(z(NR*w*2),2));this.g.setIndex(I)}}
const v=Array.from({length:14},()=>new V3()),m4=new T.Matrix4(),q4=new T.Quaternion(),NY=new V3();
class Elastic{constructor(){this.mesh=new T.Group();this.reset=true;this.arms=null;this.want=0;this.tall=0;this.t=0;this.legs=1;this.spring=0;this.y0=0;this.len=0}
 make(){this.S=shapes();this.arms=[new Arm(1),new Arm(-1)];for(const a of this.arms){a.tube=new T.Mesh(a.g,material());a.tube.frustumCulled=false;a.tube.castShadow=a.tube.receiveShadow=true;a.tip=new T.Group();a.big=new T.Mesh(new T.BufferGeometry(),material());a.big.frustumCulled=false;a.big.castShadow=true;if(fists.done)a.big.geometry=fists.done;fists.push(a.big);a.tip.add(a.big);this.mesh.add(a.tube,a.tip)}this.arms[0].tip.add(this.S.blade,this.S.hammer);this.mesh.add(this.S.shield);this.sh=0}
 /** how much higher the eyes are than at rest */
 lift(){return this.dh+(this.B-1)*.62}
 dh=0;B=1;
 /** throw a fist to a place far away; hit is called when it arrives */
 punch(side,at,foe,hit,o={}){const a=this.arms?.[side>0?0:1];if(!a)return;const D=Math.hypot(at.x-pl.x,at.y-pl.y,at.z-pl.z);a.shot={at:new V3(at.x,at.y,at.z),foe,hit,t:0,T:clamp(D/(o.v||170),.05,.24),back:o.back||.17,k:o.k||1.9,open:o.open,pull:o.pull}}
 /** where a hand is now, or null while the arm is its own length */
 hand(side,o){const a=this.arms?.[side>0?0:1];return a&&a.on?o.copy(a.e):null}
 step(dt){if(dt<1e-4)return;if(!this.arms)this.make();const J=joints();this.t+=dt;if(this.J!==J){this.J=J;for(const a of this.arms){if(a.fist)a.tip.remove(a.fist);a.fist=J.fist?J.fist[a.s>0?0:1]:null;if(a.fist)a.tip.add(a.fist);a.on=false;a.shot=null}}
  this.size(dt,J);fig.updateMatrixWorld(true);if(this.reset){for(const a of this.arms){a.on=false;a.shot=null}this.reset=false}
  const O=fig.position,W=this.W,fw=v[0].set(Math.sin(pl.face),0,-Math.cos(pl.face)),rt=v[1].set(Math.cos(pl.face),0,Math.sin(pl.face)),m=act.m,z=st.zip,hold=st.hold;let most=0;this.mesh.position.copy(O);
  this.sh=lerp(this.sh,st.shield?1:0,1-Math.exp(-dt*(st.shield?20:26)));const C=v[2].set(pl.x+fw.x*1.0*W,pl.y+this.lift()+1.12,pl.z+fw.z*1.0*W);this.S.shield.visible=this.sh>.03;if(this.S.shield.visible){this.S.shield.position.subVectors(C,O);this.S.shield.quaternion.copy(this.aim(fw,rt));this.S.shield.scale.set(this.sh*.92*W,W*Math.max(.05,this.sh),this.sh*.92*W)}
  for(const a of this.arms){const u=a.s>0?J.ar:J.al,sh=v[3].setFromMatrixPosition(u.matrixWorld),nat=J.wl?v[4].copy(J.wl[a.s>0?0:1]):v[4].set(0,-.25,0);nat.applyMatrix4(u.fore.matrixWorld);let go=null,soft=30,k=1,thin=1,grip=1,kind='';const D=v[5].copy(fw),Z=v[6].copy(rt).multiplyScalar(a.s),B=v[7].set(0,0,0),E=v[8];
   if(z){E.set(z.hx,z.hy,z.hz).addScaledVector(rt,a.s*.35);go=E;soft=60;D.subVectors(E,sh).normalize();grip=.35;k=1.5}
   else if(m?.el){const q=m.u,at=m.at[m.at.length-1]*.95;kind=m.el;
    if(kind==='punch'||kind==='mega'){if((kind==='punch')===(a.s<0)){const e=q<at?Math.pow(q/at,1.6):1-Math.pow(clamp((q-at)/(1-at)*1.2,0,1),.8),c=m.c||0;E.copy(sh).addScaledVector(fw,.5+((m.reach||3)+.7)*e);if(m.ty!=null)E.y=lerp(E.y,m.ty,e);else E.y-=.1;go=E;soft=90;k=kind==='mega'?1.6+3.6*c:1.2+1.7*e}}
    else if(kind==='whip'){if(a.s>0){const th=lerp(2,-1.9,sm(.08,.78,q)),L=5*W*Math.sin(Math.PI*clamp(q*1.05,0,1)),lag=th+.55;E.copy(sh).addScaledVector(fw,Math.cos(th)*L).addScaledVector(rt,Math.sin(th)*L);E.y+=Math.sin(q*9)*.35-.25;go=E;soft=200;thin=.55;D.copy(fw).multiplyScalar(Math.cos(th-1)).addScaledVector(rt,Math.sin(th-1));B.copy(fw).multiplyScalar(Math.cos(lag)*L*.45).addScaledVector(rt,Math.sin(lag)*L*.45)}}
    else if(kind==='blade'){if(a.s>0){const th=lerp(1.75,-1.5,sm(.22,.74,q)),dn=lerp(.55,-.45,sm(.22,.74,q));D.copy(fw).multiplyScalar(Math.cos(th)).addScaledVector(rt,Math.sin(th));D.y=dn;D.normalize();E.copy(sh).addScaledVector(D,.85*W);go=E;soft=80;k=1.25*W;Z.copy(fw).multiplyScalar(Math.sin(th)).addScaledVector(rt,-Math.cos(th));Z.y=-.4}}
    else if(kind==='hammer'){const an=q<.3?lerp(.6,2.25,sm(0,.3,q)):lerp(2.25,-.42,Math.pow(clamp((q-.3)/(at-.3),0,1),1.7)),L=(1.35+.5*sm(.3,.55,q))*W;D.copy(fw).multiplyScalar(Math.cos(an));D.y=Math.sin(an);E.copy(sh).addScaledVector(rt,-a.s*.2).addScaledVector(D,L);go=E;soft=80;k=1.75*W;Z.copy(rt);if(a.s<0){kind='';k=1;E.addScaledVector(D,-.25)}}}
   else if(m?.n==='charge'&&a.s>0){E.copy(sh).addScaledVector(fw,-.35).addScaledVector(rt,.42+.25*m.u);E.y+=.05;E.x+=Math.sin(this.t*47)*.012*m.u;go=E;k=1+3*m.u;most=Math.max(most,m.u)}
   if(!go&&a.shot){const s=a.shot;s.t+=dt;const f=s.foe;if(f&&!f.dead&&s.t<s.T)s.at.set(f.p.x,f.p.y+(f.eye||0),f.p.z);const e=s.t<s.T?Math.pow(s.t/s.T,1.3):1-clamp((s.t-s.T)/s.back,0,1);if(s.t>=s.T&&s.hit){const h=s.hit;s.hit=null;h()}E.lerpVectors(nat,s.at,e);D.subVectors(s.at,sh).normalize();B.set(0,.6*Math.sin(e*3),0);go=E;soft=1e4;k=lerp(1,s.k,e);grip=s.open?.3:1;if(s.t>s.T+s.back)a.shot=null}
   if(!go&&hold){const b=hold;E.copy(b.p);const R=Math.max(b.h.x,b.h.z);E.addScaledVector(rt,a.s*R*.86);D.copy(b.p).sub(sh).normalize();go=E;soft=26;grip=.25;k=clamp(1+R*.8,1,2.6);B.set(0,-.4,0).addScaledVector(rt,a.s*R*.5)}
   if(!go&&this.sh>.25){E.copy(C).addScaledVector(rt,a.s*.3*W).addScaledVector(fw,-.05);go=E;kind='shield'}
   // out it goes, and home again when nothing wants it
   if(go){if(!a.on){a.on=true;a.e.copy(nat);a.k=1}a.e.lerp(go,1-Math.exp(-dt*soft));a.d.lerp(D,soft>300?1:1-Math.exp(-dt*40)).normalize();a.z.copy(Z);a.k=lerp(a.k,k,1-Math.exp(-dt*(soft>300?60:26)));a.bend.lerp(B,1-Math.exp(-dt*40));a.thin=lerp(a.thin,thin,1-Math.exp(-dt*30));a.kind=kind}
   else if(a.on){a.e.lerp(nat,1-Math.exp(-dt*22));a.k=lerp(a.k,1,1-Math.exp(-dt*24));a.bend.multiplyScalar(Math.exp(-dt*20));a.thin=lerp(a.thin,1,1-Math.exp(-dt*20));a.kind='';const el=v[9].setFromMatrixPosition(u.fore.matrixWorld);a.d.lerp(v[10].subVectors(nat,el).normalize(),1-Math.exp(-dt*20)).normalize();if(a.e.distanceTo(nat)<.05+pl.speed*dt&&a.k<1.08)a.on=false}
   if(J.cut)J.cut.value[a.s>0?'x':'y']=a.on?1:0;else u.fore.visible=!a.on;a.tube.visible=a.tip.visible=a.on;if(!a.on)continue;
   /* the upper arm points where the arm is going */if(go){const inv=m4.copy(u.parent.matrixWorld).invert(),d=v[9].copy(a.e).applyMatrix4(inv).sub(v[10].copy(u.position)).normalize(),f=v[11].copy(u.fore.position).normalize();q4.setFromUnitVectors(f,d);u.quaternion.slerp(q4,a.kind==='shield'?.6:.85);u.updateMatrixWorld(true)}
   const el=v[9].setFromMatrixPosition(u.fore.matrixWorld),L=el.distanceTo(a.e);most=Math.max(most,clamp(L/11,0,1));this.tube(a,el,v[10].subVectors(el,v[3].setFromMatrixPosition(u.matrixWorld)).normalize(),L,O,W);
   const T=a.tip;T.position.subVectors(a.e,O);T.quaternion.copy(this.aim(a.d,a.z));for(const n of['blade','hammer']){const M=a.morph[n]=lerp(a.morph[n],a.kind===n?1:0,1-Math.exp(-dt*30));if(a.s>0){this.S[n].visible=M>.03;this.S[n].scale.setScalar(Math.max(.01,M)*a.k)}}
   const free=1-Math.max(a.morph.blade,a.morph.hammer),hide=a.kind==='whip'||a.kind==='shield'?0:1;a.fs=lerp(a.fs??1,hide*free,1-Math.exp(-dt*30));const q=Math.max(.05,a.fs)*a.k*lerp(1,W,this.tall),open=grip<.5&&go&&a.fist;a.big.visible=a.fs>.05&&!open;a.big.scale.set(q*a.s,q,q);if(a.fist){a.fist.visible=a.fs>.05&&!!open;a.fist.scale.setScalar(q);a.fist.userData.grip.value=grip}}
  this.len=most;heat.value=lerp(heat.value,Math.max(most,this.tall*.45,this.sh*.35),1-Math.exp(-dt*10));if(J.heat)J.heat.value=heat.value}
 /** turn something so that its -y runs along d and its z lies near z */
 aim(d,z){const y=NY.copy(d).negate().normalize(),Z=v[12].copy(z).addScaledVector(y,-z.dot(y));if(Z.lengthSq()<1e-4)Z.set(y.y,y.z,y.x).addScaledVector(y,-(y.y*y.x+y.z*y.y+y.x*y.z));Z.normalize();const X=v[13].crossVectors(y,Z);m4.makeBasis(X,y,Z);return q4.setFromRotationMatrix(m4)}
 tube(a,p0,t0,L,O,W){const P=a.g.attributes.position.array,N=a.g.attributes.normal.array,U=a.g.attributes.aU.array,E=a.g.attributes.aE.array,h=Math.min(L*.36,4.5),X=[p0.x-O.x,p0.y-O.y,p0.z-O.z],e=[a.e.x-O.x,a.e.y-O.y,a.e.z-O.z],b=[a.bend.x,a.bend.y,a.bend.z],T0=[t0.x,t0.y,t0.z],T1=[a.d.x,a.d.y,a.d.z],c1=[0,1,2].map(i=>X[i]+T0[i]*h+b[i]*.6),c2=[0,1,2].map(i=>e[i]-T1[i]*h+b[i]*.7);
  const w=NS+1,cells=6*(1+Math.max(0,L/.27-1)*.24),mid=1-.30*clamp(L/10,0,1),whip=a.kind==='whip'?1:0;a.whip=lerp(a.whip||0,whip,.35);let nx=0,ny=0,nz=0;const S=lerp(1,W,this.tall),end=.034*Math.max(1,a.k*(a.kind==='blade'||a.kind==='hammer'?.9:1))*S;
  for(let i=0;i<NR;i++){const t=i/(NR-1),q=1-t,B=[q*q*q,3*q*q*t,3*q*t*t,t*t*t],p=OPEN;const d=[0,0,0];for(let j=0;j<3;j++){p[j]=X[j]*B[0]+c1[j]*B[1]+c2[j]*B[2]+e[j]*B[3];d[j]=3*(q*q*(c1[j]-X[j])+2*q*t*(c2[j]-c1[j])+t*t*(e[j]-c2[j]))}let l=Math.hypot(...d)||1;const dx=d[0]/l,dy=d[1]/l,dz=d[2]/l;
   if(!i){const s=Math.abs(dy)<.9;nx=s?0:1;ny=s?1:0;nz=0}const k=nx*dx+ny*dy+nz*dz;nx-=dx*k;ny-=dy*k;nz-=dz*k;l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;const bx=dy*nz-dz*ny,by=dz*nx-dx*nz,bz=dx*ny-dy*nx;
   const bulge=Math.sin(Math.min(1,t*2.4)*Math.PI)*.012,r=(lerp(.053*S,end,sm(0,1,t))+bulge*S)*lerp(1,mid,Math.sin(Math.PI*t))*lerp(1,a.thin,sm(0,.3,t))*lerp(1,Math.max(.12,1-Math.pow(t,1.5)*.95),a.whip);
   const sd=t*L,ey=sd<.07||L<.12?Math.min(sd/.7,1):.1+.9*(sd-.07)/(L-.07);
   for(let j=0;j<w;j++){const g=j/NS*Math.PI*2,c=Math.cos(g),s=Math.sin(g),o=(i*w+j)*3,f=(i*w+j)*2,x=nx*c+bx*s,y=ny*c+by*s,z=nz*c+bz*s;P[o]=p[0]+x*r;P[o+1]=p[1]+y*r;P[o+2]=p[2]+z*r;N[o]=x;N[o+1]=y;N[o+2]=z;U[f]=j/NS*5;U[f+1]=t*cells;E[f]=t>.985&&a.kind!=='whip'?1:0;E[f+1]=ey}}
  for(const n of['position','normal','aU','aE'])a.g.attributes[n].needsUpdate=true}
 /** tall: long legs, longer body, bigger all round. A jump leaves the feet behind on the ground for a moment, a run makes long strides */
 size(dt,J){this.tall=lerp(this.tall,this.want,1-Math.exp(-dt*(this.want?4.2:6.5)));if(Math.abs(this.tall-this.want)<.002)this.tall=this.want;const t=this.tall,W=this.W=1+1.15*t,B=this.B=1+1.45*t,run=pl.ground&&!pl.up&&!pl.indoor?sm(8,14,pl.speed)*.22*(1-t):0;
  if(pl.ground)this.y0=pl.y;let up=0;if(this.spring>0){this.spring-=dt;if(pl.ground&&this.spring<.75||pl.vy<2)this.spring=0;else up=clamp((pl.y-this.y0)/.8,0,3.6)}this.up=lerp(this.up||0,up,1-Math.exp(-dt*(up?40:14)));this.stride=lerp(this.stride||0,run,1-Math.exp(-dt*6));
  const S=1+t*5.4+this.up+this.stride;this.dh=.80*(S-1-this.up)+.175*(W-1);for(const l of[J.ll,J.lr]){l.scale.set(W,S,W);if(t>.02||this.up>.05){l.shin.rotation.x*=lerp(1,.45,Math.max(t,Math.min(1,this.up)));l.rotation.x*=lerp(1,.40,t)}/* a stretched leg would skew a turning foot */const f=l.shin.foot;if(f&&S>1.001)f.quaternion.slerp(f.userData.rest||=f.quaternion.clone().identity(),clamp((S-1)*2.2,0,1))}
  if(J.long)J.long.value.set(S,W/S,Math.tan(clamp(J.lr.shin.rotation.x,-1.3,1.3))*(1-1/S),Math.tan(clamp(J.ll.shin.rotation.x,-1.3,1.3))*(1-1/S));J.body.scale.set(W,B,W);{const q=1+.75*t;J.head.scale.set(q/W,q/B,q/W)};fig.children[0].position.y=this.dh}}
export const elastic=new Elastic();
