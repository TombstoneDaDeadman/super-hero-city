// Thor's hammer, a thing of its own: he can have it or not. Built from its design sheet: a chamfered iron block with glowing runes,
// a round plate on top, a leather grip and a strap. It rides in his right fist, hangs at his belt when he needs both hands,
// and can be thrown: it strikes whatever it meets on the way out and back, and always comes home to his hand.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import {patch} from './shaders.js';
import {pic} from './powerhero.js';
// the sheet is measured in pixels; S is metres to a pixel, GRIP the height on the sheet where the fist closes
const S=.00142,GRIP=462,CX=200.5,CY=212;
export const TOP=(GRIP-118)*S,HEAD=(GRIP-CY)*S;
const X=new T.Vector3(1,0,0);
/** flat facets from rings of points, each ring closed; the first and last ring get a lid */
function facets(rings){const p=[];const tri=(a,b,c)=>p.push(...a,...b,...c),n=rings[0].length;for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const a=rings[i][j],b=rings[i][(j+1)%n],c=rings[i+1][(j+1)%n],d=rings[i+1][j];tri(a,b,c);tri(a,c,d)}for(const [r,f]of[[rings[0],1],[rings.at(-1),0]])for(let j=1;j<n-1;j++)f?tri(r[0],r[j+1],r[j]):tri(r[0],r[j],r[j+1]);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g}
function block(){const oct=(x,h,d,c)=>[[h,d-c],[h-c,d],[c-h,d],[-h,d-c],[-h,c-d],[c-h,-d],[h-c,-d],[h,c-d]].map(([y,z])=>[x*S,(GRIP-CY+y)*S,z*S]);return facets([oct(-142.5,55,54,9),oct(-141,57,56,10),oct(-109,81,75,18),oct(-107,83,77,18),oct(107,83,77,18),oct(109,81,75,18),oct(141,57,56,10),oct(142.5,55,54,9)])}
// radius and height on the sheet, from top to bottom
const SHAFT=[[24,290],[27,297],[27,303],[24,308],[26,314],[24,319],[21.5,322],[21.5,420],[21.5,533],[25,538],[25.5,546],[25.5,566],[24,574],[18,580],[0,581]],PLATE=[[0,119.5],[33,119.5],[36,122],[36,130]];
const lathe=(L,n)=>new T.LatheGeometry(L.map(([r,y])=>new T.Vector2(r*S,(GRIP-y)*S)),n).toNonIndexed();
function merge(list){const P=[],N=[],K=[];for(const [g,k]of list){P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)K.push(k)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('aK',new T.Float32BufferAttribute(K,1));return g}
/** the loop at the end of the handle, hanging from the origin; a flat band of leather */
function loop(){const q=[[25,0],[27,-18],[25,-38],[24,-58],[29,-80],[34,-100],[31,-122],[17,-140],[0,-146]],pts=[...q.map(([x,y])=>[x,y]),...q.slice(0,-1).reverse().map(([x,y])=>[-x,y])].map(([x,y])=>new T.Vector3(x*S,y*S,0)),c=new T.CatmullRomCurve3(pts),n=44,R=[];for(let i=0;i<=n;i++){const p=c.getPoint(i/n),t=c.getTangent(i/n),o=[-t.y,t.x],a=1.9*S,b=5.2*S;R.push([[a,b],[-a,b],[-a,-b],[a,-b]].map(([u,z])=>[p.x+o[0]*u,p.y+o[1]*u,z]))}const g=facets(R);g.translate(0,0,0);return merge([[g,3]])}
const ATLAS='vec3 hcut(vec4 r,vec2 o,float k,vec2 p){vec2 q=clamp((p-o)*k,vec2(3.),r.zw-3.);return texture2D(uH,(r.xy+q)/uHs).rgb;}';
const mat=(t,size,chg)=>patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'thHammer',{uniforms:{uH:{value:t},uHs:{value:new T.Vector2(...size)},uHc:chg},
 vd:'attribute float aK;varying vec3 vHp,vHn;flat varying float vHk;',vc:'vHp=position;vHn=normal;vHk=aK;',fd:'uniform sampler2D uH;uniform vec2 uHs;uniform float uHc;varying vec3 vHp,vHn;flat varying float vHk;'+ATLAS,
 fc:`int k=int(vHk+.5);vec3 a=abs(vHn);const float S=${S};vec2 f=vec2(${CX}+(vHp.z<0.?-1.:1.)*vHp.x/S,${GRIP}.-vHp.y/S);float zx=854.+vHp.z/S;vec3 c;float ru=0.,fe=1.;
 const vec4 rF=vec4(0.,0.,1460.,880.),rS=vec4(1460.,0.,820.,880.),rT=vec4(0.,880.,810.,560.);
 if(k==0){bool end=abs(vHp.x)>${108*S};if(a.x>.93)c=hcut(rS,vec2(772.,124.),5.,vec2(zx,f.y));
  else if(end)c=a.z>a.y?hcut(rF,vec2(54.,124.),5.,f):hcut(rS,vec2(772.,124.),5.,vec2(zx,vHp.y>${HEAD}?f.y:f.y));
  else if(a.y>.8)c=hcut(rT,vec2(0.),1.,vec2((vHp.x/S/216.+.5)*810.,(vHp.z/S/118.+.5)*560.))*.62;
  else{c=hcut(rF,vec2(54.,124.),5.,f);if(a.z>.9)ru=smoothstep(.03,.22,c.b-c.r*1.1)*step(156.,f.y)*step(f.y,252.);}}
 else if(k==1){c=a.y>.5?hcut(vec4(860.,880.,500.,500.),vec2(0.),1.,vec2(250.)+vHp.xz/S*6.55):vec3(.20,.19,.18)*(.7+.5*vn(vHp.xy*400.));c*=.75;}
 else if(k==2){float x=vHp.x/S,z=vHp.z/S;vec3 p=hcut(vec4(2280.,0.,310.,1440.),vec2(170.,296.),5.,vec2(201.+x,f.y)),q=hcut(vec4(2590.,0.,310.,1440.),vec2(823.,296.),5.,vec2(854.+z,f.y));c=mix(q,p,smoothstep(.40,.60,a.z/max(a.x+a.z,1e-4)));fe=step(f.y,321.)+step(535.,f.y);}
 else{c=vec3(.20,.095,.050)*(.7+.6*vn(vHp.xy*vec2(120.,120.)));fe=0.;}
 vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.)N=-N;fe=min(fe,1.);gR=mix(.6,.36,fe);gM=.6*fe*(1.-ru);c*=1.+.5*fe;
 gE+=envCol(reflect(-V,N),.32)*c*fe*(1.-ru)*.9+c*(.22*uMid+.09*uNight)*(1.-ru);
 gE+=ru*(c*vec3(.35,.9,1.25)+vec3(.02,.16,.34))*(.9+1.3*uNight+2.6*uHc);float rim=pow(clamp(1.-dot(N,V),0.,1.),3.);gE+=c*rim*.35*uMid+vec3(.10,.35,.9)*rim*uHc*.5;diffuseColor.rgb=c;`});
