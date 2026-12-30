import {lodK} from './lod.js';
import * as Sfx from './sound.js';
// The weather Thor commands, in two climbs from mild to fierce: rain, thunderstorm, hurricane, then snow, hail, blizzard. Rain, snow and hail fall around the camera, drawn and moved
// by the graphics card. One height picture of the city from above tells every surface and every drop what has open sky over it.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import {U,patch,TOP,pool,paneMat} from './shaders.js';
import {world} from './build.js';
import * as F from './fx.js';
import * as Li from './lightning.js';
import * as B from './bodies.js';
import {pl,ray,terrain,wet as onWater} from './player.js';
import {scare} from './people.js';
import * as W from './water.js';
// gloom, rain, snow, hail, wind, bolts, fog, how much snow lies, how much the storm feeds the lightning
export const MODES=[
 {id:'clear',name:'Clear sky',g:0,r:0,s:0,h:0,w:0,b:0,f:1,c:0,q:0},
 {id:'rain',name:'Rain',g:.62,r:.55,s:0,h:0,w:.18,b:0,f:2.1,c:0,q:.25},
 {id:'storm',name:'Thunderstorm',g:.92,r:1,s:0,h:0,w:.42,b:1,f:2.4,c:0,q:1},
 {id:'hurricane',name:'Hurricane',g:1,r:1,s:0,h:0,w:1,b:.8,f:3.1,c:0,q:1},
 {id:'snow',name:'Snow',g:.45,r:0,s:.6,h:0,w:.14,b:0,f:2.6,c:.85,q:0},
 {id:'hail',name:'Hailstorm',g:.86,r:0,s:.12,h:1,w:.46,b:.35,f:6,c:.9,q:.45},
 {id:'blizzard',name:'Blizzard',g:.9,r:0,s:1,h:0,w:.95,b:0,f:32,c:1.25,q:.3}];
/** gale, tor, dark: what wind.js adds, his hands' wind, a tornado's roar and its cloud */
export const now={mode:0,g:0,r:0,s:0,h:0,w:0,f:1,wet:0,lie:0,fla:0,gale:0,tor:0,dark:0};
const COLD=M=>M.s+M.h>.5;
export const is=id=>MODES[now.mode].id===id;
/** 0 to 1: how much a storm feeds the lightning */
export const charge=()=>MODES[now.mode].q;
let hooks={foes:[],blast:()=>0,rumble:()=>{}},rain=null,snow=null,hail=null,drops=null,balls=null,boltT=3,gustT=1,foeT=2,coldT=1,again=0,last=-1,lastF=-1;
export const DIR=[.86,.5];
export const group=new T.Group();
export function init(h){Object.assign(hooks,h)}
export function set(i){now.mode=((i%MODES.length)+MODES.length)%MODES.length;boltT=1.2;gustT=1.6;return MODES[now.mode].name}
export const next=()=>set(now.mode+1);
// ---- the city from above ----
let rt=null;
export function above(R,hide){if(!rt){rt=new T.WebGLRenderTarget(6144,3072,{depthTexture:new T.DepthTexture(6144,3072,T.UnsignedIntType),minFilter:T.NearestFilter,magFilter:T.NearestFilter})}
 const cam=new T.OrthographicCamera(-TOP.w/2,TOP.w/2,TOP.d/2,-TOP.d/2,1,1+TOP.h);cam.position.set(TOP.x+TOP.w/2,TOP.y+1,TOP.z+TOP.d/2);cam.up.set(0,0,-1);cam.lookAt(cam.position.x,0,cam.position.z);cam.updateMatrixWorld();
 const off=[],key=o=>o.material.customProgramCacheKey?.()||'';world.traverse(o=>{if(o.isPoints&&o.visible){off.push([o,true]);o.visible=false}else if(o.isMesh&&(o.material===pool||o.material===paneMat||o.material.transparent||/^water|^leaf/.test(key(o))||o.userData.dyn||hide.has(o))){off.push([o,o.visible]);o.visible=false}else if(o.isMesh&&!o.visible&&!o.userData.far){off.push([o,false]);o.visible=true}});
 const sc=new T.Scene(),p=world.parent,au=R.shadowMap.enabled;sc.overrideMaterial=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false});sc.add(world);R.shadowMap.enabled=false;U.uTop.value=null;R.setRenderTarget(rt);R.clear();lodK.all=true;R.render(sc,cam);lodK.all=false;R.setRenderTarget(null);R.shadowMap.enabled=au;p.add(world);for(const [o,k] of off)o.visible=k;U.uTop.value=rt.depthTexture;hide_=hide;ready=true}
