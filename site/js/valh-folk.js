// Who lives in Valhalla. The Einherjar, the chosen dead: by day they fight one another on the field, fall, and rise again in a pillar of golden light; at night they sit in the hall and drink.
// The Valkyries, who bring them the horn, and who ride through the sky and choose new ones. The cook, the archers, the weavers of the web of battle.
// A hero who walks on to the field is one more to fight with: the nearest warriors come for him with sword and shield. It is their way of saying welcome. Nobody is hurt for good, neither here nor there.
import * as T from 'three';
import {RNG,C,clamp,lerp,smooth} from './util.js';
import {Crowd,pieces,v28,load,ease,loiter,glance,SKIN,GREY,HAIR,CHINO} from './wardrobe.js';
import {U} from './shaders.js';
import {pl} from './player.js';
import {foes,st,hero} from './heroes.js';
import * as F from './fx.js';
import * as Sfx from './sound.js';
import * as K from './valh-kit.js';
import {beamMat} from './valh-mat.js';
import * as Q from './valh-land.js';
const PI=Math.PI,TAU=PI*2,OX=25600,R=RNG(5401),W=RNG(911),rn=(a,b)=>a+Math.random()*(b-a),V3=T.Vector3,near_=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const FIELD=Q.FIELD,GOLD=[4.2,2.2,.5];

// ---- what they carry: pieces made here and hung on the same joints as the clothes in wardrobe.js ----
/** material, joint (0 trunk, 2 arm, 3 head), how far the first and the second joint bend it */
/** the far figures lose what cannot be seen from fifteen metres: corners closer together than `cell` become one. Parts that move apart (the four numbers of each corner) are never joined */
function coarse(name,cell){const d=pieces()[name];if(!d||d.thin_)return;const n=d.p.length/3,to=new Int32Array(n),seen=new Map(),keep=[],o=[];for(let i=0;i<n;i++){const y=d.p[i*3+1],c=y>1.45?cell*.6:cell,k=[0,1,2].map(j=>Math.round(d.p[i*3+j]/c)).join()+'|'+[0,1,2,3].map(j=>j>1?d.a[i*4+j]>>5:d.a[i*4+j]).join()+'|'+(d.n[i*3+2]>0?1:0);let q=seen.get(k);if(q==null){q=keep.length;seen.set(k,q);keep.push(i)}to[i]=q}
 for(let t=0;t<d.i.length;t+=3){const a=to[d.i[t]],b=to[d.i[t+1]],c=to[d.i[t+2]];if(a!==b&&b!==c&&a!==c)o.push(a,b,c)}
 const take=(A,w)=>{const r=new A.constructor(keep.length*w);keep.forEach((i,q)=>{for(let j=0;j<w;j++)r[q*w+j]=A[i*w+j]});return r};pieces()[name]={...d,p:take(d.p,3),n:take(d.n,3),a:take(d.a,4),o:take(d.o,1),i:keep.length<65536?Uint16Array.from(o):Uint32Array.from(o),am:undefined,thin_:d.i.length/3+'>'+o.length/3}}
function piece(name,L){const g=pieces();if(g[name])return;const p=[],n=[],a=[],o=[],ix=[];for(const [ge,mt,kd,w1=255,w2=255,ao=.95] of L){const q=ge.index?ge:mergeIdx(ge),P=q.attributes.position,N=q.attributes.normal,b=p.length/3;for(let i=0;i<P.count;i++){p.push(P.getX(i),P.getY(i),P.getZ(i));n.push(N.getX(i),N.getY(i),N.getZ(i));a.push(mt,kd,w1,w2);o.push(ao)}for(const i of q.index.array)ix.push(b+i)}
 g[name]={p:new Float32Array(p),n:new Float32Array(n),o:new Float32Array(o),a:new Uint8Array(a),i:new Uint16Array(ix)}}
