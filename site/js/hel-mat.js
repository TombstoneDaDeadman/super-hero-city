// The surfaces of Helheim. One material draws every solid thing; the numbers are those of vana-kit.js (so that its tables, barrels and boats can stand here too), with
// shingles (7), paving (14) and turf on the barrows (18 stays fur, 21 turf). Everything is pulled towards grey and violet; the only warm-blooded colour is the green of the lamps.
// Numbers from 32 up mean the same stuff inside a room.
import * as T from 'three';
import {U,COMMON,patch} from './shaders.js';
export const OX=15800; // a place of its own, far from the city and the other realms
/** uMask, one point per metre: red how close to paving, green heather, blue how trodden and bare, alpha grass. uLit: light of all lamps and windows on the ground, worked out once. uHgt: the ground */
export const A={uLp:{value:Array.from({length:8},()=>new T.Vector4())},uMask:{value:null},uLitM:{value:null},uHgt:{value:null},uBox:{value:new T.Vector4()},uHB:{value:new T.Vector4()}};
/** the mist that lies on the low ground; also the light of the lamps at a point */
const MIST=/*glsl*/`uniform vec4 uBox,uHB;uniform sampler2D uHgt,uLitM;
 float mistAt(vec3 P,float D){float n=fbm(P.xz*.017+vec2(uTime*.012,-uTime*.008));return clamp((1.-exp(-max(D-12.,0.)*mix(.0020,.0050,n)))*exp(-max(P.y-1.5,0.)*.13)*(.42+.85*n)*mix(1.,.34,smoothstep(12.,70.,cameraPosition.y)),0.,.88);}
 vec3 mistCol(){return mix(uHor,uCloud,.4)*.80+vec3(.0,.030,.014);}
 vec3 lampAt(vec3 P){vec2 q=(P.xz-uBox.xy)/uBox.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec3(0.);float g=texture2D(uHgt,(P.xz-uHB.xy)/uHB.zw).r;return vec3(.13,1.,.40)*texture2D(uLitM,q).r*6.*exp(-max(P.y-g-1.2,0.)*.33)*(.96+.04*sin(uTime*3.+P.x*.4));}
`;
const FD=/*glsl*/`varying vec2 vM;uniform vec4 uLp[8];uniform sampler2D uMask;${MIST}
 vec3 envH(vec3 R){vec3 s=skyCol(vec3(R.x,abs(R.y)+.03,R.z));float t=.10+.10*vn(vec2(ang(R.z,R.x)*5.,1.));return mix(vec3(.05,.045,.075),s,smoothstep(t-.05,t+.05,R.y));}
 vec3 cells(vec2 p){vec2 i0=floor(p),f0=fract(p);float d1=9.;vec2 mr=vec2(0.),mg=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h21(i0+g),h21(i0+g+31.))*.8+.1;vec2 r=g+o-f0;float d=dot(r,r);if(d<d1){d1=d;mr=r;mg=i0+g;}}float eg=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h21(i0+g),h21(i0+g+31.))*.8+.1;vec2 r=g+o-f0;if(dot(r-mr,r-mr)>1e-4)eg=min(eg,dot(.5*(mr+r),normalize(r-mr)));}return vec3(eg,h21(mg+5.),sqrt(d1));}
 /* a face of rock seen from one side: colour, light and dark in the cracks, height */
 vec3 rockF(vec2 k,float mi,float nr){float a1=fbm(k*vec2(.16,.09)),b1=vn(k*vec2(1.7,.8)),cr=abs(vn(k*vec2(.42,.09)+7.)-.5),cb=abs(vn(k*vec2(.13,.42)+3.)-.5),big=vn(k*vec2(.055,.03)+2.);return vec3(a1*.75+.35*(b1-.35)*mi+.3*(big-.5),(1.-.62*mi*(1.-smoothstep(0.,.05,cr)))*(1.-.4*mi*(1.-smoothstep(0.,.04,cb))),mi*(a1*.6+smoothstep(0.,.08,cr)*.24+smoothstep(0.,.07,cb)*.18)+nr*b1*.05);}
 float knot(vec2 p){float best=-2.,h=0.;for(int i=0;i<3;i++){float t=6.2832*(p.x/1.7+float(i)/3.),y=sin(t)*.50,s=cos(t)*.50*6.2832/1.7*.55;float d=abs(p.y-y)/sqrt(1.+s*s)/.17;if(d<1.){float z=sin(t*2.)*.5,q=sqrt(1.-d*d);if(z+q*.3>best){best=z+q*.3;h=q*(.75+.25*z);}}}return max(h,smoothstep(.80,.86,abs(p.y))*.8);}
 /* the great sign in the floor of the court: a ring, and in it four long loops that pass over and under each other. returns height of the band (0 none), and the groove beside it */
 vec2 seal(vec2 p){float r=length(p),h=0.,gr=0.,top=-9.;float e=abs(r-17.2);h=1.-smoothstep(.95,1.05,e);gr=smoothstep(.35,.0,abs(e-1.12));float e2=abs(r-15.);gr=max(gr,smoothstep(.22,0.,abs(e2-.1)));
  if(r<16.)for(int i=0;i<4;i++){float a=float(i)*.7854+.39;vec2 q=vec2(p.x*cos(a)+p.y*sin(a),p.y*cos(a)-p.x*sin(a));vec2 k=q/vec2(13.6,5.6);float l=length(k);vec2 g=q/vec2(13.6*13.6,5.6*5.6);float d=abs(l-1.)*l/max(length(g),1e-3);if(d<1.45){float th=ang(k.y,k.x);float z=sin(th*4.+float(i)*3.14159);if(z>top){top=z;h=1.-smoothstep(.78,.88,d);gr=smoothstep(.34,.05,abs(d-1.0));}}}
  float c=abs(r-3.1);if(c<.9){h=1.-smoothstep(.5,.6,c);gr=smoothstep(.3,.0,abs(c-.68));}return vec2(h,gr);}
`;
const FC=/*glsl*/`
 vec3 P=vWP-vec3(${OX}.,0.,0.),N=normalize(vWN);float D=distance(cameraPosition,vWP),nr=1.-smoothstep(16.,60.,D),mi=1.-smoothstep(110.,380.,D);int m=int(vM.x+.5);bool ins=m>31;if(ins)m-=32;float e=vM.y;vec3 c=diffuseColor.rgb;float hh=0.,wet=0.;bool fl=abs(N.y)>.7;
 vec3 TT=normalize(vec3(N.z+1e-5,0.,-N.x));float u=dot(P,TT),v=P.y;vec2 q=fl?P.xz:vec2(u,v);float fw=max(max(fwidth(q.x),fwidth(q.y)),1e-5);vec3 V=normalize(vWP-cameraPosition);float moss=0.;
 if(m==0||m==1||m==21){ // moor, heather, bare rock where it is steep; 1: the far hills; 21: turf on a barrow
  vec4 K=m==0?texture2D(uMask,(P.xz-uBox.xy)/uBox.zw):vec4(0.,m==21?.30:.35,.0,1.);float n1=fbm(P.xz*.055),n2=fbm(P.xz*.31+7.),n3=mix(.5,vn(P.xz*2.7)*.6+vn(P.xz*7.3)*.4,.15+.85*mi),n4=vn(P.xz*23.);vec2 ax=vec2(abs(N.x),abs(N.z))+1e-4;ax*=ax*ax;ax/=ax.x+ax.y;
  vec3 gr=mix(vec3(.090,.078,.082),vec3(.205,.175,.165),smoothstep(.25,.72,n1*.5+n2*.5));gr=mix(gr,vec3(.115,.120,.070),.55*smoothstep(.45,.75,vn(P.xz*.09+31.)));gr*=.62+.46*n3+.34*nr*(n4-.5);
  float he=smoothstep(.30,.75,K.g*(.55+.9*n2)+.25*(n3-.5));vec3 hc=mix(vec3(.105,.045,.105),vec3(.25,.10,.245),n3);gr=mix(gr,hc,he*.55);
  if(m==21){float s1=ax.x*vn(P.zy*vec2(17.,2.2))+ax.y*vn(P.xy*vec2(17.,2.2)),s2=ax.x*vn(P.zy*vec2(43.,5.))+ax.y*vn(P.xy*vec2(43.,5.));{float tp=smoothstep(.55,.85,N.y);s1=mix(s1,vn(P.xz*vec2(13.,11.)),tp);s2=mix(s2,vn(P.xz*31.),tp);}gr=mix(gr,vec3(.26,.225,.205)*(.45+.8*s1),.45*nr);gr*=.8+.35*s2*nr;hh=nr*(s1*.05+s2*.02)+mi*n2*.12;c=gr;}
  else{
   float sN=N.y+(n3-.5)*.10+(n2-.5)*.10,st=1.-smoothstep(m==1?.86:.74,m==1?.95:.84,sN);
   /* faces of rock, broken in blocks and columns */vec3 rf=vec3(0.);if(st>.01){if(ax.x>.03)rf+=ax.x*rockF(P.zy,mi,nr);if(ax.y>.03)rf+=ax.y*rockF(P.xy+vec2(40.,0.),mi,nr);}vec3 rc=mix(vec3(.060,.054,.082),vec3(.225,.205,.265),rf.x)*rf.y;rc=mix(rc,vec3(.135,.140,.085),.45*smoothstep(.62,.8,vn(P.xz*.4+v*.5+21.))*mi);
   if(m==1){float far_=smoothstep(.38,.60,fbm(P.xz*.006));gr=mix(gr,vec3(.085,.072,.105),far_);st=max(st,smoothstep(70.,170.,P.y)*.7);}
   c=mix(gr,rc,st);if(m==1)c*=vec3(.42,.34,.54);hh=mix(nr*(n3*.05+n4*.014)+mi*n2*.07,rf.z,st);gR=.94;
   if(m==0){/* the edge of the water: dark stones, black mud */float ww=smoothstep(.55,.1,e);if(ww>0.){vec3 sc=cells(P.xz*1.7);c=mix(c,mix(vec3(.030,.027,.036),vec3(.13,.12,.155)*(.6+.6*sc.y),step(.4,sc.y)*smoothstep(.02,.14,sc.x))*(.6+.5*n3),ww);wet=ww*.35;}
    c=mix(c,vec3(.105,.090,.095)*(.6+.7*n3),K.b*.6*(1.-st));
    /* paving: big flat stones, worn and wet, moss in the joints, a kerb along the edge */
    float rd=(.5-K.r)*4.,rk=1.-smoothstep(-.06,.06,rd+(n3-.5)*.10);if(rk>0.){vec2 w=P.xz+.22*vec2(vn(P.xz*.9)-.5,vn(P.xz*.9+9.)-.5);vec2 cp=P.xz-vec2(0.,112.);float rc_=length(cp);bool court=rc_<19.4;vec3 sc=cells(w*(court?.62:.60));float jn=1.-smoothstep(.018,.045+fw*.8,sc.x);
      vec3 sl=mix(vec3(.115,.104,.142),vec3(.215,.195,.250),sc.y)*(.70+.42*n3+.26*(n2-.4));sl=mix(sl,vec3(.15,.155,.11),.30*smoothstep(.55,.8,vn(P.xz*.45+4.)));float cv=smoothstep(.0,.16,sc.x);
      vec3 mo=mix(vec3(.030,.034,.020),vec3(.080,.090,.040),n3);float jw=jn*(.55+.45*smoothstep(.35,.6,n2));
      c=mix(sl,mo,jw*mix(.35,1.,mi));hh=mi*(cv*.045-jn*.02)+nr*(vn(P.xz*9.)*.010+n4*.004);wet=(.16+.34*smoothstep(.42,.66,vn(P.xz*.21+3.)*.6+n2*.4))*(1.-jw*.8);gR=mix(.74,.46,smoothstep(.2,.5,wet));
      if(court){vec2 s2=seal(cp);vec3 bd=mix(vec3(.23,.205,.265),vec3(.31,.275,.345),sc.y*.4+.6*n2)*(.78+.35*n3);c=mix(c*mix(1.,.72,step(rc_,16.)),bd,s2.x*.92);c*=1.-.72*s2.y;hh=mix(hh,nr*vn(P.xz*9.)*.012+.06,s2.x)-s2.y*.05*mi;wet=mix(wet,.28,s2.x);}
      /* the kerb */float ke=0.;if(ke>0.){float a=(P.x+P.z)*.9+vn(P.xz*.3)*2.;vec2 kk=vec2(abs(dFdx(rd))+abs(dFdy(rd)),0.);float seg=h21(floor(P.xz*1.05));c=mix(c,vec3(.165,.150,.195)*(.6+.55*seg+.3*(n3-.5)),ke);c*=1.-.6*smoothstep(.05+fw,.0,abs(rd+.44))*mi;hh+=ke*.05*mi;wet*=1.-ke*.7;}
      c=mix(gr,c,rk);wet*=rk;}
   }}
 }else if(m==2){ // field stone and boulders
  vec3 aw=abs(N);aw*=aw*aw;aw/=aw.x+aw.y+aw.z;float n=0.,r=0.,cr=0.;for(int i=0;i<3;i++){float w=i==0?aw.x:i==1?aw.y:aw.z;if(w<.04)continue;vec2 s=i==0?P.zy:i==1?P.xz:P.xy;n+=w*fbm(s*.75);r+=w*(vn(s*4.3)*.6+vn(s*11.)*.4);cr+=w*abs(vn(s*vec2(.62,.75)+9.)+.35*vn(s*2.1)-.66);}q=aw.y>.5?P.xz:aw.x>aw.z?P.zy:P.xy;c=vec3(.215,.198,.262)*(.50+.62*n+.38*(r-.5));c*=1.-.55*mi*(1.-smoothstep(.0,.035+fw,cr));
  c=mix(c,vec3(.20,.21,.135),smoothstep(.62,.78,vn(q*1.6+20.)+.2*r)*.5*mi);hh=nr*(r*.03+vn(q*27.)*.004)+mi*(n*.10+smoothstep(0.,.06,cr)*.03);gR=.82;moss=ins?0.:.75;
 }else if(m==3){ // walls of field stone, fitted without mortar
  vec2 w=(fl?P.xz:q)*vec2(1.0,1.45)+.16*vec2(vn(q*1.9)-.5,vn(q*1.9+7.)-.5);vec3 sc=cells(w*1.05);float n=fbm(q*1.6+sc.y*9.),j=1.-smoothstep(.012,.07+fw,sc.x);c=mix(vec3(.105,.095,.130),vec3(.225,.205,.262),sc.y)*(.62+.62*n);c=mix(c,vec3(.020,.018,.026),j*(1.-smoothstep(.10,.5,fw))*.9);c=mix(c,vec3(.105,.115,.055),.35*smoothstep(.58,.8,vn(q*.9+5.)));hh=mi*smoothstep(0.,.20,sc.x)*.085+nr*(vn(q*9.)*.012+vn(q*23.)*.005);gR=.88;moss=ins?0.:.5;
 }else if(m==14){ // masonry; 14: paving in rooms and on bridges
  float ch=m==14?1.05:.62,w0=m==14?1.5:1.15;float r=floor(q.y/ch),w=w0*(.8+.6*h11(r*1.7));vec2 b=vec2(q.x/w+h11(r)*5.,q.y/ch),i=floor(b),f=fract(b);float a=1.-smoothstep(.06,.30,fw),t=h21(i+2.),rg=vn(q*5.3+t*9.)*.05,ed=min(min(f.x,1.-f.x)*w,min(f.y,1.-f.y)*ch);
  c=vec3(.190,.174,.228)*mix(1.,.66+.60*t,a)*(.74+.46*fbm(q*1.3));float j=1.-smoothstep(.008,.045+fw,ed-rg*.4);c=mix(c,mix(vec3(.030,.027,.036),vec3(.045,.052,.022),smoothstep(.45,.6,vn(q*1.7))),j*a*.88);hh=a*smoothstep(0.,.08+rg,ed)*.045+nr*(vn(q*9.)*.012+vn(q*23.)*.004);gR=.86;moss=ins?0.:.5;if(m==14&&fl){wet=(ins?.22:.38)*(1.-j*a);gR=.42;}
 }else if(m==4){ // timber, grey with age. e 0: the boards run along the longest side, 1: across it
  vec3 aP=abs(N);vec2 w=aP.y>.6?P.xz:aP.x>aP.z?P.zy:vec2(u,v);if(aP.y<=.6&&aP.x>.25&&aP.z>.25)w=vec2(u,v);if(e>.5)w=w.yx;float k=floor(w.y/.30),a=1.-smoothstep(.05,.2,fw),f=fract(w.y/.30);float g1=vn(vec2(w.x*1.3+h11(k)*30.,w.y*24.))*.6+vn(vec2(w.x*4.5,w.y*70.))*.4;c*=1.45*mix(1.,.66+.60*h11(k*3.1),a)*(.62+.72*g1*nr+.36*(1.-nr));hh=a*(smoothstep(0.,.10,min(f,1.-f))*.014+g1*.006*nr);c*=1.-.6*a*(1.-smoothstep(.02,.08+fw*3.,min(f,1.-f)));gR=.84;
 }else if(m==5){ // beams and posts
  float g1=vn(q*vec2(9.,1.1)+e*17.)*.5+vn(q*vec2(1.3,13.)+e*9.)*.5;c*=.70+1.05*mix(.55,g1,nr*.85+.15)+.14*(vn(q*31.)-.5)*nr;hh=nr*g1*.014;gR=.80;
 }else if(m==6){ // carved boards: strands woven along them. colour: along, across, shade
  vec2 k=vec2(c.r,c.g);float s=c.b,a=1.-smoothstep(.10,.5,fwidth(k.x)),h=knot(k)*a,g1=vn(vec2(k.x*3.,k.y*14.));vec3 wd=vec3(.180,.138,.130)*(.7+.6*g1);c=mix(wd*.36,wd*1.55,mix(.6,h,a))*s;hh=h*.040;gR=.8;
 }else if(m==7){ // shingles of split oak, black with rain, moss in patches
  float sl=max(length(N.xz),.25);vec2 w=vec2(u,v/sl);float ch=.46,r=floor(w.y/ch),f=fract(w.y/ch),x=w.x/.34+.5*mod(r,2.)+h11(r)*.3,i=floor(x),fx=fract(x);float a=1.-smoothstep(.06,.26,fw),t=h21(vec2(i,r)),lo=smoothstep(0.,.14+.1*t,f);c=vec3(.082,.074,.112)*mix(1.,.60+.75*t,a)*(.78+.45*fbm(P.xz*.3+v*.2));c*=mix(1.,(.45+.55*lo)*(1.-.55*(1.-smoothstep(.03,.10+fw,min(fx,1.-fx)))),a);hh=a*smoothstep(0.,.05+1.5*fw,min(fx,1.-fx))*smoothstep(0.,.05+1.5*fw,min(f,1.-f))*((1.-f)*.05+t*.015)+nr*vn(w*vec2(30.,4.))*.006;gR=.62;moss=.38;gE+=envH(reflect(V,N))*vec3(.05)*(1.-.6*a*(1.-lo));
 }else if(m==8){ // dead bark: deep twisted furrows. colour: along, round, shade
  vec2 k=vec2(c.g,c.r);float s=c.b,wv=vn(vec2(k.y*.35,k.x*.8))*1.6+vn(vec2(k.y*.9+4.,k.x*2.))*.5;float r1=abs(fract(k.x*1.55+wv+k.y*.16)-.5)*2.,r2=vn(vec2(k.x*13.+wv*4.,k.y*2.1)),r3=vn(vec2(k.x*37.,k.y*7.));float rr=smoothstep(.04,.55,r1)*(.6+.5*r2);c=mix(vec3(.020,.014,.020),vec3(.098,.070,.080),mix(.5,clamp(rr*.85+.25*r3-.05,0.,1.),mi));c*=s*(.75+.4*vn(k*vec2(.5,.4)));hh=mi*(rr*.09+r2*.02)+nr*r3*.008;gR=.9;moss=.25;
 }else if(m==9){float s1=vn(vec2(u*27.,v*2.3+u*2.)),s2=vn(vec2(u*66.+v*9.,v*5.));c*=.35+.55*s1+.4*s2;hh=nr*(s1*.03+s2*.015);gR=.95;
 }else if(m==10||m==17){ // green glass and light behind slits
  float w=.82+.12*sin(uTime*1.3+P.x*.7+P.z*.9)+.06*sin(uTime*4.1+P.x*3.);float g=.75+.5*vn(q*vec2(3.,2.)+uTime*.12);gE+=vec3(.10,1.,.36)*e*w*g*mix(1.55,2.1,uNight)+vec3(.35,.9,.55)*e*.45*g*g;c=vec3(.02,.06,.035);gR=.25;
 }else if(m==11){float w0=.055,r=floor(q.y/w0),f=fract(q.y/w0),x=q.x/.11+.5*mod(r,2.),a=1.-smoothstep(.02,.06,fw);c*=mix(.8,(.45+.75*sqrt(max(0.,1.-pow(f*2.-1.,2.))))*(.62+.55*(.5+.5*cos(6.2832*x))),a);gR=.85;
 }else if(m==12){c*=.70+.35*fbm(q*vec2(1.3,.6))+nr*.16*(vn(q*60.)-.5);hh=nr*vn(q*48.)*.003;gR=.95;
 }else if(m==13||m==15){ // iron and dark bronze
  float n=vn(q*2.7)*.6+vn(q*8.)*.4;c=vec3(.055,.062,.060)*(.7+.6*n);gM=.6;gR=.42+.2*n;gE+=envH(reflect(V,N))*vec3(.10,.10,.13);hh=nr*vn(q*9.)*.006;
 }else if(m==16){u=P.x+P.z*.55;q=vec2(u,v);float n=fbm(q*vec2(.11,.05)+N.xz),n2=fbm(q*vec2(.62,.21)),r=vn(q*vec2(2.1,.9));float cr=abs(vn(vec2(u*.33,v*.07)+7.)-.5);c=vec3(.21,.19,.25)*(.45+.62*n+.45*(n2-.4)+.18*(r-.5));c*=1.-.5*mi*(1.-smoothstep(0.,.05,cr));hh=mi*(n2*.5+smoothstep(0.,.09,cr)*.25)+nr*r*.08;gR=.93;moss=.4;
 }else if(m==18){float s=vn(vec2(u*34.,v*9.+vn(q*3.)*4.)),n=fbm(q*1.7);c*=.5+.6*s*nr+.3*(1.-nr);c*=.8+.4*n;hh=nr*s*.012;gR=.95;
 }else if(m==19){c*=.85+.3*vn(q*13.);gR=.5;
 }else{float n=fbm(P.xz*4.3+v*3.+uTime*.05),k=smoothstep(.30,.72,n+.10*sin(uTime*1.7+P.x*2.));gE+=mix(vec3(.0,.10,.03),vec3(.30,2.4,.95),k)*e;c=vec3(.02);gR=.9;}
 /* colour has left this place */if(m==4||m==5||m==9||m==11||m==12||m==18||m==19){float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,.42)*vec3(.92,.84,1.);}
 if(moss>0.&&!ins){float g=smoothstep(.52,.90,N.y+.55*(fbm(P.xz*.9+v*.6)-.42)+.18*(vn(q*7.)-.5))*smoothstep(.34,.66,moss*(.45+.75*vn(P.xz*.45+v*.2)));vec3 mc=mix(vec3(.050,.058,.018),vec3(.150,.155,.055),vn(q*3.1)*.6+.4*vn(q*17.));c=mix(c,mc*(.75+.5*nr*vn(q*29.)),g*.85);hh+=g*(.02+nr*vn(q*21.)*.012);gR=mix(gR,1.,g);wet*=1.-g;}
 vec3 base=c;if(ins){gIns=1.;c*=.42;}
 {vec3 lp=vec3(0.);if(ins||D<30.)for(int i=0;i<8;i++){float w=uLp[i].w;if(w<=0.)continue;vec3 l=uLp[i].xyz-P;float d2=dot(l,l);if(d2>420.)continue;float k=w*(.2+max(dot(N,l)/sqrt(d2+.01),0.))/(1.+d2*.14);if(ins)lp+=vec3(.30,1.,.54)*k;/* the wet stone mirrors the nearest lamps */else if(wet>.05){vec3 h=normalize(l/sqrt(d2+.01)-V);lp+=vec3(.10,1.,.36)*w*pow(max(dot(normalize(N+vec3(vn(P.xz*3.)-.5,0.,vn(P.zx*3.)-.5)*.16),h),0.),90.)*wet*9./(1.+d2*.05);}}lp/=1.+.35*lp.g;gE+=(ins?base*lp*.62:lp*.22);if(!ins)gE+=base*lampAt(P)*(.45+.55*max(N.y,.25))*mix(.75,1.15,uNight);else gE+=base*vec3(.05,.12,.08);}
 {float ff=1.-smoothstep(.02,.11,fw*.5);vec3 dx=dFdx(vWP),dy=dFdy(vWP),r1=cross(dy,N),r2=cross(N,dx);float dt=dot(dx,r1);vec3 g=(dt<0.?-1.:1.)*(dFdx(hh)*r1+dFdy(hh)*r2)/max(abs(dt),1e-9);float gl=length(g);if(gl>1.1)g*=1.1/gl;gN-=g*max(ff,m==16||m==1||m==0?.45:0.);}
 if(wet>.05)gE+=envH(reflect(V,N))*(.02+.55*pow(1.-max(dot(-V,N),0.),4.))*wet;
 if(!ins){float f=mistAt(P,D);c*=1.-f;gE=gE*(1.-f*.8)+mistCol()*f;wet*=1.-f;}
 gW=wet*(1.-smoothstep(60.,120.,D));diffuseColor.rgb=c;`;
