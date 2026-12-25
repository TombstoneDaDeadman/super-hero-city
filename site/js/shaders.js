// All materials. Everything is drawn by code: brick, stone, tar, glass and lit rooms are computed per pixel.
import * as T from 'three';
import {STY} from './plan.js';
const c3=h=>new T.Color(h),d3=(az,el)=>{const a=az*Math.PI/180,e=el*Math.PI/180;return new T.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))};
export const U={uZen:{value:c3('#000')},uMid:{value:c3('#000')},uHor:{value:c3('#000')},uGlow:{value:c3('#000')},uSun:{value:new T.Vector3(0,1,0)},uNight:{value:0},uLit:{value:0},uTime:{value:0},uFog:{value:.0004},uAct:{value:new Array(12).fill(-1)},uCloud:{value:c3('#fff')},uDetail:{value:1},uDay:{value:1},uPool:{value:1}};
export const PRESETS=[
 {name:'Midday',zen:'#1f58ad',mid:'#5b95d6',hor:'#b9d2e6',glow:'#fff0d0',cloud:'#ffffff',sun:d3(215,47),si:3.6,sc:'#fff0da',hemi:1.7,hs:'#a9c8ee',hg:'#8a7f72',night:0,lit:.10,exp:.92,fog:.00026},
 {name:'Violet dusk',zen:'#3459a8',mid:'#8a8cc9',hor:'#d8aeba',glow:'#ffb088',cloud:'#f3b3c4',sun:d3(243,13),si:1.9,sc:'#ffb58c',hemi:2.3,hs:'#a9b0dc',hg:'#94786f',night:.6,lit:.42,exp:1.05,fog:.00033},
 {name:'Red sunset',zen:'#202b55',mid:'#4f426b',hor:'#a8504a',glow:'#ff5226',cloud:'#5d4560',sun:d3(236,2.5),si:.55,sc:'#ff7a48',hemi:1.5,hs:'#7a76aa',hg:'#5a3f42',night:.9,lit:.58,exp:1.1,fog:.00034},
 {name:'Night',zen:'#040814',mid:'#0a1328',hor:'#232a45',glow:'#33304a',cloud:'#1a2036',sun:d3(150,42),si:.32,sc:'#9db6ff',hemi:1.0,hs:'#5a6ca4',hg:'#3a3238',night:1,lit:.5,exp:1.15,fog:.00036}];
