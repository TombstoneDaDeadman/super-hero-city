// Asgard's statues, sculpted in code: each figure is a set of parts described by their distance (a "distance field"), and a fine net is drawn over the surface.
// Run herobake/statues.py: it makes site/js/asgard-statues-data.js (three sizes of net for each figure).
// Measures: a figure is about 1.9 high, stands on y 0 and looks along +z. x+ is the figure's own left.
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
const {sin,cos,abs,min,max,sqrt,atan2,hypot,PI}=Math;
export const CAST=21; // the material of cast metal in asgard-mat.js; the second number says how open to the light a spot is
const GOLD=[.60,.33,.085],BRONZE=[.27,.125,.035],DARK=[.13,.062,.022],PALE=[.72,.47,.17],GLOW=[.03,1,1];
// ---- distances ----
const sm=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25};
const cut=(a,b,k)=>{const h=max(k-abs(-b-a),0)/k;return max(a,-b)+h*h*k*.25};
const cap=(x,y,z,ax,ay,az,bx,by,bz,ra,rb)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,px=x-ax,py=y-ay,pz=z-az,t=clamp((px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz),0,1),u=px-dx*t,v=py-dy*t,w=pz-dz*t;return sqrt(u*u+v*v+w*w)-ra-(rb-ra)*t};
const ell=(x,y,z,cx,cy,cz,a,b,c)=>{const u=x-cx,v=y-cy,w=z-cz,k0=sqrt(u*u/(a*a)+v*v/(b*b)+w*w/(c*c)),k1=sqrt(u*u/(a*a*a*a)+v*v/(b*b*b*b)+w*w/(c*c*c*c));return k1<1e-9?-min(a,b,c):k0*(k0-1)/k1};
const box=(x,y,z,cx,cy,cz,a,b,c,r)=>{const u=abs(x-cx)-a+r,v=abs(y-cy)-b+r,w=abs(z-cz)-c+r;return sqrt(max(u,0)**2+max(v,0)**2+max(w,0)**2)+min(max(u,v,w),0)-r};
/** an upright shell of cloth: half widths a (x) and b (z) that change with height */
const cone=(x,z,a,b,cz=0)=>{const u=x/a,w=(z-cz)/b,k=sqrt(u*u+w*w);return(k-1)*min(a,b)};
const n1=(x,y,z)=>sin(x*1.7+sin(y*1.3+z*2.1))*cos(z*1.9-sin(x*1.1+y*.9));
/** skip the fine work for a part when far from the ball that holds it */
const far=(cx,cy,cz,r,f)=>(x,y,z)=>{const d=hypot(x-cx,y-cy,z-cz)-r;return d>.12?d:f(x,y,z)};

// ---- pieces that several figures share ----
const face=(old)=>far(0,1.71,.02,.16,(x,y,z)=>{const a=abs(x);let d=ell(x,y,z,0,1.725,.0,.084,.115,.1);d=sm(d,ell(x,y,z,0,1.655,.045,.052,.05,.055),.04);// skull and jaw
  d=sm(d,cap(x,y,z,0,1.748,.092,0,1.703,.117,.011,.017),.016);d=sm(d,ell(a,y,z,.016,1.699,.104,.010,.009,.011),.012);// nose
  d=sm(d,cap(a,y,z,.012,1.762,.096,.055,1.768,.073,.011,.009),.014);d=sm(d,ell(a,y,z,.048,1.70,.07,.026,.02,.022),.03);// brow, cheeks
  d=cut(d,ell(a,y,z,.034,1.743,.103,.021,.013,.018),.012);d=sm(d,ell(a,y,z,.034,1.742,.083,.015,.013,.013),.004);// eyes in their hollows
  d=sm(d,ell(x,y,z,0,1.672,.099,.024,.0065,.012),.006);d=sm(d,ell(x,y,z,0,1.661,.096,.02,.007,.012),.006);return cut(d,box(x,y,z,0,1.6665,.112,.021,.0012,.01,.001),.004)});
const hair=(x,y,z)=>.0035*sin(x*150+sin(y*34+z*20)*2.2+z*90);
const helm=(k)=>far(0,1.79,0,.2,(x,y,z)=>{const a=abs(x);let d=ell(x,y,z,0,1.775,-.004,.103,.118,.122);d=max(d,-(y-1.752));let r=max(abs(cone(x,z,.106,.124,-.004))-.007,abs(y-1.768)-.013);d=sm(d,r,.008);// rim
  d=sm(d,max(abs(x)-.008,abs(hypot(y-1.775,z+.004)-.124)-.010,1.77-y),.01);// crest from brow to neck
  d=sm(d,cap(x,y,z,0,1.775,.120,0,1.712,.134,.010,.006),.006);// nose guard
  const g=max(abs(cone(x,z,.097,.112,.0))-.007,1.632-y+.4*max(0,.05-z),y-1.77,(.068-a)*1.2+(1.70-y)*.5*(y<1.70?1:0)-max(0,.03-z)*2,-(z+.075));return min(d,g)});
/** the feathers of a wing on a helm */
const helmWings=(s=1)=>far(0,1.95,-.08,.42,(x,y,z)=>{const a=abs(x);let d=9;for(let q=0;q<2;q++)for(let i=0;i<8;i++){const t=i/7,L=(q?.19:.34)*(1-.45*t)*s,an=.0+t*1.2,by=1.80-.018*i,bz=.045-.028*i,ty=by+cos(an)*L,tz=bz-sin(an)*L,ax=.113+.05*(y-1.78)/(.3*s)*(y>1.78?1:0)+(q?.009:0)+(i%2)*.003;
  const f=cap((a-ax)*2.6,y,z,0,by,bz,0,ty,tz,.022,.027)*.62;d=min(d,f)}return min(d,ell(a,y,z,.112,1.785,.035,.018,.036,.036)+.003*cos(hypot(y-1.785,z-.035)*230))});
