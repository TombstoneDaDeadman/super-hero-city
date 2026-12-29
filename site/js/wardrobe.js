// How everyday people look, in the city and in Asgard: sculpted pieces (heads, hair, clothes, shoes, bags, armour) that are put together
// into persons, painted in the shader, and bent there too. Close by a person is drawn piece by piece; further off as one light figure.
import * as T from 'three';
import {C,RNG,clamp} from './util.js';
import {patch,U} from './shaders.js';
import {un} from './powerhero.js';
// per person (28 numbers): iA step, stride, pose, seed; iB width, belly, woman, age; then colour and one number each:
// iS skin + beard shadow or make-up, iT top + pattern, iU second colour + print, iL legs + cloth, iH hair + cropped
const FIELDS=['iA','iB','iS','iT','iU','iL','iH'],NF=28;
const ROT=`mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}float hs(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}`;
// aM: material, how it moves (0 trunk 1 leg 2 arm 3 head 4 skirt 5 cape 6 a spear, which stays upright), weight of the first joint, weight of the second
const BEND=`uniform float uTime;attribute vec4 aM,iA,iB;attribute float aO;`+ROT+`
 void legA(float s,float w,float q,float A,float po,out float th,out float sh){th=-s*w*.42*A;float run=smoothstep(1.,1.6,A);sh=-max(0.,-s*q)*(.62+.75*run)*min(A,1.4)-.05*A-.02;
  if(po>6.5&&po<8.5){bool gr=po>7.5;th=gr?(s>0.?1.92:1.56):1.5;sh=gr?(s>0.?-1.02:-.10):-1.45;}
  else if(A<.2){float k=sin(uTime*.35+iA.w*40.);th+=s*k*.02+.03*max(0.,s*k);sh-=.09*max(0.,s*k);}}
 void bend(inout vec3 p,inout vec3 n){float kd=aM.y,w1=aM.z/255.,w2=aM.w/255.,w=sin(iA.x),q=cos(iA.x),A=iA.y,po=iA.z,sd=iA.w,run=smoothstep(1.,1.6,A),still=1.-smoothstep(.1,.4,A),old=smoothstep(.6,1.,iB.w),f=iB.z;float s=p.x<0.?-1.:1.;bool sit=po>6.5&&po<8.5;
  if(kd>5.5){p.x+=.222*iB.x;p.z-=.385;p.y-=.03;if(po>4.5&&po<6.5){float a=clamp(po-5.,0.,1.);p=rx(-1.5*a)*p;n=rx(-1.5*a)*n;p.y+=.1*a;}return;}
  if(kd>2.5&&kd<3.5){ // no two faces alike: width, jaw, nose, chin
   float jaw=smoothstep(1.665,1.56,p.y)*step(1.45,p.y);p.x*=.965+.07*hs(sd*91.)+jaw*(hs(sd*37.)-.5)*.17;float g=smoothstep(-.084,-.100,p.z)*smoothstep(.022,.0,abs(p.y-1.609))*smoothstep(.024,.008,abs(p.x));p.z-=g*(hs(sd*53.)-.45)*.013;p.x*=1.+g*(hs(sd*71.)-.5)*.6;p.y-=smoothstep(1.578,1.54,p.y)*step(1.5,p.y)*(hs(sd*17.)-.5)*.013;p.z+=smoothstep(.02,.0,abs(p.y-1.662))*smoothstep(-.06,-.09,p.z)*(hs(sd*29.)-.5)*.006;}
  else{float t=smoothstep(1.50,1.40,p.y);p.x*=mix(1.,iB.x,t);p.z*=mix(1.,.5+.5*iB.x,t);if(kd<.5||kd>3.5){float b=exp(-pow((p.y-1.08)/.15,2.));p.z-=iB.y*b*smoothstep(.06,-.10,p.z)*.10;p.x*=1.+iB.y*b*.12;}p.z-=(kd<1.5?1.:0.)*.004*sin(uTime*1.6+sd*30.)*smoothstep(.2,.0,abs(p.y-1.3))*smoothstep(0.,-.1,p.z);}
  if(kd>1.5&&kd<2.5){ // arms: they are sculpted standing out, first let them hang
   float bk=max(0.,-s*q),ua=s*w*.40*A*(.7+.6*hs(sd*13.)),fa=.16+.18*A+run*1.15+.22*max(0.,ua),az=.09+.05*iB.y;float wv=sin(uTime*2.1+sd*30.+s),R=s;
   if(still>.5&&po<.5)fa+=.05*wv;
   if(po>.5&&po<1.5){if(s>0.){ua=1.75+.06*sin(uTime*3.+sd*9.);fa=.12;az=.16;}}                                  // pointing
   else if(po>1.5&&po<2.5){ua=.95;fa=1.35;az=-.20;}                                                            // filming with a phone
   else if(po>2.5&&po<3.5){ua=2.1;fa=1.55;az=.35;}                                                             // arms over the head
   else if(po>3.5&&po<4.5){if(s>0.){ua=.50;fa=1.55;az=-.20;}}                                                  // phone or coffee
   else if(po>8.5&&po<9.5){ua=2.7+.22*sin(uTime*10.+sd*20.+s);fa=.35;az=.28;}                                  // cheering
   else if(po>9.5&&po<10.5){float tk=smoothstep(-.2,.6,sin(uTime*.55+sd*50.+s*.7));ua=.10+tk*(.42+.12*wv);fa=.35+tk*(.95+.25*sin(uTime*3.3+sd*11.+s*2.));az=.10+.10*tk*wv;}   // talking with the hands
   else if(po>10.5&&po<11.5){ua=.24+.05*s;fa=1.22;az=-.02;}                                                          // arms crossed
   else if(po>11.5&&po<12.5){ua=-.22;fa=.10;az=.72;}                                                          // hands on the hips
   else if(po>12.5&&po<13.5){if(s>0.){ua=.32;fa=1.02;az=.10;}}                                                 // a spear in the right hand
   if(sit){bool gr=po>7.5;ua=gr?(s>0.?.75:-.55):.62;fa=gr?(s>0.?.5:.05):.75;az=gr?.2:-.06;}
   float shx=mix(.168,.143,f)*iB.x;vec3 ks=vec3(s*shx,1.404,.007);mat3 m=rz(-s*.34*w1);p=m*(p-ks)+ks;n=m*n;
   vec3 ke=vec3(s*shx,1.404-mix(.275,.264,f),.014);m=rx(fa*w2);p=m*(p-ke)+ke;n=m*n;
   if(po>10.5&&po<11.5){m=ry(s*1.22*w2);p=m*(p-ke)+ke;n=m*n;p.z-=(s>0.?.045:.0)*w2;}else if(po>11.5&&po<12.5){m=rz(-s*1.62*w2);p=m*(p-ke)+ke;n=m*n;}
   m=rz(s*az*w1)*rx(ua*w1);p=m*(p-ks)+ks;n=m*n;}
  float thA,shA,thB,shB;if((kd>.5&&kd<1.5)||kd>3.5&&kd<4.5){legA(-1.,w,q,A,po,thA,shA);legA(1.,w,q,A,po,thB,shB);bool sk=kd>3.5;float m=sk?smoothstep(-.08,.08,p.x):step(0.,p.x),th=mix(thA,thB,m),sh=mix(shA,shB,m);
   if(sk){bool lg=aM.x>79.5&&aM.x<89.5;if(!sit&&lg)th*=.62;float k=smoothstep(.95,.1,p.y);p.z+=lg?k*.05*w*A:0.;}
   if(!sk){float an=smoothstep(.13,.05,p.y);if(an>0.){float lev=clamp(-(th+sh)*.85-max(0.,-th)*.9,-.9,.9);if(sit)lev=0.;vec3 k=vec3(0.,.075,.03);mat3 m2=rx(lev*an);p=m2*(p-k)+k;n=m2*n;}}
   vec3 kn=vec3(0.,.48,.004);mat3 mk=rx(sh*w2);p=mk*(p-kn)+kn;n=mk*n;vec3 hp=vec3(0.,.92,.01);mk=rx(th*w1);p=mk*(p-hp)+hp;n=mk*n;}
  if(kd>4.5){float k=w1;p.z+=k*(.045*sin(uTime*1.7+sd*30.+p.x*6.)+.28*min(A,1.6)+.02);p.x+=k*.03*sin(uTime*1.1+sd*20.+p.y*3.);if(sit){p.y=max(p.y,.90-.0*k);}}
  if(kd>2.5&&kd<3.5){float yw=still*(.55*sin(uTime*.31+sd*60.)*smoothstep(.2,.9,sin(uTime*.23+sd*33.))),pt=0.;if(po>.5&&po<2.5){pt=.36;yw=0.;}else if(po>3.5&&po<4.5||po>6.5&&po<7.5){pt=-.34;yw*=.3;}else if(po>9.5&&po<10.5){pt=.06*sin(uTime*2.2+sd*17.);yw=.12*sin(uTime*.9+sd*12.);}
   vec3 k=vec3(0.,1.49,.012);mat3 m=ry(yw*w1)*rx((pt+.05*A+.12*old)*w1);p=m*(p-k)+k;n=m*n;}
  if(!(kd>.5&&kd<1.5)){float up=kd>1.5&&kd<3.5?1.:smoothstep(.92,1.38,p.y),tw=.13*w*min(A,1.3)*up;if(kd>2.5&&kd<3.5)tw*=.25;mat3 m=ry(tw);p=m*p;n=m*n;vec3 k=vec3(0.,.95,0.);m=rx((-.04*A-.17*run-.13*old-(po>2.5&&po<3.5?.35:0.))*(kd>1.5&&kd<3.5?1.:smoothstep(.93,1.10,p.y)));p=m*(p-k)+k;n=m*n;}
  if(po>4.5&&po<6.5){float a=clamp(po-5.,0.,1.);p=rx(-1.5*a)*p;p.y+=.14*a;n=rx(-1.5*a)*n;}                 // knocked over
  else if(!sit){p.x+=still*.022*sin(uTime*.35+sd*40.)*smoothstep(.0,.95,p.y)+q*.012*min(A,1.)*smoothstep(.0,.9,p.y);p.y-=.030*w*w*min(A,1.3);p.y+=run*abs(q)*.05;}
  if(po>8.5&&po<9.5)p.y+=abs(sin(uTime*7.+sd*20.))*.08;if(sit)p.y-=po>7.5?.78:.40;}`;
