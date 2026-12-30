// The surfaces of Vanaheim. One material draws every solid thing: meadow and road, stone, cliff, carved timber, thatch, bark, straw, wicker, cloth.
// Material numbers from 32 up mean the same stuff inside a room, where neither moss nor sky gets in. For bark and carvings the vertex colour is not a colour
// but the place on the surface: along, across, shade.
import * as T from 'three';
import {U,COMMON,patch} from './shaders.js';
export const OX=9600; // far to the side of the city, of Asgard and of Jotunheim, so that nothing solid of them can ever meet
/** uMask: what grows where, one point per metre (red: road, green: wheat, blue: shade of the woods, alpha: grass); uHgt: height of the ground */
export const A={uLp:{value:Array.from({length:10},()=>new T.Vector4())},uMask:{value:null},uHgt:{value:null},uBox:{value:new T.Vector4()},uHB:{value:new T.Vector4()}};
const FD=/*glsl*/`varying vec2 vM;uniform vec4 uLp[10],uBox;uniform sampler2D uMask;
 vec3 envV(vec3 R){vec3 s=skyCol(vec3(R.x,abs(R.y)+.03,R.z));float t=.10+.10*vn(vec2(ang(R.z,R.x)*5.,1.));return mix(vec3(.030,.055,.022)*(.35+uDay),s,smoothstep(t-.05,t+.05,R.y));}
 vec3 cells(vec2 p){vec2 i0=floor(p),f0=fract(p);float d1=9.;vec2 mr=vec2(0.),mg=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h21(i0+g),h21(i0+g+31.))*.8+.1;vec2 r=g+o-f0;float d=dot(r,r);if(d<d1){d1=d;mr=r;mg=i0+g;}}float eg=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h21(i0+g),h21(i0+g+31.))*.8+.1;vec2 r=g+o-f0;if(dot(r-mr,r-mr)>1e-4)eg=min(eg,dot(.5*(mr+r),normalize(r-mr)));}return vec3(eg,h21(mg+5.),sqrt(d1));}
 /* three strands that pass over and under each other; x along, y from -1 to 1 */
 float knot(vec2 p){float best=-2.,h=0.;for(int i=0;i<3;i++){float t=6.2832*(p.x/1.7+float(i)/3.),y=sin(t)*.50,s=cos(t)*.50*6.2832/1.7*.55;float d=abs(p.y-y)/sqrt(1.+s*s)/.17;if(d<1.){float z=sin(t*2.)*.5,q=sqrt(1.-d*d);if(z+q*.3>best){best=z+q*.3;h=q*(.75+.25*z);}}}return max(h,smoothstep(.80,.86,abs(p.y))*.8);}
`;
const FC=/*glsl*/`
 vec3 P=vWP-vec3(${OX}.,0.,0.),N=normalize(vWN);float D=distance(cameraPosition,vWP),nr=1.-smoothstep(16.,60.,D),mi=1.-smoothstep(110.,380.,D);int m=int(vM.x+.5);bool ins=m>31;if(ins)m-=32;float e=vM.y;vec3 c=diffuseColor.rgb;float hh=0.;bool fl=abs(N.y)>.7;
 vec3 TT=normalize(vec3(N.z+1e-5,0.,-N.x));float u=dot(P,TT),v=P.y;vec2 q=fl?P.xz:vec2(u,v);float fw=max(max(fwidth(q.x),fwidth(q.y)),1e-5);vec3 V=normalize(vWP-cameraPosition);float moss=0.;
 if(m==0||m==1){ // meadow, road, field, forest floor: the mask says what it is. 1: the far hills, where the woods are only a pattern
  vec4 K=texture2D(uMask,(P.xz-uBox.xy)/uBox.zw);float n1=fbm(P.xz*.055),n2=fbm(P.xz*.31+7.),n3=vn(P.xz*2.7)*.6+vn(P.xz*7.3)*.4,n4=vn(P.xz*vec2(23.,23.));
  vec3 gr=mix(vec3(.095,.185,.022),vec3(.225,.315,.040),smoothstep(.25,.72,n1*.55+n2*.45));gr=mix(gr,vec3(.34,.33,.075),.42*smoothstep(.56,.82,vn(P.xz*.13+31.)*.65+vn(P.xz*.31+11.)*.35));gr*=.66+.40*n3+.30*nr*(n4-.5);
  if(m==1){float f=smoothstep(.36,.56,fbm(P.xz*.0055+v*.002)+.12*(vn(P.xz*.05)-.5));vec2 tp=P.xz*.115;vec3 w=cells(tp);vec3 wd=mix(vec3(.020,.050,.016),vec3(.075,.140,.028),w.y*.7+.3*vn(P.xz*.011))*(1.25-1.15*w.z)*(.75+.5*n2);c=mix(gr*vec3(.80,.86,.8),wd,f);hh=f*(.8-w.z)*2.2;gR=1.;}
  else{
   vec3 fo=mix(vec3(.085,.062,.030),vec3(.060,.095,.022),smoothstep(.35,.62,n2+.2*n3-.1));gr=mix(gr,fo*(.7+.6*n3),K.b*.85);
   float st=smoothstep(.80,.66,N.y);gr=mix(gr,mix(vec3(.16,.115,.07),vec3(.15,.145,.14),n2)*(.6+.7*n3),st*.8);
   /* the road: beaten earth, wheel tracks, flat stones sunk into it, grass that eats into its edge */
   float rd=(.5-K.r)*4.,re=rd+(n2-.5)*1.3+(n3-.5)*.55,rk=1.-smoothstep(-.18,.30,re);
   float ww=smoothstep(.55,.35,e);c=gr;hh=nr*(n3*.05+n4*.012)+mi*n2*.06;
   if(rk>0.||ww>0.){vec3 er=mix(vec3(.265,.150,.078),vec3(.41,.255,.142),n2*.75+.35*n3-.05);er*=.80+.34*vn(P.xz*vec2(5.1,5.1)+3.)+nr*.22*(vn(P.xz*31.)-.5);float peb=step(.90,h21(floor(P.xz*7.)))*nr*(1.-smoothstep(.15,.34,length(fract(P.xz*7.)-.5)));er=mix(er,vec3(.42,.37,.31),peb*.7);
   vec3 sc=cells(P.xz*vec2(1.15,1.5)+vec2(n2,n3)*.25);float sw=step(.86-.28*smoothstep(.45,.75,vn(P.xz*.16+5.)),sc.y)*smoothstep(-.1,-.7,rd)*(1.-smoothstep(.27,.40,sc.z+.10*(n3-.5)));vec3 sl=vec3(.36,.335,.30)*(.72+.5*n3+.3*(sc.y-.8));er=mix(er,sl,sw);
   /* the edge of the water: pebbles and mud */
   c=mix(gr,er,rk);hh=nr*(n3*.05+n4*.012)*(1.-rk*.5)+rk*(sw*.035+nr*(peb*.012+vn(P.xz*9.)*.02))+mi*n2*.06;
   c=mix(c,mix(vec3(.17,.135,.09),vec3(.33,.30,.255),step(.45,sc.y)*smoothstep(.02,.14,sc.x))*(.6+.6*n3),ww);}
   /* the field: straw-gold earth between the stalks, in rows */
   float fk=smoothstep(.35,.65,K.g+(n3-.5)*.25);if(fk>0.){vec3 fe=mix(vec3(.30,.20,.07),vec3(.50,.35,.12),.5*n3+.5*vn(P.xz*vec2(9.,1.3)));c=mix(c,fe,fk);}
   gR=mix(.95,.55,ww);
  }
 }else if(m==2){ // field stone and boulders: grey with a breath of violet, lichen, dark clefts
  vec3 aw=abs(N);aw*=aw*aw;aw/=aw.x+aw.y+aw.z;float n=0.,r=0.,cr=0.;for(int i=0;i<3;i++){float w=i==0?aw.x:i==1?aw.y:aw.z;if(w<.04)continue;vec2 s=i==0?P.zy:i==1?P.xz:P.xy;n+=w*fbm(s*.75);r+=w*(vn(s*4.3)*.6+vn(s*11.)*.4);cr+=w*abs(vn(s*vec2(.62,.75)+9.)+.35*vn(s*2.1)-.66);}q=P.xz+P.y*vec2(.57,.43);c*=.58+.55*n+.32*(r-.5);c=mix(c,c*vec3(1.10,.98,1.08),smoothstep(.4,.7,vn(q*.4+3.)));c*=1.-.45*mi*(1.-smoothstep(.0,.035+fw,cr));
  c=mix(c,vec3(.42,.43,.30),smoothstep(.66,.78,vn(q*2.6+20.)+.2*r)*.40*mi);hh=nr*(r*.03+vn(q*27.)*.004)+mi*(n*.10+smoothstep(0.,.06,cr)*.03);gR=.88;moss=ins?0.:.85;
 }else if(m==3){ // masonry of cut stone, laid dry, moss in the joints
  float ch=.52,w0=.95;float r=floor(q.y/ch),w=w0*(.8+.6*h11(r*1.7));vec2 b=vec2(q.x/w+h11(r)*5.,q.y/ch),i=floor(b),f=fract(b);float a=1.-smoothstep(.06,.30,fw),t=h21(i+2.),rg=vn(q*5.3+t*9.)*.05,ed=min(min(f.x,1.-f.x)*w,min(f.y,1.-f.y)*ch);
  c*=mix(1.,.70+.52*t,a)*(.78+.4*fbm(q*1.3));c=mix(c,c*vec3(1.12,1.0,.88),a*step(.6,h21(i+9.)));float j=1.-smoothstep(.008,.045+fw,ed-rg*.4);c=mix(c,mix(vec3(.035,.032,.028),vec3(.07,.11,.02),smoothstep(.45,.6,vn(q*1.7))),j*a*.85);hh=a*smoothstep(0.,.08+rg,ed)*.045+nr*(vn(q*9.)*.012+vn(q*23.)*.004);gR=.88;moss=ins?0.:.7;
 }else if(m==4){ // timber. e 0: the boards run along the longest side, 1: across it
  vec3 aP=abs(N);vec2 w=aP.y>.6?P.xz:aP.x>aP.z?P.zy:vec2(u,v);if(aP.y<=.6&&aP.x>.25&&aP.z>.25)w=vec2(u,v);if(e>.5)w=w.yx;float k=floor(w.y/.24),a=1.-smoothstep(.04,.16,fw),f=fract(w.y/.24);float g1=vn(vec2(w.x*1.3+h11(k)*30.,w.y*24.))*.6+vn(vec2(w.x*4.5,w.y*70.))*.4;c*=mix(1.,.76+.40*h11(k*3.1),a)*(.72+.55*g1*nr+.28*(1.-nr));hh=a*(smoothstep(0.,.10,min(f,1.-f))*.010+g1*.005*nr);c*=1.-.45*a*(1.-smoothstep(.02,.07+fw*3.,min(f,1.-f)));gR=.78;moss=.0;
 }else if(m==5){ // beams and posts, one piece of wood each, oiled dark; the grain follows the beam as well as it can
  float up_=step(.75,abs(dFdy(v))/(abs(dFdy(v))+abs(dFdy(u))+1e-6));float g1=vn(vec2(q.x*2.1,q.y*2.1)*vec2(9.,1.1)+e*17.)*.5+vn(q*vec2(1.3,13.)+e*9.)*.5;c*=(.66+.62*mix(.55,g1,nr*.85+.15)+.12*(vn(q*31.)-.5)*nr)*vec3(1.16,1.02,.84);hh=nr*g1*.012;gR=.68;gE+=envV(reflect(V,N))*vec3(.012,.010,.007);
 }else if(m==6){ // carved boards: three strands woven along them, gold rubbed into the high parts. colour: along, across, shade
  vec2 k=vec2(c.r,c.g);float s=c.b,a=1.-smoothstep(.10,.5,fwidth(k.x)),h=knot(k)*a,g1=vn(vec2(k.x*3.,k.y*14.));vec3 wd=vec3(.135,.062,.030)*(.7+.6*g1);c=mix(wd*.55,wd*1.25,mix(.6,h,a));c=mix(c,vec3(.52,.32,.10),e*smoothstep(.55,.95,h)*.65);c*=s;hh=h*.035;gR=mix(.70,.42,e*h);gM=e*h*.5;
 }else if(m==7){ // thatch: strands of straw that run down the slope, laid in courses with ragged ends
  float sl=max(length(N.xz),.25);vec2 w=vec2(u,v/sl);float cs=1.15,wv=.16*(vn(vec2(w.x*1.3,1.))-.5)+.10*(vn(vec2(w.x*7.,3.))-.5);float r=w.y/cs+wv,i=floor(r),f=fract(r);float s1=vn(vec2(w.x*19.+i*7.,w.y*1.6)),s2=vn(vec2(w.x*57.+i*3.,w.y*3.1)),s3=vn(vec2(w.x*3.1,w.y*.55+i));
  c*=mix(1.,.52+.55*s1+.42*s2,nr*.75+.25*mi)*(.80+.38*s3);c=mix(c,c*vec3(.62,.60,.50),smoothstep(.55,.85,fbm(P.xz*.45+v*.2))*.7);float lo=smoothstep(0.,.16,f);c*=mix(1.,.58+.42*lo,mi);c=mix(c,c*vec3(1.18,1.1,.95),(1.-smoothstep(.1,.5,f))*lo*.6);hh=mi*(1.-f)*.05+nr*(s1*.030+s2*.014);gR=.95;gE+=c*uGlow*.05*uDay;moss=.30;
 }else if(m==8){ // bark: deep furrows that run along the limb and flow into each other. colour: along, round, shade
  vec2 k=vec2(c.g*1.,c.r);float s=c.b,wv=vn(vec2(k.y*.35,k.x*.8))*1.6+vn(vec2(k.y*.9+4.,k.x*2.))*.5;float r1=abs(fract(k.x*1.55+wv)-.5)*2.,r2=vn(vec2(k.x*13.+wv*4.,k.y*2.1)),r3=vn(vec2(k.x*37.,k.y*7.));float rr=smoothstep(.04,.55,r1)*(.6+.5*r2);
  float ma=mi;c=mix(vec3(.078,.050,.032),vec3(.225,.150,.098),mix(.55,clamp(rr*.85+.25*r3-.05,0.,1.),ma));c=mix(c,vec3(.27,.235,.20),.35*smoothstep(.6,.8,vn(k*vec2(.9,.5)+9.)));c*=s*(.8+.35*vn(k*vec2(.5,.4)));hh=ma*(rr*.085+r2*.02)+nr*r3*.008;gR=.92;moss=1.1;
 }else if(m==9){ // cut straw, sheaves, haystacks: strands everywhere
  float s1=vn(vec2(u*27.,v*2.3+u*2.)),s2=vn(vec2(u*66.+v*9.,v*5.)),s3=vn(q*vec2(3.7,2.3));c*=mix(.95,.40+.62*s1+.48*s2,nr*.8+.2)*(.8+.4*s3);hh=nr*(s1*.03+s2*.015);gR=.95;gE+=c*uGlow*.06*uDay;
 }else if(m==10){gE+=c*e*(.90+.10*sin(uTime*9.+P.x*4.+P.z*3.));c*=.15;
 }else if(m==11){ // wicker
  float w0=.055,r=floor(q.y/w0),f=fract(q.y/w0),x=q.x/.11+.5*mod(r,2.),a=1.-smoothstep(.02,.06,fw);float o=.5+.5*cos(6.2832*x);c*=mix(.8,(.45+.75*sqrt(max(0.,1.-pow(f*2.-1.,2.))))*(.62+.55*o),a)*(.85+.3*h11(r*3.3));hh=a*(sqrt(max(0.,1.-pow(f*2.-1.,2.)))*.012+o*.010);gR=.85;
 }else if(m==12){ // woven cloth; e>0 on banners: how loose it hangs
  c*=.78+.30*fbm(q*vec2(1.3,.6))+nr*.16*(vn(q*vec2(60.,60.))-.5);hh=nr*vn(q*48.)*.003;gR=.93;gE+=c*uHor*.06;
 }else if(m==13){ // gold and yellow bronze
  float n=vn(q*5.);c*=.75+.4*n;gM=.85;gR=.34;gE+=envV(reflect(V,N))*c*.5;
 }else if(m==14){ // the lattice in the gables: laths of green wood over dark
  vec2 k=vec2(q.x+q.y,q.x-q.y)/.36;vec2 f=abs(fract(k)-.5);vec2 af=fwidth(k);float a=1.-smoothstep(.3,.9,max(af.x,af.y));float l=max(smoothstep(.27,.31,f.x),smoothstep(.27,.31,f.y));float tp=step(f.y,f.x);c=mix(c*.55,mix(c*.10,c*(.75+.45*vn(q*vec2(7.,7.))),l),a);c*=1.-.25*a*l*tp;hh=a*l*.03;gR=.75;
 }else if(m==15){ // iron
  float n=vn(q*2.7)*.6+vn(q*8.)*.4;c*=.7+.5*n;gM=.7;gR=.45+.2*n;gE+=envV(reflect(V,N))*c*.4;hh=nr*vn(q*9.)*.006;
 }else if(m==16){ // cliff: tall grey faces, broken along steps, green on every ledge
  u=P.x+P.z*.55;q=vec2(u,v);
  float n=fbm(q*vec2(.11,.05)+N.xz),n2=fbm(q*vec2(.62,.21)),r=vn(q*vec2(2.1,.9));float cr=abs(vn(vec2(u*.33,v*.07)+7.)-.5),cb=abs(vn(vec2(u*.10,v*.31)+3.)-.5);c*=.50+.62*n+.45*(n2-.4)+.18*(r-.5);c=mix(c,c*vec3(1.12,1.0,.86),smoothstep(.45,.7,vn(q*.07+2.))*.7);c*=.86+.30*smoothstep(.3,.7,vn(vec2(u*.9,v*.16)));c*=1.-.5*mi*(1.-smoothstep(0.,.05,cr))-.35*mi*(1.-smoothstep(0.,.04,cb));hh=mi*(n2*.5+smoothstep(0.,.09,cr)*.25+smoothstep(0.,.07,cb)*.2)+nr*r*.08;gR=.93;
  float g=smoothstep(.42,.72,N.y+.45*(vn(P.xz*.22+v*.1)-.5)+.25*(vn(q*1.1)-.5));c=mix(c,mix(vec3(.080,.150,.022),vec3(.19,.26,.04),n2)*(.7+.5*r),g);
 }else if(m==17){ // a small window: horn panes, warm behind them
  vec2 p=q/vec2(.21,.24);float a=1.-smoothstep(.05,.3,fw);vec2 f=abs(fract(p)-.5);float b=max(smoothstep(.40,.44,f.x),smoothstep(.40,.44,f.y))*a;gE+=vec3(1.,.55,.20)*e*(.55+.5*h21(floor(p)))*(1.-b)*mix(.42,1.3,uNight);c=mix(vec3(.10,.07,.035),vec3(.05,.03,.018),b);gR=.35;
 }else if(m==18){ // fur, leather, bedding
  float s=vn(vec2(u*34.,v*9.+vn(q*3.)*4.)),n=fbm(q*1.7);c*=.5+.6*s*nr+.3*(1.-nr);c*=.8+.4*n;hh=nr*s*.012;gR=.95;
 }else if(m==19){ // fruit and vegetables, clay
  float n=vn(q*13.);c*=.85+.3*n;gR=.42;gE+=envV(reflect(V,N))*.05;
 }else{ // coals
  float n=fbm(P.xz*4.3+v*3.+uTime*.05),k=smoothstep(.30,.72,n+.10*sin(uTime*1.7+P.x*2.));gE+=mix(vec3(.35,.02,.0),vec3(2.9,1.05,.22),k)*e;c=vec3(.02);gR=.9;}
 // moss lies on what looks up, thicker in the shade
 if(moss>0.&&!ins){float g=smoothstep(.52,.86,N.y+.55*(fbm(P.xz*.9+v*.6)-.42)+.18*(vn(q*7.)-.5))*smoothstep(.30,.62,moss*(.45+.75*vn(P.xz*.45+v*.2)));vec3 mc=mix(vec3(.075,.105,.012),vec3(.23,.27,.03),vn(q*3.1)*.6+.4*vn(q*17.));c=mix(c,mc*(.75+.5*nr*vn(q*29.)),g*.92);hh+=g*(.02+nr*vn(q*21.)*.012);gR=mix(gR,1.,g);}
 vec3 base=c;if(ins){gIns=1.;c*=.50;if(m!=10&&m!=17&&m!=20)gE*=.35;}
 vec3 lp=vec3(0.);for(int i=0;i<10;i++){float w=abs(uLp[i].w);if(w<=0.)continue;vec3 l=uLp[i].xyz-P;float d2=dot(l,l);if(d2>400.)continue;lp+=vec3(1.,.52,.18)*w*(.2+max(dot(N,l)/sqrt(d2+.01),0.))/(1.+d2*.16);}
 lp/=1.+.55*lp.r;gE+=base*lp*(.12+1.0*max(ins?.30+.65*uNight:0.,uNight));
 {float ff=1.-smoothstep(.02,.11,fw*.5);vec3 dx=dFdx(vWP),dy=dFdy(vWP),r1=cross(dy,N),r2=cross(N,dx);float dt=dot(dx,r1);vec3 g=(dt<0.?-1.:1.)*(dFdx(hh)*r1+dFdy(hh)*r2)/max(abs(dt),1e-9);float gl=length(g);if(gl>1.1)g*=1.1/gl;gN-=g*max(ff,m==16||m==1?.55:0.);}
 diffuseColor.rgb=c;`;