/* no sun reaches into rooms */const dim=m=>{const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('gFar=farSh(vWP,normalize(vWN));','gFar=gIns>.5?0.:farSh(vWP,normalize(vWN));')};return m};
export const solidMat=dim(patch(new T.MeshStandardMaterial({vertexColors:true}),'heSolid',{uniforms:A,vd:'attribute vec2 aM;varying vec2 vM;uniform float uTime;',vc:`
 vM=aM;{int mt=int(aM.x+.5);if(mt==12&&aM.y>0.){float s=aM.y*aM.y,t=uTime*.9+vWP.x*.7+vWP.z*.9;transformed+=vec3(sin(t+vWP.y*1.4)*.08+.03,0.,cos(t*.83+vWP.y*1.1)*.06)*s;}}`,fd:'float gIns=0.;'+FD,fc:FC}));

// ---- what grows: pale grass and heather. Every tuft has its place in a square that travels with the viewer ----
export const turfC={value:new T.Vector2()};
/** kind 0: grass, 1: heather; box: how wide the square is; inner: where the ring begins, for the coarser one further out */
export const turf=(kind,box,inner=0)=>patch(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),'heTurf',{uniforms:{...A,uC:turfC,uK:{value:new T.Vector4(kind,box,inner,0)}},vd:/*glsl*/`attribute vec4 aO;attribute float aH;uniform sampler2D uMask,uHgt;uniform vec4 uBox,uHB,uK;uniform vec2 uC;uniform float uTime;varying vec3 vT;
 float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`,vc:/*glsl*/`
 {vec2 q=mod(aO.xy*uK.y-uC,uK.y)-uK.y*.5,p=q+uC;float L=length(q),R=uK.y*.5;vec4 K=texture2D(uMask,(p-uBox.xy)/uBox.zw);float g=texture2D(uHgt,(p-uHB.xy)/uHB.zw).r;
  float n=nz(p*.16),n2=nz(p*.55+9.),s=smoothstep(.25,.8,K.a+(aO.z-.5)*.35)*(1.-smoothstep(.40,.56,K.r+(aO.w-.5)*.2))*(1.-smoothstep(R*.42,R,L))*(uK.z>0.?smoothstep(uK.z*.35,uK.z*1.05,L):1.);
  if(uK.x<.5)s*=(.45+.95*n*n2+.55*aO.w)*mix(1.,.45,K.g);else s*=smoothstep(.34,.62,K.g*(.55+.9*n2)+.35*(aO.w-.5))*(.7+.7*aO.w);
  float a=aO.z*6.283,ca=cos(a),sa=sin(a);vec3 w=vec3(position.x*ca+position.z*sa,position.y,position.z*ca-position.x*sa)*s;float bend=aH*aH*s;float wv=sin(uTime*.9+p.x*.33+p.y*.21)*.5+sin(uTime*1.9+p.x*1.3-p.y*.7)*.2;w.xz+=vec2(.12,-.07)*wv*bend*(uK.x<.5?1.:.3);
  transformed=s<.06?vec3(p.x,-90.,p.y):vec3(p.x+w.x,g-.03+w.y,p.y+w.z);vWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=vec3(0.,1.,0.);vT=vec3(aH,.75+.5*n2,nz(p*.26+31.));}`,fd:'uniform vec4 uK;varying vec3 vT;'+MIST,fc:/*glsl*/`
 vec3 P=vWP-vec3(${OX}.,0.,0.);vec3 c=diffuseColor.rgb*vT.y;if(uK.x<.5)c=mix(c,vec3(.17,.17,.095),vT.z*.45);c*=mix(.30,1.15,smoothstep(0.,.75,vT.x));gE+=c*lampAt(P)*.8;gR=.95;float f=mistAt(P,distance(cameraPosition,vWP));c*=1.-f;gE=gE*(1.-f)+mistCol()*f;gN=vec3(0.,gl_FrontFacing?3.:5.,0.);diffuseColor.rgb=c;`});