const VARY='varying vec3 vR;varying vec3 vC;varying vec4 vC2;flat varying vec4 vQ;varying float vAO;flat varying float vMt;';
const VD=BEND+'attribute vec4 iS,iT,iU,iL,iH;'+VARY+`
 void dress(vec3 p){float r=aM.x;vR=p;vMt=r;vAO=aO;vC2=vec4(iU.rgb,iB.w);vec3 c=iT.rgb;float q=iT.w;
  if(r<.5){c=iS.rgb;vC2.rgb=iH.rgb;q=iS.w;if(iB.z>.5)q+=10.;if(iH.w>.5)q+=20.;}
  else if(r>13.5&&r<14.5||r>16.5&&r<17.5||r>83.5&&r<84.5){c=iU.w>1.5?vec3(.055,.06,.075):vec3(.62,.62,.60);}
  else if(r>14.5&&r<15.5||r>23.5&&r<24.5||r>24.5&&r<25.5||r>80.5&&r<81.5||r>84.5&&r<85.5||r>69.5&&r<70.5){c=iU.rgb;vC2.rgb=iT.rgb;}
  else if(r>20.5&&r<21.5)c=iT.rgb*.8;
  else if(r>29.5&&r<32.5){c=iL.rgb;q=iL.w;}
  else if(r>39.5&&r<41.5||r>43.5&&r<44.5||r>44.5&&r<45.5){c=iH.rgb;q=iU.w;}
  else if(r>41.5&&r<43.5){c=iU.rgb;q=iU.w;}
  else if(r>49.5&&r<50.5){float h=hs(iA.w*7.7);c=h<.35?vec3(.72):h<.6?vec3(.03):h<.8?iU.rgb:iT.rgb;}
  else if(r>50.5&&r<51.5){float h=hs(iA.w*7.7);c=h<.55?vec3(.022,.018,.016):h<.8?vec3(.11,.045,.02):iB.z>.5?iT.rgb*.7:vec3(.05,.03,.02);}
  else if(r>51.5&&r<54.5){float h=hs(iA.w*9.1);c=h<.4?vec3(.085,.042,.020):h<.7?vec3(.035,.022,.015):vec3(.15,.078,.035);if(r>52.5)c*=.75;}
  else if(r>70.5&&r<71.5){float h=hs(iA.w*5.3);c=h<.4?vec3(.13,.055,.022):h<.7?vec3(.02):iU.rgb*.6;}
  else if(r>25.5&&r<26.5){float h=hs(iA.w*3.1);c=h<.5?vec3(.16,.11,.07):h<.8?vec3(.30,.28,.25):vec3(.05,.04,.035);}
  vC=c;vQ=vec4(iU.w,iA.w,q,iB.z);}`;
