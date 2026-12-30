// The surfaces of Asgard. One material draws every solid thing: white ashlar, gold, paving, cliff, carved knotwork, glass.
// uBreak: the cracks and broken tops of the fall (0 or 1). uDark: the occupation (0 to 1). In the healing state the cracks are filled with gold.
import * as T from 'three';
import {U,COMMON,patch} from './shaders.js';
export const OX=3000; // Asgard stands far to the side of the city, so that nothing solid of the two can ever meet
export const A={uBreak:{value:0},uDark:{value:0},uLp:{value:Array.from({length:10},()=>new T.Vector4())},uIn:{value:Array.from({length:12},()=>new T.Vector4(9e9,9e9,9e9,9e9))},uIy:{value:Array.from({length:12},()=>new T.Vector2())},uLive:{value:1}};
const FD=(inst)=>/*glsl*/`varying vec2 vM;${inst?'varying float vCut,vSd;':''}uniform float uBreak,uDark;uniform vec4 uLp[10],uIn[12];uniform vec2 uIy[12];
 const vec3 GOLD=vec3(.95,.60,.22),TEAL=vec3(.16,.95,1.05);
 vec3 envA(vec3 R){vec3 s=skyCol(vec3(R.x,abs(R.y)+.03,R.z));vec3 g=mix(uHor,vec3(.62,.58,.5),.5)*(.18+.42*uDay);return mix(g,s,smoothstep(-.12,.10,R.y));}
 float rowSd(vec2 i){return h21(i+3.7);}
 /* three strands that pass over and under each other; x along, y from -1 to 1 */
 float knot(vec2 p){float best=-2.,h=0.;for(int i=0;i<3;i++){float t=6.2832*(p.x/1.7+float(i)/3.),y=sin(t)*.50,s=cos(t)*.50*6.2832/1.7*.55;float d=abs(p.y-y)/sqrt(1.+s*s)/.17;if(d<1.){float z=sin(t*2.)*.5,q=sqrt(1.-d*d);if(z+q*.3>best){best=z+q*.3;h=q*(.75+.25*z);}}}return max(h,smoothstep(.80,.86,abs(p.y))*.8);}
`;
const FC=(inst,o={})=>/*glsl*/`
 vec3 P=vWP-vec3(${o.ox??OX}.,0.,0.),N=normalize(vWN);float D=distance(cameraPosition,vWP);
 ${inst?`if(uBreak>.5&&vCut<9000.){float ed=vCut-vWP.y+(vn(vec2(ang(N.z,N.x)*2.6,vCut))-.5)*9.+(vn(vec2(ang(N.z,N.x)*9.,vCut))-.5)*3.;if(ed<0.)discard;gE+=mix(vec3(1.1,.62,.2)*.5,vec3(.9,.14,.03),uDark)*exp(-ed*1.8)*step(.45,vn(vWP.xz*.4+vWP.y*.2));}`:''}
 float nr=1.-smoothstep(18.,70.,D),mi=1.-smoothstep(120.,420.,D);int m=int(vM.x+.5);${o.room?'bool rm_=m>=64;if(rm_)m-=64;':''}float e=vM.y;vec3 c=diffuseColor.rgb;float hh=0.;bool flat_=abs(N.y)>.7;
 vec3 TT=normalize(vec3(N.z+1e-5,0.,-N.x));float u=dot(P,TT),v=P.y;vec2 q=flat_?P.xz:vec2(u,v);float fw=max(max(fwidth(q.x),fwidth(q.y)),1e-5);vec3 V=normalize(vWP-cameraPosition);bool stone=m==0||m==2||m==9||m==11||m==12||m==17;
 if(m==0){ // white ashlar: long and short blocks in courses, chisel marks, worn corners, water stains
  if(e>0.){u=ang(N.z,N.x)*e;if(flat_)q=P.xz;else q=vec2(u,v);}
  float ch=1.7,r=floor(q.y/ch),w=3.2+1.7*step(.5,h11(r*1.7));vec2 b=vec2(q.x/w+h11(r)*5.,q.y/ch),i=floor(b),f=fract(b);float a=1.-smoothstep(.12,.55,fw);
  float ex=min(f.x,1.-f.x)*w,ey=min(f.y,1.-f.y)*ch,ed=min(ex,ey);float t=h21(i+2.),chip=vn(q*5.)*.05;
  c*=mix(1.,.90+.16*t,a);c=mix(c,c*vec3(1.05,.97,.86),a*step(.7,h21(i+9.))*.6);c*=1.-.34*a*(1.-smoothstep(.004,.014+fw,ed));
  hh=a*(smoothstep(.0,.05+chip,ed)*.016+nr*(vn(q*vec2(9.,34.))*.004+vn(q*17.)*.006+t*.012));
  c*=.80+.34*fbm(q*vec2(.35,.16));c*=1.-.13*smoothstep(.42,.8,vn(vec2(q.x*1.7,q.y*.10)))*smoothstep(.3,.7,vn(q*.12+4.));c*=1.+.14*nr*(vn(q*23.)-.5);gR=.74;gS_=1.;
  /* every so often a course is carved with interlace */if(!flat_&&mod(r,4.)==3.){float k=mix(.45,knot(vec2(q.x/.95,(fract(b.y)-.5)*2.12)),1.-smoothstep(.05,.24,fw));c*=.70+.42*k;hh=k*.05*(1.-smoothstep(.05,.24,fw));}
 }else if(m==1){ // gold: beaten, a little worn, dark in the hollows
  float n=vn(q*2.1)*.6+vn(q*7.)*.4;hh=nr*(vn(q*5.)*.010+vn(q*13.)*.003);c*=.78+.3*n;{float en=1.-smoothstep(.012,.05,fw);if(en>0.){float k=knot(vec2(q.x*2.6,(fract(q.y*2.4)-.5)*2.));hh+=k*.012*en;c*=1.-.42*en*(1.-k);}}gM=.92;gR=.26+.20*n;
  vec3 R=reflect(V,normalize(N+vec3(vn(q*2.)-.5,vn(q*2.+7.)-.5,vn(q*2.+3.)-.5)*.10));gE+=envA(R)*c*(.62+.5*pow(1.-abs(dot(V,N)),3.));
 }else if(m==2){ // great slabs, polished by feet, with lines of gold let into them round the sacred tree and along the ways
  vec2 s=vec2(1.9,1.25);float r=floor(P.z/s.y);vec2 b=vec2(P.x/s.x+.5*mod(r,2.),P.z/s.y),i=floor(b),f=fract(b);float a=1.-smoothstep(.12,.6,fw);vec2 cc=vec2(P.x,P.z-330.);float rd=length(cc)*1.6;
  if(e>.5&&e<1.5&&rd<58.){float k=floor(rd/3.4),n=max(6.,floor(k*3.4*6.283/3.2));float an=ang(cc.y,cc.x)/6.2832*n+.5*mod(k,2.);b=vec2(an,rd/3.4);i=floor(b)+31.;f=fract(b);s=vec2(3.2,3.4);}
  float ed=min(min(f.x,1.-f.x)*s.x,min(f.y,1.-f.y)*s.y),t=h21(i);c*=mix(1.,.66+.46*t,a);c=mix(c,c*vec3(.84,.90,.98),a*step(.74,h21(i+5.)));c*=1.-.55*a*(1.-smoothstep(.005,.016+fw,ed));hh=a*(smoothstep(0.,.03,ed)*.008+t*.004)+nr*vn(P.xz*21.)*.0018;
  float ve=abs(fbm(P.xz*.55+t*9.)-.5);c*=1.-.16*(1.-smoothstep(.0,.03,ve))*mi;c*=.82+.30*fbm(P.xz*.09);
  float g=0.,gw=.12+fw*.5;if(e>.5&&e<1.5){g=max(g,1.-smoothstep(gw,gw+fw+.01,abs(rd-27.2)));g=max(g,1.-smoothstep(gw,gw+fw+.01,abs(rd-28.4)));g=max(g,1.-smoothstep(gw,gw+fw+.01,abs(rd-44.2)));if(rd>28.4&&rd<44.2){float a8=ang(cc.y,cc.x)*8./6.2832;float w8=(abs(fract(a8)-.5)-.5+(44.2-rd)/15.8*.5)*rd*.785;g=max(g,1.-smoothstep(gw,gw+fw+.01,abs(w8)));}
   if(rd>27.2&&rd<28.4&&nr>0.){float kk=knot(vec2(ang(cc.y,cc.x)*27.8/1.1,(rd-27.8)/.6));g=max(g,kk*.9);hh+=kk*.006*nr;}}
  float tl=0.;if(e>1.5){float ax=abs(P.x);if(ax<9.){float zz=mod(P.z,18.)-9.;/* nested diamonds in the middle, chevrons between them */float dm=ax*1.15+abs(zz);for(int k=0;k<4;k++)g=max(g,1.-smoothstep(gw*1.5,gw*1.5+fw+.01,abs(dm-(1.5+float(k)*1.55))));if(dm<1.2)c*=1.35;else if(dm>3.05&&dm<4.6)c*=.74;float cv=abs(fract((abs(zz)-ax*.62)/3.)-.5)*3.;if(dm>6.6&&ax<5.4)g=max(g,1.-smoothstep(gw,gw+fw+.01,cv));
    g=max(g,1.-smoothstep(gw,gw+fw+.01,abs(ax-5.5)));if(ax>5.6&&ax<6.7){float kk=mix(.45,knot(vec2(P.z/1.0,(ax-6.15)/.55)),1.-smoothstep(.04,.2,fw));g=max(g,kk*.85);hh+=kk*.008*nr;}g=max(g,1.-smoothstep(gw,gw+fw+.01,abs(ax-6.8)));
    tl=1.-smoothstep(.07,.10+fw,abs(ax-7.4));g=max(g,(1.-smoothstep(.17,.19+fw,abs(ax-7.4)))*(1.-tl));}}
  g*=1.-.25*vn(P.xz*3.);c=mix(c,vec3(.74,.45,.14),g);gM=.72*g;gE+=TEAL*tl*(1.6+1.2*sin(uTime*1.1-P.z*.25)*.5)*(1.-.97*uDark);c*=1.-tl*.8;gE+=envA(reflect(V,N))*GOLD*g*.55;
  float worn=smoothstep(.35,.7,fbm(P.xz*.13+7.));gR=mix(.68,.44,worn);gW=(.03+.13*worn)*(1.-.6*uDark);float F=.03+.6*pow(clamp(1.-abs(dot(V,N)),0.,1.),5.);gE+=envA(reflect(V,N))*F*(.18+.25*worn);
 }else if(m==3){ // silver of the great bridges
  hh=nr*vn(vec2(q.x*3.,q.y*30.))*.002;c*=.8+.3*vn(q*1.3);gM=.85;gR=.30;gE+=envA(reflect(V,N))*c*.7;c*=1.-.4*(1.-smoothstep(.01,.02+fw,abs(fract(q.x/3.1)-.5)*3.1))*mi;
 }else if(m==4){ // timber
  vec3 aP=abs(N);vec2 w=aP.y>.6?P.xz:aP.x>aP.z?P.zy:P.xy;if(e<.5)w=w.yx;/* e 0: boards run up, 1: along */float k=floor(w.y/.24),a=1.-smoothstep(.05,.2,fw);float gr=vn(vec2(w.x*1.4+h11(k)*30.,w.y*26.))*.6+vn(vec2(w.x*5.,w.y*70.))*.4;c*=mix(1.,.62+.45*h11(k*3.1),a)*(.72+.5*gr*nr+.25*(1.-nr));float f=fract(w.y/.24);hh=a*(smoothstep(0.,.10,min(f,1.-f))*.012+gr*.004*nr);c*=1.-.5*a*(1.-smoothstep(.02,.07+fw*3.,min(f,1.-f)));gR=.72;
 }else if(m==5){ // roofs: gilded scales, each row lapping the next
  float uu=e>0.?ang(N.z,N.x)*e:u,sl=max(length(N.xz),.3);vec2 b=vec2(uu/.62,v/sl/.60);b.x+=.5*mod(floor(b.y),2.);vec2 i=floor(b),f=fract(b);float a=1.-smoothstep(.10,.5,fw);float x=(f.x-.5)*2.,low=.42*x*x;float se=f.y-low;float t=h21(i);
  if(se<0.){t=h21(i+vec2(x<0.?-.0:.0,-1.));}c*=mix(1.,.66+.5*t,a);c=mix(c,c*vec3(.86,1.,.94),a*step(.8,h21(i+4.))*.6);c*=1.-.55*a*(1.-smoothstep(0.,.12+fw,abs(se)));hh=a*(se<0.?0.:(1.-se)*.05);c*=.84+.28*fbm(vec2(uu,v)*.22);
  if(c.r>c.b*1.7){gM=.80;gR=.36+.18*t;gE+=envA(reflect(V,normalize(N+TT*(t-.5)*.16*a)))*c*(.45+.4*pow(1.-abs(dot(V,N)),3.));}else{gR=.55+.2*t;c=mix(c,c*vec3(.7,.95,.75),smoothstep(.5,.8,fbm(vec2(uu,v)*.5))*.5);gE+=envA(reflect(V,N))*.10*pow(1.-abs(dot(V,N)),2.);}
 }else if(m==6){ // cliff: grey granite in tilted beds, cracks, moss where it is flat
  vec3 aP=abs(N);vec2 w=vec2(u,v);if(aP.y>.6)w=P.xz;float bed=v*.32+fbm(P.xz*.03)*3.+.9*vn(P.zx*.11);float st=fract(bed),k=floor(bed);float n=fbm(w*.33+k*3.),n2=fbm(w*1.7);float cr=abs(vn(w*vec2(.42,.16)+k*7.)-.5);
  c*=(.42+.8*n)*(.8+.3*h11(k));c*=.75+.45*n2;c*=1.-.30*(1.-smoothstep(.0,.06,cr))*mi;c*=1.-.24*(1.-smoothstep(0.,.22,st));hh=mi*(n*.9+smoothstep(0.,.35,st)*.34+smoothstep(0.,.10,cr)*.12)+nr*n2*.16;c=mix(c,vec3(.09,.11,.045)*(.5+n2),smoothstep(.45,.8,N.y+n*.35-.15)*.75*(1.-uDark*.6));gR=.95;
 }else if(m==7){ // tall windows: small panes in lead, lit from within
  vec2 g=mat2(1.55,1.,-1.55,1.)*q*1.75;vec2 f=abs(fract(g)-.5);float a=1.-smoothstep(.12,.5,fw*1.6),ld=smoothstep(.435,.465,max(f.x,f.y))*a;float t=h21(floor(g));vec3 gl=mix(vec3(1.,.40,.08),vec3(1.,.62,.22),t);gl=mix(gl,vec3(.95,.16,.05),a*step(.955,t)*.8);gl=mix(gl,vec3(.20,.75,.62),a*step(t,.025)*.8);if(e>.5)gl=mix(vec3(.10,.62,.80),vec3(.35,1.,1.),t);
  /* blown glass: a round lens in every pane */float rr=length(fract(g)-.5);gl*=mix(1.,(.72+.55*smoothstep(.42,.05,rr))*(1.-.28*(1.-smoothstep(.0,.035,abs(rr-.30)))),a*nr);
  /* the room behind: warm light low down, dark beams, seen at a depth */{vec2 pq=q-vec2(dot(V,TT),V.y)/max(abs(dot(V,N)),.3)*1.6;gl*=mix(1.,.62+.6*vn(pq*.55+3.)-.30*step(.86,fract(pq.x*.23)),mi);}float F=.06+.94*pow(clamp(1.-abs(dot(V,N)),0.,1.),5.);
  float lit=mix(.42,1.35,uNight)*(1.-.96*uDark);gE+=(gl*lit*(.6+.5*vn(q*.6))+envA(reflect(V,N+vec3(t-.5,h11(t*9.)-.5,t-.5)*.05))*F)*(1.-ld);c=mix(vec3(.03),vec3(.05,.045,.04),ld);gR=.3;
 }else if(m==8){ // lawn
  float n=fbm(P.xz*.3),b=vn(vec2(P.x*31.+vn(P.xz*3.)*6.,P.z*9.))*.6+vn(P.xz*57.)*.4;c*=.55+.8*n;c*=1.+nr*1.3*(b-.5)+mi*.4*(vn(P.xz*2.7)-.5);hh=nr*b*.03;c=mix(c,vec3(.10,.07,.045)*(.5+n),uDark*smoothstep(.25,.6,n));gR=1.;
 }else if(m==9){ // carved knotwork, one band 1.2 m high from height e
  float uu=u;if(e<0.){uu=ang(N.z,N.x)*-e;}float bb=e<0.?floor(v*2.+.01)*.5:e;vec2 k=vec2(uu,((v-e)/1.2-.5)*2.);float a=1.-smoothstep(.05,.24,fw);float h=knot(k);c*=mix(.78,.42+.75*h,a);hh=a*h*.07;gR=.6;if(c.r>c.b*1.9){gM=.85;gR=.34;gE+=envA(reflect(V,N))*c*.4;}
 }else if(m==10){gE+=c*e*(1.-.0*uDark);c*=.2;
 }else if(m==11){ // marble, for columns and figures
  float n=fbm(vec2(u*.7+v*.35,v*.5)+fbm(q*1.1)*1.6);c*=.84+.22*n;c*=1.-.28*(1.-smoothstep(0.,.035,abs(n-.52)))*mi;c*=1.-.18*smoothstep(.4,.8,vn(vec2(u*2.1,v*.12)));gR=.36;float F=.03+.5*pow(clamp(1.-abs(dot(V,N)),0.,1.),5.);gE+=envA(reflect(V,N))*F*.6;if(e>.5){float fl=ang(N.z,N.x)*e/6.2832;hh=nr*abs(sin(fl*3.1416))*.03;c*=.80+.2*abs(sin(fl*3.1416));}
 }else if(m==12){ // the far towers: ribs, courses and hundreds of lit windows
  float an=e<0.?u/3.4+100.:(ang(N.z,N.x)/6.2832+.5)*e;vec2 g=vec2(an,v/5.6),f=fract(g),i=floor(g);float a=1.-smoothstep(.35,1.1,max(fwidth(v)/5.6,fwidth(dot(vWP.xz,TT.xz))*.25));float sd=${inst?'vSd':'0.'};
  if(e<-1.5){/* the blades of the palace: ribs that run the whole height, slits of light between them */float x=abs(f.x-.5),near=1.-smoothstep(.12,.5,max(fwidth(u),fwidth(v))/3.4);float h=v/16.+h11(i.x)*3.,on=step(.55,h21(vec2(i.x,floor(h))+7.));float w=step(x,.085)*step(.16,fract(h))*step(fract(h),.86)*near;c*=.90+.18*vn(vec2(an*2.,v*.07));c*=1.+near*(.20*smoothstep(.36,.42,x)-.30*(1.-smoothstep(.0,.05,abs(x-.36))));c=mix(c,vec3(.72,.46,.17),near*smoothstep(.455,.47,x)*.8);c*=1.-.3*near*step(.97,fract(v/8.));c=mix(c,vec3(.05,.06,.08),w);gE+=mix(vec3(1.,.62,.24),vec3(.2,.95,1.),step(.6,h11(i.x*3.)))*w*on*(.35+1.1*uNight)*(1.-.93*uDark);gR=.6;}else{
  float x=abs(f.x-.5),top=f.y+max(0.,x-.0)*.9*step(.6,f.y);float sl=step(.40,h21(i+sd*31.));float w=step(x,.11)*step(.22,f.y)*step(top,.76)*sl;float fr=step(x,.17)*step(.17,f.y)*step(top,.83)*sl-w;float on=step(.25,h21(i+sd*77.));
  c*=.86+.2*vn(vec2(an*3.,v*.3));c*=mix(.86,1.,a*(1.-w));c*=1.+.12*fr*a;c*=1.-.35*a*step(.955,f.y);c*=1.-.20*a*step(.44,x);c=mix(c,vec3(.05,.06,.09),w*a);
  gE+=vec3(1.,.72,.36)*w*on*a*mix(.30,1.6,uNight)*(1.-.9*uDark);gE+=(1.-a)*vec3(1.,.72,.36)*.05*uNight*(1.-uDark);gR=.62;c*=.88+.2*fbm(vec2(an,v*.05));}
 }else if(m==13){ // still water in stone
  float t=uTime;vec2 g=vec2(vn(P.xz*1.3+t*.5)-vn(P.xz*1.3+vec2(.3,0.)+t*.5),vn(P.xz*1.3-t*.4)-vn(P.xz*1.3+vec2(0.,.3)-t*.4));gN+=vec3(g.x,0.,g.y)*.12;float F=.03+.97*pow(clamp(1.-abs(dot(V,N)),0.,1.),5.);c=mix(vec3(.02,.075,.085),vec3(.03,.012,.012),uDark);gR=.08;gW=.96;gE+=envA(reflect(V,normalize(N+vec3(g.x,0.,g.y)*.2)))*F*.6;
 }else if(m==14){ // what the Ut-Gar leave: black, wet, with a red pulse in it
  float n=fbm(q*1.3+P.yx*.4),ve=abs(vn(q*1.9+n*2.)-.5);c=vec3(.012,.009,.013)*(.5+n);hh=mi*(n*.10+smoothstep(0.,.2,ve)*.05);gR=.26;float pu=.5+.5*sin(uTime*1.9-length(P.xz)*.16);gE+=vec3(1.9,.10,.03)*(1.-smoothstep(0.,.045,ve))*(.25+.9*pu*pu)*smoothstep(.35,.6,vn(q*.33+5.));gE+=envA(reflect(V,N))*(.03+.5*pow(clamp(1.-abs(dot(V,N)),0.,1.),4.));
 }else if(m==15){ // woven cloth
  c*=.80+.25*vn(q*vec2(2.,.6))+nr*.16*(vn(q*70.)-.5);hh=nr*vn(q*60.)*.002;gR=.92;gE+=c*uGlow*.10*uDay;
 }else if(m==16){ // runes cut in stone, filled with light
  float s=.62;vec2 g=vec2(u/s,(v-e)/.9);vec2 i=vec2(floor(g.x),0.),f=vec2(fract(g.x)-.5,g.y);float r0=h21(i+1.),r1=h21(i+2.),r2=h21(i+3.);float l=abs(f.x+.16);l=max(l,abs(f.y-.5)-.36);float y1=.30+.4*r0;float d2=max(abs((f.y-y1)-(f.x+.16)*(r1>.5?.9:-.9)),max(-(f.x+.16),f.x-.22));float y2=.25+.5*r2;float d3=max(abs((f.y-y2)+(f.x+.16)*(r0>.5?.9:-.9)),max(-(f.x+.16),f.x-.22));float d=min(l,min(d2,r2>.35?d3:9.));float k=1.-smoothstep(.035,.055+fw,d);gE+=mix(TEAL*1.3,vec3(1.4,.08,.03),uDark)*k*(.75+.25*sin(uTime*1.4+i.x*.7));c*=1.-.5*k;c*=.86+.2*fbm(q);gR=.7;hh=-k*.02;
 }else if(m==18){ // the rainbow bridge: light held in crystal
  float x=clamp(P.x/14.+.5,0.,1.),t=uTime;vec3 rb=.5+.5*cos(6.2832*(x*.82+vec3(.02,.36,.68)));float fl=vn(vec2(P.x*1.3,P.z*.22+t*.8))*.6+vn(vec2(P.x*4.,P.z*.7+t*1.7))*.4;vec2 g=abs(fract(P.xz/vec2(1.75,3.2))-.5);float jn=1.-smoothstep(.0,.02+fw,min((.5-g.x)*1.75,(.5-g.y)*3.2));float F=.05+.9*pow(clamp(1.-abs(dot(V,N)),0.,1.),5.);gE+=(rb*rb*(.22+.9*fl)*(.55+.6*uNight)+.15*jn)*(1.-.985*uDark)+envA(reflect(V,N))*F*.7;c=mix(rb*.25+.12,rb*.03+.05,uDark);gR=.14;gW=.35;
 }else if(m==19){ // light in glass, the colour of the sea
  float t=.86+.14*sin(uTime*1.7+P.z*.9+P.x*.7);gE+=c*e*t*(1.-.97*uDark);c*=.15;gR=.2;
 }else if(m==20){ // a sheet of light with writing in it
  vec2 g=floor(q*vec2(14.,11.));float w=step(.45,h21(g+floor(uTime*.4+h11(g.y)*9.)))*step(.2,fract(q.y*11.))*step(.3,h11(g.y*3.1));float r=length(vec2(fract(u*.9)-.5,fract(v*.45)-.5));w=max(w*.8,1.-smoothstep(.0,.03,abs(r-.22)));gE+=TEAL*(.28+1.1*w)*(1.-.97*uDark);c*=.05;gR=.15;
 }else if(m==21){ // cast metal of the statues and fittings; e says how open a spot is: worn bright on the edges, dark and green in the hollows
  float n=vn(P.xz*1.9+P.y*2.3)*.6+vn(vec2(u*6.,v*5.))*.4,ho=1.-smoothstep(.04,.50,e+.10*(n-.5)),ed=smoothstep(.80,1.,e);float dr=smoothstep(.55,.8,vn(vec2(u*3.1,v*.22)))*(.3+.7*ho);c*=(.34+.72*smoothstep(.0,.95,e))*(.88+.24*n);c=mix(c,vec3(.10,.17,.13),clamp(ho*.35+dr*.22,0.,.5)*(1.-.5*uDark));c*=1.+.28*ed;
  gM=.86-.4*ho;gR=.40+.14*n+.30*ho;hh=nr*(vn(P.xy*31.+P.z*23.)*.0016+vn(P.zy*9.)*.002);vec3 R=reflect(V,normalize(N+vec3(vn(q*3.)-.5,vn(q*3.+7.)-.5,0.)*.07));gE+=envA(R)*c*(.42+.4*pow(1.-abs(dot(V,N)),3.))*mix(1.,.3,ho)+c*(uHor*.27+uMid*.36)*(.55+.45*N.y)*(.35+.65*e);
${o.mats||''}
 }else{ // broken stone
  c*=.7+.45*fbm(q*.9)+nr*.2*(vn(q*19.)-.5);hh=nr*(fbm(q*2.1)*.09+vn(q*11.)*.02);gR=.9;}
 if(stone&&uBreak>0.){ // fractures run between uneven cells, in patches; a few still hold the fire that made them
  vec2 w=q*.30+(vec2(vn(q*.55+3.),vn(q*.55+17.))-.5)*.55+${inst?'vSd*30.':'0.'};float pt=smoothstep(.47,.60,fbm(q*.045+9.));c*=1.-uDark*(.12+.46*smoothstep(.36,.70,fbm(q*.05+2.)));c=mix(c,vec3(dot(c,vec3(.35,.45,.2)))*vec3(.95,.97,1.05),uDark*.55);
  if(pt>.01){vec2 i0=floor(w),f0=fract(w);float d1=9.;vec2 mr=vec2(0.),mg=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h21(i0+g),h21(i0+g+31.));vec2 r=g+o-f0;float d=dot(r,r);if(d<d1){d1=d;mr=r;mg=i0+g;}}float eg=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h21(i0+g),h21(i0+g+31.));vec2 r=g+o-f0;if(dot(r-mr,r-mr)>1e-4)eg=min(eg,dot(.5*(mr+r),normalize(r-mr)));}
   float wd=(.004+.013*vn(q*.8))*pt,k=(1.-smoothstep(wd,wd+.004+fw*.30,eg))*pt;float hot=smoothstep(.60,.72,vn(q*.06+40.))*smoothstep(.5,.75,vn(q*.31+4.));
   c*=1.-.16*pt*uDark*(1.-smoothstep(0.,.10,eg));c=mix(c,mix(GOLD*.8,vec3(.012,.010,.012),uDark),k);gM=mix(gM,.9*(1.-uDark),k);gE+=k*mix(GOLD*.5,vec3(2.2,.30,.05)*hot*(.6+.4*sin(uTime*1.3+q.x*.2)),uDark);gE+=uDark*vec3(.5,.06,.01)*hot*pt*(1.-smoothstep(0.,.09,eg))*.35;hh-=k*.05*uDark;}}
 // rooms keep the sky's light out; fires give it back
 float ins=${o.room?'rm_?1.:0.':'0.'};for(int i=0;i<${o.boxes??12};i++){vec4 b=uIn[i];if(P.x>b.x&&P.x<b.z&&P.z>b.y&&P.z<b.w&&P.y>uIy[i].x&&P.y<uIy[i].y)ins=1.;}
 vec3 base=c;if(ins>.5){gIns=1.;c*=.30;gE*=(m==7||m==10||m==16||m==19||m==20)?1.:.35;gW*=.8;}
 vec3 lp=vec3(0.);for(int i=0;i<10;i++){if(uLp[i].w<=0.)continue;vec3 l=uLp[i].xyz-P;float d2=dot(l,l);if(d2>900.)continue;lp+=uLp[i].w*(.18+max(dot(N,l)/sqrt(d2+.01),0.))/(1.+d2*.10);}
 gE+=base*(1.-gM*.6)*lp*vec3(1.,.56,.24)*(.45+1.3*max(ins,uNight));${o.light||''}
 {float ff=1.-smoothstep(.02,.10,fw*.5);vec3 dx=dFdx(vWP),dy=dFdy(vWP),r1=cross(dy,N),r2=cross(N,dx);float dt=dot(dx,r1);vec3 g=(dt<0.?-1.:1.)*(dFdx(hh)*r1+dFdy(hh)*r2)/max(abs(dt),1e-9);float gl=length(g);if(gl>1.1)g*=1.1/gl;gN-=g*max(ff,m==6${o.far||''}?.42:0.);}
 diffuseColor.rgb=c;`;
