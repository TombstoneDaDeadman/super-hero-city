// How everyday people look, in the city and in Asgard: sculpted pieces (heads, hair, clothes, shoes, bags, armour) that are put together
// into persons, painted in the shader, and bent there too. Close by a person is drawn piece by piece; further off as one light figure.
import * as T from 'three';
import {C,RNG,clamp} from './util.js';
import {patch,U} from './shaders.js';
import {un} from './powerhero.js';
// per person (32 numbers): iA step, stride, pose, seed; iP the pose before, how far on the way to the new one, head turn, half a stride in metres; iB width, belly, woman, age; then colour and one number each:
// iS skin + beard shadow or make-up, iT top + pattern, iU second colour + print, iL legs + cloth, iH hair + cropped
const FIELDS=['iA','iB','iS','iT','iU','iL','iH','iP'],NF=32;
const ROT=`mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}float hs(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}`;
// aM: material, how it moves (0 trunk 1 leg 2 arm 3 head 4 skirt 5 cape 6 a spear, which stays upright), weight of the first joint, weight of the second
const BEND=`uniform float uTime;attribute vec4 aM,iA,iB,iP;`+ROT+`
 float kind(){return mod(aM.y,16.);}float ao(){return floor(aM.y/16.)/4095.;}   // a graphics card takes 16 attributes: the shading of the folds travels with the kind
 // 1 while the pose lies between a and b, and on the way there or back a part of it
 float is(float a,float b){return mix(step(a,iP.x)*step(iP.x,b),step(a,iA.z)*step(iA.z,b),iP.y);}
 float bench_(){return is(6.5,7.5)+is(45.5,47.5);}
 // blows (poses 30 to 35: chop, sweep, thrust or throw): how far one has come, 0 the stance, .6 wound up, 1 struck
 float blow(float a){return iA.z>a-.5&&iA.z<a+1.5?clamp(iA.z-a,0.,1.):iP.x>a-.5&&iP.x<a+1.5?clamp(iP.x-a,0.,1.):0.;}
 vec3 way(vec3 a,vec3 b,vec3 c,float k){return k<.6?mix(a,b,smoothstep(0.,.6,k)):mix(b,c,smoothstep(.6,1.,k));}float way(float a,float b,float c,float k){return way(vec3(a),vec3(b),vec3(c),k).x;}
 float bob(float A,float run){float c=cos(2.*iA.x-mix(.88,-.88,run));return min(A,1.)*mix(-.010-.022*min(A,1.2)+.022*c,-.070-.018*c,run);}   // the hips are highest over the standing leg, in a run in the air
 float rest_(){return clamp(sin(uTime*.33+iA.w*40.)*2.4,-1.,1.);}                                              // which leg carries the weight while standing
 // a leg: where the foot is, then how hip and knee get it there. th hip forward, sh knee, an the sole against the shin
 void legA(float s,float A,float run,float still,float dh,out float th,out float sh,out float an){
  float d=mix(.60,.36,run),k=min(A,1.),u=fract((iA.x+1.5708)/6.28318+(s>0.?0.:.5)),hs_=iP.w,F,fp,up=0.;
  float off=mix(.66,.85,run),hit=.26*(1.-run);
  if(u<d){float g=u/d;F=hs_*(1.-2.*g);fp=hit*(1.-smoothstep(0.,.20,g))-off*pow(smoothstep(.55,1.05,g),1.2);}
  else{float g=(u-d)/(1.-d),g2=g*g,g3=g2*g,m=-2.*hs_*(1.-d)/d;F=-(2.*g3-3.*g2+1.)*hs_+(g3-2.*g2+g)*m*.6+(3.*g2-2.*g3)*hs_+(g3-g2)*m*.5;
   fp=mix(-off*.984,hit,smoothstep(.05,.9,g))-mix(.25,.70,run)*sin(3.14159*min(1.,g*1.5))*(1.-g);up=mix(.045,.25,run)*sin(3.14159*pow(g,.8))*k;}
  F-=.055*k;fp*=k;
  float r=still*max(0.,-s*rest_());F+=r*.035;fp-=r*.17;
  float cf=cos(fp),sf=sin(fp),ay,az;if(fp<0.){ay=cf*.075-sf*.12;az=sf*.075+cf*.12-.12;}else{ay=cf*.075+sf*.05;az=sf*.075-cf*.05+.05;}   // over the ball of the foot, or the heel
  float y=.92+dh-(ay+up),z=F-az,D=clamp(length(vec2(y,z)),.30,.8445);
  th=atan(z,y)+acos(clamp((.1936+D*D-.164)/(.88*D),-1.,1.));sh=-acos(clamp((D*D-.3576)/.3564,-1.,1.));an=fp-th-sh;
  float a=bench_(),b=is(7.5,8.5),f=is(4.5,6.5);
  if(a+b>0.){th=mix(th,1.5,a);sh=mix(sh,-1.45,a);th=mix(th,s>0.?1.92:1.56,b);sh=mix(sh,s>0.?-1.02:-.10,b);an*=1.-a-b;}
  float ft=is(28.5,36.5)*still;if(ft>0.){float o=s>0.?-.30:.44,q=s>0.?-.34:-.52;th=mix(th,o,ft);sh=mix(sh,q,ft);an=mix(an,-o-q,ft);}        // feet apart, ready to strike
  float kn=is(19.5,20.5);if(kn>0.){th=mix(th,s>0.?-.06:1.46,kn);sh=mix(sh,s>0.?-1.50:-1.48,kn);an=mix(an,s>0.?-.75:.02,kn);}                 // on one knee, the left foot in front
  float gd=is(39.5,41.9)*still;if(gd>0.){th=mix(th,s>0.?-.16:.50,gd);sh=mix(sh,s>0.?-.30:-.50,gd);an=mix(an,s>0.?.12:0.,gd);}                       // on guard: the left foot in front, the knees soft
  if(f>0.){float q=clamp(iA.z>4.5&&iA.z<6.5?iA.z-5.:0.,0.,1.),c=sin(3.14159*q);th=mix(th,.75*c+.12+.10*s,f);sh=mix(sh,-1.25*c-.22-.16*s,f);an=mix(an,-.35*q,f);}}
 // an arm in a pose: a = shoulder forward, elbow, out to the side; e = the forearm turned in, and swung across
 void armP(float s,float po,float A,float run,float still,out vec3 a,out vec2 e){float w=sin(iA.x),l=sin(iA.x-.45),sd=iA.w,wv=sin(uTime*2.1+sd*30.+s);e=vec2(0.);
  float ua=s*w*(.40+.22*run)*A*(.75+.5*hs(sd*13.))-.05*A;a=vec3(ua,.16+.16*A+run*1.05+(.26+.2*run)*max(-.4,s*l)*A,.09+.05*iB.y);a+=still*vec3(.05*sin(uTime*.41+sd*21.+s),.05*wv,.012*sin(uTime*1.6+sd*30.));
  if(po<.5)return;
  if(po<1.5){if(s>0.)a=vec3(1.75+.06*sin(uTime*3.+sd*9.),.12,.16);}                                       // pointing
  else if(po<2.5)a=vec3(.95+.02*wv,1.35,-.20);                                                             // filming with a phone
  else if(po<3.5)a=vec3(2.1+.10*w*A,1.55+.08*sin(uTime*9.+sd*9.),.35);                                     // arms over the head
  else if(po<4.5){if(s>0.)a=vec3(.50+.02*wv,1.55+.10*smoothstep(.7,1.,sin(uTime*.6+sd*22.)),-.20);}       // phone or coffee
  else if(po<6.5){float q=clamp(iA.z>4.5&&iA.z<6.5?iA.z-5.:0.,0.,1.);a=vec3(.9*sin(3.14159*q)+.15,.55,.25+.75*q);}   // thrown over, arms out
  else if(po<7.5)a=vec3(.62,.75+.03*wv,-.06);else if(po<8.5)a=s>0.?vec3(.75,.5,.2):vec3(-.55,.05,.2);     // sitting on a bench, on the grass
  else if(po<9.5)a=vec3(2.7+.22*sin(uTime*10.+sd*20.+s),.35+.25*sin(uTime*10.+sd*20.+s+1.),.28);         // cheering
  else if(po<10.5){float tk=smoothstep(-.2,.6,sin(uTime*.55+sd*50.+s*.7));a=vec3(.10+tk*(.42+.12*wv),.35+tk*(.95+.25*sin(uTime*3.3+sd*11.+s*2.)),.10+.10*tk*wv);}   // talking with the hands
  else if(po<11.5){a=vec3(.24+.05*s,1.22+.02*wv,-.02);e.x=1.22;}                                           // arms crossed
  else if(po<12.5){a=vec3(-.22,.10,.72+.02*wv);e.y=1.62;}                                                  // hands on the hips
  else if(po<13.5){if(s>0.)a=vec3(.32,1.02,.10);}                                                          // a spear in the right hand
  else if(po<14.5){if(s<0.){a=vec3(.62,1.62,.10);e.x=.95;}}                                                // what time is it
  else if(po<15.5){if(s>0.){a=vec3(.52+.02*wv,2.12+.03*wv,-.02);e.x=.42;}else{a=vec3(.30,1.30,-.02);e.x=1.20;}}   // hand at the chin
  else if(po<16.5){a=vec3(-.52,.62,.16);e.y=.95;}                                                          // hands behind the back
  else if(po<17.5){if(s>0.){a=vec3(1.05,1.75+.08*sin(uTime*7.+sd*9.+.6),.62+.12*sin(uTime*7.+sd*9.));e.x=-.35+.35*sin(uTime*7.+sd*9.);}}      // waving
  else if(po<18.5){float t=.5+.5*sin(uTime*1.3+sd*9.);a=vec3(1.45+.08*t,2.25+.06*t,.42+.12*t);e.x=.30;}             // both hands to the mouth
  else if(po<19.5||po>20.5&&po<21.5){if(s>0.){a=vec3(.12,2.02+.01*wv,.10);e.x=1.12;}else if(po<19.5){a=vec3(-.42,.62,.14);e.y=.80;}}   // a bow, or a nod, with the right hand on the heart
  else if(po<20.5)a=s>0.?vec3(.30,.90,.08):vec3(.78,.42,.02);                                              // on one knee: one hand on the spear, one on the knee
  else if(po<22.5){if(s>0.)a=vec3(.36,.82,.10);}
  else if(po<23.5){float t=fract(uTime*.42+sd*7.),k=t<.62?smoothstep(.05,.60,t):1.-smoothstep(.62,.74,t);a=s>0.?mix(vec3(.62,.62,.04),vec3(2.15,1.35,.30),k):vec3(.74,.55,.0);}   // a smith at the anvil
  else if(po<24.5){if(s>0.)a=vec3(2.35,1.35,.30);}                                                         // something heavy on the shoulder
  else if(po<25.5){a=vec3(.62,1.02,.02)+.02*w*A;e.x=.30;}
  else if(po<26.5){float k=sin(uTime*2.1+sd*30.);a=s>0.?vec3(1.02,.42,.06-.20*k):vec3(1.12,.30,-.10+.10*k);}  // cutting corn, bent over it: the sickle in the right hand, the stalks in the left
  else if(po<27.5){if(s>0.)a=vec3(.02,.10,.20);}                                                           // a basket that hangs from the right hand
  else if(po<28.5){float k=smoothstep(-.4,.5,sin(uTime*.9+sd*20.));a=s>0.?mix(vec3(1.5,1.25,.05),vec3(2.75,.35,.08),k):vec3(.55,1.25,.02);}   // picking fruit from a bough   // a chest in both arms
  else if(po<29.5)a=s>0.?vec3(.62+.04*wv,1.05,.28):vec3(.72+.04*wv,1.30,.16);                              // weapon up, ready
  else if(po<31.5){float k=blow(30.);a=way(vec3(.62,1.05,.28),s>0.?vec3(2.75,1.15,.22):vec3(2.45,1.35,.05),s>0.?vec3(.78,.18,-.10):vec3(.70,.35,-.16),k);}   // from above, with both arms
  else if(po<33.5){float k=blow(32.);a=s>0.?way(vec3(.62,1.05,.28),vec3(1.20,.95,1.25),vec3(1.30,.12,-.42),k):way(vec3(.72,1.30,.16),vec3(1.05,1.25,-.10),vec3(-.30,.60,.55),k);}   // from the side
  else if(po<35.5){float k=blow(34.);a=s>0.?way(vec3(.62,1.05,.28),vec3(.55,2.05,.42),vec3(1.45,.06,-.04),k):way(vec3(.72,1.30,.16),vec3(1.30,.35,.02),vec3(-.15,.75,.40),k);}   // straight ahead
  else if(po<36.5)a=vec3(.45+.05*wv,.80,.95);                                                             // a roar, arms wide
  else if(po<41.9){ // sword and shield: 40 to 40.99 is how far a blow has come, 41 the shield held up against one
   if(s<0.){float b=step(40.995,po);a=mix(vec3(.42,1.30,.14),vec3(1.02,1.42,.06),b);e.x=.95+.02*wv;}
   else{float q=po-40.;if(q>.99)a=vec3(.30,1.25,.30);else{float u=smoothstep(0.,.42,q),h=smoothstep(.42,.60,q),k=smoothstep(.70,.99,q);a=mix(mix(mix(vec3(.38,1.45,.24),vec3(2.55,1.55,.42),u),vec3(.98,.18,-.16),h),vec3(.38,1.45,.24),k);e.x=.45*h*(1.-k);}}}
  else if(po<42.5){if(s>0.)a=vec3(2.45+.05*wv,.45,.10);}                                                    // a horn held high
  else if(po<43.5){if(s>0.)a=vec3(.55,1.35,.10);}                                                           // a horn or a jug in the right hand, ready
  else if(po<45.5){float q=clamp(po-44.,0.,1.);if(s<0.){a=vec3(1.50,.04,.10);}else{a=mix(vec3(1.25,.55,-.10),vec3(1.45,2.35,.55),q);e.x=mix(.7,.25,q);}}   // with a bow; the fraction is how far it is drawn
  else if(po<46.5){float t=fract(uTime*.09+sd*17.),k=smoothstep(.0,.08,t)*(1.-smoothstep(.24,.32,t));a=s>0.?mix(vec3(.62,1.05+.03*wv,.02),vec3(1.10,2.05,.18),k):vec3(.66,.92+.10*smoothstep(.5,.9,sin(uTime*.7+sd*31.)),-.05);if(s>0.)e.x=.35*k;}   // at table, drinking now and then
  else if(po<47.5){a=s>0.?vec3(2.35+.12*wv,.40,.12):vec3(.66,.92,-.05);}}
 void bend(inout vec3 p,inout vec3 n){float kd=kind(),w1=aM.z/255.,w2=aM.w/255.,w=sin(iA.x),q=cos(iA.x),A=iA.y,sd=iA.w,run=smoothstep(1.05,1.6,A),still=1.-smoothstep(.05,.45,A),old=smoothstep(.6,1.,iB.w),f=iB.z;float s=p.x<0.?-1.:1.;
  float sB=bench_(),sG=is(7.5,8.5),sit=sB+sG,fl=is(4.5,6.5),fa_=iA.z>4.5&&iA.z<6.5?clamp(iA.z-5.,0.,1.):0.;float kn=is(19.5,20.5),bo=is(18.5,19.5),nd=is(20.5,21.5),gb=is(21.5,22.5);still*=(1.-sit-fl)*(1.-kn-.7*(bo+gb));
  float dh=bob(A,run);
  float fight=is(28.5,36.5);bool wp=kd>5.5&&fight>0.;
  if(kd>5.5&&!wp){p.x+=.222*iB.x;p.z-=.385;p.y-=.03;if(fa_>0.){p=rx(-1.5*fa_)*p;n=rx(-1.5*fa_)*n;p.y+=.1*fa_;}return;}
  if(kd>2.5&&kd<3.5){ // no two faces alike: width, jaw, nose, chin
   float jaw=smoothstep(1.665,1.56,p.y)*step(1.45,p.y);p.x*=.965+.07*hs(sd*91.)+jaw*(hs(sd*37.)-.5)*.17;float g=smoothstep(-.084,-.100,p.z)*smoothstep(.022,.0,abs(p.y-1.609))*smoothstep(.024,.008,abs(p.x));p.z-=g*(hs(sd*53.)-.45)*.013;p.x*=1.+g*(hs(sd*71.)-.5)*.6;p.y-=smoothstep(1.578,1.54,p.y)*step(1.5,p.y)*(hs(sd*17.)-.5)*.013;p.z+=smoothstep(.02,.0,abs(p.y-1.662))*smoothstep(-.06,-.09,p.z)*(hs(sd*29.)-.5)*.006;}
  else{float t=smoothstep(1.50,1.40,p.y);p.x*=mix(1.,iB.x,t);p.z*=mix(1.,.5+.5*iB.x,t);if(kd<.5||kd>3.5){float b=exp(-pow((p.y-1.08)/.15,2.));p.z-=iB.y*b*smoothstep(.06,-.10,p.z)*.10;p.x*=1.+iB.y*b*.12;}p.z-=(kd<1.5?1.:0.)*.007*sin(uTime*1.6+sd*30.)*smoothstep(.2,.0,abs(p.y-1.3))*smoothstep(0.,-.1,p.z);}
  if(kd>1.5&&kd<2.5){ // arms: they are sculpted standing out, first let them hang
   vec3 a,a0;vec2 e,e0;armP(s,iA.z,A,run,still,a,e);if(iP.y<1.){armP(s,iP.x,A,run,still,a0,e0);a=mix(a0,a,iP.y);e=mix(e0,e,iP.y);}
   float shx=mix(.168,.143,f)*iB.x;vec3 ks=vec3(s*shx,1.404,.007);mat3 m=rz(-s*.34*w1);p=m*(p-ks)+ks;n=m*n;
   vec3 ke=vec3(s*shx,1.404-mix(.275,.264,f),.014);m=rz(-s*e.y*w2)*ry(s*e.x*w2)*rx(a.y*w2);p=m*(p-ke)+ke;n=m*n;p.z-=(s>0.?.037*e.x:0.)*w2;
   m=rz(s*a.z*w1)*rx(a.x*w1);p=m*(p-ks)+ks;n=m*n;}
  if(wp){ // spear or axe in a fight: it lies in the fist and goes where the arm goes
   vec3 a,a0;vec2 e,e0;armP(1.,iA.z,A,run,still,a,e);if(iP.y<1.){armP(1.,iP.x,A,run,still,a0,e0);a=mix(a0,a,iP.y);}
   float shx=mix(.168,.143,f)*iB.x,th_=is(33.5,35.5),an=mix(a.x+a.y-1.5708+.35*(1.-smoothstep(.0,.5,max(blow(30.),blow(32.)))),-1.50,th_);vec3 h=rx(a.y)*vec3(0.,-.30,0.)+vec3(0.,-.275,.007);h=rz(a.z)*(rx(a.x)*h)+vec3(shx,1.404,.007);
   vec3 r_=p+vec3(.222*iB.x,-.03,-.385);p.y-=mix(.86,1.15,th_);mat3 m=rz(a.z*(1.-th_))*rx(an);p=mix(r_,m*p+h,fight);n=mix(n,m*n,fight);kd=3.5;}
  if((kd>.5&&kd<1.5)||kd>3.5&&kd<4.5){float thA,shA,anA,thB,shB,anB;bool sk=kd>3.5;float m=sk?smoothstep(-.08,.08,p.x):step(0.,p.x);
   if(m<1.)legA(-1.,A,run,still,dh,thA,shA,anA);if(m>0.)legA(1.,A,run,still,dh,thB,shB,anB);if(m<=0.){thB=thA;shB=shA;anB=anA;}if(m>=1.){thA=thB;shA=shB;anA=anB;}float th=mix(thA,thB,m),sh=mix(shA,shB,m),an=mix(anA,anB,m);
   if(sk){bool lg=aM.x>79.5&&aM.x<89.5;if(lg)th*=mix(.62,1.,sit);float k=smoothstep(.95,.1,p.y);p.z+=lg?k*.05*w*A:0.;}
   if(!sk){float k1=smoothstep(.13,.05,p.y);if(k1>0.){vec3 k=vec3(0.,.075,.03);mat3 m2=rx(clamp(an,-1.1,1.1)*k1);p=m2*(p-k)+k;n=m2*n;}}
   vec3 kn=vec3(0.,.48,.004);mat3 mk=rx(sh*w2);p=mk*(p-kn)+kn;n=mk*n;vec3 hp=vec3(0.,.92,.01);mk=rx(th*w1);p=mk*(p-hp)+hp;n=mk*n;}
  if(kd>4.5){float k=w1;p.z+=k*(.045*sin(uTime*1.7+sd*30.+p.x*6.)+.28*min(A,1.6)+.02);p.x+=k*.03*sin(uTime*1.1+sd*20.+p.y*3.);p.y=mix(p.y,max(p.y,.90),sit);}
  float lean=is(2.5,3.5)+.7*is(22.5,23.5)-.12*is(24.5,25.5)+2.1*is(25.5,26.5)+.55*is(28.5,29.5)+is(29.5,31.5)*way(.55,-.85,2.3,blow(30.))+is(31.5,33.5)*way(.55,.4,1.3,blow(32.))+is(33.5,35.5)*way(.55,-.3,1.5,blow(34.))-1.1*is(35.5,36.5),tws=is(31.5,33.5)*way(0.,-.85,.80,blow(32.))+is(33.5,35.5)*way(0.,-.55,.50,blow(34.))+is(29.5,31.5)*way(0.,-.20,.15,blow(30.)),st_=is(17.5,18.5),sw=0.;{float q=iA.z-40.;if(q>0.&&q<.99)sw=(smoothstep(.40,.60,q)-smoothstep(.70,.98,q))*iP.y;}lean+=.55*sw+.25*is(39.5,41.9);
  if(kd>2.5&&kd<3.5){float look=min(1.,abs(iP.z)*5.),yw=still*(1.-look)*(.55*sin(uTime*.31+sd*60.)*smoothstep(.2,.9,sin(uTime*.23+sd*33.))),wt=is(13.5,14.5),ch=is(14.5,15.5),up=is(.5,2.5),dn=is(3.5,4.5)+sB,tk=is(9.5,10.5);
   yw*=1.-up-.7*dn-tk-wt;yw+=iP.z*(1.-up-dn-wt)+tk*.12*sin(uTime*.9+sd*12.)+wt*.30;float pt=.36*up-.34*dn+tk*.06*sin(uTime*2.2+sd*17.)-.42*wt-.10*ch+.22*st_-.42*bo-.30*nd-.34*gb-.46*kn+still*.03*sin(uTime*.5+sd*70.)-.45*fl*fa_+.42*is(35.5,36.5)+.22*is(28.5,35.5);
   vec3 k=vec3(0.,1.49,.012);mat3 m=ry(yw*w1)*rz(still*.05*sin(uTime*.27+sd*80.)*w1)*rx((pt+(.05+.02*cos(2.*iA.x))*A+.12*old)*w1);p=m*(p-k)+k;n=m*n;}
  if(!(kd>.5&&kd<1.5)){bool top=kd>1.5&&kd<3.6;float up=top?1.:smoothstep(.92,1.38,p.y),tw=(.13*w*min(A,1.3)+still*.05*sin(uTime*.29+sd*44.))*up+tws*up*(kd>2.5&&kd<3.45?.3:1.)+(.42*sw-.16*is(39.5,41.9))*up*(kd>2.5&&kd<3.45?.25:1.);if(kd>2.5&&kd<3.45&&tws==0.)tw*=.25;mat3 m=ry(tw);p=m*p;n=m*n;vec3 k=vec3(0.,.95,0.);float bw=top?1.:smoothstep(.93,1.10,p.y);m=rz(-.055*still*rest_()*bw-.02*q*min(A,1.)*bw)*rx((-.04*A-.19*run-.13*old-.35*lean-.86*bo-.20*nd-.58*gb-.20*kn+.09*st_-.45*fl*sin(3.14159*fa_))*bw);p=m*(p-k)+k;n=m*n;}
  if(fl>0.&&fa_>0.){float a=fa_;p.y-=.34*sin(3.14159*a)*fl;p=rx(-1.5*a)*p;p.y+=.14*a;n=rx(-1.5*a)*n;p.y=max(p.y,.01);}                 // knocked over
  p.x+=(still*.042*rest_()+q*.018*min(A,1.))*smoothstep(.0,.92,p.y);p.y+=dh*(1.-sit)*(1.-fl)*(1.-kn)-.065*fight*still;
  p.y+=is(8.5,9.5)*abs(sin(uTime*7.+sd*20.))*.08;p.y-=.40*sB+.78*sG+.43*kn+.045*is(39.5,41.9)*still;if(kn>0.)p.y=max(p.y,.012);}`;
