import * as Sfx from './sound.js';
// Short-lived effects: dust, sparks, smoke, spray, tracers, beams and shock rings. All drawn from two instanced pools.
import * as T from 'three';
import {clamp} from './util.js';
/** how bright the day is, so dust and smoke do not glow at night */
export const light={v:1};
export const group=new T.Group();
const blend={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
const TAIL=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;
// ---- particles ----
const N=2400,P=[];let head=0;for(let i=0;i<N;i++)P.push({life:0});
const quad=new T.PlaneGeometry(1,1),pg=new T.InstancedBufferGeometry();pg.index=quad.index;pg.setAttribute('position',quad.attributes.position);
const dyn=(g,n,k,c)=>{const a=new T.InstancedBufferAttribute(new Float32Array(c*k),k);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);return a};
const aP=dyn(pg,'iP',4,N),aC=dyn(pg,'iC',4,N),aK=dyn(pg,'iK',3,N);
// iK: additive amount, shape (0 soft, 1 hard chip, 2 droplet), spin
const pm=new T.ShaderMaterial({...blend,vertexShader:`attribute vec4 iP,iC;attribute vec3 iK;varying vec2 vQ;varying vec4 vC;varying vec3 vK;void main(){vQ=position.xy*2.;vC=iC;vK=iK;float c=cos(iK.z),s=sin(iK.z);vec4 e=viewMatrix*vec4(iP.xyz,1.);e.xy+=mat2(c,s,-s,c)*position.xy*iP.w;gl_Position=projectionMatrix*e;}`,
 fragmentShader:`varying vec2 vQ;varying vec4 vC;varying vec3 vK;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float r=length(vQ),a=1.;if(vK.y<.5)a=smoothstep(1.,.05,r)*(.45+.75*n(vQ*2.3+vK.z*7.));else if(vK.y<1.5)a=step(abs(vQ.x)+abs(vQ.y)*.7,.8);else a=smoothstep(1.,.55,r);a*=vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb,1.);${TAIL}
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-vK.x));}`});
const pmesh=new T.Mesh(pg,pm);pmesh.frustumCulled=false;pmesh.renderOrder=8;group.add(pmesh);
const rn=(a,b)=>a+(b-a)*Math.random();
/** throw n particles. o: v speed, dir [x,y,z] bias, spread, life, size, grow, c colour, a opacity, add glow 0..1, g gravity, drag, shape, floor y where they stop */
export function puff(x,y,z,o={}){const n=o.n??8;for(let i=0;i<n;i++){const p=P[head];head=(head+1)%N;const u=rn(-1,1),t=rn(0,6.283),s=Math.sqrt(1-u*u),v=(o.v??2)*rn(.35,1),r=o.r??.1,d=o.dir||[0,0,0];
  p.x=x+rn(-r,r);p.y=y+rn(-r,r)*(o.flat?0:1);p.z=z+rn(-r,r);p.vx=s*Math.cos(t)*v+d[0]*rn(.6,1.2);p.vy=(o.flat?.15:1)*u*v+d[1]*rn(.6,1.2);p.vz=s*Math.sin(t)*v+d[2]*rn(.6,1.2);p.once=!!o.once;p.life=p.max=o.once?1:(o.life??.8)*rn(.6,1.2);p.size=(o.size??.4)*(o.once?1:rn(.6,1.35));p.grow=o.grow??0;p.c=o.c||[1,1,1];p.b=rn(.8,1.15);p.a=o.a??.6;p.add=o.add??0;p.g=o.g??0;p.drag=o.drag??1;p.sh=o.shape??0;p.q=rn(0,6.3);p.w=rn(-3,3)*(p.sh===1?3:.25);p.fl=o.floor??-1e9}}