const mk=(key,side)=>patch(new T.MeshStandardMaterial({vertexColors:true,side}),key,{uniforms:A,vd:'attribute vec2 aM;varying vec2 vM;uniform float uTime;',vc:`
 vM=aM;{int mt=int(aM.x+.5);if(mt==12&&aM.y>0.){float s=aM.y*aM.y,t=uTime*1.5+vWP.x*.7+vWP.z*.9;transformed+=vec3(sin(t+vWP.y*1.4)*.10+.05,0.,cos(t*.83+vWP.y*1.1)*.08)*s;}}`,fd:'float gIns=0.;'+FD,fc:FC});
/* the sun does not reach into rooms */const dim=m=>{const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('gFar=farSh(vWP,normalize(vWN));','gFar=gIns>.5?0.:farSh(vWP,normalize(vWN));')};return m};
export const solidMat=dim(mk('vaSolid',T.FrontSide)),clothMat=dim(mk('vaCloth',T.DoubleSide));

// ---- what grows ----
/** grass, flowers and stalks. Every tuft has its place in a square that travels with the viewer; the mask says whether anything grows there and how high.
 A_: the mask and heights of the realm it grows in (Alfheim uses it too). kind 0: grass, 1: poppies, 2: seed heads; box: how wide the square is; in: where the ring begins, for the coarser one further out */