const VDEP=BEND+'';
const PAINT=`
 float lin(float d,float w){float a=max(fwidth(d),1e-5);return 1.-smoothstep(w,w+a,abs(d));}float inn(float d){float a=max(fwidth(d),1e-5);return smoothstep(a,-a,d);}
 float knot(vec2 p){p.x*=3.14159;float a=sin(p.x),b=-a;return clamp(lin(p.y-a*.55,.17)+lin(p.y-b*.55,.17)+lin(abs(p.y)-.86,.07),0.,1.);}
`;
// everything below is in metres on the resting body: front is -z, his right is +x
const NEAR=`vec3 R=vR,c=vC;float m=vMt,sd=vQ.y,pt=vQ.z,ax=abs(R.x),fr=step(R.z,.0);bool fem=vQ.w>.5;float h1=h11(sd*311.),h2=h11(sd*173.+4.),h3=h11(sd*97.+9.),lum=dot(c,vec3(.3,.6,.1));vec3 V=normalize(cameraPosition-vWP),WN=normalize(vWN);float gz=1.-clamp(dot(WN,V),0.,1.);
 float sp=0.;vec3 gold=vec3(.80,.50,.16);
 if(m<.5){ // skin
  bool crop=pt>19.5;float mk=mod(pt,10.);vec3 hc=vC2.rgb;float age=vC2.a;gR=.50;float n1=vn(R.xy*210.+R.z*170.);c*=.93+.14*n1*.6+.07*vn(R.xy*38.+R.z*31.);
  if(R.y>1.505){vec3 lp=mix(c*vec3(.80,.50,.46),vec3(.45,.05,.07)*(lum*1.1+.35),fem?mk*.75:0.);
   c=mix(c,c*vec3(1.10,.80,.74),.55*exp(-(pow((ax-.043)/.017,2.)+pow((R.y-1.606)/.014,2.)))*fr);c=mix(c,c*vec3(1.05,.78,.72),.5*exp(-(R.x*R.x/.00012+pow((R.y-1.605)/.012,2.)))*step(R.z,-.09));if(R.z>-.03&&ax>.070)c*=vec3(1.03,.86,.82);
   if(R.z<-.052){
    float ey=1.6392+(h1-.5)*.0016,ec=.0315,e=(ax-ec)/(.0140+.0014*h2),k=max(0.,1.-e*e),bl=step(.965,fract(uTime*.23+sd*7.))*1.,open=mix(1.,.05,bl);
    float up=ey+(.0054+.0012*h3)*pow(k,.75)*open+.0008*e,lo=ey-.0043*k*open+.0008*e,fw=max(fwidth(R.y),1e-5);
    float in1=smoothstep(-fw,fw,up-R.y)*smoothstep(-fw,fw,R.y-lo)*step(abs(e),1.);
    c*=1.-.28*exp(-pow((R.y-up-.0045)/.0016,2.))*k;c*=1.-.20*exp(-pow((R.y-lo+.0050)/.0030,2.))*k*(.5+age);if(fem)c=mix(c,c*vec3(.72,.58,.62),mk*.7*smoothstep(up+.009,up,R.y)*step(up,R.y)*k);
    if(in1>0.){vec2 g=vec2(R.x-sign(R.x)*(ec+.0)-.0022*sin(uTime*.4+sd*40.),R.y-ey-.0006);float r=length(g);float th=atan(g.y,g.x);vec3 ir=h2<.52?vec3(.085,.038,.015):h2<.68?vec3(.13,.085,.03):h2<.84?vec3(.10,.19,.28):vec3(.10,.17,.10);if(lum<.18)ir=vec3(.045,.02,.01);
     ir*=.65+.7*vn(vec2(th*9.,r*500.));vec3 w=vec3(.50,.47,.44)*(1.-.35*e*e);w=mix(w,ir,smoothstep(.0064,.0056,r));w*=1.-.55*smoothstep(.0009,.0,abs(r-.0060));w=mix(w,vec3(.004),smoothstep(.0031,.0024,r));w*=.45+.55*smoothstep(.0,.0038,up-R.y);c=mix(c,w,in1);gR=mix(gR,.07,in1);sp=in1*smoothstep(.0014,.0007,length(g-vec2(.0019,.0021)));}
    float ls=smoothstep((fem?.0016+.0006*mk:.0011)+fw,0.,abs(R.y-up-.0003))*step(abs(e),1.08);c=mix(c,vec3(.012,.009,.008),ls*.92);c=mix(c,vec3(.03,.02,.018),.45*smoothstep(.0007+fw,0.,abs(R.y-lo))*step(abs(e),1.));
    float bt=(ax-.0125)/.0395,yb=1.6555+.0065*sin(clamp(bt,0.,1.)*2.35)-.0008+(h3-.5)*.002,wb=(fem?.0021:.0032)*(1.-.62*smoothstep(.35,1.,bt))*(.8+.5*h1);float bw=smoothstep(wb+.0010,wb*.35,abs(R.y-yb))*smoothstep(-.03,.06,bt)*smoothstep(1.04,.92,bt);c=mix(c,hc*.55+c*.06,bw*(.66+.34*vn(vec2(ax*900.+R.y*700.,R.y*160.))));
    float u=ax/(.0215+.0025*h2),q=max(0.,1.-u*u),yU=1.5759+(.0062+.0016*h1)*pow(q,.8)-.0017*exp(-pow(u/.17,2.)),yL=1.5755-(.0068+.0024*h3)*pow(q,.7);float li=smoothstep(yL-.0007,yL+.0007,R.y)*smoothstep(yU+.0007,yU-.0007,R.y)*step(u,1.);c=mix(c,lp*(R.y>1.5757?.82:1.),li*.85);gR=mix(gR,.32,li);c=mix(c,c*vec3(.22,.13,.12),smoothstep(.0009+fw,.0002,abs(R.y-1.5757-.0010*u*u*(h1-.3)))*step(u,1.04)*.9);
    c*=1.-.75*smoothstep(.0030,.0014,length(vec2(ax-.0062,(R.y-1.5985)*1.4)))*step(R.z,-.085);c*=1.-.22*exp(-pow((ax-.0145-(1.603-R.y)*.52)/.0016,2.))*smoothstep(1.606,1.598,R.y)*smoothstep(1.572,1.580,R.y)*(.4+1.6*age);
    c*=1.-age*age*.30*(lin(sin(R.y*760.+1.2*sin(ax*60.)),.20)*smoothstep(1.672,1.680,R.y)*smoothstep(.046,.030,ax)+lin(sin((R.y-1.639)*900.+(ax-.046)*200.),.25)*smoothstep(.0465,.050,ax)*smoothstep(.062,.055,ax)*smoothstep(.012,.006,abs(R.y-1.639)));
    if(h1>.90&&lum>.35)c=mix(c,c*vec3(.72,.50,.38),.6*smoothstep(.62,.8,vn(R.xy*420.))*smoothstep(.020,.0,abs(R.y-1.612)));}
   if(!fem){float jw=smoothstep(1.606,1.590,R.y-.35*max(0.,ax-.040))*smoothstep(1.505,1.535,R.y)*smoothstep(.012,-.015,R.z);float mo=1.-smoothstep(.0,.004,.024-ax)*smoothstep(.0,.003,.0085-abs(R.y-1.5755));c=mix(c,hc*.5+c*.18,mk*jw*mo*(.45+.5*vn(R.xy*700.+R.z*400.)));}
   if(crop){float hl=R.z<-.05?1.700+(-.05-R.z)*.2:R.z<.0?1.655+smoothstep(-.02,-.05,R.z)*.04:1.655-R.z*1.25;float k=smoothstep(hl-.003,hl+.004,R.y)*smoothstep(1.5,1.52,R.y);c=mix(c,hc*.8+c*.12,k*(.62+.35*vn(R.xy*900.+R.z*700.)));gR=mix(gR,.8,k);}
  }else if(R.y<1.0){c*=vec3(1.03,.93,.90);}
  gE+=c*vec3(1.,.32,.20)*(.035+.10*gz*gz)*uDay;
 }else if(m<21.5){ // tops
  float u=fract(R.x*30.),wv=vn(vec2(R.x*9.+R.y*3.,R.y*5.+R.z*9.));c*=.86+.26*wv;gR=.88;gN+=(vec3(vn(R.xy*34.+R.z*20.),vn(R.yz*31.+3.),vn(R.zx*33.+7.))-.5)*.16;
  float rl=1.-smoothstep(4.,11.,distance(cameraPosition,vWP));vec2 th=vec2(R.x+R.z*.6,R.y);c*=1.+rl*.16*(vn(th*vec2(900.,240.))-.5);
  if(m<10.5){ // t-shirt
   if(pt>.5&&pt<1.5)c=mix(c,vC2.rgb,step(.5,fract(R.y*17.)));
   else if(pt>1.5&&pt<2.5&&R.z<-.02){vec2 g=(R.xy-vec2(0.,1.295))/vec2(.085,.075);if(max(abs(g.x),abs(g.y))<1.){float a=vQ.x<.5?step(length(g),.86)*(1.-step(length(g),.62))+step(length(g*vec2(1.,1.4)),.42):vQ.x<1.5?step(.36,h21(floor(vec2(g.x*5.+9.,g.y*2.9+9.))+floor(sd*50.)))*step(.22,fract(g.y*2.9))*step(.16,fract(g.x*5.)):step(abs(abs(g.x)*.9+g.y*.75),.26);c=mix(c,vC2.rgb,a*.92);}}
   else if(pt>2.5){c=mix(c,vC2.rgb,step(.225,ax-(1.2-R.y)*-.25-.03));}
   c*=1.-.18*lin(length(vec2(R.x,(R.y-1.505)*1.25))-.077,.0016);c*=1.-.15*lin(R.y-(fem?.918:.885),.0012);
  }else if(m<11.5){ // shirt with buttons
   if(pt>.5&&pt<1.5){vec2 g=vec2(R.x+R.z*.4,R.y)*11.;float a=step(.55,fract(g.x)),b=step(.55,fract(g.y));c=mix(c,vC2.rgb,.5*a+.5*b);c=mix(c,vec3(.7),.35*(lin(fract(g.x)-.27,.03)+lin(fract(g.y)-.27,.03)));}
   else if(pt>1.5&&pt<2.5)c=mix(c,vC2.rgb,.75*lin(fract((R.x+R.z*.25)*62.)-.5,.09));
   if(R.z<.0){c*=1.-.30*lin(ax-.017,.0008);float b=length(vec2(R.x,mod(R.y+.012,.088)-.044));if(R.y<1.47){c=mix(c,vec3(.75,.73,.68),inn(b-.0052));c*=1.-.5*lin(b-.0058,.0009);}
    float px=R.x+.082;c*=1.-.30*step(R.y,1.342)*step(1.225,R.y)*(lin(abs(px)-.046,.0010)*step(abs(px),.05)+(lin(R.y-1.34,.0012)+lin(R.y-1.322,.0008)+lin(R.y-1.227,.0010))*step(abs(px),.046));}
  }else if(m<12.5){ // hoodie
   if(pt>.5&&pt<1.5&&R.z<0.){c*=1.-.45*lin(ax-.006,.0010);c=mix(c,vec3(.45),inn(ax-.0035)*step(.4,fract(R.y*160.)));}
   if(pt>1.5&&R.z<-.02){float a=step(abs(R.y-1.29),.030)*step(ax,.115)*step(.30,fract((R.x+.2)*21.+.4*floor(R.y*40.)))*step(.2,h21(vec2(floor((R.x+.2)*21.),floor(sd*90.))));c=mix(c,vC2.rgb,a*.9);}
   float rb=step(R.y,.955);c*=1.-rb*.30*step(.5,fract((R.x+R.z)*95.))-.25*lin(R.y-.957,.0015);if(R.z<-.02&&R.y<1.10&&R.y>.92)c*=1.-.28*lin(ax-.105-.35*min(0.,1.05-R.y),.0014);
  }else if(m<13.5){ // suit jacket
   c*=1.+rl*.25*(vn(vec2(R.x*260.,R.y*420.))-.5);if(pt>.5&&pt<1.5)c+=vec3(.05)*lin(fract(R.x*46.)-.5,.045);gR=.78;float ym=fem?.96:.93;
   if(R.z<0.){for(int i=0;i<2;i++){float b=length(vec2(R.x-.011,R.y-(fem?1.10:1.095)+.095*float(i)));c=mix(c,vec3(.018),inn(b-.0085));c+=vec3(.05)*lin(b-.0062,.0009);}
    c*=1.-.40*step(abs(ax-.118),.062)*(lin(R.y-ym,.0012)+lin(R.y-ym+.046,.0010));float px=R.x+.092;if(!fem){c*=1.-.35*step(abs(px),.042)*lin(R.y-1.305,.0014);if(h3>.6)c=mix(c,vC2.rgb*.6+.3,step(abs(px),.028)*step(1.306,R.y)*step(R.y,1.322+.012*(1.-abs(px)/.028)));}}
   else c*=1.-.3*lin(R.x,.0011);
  }else if(m<14.5){if(R.z<0.){c*=1.-.25*lin(ax-.015,.0008);}gR=.8;c*=1.-.12*step(.5,fract(R.x*140.))*step(1.5,vQ.x);}
  else if(m<15.5){float a=vQ.x<.5?step(.62,fract((R.x+R.y)*34.)):vQ.x<1.5?step(length(fract(vec2(R.x,R.y)*vec2(60.,60.)+vec2(.5,0.))-.5),.22):0.;c=mix(c*.8,c*.35+.25,a*.6);gR=.45;}
  else if(m<16.5){ // overcoat
   c*=.80+.30*vn(R.xy*160.+R.z*140.);if(pt>.5&&pt<1.5){vec2 g=vec2(R.x+R.z*.5,R.y)*9.;c*=1.-.30*step(.5,fract(g.x))-.25*step(.5,fract(g.y));}
   if(R.z<0.){for(int i=0;i<3;i++)for(int j=0;j<2;j++){if(!fem&&j==1)break;float b=length(vec2(j==1?ax-.050:R.x-.014,R.y-1.145+.115*float(i)));c=mix(c,vec3(.03,.022,.016),inn(b-.0115));c+=.06*lin(b-.0085,.001);}c*=1.-.42*step(abs(ax-.125),.070)*(lin(R.y-.945,.0014)+lin(R.y-.885,.0012));}else c*=1.-.35*lin(R.x,.0013)*step(R.y,1.0);
   c*=1.-.25*lin(R.y-(fem?.540:.578),.0014);
  }else if(m<17.5){c*=1.-.25*step(.5,fract(R.x*120.));}
  else if(m<18.5){gR=.42;c*=.92+.25*vAO;if(R.z<0.&&R.y<1.47){c*=1.-.5*lin(ax-.007,.0012);c=mix(c,vec3(.35),inn(ax-.0038)*step(.4,fract(R.y*150.)));}if(pt>.5)c=mix(c,vC2.rgb,step(1.30,R.y));}
  else if(m<19.5){ // knitted
   float k=fract(R.y*78.),j=fract((R.x+R.z*.7)*62.+.5*floor(R.y*78.));c*=1.-rl*.28*(smoothstep(.3,.0,k)+smoothstep(.25,.0,j));if(pt>.5&&pt<1.5){vec2 g=vec2((R.x+R.z)*24.,(R.y-1.30)*24.);float a=abs(fract(g.x)-.5)*2.+abs(fract(g.y)-.5)*2.;c=mix(c,vC2.rgb,step(abs(R.y-1.31),.062)*step(.9,a));c=mix(c,vC2.rgb,step(abs(abs(R.y-1.31)-.075),.005));}else if(pt>1.5)c=mix(c,vC2.rgb,step(.5,fract(R.y*9.)));c*=1.-.25*step(R.y,.925)*step(.5,fract((R.x+R.z)*110.));
  }else if(m<20.5){gR=.6;vec2 g=vec2(R.x+R.z*.8,R.y);if(pt>.5&&pt<1.5){vec2 q=fract(g*28.+.5*vec2(floor(g.y*28.),0.))-.5;c=mix(c,vC2.rgb,step(length(q),.20));}else if(pt>1.5){vec2 i=floor(g*17.),q=fract(g*17.)-.5-.25*(vec2(h21(i),h21(i+7.))-.5);float a=atan(q.y,q.x);c=mix(c,mix(vC2.rgb,vec3(.8,.75,.3),step(length(q),.07)),step(length(q),.22+.08*cos(a*5.)));}if(R.z<0.)c*=1.-.22*lin(R.x,.0010);}
  if(m>9.5&&m<14.)c*=1.;
 }else if(m<22.5){ // dress
  gR=.72;c*=.88+.2*vn(R.xy*6.+R.z*7.);vec2 g=vec2(atan(R.x,R.z)*1.3,R.y*5.5)*2.6;if(pt>.5&&pt<1.5){vec2 q=fract(g+.5*vec2(floor(g.y),0.))-.5;c=mix(c,vC2.rgb,step(length(q),.17));}else if(pt>1.5&&pt<2.5){vec2 i=floor(g*1.2),q=fract(g*1.2)-.5-.3*(vec2(h21(i),h21(i+7.))-.5);float a=atan(q.y,q.x)+h21(i)*6.;c=mix(c,vec3(.05,.12,.04),step(length(q-vec2(.16,-.12)),.13));c=mix(c,mix(vC2.rgb,vec3(.8,.7,.25),step(length(q),.08)),step(length(q),.25+.09*cos(a*5.)));}else if(pt>2.5)c=mix(c,vC2.rgb,step(.5,fract(R.y*13.)));
  c*=1.-.35*lin(R.y-1.05,.004);
 }else if(m<24.5){c*=.75+.4*vn(vec2(R.x+R.z,R.y)*90.);if(vQ.x>.5)c=mix(c,vC2.rgb,step(.5,fract(R.y*14.)));}
 else if(m<25.5){ // cloak
  gR=.9;c*=.78+.3*vn(R.xy*7.)+.12*vn(vec2(R.x*700.,R.y*200.));float hm=R.y-.10;if(hm<.075+.02){float k=knot(vec2(atan(R.x,R.z)*11.,(hm-.045)/.032));c=mix(c,gold*.75,k*step(abs(hm-.045),.034));}
 }else if(m<26.5){c*=.45+1.0*vn(vec2(atan(R.x,R.z)*60.,R.y*70.+vn(R.xz*60.)*4.));gR=1.;}
 else if(m<32.5){ // legs
  gR=.86;float ys=R.y;if(m<30.5){float cx=fem?.088:.099;if(pt<.5){ // denim
    c*=.80+.35*vn(R.xy*7.+R.z*5.);c+=vC*.55*exp(-pow((ax-cx)/.040,2.))*fr*(smoothstep(.45,.70,ys)*smoothstep(.92,.75,ys)+.6*exp(-pow((ys-.49)/.06,2.)));c*=1.+rl_(vWP)*.30*(vn(vec2((R.x+R.y+R.z)*330.,(R.x-R.y)*40.))-.5);vec3 st=vec3(.42,.24,.08);
    float sm=lin(R.z-.004,.0011)*step(cx,ax);c*=1.-.35*sm;if(R.z<0.){float p=lin(length(vec2(ax-.150,ys-.985))-.062,.0010)*step(ys,.985);c=mix(c,st,p*.7);c=mix(c,st,.6*lin(R.x+.020,.0009)*step(.87,ys));}else{vec2 q=vec2(ax-.085,ys-.875);float b=max(abs(q.x)-.055,abs(q.y)-.062-.012*(1.-abs(q.x)/.055)*step(q.y,0.));c=mix(c,st,lin(b,.0010)*.75);c=mix(c,st,.6*lin(q.y-.03-.012*cos(q.x*80.),.0008)*step(abs(q.x),.05));}
    c=mix(c,st,.5*lin(ys-(fem?.095:.066),.0009));}
   else{c*=.90+.18*vn(R.xy*8.+R.z*5.);if(pt>1.5){c*=1.+.25*lin(ax-cx,.0016)*step(ys,.88);}c*=1.-.3*lin(length(vec2(ax-.165,ys-.93))-.05,.0010)*fr*step(ax,.165);}
   if(ys>.975)c=mix(c,vec3(.03,.02,.015),.85);
  }else{c*=.88+.2*vn(R.xy*8.+R.z*6.);if(pt>.5){vec2 g=vec2(atan(R.x,R.z)*2.2,R.y*13.);c=mix(c,vC2.rgb,.45*step(.55,fract(g.x*1.9))+.45*step(.55,fract(g.y)));}}
 }else if(m<45.5){ // hair and hats
  if(m<41.5||m>43.5&&m<44.5){float a=atan(R.x,R.z-.01)+.0*R.y;float s1=vn(vec2(a*64.+3.*vn(R.xy*22.),R.y*(m>40.5?60.:14.)+R.z*9.)),s2=vn(vec2(a*170.,R.y*30.));c*=.45+.75*s1+.35*s2;gR=.46;vec3 L=normalize(uSun+V);float t=abs(dot(WN,normalize(vec3(L.x,L.y,L.z))));gE+=(c*.9+.02)*pow(smoothstep(.55,1.,t),3.)*(.35+.65*s1)*.35*uDay;gN+=vec3(s1-.5,0.,s2-.5)*.5;if(m>40.5&&m<41.5)gR=.85;}
  else if(m<42.5){c*=.85+.2*vn(R.xy*300.);if(R.z<-.06&&R.y>1.705){vec2 g=vec2(R.x,R.y-1.732)/.022;c=mix(c,vec3(.75),step(length(g),1.)*step(.45,fract(length(g)*1.7+vQ.x*.3)));}c*=1.-.35*lin(sin(atan(R.x,R.z-.01)*3.),.05)*step(1.70,R.y);}
  else if(m<43.5){c*=.7+.45*step(.5,fract(atan(R.x,R.z-.01)*11.));if(vQ.x>.5&&vQ.x<1.5)c=mix(c,vec3(.7),step(abs(R.y-1.735),.008));}
  else c*=.86+.22*vn(R.xy*20.);
 }else if(m<54.5){ // shoes and belts
  if(m<50.5){gR=.7;c*=.85+.2*vn(R.xz*90.);if(R.y<.026)c=vec3(.62,.60,.57)*(.8+.2*step(.012,R.y));else{float zz=-R.z;if(R.y>.062&&zz>.03&&zz<.11)c=mix(c,vec3(.78),step(.45,fract(zz*75.))*step(abs(ax-(fem?.088:.100)-.0),.022));c=mix(c,vec3(.75)-c*.5,lin((zz-.02)*.7+R.y-.055,.0055)*step(R.y,.075)*step(zz,.075));}}
  else if(m<51.5){gR=.24;if(R.y<.018)c*=.4;c*=1.-.4*lin(-R.z-.105,.0011);sp=0.;gE+=skyCol(reflect(-V,WN))*.05*uDay;}
  else if(m<52.5){gR=.55;c*=.65+.5*vn(R.xy*42.+R.z*37.);if(R.y<.024)c*=.4;float b=fract(R.y*8.5);if(R.y>.14&&vQ.w<.5)c*=1.-.45*step(b,.16);c*=1.-.35*lin(R.z-.02,.0015)*step(.1,R.y);}
  else{gR=.55;c*=.7+.45*vn(R.xy*60.+R.z*50.);if(m>53.5){vec2 g=fract(vec2(atan(R.x,R.z)*9.,R.y*44.))-.5;float d=length(g*vec2(1.,1.));if(R.y>1.0){c=mix(c,gold,step(d,.2)*.8);gM=step(d,.2)*.8;}}c*=1.+.3*lin(fract(R.y*24.)-.5,.03);}
 }else if(m<60.5){c=gold;gM=1.;gR=.28+.2*vn(R.xy*90.);gE+=envCol(reflect(-V,WN),.4)*gold*.30;}
 else if(m<77.5){
  if(m<70.5){gR=.8;c*=.8+.25*vn(R.xy*30.);c*=1.-.45*lin(length(vec2(R.x*.9,R.y-1.24))-.128,.0014)*step(.2,R.z);c=mix(c,vec3(.4),lin(R.y-1.195,.0018)*step(.24,R.z)*step(ax,.085));if(R.z<.09)c*=.5;}
  else if(m<71.5){gR=.38;c*=.8+.3*vn(R.yz*40.);c*=1.-.35*lin(R.y-.875,.0012);if(length(vec2(R.y-.868,R.z))<.010){c=gold;gM=1.;gR=.3;}}
  else if(m<72.5){c=vec3(.012);gR=.12;if(dot(WN,V)>0.&&vWN.y>.2)gE+=vec3(.35,.5,.75)*(.25+.5*step(.4,fract(R.z*40.)))*(.4+.8*uNight);}
  else if(m<73.5){c=h1<.6?vec3(.012):h1<.8?vec3(.12,.05,.02):vec3(.35,.24,.10);gR=.25;}
  else if(m<74.5){c=vec3(.010);gR=.05;gE+=envCol(reflect(-V,WN),.3)*.35*(.3+.7*gz);}
  else if(m<75.5){c=vec3(.6);}
  else if(m<76.5){c=vec3(.10,.055,.026)*(.7+.6*vn(vec2(R.x*300.,R.y*8.)));if(fract(R.y*1.6)<.05){c=gold;gM=1.;gR=.3;}}
  else{c=vec3(.10,.55,.65);gE+=vec3(.12,.85,.95)*(.7+1.3*smoothstep(.02,.0,ax-.0))*1.1;}
 }else{ // Asgard
  c*=.82+.28*vn(vec2(R.x*8.+R.y*3.,R.y*5.+R.z*8.));gR=.86;gN+=(vec3(vn(R.xy*34.+R.z*20.),vn(R.yz*31.+3.),vn(R.zx*33.+7.))-.5)*.16;c*=1.+.18*(vn(vec2((R.x+R.z*.6)*800.,R.y*260.))-.5);
  float a=atan(R.x,-R.z),hy=m<80.5?.60:m<81.5?(fem?.10:0.):m<82.5?.70:m<83.5?.06:m<86.5?.05:m<87.5?.24:0.,hw=m>85.5&&m<86.5||m>82.5&&m<83.5?.055:.036,tr=0.;if(hy>0.){float v=(R.y-hy-hw*1.05)/hw;tr=step(abs(v),1.05)*step(R.y,.9);if(tr>0.)c=mix(c*.55,m<82.5&&m>81.5?c*1.9:gold*.8,knot(vec2(a*(m>85.5||m>82.5?13.:15.),v)));}
  if(m<80.5||m>82.5&&m<83.5){ // tunic, robe: a band round the neck and down the front
   float d=m<80.5?length(vec2(R.x,(R.y-1.50)*1.2))-.088:ax-.020-.9*max(0.,R.y-1.20)*.32;if(R.z<0.&&(m<80.5?R.y>1.30:R.y>.12)){float v=d/.017-(m<80.5?0.:1.);if(abs(v)<1.05)c=mix(c*.55,gold*.8,knot(vec2(m<80.5?atan(R.x,1.5-R.y)*5.:R.y*22.,v)));}
  }else if(m<81.5)c*=.9;
  else if(m<82.5){vec3 lt=h2<.4?vec3(.085,.042,.020):h2<.7?vec3(.035,.024,.018):vec3(.12,.065,.032);if(pt>.5){c=lt*(.7+.6*vn(R.xy*30.+R.z*24.));gR=.55;}if(R.z<0.&&R.y>1.1){float z=fract(R.y*22.);c*=1.-.6*lin(ax-.010,.0016);c=mix(c,vec3(.16,.10,.05),lin(ax-abs(z-.5)*.045,.0035)*step(ax,.024));}if(R.z<.0){c*=1.-.35*lin(fract(ax*13.)-.5,.03)*step(1.1,R.y);}}
  else if(m<84.5){c=vec3(.55,.52,.45);}else if(m<85.5){c*=.8+.4*step(.5,fract(R.y*60.+a));}
  else if(m<86.5){if(R.z<-.03&&ax<.052*(1.+(R.y-1.08)*1.1)&&R.y>1.10&&R.y<1.40){vec2 g=vec2(R.x*30.,R.y*30.);float k=lin(abs(fract(g.x+g.y)-.5)-.0,.05)+lin(abs(fract(g.x-g.y)-.5)-.0,.05);c=mix(vC2.rgb,gold*.8,min(k,1.));}c=mix(c,gold*.8,lin(length(vec2(R.x,(R.y-1.505)*1.25))-.092,.0045));}
  else if(m<87.5){float v=(R.y-1.335)/.022;if(abs(v)<1.&&ax>.0)c=mix(c*.5,gold*.8,knot(vec2(a*9.,v)));}
  else if(m<90.5){vec2 g=vec2((R.x+R.z*.7)*85.,R.y*85.);g.x+=.5*mod(floor(g.y),2.);float r=length(fract(g)-.5);c=vec3(.10,.105,.115)*(.4+1.3*lin(r-.36,.09));gM=.8;gR=.42;}
  else if(m<91.5){c=vec3(.17,.19,.22)*(.8+.35*vn(R.xy*14.+R.z*11.));gM=.9;gR=.30+.2*vn(R.xy*60.);float ed=smoothstep(.62,.30,vAO);if(R.z<-.09&&R.y>1.03&&R.y<1.45){float k=lin(ax-.125+.35*abs(R.y-1.25),.0045)+lin(length(vec2(R.x,R.y-1.33))-.030,.0040)+lin(length(vec2(R.x,R.y-1.33))-.016,.003);c=mix(c,gold,min(k,1.));}if(R.y>1.62)c=mix(c,gold,step(abs(R.y-1.690),.0085));if(R.y<.95&&R.y>.6)c=mix(c,gold,lin(fract((atan(R.x,-R.z)/3.14159*7.)+.5)-.5,.45)*0.+lin(fract((R.y-.70)/.085)-.10,.07));if(R.y<.6)c=mix(c,gold,lin(ax-.100,.004)*step(R.y,.45)*fr+step(abs(R.y-.535),.008));gE+=envCol(reflect(-V,WN),.4)*c*.45;}
  else{c=gold*(.75+.4*vn(R.xy*40.+R.z*30.));gM=1.;gR=.28;c*=1.-.5*lin(knot(vec2(atan(R.x,R.z)*6.,fract(R.y*14.)*2.4-1.2))-.5,.3)*.6;gE+=envCol(reflect(-V,WN),.4)*c*.35;}
 }
 if(m>.5)gE+=c*pow(gz,3.)*.06*uMid;gE+=sp*vec3(.9)*(.25+.75*uDay);c*=mix(1.,vAO,.55);gE*=mix(1.,vAO,.4);gE+=c*vec3(1.,.66,.36)*.05*uNight;diffuseColor.rgb=c;`;