const VARY='varying vec3 vR;varying vec3 vC;varying vec4 vC2;flat varying vec4 vQ;varying float vAO;flat varying float vMt;';
const VD=BEND+'attribute vec4 iS,iT,iU,iL,iH;'+VARY+`
 void dress(vec3 p){float r=aM.x;vR=p;vMt=r;vAO=ao();vC2=vec4(iU.rgb,iB.w);vec3 c=iT.rgb;float q=iT.w;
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
  else if(r>119.5){float h=hs(iA.w*4.3);c=r<120.5?vec3(hs(iA.w*8.1),hs(iA.w*5.9),h):r<121.5?vec3(.50,.48,.45):r<122.5?vec3(.085,.045,.022):r<123.5?vec3(.52,.42,.27):r<124.5?vec3(.80,.50,.16):r<125.5?vec3(.80,.79,.76):h<.4?vec3(.16,.10,.055):h<.7?vec3(.10,.095,.09):vec3(.42,.38,.32);}
  else if(r>109.5){float h=hs(iA.w*6.1);c=r<110.5?iS.rgb:r<111.5?vec3(.105,.082,.070):r<112.5?vec3(.62,.30,.115):r<113.5?vec3(.078,.070,.070):r<114.5?(h<.5?vec3(.125,.062,.038):vec3(.090,.058,.044)):r<115.5?iT.rgb:r<116.5?iH.rgb:r<117.5?vec3(.052,.024,.015):r<118.5?vec3(.070,.055,.048):vec3(.16,.15,.15);}
  else if(r>99.5){float h=hs(iA.w*6.1);c=r<100.5?(h<.5?vec3(.034,.029,.028):h<.8?vec3(.055,.037,.028):vec3(.026,.030,.037)):r<101.5?vec3(.15,.16,.18):r<102.5?iT.rgb:r<103.5?(h<.55?vec3(.36,.29,.20):h<.85?vec3(.20,.17,.14):vec3(.46,.44,.41)):r<104.5?iU.rgb:r<105.5?vec3(.050,.031,.022):r<106.5?vec3(.095,.054,.031):r<107.5?vec3(.115,.070,.040):r<108.5?vec3(.36,.38,.41):vec3(.085,.060,.045);}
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
  if(pt>4.5&&pt<5.5){ // bands that throw the light back, over the shoulders and round the body
   float b=max(step(abs(R.y-1.075),.027),step(abs(R.y-1.215),.027));b=max(b,step(abs(ax-.098),.022)*step(1.215,R.y)*step(ax,.17));if(ax>.205)b=step(abs(ax-.345),.030);float e=max(max(step(abs(R.y-1.075),.041),step(abs(R.y-1.215),.041)),step(abs(ax-.098),.034)*step(1.215,R.y)*step(ax,.17));if(ax>.205)e=step(abs(ax-.345),.044);c=mix(c,vec3(.62,.80,.05),max(0.,e-b));c=mix(c,vec3(.50,.52,.54)*(.85+.25*step(.5,fract((R.x+R.y)*190.))),b);gR=mix(gR,.4,b);gE+=b*vec3(.55,.60,.66)*(.10+.35*uNight)*(1.-gz);}
  else if(pt>5.5&&pt<6.5){if(R.z<0.){vec2 g=vec2(R.x-.082,R.y-1.355);float d=length(g*vec2(1.,.8));c=mix(c,vec3(.78,.62,.26),step(d,.021));if(d<.021){gM=.9;gR=.3;}c=mix(c,vec3(.015,.018,.03),step(ax,.014)*step(R.y,1.47));}}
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
  else if(m<42.5&&vQ.x>4.5&&vQ.x<5.5){gR=.32;c*=.93+.1*vn(R.xz*40.+R.y*30.);c=mix(c,vec3(.03),.5*smoothstep(.62,.8,vn(R.xz*90.+R.y*70.)));gE+=skyCol(reflect(-V,WN))*.035*uDay;if(R.z<-.09&&R.y>1.715&&R.y<1.752&&ax<.022)c=vec3(.03,.07,.16);}
  else if(m<42.5){c*=.85+.2*vn(R.xy*300.);if(vQ.x>5.5){c=mix(c,vec3(.75,.60,.25),step(length(vec2(R.x,(R.y-1.732)*.8)),.013)*step(R.z,-.06));}else if(R.z<-.06&&R.y>1.705){vec2 g=vec2(R.x,R.y-1.732)/.022;c=mix(c,vec3(.75),step(length(g),1.)*step(.45,fract(length(g)*1.7+vQ.x*.3)));}c*=1.-.35*lin(sin(atan(R.x,R.z-.01)*3.),.05)*step(1.70,R.y);}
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
 }else
 if(m>119.5){float n1=vn(R.xy*30.+R.z*27.),n2=vn(R.xy*110.+R.z*90.);gR=.6;
  if(m<120.5){vec2 q=vec2(R.z+.02,dot(R.xy-vec2(-.345,.86),vec2(.3335,.9428)))/.40;float l=length(q),a=atan(q.x,q.y),k=c.x*4.,w;vec3 A_=c.y<.34?vec3(.36,.030,.022):c.y<.55?vec3(.025,.075,.17):c.y<.75?vec3(.030,.12,.055):vec3(.030,.028,.028),B_=c.z<.7?vec3(.62,.52,.36):vec3(.66,.42,.10);
   w=k<1.?step(0.,sin(a*4.)):k<2.?step(0.,sin(a*3.+l*3.4)):k<3.?step(0.,q.x)*step(0.,q.y)+step(q.x,0.)*step(q.y,0.):step(abs(l-.62),.13);c=mix(A_,B_,w);if(R.x*-.9428+R.y*.3335<.6115)c=vec3(.16,.09,.045);if(l<.2){c=vec3(.42,.45,.50);gM=.9;gR=.35;}else if(abs(fract(q.x*3.5)-.5)>.47)c*=.55; c*=.75+.3*n1+.2*n2;}
  else if(m<121.5){c*=.75+.35*n1;gM=.95;gR=.24+.2*n2;gE+=envCol(reflect(-V,WN),.3)*c*.4;}
  else if(m<122.5)c*=.6+.8*n1;
  else if(m<123.5){c*=mix(.35,1.15,smoothstep(.75,.95,R.y+R.z*.8+.1*n1));gR=.35;}
  else if(m<124.5){c*=.75+.4*n1;gM=1.;gR=.28;gE+=envCol(reflect(-V,WN),.4)*c*.35;}
  else if(m<125.5){c*=.72+.35*vn(vec2(R.y*160.,R.z*30.));gR=.8;}
  else{c*=.35+1.1*vn(vec2(atan(R.x,R.z)*34.,R.y*60.+n2*2.));gR=1.;gN+=(vec3(n1,n2,n1)-.5)*.6;}
 }else if(m>109.5){ // the giants of Muspelheim: skin like burnt stone with the fire showing through, scales, bronze, black plate, hair of flame
  float n1=vn(R.xy*26.+R.z*22.),n2=vn(R.xy*95.+R.z*80.),pul=.75+.25*sin(uTime*1.3+sd*30.+R.y*5.);gR=.7;
  if(m<110.5){vec2 q=vec2(R.x*13.+R.z*9.,R.y*12.-R.z*7.)+sd*37.;q+=.55*vec2(vn(q*1.9),vn(q*1.9+9.));float v0=vn(q)-.5,g0=length(vec2(vn(q+vec2(.12,0.))-.5-v0,vn(q+vec2(0.,.12))-.5-v0))/.12,a=abs(v0)/max(g0,.22),v1=vn(q*2.3+4.)-.5,g1=length(vec2(vn(q*2.3+vec2(4.12,4.))-.5-v1,vn(q*2.3+vec2(4.,4.12))-.5-v1))/.12,b=abs(v1)/max(g1,.25),fw=fwidth(q.y)*.7;bool hd=R.y>1.50&&ax<.12;float w=hd?.030:.052,k=smoothstep(w+fw,w*.2,a)*smoothstep(.36,.62,vn(q*.45+3.)),k2=smoothstep(.045+fw,.0,b)*smoothstep(.45,.7,vn(q*.7+8.))*.45;if(hd&&R.z<-.05)k*=smoothstep(.022,.045,ax);k=max(k,k2);
   c*=.70+.45*n1+.30*n2;c*=1.-.55*smoothstep(.20,.06,a);gR=.60+.2*n2;gN+=(vec3(n2,vn(R.yz*88.),n1)-.5)*.35;c=mix(c,vec3(.12,.02,.005),k);gE+=vec3(1.,.27,.035)*k*1.7*pul+vec3(1.,.16,.02)*smoothstep(.40,.0,a)*smoothstep(.36,.62,vn(q*.45+3.))*.07;
   if(hd&&R.z<-.052){float e=(ax-.0315)/.0152,o=max(0.,1.-e*e),bl=step(.965,fract(uTime*.23+sd*7.)),op=mix(1.,.08,bl),y=R.y-1.6385,fy=max(fwidth(R.y),1e-5),i=smoothstep(-fy,fy,.0050*sqrt(o)*op+.0010*e-y)*smoothstep(-fy,fy,y+.0040*o*op-.0010*e)*step(abs(e),1.);c*=1.-.6*exp(-pow((ax-.0315)/.019,2.)-pow(y/.011,2.));gE*=1.-i;c=mix(c,vec3(.2,.08,.01),i);gE+=vec3(1.,.55,.12)*i*3.2+vec3(1.,.3,.04)*exp(-pow((ax-.0315)/.017,2.)-pow(y/.008,2.))*.10;
    float yb=1.6575+.010*smoothstep(.012,.05,ax);c*=1.-.7*smoothstep(.0055,.002,abs(R.y-yb))*smoothstep(.010,.016,ax)*smoothstep(.056,.046,ax);c*=1.-.75*smoothstep(.0014+fy,.0002,abs(R.y-1.5757+.10*ax*ax*20.))*step(ax,.026);}
   if(R.y<1.5&&R.y>1.0&&ax<.2&&R.z<0.)c*=1.-.35*lin(ax,.004);}
  else if(m<111.5){float a=atan(R.x,-R.z),i=floor(R.y/.036),f=fract(R.y/.036),u=fract(a*5.6+.5*mod(i,2.))-.5,d=1.-f-1.6*u*u,h=h21(vec2(i,floor(a*5.6+.5*mod(i,2.))));c*=.55+.75*h+.35*n2;c*=.35+.65*smoothstep(-.35,.10,d+.0);float ed=smoothstep(.75,.98,d);c+=vec3(.16,.080,.032)*ed*.8;c*=1.-.75*smoothstep(.10,.0,f)*.8;gM=.35;gR=.46+.2*n2;gE+=envCol(reflect(-V,WN),.5)*c*.6;}
  else if(m<112.5||m>118.5){bool st=m>118.5;c*=.55+.55*n1+.25*n2;c=mix(c,c*.35,smoothstep(.75,.35,vAO));gM=.45;gR=.36+.22*n2;if(st){float e=smoothstep(.62,.85,vn(R.yz*24.+R.x*9.));gM=.8;c*=.8;float z=vn(vec2(R.y*26.,R.z*26.+R.x*20.));gE+=vec3(1.,.24,.03)*smoothstep(.030,.004,abs(z-.5))*.55*pul;}gE+=envCol(reflect(-V,WN),.4)*c*.8;}
  else if(m<113.5){c*=.6+.7*n1+.3*n2;c=mix(c,vec3(.13,.105,.09),.35*smoothstep(.62,.85,n1*.5+n2*.5));gM=.35;gR=.40+.25*n2;gE+=envCol(reflect(-V,WN),.5)*c*.8;}
  else if(m<114.5){c*=.60+.6*n1+.2*n2;gR=.62;gN+=(vec3(n2,vn(R.yz*88.),n1)-.5)*.25;if(R.y<.2){c*=.7;if(R.y<.03)c*=.5;}else if(R.y>1.12&&R.z<0.){float v=(R.y-1.345)*.76+R.x*.64;c*=1.-.5*lin(abs(v)-.023,.0018);float u=(-R.x*.76+(R.y-1.345)*.64);if(length(vec2(fract(u*22.)-.5,abs(v*22.)-.34))<.11){c=vec3(.40,.21,.08);gM=.9;gR=.35;}}}
  else if(m<115.5){c*=.62+.45*vn(R.xy*7.+R.z*6.)+.25*n2;c*=1.+rl_(vWP)*.25*(vn(vec2((R.x+R.z*.6)*620.,R.y*210.))-.5);gR=.80;float a=atan(R.x,-R.z)/3.14159*4.;float v=abs(fract(a)-.5);if(R.y<.93){c*=1.-.40*lin(v-.30,.02);c*=.75+.35*smoothstep(.62,.95,R.y);}}
  else if(m<116.5){float a=atan(R.x,R.z-.02),fl=uTime*1.6,s1=vn(vec2(a*26.+R.y*9.+2.*vn(R.xy*14.-vec2(0.,fl*.5)),R.y*16.+R.z*20.-fl)),s2=vn(vec2(a*90.+R.y*20.,R.y*26.+R.z*30.-fl*1.3));float k=clamp(s1*.75+s2*.45-.12,0.,1.);c=c*(.25+.9*k);gR=1.;float tip=smoothstep(.10,.34,length(R-vec3(0.,1.66,.03)));vec3 f_=mix(vec3(.30,.018,.003),vec3(1.,.17,.012),smoothstep(.22,.62,k));f_=mix(f_,vec3(1.,.44,.07),smoothstep(.62,.95,k)*(1.-.75*tip));gE+=f_*(.12+1.0*k*k)*mix(1.,.62,tip)*mix(.35,1.,vAO)*(.95+.12*sin(uTime*7.+sd*50.+R.y*9.));}
  else if(m<117.5){float a=atan(R.x,-R.z+.02),s1=vn(vec2(a*60.+3.*n1,R.y*13.)),s2=vn(vec2(a*150.,R.y*24.));c*=.5+1.1*s1+.4*s2;gR=.9;float t=smoothstep(1.50,1.30,R.y);gE+=vec3(1.,.22,.02)*t*t*smoothstep(.45,.85,s1)*1.3*pul+vec3(1.,.17,.015)*smoothstep(.75,.95,s1)*.12;}
  else{c*=.6+.8*vn(vec2(R.x*200.+R.z*160.,R.y*12.));gR=.72;}
 }else if(m>99.5){ // the giants of Jotunheim: leather, iron, rough cloth, pelts
  float n1=vn(R.xy*26.+R.z*22.),n2=vn(R.xy*95.+R.z*80.),wr=smoothstep(.72,.96,vAO)*smoothstep(.45,.75,n1*.6+n2*.4);gR=.62;
  if(m<100.5){float hb=R.y>1.31?0.:(R.y-1.03)/.070,f=fract(hb);c*=.82+.30*n1+.12*n2;c=mix(c,c*2.0+.010,wr*.30);gR=.48+.2*n2;gN+=(vec3(n2,vn(R.yz*88.),n1)-.5)*.30;
   if(ax<.27&&R.y<1.31&&R.y>1.03){c*=1.-.55*smoothstep(.12,.0,f);vec2 g=vec2(fract(atan(R.x,-R.z)*4.5+.25)-.5,(f-.30)*.55);float d=length(g*vec2(.055,.070*1.6)/.0075);c=mix(c,vec3(.20,.20,.21),smoothstep(1.1,.9,d));if(d<1.)gM=.8;}
   if(R.y>1.32&&R.z<-.05&&ax<.17)c=mix(c,vec3(.13,.030,.024),.8*lin(abs(R.y-1.385-(ax-.07)*.5)-.012,.0022)*step(.025,ax)*step(ax,.125));
   if(R.y<1.03){float u=atan(R.x,-R.z)/3.14159*4.5;c*=1.-.4*lin(fract(u)-.5,.02);}gE+=envCol(reflect(-V,WN),.6)*.010*uDay;}
  else if(m<101.5||m>107.5&&m<108.5){c*=.55+.6*n1+.2*n2;gM=.85;gR=.34+.25*n2;c=mix(c,vec3(.09,.045,.025),.5*smoothstep(.62,.8,vn(R.xy*19.+R.z*31.))*step(m,101.5));gE+=envCol(reflect(-V,WN),.4)*c*.35;if(m>107.5&&R.z<-.235)c*=1.7;}
  else if(m<102.5||m>103.5&&m<104.5){c*=.60+.45*vn(R.xy*7.+R.z*6.)+.22*n2;c*=1.+rl_(vWP)*.25*(vn(vec2((R.x+R.z*.6)*620.,R.y*210.))-.5);gR=.92;gN+=(vec3(n2,vn(R.yz*60.),n1)-.5)*.2;c*=1.-.35*smoothstep(.62,.40,R.y)*n1;}
  else if(m<103.5){float s1=vn(vec2(atan(R.x,R.z-.02)*46.,R.y*42.+vn(R.xz*44.)*5.)),s2=vn(vec2(atan(R.x,R.z-.02)*130.,R.y*36.));c*=.30+.85*s1+.45*s2;gR=1.;gN+=vec3(s1-.5,s2-.5,s1-.5)*.8;gE+=c*pow(gz,2.)*.35*uMid;}
  else if(m<105.5){c*=.65+.6*n1;c=mix(c,vec3(.02),step(R.y,.035)*.7);if(R.y>.36)c=vec3(.24,.19,.14)*(.35+1.0*vn(vec2(atan(R.x-sign(R.x)*.1,R.z)*30.,R.y*50.+n1*3.)));gR=.6;}
  else if(m<106.5){c*=.55+.75*n1;c=mix(c,vec3(.02,.016,.014),.6*smoothstep(.5,.75,vn(R.xy*9.+3.)));c*=1.-.35*lin(abs(R.x)-.175,.0025);gR=.66;}
  else if(m<107.5){float q=vn(vec2(R.x*240.+R.z*200.,R.y*14.));if(ax<.30&&R.z<-.2&&R.y>.95&&R.y<1.3||R.y>1.5&&ax<.42&&R.x>.05){q=vn(vec2((R.x+R.y)*60.,R.z*9.));float k=R.y>1.5?abs(R.z-.02):9.;c*=1.-.5*lin(fract((R.y>1.5?atan(R.x-.215,R.y-1.69)*2.4:R.y*14.))-.5,.05);if(abs(k-.15)<.014||abs(k-.21)<.014){c=vec3(.12,.12,.13);gM=.8;}}c*=.55+.8*q;if(R.y>.95&&R.y<1.12&&ax>.36&&ax<.40&&R.z<-.03)c=mix(c,vec3(.10,.022,.018),.9);gR=.7;}
  else{vec2 g=vec2(R.z+.02,R.y-1.065);float a=0.;for(int i=-1;i<2;i++){vec2 q=vec2(g.x*.80+g.y*.60,-g.x*.60+g.y*.80)-vec2(0.,float(i)*.075);float w=.017*(1.-pow(abs(q.x)/(.15-.02*abs(float(i))),2.));a=max(a,inn(abs(q.y)-w)*step(0.,w));}c*=.55+.7*vn(vec2(g.x*30.,g.y*8.));c*=1.-.5*lin(fract(g.x*11.)-.5,.045);c=mix(c,vec3(.24,.030,.024)*(.7+.6*n1),a*.92);gR=.7;}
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
 else if(m<20.5){if(pt>4.5&&pt<5.5){float b=max(step(abs(R.y-1.075),.030),step(abs(R.y-1.215),.030));b=max(b,step(abs(ax-.098),.024)*step(1.215,R.y));if(ax>.205)b=step(abs(ax-.345),.032);c=mix(c,vec3(.52,.54,.56),b);gE+=b*vec3(.55,.6,.66)*(.08+.3*uNight);}else if(m<10.5&&pt>.5&&pt<1.5)c=mix(c,vC2.rgb,.5);if(m>18.5&&pt>1.5)c=mix(c,vC2.rgb,step(.5,fract(R.y*9.)));if(m>17.5&&m<18.5){gR=.45;if(pt>.5)c=mix(c,vC2.rgb,step(1.30,R.y));}}
 else if(m>21.5&&m<22.5){if(pt>.5)c=mix(c,vC2.rgb,.3);}
 else if(m>29.5&&m<30.5){if(pt<.5)c*=1.12;}else if(m>39.5&&m<41.5||m>43.5&&m<44.5){c*=.75;gR=.6;}
 else if(m>49.5&&m<50.5){if(R.y<.028)c=vec3(.6);}
 else if(m>59.5&&m<60.5||m>91.5&&m<92.5){c=gold;gM=1.;gR=.35;}else if(m>75.5&&m<76.5)c=vec3(.10,.055,.026);else if(m>76.5&&m<77.5){c=vec3(.1,.55,.65);gE+=vec3(.12,.85,.95)*1.6;}
 else if(m>25.5&&m<26.5)c*=.8;else if(m>81.5&&m<82.5&&pt>.5)c=vec3(.075,.042,.022);else if(m>89.5&&m<90.5){c=vec3(.10,.105,.115);gM=.8;gR=.5;}else if(m>90.5&&m<91.5){c=vec3(.17,.19,.22);gM=.9;gR=.38;if(R.y>1.62)c=mix(c,gold,step(abs(R.y-1.690),.012));}

 if(m>119.5){gR=.6;if(m<120.5){vec2 q=vec2(R.z+.02,dot(R.xy-vec2(-.345,.86),vec2(.3335,.9428)))/.40;float l=length(q),a=atan(q.x,q.y),k=c.x*4.,w;vec3 A_=c.y<.34?vec3(.36,.030,.022):c.y<.55?vec3(.025,.075,.17):c.y<.75?vec3(.030,.12,.055):vec3(.030,.028,.028),B_=c.z<.7?vec3(.62,.52,.36):vec3(.66,.42,.10);
   w=k<1.?step(0.,sin(a*4.)):k<2.?step(0.,sin(a*3.+l*3.4)):k<3.?step(0.,q.x)*step(0.,q.y)+step(q.x,0.)*step(q.y,0.):step(abs(l-.62),.13);c=mix(A_,B_,w);if(R.x*-.9428+R.y*.3335<.6115)c=vec3(.16,.09,.045);if(l<.2){c=vec3(.42,.45,.50);gM=.9;gR=.35;}else if(abs(fract(q.x*3.5)-.5)>.47)c*=.55;}else if(m<121.5||m>123.5&&m<124.5){gM=.9;gR=.36;}else if(m>125.5)c*=.5+.9*vn(vec2(atan(R.x,R.z)*20.,R.y*40.));}else  if(m>109.5){float n1=vn(R.xy*26.+R.z*22.);c=vC*(.65+.6*n1);
  if(m<110.5){vec2 q=vec2(R.x*13.+R.z*9.,R.y*12.-R.z*7.)+vQ.y*37.;float a=abs(vn(q)-.5);gE+=vec3(1.,.27,.035)*smoothstep(.07,.0,a)*smoothstep(.36,.62,vn(q*.45+3.))*.55;if(R.y>1.5&&R.z<-.05)gE+=vec3(1.,.5,.1)*smoothstep(.012,.005,length(vec2(ax-.0315,(R.y-1.639)*1.6)))*2.6;}
  else if(m<111.5){gM=.6;gR=.5;c*=.6+.8*smoothstep(.0,.6,fract(R.y/.036));c+=vec3(.02,.010,.004);}else if(m<112.5||m>118.5){gM=.4;gR=.45;if(m>118.5)gE+=vec3(1.,.24,.03)*.05;}else if(m<113.5){gM=.65;gR=.45;}
  else if(m>115.5&&m<116.5){float k=vn(vec2(atan(R.x,R.z-.02)*14.+R.y*9.,R.y*16.+R.z*20.-uTime*1.6));gE+=mix(vec3(.40,.025,.004),vec3(1.,.27,.03),k)*(.16+.9*k*k)*mix(.45,1.,vAO);}
  else if(m>116.5&&m<117.5)gE+=vec3(1.,.2,.02)*smoothstep(1.46,1.30,R.y)*.35;}
 else if(m>99.5){float n1=vn(R.xy*26.+R.z*22.);c*=m<100.5?.75+.6*n1:m>102.5&&m<103.5?.5+.9*vn(R.xy*60.+R.z*50.):.8+.35*n1;if(m>100.5&&m<101.5||m>107.5&&m<108.5){gM=.8;gR=.45;}if(m>108.5){vec2 g=vec2(R.z+.02,R.y-1.065);float y=(-g.x*.6+g.y*.8)/.075;if(abs(y)<1.4&&abs(fract(y+.5)-.5)<.2&&abs(g.x*.8+g.y*.6)<.13)c=vec3(.22,.03,.024);}}
 float hy=m<79.5?0.:m<80.5?.60:m<81.5?0.:m<82.5?.70:m<83.5?.06:m<85.5?0.:m<86.5?.05:m<87.5?.24:0.;if(hy>0.&&abs(R.y-hy-.05)<.04)c=mix(c,gold*.6,.6);
 c*=mix(1.,vAO,.55);gE+=c*vec3(1.,.66,.36)*.05*uNight;diffuseColor.rgb=c;`;