const mk=(key,inst,side,A_=A,o)=>patch(new T.MeshStandardMaterial({vertexColors:true,side}),key,{uniforms:A_,vd:'attribute vec2 aM;varying vec2 vM;'+(inst?'attribute vec2 aI;varying float vCut,vSd;':''),vc:'\nvM=aM;'+(inst?'vCut=aI.x;vSd=aI.y;':''),fd:'float gS_=0.,gIns=0.;'+FD(inst)+(o?.fd||''),fc:o?.env?FC(inst,o).replaceAll('envA(',o.env+'('):FC(inst,o)});
/* the sun does not reach into rooms */const dim=m=>{const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('gFar=farSh(vWP,normalize(vWN));','gFar=gIns>.5?0.:farSh(vWP,normalize(vWN));')};return m};
/** the same stuff for another place (Valhalla): its own numbers A_, where it stands (o.ox) and materials of its own (o.mats) */
export const madeFor=(key,A_,o)=>dim(mk(key,false,T.FrontSide,A_,o));
export const solidMat=dim(mk('asSolid',false,T.FrontSide)),farMat=mk('asFar',true,T.DoubleSide);

// ---- air ----
const TM='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** sky: clear and bright over the golden city, torn and smoke-black in the fall, dawn while it heals */
export const skyOf=A=>new T.ShaderMaterial({uniforms:{...U,...A},side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:/*glsl*/`varying vec3 vD;uniform float uDark,uGlo,uFla;${COMMON}
 void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);float h=max(d.y,0.);vec2 p=d.xz/(h+.14);float t=uTime*.004;vec2 w=vec2(fbm(p*.35+t),fbm(p*.35+7.-t));float s=fbm(p*vec2(.8,1.5)+w*2.2+t)+.32*fbm(p*4.1+w*3.)-.16;s+=.22*uDark+uGlo*.4;
  float cl=smoothstep(.50,.92,s)*smoothstep(.0,.14,d.y);vec2 ls=normalize(uSun.xz+1e-4)*.2;float s2=fbm((p+ls)*vec2(.8,1.5)+w*2.2+t)+.32*fbm((p+ls)*4.1+w*3.)-.16+.22*uDark+uGlo*.4;float lt=clamp(.66+(s-s2)*2.4-cl*.2,.2,1.3);
  vec3 cc=mix(uCloud*mix(.5,1.,lt),uGlow*1.3,pow(max(dot(d,uSun),0.),4.)*.6*lt);cc+=vec3(.5,.66,1.)*uFla*.8*lt;c=mix(c,cc,cl*mix(.8,.96,uDark));
  /* deep space shows through: clouds of violet and blue, and more stars than anyone could count */if(d.y>.02&&uDark<.99){vec3 a3=abs(d);vec2 u=vec2(abs(ang(d.x,-d.z))*1.6+.3*d.x,d.y*2.3);float n1=fbm(u*1.5+vec2(3.,1.)+fbm(u*2.6)*1.1),n2=fbm(u*3.4+9.+n1*2.);float k=smoothstep(.10,.5,d.y)*uNight*1.7*(1.-uDark)*(1.-cl);c+=k*(vec3(.16,.04,.24)*pow(n1,3.4)*1.3+vec3(.02,.09,.26)*pow(n2,3.)*1.1+vec3(.55,.20,.40)*pow(max(0.,n1*n2*2.4-.52),2.)*2.2);
   for(int q=0;q<3;q++){float s0=q==0?62.:q==1?118.:210.;vec2 g=vec2(ang(d.x,-d.z)*s0*max(.25,sqrt(1.-d.y*d.y)),asin(d.y)*s0),i=floor(g);float r=h21(i+float(q)*37.);vec2 o=vec2(h21(i+3.1),h21(i+7.7))*.6+.2;float dd=length(fract(g)-o);float on=step(q==0?.975:q==1?.95:.91-.10*n1,r);c+=on*k*exp(-dd*dd*(q==0?130.:q==1?90.:50.))*mix(vec3(1.,.82,.62),vec3(.72,.85,1.),h21(i+23.))*(q==0?2.6:q==1?1.:.42)*(.7+.3*sin(uTime*2.+r*900.));}}
  // veils of light, faint by day
  if(d.y>.05&&uDark<.99){float a=abs(ang(d.x,-d.z))+.35*d.x;float cu=fbm(vec2(a*2.6+uTime*.01,2.))*.5+.12*sin(a*5.+uTime*.05);float y=(d.y-.22-cu*.45);float b=exp(-max(y,0.)*7.)*smoothstep(-.05,.02,y);float r=.55+.45*vn(vec2(a*42.+uTime*.12,1.));c+=mix(vec3(.10,.85,.55),vec3(.55,.30,1.),smoothstep(0.,.3,y))*b*r*(.02+.16*uNight)*(1.-uDark)*(1.-cl);}
  vec2 sc=vec2(ang(d.z,d.x)*150.,d.y*190.),si=floor(sc);c+=step(.990,h21(si))*(1.-smoothstep(.02,.16,length(fract(sc)-.5)))*(.10+.5*uNight)*h21(si+3.)*smoothstep(.2,.7,d.y)*(1.-cl);
  float sd=dot(d,uSun);c+=mix(uGlow,vec3(1.),.6)*smoothstep(.99950,.99980,sd)*9.*(1.-uDark)*(1.-cl*.8);
  if(d.y<0.)c=mix(c,skyCol(vec3(d.x,.02,d.z)),.7);gl_FragColor=vec4(c,1.);${TM}}`});
