// The city's criminals: detailed people with their own faces, clothes, masks and weapons, and what each of them is good at.
// Bodies are put together from the pieces the townspeople wear (wardrobe.js), on bones, so that march() in missions.js can walk them.
// The war machines get their weapons and habits here too: a role is a weapon and a way to use it.
import * as T from 'three';
import {Builder,C,clamp} from './util.js';
import {patch,outdoor} from './shaders.js';
import {pieces,PAINTS,v28,HAIR,SKIN,DENIM,CHINO,load as dress} from './wardrobe.js';
import {gun} from './figure.js';
import * as K from './player.js';
import * as H from './heroes.js';
import * as F from './fx.js';
import * as Sfx from './sound.js';
import * as W from './wilds.js';
import {BODY,R,shootAt,hurt,trooper,hook} from './missions.js';
const {pl}=K,V3=T.Vector3,pick=a=>a[Math.random()*a.length|0],c1=h=>{const c=C(h);return[c[0],c[1],c[2]]};
export const ready=()=>!!pieces();
// Somebody with a look of their own (kin.js) has: sd the seed of the face, look the clothes, shape(x,y,z,kind) a change of the body, size.
// ---- who they are. mask: 1 a scarf over nose and mouth, 2 a balaclava ----
const TOPS=[['#1d2025','#2a2f38','#3b2a26','#2d3a2c','#4a1f1f'],['#14161a','#26303f','#4a2320','#38402c','#5a4a2c'],['#c9c4b8','#30343a','#5a1f1c','#23303f','#4a4f3a']];
export const WHO={
 hood:{near:['head_m','m_hoodie','m_jeans','s_sneak','hand_m','h_short'],top:TOPS[0],mask:1,bw:1.02},
 cap:{near:['head_m','m_puffer','m_jeans','s_sneak','hand_m','h_cap'],top:TOPS[1],mask:1,bw:1.0},
 tee:{near:['head_m','m_tee','arm_m','m_jeans','s_boot','beard'],top:TOPS[2],mask:0,bw:1.14,crop:1},
 ski:{near:['head_m','m_hoodie','m_jeans','s_boot','hand_m'],top:TOPS[1],mask:2,bw:1.08},
 girl:{near:['head_f','f_puffer','f_jeans','s_fsneak','hand_f','h_pony'],top:TOPS[1],mask:1,bw:1.02,f:1},
 /* the police, see police.js; kit puts the uniform on */cop:{near:['head_m','m_shirt','m_jeans','s_dress','hand_m'],top:['#1c2539','#1a2336'],leg:['#151b2a'],cloth:2,mask:0,bw:1.07,crop:1},
 copf:{near:['head_f','f_blouse','f_jeans','s_dress','hand_f','h_bun'],top:['#1c2539','#1a2336'],leg:['#151b2a'],cloth:2,mask:0,bw:1.04,f:1},
 beanie:{near:['head_m','m_puffer','m_jeans','s_boot','hand_m','h_beanie','beard'],top:TOPS[1],mask:0,bw:1.06},
 boss:{near:['head_m','m_coat','m_jeans','s_dress','hand_m','h_part','glasses','scarf_m'],top:['#14161a','#2c2420','#3a1c1c'],mask:0,bw:1.12,cloth:2},
 brute:{near:['head_m','m_tee','arm_m','m_jeans','s_boot'],top:TOPS[2],mask:2,bw:1.22},
 terror:{near:['head_m','m_hoodie','m_jeans','s_boot','hand_m'],top:['#1c1f1a','#23261e','#16181a'],leg:['#22251c','#1c1e1f'],mask:2,bw:1.10,vest:1},
 terror2:{near:['head_m','m_shirt','m_jeans','s_boot','hand_m','h_beanie'],top:['#2a2c20','#1c1e20'],leg:['#22251c','#1c1e1f'],mask:1,bw:1.08,vest:1}};
