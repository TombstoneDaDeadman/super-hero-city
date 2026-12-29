// The surfaces of Jotunheim. One material draws every solid thing: dark masonry, basalt, flagstones, ice, timber, iron, cloth, fur, snow.
// Material numbers from 32 up mean the same stuff inside a room, where neither sky nor snow gets in. uCalm: 0 in the storm, 1 under the northern lights.
import * as T from 'three';
import {U,COMMON,patch} from './shaders.js';
export const OX=6400; // far to the side of the city and of Asgard, so that nothing solid of them can ever meet
export const A={uCalm:{value:0},uLp:{value:Array.from({length:10},()=>new T.Vector4())}};
const FD=/*glsl*/`varying vec2 vM;uniform float uCalm;uniform vec4 uLp[10];
 vec3 envJ(vec3 R){vec3 s=skyCol(vec3(R.x,abs(R.y)+.03,R.z));vec3 g=mix(uHor,vec3(.35,.42,.55),.5)*(.25+.4*uDay);return mix(g,s,smoothstep(-.15,.12,R.y));}
 float ln(float d,float w,float a){return 1.-smoothstep(w,w+a,abs(d));}
 /* cracks: the borders of uneven cells. x: how far to the border, y: a number for the cell */
 vec2 cells(vec2 p){vec2 i0=floor(p),f0=fract(p);float d1=9.;vec2 mr=vec2(0.),mg=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h21(i0+g),h21(i0+g+31.));vec2 r=g+o-f0;float d=dot(r,r);if(d<d1){d1=d;mr=r;mg=i0+g;}}float eg=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h21(i0+g),h21(i0+g+31.));vec2 r=g+o-f0;if(dot(r-mr,r-mr)>1e-4)eg=min(eg,dot(.5*(mr+r),normalize(r-mr)));}return vec2(eg,h21(mg+5.));}
`;
const FC=/*glsl*/`
 vec3 P=vWP-vec3(${OX}.,0.,0.),N=normalize(vWN);float D=distance(cameraPosition,vWP),nr=1.-smoothstep(18.,75.,D),mi=1.-smoothstep(120.,420.,D);int m=int(vM.x+.5);bool ins=m>31;if(ins)m-=32;float e=vM.y;vec3 c=diffuseColor.rgb;float hh=0.;bool fl=abs(N.y)>.7;
 vec3 TT=normalize(vec3(N.z+1e-5,0.,-N.x));float u=dot(P,TT),v=P.y;vec2 q=fl?P.xz:vec2(u,v);float fw=max(max(fwidth(q.x),fwidth(q.y)),1e-5);vec3 V=normalize(vWP-cameraPosition);float snow=0.;
 if(m==0){ // masonry: blocks as long as a man, cut roughly and darkened by soot, frost in the joints
  float ch=1.55,r=floor(q.y/ch),w=2.5+1.9*step(.5,h11(r*1.7));vec2 b=vec2(q.x/w+h11(r)*5.,q.y/ch),i=floor(b),f=fract(b);float a=1.-smoothstep(.14,.6,fw),t=h21(i+2.);
  float ex=min(f.x,1.-f.x)*w,ey=min(f.y,1.-f.y)*ch,ed=min(ex,ey);float rg=vn(q*3.1+t*9.)*.06;c*=mix(1.,.70+.50*t,a);c=mix(c,c*vec3(.86,.95,1.16),a*step(.6,h21(i+9.))*.7);
  c*=1.10-.60*a*(1.-smoothstep(.01,.05+fw,ed-rg*.5));hh=a*smoothstep(.0,.11+rg,ed)*.045+nr*(vn(q*vec2(7.,19.))*.010+vn(q*13.)*.010+t*.02);c*=.66+.55*fbm(q*.45);c*=1.-.30*smoothstep(.45,.8,vn(vec2(q.x*1.3,q.y*.07)))*mi;
  float fr=(1.-smoothstep(.02,.11,ed))*a*smoothstep(.56,.80,vn(q*.35+3.));if(!ins)c=mix(c,vec3(.42,.50,.58),fr*.38);gR=.86;snow=.9;
 }else if(m==1){ // basalt: cooling joints across every column, frost on the faces that look north
  float n=fbm(q*vec2(.9,.32)),jt=v*.42+3.*h21(floor(P.xz*.23))+.35*vn(vec2(u*1.1,v*.3));float st=fract(jt);c*=.55+.75*n;c*=.86+.22*vn(vec2(u*5.,v*.7));c*=1.-.42*(1.-smoothstep(.0,.05+fw*.4,min(st,1.-st)))*mi;hh=mi*(smoothstep(0.,.09,min(st,1.-st))*.07+n*.16)+nr*(vn(q*6.)*.02+vn(q*17.)*.006);
  float fr=smoothstep(.52,.85,fbm(q*vec2(.30,.14)+7.)+.18*N.y-.10*N.z);if(!ins)c=mix(c,vec3(.52,.64,.76)*(.7+.5*n),fr*.42*mi);gR=.80;gE+=envJ(reflect(V,N))*.05*pow(1.-abs(dot(V,N)),3.);snow=1.;
 }else if(m==2){ // flagstones, worn in the middle of the way, snow blown into the corners
  vec2 s=vec2(2.6,1.9);float r=floor(P.z/s.y);vec2 b=vec2(P.x/s.x+.5*mod(r,2.)+.3*h11(r),P.z/s.y),i=floor(b),f=fract(b);float a=1.-smoothstep(.14,.7,fw),t=h21(i),rg=vn(P.xz*2.3)*.05;float ed=min(min(f.x,1.-f.x)*s.x,min(f.y,1.-f.y)*s.y);
  c*=mix(1.,.62+.62*t,a);c=mix(c,c*vec3(.85,.94,1.12),a*step(.6,h21(i+5.)));c*=1.-.65*a*(1.-smoothstep(.012,.05+fw,ed-rg*.4));hh=a*(smoothstep(0.,.08+rg,ed)*.03+t*.018)+nr*(vn(P.xz*7.)*.010+vn(P.xz*23.)*.003);c*=.72+.45*fbm(P.xz*.28);
  if(!ins){float p=fbm(P.xz*.13+4.)+.25*vn(P.xz*.9)-.10*e;float k=smoothstep(.60,.74,p)+.75*(1.-smoothstep(.03,.12,ed))*a*smoothstep(.42,.6,p);k=min(k,1.);c=mix(c,vec3(.72,.80,.90)*(.86+.2*vn(P.xz*3.)),k*.92);hh+=k*.03;gR=mix(.62,.95,k);gW=.10*(1.-k);float F=.03+.5*pow(clamp(1.-abs(dot(V,N)),0.,1.),5.);gE+=envJ(reflect(V,N))*F*.35*(1.-k);}else gR=.62;
 }else if(m==3){ // ice that hangs and flows: light goes deep into it and comes back the colour of the sea
  float n=fbm(vec2(u*1.1,v*.16)),n2=fbm(q*vec2(2.7,.8)+n*2.),n3=vn(vec2(u*5.,v*.5));vec2 cr=mi>.02?cells(q*vec2(.55,.20)+n*.5):vec2(.5);float F=.04+.80*pow(clamp(1.-abs(dot(V,N)),0.,1.),4.);float fc_=h21(floor(N.xz*9.+N.y*5.)+3.);float th=clamp(.02+.85*n+.30*n2-.30+.62*fc_,0.,1.);
  vec3 deep=mix(vec3(.002,.045,.085),vec3(.05,.46,.53),th),pale=vec3(.55,.84,.90);c=mix(deep,pale,smoothstep(.50,.88,n3*.40+n2*.45+.28*fc_)*.70);c=mix(c,pale*1.05,(1.-smoothstep(0.,.05,cr.x))*.45*mi);c*=.86+.28*cr.y;
  float tr=pow(clamp(dot(V,uSun)*.5+.5,0.,1.),2.);gE+=mix(vec3(.0,.09,.14),vec3(.09,.66,.70),th*th)*(.20+.30*tr+.10*uCalm)*(ins?.9:1.)*(.65+.6*n2)*e;gE+=envJ(reflect(V,N))*F*.55;hh=mi*(n*.35+cr.x*.25)+nr*n3*.03;gR=.16;gW=.10;snow=.75;
 }else if(m==4){ // timber, old and split by the frost. e 0: the boards run along the longest side, 1: across it
  vec3 aP=abs(N);vec2 w=aP.y>.6?P.xz:aP.x>aP.z?P.zy:P.xy;if(e>.5)w=w.yx;float k=floor(w.y/.42),a=1.-smoothstep(.06,.26,fw),f=fract(w.y/.42);float gr=vn(vec2(w.x*.9+h11(k)*30.,w.y*17.))*.6+vn(vec2(w.x*3.5,w.y*48.))*.4;c*=mix(1.,.58+.55*h11(k*3.1),a)*(.66+.6*gr*nr+.3*(1.-nr));hh=a*(smoothstep(0.,.10,min(f,1.-f))*.02+gr*.007*nr);c*=1.-.6*a*(1.-smoothstep(.02,.06+fw*2.,min(f,1.-f)));c*=1.-.5*nr*(1.-smoothstep(.0,.05,abs(vn(vec2(w.x*.35+k*5.,w.y*3.))-.5)))*.7;gR=.82;snow=.55;
 }else if(m==5){ // wrought iron: hammer marks, a little rust, frost on top
  float n=vn(q*2.7)*.6+vn(q*8.)*.4;hh=nr*(vn(q*6.5)*.016+vn(q*15.)*.004);c*=.7+.5*n;c=mix(c,vec3(.13,.055,.025),smoothstep(.56,.85,fbm(q*1.6+5.))*.55);gM=.72;gR=.42+.25*n;gE+=envJ(reflect(V,N))*c*(.30+.5*pow(1.-abs(dot(V,N)),3.));snow=.35;
 }else if(m==6){ // roof shingles of split wood or slate
  float sl=max(length(N.xz),.3);vec2 b=vec2(u/.72,v/sl/.62);b.x+=.5*mod(floor(b.y),2.);vec2 i=floor(b),f=fract(b);float a=1.-smoothstep(.12,.6,fw),t=h21(i);c*=mix(1.,.6+.6*t,a);c*=1.-.6*a*(1.-smoothstep(.0,.13+fw,min(f.x,1.-f.x)))-.45*a*(1.-smoothstep(0.,.16+fw,f.y));hh=a*(1.-f.y)*.06;gR=.85;snow=1.25;
 }else if(m==7){ // a window: iron bars, and behind them the fire of the room
  vec2 pq=q-vec2(dot(V,TT),V.y)/max(abs(dot(V,N)),.3)*1.4;float fk=.82+.18*sin(uTime*7.+P.x*3.+P.z)*sin(uTime*4.3+P.z*2.);vec3 gl=mix(vec3(1.,.26,.04),vec3(1.,.60,.20),smoothstep(.25,.75,vn(pq*.8+3.)));gl*=.35+1.1*vn(pq*vec2(.55,.9)+9.);gE+=gl*fk*mix(.95,1.55,uNight)*e;c=vec3(.02);gR=.35;
 }else if(m==8){ // snow
  float n=fbm(P.xz*.16),r=vn(vec2(P.x*.9+P.z*.35+n*5.,P.z*.22-P.x*.10));c*=.84+.22*n;c=mix(c,c*vec3(.80,.90,1.08),.5*(1.-n));hh=nr*(r*.10+vn(P.xz*4.)*.02+vn(P.xz*19.)*.006)+mi*n*.12;c*=1.-.10*nr*(vn(P.xz*27.)-.4);
  /* where feet have gone */float tr=e;if(tr>0.){float k=smoothstep(.0,.35,tr);c=mix(c,vec3(.44,.50,.60),k*.42);hh+=nr*k*(vn(P.xz*1.7)*.10+vn(P.xz*4.6)*.05);}
  float sp=step(.985,h21(floor(P.xz*34.)))*nr;gE+=sp*(uGlow*.6+.3)*uDay*pow(max(0.,dot(reflect(V,normalize(N+vec3(h21(floor(P.xz*34.)+3.)-.5,0.,h21(floor(P.xz*34.)+8.)-.5)*.9)),uSun)),6.)*2.;gR=.92;
 }else if(m==9){ // coarse red cloth, faded and torn
  c*=.62+.55*fbm(q*vec2(1.3,.35)+P.zx*.2);c*=1.+nr*.22*(vn(q*vec2(46.,46.))-.5);c=mix(c,vec3(.035,.028,.030),smoothstep(.55,.82,fbm(q*.9+11.))*.6);hh=nr*vn(q*40.)*.004;gR=.94;gE+=c*uHor*.10;
 }else if(m==10){gE+=c*e*(.90+.10*sin(uTime*9.+P.x*4.+P.z*3.));c*=.15;
 }else if(m==11){ // hides and fur
  float s=vn(vec2(u*34.,v*9.+vn(q*3.)*4.)),n=fbm(q*1.7);c*=.45+.75*s*nr+.38*(1.-nr);c*=.75+.45*n;hh=nr*s*.02;gR=1.;snow=.2;
 }else if(m==12){ // three strokes of a claw, painted and cut into the stone
  float n=vn(q*3.)*.6+vn(q*11.)*.4;c*=.55+.65*n;c=mix(c,vec3(.030,.032,.038),smoothstep(.60,.74,vn(q*5.+3.)));gE+=vec3(.55,.05,.02)*.11*n;gR=.7;
 }else if(m==13){ // gold let into wood and stone
  float n=vn(q*5.);c*=.7+.45*n;gM=.9;gR=.32;gE+=envJ(reflect(V,N))*c*.55+c*.10*uNight;
 }else if(m==14){ // mountains, far away: rock below, snow wherever it can lie
  float n=fbm(P.xz*.011+v*.006),n2=fbm(vec2(u*.05,v*.035)),r=fbm(q*.13);c*=.45+.6*n2+.4*r;float k=smoothstep(.52,.70,N.y+.40*(n-.5)+.46*(n2-.5)+.16*(r-.4));c=mix(c,vec3(.74,.82,.93)*(.82+.25*n),k);c=mix(c,vec3(.62,.72,.85),.30*smoothstep(60.,320.,v));hh=mi*r*1.6;gR=.95;
 }else if(m==15){ // crystals of ice: clear, sharp, a light of their own
  float F=.05+.9*pow(clamp(1.-abs(dot(V,N)),0.,1.),3.);float n=vn(q*.9+N.xz*7.);c=mix(vec3(.02,.24,.32),vec3(.35,.80,.88),n*.6);gE+=vec3(.03,.42,.52)*(.22+.55*n)*max(e,.25)*(.8+.35*uNight)+envJ(reflect(V,normalize(N+vec3(n-.5,.2,.5-n)*.2)))*F*.8;gR=.08;gW=.15;
 }else if(m==16){ // coals and molten iron
  float n=fbm(P.xz*2.3+v*2.+uTime*.05),k=smoothstep(.30,.72,n+.10*sin(uTime*1.7+P.x*2.));gE+=mix(vec3(.35,.02,.0),vec3(2.9,1.05,.22),k)*e*(.8+.2*sin(uTime*5.+P.z*3.));c=vec3(.02);gR=.9;
 }else if(m==17){ // the frozen lake: clear black ice with cracks that go down into it, drifts of snow on top
  vec2 w=P.xz*.075+(vec2(vn(P.xz*.13),vn(P.xz*.13+9.))-.5)*.5;vec2 a1=cells(w);vec3 rv=V/max(abs(V.y),.18);vec2 a2=cells(w*2.1+rv.xz*.10+7.);float wd=.006+fw*.05;float k1=(1.-smoothstep(wd*.6,wd*2.2,a1.x)),k2=(1.-smoothstep(.004,.03+fw*.1,a2.x))*mi;
  float dp=fbm((P.xz+rv.xz*1.4)*.05);c=mix(vec3(.004,.050,.075),vec3(.015,.24,.29),dp);c=mix(c,vec3(.20,.50,.56),k2*.42);c=mix(c,vec3(.70,.86,.92),k1*.75);{vec2 bp=(P.xz+rv.xz*.5)*2.2;float bb=length(fract(bp)-.5);c=mix(c,vec3(.55,.78,.82),nr*step(.90,h21(floor(bp)))*(1.-smoothstep(.10,.22,bb))*.55);}
  float s=smoothstep(.56,.70,fbm(P.xz*.045+2.)+.22*vn(P.xz*.5)-.06+.10*step(.62,a1.y));float sh=clamp(e,0.,1.);s=max(s,smoothstep(.35,.75,sh+.3*vn(P.xz*.4)));c=mix(c,vec3(.74,.82,.92)*(.88+.2*vn(P.xz*1.7)),s);float F=.04+.9*pow(clamp(1.-abs(dot(V,N)),0.,1.),5.);gE+=(envJ(reflect(V,N))*F*.8+vec3(.01,.10,.12)*dp*.6)*(1.-s);hh=s*.05+k1*-.02+nr*s*vn(P.xz*9.)*.02;gR=mix(.10,.92,s);gW=.55*(1.-s);
 }else if(m==18){ // carved stone; e says how open a spot is
  float n=fbm(q*.55),n2=vn(q*3.7);c*=(.30+.80*e)*(.65+.6*n);c*=1.-.3*smoothstep(.5,.8,vn(vec2(u*1.2,v*.09)));c*=1.-.3*(1.-smoothstep(0.,.05,abs(vn(q*vec2(.35,.13)+3.)-.5)))*mi;hh=nr*(n2*.03+vn(q*11.)*.01)+mi*n*.10;gR=.85;snow=.95*smoothstep(.45,.8,e);
 }else if(m==19){ // leather and sacking
  c*=.62+.5*fbm(q*2.1)+.18*nr*(vn(q*21.)-.5);hh=nr*(vn(q*9.)*.012);gR=.72;snow=.15;
 }else{ // needles of the conifers, weighed down
  float n=vn(vec2(u*9.,v*3.)),b=vn(P.xz*5.+v*7.);c*=.42+.8*n*nr+.4*(1.-nr);c*=.75+.5*b;hh=nr*n*.05;gR=1.;snow=.42;}
 // snow lies on everything that looks up
 float sn=0.;if(!ins&&snow>0.&&m!=2){sn=smoothstep(.50,.78,N.y+.26*(vn(P.xz*.8+v*.7)-.5)+.12*(vn(P.xz*4.+v)-.5))*smoothstep(.12,.42,snow*(.62+.55*fbm(P.xz*.21+v*.05)));c=mix(c,vec3(.74,.82,.92)*(.84+.24*vn(P.xz*1.9)),sn);gM*=1.-sn;gR=mix(gR,.93,sn);gW*=1.-sn;hh=mix(hh,nr*(vn(P.xz*3.)*.03+vn(P.xz*14.)*.008),sn);gE*=1.-.92*sn;}
 vec3 base=c;if(ins){gIns=1.;c*=.34;if(m!=3&&m!=7&&m!=10&&m!=15&&m!=16)gE*=.35;gW*=.7;}
 vec3 lp=vec3(0.);for(int i=0;i<10;i++){float w=abs(uLp[i].w);if(w<=0.)continue;vec3 l=uLp[i].xyz-P;float d2=dot(l,l);if(d2>1600.)continue;lp+=(uLp[i].w>0.?vec3(1.,.47,.15):vec3(.10,.55,.70))*w*(.18+max(dot(N,l)/sqrt(d2+.01),0.))/(1.+d2*.055);}
 lp/=1.+.55*max(lp.r,lp.b);if(m==3&&ins)lp*=.45;gE+=base*(1.-gM*.6)*lp*(.85+1.0*max(float(ins),uNight));
 {float ff=1.-smoothstep(.03,.16,fw*.5);vec3 dx=dFdx(vWP),dy=dFdy(vWP),r1=cross(dy,N),r2=cross(N,dx);float dt=dot(dx,r1);vec3 g=(dt<0.?-1.:1.)*(dFdx(hh)*r1+dFdy(hh)*r2)/max(abs(dt),1e-9);float gl=length(g);if(gl>1.1)g*=1.1/gl;gN-=g*max(ff,m==14?.5:0.);}
 diffuseColor.rgb=c;`;