export const turf=(kind,box,inner=0,A_=A)=>patch(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),'vaTurf',{uniforms:{uMask:A_.uMask,uHgt:A_.uHgt,uBox:A_.uBox,uHB:A_.uHB,uC:turfC,uK:{value:new T.Vector4(kind,box,inner,0)}},vd:/*glsl*/`attribute vec4 aO;attribute float aH;uniform sampler2D uMask,uHgt;uniform vec4 uBox,uHB,uK;uniform vec2 uC;uniform float uTime;varying vec3 vT;
 float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`,vc:/*glsl*/`
 {vec2 q=mod(aO.xy*uK.y-uC,uK.y)-uK.y*.5,p=q+uC;float L=length(q),R=uK.y*.5;vec4 K=texture2D(uMask,(p-uBox.xy)/uBox.zw);float g=texture2D(uHgt,(p-uHB.xy)/uHB.zw).r;
  float n=nz(p*.16),n2=nz(p*.55+9.),s=smoothstep(.25,.8,K.a+(aO.z-.5)*.35)*(1.-smoothstep(.45,.7,K.r+(aO.w-.5)*.3))*(1.-smoothstep(.2,.5,K.g))*(1.-smoothstep(R*.42,R,L))*(uK.z>0.?smoothstep(uK.z*.35,uK.z*1.05,L):1.);
  if(uK.x<.5)s*=(.55+.85*n*n2+.55*aO.w)*mix(1.,.55,K.b);else if(uK.x<1.5)s*=step(.60,nz(p*.11+40.)+.25*(aO.w-.5))*step(K.b,.4)*(.8+.5*aO.w);else s*=smoothstep(1.2,3.5,L)*step(.52,nz(p*.09+70.)+.3*(aO.w-.5))*step(K.b,.5)*(.75+.5*aO.w);
  float a=aO.z*6.283,ca=cos(a),sa=sin(a);vec3 w=vec3(position.x*ca+position.z*sa,position.y,position.z*ca-position.x*sa)*s;float bend=aH*aH*s;float wv=sin(uTime*1.7+p.x*.33+p.y*.21)*.5+sin(uTime*3.1+p.x*1.3-p.y*.7)*.22+.35*nz(p*.07+uTime*.35);w.xz+=vec2(.22,-.10)*wv*bend;
  transformed=s<.06?vec3(p.x,-50.,p.y):vec3(p.x+w.x,g-.03+w.y,p.y+w.z);vWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=vec3(0.,1.,0.);
  vT=vec3(aH,.75+.5*n2,smoothstep(.56,.82,nz(p*.13*2.+31.)));}`,fd:'uniform vec4 uK;varying vec3 vT;',fc:/*glsl*/`
 vec3 c=diffuseColor.rgb;if(uK.x<.5){c*=vT.y;c=mix(c,vec3(.42,.40,.10),vT.z*.35*vT.x);c*=mix(.34,1.12,smoothstep(0.,.75,vT.x));}vec3 V=normalize(vWP-cameraPosition);gE+=c*uGlow*(.05*uDay+.35*pow(max(dot(V,uSun),0.),3.))*vT.x*(1.-uNight);gR=.9;gN=vec3(0.,gl_FrontFacing?3.:5.,0.);diffuseColor.rgb=c;`});