export const GANG=['hood','cap','tee','ski','girl','beanie'],GUNMEN=['terror','terror2'];
// ---- the body ----
const S0=.34-.075,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},fr=x=>x-Math.floor(x),hs=p=>{p=fr(p*.1031);p*=p+33.33;p*=p+p;return fr(p)};
const BONES=['hips','body','head','al','fl','ar','fr','ll','sl','lr','sr'];
function joints(o){const x=(o.f?.143:.168)*o.bw,l=o.f?.264:.275,a=.075;return{hips:[0,.92,.01],body:[0,.95,0],head:[0,1.49,.012],al:[-x,1.404,.007],ar:[x,1.404,.007],fl:[-x-l*Math.sin(a),1.404-l*Math.cos(a),.014],fr:[x+l*Math.sin(a),1.404-l*Math.cos(a),.014],ll:[-.095,.92,.01],lr:[.095,.92,.01],sl:[-.1,.48,.004],sr:[.1,.48,.004]}}
/** all pieces in one shape: put to the right width, a face of its own, the arms hanging, and hung on the bones */
function geometry(o,sd){const G=pieces(),L=o.near.map(k=>G[k]),n=L.reduce((s,g)=>s+g.o.length,0),m=L.reduce((s,g)=>s+g.i.length,0),P=new Float32Array(n*3),N=new Float32Array(n*3),Q=new Float32Array(n*3),M=new Float32Array(n*4),A=new Float32Array(n),J=new Uint8Array(n*4),W_=new Float32Array(n*4),I=new Uint32Array(m);let v=0,ii=0;
 for(const g of L){for(let j=0;j<g.i.length;j++)I[ii++]=g.i[j]+v;for(let j=0;j<g.o.length;j++,v++){let x=g.p[j*3],y=g.p[j*3+1],z=g.p[j*3+2],nx=g.n[j*3],ny=g.n[j*3+1],nz=g.n[j*3+2];Q.set([x,y,z],v*3);A[v]=g.o[j];const kd=g.a[j*4+1],w1=g.a[j*4+2]/255,w2=g.a[j*4+3]/255,mt=g.a[j*4],s=x<0?-1:1;M.set([mt,kd,w1,w2],v*4);let b=[1,0,0,0],w=[1,0,0,0];
  if(kd===3){if(mt===0&&y>1.49){/* the cloth of a mask stands off the face */const scarf=o.mask===1&&y<1.606-Math.abs(x)*.06&&z<.05,ski=o.mask===2&&!(Math.abs(y-1.641)<.016&&z<-.04);if(scarf||ski){const k=scarf?.0065+.012*sm(1.545,1.50,y)*sm(-.02,-.08,z):.0045;x+=nx*k;y+=ny*k*.5;z+=nz*k}}
   const jaw=sm(1.665,1.56,y)*(y>1.45?1:0);x*=.965+.07*hs(sd*91)+jaw*(hs(sd*37)-.5)*.17;const g_=sm(-.084,-.100,z)*sm(.022,0,Math.abs(y-1.609))*sm(.024,.008,Math.abs(x));z-=g_*(hs(sd*53)-.45)*.013;x*=1+g_*(hs(sd*71)-.5)*.6;y-=sm(1.578,1.54,y)*(y>1.5?1:0)*(hs(sd*17)-.5)*.013;b=[1,2,0,0];w=[1-w1,w1,0,0]}
  else{const t=sm(1.50,1.40,y);x*=1+(o.bw-1)*t;z*=1+(o.bw-1)*.5*t}
  if(kd===2){const kx=s*(o.f?.143:.168)*o.bw,a=-s*S0*w1,c=Math.cos(a),q=Math.sin(a),X=x-kx,Y=y-1.404;x=kx+c*X-q*Y;y=1.404+q*X+c*Y;const X1=nx;nx=c*X1-q*ny;ny=q*X1+c*ny;const u=s<0?3:5;b=[1,u,u+1,0];const f=Math.min(w1,w2);w=[1-w1,w1-f,f,0]}
  if(kd===1){const u=s<0?7:9,f=Math.min(w1,w2);b=[0,u,u+1,0];w=[1-w1,w1-f,f,0]}
  if(kd===0||kd>=4){const t=sm(.93,1.10,y);b=[0,1,0,0];w=[1-t,t,0,0];if(kd===4&&w1>0&&y<1){const h=sm(-.08,.08,x),k=w1*(1-t)*.8;b=[0,1,7,9];w=[(1-t)-k,t,k*(1-h),k*h]}}
  if(o.shape)[x,y,z]=o.shape(x,y,z,kd,mt);P.set([x,y,z],v*3);N.set([nx,ny,nz],v*3);J.set(b,v*4);W_.set(w,v*4)}}
 const g=new T.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new T.BufferAttribute(a,n));f('position',P,3);f('normal',N,3);f('aR',Q,3);f('aM',M,4);f('aO',A,1);f('skinIndex',J,4);f('skinWeight',W_,4);g.setIndex(new T.BufferAttribute(n>65535?I:Uint16Array.from(I),1));return g}
