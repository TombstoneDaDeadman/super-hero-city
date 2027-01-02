// The cast of the story scenes: people with a part, sculpted and painted from Triune's design sheets the way the playable heroes are (herobake/cast.py,
// cast_pack.py), with faces that live: they blink, look at whoever they talk to, frown, and move their lips while their line is on the screen.
// One of them has the same joints as the people of thugs.js (root.userData.J), so every pose of foemoves.js fits. What is new is on top of that:
// live(f,dt) for the face, pose(f,...) for the body with hands that reach for real things (f.hands) without fighting the pose below them.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import {patch} from './shaders.js';
import {geo,pic,un} from './powerhero.js';
import * as Mv from './foemoves.js';
import {M} from './missions.js';
import {CAST} from './actor-data.js';
const V=T.Vector3,sm=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
// ---- the painted skin ----
/* a place on the resting body, in pixels of the design sheet; then in the picture that was made of it. m: where a view starts on the sheet, where in the picture, how wide */
const TILE=`uniform sampler2D uT;uniform vec4 uS;/* K, axis of the front, of the back, zero of the side */uniform vec4 uP;/* ground, top row, scale, 0 */uniform vec2 uWH;uniform vec3 uF,uSd,uB;
vec3 tile(vec3 m,float X,float y){return texture2D(uT,vec2((m.y+clamp((X-m.x)*uP.z,1.5,m.z-1.5))/uWH.x,clamp((y-uP.y)*uP.z/uWH.y,.001,.999))).rgb;}`;
const COORD=`float y=uP.x-vB.y/uS.x,Xf=uS.y-vB.x/uS.x,Xb=uS.z+vB.x/uS.x,Xs=uS.w+vB.z/uS.x;vec3 a=abs(vBn);float hx=max(length(vBn.xz),1e-4),cs=clamp(a.x/hx,0.,1.),cz=vBn.z/hx;vec3 V=normalize(cameraPosition-vWP);`;
/* comic paint under real light: a soft edge of light from the sky, and never quite black */
const END=`c=c*.60+c*c*.34;float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),3.);gE+=c*(.05+.10*uMid+.05*uNight)+(c*.7+vec3(.008))*rim*(.25+.5*uMid);diffuseColor.rgb=c*uTint;`;
const MASKED=`float knit=.75+.35*sin(vB.y*1500.+sin(atan(vB.x,-vB.z)*90.)*1.2);`;
const body={vd:'attribute float aK;flat varying float vK;varying vec3 vB,vBn;',vc:`vB=position;vBn=normal;vK=aK;
 #ifdef USE_SKINNING
 {vec4 sv=bindMatrix*vec4(transformed,1.);vec4 sk=boneMatX*sv*skinWeight.x+boneMatY*sv*skinWeight.y+boneMatZ*sv*skinWeight.z+boneMatW*sv*skinWeight.w;vWP=(modelMatrix*bindMatrixInverse*sk).xyz;}
 #endif
 `,fd:TILE+'uniform vec3 uA,uTint,uLimY,uSkinN;uniform float uLim[24];uniform vec4 uMask;flat varying float vK;varying vec3 vB,vBn;',
 fc:COORD+`int k=int(vK+.5);{float li=999.;if(k==4)li=uLimY.z;else if((k==0||k==2)&&y<uLimY.y){float q=clamp((y-uLimY.x)/(uLimY.y-uLimY.x)*23.,0.,22.99);int i=int(q);li=mix(uLim[i],uLim[i+1],fract(q));}/* beyond it comes the arm of the drawing */float e=Xf-uS.y,sd=abs(e)-li;/* a seam under the arm, and behind it calmer cloth from further in */if(sd>0.)Xf=uS.y+sign(e)*min(li*.52+sd,li-1.);e=Xb-uS.z;sd=abs(e)-li;if(sd>0.)Xb=uS.z+sign(e)*min(li*.52+sd,li-1.);}vec3 f=mix(tile(uF,Xf,y),tile(uB,Xb,y),smoothstep(-.22,.22,cz)),c;gR=.74;
 if(k==1){bool outer=vBn.x*vB.x>0.;float ws=outer?smoothstep(.60,.82,cs):0.;c=mix(f,tile(uA,Xs,y),ws);}
 else if(k==2||k==3){float ws=smoothstep(.62,.84,cs);if(vBn.x*vB.x<0.)ws*=.85;c=mix(f,tile(uSd,Xs,y),ws);if(k==3)gR=.5;}
 else if(k==4){/* under the chin the drawn shadow; at the sides and behind plain skin */float li=uLimY.z;c=mix(f,uSkinN*(.72+.10*sin(vB.y*90.)),max(smoothstep(.55,.92,abs(-vB.x/uS.x)/li),smoothstep(-.35,.05,cz)));if(uMask.w>1.5){`+MASKED+`c=uMask.rgb*knit;gR=.95;}}
 else c=f;`+END};