export const turfC={value:new T.Vector2()};
/** wheat: standing stalks that sway together, as waves over the field */
export const cropMat=patch(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),'vaCrop',{uniforms:{},vd:'attribute vec3 aS;uniform float uTime;varying float vH_;',vc:`
 #ifdef USE_INSTANCING
 if(aS.z>0.){/* far off there are fewer stalks, each of them wider */float k=clamp(1.-(distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz,cameraPosition)-15.)*.028,.44,1.);transformed.xz=aS.xy+(transformed.xz-aS.xy)*(1.-smoothstep(k*.8,k,aS.z))*(1.+1.5*(1.-k));}
 #endif
 {float h=position.y;float w=sin(uTime*1.25+vWP.x*.34+vWP.z*.17)*.6+sin(uTime*2.3+vWP.x*.9-vWP.z*.5)*.25;transformed.xz+=vec2(.13,-.06)*w*h*h;vH_=h;}`,fd:'varying float vH_;',fc:`vec3 c=diffuseColor.rgb;c*=mix(.32,.98,smoothstep(.05,.95,vH_))*(.86+.28*vn(vWP.xz*.5));vec3 V=normalize(vWP-cameraPosition);gE+=c*uGlow*(.06*uDay+.32*pow(max(dot(V,uSun),0.),3.))*smoothstep(.2,1.,vH_);gR=.9;gN=vec3(0.,gl_FrontFacing?2.2:4.2,0.);diffuseColor.rgb=c;`});