const FARC=`vec3 R=vR,c=vC;float m=vMt,ax=abs(R.x),pt=vQ.z;gR=.8;c*=.86+.26*vn(vWP.xy*9.+vWP.z*7.);vec3 gold=vec3(.80,.50,.16);
 if(m<.5){gR=.55;if(R.z<-.05&&R.y>1.52){vec3 hc=vC2.rgb;c=mix(c,vec3(.03),.8*smoothstep(.011,.006,length(vec2(ax-.0315,(R.y-1.639)*1.7))));c=mix(c,hc*.6,.6*smoothstep(.005,.003,abs(R.y-1.660))*step(.012,ax)*step(ax,.05));c=mix(c,c*vec3(.7,.42,.40),smoothstep(.008,.005,abs(R.y-1.576))*step(ax,.021));}gE+=c*vec3(1.,.32,.2)*.045*uDay;}
 else if(m<20.5){if(m<10.5&&pt>.5&&pt<1.5)c=mix(c,vC2.rgb,.5);if(m>18.5&&pt>1.5)c=mix(c,vC2.rgb,step(.5,fract(R.y*9.)));if(m>17.5&&m<18.5){gR=.45;if(pt>.5)c=mix(c,vC2.rgb,step(1.30,R.y));}}
 else if(m>21.5&&m<22.5){if(pt>.5)c=mix(c,vC2.rgb,.3);}
 else if(m>29.5&&m<30.5){if(pt<.5)c*=1.12;}else if(m>39.5&&m<41.5||m>43.5&&m<44.5){c*=.75;gR=.6;}
 else if(m>49.5&&m<50.5){if(R.y<.028)c=vec3(.6);}
 else if(m>59.5&&m<60.5||m>91.5&&m<92.5){c=gold;gM=1.;gR=.35;}else if(m>75.5&&m<76.5)c=vec3(.10,.055,.026);else if(m>76.5&&m<77.5){c=vec3(.1,.55,.65);gE+=vec3(.12,.85,.95)*1.6;}
 else if(m>25.5&&m<26.5)c*=.8;else if(m>81.5&&m<82.5&&pt>.5)c=vec3(.075,.042,.022);else if(m>89.5&&m<90.5){c=vec3(.10,.105,.115);gM=.8;gR=.5;}else if(m>90.5&&m<91.5){c=vec3(.17,.19,.22);gM=.9;gR=.38;if(R.y>1.62)c=mix(c,gold,step(abs(R.y-1.690),.012));}
 float hy=m<79.5?0.:m<80.5?.60:m<81.5?0.:m<82.5?.70:m<83.5?.06:m<85.5?0.:m<86.5?.05:m<87.5?.24:0.;if(hy>0.&&abs(R.y-hy-.05)<.04)c=mix(c,gold*.6,.6);
 c*=mix(1.,vAO,.55);gE+=c*vec3(1.,.66,.36)*.05*uNight;diffuseColor.rgb=c;`;