const face={vd:'attribute float aK;flat varying float vK;varying vec3 vB,vBn;uniform vec4 uS,uP,uEye,uLip,uMask;uniform vec3 uTalk;uniform float uEarZ,uChin;',
 vc:`vB=position;vBn=normal;vK=aK;if(aK<.5){float y=uP.x-position.y/uS.x,X=abs(position.x)/uS.x;
 /* the jaw drops: everything below the line between the lips, more in the middle than at the corners */
 float fr=smoothstep(uEarZ,uEarZ-.045,position.z),in_=1.-smoothstep(.72,1.0,X/uLip.y),dn=mix(smoothstep(uLip.x-7.,uLip.x+10.,y),step(uLip.x,y),in_);
 float o=uTalk.x*fr*dn*(1.-.45*smoothstep(0.,uLip.y*2.2,X));transformed.y-=o*uS.x*7.5;transformed.z+=o*uS.x*2.4;
 float up=uTalk.x*fr*in_*step(y,uLip.x)*smoothstep(uLip.x-7.,uLip.x-1.,y);transformed.y+=up*uS.x*1.1;
 /* lips pushed forward for o and u */transformed.z-=uTalk.y*uS.x*2.6*fr*in_*smoothstep(8.,2.,abs(y-uLip.x));
 if(uMask.w>1.5)transformed+=normal*.0045;else if(uMask.w>.5&&y>uEye.y+7.&&position.z<uEarZ+.05)transformed+=normal*(.0055+.008*smoothstep(uLip.x,uChin,y));}`,
 fd:TILE+'uniform vec4 uEye,uLip,uMask;uniform vec3 uTalk,uIris,uTint;uniform vec4 uLook;uniform vec3 uBrow;uniform float uEarZ,uChin;uniform vec4 uSkinC;uniform vec3 uHairC,uHat;flat varying float vK;varying vec3 vB,vBn;',
 fc:COORD+`vec3 c;gR=.62;float ax=abs(Xf-uS.y),yy=y,XX=Xf;bool hat=vK>1.5,hair=vK>.5&&!hat;if(vK>.5&&uMask.w>1.5)discard;
 if(vK<.5&&cz<.2){/* brows up, together and down; corners of the mouth */float gb=exp(-pow((y-uBrow.z)/6.5,2.))*smoothstep(30.,24.,ax),inn=smoothstep(uEye.x*1.5,uEye.x*.35,ax);yy+=gb*(uBrow.x*3.2*(uBrow.x>0.?mix(.55,1.,1.-inn*.3):1.)-uBrow.y*(inn*3.6-1.2));
  float gm=exp(-pow((y-uLip.x)/6.,2.))*smoothstep(.35,1.,ax/uLip.y)*smoothstep(1.9,1.,ax/uLip.y);yy+=gm*uTalk.z*2.6;}
 vec3 f=tile(uF,XX,yy),s=tile(uSd,Xs,y),b=tile(uB,Xb,y);float ws=max(smoothstep(.70,.90,cs)*(hair?1.:smoothstep(.50,.80,ax/uSkinC.w)),hair?0.:smoothstep(-.18,.05,cz)*step(cz,.3));c=mix(mix(f,b,smoothstep(-.1,.25,cz)),s,ws);if(hat){float an=atan(vB.x,-(vB.z-uEarZ));c=uHat*(uMask.x<-1.?.9+.2*vBn.y:(.80+.20*sin(an*80.))*(.86+.14*sin(vB.y*900.)));gR=.9;}
 if(!hair&&!hat){/* an ear seen from the front is only skin */float er=smoothstep(uSkinC.w+.5,uSkinC.w+3.,ax)*smoothstep(uEarZ-.03,uEarZ-.015,vB.z)*smoothstep(.85,.6,cs)*step(y,uLip.x+4.)*step(uEye.y-14.,y);c=mix(c,uSkinC.rgb*(cz<0.?.86:.66),er);}
 if(hair){gR=.55;float q=smoothstep(.06,.20,length(c/max(c.r+c.g+c.b,.02)-uSkinC.rgb/(uSkinC.r+uSkinC.g+uSkinC.b))+max(0.,uSkinC.r*.55-c.r)*1.2);c=mix(uHairC,c,q);}
 if(vK<.5&&cz<-.05){/* the eyes: white, iris, pupil and a light in it, under lids that close */
  vec2 e=vec2((ax-uEye.x)/uEye.z,-(y-uEye.y)/uEye.w);float sd_=sign(Xf-uS.y);float q=min(abs(e.x),1.15),up=.68*max(1.-pow(q,2.3),-.35)+.08*e.x,lo=-.66*max(1.-q*q,-.3)+.06*e.x,sh=mix(up*(1.+.16*uLook.w),lo+.02,clamp(uLook.z,0.,1.));
  vec2 w=vec2(fwidth(e.x),fwidth(e.y))+1e-4;float inside=smoothstep(-w.y,w.y,sh-e.y)*smoothstep(-w.y,w.y,e.y-lo)*smoothstep(1.03,1.0,abs(e.x));
  float R=uEye.w*1.02;vec2 p=vec2(ax-uEye.x-sd_*uLook.x*uEye.z*.42,-(y-uEye.y)-(.10+uLook.y*.55)*uEye.w);float r=length(p)/R,rw=fwidth(r)+.001;
  vec3 ey=vec3(.80,.78,.745)*(1.-.38*smoothstep(.1,.9,(e.y-sh)+.75))*(1.-.25*smoothstep(.6,1.,abs(e.x)));vec3 ir=uIris*(.75+.9*smoothstep(.35,.9,r)*smoothstep(.3,-.6,p.y/R));ir=mix(ir,uIris*.25,smoothstep(.80,.95,r));ey=mix(ey,ir,smoothstep(1.+rw,1.-rw,r));ey=mix(ey,vec3(.012),smoothstep(.48+rw,.48-rw,r));
  vec2 hl=p-vec2(-sd_*.34,.36)*R;ey=mix(ey,vec3(1.3),smoothstep(.23,.15,length(hl)/R));
  c=mix(c,ey,inside);if(inside>.5)gR=.2;
  /* lashes above, a thin line below */float th=.22+.14*smoothstep(-.6,.9,e.x),la=smoothstep(th+w.y,th-w.y,abs(e.y-sh-th*.75))*smoothstep(1.13,1.0,abs(e.x-.03)),lb=smoothstep(.13+w.y,.13-w.y,abs(e.y-lo+.08))*smoothstep(1.0,.8,abs(e.x+.05))*.62;c=mix(c,vec3(.016,.012,.012),max(la,lb*(1.-uLook.z)));
  /* between the lips it is dark, with a row of teeth */float m=step(abs(y-uLip.x),.58)*step(ax,uLip.y*.93)*step(.02,uTalk.x);if(m>.5){float t=(y-uLip.x+.55)/1.1;c=mix(vec3(.05,.012,.012),vec3(.62,.60,.56),smoothstep(.42,.30,t)*smoothstep(.04,.10,t)*smoothstep(.78,.6,ax/uLip.y)*step(.12,uTalk.x));if(t>.72)c=vec3(.28,.07,.07);gR=.35;}}
 if(uMask.w>1.5){vec2 h=vec2(max(ax-uEye.x-1.,0.),y-uEye.y-.5);float o=length(vec2(h.x/12.5,h.y/8.2));if(o>1.||cz>-.1){`+MASKED+`c=uMask.rgb*knit*(o<1.22&&cz<-.1?.35:1.);gR=.95;}}
 else if(uMask.w>.5&&!hair){float top=uEye.y+10.5-ax*.10+max(0.,Xs-(uS.w-10.))*-.22;if(y>top&&Xs<uS.w+60.){float fo=sin(ax*.42+y*.20+sin(y*.33)*1.4)*.5+.5;c=uMask.rgb*(.62+.5*smoothstep(.15,.75,fo));vec2 g=fract(vec2(Xf+y,Xf-y)/7.)-.5;c=mix(c,vec3(.66,.62,.55),smoothstep(.13,.09,length(g))*.8);if(y<top+1.6)c*=.25;gR=.9;}}
 `+END};