const FIELD=['iA','iB','iS','iT','iU','iL','iH'];
const VDT=()=>'uniform vec4 iA,iB,iS,iT,iU,iL,iH;attribute vec4 aM;attribute vec3 aR;attribute float aO;'+PAINTS.ROT.slice(PAINTS.ROT.indexOf('float hs'))+PAINTS.VARY+PAINTS.VD.slice(PAINTS.VD.indexOf(' void dress'));
const VCT=`dress(aR);
#ifdef USE_SKINNING
{vec4 sv=bindMatrix*vec4(transformed,1.);vec4 s_=boneMatX*sv*skinWeight.x+boneMatY*sv*skinWeight.y+boneMatZ*sv*skinWeight.z+boneMatW*sv*skinWeight.w;vWP=(modelMatrix*bindMatrixInverse*s_).xyz;}
#endif
`;
/* a mask over the face, woven, with a pattern on the scarf */const FMASK=`
 if(vMt<.5&&uMask.w>.5&&R.y>1.485){float fw=max(fwidth(R.y),.0004),k=uMask.w<1.5?smoothstep(fw,-fw,R.y-1.606+ax*.06)*smoothstep(.062,.05,R.z):1.-smoothstep(.0135+fw,.0135-fw,abs(R.y-1.6415)+max(0.,ax-.05)*.5)*step(R.z,-.045);
  vec3 b=uMask.rgb*(.62+.5*vn(R.xy*60.+R.z*50.)+.25*step(.5,fract((R.x+R.z)*520.))*step(.5,fract(R.y*520.)));if(uMask.w<1.5){vec2 q=fract(vec2(atan(R.x,-R.z)*7.,R.y*52.))-.5;b=mix(b,vec3(.55),step(length(q*vec2(1.,.8)),.15)*(1.-step(length(q),.07))*.8);b*=1.-.4*exp(-pow((R.y-1.603+ax*.06)/.002,2.));}
  diffuseColor.rgb=mix(diffuseColor.rgb,b*mix(.5,1.,vAO),k);gR=mix(gR,.95,k);gE=mix(gE,b*.03*uMid,k);}
 gE+=uHit*vec3(.9,.25,.12)*(.12+pow(gz,3.))*1.6;`;