// ---- streaks ----
const M=420,S=[];let sh=0;for(let i=0;i<M;i++)S.push({life:0});
const sg=new T.InstancedBufferGeometry();sg.index=quad.index;sg.setAttribute('position',quad.attributes.position);const aA=dyn(sg,'iA',4,M),aB=dyn(sg,'iB',4,M),aD=dyn(sg,'iD',4,M),aE=dyn(sg,'iE',1,M);
const sm=new T.ShaderMaterial({...blend,side:T.DoubleSide,vertexShader:`attribute vec4 iA,iB,iD;attribute float iE;varying vec2 vQ;varying vec4 vC;varying float vG;void main(){vQ=position.xy*2.;vC=vec4(iD.rgb,iB.w);vG=iD.a;vec3 a=(viewMatrix*vec4(iA.xyz,1.)).xyz,b=(viewMatrix*vec4(iB.xyz,1.)).xyz;vec3 p=mix(a,b,position.y+.5);vec3 d=b-a;vec3 s=cross(length(d)>1e-4?normalize(d):vec3(0.,1.,0.),normalize(p));float l=length(s);s=l>1e-3?s/l:vec3(1.,0.,0.);p+=s*position.x*iA.w*mix(iE,1.,clamp((position.y+.5)*max(1.,length(d)/2.5),0.,1.));gl_Position=projectionMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec2 vQ;varying vec4 vC;varying float vG;void main(){float a=smoothstep(1.,.0,abs(vQ.x));a*=vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb,1.);${TAIL}
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-vG));}`});
const smesh=new T.Mesh(sg,sm);smesh.frustumCulled=false;smesh.renderOrder=9;group.add(smesh);
/** a glowing line from a to b that fades out */
export function streak(a,b,o={}){const s=S[sh];sh=(sh+1)%M;s.a=a.slice?a.slice():a;s.b=b.slice?b.slice():b;s.w=o.w??.06;s.c=o.c||[1,1,1];s.al=o.a??1;s.add=o.add??1;s.life=s.max=o.once?1e-6:o.life??.12;s.th=o.th??1;return s}
/** jagged energy between two points */
export function arc(a,b,o={}){let p=a;const n=o.n??6,j=o.j??.35;for(let i=1;i<=n;i++){const t=i/n,e=i===n?0:1,q=[0,1,2].map(k=>a[k]+(b[k]-a[k])*t+rn(-j,j)*e);streak(p,q,o);p=q}}
// ---- rings ----
const rg=new T.RingGeometry(.86,1,72,2);rg.rotateX(-Math.PI/2);{const p=rg.attributes.position,c=[];for(let i=0;i<p.count;i++){const v=Math.abs(Math.hypot(p.getX(i),p.getZ(i))-.93)<.03?1:0;c.push(v,v,v)}rg.setAttribute('color',new T.Float32BufferAttribute(c,3))}const rings=[];for(let i=0;i<20;i++){const m=new T.Mesh(rg,new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,side:T.DoubleSide,vertexColors:true,color:'#fff'}));m.visible=false;m.renderOrder=7;group.add(m);rings.push({m,t:0,T:1,R:1,a:1})}let rh=0;
export function ring(x,y,z,R=6,o={}){const r=rings[rh];rh=(rh+1)%20;r.m.position.set(x,y,z);r.R=R;r.t=0;r.T=o.life??.5;r.a=o.a??.6;r.m.material.color.setRGB(...(o.c||[1,.9,.75]));r.m.rotation.set(o.rx||0,o.ry||0,0,'YXZ');r.m.visible=true}
export function stepFx(dt){let n=0;for(const p of P){if(p.life<=0)continue;if(p.once)p.life=1e-9;else p.life-=dt;if(p.life<=0)continue;const k=Math.exp(-p.drag*dt);p.vx*=k;p.vy=p.vy*k-p.g*dt;p.vz*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<p.fl){p.y=p.fl;p.vy*=-.3;p.vx*=.6;p.vz*=.6;p.w*=.5}p.size+=p.grow*dt;p.q+=p.w*dt;const f=p.life/p.max,a=p.once?p.a:p.a*clamp(f*1.6,0,1)*clamp((1-f)*9+.25,0,1);if(p.once)p.life=0;
   aP.setXYZW(n,p.x,p.y,p.z,p.size);const L=p.b*(p.add<.3?light.v:1);aC.setXYZW(n,p.c[0]*L,p.c[1]*L,p.c[2]*L,a);aK.setXYZ(n,p.add,p.sh,p.q);n++}
  pg.instanceCount=n;pmesh.visible=n>0;if(n)for(const a of[aP,aC,aK]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
  n=0;for(const s of S){if(s.life<=0)continue;const f=s.life/s.max;s.life-=dt;aA.setXYZW(n,s.a[0],s.a[1],s.a[2],s.w);aB.setXYZW(n,s.b[0],s.b[1],s.b[2],s.al*f);aD.setXYZW(n,...s.c,s.add);aE.setX(n,s.th);n++}
  sg.instanceCount=n;smesh.visible=n>0;if(n)for(const a of[aA,aB,aD,aE]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
  for(const r of rings)if(r.m.visible){r.t+=dt;const k=r.t/r.T;if(k>=1){r.m.visible=false;continue}const e=1-(1-k)*(1-k);r.m.scale.setScalar(Math.max(.01,r.R*e));r.m.material.opacity=r.a*(1-k)}}
// ---- ready-made mixes ----
const DUST=[.27,.25,.22],SMOKE=[.06,.06,.065];
export function dust(x,y,z,k=1){puff(x,y+.5*k,z,{n:Math.ceil(11*k),v:3.2*k,flat:1,dir:[0,.95,0],r:.6*k,life:1.3,size:.8*k,grow:1.5,c:DUST,a:.2,drag:1.6})}
export function sparks(x,y,z,k=1,d){puff(x,y,z,{n:Math.ceil(14*k),v:9,dir:d,life:.55,size:.07,c:[5,2.6,.9],a:1,add:1,g:14,drag:.6,shape:2,floor:y-6})}
export function chips(x,y,z,k=1,c=[.25,.3,.34],fl){puff(x,y,z,{n:Math.ceil(12*k),v:7,life:1.6,size:.12,c,a:1,g:16,drag:.3,shape:1,floor:fl})}
export function boom(x,y,z,k=1){Sfx.at('boom',x,y,z,.55,160,1,.19);puff(x,y,z,{n:26*k,v:9*k,r:.5,life:.55,size:1.9*k,grow:3,c:[6,2.4,.6],a:.9,add:.85,drag:3.5});puff(x,y+.5,z,{n:22*k,v:5*k,dir:[0,3,0],r:1,life:2.6,size:2.2*k,grow:2.2,c:SMOKE,a:.55,drag:1.6});sparks(x,y,z,2*k);ring(x,y+.1,z,9*k,{c:[2.4,1.4,.7]})}
export function spray(x,y,z,k=1,d){puff(x,y,z,{n:Math.ceil(16*k),v:3.4+2.2*k,dir:d||[0,4+2.2*k,0],r:.35*k,life:.9+.2*k,size:.075,c:[.75,.85,.9],a:.7,g:13,drag:.35,shape:2});puff(x,y+.2,z,{n:Math.ceil(7*k),v:1.6*k,dir:[0,2.2*k,0],r:.4*k,life:.8,size:.6*k,grow:1.4,c:[.6,.68,.74],a:.16,g:5,drag:1.2})}
/** a fireball tens of metres across that climbs as it burns */
export function inferno(x,y,z,k=1){puff(x,y+3*k,z,{n:70,v:15*k,dir:[0,13*k,0],r:3*k,life:1.9,size:7*k,grow:7*k,c:[5,1.9,.45],a:.75,add:.75,drag:1.9});puff(x,y+2*k,z,{n:26,v:7*k,r:2*k,life:.8,size:9*k,grow:9,c:[8,4.5,1.6],a:.8,add:1,drag:2});puff(x,y+9*k,z,{n:34,v:9*k,dir:[0,12*k,0],r:5*k,life:4.2,size:8*k,grow:4.5*k,c:[.1,.085,.08],a:.32,drag:1.1});puff(x,y+2,z,{n:60,v:34*k,dir:[0,20*k,0],life:1.8,size:.5*k,c:[6,3,1],a:1,add:1,g:16,drag:.5,shape:2})}