const hand={vd:'attribute vec3 aC;varying vec3 vC,vB;uniform vec2 uCurl;',vc:`vC=aC;vB=position;{vec3 q=transformed;if(q.z<-.0445||(q.y>-.084&&q.z<-.034)){float t=uCurl.y*smoothstep(-.022,-.085,q.y);q.x-=.030*t;q.z+=.034*t;}else if(q.y<-.084){
  float a=uCurl.x*1.45*smoothstep(-.117,-.127,q.y),s=sin(a),c=cos(a);vec2 o=vec2(.0015,-.122),p=q.xy-o;if(q.y<-.117)p=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);q.xy=p+o;a=uCurl.x*1.35*smoothstep(-.084,-.092,position.y);s=sin(a);c=cos(a);o=vec2(-.001,-.086);p=q.xy-o;q.xy=vec2(p.x*c+p.y*s,-p.x*s+p.y*c)+o;}transformed=q;}`,
 fd:'varying vec3 vC,vB;uniform vec3 uSkin,uTint;',fc:`vec3 V=normalize(cameraPosition-vWP);vec3 c=uSkin*mix(1.,1.22,vC.y);c=mix(c,uSkin*.10,smoothstep(.25,.8,vC.x));gR=.62;`+END};
const lin=h=>{const c=new T.Color(h);return c},rgb=a=>new T.Color().setRGB(a[0]/255,a[1]/255,a[2]/255,T.SRGBColorSpace);
// ---- the files: each person is fetched once, kept as long as a chapter needs them ----
const files={},wait={};let handG=null;
const need=n=>{const o=CAST[n];return o?[o.of||n]:[]};
const shapes={};
async function fetch_(n){const D=await import(`./cast/${n}.js`),d=D.default;if(d.shape)Object.assign(d,(await(shapes[d.shape]||=import(`./cast/${d.shape}.js`))).default);const [gb,gh,tb,th]=await Promise.all([geo(d.body),geoK(d.head),pic(D.body),pic(D.head)]);files[n]={d,gb,gh,tb,th}}
const geoK=async d=>{const g=await geo(d);g.setAttribute('aK',new T.BufferAttribute(Float32Array.from(await un(d.k,Uint8Array)),1));return g};
async function hands_(){const d=(await import('./cast/hand.js')).default,g=await geo(d);g.setAttribute('aC',new T.BufferAttribute(Float32Array.from(await un(d.c,Uint8Array),v=>v/255),3));handG=g}
/** fetch these people; ready(names) tells when they are there */
export const load=async(...names)=>{const L=[...new Set(names.flatMap(need))];await Promise.all([wait.hand||=hands_(),...L.map(n=>wait[n]||=fetch_(n))])};
export const ready=(...names)=>!!handG&&names.every(n=>need(n).every(k=>files[k])),has=n=>!!CAST[n];
/** the pictures leave the graphics card when the chapter is over; they come back by themselves when somebody is needed again */
export const rest=(...names)=>{const only=names.flatMap(need);for(const k in files){if(only.length&&!only.includes(k))continue;files[k].tb.dispose();files[k].th.dispose();files[k].gb.dispose();files[k].gh.dispose()}};
/** for warming up: everything one of them needs on the graphics card */export const pictures=(...names)=>names.flatMap(need).filter(k=>files[k]).flatMap(k=>[files[k].tb,files[k].th]);
// ---- bones ----
function rig(m,o){const root=new T.Group(),J={},v=a=>new V(...a),grp=(par,p)=>{const g=new T.Group();g.position.copy(p);par.add(g);return g},B0=new V(0,.98,0);J.body=grp(root,B0);J.chest=grp(J.body,new V(0,.33,.07));J.head=grp(J.body,v(m.hd).sub(B0));const X=(p,s)=>v(p).multiply(new V(s,1,1)),bone=[root,J.body];
 const limb=(par,off,a,b,s,hold,bendx)=>{const A=X(a,s),B=X(b,s),h=grp(par,A.clone().sub(off));h.rotation.z=s*hold;const u=grp(h,new V()),d=B.clone().sub(A);u.rotation.z=s*Math.atan2(Math.abs(d.x),-d.y)-s*hold;root.updateMatrixWorld(true);const f=grp(u,u.worldToLocal(B));f.rotation.x=bendx;return[u,f]};
 for(const s of[1,-1]){const w=new V(...m.wr).sub(v(m.el)),[a,f]=limb(J.body,B0,m.sh,m.el,s,.05,clamp(Math.atan2(-w.z,-w.y),0,.6));a.fore=f;J[s>0?'ar':'al']=a;bone.push(a,f)}
 for(const s of[1,-1]){const [a,f]=limb(root,new V(),m.hip,m.kn,s,.02,-.06);a.shin=f;J[s>0?'lr':'ll']=a;bone.push(a,f)}
 root.updateMatrixWorld(true);const q=new T.Quaternion();for(const s of[1,-1]){const n=(s>0?J.lr:J.ll).shin,f=grp(n,n.worldToLocal(X(m.an,s)));f.quaternion.copy(n.getWorldQuaternion(q).invert());f.userData.q0=f.quaternion.clone();n.foot=f;bone.push(f)}
 /* hands hang straight on from the forearm */for(const s of[1,-1]){const a=s>0?J.ar:J.al,f=a.fore,h=grp(f,f.worldToLocal(X(m.wr,s)));a.hand=h;h.userData.s=s;const g=a.grip=grp(h,new V(-s*.014*o.hk,-.078*o.hk,-.006));void g}
 bone.push(J.chest,J.head);return{root,J,bone}}