/** the hammer: group (origin where the fist closes, +y towards the head, x the way it strikes) */
export async function build(){const D=await import('./hammer-data.js'),chg={value:0},m=mat(await pic(D.pic),D.size,chg),g=new T.Group(),a=new T.Mesh(merge([[block(),0],[lathe(PLATE,36),1],[lathe(SHAFT,28),2]]),m),b=new T.Mesh(loop(),m);b.position.y=(GRIP-555)*S;g.add(a,b);a.castShadow=b.castShadow=a.receiveShadow=true;const q=new T.Quaternion(),d=new T.Vector3(),down=new T.Vector3(0,-1,0),now=new T.Vector3(0,-1,0),want=new T.Vector3();
 return{g,glow:chg,mesh:a,
  /** the strap hangs down and trails behind; vx, vy, vz is how fast the hammer moves */
  strap(dt,vx=0,vy=0,vz=0){want.set(-vx*.12,-1-vy*.12,-vz*.12).normalize();now.lerp(want,1-Math.exp(-dt*11));if(now.lengthSq()<1e-3)now.copy(want);now.normalize();g.updateWorldMatrix(true,false);g.getWorldQuaternion(q).invert();d.copy(now).applyQuaternion(q);/* not up through the handle */if(d.y>-.05){d.y=-.05;if(d.lengthSq()<.01)d.x=1}b.quaternion.setFromUnitVectors(down,d.normalize())}}}
/** how it sits in the fist: t is how far the head tips from straight ahead down along the arm */
const e=new T.Matrix4(),yy=new T.Vector3(),zz=new T.Vector3();
export function hold(o,t){yy.set(0,-Math.sin(t),-Math.cos(t));zz.crossVectors(X.set(0,-Math.cos(t),Math.sin(t)),yy);e.makeBasis(X,yy,zz);return o.setFromRotationMatrix(e)}
