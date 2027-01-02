// Picture finishing: contact shadows, wet reflections, bloom, film response. Also the city-wide sun shadow map.
import {lodK} from './lod.js';
import * as T from 'three';
import {Pass,FullScreenQuad} from '../lib/pp/Pass.js';
import {U,pool,paneMat} from './shaders.js';
// film curve: AgX with a little more contrast and colour; used with and without the finishing passes
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping(vec3 color){color=AgXToneMapping(color);float l=dot(color,vec3(.2126,.7152,.0722));color=max(mix(vec3(l),color,1.32),0.);color=pow(color,vec3(1.14))*1.1;return clamp(color,0.,1.);}`);
const V='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const D=`varying vec2 vUv;uniform sampler2D tD;uniform mat4 uPI;uniform vec2 uE;
vec3 at(vec2 u){vec4 c=uPI*vec4(u*2.-1.,texture2D(tD,u).r*2.-1.,1.);return c.xyz/c.w;}
/* a broken pixel (NaN, infinity) must never reach the blur or the glow, which would spread it into a black box */vec3 ok(vec3 c){uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u);return clamp(vec3(b.x==0x7f800000u?0.:c.x,b.y==0x7f800000u?0.:c.y,b.z==0x7f800000u?0.:c.z),0.,40.);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const mat=(f,u)=>new T.ShaderMaterial({vertexShader:V,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending});
export class ScenePass extends Pass{
  constructor(scene,cam){super();this.scene=scene;this.cam=cam;this.needsSwap=true;this.rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)});
    const o={type:T.HalfFloatType,depthBuffer:false};this.a=new T.WebGLRenderTarget(4,4,o);this.b=new T.WebGLRenderTarget(4,4,o);const u=()=>({tD:{value:this.rt.depthTexture},uPI:{value:cam.projectionMatrixInverse},uE:{value:new T.Vector2()}});
    this.ao=mat(D+`uniform float uS;vec2 tx(vec2 u){return(floor(u/uE)+.5)*uE;}/* read depth at the middle of a pixel, or flat ground shades itself in bands */void main(){vec2 c0=tx(vUv);vec3 p=at(c0);float z=-p.z;if(!(z<420.)){gl_FragColor=vec4(1.,5e4,0.,1.);return;}
      vec3 r=at(c0+vec2(uE.x,0.))-p,l=p-at(c0-vec2(uE.x,0.)),t=at(c0+vec2(0.,uE.y))-p,b=p-at(c0-vec2(0.,uE.y));vec3 n=cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b);n/=max(length(n),1e-9);
      float R=1.1+z*.022,sc=min(R*uS/z,.16);float an=ign(gl_FragCoord.xy)*6.283,j=ign(gl_FragCoord.yx+7.),o=0.;vec2 as=vec2(uE.x/uE.y,1.);
      for(int i=0;i<12;i++){float k=(float(i)+j)/12.;float a=an+float(i)*2.39996;vec2 q=vUv+vec2(cos(a),sin(a))*k*sc*as;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;vec3 d=at(tx(q))-p;float d2=dot(d,d);o+=max(0.,dot(d,n)-.02-z*.0016)/(d2+.02*R)*(1.-smoothstep(R*R*.6,R*R*1.6,d2));}
      gl_FragColor=vec4(clamp(1.-ok(vec3(o)).x*R*mix(.075,.13,smoothstep(3.,14.,z)),0.,1.),z,0.,1.);}`,{...u(),uS:{value:1}});
    this.bl=mat(`varying vec2 vUv;uniform sampler2D tA;uniform vec2 uDir;void main(){vec2 c=texture2D(tA,vUv).rg;float s=c.r,w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=texture2D(tA,vUv+uDir*float(i)).rg;float k=exp(-abs(q.g-c.g)/(c.g*.02+.05));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`,{tA:{value:null},uDir:{value:new T.Vector2()}});
    this.mx=mat(D+`uniform sampler2D tC,tA;uniform mat4 uPM,uCW;uniform float uSSR,uTime;
      float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){vec4 s=texture2D(tC,vUv);vec3 c=ok(s.rgb);float a=min(ok(vec3(texture2D(tA,vUv).r)).x,1.);float lum=dot(c,vec3(.3,.6,.1));c*=mix(a,1.,smoothstep(.7,2.2,lum)*.8)*vec3(1.);
      float k=ok(vec3(1.-s.a)).x;if(uSSR>.5&&k>.03){vec3 p=at(vUv);if(-p.z<1500.){vec3 w=(uCW*vec4(p,1.)).xyz;bool wat=k>.93;vec2 g=wat?vec2(vn(w.xz*.5+uTime*.5)-.5,vn(w.zx*.5-uTime*.4)-.5)*.05:vec2(vn(w.xz*3.1)-.5,vn(w.zx*3.1+9.)-.5)*.022;
        vec3 n=normalize((vec4(g.x,1.,g.y,0.)*uCW).xyz),v=normalize(p),r=reflect(v,n);float F=.035+.965*pow(clamp(1.+dot(v,n),0.,1.),wat?4.:3.6);
        float t=.12+(-p.z)*.012,j=ign(gl_FragCoord.xy),hit=0.;vec2 hu=vec2(0.);float pt=0.;t*=1.+j*.35;
        for(int i=0;i<30;i++){vec3 q=p+r*t;if(q.z>-.1)break;vec4 e=uPM*vec4(q,1.);vec2 u=e.xy/e.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float dz=at(u).z-q.z;
          if(dz>0.&&dz<t*.32+.35){float lo=pt,hi=t;for(int m=0;m<5;m++){float md=(lo+hi)*.5;vec3 y=p+r*md;vec4 e2=uPM*vec4(y,1.);vec2 u2=e2.xy/e2.w*.5+.5;if(at(u2).z>y.z)hi=md;else lo=md;}vec3 y=p+r*hi;vec4 e3=uPM*vec4(y,1.);hu=e3.xy/e3.w*.5+.5;hit=1.;break;}
          pt=t;t*=1.24;}
        if(hit>.5){vec2 ed=smoothstep(vec2(0.),vec2(.08),hu)*(1.-smoothstep(vec2(.92),vec2(1.),hu));vec3 rc=min(ok(texture2D(tC,hu).rgb),vec3(5.));float bl=wat?.004:.0025+.0012*t*.1;rc=(rc+min(ok(texture2D(tC,hu+vec2(0.,bl)).rgb),vec3(5.))+min(ok(texture2D(tC,hu-vec2(0.,bl*.8)).rgb),vec3(5.)))/3.;c=mix(c,rc,clamp(F*k*ed.x*ed.y,0.,.92));}}}
      gl_FragColor=vec4(ok(c),1.);}`,{...u(),tC:{value:this.rt.texture},tA:{value:null},uPM:{value:cam.projectionMatrix},uCW:{value:cam.matrixWorld},uSSR:{value:1},uTime:U.uTime});
    this.q=new FullScreenQuad()}
  setSize(w,h){this.rt.setSize(w,h);const a=Math.ceil(w/2),b=Math.ceil(h/2);this.a.setSize(a,b);this.b.setSize(a,b);this.w=a;this.h=b;this.ao.uniforms.uE.value.set(1/w,1/h);this.mx.uniforms.uE.value.set(1/w,1/h)}
  draw(R,m,t){this.q.material=m;R.setRenderTarget(t);this.q.render(R)}
  render(R,w){R.setRenderTarget(this.rt);R.render(this.scene,this.cam);this.info={calls:R.info.render.calls,tris:R.info.render.triangles};this.ao.uniforms.uS.value=this.cam.projectionMatrix.elements[5]*.5;
    this.draw(R,this.ao,this.a);const B=this.bl.uniforms;B.tA.value=this.a.texture;B.uDir.value.set(1/this.w,0);this.draw(R,this.bl,this.b);B.tA.value=this.b.texture;B.uDir.value.set(0,1/this.h);this.draw(R,this.bl,this.a);
    this.mx.uniforms.tA.value=this.a.texture;this.draw(R,this.mx,w)}}
