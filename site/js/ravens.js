// Ravens. Huginn and Muninn, and the flock Odin becomes: one bird, drawn many times; the wings beat in the shader.
import * as T from 'three';
const N=30;
/** one raven, 1 m from wing tip to wing tip, beak towards -z */
function bird(){const p=[],w=[],ix=[];/* w: which wing (-1,1, 0 body), how far out, kind (0 plumage, 1 beak, 2 eye) */
 const ring=(z,rx,ry,y,k)=>{const b=p.length/3;for(let i=0;i<10;i++){const a=i/10*6.28318;p.push(Math.cos(a)*rx,y+Math.sin(a)*ry,z);w.push(0,0,k)}return b},tube=R=>{let a=ring(...R[0]);for(let j=1;j<R.length;j++){const b=ring(...R[j]);for(let i=0;i<10;i++){const q=(i+1)%10;ix.push(a+i,b+q,b+i,a+i,a+q,b+q)}a=b}};
 tube([[.20,.004,.004,.012,0],[.14,.030,.026,.008,0],[.04,.052,.048,0,0],[-.06,.054,.052,.004,0],[-.13,.040,.042,.016,0],[-.165,.036,.038,.026,0],[-.205,.032,.033,.030,0],[-.232,.016,.018,.026,0]]);tube([[-.222,.015,.017,.024,1],[-.262,.009,.012,.018,1],[-.296,.001,.002,.006,1]]);
 for(const s of[1,-1]){const b=p.length/3;for(const [x,y,z]of[[.031,.040,-.206],[.031,.030,-.214],[.031,.040,-.217],[.031,.048,-.212]]){p.push(x*s,y,z);w.push(0,0,2)}ix.push(b,b+1,b+2,b,b+2,b+3)}
 const quad=(P,W)=>{const b=p.length/3;P.forEach((q,i)=>{p.push(...q);w.push(...W[i])});ix.push(b,b+1,b+2,b,b+2,b+3)};
 // the tail is a wedge of five feathers
 for(let i=-2;i<=2;i++){const a=i*.16,l=.17-.018*Math.abs(i),c=Math.cos(a),s=Math.sin(a),h=.017,z0=.155,y=.012-.003*Math.abs(i);quad([[s*.03-h*c*.6,y,z0],[s*.03+h*c*.6,y,z0],[s*l+h*c,y-.01,z0+c*l],[s*l-h*c,y-.01,z0+c*l]],[[0,0,0],[0,0,0],[0,0,.4],[0,0,.4]])}
 // the wings: a smooth inner part, then feathers that spread like fingers
 for(const s of[1,-1]){const J=[[.03,-.085,.075],[.12,-.125,.10],[.22,-.125,.115],[.31,-.085,.115]];for(let i=0;i<3;i++){const [a,l0,t0]=J[i],[b,l1,t1]=J[i+1];quad([[s*a,.02,l0],[s*b,.02,l1],[s*b,.012,t1],[s*a,.012,t0]],[[s,a*2,0],[s,b*2,0],[s,b*2,.35],[s,a*2,.35]])}
  for(let i=0;i<6;i++){const t=i/5,a=1.35-t*1.45,x=.29-.012*i,z=.03-.095*(t),l=.13+.09*Math.sin(t*2.2+.3),c=Math.cos(a),n=Math.sin(a),h=.013;/* direction outwards c, backwards n */quad([[s*(x+n*h),.018-.001*i,z-c*h],[s*(x-n*h),.018-.001*i,z+c*h],[s*(x+c*l-n*h*.5),.016,z+n*l+c*h*.5],[s*(x+c*l+n*h*.5),.016,z+n*l-c*h*.5]],[[s,.62,.1],[s,.62,.1],[s,.62+c*l*2,.6],[s,.62+c*l*2,.6]])}}
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('aW',new T.Float32BufferAttribute(w,3));g.setIndex(ix);return g}
const vs=`attribute vec3 aW;attribute vec4 aP,aR;/* place and size; heading, climb, beat, how much of it is there */varying vec3 vN,vP;varying float vA,vD;flat varying float vK;varying vec3 vO;
void main(){vec3 p=position;vO=p;float x=abs(aW.y),s=aW.x;if(s!=0.){float f=sin(aR.z)*.75+.12,g=f+cos(aR.z)*.55*step(.5,x);float r=abs(p.x),i=min(r,.27),o=r-i;p.x=s*(cos(f)*i+cos(g)*o);p.y+=sin(f)*i+sin(g)*o;}
 vK=floor(aW.z+.001);vD=fract(aW.z+.001);vA=aR.w;float c=cos(aR.y),q=sin(aR.y);p.yz=vec2(p.y*c-p.z*q,p.z*c+p.y*q);c=cos(aR.x);q=sin(aR.x);p.xz=vec2(p.x*c-p.z*q,p.z*c+p.x*q);vec4 v=modelViewMatrix*vec4(p*aP.w+aP.xyz,1.);vP=v.xyz;gl_Position=projectionMatrix*v;}`;
const fs=`varying vec3 vP,vO;varying float vA,vD;flat varying float vK;uniform float uL;void main(){vec3 N=normalize(cross(dFdx(vP),dFdy(vP))),V=normalize(-vP);float f=1.-abs(dot(N,V)),rim=f*f;float ba=.7+.3*sin((vO.z*2.+abs(vO.x))*170.);vec3 c=vec3(.012,.014,.022)*ba*(1.+uL*2.);c+=vec3(.05,.10,.22)*rim*(.6+uL)+vec3(.02,.05,.12)*pow(max(N.y,0.),3.)*ba;
 if(vK>1.5)c=vec3(.7,3.6,7.);else if(vK>.5)c=vec3(.03,.028,.03)+vec3(.2)*rim;float a=vA;c=mix(vec3(.25,1.3,3.),c,smoothstep(.1,.9,a));gl_FragColor=vec4(c*a,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export const light={value:.5};
const g=bird(),aP=new T.InstancedBufferAttribute(new Float32Array(N*4),4),aR=new T.InstancedBufferAttribute(new Float32Array(N*4),4);aP.setUsage(T.DynamicDrawUsage);aR.setUsage(T.DynamicDrawUsage);g.setAttribute('aP',aP);g.setAttribute('aR',aR);g.instanceCount=0;
export const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:{uL:light},vertexShader:vs,fragmentShader:fs,side:T.DoubleSide,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}));mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6;
let n=0;/** begin a frame, put birds, end it. yaw as in the game (0 looks to -z), climb up in radians, beat: phase of the wings, a: how much of it is there */
export function begin(){n=0}
export function put(x,y,z,size,yaw,climb,beat,a=1){if(n>=N||a<=.01)return;aP.setXYZW(n,x,y,z,size);aR.setXYZW(n,yaw,climb,beat,a);n++}
export function end(){g.instanceCount=n;mesh.visible=n>0;if(n){aP.needsUpdate=true;aR.needsUpdate=true}}