const mk=(key,side)=>patch(new T.MeshStandardMaterial({vertexColors:true,side}),key,{uniforms:A,vd:'attribute vec2 aM;varying vec2 vM;uniform float uTime,uCalm;',vc:`
 vM=aM;{int mt=int(aM.x+.5);if(mt==9||mt==41){float s=aM.y*aM.y*(1.-.72*uCalm)*(mt==41?.12:1.),t=uTime*2.2+wp_x();vec3 o=vec3(sin(t+vWP.y*.55+vWP.z*.35),0.,cos(t*.83+vWP.y*.42+vWP.x*.3))*.30+vec3(.55+.25*sin(t*.37),.10+.18*sin(t*.7),-.30);transformed+=o*s*1.5;}}`.replace('wp_x()','vWP.x*.21'),fd:'float gIns=0.;'+FD,fc:FC});
/* the sun does not reach into rooms */const dim=m=>{const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('gFar=farSh(vWP,normalize(vWN));','gFar=gIns>.5?0.:farSh(vWP,normalize(vWN));')};return m};
export const solidMat=dim(mk('joSolid',T.FrontSide)),clothMat=dim(mk('joCloth',T.DoubleSide));

// ---- air ----
const TM='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** sky: a lid of storm cloud, or a clear violet evening with stars and the northern lights */
export const sky=new T.ShaderMaterial({uniforms:{...U,...A},side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:/*glsl*/`varying vec3 vD;uniform float uCalm,uGlo,uFla;${COMMON}
 void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);float h=max(d.y,0.),t=uTime*.010;vec2 p=d.xz/(h+.16);
  vec2 w=vec2(fbm(p*.45+t),fbm(p*.45+7.-t));float s=fbm(p*vec2(.75,1.15)+w*2.0+t)+.36*fbm(p*3.3+w*3.+t*1.7)-.18;vec2 ls=vec2(.10,-.16);float s2=fbm((p+ls)*vec2(.75,1.15)+w*2.0+t)+.36*fbm((p+ls)*3.3+w*3.+t*1.7)-.18;
  float st=1.-uCalm,cl=smoothstep(mix(.62,.05,st),mix(1.02,.42,st),s)*smoothstep(-.02,.10,d.y);float lt=clamp(.55+(s-s2)*3.2-(s-.5)*.7,.08,1.5);
  vec3 cc=mix(uCloud*mix(.22,1.05,lt),uHor,.30*(1.-smoothstep(.02,.35,d.y)));cc+=uGlow*pow(max(dot(d,uSun),0.),6.)*.35*lt;cc+=vec3(.5,.66,1.)*uFla*.8*lt;c=mix(c,cc,cl*mix(.70,.97,st));
  if(uCalm>.01&&d.y>0.){float k=uCalm*(1.-cl);for(int q=0;q<2;q++){float s0=q==0?70.:150.;vec2 g=vec2(ang(d.x,-d.z)*s0*max(.25,sqrt(1.-d.y*d.y)),asin(d.y)*s0),i=floor(g);float r=h21(i+float(q)*37.);vec2 o=vec2(h21(i+3.1),h21(i+7.7))*.6+.2;float dd=length(fract(g)-o);c+=step(q==0?.965:.93,r)*k*smoothstep(.05,.35,d.y)*exp(-dd*dd*(q==0?120.:60.))*mix(vec3(1.,.85,.7),vec3(.72,.85,1.),h21(i+23.))*(q==0?2.4:.7)*(.7+.3*sin(uTime*2.+r*900.));}
   /* curtains of light: three bands that fold, with rays running up through them */for(int i=0;i<3;i++){float a=ang(d.x,-d.z)+float(i)*1.9;float f=fbm(vec2(cos(a)*2.3+float(i)*7.,sin(a)*2.3+uTime*.018));float y0=.20+.15*float(i)+.30*(f-.45)+.05*sin(a*5.+uTime*.06);float y=d.y-y0;float ray=.35+.65*pow(vn(vec2(a*38.+f*30.,uTime*.22+float(i)*5.)),1.4);float len=.05+.10*vn(vec2(a*7.+uTime*.05,3.+float(i)));float b=smoothstep(-.012,.012,y)*exp(-max(y,0.)/len)*smoothstep(.42,.72,vn(vec2(a*1.7+float(i)*3.+uTime*.012,2.)));c+=mix(vec3(.06,1.05,.52),vec3(.42,.20,.95),smoothstep(.0,.26,y))*b*ray*k*(i==0?.62:.40);}}
  float sd=dot(d,uSun);c+=mix(uGlow,vec3(1.),.5)*exp(-(1.-sd)*900.)*2.2*(1.-cl)*st;if(d.y<0.)c=mix(c,skyCol(vec3(d.x,.02,d.z)),.7);gl_FragColor=vec4(c,1.);${TM}}`});
