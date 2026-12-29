// Gungnir, Odin's spear, built from his design sheet: a long blade of blue light with a golden rib, a guard with four horns, a gold collar bound
// with cord and a shaft of ash wood that ends in a point. The origin is where the fist closes, +y points to the blade.
import * as T from 'three';
import {patch} from './shaders.js';
import {pic} from './powerhero.js';
// the sheet in pixels (back view); S metres to a pixel, GRIP the height on the sheet where the fist closes
const S=.00247,GRIP=602,K=7;
export const TIP=(GRIP-78)*S,FOOT=(GRIP-950)*S,MID=(GRIP-170)*S;
const V=(x,y,z)=>[x*S,(GRIP-y)*S,z*S];
function mesh(tris,k){const p=[],n=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),N=[];for(const [A,B,C]of tris){n.crossVectors(a.fromArray(B).sub(b.fromArray(A)),new T.Vector3().fromArray(C).sub(b)).normalize();p.push(...A,...B,...C);for(let i=0;i<3;i++)N.push(n.x,n.y,n.z)}return{p,N,k}}
/** rows [y, half width, half thickness] make a long piece with an edge at both sides and a ridge in the middle; flat: how wide the ridge is */
function loft(R,k,flat=0){const T_=[],ring=([y,w,t])=>flat?[V(-w,y,0),V(-w*flat,y,t),V(w*flat,y,t),V(w,y,0),V(w*flat,y,-t),V(-w*flat,y,-t)]:[V(-w,y,0),V(0,y,t),V(w,y,0),V(0,y,-t)];for(let i=0;i<R.length-1;i++){const a=ring(R[i]),b=ring(R[i+1]),n=a.length;for(let j=0;j<n;j++){const q=(j+1)%n;T_.push([a[j],b[j],b[q]],[a[j],b[q],a[q]])}}return mesh(T_,k)}
/** an outline (half of it, from top to bottom) with a raised middle: the guard */
function guard(O,t){const T_=[];for(const z of[1,-1])for(const s of[1,-1])for(let i=0;i<O.length-1;i++){const [y0,w0]=O[i],[y1,w1]=O[i+1],[m0,m1]=[O[i][2]??y0,O[i+1][2]??y1];const a=V(0,m0,z*t),b=V(0,m1,z*t),c=V(s*w1*.82,y1+(m1-y1)*.12,z*t*.72),d=V(s*w0*.82,y0+(m0-y0)*.12,z*t*.72),e=V(s*w0,y0,0),f=V(s*w1,y1,0);const q=[[a,b,c],[a,c,d],[d,c,f],[d,f,e]];T_.push(...(z*s>0?q:q.map(t=>[t[0],t[2],t[1]])))}return mesh(T_,1)}
function lathe(L,k,n=20){const g=new T.LatheGeometry(L.map(([y,r])=>new T.Vector2(r*S,(GRIP-y)*S)),n).toNonIndexed();return{p:[...g.attributes.position.array],N:[...g.attributes.normal.array],k}}
function whole(){const L=[loft([[78,.05,.05],[84,1.2,.8],[104,4.4,1.9],[134,8.8,2.6],[160,11,2.7],[190,13.4,2.7],[221.5,16,2.6],[226,13,2.4],[232,10.4,2.2],[240,8,2]],0),loft([[123,.1,2.4],[127,1.1,3.3],[150,2.0,3.8],[185,3.2,4.2],[215,4.4,4.4],[236,5.6,4.6],[246,6.6,4.6]],1,.35),
  guard([[228,8.6,238],[241,8.2,244],[250,12,252],[258,17.5,257],[263.5,22.4,260],[269.5,19,263],[263,13.4,264],[266,9,268],[273,6.6,273]],4.4),lathe([[272,0],[272,6.6],[276,7],[279,6.5],[290,6.4],[292,6.9],[295,6.3],[305,6.2],[318,6.2],[330,6.3],[333,7.2],[336,6.8],[346,6.8],[348.5,6.4],[349,5.4]],1),lathe([[349,5.3],[500,5.2],[700,4.9],[860,4.3],[905,3.6],[950,.1]],2)];
 const P=[],N=[],Q=[];for(const m of L){for(const v of m.p)P.push(v);for(const v of m.N)N.push(v);for(let i=0;i<m.p.length/3;i++)Q.push(m.k)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('aK',new T.Float32BufferAttribute(Q,1));return g}
const mat=(t,size,glow)=>patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'odSpear',{uniforms:{uH:{value:t},uHc:glow},vd:'attribute float aK;varying vec3 vHp,vHn;flat varying float vHk;',vc:'vHp=position;vHn=normal;vHk=aK;',fd:'uniform sampler2D uH;uniform float uHc;varying vec3 vHp,vHn;flat varying float vHk;',
 fc:`int k=int(vHk+.5);const vec2 Z=vec2(${size[0].toFixed(1)},${size[1].toFixed(1)});vec2 p=vec2(vHp.x/${S},${GRIP.toFixed(1)}-vHp.y/${S});vec3 V=normalize(cameraPosition-vWP),N=normalize(vWN);if(dot(N,V)<0.)N=-N;vec3 c;float l;
 if(k==2){float a=atan(vHp.x,vHp.z)/6.28318+.5,u=abs(fract(a*2.)*2.-1.),v=mod(p.y-349.,348.);v=v>174.?348.-v:v;c=texture2D(uH,vec2(${(56*K).toFixed(1)}+4.+u*76.,clamp(v*7.,4.,1212.))/Z).rgb;gR=.55;gE+=c*(.16*uMid+.06*uNight);}
 else{c=texture2D(uH,(vec2(28.+(vHp.z<0.?-1.:1.)*clamp(p.x,-26.,26.),clamp(p.y-74.,2.,274.))*7.)/Z).rgb;
  if(k==1&&p.y>274.){float a=abs(sin(atan(vHp.x,vHp.z)));c=texture2D(uH,(vec2(28.+a*5.2*sign(vHp.x)*(vHp.z<0.?-1.:1.),p.y-74.)*7.)/Z).rgb;}
  if(k==1){c=min(c*1.25,vec3(.70,.47,.15));gR=.36;gM=.62;gE+=min(envCol(reflect(-V,N),.32),vec3(.8))*(c*1.1+vec3(.02,.013,.003))+c*(.2*uMid+.08*uNight);}
  else{l=max(c.g,c.b);c=mix(c,vec3(.45,.75,.95)*l,.35);gR=.16;gM=.35;float e=pow(clamp(1.-abs(dot(N,V)),0.,1.),2.);gE+=envCol(reflect(-V,N),.2)*.35+(c*vec3(.35,.85,1.25)+vec3(.02,.12,.24))*(.35+.55*uMid+.9*uNight+2.4*uHc)+vec3(.15,.6,1.2)*e*(.25+.8*uHc);}}
 float rim=pow(clamp(1.-abs(dot(N,V)),0.,1.),3.);gE+=vec3(.10,.42,.95)*rim*uHc*.5;diffuseColor.rgb=c;`});
/** the spear and copies of it: g the one he holds, glow how much light is in it, ghosts (an instanced mesh) for the ones made of light */
export async function build(){const D=await import('./spear-data.js'),glow={value:0},geo=whole(),m=new T.Mesh(geo,mat(await pic(D.pic),D.size,glow)),g=new T.Group();m.castShadow=m.receiveShadow=true;m.frustumCulled=false;g.add(m);return{g,mesh:m,glow}}