const mergeIdx=g=>{g.setIndex([...Array(g.attributes.position.count).keys()]);return g};
/** several pieces drawn as one, for people far away */
function fuse(name,L){const g=pieces();if(g[name])return;const D=L.map(k=>g[k]),cat=(k,A)=>{const r=new A(D.reduce((s,d)=>s+d[k].length,0));let j=0;for(const d of D){r.set(d[k],j);j+=d[k].length}return r};const i=[];let b=0;for(const d of D){for(const q of d.i)i.push(q+b);b+=d.p.length/3}g[name]={p:cat('p',Float32Array),n:cat('n',Float32Array),o:cat('o',Float32Array),a:cat('a',Uint8Array),i:new Uint16Array(i)}}
const place=(g,x,y,z,rx=0,ry=0,rz=0)=>g.applyMatrix4(new T.Matrix4().compose(new V3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new V3(1,1,1))),box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,n=8)=>new T.CylinderGeometry(a,b,h,n);
/** a flat outline given a thickness that runs out to an edge */
function plate(P,t){const n=P.length,p=[],ix=[];let cx=0,cy=0;for(const q of P){cx+=q[0]/n;cy+=q[1]/n}for(const s of[1,-1]){const b=p.length/3;p.push(cx,cy,t*s);for(const q of P)p.push(q[0],q[1],0);for(let i=0;i<n;i++){const a=b+1+i,c=b+1+(i+1)%n;s>0?ix.push(b,a,c):ix.push(b,c,a)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);const u=g.toNonIndexed();u.computeVertexNormals();return u}
const HAND=[.342,.808,-.038],TILT=.30;
function smithy(){const [hx,hy,hz]=HAND,at=(g,y,x=0)=>place(place(g,x,y,0),hx,hy,hz,-PI/2-TILT);/* along +y in here means out of the fist, forward and a little down */
 piece('v_sword',[[at(plate([[-.026,.09],[-.024,.70],[0,.86],[.024,.70],[.026,.09]],.0065),0),121,2],[at(box(.17,.026,.030),.085),124,2],[at(cyl(.014,.014,.12,6),.02),122,2],[at(new T.SphereGeometry(.026,8,6),-.055),124,2]]);
 piece('v_axe',[[at(cyl(.013,.015,.80,6),.24),122,2],[at(plate([[.0,.50],[.05,.51],[.145,.44],[.165,.56],[.13,.68],[.05,.60],[0,.61]],.014),0),121,2],[at(cyl(.017,.017,.05,6),.63),124,2]]);
 {const d=[-.3335,-.9428],nr=[-.9428,.3335],prof=[[0,.055],[.10,.050],[.115,.022],[.37,.0],[.40,-.004],[.40,-.018],[.37,-.014],[0,.004]].map(q=>new T.Vector2(q[0],q[1])),g=new T.LatheGeometry(prof,26);/* the lathe turns round y: y goes to where the back of the fist looks */
  const m=new T.Matrix4().makeBasis(new V3(0,0,1),new V3(nr[0],nr[1],0),new V3(-d[0],-d[1],0).multiplyScalar(1)).setPosition(-.345+nr[0]*.045,.86+nr[1]*.045,-.02);g.applyMatrix4(m);const rim=new T.TorusGeometry(.40,.011,5,30).rotateX(PI/2).applyMatrix4(m);piece('v_shield',[[g,120,2],[rim,124,2]]);
  const l=new T.LatheGeometry([[0,.05],[.11,.03],[.40,-.004],[0,-.01]].map(q=>new T.Vector2(...q)),12).applyMatrix4(m);piece('v_shield_l',[[l,120,2]])}
 {const c=new T.CatmullRomCurve3([[0,-.13,.10],[0,-.07,.03],[0,.02,.0],[0,.13,.02],[0,.21,.075]].map(q=>new V3(...q))),t=new T.TubeGeometry(c,10,.03,9,false),P=t.attributes.position,v=new V3();for(let i=0;i<P.count;i++){const k=Math.floor(i/10)/10,q=c.getPointAt(k);v.fromBufferAttribute(P,i).sub(q).multiplyScalar(lerp(.12,1.35,k)).add(q);P.setXYZ(i,v.x,v.y,v.z)}t.computeVertexNormals();const e=c.getPointAt(1),tn=c.getTangentAt(1),rim=place(new T.TorusGeometry(.041,.006,5,12),0,0,0);rim.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0,0,1),tn)).translate(e.x,e.y,e.z);
  const mead=new T.CircleGeometry(.037,12);mead.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0,0,1),tn)).translate(e.x-tn.x*.012,e.y-tn.y*.012,e.z-tn.z*.012);const up=g=>place(g,hx,hy,hz,-PI/2);piece('v_horn',[[up(t),123,2],[up(rim),124,2],[up(mead),126,2,255,255,.3]])}
  {const c=new T.CatmullRomCurve3([[0,-.12,.10],[0,0,0],[0,.21,.075]].map(q=>new V3(...q))),t=new T.TubeGeometry(c,3,.03,5,false),P=t.attributes.position,v=new V3();for(let i=0;i<P.count;i++){const k=Math.floor(i/6)/3,q=c.getPointAt(k);v.fromBufferAttribute(P,i).sub(q).multiplyScalar(lerp(.15,1.35,k)).add(q);P.setXYZ(i,v.x,v.y,v.z)}piece('v_horn_l',[[place(t,hx,hy,hz,-PI/2),123,2]])}
 {const L=[];for(const s of[1,-1]){const c=new T.QuadraticBezierCurve3(new V3(-.345,.80,.0),new V3(-.345+.03,.66,s*.42),new V3(-.33,.93,s*.74));L.push([new T.TubeGeometry(c,9,.011,5,false),122,2]);const e=c.getPoint(1);const st_=new T.TubeGeometry(new T.LineCurve3(e,new V3(-.33,.94,0)),1,.0025,3,false);L.push([st_,125,2])}piece('v_bow',L)}
 piece('v_jug',[[place(new T.LatheGeometry([[0,0],[.075,.005],[.105,.07],[.095,.15],[.05,.21],[.055,.26],[.066,.275],[.045,.265]].map(q=>new T.Vector2(...q)),14),0,.99,-.365),124,0,0,0]]);
 // helmets
 const bowl=(k=1)=>{const g=new T.LatheGeometry([[.119,1.652],[.124,1.655],[.122,1.700],[.108,1.752],[.074,1.793],[.030,1.818],[0,1.836]].map(q=>new T.Vector2(q[0]*k,q[1])),20);g.scale(.97,1,1);g.translate(0,0,.008);return g},band=(y,r)=>{const g=new T.TorusGeometry(r,.007,5,24).rotateX(PI/2);g.scale(.97,1.6,1);return g.translate(0,y,.008)};
 /* mail that hangs from the rim over the nape */const nape=(()=>{const n=16,p=[],ix=[];for(let j=0;j<4;j++)for(let i=0;i<=n;i++){const a=lerp(-1.95,1.95,i/n),r=[.122,.124,.128,.150][j],y=[1.668,1.60,1.53,1.475][j];p.push(Math.sin(a)*r*.98,y+(j===3?.012*Math.cos(i*PI):0),.010+Math.cos(a)*r)}for(let j=0;j<3;j++)for(let i=0;i<n;i++){const q=j*(n+1)+i;ix.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g})();
 piece('v_helm',[[nape,90,3],[bowl(),121,3],[band(1.660,.121),124,3],[place(box(.018,.085,.012),0,1.628,-.117,.06),124,3],[place(new T.TorusGeometry(.030,.006,4,10,PI),-.036,1.628,-.108,0,0,0),124,3],[place(new T.TorusGeometry(.030,.006,4,10,PI),.036,1.628,-.108,0,0,0),124,3]]);
 {const L=[[bowl(.985),121,3],[band(1.662,.119),124,3],[place(plate([[-.030,0],[0,-.030],[.030,0],[0,.075]],.008),0,1.672,-.114,-.12),124,3]];for(const s of[1,-1])for(let r=0;r<2;r++)for(let i=0;i<6-r*2;i++){const l=lerp(.30,.13,i/5)*(r?.66:1),a=lerp(.12,1.25,i/5),x0=s*(.112+r*.008),y0=1.70-i*.010,z0=.012+i*.012,u=[0,Math.cos(a),Math.sin(a)],w=.017,g=new T.BufferGeometry(),v=[0,u[2],-u[1]],p=[];for(const [t,k] of[[0,.6],[.55,1],[.9,.6],[1,0]])for(const e of[-1,1])p.push(x0+s*.05*t*t+s*.004*(e>0?1:0),y0+u[1]*l*t+v[1]*w*k*e,z0+u[2]*l*t+v[2]*w*k*e);g.setAttribute('position',new T.Float32BufferAttribute(p,3));const I=[];for(let j=0;j<3;j++){const q=j*2;I.push(q,q+1,q+3,q,q+3,q+2,q,q+3,q+1,q,q+2,q+3)}g.setIndex(I);const f=g.toNonIndexed();f.computeVertexNormals();L.push([f,r?124:125,3])}piece('v_wings',L)}
 // a pelt over the shoulders
 {const g=new T.TorusGeometry(1,.30,8,28).rotateX(PI/2),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=Math.atan2(x,z),q=.06*Math.sin(a*9+y*9)+.05*Math.sin(a*23-y*14);P.setXYZ(i,x*(.158+.02*q),1.435+y*(.16+.05*q)-.030*Math.abs(Math.sin(a))+.02*Math.cos(a)+q*.02,z*(.108+.03*q)+.016)}g.computeVertexNormals();piece('v_fur',[[g,126,0,0,0,.7]])}
 // the harness of the Valkyries: that of the guards, cut for a woman
 {const g=pieces(),s=g.a_guard,p=s.p.slice();for(let i=0;i<p.length;i+=3){const y=p[i+1],x=p[i],k=s.a[i/3*4+1]===2?0:smooth(1.02,1.16,y)*smooth(1.40,1.24,y);if(s.a[i/3*4+1]!==2){p[i]*=1-.11*k-.05;const d=Math.min(Math.hypot(Math.abs(x)-.072,y-1.255),.2);if(p[i+2]<-.04)p[i+2]-=.030*Math.exp(-((d/.058)**2));p[i+2]*=1-.06*k}else p[i]-=Math.sign(x)*.020}g.v_guard={...s,p,am:undefined}}
 fuse('fv_axe',['fa_jerkin','v_axe','v_shield_l']);fuse('fv_sword',['fa_tunic','v_sword','v_shield_l']);fuse('fv_mail',['fm_hoodie','v_sword','v_shield_l']);fuse('fv_horn',['fa_jerkin','v_horn_l']);fuse('fv_bow',['fa_tunic','v_bow']);fuse('fv_valk',['fa_gown','v_wings']);for(const k of['fv_axe','fv_sword','fv_mail','fv_horn','fv_bow','fv_valk'])coarse(k,.085)}
export const fetch=async()=>{await load();smithy();await horses()};