// ---- water ----
/** river and lake. aW: along the stream in metres, across it, 1 in the river and 0 in the lake, foam */
/** ox: where the realm stands; A_: its ground */
export const waterOf=(ox,A_,key='vaWater')=>patch(new T.MeshStandardMaterial({color:'#ffffff',transparent:true,depthWrite:false}),key,{uniforms:{uHgt:A_.uHgt,uHB:A_.uHB},vd:'attribute vec4 aW;varying vec4 vW;',vc:'\nvW=aW;',fd:`varying vec4 vW;uniform sampler2D uHgt;uniform vec4 uHB;vec3 envV(vec3 R){vec3 s=skyCol(vec3(R.x,abs(R.y)+.03,R.z));float t=.13+.09*vn(vec2(ang(R.z,R.x)*5.,1.));return mix(vec3(.030,.060,.022)*(.35+uDay),s,smoothstep(t-.06,t+.06,R.y));}
 float rip(vec2 p,vec2 s,float k){float t=uTime;float l=vn(p*.55+vec2(t*.32,t*.21))*.5+vn(p*1.5+vec2(-t*.5,t*.34))*.30+vn(p*4.1+vec2(t*.8,-t*.6))*.13;float r=vn(vec2(s.y*1.1,s.x*.38-t*1.35))*.5+vn(vec2(s.y*2.7+3.,s.x*.9-t*2.6))*.32+vn(vec2(s.y*6.,s.x*2.2-t*4.4))*.16;return mix(l,r,k);}`,fc:/*glsl*/`
 vec3 P=vWP-vec3(${ox}.,0.,0.);float D=distance(cameraPosition,vWP),k=clamp(vW.z,0.,1.);vec2 s=vW.xy;float g=texture2D(uHgt,(P.xz-uHB.xy)/uHB.zw).r,dp=max(P.y-g,0.),e=.07;float a=rip(P.xz,s,k),b=rip(P.xz+vec2(e,0.),s+vec2(0.,e),k),d=rip(P.xz+vec2(0.,e),s+vec2(e,0.),k);
 float fa=1./(1.+D*.022),fo=vW.w;vec2 sl=vec2(a-b,a-d)/e*mix(.055,.12+.25*fo,k)*fa;vec3 N=normalize(vec3(sl.x,1.,sl.y)),V=normalize(vWP-cameraPosition);if(vWN.y<.97)N=normalize(N+vWN*.8);
 float F=.03+.97*pow(clamp(1.-max(dot(-V,N),0.),0.,1.),5.);vec3 deep=mix(vec3(.030,.200,.215),vec3(.006,.070,.120),smoothstep(.4,3.2,dp));vec3 c=deep*(.75+.5*a);
 /* white water: where it falls, round the stones, along the bank */
 float n1=vn(vec2(s.y*2.2,s.x*.8-uTime*3.)),n2=vn(vec2(s.y*5.5+7.,s.x*1.9-uTime*5.)),lp=vn(P.xz*1.3+uTime*.25)*.6+vn(P.xz*3.7-uTime*.4)*.4;float w=k*smoothstep(.93-.50*fo,1.12-.38*fo,n1*.62+n2*.48);float sh=smoothstep(.34,.0,dp)*smoothstep(.40,.70,lp+.18*sin(uTime*1.1+dp*9.));w=max(w,sh*.55);w=clamp(w,0.,1.);
 c=mix(c,vec3(.78,.86,.88),w);gE+=envV(reflect(V,N))*F*(1.-w)*.95;gN=N-vWN;gR=mix(.10,.8,w);diffuseColor=vec4(c,mix(smoothstep(0.,.10,dp)*mix(.50,.965,smoothstep(.05,1.5,dp)),1.,max(w*.95,F*.7)*smoothstep(0.,.05,dp)));`});
