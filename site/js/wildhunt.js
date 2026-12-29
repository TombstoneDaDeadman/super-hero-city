import * as Sfx from './sound.js';
// The Wild Hunt: the sky goes dark and Odin's dead riders sweep down the street he looks along, through everything in their way.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as We from './weather.js';
import {scare} from './people.js';
import {foes,st,blast} from './heroes.js';
const {pl}=K,N=11,COLD=[.7,2.4,4.6],DIM=[.14,.6,1.5],rn=(a,b)=>a+Math.random()*(b-a),uT={value:0};
let mesh=null,geo=null,aP,aR,sky=false,loading=null;export const group=new T.Group();
export const hunt={on:false,t:0};
const vs=`attribute vec2 aL;attribute vec4 aP,aR;varying vec3 vN,vP,vO;varying float vA,vW;uniform float uT;
vec2 turn(vec2 p,vec2 o,float a){float c=cos(a),s=sin(a);p-=o;return vec2(p.x*c+p.y*s,p.y*c-p.x*s)+o;}
void main(){vec3 p=position,n=normal;vO=p;float w=aL.y,sd=p.x<0.?0.:1.,ph=aR.z;int k=int(aL.x+.5);vW=k==3||k==5?w:0.;
 if(k==1||k==2){float q=ph+(k==1?0.:2.5)+sd*.6,a=sin(q)*.85,b=max(0.,cos(q))*1.25;if(k==1){p.yz=turn(p.yz,vec2(.66,-.50),b*smoothstep(.72,.60,p.y));p.yz=turn(p.yz,vec2(1.05,-.52),-a*w);}else{p.yz=turn(p.yz,vec2(.70,.70),-b*smoothstep(.76,.64,p.y)*.8);p.yz=turn(p.yz,vec2(1.08,.60),-a*w);}}
 else if(k==3){p.x+=sin(uT*7.+w*3.+aR.x)*.14*w;p.y+=sin(uT*9.+w*4.)*.10*w;}
 else if(k==5){p.y+=sin(uT*11.+p.x*5.+w*4.)*.10*w+w*.12;p.x+=sin(uT*8.+w*5.)*.06*w;}
 p.y+=sin(ph)*p.z*.10+abs(sin(ph*.5+.6))*.14;if(k>=4)p.y+=.05*sin(ph+.5);
 float c=cos(aR.y),s=sin(aR.y);p.yz=vec2(p.y*c-p.z*s,p.z*c+p.y*s);n.yz=vec2(n.y*c-n.z*s,n.z*c+n.y*s);c=cos(aR.x);s=sin(aR.x);p.xz=vec2(p.x*c-p.z*s,p.z*c+p.x*s);n.xz=vec2(n.x*c-n.z*s,n.z*c+n.x*s);vA=aR.w;vec4 v=modelViewMatrix*vec4(p*aP.w+aP.xyz,1.);vP=v.xyz;vN=normalMatrix*n;gl_Position=projectionMatrix*v;}`;