const VP='varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
/** sheets of cloud that the realm stands in; several lie over each other, so that cliffs sink into them softly */
export const cloudMat=k=>new T.ShaderMaterial({uniforms:{...U,...A},transparent:k>0,depthWrite:k===0,side:T.DoubleSide,vertexShader:VP,fragmentShader:/*glsl*/`varying vec3 vP;uniform float uDark;${COMMON}
 void main(){vec2 p=(vP.xz-vec2(${OX}.,0.))*.0062;float t=uTime*.006;vec2 w=vec2(vn(p*1.1+t),vn(p*1.1+9.-t))*1.4;float a=fbm(p+w+t*vec2(1.,.4)+float(${k})*.37);vec2 l=normalize(uSun.xz+1e-4)*.16;float b=fbm(p+l+w+t*vec2(1.,.4)+float(${k})*.37);float lt=clamp(.62+(a-b)*4.2+(a-.5)*.9,.18,1.35);
  vec3 c=mix(uCloud*mix(vec3(.42,.47,.60),vec3(1.),lt),uGlow,.16*lt)*(.35+.65*uDay+.10*uDark);c=mix(c,vec3(.10,.018,.014)*(.4+2.2*lt*lt),uDark*.75);float L=distance(vP,cameraPosition);float al=${k===0?'1.':`smoothstep(${(.26+k*.07).toFixed(2)},${(.60+k*.06).toFixed(2)},a)*.72*smoothstep(4.,60.,L)`};
  gl_FragColor=vec4(haze(c,vP),al);${TM}}`});