const J_=r=>{const J=r.userData.J;J.gait=null;for(const k of['al','ar'])J[k].hand.rotation.set(0,0,0)};
const shapes={},pool={};
export function person(name){const o=WHO[name],L=pool[name]||=[];let q=L.pop();if(!q){const V=shapes[name]||=[];if(V.length<(o.sd!=null?1:2))V.push({sd:o.sd??Math.random(),g:null});const S=pick(V);S.g||=geometry(o,S.sd);const root=new T.Group(),B={},P=joints(o),par={body:'hips',head:'body',al:'body',ar:'body',fl:'al',fr:'ar',ll:'hips',lr:'hips',sl:'ll',sr:'lr'},list=BONES.map(n=>{const b=B[n]=new T.Bone(),p=par[n],a=P[n],c=p?P[p]:[0,0,0];b.position.set(a[0]-c[0],a[1]-c[1],a[2]-c[2]);(p?B[p]:root).add(b);return b});root.updateMatrixWorld(true);
  const u={uMask:{value:new T.Vector4()},uHit:{value:0}};for(const f of FIELD)u[f]={value:new T.Vector4()};const mat=patch(new T.MeshStandardMaterial(),'thThug',{uniforms:u,vd:VDT(),vc:VCT,fd:PAINTS.VARY+PAINTS.PAINT+'uniform vec4 uMask;uniform float uHit;float rl_(vec3 p){return 1.-smoothstep(4.,11.,distance(cameraPosition,p));}',fc:PAINTS.NEAR+FMASK}),m=new T.SkinnedMesh(S.g,mat);root.add(m);m.bind(new T.Skeleton(list),m.matrixWorld);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;
  const J=root.userData.J={body:B.body,head:B.head,al:B.al,ar:B.ar,ll:B.ll,lr:B.lr};J.al.fore=B.fl;J.ar.fore=B.fr;J.ll.shin=B.sl;J.lr.shin=B.sr;for(const k of['al','ar']){const h=J[k].hand=new T.Group();h.position.set(k==='al'?-.012:.012,-.318,-.022);J[k].fore.add(h)}if(o.vest)B.body.add(vest(P.body));o.kit?.(B,P);q={root,u,sd:S.sd,tick:f=>{u.uHit.value=f.flash*.8}};root.userData.keep=true;root.userData.skin=q;root.dispose=()=>{root.userData.off?.();root.userData.off=null;(pool[name]||=[]).push(q)}}
 J_(q.root);/* new clothes and another skin every time */const k=Math.random()*SKIN.length|0,v=o.look?v28(q.sd,{bw:1,belly:0,age:.02,face:0,pat:0,acc:[.5,.5,.5],print:0,cloth:0,...o.look}):v28(q.sd,{bw:1,belly:0,f:o.f,age:.15+Math.random()*.5,skin:SKIN[k],face:o.f?.3:.75,top:c1(pick(o.top)),pat:0,acc:c1(pick(['#8d8f92','#b09a5a','#7a2a26'])),print:Math.random()*3|0,leg:o.leg?c1(pick(o.leg)):pick(Math.random()<.7?DENIM:CHINO),cloth:o.cloth??(o.leg?1:0),hair:HAIR[Math.random()*4|0],crop:o.crop});FIELD.forEach((f,i)=>q.u[f].value.fromArray(v,i*4));const mc=c1(o.mask===1?pick(['#8a1f1c','#1f3560','#1a1b1e','#2e4a2e']):pick(['#101113','#17181b','#1d211c']));q.u.uMask.value.set(...mc,o.mask);q.root.scale.setScalar(o.size||1);q.root.visible=true;return q.root}
