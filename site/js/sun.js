// The Sun as a place: a boiling ground of light, dark spots, a red rim, the corona above it and arches of fire you can fly through.
import * as T from 'three';
import {RNG} from './util.js';
import {U as MU} from './shaders.js';
export const R=66000; // metres. A little larger than the Earth of this game
/** the look of the Sun from any distance. n: point on the ball as a unit vector, h: height in km, px: size of a pixel on the ground in km */
export const SURF=/*glsl*/`float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
 float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
 /* bright cells with dark seams; they boil because the sample slowly rises through the noise */
 float boil(vec3 n,float s,float sp){vec3 p=n*(${(R/1000).toFixed(1)}/s+uTime*sp);vec3 w=vec3(v3(p*.7+3.),v3(p*.7+17.),v3(p*.7+31.))-.5;p+=w*1.3;float a=abs(v3(p)-.5)*2.,b=abs(v3(p*2.07+9.)-.5)*2.;return clamp(a*.7+b*.42,0.,1.);}
 vec3 sunFace(vec3 n,float mu,float px){
  float big=v3(n*5.+uTime*.004)*.6+v3(n*13.+4.)*.4;float k,nr=1.-smoothstep(.0004,.05,px),wide=1.-.72*nr;float heat=.40+.05*nr+.34*(big-.5)*wide;
  k=1.-smoothstep(.8,3.,px);if(k>0.)heat+=(boil(n,3.4,.05)-.42)*.42*k*wide;
  k=1.-smoothstep(.09,.34,px);if(k>0.)heat+=(boil(n,.42,.10)-.42)*.44*k*wide;
  k=1.-smoothstep(.011,.042,px);if(k>0.)heat+=(boil(n,.052,.16)-.42)*.46*k*(1.-.3*nr);
  k=1.-smoothstep(.0014,.0052,px);if(k>0.)heat+=(boil(n,.0065,.22)-.42)*.44*k;
  k=1.-smoothstep(.0002,.0008,px);if(k>0.)heat+=(boil(n,.0011,.3)-.42)*.52*k;
  /* spots: a dark heart with a combed rim, in two belts */
  float belt=smoothstep(.5,.3,abs(abs(n.y)-.34));float q=v3(n*7.3+51.)*.72+v3(n*19.+8.)*.28+(v3(n*62.)-.5)*.07+(v3(n*170.)-.5)*.035;float um=smoothstep(.735,.775,q)*belt,pe=smoothstep(.685,.735,q)*belt;
  heat=mix(heat,heat*.62+.02,pe);heat=mix(heat,heat*.30,um);heat+=.10*smoothstep(.60,.69,q)*(1.-pe)*belt;
  heat*=.62+.38*pow(clamp(mu,0.,1.),.55);heat=clamp(heat,0.,1.1);
  vec3 c=mix(vec3(.05,.002,.0),vec3(.62,.045,.0),smoothstep(.06,.30,heat));c=mix(c,vec3(1.9,.36,.008),smoothstep(.26,.50,heat));c=mix(c,vec3(3.4,1.25,.08),smoothstep(.46,.68,heat));return mix(c,vec3(6.,3.6,1.),smoothstep(.66,1.02,heat));}
 /* what glows above the edge: a thin red skin, then the corona in long rays. ma: how high the line of sight passes, km */
 vec3 corona(vec3 d,vec3 cd,float ma,float h){vec3 u=normalize(abs(cd.y)<.9?cross(cd,vec3(0.,1.,0.)):cross(cd,vec3(1.,0.,0.))),w=cross(u,cd);vec2 g=vec2(dot(d,u),dot(d,w));float l=max(length(g),1e-6);g/=l;float r=v3(vec3(g*3.1,uTime*.02))*.6+v3(vec3(g*9.,uTime*.03+5.))*.4;
  float lick=v3(vec3(g*90.,uTime*.35))*.7+v3(vec3(g*260.,uTime*.7))*.5;
  float up=smoothstep(0.,70.,h);/* standing low and looking up: brightest along the ground, deep red overhead, in curtains */float el=max(-dot(d,cd),0.),low=(.25+1.1*r*r+.5*lick*(1.-up))/(1.+el*mix(9.,1.5,up));return mix(1.,low,1.-up)*(vec3(2.6,.26,.01)*exp(-ma/(.5+1.5*lick*lick))*mix(.45,1.,up)+vec3(1.3,.26,.02)*exp(-ma/7.)*mix(.16,.75,up)+vec3(1.,.40,.10)*exp(-ma/(22.+80.*r*r))*(.12+.95*r*r)*mix(.10,.85,up));}`;