export const waterMat=waterOf(OX,A);
const TM='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** the twin falls: sheets of white water that break into strands. uv: across, down */
export const fallMat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec2 vQ;varying vec3 vP;void main(){vQ=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:/*glsl*/`varying vec2 vQ;varying vec3 vP;${COMMON}
 void main(){float y=vQ.y,x=vQ.x*13.+floor(vP.x*.02)*3.,t=uTime,v=y*50.;float f=pow(y,.62)*50.;float n1=vn(vec2(x*.9,f*.10-t*1.25)),n2=vn(vec2(x*2.6+3.,f*.24-t*2.7)),n3=vn(vec2(x*7.5,f*.75-t*6.)),n4=vn(vec2(x*.45+9.,f*.05-t*.7));float s=n1*.42+n2*.34+n3*.24;float ed=smoothstep(0.,.12+.10*n4,vQ.x)*smoothstep(1.,.88-.10*n4,vQ.x);
  float a=ed*mix(.96,smoothstep(.22,.52,s+.25*(1.-y)),.55+.35*y)*smoothstep(0.,.015,y);vec3 c=mix(vec3(.30,.47,.56),vec3(.98,1.,1.02),smoothstep(.30,.66,s+.10*n4));c*=(.34+.72*uDay)*mix(vec3(1.),uGlow*1.1,.18);gl_FragColor=vec4(haze(c,vP),clamp(a,0.,1.));${TM}}`});