export class FilmPass extends Pass{
  constructor(){super();this.m=mat(`#include <common>
    #include <tonemapping_pars_fragment>
    varying vec2 vUv;uniform sampler2D tC;uniform float uTime,uPast;void main(){vec3 c=texture2D(tC,vUv).rgb;vec2 q=vUv-.5;c*=1.-.34*smoothstep(.18,.62,dot(q,q)*1.25);if(uPast>0.){/* remembered: the colours have gone a little, the edges too */vec3 o=vec3(dot(c,vec3(.32,.56,.12)));c=mix(c,mix(o,c,.68)*vec3(1.13,1.,.80)+vec3(.012,.008,.002),uPast);c*=1.-uPast*.55*smoothstep(.10,.50,dot(q,q));}c=CustomToneMapping(c);c=sRGBTransferOETF(vec4(c,1.)).rgb;
    float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*.014;gl_FragColor=vec4(c,1.);}`,{tC:{value:null},toneMappingExposure:{value:1},uTime:U.uTime,uPast:U.uPast});this.q=new FullScreenQuad(this.m)}
  render(R,w,r){this.m.uniforms.tC.value=r.texture;this.m.uniforms.toneMappingExposure.value=R.toneMappingExposure;R.setRenderTarget(this.renderToScreen?null:w);this.q.render(R)}}
