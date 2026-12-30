// The surfaces of Muspelheim. One material draws every solid thing; the numbers are those of vana-kit.js (so that its tables, benches and barrels can stand here too), with slate (7),
// paving (14), basalt in columns (16) and black glass of the volcano (17). Everything is charcoal with a breath of violet; the only bright colour is that of the fire.
// Numbers from 32 up mean the same stuff inside a room.
import * as T from 'three';
import {U,COMMON,patch} from './shaders.js';
export const OX=19000; // a place of its own, far from the city and the other realms
/** uMask, one point per metre: red how close to paving, green rubble, blue how trodden, alpha where the glowing cracks may run. uLitM: the light of all fires on the ground, worked out once. uHgt: the ground */
export const A={uLp:{value:Array.from({length:8},()=>new T.Vector4())},uMask:{value:null},uLitM:{value:null},uHgt:{value:null},uBox:{value:new T.Vector4()},uHB:{value:new T.Vector4()}};
const LIT=/*glsl*/`uniform vec4 uBox,uHB;uniform sampler2D uHgt,uLitM;
 vec3 fireAt(vec3 P){vec3 o=vec3(0.);/* the glow out of the chasm */if(P.z>80.&&P.x<-50.&&P.x>-470.&&P.z<460.&&P.y<1.)o+=vec3(1.,.24,.035)*2.0*exp(-max(P.y+31.,0.)*.085)*smoothstep(-50.,-100.,P.x)*smoothstep(1.,-2.,P.y);vec2 q=(P.xz-uBox.xy)/uBox.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return o;float g=texture2D(uHgt,(P.xz-uHB.xy)/uHB.zw).r;return o+vec3(1.,.36,.075)*texture2D(uLitM,q).r*6.*exp(-max(P.y-g-1.2,0.)*.26)*(.95+.05*sin(uTime*5.+P.x*.4));}
`;
const FD=/*glsl*/`varying vec2 vM;uniform vec4 uLp[8];uniform sampler2D uMask;${LIT}
 vec3 envM(vec3 R){vec3 s=skyCol(vec3(R.x,abs(R.y)+.03,R.z));float t=.10+.10*vn(vec2(ang(R.z,R.x)*5.,1.));return mix(vec3(.05,.030,.030),s,smoothstep(t-.05,t+.05,R.y));}
 vec3 cells(vec2 p){vec2 i0=floor(p),f0=fract(p);float d1=9.;vec2 mr=vec2(0.),mg=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h21(i0+g),h21(i0+g+31.))*.8+.1;vec2 r=g+o-f0;float d=dot(r,r);if(d<d1){d1=d;mr=r;mg=i0+g;}}float eg=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h21(i0+g),h21(i0+g+31.))*.8+.1;vec2 r=g+o-f0;if(dot(r-mr,r-mr)>1e-4)eg=min(eg,dot(.5*(mr+r),normalize(r-mr)));}return vec3(eg,h21(mg+5.),sqrt(d1));}
 /* a face of rock seen from one side: colour, light and dark in the cracks, height. Basalt breaks upright */
 vec3 rockF(vec2 k,float mi,float nr){float a1=fbm(k*vec2(.30,.05)),b1=vn(k*vec2(2.1,.6)),cr=abs(vn(k*vec2(.70,.035)+7.)-.5),cb=abs(vn(k*vec2(.10,.36)+3.)-.5);return vec3(a1*.8+.3*(b1-.35)*mi,(1.-.72*mi*(1.-smoothstep(0.,.07,cr)))*(1.-.35*mi*(1.-smoothstep(0.,.03,cb))),mi*(a1*.6+smoothstep(0.,.10,cr)*.34+smoothstep(0.,.06,cb)*.12)+nr*b1*.05);}
 /* molten stone, h 0..1 */vec3 hot(float h){return h<=0.?vec3(0.):mix(mix(vec3(.10,.010,.0),vec3(2.0,.30,.02),smoothstep(0.,.5,h)),vec3(5.2,2.1,.42),smoothstep(.45,1.,h));}
`;
const FC=/*glsl*/`
 vec3 P=vWP-vec3(${OX}.,0.,0.),N=normalize(vWN);float D=distance(cameraPosition,vWP),nr=1.-smoothstep(16.,60.,D),mi=1.-smoothstep(110.,380.,D);int m=int(vM.x+.5);bool ins=m>31;if(ins)m-=32;float e=vM.y;vec3 c=diffuseColor.rgb;float hh=0.,sh=0.;bool fl=abs(N.y)>.7;
 vec3 TT=normalize(vec3(N.z+1e-5,0.,-N.x));float u=dot(P,TT),v=P.y;vec2 q=fl?P.xz:vec2(u,v);float fw=max(max(fwidth(q.x),fwidth(q.y)),1e-5);vec3 V=normalize(vWP-cameraPosition);
 if(m==0||m==1){ // the plain; 1: the far country
  vec4 K=m==0?texture2D(uMask,(P.xz-uBox.xy)/uBox.zw):vec4(0.,.3,0.,.7);float n1=fbm(P.xz*.045),n2=fbm(P.xz*.27+7.),n3=mix(.5,vn(P.xz*2.7)*.6+vn(P.xz*7.3)*.4,.15+.85*mi),n4=vn(P.xz*23.);vec2 ax=vec2(abs(N.x),abs(N.z))+1e-4;ax*=ax*ax;ax/=ax.x+ax.y;
  float sN=N.y+(n3-.5)*.08+(n2-.5)*.08,st=1.-smoothstep(m==1?.84:.74,m==1?.95:.86,sN);
  /* great slabs of cooled stone, and thin cracks between them where the fire shows here and there */
  vec2 w=P.xz+vec2(vn(P.xz*.35)-.5,vn(P.xz*.35+9.)-.5)*3.4+vec2(vn(P.xz*1.7)-.5,vn(P.xz*1.7+5.)-.5)*.55;vec3 s1=cells(w/11.5),gr=mix(vec3(.050,.041,.046),vec3(.122,.101,.108),clamp(n1*.55+n2*.55+(s1.y-.5)*.34,0.,1.));
  gr*=.68+.36*n3+.30*nr*(n4-.5);float e1=s1.x*11.5,wd=.035+.05*n2,fa=m==0?1.-smoothstep(.12,.9,fw):0.;float ck=(1.-smoothstep(wd,wd+.07+fw*1.3,e1))*fa,cv=smoothstep(0.,1.1,e1);
  /* finer cracks inside the slabs */float c2=abs(vn(w*.42+31.)+.4*vn(w*1.1)-.72),f2=(1.-smoothstep(.006,.022+fw*.5,c2))*mi*.55*smoothstep(.4,.6,vn(P.xz*.06+3.));gr*=(1.-.88*ck)*(1.-.5*f2)*(.86+.14*cv);
  hh=nr*(n3*.035+n4*.010)+mi*(n2*.06+.09*smoothstep(0.,.5,e1)-.03*f2);
  if(m==0){float hw=smoothstep(.56,.76,vn(P.xz*.021+17.)*.65+vn(P.xz*.055+3.)*.45)*K.a*(1.-st);if(hw>.01){float bre=.75+.25*sin(uTime*.7+P.x*.11+P.z*.07),fa2=1.-smoothstep(.6,3.5,fw),lw=wd*.9+fw*.55;float ln=(1.-smoothstep(lw*.35,lw,e1))*fa2*min(1.,wd*2.2/lw);gE+=hot(ln*(.55+.5*n3)*bre)*hw+vec3(.55,.075,.008)*exp(-e1*2.6)*hw*.30*bre*mix(.55,1.,uNight);}}
  gr=mix(gr,vec3(.13,.108,.108)*(.55+.8*n3),K.b*.5);
  if(m==1){/* streams of fire on the slopes far away */gr*=.6;float fc=1.-smoothstep(0.,.030,abs(vn(P.xz*.0045+vec2(0.,fbm(P.xz*.004)*2.))-.5));gE+=vec3(1.5,.24,.02)*fc*smoothstep(.60,.78,vn(P.xz*.0014+4.))*smoothstep(20.,90.,P.y)*.8;}
  vec3 rf=vec3(0.);if(st>.01){if(ax.x>.03)rf+=ax.x*rockF(P.zy,mi,nr);if(ax.y>.03)rf+=ax.y*rockF(P.xy+vec2(40.,0.),mi,nr);}vec3 rc=(m==1?.5:1.)*mix(vec3(.042,.034,.042),vec3(.168,.140,.154),rf.x)*rf.y;c=mix(gr,rc,st);hh=mix(hh,rf.z,st);gR=.93;
  if(m==0){float rd=(.5-K.r)*4.,rk=1.-smoothstep(-.06,.06,rd+(n3-.5)*.10);if(rk>0.){/* the ways: broad flags, worn pale by heavy feet */vec2 cp=P.xz-vec2(150.,38.);vec3 sc=cells((P.xz+.22*vec2(vn(P.xz*.9)-.5,vn(P.xz*.9+9.)-.5))*.50);float jn=1.-smoothstep(.010,.030+fw*.7,sc.x);vec3 sl=mix(vec3(.118,.100,.098),vec3(.205,.176,.168),sc.y)*(.70+.42*n3+.26*(n2-.4));sl*=1.-.30*smoothstep(.5,.75,vn(P.xz*.3+4.));c=mix(c,mix(sl,vec3(.035,.026,.026),jn*mix(.4,.9,mi)),rk);hh=mix(hh,mi*smoothstep(0.,.16,sc.x)*.045+nr*(vn(P.xz*9.)*.010+n4*.004),rk);gR=.86;gE*=1.-rk;}}
 }else if(m==2||m==16){ // boulders, shards; 16: columns
  vec3 aw=abs(N);aw*=aw*aw;aw/=aw.x+aw.y+aw.z;float n=0.,r=0.,cr=0.;for(int i=0;i<3;i++){float w=i==0?aw.x:i==1?aw.y:aw.z;if(w<.04)continue;vec2 s=i==0?P.zy:i==1?P.xz:P.xy;n+=w*fbm(s*vec2(.75,m==16&&i!=1?.18:.75));r+=w*(vn(s*4.3)*.6+vn(s*11.)*.4);cr+=w*abs(vn(s*vec2(.62,m==16&&i!=1?.20:.75)+9.)+.35*vn(s*2.1)-.66);}
  c=vec3(.150,.126,.138)*(.46+.66*n+.42*(r-.5));if(m==16)c*=mix(.80,1.02,smoothstep(.5,.9,N.y))*(.82+.36*h21(floor(vec2(e*91.,e*37.))));c*=1.-.6*mi*(1.-smoothstep(.0,.030+fw,cr));if(m==16&&!fl){float b=v*.42+e*7.;c*=1.-.45*mi*(1.-smoothstep(.0,.05+fw,abs(fract(b+.12*vn(q*1.3))-.5)))*step(.35,h11(floor(b)+e*13.));}hh=nr*(r*.03+vn(q*27.)*.004)+mi*(n*.10+smoothstep(0.,.06,cr)*.03);gR=.84;sh=.35;
 }else if(m==3||m==14){ // hewn masonry; 14: floors, stairs
  float ch=m==14?1.5:1.05,w0=m==14?2.1:1.9;float r=floor(q.y/ch),w=w0*(.8+.6*h11(r*1.7));vec2 b=vec2(q.x/w+h11(r)*5.,q.y/ch),i=floor(b),f=fract(b);float a=1.-smoothstep(.06,.40,fw),t=h21(i+2.),rg=vn(q*5.3+t*9.)*.05,ed=min(min(f.x,1.-f.x)*w,min(f.y,1.-f.y)*ch);
  c=(m==14?vec3(.140,.120,.117):vec3(.150,.127,.134))*mix(1.,.70+.55*t,a)*(.72+.50*fbm(q*1.1));float j=1.-smoothstep(.010,.055+fw,ed-rg*.4);c=mix(c,vec3(.022,.016,.018),j*a*.88);c*=1.-.35*mi*(1.-smoothstep(0.,.02+fw,abs(vn(q*.8+t*7.)-.5)))*step(.6,t);hh=a*smoothstep(0.,.09+rg,ed)*.050+nr*(vn(q*9.)*.012+vn(q*23.)*.004);gR=.86;sh=m==14?.2:.3;
 }else if(m==4){vec3 aP=abs(N);vec2 w=aP.y>.6?P.xz:aP.x>aP.z?P.zy:vec2(u,v);if(e>.5)w=w.yx;float k=floor(w.y/.34),a=1.-smoothstep(.05,.2,fw),f=fract(w.y/.34);float g1=vn(vec2(w.x*1.3+h11(k)*30.,w.y*24.))*.6+vn(vec2(w.x*4.5,w.y*70.))*.4;c*=mix(1.,.66+.60*h11(k*3.1),a)*(.62+.72*g1*nr+.36*(1.-nr));hh=a*(smoothstep(0.,.10,min(f,1.-f))*.014+g1*.006*nr);c*=1.-.6*a*(1.-smoothstep(.02,.08+fw*3.,min(f,1.-f)));gR=.84;
 }else if(m==5){float g1=vn(q*vec2(9.,1.1)+e*17.)*.5+vn(q*vec2(1.3,13.)+e*9.)*.5;c*=.60+.95*mix(.55,g1,nr*.85+.15)+.14*(vn(q*31.)-.5)*nr;hh=nr*g1*.014;gR=.80;
 }else if(m==7){ // slabs of slate, wide as a table
  float sl=max(length(N.xz),.25);vec2 w=vec2(u,v/sl);float ch=1.0,r=floor(w.y/ch),f=fract(w.y/ch),x=w.x/1.15+.5*mod(r,2.)+h11(r)*.3,i=floor(x),fx=fract(x);float a=1.-smoothstep(.10,.5,fw),t=h21(vec2(i,r)),lo=smoothstep(0.,.10+.05*t,f);c=vec3(.058,.056,.072)*mix(1.,.66+.62*t,a)*(.78+.45*fbm(P.xz*.3+v*.2));c*=mix(1.,(.45+.55*lo)*(1.-.55*(1.-smoothstep(.02,.05+fw,min(fx,1.-fx)))),a);hh=a*smoothstep(0.,.05+1.5*fw,min(fx,1.-fx))*smoothstep(0.,.05+1.5*fw,min(f,1.-f))*((1.-f)*.08+t*.02)+nr*vn(w*vec2(9.,3.))*.008;gR=.82;gE+=envM(reflect(V,N))*vec3(.05);
 }else if(m==10){ // tall windows with fire behind them. e: how bright
  float g=.62+.55*vn(vec2(u*1.3,v*.55-uTime*.55))+.25*vn(vec2(u*4.,v*1.7-uTime*1.4)),w=.93+.07*sin(uTime*3.1+P.x*.7+P.z*.9);gE+=mix(vec3(1.25,.19,.015),vec3(2.9,.88,.11),smoothstep(.55,1.15,g))*e*w*mix(.85,1.15,uNight);c=vec3(.05,.02,.01);gR=.4;
 }else if(m==11){c*=.55+.6*vn(q*vec2(40.,18.));gR=.85;
 }else if(m==12){c*=.70+.35*fbm(q*vec2(1.3,.6))+nr*.16*(vn(q*60.)-.5);hh=nr*vn(q*48.)*.003;gR=.95;
 }else if(m==13||m==15){float n=vn(q*2.7)*.6+vn(q*8.)*.4;c=(m==13?vec3(.29,.155,.075):vec3(.070,.062,.066))*(.6+.7*n);gM=.7;gR=.40+.2*n;gE+=envM(reflect(V,N))*c*.8;hh=nr*vn(q*9.)*.006;
 }else if(m==17){ // the black glass that the fortress is grown from: long upright faces, fire deep in the seams
  float k=q.x*.55,a=vn(vec2(k*1.7,v*.045)),b=vn(vec2(k*5.,v*.12+3.)),cr=abs(vn(vec2(k*.9+4.,v*.03))-.5);c=vec3(.050,.043,.056)*(.5+.65*a+.35*b);c*=1.-.6*mi*(1.-smoothstep(0.,.05,cr));hh=mi*(a*.22+b*.05+smoothstep(0.,.07,cr)*.15);gR=.36+.25*b;float F=pow(1.-max(dot(-V,N),0.),4.);gE+=envM(reflect(V,N))*(.03+.30*F);
 }else if(m==18){float s=vn(vec2(u*34.,v*9.+vn(q*3.)*4.)),n=fbm(q*1.7);c*=.5+.6*s*nr+.3*(1.-nr);c*=.8+.4*n;hh=nr*s*.012;gR=.95;
 }else if(m==20){ // embers and molten metal. e: how hot
  float n=fbm(P.xz*1.7+v*1.3-uTime*.05),k=smoothstep(.28,.70,n+.10*sin(uTime*1.7+P.x*2.));gE+=hot(k*.95)*e;c=vec3(.03,.02,.02);gR=.9;
 }else if(m==21){ // the cone of the volcano: ribs of ash and slag that run down it. e: how high up
  float a=c.r*6.2832,n=fbm(vec2(a*26.,e*7.)),n2=fbm(vec2(a*71.,e*19.));c=mix(vec3(.026,.020,.025),vec3(.098,.078,.086),n*.8+n2*.5)*(.6+.5*smoothstep(.2,.6,n2));gE+=vec3(1.3,.20,.018)*smoothstep(.90,1.0,e)*(.6+n);gR=.95;
 }else c*=.85+.3*vn(q*13.);
 vec3 base=c;if(ins){gIns=1.;c*=.40;if(m==17)c*=vec3(.42,.48,.75);base=c/.40;}
 {vec3 lp=vec3(0.);if(ins||D<34.)for(int i=0;i<8;i++){float w=uLp[i].w;if(w<=0.)continue;vec3 l=uLp[i].xyz-P;float d2=dot(l,l);if(d2>900.)continue;float k=w*(.2+max(dot(N,l)/sqrt(d2+.01),0.))/(1.+d2*.075);lp+=vec3(1.,.42,.12)*k*(1.-smoothstep(400.,900.,d2));}lp/=1.+.42*lp.r;gE+=base*lp*(ins?.95:.42);if(!ins)gE+=base*fireAt(P)*(.45+.55*max(N.y,.25))*mix(.9,1.2,uNight);else gE+=base*vec3(.17,.075,.035);}
 /* the light of the eruption from the north-west */if(!ins)gE+=base*vec3(1.,.32,.10)*max(dot(N,normalize(vec3(-.42,.25,-.87))),0.)*(.02+.40*uNight)*(.85+.15*sin(uTime*1.9)*sin(uTime*.77));
 {float ff=1.-smoothstep(.02,.11,fw*.5);vec3 dx=dFdx(vWP),dy=dFdy(vWP),r1=cross(dy,N),r2=cross(N,dx);float dt=dot(dx,r1);vec3 g=(dt<0.?-1.:1.)*(dFdx(hh)*r1+dFdy(hh)*r2)/max(abs(dt),1e-9);float gl=length(g);if(gl>1.1)g*=1.1/gl;gN-=g*max(ff,m==16||m==1||m==0?.45:0.);}
 if(sh>0.&&!ins)gE+=envM(reflect(V,N))*(.012+.16*pow(1.-max(dot(-V,N),0.),4.))*sh;
 gW=0.;diffuseColor.rgb=c;`;