const build=f=>{const b=new Builder();f(b);const m=new T.Mesh(b.geo(),outdoor);m.castShadow=true;return m};
/** plates, pouches and straps over the jacket */
let vestG=null;function vest(p){if(!vestG){const b=new Builder(),d=C('#23261f'),e=C('#32352a'),k=C('#121314');b.box(-.135,1.12,-.172,.135,1.40,-.118,d,4,0,'');b.box(-.14,1.12,.115,.14,1.42,.165,d,4,0,'');for(const s of[-1,1]){b.box(s*.165-.03,1.12,-.12,s*.165+.03,1.24,.12,d,4,0,'');b.beam([s*.095,1.39,-.15],[s*.10,1.475,-.02],.045,d,4);b.beam([s*.10,1.475,-.02],[s*.10,1.40,.14],.045,d,4)}for(let i=-1;i<2;i++){b.box(i*.085-.034,1.115,-.212,i*.085+.034,1.235,-.170,e,4,0,'');b.box(i*.085-.036,1.205,-.216,i*.085+.036,1.24,-.170,k,4,0,'')}b.box(.05,1.30,-.195,.11,1.39,-.170,k,5,0,'');b.beam([.10,1.39,-.182],[.102,1.50,-.175],.007,k,5);b.box(-.125,1.33,-.178,-.02,1.365,-.171,e,4,0,'');vestG=b.geo()}const m=new T.Mesh(vestG,outdoor);m.position.set(-p[0],-p[1],-p[2]);m.castShadow=m.receiveShadow=true;return m}
// ---- weapons: held at 0, pointing to -z ----
const wd=C('#7a5230'),gr=C('#1c1a18'),st=C('#8b9096'),dk=C('#1a1b1d'),rd=C('#7d1f1a'),gl=C('#4d6a35'),FL=new T.MeshBasicMaterial({color:new T.Color(6,2.4,.5)});
const ARMS={bat:b=>{for(const [a,c,r,q] of[[.10,-.12,.017,.017],[-.12,-.40,.017,.030],[-.40,-.66,.030,.036]])tube(b,a,c,r,q,wd,4);tube(b,.11,-.10,.020,.020,gr,4);b.ball(0,0,-.66,.036,.036,.02,wd,4,0,12,6);b.ball(0,0,.11,.024,.024,.012,wd,4,0,10,6)},
 nails:b=>{ARMS.bat(b);for(let i=0;i<14;i++){const a=i*2.4,z=-.42-.017*i;b.beam([Math.cos(a)*.03,Math.sin(a)*.03,z],[Math.cos(a)*.075,Math.sin(a)*.075,z-.01],.006,st,5)}},
 knife:b=>{b.box(-.010,-.016,-.05,.010,.016,.075,gr,4,0,'');b.box(-.004,-.030,-.062,.004,.030,-.050,st,5,0,'');b.quad([0,-.016,-.06],[0,-.010,-.21],[0,.014,-.25],[0,.018,-.06],st,5);b.quad([.002,.018,-.06],[.002,.014,-.25],[.002,-.010,-.21],[.002,-.016,-.06],st,5)},
 crowbar:b=>{tube(b,.10,-.52,.013,.013,rd,5);b.beam([0,0,-.52],[0,.055,-.575],.026,rd,5);b.beam([0,.055,-.575],[0,.115,-.545],.022,rd,5);b.beam([0,0,.10],[0,-.02,.16],.022,rd,5)},
 pipe:b=>{tube(b,.12,-.62,.017,.017,st,5);b.box(-.026,-.026,-.67,.026,.026,-.61,st,5,0,'')},
 chain:b=>{for(let i=0;i<15;i++){const z=.02-i*.043,y=-.0022*i*i*.35;b.box(-(i%2?.008:.017),y-(i%2?.017:.008),z-.027,(i%2?.008:.017),y+(i%2?.017:.008),z+.020,st,5,0,'')}},
 shotgun:b=>{tube(b,.02,-.62,.013,.013,dk,5,.028);tube(b,.02,-.52,.012,.012,dk,5,.002);b.box(-.021,-.012,-.10,.021,.048,.14,dk,5,0,'');b.box(-.021,-.018,-.42,.021,.020,-.28,wd,4,0,'');b.box(-.016,-.075,.06,.016,.0,.13,wd,4,0,'');b.beam([0,-.005,.13],[0,-.065,.40],.055,wd,4)},
 rifle:b=>{tube(b,-.25,-.56,.009,.009,dk,5,.03);b.box(-.021,-.005,-.27,.021,.055,.15,dk,5,0,'');b.box(-.022,-.002,-.44,.022,.045,-.26,gr,4,0,'');b.box(-.013,-.16,-.13,.013,.0,-.065,dk,5,0,'');b.box(-.014,-.095,.05,.014,.0,.095,gr,4,0,'');b.box(-.014,-.045,.15,.014,.045,.33,gr,4,0,'');b.box(-.010,.055,-.05,.010,.082,.05,dk,5,0,'')},
 bottle:b=>{b.cyl(0,-.09,.07,0,.034,.034,14,gl,10);b.cyl(0,.07,.12,0,.034,.013,14,gl,10,0,false);b.cyl(0,.12,.17,0,.013,.013,10,gl,10);b.box(-.012,.16,-.012,.012,.215,.012,C('#b8ad96'),4,0,'')},
 riot:b=>{const g=C('#14171b'),w=C('#8fa3b0'),q=C('#262c33');for(let i=0;i<6;i++){const a=(i-2.5)*.105,x=a*.98,z=-.075+a*a*.55;b.box(x-.054,-.62,z-.008,x+.054,.52,z+.008,i%5?q:g,5,0,'')}b.box(-.31,.50,-.075,.31,.54,.02,g,5,0,'');b.box(-.31,-.64,-.075,.31,-.60,.02,g,5,0,'');b.box(-.23,.20,-.094,.23,.34,-.078,w,10,0,'');b.beam([-.12,0,-.05],[0,0,0],.03,g,5);b.beam([.12,0,-.05],[0,0,0],.03,g,5)}};