const make=(near)=>{const m=new T.MeshStandardMaterial(),key=near?'pedN':'pedF';patch(m,key,{vd:VD,fd:VARY+PAINT+'float rl_(vec3 p){return 1.-smoothstep(4.,11.,distance(cameraPosition,p));}',fc:near?NEAR:FARC});const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\ndress(position);vec3 pj=position;bend(pj,objectNormal);').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=pj;')};return m};
let nearM,farM,depM;
const depth=()=>{const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.customProgramCacheKey=()=>'pedD';m.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VDEP).replace('#include <begin_vertex>','vec3 transformed=position;{vec3 nn=vec3(0.,1.,0.);bend(transformed,nn);}')};return m};
let geos=null,job=null;
/** for the criminals in thugs.js: the same pieces and the same paint on a body of their own */
export const pieces=()=>geos,PAINTS={VARY,VD,PAINT,NEAR,ROT};
/** fetch and unpack the pieces, once */
export function load(){return job||=(async()=>{const d=(await import('./people-data.js')).default,[p,n,a,i]=await Promise.all([un(d.p,Int16Array),un(d.n,Int8Array),un(d.a,Uint8Array),un(d.i,Uint16Array)]);geos={};
 for(const [k,[v0,v,i0,ni]] of Object.entries(d.idx)){const g={p:new Float32Array(v*3),n:new Float32Array(v*3),o:new Float32Array(v),a:a.slice(v0*4,v0*4+v*4),i:i.slice(i0,i0+ni)};for(let j=0;j<v;j++){for(let c=0;c<3;c++){g.p[j*3+c]=p[(v0+j)*3+c]/12000;g.n[j*3+c]=n[(v0+j)*4+c]/127}g.o[j]=n[(v0+j)*4+3]/127}geos[k]=g}
 nearM=make(true);farM=make(false);depM=depth()})()}