const beard=(len,w)=>far(0,1.62-len/2,.1,.14+len*.6,(x,y,z)=>{const t=clamp((1.665-y)/len,0,1),wd=w*(1-.72*t*t)*sqrt(clamp(t*7+.12,0,1)),wave=.010*sin(y*46+abs(x)*30);let d=cone(x+wave*t,z,max(wd,.004),max(.052*(1-.5*t),.004),.062+.052*t);d=max(d,y-1.668,1.665-len-y)*.8;d+=.006*sin(x*120+sin(y*30)*1.6)*clamp(t*6,0,1);const a=abs(x);return sm(d,cap(a,y,z,.004,1.686,.118,.058,1.645-.02,.092,.013,.006)+.002*sin(x*190+y*60),.008)});
const fist=(cx,cy,cz)=>(x,y,z)=>ell(x,y,z,cx,cy,cz,.043,.047,.05)+.0045*sin((y-cy)*150)*clamp((z-cz)*30,0,1);
/** a cloak that hangs from the shoulders in folds */
const cloak=(w0,w1,y0,y1,z0,z1,amp,wrap)=>(x,y,z)=>{const t=clamp((y1-y)/(y1-y0),0,1),w=lerp(w0,w1,t),u=x/w,f=amp*t*(sin(x*34+sin(y*3.1)*.9)+.45*sin(x*71+y*4+1.3));const zz=lerp(z0,z1,t)+wrap*u*u*u*u-f*.9;const e=abs(z+0-zz)-.013;return max(e*.62,abs(x)-w-.01*sin(y*23),y-y1,y0-y+.012*sin(x*25))};
const spear=(X,Z,h)=>[{c:BRONZE,f:(x,y,z)=>{const q=hypot(x-X,z-Z);return min(max(q-.0145,y-h,-y),max(q-.021-.004*cos((y-h)*90),abs(y-h+.03)-.055),max(q-.02,abs(y-.05)-.05))}},
 {c:GLOW,k:19,e:1.25,f:far(X,h+.2,Z,.26,(x,y,z)=>{const t=clamp((y-h)/.42,0,1),w=.068*Math.pow(1-t,.8)*clamp(t*9,0,1)+.001;return max((abs(x-X)/w+abs(z-Z)/(w*.30)-1)*w*.30,h-y,y-h-.42)})}];