/** the dead of Helheim: the same people seen as pale green mist. iU.w: how far one has faded away. What stands behind them keeps its place in the mirrors of the water (alpha is left alone) */
const GHOST=`{vec3 V_=normalize(cameraPosition-vWP),N_=normalize(vWN);float e_=1.-abs(dot(N_,V_)),rim=e_*e_,l_=sqrt(clamp(dot(diffuseColor.rgb,vec3(.3,.6,.1)),0.,1.)),w_=fbm(vec2(vWP.x+vWP.z,vWP.y*1.5)*1.6-vec2(0.,uTime*.22));vec3 g_=vec3(.13,.62,.34)*(.26+.95*l_)*(.62+.38*N_.y+.25*max(N_.x*-.6-N_.z*.0,0.))+vec3(.30,1.,.60)*rim*.75;gE=g_*(.75+.5*w_);diffuseColor.rgb=vec3(.07,.17,.12)*(.5+l_);gR=1.;gM=0.;gW=0.;gN=vec3(0.);diffuseColor.a=clamp((.58+.34*rim+.30*(w_-.4))*mix(.22,1.,smoothstep(.0,.45,vR.y))*(1.-smoothstep(w_*.5,w_*.5+.5,vFa_*1.02)),0.,1.);if(diffuseColor.a<.01)discard;}`;
/** a room with a warm light of its own, such as the hall of Valhalla: x0, z0, x1, z1 and the colour; w of the colour is the height of its floor */
export const warmth={box:{value:new T.Vector4(0,0,0,0)},col:{value:new T.Vector4(0,0,0,0)}};
const WARM='if(vWP.x>uRmB.x&&vWP.x<uRmB.z&&vWP.z>uRmB.y&&vWP.z<uRmB.w&&vWP.y>uRmC.w-1.){vec3 W_=normalize(vWN);float r_=1.-abs(dot(W_,normalize(cameraPosition-vWP)));gE+=diffuseColor.rgb*uRmC.rgb*(.62+.38*W_.y+.55*abs(W_.x))*mix(.6,1.,vAO)+uRmC.rgb*r_*r_*r_*.035;}';
const make=(near,ghost)=>{const m=new T.MeshStandardMaterial(ghost?{transparent:true,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}:{}),key=(near?'pedN':'pedF')+(ghost?'G':'');patch(m,key,{vd:VD+'varying float vFa_;',vc:ghost?'vFa_=iU.w;':/* over 100: somebody who stands between the camera and the hero thins out, grain by grain */'vFa_=max(0.,iU.w-100.);',fd:'uniform vec4 uRmB,uRmC;varying float vFa_;'+VARY+PAINT+'float rl_(vec3 p){return 1.-smoothstep(4.,11.,distance(cameraPosition,p));}',fc:(ghost?'':'if(vFa_>.01&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<vFa_)discard;')+(near?NEAR:FARC)+(ghost?'':WARM)+(ghost?GHOST:'')});const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.uniforms.uRmB=warmth.box;s.uniforms.uRmC=warmth.col;s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\ndress(position);vec3 pj=position;bend(pj,objectNormal);').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=pj;')};return m};
let nearM,farM,depM,dead=null;
const depth=()=>{const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.customProgramCacheKey=()=>'pedD';m.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VDEP).replace('#include <begin_vertex>','vec3 transformed=position;{vec3 nn=vec3(0.,1.,0.);bend(transformed,nn);}')};return m};
let geos=null,job=null;
/** for the criminals in thugs.js: the same pieces and the same paint on a body of their own */
export const pieces=()=>geos,PAINTS={VARY,VD:VD.replace('ao();','aO;'),PAINT,NEAR,ROT};
/** fetch and unpack the pieces, once */
export function load(){return job||=(async()=>{const d=(await import('./people-data.js')).default,[p,n,a,i]=await Promise.all([un(d.p,Int16Array),un(d.n,Int8Array),un(d.a,Uint8Array),un(d.i,Uint16Array)]);geos={};await adopt(d,[p,n,a,i]);
 hard();nearM=make(true);farM=make(false);depM=depth()})()}
