// The surfaces of Valhalla: those of Asgard (asgard-mat.js, numbers 0 to 21) and some of its own: the golden plain, the roofs of shields, bark, mail, rough things, painted shields, coals.
import * as T from 'three';
import {U,COMMON,patch} from './shaders.js';
import {madeFor,skyOf,motesOf} from './asgard-mat.js';
import {turf as turf_,turfC,waterOf} from './vana-mat.js';
export {fireMat} from './asgard-mat.js';export {sprayMat} from './vana-mat.js';export {turfC};
export const OX=25600; // far to the side of every other realm
const v4=()=>new T.Vector4(),far4=()=>new T.Vector4(9e9,9e9,9e9,9e9);
/** uMask: what grows where, one point per metre (red: way, green: trodden field, blue: fallen leaves of Glasir, alpha: grass); uHgt: height of the ground; uLitM: light of lamps and fires on the ground; uHall: the great hall, uHy: its floor */
export const A={uBreak:{value:0},uDark:{value:0},uLp:{value:Array.from({length:10},v4)},uIn:{value:Array.from({length:12},far4)},uIy:{value:Array.from({length:12},()=>new T.Vector2())},uLive:{value:1},
 uMask:{value:null},uHgt:{value:null},uLitM:{value:null},uBox:{value:v4()},uHB:{value:v4()},uHall:{value:v4()},uHy:{value:0},uFire:{value:0}};