// ---- one of them ----
const spare={};let glassM,ringG,barG;
/** a person of the cast: {root with userData.J, face, dispose()} like thugs.person */
export function make(name){const o=CAST[name],q=spare[name]?.pop();if(q){q.visible=true;reset(q);return q}
 const F=files[o.of||name],{d}=F,fc=d.face,K=fc.K,k=o.head||1,hk=fc.hand*(o.hands||1),{root,J,bone}=rig(d.J,{hk}),mk=(m,z)=>({uS:{value:new T.Vector4(z[0],z[1],z[2],z[3])},uP:{value:new T.Vector4(z[4],m.y0,m.k,0)},uWH:{value:new T.Vector2(m.w,m.h)},uF:{value:new V(...m.F)},uSd:{value:new V(...m.S)},uB:{value:new V(...m.B)}});
 const u={uMask:{value:new T.Vector4(0,0,0,0)},uTint:{value:new T.Color(1,1,1)}},E=fc.eye,U={...u,uEye:{value:new T.Vector4(...E)},uLip:{value:new T.Vector4(fc.mouth[0],fc.mouth[1],0,0)},uTalk:{value:new V()},uLook:{value:new T.Vector4()},uBrow:{value:new V(0,0,fc.brow)},uIris:{value:lin(o.iris||fc.iris).multiplyScalar(1.6)},uEarZ:{value:(fc.ear[2]-fc.zc)*K},uChin:{value:fc.chin}};{const k=rgb(o.skin||fc.skin);U.uSkinC={value:new T.Vector4(k.r,k.g,k.b,fc.face)};U.uHat={value:lin(o.hat||'#222')};U.uHairC={value:lin(o.hair||fc.hair||'#0c0a0a')}}
 if(o.mask){const c=lin(o.mask[1]);u.uMask.value.set(c.r,c.g,c.b,0)}else if(o.flat)u.uMask.value.x=-9;
 const mat=(k,s,un_)=>patch(new T.MeshStandardMaterial(),k,{...s,uniforms:un_}),sk=new T.SkinnedMesh(F.gb,mat('phCastB',body,{...u,...mk(d.mb,d.bS),uA:{value:new V(...d.mb.A)},uLim:{value:d.lim[0]},uLimY:{value:new V(...d.lim[1],d.lim[2])},uSkinN:{value:rgb(o.skin||fc.skin)},uT:{value:F.tb}}));root.add(sk);root.updateMatrixWorld(true);sk.bind(new T.Skeleton(bone),sk.matrixWorld);sk.frustumCulled=false;
 const h=new T.Mesh(F.gh,mat('phCastH',face,{...U,...mk(d.mh,[K,fc.cx,fc.bx,fc.zc,fc.fy]),uT:{value:F.th}}));h.position.set(-d.hd[0]*k,-d.hd[1]*k,-d.hd[2]*k);h.scale.setScalar(k);h.frustumCulled=false;J.head.add(h);const L=[sk,h],skin=rgb(o.skin||fc.skin);
 if(o.glasses){/* thin frames on his nose */const g=new T.Group(),mt=glassM||=new T.MeshStandardMaterial({color:'#1a1614',roughness:.35,metalness:.4}),X=E[0]*K*.95,Y=(fc.fy-E[1]-.4)*K,Z=fc.zf-.017,rg=ringG||=new T.TorusGeometry(.0205,.0017,6,28);for(const s of[1,-1]){const a=new T.Mesh(rg,mt);a.scale.y=.80;a.position.set(s*X,Y,Z);a.rotation.y=-s*.16;const t=new T.Mesh(barG||=new T.BoxGeometry(.0032,.0035,1),mt),e=(fc.ear[2]-fc.zc)*K+.01;t.scale.z=e-Z;t.position.set(s*(X+.0215+(fc.face*K+.004-X-.0215)*.5),Y+.006,(Z+e)/2);t.rotation.y=Math.atan2(s*(fc.face*K+.004-X-.0215),e-Z);g.add(a,t);L.push(a)}const b=new T.Mesh(barG,mt);b.scale.z=.022;b.rotation.y=Math.PI/2;b.position.set(0,Y+.004,Z-.002);g.add(b);h.add(g)}
 const gl=[];J.curl={};for(const k of['ar','al']){const s=k==='ar'?1:-1,c=J.curl[k]={value:new T.Vector2(.18,.1)},m=new T.Mesh(handG,mat('phCastF',hand,{uSkin:gl[gl.length]={value:skin.clone()},uTint:u.uTint,uCurl:c}));m.scale.set(s*hk,hk,hk);m.frustumCulled=false;J[k].hand.add(m);L.push(m)}
 for(const e of L)e.castShadow=e.receiveShadow=true;root.scale.setScalar(o.size);J.eye=((fc.fy-E[1])*K-d.hd[1])*k;
 root.userData={J,keep:true,name,hands:gl,skin:{u,tick:f=>{u.uTint.value.setScalar(1+(f.flash||0))}},face:{U,t:Math.random()*9,blink:1+Math.random()*3,b:0,gaze:[0,0],g:[0,0],dart:0,d:[0,0],talk:0,o:0,r:0,mood:'calm',m:[0,0,0,0]},off:null,cast:true};
 root.dispose=()=>{root.userData.off?.();root.userData.off=null;(spare[name]||=[]).push(root)};reset(root);return root}