// ---- the figures ----
function warrior(){const a_=abs;const P=[];const add=(c,f,o={})=>P.push({c,f,...o});
 add(BRONZE,far(0,.55,0,.62,(x,y,z)=>{const a=a_(x);let d=cap(a,y,z,.095,.95,0,.125,.52,.015,.098,.062);d=sm(d,cap(a,y,z,.125,.5,.012,.137,.1,-.012,.056,.04),.03);return sm(d,ell(a,y,z,.13,.36,-.03,.05,.12,.05),.03)+.0016*sin(y*190)*sin(x*190)}));
 add(GOLD,far(0,.32,0,.48,(x,y,z)=>{const a=a_(x);let d=max(cap(a,y,z,.128,.47,.012,.137,.13,-.004,.07,.055),y-.455-.05*clamp(z*9,-1,1),.125-y);d=min(d,max(a_(a-.13)-.006,a_(z-.075+.04*(.45-y))-.012,y-.45,.16-y));d=min(d,max(cap(a,y,z,.128,.47,.012,.137,.13,-.004,.076,.061),a_(y-.15)-.012),max(cap(a,y,z,.128,.47,.012,.137,.13,-.004,.077,.061),a_(y-.425-.05*clamp(z*9,-1,1))-.011));// shin plates and their borders
   return sm(d,ell(a,y,z,.126,.515,.042,.058,.066,.048)+.004*cos(hypot(a-.126,y-.515)*170),.012)}));
 add(DARK,far(0,.05,.04,.3,(x,y,z)=>{const a=a_(x);let d=sm(cap(a,y,z,.137,.07,-.045,.150,.048,.12,.052,.045),ell(a,y,z,.155,.03,.15,.046,.045,.05),.03);return max(d,-y)+.003*sin(z*110)*clamp((z-.02)*20,0,1)}));
 add(BRONZE,far(0,.82,0,.42,(x,y,z)=>{const t=clamp((1.08-y)/.5,0,1),an=atan2(x,z);const d=cone(x,z,lerp(.165,.265,t),lerp(.125,.215,t))+.016*t*sin(an*15+sin(y*9))+.006*t*sin(an*31);return max(d*.8,y-1.08,.575+.012*sin(an*15)-y,-(d+.03))}));// tunic
 add(GOLD,far(0,.88,0,.38,(x,y,z)=>{const t=clamp((1.08-y)/.5,0,1),an=atan2(x,z)*18/(2*PI),i=Math.round(an),u=(an-i),q=cone(x,z,lerp(.178,.292,t),lerp(.138,.242,t));const L=.76+(i%2?.045:0);const d=max(q,-q-.05,(a_(u)-.42)*.09,y-1.08,L-y+.10*a_(u)*a_(u));const s=max(a_(q)-.014,hypot(u*.085,y-L-.045)-.017),s2=max(a_(q)-.013,(a_(u)-.33)*.09,a_(y-L-.115)-.006);return min(d,s,s2)*.85}));// straps with studs
 add(PALE,far(0,1.09,0,.26,(x,y,z)=>{const q=cone(x,z,.18,.142),an=atan2(x,z);let d=max(q,a_(y-1.09)-.034);d=min(d,max(q-.007,a_(a_(y-1.09)-.030)-.006));d+=.0025*sin(an*44)*(a_(y-1.09)<.02?1:0);const r=hypot(x,y-1.09);return min(d,max(r-.05,a_(z-.146)-.013-.006*cos(r*200)))}));
 add(GOLD,far(0,1.33,0,.36,(x,y,z)=>{const a=a_(x);let d=ell(x,y,z,0,1.375,-.005,.198,.21,.137);d=sm(d,cap(x,y,z,0,1.2,.0,0,1.08,.0,.138,.142),.08);d=sm(d,ell(a,y,z,.083,1.425,.082,.085,.066,.052),.03);// chest
   for(let i=0;i<3;i++)d=sm(d,ell(a,y,z,.04,1.305-i*.062,.118-i*.004,.034,.027,.024),.016);d=sm(d,cap(a,y,z,.11,1.33,.075,.135,1.15,.05,.022,.018),.025);
   d+=.0022*cos(hypot(a-.085,y-1.43)*120)*clamp(1-hypot(a-.085,y-1.43)*13,0,1)*(z>0?1:0);d=max(d,y-1.555+.25*max(0,.09-a)*(z>0?1:.2));if(z>0){const g=(q,w,k)=>k*max(0,1-q/w);const w=.018*sin(a*44);if(y<1.24)d-=g(min(a_(y-1.175-w),a_(y-1.175+w)),.011,.008)+g(a_(y-1.212),.008,.007)+g(a_(y-1.135),.008,.007);d-=g(a_(hypot(a,(y-1.60)*.95)-.15),.012,.007)}return d}));
 add(PALE,far(0,1.36,.13,.2,(x,y,z)=>{const r=hypot(x,y-1.375),an=atan2(x,y-1.375);let d=max(r-.045,a_(z-.137)-.016+r*.12);d=min(d,hypot(r-.045,z-.136)-.007);return min(d,max(a_(r-.026)-.005-.004*cos(an*3+1),a_(z-.146)-.010))}));
 add(BRONZE,far(0,1.55,0,.2,(x,y,z)=>cap(x,y,z,0,1.48,-.01,0,1.68,.005,.092,.066)+.002*sin(y*230)*sin(atan2(x,z)*34)));// mail at the neck
 add(GOLD,far(0,1.47,0,.42,(x,y,z)=>{const a=a_(x);let d=9;for(let i=0;i<4;i++){const cx=.212+i*.020,cy=1.535-i*.044,r=ell(a,y,z,cx,cy,0,.098-i*.007,.07,.112-i*.008);d=min(d,max(r,cy-.030-y),max(r-.006,a_(y-cy+.022)-.008));if(i<3)d=min(d,max(r-.004,a_(y-cy+.004)-.002))}return min(d,ell(a,y,z,.232,1.603,.0,.026,.018,.05))*.9}));// shoulder plates
 // arms: the right one carries the spear, the left rests on the shield
 add(BRONZE,far(0,1.25,.05,.52,(x,y,z)=>{let d=x<0?sm(cap(x,y,z,-.232,1.5,0,-.318,1.225,-.03,.066,.05),cap(x,y,z,-.318,1.225,-.03,-.366,1.325,.2,.05,.036),.03):sm(cap(x,y,z,.232,1.5,0,.326,1.21,-.045,.066,.05),cap(x,y,z,.326,1.21,-.045,.36,1.01,.125,.05,.036),.03);d=sm(d,x<0?ell(x,y,z,-.262,1.38,.018,.05,.085,.055):ell(x,y,z,.265,1.375,.012,.05,.085,.055),.03);return d+.0014*sin(y*210)*sin((x+z)*210)}));
 add(GOLD,far(0,1.22,.08,.5,(x,y,z)=>{const L=x<0,A=L?[-.324,1.238,.0]:[.332,1.185,-.022],B=L?[-.36,1.312,.166]:[.355,1.045,.095],d=cap(x,y,z,...A,...B,.057,.046);const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],l=hypot(dx,dy,dz),t=((x-A[0])*dx+(y-A[1])*dy+(z-A[2])*dz)/l;const s=max(d,-t,t-l);return min(s,max(d-.006,min(a_(t-.012),a_(t-l+.012),a_(t-l*.5))-.008))}));
 {const r=fist(-.369,1.33,.222),l=fist(.362,.985,.15);add(BRONZE,far(0,1.15,.18,.45,(x,y,z)=>x<0?r(x,y,z):l(x,y,z)))}
 P.push(...spear(-.372,.222,2.32));
 // the shield stands at the left foot
 {const X=.40,Y=.50,Z=.215,R=.47,n=[.24,.05,.97];add(BRONZE,far(X,Y,Z,.55,(x,y,z)=>{const u=x-X,v=y-Y,w=z-Z,h=u*n[0]+v*n[1]+w*n[2],r=sqrt(max(u*u+v*v+w*w-h*h,0)),bow=.055*(1-r*r/(R*R));return max(a_(h-bow)-.012,r-R)*.85}));
  add(GOLD,far(X,Y,Z,.56,(x,y,z)=>{const u=x-X,v=y-Y,w=z-Z,h=u*n[0]+v*n[1]+w*n[2],r=sqrt(max(u*u+v*v+w*w-h*h,0)),bow=.055*(1-r*r/(R*R)),an=atan2(v,u),q=h-bow;let d=max(a_(q)-.024,a_(r-R)-.022);d=min(d,max(hypot(r,q*1.1)-.105,-q-.02));d=min(d,max(a_(q)-.020,a_(r-.135)-.010));/* a ring of interlace between the boss and the rim */const s=.055*sin(an*8),s2=-s;d=min(d,max(a_(q-.006*cos(an*8))-.017,a_(r-.29-s)-.0135),max(a_(q+.006*cos(an*8))-.017,a_(r-.29-s2)-.0135));d=min(d,max(a_(q)-.017,a_(r-.375)-.007),max(a_(q)-.017,a_(r-.205)-.007));const k=an*12/(2*PI),i=k-Math.round(k);d=min(d,hypot(i*.21,r-.425,q-.016)-.013);return d*.8}))}
 add(BRONZE,cloak(.215,.36,.05,1.56,-.115,-.25,.035,.10),{});
 add(DARK,far(0,1.55,-.03,.36,(x,y,z)=>{const a=a_(x),t=clamp(a/.2,0,1);return ell(a,y,z,.12,1.575-.02*t,-.055,.15,.05,.078)+.008*sin(x*85+sin(z*60)*1.5)*cos(z*70+y*50)}));// fur over the shoulders
 for(const s of[-1,1])add(PALE,far(s*.135,1.515,.09,.1,(x,y,z)=>{const r=hypot(x-s*.135,y-1.52);return max(r-.032,a_(z-.093)-.014-.004*cos(r*260))}));
 add(PALE,face());add(BRONZE,beard(.27,.078));add(GOLD,helm());add(PALE,helmWings());
 add(BRONZE,far(0,1.66,-.06,.2,(x,y,z)=>max(cone(x,z,.09,.075,-.045)+hair(x,y,z),y-1.77,1.56-y,z-.0)));return P}

