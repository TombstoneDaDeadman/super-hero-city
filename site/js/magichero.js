// The magic wielder as Triune's comic draws them: a sculpted body with the design sheet projected on it, gold armour, the uneven long coat as
// computed cloth (coat.js) and a ponytail that swings.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import {patch} from './shaders.js';
import {pl,fig} from './player.js';
import {pic,geo,rig,skinned,skin} from './powerhero.js';
import {Coat} from './coat.js';
const MAP=`vec2 fr=vec2(179.-abs(vB.x)/uK,728.-vB.y/uK);float sx=848.-vB.z/uK;vec3 a=abs(vBn);float hx=max(length(vBn.xz),1e-4);float cs=clamp(a.x/hx,0.,1.),cz=vBn.z/hx;`;
const NAVY='vec3(.036,.038,.072)';
// gold and copper are told from cloth by their colour and shine like metal
const GOLD=`vec3 V=normalize(cameraPosition-vWP);float go=smoothstep(1.35,2.1,c.r/(c.b+.012))*smoothstep(.05,.12,c.r);gR=mix(.56,.30,go);gM=.8*go;c*=mix(.92,1.06,go);gE+=envCol(reflect(-V,normalize(vWN)),.3)*c*go*.7;`;
const END=`float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),3.);gE+=c*(.40*uMid+.16*uNight)+(c*.6+vec3(.004,.005,.009))*rim*(.3+.6*uMid);diffuseColor.rgb=c;`;
const body={...skin,fd:`uniform sampler2D uT,uTo,uFr,uBk;uniform float uK,uChg;flat varying float vK;varying vec3 vB,vBn;vec3 tl(float x0,float w,vec2 p){return texture2D(uT,vec2((x0+clamp(p.x,1.,w-1.))/1437.,clamp(p.y/2124.,.001,.999))).rgb;}`,
 fc:MAP+`int k=int(vK+.5);float y=(fr.y-24.)*3.;vec3 c,plain=${NAVY}*(.85+.3*vn(vB.xy*70.+vB.z*53.));
 if(k==4||k==8||k==10||k==11){c=vec3(.56,.30,.085)*(.82+.3*vn(vB.xy*38.+vB.z*31.));}
 else if(k==7){vec3 f=texture2D(uFr,clamp(vec2((179.-vB.x/uK-73.)*4./848.,(fr.y-130.)*4./960.),.003,.997)).rgb,b=texture2D(uBk,clamp(vec2((1166.+vB.x/uK-1020.)*3./876.,(fr.y-104.)*3./1680.),.003,.997)).rgb;c=mix(cz>0.?b:f,plain,smoothstep(cz>0.?.72:.90,.97,cs));}
 else if(k==0){vec3 f=texture2D(uTo,clamp(vec2((fr.x-120.)*7./441.,(fr.y-130.)*7./1904.),.003,.997)).rgb;c=mix(f,plain,max(smoothstep(.86,.97,cs),step(0.,cz)));if(fr.y>402.)c=plain;}
 else{vec3 f=cz>0.?tl(975.,462.,vec2((1166.-abs(vB.x)/uK-1016.)*3.,y)):tl(0.,525.,vec2((fr.x-8.)*3.,y)),s=tl(525.,450.,vec2((sx-775.)*3.,y));if(k==1&&fr.y<236.){f=s=plain;}if(k==2&&fr.y<452.)s=mix(plain,f,.35);
  float ws=smoothstep(.62,.80,cs);/* the inner side of a limb is not on the sheet */if(vBn.x*vB.x<0.)ws*=k==3?1.:.0;c=mix(f,s,ws);if(k==3&&vB.y<.030)c=vec3(.50,.32,.11);}
 float cy=k==1?smoothstep(.035,.14,c.b-c.r*1.35)*smoothstep(.10,.24,c.g):0.;
 `+GOLD+`gE+=c*cy*(.8+2.2*uNight+3.*uChg);
 if(k==1){float tip=(1.-smoothstep(.79,.865,vB.y));gE+=vec3(.05,.42,1.)*tip*uChg*(1.1+.5*uNight);}
 `+END};
const face={vd:'varying vec3 vB,vBn;',vc:'vB=position;vBn=normal;',fd:'uniform sampler2D uT;uniform float uK;varying vec3 vB,vBn;vec3 tl(float x0,float w,vec2 p){return texture2D(uT,vec2((x0+clamp(p.x,2.,w-2.))/1624.,clamp(p.y/1024.,.002,.998))).rgb;}',
 fc:MAP+`float y=(fr.y-36.)*8.;vec3 f=tl(0.,784.,vec2((179.-vB.x/uK-130.)*8.,y)),s=tl(784.,840.,vec2((sx-800.)*8.,y)),pn=vec3(.60,.36,.24);s=mix(s,pn,1.-smoothstep(832.,840.,sx));s=mix(pn,s,smoothstep(88.,92.,fr.y));
 float ws=max(smoothstep(.74,.92,cs),smoothstep(-.12,.1,cz))*(1.-smoothstep(862.,876.,sx));vec3 c=mix(f,s,ws),V=normalize(cameraPosition-vWP);gR=.5;gE+=c*vec3(1.,.42,.24)*(.035*uDay+.05*uMid)+c*(.16*uMid+.05*uNight);float rim=pow(clamp(1.-dot(normalize(vWN),V),0.,1.),3.);gE+=c*rim*.25*uMid;diffuseColor.rgb=c;`};
