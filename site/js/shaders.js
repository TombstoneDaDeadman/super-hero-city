// All materials. Everything is drawn by code: brick, stone, tar, glass and lit rooms are computed per pixel.
import * as T from 'three';
import {STY} from './plan.js';
const c3=h=>new T.Color(h),d3=(az,el)=>{const a=az*Math.PI/180,e=el*Math.PI/180;return new T.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))};
export const U={uZen:{value:c3('#000')},uMid:{value:c3('#000')},uHor:{value:c3('#000')},uGlow:{value:c3('#000')},uSun:{value:new T.Vector3(0,1,0)},uNight:{value:0},uLit:{value:0},uTime:{value:0},/* a memory: 0 now, 1 long ago */uPast:{value:0},/* a light of another colour in a story room: place, strength */uVio:{value:new T.Vector4()},uFog:{value:.0004},uAct:{value:new Array(12).fill(-1)},uCloud:{value:c3('#fff')},uDetail:{value:1},/* 1: the reflection pass reads what mirrors from the alpha; 0: drawn straight to the page, which must be solid */uMir:{value:1},uDay:{value:1},uPool:{value:1},uFS:{value:null},uFM:{value:new T.Matrix4()},/* the same for Brickhaven, which has its own part of the sheet; uFI: 1 in the city */uFN:{value:new T.Matrix4()},/* and for Blackwater Island */uFO:{value:new T.Matrix4()},uFI:{value:0},uFD:{value:.0003},uFC:{value:new T.Vector4(0,0,130,0)},uVeil:{value:0},uDeck:{value:0},uCut:{value:0},uHigh:{value:0},uPk:{value:new T.Vector4()},/* hub of the big wheel */uHub:{value:new T.Vector3()},/* flash of a firework: where and how bright */uFlP:{value:new T.Vector3(0,99,0)},uFlC:{value:c3('#000')},/* boats under way: x, z, heading, strength of wake */uBo:{value:Array.from({length:10},()=>new T.Vector4())}};
/* weather: wetness, lying snow, falling rain, wind; gloom of the clouds, a flash behind them, the city's heights from above */Object.assign(U,{uWx:{value:new T.Vector4()},uGlo:{value:0},uFla:{value:0},uTop:{value:null},/* white-out of a blizzard */uWhi:{value:0},/* where the wind blows to */uWd:{value:new T.Vector2(.86,.5)}});
export const TOP={x:-2030,z:-1030,w:4040,d:2060,y:459,h:470,glsl:'float topY(vec2 p){vec2 q=(p-vec2(-2030.,-1030.))/vec2(4040.,2060.);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return -11.;return 459.-texture2D(uTop,vec2(q.x,1.-q.y)).r*470.;}'};
export const PRESETS=[
 {name:'Midday',zen:'#2a5c9f',mid:'#6d9cc9',hor:'#bccfdc',glow:'#ffeccb',cloud:'#ffffff',sun:d3(215,44),si:7.6,sc:'#ffecd2',hemi:2.3,hs:'#b4c6de',hg:'#857b6e',night:0,lit:.10,exp:1.12,fog:.00024},
 {name:'Violet dusk',zen:'#33559c',mid:'#8184bd',hor:'#d6a8ac',glow:'#ffab7c',cloud:'#f0b0bd',sun:d3(243,11),si:3.8,sc:'#ffa878',hemi:1.6,hs:'#9ba4d6',hg:'#8c7168',night:.62,lit:.42,exp:1.5,fog:.00036},
 {name:'Red sunset',zen:'#232c50',mid:'#58466a',hor:'#b0604e',glow:'#ff6a30',cloud:'#6b4a5c',sun:d3(236,2.5),si:1.1,sc:'#ff7a48',hemi:1.35,hs:'#7c78aa',hg:'#5a4044',night:.9,lit:.5,exp:1.75,fog:.00036},
 {name:'Night',zen:'#050a18',mid:'#0d172e',hor:'#2a2f49',glow:'#33304a',cloud:'#1a2036',sun:d3(45,40),si:.4,sc:'#9db6ff',hemi:.9,hs:'#5a6ca4',hg:'#3a3238',night:1,lit:.44,exp:1.7,fog:.00038}];