/** more pieces of the same kind, from a module of their own */
export async function adopt(d,u){const [p,n,a,i]=u||await Promise.all([un(d.p,Int16Array),un(d.n,Int8Array),un(d.a,Uint8Array),un(d.i,Uint16Array)]);
 for(const [k,[v0,v,i0,ni]] of Object.entries(d.idx)){const g={p:new Float32Array(v*3),n:new Float32Array(v*3),o:new Float32Array(v),a:a.slice(v0*4,v0*4+v*4),i:i.slice(i0,i0+ni)};for(let j=0;j<v;j++){for(let c=0;c<3;c++){g.p[j*3+c]=p[(v0+j)*3+c]/(d.s||12000);g.n[j*3+c]=n[(v0+j)*4+c]/127}g.o[j]=n[(v0+j)*4+3]/127}geos[k]=g}}
/** a hard hat, turned on the lathe: crown, a rib over the top, and a brim that is longer in front */
function hard(){const p=[],n=[],a=[],o=[],ix=[],N=36,V=[[0,1.803],[.030,1.801],[.058,1.791],[.082,1.771],[.097,1.744],[.103,1.716],[.104,1.698],[.121,1.690],[.120,1.684],[.100,1.688]];
 for(const [r,y] of V)for(let i=0;i<=N;i++){const t=i/N*6.28319,s=Math.sin(t),c=-Math.cos(t),front=Math.max(0,-c),brim=r>.11?1:0,rib=y>1.735?Math.exp(-Math.pow(r*s/.016,2))*.006:0;p.push(r*s*.96,y+rib-brim*front*.006,.006+r*c*1.16-brim*front*front*.030);n.push(0,0,0);a.push(42,3,255,0);o.push(y<1.689?.35:.95)}
 const W=N+1;for(let j=0;j<V.length-1;j++)for(let i=0;i<N;i++){const q=j*W+i;ix.push(q,q+1,q+W,q+1,q+W+1,q+W)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();let nn=g.attributes.normal.array;if(nn[(5*W+9)*3]*p[(5*W+9)*3]<0){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}g.setIndex(ix);g.computeVertexNormals();nn=g.attributes.normal.array}
 geos.h_hard={p:new Float32Array(p),n:new Float32Array(nn),o:new Float32Array(o),a:new Uint8Array(a),i:new Uint16Array(ix)}}