const tube=(b,z0,z1,r0,r1,c,m,y=0)=>{const n=10,a=[],e=[];for(let i=0;i<n;i++){const t=i/n*6.2832;a.push([Math.cos(t)*r0,y+Math.sin(t)*r0,z0]);e.push([Math.cos(t)*r1,y+Math.sin(t)*r1,z1])}for(let i=0;i<n;i++){const j=(i+1)%n;b.quad(a[i],a[j],e[j],e[i],c,m)}for(let i=1;i<n-1;i++){b.quad(e[0],e[i],e[i+1],e[i+1],c,m);b.quad(a[0],a[i+1],a[i],a[i],c,m)}};
const made={};/** put something in a hand; it goes back when the body does */
export function hold(root,name,side='ar',along=false,at=[0,0,0]){const J=root.userData.J,h=J[side].hand;let m;if(name==='pistol'){m=new T.Group();const g=gun();g.position.set(0,.33,.035);m.add(g)}else{const g=(made[name]||=[build(ARMS[name]).geometry])[0];m=new T.Mesh(g,outdoor);m.castShadow=true;if(name==='bottle'){const f=new T.Mesh(new T.SphereGeometry(.022,8,6),FL);f.scale.y=1.8;f.position.y=.235;m.add(f)}if(along)m.rotation.x=-Math.PI/2}m.position.set(...at);h.add(m);const was=root.userData.off;root.userData.off=()=>{was?.();m.removeFromParent()};return m}
// ---- fire on the ground, from a bottle ----
const lobs=[],fires=[];
function lob(f){const h=new V3();f.m.userData.J.ar.hand.getWorldPosition(h);const t=clamp(f.p.distanceTo(pl)/15,.6,1.25),x=pl.x+pl.vx*.35*t-h.x,z=pl.z+pl.vz*.35*t-h.z,y=pl.y-h.y;lobs.push({p:h,v:new V3(x/t,y/t+8*t,z/t),t:0});Sfx.at('air',h.x,h.y,h.z,.3,60,1.3)}
export function step(dt){for(let i=lobs.length-1;i>=0;i--){const b=lobs[i];b.t+=dt;b.v.y-=16*dt;const x=b.p.x,y=b.p.y,z=b.p.z,L=b.v.length(),r=K.ray(x,y,z,[b.v.x/L,b.v.y/L,b.v.z/L],L*dt+.1);b.p.addScaledVector(b.v,dt);F.streak([x,y,z],[b.p.x,b.p.y,b.p.z],{w:.10,c:[5,2,.4],life:.12});F.puff(b.p.x,b.p.y,b.p.z,{n:1,v:.3,life:.3,size:.22,c:[5,2,.5],a:.9,add:1});const near=Math.hypot(b.p.x-pl.x,b.p.y-pl.y-1,b.p.z-pl.z)<.9;if(r||near||b.t>4){lobs.splice(i,1);const g=K.groundAt(b.p.x,b.p.z,b.p.y+1,K.solidsAt(b.p.x,b.p.z));Sfx.at('hit1',b.p.x,b.p.y,b.p.z,.5,90,1.7);Sfx.at('boom',b.p.x,b.p.y,b.p.z,.25,90,1.5);if(near&&!H.block(b.v.x,b.v.z,12))hurt(7,b.p.x,b.p.z);if(g>-20)fires.push({x:b.p.x,y:g,z:b.p.z,t:4.5,h:0});F.puff(b.p.x,b.p.y+.3,b.p.z,{n:22,v:5,life:.6,size:1.1,c:[6,2.2,.5],a:.8,add:.9,drag:2.5})}}
 for(let i=fires.length-1;i>=0;i--){const a=fires[i];a.t-=dt;a.h-=dt;if(a.t<=0){fires.splice(i,1);continue}if(Math.random()<dt*34){const q=R(0,6.28),r=R(0,1.7);F.puff(a.x+Math.cos(q)*r,a.y+.15,a.z+Math.sin(q)*r,{n:1,v:.4,dir:[0,2.2,0],life:.6,size:.75,grow:-.3,c:[4,1.4,.28],a:.5*Math.min(1,a.t),add:.9})}if(a.h<=0&&Math.hypot(pl.x-a.x,pl.z-a.z)<1.8&&Math.abs(pl.y-a.y)<1.2){a.h=.55;hurt(3.5)}}}