function mesh(name,cap,near){const d=geos[name],g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(d.p,3));g.setAttribute('normal',new T.BufferAttribute(d.n,3));g.setAttribute('aO',new T.BufferAttribute(d.o,1));g.setAttribute('aM',new T.BufferAttribute(d.a,4));g.setIndex(new T.BufferAttribute(d.i,1));
 const b=new T.InstancedInterleavedBuffer(new Float32Array(cap*NF),NF);b.setUsage(T.DynamicDrawUsage);FIELDS.forEach((f,i)=>g.setAttribute(f,new T.InterleavedBufferAttribute(b,4,i*4)));
 const m=new T.InstancedMesh(g,near?nearM:farM,cap);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.customDepthMaterial=depM;m.castShadow=!near;m.receiveShadow=true;m.frustumCulled=false;m.count=0;m.visible=false;m.name=name;m.userData.dyn=1;
 const q={m,b,n:0,cap};
 // the shadow of somebody close is thrown by the light figure: it stands in line behind those far away and is left out of the picture itself
 if(!near){q.all=0;m.onBeforeShadow=()=>{m.count=q.all};m.onAfterShadow=()=>{m.count=q.n}}return q}
/** a crowd of persons {look:{far,near:[pieces],cloak,v:28 numbers}}; every frame begin(), put() for each, end() */
const DIR=new T.Vector3();
export class Crowd{
 constructor(folk,near=26){this.group=new T.Group();this.near=near;this.ox=0;this.far={};this.bits={};this.tail=[];this.meshes=[];const n={},add=(o,k,c,b)=>{o[k]=mesh(k,c,b);this.group.add(o[k].m);this.meshes.push(o[k].m)};
  for(const p of folk){n[p.look.far]=(n[p.look.far]||0)+1;if(p.look.cloak)n.x_cloak=(n.x_cloak||0)+1}for(const k in n)add(this.far,k,n[k],false);
  const b={};for(const p of folk)for(const k of p.look.near)b[k]=(b[k]||0)+1;for(const k in b)add(this.bits,k,Math.min(near,b[k]),true)}
 /** cam: whoever stands outside the picture only throws a shadow */
 begin(cam){this.cam=cam;if(cam){cam.getWorldDirection(DIR);this.wide=Math.cos(Math.min(1.45,Math.atan(Math.tan(cam.fov*Math.PI/360)*Math.max(1,cam.aspect))*1.0+.38))}this.nn=0;this.nt=0;for(const k in this.far)this.far[k].n=0;for(const k in this.bits)this.bits[k].n=0}
 later(l,M,ph,A,po){const t=this.tail[this.nt]||=[null,new T.Matrix4(),0,0,0];this.nt++;t[0]=l;t[1].copy(M);t[2]=ph;t[3]=A;t[4]=po}
 set(q,i,M,v,ph,A,po){M.toArray(q.m.instanceMatrix.array,i*16);const a=q.b.array,o=i*NF;a.set(v,o);a[o]=ph;a[o+1]=A;a[o+2]=po}
 /** true when drawn in full detail */
 put(look,M,ph,A,po,close){const v=look.v;if(this.cam){const e=M.elements,c=this.cam.position,x=e[12]+this.ox-c.x,y=e[13]+1-c.y,z=e[14]-c.z,d=Math.hypot(x,y,z);if(d>5&&x*DIR.x+y*DIR.y+z*DIR.z<d*this.wide){this.later(look,M,ph,A,po);return false}}if(close&&this.nn<this.near){this.nn++;for(const k of look.near){if(k[0]==='p'&&k[1]==='h'&&!(po===2||po===4))continue;const q=this.bits[k];if(q.n<q.cap)this.set(q,q.n++,M,v,ph,A,po)}this.later(look,M,ph,A,po);return true}
  let q=this.far[look.far];this.set(q,q.n++,M,v,ph,A,po);if(look.cloak){q=this.far.x_cloak;this.set(q,q.n++,M,v,ph,A,po)}return false}
 end(){for(const k in this.far)this.far[k].all=this.far[k].n;for(let i=0;i<this.nt;i++){const [l,M,ph,A,po]=this.tail[i];let q=this.far[l.far];this.set(q,q.all++,M,l.v,ph,A,po);if(l.cloak){q=this.far.x_cloak;this.set(q,q.all++,M,l.v,ph,A,po)}}
  for(const o of[this.far,this.bits])for(const k in o){const q=o[k],n=q.all??q.n;q.m.count=q.n;q.m.visible=n>0;if(n){q.b.clearUpdateRanges();q.b.addUpdateRange(0,n*NF);q.b.needsUpdate=true;const im=q.m.instanceMatrix;im.clearUpdateRanges();im.addUpdateRange(0,n*16);im.needsUpdate=true}}}}