/* no sun reaches into rooms */const dim=m=>{const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('gFar=farSh(vWP,normalize(vWN));','gFar=gIns>.5?0.:farSh(vWP,normalize(vWN));')};return m};
export const solidMat=dim(patch(new T.MeshStandardMaterial({vertexColors:true}),'muSolid',{uniforms:A,vd:'attribute vec2 aM;varying vec2 vM;uniform float uTime;',vc:`
 vM=aM;
 #ifdef USE_INSTANCING
 if(aM.x>15.5&&aM.x<16.5)vM.y=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);
 #endif
 {int mt=int(aM.x+.5);if(mt==12&&aM.y>0.){float s=aM.y*aM.y,t=uTime*1.3+vWP.x*.7+vWP.z*.9;transformed+=vec3(sin(t+vWP.y*1.4)*.10+.03,0.,cos(t*.83+vWP.y*1.1)*.08)*s;}}`,fd:'float gIns=0.;'+FD,fc:FC}));
/** fire that flows. aF: across and along in metres, how close to the bank (1: at it), metres a second. Dark skin floats on it where it is slow */
export const lavaMat=patch(new T.MeshStandardMaterial({color:'#120604'}),'waterMusp',{uniforms:A,vd:'attribute vec4 aF;varying vec4 vF;',vc:'vF=aF;',fd:'varying vec4 vF;',fc:/*glsl*/`
 float D=distance(cameraPosition,vWP),sp=vF.w,t=uTime*sp;vec2 p=vec2(vF.x,vF.y-t);float fast=smoothstep(2.,7.,sp);vec2 k=mix(vec2(.42,.30)*mix(.55,1.,smoothstep(.6,1.2,sp)),vec2(.75,.075),fast);vec2 w=vec2(vn(p*k*1.3+uTime*.05),vn(p*k*1.3+7.-uTime*.04))-.5;float a=fbm(p*k+w*1.1),b=vn(p*k*4.1+w*2.),r=1.-abs(a*2.-1.);
 float h=.40+.75*(r-.66)+.20*(b-.5)+.30*fast-.30*smoothstep(.55,1.,vF.z);float th=.13*(b-.5)+.12*vF.z+.22*(vn(p*.045+3.)-.5);float cr=smoothstep(.43,.53,a+th)*(1.-.72*fast);float rim=smoothstep(.39,.46,a+th)*(1.-cr)*.35;h=clamp(h+rim-cr*(.62+.25*b),0.,1.);
 gE=mix(mix(vec3(.10,.010,.0),vec3(1.55,.20,.012),smoothstep(0.,.42,h)),vec3(3.6,1.15,.13),smoothstep(.40,.95,h));gE*=mix(1.,.80,uDay);diffuseColor.rgb=mix(vec3(.02),vec3(.055,.040,.042),cr);gR=.9;gW=0.;gN=vec3(b-.5,0.,a-.5)*cr*.6;`});