export const clear=()=>{lobs.length=fires.length=0};
// ---- roles: a weapon and a way to use it. blow, reach of the arm, seconds to wind up, and so on; march() reads them ----
const shield=(f,parts)=>{/* nothing gets through from the front until it breaks */f.plate=parts;f.turnK=2.6;f.armour=(d,k,q)=>{if(f.plate<=0||f.stag>.3||f.air)return d;const a=Math.atan2(pl.x-f.p.x,-(pl.z-f.p.z))-f.yaw,e=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));if(e>1.15)return d;const hv=k==='heavy'||k==='blast'||k==='field'||q?.charged||q?.heavy||q?.fin;f.plate-=hv?d+2:d*.7;F.sparks(f.p.x+Math.sin(f.yaw)*.5,f.p.y+1.1*f.m.scale.y,f.p.z-Math.cos(f.yaw)*.5,.5);Sfx.at('metal',f.p.x,f.p.y,f.p.z,.3,80,1.2);if(f.plate<=0){f.shieldM.visible=false;F.chips(f.p.x+Math.sin(f.yaw)*.6,f.p.y+1.1,f.p.z-Math.cos(f.yaw)*.6,2,[.25,.28,.32],f.p.y);f.stag=.7;f.turnK=null;f.pose=null;return d*.5}return d*.12}};
export const ROLE={
 bat:{hp:0,blow:9,arm:2.0,over:1},knife:{hp:-1,blow:6,arm:1.7,speed:6.8,quick:.46,dash:7},fists:{hp:0,blow:6},heavy:{hp:5,blow:14,arm:2.2,speed:4.2,size:1.16,over:1,slow:.75},
 gun:{hp:-1,keep:[7,13],rate:2.4,dmg:5,pose:'gun'},shotgun:{hp:2,keep:[5,9],rate:3,dmg:3.5,pellets:5,pose:'gun'},rifle:{hp:0,keep:[8,15],rate:2.8,dmg:4,burst:3,pose:'gun'},throw:{hp:-1,keep:[8,14],rate:3.4,lob},shield:{hp:0,blow:8,arm:1.8,speed:4.4,pose:'shield'}};