/** soft banks of mist, turned to the viewer */
export const mistMat=new T.ShaderMaterial({uniforms:{...U,...A},transparent:true,depthWrite:false,vertexShader:'varying vec2 vQ;varying float vS,vL;varying vec3 vP;void main(){vQ=position.xy*2.;vS=fract(instanceMatrix[3].x*.013+instanceMatrix[3].z*.007);vec4 w=modelMatrix*vec4(instanceMatrix[3].xyz,1.);vec4 v=viewMatrix*w;v.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);vL=-v.z;vP=w.xyz;gl_Position=projectionMatrix*v;}',fragmentShader:/*glsl*/`varying vec2 vQ;varying float vS,vL;varying vec3 vP;uniform float uDark;${COMMON}
 void main(){float r=length(vQ);if(r>1.)discard;float f=fbm(vQ*vec2(2.2,1.2)+vS*30.+uTime*vec2(.012,.004));float a=smoothstep(1.,.15,r)*smoothstep(.32,.78,f)*.62*smoothstep(12.,120.,vL);vec3 c=mix(uCloud*(.62+.5*f),uGlow,.2)*(.35+.65*uDay+.1*uDark);c=mix(c,vec3(.07,.018,.016)*(.5+f),uDark*.7);gl_FragColor=vec4(haze(c,vP),a);${TM}}`});