/** clouds of spray that rise at the foot of the falls */
export const sprayMat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:'attribute float aT;varying vec2 vQ;varying float vA,vS;varying vec3 vP;uniform float uTime;void main(){float t=fract(aT+uTime*.07);vec3 b=instanceMatrix[3].xyz+vec3(sin(aT*40.+t*2.)*3.*t+t*3.,t*instanceMatrix[1].y,t*7.+cos(aT*30.)*2.*t);float s=instanceMatrix[0].x*(.45+t*1.2);vQ=position.xy*2.;float a=aT*20.+t*.8,c=cos(a),n=sin(a);vec4 w=modelMatrix*vec4(b,1.);vP=w.xyz;vec4 v=viewMatrix*w;v.xy+=mat2(c,n,-n,c)*position.xy*s;vA=smoothstep(0.,.18,t)*pow(max(1.-t,0.),1.2)*smoothstep(3.,20.,-v.z);vS=aT;gl_Position=projectionMatrix*v;}',fragmentShader:/*glsl*/`varying vec2 vQ;varying float vA,vS;varying vec3 vP;${COMMON}
 void main(){float r=length(vQ);if(r>1.)discard;float f=fbm(vQ*1.5+vS*40.+uTime*.08);float a=smoothstep(1.,.0,r)*smoothstep(.15,.75,f)*vA*.62;gl_FragColor=vec4(haze(mix(uHor,vec3(1.),.62)*(.35+.62*uDay),vP),a);${TM}}`});