function valkyrie(){const a_=abs,P=[],add=(c,f)=>P.push({c,f});
 // a long gown whose folds gather at the belt
 add(PALE,far(0,.55,0,.72,(x,y,z)=>{const t=clamp((1.1-y)/1.1,0,1),an=atan2(x,z);const w=lerp(.138,.265,Math.pow(t,1.25)),b=lerp(.112,.235,Math.pow(t,1.2));let d=cone(x,z,w,b,.0+.02*t)+(.004+.021*t)*sin(an*13+sin(y*5)*.7)*(1-.35*cos(an))+.008*t*sin(an*29+1);d=sm(d*.8,cap(x,y,z,.085,.93,.05,.1,.5,.13,.075,.05),.06);return max(d,y-1.1,-y)}));
 add(GOLD,far(0,.95,0,.35,(x,y,z)=>{const t=clamp((1.09-y)/.3,0,1),an=atan2(x,z)*12/(2*PI),i=Math.round(an),u=an-i,q=cone(x,z,lerp(.158,.215,t),lerp(.13,.178,t));const v=.83-.03*(i%2)+.16*u*u;const row=(y*26+(Math.floor(an*3)%2)*.5);return max(q-.004*a_(sin(row*PI)),-q-.05,(a_(u)-.45)*.09,y-1.09,v-y)*.85}));
 add(GOLD,far(0,1.33,0,.34,(x,y,z)=>{const a=a_(x);let d=ell(x,y,z,0,1.37,-.008,.162,.19,.115);d=sm(d,cap(x,y,z,0,1.19,0,0,1.09,0,.106,.128),.07);d=sm(d,ell(a,y,z,.066,1.385,.060,.070,.070,.052),.05);// cuirass of scales
   const q=y*38,an=atan2(x,z+.02)*13+(Math.floor(q)%2)*.5*PI;d+=y<1.47?.0036*a_(sin(q*PI))*a_(cos(an)):0;return max(d,y-1.53+.35*max(0,.1-a)*(z>0?1:.2))}));
 add(BRONZE,far(0,1.11,0,.24,(x,y,z)=>{const q=cone(x,z,.145,.128),an=atan2(x,z);let d=max(q,a_(y-1.1)-.026)+.003*sin(an*36);const r=hypot(x,y-1.1);return min(d,max(r-.042,a_(z-.13)-.014-.005*cos(r*220)))}));
 add(PALE,far(0,1.52,0,.24,(x,y,z)=>{const a=a_(x);return sm(cap(x,y,z,0,1.48,-.01,0,1.68,.0,.052,.046),cap(a,y,z,.03,1.51,-.015,.165,1.495,-.005,.045,.052),.04)}));
 add(PALE,far(0,1.27,.1,.42,(x,y,z)=>{const a=a_(x);let d=cap(a,y,z,.178,1.485,0,.235,1.215,.01,.05,.04);d=sm(d,cap(a,y,z,.235,1.215,.01,.035,1.105,.205,.040,.027),.025);return sm(d,ell(a,y,z,.022,1.10,.222,.034,.036,.036)+.0035*sin(y*170),.02)}));
 add(GOLD,far(0,1.3,.05,.42,(x,y,z)=>{const a=a_(x);let d=9;for(let i=0;i<3;i++){const cx=.172+i*.015,cy=1.512-i*.035,r=ell(a,y,z,cx,cy,0,.073-i*.005,.055,.078-i*.005);d=min(d,max(r,cy-.026-y),max(r-.005,a_(y-cy+.019)-.0065))}const f=cap(a,y,z,.222,1.203,.026,.075,1.127,.165,.046,.036),t=(a-.222)/(-.147);return min(d,max(f,-t,t-1),max(f-.005,min(a_(t-.06),a_(t-.94))-.05))*.9}));
 // a sword, point down between the feet
 add(GOLD,far(0,1.08,.23,.3,(x,y,z)=>min(cap(x,y,z,0,1.0,.232,0,1.2,.222,.016,.015)+.002*sin(y*260),ell(x,y,z,0,1.222,.222,.032,.028,.022),cap(a_(x),y,z,0,.985,.234,.125,.972,.234,.020,.013),ell(a_(x),y,z,.135,.97,.234,.02,.022,.018))));
 P.push({c:[.50,.52,.55],f:far(0,.55,.25,.5,(x,y,z)=>{const t=clamp((.98-y)/.86,0,1),w=.038*(1-.35*t)*clamp((1-t)*9,0,1)+.0005;return max((a_(x)/w+a_(z-.24)/(.011)-1)*.009+.0,y-.985,.115-y)})});
 // great wings, folded behind: a bony edge and three rows of feathers
 add(PALE,far(0,1.15,-.17,.98,(x,y,z)=>{const a=a_(x);if(a<.02&&z>-.08)return .08;let d=sm(cap(a,y,z,.07,1.42,-.115,.27,1.86,-.215,.04,.036),cap(a,y,z,.27,1.86,-.215,.44,1.74,-.225,.036,.02),.03);const z0=-.205,fz=(z-z0)*2.1;
   for(let r=0;r<3;r++){const n=r===0?9:r===1?8:7;for(let i=0;i<n;i++){const t=i/(n-1),sx=lerp(.10,.44,t),sy=lerp(1.52,1.79,sin(t*2.0)*1.05),L=(r===0?lerp(.62,1.28,t):r===1?lerp(.40,.72,t):lerp(.2,.36,t)),an=lerp(-.05,.17,t);const lay=(2-r)*-.024;d=min(d,cap(a,y,fz+lay*2.1+.012*sin(i*PI)+(i%2)*.012,sx,sy,0,sx+sin(an)*L*.55,sy-L,-.03*r,.034,.030)*.75)}}return d}));
 add(BRONZE,far(0,1.5,-.02,.52,(x,y,z)=>{const a=a_(x);let d=max(cone(x,z,.093,.082,-.03)+hair(x,y,z),y-1.79,1.6-y,z-.012);/* two plaits over the shoulders */const t=clamp((1.64-y)/.48,0,1),px=.082+.03*sin(t*2.6),pz=.03+.10*sin(min(t*1.9,1.5));const pl=hypot(a-px-.007*sin(y*95),z-pz-.006*cos(y*95))-.021*(1-.35*t)+.004*sin(y*95+atan2(z-pz,a-px));d=min(d,max(pl*.8,y-1.66,1.16-y));return min(d,ell(a,y,z,px,1.165,pz,.017,.014,.017))}));
 add(PALE,(f=>(x,y,z)=>f(x*1.07,y,z*1.05))(face()));add(GOLD,helm());add(PALE,helmWings(1.15));return P}