/** mask over the face and gloves on, or off */export function mask(root,on){const d=root.userData,o=CAST[d.name];if(!o.mask)return;d.skin.u.uMask.value.w=on?o.mask[0]:0;if(o.gloves)for(const u of d.hands)u.value.copy(on?lin(o.gloves):rgb(o.skin||files[o.of||d.name].d.face.skin))}
function reset(root){const d=root.userData,J=d.J;for(const a of[J.al,J.ar,J.ll,J.lr,J.body,J.head,J.al.fore,J.ar.fore,J.ll.shin,J.lr.shin,J.al.hand,J.ar.hand]){a.sv=null;a.rotation.set(0,0,0)}J.gait=null;mask(root,false);d.skin.u.uTint.value.setScalar(1);d.face.mood='calm';d.face.m=[0,0,0,0];J.curl.al.value.set(.18,.1);J.curl.ar.value.set(.18,.1)}
// ---- the face ----
/** how a face is held: brow up, brow together, corners of the mouth, eyes wide (below 0 narrowed) */
export const MOOD={calm:[0,0,0,0],kind:[.25,-.15,.8,-.1],proud:[.35,0,.55,0],worry:[.75,-.85,-.35,.15],stern:[-.35,.75,-.35,-.25],angry:[-.55,1.1,-.5,.05],fear:[1.05,-.7,-.55,1],shock:[1.25,-.2,-.1,1.2],laugh:[.45,0,1.2,-.5],smirk:[.15,.1,.75,-.3],hurt:[.45,-.9,-.8,-.35],strain:[-.7,1.2,-.6,-.75],sad:[.45,-.9,-.65,-.25],awe:[1.0,-.25,.1,.8],shut:[0,-.1,0,0]};
const OPEN={a:.95,o:.75,e:.6,i:.42,u:.45,y:.35,l:.3,r:.28,h:.4,w:.2,s:.16,t:.18,n:.18,d:.2,g:.25,k:.25,c:.2,m:0,b:0,p:0,f:.06,v:.06},ROUND={o:1,u:1,w:1,q:.6};
/** who is talking: M.talk.by (a person in the scene), or whoever has the name that stands over the line */
const speaks=f=>M.talk&&(M.talk.by?M.talk.by===f:CAST[f.name]?.voice===M.talk.who);
const q_=new T.Quaternion(),e_=new V(),n_=new V();
/** f: somebody of a scene; f.mood, f.look (x,y,z: his eyes go there, y as in Mv.pose), f.eyes (a world point only for the eyes) */
export function live(f,dt){const d=f.m.userData;if(!d.cast)return;const c=d.face,U=c.U,J=d.J;c.t+=dt;
 /* lids */if((c.blink-=dt)<0){c.blink=Math.random()<.15?.22:2+Math.random()*3.6;c.b=1}if(c.b>0)c.b=Math.max(0,c.b-dt*6.5);const lid=c.b>0?Math.sin(Math.min(1,(1-c.b)*1.0)*Math.PI):0,shut=(f.mood||c.mood)==='shut'?1:0;c.sh=lerp(c.sh||0,shut,1-Math.exp(-dt*7));
 /* mood */const Q=MOOD[f.mood||c.mood]||MOOD.calm;for(let i=0;i<4;i++)c.m[i]+=(Q[i]-c.m[i])*(1-Math.exp(-dt*7));
 /* eyes: to what he looks at, in small jumps */let gx=0,gy=0;const t=f.eyes||f.look;if(t){e_.set(t.x,f.eyes?t.y:t.y+1.5+(f.eye||0),t.z);J.head.updateWorldMatrix(true,false);J.head.worldToLocal(e_);e_.y-=J.eye;const D=Math.max(.05,-e_.z);gx=clamp(Math.atan2(e_.x,D)*1.7,-1,1);gy=clamp(Math.atan2(e_.y,Math.hypot(e_.x,D))*1.8,-.9,.8)}if((c.dart-=dt)<0){c.dart=.5+Math.random()*1.8;c.d=[(Math.random()-.5)*.16,(Math.random()-.5)*.10]}const kg=1-Math.exp(-dt*22);c.g[0]+=(gx+c.d[0]-c.g[0])*kg;c.g[1]+=(gy+c.d[1]-c.g[1])*kg;
 U.uLook.value.set(c.g[0],c.g[1],clamp(Math.max(lid,c.sh)+Math.max(0,-c.m[3])*.30-c.g[1]*.14,0,1),Math.max(0,c.m[3]));
 /* lips: the letters of the line, as fast as it is read */let o=0,r=0;if(speaks(f)&&!f.mute){const x=M.talk,key=x.text;if(c.key!==key){c.key=key;c.talk=0;c.dur=Math.max(.8,Math.min((x.t||2)*.9,key.length*.062))}c.talk+=dt;const i=c.talk/c.dur*key.length;if(i<key.length){const L=key[i|0].toLowerCase(),N=key[Math.min(key.length-1,(i|0)+1)].toLowerCase();o=Math.max(OPEN[L]??0,(OPEN[N]??0)*.5);r=ROUND[L]||0;if(/[,.!?…]/.test(L))o=0;if(key[i|0]!==L)o*=1.15;o*=f.loud?1.35:.85}}else c.key=null;
 if(f.gasp)o=Math.max(o,f.gasp);c.o+=(o-c.o)*(1-Math.exp(-dt*(o>c.o?26:17)));c.r+=(r-c.r)*(1-Math.exp(-dt*16));U.uTalk.value.set(clamp(c.o,0,1.25),c.r,c.m[2]);U.uBrow.value.x=c.m[0]+(c.o>.3?.12*Math.sin(c.t*3.1):0);U.uBrow.value.y=c.m[1]}