const SHINE=`vec3 V=normalize(cameraPosition-vWP);float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),2.5);gR=.55;gE+=vec3(.020,.020,.026)*rim*(.4+uMid)*st;diffuseColor.rgb=c;`;
const hair={vd:'varying vec3 vB;',vc:'vB=position;',fd:'varying vec3 vB;uniform vec3 uTi,uCe;',fc:`vec3 q=vB-uCe,e2=normalize(vec3(0.,-uTi.z,uTi.y));float u=dot(q,uTi),b=dot(q,e2);float an=abs(q.x)+abs(b)>1e-5?atan(q.x,b):0.;float st=.45+1.1*vn(vec2(an*60.,u*6.))*(.6+.8*vn(vec2(an*150.,u*9.)));vec3 c=vec3(.013,.011,.012)*st;`+SHINE};
const tail={vd:'attribute vec2 aU;varying vec2 vU;',vc:'vU=aU;',fd:'varying vec2 vU;',fc:`float st=.4+1.2*vn(vec2(vU.x*44.,vU.y*7.))*(.6+.8*vn(vec2(vU.x*120.,vU.y*11.)));vec3 c=vec3(.013,.011,.012)*st;if(vU.y<.045)c=vec3(.006);`+SHINE};
// the cut of the coat, measured on the sheet: long on their right, short on their left
const TAB=[[342,56,56,889,67,792],[350,59,59,890,72,787],[365,63,63,889,78,781],[380,67,66,888,83,777],[420,77,73,881,93,769],[460,87,79,874,102,765],[500,97,87,868,112,760],[550,108,91,860,129,752],[600,112,93,852,139,743],[650,115,95,846,141,735]];
export const curve=(L,u)=>{let i=0;while(i<L.length-2&&L[i+1][0]<u)i++;const [a,b]=L[i],[c,d]=L[i+1],t=clamp((u-a)/(c-a),0,1);return lerp(b,d,t*t*(3-2*t))};
const HR=[[0,650],[.3,614],[.62,602],[1,622]],HL=[[0,516],[.35,494],[.7,522],[1,558]];
const cloth=(tex)=>patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'mgCoat',{uniforms:{uBk:{value:tex}},vd:'attribute vec2 aU;attribute vec3 aR;varying vec2 vU;varying vec3 vR;',vc:'vU=aU;vR=aR;',fd:`uniform sampler2D uBk;varying vec2 vU;varying vec3 vR;
  float swirl(vec2 p){vec2 i=floor(p);float m=0.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 o=i+vec2(float(a),float(b));vec2 d=p-o-.5-.35*vec2(sin(o.x*7.1+o.y*3.3),cos(o.y*5.7+o.x*2.9));float r=length(d);if(r<.95){float w=abs(fract(r*5.)-.5);m=max(m,(1.-smoothstep(.06,.17,w))*(1.-smoothstep(.75,.95,r)));}}return m;}`,
 fc:`float trim=max(1.-smoothstep(.011,.015,vU.x),smoothstep(.983,.987,vU.y));float low=smoothstep(.62,1.,vU.y);float sw=swirl(vec2(vU.x*4.6,vU.y*7.5));vec3 plain=mix(${NAVY}*(.8+.35*vn(vec2(vU.x*18.,vU.y*8.))),vec3(.12,.20,.27),low*low*.9);vec3 c;
  if(gl_FrontFacing==false){c=mix(vec3(.050,.125,.165),vec3(.11,.235,.29),sw*.7)*(.55+.75*vU.y)*(.8+.3*vU.y);}
  else{vec3 b=texture2D(uBk,clamp(vec2((1166.+vR.x-1020.)*3./876.,(vR.y-104.)*3./1680.),.003,.997)).rgb;c=mix(plain,b,1.-smoothstep(797.,815.,vR.z));c+=vec3(.05,.10,.12)*sw*low*low*.6;}
  c=mix(c,vec3(.56,.30,.085),trim);`+GOLD+END});