// ---- who wears what ----
/* cloth is never as loud as paint */const cs=(a,k=.74)=>a.map(C).map(c=>{const g=(c[0]*.3+c[1]*.6+c[2]*.1);return c.map(v=>(g+(v-g)*k)*(k<1?.86:1))}),SKIN=cs(['#f0c8a8','#e6b592','#dba67f','#c68c62','#a8703f','#8d5a3b','#75492f','#5a3929'],1);
export const HAIR=cs(['#120d0a','#1d140e','#2b1c12','#4a2f1b','#6b4526','#a07a44','#c2a060','#5c2a16'],1),GREY=cs(['#8c8a88','#b9b7b3','#6a6866'],1),DARKH=HAIR.slice(0,3);
const TOP=cs(['#23262b','#e8e4da','#7a2f2a','#2f4b6e','#4a5a3c','#8d8f92','#b98a3c','#5b3a5e','#1c4a48','#a9c0cf','#c46a4a','#d8b4b0','#2a3550','#d9d2bf']),SUIT=cs(['#23262d','#2b3344','#3a3a3c','#14161b','#4a4640','#5a5f66']),COAT=cs(['#8a6a45','#24262b','#3d4454','#5a4a3c','#6a6c6e','#3b2f2a','#48513c']),PUFF=cs(['#16181c','#2b3f5e','#7c2a26','#3f4d38','#c08a34','#5f6468','#8a8f94']),PALE=cs(['#eeeae0','#c9d8e6','#f0d9d0','#d8e2d0','#e8dfb8']),DRESS=cs(['#8a2734','#2c4a6b','#3f5f4a','#e2d7c2','#c98a96','#26282e','#d0a23e','#6a4a78']),ACC=cs(['#c8443c','#e8e0cc','#2f5f8f','#d9a441','#3d7a5a','#222428','#b05a80','#7f93a8']);
export const DENIM=cs(['#26364f','#3a5272','#1a2230','#5a7190','#17181b']),CHINO=cs(['#8a7a5c','#3a3c40','#5a5140','#2a3040','#6d6a62','#1b1c1f']);
export const v28=(sd,o)=>{const v=new Float32Array(NF);v[3]=sd;v[4]=o.bw;v[5]=o.belly;v[6]=o.f?1:0;v[7]=o.age;const c=(i,a,w)=>{v[i]=a[0];v[i+1]=a[1];v[i+2]=a[2];v[i+3]=w||0};c(8,o.skin,o.face);c(12,o.top,o.pat);c(16,o.acc,o.print);c(20,o.leg||[.1,.1,.1],o.cloth);c(24,o.hair,o.crop?1:0);return v};
/** one person of the city */
export function citizen(R){const f=R.c(.5),b=f?'f':'m',o={f,age:R()**1.4,bw:f?R.r(.92,1.12):R.r(.94,1.13),belly:0},k=R.i(0,7),near=['head_'+b];o.skin=SKIN[k];o.belly=R.c(.3)?R.r(.2,f?.6:1)*(o.bw>1?1:.5):0;
 o.hair=o.age>.8&&R.c(.8)?R.p(GREY):k>3?R.p(DARKH):R.p(HAIR);o.face=f?(R.c(.55)?R.r(.4,1):0):R.c(.5)?R.r(.35,.9):0;let far,arms='hand_'+b,shoe;
 // hair
 const h=R();if(f){if(h<.05)near.push('h_hijab'),o.hair=R.p(ACC);else near.push(k>4&&h<.45?'h_afro':h<.24?'h_long':h<.42?'h_wavy':h<.58?'h_bob':h<.76?'h_pony':h<.88?'h_bun':h<.93?'h_curl':'h_braid')}
 else if(h<.13)o.crop=1;else if(h<.20)near.push('h_cap');else if(h<.26)near.push('h_beanie');else if(h<.31){/* bald */if(o.age<.4)o.age=.5}else near.push(k>4&&h<.75?'h_curl':h<.62?'h_short':h<.95?'h_part':'h_mane');
 if(!f&&R.c(.2)){near.push('beard');o.face=.9}if(R.c(.16))near.push('glasses');
 // clothes
 const t=R();o.top=R.p(TOP);do o.acc=R.p(ACC);while(Math.abs(o.acc[0]-o.top[0])+Math.abs(o.acc[1]-o.top[1])+Math.abs(o.acc[2]-o.top[2])<.18);o.print=R.i(0,2);o.pat=0;o.leg=R.p(DENIM);o.cloth=0;const chino=()=>{o.leg=R.p(CHINO);o.cloth=1};
 if(!f){if(t<.24){near.push('m_tee');far='fm_tee';arms='arm_m';o.pat=R.p([0,0,1,2,2,3]);if(R.c(.28)){near.push('m_shorts','leg_m');chino();shoe='s_sneak'}else if(R.c(.3))chino()}
  else if(t<.44){near.push('m_shirt');far='fm_shirt';o.pat=R.p([0,1,1,2]);if(!o.pat&&R.c(.6))o.top=R.p(PALE);if(R.c(.5))chino()}
  else if(t<.62){near.push('m_hoodie');far='fm_hoodie';o.pat=R.i(0,2);shoe='s_sneak'}
  else if(t<.76){near.push('m_puffer');far='fm_hoodie';o.top=R.p(PUFF);o.pat=R.c(.3)?1:0;if(R.c(.3))chino()}
  else if(t<.90){near.push('m_suit');far='fm_suit';o.top=R.p(SUIT);o.leg=o.top;o.cloth=2;o.pat=R.c(.3)?1:0;shoe='s_dress'}
  else{near.push('m_coat');far='fm_coat';o.top=R.p(COAT);o.pat=R.c(.2)?1:0;chino();o.cloth=2;shoe='s_dress'}
  if(!near.includes('m_shorts'))near.push('m_jeans');near.push(shoe||(R.c(.6)?'s_sneak':R.c(.6)?'s_dress':'s_boot'))}
 else{if(t<.17){near.push('f_tee');far='ff_tee';arms='arm_f';o.pat=R.p([0,0,1,2])}
  else if(t<.34){near.push('f_blouse');far='ff_blouse';o.pat=R.i(0,2);if(!o.pat)o.top=R.p(PALE)}
  else if(t<.52){near.push('f_sweater');far='ff_blouse';o.pat=R.p([0,0,1,2])}
  else if(t<.68){near.push('f_dress','leg_f');far='ff_dress';arms='arm_f';o.top=R.p(DRESS);o.pat=R.i(0,3);shoe=R.c(.6)?'s_heel':'s_fsneak'}
  else if(t<.78){near.push('f_puffer');far='ff_blouse';o.top=R.p(PUFF);o.pat=R.c(.3)?1:0}
  else if(t<.88){near.push('f_blazer');far='ff_blouse';o.top=R.p(SUIT);chino();o.cloth=2;shoe='s_heel'}
  else{near.push('f_coat');far='ff_coat';o.top=R.p(COAT);shoe=R.c(.6)?'s_fboot':'s_heel'}
  if(!near.includes('f_dress')){if(t>=.17&&t<.52&&R.c(.35)){near.push('f_skirt','leg_f');far='ff_skirt';o.leg=R.p([...CHINO,...DRESS]);o.cloth=R.c(.4)?1:0;shoe||=R.c(.5)?'s_fboot':'s_heel'}else near.push('f_jeans')}
  near.push(shoe||(R.c(.55)?'s_fsneak':'s_fboot'))}
 near.push(arms,'phone_'+b);const a=far==='fm_coat'||far==='ff_coat'||near.includes(b+'_puffer')?.3+R():R();if(a<.14)near.push('pack_'+b);else if(a<.24)near.push('satchel_'+b);else if(f&&a<.52)near.push('bag');if(R.c(.35)&&!near.includes('h_hijab')&&(far.endsWith('coat')||far==='fm_suit'||near.includes('f_sweater')||near.includes('f_blazer')))near.push('scarf_'+b);
 return{far,near,old:o.age>.8,f,v:v28(R(),o)}}