// ---- the body: the pose below, and on top of it hands that are where they have to be ----
const U_=new V(),W_=new V(),tg=new V(),el=new V(),hint=new V(),x_=new V(),y_=new V(),z_=new V(),m_=new T.Matrix4(),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),pw=new T.Quaternion();
/** bends arm A until its palm (or wrist) is at the world point p; pole: where the elbow points, in the space of the body; rot: how the hand is turned in the world; k: how far on the way */
export function bend(body,A,p,pole,k=1,rot=null,palm=true){const P=A.parent,F=A.fore,Hn=A.hand;P.updateWorldMatrix(true,false);tg.copy(p);const s=P.getWorldScale(z_).x;
 if(palm&&A.grip){/* the wrist stands behind the palm */if(rot)tg.sub(x_.copy(A.grip.position).multiplyScalar(s).applyQuaternion(rot));else{Hn.updateWorldMatrix(true,false);tg.sub(A.grip.getWorldPosition(x_).sub(Hn.getWorldPosition(y_)))}}
 P.worldToLocal(tg).sub(A.position);U_.copy(F.position);W_.copy(Hn.position);const a=U_.length(),b=W_.length(),D=clamp(tg.length(),Math.abs(a-b)+.02,(a+b)*.998);tg.normalize();
 hint.copy(pole).applyQuaternion(body.getWorldQuaternion(q1)).applyQuaternion(P.getWorldQuaternion(pw).invert());hint.addScaledVector(tg,-hint.dot(tg)).normalize();const c=clamp((a*a+D*D-b*b)/(2*a*D),-1,1);el.copy(tg).multiplyScalar(a*c).addScaledVector(hint,a*Math.sqrt(1-c*c));
 /* the elbow is a hinge: it bends forwards about the x of the upper arm */const u=x_.copy(el).normalize().clone(),w=tg.clone().multiplyScalar(D).sub(el).normalize();y_.copy(u).negate();z_.copy(w).addScaledVector(u,-w.dot(u));if(z_.lengthSq()<1e-6)z_.copy(hint).negate();z_.normalize().negate();const X=new V().crossVectors(y_,z_);m_.makeBasis(X,y_,z_);q1.setFromRotationMatrix(m_);q2.setFromUnitVectors(U_.clone().normalize().applyQuaternion(q1),u).multiply(q1);
 const wl=w.applyQuaternion(q3.copy(q2).invert());q3.setFromUnitVectors(W_.clone().normalize(),wl);A.quaternion.slerp(q2,k);F.quaternion.slerp(q3,k);
 if(rot){F.updateWorldMatrix(true,false);q1.copy(F.getWorldQuaternion(pw)).invert().multiply(rot);Hn.quaternion.slerp(q1,k)}}