let ready=false,hide_=null;
/** makes everything that can fall, so that the first change of weather does not stop the picture */
export function prepare(){if(rain)return;rain=falling(0);drops=splashes();snow=falling(1);hail=falling(0,1);balls=splashes(1)}
// ---- falling things ----
const FALL=`uniform vec3 uOff,uVel;uniform float uSn,uHa,uA;attribute vec4 iB;varying vec2 vQ;varying float vA;uniform sampler2D uTop;`+TOP.glsl;
function falling(sn,ha=0){const n=sn?18000:ha?6500:9000,q=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry(),a=new Float32Array(n*4);g.index=q.index;g.setAttribute('position',q.attributes.position);for(let i=0;i<n*4;i++)a[i]=Math.random();g.setAttribute('iB',new T.InstancedBufferAttribute(a,4));
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{uOff:{value:new T.Vector3()},uVel:{value:new T.Vector3(0,-1,0)},uSn:{value:sn?1:0},uHa:{value:ha},uA:{value:0},uTop:U.uTop,uMid:U.uMid,uHor:U.uHor,uDay:U.uDay,uFla:U.uFla,uTime:U.uTime},
  vertexShader:FALL+`uniform float uTime;void main(){vQ=position.xy*2.;float far=step(.45,iB.w),h=fract(iB.w*37.);vec3 S=mix(vec3(17.,14.,17.),vec3(64.,40.,64.),far);vec3 p=cameraPosition+(fract(iB.xyz+(uOff-cameraPosition)/S)-.5)*S;
   if(uSn>.5)p.xz+=vec2(sin(uTime*1.3+h*40.),cos(uTime*1.1+h*57.))*.35;float d=distance(p,cameraPosition);vA=uA*smoothstep(.5,2.,d)*(1.-smoothstep(S.x*.36,S.x*.5,d));
   if(p.y<topY(p.xz)||vA<.004){gl_Position=vec4(9.,9.,9.,1.);return;}
   if(uSn>.5){float s=mix(.03,.065,h)*(1.+far*1.1)*(1.+clamp(length(uVel)*.05-.5,0.,.7));vec4 e=viewMatrix*vec4(p,1.);vec3 v=mat3(viewMatrix)*normalize(uVel);e.xy+=position.xy*s+v.xy*position.y*s*min(length(uVel)*.05+max(0.,length(uVel)-12.)*.12,2.6);gl_Position=projectionMatrix*e;return;}
   if(uHa>.5){float s=mix(.008,.021,h*h)*(1.+far*1.2)*(1.+.02*d);vec4 e=viewMatrix*vec4(p,1.);vec3 v=mat3(viewMatrix)*normalize(uVel);vec2 m=length(v.xy)>.05?normalize(v.xy):vec2(0.,-1.),q=vec2(-m.y,m.x);e.xy+=q*position.x*s*2.+m*position.y*(s*2.+.075*length(v.xy));gl_Position=projectionMatrix*e;return;}
   float L=mix(.45,.95,h)*(1.+far);vec3 a=(viewMatrix*vec4(p,1.)).xyz,b=(viewMatrix*vec4(p+normalize(uVel)*L,1.)).xyz,e=mix(a,b,position.y+.5),s=cross(b-a,e);float l=length(s);s=l>1e-4?s/l:vec3(1.,0.,0.);e+=s*position.x*(.009+.0013*d);gl_Position=projectionMatrix*vec4(e,1.);}`,
  fragmentShader:`uniform vec3 uMid,uHor;uniform float uDay,uFla,uSn,uHa;varying vec2 vQ;varying float vA;void main(){float a=uSn>.5?smoothstep(1.,.25,length(vQ)):uHa>.5?smoothstep(1.,.45,length(vQ))*.85:smoothstep(1.,.1,abs(vQ.x))*smoothstep(1.,.5,abs(vQ.y))*.34;vec3 c=uSn+uHa>.5?mix(uMid,uHor,.5)*.8+vec3(.42,.45,.5)*(.25+uDay*.75):mix(uMid,uHor,.6)*1.1+vec3(.22,.24,.27);c+=uFla*vec3(.7,.85,1.2)*.5;gl_FragColor=vec4(c,a*vA);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));m.frustumCulled=false;m.renderOrder=11;m.visible=false;m.userData.n=n;group.add(m);return m}
/** little crowns where drops land: on the street, on roofs, on cars */
function splashes(ha=0){const n=ha?1500:900,q=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry(),a=new Float32Array(n*4);g.index=q.index;g.setAttribute('position',q.attributes.position);for(let i=0;i<n*4;i++)a[i]=Math.random();g.setAttribute('iB',new T.InstancedBufferAttribute(a,4));
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uA:{value:0},uHa:{value:ha},uTop:U.uTop,uMid:U.uMid,uHor:U.uHor,uFla:U.uFla,uTime:U.uTime},vertexShader:`uniform float uTime,uA,uHa;uniform sampler2D uTop;attribute vec4 iB;varying vec2 vQ;varying float vT,vA;`+TOP.glsl+`void main(){vQ=position.xy*2.;float k=uTime*(uHa>.5?1.9:3.2)+iB.z*9.,i=floor(k);vT=fract(k);vec2 r=fract(iB.xy+i*vec2(.618,.371));vec2 p=cameraPosition.xz+(fract(r-cameraPosition.xz/36.)-.5)*36.;float y=topY(p)+.02,d=distance(vec3(p.x,y,p.y),cameraPosition);vA=uA*(1.-vT)*(1.-smoothstep(9.,18.,d));if(vA<.01){gl_Position=vec4(9.,9.,9.,1.);return;}
  if(uHa>.5){/* a hailstone jumps twice, then lies still */float j=fract(iB.z*17.),b=vT<.55?vT/.55:(vT-.55)/.45,q=(vT<.55?.55:.16)*(.35+j)*4.*b*(1.-b);vA=uA*smoothstep(1.,.85,vT)*(1.-smoothstep(11.,18.,d));vec2 w=(vec2(fract(j*13.),fract(j*29.))-.5)*1.3*vT;vec4 e=viewMatrix*vec4(p.x+w.x,y+q+.01,p.y+w.y,1.);e.xy+=position.xy*mix(.022,.055,j*j);gl_Position=projectionMatrix*e;vQ+=vec2(0.,20.);return;}
  float s=.05+.16*vT;vec4 e;if(iB.w<.5)e=viewMatrix*vec4(p.x+position.x*s,y+.012,p.y+position.y*s,1.);else{e=viewMatrix*vec4(p.x,y+.05+.05*vT,p.y,1.);e.xy+=position.xy*vec2(.05,.10);}gl_Position=projectionMatrix*e;vQ=iB.w<.5?vQ:vQ*vec2(1.,1.)+vec2(0.,8.);}`,
  fragmentShader:`uniform vec3 uMid,uHor;uniform float uFla;varying vec2 vQ;varying float vT,vA;void main(){float a;if(vQ.y>14.){vec2 q=vQ-vec2(0.,20.);a=smoothstep(1.,.7,length(q))*1.6;gl_FragColor=vec4((mix(uMid,uHor,.5)*.75+vec3(.36,.39,.44))*(.75+.3*q.y)+uFla*.4,min(1.,a*vA));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  return;}if(vQ.y>4.){vec2 q=vQ-vec2(0.,8.);a=smoothstep(1.,.2,length(q))*.5;}else{float r=length(vQ);a=smoothstep(.55,.8,r)*smoothstep(1.,.85,r);}gl_FragColor=vec4(mix(uMid,uHor,.6)*1.2+.25+uFla*.5,a*vA*.6);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));m.frustumCulled=false;m.renderOrder=6;m.visible=false;group.add(m);return m}