/** hair gathered low at the back: a chain that hangs, swings and never goes through the coat */
export class Tail{constructor(J,tie,hd,o={}){this.o_=o;this.k=o.s||1;this.J=J;this.n=11;this.l=(o.len||.36)*this.k/(this.n-1);this.a=new T.Vector3(...tie).sub(new T.Vector3(...hd));this.p=[];this.o=[];for(let i=0;i<this.n;i++){this.p.push(new T.Vector3());this.o.push(new T.Vector3())}this.reset=true;this.t=0;this.top=new T.Vector3();this.R=21;this.S=14;
  const uv=[],ix=[],g=new T.BufferGeometry();for(let i=0;i<this.R;i++)for(let j=0;j<=this.S;j++){uv.push(j/this.S,i/(this.R-1));if(i&&j){const k=i*(this.S+1)+j,w=this.S+1;ix.push(k-w-1,k-w,k-1,k-1,k-w,k)}}
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(this.R*(this.S+1)*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(this.R*(this.S+1)*3),3));g.setAttribute('aU',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
  const W=this.W=o.W||[[0,6],[.06,7.4],[.16,10],[.30,15],[.46,18.5],[.6,18.5],[.76,14],[.9,7.5],[1,1]];if(o.mat)g.setAttribute('aW',new T.Float32BufferAttribute(uv.flatMap((q,i)=>i&1?[curve(W,q)]:[]),1));this.mesh=new T.Mesh(g,o.mat||patch(new T.MeshStandardMaterial(),'mgTail',tail));this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.receiveShadow=true;this.A=new T.Vector3();this.B=new T.Vector3();this.C=new T.Vector3();this.I=new T.Matrix4();this.X=new T.Vector3()}
 step(dt){const {J,p,o,n,l,A,B,C}=this;this.t+=dt;J.head.updateWorldMatrix(true,false);J.body.updateWorldMatrix(true,false);A.copy(this.a).applyMatrix4(J.head.matrixWorld);if(this.reset||A.distanceToSquared(this.top)>40){for(let i=0;i<n;i++){p[i].copy(A);p[i].y-=i*l;o[i].copy(p[i])}this.top.copy(A);this.reset=false}
  B.subVectors(A,this.top);this.top.copy(A);for(let i=0;i<n;i++){p[i].add(B);o[i].add(B)}const I=this.I.copy(J.body.matrixWorld).invert(),who=this.who||pl/* whose hair it is */,sp=Math.hypot(who.vx,who.vy,who.vz),f=Math.min(1,20/(sp||1)),h=dt/3;
  for(let s=0;s<3;s++){for(let i=1;i<n;i++){const q=p[i],w=o[i],k=i/(n-1),dm=Math.exp(-h*5),gu=Math.sin(this.t*(4+sp*.3)+i*.6)*Math.min(5,.2+sp*.16)*k,x=q.x,y=q.y,z=q.z;q.x+=(x-w.x)*dm+(-who.vx*f*1.1+gu*J.body.matrixWorld.elements[0])*h*h;q.y+=(y-w.y)*dm+(-9-who.vy*f*1.1+sp*.04)*h*h;q.z+=(z-w.z)*dm+(-who.vz*f*1.1+gu*J.body.matrixWorld.elements[2])*h*h;w.set(x,y,z)}
   for(let it=0;it<3;it++){p[0].copy(A);for(let i=1;i<n;i++){C.subVectors(p[i],p[i-1]);const d=C.length()||1e-5;C.multiplyScalar((d-l)/d);if(i>1){p[i-1].addScaledVector(C,.5);p[i].addScaledVector(C,-.5)}else p[i].sub(C);
     /* the back, as a soft wall in the body's own space (hips 0, neck about .63) */C.copy(p[i]).applyMatrix4(I);const oy=this.o_.over||.80,over=C.y>oy;if(over)C.y=oy;const wall=this.o_.wall?this.o_.wall(C.y):C.y>.68?.122:C.y>.6?lerp(.150,.122,(C.y-.6)/.08):C.y>.42?.172:.150;const in_=Math.abs(C.x)<(this.o_.wall?.4:.24)&&C.z<wall&&C.z>-.12&&C.y>-.05;if(in_)C.z=wall;if(in_||over){p[i].copy(C.applyMatrix4(J.body.matrixWorld))}}}
   /* never longer than it is */for(let i=1;i<n;i++){C.subVectors(p[i],p[i-1]);const d=C.length();if(d>l*1.12){const q=l*1.12/d;p[i].copy(p[i-1]).addScaledVector(C,q)}}}
  /* turned round in an instant, it would be caught inside the chest: let it fall into place behind */C.copy(p[8]).applyMatrix4(I);if(Math.abs(C.x)<.17&&C.z<.03&&C.z>-.45&&C.y<.8)for(let i=1;i<n;i++){p[i].copy(this.a).add(J.head.position);p[i].y-=i*l;p[i].z=Math.max(p[i].z,.18);p[i].applyMatrix4(J.body.matrixWorld);o[i].copy(p[i])}
  const P=this.mesh.geometry.attributes.position.array,Q=this.mesh.geometry.attributes.normal.array,O=this.o3||fig.position,R=this.R,S=this.S,X=this.X.setFromMatrixColumn(J.body.matrixWorld,0),W=this.W,jag=this.o_.jag||0,dep=this.o_.dep,ks=this.k;
  this.mesh.position.set(0,0,0);const T0=this.T0||=new T.Vector3(),N0=this.N0||=new T.Vector3(),X0=this.X0||=new T.Vector3();
  for(let i=0;i<R;i++){const v=i/(R-1),y=v*(n-1),a=Math.min(n-2,y|0),t=y-a,at=k=>p[clamp(k,0,n-1)];const c=(d)=>{const e=at(a-1).getComponent(d),g=at(a).getComponent(d),h=at(a+1).getComponent(d),m=at(a+2).getComponent(d);return .5*(2*g+(h-e)*t+(2*e-5*g+4*h-m)*t*t+(3*g-e-3*h+m)*t*t*t)};
   T0.subVectors(at(a+1),at(a)).normalize();X0.copy(X).addScaledVector(T0,-X.dot(T0));if(X0.lengthSq()<1e-4)X0.set(1,0,0);X0.normalize();N0.crossVectors(T0,X0).normalize();const w=curve(W,v)*.002775*1.05*ks,dp=dep?curve(dep,v)*.002775*ks:w*.72,cx=c(0)-O.x,cy=c(1)-O.y,cz=c(2)-O.z,low=jag*ks*clamp(v*1.6-.55,0,1);
   for(let j=0;j<=S;j++){const an=j/S*Math.PI*2,ca=Math.cos(an),sa=Math.sin(an),lump=1+.07*Math.sin(an*5+v*5),e=(i*(S+1)+j)*3,nx=ca/w,ny=sa/dp,nl=Math.hypot(nx,ny)||1,dn=low?low*(Math.sin(ca*8.5+.6)+.6*Math.sin(ca*17)-.6-ca*ca*.8):0;P[e]=cx+(X0.x*ca*w+N0.x*sa*dp)*lump+T0.x*dn;P[e+1]=cy+(X0.y*ca*w+N0.y*sa*dp)*lump+T0.y*dn;P[e+2]=cz+(X0.z*ca*w+N0.z*sa*dp)*lump+T0.z*dn;Q[e]=(X0.x*nx+N0.x*ny)/nl;Q[e+1]=(X0.y*nx+N0.y*ny)/nl;Q[e+2]=(X0.z*nx+N0.z*ny)/nl}}
  this.mesh.geometry.attributes.position.needsUpdate=this.mesh.geometry.attributes.normal.needsUpdate=true}}