const LIST=J=>J.all_||=[J.al,J.al.fore,J.al.hand,J.ar,J.ar.fore,J.ar.hand,J.body,J.head,J.ll,J.ll.shin,J.lr,J.lr.shin];
/** the joints as the springs left them. Whatever a scene does on top of a pose has to be taken back before the next step, or the two pull at each other and the arms shake */
export const before=J=>{for(const o of LIST(J))if(o.was_)o.rotation.copy(o.was_)},after=J=>{for(const o of LIST(J))(o.was_||=new T.Euler()).copy(o.rotation)};
const PO={al:new V(-.55,-.75,.35),ar:new V(.55,-.75,.35)};
/** f.hands={al:{at:()=>Vector3 or Vector3, rot, pole, curl}, ar:{...}}: eased in and out, whatever the pose does meanwhile */
export function pose(f,dt,mode,near,dx,dy,dz,D){const J=f.m.userData.J,c=f.m.userData.cast;before(J);Mv.pose(f,dt,mode,near,dx,dy,dz,D);after(J);
 if(c){/* soles flat on the floor as long as he stands on them; breath */const ln=f.m.rotation.x;for(const L of[J.ll,J.lr]){const a=L.rotation.x+L.shin.rotation.x,F=L.shin.foot;q_.setFromAxisAngle(x_.set(1,0,0),-clamp(a+(mode==='walk'||mode==='kneel'?0*ln:0),-1.1,1.1)*(mode==='down'?.25:mode==='kneel'?.3:.86));F.quaternion.copy(F.userData.q0).premultiply(q_)}
  const t=f.m.userData.face.t,br=Math.sin(t*(f.breath||1.9));J.chest.scale.set(1+.010*br,1,1+.016*br)}
 f.over?.(dt,J);f.then?.(dt,J);
 f.m.updateWorldMatrix(true,true);const H=f.hands,S=f.hs||={al:{k:0},ar:{k:0}};for(const s of['al','ar']){const h=H?.[s],q=S[s];if(h){q.h=h;q.k=f.snap2?1:Math.min(1,q.k+dt*(h.quick||3.2))}else q.k=Math.max(0,q.k-dt*3.2);const g=q.h;if(c){const C=J.curl[s].value,w=h?h.curl??.45:f.curl?.[s]??f.curl?.all??.18,th=h?h.thumb??w:w*.7,kk=1-Math.exp(-dt*12);C.x+=(w-C.x)*kk;C.y+=(th-C.y)*kk}if(q.k<=0||!g)continue;const p=typeof g.at==='function'?g.at(f):g.at;if(!p)continue;const k=sm(q.k);bend(J.body,J[s],p,g.pole||PO[s],k,g.rot?(typeof g.rot==='function'?g.rot(f):g.rot):null,g.palm!==false)}f.snap2=false;
 if(c)live(f,dt)}
/** how a hand is turned: fingers along `to`, the back of the hand towards `back` (world directions). side: 'al' or 'ar' */
export function turned(side,to,back,out=new T.Quaternion()){const s=side==='ar'?1:-1,y=to.clone().normalize().negate(),x=back.clone().multiplyScalar(s);x.addScaledVector(y,-x.dot(y)).normalize();const z=new V().crossVectors(x,y);return out.setFromRotationMatrix(m_.makeBasis(x,y,z))}