const TM='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** the sky: storm clouds torn open in one place, where a cold light falls through in shafts; red underneath over the volcano */
export const sky=new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:/*glsl*/`varying vec3 vD;uniform float uGlo,uFla;${COMMON}
 float cl(vec2 p,float t){vec2 w=vec2(fbm(p*.5+t),fbm(p*.5+7.-t));return fbm(p*vec2(.70,1.15)+w*1.5+t)+.32*fbm(p*3.1+w*2.4+t*1.6)-.16;}
 void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);float t=uTime*.006;if(d.y>0.){vec2 p=d.xz/(d.y+.17);float s=cl(p,t),s2=cl(p+vec2(-.12,.16),t);float k=smoothstep(.24,.52,s)*smoothstep(-.02,.10,d.y);float lt=clamp(.55+(s-s2)*3.6-(s-.5)*.9,.05,1.5);
   vec3 cc=mix(uZen*.42,uCloud,lt*lt*.62);
   /* the fire under the clouds */vec3 vo=normalize(vec3(-.36,.0,-.93));float az=max(dot(normalize(vec3(d.x,0.,d.z)+1e-5),vo),0.);float rd=pow(az,22.)*exp(-d.y*2.4);cc+=vec3(.62,.115,.022)*rd*(.15+1.25*lt*lt)*mix(.55,.95,uNight)*(.92+.08*sin(uTime*1.7));
   c=mix(c,cc,k*.94);
   /* where the light breaks through */vec3 o=normalize(vec3(.20,.42,-1.));vec3 q=d-o*dot(d,o);float r2=dot(q*vec3(.75,1.7,1.),q*vec3(.75,1.7,1.));float g2=exp(-r2*34.)*max(sign(dot(d,o)),0.),hole=1.-smoothstep(.30,.47,s-g2*.10);c+=uGlow*vec3(.88,.96,1.08)*g2*(.07+1.7*hole*hole*hole)*uDay;
   {/* shafts */float dy=o.y-d.y,x=(d.x/max(-d.z,.15)-o.x/(-o.z))/(.30+max(dy,0.)*1.7);if(d.z<-.1&&dy>0.&&abs(x)<1.){float b=vn(vec2(x*7.+3.,uTime*.05))*.6+vn(vec2(x*17.,uTime*.07+4.))*.4;c+=uGlow*vec3(.86,.95,1.1)*.17*uDay*smoothstep(.36,.75,b)*(1.-x*x)*smoothstep(0.,.10,dy)*smoothstep(.45,.10,dy);}}}
  c+=vec3(1.,.55,.3)*uFla*.4;if(d.y<0.)c=mix(c,skyCol(vec3(d.x,.02,d.z)),.7);gl_FragColor=vec4(c,1.);${TM}}`});