const fd=/*glsl*/`/* gold in the shade must not turn green under a blue sky */vec3 envW(vec3 R){vec3 s=envA(R);float l=dot(s,vec3(.30,.50,.20));return mix(s,vec3(1.10,.98,.82)*l,mix(.72,.35,uNight));}
 uniform sampler2D uMask,uLitM;uniform vec4 uBox,uHall;uniform float uHy,uFire;
 /* round shields that lie over each other like scales; p in shields' widths. Returns: distance from the middle (0..1), its number, how near the edge of the one above is, angle */
 vec4 shields(vec2 p){float r0=floor(p.y/.46);float ab=1.;for(int k=2;k>=-2;k--){float r=r0+float(k);float o=.5*mod(r,2.);float cx=floor(p.x-o+.5)+o;vec2 d=p-vec2(cx,r*.46+.10);float l=length(d)/.56;if(l<1.)return vec4(l,h21(vec2(cx*2.+7.,r+3.)),ab,ang(d.y,d.x));ab=min(ab,(l-1.)*.56);}return vec4(1.,0.,0.,0.);}
 vec3 paintS(float t,float a,float l,vec3 g){float s=fract(t*7.31);vec3 k=s<.55?vec3(.23,.030,.022):s<.68?vec3(.030,.105,.125):s<.84?vec3(.50,.43,.31):vec3(.035,.032,.030);float n=t<.4?2.:t<.7?3.:4.;return mix(k,g,step(.5,fract(a*n/6.2832+t*9.+l*.12)));}
`;
const mats=/*glsl*/` }else if(m==22||m==23){ // the plain: golden grass, slabs and beaten earth, the trodden field, leaves of red gold. 23: the mountains beyond
  vec4 K=texture2D(uMask,(P.xz-uBox.xy)/uBox.zw);float n1=fbm(P.xz*.045),n2=fbm(P.xz*.29+7.),n3=vn(P.xz*2.7)*.6+vn(P.xz*7.3)*.4,n4=vn(P.xz*23.);
  vec3 gr=mix(vec3(.330,.215,.045),vec3(.560,.370,.085),smoothstep(.25,.72,n1*.55+n2*.45));gr=mix(gr,vec3(.170,.190,.040),.55*smoothstep(.50,.74,vn(P.xz*.021+3.)*.7+n2*.3));gr*=.62+.42*n3+.34*nr*(n4-.5);
  if(m==23){float n5=fbm(P.xz*.011+3.);float st=smoothstep(.88,.60,N.y+.16*(n5-.5));vec3 rk=vec3(.205,.190,.195)*(.45+1.0*fbm(vec2(P.x+P.z*.6,v*2.2)*.018)+.3*(n1-.4));float sn=smoothstep(170.,300.,v+190.*(n5-.5))*smoothstep(.60,.84,N.y+.22*(n5-.5));c=mix(mix(gr*vec3(.8,.82,.9),rk,st),vec3(.72,.76,.84),sn);hh=(fbm(P.xz*.03)+.4*n2)*3.;gR=1.;}
  else{float st=smoothstep(.80,.64,N.y);gr=mix(gr,vec3(.215,.195,.170)*(.6+.8*n2),st*.85);c=gr;hh=nr*(n3*.05+n4*.012);gR=.95;
   /* where the chosen fight: earth trodden bare, tufts left standing */float fk=smoothstep(.30,.62,K.g+(n2-.5)*.75+(n3-.5)*.25);if(fk>0.){vec3 er=mix(vec3(.200,.125,.066),vec3(.360,.245,.140),n2*.7+.3*n3);er*=.78+.40*vn(P.xz*vec2(4.7,5.3)+3.)+nr*.24*(vn(P.xz*31.)-.5);c=mix(c,er,fk*.92);hh=mix(hh,nr*(vn(P.xz*3.1)*.05+vn(P.xz*9.)*.022),fk);}
   /* leaves of red gold lie under the trees of Glasir, and shine */float pt=K.b*(.45+.9*n2);if(pt>.02){vec2 g=P.xz*5.5,i=floor(g),o=vec2(h21(i),h21(i+9.))*.5+.25;float a=h21(i+4.)*6.28;vec2 r=mat2(cos(a),sin(a),-sin(a),cos(a))*(fract(g)-o);float s=(1.-smoothstep(.17,.25,length(r*vec2(1.,1.9))))*step(1.-pt*.85,h21(i+17.));vec3 pk=mix(vec3(.62,.23,.045),vec3(.90,.52,.12),h21(i+2.));c=mix(c,vec3(.66,.33,.07),pt*mix(.62,.30,nr));c=mix(c,pk,s*nr);gM=.5*s*nr;gR=mix(gR,.40,s*nr);gE+=envA(reflect(V,N))*pk*s*nr*.5;}
   /* the ways: big worn slabs with grass in the joints, or a beaten track */float rd=(.5-K.r)*4.,rk=1.-smoothstep(-.22,.24,rd+(n2-.5)*.9+(n3-.5)*.4);if(rk>0.){float sl=smoothstep(.45,.55,1.-smoothstep(-.6,.2,K.r-1.)*1.);vec3 er=mix(vec3(.330,.225,.130),vec3(.46,.335,.205),n2)*(.8+.35*n3)+nr*.10*(vn(P.xz*31.)-.5);c=mix(c,er,rk);hh=mix(hh,nr*vn(P.xz*9.)*.02,rk);}
   float ww=smoothstep(.62,.18,e);c=mix(c,mix(vec3(.15,.12,.085),vec3(.36,.33,.28),step(.5,vn(P.xz*3.7)))*(.55+.7*n3),ww);gR=mix(gR,.5,ww);}
 }else if(m==24){ // a roof of round shields, gold most of them; e: how wide they are
  float sl=max(length(N.xz),.25);vec2 p=vec2(u,v/sl)/e;float fp=max(fwidth(p.x),fwidth(p.y)),a=1.-smoothstep(.22,.75,fp);vec4 s=shields(p);float l=s.x,t=s.y;vec3 g=mix(vec3(.80,.42,.08),vec3(.95,.60,.18),fract(t*5.7));bool pa=t>.86;
  c=pa?paintS(fract(t*37.),s.w,l,g):g*(.72+.42*fract(t*13.));float rim=smoothstep(.80,.84,l),bo=1.-smoothstep(.22,.26,l);if(pa)c=mix(c,g,max(rim,bo));float rv=rim*step(.5,fract(s.w*20./6.2832));c*=1.+.18*rv*a;
  c*=mix(1.,.30+.70*smoothstep(0.,.16,s.z),a);c*=1.-.35*a*(1.-smoothstep(.0,.05+fp,abs(l-.82)))-.35*a*(1.-smoothstep(0.,.05+fp,abs(l-.26)));c*=.84+.3*vn(p*3.1);if(!pa)c*=1.-.14*a*smoothstep(.3,.7,vn(vec2(s.w*7.,l*9.)));
  c=mix(vec3(.76,.42,.10)*(.80+.3*fbm(p*.13)),c,mix(.25,1.,a));hh=a*e*((1.-l*l)*.060+rim*.018+bo*(.05*sqrt(max(0.,1.-l*l/.07))));gM=pa?.35+.3*max(rim,bo):.55;gR=.27+.16*t+(pa?.2:0.);vec3 R=reflect(V,normalize(N+TT*(t-.5)*.24*a+vec3(0.,(fract(t*17.)-.5)*.2*a,0.)));{vec3 ev=envA(R);ev=mix(ev,vec3(dot(ev,vec3(.3,.5,.2))),.8);gE+=ev*c*(.62+.6*pow(1.-abs(dot(V,N)),3.))*(pa?.35:1.);}
 }else if(m==25){ // bark of gold: colour is the place on it: along, round, shade
  vec2 k=vec2(c.g,c.r);float s=c.b,wv=vn(vec2(k.y*.35,k.x*.8))*1.6+vn(vec2(k.y*.9+4.,k.x*2.))*.5;float r1=abs(fract(k.x*1.55+wv)-.5)*2.,r2=vn(vec2(k.x*13.+wv*4.,k.y*2.1)),r3=vn(vec2(k.x*37.,k.y*7.));float rr=smoothstep(.04,.55,r1)*(.6+.5*r2);c=mix(vec3(.105,.060,.026),vec3(.420,.265,.105),mix(.5,clamp(rr*.85+.25*r3-.05,0.,1.),mi))*s*(.8+.35*vn(k*vec2(.5,.4)));if(e>.5)c*=vec3(.62,.66,.72);hh=mi*(rr*.085+r2*.02)+nr*r3*.008;gR=.72;gM=.25;gE+=envA(reflect(V,N))*c*.22*rr;gE+=c*uGlow*.06*uDay;
 }else if(m==26){ // mail: rows of small rings, each through the next
  vec2 g=q*vec2(46.,40.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;float a=1.-smoothstep(.2,.8,max(fwidth(g.x),fwidth(g.y))),l=length(f);float r=(1.-smoothstep(.06,.12,abs(l-.36)));c=mix(vec3(.21,.22,.24),mix(vec3(.030,.030,.034),vec3(.42,.43,.46),r),a)*(.7+.5*vn(q*6.));gM=.85;gR=.38;hh=a*r*.004;gE+=envA(reflect(V,normalize(N+vec3(vn(q*31.)-.5,0.,vn(q*31.+9.)-.5)*.3)))*c*.8;
 }else if(m==27){ // rough things: fur, straw, bread, hide, meat
  float s=vn(vec2(u*34.,v*9.+vn(q*3.)*4.)),n=fbm(q*1.7);c*=.55+.6*s*nr+.3*(1.-nr);c*=.8+.4*n;hh=nr*s*.012;gR=.92;
 }else if(m==28){ // coals
  float n=fbm(P.xz*4.3+v*3.+uTime*.05),k=smoothstep(.30,.72,n+.10*sin(uTime*1.7+P.x*2.));gE+=mix(vec3(.35,.02,.0),vec3(2.9,1.05,.22),k)*e;c=vec3(.02);gR=.9;
 }else if(m==29){ // the face of a painted shield; colour: x, y on it from -1 to 1, its number
  vec2 k=c.rg*2.-1.;float l=length(k),t=c.b;vec3 g=vec3(.86,.55,.18);c=e>.5?g*(.7+.4*fract(t*13.)):paintS(t,ang(k.y,k.x),l,g);float rim=smoothstep(.86,.89,l),bo=1.-smoothstep(.23,.26,l);c=mix(c*(.75+.4*vn(vec2(k.x*13.,k.y*2.)+t*9.)),g,max(rim,bo));c*=1.-.5*(1.-smoothstep(0.,.03,abs(l-.87)));c*=1.-.25*step(.97,vn(k*vec2(9.,31.)+t*30.));gM=max(rim,bo)*.85;gR=.5;gE+=envA(reflect(V,N))*c*.4*max(rim,bo);
 }else if(m==30){ // a skin sculpted as a whole (goat, stag, boar, wolves, horses): e: open to the light
  float n=vn(vec2(u*19.,v*7.)),n2=fbm(q*2.3);c*=(.35+.72*e)*(.78+.30*n*nr+.22*n2);gR=.80;gE+=c*uGlow*.10*uDay*pow(1.-abs(dot(V,N)),2.);hh=nr*n*.004;
 }else if(m==31){ // carved boards, gold rubbed into the high parts. colour: along, across, shade
  vec2 k=vec2(c.r,c.g);float s=c.b,a=1.-smoothstep(.10,.5,fwidth(k.x)),h=knot(k)*a,g1=vn(vec2(k.x*3.,k.y*14.));vec3 wd=vec3(.135,.062,.030)*(.7+.6*g1);c=mix(wd*.55,wd*1.25,mix(.6,h,a));c=mix(c,vec3(.52,.32,.10),e*smoothstep(.55,.95,h)*.65);c*=s;hh=h*.035;gR=mix(.70,.42,e*h);gM=e*h*.5;`;