// ---- water ----
/** river and tarn: black, still, a mirror. The finishing pass puts what stands on the bank into it (alpha), the sky is added here where that finds nothing */
export const waterMat=patch(new T.MeshStandardMaterial({color:'#0b0a14'}),'waterHel',{uniforms:A,fd:MIST+`vec3 envH(vec3 R){vec3 s=skyCol(vec3(R.x,abs(R.y)+.03,R.z));float a=ang(R.z,R.x),t=.05+.10*vn(vec2(a*5.,1.));vec2 p=R.xz/(abs(R.y)+.16);float cl=smoothstep(.42,.75,fbm(p*.9+uTime*.006));s=mix(s,uCloud*.55,cl*.55);return mix(vec3(.045,.038,.075),s,smoothstep(t-.05,t+.05,R.y));}
 float rip(vec2 p){float t=uTime;return vn(p*.45+vec2(t*.10,t*.07))*.55+vn(p*1.4+vec2(-t*.16,t*.11))*.28+vn(p*4.3+vec2(t*.2,-t*.15))*.08;}`,fc:/*glsl*/`
 vec3 P=vWP-vec3(${OX}.,0.,0.);float D=distance(cameraPosition,vWP),e=.12;float g=texture2D(uHgt,(P.xz-uHB.xy)/uHB.zw).r,dp=max(-g,0.);float a=rip(P.xz),b=rip(P.xz+vec2(e,0.)),d=rip(P.xz+vec2(0.,e));vec2 sl=vec2(a-b,a-d)/e*.055/(1.+D*.02);vec3 N=normalize(vec3(sl.x,1.,sl.y)),V=normalize(vWP-cameraPosition);
 float F=.05+.95*pow(clamp(1.-max(dot(-V,N),0.),0.,1.),4.);vec3 c=mix(vec3(.055,.048,.066),vec3(.010,.008,.022),smoothstep(.0,1.1,dp));gE+=envH(reflect(V,N))*F*.92;gE+=lampAt(P)*.012;gN=N-vWN;gR=.12;float f=mistAt(P,D)*.42;c*=1.-f;gE=gE*(1.-f)+mistCol()*f;gW=.97*(1.-f*.35);if(gW<.94)gW=max(gW,.94*step(f,.75));diffuseColor.rgb=c;`});