/** the smoke of the volcano (big) and of the furnaces: each cloud turns to the viewer, rises, grows, and is lit from below while it is young. instanceMatrix: place; size, height of the column, drift */
export const smokeMat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:'attribute float aT;varying vec2 vQ;varying float vA,vS,vT;varying vec3 vP;uniform float uTime;void main(){float H=instanceMatrix[1].y,sz=instanceMatrix[0].x,dr=instanceMatrix[2].z,big=step(100.,H);float t=fract(aT+uTime*mix(.055,.010,big));float r=fract(aT*7.31);vec3 b=instanceMatrix[3].xyz+vec3(dr*t*t+(r-.5)*sz*2.2*t,H*pow(t,.72),(fract(aT*13.7)-.5)*sz*2.*t);float s=sz*(.55+t*mix(3.,2.3,big));vQ=position.xy*2.;float a=aT*20.+t*mix(1.4,.9,big),c=cos(a),n=sin(a);vec4 w=modelMatrix*vec4(b,1.);vP=w.xyz;vec4 v=viewMatrix*w;v.xy+=mat2(c,n,-n,c)*position.xy*s;vT=t;vA=smoothstep(0.,.05,t)*pow(max(1.-t,0.),mix(1.3,.7,big))*mix(.55,1.,big);vS=aT;gl_Position=projectionMatrix*v;}',fragmentShader:/*glsl*/`varying vec2 vQ;varying float vA,vS,vT;varying vec3 vP;${COMMON}
 void main(){float r=length(vQ);if(r>1.||vA<.004)discard;float f=fbm(vQ*1.9+vS*40.),g=fbm(vQ*1.9+vS*40.+vec2(.16,-.22));float a=smoothstep(1.,.35,r+(.5-f)*.7)*vA;if(a<.004)discard;float lt=clamp(.5+(f-g)*2.6,0.,1.);vec3 c=mix(vec3(.018,.014,.018),vec3(.125,.102,.112),lt)*(.45+.75*uDay)+vec3(1.7,.24,.025)*pow(max(1.-vT*2.3,0.),2.5)*(.10+1.1*(1.-lt));gl_FragColor=vec4(mix(c,haze(c,vP),.25),a);${TM}}`});