const light=/*glsl*/`
 /* the great hall is lit by swords that hang in two rows, and by its long fires */if(ins>.5){vec3 wl=vec3(1.,.66,.33);bool hall=P.x>uHall.x&&P.x<uHall.z&&P.z>uHall.y&&P.z<uHall.w&&P.y>uHy-1.;if(hall){float s=0.;for(int k=-1;k<=1;k++)for(int j=0;j<2;j++){float zz=(floor((P.z-uHall.y)/16.)+float(k)+.5)*16.+uHall.y;vec3 l=vec3(j==0?-13.:13.,uHy+15.5,zz)-P;float d2=dot(l,l);s+=(.25+max(dot(N,l)/sqrt(d2),0.))/(1.+d2*.016);}
   float gf=exp(-max(P.y-uHy,0.)*.10);gE+=base*(1.-gM*.35)*(wl*s*mix(.95,1.35,uNight)+vec3(1.,.42,.13)*(.10+.32*gf*uNight)+uHor*uDay*.55*smoothstep(20.,46.,abs(P.x)));if(gM>.4)gE+=base*wl*(.30+.5*pow(1.-abs(dot(V,N)),2.));}
  else gE+=base*(vec3(1.,.55,.24)*(.16+.12*uNight)+uHor*uDay*.10);}
 {vec2 lu=(P.xz-uBox.xy)/uBox.zw;if(ins<.5&&lu.x>0.&&lu.x<1.&&lu.y>0.&&lu.y<1.){float gd=texture2D(uLitM,lu).r;gE+=base*gd*3.6*vec3(1.,.58,.25)*(.10+1.15*uNight)*(.55+.45*abs(N.y));}}`;