const WOOL=['#5a3a26','#6e2f24','#2f4a5c','#4b5236','#7a5a30','#3a3634','#8a7352','#54303c'].map(C),LEATH=['#3a2618','#4a3320','#2a211a','#5c4630'].map(C),PELT=['#5b4a38','#8a7a64','#3a3029','#b0a48e'].map(C),BLUE=['#1f3f63','#e2dccb','#7a1f22','#28506a','#d9cba8'].map(C);
const NORSE=['#c79a55','#a8733a','#6b4526','#d9c08a','#8f4a28','#4a2f1b','#201712','#8c3f1c'].map(C);
/** one of the chosen: from every people and every time, for all who fall with a weapon in the hand may be chosen. arm: what is in the hands */
function warrior(arm){const o={f:false,age:W()**1.3*.95,bw:W.r(1.03,1.18),belly:W.c(.18)?W.r(.2,.7):0,face:W.r(.3,.9),pat:0,print:0,cloth:1},k=W.c(.68)?W.i(0,2):W.i(3,7);o.skin=SKIN[k];o.hair=o.age>.76?W.p(GREY):k>4?W.p(HAIR.slice(0,3)):W.p(NORSE);o.leg=W.p(LEATH);const near=['head_m','hand_m'],h=W(),t=arm==='horn'?1+W.i(0,1):arm==='bow'?0:W.i(0,2);
 let far;near.push(h<.4&&arm!=='horn'&&arm!=='bow'?'v_helm':h<.7?'h_mane':h<.85?'h_braid':'h_part');if(W.c(.85))near.push(W.c(.45)?'longbeard':'beard');o.top=W.p(WOOL);o.acc=W.p(LEATH);
 if(t===0){near.push('a_tunic','m_jeans','s_boot');far='fv_sword'}else if(t===1){near.push('a_jerkin','m_jeans','s_boot');far='fv_axe'}else{near.push('a_guard','a_greave','m_jeans','s_boot');far='fv_mail';o.top=C('#4a4f57');o.leg=C('#1e2024')}
 if(W.c(.5)){near.push('v_fur');o.acc=t===1?W.p(LEATH):W.p(PELT)}const cloak=arm!=='bow'&&W.c(.22);if(cloak)near.push('cloak_m');
 if(arm==='fight'){near.push(t===1?'v_axe':'v_sword','v_shield')}else if(arm==='horn'){near.push('v_horn');far='fv_horn'}else if(arm==='bow'){near.push('v_bow');far='fv_bow'}else far=t===0?'fa_tunic':t===1?'fa_jerkin':'fm_hoodie';
 return{far,near,cloak,f:false,old:o.age>.85,v:v28(W(),o)}}
/** a Valkyrie. arm: 'spear', 'horn', 'jug' or none */
function valkyrie(arm){const o={f:true,age:W.r(.05,.4),bw:W.r(.98,1.05),belly:0,face:W.r(.1,.5),pat:0,print:0,cloth:1,skin:SKIN[W.c(.75)?W.i(0,2):W.i(3,6)],hair:W.p(NORSE),leg:C('#e4dcc8'),top:W.p(BLUE),acc:W.p(BLUE)},near=['head_f','hand_f','a_gown',W.p(['h_braid','h_long','h_braid','h_wavy'])];if(o.top===o.acc)o.acc=C('#e2dccb');
 let far='fv_valk';if(arm==='spear'){near.splice(2,1,'v_guard','a_greave','f_jeans','s_fboot','cloak_f','a_spear');o.leg=C('#d8d0bc');far='fa_guard'}near.push('v_wings');if(arm==='horn')near.push('v_horn');if(arm==='jug')near.push('v_jug');
 return{far,near,cloak:arm==='spear',f:true,old:false,v:v28(W(),o)}}

// ---- the Valkyries in the sky ----
let riders=null,rA,rB;const NR=10;
const rvs=`attribute vec2 aL;attribute vec3 aC;attribute vec4 aP,aR;uniform float uTime;varying vec3 vN,vP,vO,vC;varying float vK;
vec2 turn(vec2 p,vec2 o,float a){float c=cos(a),s=sin(a);p-=o;return vec2(p.x*c+p.y*s,p.y*c-p.x*s)+o;}
void main(){vec3 p=position,n=normal;vO=p;vC=aC;float w=aL.y,sd=p.x<0.?0.:1.,ph=aR.z,go=aR.w;int k=int(aL.x+.5);vK=aL.x;
 if(k==1||k==2){float q=ph+(k==1?0.:2.5)+sd*.6,a=sin(q)*.85*go,b=max(0.,cos(q))*1.25*go;if(k==1){p.yz=turn(p.yz,vec2(.66,-.50),b*smoothstep(.72,.60,p.y));p.yz=turn(p.yz,vec2(1.05,-.52),-a*w);}else{p.yz=turn(p.yz,vec2(.70,.70),-b*smoothstep(.76,.64,p.y)*.8);p.yz=turn(p.yz,vec2(1.08,.60),-a*w);}}
 else if(k==3){float g=.3+.7*go;p.x+=sin(uTime*7.*g+w*3.+aP.x)*.12*w*g;p.y+=sin(uTime*9.*g+w*4.)*.10*w*go;}
 else if(k==5){p.y+=(sin(uTime*11.+p.x*5.+w*4.)*.10*w+w*.12)*go;p.x+=sin(uTime*8.+w*5.)*.06*w*go;}
 else if(k>=6){float s=k==6?1.:-1.,f=go>.5?sin(uTime*3.4+aP.w*40.+aP.x*.05)*.42+.12:-.62;vec2 o=vec2(s*.10,1.98);float c=cos(f*s),q=sin(f*s);p.xy=mat2(c,q,-q,c)*(p.xy-o)+o;n.xy=mat2(c,q,-q,c)*n.xy;if(go<.5){p.z+=abs(p.x)*.7;p.x*=.55;}}
 p.y+=(sin(ph)*p.z*.10+abs(sin(ph*.5+.6))*.14)*go;if(k>=4)p.y+=.05*sin(ph+.5)*go;
 float c=cos(aR.y),s=sin(aR.y);p.yz=vec2(p.y*c-p.z*s,p.z*c+p.y*s);n.yz=vec2(n.y*c-n.z*s,n.z*c+n.y*s);c=cos(aR.x);s=sin(aR.x);p.xz=vec2(p.x*c-p.z*s,p.z*c+p.x*s);n.xz=vec2(n.x*c-n.z*s,n.z*c+n.x*s);
 vec4 v=modelMatrix*vec4(p*aP.w+aP.xyz,1.);vP=v.xyz;vN=n;gl_Position=projectionMatrix*viewMatrix*v;}`;