/** sky: a clear summer blue with small white clouds that have flat, shaded undersides */
export const sky=new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:/*glsl*/`varying vec3 vD;uniform float uGlo,uFla;${COMMON}
 float cl(vec2 p,float t){vec2 i=p*1.75;float b=vn(i+t+4.)*.62+vn(i*2.1+7.+t)*.38;return smoothstep(.56,.80,b)*.66+fbm(p*4.2+t*2.)*.60-.22;}
 void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);float t=uTime*.004;if(d.y>.0){vec2 p=d.xz/(d.y+.13)*1.05;float s=cl(p,t),k=smoothstep(.34,.56,s)*smoothstep(.015,.10,d.y)*(1.-smoothstep(.75,1.,d.y)*.4);if(k>0.){vec2 ls=normalize(uSun.xz+1e-4)*.13;float s2=cl(p+ls,t),lt=clamp(.96+(s-s2)*1.7-(s-.5)*.22,.62,1.2);vec3 cc=uCloud*lt+uGlow*pow(max(dot(d,uSun),0.),6.)*.25;c=mix(c,mix(cc,skyCol(vec3(d.x,.03,d.z)),.55*(1.-smoothstep(.02,.22,d.y))),k*.94);}
   if(uNight>.02){for(int q=0;q<2;q++){float s0=q==0?70.:150.;vec2 g=vec2(ang(d.x,-d.z)*s0*max(.25,sqrt(1.-d.y*d.y)),asin(d.y)*s0),i=floor(g);float r=h21(i+float(q)*37.);vec2 o=vec2(h21(i+3.1),h21(i+7.7))*.6+.2;float dd=length(fract(g)-o);c+=step(q==0?.965:.93,r)*uNight*(1.-k)*smoothstep(.05,.35,d.y)*exp(-dd*dd*(q==0?120.:60.))*(q==0?1.6:.5);}}}
  float sd=dot(d,uSun);c+=mix(uGlow,vec3(1.),.5)*(smoothstep(.99950,.99985,sd)*7.+exp(-(1.-sd)*420.)*.8);if(d.y<0.)c=mix(c,skyCol(vec3(d.x,.02,d.z)),.7);gl_FragColor=vec4(c,1.);${TM}}`});
/** pollen and small flies in the light */
export const moteMat=new T.ShaderMaterial({uniforms:{uTime:U.uTime,uDay:U.uDay,uC:{value:new T.Vector3()},uPx:{value:700}},transparent:true,depthWrite:false,vertexShader:'uniform vec3 uC;uniform float uTime,uPx;varying float vA;void main(){vec3 B=vec3(44.,18.,44.);float s=fract(position.x*7.13+position.z*3.7);vec3 p=position*B+vec3(sin(uTime*.4+s*40.)*1.6+uTime*.22,sin(uTime*.5+s*70.)*.8,cos(uTime*.33+s*31.)*1.6);p=mod(p-uC,B)-B*.5+uC;vec4 v=modelViewMatrix*vec4(p,1.);vA=smoothstep(21.,12.,-v.z)*smoothstep(.8,3.,-v.z)*(.3+.7*sin(uTime*(.6+s)+s*50.)*sin(uTime*(.6+s)+s*50.));gl_PointSize=clamp(uPx*(.014+.014*s)/max(-v.z,.1),1.,5.);gl_Position=projectionMatrix*v;}',fragmentShader:`uniform float uDay;varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.96,.78)*(.4+.6*uDay),vA*.55*smoothstep(.5,.1,d));${TM}}`});
export {fireMat} from './asgard-mat.js';
import {smokeMat as sm0} from './jotun-mat.js';
/** smoke that rises straight up on a day without wind */
export const smokeMat=new T.ShaderMaterial({uniforms:{...U,uCalm:{value:1}},transparent:true,depthWrite:false,vertexShader:sm0.vertexShader,fragmentShader:sm0.fragmentShader});