function mesh(name,cap,near,ghost){if(ghost)dead||=[make(false,true),make(true,true)];const d=geos[name],g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(d.p,3));g.setAttribute('normal',new T.BufferAttribute(d.n,3));const am=d.am||=Uint16Array.from(d.a,(q,j)=>j%4===1?q+16*Math.round(clamp(d.o[j>>2],0,1)*4095):q);g.setAttribute('aM',new T.BufferAttribute(am,4));g.setIndex(new T.BufferAttribute(d.i,1));
 const b=new T.InstancedInterleavedBuffer(new Float32Array(cap*NF),NF);b.setUsage(T.DynamicDrawUsage);FIELDS.forEach((f,i)=>g.setAttribute(f,new T.InterleavedBufferAttribute(b,4,i*4)));
 const m=new T.InstancedMesh(g,ghost?dead[near?1:0]:near?nearM:farM,cap);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.customDepthMaterial=depM;m.castShadow=!near&&!ghost;if(ghost)m.renderOrder=2;m.receiveShadow=true;m.frustumCulled=false;m.count=0;m.visible=false;m.name=name;m.userData.dyn=1;
 const q={m,b,n:0,cap};
 // the shadow of somebody close is thrown by the light figure: it stands in line behind those far away and is left out of the picture itself
 if(!near){q.all=0;m.onBeforeShadow=()=>{m.count=q.all};m.onAfterShadow=()=>{m.count=q.n}}return q}