class Robe extends Coat{constructor(J,cut,tl){super(J,cut);this.tail=tl;this.mesh.add(tl.mesh)}step(dt){if(dt<1e-4)return;if(this.reset)this.tail.reset=true;super.step(dt,false);this.tail.step(dt)}}
/** build them; the same {root,J} as the stand-in, plus the coat that takes the place of a cape */
export async function hero(){const D=await import('./magichero-data.js'),d=D.default,[gb,gh,gr,tb,tt,tf,tk,th]=await Promise.all([geo(d.body),geo(d.head),geo(d.hair),pic(D.bodyPic),pic(D.torsoPic),pic(D.frontPic),pic(D.backPic),pic(D.headPic)]),m=d.J,{root,J,bone}=rig(m,.11,.04);J.glow={value:0};
 const U={uK:{value:d.K},uGrip:J.grip,uChg:J.glow},V=a=>new T.Vector3(...a),ax=V(m.tie).sub(V(m.cen)).normalize(),M=(k,o)=>patch(new T.MeshStandardMaterial(),k,o);
 const L=[skinned(gb,M('mgBody',{...body,uniforms:{...U,uT:{value:tb},uTo:{value:tt},uFr:{value:tf},uBk:{value:tk}}}),root,bone)];
 for(const [g,q] of[[gh,M('mgHead',{...face,uniforms:{...U,uT:{value:th}}})],[gr,M('mgHair',{...hair,uniforms:{uTi:{value:ax},uCe:{value:V(m.cen)}}})]]){const e=new T.Mesh(g,q);e.position.set(-m.hd[0],-m.hd[1],-m.hd[2]);J.head.add(e);L.push(e)}
 for(const e of L)e.castShadow=e.receiveShadow=true;J.eye=[.0405,(728-96)*d.K-m.hd[1],(848-886)*d.K-m.hd[2]];
 return{root,J,coat:new Robe(J,{tab:TAB,top:342,slit:468,gap:.05,close:4,fold:.010,hem:(s,u)=>curve(s>0?HR:HL,u),mat:()=>cloth(tk)},new Tail(J,m.tie,m.hd))}}