const COMMON=/*glsl*/`
uniform vec3 uZen,uMid,uHor,uGlow,uSun,uCloud;uniform float uNight,uLit,uTime,uFog,uDetail,uDay;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 skyCol(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(uHor,uMid,smoothstep(0.,.24,h));c=mix(c,uZen,smoothstep(.14,.8,h));
 float az=max(dot(normalize(d.xz+1e-5),normalize(uSun.xz)),0.);c=mix(c,uGlow,pow(az,3.)*exp(-h*6.5)*.85*(1.-.8*uDay));c+=uGlow*pow(max(dot(d,uSun),0.),48.)*.35;return c;}
vec3 haze(vec3 c,vec3 p){vec3 d=p-cameraPosition;float L=length(d);float hc=clamp((cameraPosition.y-60.)/420.,0.,1.);float f=1.-exp(-pow(L*uFog*mix(1.,.5,hc),1.35)*exp(-max(p.y-30.,0.)*.0028));vec3 dn=d/max(L,.001);dn.y=max(dn.y*.5,.015);return mix(c,skyCol(normalize(dn)),clamp(f,0.,1.));}
float bw(float x,float w){return 1.-smoothstep(w,w+1.,x);} 
float line(float d,float w,float fw){return 1.-smoothstep(w-fw,w+fw,abs(d));}
`;
function patch(m,key,o){m.customProgramCacheKey=()=>key;m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,o.uniforms||{});
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;\n'+(o.vd||'')).replace('#include <begin_vertex>',`#include <begin_vertex>
   {vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;
   #ifdef USE_INSTANCING
   wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;
   #endif
   vWP=(modelMatrix*wp).xyz;vWN=normalize(mat3(modelMatrix)*wn);}`+(o.vc||''));
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;\n'+COMMON+(o.fd||'')+'\nfloat gR=.9,gM=0.;vec3 gE=vec3(0.),gN=vec3(0.);')
   .replace('#include <color_fragment>','#include <color_fragment>\n{'+o.fc+'}')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gN,0.)).xyz);')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;')
   .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=haze(clamp(gl_FragColor.rgb,0.,14.),vWP);')};return m}
const VA='attribute vec2 aM;varying vec2 vM;',VB='\nvM=aM;';
// ---- outdoor surfaces ----
export const outdoor=patch(new T.MeshStandardMaterial({vertexColors:true}),'outdoor',{vd:VA,vc:VB,fd:'varying vec2 vM;',fc:/*glsl*/`
 int m=int(vM.x+.5);vec3 c=diffuseColor.rgb;vec3 P=vWP;float D=distance(cameraPosition,P);float nr=1.-smoothstep(30.,90.,D);
 if(m==1){ // pavement: 5 ft concrete flags, scored joints, gum and stains
  vec2 q=P.xz/1.52;vec2 f=fract(q);float fw=max(fwidth(q.x),fwidth(q.y));float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
  float j=.6*(1.-smoothstep(.004,.005+fw*1.2,e))*(1.-smoothstep(.12,.5,fw));float t=h21(floor(q));
  c*=.86+.2*t*nr+.16*(fbm(P.xz*.35)-.5)+.22*nr*(vn(P.xz*9.)-.5);c*=1.-.45*j;c*=1.-.16*nr*smoothstep(.86,.9,vn(P.xz*5.7))*step(.5,h21(floor(P.xz*2.)));gR=.88;
 }else if(m==2){ // brick
  float u=abs(vWN.x)>.5?P.z:P.x;vec2 b=vec2(u/.21,P.y/.075);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float k=1.-smoothstep(12.,40.,D);
  c*=mix(1.,.8+.4*h21(floor(b)),k);c=mix(c,vec3(.32,.3,.27),k*(1.-step(.06,f.x)*step(.13,f.y))*.7);
 }else if(m==3){float n=fbm(P.xz*.12)*.6+vn(P.xz*1.7)*.25+vn(P.xz*14.)*.3*nr;c*=.55+n*.85;gR=1.;
 }else if(m==4){float n=fbm(P.xz*.4);c*=.75+.45*n+.25*nr*(vn(P.xz*22.)-.5);vec2 q=fract(P.xz/3.1);c*=1.-.25*step(q.x,.02);gR=.95;
 }else if(m==5){gR=.38;gM=.35;c*=.92+.12*vn(P.xy*3.+P.z);vec3 V=normalize(P-cameraPosition),R=reflect(V,normalize(vWN));gE+=skyCol(vec3(R.x,abs(R.y),R.z))*.22*pow(clamp(1.-abs(dot(V,vWN)),0.,1.),3.)*(R.y>0.?1.:.35);
 }else if(m==6){float u=abs(vWN.x)>.5?P.z:P.x;float k=floor(u*6.);c*=.75+.4*h11(k)+.2*nr*(vn(vec2(u*30.,P.y*2.))-.5);
 }else if(m==7){float n=vn(P.xz*2.3+P.y*1.9)*.6+vn(P.zy*7.+P.x)*.5;c*=.45+n*.95;gR=.95;vec3 V=normalize(cameraPosition-P);gE+=c*uGlow*.12*pow(max(dot(-V,uSun),0.),2.)*(1.-uNight);
 }else if(m==8){float n=fbm(P.xz*.3+P.y*.5);float s=vn(vec2(P.y*2.2+n*3.,P.x*.15+P.z*.12));c*=.5+.5*n+.35*s;gN=vec3(vn(P.xz*.9)-.5,0.,vn(P.zx*.9+7.)-.5)*.7;
 }else if(m==9){vec2 q=P.xz/vec2(.6,.3);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float k=1.-smoothstep(20.,60.,D);c*=.88+.22*h21(floor(q))*k;c*=1.-.4*k*(1.-step(.04,f.x)*step(.07,f.y));
 }else if(m==10){gE+=c*vM.y*(.05+uNight);c*=.4;
 }else if(m==11){vec3 V=normalize(P-cameraPosition),N=normalize(vWN),R=reflect(V,N);float F=.12+.88*pow(clamp(1.-abs(dot(V,N)),0.,1.),4.);gE+=skyCol(vec3(R.x,abs(R.y),R.z))*F*.8;c*=.35;gR=.1;
 }else if(m==12){float ph=mod(uTime,40.);bool aG=ph<17.,aY=ph>=17.&&ph<20.,sG=ph>=20.&&ph<37.,sY=ph>=37.;int k=int(vM.y+.5);bool on=k==1?(!aG&&!aY):k==2?aY:k==3?aG:k==4?(!sG&&!sY):k==5?sY:sG;gE+=on?c*3.:c*.05;c*=.2;
 }else if(m==13){gR=.32;gM=.1;vec3 V=normalize(P-cameraPosition),N=normalize(vWN),R=reflect(V,N);float F=.05+.6*pow(clamp(1.-abs(dot(V,N)),0.,1.),4.);gE+=skyCol(vec3(R.x,abs(R.y),R.z))*F*step(-.2,R.y);
 }else if(m==14){gE+=c*vM.y;c*=.3; // always lit
 }else{c*=.92+.16*fbm(P.xz*.6+P.y*.4);}
 if(m!=10&&m!=12&&m!=14)gE+=c*vec3(1.,.66,.36)*.26*uNight*uNight*max(vWN.y,.35)*exp(-max(P.y-24.,0.)*.03);
 diffuseColor.rgb=c;`});
export const parkMat=map=>patch(new T.MeshStandardMaterial({map}),'park',{fc:/*glsl*/`
 vec3 c=diffuseColor.rgb;vec3 P=vWP;float nr=1.-smoothstep(25.,90.,distance(cameraPosition,P));float gr=step(c.r*1.12,c.g);
 c*=.62+.55*fbm(P.xz*.11)+gr*.5*nr*(vn(P.xz*13.)-.35)+(1.-gr)*.2*nr*(vn(P.xz*7.)-.5);gR=1.;gE+=c*vec3(1.,.62,.3)*.05*uNight;diffuseColor.rgb=c;`});
// ---- streets: aged asphalt, patches, cracks, tyre wear, paint, manholes, lamp pools ----
export const road=patch(new T.MeshStandardMaterial({}),'road',{vd:'attribute vec4 aS;attribute float aT;varying vec4 vS;varying float vT;',vc:'\nvS=aS;vT=aT;',fd:'varying vec4 vS;varying float vT;',fc:/*glsl*/`
 vec3 P=vWP;float D=distance(cameraPosition,P);float nr=1.-smoothstep(25.,80.,D);float a=vS.x,s=vS.y,h=vS.z,L=vS.w;int t=int(vT+.5);float fw=max(fwidth(P.x),fwidth(P.z));
 float n=fbm(P.xz*.09),n2=fbm(P.xz*.6+9.);vec3 c=vec3(.066,.066,.07)*(.7+.75*n)+.018*(n2-.5);
 c*=1.+nr*.7*(vn(P.xz*34.)-.5)+nr*.35*step(.93,h21(floor(P.xz*55.)));                       // aggregate in the binder
 vec2 pc=floor(P.xz/vec2(5.3,8.1));float pr=h21(pc);vec2 pf=fract(P.xz/vec2(5.3,8.1));if(pr>.84){float e=step(.12,pf.x)*step(pf.x,.82)*step(.1,pf.y)*step(pf.y,.4+pr*.4);c=mix(c,vec3(.034,.034,.037)*(.9+.3*n2),e*.85);} // utility cuts
 float cr=abs(vn(P.xz*.33)+.5*vn(P.xz*.9)+.16*vn(P.xz*4.)+.05*vn(P.xz*15.)-.82);c=mix(c,vec3(.02),(1.-smoothstep(.002,.007+fw*.3,cr))*.6*smoothstep(.45,.6,vn(P.xz*.05+40.))*(1.-smoothstep(.05,.25,fw))); // sealed cracks
 float w=0.;bool av=t==0||t==3;
 if(t<=1||t==3){float al=min(s,L-s);
  if(h>7.){ // avenue
   float tr=abs(abs(fract(a/3.5)-.5)-.24);c*=1.-.16*(1.-smoothstep(.0,.11,tr));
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
 if(t<4){vec2 mc=vec2(a-(h>7.?1.75:.1),mod(s,31.)-15.);if(t==3)mc.x-=2.6;float r=length(mc);if(r<.46){c=vec3(.05,.047,.045)*(.7+.6*step(.5,fract(mc.x*7.))*step(.5,fract(mc.y*7.)));gM=.4;gR=.45;}else if(r<.6)c*=.6;}
 float gut=smoothstep(h-.7,h,abs(a));if(t!=1)c*=1.-.35*gut;
 float wet=smoothstep(.52,.74,fbm(P.xz*.045+3.))*.75+gut*.2;gR=mix(.88,.32,wet*max(uNight,.2));
 vec3 V=normalize(P-cameraPosition);float F=pow(clamp(1.-abs(V.y),0.,1.),5.);gE+=skyCol(vec3(V.x,abs(V.y)+.12,V.z))*F*(.1+.5*wet*uNight);
 if(t!=2){vec2 q=vec2(abs(a)-h-.8,(fract((s+2.)/22.)-.5)*22.);float g=1./(1.+dot(q,q)*.045);gE+=c*vec3(1.,.66,.34)*g*g*3.4*uNight*uNight;}
 gE+=c*vec3(1.,.62,.32)*.3*uNight*uNight;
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
 float near=1.-smoothstep(.03,.09,fw);vec3 c=base;bool masonry=s==0||s==7;gR=.86;
 float soot=fbm(vec2(u*.13+sd*40.,P.y*.05));
 // wall material
 if(masonry){vec2 b=vec2(u/.215,v/.0735);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float r=h21(floor(b)+floor(sd*99.));c*=mix(1.,.72+.5*r,near);float mo=1.-step(.055,f.x)*step(.14,f.y);if(s==0)c=mix(c,vec3(.36,.33,.29),mo*near*.6);
   c*=.86+.3*soot;if(s==7){c=mix(c,base*(.8+.3*vn(vU*3.)),.8);float jn=line(fract(v/.62)-.5,.012,fw/.62);c*=1.-.3*jn*near;}}
 else if(s==1||s==6){float r=floor(v/.92);vec2 b=vec2(u/1.5+.5*mod(r,2.),v/.92);vec2 f=fract(b);c*=mix(1.,.92+.14*h21(floor(b)+sd*77.),near);float mo=1.-step(.012,f.x)*step(.018,f.y);c*=1.-.35*mo*near;c*=.84+.32*soot;c*=1.+.12*near*(vn(vU*18.)-.5);}
 else if(s==2){c*=.93+.12*soot;c*=1.-.22*line(fract(u/bwm)-.5,.01,fw/bwm);gR=.55;}
 else if(s==4){c*=.9+.2*soot;gR=.6;}else{gR=.4;gM=.45;}
 c*=1.-.28*smoothstep(3.,0.,vC.z-v)*vn(vec2(u*1.7,v*.18)); // rain streaks under the parapet
 bool win=false;vec4 R=winR(s);
 if(fl==0||fl==3||fl==2){
  float cw=bwm,ch=fh;vec4 W=R;bool shop=fl!=0;if(shop){cw=fl==2?vC.y:bwm;ch=fl==2?vC.w:vC.w;W=fl==2?vec4(0.,1.,0.,1.):vec4(.06,.94,.13,.66);}
  vec2 cell=vec2(floor(u/cw),floor(v/ch)),f=vec2(u/cw,v/ch)-cell;vec2 e=fwv/vec2(cw,ch);
  float wx=smoothstep(W.x-e.x,W.x+e.x,f.x)*(1.-smoothstep(W.y-e.x,W.y+e.x,f.x)),wy=smoothstep(W.z-e.y,W.z+e.y,f.y)*(1.-smoothstep(W.w-e.y,W.w+e.y,f.y));
  float cov=(W.y-W.x)*(W.w-W.z);float far=smoothstep(.35,.9,max(e.x,e.y));float mask=mix(wx*wy,cov,far);if(fl==2)mask=1.;
  // relief around the windows
  if(!shop){
   if(s==0||s==7){float ln=step(W.x-.05,f.x)*step(f.x,W.y+.05)*(step(W.w,f.y)*step(f.y,W.w+.065)+step(W.z-.04,f.y)*step(f.y,W.z));c=mix(c,s==0?vec3(.42,.38,.32):base*1.25,ln*(1.-far));if(mod(cell.y,5.)==4.)c*=1.+.1*step(.9,f.y);}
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
   if(rev){wc=c*.5;}
   else{
    float grp=h21(vec2(cell.y,floor(sd*511.)+floor(cell.x/5.)));bool off=s==2||s==3||s==5||s==6;
    float lit=shop?step(.12,h11(sd*57.+cell.x*.0))*(.55+.45*uNight):step(1.-uLit*(off?1.05:.75),off?mix(grp,sdw,.35):sdw);
    vec3 lamp=mix(vec3(1.,.62,.27),vec3(1.,.82,.55),h11(sdw*91.));if(off)lamp=mix(vec3(1.,.74,.4),vec3(.82,.95,.92),step(.8,grp));if(shop)lamp=mix(vec3(1.,.72,.42),vec3(.95,.93,.85),h11(sd*17.));
    vec3 room;vec3 day=vec3(.05,.055,.06)*(uDay*1.6+.25);
    if(fw<.16*uDetail){room=roomBox(vec3(clamp(p2,vec2(0.),wh),0.),d,vec3(wh,shop?7.:4.2),sdw+sd,vec3(1.),lit,shop);}else room=mix(vec3(.42,.34,.26),vec3(.6,.52,.42),h11(sdw*13.))*(.75+.5*f.y);
    float bl=!shop&&!off?step(.45,h11(sdw*37.))*h11(sdw*71.)*.75:(s==2&&!shop?step(.6,h11(sdw*37.))*.4:0.);float by=(p2.y-lo.y)/(hi.y-lo.y);float blind=step(1.-bl,by);
    room=mix(room,vec3(.75,.68,.55)*(.8+.2*sin(p2.y*60.)*(1.-smoothstep(.012,.03,fw))),blind*.85);
    em=room*(day+lamp*lit*(shop?1.15:mix(.28,1.25,uNight))*(.55+.65*h11(sdw*23.)));
    // sky and street reflected in the pane, each pane tilted a hair
    vec3 rn=normalize(N+.018*vec3(sdw-.5,h11(sdw*5.)-.5,h11(sdw*9.)-.5));vec3 Rf=reflect(V,rn);float F=.07+.93*pow(clamp(1.-max(-dot(V,rn),0.),0.,1.),5.);if(s==3&&!shop)F=max(F,.34+.12*sdw);if((s==5||s==2)&&!shop)F=max(F,.14);if(shop)F=min(F,.5)*.7;
    vec3 rc=skyCol(vec3(Rf.x,abs(Rf.y)+.02,Rf.z));if(Rf.y<.08)rc*=mix(.25,1.,smoothstep(-.12,.08,Rf.y));float sk=vn(vec2(Rf.x/(abs(Rf.z)+.3)*7.+sd*9.,3.));if(s==3&&Rf.y<.16*sk+.05)rc*=.6;
    if(s==3)rc*=mix(vec3(1.),base*2.4+.25,.55);em=mix(em,rc,clamp(F,0.,1.));wc=vec3(.02);
    if(!shop&&fw<.12){float mu=0.;if(s==0||s==7||s==1){mu=line(p2.y-mix(lo.y,hi.y,.5),.035,fw);mu=max(mu,step(p2.x,lo.x+.05)+step(hi.x-.05,p2.x)+step(p2.y,lo.y+.06)+step(hi.y-.05,p2.y));}
      else if(s==4||s==6){mu=max(line(p2.x-mix(lo.x,hi.x,.5),.035,fw),line(p2.y-mix(lo.y,hi.y,.62),.035,fw));}else mu=step(p2.x,lo.x+.03);
      mu=clamp(mu,0.,1.);wc=mix(wc,s==5?vec3(.03):s==4?base*.35:vec3(.3,.29,.27)*(s==0?step(.5,h11(sd*3.))+.2:.6),mu);em*=1.-mu;}
   }
   if(shop&&fl==3){float g=step(.72,h11(sd*77.));if(g>.5&&!rev){float sl=.6+.4*step(.5,fract(v*9.));wc=vec3(.16,.17,.18)*sl;em*=0.;}} // steel shutter
   c=mix(c,wc,mask);gE+=em*mask;gR=mix(gR,.25,mask);gM*=1.-mask;
  }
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
  else if(m==7){vec2 b=q/vec2(.215,.0735);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float k=1.-smoothstep(.008,.03,fw);c*=mix(1.,.75+.45*h21(floor(b)),k);c=mix(c,vec3(.33,.3,.27),k*.6*(1.-step(.06,f.x)*step(.14,f.y)));sp=.03;}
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
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
const leafTex=()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');let q=7;const r=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<150;i++){const a=r()*6.3,d=Math.sqrt(r())*96,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,l=60+r()*150;g.fillStyle=`rgb(${l},${l},${l})`;g.save();g.translate(x,y);g.rotate(r()*6.3);g.beginPath();g.ellipse(0,0,17,8.5,0,0,7);g.fill();g.restore()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
let LM;export const leaf=()=>LM||=patch(new T.MeshStandardMaterial({map:leafTex(),vertexColors:true,alphaTest:.45,side:T.DoubleSide}),'leaf',{fc:`vec3 c=diffuseColor.rgb*2.5;gR=.8;vec3 V=normalize(vWP-cameraPosition);gE+=c*uGlow*.35*pow(max(dot(V,uSun),0.),2.)*(1.-uNight);gE+=c*vec3(1.,.62,.3)*.14*uNight;diffuseColor.rgb=c;`});
// light falling on a surface: multiplies what is already drawn, so pavement texture shows through
export const pool=new T.ShaderMaterial({uniforms:{...U},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,
 vertexShader:'varying vec2 vQ;varying vec3 vK;varying float vD;void main(){vQ=position.xz*2.;vK=instanceColor;vec4 w=instanceMatrix*vec4(position,1.);vD=distance(w.xyz,cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:'uniform float uNight,uPool;varying vec2 vQ;varying vec3 vK;varying float vD;void main(){float r=length(vQ);float g=pow(clamp(1.-r,0.,1.),1.6);gl_FragColor=vec4(vK*g*uPool*uNight*uNight*(1.-smoothstep(260.,420.,vD)),1.);}'});
export const paneMat=new T.MeshBasicMaterial({color:'#9fc4cf',transparent:true,opacity:.10,side:T.DoubleSide,depthWrite:false});
export const signMat=map=>patch(new T.MeshStandardMaterial({map}),'sign',{fc:'gE+=diffuseColor.rgb*(.12+1.25*uNight);gR=.6;'});
export const water=patch(new T.MeshStandardMaterial({color:'#0b1a22'}),'water',{fc:/*glsl*/`
 vec3 P=vWP;if(P.y<.5&&abs(P.x)<320.&&P.z>-900.&&P.z<855.)discard;vec3 V=normalize(P-cameraPosition);float D=distance(cameraPosition,P);float t=uTime;vec2 p=P.xz;float k=1./(1.+D*.006);
 vec2 g=vec2(vn(p*.11+t*.35)-vn(p*.11+vec2(1.3,0.)+t*.35),vn(p*.11+t*.35)-vn(p*.11+vec2(0.,1.3)+t*.35))*.5+k*vec2(vn(p*.6-t*.7)-vn(p*.6+vec2(.9,0.)-t*.7),vn(p*.6-t*.7)-vn(p*.6+vec2(0.,.9)-t*.7))*.5;
 g*=1./(1.+D*.0016);vec3 N=normalize(vec3(g.x*.3,1.,g.y*.3));vec3 R=reflect(V,N);R.y=abs(R.y);float F=.03+.97*pow(clamp(1.-max(-dot(V,N),0.),0.,1.),5.);vec3 c=skyCol(R);
 c+=uGlow*pow(max(dot(R,uSun),0.),180.)*2.5;gE=c*clamp(F,0.,.9)+vec3(.006,.018,.022)*(uDay+.25);
 float gl=smoothstep(.62,.9,vn(vec2(P.x*.05+P.z*.02,P.z*.012)))*vn(p*.35+t*.2);gE+=vec3(1.,.6,.25)*gl*.12*uNight;gR=1.;diffuseColor.rgb=vec3(.0);`});
export const sky=new T.ShaderMaterial({uniforms:{...U},side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:/*glsl*/`varying vec3 vD;${COMMON}void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);if(d.y>0.){vec2 p=d.xz/(d.y+.16);
  float s=fbm(vec2(p.x*.55+p.y*.35,p.y*2.1-p.x*.6)*1.5+vec2(uTime*.004,2.))+.35*fbm(p*3.5+5.)-.17;float cl=smoothstep(.47,.86,s)*smoothstep(.01,.16,d.y);
  vec3 cc=mix(uCloud,uGlow,pow(max(dot(d,uSun),0.),4.)*.6);c=mix(c,cc,cl*.72);
  float st=step(.9985,h21(floor(vec2(atan(d.z,d.x)*220.,d.y*260.))));c+=st*smoothstep(.92,1.,uNight)*(1.-cl)*h21(floor(d.xz*300.))*.8;
  float sd=dot(d,uSun);c+=mix(uGlow,vec3(1.),.6)*smoothstep(.99955,.9998,sd)*mix(1.2,9.,uDay)*(1.-cl*.7);}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
export function applyPreset(a,b,t,L){const A=PRESETS[a],B=PRESETS[b],m=(k)=>c3(A[k]).lerp(c3(B[k]),t),n=k=>A[k]+(B[k]-A[k])*t;U.uZen.value=m('zen');U.uMid.value=m('mid');U.uHor.value=m('hor');U.uGlow.value=m('glow');U.uCloud.value=m('cloud');
 U.uSun.value.copy(A.sun).lerp(B.sun,t).normalize();U.uNight.value=n('night');U.uLit.value=n('lit');U.uFog.value=n('fog');U.uDay.value=1-n('night');L.sun.intensity=n('si');L.sun.color=m('sc');L.hemi.intensity=n('hemi');L.hemi.color=m('hs');L.hemi.groundColor=m('hg');return n('exp')}