/** a crowd of persons {look:{far,near:[pieces],cloak,v:32 numbers}}; every frame begin(), put() for each, end() */
const DIR=new T.Vector3();
export class Crowd{
 constructor(folk,near=26,ghost=false){this.group=new T.Group();this.near=near;this.ox=0;this.far={};this.bits={};this.tail=[];this.meshes=[];const n={},add=(o,k,c,b)=>{o[k]=mesh(k,c,b,ghost);this.group.add(o[k].m);this.meshes.push(o[k].m)};
  for(const p of folk){n[p.look.far]=(n[p.look.far]||0)+1;if(p.look.cloak)n.x_cloak=(n.x_cloak||0)+1}for(const k in n)add(this.far,k,n[k],false);
  const b={};for(const p of folk)for(const k of p.look.near)b[k]=(b[k]||0)+1;for(const k in b)add(this.bits,k,Math.min(near,b[k]),true)}
 /** cam: whoever stands outside the picture only throws a shadow */
 begin(cam){this.cam=cam;if(cam){cam.getWorldDirection(DIR);this.wide=Math.cos(Math.min(1.45,Math.atan(Math.tan(cam.fov*Math.PI/360)*Math.max(1,cam.aspect))*1.0+.38))}this.nn=0;this.nt=0;for(const k in this.far)this.far[k].n=0;for(const k in this.bits)this.bits[k].n=0}
 later(l,M,ph,A,po,x){if(x&&x.dim)return;const t=this.tail[this.nt]||=[null,new T.Matrix4(),0,0,0,null];this.nt++;t[0]=l;t[1].copy(M);t[2]=ph;t[3]=A;t[4]=po;t[5]=x}
 set(q,i,M,v,ph,A,po,x){M.toArray(q.m.instanceMatrix.array,i*16);const a=q.b.array,o=i*NF;a.set(v,o);a[o]=ph;a[o+1]=A;a[o+2]=po;if(x){const k=x.pk;a[o+28]=x.pv;a[o+29]=k*k*(3-2*k);a[o+30]=x.lk;a[o+31]=x.hs}else{a[o+28]=po;a[o+29]=1;a[o+30]=0;a[o+31]=.40*Math.min(A,1.2)}}
 /** true when drawn in full detail */
 put(look,M,ph,A,po,close,x){const v=look.v;/* x.dim: indoors, where no shadow of theirs could be seen */if(this.cam){const e=M.elements,c=this.cam.position,x=e[12]+this.ox-c.x,y=e[13]+1-c.y,z=e[14]-c.z,d=Math.hypot(x,y,z);if(d>5&&x*DIR.x+y*DIR.y+z*DIR.z<d*this.wide){this.later(look,M,ph,A,po,x);return false}}if(close&&this.nn<this.near){this.nn++;for(const k of look.near){if(k[0]==='p'&&k[1]==='h'&&!(po===2||po===4||x&&x.pk<.7&&(x.pv===2||x.pv===4)))continue;const q=this.bits[k];if(q.n<q.cap)this.set(q,q.n++,M,v,ph,A,po,x)}this.later(look,M,ph,A,po,x);return true}
  let q=this.far[look.far];this.set(q,q.n++,M,v,ph,A,po,x);if(look.cloak){q=this.far.x_cloak;this.set(q,q.n++,M,v,ph,A,po,x)}return false}
 end(){for(const k in this.far)this.far[k].all=this.far[k].n;for(let i=0;i<this.nt;i++){const [l,M,ph,A,po,x]=this.tail[i];let q=this.far[l.far];this.set(q,q.all++,M,l.v,ph,A,po,x);if(l.cloak){q=this.far.x_cloak;this.set(q,q.all++,M,l.v,ph,A,po,x)}}
  for(const o of[this.far,this.bits])for(const k in o){const q=o[k],n=q.all??q.n;q.m.count=q.n;q.m.visible=n>0;if(n){q.b.clearUpdateRanges();q.b.addUpdateRange(0,n*NF);q.b.needsUpdate=true;const im=q.m.instanceMatrix;im.clearUpdateRanges();im.addUpdateRange(0,n*16);im.needsUpdate=true}}}}