const rfs=`varying vec3 vN,vP,vO,vC;varying float vK;uniform vec3 uSun,uMid,uZen,uGlow;uniform float uNight,uTime;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);if(!gl_FrontFacing)N=-N;vec3 c,R=vO;float met=0.,n1=ns(R.zy*vec2(14.,14.)+R.x*9.),n2=ns(R.zy*60.);vec3 gold=vec3(.80,.48,.13),steel=vec3(.40,.43,.48);
 if(vK<2.5){c=mix(vec3(.58,.55,.50),vec3(.80,.78,.74),n1);c=mix(c,vec3(.10,.08,.07),smoothstep(.12,.07,R.y));c=mix(c,vec3(.32,.29,.27),.6*smoothstep(-1.30,-1.42,R.z));if(length(vec2(R.z+1.14,R.y-1.89))<.028&&abs(R.x)>.05)c=vec3(.01);
  if(abs(R.z+.36)<.03&&R.y>.9||abs(R.y-1.66)<.018&&R.z<-1.05||abs(R.z+1.30)<.016){c=gold;met=1.;}}
 else if(vK<3.5)c=mix(vec3(.72,.58,.36),vec3(.92,.84,.66),n2);
 else if(vK<4.5){c=steel*(.8+.4*n1);met=.9;if(abs(R.x-.367)<.06&&(R.z<-.9||R.z>.35)){c=R.z<-1.72?vec3(.62,.70,.76):vec3(.20,.11,.05);met=R.z<-1.72?1.:0.;}else if(R.y>2.52){c=gold;met=1.;}else if(R.y>2.30&&R.z<-.28){c=vec3(.72,.45,.32);met=0.;if(abs(abs(R.x)-.045)<.013&&abs(R.y-2.43)<.010)c=vec3(.03);}else if(abs(R.y-1.92)<.03||abs(R.y-2.27)<.02){c=gold;met=1.;}}
 else if(vK<5.5)c=vC*(.75+.5*n1);else c=vC*(.80+.3*n2);
 float d=max(dot(N,uSun),0.),up=N.y*.5+.5;vec3 sky=mix(uMid,uZen,.5);vec3 L=mix(vec3(2.6,2.1,1.5),vec3(.22,.28,.44),uNight)*d+mix(vec3(.24,.22,.20),mix(sky,vec3(dot(sky,vec3(.33))),.6)*1.1,up)*mix(1.,.9,uNight)+mix(vec3(.12),vec3(.10,.10,.13),uNight);
 vec3 r=reflect(-V,N);vec3 o=c*L*(1.-.65*met)+met*c*(mix(vec3(.30,.26,.20),mix(uMid,vec3(dot(uZen,vec3(.33))),clamp(r.y,0.,1.)),smoothstep(-.2,.2,r.y))+mix(vec3(6.,5.,3.4),vec3(.5,.6,.9),uNight)*pow(max(dot(r,uSun),0.),22.));
 float e=pow(1.-abs(dot(N,V)),3.);o+=e*mix(vec3(.30,.24,.14),vec3(.30,.34,.55),uNight)*.6;float D=distance(cameraPosition,vP);o=mix(o,uMid,1.-exp(-D*.00045));gl_FragColor=vec4(o,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
async function horses(){const D=(await import('./hunt-data.js')).default||(await import('./hunt-data.js')).D;const un=(s,A=Int16Array)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
 const P=[...un(D.p)].map(v=>v/12000),N=[...un(D.n)].map(v=>v/32000),L=[...un(D.k)].map((v,i)=>i%2?v/1000:v),I=[...un(D.i,Uint16Array)],Co=new Array(P.length).fill(1);
 const w=K.wing(1.55),wp=w.attributes.position,wn=w.attributes.normal,wc=w.attributes.color,wi=w.index?[...w.index.array]:[...Array(wp.count).keys()];
 for(const s of[1,-1]){const b=P.length/3;for(let i=0;i<wp.count;i++){P.push(s*(wp.getX(i)+.08),wp.getY(i)+1.92,wp.getZ(i)+.16);N.push(s*wn.getX(i),wn.getY(i),wn.getZ(i));Co.push(wc.getX(i),wc.getY(i),wc.getZ(i));L.push(s>0?6:7,0)}for(let i=0;i<wi.length;i+=3)s>0?I.push(b+wi[i],b+wi[i+1],b+wi[i+2]):I.push(b+wi[i],b+wi[i+2],b+wi[i+1])}
 const g=new T.InstancedBufferGeometry(),A=(k,a,n)=>g.setAttribute(k,new T.BufferAttribute(new Float32Array(a),n));A('position',P,3);A('normal',N,3);A('aL',L,2);A('aC',Co,3);g.setIndex(P.length/3>65535?new T.BufferAttribute(new Uint32Array(I),1):new T.BufferAttribute(new Uint16Array(I),1));rA=new T.InstancedBufferAttribute(new Float32Array(NR*4),4);rB=new T.InstancedBufferAttribute(new Float32Array(NR*4),4);g.setAttribute('aP',rA);g.setAttribute('aR',rB);g.instanceCount=0;
 {const a=g.attributes.aC,l=g.attributes.aL;for(let i=0;i<l.count;i++)if(l.getX(i)===5)a.setXYZ(i,.16,.035,.03)}
 riders=new T.Mesh(g,new T.ShaderMaterial({uniforms:{uTime:U.uTime,uSun:U.uSun,uMid:U.uMid,uZen:U.uZen,uGlow:U.uGlow,uNight:U.uNight},vertexShader:rvs,fragmentShader:rfs,side:T.DoubleSide}));riders.frustumCulled=false}
/** the way they ride: over the field, the court, the tree behind the hall, the spring, and down along the river */
const SKY=[[-10,44,70],[-95,38,40],[-178,52,-20],[-170,74,-140],[-90,104,-280],[10,122,-338],[98,96,-262],[120,60,-150],[150,48,-40],[112,40,60],[60,34,96]].map(q=>new V3(...q)),ride=new T.CatmullRomCurve3(SKY,true,'centripetal');ride.arcLengthDivisions=260;
const RIDE=[0,.055,.085,.40,.435,.72].map((t,i)=>({t,o:[(i*37%11-5)*1.0,(i*23%7-3)*1.1],v:1,ph:i*1.7}));let rideL=1;const q0=new V3(),q1=new V3(),q2=new V3();
let stand=[],hx_=0,hz_=0;
function sky(dt,time){let n=0;for(const r of RIDE){r.t=(r.t+dt*17.5/rideL)%1;ride.getPointAt(r.t,q0);ride.getPointAt((r.t+.004)%1,q1);q2.subVectors(q1,q0);const yaw=Math.atan2(q2.x,-q2.z),c=Math.cos(yaw),s=Math.sin(yaw),x=q0.x+c*r.o[0],z=q0.z+s*r.o[0],y=q0.y+r.o[1]+Math.sin(time*.5+r.ph)*1.2;r.ph+=dt*7.4;const pt=Math.atan2(q2.y,Math.hypot(q2.x,q2.z));rA.setXYZW(n,x,y,z,1.25);rB.setXYZW(n,yaw,pt,r.ph,1);n++;r.x=x;r.y=y;r.z=z;
  if(Math.hypot(OX+x-pl.x,z-pl.z)<120&&Math.random()<dt*16)F.puff(OX+x-s*1.8+rn(-.5,.5),y+rn(.2,2.4),z+c*1.8+rn(-.5,.5),{n:1,v:.6,life:1.4,size:.10,c:GOLD,a:.9,add:1,g:.8,shape:2})}
 for(const h of stand)if(Math.hypot(h.x-hx_,h.z-hz_)<190){rA.setXYZW(n,h.x,h.y,h.z,1.0);rB.setXYZW(n,h.yaw,0,0,0);n++}riders.geometry.instanceCount=n;rA.needsUpdate=rB.needsUpdate=true}

// ---- pillars of light ----
const NB=20;let beams=null,bA,bi=0;const bm=new T.Matrix4();
/** the light a fallen one rises in, or a new one is brought in. x z in the realm */
export function beam(x,y,z,dur=3.2,w=2.6,h=60){if(!beams)return;beams.setMatrixAt(bi,bm.compose(q0.set(x,y,z),new T.Quaternion(),q1.set(w,h,w)));bA.setXY(bi,U.uTime.value,dur);bi=(bi+1)%NB;beams.instanceMatrix.needsUpdate=true;bA.needsUpdate=true}

// ---- everybody ----
/** two casts: 0 the day of battle, 1 the night of the feast */
export const cast=[[],[]];let crowd=null,guests=null,where=()=>0,state_=0,bouts=[];const NC=20,REACH=15;
export const score=()=>felled&&U.uTime.value-last_<14?(felled===1?'One warrior felled. They will rise again.':felled+' warriors felled. They will rise again.'):'';let felled=0,last_=-99;
export function* build(add,floorAt,{solids,jobs,seats}){where=floorAt;rideL=ride.getLength();
 const G=new Map(),key=(i,j)=>i*4096+j;for(const b of solids)for(let i=Math.floor((b.x0-OX)/6);i<=Math.floor((b.x1-OX)/6);i++)for(let j=Math.floor(b.z0/6);j<=Math.floor(b.z1/6);j++){const k=key(i,j);(G.get(k)||G.set(k,[]).get(k)).push(b)}yield;
 const free=(x,z,r)=>{const y=floorAt(x,z);for(let i=Math.floor((x-r)/6);i<=Math.floor((x+r)/6);i++)for(let j=Math.floor((z-r)/6);j<=Math.floor((z+r)/6);j++)for(const b of G.get(key(i,j))||[])if(x>b.x0-OX-r&&x<b.x1-OX+r&&z>b.z0-r&&z<b.z1+r&&b.y1>y+.5&&b.y0<y+1.9)return false;for(const [a,e] of[[r,0],[-r,0],[0,r],[0,-r]])if(Math.abs(floorAt(x+a,z+e)-y)>.75||Q.deep(x+a,z+e)&&floorAt(x+a,z+e)<.05)return false;return true};
 const ways=[];function* way(L,w0,tag){const w={p:L,w:w0*.72,L:[0],tag};for(let i=1;i<L.length;i++)w.L.push(w.L[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));const n=Math.ceil(w.L.at(-1)),lo=[],hi=[];let last=0,cut=null;
  for(let i=0;i<=n;i++){const [x,z,nx,nz]=line(w,i),ok=o=>free(x+nx*o,z+nz*o,.32);let q=null;for(let k=0;k<=12&&q===null;k++)for(const s of[1,-1]){const o=last+s*k*.2;if(Math.abs(o)<=w.w+.6&&ok(o)){q=o;break}}if(q===null){lo.push(null);hi.push(null);if(i<3)continue;cut=i;break}let a=q,b=q;while(a-.25>=-w.w&&ok(a-.25))a-=.25;while(b+.25<=w.w&&ok(b+.25))b+=.25;last=(a+b)*.25;lo.push(a);hi.push(b);if((i&15)===0)yield}
  w.end=(cut?cut-1.5:n);w.s0=lo.findIndex(v=>v!==null);if(w.end-w.s0<9)return;const N=lo.length,sm=(a,f)=>{const m=a.map((_,i)=>{let v=null;for(let k=-2;k<=2;k++){const q=a[clamp(i+k,0,N-1)];if(q!=null)v=v==null?q:f(v,q)}return v??0});return m.map((_,i)=>{let s=0;for(let k=-1;k<=1;k++)s+=m[clamp(i+k,0,N-1)];return s/3})};w.lo=sm(lo,Math.max);w.hi=sm(hi,Math.min);ways.push(w)}
 for(const L of Q.LINES)yield* way(L.p,L.w,'out');for(const x of[0,-13,13])yield* way([[x,-106],[x,-150],[x,-222]],x?1.2:3.4,'hall');
 const put=(t,x,z,yaw,o={})=>{const p={x,z,yaw,still:1,...o};cast[t].push(p);return p},seat=(t,s,o={})=>put(t,s.x,s.z,s.yaw,{ry:s.y-.46,sit:1,dim:1,fix:1,arm:'horn',...o});
 // on the ways: Einherjar two by two, a Valkyrie now and then
 for(const w of ways){const l=w.end-w.s0,H=w.tag==='hall';for(const t of[0,1]){const n=H?(t?5:1):Math.max(l>30?1:0,Math.round(l/(t?90:58)));for(let i=0;i<n;i++){const s=w.s0+(i+R.r(.1,.9))/n*l,d=R.c(.5)?1:-1,sp=R.r(1.0,1.35),two=!H&&R.c(.5)&&w.w>1.4,v=H?R.c(.85):R.c(.3);const o={way:w,s,d,u:two?.28:R(),sp,valk:v,arm:H&&v?(R.c(.5)?'horn':'jug'):v?'spear':'none'};cast[t].push(o);if(two)cast[t].push({...o,s:s+.1,u:.78,valk:v&&R.c(.6)})}}}yield;
 for(const j of jobs){const o={ry:j.y>0?j.y:undefined,fix:1};if(j.kind==='archer')put(0,j.x,j.z,j.yaw,{fix:1,arm:'bow',bow:1});else if(j.kind==='serve')for(const t of[0,1])put(t,j.x,j.z,j.yaw,{valk:1,arm:'jug',carry:1,fix:1});else if(j.kind==='weave')for(const t of[0,1])put(t,j.x,j.z,j.yaw,{valk:1,arm:'none',weave:1,fix:1});else if(j.kind==='cook')for(const t of[0,1])put(t,j.x,j.z,j.yaw,{...o,arm:'none',stir:1});else if(j.kind==='chop')for(const t of[0,1])put(t,j.x,j.z,j.yaw,{fix:1,arm:'none',chop:1});else if(j.kind==='horse')stand.push({x:j.x,y:floorAt(j.x,j.z),z:j.z,yaw:j.yaw})}
 // guards: by the doors of the hall, at the gate, on the stair, by the high seat
 for(const t of[0,1])for(const [x,z,a] of[[-5.6,-93.6,PI],[5.6,-93.6,PI],[-8.2,196,PI],[8.2,196,PI],[-6.6,-236,PI],[6.6,-236,PI],[-15,-57.5,PI],[15,-57.5,PI]])if(free(x,z,.3)||Math.abs(x)<7)put(t,x,z,a,{valk:1,arm:'spear',post:1,fix:1});
 // the hall
 const H=seats.filter(s=>s.hall),homes=seats.filter(s=>!s.hall);for(let i=H.length-1;i>0;i--){const j=R.i(0,i);[H[i],H[j]]=[H[j],H[i]]}const front=s=>s.z>-150?1:.62;let n=0;for(const s of H){if(n>=210)break;if(Math.abs(s.x)>32&&R.c(.75)||R()>front(s))continue;seat(1,s);n++}for(const s of H.slice(-34))seat(0,s,{lazy:1});for(const s of homes)seat(R.c(.5)?0:1,s);yield;
 // the court of the Valkyries
 for(const t of[0,1])for(const [r,a,k] of[[9,.6,2],[14,2.3,3],[12,4.1,2],[18,5.3,2]]){const x=Q.COURT.x+Math.cos(a)*r,z=Q.COURT.z+Math.sin(a)*r;if(!free(x,z,1))continue;if(t&&k===3)continue;const u=R()*6;for(let j=0;j<k;j++){const b=u+j*TAU/k;put(t,x+Math.sin(b)*.65,z-Math.cos(b)*.65,b+PI,{talk:1,valk:1,arm:R.c(.4)?'spear':'none'})}}
 // the field: pairs who fight, and some who look on
 const spots=[];for(let i=0;i<4000&&spots.length<27;i++){const a=R()*TAU,q=Math.sqrt(R())*.86,x=FIELD.x+Math.cos(a)*q*FIELD.rx,z=FIELD.z+Math.sin(a)*q*FIELD.rz;if(Math.abs(x)<9.5||!free(x,z,1.7)||spots.some(s=>Math.hypot(s[0]-x,s[1]-z)<8.5))continue;spots.push([x,z])}
 for(const [i,[x,z]] of spots.entries()){const a=R()*TAU,b={x,z,a,t:R.r(-1.5,1),n:R.i(2,9),i,lead:R.i(0,1),q:-1,L:[]};for(const s of[0,1]){const p=put(0,x+Math.sin(a+s*PI)*.8,z-Math.cos(a+s*PI)*.8,a+s*PI+PI,{arm:'fight',bout:b,side:s,fix:1,valk:0});b.L.push(p)}bouts.push(b)}yield;
 for(let i=0;i<9;i++){const a=i/9*TAU+.35,x=FIELD.x+Math.cos(a)*(FIELD.rx+1),z=FIELD.z+Math.sin(a)*(FIELD.rz+1);if(!free(x,z,1.2))continue;const k=R.p([2,3]),yaw=Math.atan2(FIELD.x-x,-(FIELD.z-z));for(let j=0;j<k;j++)put(0,x+Math.cos(yaw)*(j-1)*.9,z+Math.sin(yaw)*(j-1)*.9,yaw+R.r(-.3,.3),{watch:1,arm:R.c(.5)?'horn':'fight',valk:R.c(.2)?1:0})}
 for(const [x,z] of[[-12,-90],[14,-88],[-30,-70],[8,-52],[-8,-54],[28,196],[134,-86],[148,-90]])for(const t of[0,1]){if(!free(x,z,1))continue;const k=R.p([2,2,3]),u=R()*6;for(let j=0;j<k;j++){const b=u+j*TAU/k;put(t,x+Math.sin(b)*.62,z-Math.cos(b)*.62,b+PI,{talk:1,arm:t?'horn':'none',valk:R.c(.25)?1:0})}}yield;
 const all=[];for(const L of cast)for(const [i,p] of L.entries()){Object.assign(p,{i,yaw:p.yaw||0,y0:p.yaw||0,ph:R()*6,a:0,h:p.valk?R.r(.99,1.05):R.r(1.02,1.12),t:0,fear:0,fall:0,look:R(),pose:0});p.wear=p.valk?valkyrie(p.arm):warrior(p.arm);all.push(p);if(p.bout)Object.assign(p,{hp:HP,vx:0,vz:0,vy:0,hx:p.x,hz:p.z})}
 crowd=new Crowd(all.filter(p=>!p.sit).map(p=>({look:p.wear})),NC);add(crowd.group);/* those at the tables: under that roof no light throws a shadow of theirs */guests=new Crowd(all.filter(p=>p.sit).map(p=>({look:p.wear})),NC);for(const m of guests.meshes)m.castShadow=false;add(guests.group);add(riders);
 beams=new T.InstancedMesh(new T.PlaneGeometry(1,1).translate(0,.5,0),beamMat,NB);bA=new T.InstancedBufferAttribute(new Float32Array(NB*2).fill(-99),2);beams.geometry.setAttribute('aL',bA);beams.frustumCulled=false;beams.renderOrder=7;add(beams);yield}
function line(W,s){const L=W.L;s=clamp(s,0,L.at(-1));let a=0,b=L.length-1;while(b-a>1){const m=a+b>>1;L[m]<=s?a=m:b=m}const p=W.p[a],q=W.p[b],l=L[b]-L[a]||1,t=(s-L[a])/l;return[lerp(p[0],q[0],t),lerp(p[1],q[1],t),-(q[1]-p[1])/l,(q[0]-p[0])/l]}
const P=[0,0];function at(p){const W=p.way,s=clamp(p.s,W.s0,W.end),n=W.lo.length-1,i=Math.min(n,Math.floor(s)),j=Math.min(n,i+1),f=s-i,a=lerp(W.lo[i],W.lo[j],f),b=lerp(W.hi[i],W.hi[j],f),o=b>a?lerp(a,b,p.u):(a+b)/2,[x,z,nx,nz]=line(W,s);P[0]=x+nx*o;P[1]=z+nz*o;return P}

// ---- coming and going ----
export function state(i){if(i===state_)return;state_=i;clear();if(i===0)for(const b of bouts)reset(b)}
export const enter=()=>{felled=0};
const clear=()=>{for(let i=foes.length-1;i>=0;i--)if(foes[i].valh)foes.splice(i,1);for(const b of bouts)for(const p of b.L){p.foe=null;p.eng=0}};
export function leave(){clear()}
/** a loud noise or a blow. Those on the field are hit through `foes`; the others only turn round, and cheer: they like a fight. Someone run over falls, and laughs about it */
export function scare(x,z,Rr=22,hard=0,y=null){for(const p of cast[state_]){if(p.x==null||p.bout||y!=null&&Math.abs((p.y??0)-y)>9)continue;const d=Math.hypot(p.x-x,p.z-z);if(d>Math.max(hard,Rr))continue;if(d<hard&&!p.sit&&!p.fall)p.fall=3.2;p.fear=rn(2,4.5);p.at=[x,z]}}

// ---- the fighting ----
const HP=9;const reset=b=>{b.q=-1;b.t=rn(-1,1);for(const p of b.L){const a=b.a+p.side*PI;p.x=b.x+Math.sin(a)*.8;p.z=b.z-Math.cos(a)*.8;p.down=0;p.hp=HP;p.eng=0;p.vx=p.vz=p.vy=0;p.air=0;p.y=null}};
let clang=0;function hit_(x,y,z,k=1){const d=Math.hypot(OX+x-pl.x,z-pl.z);if(d<60&&(clang<=0||d<6)){clang=.09;Sfx.at('metal',OX+x,y,z,.16*k,60,rn(1.25,1.7),.05)}if(d<34)F.sparks(OX+x,y,z,.28*k)}
/** down he goes; after a while the light comes for him */
function fell(p,vx=0,vz=0,up=0){p.down=.001;p.rise=rn(5,9);p.vx=vx;p.vz=vz;p.vy=up;p.air=up>0?1:0;p.eng=0;p.back=0}
function lie(p,dt){p.down+=dt;if(p.down>p.rise&&!p.lit){p.lit=1;const y=where(p.x,p.z);beam(p.x,y-.2,p.z,3.6);Sfx.at('magic',OX+p.x,y,p.z,.10,50,1.5);if(Math.hypot(OX+p.x-pl.x,p.z-pl.z)<70)F.puff(OX+p.x,y+.3,p.z,{n:22,v:1.2,dir:[0,2.2,0],life:1.8,size:.10,c:GOLD,a:1,add:1,g:-1,shape:2})}
 const up=p.rise+1.2;if(p.down>up+.7){p.down=0;p.lit=0;p.hp=HP;p.cheer=1.6;return 9}return 5+clamp(Math.min(p.down*2.6,(up+.7-p.down)*1.5),0,1)}
function fight(b,dt,lord){const [A,B]=b.L,ready=p=>!p.down&&!p.eng&&!p.air&&!p.rv;
 for(const p of b.L){p.pose=41;p.step=0}
 const back=b.L.filter(p=>ready(p));if(back.length<2){b.q=-1;b.t=-.8;for(const p of back){const o=b.L[1-p.side];p.pose=p.cheer>0?9:o.down?(p.look<.4?11:0):0}return}
 // take the ground again
 let far=0;b.a+=dt*.10*(b.i%2?1:-1)*(b.q<0?1:0);for(const p of b.L){const a=b.a+p.side*PI,x=b.x+Math.sin(a)*.8,z=b.z-Math.cos(a)*.8,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d>.5){far=1;const v=Math.min(2.4,d/dt);p.x+=dx/d*v*dt;p.z+=dz/d*v*dt;p.step=v;p.face=Math.atan2(dx,-dz);p.pose=0}else{p.x+=dx*Math.min(1,dt*4);p.z+=dz*Math.min(1,dt*4);if(b.q<0)p.step=.32;p.face=Math.atan2(b.L[1-p.side].x-p.x,-(b.L[1-p.side].z-p.z))}}
 if(far)return;if(b.q<0){if((b.t+=dt)>0){b.q=0;b.lead=Math.random()<.62?1-b.lead:b.lead;b.last=--b.n<=0;b.done=0}return}
 const a=b.L[b.lead],d=b.L[1-b.lead];b.q+=dt/.95;a.pose=40+Math.min(.985,b.q);d.pose=b.q>.18&&b.q<.8&&!b.last?41:40;
 if(b.q>.55&&!b.done){b.done=1;const y=(a.y??5)+1.25;hit_((a.x+d.x)/2,y,(a.z+d.z)/2,b.last?1.4:1);const s=Math.sin(a.face),c=-Math.cos(a.face);if(b.last){fell(d,s*2.4,c*2.4,1.6);a.cheer=2.6;b.n=2+Math.floor(Math.random()*9)}else{d.x+=s*.10;d.z+=c*.10}}
 if(b.q>=1){b.q=-1;b.t=-rn(.1,1.1)}}
/** a warrior as an enemy, for as long as the hero is near: everything a hero can do reaches him */
function enlist(p){const f={kind:'soldier',valh:p,m:new T.Object3D(),p:new V3(OX+p.x,p.y??5,p.z),v:new V3(),home:new V3(OX+p.x,p.y??5,p.z),R:.45,hp:HP,max:HP,eye:1.15,yaw:p.yaw,t:0,ph:0,flash:0,stag:0,seen:new WeakSet(),dead:false,quiet:false,brain(){}};f.h={x:.45,y:.9,z:.45};
 f.dist=(x,y,z)=>f.dead?99:Math.hypot(x-f.p.x,y-clamp(y,f.p.y+.2,f.p.y+1.7),z-f.p.z)-.4;
 f.hit=(d,k,o={})=>{if(p.down||p.air)return;p.hp-=d;f.hp=p.hp;p.eng=Math.max(p.eng,6);const D=o.dir||(()=>{const x=f.p.x-pl.x,z=f.p.z-pl.z,l=Math.hypot(x,z)||1;return[x/l,0,z/l]})(),g=o.f||4;if(k!=='punch')Sfx.at('hit0',f.p.x,f.p.y,f.p.z,.22,90,1,.12);hit_(p.x,(p.y??5)+1.2,p.z,.8);if(p.hp<=0||o.fin&&g>9){f.dead=true;f.quiet=true;fell(p,D[0]*Math.min(g,26)*.8,D[2]*Math.min(g,26)*.8,2.5+Math.min(9,(o.up||.5)*g*.45));felled++;last_=U.uTime.value}else{p.stag=.5;p.vx+=D[0]*Math.min(3.5,g*.4);p.vz+=D[2]*Math.min(3.5,g*.4)}};
 p.foe=f;foes.push(f)}
function retire(p){const i=foes.indexOf(p.foe);if(i>=0)foes.splice(i,1);p.foe=null}
let engT=0;const E=new T.Euler(),M=new T.Matrix4(),Qt=new T.Quaternion(),V=new V3(),SC=new V3();
export function step(dt,time,cam,hx,hz,k,S){if(!crowd)return;clang-=dt;crowd.begin(cam);guests.begin(cam);crowd.ox=guests.ox=OX;const lord=hero==='odin',ex=cam.position.x-OX,ey=cam.position.y,ez=cam.position.z,on=state_===0&&Math.hypot((hx-FIELD.x)/(FIELD.rx+30),(hz-FIELD.z)/(FIELD.rz+30))<1&&pl.y<60;
 hx_=ex;hz_=ez;sky(dt,time);
 if(state_===0){engT-=dt;const inF=Q.field(hx,hz)>.2&&pl.y<where(hx,hz)+2.5&&!pl.gone;let eng=0;for(const b of bouts)for(const p of b.L)if(p.eng>0)eng++;
  for(const b of bouts){for(const p of b.L){const d=Math.hypot(p.x-hx,p.z-hz);if(p.foe){const f=p.foe;/* a net, a gust or a well of gravity may have moved him */if(!p.air){p.x=f.p.x-OX;p.z=f.p.z}if(f.stag>0){p.stag=Math.max(p.stag||0,f.stag);f.stag=0}if(!on||d>75)retire(p)}else if(on&&!p.down&&d<65)enlist(p);
    if(!lord&&inF&&engT<=0&&eng<4&&!p.eng&&!p.down&&!p.air&&d<13){p.eng=9;eng++;engT=rn(.7,1.8);p.cd=rn(.6,1.6)}}}
  for(const b of bouts)fight(b,dt,lord)}
 for(const p of cast[state_]){let v=0,po;const dx=hx-(p.x??1e4),dz=hz-(p.z??1e4),d=Math.hypot(dx,dz),turn=(a,k)=>{p.yaw+=near_(a,p.yaw)*Math.min(1,dt*k)};p.fear=Math.max(0,p.fear-dt);p.t=Math.max(0,p.t-dt);p.cheer=Math.max(0,(p.cheer||0)-dt);p.stag=Math.max(0,(p.stag||0)-dt);
  const rv=p.y==null||p.down||p.eng||p.sit||p.stir?0:revere(p,d,dt,lord);p.rk_=rv;
  if(p.bout){ // on the field
   if(p.air||p.vx||p.vz){p.x+=p.vx*dt;p.z+=p.vz*dt;const g=where(p.x,p.z);if(p.air){p.vy-=17*dt;p.y+=p.vy*dt;if(p.y<=g&&p.vy<0){p.y=g;p.air=0;p.vy=0;p.vx*=.35;p.vz*=.35;if(d<50)F.puff(OX+p.x,g+.1,p.z,{n:5,v:1.6,life:.7,size:.4,c:[.5,.42,.28],a:.35})}}else{const q=Math.exp(-dt*5);p.vx*=q;p.vz*=q;if(Math.hypot(p.vx,p.vz)<.05)p.vx=p.vz=0}}
   if(p.down){p.pose=lie(p,dt);if(!p.down&&p.foe){p.foe.dead=p.foe.quiet=false;p.foe.hp=HP}}
   else if(p.eng>0){p.eng-=dt;const D=Math.hypot(d,pl.y-(p.y??0));if(d>24||lord&&p.eng<3||pl.y>(p.y??0)+7)p.eng=0;else{p.eng=Math.max(p.eng,p.hp<HP?2:p.eng);turn(Math.atan2(dx,-dz),9);if(p.stag>0){p.pose=41;p.sw=-1}
     else if(d>1.75){v=d>4?4.4:2.2;p.pose=41;p.sw=-1}else{if(d<1.15){p.x-=dx/d*dt*1.6;p.z-=dz/d*dt*1.6}if((p.sw??-1)>=0){p.sw+=dt/.95;p.pose=40+Math.min(.985,p.sw);if(p.sw>.55&&!p.dn){p.dn=1;if(D<2.3){hit_(p.x+dx*.6,(p.y??5)+1.2,p.z+dz*.6,1.2);st.shake=Math.max(st.shake,.10);if(pl.ground){pl.vx+=dx/(d||1)*2.2;pl.vz+=dz/(d||1)*2.2}}}if(p.sw>=1){p.sw=-1;p.cd=rn(.5,1.7);p.eng-=1.2}}else{p.pose=41;if((p.cd-=dt)<=0){p.sw=0;p.dn=0}}}
     if(v){const s=Math.sin(p.yaw),c=-Math.cos(p.yaw);p.x+=s*v*dt;p.z+=c*v*dt}
     for(const b of bouts)for(const q of b.L)if(q!==p&&q.eng>0&&!q.down){const X=p.x-q.x,Z=p.z-q.z,l=Math.hypot(X,Z);if(l<1.0&&l>.01){p.x+=X/l*(1-l)*dt*5;p.z+=Z/l*(1-l)*dt*5}}}}
   else if(rv)turn(Math.atan2(dx,-dz),4);
   else{v=p.step||0;turn(p.face??p.y0,6)}
   po=rv&&!p.down?rv:p.cheer>0&&!p.down&&p.pose!==41?9:p.pose;
   if(p.foe){p.foe.p.set(OX+p.x,p.y??5,p.z);p.foe.yaw=p.yaw}}
  else{if(p.fall>0){p.fall-=dt;po=5+clamp(Math.min((3.2-p.fall)*4,p.fall*1.6),0,1)}
   else if(rv){po=rv;p.t=0;turn(Math.atan2(dx,-dz),d<1.5?0:3.2)}
   else if(p.way){v=p.sp;po=p.arm==='horn'?43:p.arm==='jug'?25:0;if(p.t>0){v=0;turn(Math.atan2(dx,-dz),4)}if(v){p.s+=p.d*v*dt;if(p.s<p.way.s0||p.s>p.way.end){p.s=clamp(p.s,p.way.s0,p.way.end);p.d=-p.d}const X=p.x,Z=p.z,a=at(p);p.x=a[0];p.z=a[1];if(X!=null)turn(Math.atan2(p.x-X,-(p.z-Z)),5)}if(!p.t&&d<6&&p.look<.3&&!p.seen){p.seen=1;p.t=R.r(2.5,5)}if(p.t>0&&!p.valk)po=p.look<.15?17:0;if(d>50)p.seen=0}
   else if(p.sit){/* a toast goes through the hall every now and then, and one for the guest */const w=Math.sin(time*.21+p.z*.02),hail=w>.965||p.fear>0||d<7&&d>1&&Math.sin(time*.33+p.look*3)>.6;po=hail?47:46}
   else if(p.bow){const c=(time*.20+p.look*7)%1;po=c<.35?44+smooth(.05,.28,c)*.99:c<.38?44.99:c<.42?44:43;if(c>=.38&&p.c0<.38&&c<.6)shoot(p);p.c0=c;turn(p.y0,4)}
   else if(p.stir){po=25;turn(p.y0,2)}else if(p.chop){po=23;turn(p.y0,2)}else if(p.weave){po=p.look<.5?28:25;turn(p.y0,2)}
   else if(p.post){po=13;turn(d<6?Math.atan2(dx,-dz):p.y0,3)}
   else if(p.carry){po=25;turn(d<5?Math.atan2(dx,-dz):p.y0,2)}
   else{const sp=p.arm==='spear';po=p.fear>0?(sp?13:9):p.watch?(Math.sin(time*.7+p.look*20)>.55?9:p.look<.4?11:p.arm==='horn'?43:0):p.talk?(sp?13:p.arm==='horn'?(Math.sin(time*.5+p.look*9)>.8?42:43):p.look<.25?11:10):sp?13:loiter(p,dt);if(d<4.5&&!p.fix)turn(Math.atan2(dx,-dz),3);else turn(p.fear>0&&p.at?Math.atan2(p.at[0]-p.x,-(p.at[1]-p.z)):p.y0,3)}
   if(p.arm==='spear'&&!p.fall&&(po===0||po===9||po===10||po===11))po=13;
   if(d<1&&!p.sit&&!p.fix&&Math.abs(pl.y-(p.y??0))<2&&pl.speed>14&&!p.fall&&!lord)p.fall=3.2}
  if(p.x==null)continue;const g=p.ry??where(p.x,p.z);if(!p.air)p.y=p.y==null||Math.abs(p.y-g)>1.5?g:lerp(p.y,g,Math.min(1,dt*10));
  const rate=3.9+v*2;p.ph+=dt*(v?rate:0);p.a=lerp(p.a,v?(v>2.4?1.5:.44+v*.33):0,Math.min(1,dt*8));if(p.bout&&v&&v<.6)p.a=Math.min(p.a,.12);
  const D=Math.hypot(p.x-ex,p.y+1-ey,p.z-ez);if(D>330)continue;p.dim=p.ry!=null&&p.sit||D>105;po=ease(p,po,dt,v,rate,p.fall>0||p.down||p.bout&&!p.rv?0:glance(p,dx,dz,d,11));
  M.compose(V.set(p.x,p.y,p.z),Qt.setFromEuler(E.set(0,-p.yaw,0)),SC.setScalar(p.h));p.near=(p.sit?guests:crowd).put(p.wear,M,p.ph,p.a,po,D<REACH+(p.near?1.5:0),p)}
 crowd.end();guests.end()}
function shoot(p){const y=(p.y??5)+1.42,s=Math.sin(p.yaw),c=-Math.cos(p.yaw);if(Math.hypot(OX+p.x-pl.x,p.z-pl.z)>90)return;F.streak([OX+p.x+s*.8,y,p.z+c*.8],[OX+p.x+s*21.4,y-.1,p.z+c*21.4],{w:.025,c:[1.2,1.1,.9],life:.16,a:.7});Sfx.at('air',OX+p.x,y,p.z,.12,40,2.2)}
/** Odin chose them, and his Valkyries brought them. Those he comes near bow or kneel; the fighters among them let their swords rest for as long as he stands there */
function revere(p,d,dt,is){if(d>30||!is){p.rv=0;return 0}if(p.rv===-1||p.fear||p.fall>0)return 0;const up=pl.y-p.y;
 if(!p.rv){if(pl.gone||pl.speed>45||d>(p.post?13:p.bout?11:7.5+p.look*4)||up<-4||up>14)return 0;p.rv=.01;p.rw=p.look*.55;p.rk=p.post?20:p.bout?20:p.arm==='spear'?22:p.i%5<3?19:21}
 p.rv+=dt;if(p.rv<p.rw)return 0;const long=p.post?12:5+p.look*2.5;if(p.rv>long||p.rv>2.4&&d>(p.post?15:14)||d>20){p.rv=-1;return 0}return p.rk}
self.VhF={thin:()=>Object.entries(pieces()).filter(q=>q[1].thin_).map(q=>q[0]+' '+q[1].thin_).join(', '),cast,bouts,RIDE,stand,beam};