const TM='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** the sky: long torn clouds of violet, light breaking through in one place */
export const sky=new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:/*glsl*/`varying vec3 vD;uniform float uGlo,uFla;${COMMON}
 float cl(vec2 p,float t){vec2 w=vec2(fbm(p*.5+t),fbm(p*.5+7.-t));return fbm(p*vec2(.62,1.25)+w*1.5+t)+.32*fbm(p*3.1+w*2.4+t*1.6)-.16;}
 void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);float t=uTime*.0045;if(d.y>0.){vec2 p=d.xz/(d.y+.17);float s=cl(p,t),s2=cl(p+vec2(.10,-.16),t);float k=smoothstep(.30,.62,s)*smoothstep(0.,.10,d.y);float lt=clamp(.55+(s-s2)*3.4-(s-.5)*.8,.06,1.5);
   vec3 cc=mix(uZen*.55,uCloud,lt*.72);float gl=pow(max(dot(d,normalize(vec3(uSun.x,.20,uSun.z))),0.),9.);cc+=uGlow*gl*.40*lt;c=mix(c,cc,k*.86);{vec3 q=normalize(d*vec3(1.,1.6,1.)-vec3(0.,.0,0.));float g2=pow(max(dot(q,normalize(vec3(.30,.36,-1.))),0.),26.),hole=1.-smoothstep(.36,.60,s);c+=uGlow*g2*(.10+1.05*hole*hole)*(1.-.75*uNight*step(.7,uNight));}/* where the light breaks through */c+=uGlow*gl*(1.-smoothstep(.34,.52,s))*(.35+.65*uDay)*1.15;
   if(uNight>.7){for(int q=0;q<1;q++){vec2 g=vec2(ang(d.x,-d.z)*90.*max(.25,sqrt(1.-d.y*d.y)),asin(d.y)*90.),i=floor(g);float r=h21(i);vec2 o=vec2(h21(i+3.1),h21(i+7.7))*.6+.2;float dd=length(fract(g)-o);c+=step(.955,r)*(uNight-.7)*3.*(1.-k)*smoothstep(.05,.35,d.y)*exp(-dd*dd*110.)*vec3(.7,1.,.85);}}}
  c+=vec3(.5,.66,1.)*uFla*.4;if(d.y<0.)c=mix(c,skyCol(vec3(d.x,.02,d.z)),.7);gl_FragColor=vec4(c,1.);${TM}}`});