/** a person p wants to be in pose po: changes smoothly from the one before. A change under way is finished first, only a blow does not wait.
 *  v: speed in m/s, rate: how fast the steps follow each other (radians a second), lk: where the head should turn. Returns the pose to draw */
export function ease(p,po,dt,v,rate,lk=0){const c=po>=5&&po<=6?5:po>=29.5&&po<=35.5?Math.floor(po/2)*2:po>=40?Math.floor(po):po,now=c===5||c>=30&&c<=34;if(p.pc===undefined){p.pc=c;p.pv=p.pw=po;p.pk=1;p.lk=0;p.hs=0}
 if(p.pk<1)p.pk=Math.min(1,p.pk+dt/(c===5||p.pc===5||now?.18:c>=46||p.pv>=46?.5:c===29||c===36||c>=40||p.pc>=29?.24:p.sit||p.pv>=7&&p.pv<=8?.55:c>=19||p.pv>=19?.8:.38));
 if(c!==p.pc&&(p.pk>=1||now)){p.pv=p.pc===5?0:p.pw;p.pc=c;p.pk=0}
 if(c===p.pc)p.pw=po;p.lk+=(lk-p.lk)*Math.min(1,dt*4.5);const run=clamp((p.a-1.05)/.55,0,1),d=.60-.24*run*run*(3-2*run),h=v?Math.min(.62,v/(p.h||1)*Math.PI*d/rate):0;p.hs+=(h-p.hs)*Math.min(1,dt*9);return p.pw}