// ---- lightning ----
const rn=(a,b)=>a+(b-a)*Math.random();
/** a flash that lights streets, walls and water from where it happens */
export function flash(x,y,z,k=1){U.uFlP.value.set(x,y,z);U.uFlC.value.setRGB(Math.min(2.4,.62*k),Math.min(2.2,.8*k),Math.min(3,1.2*k))}
/** lightning between two points or two moving things; see strike() in lightning.js */
export const jag=Li.strike;
/** a bolt from the clouds to a point (or to something that moves) */
export function bolt(x,y,z,o={}){Sfx.at('storm',x,y,z,o.far?.39:.56,640,o.far?.84:1,o.far?1.5:.45,true);const h=o.h??230,k=o.k??1,top=[x+rn(-45,45),y+h,z+rn(-45,45)];Li.strike(top,o.to||[x,y,z],{w:(o.w??.085)*k,br:o.br??11,sky:1,rough:.10,halo:o.far?.8:1});flash(x,y+45,z,1.6*k);now.fla=Math.max(now.fla,(o.fla??.75)*k);again=.13;
 if(!o.far){/* it runs out along the ground */for(let i=0;i<6;i++){const a=i*1.05+rn(-.4,.4),r=rn(1.6,4.6)*k;Li.strike([x,y+.12,z],[x+Math.cos(a)*r,y+rn(.05,.25),z+Math.sin(a)*r],{w:.016,br:2,life:rn(.16,.34),halo:.5})}
  F.puff(x,y+.3,z,{n:2,v:0,life:.13,size:2.6*k,c:[1.8,2.7,5.6],a:.7,add:1});F.puff(x,y+.3,z,{n:30,v:12,life:.55,size:.07,c:[5,6,9],a:1,add:1,g:14,drag:.7,shape:2,floor:y-4});F.ring(x,y+.12,z,8*k,{c:[.8,1.3,2.6],life:.35,a:.35})}}