/** layers of mist that lie in the gorges; several over each other, so that walls sink into them softly */
export const mistMat=k=>new T.ShaderMaterial({uniforms:{...U,...A},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:/*glsl*/`varying vec3 vP;uniform float uCalm;${COMMON}
 void main(){vec2 p=(vP.xz-vec2(${OX}.,0.))*.021;float t=uTime*.02;float a=fbm(p+vec2(vn(p*1.3+t),vn(p*1.3+9.-t))*1.3+float(${k})*.37+t);float al=smoothstep(${(.18+k*.08).toFixed(2)},${(.62+k*.06).toFixed(2)},a)*${(.80-k*.12).toFixed(2)}*.72;vec3 c=mix(uHor,uCloud,.45)*(.62+.55*a);gl_FragColor=vec4(haze(c,vP),al);${TM}}`});
/** snow in the air, round the viewer: in the storm it drives past in streaks, in the calm it sinks */
export const flakeMat=new T.ShaderMaterial({uniforms:{...A,...U,uC:{value:new T.Vector3()},uIn:{value:0}},transparent:true,depthWrite:false,vertexShader:`attribute vec3 aO;uniform vec3 uC;uniform float uTime,uCalm,uIn;varying float vA;varying vec2 vQ;void main(){vec3 B=vec3(56.,34.,56.);float s=fract(aO.x*7.13+aO.z*3.7);vec3 W=mix(vec3(13.,-7.5,-6.),vec3(.7,-1.3,-.4),uCalm)*(.75+.5*s);vec3 p=aO*B+W*uTime+vec3(sin(uTime*.8+s*40.),0.,cos(uTime*.7+s*31.))*mix(.5,.8,uCalm);p=mod(p-uC,B)-B*.5+uC;vec4 v=modelViewMatrix*vec4(p,1.);vec3 d=mat3(viewMatrix)*W;vec2 a=normalize(d.xy+1e-4);float L=mix(length(d.xy)*.030,.0,uCalm)+1.,sz=.020+.022*s;vec2 q=position.xy;v.xy+=(a*q.y*L+vec2(-a.y,a.x)*q.x)*sz*(1.+.012*-v.z);vQ=q;vA=smoothstep(28.,15.,-v.z)*smoothstep(.5,2.5,-v.z)*step(s,mix(1.,.45,uCalm))*(1.-uIn);gl_Position=projectionMatrix*v;if(vA<.01)gl_Position=vec4(2.,2.,2.,1.);}`,fragmentShader:`varying float vA;varying vec2 vQ;uniform vec3 uHor,uCloud;uniform float uDay;void main(){float d=length(vQ);gl_FragColor=vec4(mix(uHor,vec3(.85,.92,1.),.65)*(.42+.55*uDay),vA*smoothstep(1.,.25,d)*.85);${TM}}`});
/** flames */
export {fireMat} from './asgard-mat.js';
/** smoke from chimneys, bent over by the wind */
export const smokeMat=new T.ShaderMaterial({uniforms:{...U,...A},transparent:true,depthWrite:false,vertexShader:'attribute float aT;varying vec2 vQ;varying float vA,vS;varying vec3 vP;uniform float uTime,uCalm;void main(){float t=fract(aT+uTime*.05);vec3 b=instanceMatrix[3].xyz+vec3(t*t*mix(24.,5.,uCalm)+t*3.,t*instanceMatrix[1].y*mix(.75,1.2,uCalm),-t*t*9.+sin(aT*20.+t*4.)*t*1.6);float s=instanceMatrix[0].x*(.45+t*3.6);vQ=position.xy*2.;float a=aT*20.+t*1.4,c=cos(a),n=sin(a);vec4 w=modelMatrix*vec4(b,1.);vP=w.xyz;vec4 v=viewMatrix*w;v.xy+=mat2(c,n,-n,c)*position.xy*s;vA=smoothstep(0.,.10,t)*pow(1.-t,1.5);vS=aT;gl_Position=projectionMatrix*v;}',fragmentShader:/*glsl*/`varying vec2 vQ;varying float vA,vS;varying vec3 vP;${COMMON}
 void main(){float r=length(vQ);if(r>1.)discard;float f=fbm(vQ*1.7+vS*40.);float a=smoothstep(1.,.1,r)*smoothstep(.22,.75,f)*vA*.55;gl_FragColor=vec4(haze(mix(vec3(.10,.10,.11),uCloud,.55)*(.6+.6*f),vP),a);${TM}}`});
/** sparks that jump from an anvil and out of the furnaces */
export const sparkMat=new T.ShaderMaterial({uniforms:{uTime:U.uTime,uPx:{value:700}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute vec4 aS;uniform float uTime,uPx;varying float vA;void main(){float T0=mix(1.5,3.,aS.w),t=fract(uTime/T0+aS.x);vec3 p=position+vec3((aS.y-.5)*2.6*t,mix(2.2,3.4,aS.w)*t-mix(3.4,.6,step(.5,aS.w))*t*t,(aS.z-.5)*2.6*t);vec4 v=modelViewMatrix*vec4(p,1.);vA=(1.-t)*step(-v.z,120.);gl_PointSize=clamp(uPx*.045/max(-v.z,.1),1.,7.);gl_Position=projectionMatrix*v;}',fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(3.2,1.2,.25)*vA*smoothstep(.5,0.,d),1.);${TM}}`});