/** banks of mist that drift over the water and round the foot of the rock; each always turns to the viewer */
export const mistMat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:'varying vec2 vQ;varying float vS,vA;varying vec3 vP;uniform float uTime;void main(){vQ=position.xy*2.;vec3 b=instanceMatrix[3].xyz;vS=fract(b.x*.013+b.z*.007);b.xz+=vec2(sin(uTime*.045+vS*40.),cos(uTime*.035+vS*31.))*7.;vec4 w=modelMatrix*vec4(b,1.);vP=w.xyz;vec4 v=viewMatrix*w;v.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);vA=smoothstep(14.,46.,-v.z);gl_Position=projectionMatrix*v;}',fragmentShader:/*glsl*/`varying vec2 vQ;varying float vS,vA;varying vec3 vP;${COMMON}
 void main(){float r=length(vQ*vec2(1.,1.1));if(r>1.||vA<=0.)discard;float f=fbm(vQ*vec2(2.3,1.3)+vS*40.+vec2(uTime*.022,0.));float a=smoothstep(1.,.15,r)*smoothstep(.22,.78,f)*vA*.46;vec3 c=mix(uHor,uCloud,.45)*(.80+.35*f)+vec3(0.,.03,.012);gl_FragColor=vec4(haze(c,vP),a);${TM}}`});