export const solidMat=madeFor('vhSolid',A,{ox:OX,mats,light,env:'envW',fd,far:'||m==23',room:1,boxes:2});
export const sky=skyOf(A),moteMat=motesOf(A),waterMat=waterOf(OX,A,'vhWater'),turf=(kind,box,inner)=>turf_(kind,box,inner,A);
const TM='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** what falls from the horns of Eikthyrnir and what the goat Heidrun gives: a thin stream. uv: across, down; aK: 0 water, 1 mead */
export const streamMat=new T.ShaderMaterial({uniforms:{...U},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'attribute float aK;varying vec2 vQ;varying float vK;varying vec3 vP;void main(){vQ=uv;vK=aK;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:/*glsl*/`varying vec2 vQ;varying float vK;varying vec3 vP;${COMMON}
 void main(){float y=vQ.y,t=uTime,n=vn(vec2(vQ.x*5.,y*14.-t*5.))*.55+vn(vec2(vQ.x*13.+3.,y*33.-t*11.))*.45,w=.40+.10*y,ed=smoothstep(.5,.5-.22,abs(vQ.x-.5)/ (w/.5)*1.);float a=ed*smoothstep(.16,.60,n+.30*(1.-y));vec3 c=mix(mix(vec3(.45,.66,.78),vec3(1.),n)*(.30+.75*uDay),mix(vec3(1.0,.42,.05),vec3(1.7,1.05,.35),n)*(.75+.35*uNight),vK);gl_FragColor=vec4(haze(c,vP),a*mix(.42,.92,vK));${TM}}`});
/** columns of golden light: one falls where a new hero is brought, where the fallen rise. aL: when it began, how long it lasts */
export const beamMat=new T.ShaderMaterial({uniforms:{uTime:U.uTime},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'attribute vec2 aL;uniform float uTime;varying vec2 vQ;varying float vA;void main(){vQ=uv;float t=(uTime-aL.x)/max(aL.y,.01);vA=t>0.&&t<1.?smoothstep(0.,.12,t)*smoothstep(1.,.45,t):0.;vec3 b=vec3(instanceMatrix[3].xyz);float w=length(instanceMatrix[0].xyz),h=length(instanceMatrix[1].xyz);vec4 q=modelMatrix*vec4(b,1.);vec2 d=normalize(cameraPosition.xz-q.xz+1e-4);q.xz+=vec2(d.y,-d.x)*position.x*w*(1.2-.5*t);q.y+=position.y*h;gl_Position=vA>0.?projectionMatrix*viewMatrix*q:vec4(2.,2.,2.,1.);}',fragmentShader:`varying vec2 vQ;varying float vA;uniform float uTime;void main(){float x=abs(vQ.x-.5)*2.,g=exp(-x*x*9.)+.6*exp(-x*x*90.);float s=.75+.25*sin(vQ.y*40.-uTime*9.);gl_FragColor=vec4(vec3(1.5,.92,.34)*g*s*vA*smoothstep(1.,.25,vQ.y)*smoothstep(1.,.8,x),1.);${TM}}`});