const fs=`varying vec3 vN,vP,vO;varying float vA,vW;uniform float uT;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec3 N=normalize(vN),V=normalize(-vP);float f=1.-clamp(dot(N,V),0.,1.),rim=f*f;float m=ns(vec2(vO.z*3.2-uT*5.,vO.y*3.+vO.x*2.)),q=ns(vec2(vO.z*9.-uT*8.,vO.y*8.));vec3 c=vec3(.015,.05,.11)*(.6+.8*m)+vec3(.10,.42,.95)*rim*(.7+.6*q)+vec3(.45,1.3,2.4)*rim*rim+vec3(.03,.10,.2)*clamp(N.y,0.,1.);
 vec2 e=vec2(abs(vO.x)-.045,vO.y-2.43),g=vec2(abs(vO.x)-.085,vO.y-1.89);if(vO.z<-.30&&vO.z>-.55&&length(e)<.09)c=mix(vec3(0.),vec3(1.5,4.5,7.),smoothstep(.034,.012,length(e)));if(vO.z<-1.08&&vO.z>-1.2)c+=vec3(1.5,4.5,7.)*smoothstep(.04,.015,abs(g.y))*step(.05,abs(vO.x));
 float lance=step(abs(vO.x-.367),.06)*step(vO.z,-1.7);c+=vec3(.6,1.8,3.)*lance;/* the riders fray out into mist behind and below */float a=vA*mix(.72,1.,rim)*(1.-.75*vW*(.5+q*.6))*mix(smoothstep(.0,.75,vO.y+.5*q),1.,.45);gl_FragColor=vec4(c*vA*(1.-.6*vW),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function load(){return loading||=import('./hunt-data.js').then(({default:D})=>{const un=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Int16Array(u.buffer)};geo=new T.InstancedBufferGeometry();geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(un(D.p),v=>v/12000),3));geo.setAttribute('normal',new T.BufferAttribute(Float32Array.from(un(D.n),v=>v/32000),3));geo.setAttribute('aL',new T.BufferAttribute(Float32Array.from(un(D.k),(v,i)=>i%2?v/1000:v),2));geo.setIndex(new T.BufferAttribute(new Uint16Array(un(D.i).buffer),1));aP=new T.InstancedBufferAttribute(new Float32Array(N*4),4);aR=new T.InstancedBufferAttribute(new Float32Array(N*4),4);geo.setAttribute('aP',aP);geo.setAttribute('aR',aR);geo.instanceCount=0;
 mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{uT},vertexShader:vs,fragmentShader:fs,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}));mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=8;group.add(mesh);return mesh}).catch(e=>console.warn('hunt',e.message))}
const LAST=6.4,SPEED=27;let riders=[],o=null,thump=0;
/** let them ride. False when they cannot */
export function call(){if(!mesh||hunt.on)return false;hunt.on=true;hunt.t=0;const s=Math.sin(pl.yaw),c=-Math.cos(pl.yaw);o={x:pl.x,y:pl.y,z:pl.z,s,c};riders=Array.from({length:N},(_,i)=>{const w=i-(N-1)/2;return{w:w*2.15+rn(-.5,.5),b:-26-Math.abs(w)*2.6-rn(0,3),h:rn(9,17),p:rn(0,6),k:rn(1.12,1.32),v:rn(.96,1.05),n:0,x:pl.x,y:pl.y,z:pl.z}});
 const i=We.MODES.findIndex(m=>m.id==='storm');if(i>0&&!We.now.mode){sky=true;We.set(i)}We.now.fla=Math.max(We.now.fla,1);Sfx.cue('storm',.6,.6);Sfx.cue('boom',.4,.6);return true}
export function reset(){if(hunt.on||sky){hunt.on=false;if(sky&&We.now.mode)We.set(0);sky=false}if(mesh){geo.instanceCount=0;mesh.visible=false}}
const heat=new Map();
/** might(f): how hard they hit this one */
export function step(dt,might,rumble){if(!hunt.on)return;hunt.t+=dt;uT.value+=dt;const t=hunt.t,a=clamp(t*2.2,0,1)*clamp((LAST-t)*1.4,0,1);
 for(const [i,r]of riders.entries()){const q=r.b+SPEED*r.v*t,x=o.x+o.s*q-o.c*r.w,z=o.z+o.c*q+o.s*r.w,out=clamp((q+4)/-24,0,1),up=clamp((t-LAST+1.5)/1.5,0,1);/* down out of the sky, along the street, and up again */let g=K.groundAt(o.x+o.s*q,o.z+o.c*q,(r.g??o.y)+2.5,K.solidsAt(o.x+o.s*q,o.z+o.c*q));if(!isFinite(g)||g<-50)g=r.g??o.y;if(K.wet(x,z))g=Math.max(g,0);r.g=lerp(r.g??g,g,1-Math.exp(-dt*6));const y=r.g+.05+r.h*out*out+up*up*13,X=r.x,Y=r.y,Z=r.z;r.x=x;r.y=y;r.z=z;r.p+=dt*13.5*r.v;
  const pitch=t>dt*2?Math.atan2(y-Y,Math.hypot(x-X,z-Z)||1):0;r.q=lerp(r.q||0,clamp(pitch,-.7,.7),1-Math.exp(-dt*9));aP.setXYZW(i,x,y,z,r.k);aR.setXYZW(i,pl_yaw(),r.q,r.p,a);
  if(Math.random()<dt*22)F.puff(x-o.s*1.6+rn(-.5,.5),y+rn(.3,2),z-o.c*1.6+rn(-.5,.5),{n:1,v:.8,life:.9,size:.85,grow:1.2,c:DIM,a:.30,add:.85});if(y-r.g<1.5&&Math.random()<dt*12)F.puff(x,y+.1,z,{n:2,v:2.4,life:.4,size:.09,c:COLD,a:1,add:1,g:6,shape:2});
  if(q>-3)for(const f of[...foes]){if(f.dead||f.kind==='bomb'||f.quiet)continue;if(f.dist(x,y+1.4,z)>2.6&&f.dist(x-o.s*1.8,y+2,z-o.c*1.8)>2.4)continue;if(t-(heat.get(f)??-9)<.22)continue;heat.set(f,t);r.n++;f.hit(11*might(f),'bolt',{dir:[o.s,0,o.c],f:26,up:1,fin:1});F.puff(f.p.x,f.p.y+1,f.p.z,{n:12,v:8,life:.4,size:.10,c:COLD,a:1,add:1,drag:1,shape:2});st.shake=Math.max(st.shake,.3)}}
 if((thump-=dt)<=0){thump=.13;const r=riders[Math.random()*N|0];if(r.y-r.g<3&&(r.x-o.x)*o.s+(r.z-o.z)*o.c>-3){blast(r.x,r.y+.6,r.z,3.4,11,{dir:[o.s,.2,o.c],up:.7,max:2200,kind:'none'});scare(r.x,r.z,24,6,r.y);if(Math.random()<.4)Sfx.at('step1',r.x,r.y,r.z,.4,140,.5)}st.shake=Math.max(st.shake,.16*a);rumble(.4*a,.25,120)}
 geo.instanceCount=N;mesh.visible=true;aP.needsUpdate=aR.needsUpdate=true;if(t>=LAST){heat.clear();reset()}}
const pl_yaw=()=>Math.atan2(o.s,-o.c);
export const where=()=>riders;