// ---- one shadow map for the whole island, redrawn only when the sun moves ----
let ft,fc,fm;
export const CITY={c:[0,0,0],x:[-820,560],y:[-2,330],z:[-1030,1020]};
/** box: the part of the world that throws shadows */
const BLACK={c:[-1620,0,20],x:[-1960,-1225],y:[-7,85],z:[-480,520]};
const ISLE={c:[1450,0,140],x:[955,1975],y:[-2,75],z:[-610,895]};
export function farShadow(R,world,hide,box=CITY){const S=R.capabilities.maxTextureSize>=9216?4096:R.capabilities.maxTextureSize>=8192?3640:1820,W=S*2.25;if(!ft){ft=new T.WebGLRenderTarget(W,S,{depthTexture:new T.DepthTexture(W,S,T.UnsignedIntType),minFilter:T.NearestFilter,magFilter:T.NearestFilter});fc=new T.OrthographicCamera();fm=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})}
  const aim=box=>{const s=U.uSun.value,c=new T.Vector3(...box.c);fc.position.copy(c).addScaledVector(s,3200);fc.up.set(0,1,0);fc.lookAt(c);fc.updateMatrixWorld();const v=new T.Vector3(),b=new T.Box3();for(const x of box.x)for(const z of box.z)for(const y of box.y)b.expandByPoint(v.set(x,y,z).applyMatrix4(fc.matrixWorldInverse));
   Object.assign(fc,{left:b.min.x,right:b.max.x,bottom:b.min.y,top:b.max.y,near:Math.max(1,-b.max.z-600),far:-b.min.z+50});fc.updateProjectionMatrix()};
  const off=[];world.traverse(o=>{if(o.isPoints&&o.visible){off.push([o,true]);o.visible=false}else if(o.isMesh&&(o.material===pool||o.material.customProgramCacheKey?.().startsWith('water')||o.material===paneMat||o.material.transparent||o.userData.dyn||hide.has(o)))off.push([o,o.visible]),o.visible=false;else if(o.isMesh&&!o.visible&&!o.userData.far&&o.userData.live!==false){off.push([o,false]);o.visible=true}});
  const sc=new T.Scene();lodK.all=true;sc.overrideMaterial=fm;const p=world.parent;sc.add(world);const au=R.shadowMap.enabled;R.shadowMap.enabled=false;U.uFS.value=null;R.setRenderTarget(ft);R.clear();const ac=R.autoClear;R.autoClear=false;/* the city on the left of the sheet, Brickhaven and Blackwater Island on the right */for(const [q,m,x,w] of box===CITY?[[ISLE,U.uFN.value,S,S*.75],[BLACK,U.uFO.value,S*1.75,S*.5],[CITY,U.uFM.value,0,S]]:[[box,U.uFM.value,0,S]]){aim(q);ft.viewport.set(x,0,w,S);ft.scissor.set(x,0,w,S);ft.scissorTest=true;R.setRenderTarget(ft);R.render(sc,fc);m.multiplyMatrices(fc.projectionMatrix,fc.matrixWorldInverse)}ft.viewport.set(0,0,W,S);ft.scissorTest=false;R.autoClear=ac;U.uFI.value=box===CITY?1:0;lodK.all=false;R.setRenderTarget(null);R.shadowMap.enabled=au;p.add(world);for(const [o,k] of off)o.visible=k;
  U.uFS.value=ft.depthTexture;U.uFD.value=.9/(fc.far-fc.near)}