/** Odin the Allfather, after Triune's sheet (design-odin.png): bare torso, wild hair and beard, a patch over the left eye, a great cloak, the spear in the right hand */
function allfather(){const a_=abs,P=[],add=(c,f)=>P.push({c,f});const SKIN=[.40,.20,.062],g=(d,v,w,k)=>d-k*max(0,1-v/w);
 // legs, set apart: thigh, knee, calf
 add(SKIN,far(0,.6,0,.72,(x,y,z)=>{const a=a_(x);let d=cap(a,y,z,.10,.93,0,.172,.53,.02,.108,.066);d=sm(d,ell(a,y,z,.135,.74,.055,.066,.16,.06),.04);d=sm(d,ell(a,y,z,.185,.70,.02,.045,.13,.06),.03);d=sm(d,ell(a,y,z,.105,.66,.055,.035,.08,.04),.03);d=sm(d,ell(a,y,z,.16,.76,-.055,.07,.15,.06),.04);
  d=sm(d,cap(a,y,z,.174,.5,.01,.19,.1,-.02,.058,.042),.03);d=sm(d,ell(a,y,z,.187,.36,-.042,.054,.13,.052),.03);d=sm(d,ell(x,y,z,0,.99,-.01,.155,.10,.115),.06);/* feet and toes */d=sm(d,cap(a,y,z,.192,.062,-.045,.215,.036,.115,.046,.032),.03);for(let i=0;i<5;i++)d=sm(d,cap(a,y,z,.182+i*.017,.026,.125-i*.007,.186+i*.0185,.018,.172-i*.013,.0135-i*.0012,.012-i*.001),.007);return max(d,-y)}));
 // greaves: a round cap at the knee, three plates down the shin, bands at the ankle, a disc on the side
 add(GOLD,far(0,.32,0,.5,(x,y,z)=>{const a=a_(x),t=clamp((.53-y)/.42,0,1),cx=lerp(.174,.19,t),cz=lerp(.012,-.014,t),rd=lerp(.076,.058,t)+.014*Math.exp(-((y-.37)**2)/.006);const q=hypot(a-cx,(z-cz)*.94)-rd;let d=max(q,y-.50-.04*clamp(z*10,-1,1),.11-y);for(const h of[.445,.335,.225,.15])d=min(d,max(q-.007,a_(y-h-.018*clamp((z-cz)*12,-1,1))-.010));const r=hypot(a-.176,(y-.535));d=min(d,max(r-.062,a_(z-.075)-.026-.35*max(0,.062-r)),max(a_(r-.058)-.009,a_(z-.092)-.016),max(a_(r-.031)-.005,a_(z-.106)-.015));
  const s=hypot(y-.40,z-.0);d=min(d,max(s-.040,a_(a-cx-rd-.002)-.014),max(a_(s-.036)-.006,a_(a-cx-rd-.006)-.016));const w=max(cap(a,y,z,.192,.075,-.045,.213,.05,.09,.052,.041),-z-.09,z-.088);return min(d,max(w,.03-y),max(w-.006,a_(z-.075)-.008),max(w-.006,a_(z-.03)-.007))}));
 // the cloth at the hips: a long fall of folds in front, swept to the side, and a short kilt
 add(GOLD,far(0,.78,.05,.45,(x,y,z)=>{const t=clamp((1.05-y)/.48,0,1),an=atan2(x,z),w=lerp(.10,.125,t);const q=cone(x,z,lerp(.17,.232,t),lerp(.135,.205,t));let d=max(a_(q)-.016-(.010+.008*t)*sin((x+.05*sin(y*5))*82)*(z>0?1:0),a_(x+.02*t)-w,y-1.06,.50+.10*a_(x)+.012*sin(x*82)-y,-z);
  const k=cone(x,z,lerp(.172,.25,t),lerp(.138,.215,t)),hem=.80+.17*clamp((an-1.6)/1.5,-1,1)*0+(x<0?.10*clamp((.24+x)*5,0,1):-.06*clamp(x*5,0,1));d=min(d,max(a_(k)-.010-.009*sin(an*20-y*22)*clamp(t*3,0,1),y-1.06,hem-y,z>.0?.105-a_(x):-9));return d*.75}));
 // belt with its great buckle
 add(GOLD,far(0,1.09,0,.3,(x,y,z)=>{const q=cone(x,z,.186,.146,-.002);let d=max(q,a_(y-1.09)-.056);d=min(d,max(q-.009,a_(a_(y-1.09)-.050)-.009),max(q-.006,a_(y-1.09)-.007));const r=hypot(x,y-1.09);d=min(d,max(r-.084,a_(z-.146)-.026-.10*max(0,.084-r)),max(a_(r-.078)-.010,a_(z-.168)-.014));for(const [R0,w] of[[.052,.006],[.029,.005]])d=min(d,max(a_(r-R0)-w,a_(z-.176)-.012));d=min(d,ell(x,y,z,0,1.09,.180,.016,.016,.012));const e=hypot(a_(x)-.132,y-1.09);return min(d,max(a_(a_(x)-.118)-.007,a_(y-1.09)-.056,q-.013),max(a_(a_(x)-.150)-.007,a_(y-1.09)-.056,q-.013))}));
 // the torso
 add(SKIN,far(0,1.33,0,.44,(x,y,z)=>{const a=a_(x);let d=ell(x,y,z,0,1.40,-.012,.205,.19,.128);d=sm(d,cap(x,y,z,0,1.24,0,0,1.05,0,.128,.135),.09);d=sm(d,ell(a,y,z,.155,1.32,-.03,.055,.16,.075),.05);// back muscles that show at the sides
  d=sm(d,ell(a,y,z,.092,1.432,.076,.098,.070,.054),.018);d=g(d,a_(a-.0)+9*(y>1.36&&y<1.5?0:1),.008,-.006);// chest, with a groove between
  for(let i=0;i<4;i++)d=sm(d,ell(a,y,z,.040,1.335-i*.057,.112-i*.002,.036,.0265,.026),.007);for(let i=0;i<4;i++)d=sm(d,cap(a,y,z,.095+.006*i,1.335-i*.042,.092-.004*i,.150,1.365-i*.042,.035,.013,.012),.012);d=sm(d,ell(a,y,z,.122,1.17,.045,.036,.075,.05),.025);
  d=sm(d,cap(x,y,z,0,1.5,-.015,0,1.68,.0,.078,.068),.05);d=sm(d,cap(a,y,z,.04,1.56,-.03,.2,1.52,-.02,.055,.055),.05);d=sm(d,cap(a,y,z,.018,1.535,.075,.16,1.55,.045,.012,.012),.02);return d}));
 // the right arm holds the spear, the left hangs with a closed fist
 add(SKIN,far(0,1.25,.05,.62,(x,y,z)=>{const L=x<0,S=[L?-.245:.245,1.505,-.012],E=L?[-.345,1.235,-.035]:[.352,1.225,-.04],H=L?[-.405,1.03,.155]:[.402,.985,.06];let d=ell(x,y,z,S[0]*1.03,S[1]-.012,0,.083,.092,.088);d=sm(d,cap(x,y,z,...S,...E,.068,.052),.03);const mx=(S[0]+E[0])/2,sg=L?-1:1;d=sm(d,ell(x,y,z,mx+sg*.006,1.375,.035,.050,.085,.052),.018);d=sm(d,ell(x,y,z,mx+sg*.014,1.38,-.052,.05,.095,.046),.02);d=sm(d,cap(x,y,z,...E,...H,.056,.037),.03);return sm(d,ell(x,y,z,E[0]+(H[0]-E[0])*.28+sg*.012,E[1]+(H[1]-E[1])*.28,E[2]+(H[2]-E[2])*.28+.006,.056,.085,.058),.02)}));
 {const hand=(cx,cy,cz,sg)=>(x,y,z)=>{let d=ell(x,y,z,cx,cy,cz,.040,.050,.046);for(let i=0;i<4;i++)d=sm(d,cap(x,y,z,cx-sg*.012,cy+.030-i*.0205,cz+.040,cx-sg*.044,cy+.028-i*.0205,cz+.012,.0135,.0125),.006);return sm(d,cap(x,y,z,cx-sg*.03,cy+.044,cz+.0,cx-sg*.030,cy+.024,cz+.047,.015,.012),.006)};const r=hand(-.415,.985,.195,-1),l=hand(.408,.935,.075,1);add(SKIN,far(0,.96,.12,.55,(x,y,z)=>x<0?r(x,y,z):l(x,y,z)))}
 add(GOLD,far(0,1.12,.04,.56,(x,y,z)=>{const L=x<0,A=L?[-.352,1.200,-.004]:[.357,1.188,-.025],B=L?[-.397,1.062,.127]:[.396,1.035,.040],dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],l=hypot(dx,dy,dz),t=((x-A[0])*dx+(y-A[1])*dy+(z-A[2])*dz)/l,q=cap(x,y,z,...A,...B,.069,.052);let d=max(q,-t,t-l);for(const [h,w] of[[.008,.011],[l-.008,.011],[l*.36,.006],[l*.68,.006]])d=min(d,max(q-.009,a_(t-h)-w));const u=hypot(t-l*.18,(L?-(x-A[0]):(x-A[0]))*.0+z-A[2]-.02);return min(d,max(u-.026,q-.014))}));
 // the spear, taller than he is, with a long blade
 {const from=P.length;const X=-.432,Z=.222;add(DARK,far(X,1.1,Z,1.3,(x,y,z)=>{const q=hypot(x-X,z-Z);return max(q-.0155-.0012*sin(y*90+atan2(x-X,z-Z)),y-1.92,-y)}));
  add(GOLD,far(X,2.02,Z,.3,(x,y,z)=>{const q=hypot(x-X,z-Z),u=a_(x-X);let d=max(q-.021-.003*cos(y*120),a_(y-1.83)-.13);d=min(d,max(a_(z-Z)-.013,u+a_(y-2.03)*.55-.062,-(hypot(u-.066,y-2.085)-.040)));d=min(d,cap(u,y,z-Z,.02,2.035,0,.075,2.005,0,.012,.006));return min(d,ell(x,y,z,X,2.03,Z,.026,.03,.022))}));
  P.push({c:GLOW,k:19,e:1.25,f:far(X,2.33,Z,.34,(x,y,z)=>{const t=clamp((y-2.05)/.55,0,1),w=(.030+.020*sin(min(t*3.1,1.57)))*clamp((1-t)*2.1,0,1)+.0008;return max((a_(x-X)/w+a_(z-Z)/(w*.34)-1)*w*.3,2.05-y,y-2.6)})});for(const q of P.slice(from))q.spear=1}
 // collar, clasps and fringe
 add(PALE,far(0,1.54,.05,.34,(x,y,z)=>{const a=a_(x);const sh=ell(x,y,z,0,1.42,-.012,.222,.20,.142);let d=max(a_(sh)-.010,1.475+.0-y+a*.35-(a<.055?.045-a*.8:0),y-1.60,-z-.02);for(const v of[.0,.022])d=min(d,max(a_(sh-.004)-.012,a_(y-1.485-v-a*.35+(a<.055?.045-a*.8:0))-.0045,-z));const r=hypot(a-.158,y-1.515);d=min(d,max(r-.052,a_(z-.108+(a-.158)*.45)-.018-.25*max(0,.052-r)));d=min(d,max(a_(r-.046)-.008,a_(z-.122+(a-.158)*.45)-.012),max(a_(r-.024)-.005,a_(z-.130+(a-.158)*.45)-.012));return d*.85}));
 add(DARK,far(0,1.47,0,.42,(x,y,z)=>{const a=a_(x);const q=ell(a,y,z,.25,1.505,-.005,.108,.105,.112);let d=9;for(const h of[1.455,1.425]){const an=atan2(z,a-.2)*20+(h<1.44?1.57:0);d=min(d,max(a_(q-.002)-.014-.008*sin(an),a_(y-h)-.017))}return d*.8}));
 // the cloak: over the shoulders and round the back, wide at the foot
 add(GOLD,far(0,1.52,-.02,.45,(x,y,z)=>{const a=a_(x);let q=min(ell(a,y,z,.235,1.505,-.012,.118,.115,.122),ell(x,y,z,0,1.50,-.055,.24,.105,.105));q+=.0075*sin(a*70-y*55+z*20)+.004*sin(z*85+y*30);return max(q,1.462-y-.05*clamp(-z*9,-1,1),(z>.055&&a<.12)?.03:-9,-(ell(x,y,z,0,1.60,.03,.12,.14,.14)))*.85}));
 add(GOLD,(x,y,z)=>{const t=clamp((1.56-y)/1.44,0,1),w=lerp(.235,.60,Math.pow(t,1.15)),u=x/w,amp=.042*Math.pow(t,.8);const f=amp*(sin(u*13.5+sin(y*2.6)*.8)+.42*sin(u*29+y*3+1.1))+.034*max(0,1-t*3.4)*sin(max(0,1-t*3.4)*22*(1-.5*a_(u))+a_(u)*3);const zz=lerp(-.105,-.30,Math.pow(t,.9))+(.17+.05*t)*u*u*u*u-f*.9;return max(a_(z-zz)*.55-.0085,(a_(x)-w-.012*sin(y*19))*.9,y-1.56,.10-.07*u*u+.014*sin(u*13)-y)});
 // head: the face, a patch over the left eye, hair flung back, a full beard
 add(SKIN,face());add(GOLD,far(.03,1.745,.05,.2,(x,y,z)=>{const r=hypot((x-.036)*.95,y-1.742);let d=max(r-.026,a_(z-.094)-.014-.12*max(0,.026-r));d=min(d,max(a_(r-.023)-.004,a_(z-.103)-.010));/* its band */const h=ell(x,y,z,0,1.725,0,.092,.123,.108);return min(d,max(a_(h)-.004,a_(y-1.752-(x-.036)*.33)-.006))}));
 const lock=(x,y,z,B,r0,r1,n)=>{let d=9;for(const q of B)d=sm(d,cap(x,y,z,...q,r0,r1),n);return d};
 {/* locks of hair: from the crown back and outwards */const L=[];for(let i=0;i<30;i++){const an=.95+i/29*(2*PI-1.9),j=i%3,x0=sin(an)*.075,z0=cos(an)*.075-.015,o=.115+.035*j,x1=sin(an)*(o+.03),z1=cos(an)*o*.9-.05,yy=1.70-.045*j+.03*sin(i*2.3),l=.13+.05*sin(i*1.7);L.push([x0,1.80,z0,x1,yy,z1],[x1,yy,z1,x1*1.32+.018*sin(i*3.1),yy-l,z1-.03-.02*cos(i)])}
  add(PALE,far(0,1.68,-.04,.3,(x,y,z)=>{let d=ell(x,y,z,0,1.765,-.022,.097,.112,.112);d=max(d,-(ell(x,y,z,0,1.708,.105,.086,.110,.105)));d=sm(d,ell(x,y,z,0,1.843,.002,.070,.036,.070),.035);d=min(d,lock(x,y,z,L,.034,.010,.012));return(d+.0034*sin(atan2(x,z+.02)*46+y*38+sin(y*21)*1.5))*.8}))}
 {const B=[];for(let i=0;i<13;i++){const u=(i-6)/6,x0=u*.072,z0=.098-.06*u*u,l=.225*(1-.55*u*u)+.018*sin(i*2.6);B.push([x0,1.665+.05*u*u,z0,x0*1.12+.008*sin(i*1.9),1.665-l*.55,z0+.020],[x0*1.12+.008*sin(i*1.9),1.665-l*.55,z0+.020,x0*.62+.014*sin(i*2.7),1.655-l,z0+.018])}
  add(PALE,far(0,1.60,.08,.22,(x,y,z)=>{const a=a_(x);let d=lock(x,y,z,B,.027,.007,.012);d=sm(d,cap(a,y,z,.006,1.690,.119,.052,1.668,.098,.013,.011),.006);d=sm(d,cap(a,y,z,.052,1.668,.098,.066,1.62,.085,.011,.004),.008);d=min(d,cap(a,y,z,.014,1.768,.107,.056,1.779,.079,.009,.006));return(d+.003*sin(x*230+sin(y*48)*1.7))*.8}))}
 return P}