/** what somebody who just stands there does next */
const WAIT=[0,0,0,11,11,12,14,15,16,16];
export function loiter(p,dt){if((p.lt=(p.lt??p.look*9)-dt)<=0){p.lt=4+Math.random()*7;p.lp=p.lp?(Math.random()<.45?0:WAIT[Math.random()*WAIT.length|0]):WAIT[Math.random()*WAIT.length|0];if(p.lp===14)p.lt=2.6;}return p.lp||0}
/** the head turns to somebody worth looking at, dx dz away */
export const glance=(p,dx,dz,d,far)=>{if(d>far||d<.3)return 0;const a=Math.atan2(dx,-dz)-p.yaw,w=Math.atan2(Math.sin(a),Math.cos(a));return Math.abs(w)<1.9?clamp(w,-1.1,1.1)*-1:0};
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
/** people with a job. pattern 5: a jacket that is meant to be seen; print 5: a hard hat, 6: a police cap */
export function crew(kind,i=0){if(kind==='inmate'||kind==='guard'||kind==='welder'){const j=kind==='inmate',g=kind==='guard',H=[0,1,2,3,4,5,6,7],or=C('#d9570f'),o={f:false,age:.25+(i*.37%1)*.5,bw:.98+(i*.29%1)*.17,belly:(i*.53%1)*.6,skin:SKIN[H[(i*5+2)%8]],face:.6,hair:C(['#1d140e','#3a2618','#15100c','#6b6660'][i%4]),crop:1,top:j?or:g?C('#2a3340'):C(['#2f4a6a','#3f5a4a','#5a4a3a'][i%3]),pat:j?0:g?6:5,acc:j?C('#e8e2d6'):g?C('#141c30'):C('#f0b310'),print:j?0:g?6:5,leg:j?or:g?C('#161c2b'):C('#26364f'),cloth:g||j?1:0},head=j?[[],['h_short'],['h_curl'],['h_beanie']][i%4]:[g?'h_cap':'h_hard'];if(j&&i%4===3)o.hair=or;return{far:j||g?'fm_shirt':'fm_hoodie',near:['head_m','hand_m',...head,j||g?'m_shirt':'m_hoodie','m_jeans','s_boot',...(i%3===1?['beard']:[])],old:false,f:false,v:v28((i*.61+.2)%1,o)}}
 const w=kind==='worker',o={f:false,age:w?.55:.3,bw:w?1.12:1.06,belly:w?.35:0,skin:SKIN[w?5:2],face:.8,hair:C('#1d140e'),crop:1,top:w?C('#f2560c'):C('#1b2740'),pat:w?5:6,acc:w?C('#f0b310'):C('#141c30'),print:w?5:6,leg:w?C('#26364f'):C('#161c2b'),cloth:w?0:1};
 return{far:w?'fm_hoodie':'fm_shirt',near:['head_m','hand_m',w?'h_hard':'h_cap',w?'m_hoodie':'m_shirt','m_jeans','s_boot',...(w?['beard']:[])],old:false,f:false,v:v28(w?.37:.61,o)}}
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