const HUMAN={bat:f=>hold(f.m,pick(['bat','nails','pipe','crowbar'])),knife:f=>hold(f.m,'knife'),fists:()=>{},heavy:f=>hold(f.m,pick(['chain','nails','pipe'])),gun:f=>hold(f.m,'pistol'),shotgun:f=>hold(f.m,'shotgun','ar',true),rifle:f=>hold(f.m,'rifle','ar',true),throw:f=>hold(f.m,'bottle'),shield:f=>{f.shieldM=hold(f.m,'riot','al',true);hold(f.m,'pipe')}};
const MECH={bat:f=>W.arm(f.m,'blade'),knife:f=>W.arm(f.m,'blade'),heavy:f=>{W.arm(f.m,'blade','ar',{k:1.15});W.arm(f.m,'gun','al',{rot:[-Math.PI/2,0,0]})},gun:f=>W.arm(f.m,'gun','ar',{rot:[-Math.PI/2,0,0]}),shield:f=>{f.shieldM=W.arm(f.m,'shield','al',{rot:[-Math.PI/2,0,0]});W.arm(f.m,'blade')},fists:()=>{}};
/** give a trooper a role */
export function equip(f,role,mech=false){const o=ROLE[role];if(!o)return f;const s=o.size||1;f.role=role;f.two=role==='shotgun'||role==='rifle';f.hp=Math.max(1,f.hp+(o.hp||0));f.max=f.hp;for(const k of['blow','arm','speed','quick','dash','over','keep','rate','dmg','pellets','burst','pose','lob','slow'])if(o[k]!=null)f[k]=o[k];if(o.keep)f.fists=false;else if(!mech)f.fists=true;if(s!==1)f.m.scale.setScalar(s);(mech?MECH:HUMAN)[role]?.(f);if(role==='shield')shield(f,mech?11:8);return f}
// ---- the war machines ----
const MTINT=[[1,1,1],[1.25,.62,.42],[.55,.75,1.1],[.75,.8,.6]];
BODY.mech=o=>{if(!W.has('mech')){W.load('mech');return null}const m=W.skin('mech',{size:1,tint:o.tint||[1,1,1]});return m};
for(const k in WHO)BODY[k]=()=>ready()?person(k):null;
/** a war machine that drops in, or walks: role gun, shield, bat (a blade), knife (a runner) */
export function machine(x,z,o={}){const f=trooper(x,z,{look:'mech',speed:R(4.8,5.8),tint:MTINT[{gun:2,shield:3,knife:1}[o.role]||0],...o});if(f.m.userData.skin)equip(f,o.role||'bat',true);return f}
/* the ones a mission asks for by nothing but the word trooper */BODY.auto=f=>{if(f.m.userData.skin){const r=pick(['bat','bat','knife','gun','shield']);f.m.userData.skin.u.uTin.value.set(...MTINT[{gun:2,shield:3,knife:1}[r]||0]);equip(f,r,true)}};
/** one more body in stock, a different one each call */
let turn=0;export function stock(){if(!ready())return false;const L=Object.keys(WHO).filter(k=>!WHO[k].look),k=L[turn%L.length];if(turn>=L.length)return true;turn++;if(!pool[k]?.length){const r=person(k);r.dispose()}return false}
/** once through the graphics card out of sight, so that nothing stops when the first crime begins */
let warmed=false;export function warm(){const q=pool.terror?.[0];if(warmed||!q)return;warmed=true;const g=new T.Group();g.visible=false;g.add(q.root);(hook().warm?.(g)||Promise.resolve()).catch(()=>{}).then(()=>{if(q.root.parent===g)g.remove(q.root)})}
export{dress as load};