/** falling water; uLive 0 when the springs have run dry */
export const fallMat=new T.ShaderMaterial({uniforms:{...U,...A},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec2 vQ;varying vec3 vP;void main(){vQ=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:/*glsl*/`varying vec2 vQ;varying vec3 vP;uniform float uLive;${COMMON}
 void main(){float y=(1.-vQ.y),m=vP.y;float sp=uTime*6.;float x=vP.x*1.1+vP.z*.6;float wob=(vn(vec2(x*.5,m*.10+sp*.10))-.5)*.30*y;float X=vQ.x+wob;float n=vn(vec2(x*3.2,m*.16+sp*.20))*.5+vn(vec2(x*9.,m*.42+sp*.55))*.35+vn(vec2(x*2.,m*1.1+sp*1.1))*.25;float w=mix(.22,.42,vn(vec2(x*.8,m*.2+sp*.2)));float ed=smoothstep(0.,w,X)*smoothstep(1.,1.-w,X);float a=smoothstep(.12,.62,ed*(.45+.75*n))*(1.-.45*y)*smoothstep(1.,.62,y);vec3 c=mix(uMid,vec3(1.),.62)*(.30+.62*uDay)*(.7+.6*n);gl_FragColor=vec4(haze(c,vP),a*.86*uLive);${TM}}`});
/** flames */
export const fireMat=new T.ShaderMaterial({uniforms:{uTime:U.uTime},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'varying vec2 vQ;varying float vS;void main(){vQ=vec2(position.x*2.,position.y);vS=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.71)*10.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:/*glsl*/`varying vec2 vQ;varying float vS;uniform float uTime;
 float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float t=uTime*2.4+vS;vec2 p=vQ;p.x+=(n(vec2(p.y*3.,t))-.5)*.7*p.y;float w=.62*(1.-p.y)*smoothstep(-.02,.18,p.y);float f=n(vec2(p.x*4.+vS,p.y*3.-t*1.6))*.6+n(vec2(p.x*9.,p.y*7.-t*3.))*.4;float a=smoothstep(w,w*.25,abs(p.x)+f*.34*p.y)*smoothstep(1.,.55,p.y+f*.35);vec3 c=mix(vec3(2.6,.42,.05),vec3(3.6,2.1,.7),smoothstep(.35,1.,a*(1.2-p.y)));gl_FragColor=vec4(c*a,1.);${TM}}`});
/** columns of smoke in the fall */
export const smokeMat=new T.ShaderMaterial({uniforms:{...U,...A},transparent:true,depthWrite:false,vertexShader:'attribute float aT;varying vec2 vQ;varying float vA,vS;varying vec3 vP;uniform float uTime;void main(){float t=fract(aT+uTime*.018);vec3 b=instanceMatrix[3].xyz+vec3(t*t*60.,t*instanceMatrix[1].y,t*22.*sin(aT*20.));float s=instanceMatrix[0].x*(.5+t*3.2);vQ=position.xy*2.;float a=aT*20.+t*1.4,c=cos(a),n=sin(a);vec4 w=modelMatrix*vec4(b,1.);vP=w.xyz;vec4 v=viewMatrix*w;v.xy+=mat2(c,n,-n,c)*position.xy*s;vA=smoothstep(0.,.08,t)*pow(1.-t,1.3);vS=aT;gl_Position=projectionMatrix*v;}',fragmentShader:/*glsl*/`varying vec2 vQ;varying float vA,vS;varying vec3 vP;${COMMON}
 void main(){float r=length(vQ);if(r>1.)discard;float f=fbm(vQ*1.7+vS*40.);float a=smoothstep(1.,.2,r)*smoothstep(.25,.7,f)*vA*.8;gl_FragColor=vec4(haze(vec3(.030,.024,.026)*(.6+f)+vec3(.35,.05,.015)*pow(vA,3.)*f,vP),a);${TM}}`});
/** motes of gold in the air, or ash and sparks */
export const motesOf=A=>new T.ShaderMaterial({uniforms:{...A,uTime:U.uTime,uC:{value:new T.Vector3()},uPx:{value:700}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'uniform vec3 uC;uniform float uTime,uPx,uDark;varying float vA;varying float vK;void main(){vec3 B=vec3(60.,34.,60.);float s=fract(position.x*7.13+position.z*3.7);vec3 p=position*B+vec3(sin(uTime*.3+s*40.)*2.,uTime*mix(.35,1.5,uDark)*(.4+s),cos(uTime*.23+s*31.)*2.);p=mod(p-uC,B)-B*.5+uC;vec4 v=viewMatrix*vec4(p,1.);vK=s;vA=smoothstep(29.,16.,-v.z)*smoothstep(.6,3.,-v.z)*(.35+.65*sin(uTime*(1.+s*2.)+s*50.)*sin(uTime*(1.+s*2.)+s*50.));gl_PointSize=clamp(uPx*(.020+.03*s)/max(-v.z,.1),1.,9.);gl_Position=projectionMatrix*v;}',fragmentShader:`uniform float uDark;varying float vA,vK;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.3,.85,.32),vec3(2.4,.45,.08),uDark)*vA*smoothstep(.5,0.,d)*step(vK,mix(.45,.8,uDark)),1.);${TM}}`});
/** the wound in the sky, as in the comic and the trailer: it opens sideways and bleeds red light */
export const woundMat=new T.ShaderMaterial({uniforms:{...U,uOpen:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec2 vQ;void main(){vQ=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:/*glsl*/`varying vec2 vQ;uniform float uOpen;${COMMON}
 float rg(vec2 p){float a=.55,s=0.;for(int i=0;i<4;i++){s+=a*(1.-abs(vn(p)*2.-1.));p=p*2.1+5.3;a*=.5;}return s;}
 void main(){vec2 p=vQ;float L=.92*smoothstep(0.,.45,uOpen)+1e-3,al=abs(p.x),t=uTime;float jag=(fbm(vec2(p.x*3.2+9.,t*.03))-.5)*.55+(fbm(vec2(p.x*13.+9.,t*.05))-.5)*.16;float y=p.y-jag*(1.-.3*al);float tp=pow(max(1.-al*al/(L*L),0.),.8);float wd=.34*uOpen*tp*(.55+.9*fbm(vec2(p.x*7.+9.,y*2.))),d=abs(y)-wd;float in_=1.-smoothstep(-.012,.004,d),live=step(al,L);
  vec3 deep=vec3(.004,.001,.003)+vec3(1.1,.05,.02)*pow(fbm(p*vec2(9.,4.)+t*.12),4.)*3.;float ed=exp(-abs(d)*46.)*live*smoothstep(0.,.05,tp),gl=exp(-max(d,0.)*6.5)*tp,fl=.75+.35*vn(vec2(p.x*8.,t*3.));vec3 c=deep*in_+vec3(5.5,.55,.18)*ed*fl+vec3(1.5,.07,.03)*gl*(1.-in_)*.75*fl;float ve=pow(max(rg(p*vec2(5.,3.2)+t*.02)-.62,0.)*2.4,3.)*exp(-max(d,0.)*4.2)*tp;c+=vec3(3.,.18,.08)*ve*(1.-in_);
  float a=clamp(max(in_,max(ed,gl*.62*(1.-in_)+ve)),0.,1.)*smoothstep(1.,.75,abs(p.y))*smoothstep(1.,.92,al)*smoothstep(0.,.04,uOpen);gl_FragColor=vec4(c,a);${TM}}`});
/** where the light ends: the dark outside the realm, with its own cold stars */
export const voidMat=new T.ShaderMaterial({uniforms:{...U,...A},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec2 vQ;varying vec3 vP;void main(){vQ=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:/*glsl*/`varying vec2 vQ;varying vec3 vP;uniform float uDark;${COMMON}
 void main(){vec3 d=normalize(vP-cameraPosition);float n=fbm(vQ*vec2(9.,5.)+uTime*.010),n2=fbm(vQ*vec2(21.,11.)-uTime*.016);vec2 e=abs(vQ-.5)*2.;float ed=1.-smoothstep(.34,.95,length(e*vec2(1.,1.))+(n-.5)*.75+(n2-.5)*.3);vec3 c=vec3(.0015,.0025,.008)+vec3(.012,.026,.085)*pow(fbm(d.xy*3.+uTime*.004),3.)*3.;vec2 s=vec2(ang(d.z,d.x)*120.,d.y*130.),i=floor(s);c+=step(.988,h21(i))*(1.-smoothstep(.02,.2,length(fract(s)-.5)))*.7*h21(i+3.);c+=mix(vec3(.9,.58,.2),vec3(1.3,.09,.03),uDark)*exp(-abs(ed-.30)*13.)*.5*n2;gl_FragColor=vec4(c,smoothstep(.08,.55,ed));${TM}}`});

export const sky=skyOf(A),moteMat=motesOf(A);