const WOOL=cs(['#2f6f78','#7a4a2e','#c9b48c','#274b63','#8a6a3a','#6a2f2c','#3d5a4a','#d8cdb4','#44506a','#9a5a34','#5a3f5e','#2f3a44']),LINEN=cs(['#d8cdb4','#b9a57e','#8f9aa0','#c7bda6','#6f7f78']),CLOAK=cs(['#1f5a68','#23385c','#6a1f1c','#3b2c22','#2f4636','#4a4d55']),NORSE=cs(['#c79a55','#a8733a','#6b4526','#d9c08a','#8f4a28','#4a2f1b','#201712','#8c3f1c'],1);
/** one of the gods of Asgard, or a guard */
export function asgardian(R,guard){const f=!guard&&R.c(.48),b=f?'f':'m',o={f,age:R()**1.5,bw:f?R.r(.95,1.08):R.r(1.0,1.15),belly:!f&&!guard&&R.c(.2)?R.r(.2,.8):0,face:f?R.r(0,.7):R.r(.2,.8),pat:0,print:0,cloth:1},k=R.c(.72)?R.i(0,2):R.i(3,7),near=['head_'+b,'hand_'+b];
 o.skin=SKIN[k];o.hair=o.age>.78?R.p(GREY):k>4?R.p(DARKH):R.p(NORSE);o.top=R.p(WOOL);o.acc=R.p(CLOAK);o.leg=R.p(CHINO);let far,cloak=false;
 if(guard){o.age*=.6;o.leg=C('#1a1c20');near.push('a_guard','a_helm','a_greave','m_jeans','s_boot','cloak_m','a_spear');if(R.c(.6))near.push('beard');return{far:'fa_guard',cloak:true,near,guard,f:false,v:v28(R(),o)}}
 if(f){const t=R();near.push(R.p(['h_braid','h_braid','h_long','h_wavy','h_bun','h_long']));if(t<.5){near.push('a_gown');far='fa_gown'}else{near.push('a_apron');far='fa_apron';o.acc=R.p(LINEN)}if(R.c(.25))near.push('circlet')}
 else{const t=R(),h=R();near.push(h<.45?'h_mane':h<.75?'h_part':'h_short');if(R.c(.72))near.push(o.age>.5&&R.c(.7)?'longbeard':'beard');if(t<.36){near.push('a_tunic','m_jeans','s_boot');far='fa_tunic'}else if(t<.74){near.push('a_jerkin','m_jeans','s_boot');far='fa_jerkin';o.acc=R.p(LINEN);o.pat=R.c(.7)?1:0}else{near.push('a_robe','s_boot');far='fa_robe'}if(R.c(.10))near.push('circlet')}
 if(R.c(.3)&&far!=='fa_jerkin'&&far!=='fa_apron'){cloak=true;near.push('cloak_'+b)}
 return{far,near,cloak,f,old:o.age>.8,v:v28(R(),o)}}
export{SKIN};