// ---- arches of fire ----
export const arches=(()=>{const r=RNG(77),pos=[],nor=[],aU=[],ix=[],SG=40,RD=7;const n=new T.Vector3(),e1=new T.Vector3(),e2=new T.Vector3(),p=new T.Vector3(),t=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),o=new T.Vector3(),q=new T.Vector3();
 for(let k=0;k<46;k++){const y=1-2*(k+.5)/46,s=Math.sqrt(1-y*y),f=k*2.39996;n.set(Math.cos(f)*s,y,Math.sin(f)*s);e1.set(0,1,0).cross(n);if(e1.lengthSq()<.01)e1.set(1,0,0).cross(n);e1.normalize();e2.crossVectors(n,e1);const tw=r()*6.3;t.copy(e1).multiplyScalar(Math.cos(tw)).addScaledVector(e2,Math.sin(tw));e2.crossVectors(n,t);e1.copy(t);
  const big=k%4===0?1:.45,W=r.r(4200,8200)*big,H=r.r(5200,12500)*big,N=5+(k%3);
  for(let m=0;m<N;m++){const w=W*r.r(.72,1.12),h=H*r.r(.62,1.08),lean=r.r(-.35,.35)*h,th=r.r(110,330)*(big>.9?1.25:.75),ph=r()*50,j=r.r(-.12,.12)*W;const at=(v,u)=>{const A=(u-.08)/.84*Math.PI,x=-Math.cos(A)*w,z=Math.sin(A)*h,wob=Math.sin(u*9+ph)*th*1.3;return v.copy(n).multiplyScalar(R+z-150).addScaledVector(e1,x+j).addScaledVector(e2,Math.max(0,z/h)*lean+wob)};
   const base=pos.length/3;for(let i=0;i<=SG;i++){const u=i/SG;at(p,u);at(q,Math.min(1,u+.01));at(o,Math.max(0,u-.01));t.subVectors(q,o).normalize();a.crossVectors(t,e2).normalize();b.crossVectors(t,a);const R0=th*(.55+.6*Math.sin(u*Math.PI));for(let v=0;v<RD;v++){const g=v/RD*6.28319,c=Math.cos(g),d=Math.sin(g),X=a.x*c+b.x*d,Yy=a.y*c+b.y*d,Z=a.z*c+b.z*d;pos.push(p.x+X*R0,p.y+Yy*R0,p.z+Z*R0);nor.push(X,Yy,Z);aU.push(u,ph,v/RD)}}
   for(let i=0;i<SG;i++)for(let v=0;v<RD;v++){const A=base+i*RD+v,B=base+i*RD+(v+1)%RD;ix.push(A,B,A+RD,B,B+RD,A+RD)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(nor),3));g.setAttribute('aU',new T.BufferAttribute(new Float32Array(aU),3));g.setIndex(ix);
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{uTime:MU.uTime,uC:{value:new T.Vector3()},uK:{value:1}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:'attribute vec3 aU;varying vec3 vU,vN,vV;void main(){vU=aU;vec4 p=modelViewMatrix*vec4(position,1.);vV=p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
  fragmentShader:`uniform float uTime,uK;uniform vec3 uC;varying vec3 vU,vN,vV;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){/* hidden behind the ball? uC is its middle, seen from the eye */float L=length(vV);vec3 d=vV/max(L,1.);float b=dot(d,uC),q=dot(uC,uC)-b*b,rr=${R.toFixed(1)};if(b>0.&&q<rr*rr&&b-sqrt(rr*rr-q)<L-40.)discard;
   float f=abs(dot(normalize(vN),d));float u=vU.x,s=sin(clamp(u,0.,1.)*3.1416);float w=n2(vec2(u*16.-uTime*.22+vU.y,vU.z*4.+vU.y))*.6+n2(vec2(u*47.-uTime*.5,vU.z*9.+vU.y))*.45;float a=f*f*smoothstep(.22,.85,w)*(.35+.65*smoothstep(0.,.25,s));
   a*=smoothstep(30.,700.,L);vec3 c=mix(vec3(2.2,.14,.0),vec3(3.6,1.05,.08),smoothstep(.55,.95,w));gl_FragColor=vec4(c*a*uK*.85,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));m.frustumCulled=false;m.renderOrder=6;m.visible=false;m.matrixAutoUpdate=false;return m})();