// ---- drawing the net ----
/** a figure broken off along a ragged edge */
export const lim=(parts,o)=>o.to==null&&o.from==null?parts:parts.map(p=>({...p,f:(x,y,z)=>{const r=.05*n1(x*9,2,z*9)+.02*n1(x*31,5,z*27);return max(p.f(x,y,z),o.to!=null?y-o.to-r:-9,o.from!=null?o.from+r-y:-9)}}));
/** cell: size of the mesh; lim: only what is above (from) and below (to) a ragged edge */
export function sculpt(parts,cell,o={}){const [X0,Y0,Z0,X1,Y1,Z1]=o.box||[-.95,-.02,-.62,.95,2.84,.52];const P=lim(parts,o);
 const n=P.length,F=P.map(p=>p.f),D=(x,y,z)=>{let d=9;for(let i=0;i<n;i++){const q=F[i](x,y,z);if(q<d)d=q}return d};
 const nx=Math.ceil((X1-X0)/cell)+1,ny=Math.ceil((Y1-Y0)/cell)+1,nz=Math.ceil((Z1-Z0)/cell)+1,sx=1,sy=nx,sz=nx*ny,G=new Float32Array(nx*ny*nz).fill(1),B=6,live=[];
 for(let k=0;k<nz-1;k+=B)for(let j=0;j<ny-1;j+=B)for(let i=0;i<nx-1;i+=B){const d=D(X0+(i+B/2)*cell,Y0+(j+B/2)*cell,Z0+(k+B/2)*cell);const e=abs(d)>B*cell*1.25;const I=min(i+B,nx-1),J=min(j+B,ny-1),K=min(k+B,nz-1);if(!e)live.push([i,j,k,I,J,K]);else if(d<0)for(let c=k;c<K;c++)for(let b=j;b<J;b++)for(let a=i;a<I;a++)G[a+b*sy+c*sz]=-1}
 for(const [i,j,k,I,J,K] of live)for(let c=k;c<=K;c++)for(let b=j;b<=J;b++)for(let a=i;a<=I;a++){const q=a+b*sy+c*sz;if(abs(G[q])===1)G[q]=D(X0+a*cell,Y0+b*cell,Z0+c*cell)}
 const id=new Map(),pos=[],ix=[],E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]],v=new Float32Array(8);
 for(const [i,j,k,I,J,K] of live)for(let c=k;c<K;c++)for(let b=j;b<J;b++)for(let a=i;a<I;a++){const q=a+b*sy+c*sz;let mask=0;for(let h=0;h<8;h++){v[h]=G[q+(h&1)+(h>>1&1)*sy+(h>>2)*sz];if(v[h]<0)mask|=1<<h}if(mask===0||mask===255)continue;
  let x=0,y=0,z=0,m=0;for(const [e,f] of E){if((v[e]<0)===(v[f]<0))continue;const t=v[e]/(v[e]-v[f]);x+=(e&1)+((f&1)-(e&1))*t;y+=(e>>1&1)+((f>>1&1)-(e>>1&1))*t;z+=(e>>2)+((f>>2)-(e>>2))*t;m++}
  x=X0+(a+x/m)*cell;y=Y0+(b+y/m)*cell;z=Z0+(c+z/m)*cell;let gx,gy,gz,l;const h=cell*.35;for(let r=0;r<1;r++){gx=D(x+h,y,z)-D(x-h,y,z);gy=D(x,y+h,z)-D(x,y-h,z);gz=D(x,y,z+h)-D(x,y,z-h);l=sqrt(gx*gx+gy*gy+gz*gz)||1;if(r===0){const d=clamp(D(x,y,z)/max(l/(2*h),.5),-cell*.6,cell*.6);x-=gx/l*d;y-=gy/l*d;z-=gz/l*d}}
  id.set(q,pos.length/3);pos.push(x,y,z)}
 for(const q of id.keys()){const s=G[q]<0;for(const [d,u,w] of[[sx,sy,sz],[sy,sz,sx],[sz,sx,sy]]){if((G[q+d]<0)===s)continue;const A=id.get(q),B1=id.get(q-u),C1=id.get(q-u-w),D1=id.get(q-w);if(B1===undefined||C1===undefined||D1===undefined)continue;s?ix.push(A,B1,C1,A,C1,D1):ix.push(A,C1,B1,A,D1,C1)}}
 return{pos,ix}}
/** direction, colour, openness and material for every point of a finished net */
export function dress(parts,pos,e=.004){const F=parts.map(p=>p.f),n=F.length,D=(x,y,z)=>{let d=9;for(let i=0;i<n;i++){const q=F[i](x,y,z);if(q<d)d=q}return d};const nor=[],col=[],ao=[],mat=[];for(let i=0;i<pos.length;i+=3){const x=pos[i],y=pos[i+1],z=pos[i+2];let a=D(x+e,y,z)-D(x-e,y,z),b=D(x,y+e,z)-D(x,y-e,z),c=D(x,y,z+e)-D(x,y,z-e);const l=hypot(a,b,c)||1;a/=l;b/=l;c/=l;let bd=9,bi=0;for(let r=0;r<n;r++){const d=F[r](x,y,z);if(d<bd){bd=d;bi=r}}nor.push(a,b,c);col.push(...parts[bi].c);ao.push(clamp(.45*max(D(x+a*.012,y+b*.012,z+c*.012),0)/.012+.55*max(D(x+a*.07,y+b*.07,z+c*.07),0)/.07,.03,1));mat.push(bi)}return{nor,col,ao,mat}}
export const FIG={warrior:warrior(),valkyrie:valkyrie(),allfather:allfather()};