export const moonU={};
export const COMMON=/*glsl*/`
uniform vec3 uZen,uMid,uHor,uGlow,uSun,uCloud;uniform float uNight,uLit,uTime,uFog,uDetail,uMir,uDay,uVeil,uCut,uHigh;uniform vec4 uPk;uniform vec3 uFlP,uFlC;
/* atan(0,0) is undefined and gives a broken pixel on some graphics cards */float ang(float y,float x){return abs(x)+abs(y)<1e-6?0.:atan(y,x);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 skyCol(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(uHor,uMid,smoothstep(0.,.24,h));c=mix(c,uZen,smoothstep(.14,.8,h));
 float az=max(dot(normalize(d.xz+1e-5),normalize(uSun.xz)),0.);c=mix(c,uGlow,pow(az,3.)*exp(-h*6.5)*.85*(1.-.8*uDay));c+=uGlow*pow(max(dot(d,uSun),0.),48.)*.35;return c;}
vec3 haze(vec3 c,vec3 p){if(uHigh>0.&&uNight>0.&&p.y<30.){/* street light seen from above */float pk=step(uPk.x,p.x)*step(p.x,uPk.z)*step(uPk.y,p.z)*step(p.z,uPk.w);c+=vec3(1.,.52,.18)*uHigh*uNight*uNight*(1.-smoothstep(7.,24.,p.y))*(abs(p.x)<560.&&abs(p.z)<1010.?1.-.93*pk:abs(p.x-1451.)<440.&&abs(p.z-144.)<665.?.85:.07)*(.10+.75*pow(vn(p.xz*.045),2.)+.35*step(.93,h21(floor(p.xz*.16))));}if(uCut>0.&&p.y<420.){/* from high up the far shores dissolve into the drawn Earth */float e=max(max(p.x-2060.,-p.x-1250.),abs(p.z)-1250.)/650.+(vn(p.xz*.006)-.5)*.6;if(e>h21(gl_FragCoord.xy))discard;}vec3 d=p-cameraPosition;float L=length(d);float hc=clamp((cameraPosition.y-60.)/420.,0.,1.);float f=1.-exp(-pow(L*uFog*mix(1.,.5,hc),1.35)*exp(-max(p.y-30.,0.)*.0028));vec3 dn=d/max(L,.001);dn.y=max(dn.y*.5,.015);c=mix(c,skyCol(normalize(dn)),clamp(f,0.,1.));return uVeil>0.?mix(c,uCloud*(.35+.65*uDay)+uMid*.2,1.-exp(-L*uVeil*uVeil*.09)):c;}
vec3 envCol(vec3 R,float sd){vec3 c=skyCol(vec3(R.x,abs(R.y)+.02,R.z));float a=ang(R.z,R.x)*8.+sd*40.;float k=floor(a),y=R.y/max(length(R.xz),.2),h=.1+.75*h11(k)*h11(k*3.1+sd*9.);
 if(y<h){vec2 g=vec2(fract(a)*5.,y*15.);float aw=1.-smoothstep(.15,.6,max(fwidth(R.x)+fwidth(R.z),fwidth(y))*15.);float w=mix(.45,step(.3,fract(g.x))*step(.35,fract(g.y)),aw),on=mix(.3,1.,aw)*step(1.-uLit*.8,h21(floor(g)+k));vec3 b=mix(uMid,uHor,.6)*(.14+.2*h11(k*7.))*(.55+.45*uDay);b=mix(b,b*.72,w)+w*on*vec3(1.,.72,.45)*.3*uNight;c=mix(c,b,smoothstep(h,h-.03,y)*.92);}
 return R.y<0.?c*mix(1.,.4,smoothstep(0.,-.2,R.y)):c;}
float bw(float x,float w){return 1.-smoothstep(w,w+1.,x);} 
// how much of a pixel fw wide lies on a stripe that fills the first w of every 1: joints between bricks stay calm from afar
float strp(float x,float w,float fw){fw=max(fw,1e-3);vec2 q=vec2(x+fw*.5,x-fw*.5),i=floor(q)*w+min(fract(q),w);return(i.x-i.y)/fw;}
float line(float d,float w,float fw){return 1.-smoothstep(w-fw,w+fw,abs(d));}
`;
const FAR=`uniform sampler2D uFS;uniform mat4 uFM,uFN,uFO;uniform float uFI;uniform vec4 uFC;uniform float uFD;float gFar=1.;
float farSh(vec3 p,vec3 n){float w=uFC.w*smoothstep(uFC.z*.62,uFC.z*.9,distance(p.xz,uFC.xy));if(w<=0.)return 1.;int isl=uFI<.5?0:p.x>770.?1:p.x<-1120.?2:0;vec3 s=((isl==1?uFN:isl==2?uFO:uFM)*vec4(p+n*1.1,1.)).xyz*.5+.5;vec2 part=isl==1?vec2(.444444,.333333):isl==2?vec2(.777778,.222222):vec2(0.,.444444);if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;float r=0.;for(int i=0;i<4;i++){vec2 o=(vec2(mod(float(i),2.),floor(float(i)*.5))-.5)*1.1/4096.;r+=step(s.z-uFD,texture2D(uFS,vec2(part.x+clamp(s.x+o.x,.001,.999)*part.y,s.y+o.y)).r);}return mix(1.,r*.25,w);}`;
const LFB=T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=gFar;');
const WX=`#ifndef USE_SKINNING
if(uWx.x+uWx.y>.004&&vWN.y>.15){vec2 xz=vWP.xz+(vec2(vn(vWP.xz*2.3),vn(vWP.zx*2.3+9.))-.5)*1.1;float op=smoothstep(-1.3,-.4,vWP.y-topY(xz)),up=smoothstep(.15,.7,vWN.y),wD=distance(cameraPosition,vWP);
 float w=uWx.x*op*up;if(w>.003){float pd=smoothstep(.46,.62,fbm(vWP.xz*.16+3.))*smoothstep(.9,.99,vWN.y);diffuseColor.rgb*=1.-(.36+.16*pd)*w;gN*=1.-.8*pd*w;gR=mix(gR,mix(.42,.10,pd),w);gW=max(gW,w*(.30+.5*pd));
  if(uWx.z>.05&&wD<22.){vec2 c=vWP.xz*2.6,i=floor(c);float h=h21(i),t=fract(uTime*(1.1+h)+h*7.);vec2 d=fract(c)-.5-(vec2(h21(i+3.),h21(i+8.))-.5)*.5;float l=length(d);if(l>.001)gN+=vec3(d.x,0.,d.y)/l*sin((l-t*.45)*42.)*smoothstep(.09,.0,abs(l-t*.45))*(1.-t)*.55*w*uWx.z*(1.-wD/22.);}}
 float s=uWx.y*op;if(s>.003){float n=fbm(vWP.xz*.55)*.75+vn(vWP.xz*3.1)*.2,cv=smoothstep(0.,.22,s*gSn*1.35-n-.55*(1.-up));vec3 sn=vec3(.74,.78,.84)*(.9+.16*vn(vWP.xz*1.3)+.05*vn(vWP.xz*31.));diffuseColor.rgb=mix(diffuseColor.rgb,sn,cv);gE*=1.-cv;gM*=1.-cv;gW*=1.-cv;gR=mix(gR,.82,cv);gN=mix(gN,vec3(vn(vWP.xz*1.9)-.5,0.,vn(vWP.zx*1.9+5.)-.5)*.22,cv);}}
#endif
`;
export function patch(m,key,o){const wx=!/^(water|moon|dglass|led|ph|vg|mg|cape|coat|elastic|el|bn|ped|th)/.test(key);m.customProgramCacheKey=()=>key;m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,o.uniforms||{});
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;\n'+(o.vd||'')).replace('#include <begin_vertex>',`#include <begin_vertex>
   {vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;
   #ifdef USE_INSTANCING
   wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;
   #endif
   vWP=(modelMatrix*wp).xyz;vWN=mat3(modelMatrix)*wn;vWN=dot(vWN,vWN)<1e-12?vec3(0.,1.,0.):normalize(vWN);}`+(o.vc||''));
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;\n'+COMMON+FAR+(wx?'uniform vec4 uWx;uniform sampler2D uTop;'+TOP.glsl:'')+(o.fd||'')+'\nfloat gSn=1.,gR=.9,gM=0.,gW=0.;vec3 gE=vec3(0.),gN=vec3(0.);')
   .replace('#include <color_fragment>','#include <color_fragment>\n{'+o.fc+'}\n'+(wx?WX:'')+'if(uFlC.r+uFlC.g+uFlC.b>.001){vec3 fl=uFlP-vWP;gE+=diffuseColor.rgb*uFlC*max(.12+dot(normalize(vWN),normalize(fl)),0.)/(1.+dot(fl,fl)*4e-6);}\ngFar=farSh(vWP,normalize(vWN));').replace('#include <lights_fragment_begin>',LFB)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gN,0.)).xyz);')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;')
   .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=haze(clamp(gl_FragColor.rgb,0.,14.),vWP);'+(m.transparent?'':'gl_FragColor.a=1.-gW*uMir;'))};return m}
const VA='attribute vec2 aM;varying vec2 vM;',VB='\nvM=aM;';
// ---- outdoor surfaces ----
export const outdoor=patch(new T.MeshStandardMaterial({vertexColors:true}),'outdoor',{vd:VA,vc:VB,fd:'varying vec2 vM;uniform vec3 uHub;',fc:/*glsl*/`
 int m=int(vM.x+.5);float t17=uTime;vec3 c=diffuseColor.rgb;vec3 P=vWP;float D=distance(cameraPosition,P);float nr=1.-smoothstep(30.,90.,D);
 if(m==1){ // pavement: 5 ft concrete flags, scored joints, gum and stains
  vec2 q=P.xz/1.52;vec2 f=fract(q);float fw=max(fwidth(q.x),fwidth(q.y));float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
  float j=.6*(1.-smoothstep(.004,.005+fw*1.2,e))*(1.-smoothstep(.12,.5,fw));float t=h21(floor(q));
  c*=.86+.2*t*nr+.16*(fbm(P.xz*.35)-.5)+.22*nr*(vn(P.xz*9.)-.5);c*=1.-.45*j;float gm=length(fract(P.xz*1.9)-vec2(h21(floor(P.xz*1.9)),h21(floor(P.xz*1.9)+5.))*.7-.15);c*=1.-.42*nr*(1.-smoothstep(.02,.045,gm))*step(.62,h21(floor(P.xz*1.9)+3.)); // trodden gum
  c*=1.-.22*smoothstep(.55,.8,fbm(P.xz*.9+20.));float cr=abs(vn(P.xz*.7+3.)+.4*vn(P.xz*2.3)+.12*vn(P.xz*9.)-.76);c*=1.-.5*nr*(1.-smoothstep(.0,.006+fw*.6,cr))*step(.8,t);
  gN=nr*vec3(vn(P.xz*41.)-.5,0.,vn(P.zx*41.+3.)-.5)*.35+vec3(h21(floor(q)+2.)-.5,0.,h21(floor(q)+6.)-.5)*.035;gR=.86;gW=.22*uNight*smoothstep(.5,.75,fbm(P.xz*.07+3.));
 }else if(m==0){ // painted, plastered or stone surfaces: weather runs down them
  if(abs(vWN.y)<.6){float u=abs(vWN.x)>.5?P.z:P.x;float st=vn(vec2(u*2.3,P.y*.16))*vn(vec2(u*9.,P.y*.4));c*=1.-nr*.2*smoothstep(.22,.6,st);c*=.92+.16*fbm(vec2(u,P.y)*.5);}else c*=.86+.26*fbm(P.xz*.8);
 }else if(m==2){ // brick
  float u=abs(vWN.x)>.5?P.z:P.x;vec2 b=vec2(u/.21,P.y/.075);vec2 bw=fwidth(b);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float k=(1.-smoothstep(12.,40.,D))*(1.-smoothstep(.45,1.1,bw.y));
  c*=mix(1.,.8+.4*h21(floor(b)),k);c=mix(c,vec3(.32,.3,.27),(1.-(1.-strp(b.x,.06,bw.x))*(1.-strp(b.y,.13,bw.y)))*.7*(1.-smoothstep(30.,90.,D)*.5));gN.y-=k*.45*(1.-smoothstep(.13,.3,f.y));
 }else if(m==3){float n=fbm(P.xz*.12)*.6+vn(P.xz*1.7)*.25+vn(P.xz*14.)*.3*nr;c*=vec3(.86,.8,.8)*(.5+n*.8);gR=1.;
 }else if(m==4){float n=fbm(P.xz*.4);c*=.75+.45*n+.25*nr*(vn(P.xz*22.)-.5);vec2 q=fract(P.xz/3.1);c*=1.-.25*step(q.x,.02);gR=.95;
 }else if(m==5){gR=.38;gM=.35;c*=.92+.12*vn(P.xy*3.+P.z);vec3 V=normalize(P-cameraPosition),R=reflect(V,normalize(vWN));gE+=skyCol(vec3(R.x,abs(R.y),R.z))*.22*pow(clamp(1.-abs(dot(V,vWN)),0.,1.),3.)*(R.y>0.?1.:.35);
 }else if(m==6){float u=abs(vWN.x)>.5?P.z:P.x;float k=floor(u*6.);c*=.75+.4*h11(k)+.2*nr*(vn(vec2(u*30.,P.y*2.))-.5);
 }else if(m==7){float n=vn(P.xz*2.3+P.y*1.9)*.6+vn(P.zy*7.+P.x)*.5;c*=.45+n*.95;gR=.95;vec3 V=normalize(cameraPosition-P);gE+=c*uGlow*.12*pow(max(dot(-V,uSun),0.),2.)*(1.-uNight);
 }else if(m==8){float n=fbm(P.xz*.3+P.y*.5);float s=vn(vec2(P.y*2.2+n*3.,P.x*.15+P.z*.12));c*=.5+.5*n+.35*s;gN=vec3(vn(P.xz*.9)-.5,0.,vn(P.zx*.9+7.)-.5)*.7;
 }else if(m==9){vec2 q=P.xz/vec2(.6,.3);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float k=1.-smoothstep(20.,60.,D);c*=.88+.22*h21(floor(q))*k;c*=1.-.4*k*(1.-step(.04,f.x)*step(.07,f.y));
 }else if(m==10){gE+=c*vM.y*(.05+uNight);c*=.4;
 }else if(m==11){vec3 V=normalize(P-cameraPosition),N=normalize(vWN),R=reflect(V,N);float F=.12+.88*pow(clamp(1.-abs(dot(V,N)),0.,1.),4.);gE+=envCol(R,.7)*F*.85;c*=.35;gR=.1;
 }else if(m==12){float ph=mod(uTime,40.);bool aG=ph<17.,aY=ph>=17.&&ph<20.,sG=ph>=20.&&ph<37.,sY=ph>=37.;int k=int(vM.y+.5);bool on=k==1?(!aG&&!aY):k==2?aY:k==3?aG:k==4?(!sG&&!sY):k==5?sY:sG;gE+=on?c*3.:c*.05;c*=.2;
 }else if(m==13){gR=.32;gM=.1;vec3 V=normalize(P-cameraPosition),N=normalize(vWN),R=reflect(V,N);float F=.05+.6*pow(clamp(1.-abs(dot(V,N)),0.,1.),4.);gE+=envCol(R,.3)*F;
 }else if(m==14){gE+=c*vM.y;c*=.3; // always lit
 }else if(m==15){ // boardwalk: long planks, weathered silver and worn along the middle, with dark gaps and nail heads
  if(vWN.y>.6){bool tz=vM.y>.5;vec2 pn=fract((P.xz-vec2(1.,-1.))/8.);float pe=9.;if(vM.y>1.5){vec2 pi=floor((P.xz-vec2(1.,-1.))/8.);tz=mod(pi.x+pi.y,2.)>.5;pe=min(min(pn.x,1.-pn.x),min(pn.y,1.-pn.y))*8.;c*=tz?1.08:.9;}vec2 q=tz?P.zx:P.xz;q.y/=.145;float k=floor(q.y);q.x=q.x/3.66+h11(k*.37)*7.;float b=floor(q.x),r=h21(vec2(b,k));vec2 f=vec2(fract(q.x),fract(q.y));vec2 fw=max(fwidth(q),1e-4);float a=1.-smoothstep(.15,.7,fw.y);
   float kb=floor(P.z/1.1+(tz?P.x/1.1-P.z/1.1:0.)),ab=1.-smoothstep(.25,1.2,max(fwidth(P.x),fwidth(P.z))/1.1);c*=mix(.8,.62+.62*r,a)*mix(1.,.82+.36*h21(vec2(kb,floor((tz?P.z:P.x)/3.66))),ab);c=mix(c,vec3(dot(c,vec3(.4)))*vec3(1.05,1.,.93),.35+.4*h11(k*3.1+b));float gr=vn(vec2(q.x*9.+r*40.,q.y*7.+k));c*=1.+a*.5*(gr-.5)*nr+.25*(fbm(P.xz*.25)-.5);
   float pw=max(fwidth(P.x),fwidth(P.z));if(pe<.14+pw)c*=mix(.62,1.,smoothstep(.1,.14+pw,pe));c*=mix(.8,1.12,smoothstep(.3,.7,fbm(P.xz*.07+3.)));float gap=max(1.-smoothstep(.02,.05+fw.y,min(f.y,1.-f.y)),1.-smoothstep(.0008,.0016+fw.x,min(f.x,1.-f.x)));c*=1.-.8*gap*a;float nl=length(vec2((min(f.x,1.-f.x)-.012)*3.66,(abs(f.y-.5)-.27)*.145));c*=1.-.6*nr*(1.-smoothstep(.004,.009,nl));
   gN=nr*a*vec3(0.,0.,0.)+a*nr*(tz?vec3(h21(vec2(k,b)+3.)-.5,0.,0.):vec3(0.,0.,h21(vec2(k,b)+3.)-.5))*.12;gR=.8;gW=.16*uNight*smoothstep(.45,.75,fbm(P.xz*.09+3.));gE+=c*vec3(1.,.62,.3)*.5*uNight*uNight*(.55+.45*vn(P.xz*.12));
  }else{float u=abs(vWN.x)>.5?P.z:P.x;c*=.7+.4*h11(floor(P.y*4.))+.2*nr*(vn(vec2(u*2.,P.y*24.))-.5);}
 }else if(m==16){ // clay pavers in a herringbone
  vec2 q=P.xz/.105;q=mat2(.7071,.7071,-.7071,.7071)*q;vec2 i=floor(q);float s=mod(i.x-i.y,4.);vec2 o=s<1.?vec2(0.,0.):s<2.?vec2(-1.,0.):s<3.?vec2(0.,-1.):vec2(0.,0.);bool hz=s<2.;vec2 id=i+o;vec2 f=q-id;vec2 sz=hz?vec2(2.,1.):vec2(1.,2.);if(s>=3.){f=q-i;}
  float fw=max(fwidth(q.x),fwidth(q.y)),a=1.-smoothstep(.25,1.1,fw);float e=min(min(f.x,sz.x-f.x),min(f.y,sz.y-f.y));c*=mix(1.,.7+.55*h21(id+(hz?0.:91.)),a);c*=1.-.5*a*(1.-smoothstep(.03,.09+fw*.5,e));c*=.82+.34*fbm(P.xz*.3);gN=a*nr*vec3(h21(id+2.)-.5,0.,h21(id+7.)-.5)*.1;gR=.85;gW=.18*uNight*smoothstep(.5,.75,fbm(P.xz*.07+3.));
 }else if(m==17){ // coloured bulbs: whole numbers pick the programme, the fraction is the place along the string
  float md=floor(vM.y),ph=fract(vM.y),on=1.;vec3 k=c;if(md<1.)on=.25+.75*step(.5,fract(ph*12.-t17*1.2));else if(md<2.){vec2 r2=P.zy-uHub.zy;float r=length(r2),a=ang(r2.y,r2.x),q=floor(mod(t17/9.,5.)),w=t17;
    if(q<1.)k=.5+.5*cos(6.283*(a/6.283*2.+r*.03-w*.16+vec3(0.,.33,.67)));else if(q<2.){k=vec3(1.,.72,.38);on=.15+pow(.5+.5*sin(r*.38-w*3.2),3.)*1.2;}else if(q<3.){k=mix(vec3(1.,.15,.45),vec3(.25,.35,1.),step(0.,cos(a*6.+w*.8)));on=.5+.6*step(0.,cos(a*6.+w*.8)*cos(r*.23));}
    else if(q<4.){k=mix(vec3(.45,.12,1.),vec3(.1,.8,1.),.5+.5*sin(r*.22-w));}else{k=vec3(1.,.95,.85);on=.1+1.6*step(.82,h21(floor(vec2(a*18.,r*.9)+floor(w*5.))));}}
  else if(md<3.){k=.5+.5*cos(6.283*(ph+t17*.08+vec3(0.,.33,.67)));}else on=.45+.55*sin(ph*6.283+t17*2.);
  gE+=k*on*(.18+2.6*uNight*uNight);c*=.35;
 }else if(m==18){ // cut stone in courses, dark and green where the tide reaches
  float u=abs(vWN.x)>abs(vWN.z)?P.z:P.x,rr=P.y/.55,k=floor(rr);vec2 q=vec2(u/1.35+h11(k)*3.,rr),i=floor(q),f=fract(q);float fw=max(fwidth(q.x)*1.35,fwidth(q.y)*.55),a=1.-smoothstep(.05,.3,fw);float e=min(min(f.x,1.-f.x)*1.35,min(f.y,1.-f.y)*.55);
  c*=mix(1.,.72+.5*h21(i),a);c*=.8+.4*fbm(vec2(u,P.y)*.9);c*=1.-.55*a*(1.-smoothstep(.008,.03+fw,e));gN=a*nr*(vec3(vn(vec2(u,P.y)*9.)-.5,vn(vec2(P.y,u)*9.)-.5,vn(vec2(u,P.y)*9.+4.)-.5)*.5-vec3(0.,1.,0.)*(1.-smoothstep(.02,.07,f.y*.55))*.5);
  float n=fbm(vec2(u*.8,P.y*2.));float td=1.-smoothstep(.55,1.35,P.y+n*.7);c=mix(c,vec3(.035,.045,.022)*(.6+n),td*.9);c*=1.-.25*smoothstep(.45,.75,vn(vec2(u*1.9,P.y*.25)));gR=mix(.88,.35,td);
 }else if(m==19){ // tarred timber piles
  float u=ang(vWN.z,vWN.x)*3.;c*=.65+.6*vn(vec2(u*4.,P.y*.8))*(1.-.0)+.15*nr*(vn(vec2(u*18.,P.y*2.))-.5);float n=vn(vec2(u*2.,P.y*5.));float td=1.-smoothstep(.5,1.1,P.y+n*.5);c=mix(c,vec3(.05,.06,.03)*(.5+n),td*.85);c=mix(c,vec3(.3,.29,.26),.5*step(.72,n)*step(.2,P.y)*td);gR=mix(.9,.4,td);
 }else if(m==20){ // canvas and cloth: woven, a little light comes through
  c*=.88+.2*vn(P.xy*7.+P.z*5.)+nr*.12*(vn(P.xz*60.+P.y*60.)-.5);gR=.95;gE+=c*uGlow*.10*uDay+c*vec3(1.,.7,.42)*.42*uNight*uNight;
 }else if(m==21){ // lit window seen from outside
  vec3 V=normalize(P-cameraPosition),N=normalize(vWN),R=reflect(V,N);float F=.08+.92*pow(clamp(1.-abs(dot(V,N)),0.,1.),5.);gE+=envCol(R,.4)*F+c*vec3(1.,.8,.55)*(.05+.9*uNight)*(.8+.3*vn(P.xz*1.3+P.y));c*=.1;gR=.2;
 }else{c*=.92+.16*fbm(P.xz*.6+P.y*.4);}
 if(m!=10&&m!=12&&m!=14&&m!=17)gE+=c*vec3(1.,.66,.36)*.26*uNight*uNight*max(vWN.y,.35)*exp(-max(P.y-24.,0.)*.03);
 diffuseColor.rgb=c;`});
export const parkMat=map=>patch(new T.MeshStandardMaterial({map}),'park',{fc:/*glsl*/`
 vec3 c=diffuseColor.rgb;vec3 P=vWP;float nr=1.-smoothstep(25.,90.,distance(cameraPosition,P));float gr=step(c.r*1.12,c.g);
 float mid=1.-smoothstep(60.,240.,distance(cameraPosition,P));c=mix(c,c*vec3(.74,.62,.72),gr);c*=.6+.6*fbm(P.xz*.11);c=mix(c,vec3(dot(c,vec3(.4)))*vec3(1.15,1.,.55),gr*.55*smoothstep(.5,.75,fbm(P.xz*.33+7.))); // dry patches
  float bl=vn(vec2(P.x*31.+vn(P.xz*3.)*6.,P.z*9.))*.6+vn(P.xz*57.)*.4;c*=1.+gr*nr*1.5*(bl-.5)+gr*mid*.5*(vn(P.xz*2.7)-.5)+(1.-gr)*.35*nr*(vn(P.xz*17.)-.5);gN=gr*nr*vec3(vn(P.xz*23.)-.5,0.,vn(P.zx*23.)-.5)*1.1;gR=1.;gE+=c*vec3(1.,.62,.3)*.05*uNight;diffuseColor.rgb=c;`});
// ---- streets: aged asphalt, patches, cracks, tyre wear, paint, manholes, lamp pools ----
export const road=patch(new T.MeshStandardMaterial({}),'road',{vd:'attribute vec4 aS;attribute float aT;varying vec4 vS;varying float vT;',vc:'\nvS=aS;vT=aT;',fd:'varying vec4 vS;varying float vT;',fc:/*glsl*/`
 vec3 P=vWP;float D=distance(cameraPosition,P);float nr=1.-smoothstep(25.,80.,D);float a=vS.x,s=vS.y,h=vS.z,L=vS.w;int t=int(vT+.5);float fw=max(fwidth(P.x),fwidth(P.z));
 float n=fbm(P.xz*.09),n2=fbm(P.xz*.6+9.);vec3 c=vec3(.066,.066,.07)*(.7+.75*n)+.018*(n2-.5);
 c*=1.+nr*.7*(vn(P.xz*34.)-.5)+nr*.35*step(.93,h21(floor(P.xz*55.)));                       // aggregate in the binder
 vec2 pc=floor(P.xz/vec2(5.3,8.1));float pr=h21(pc);vec2 pf=fract(P.xz/vec2(5.3,8.1));if(pr>.84){float e=step(.12,pf.x)*step(pf.x,.82)*step(.1,pf.y)*step(pf.y,.4+pr*.4);c=mix(c,vec3(.034,.034,.037)*(.9+.3*n2),e*.85);} // utility cuts
 float cr=abs(vn(P.xz*.33)+.5*vn(P.xz*.9)+.16*vn(P.xz*4.)+.05*vn(P.xz*15.)-.82);c=mix(c,vec3(.02),(1.-smoothstep(.002,.007+fw*.3,cr))*.6*smoothstep(.45,.6,vn(P.xz*.05+40.))*(1.-smoothstep(.05,.25,fw))); // sealed cracks
 float w=0.;bool av=t==0||t==3;
 if(t<=1||t==3||t==5){float al=min(s,L-s);
  if(t==5){ // both ways: a double yellow line in the middle, parking at the kerbs
   float tr=abs(abs(abs(a)-2.1)-.78);c*=1.-.15*(1.-smoothstep(.0,.3,tr));float y=line(abs(a)-.13,.05,fw)*step(7.,al);c=mix(c,vec3(.55,.33,.03),y*.8);w=line(abs(a)-(h-2.35),.05,fw)*step(9.,al)*.7;
  }else if(h>7.){ // avenue
   float tr=abs(abs(fract(a/3.5)-.5)-.24);gSn=mix(.58,1.,smoothstep(.02,.13,tr));c*=1.-.16*(1.-smoothstep(.0,.11,tr));
   float dash=step(fract(s/9.),.36);for(int i=-1;i<=1;i++){if(t==3&&i==0)continue;w=max(w,line(a-float(i)*3.5,.065,fw)*dash*step(9.,al));}
   w=max(w,line(abs(a)-7.05,.05,fw)*step(9.,al)*.8);
   if(t==3){float y=line(abs(a)-1.25,.07,fw);c=mix(c,vec3(.55,.33,.03),y*.8*step(5.,al));if(abs(a)<1.15&&al>5.)c=mix(c,vec3(.16,.155,.15)*(.8+.4*n2),.9);}
  }else{c*=1.-.14*(1.-smoothstep(.0,.35,abs(abs(a)-.85)));w=line(abs(a)-2.75,.05,fw)*step(8.,al)*.6;}
  float z=step(.7,al)*step(al,3.7);w=max(w,z*step(abs(a),h-.5)*smoothstep(.5-fw,.5+fw,abs(fract(a/1.22)-.5)*2.)); // zebra crossing
  w=max(w,line(al-5.1,.2,fw)*step(abs(a),h-.4));
  float oil=smoothstep(.62,.8,vn(vec2(a*1.1,s*.35)));c*=1.-.2*oil;
 }else if(t==4){w=0.;float y=line(abs(a)-.16,.06,fw);c=mix(c,vec3(.55,.33,.03),y*.8);w=line(abs(a)-5.4,.06,fw)*.7;}
 w*=.62+.38*smoothstep(.25,.6,vn(P.xz*2.6)+.35*nr*(vn(P.xz*19.)-.5)); // worn paint
 c=mix(c,vec3(.5,.5,.48),w*.85);
 if(t<4||t==5){vec2 mc=vec2(a-(t==5?2.1:h>7.?1.75:.1),mod(s,31.)-15.);if(t==3)mc.x-=2.6;float r=length(mc);if(r<.46){c=vec3(.05,.047,.045)*(.7+.6*step(.5,fract(mc.x*7.))*step(.5,fract(mc.y*7.)));gM=.4;gR=.45;}else if(r<.6)c*=.6;}
 float gut=smoothstep(h-.7,h,abs(a));if(t!=1)c*=1.-.35*gut;
 float wet=smoothstep(.52,.74,fbm(P.xz*.045+3.))*.75+gut*.2;gR=mix(.9,.34,wet*max(uNight,.15));gN=nr*(1.-wet*.8)*vec3(vn(P.xz*46.)-.5,0.,vn(P.zx*46.+3.)-.5)*.6;gW=clamp((.18+wet)*uNight*.95,0.,.9);c*=1.-.35*wet*uNight;
 vec3 V=normalize(P-cameraPosition);float F=pow(clamp(1.-abs(V.y),0.,1.),5.);gE+=skyCol(vec3(V.x,abs(V.y)+.12,V.z))*F*(.08+.42*wet*uNight);
 if(t!=2){vec2 q=vec2(abs(a)-h-.8,(fract((s+2.)/22.)-.5)*22.);float g=1./(1.+dot(q,q)*.045);gE+=mix(c,vec3(dot(c,vec3(.33))),.4)*vec3(1.,.72,.44)*g*g*2.7*uNight*uNight;}
 gE+=c*vec3(1.,.76,.52)*.24*uNight*uNight;
 diffuseColor.rgb=c;`});
// ---- facades ----
const sty=f=>STY.map((s,i)=>`if(s==${i})return ${f(s)};`).join('');
export const facade=patch(new T.MeshStandardMaterial({}),'facade',{uniforms:{uAct:U.uAct},vd:'attribute vec2 uv2f;attribute vec4 aA,aB,aC;varying vec2 vU;flat varying vec4 vA,vB,vC;',vc:'\nvU=uv2f;vA=aA;vB=aB;vC=aC;',
 fd:/*glsl*/`varying vec2 vU;flat varying vec4 vA,vB,vC;uniform float uAct[12];
 vec4 winR(int s){${sty(s=>`vec4(${s.w.map(v=>v.toFixed(3)).join(',')})`)}return vec4(.2,.8,.2,.8);}
 vec3 roomBox(vec3 p,vec3 d,vec3 sz,float sd,vec3 lamp,float on,bool shop){ // ray against an imaginary furnished room behind the glass
  vec3 t3=vec3(d.x>0.?(sz.x-p.x)/d.x:-p.x/min(d.x,-1e-4),d.y>0.?(sz.y-p.y)/d.y:-p.y/min(d.y,-1e-4),sz.z/max(d.z,1e-4));float t=min(t3.x,min(t3.y,t3.z));vec3 q=p+d*t;
  vec3 wall=mix(vec3(.62,.5,.36),vec3(.55,.58,.58),h11(sd*7.));wall=mix(wall,vec3(.5,.3,.22),step(.8,h11(sd*3.)));vec3 c;
  bool hy=t3.y<=t3.x&&t3.y<=t3.z,hz=!hy&&t3.z<=t3.x;if(hy){if(d.y>0.){c=vec3(.6);vec2 l=abs(fract(q.xz/vec2(1.9,2.3))-.5);c+=step(l.x,.3)*step(l.y,.12)*2.2*on;}else c=vec3(.23,.17,.12);}
  else{c=wall*(.65+.35*q.y/sz.y);if(hz){float k=floor(q.x*1.3+sd*9.);if(h11(k+sd)>.55&&q.y>sz.y*.35&&q.y<sz.y*.72&&fract(q.x*1.3+sd*9.)>.2)c*=.45+h11(k);}}
  for(int i=1;i<3;i++){float tf=(float(i)*.33*sz.z)/max(d.z,1e-4);if(tf<t){vec3 f=p+d*tf;float k=floor(f.x/(shop?1.1:.9)+sd*5.+float(i));float hh=(shop?1.7:1.05)*h11(k+sd*31.+float(i));if(f.y<hh&&hh>.35){c=mix(vec3(.2,.12,.07),vec3(h11(k),h11(k+3.),h11(k+5.))*.5,shop?.75:.35)*.8;break;}}}
  return c*lamp;}
 `,fc:/*glsl*/`
 vec3 P=vWP,N=normalize(vWN);float D=distance(cameraPosition,P);vec3 base=vB.rgb;float id=vB.w;int s=int(vA.x+.5),fl=int(vC.x+.5);float sd=vA.y,bwm=vA.z,fh=vA.w,u=vU.x,v=vU.y;
 if(fl==2){for(int i=0;i<12;i++)if(abs(uAct[i]-id)<.5)discard;}
 vec2 fwv=fwidth(vU);float fw=max(fwv.x,fwv.y);vec3 V=normalize(P-cameraPosition),TT=vec3(N.z,0.,-N.x);vec3 d=vec3(dot(V,TT),V.y,max(-dot(V,N),.02));
 float near=1.-smoothstep(.03,.09,fw);vec3 c=base;bool masonry=s==0||s==7||s==9;gR=.86;
 float soot=fbm(vec2(u*.13+sd*40.,P.y*.05));
 // wall material
 if(masonry){vec2 b=vec2(u/.215,v/.0735);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float r=h21(floor(b)+floor(sd*99.));c*=mix(1.,.72+.5*r,near);float mo=1.-step(.055,f.x)*step(.14,f.y);if(s!=7)c=mix(c,vec3(.36,.33,.29),mo*near*.6);gN+=near*((s!=7?1.:.12)*(TT*(1.-smoothstep(.05,.14,f.x))*-.5*(1.-smoothstep(.006,.022,fw))+vec3(0.,-1.,0.)*(1.-smoothstep(.12,.34,f.y))*.55)+(s!=7?1.:.0)*(TT*(h11(r*91.)-.5)+vec3(0.,h11(r*37.)-.5,0.))*.16);
   c*=.86+.3*soot;if(s==7){c=mix(c,base*(.8+.3*vn(vU*3.)),.8);float jn=line(fract(v/.62)-.5,.012,fw/.62);c*=1.-.3*jn*near;}}
 else if(s==1||s==6){float r=floor(v/.92);vec2 b=vec2(u/1.5+.5*mod(r,2.),v/.92);vec2 f=fract(b);c*=mix(1.,.92+.14*h21(floor(b)+sd*77.),near);float mo=1.-step(.012,f.x)*step(.018,f.y);c*=1.-.35*mo*near;c*=.84+.32*soot;c*=1.+.12*near*(vn(vU*18.)-.5);gN+=near*(TT*(vn(vU*13.)-.5)+vec3(0.,vn(vU*13.+5.)-.5,0.))*.22-near*vec3(0.,1.,0.)*(1.-smoothstep(.018,.05,f.y))*.6;}
 else if(s==8){float r=v/.15,q=fract(r),k=1.-smoothstep(.15,.6,fw/.15);c*=.9+.14*h21(vec2(floor(r),floor(u/3.6+h11(floor(r))*3.)+sd*77.))*near;c*=1.-.5*k*smoothstep(.16,0.,q);c*=.86+.24*soot;gN.y-=k*.25;gR=.75;} // clapboards
 else if(s==2){c*=.93+.12*soot;c*=1.-.22*line(fract(u/bwm)-.5,.01,fw/bwm);gR=.55;}
 else if(s==4){c*=.9+.2*soot;gR=.6;}else{gR=.4;gM=.45;}
 c*=1.-.28*smoothstep(3.,0.,vC.z-v)*vn(vec2(u*1.7,v*.18)); // rain streaks under the parapet
 if((fl==1||fl==4)&&v>0.&&s!=7&&s!=0&&s<8){float rr=v/.62;float q=fract(rr);float g=1.-smoothstep(.015,.035+fw,.5-abs(q-.5));c*=1.-.26*g*near;gN.y+=near*(.4*(1.-smoothstep(.03,.1,1.-q))-.4*(1.-smoothstep(.03,.1,q)));} // rusticated base
 c*=1.-.3*smoothstep(1.3,0.,(vC.x>.5?max(v,0.):99.))*(.5+.5*fbm(vec2(u*.7,v*1.1))); // splash and grime at the foot
 bool win=false;vec4 R=winR(s);
 if(fl==0||fl==3||fl==2||(fl==4&&v>0.)){
  float cw=bwm,ch=fh;vec4 W=R;bool shop=fl==2||fl==3;if(fl==4){ch=vC.w;cw=max(bwm,2.6);cw=bwm*max(1.,floor(2.6/bwm+.5));W=vec4(.24,.76,.34,.8);}if(shop){cw=fl==2?vC.y:bwm;ch=fl==2?vC.w:vC.w;W=fl==2?vec4(0.,1.,0.,1.):vec4(.06,.94,.13,.66);}
  vec2 cell=vec2(floor(u/cw),floor(v/ch)),f=vec2(u/cw,v/ch)-cell;vec2 e=fwv/vec2(cw,ch);
  float wx=smoothstep(W.x-e.x,W.x+e.x,f.x)*(1.-smoothstep(W.y-e.x,W.y+e.x,f.x)),wy=smoothstep(W.z-e.y,W.z+e.y,f.y)*(1.-smoothstep(W.w-e.y,W.w+e.y,f.y));
  float cov=(W.y-W.x)*(W.w-W.z);float far=smoothstep(.35,.9,max(e.x,e.y));float mask=mix(wx*wy,cov,far);if(fl==2)mask=1.;
  // relief around the windows
  if(!shop){
   if(fl==0){float sh=(1.-far)*step(W.x-.06,f.x)*step(f.x,W.y+.06);c*=1.-.42*sh*smoothstep(W.z-.16,W.z-.05,f.y)*step(f.y,W.z-.04)*max(uDay,.35);}
   if(s==0||s>6||fl==4){float ln=step(W.x-.05,f.x)*step(f.x,W.y+.05)*(step(W.w,f.y)*step(f.y,W.w+.065)+step(W.z-.04,f.y)*step(f.y,W.z));if(s==8)ln=max(ln,step(W.x-.05,f.x)*step(f.x,W.y+.05)*step(W.z-.04,f.y)*step(f.y,W.w+.065));c=mix(c,s==0||s==9?vec3(.42,.38,.32):s==8?vec3(.62,.6,.55):base*1.25,ln*(1.-far));if(mod(cell.y,5.)==4.)c*=1.+.1*step(.9,f.y);}
   if(s==1){float sp=step(W.x,f.x)*step(f.x,W.y);c*=mix(1.,.5,sp*(1.-far));float pier=smoothstep(.0,.07,f.x)*smoothstep(1.,.93,f.x);c*=mix(1.,.8+.25*pier,1.-far);c*=mix(1.,.72,far*.5);}
   if(s==3){c=mix(base*.32,vec3(.55),step(f.x,.03)*(1.-far));}
   if(s==5){c=mix(base,base*1.8,step(f.x,.07)*(1.-far));}
   if(s==4){float ar=length(vec2((f.x-.5)*1.4,max(f.y-.7,0.)*2.));if(ar>.5)wy=mix(0.,wy,step(f.y,.7));mask=mix(wx*wy,cov*.9,far);c*=1.-.3*line(f.y-.03,.02,e.y)*(1.-far);c*=mix(1.,.82+.3*smoothstep(0.,.1,f.x)*smoothstep(1.,.9,f.x),1.-far);}
   if(s==2){c*=1.-.15*step(.9,f.y);}
  }
  if(mask>.01){
   vec2 wh=vec2(cw,ch),p=f*wh;float dep=s==3||s==5||fl==2?.04:.24;vec2 p2=p+d.xy/d.z*dep;vec2 lo=W.xz*wh,hi=W.yw*wh;float sdw=h21(cell+floor(sd*913.)+floor(id));float dk=1.-uDay;
   bool rev=(p2.x<lo.x||p2.x>hi.x||p2.y<lo.y||p2.y>hi.y)&&fw<.4&&fl!=2;
   vec3 wc;vec3 em=vec3(0.);
   if(rev){float side=p2.y>hi.y?.25:p2.y<lo.y?.95:.5;wc=c*side;}
   else{
    float grp=h21(vec2(cell.y,floor(sd*511.)+floor(cell.x/5.)));bool off=s==2||s==3||s==5||s==6;
    float lit=shop?step(.12,h11(sd*57.+cell.x*.0))*(.55+.45*uNight):step(1.-uLit*(off?1.05:.75),off?mix(grp,sdw,.35):sdw)*step(sd,1.5);/* a seed above 1.5: nobody home */
    vec3 lamp=mix(vec3(1.,.62,.27),vec3(1.,.82,.55),h11(sdw*91.));if(off)lamp=mix(vec3(1.,.74,.4),vec3(.82,.95,.92),step(.8,grp));if(shop)lamp=mix(vec3(1.,.72,.42),vec3(.95,.93,.85),h11(sd*17.));
    vec3 room;vec3 day=vec3(.05,.055,.06)*(uDay*1.6+.25);
    if(fw<.16*uDetail){room=roomBox(vec3(clamp(p2,vec2(0.),wh),0.),d,vec3(wh,shop?7.:4.2),sdw+sd,vec3(1.),lit,shop);}else room=mix(vec3(.42,.34,.26),vec3(.6,.52,.42),h11(sdw*13.))*(.75+.5*f.y);
    float bl=!shop&&!off?step(.45,h11(sdw*37.))*h11(sdw*71.)*.75:(s==2&&!shop?step(.6,h11(sdw*37.))*.4:0.);float by=(p2.y-lo.y)/(hi.y-lo.y);float blind=step(1.-bl,by);
    room=mix(room,vec3(.75,.68,.55)*(.8+.2*sin(p2.y*60.)*(1.-smoothstep(.012,.03,fw))),blind*.85);
    em=room*(day+lamp*lit*(shop?1.15:mix(.28,1.25,uNight))*(.55+.65*h11(sdw*23.)));
    // sky and street reflected in the pane, each pane tilted a hair
    vec3 rn=normalize(N+.018*vec3(sdw-.5,h11(sdw*5.)-.5,h11(sdw*9.)-.5));vec3 Rf=reflect(V,rn);float F=.07+.93*pow(clamp(1.-max(-dot(V,rn),0.),0.,1.),5.);if(s==3&&!shop)F=max(F,.34+.12*sdw);if((s==5||s==2)&&!shop)F=max(F,.14);if(shop)F=min(F,.5)*.7;
    vec3 rc=envCol(normalize(Rf+vec3(0.,-min(P.y,140.)*.0022,0.)),floor(P.x/70.)*.13+floor(P.z/70.)*.07);
    if(s==3)rc*=mix(vec3(1.),base*2.4+.25,.55);em=mix(em,rc,clamp(F,0.,1.));wc=vec3(.02);
    float su=dot(uSun,N);if(!shop&&fw<.3){vec2 q=p2+vec2(dot(uSun,TT),uSun.y)/max(su,.05)*dep;float shd=su>0.&&q.x>lo.x&&q.x<hi.x&&q.y<hi.y?1.:0.;em*=mix(1.,.62+.75*shd,uDay*.8+.1);}
    if(!shop&&fw<.12){float mu=0.;if(s==9){vec2 g=(p2-lo)/(hi-lo)*vec2(5.,5.);mu=max(line(fract(g.x)-.5,.035,fw*1.6),line(fract(g.y)-.5,.035,fw*1.6));mu=max(mu,step(p2.x,lo.x+.06)+step(hi.x-.06,p2.x));}else if(s==0||s==7||s==1||s==8){mu=line(p2.y-mix(lo.y,hi.y,.5),.035,fw);mu=max(mu,step(p2.x,lo.x+.05)+step(hi.x-.05,p2.x)+step(p2.y,lo.y+.06)+step(hi.y-.05,p2.y));}
      else if(s==4||s==6){mu=max(line(p2.x-mix(lo.x,hi.x,.5),.035,fw),line(p2.y-mix(lo.y,hi.y,.62),.035,fw));}else mu=step(p2.x,lo.x+.03);
      mu=clamp(mu,0.,1.);wc=mix(wc,s==5?vec3(.03):s==9?vec3(.06,.08,.075):s==8?vec3(.6):s==4?base*.35:vec3(.3,.29,.27)*(s==0?step(.5,h11(sd*3.))+.2:.6),mu);em*=1.-mu;}
   }
   if(shop&&fl==3){float g=step(.72,h11(sd*77.));if(g>.5&&!rev){ // steel shutter: curved slats, guide rails, a bottom bar, dirt, and paint on some of them
     float q=fract(v/.115),sf=1.-smoothstep(.2,.7,fwv.y/.115),h7=h21(cell+floor(sd*517.));vec2 lp=p-lo,ls=hi-lo;wc=mix(vec3(.2,.21,.22),vec3(.3,.27,.23),h11(h7*3.))*(.8+.3*fbm(vec2(u*.9,v*.7)));
     if(h7>.6){vec2 a=lp*vec2(.62,.9)+h7*50.;vec2 wr=vec2(fbm(a*.8+3.),fbm(a*.8+9.));float lv=fbm(a*.75+wr*1.6)*7.;float id=floor(lv),ed=abs(fract(lv)-.5);vec3 ink=.45+.42*cos(6.283*(vec3(.0,.33,.62)*(.6+.7*h11(h7*7.))+id*.21+h7*3.));float cover=smoothstep(.02,.1,min(min(lp.x,ls.x-lp.x)*.35,min(lp.y,ls.y*.86-lp.y))-.09*vn(lp*3.));vec3 pt=mix(ink*ink*.42+.03,vec3(.015),smoothstep(.40,.45,ed));pt=mix(pt,vec3(.75),step(.93,vn(a*9.))*.5);pt*=.8+.3*vn(lp*7.);wc=mix(wc,pt,cover*.9);}
     wc*=mix(1.,.62+.62*sin(q*3.1416),sf);gN.y+=sf*(1.-2.*q)*.0;wc*=1.-.45*smoothstep(.5,0.,lp.y)*vn(vec2(u*3.,v*2.));float rl=step(lp.x,.09)+step(ls.x-lp.x,.09);wc=mix(wc,vec3(.1,.105,.11),clamp(rl,0.,1.));wc=mix(wc,vec3(.12),step(lp.y,.12)*(1.-step(length(lp-vec2(ls.x*.5,.06)),.05)));wc=mix(wc,vec3(.17,.175,.18)*(.8+.4*lp.y/ls.y),step(ls.y-lp.y,.26));wc*=1.-.6*smoothstep(.05,0.,abs(ls.y-.27-lp.y));em*=0.;}} // steel shutter
   c=mix(c,wc,mask);gE+=em*mask;gR=mix(gR,.25,mask);gM*=1.-mask;gN*=1.-mask; // glass is flat, the wall's joints stop at the frame
  }
  if(fl==4&&fw<.1){vec2 g=f*vec2(cw,ch);float in4=step(W.x,f.x)*step(f.x,W.y)*step(W.z,f.y)*step(f.y,W.w);float bar=max(line(fract(g.x/.14)-.5,.07,fw/.14),line(fract(g.y/.6)-.5,.03,fw/.6));if(bar*in4>.4&&h11(sd*41.)>.45){c=vec3(.03);gE*=.15;}}
  if(fl==3&&f.y>.7&&f.y<.86)c=mix(c,vec3(h11(sd*5.),h11(sd*6.),h11(sd*8.))*.25+.02,.8);
 }
 if(vC.x>.5&&v<.9)c*=.72; // stone base course
 float lowv=max(P.y-0.,0.);if(vC.x>.5||v<14.){float hv=fl==0?v+5.:v;gE+=c*vec3(1.,.63,.32)*.85*uNight*uNight*exp(-hv*.2)*(.55+.45*cos(u*.2856));}
 if(vA.x>.5&&vA.x<1.5&&vC.w<0.)gE+=c*vec3(1.,.66,.32)*2.1*uNight*smoothstep(-vC.w,0.,vC.z-v)*(.45+.55*smoothstep(0.,1.,(vC.z-v)/max(-vC.w,.1))); // floodlit crown
 diffuseColor.rgb=c;`});
// ---- indoors: rooms, stations, carriages. Lit by their own ceiling lamps ----
export const indoor=new T.ShaderMaterial({uniforms:{...U},vertexShader:/*glsl*/`attribute vec3 color,aL;attribute vec2 aM;varying vec3 vC,vP,vN,vL;varying vec2 vM;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vC=color;vL=aL;vM=aM;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:/*glsl*/`varying vec3 vC,vP,vN,vL;varying vec2 vM;${COMMON}
 void main(){int m=int(vM.x+.5);vec3 c=vC,N=normalize(vN);float D=distance(cameraPosition,vP);float nr=1.-smoothstep(6.,24.,D);vec3 V=normalize(cameraPosition-vP);float sp=.12,gl=12.;vec3 e=vec3(0.);
  float uu=abs(N.x)>.5?vP.z:vP.x,vv=abs(N.y)>.5?vP.z:vP.y;vec2 q=vec2(uu,vv);float fw=max(fwidth(uu),fwidth(vv));
  if(m==1){vec2 b=q/vec2(.14,1.6);b.y+=h11(floor(b.x))*3.;vec2 f=fract(b);c*=.72+.45*h21(floor(b))*1.+.22*nr*(vn(vec2(uu*42.,vv*3.))-.5);c*=1.-.45*nr*(1.-step(.05,f.x)*step(.008,f.y));sp=.3;gl=26.;} // boards
  else if(m==2){vec2 b=q/.45;vec2 f=fract(b);c*=.93+.1*h21(floor(b));c*=1.-.35*(1.-smoothstep(.02,.02+fw*4.,min(min(f.x,1.-f.x),min(f.y,1.-f.y))))*(1.-smoothstep(.1,.25,fw));sp=.42;gl=46.;} // floor tile
  else if(m==3){vec2 b=q/vec2(.155,.078);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float k=1.-smoothstep(.01,.035,fw);c*=.95+.08*h21(floor(b));c*=1.-.4*k*(1.-step(.045,f.x)*step(.08,f.y));sp=.55;gl=60.;} // subway tile
  else if(m==4){c*=.8+.4*vn(q*60.)*nr+.2*(1.-nr);sp=0.;} // carpet and cloth
  else if(m==5){sp=.7;gl=50.;c*=.9+.15*vn(q*vec2(3.,40.));} // metal
  else if(m==6){e=c*(vM.y);c*=.2;}
  else if(m==7){vec2 b=q/vec2(.215,.0735),bw=max(abs(dFdx(b)),abs(dFdy(b)));b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float k=1.-smoothstep(.008,.03,fw);c*=mix(1.,.75+.45*h21(floor(b)),k);c=mix(c,vec3(.33,.3,.27),.6*(1.-smoothstep(.03,.09,fw)*.5)*(1.-(1.-strp(b.x,.06,bw.x))*(1.-strp(b.y,.14,bw.y))));sp=.03;}
  else if(m==8){float a=floor(uu/.055),r=h21(vec2(a,floor(vv/.36)));float t=fract(vv/.36);vec3 b=vec3(h11(a*1.7+3.),h11(a*2.3+1.),h11(a*3.1));c=mix(c*.35,mix(vec3(dot(b,vec3(.33))),b,.6)*.6,step(t,.55+.35*r)*step(.08,fract(uu/.055)));sp=.1;} // book spines / packed goods
  else if(m==9){vec2 b=q/vec2(.16,.24);float r=h21(floor(b));vec3 k=vec3(h11(r*9.),h11(r*17.),h11(r*29.));vec2 f=fract(b);c=mix(c*.3,k*.65+.05,step(.1,f.x)*step(f.y,.8));c=mix(c,vec3(.8),step(.3,f.y)*step(f.y,.5)*step(.25,f.x)*step(f.x,.85)*.6);sp=.25;} // boxed goods
  else if(m==10){c*=.85+.3*fbm(q*2.5);c*=1.-.2*nr*step(.97,vn(q*8.));sp=.05;} // raw concrete
  else if(m==11){c*=1.+.35*(fbm(q*vec2(1.3,1.6)+fbm(q*3.)*1.4)-.5)-.18*(1.-smoothstep(0.,.05,abs(fbm(q*1.1)-.5)));sp=.6;gl=70.;} // marble
  else c*=.97+.06*vn(q*3.);
  vec2 k=.5+.5*cos(6.28318*vL.xz);float pool=k.x*k.y;float up=N.y;float w=up>.5?1.:up<-.5?.55:.62+.12*N.x*N.x;
  float low=abs(up)<.5?smoothstep(-.1,1.1,2.9-vL.y+1.2*0.)*.35+.65:1.;
  float side=abs(up)<.5?mix(.75,1.15,smoothstep(3.2,.4,vL.y)*pool)*low:(.62+.6*pool);
  vec3 col=c*(w*side*1.12+.08);
  vec3 H=normalize(V+vec3(0.,1.,0.));float s2=pow(max(dot(N,H),0.),gl)*sp;if(up>.5){vec3 r=reflect(-V,N);s2+=sp*.35*pow(clamp(1.-max(dot(N,V),0.),0.,1.),4.);}
  col+=vec3(1.,.93,.82)*s2*(.3+.7*pool)*.55+e;
  gl_FragColor=vec4(col,N.y>.5?(m==2?.62:m==11?.4:m==1?.8:1.):1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
/** blossoms: a spray of broad petals and rose leaves, for the trees of Alfheim */
const roseTex=()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');let q=11;const r=()=>(q=(q*16807)%2147483647)/2147483647;const one=(x,y,a,l,k)=>{g.save();g.translate(x,y);g.rotate(a);const f=g.createLinearGradient(0,0,0,-k);f.addColorStop(0,`rgb(${l*.80|0},${l*.66|0},${l*.72|0})`);f.addColorStop(.6,`rgb(${l|0},${l|0},${l|0})`);f.addColorStop(1,`rgb(${Math.min(255,l*1.08)|0},${Math.min(255,l*1.12)|0},${Math.min(255,l*1.1)|0})`);g.fillStyle=f;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(k*.52,-k*.22,k*.40,-k*.80,0,-k);g.bezierCurveTo(-k*.40,-k*.80,-k*.52,-k*.22,0,0);g.fill();g.strokeStyle='rgba(120,60,90,.35)';g.lineWidth=1.4;g.beginPath();g.moveTo(0,0);g.lineTo(0,-k*.86);g.stroke();g.restore()};
 g.strokeStyle='rgb(74,50,44)';g.lineWidth=3;for(let t=0;t<6;t++){const a=t/6*6.283+r()*.4;g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.sin(a)*78,128-Math.cos(a)*78);g.stroke()}for(let t=0;t<17;t++){const a=t*2.4,d=t<6?82:t<13?52:12,x=128+Math.sin(a)*d*(.85+r()*.3),y=128-Math.cos(a)*d*(.85+r()*.3),l=120+r()*105,k=30+r()*13,n=5,b=r()*6;for(let i=0;i<n;i++)one(x,y,b+i/n*6.283+(r()-.5)*.3,l*(.86+r()*.2),k*(.85+r()*.3))}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};let RT_=null;
const leafTex=()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');let q=7;const r=()=>(q=(q*16807)%2147483647)/2147483647;
 const one=(x,y,a,l,k)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`rgb(${l*.96|0},${l|0},${l*.82|0})`;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(k*.42,-k*.5,0,-k);g.quadraticCurveTo(-k*.42,-k*.5,0,0);g.fill();g.strokeStyle=`rgba(255,255,220,.25)`;g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(0,-k*.85);g.stroke();g.restore()};
 for(let t=0;t<7;t++){const a0=t/7*6.283+r()*.5;let x=128,y=128,a=a0;g.strokeStyle='rgb(70,56,40)';g.lineWidth=2;for(let i=0;i<9;i++){const X=x+Math.sin(a)*12,Y=y-Math.cos(a)*12;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();x=X;y=Y;a+=(r()-.5)*.5;for(const s of[-1,1])one(x,y,a+s*(.7+r()*.6),95+r()*120,20+r()*13)}one(x,y,a,200,26)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
/** leaves. kp: how a crown gets lighter with distance: [full up to, how fast, the share that always stays, gone at]; without it as in the city */
const leafs=(kp,rose)=>patch(new T.MeshStandardMaterial({map:rose?RT_||=roseTex():leafTex(),vertexColors:true,alphaTest:.36,side:T.DoubleSide}),rose?'leafr':kp?'leafv':'leaf',{uniforms:kp?{uKp:{value:new T.Vector4(...kp)}}:{},vd:(kp?'uniform vec4 uKp;':'')+'attribute vec4 aC;uniform float uTime;uniform vec4 uWx;uniform vec2 uWd;',vc:`
 {/* far crowns: fewer cards, each of them bigger; see crown in lod.js */
  #ifdef USE_INSTANCING
  vec3 q0=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
  #else
  vec3 q0=modelMatrix[3].xyz;
  #endif
  ${kp?'float dq=distance(q0,cameraPosition),kp=clamp(pow(uKp.x/max(dq,uKp.x),uKp.y),uKp.z,1.),ks=pow(1./kp,.5);kp*=1.-smoothstep(uKp.w*.72,uKp.w,dq);transformed=aC.xyz+(transformed-aC.xyz)*(1.-smoothstep(kp*.80,kp+1e-4,aC.w+.002))*ks;':`float kp=clamp(56./max(distance(q0,cameraPosition),1.),.1,1.2);transformed=aC.xyz+(transformed-aC.xyz)*(1.-smoothstep(kp*.86,kp,aC.w))*pow(1./min(kp,1.),.46);`}}
 {float sw=sin(uTime*1.3+vWP.x*.35+vWP.z*.27)*.045+sin(uTime*3.7+vWP.x*1.7+position.y*2.)*.018;sw*=1.+3.*uWx.w;float lf=smoothstep(2.,8.,position.y);transformed.xz+=sw*lf;transformed.xz+=uWd*uWx.w*uWx.w*lf*(.75+.45*sin(uTime*2.1+vWP.x*.11+vWP.z*.09)+.12*sin(uTime*9.+vWP.x*2.+position.y*3.));}`,fc:`vec3 c=diffuseColor.rgb*2.9;gR=.75;vec3 V=normalize(vWP-cameraPosition);gE+=c*uMid*.16*(.25+uDay);gE+=c*${rose?'vec3(1.05,.80,.92)':'vec3(1.,1.05,.5)'}*uGlow*(.10*uDay+.3*pow(max(dot(V,uSun),0.),3.))*(1.-uNight*.7);gE+=c*vec3(1.,.62,.3)*.14*uNight*exp(-max(vWP.y-24.,0.)*.03);diffuseColor.rgb=c;`});
let LM;export const leaf=()=>LM||=leafs();export const leafOf=kp=>leafs(kp);/** the same with blossoms */export const roseOf=kp=>leafs(kp,true);
// light falling on a surface: multiplies what is already drawn, so pavement texture shows through
export const pool=new T.ShaderMaterial({uniforms:{...U},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,blendEquation:T.AddEquation,
 vertexShader:'varying vec2 vQ;varying vec3 vK;varying float vD;void main(){vQ=position.xz*2.;vK=instanceColor;vec4 w=instanceMatrix*vec4(position,1.);vD=distance(w.xyz,cameraPosition);/* a little nearer than the road, never so much that it covers the car standing on it */vec4 e=viewMatrix*w;e.xyz*=1.-min(.05+.0025*vD,.6)/max(vD,1.);gl_Position=projectionMatrix*e;}',
 fragmentShader:'uniform float uNight,uPool;varying vec2 vQ;varying vec3 vK;varying float vD;void main(){float r=length(vQ);float g=pow(clamp(1.-r,0.,1.),1.6);gl_FragColor=vec4(vK*(vK.r<0.?(1.-smoothstep(.62,1.,r)):g*uPool*uNight*uNight)*(1.-smoothstep(260.,420.,vD)),1.);}'});
export const paneMat=new T.MeshBasicMaterial({color:'#9fc4cf',transparent:true,opacity:.10,side:T.DoubleSide,depthWrite:false});
export const doorGlass=patch(new T.MeshStandardMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}),'dglass',{fc:`vec3 V=normalize(vWP-cameraPosition),N=normalize(vWN);if(dot(N,V)>0.)N=-N;float F=.06+.94*pow(1.-clamp(-dot(N,V),0.,1.),5.);gE=envCol(reflect(V,N),.4)*F;float far=smoothstep(26.,40.,distance(cameraPosition,vWP));gE+=far*mix(vec3(.03,.035,.04)*(.3+uDay),vec3(.9,.66,.4)*.5,uNight);diffuseColor=vec4(vec3(.02),mix(clamp(.16+F,0.,.9),1.,far));gR=.1;`});
export const steam=new T.ShaderMaterial({uniforms:{...U},transparent:true,depthWrite:false,vertexShader:`attribute vec4 aP;attribute float aK;varying vec2 vQ;varying float vA;varying vec3 vWP;uniform float uTime,uDetail;
 void main(){float t=fract(uTime*(.16+aP.w*.05)+aK);float s=mix(.35,2.5,t);vec3 b=aP.xyz+vec3(t*t*1.8+sin(uTime*.6+aK*9.)*.25*t,t*5.2,sin(aK*40.+uTime*.4)*.7*t);vA=smoothstep(0.,.12,t)*pow(1.-t,1.6)*smoothstep(150.,90.,distance(b,cameraPosition))*smoothstep(.6,2.5,distance(b,cameraPosition));vQ=position.xy*2.;float r=aK*20.+t*1.5;vec2 q=mat2(cos(r),-sin(r),sin(r),cos(r))*position.xy*s*1.6;
 vec4 v=viewMatrix*vec4(b,1.);v.xy+=q;vWP=b;gl_Position=vA<.004?vec4(9.,9.,9.,1.):projectionMatrix*v;}`,
 fragmentShader:`varying vec2 vQ;varying float vA;varying vec3 vWP;${COMMON}void main(){float r=length(vQ);float a=smoothstep(1.,.1,r)*(.35+.9*fbm(vQ*1.4+vWP.xz+uTime*.15))*vA*.42;vec3 c=mix(uHor,uMid,.4)*.75+vec3(.25)*uDay+vec3(1.,.66,.36)*.28*uNight;gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
export const ledMat=map=>patch(new T.MeshStandardMaterial({map}),'led',{fc:`vec3 c=diffuseColor.rgb;float D=distance(cameraPosition,vWP);float k=1.-smoothstep(14.,40.,D);vec2 g=vMapUv*vec2(1024.,1024.)*.5;c*=mix(1.,.55+.75*step(.25,fract(g.x))*step(.25,fract(g.y)),k);gE+=c*(.45+1.5*uNight)*(.97+.03*sin(uTime*9.));diffuseColor.rgb=vec3(.01);gR=.4;`});
export const signMat=map=>patch(new T.MeshStandardMaterial({map}),'sign',{fc:'gE+=diffuseColor.rgb*(.12+1.25*uNight);gR=.6;'});
/** the Moon's face: N its own axes, S the sun, M the baked picture */
export const MOON=/*glsl*/`vec3 moonLit(vec3 N,vec3 S,sampler2D M,float fw){vec2 uv=vec2((abs(N.x)+abs(N.z)<1e-6?0.:atan(N.z,N.x))/6.2831853+.5,1.-acos(clamp(N.y,-1.,1.))/3.1415927);vec4 t=textureGrad(M,uv,vec2(fw*.16,0.),vec2(0.,fw*.32));vec3 n=normalize(t.xyz*2.-1.);float l=max(dot(n,S),0.)*smoothstep(-.02,.06,dot(N,S));return vec3(1.,.975,.94)*(t.a*.4*(l*1.72+.006));}`;
export const sky=new T.ShaderMaterial({uniforms:moonU,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:/*glsl*/`varying vec3 vD;uniform float uDeck,uGlo,uFla,uWhi;uniform vec3 uMD,uSS;uniform sampler2D uMT;${COMMON}${MOON}void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);if(d.y>0.){vec2 p=d.xz/(d.y+.16);
  float s=fbm(vec2(p.x*.55+p.y*.35,p.y*2.1-p.x*.6)*1.5+vec2(uTime*.004,2.))+.35*fbm(p*3.5+5.)-.17;s+=uGlo*.5;float cl=smoothstep(.47-.06*uGlo,.86-.1*uGlo,s)*smoothstep(.01,.16,d.y)*(1.-uDeck);
  vec2 ls=normalize(uSun.xz+1e-4)*.16;float s2=fbm(vec2((p.x+ls.x)*.55+(p.y+ls.y)*.35,(p.y+ls.y)*2.1-(p.x+ls.x)*.6)*1.5+vec2(uTime*.004,2.))+.35*fbm((p+ls)*3.5+5.)-.17+uGlo*.5;float lt=clamp(.62+(s-s2)*2.6-cl*.18,0.25,1.25);vec3 cc=mix(uCloud*mix(.55,1.,lt)+uMid*.12*(1.-lt),uGlow*1.25,pow(max(dot(d,uSun),0.),4.)*.65*lt);if(uGlo>0.){float dk=fbm(p*.9+vec2(uTime*.02,-uTime*.013))*.7+.5*fbm(p*2.6-uTime*.03);cc=mix(cc,uCloud*(.18+2.*dk*dk),uGlo*.92);cc+=vec3(.5,.66,1.)*uFla*(.35+1.3*dk*dk);}c=mix(c,cc,cl*mix(.72,.985,uGlo));
  vec2 sc=vec2(ang(d.z,d.x)*150.,d.y*190.),si=floor(sc);float sr=h21(si);float st=step(.994,sr)*(1.-smoothstep(.02,.16,length(fract(sc)-.5)));c+=st*smoothstep(.92,1.,uNight)*(1.-cl)*(.15+.5*h21(si+3.));
  {float b=dot(d,uMD)*300.,q=b*b-(90000.-36.);if(q>0.&&b>0.){vec3 N=normalize(d*(b-sqrt(q))-uMD*300.);c+=moonLit(N,uSS,uMT,fwidth(N.x)+fwidth(N.y))*mix(.5,2.2,uNight)*(1.-cl*.75);}}
  float sd=dot(d,uSun);c+=(1.-smoothstep(.95,.99,uNight))*mix(uGlow,vec3(1.),.6)*smoothstep(.99962,.99985,sd)*mix(1.2,9.,uDay)*(1.-cl*.7);}
  if(uWhi>0.){vec3 w=normalize(vec3(d.x,.015,d.z));c=mix(c,skyCol(w)*(.94+.12*fbm(d.xz/(abs(d.y)+.5)*3.+uTime*.25)),uWhi*(.97-.25*max(d.y,0.)));}
  gl_FragColor=vec4(mix(c,uCloud*(.35+.65*uDay)+uMid*.2,uVeil),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});Object.assign(moonU,U);
export function applyPreset(a,b,t,L){
 const A=typeof a==='number'?PRESETS[a]:a,B=typeof b==='number'?PRESETS[b]:b;
 // Copy before applying storm tint. Never mutate the clock or realm palettes.
 const color=(dest,k)=>{dest.set(A[k]);if(A!==B)dest.lerp(SL.set(B[k]),t)};
 const n=k=>A[k]+(B[k]-A[k])*t;
 color(U.uZen.value,'zen');color(U.uMid.value,'mid');color(U.uHor.value,'hor');
 color(U.uGlow.value,'glow');color(U.uCloud.value,'cloud');
 U.uSun.value.copy(A.sun).lerp(B.sun,t).normalize();U.uNight.value=n('night');U.uLit.value=n('lit');
 U.uFog.value=n('fog');U.uDay.value=1-n('night');L.sun.intensity=n('si');color(L.sun.color,'sc');
 L.hemi.intensity=n('hemi');color(L.hemi.color,'hs');color(L.hemi.groundColor,'hg');
 return n('exp')*gloom(L)
}
const LU=c=>c.r*.3+c.g*.59+c.b*.11,SL=new T.Color();
/** clouds over the whole sky: colours go to slate, the sun fades, windows and lamps come on. fog: set by weather.js */
export const cloudy={fog:1};
function gloom(L){const g=U.uGlo.value;U.uFog.value*=cloudy.fog;L.hemi.base=L.hemi.intensity;if(g<=0)return 1;for(const [k,d] of[['uZen',.40],['uMid',.44],['uHor',.56],['uGlow',.22],['uCloud',.36]]){const c=U[k].value,l=LU(c)*d;c.lerp(SL.setRGB(l*.86,l*.99,l*1.14),g*.93)}const h=L.hemi.color,l=LU(h);h.lerp(SL.setRGB(l*.9,l,l*1.12),g*.8);L.hemi.intensity=L.hemi.base*=1-.34*g;L.sun.intensity*=1-.9*g;const N=U.uNight.value,q=Math.max(N,.34*g);U.uNight.value=q;U.uDay.value=1-q;U.uLit.value=Math.max(U.uLit.value,.4*g);return 1+.12*g}