/** the fountain in the crater: lumps of fire thrown up that fall back. aS: four chances each */
export const spoutMat=new T.ShaderMaterial({uniforms:{uTime:U.uTime,uPx:{value:700}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute vec4 aS;uniform float uTime,uPx;varying float vA;void main(){float T0=mix(5.,10.,aS.w),t=fract(uTime/T0+aS.x)*T0;float a=aS.y*6.2832,k=aS.z*aS.z;vec3 p=position+vec3(cos(a)*k*24.*t,mix(24.,58.,aS.w)*t-5.4*t*t,sin(a)*k*24.*t);vec4 v=modelViewMatrix*vec4(p,1.);float q=t/T0;vA=smoothstep(0.,.05,q)*(1.-q*q);gl_PointSize=clamp(uPx*mix(1.6,5.,fract(aS.z*7.))/max(-v.z,1.),1.2,9.);gl_Position=projectionMatrix*v;}',fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(4.2,1.35,.18)*vA*smoothstep(.5,.1,d),1.);${TM}}`});
/** sparks and flakes of ash that drift about the viewer */
export const emberMat=new T.ShaderMaterial({uniforms:{uTime:U.uTime,uC:{value:new T.Vector3()},uPx:{value:700}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'uniform vec3 uC;uniform float uTime,uPx;varying float vA;void main(){vec3 B=vec3(60.,26.,60.);float s=fract(position.x*7.13+position.z*3.7);vec3 p=position*B+vec3(uTime*(.5+s)+sin(uTime*.7+s*40.)*1.1,uTime*(.35+.8*s),cos(uTime*.6+s*31.)*1.1);p=mod(p-uC,B)-B*.5+uC;vec4 v=modelViewMatrix*vec4(p,1.);float k=.5+.5*sin(uTime*(2.+3.*s)+s*50.);vA=smoothstep(29.,16.,-v.z)*smoothstep(.8,3.,-v.z)*(.25+.75*k);gl_PointSize=clamp(uPx*(.014+.022*s)/max(-v.z,.1),1.,6.);gl_Position=projectionMatrix*v;}',fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(2.6,.75,.10)*vA*smoothstep(.5,.0,d),1.);${TM}}`});
export {fireMat} from './asgard-mat.js';