/** small lights that rise from the ground and go out: what is left of somebody */
export const wispMat=new T.ShaderMaterial({uniforms:{uTime:U.uTime,uC:{value:new T.Vector3()},uPx:{value:700}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'uniform vec3 uC;uniform float uTime,uPx;varying float vA;void main(){vec3 B=vec3(60.,20.,60.);float s=fract(position.x*7.13+position.z*3.7);vec3 p=position*B+vec3(sin(uTime*.3+s*40.)*1.4,uTime*(.22+.3*s),cos(uTime*.25+s*31.)*1.4);p=mod(p-uC,B)-B*.5+uC;vec4 v=modelViewMatrix*vec4(p,1.);float k=sin(uTime*(.4+s)+s*50.);vA=smoothstep(29.,16.,-v.z)*smoothstep(.8,3.,-v.z)*k*k;gl_PointSize=clamp(uPx*(.030+.030*s)/max(-v.z,.1),1.,9.);gl_Position=projectionMatrix*v;}',fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.25,1.,.55)*(vA*1.1*smoothstep(.5,.0,d)*smoothstep(.5,.0,d)),1.);${TM}}`});
import {fireMat as f0} from './asgard-mat.js';
/** cold fire: the flames of Asgard, in green */
export const fireMat=(()=>{const m=f0.clone();m.uniforms={uTime:U.uTime};m.fragmentShader=f0.fragmentShader.replace('vec3(2.6,.42,.05),vec3(3.6,2.1,.7)','vec3(.05,1.5,.42),vec3(.9,3.2,1.5)');return m})();
/** tufts that have a fixed place, on the barrows and at the foot of stones; with distance they sink away instead of being switched off */
export const tuftMat=patch(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),'heTuft',{uniforms:A,vd:'attribute float aH;uniform float uTime;varying float vH_;',vc:`
 #ifdef USE_INSTANCING
 transformed*=1.-smoothstep(38.,84.,distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz,cameraPosition));
 #endif
 transformed.x+=.05*sin(uTime*.9+vWP.x*.4+vWP.z*.3)*aH*aH;vH_=aH;`,fd:'varying float vH_;'+MIST,fc:`vec3 P=vWP-vec3(${OX}.,0.,0.),c=diffuseColor.rgb*(.75+.4*vn(vWP.xz*.6));c*=mix(.30,1.12,smoothstep(0.,.75,vH_));gE+=c*lampAt(P)*.8;gR=.95;float f=mistAt(P,distance(cameraPosition,vWP));c*=1.-f;gE=gE*(1.-f)+mistCol()*f;gN=vec3(0.,gl_FrontFacing?3.:5.,0.);diffuseColor.rgb=c;`});