/** where a line straight down from the sky first lands */
export function under(x,z){const g=onWater(x,z)?W.waterY(x,z):terrain(x,z),r=ray(x,g+300,z,[0,-1,0],300);return Math.max(g,r?r.y:g)}
const near=(a,b,k)=>Math.abs(b-a)<.002?b:a+(b-a)*k;
/** one frame. low: is the hero in or near the city. Returns true when the sky's colours have to be mixed again */
export function step(dt,cam,low,busy){const M=MODES[now.mode],hi=low?1-clamp((cam.y-420)/600,0,1):0,q=1-Math.exp(-dt*.9),slow=k=>1-Math.exp(-dt*k);
 now.g=near(now.g,Math.max(M.g,now.dark)*hi,q);now.h=near(now.h,M.h,q);now.f=near(now.f,lerp(1,M.f,hi),q);now.r=near(now.r,M.r,q);now.s=near(now.s,M.s,q);now.w=near(now.w,M.w,q);now.wet=near(now.wet,Math.min(1,M.r*1.6),slow(M.r?.45:.12));now.lie=near(now.lie,M.c,slow(M.c?.16:.35));
 if(again>0&&(again-=dt)<=0&&Math.random()<.7)now.fla=Math.max(now.fla,.55);now.fla=now.fla<.01?0:now.fla*Math.exp(-dt*8);U.uFla.value=now.fla;
 const gust=Math.max(now.w*(1+.35*Math.sin(U.uTime.value*.9)*Math.sin(U.uTime.value*.37+1)),now.gale*1.15,now.tor*.9);U.uWd.value.set(...DIR);U.uWhi.value=clamp((now.f-7)/22,0,1);U.uWx.value.set(now.wet,now.lie,now.r*hi,gust);U.uGlo.value=now.g;
 if(!ready)return false;if(!rain&&now.mode)prepare();
 for(const [m,a,vy,k] of[[rain,now.r,-24,24],[snow,now.s,-2.1-4*Math.max(0,gust-.4),7+24*clamp(gust*1.6-.6,0,1)],[hail,now.h,-27,13]]){if(!m)continue;m.visible=a>.01&&low&&hi>0;if(!m.visible)continue;const u=m.material.uniforms,v=u.uVel.value.set(DIR[0]*gust*k,vy,DIR[1]*gust*k);u.uOff.value.addScaledVector(v,dt);const o=u.uOff.value;/* start over at a common multiple of both boxes, so nothing jumps */o.x%=1088;o.y%=280;o.z%=1088;u.uA.value=Math.min(1,a*1.3)*hi;m.geometry.instanceCount=Math.round(m.userData.n*clamp(a,.15,1)*(m===snow?clamp(a*1.1-.1,.2,1):.35+.65*a))}
 if(drops){drops.visible=now.r>.03&&low&&hi>.5;drops.material.uniforms.uA.value=now.r}
 if(balls){balls.visible=now.h>.05&&low&&hi>.5;balls.material.uniforms.uA.value=now.h}
 if(low&&hi>.4){
  // the storm throws its own bolts, near and far
  if(M.b&&now.g>.5&&(boltT-=dt)<=0){boltT=rn(2.2,6.5)/M.b;const a=rn(0,6.283),d=rn(90,430),x=cam.x+Math.cos(a)*d,z=cam.z+Math.sin(a)*d;bolt(x,under(x,z),z,{far:1,w:.11+d*.0008,h:rn(230,330),fla:.35+.45*(1-d/430),br:14})}
  // in a thunderstorm the sky picks out enemies by itself
  if(M.id==='storm'&&now.g>.6&&(foeT-=dt)<=0){foeT=rn(2.6,4.2);const L=hooks.foes.filter(f=>!f.dead&&!f.quiet&&f.kind!=='bomb'&&Math.hypot(f.p.x-pl.x,f.p.z-pl.z)<90);if(L.length){const f=L[Math.random()*L.length|0];bolt(f.p.x,f.p.y+(f.eye||0),f.p.z,{k:.8,to:()=>f.gone?null:[f.p.x,f.p.y+(f.eye||0),f.p.z]});f.hit(2,'bolt');scare(f.p.x,f.p.z,22,4,f.p.y)}}
  // hail beats down on whoever has no roof, and the cold of a blizzard bites and makes them slow
  if((now.h>.6||M.id==='blizzard'&&now.s>.8)&&(coldT-=dt)<=0){const h=now.h>.6;coldT=h?.32:.8;const L=hooks.foes.filter(f=>!f.dead&&!f.quiet&&f.kind!=='bomb'&&Math.hypot(f.p.x-pl.x,f.p.z-pl.z)<80);if(L.length){const f=L[Math.random()*L.length|0],y=f.p.y+(f.eye||0);if(under(f.p.x,f.p.z)<y+2.5){f.hit(h?.7:.6,h?'hail':'cold');if(f.rest!=null)f.rest=Math.max(f.rest,h?.5:1.3);F.puff(f.p.x,y+.3,f.p.z,h?{n:7,v:3.4,life:.6,size:.06,c:[.75,.8,.88],a:1,g:12,shape:2,floor:f.p.y}:{n:6,v:1,life:.9,size:.5,grow:.8,c:[.6,.75,.95],a:.4})}}
   if(h)scare(pl.x+rn(-30,30),pl.z+rn(-30,30),16,0,pl.y)}
  // hurricane and blizzard: everything that is loose starts to move
  if(now.w>.55){for(const b of B.bodies)if(!b.held&&!b.gone&&!b.sleep){const a=dt*now.w*9*clamp(500/b.mass,.18,2.2);b.v.x+=DIR[0]*a;b.v.z+=DIR[1]*a;if(b.mass<400&&b.v.y<2)b.v.y+=dt*11*now.w}
   if(!pl.up&&!pl.indoor&&!pl.under&&(gustT-=dt)<=0){gustT=rn(.7,1.5);const a=rn(-1.1,1.1),d=rn(9,34),x=pl.x-Math.sin(pl.yaw+a)*-d,z=pl.z-Math.cos(pl.yaw+a)*d,y=terrain(x,z);if(!onWater(x,z)){if(B.bodies.length<26)hooks.blast(x,y+.6,z,8.5,11,{dir:[DIR[0],0,DIR[1]],up:.75,max:2700,kind:'punch'});scare(x,z,20,8,y);if(COLD(M))F.puff(x,y+.6,z,{n:9,v:2,dir:[DIR[0]*16,1.2,DIR[1]*16],r:3,flat:1,life:1.4,size:2.2,grow:2.5,c:[.62,.66,.72],a:.3,drag:.4});else{F.dust(x,y,z,1.3);F.puff(x,y+1.5,z,{n:14,v:3,dir:[DIR[0]*17,3,DIR[1]*17],r:4,life:1.5,size:.12,c:[.10,.09,.06],a:1,shape:1,g:2,drag:.3})};for(let i=0;i<5;i++){const u=rn(-7,7),v=rn(-7,7),h=rn(.4,4);F.streak([x+u,y+h,z+v],[x+u+DIR[0]*7,y+h+rn(-.3,.6),z+v+DIR[1]*7],{w:.05,c:[.6,.63,.68],a:.22,add:.4,life:.35})}hooks.rumble(.12,.2,120)}}}
  else if(M.b&&now.w>.3&&Math.random()<dt*.6)hooks.rumble(.06,.12,120)}
 if(Math.abs(now.g-last)+Math.abs(now.f-lastF)>.0015){last=now.g;lastF=now.f;return true}return false}
/** back to a clear sky at once, for a new hero in a test or a picture */
export function reset(i=0){const M=MODES[i];now.mode=i;Object.assign(now,{g:M.g,r:M.r,s:M.s,h:M.h,w:M.w,f:M.f,wet:Math.min(1,M.r*1.6),lie:M.c,fla:0});last=-1}
