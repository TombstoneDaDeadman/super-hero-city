// Up and out: the climb from the rooftops through the clouds into space, the Earth below, and the way to the Moon and the Sun.
// mode 0 city, 1 high above it (city still real), 2 space (you stay put, the universe moves), 3 near the Moon or the Sun (its ground is "down").
// Only the hero with S.free set (Atlas, Thor and Odin) gets past CEIL.
import {lodK} from './lod.js';
import * as T from 'three';
import {clamp,lerp,smooth} from './util.js';
import * as P from './plan.js';
import * as M from './shaders.js';
import * as F from './fx.js';
import {pl,fig} from './player.js';
import {world,lod} from './build.js';
import {sheet} from './water.js';
import * as Mo from './moon.js';
import * as Su from './sun.js';
export const S={mode:0,alt:0,high:false,p:new T.Vector3(),v:new T.Vector3(),toMoon:0,toSun:0,seen:0,seenSun:0,thin:0,free:true,on:null,note:null};
export const RE=60000,DIST=300000; // a small Earth, so that you can see it curve
const RM=Mo.R,d3=(az,el)=>{const a=az*Math.PI/180,e=el*Math.PI/180;return new T.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))};
export const moonDir=d3(45,40),MC=moonDir.clone().multiplyScalar(DIST);
const SUN=[d3(218,30),d3(240,11),d3(236,2.5),d3(236,-24)]; // where the sun really is, seen from space, for each time of day
const RS=Su.R,SD=3e6,SC=new T.Vector3(0,SD,0); // the Sun: ten times as far as the Moon. SC is its middle, and moves with the time of day
const SITE=d3(170,0); // where you come down: the sun at your side and the Earth above the hills
const DECK=1800,SPACE=10000,CEIL=3500,X0=20000;
/** the two places that can be "down" */
const MOON={C:MC,R:RM,near:RM*3.2,far:RM*3.7,g:.165,relief:(x,y,z)=>Mo.relief(x,y,z)[0]},STAR={C:SC,R:RS,near:RS+40000,far:RS+48000,g:1.7,relief:()=>0};let W=MOON;
const q=new T.Quaternion(),qi=new T.Quaternion(),Y=new T.Vector3(0,1,0),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),dq=new T.Quaternion(),off=new T.Quaternion(),id=new T.Quaternion();let offK=0;
const U={uQ:{value:new T.Matrix3()},uE:{value:new T.Vector3()},uUp:{value:new T.Vector3(0,1,0)},uAlt:{value:0},uMr:{value:new T.Vector3()},uMh:{value:0},uSS:{value:new T.Vector3()},uMT:{value:Mo.tex},uDT:{value:null},uDD:{value:null},uDk:{value:0},uDeck:{value:0},uFar:{value:0},uSr:{value:new T.Vector3(0,3000,0)},uSh:{value:3000}};
export {U};Object.assign(M.moonU,{uMD:{value:moonDir},uMT:U.uMT,uSS:U.uSS});
const CLOUD=/*glsl*/`float cloudF(vec2 q){vec2 w=vec2(fbm(q*.05+3.),fbm(q*.05+11.))*3.;float big=fbm(q*.055+w*.55),mid=fbm(q*.42+w+uTime*.0015),sm=fbm(q*1.9+w*2.);float x=big*.42+mid*.5+sm*.3-.1;return smoothstep(.43,.66,x-.13*(1.-smoothstep(1.,4.,length(q))));}`;
export const dome=new T.ShaderMaterial({uniforms:{...M.U,...U},side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:/*glsl*/`varying vec3 vD;uniform mat3 uQ;uniform vec3 uE,uUp,uMr,uSS,uSr;uniform float uSh,uAlt,uMh,uDk,uDeck,uFar;uniform sampler2D uMT,uDT,uDD;${M.COMMON}${CLOUD}${M.MOON}${Su.SURF}
 const float RS=${(RS/1000).toFixed(1)},RE=${(RE/1000).toFixed(1)},RM=${(RM/1000).toFixed(1)},HA=.95;
 vec3 stars(vec3 d){vec3 c=vec3(0.);vec3 a=abs(d);vec2 u=a.x>a.y&&a.x>a.z?d.yz/a.x:a.y>a.z?d.xz/a.y:d.xy/a.z;float fc=a.x>a.y&&a.x>a.z?sign(d.x):a.y>a.z?3.*sign(d.y):7.*sign(d.z);
  float mw=exp(-pow(dot(d,normalize(vec3(.35,.5,-.79)))*3.6,2.));float n=fbm(d.xy*3.1+d.z*2.3+4.)*.6+fbm(d.zy*4.7-d.x*3.1)*.5;c+=vec3(.05,.047,.06)*mw*smoothstep(.25,.75,n)*(.35+n);
  for(int i=0;i<3;i++){float s=i==0?46.:i==1?110.:240.;vec2 q=u*s,k=floor(q);float r=h21(k+fc*19.+float(i)*71.);float th=i==0?.9965:i==1?.994:.991-.05*mw;if(r<th)continue;vec2 o=vec2(h21(k+3.1),h21(k+7.7))*.6+.2;float dd=length(q-k-o)/s;float px=max(fwidth(u.x)+fwidth(u.y),1e-5)*.5;float b=h21(k+13.);float m=(i==0?3.4:i==1?1.2:.5)*(.35+b*b*1.6);float sz=max(px*(i==0?.85:.62),.0005);c+=m*exp(-dd*dd/(sz*sz))*mix(vec3(1.,.8,.62),vec3(.7,.82,1.),h21(k+23.));}
  return c;}
 vec2 onMap(vec3 N){float s=length(N.xz);return s<1e-6?vec2(0.):N.xz/s*atan(s,N.y)*RE;}
 void main(){vec3 d=normalize(uQ*vD),col=vec3(0.);float fwPx=max(length(fwidth(d)),1e-6);float rc=RE+uAlt,b=dot(d,uUp)*rc,c=uAlt*(2.*RE+uAlt),disc=b*b-c;bool hit=disc>0.&&b<0.;float day=smoothstep(-.22,.12,dot(uUp,uSS));
  float inAir=exp(-max(uAlt-1.8,0.)/2.6);vec3 sc=normalize(uSr);float sd=dot(d,sc),near=1e9,far=smoothstep(350.,1900.,uSh);
  if(!hit){col=stars(d)*(1.-inAir)*(1.-smoothstep(.93,1.,sd)*.6)*(1.-.75*exp(-uSh/60.));
   col+=vec3(1.,.96,.9)*(pow(max(sd,0.),1400.)*1.6+pow(max(sd,0.),90.)*.10)*far;}
  // the Moon
  {float bm=dot(d,uMr),cm=uMh*(2.*RM+uMh),dm=bm*bm-cm;if(dm>0.&&bm>0.){float t=cm/(bm+sqrt(dm));near=t;vec3 N=normalize(d*t-uMr);col=moonLit(N,uSS,uMT,fwidth(N.x)+fwidth(N.y));}}
  vec3 sky=skyCol(normalize(vec3(d.x,max(d.y+sqrt(2.*uAlt/RE)*.85,0.),d.z)));
  if(hit){float t=c/(-b+sqrt(disc));near=min(near,t);vec3 p=uE+d*t,N=normalize(p+vec3(0.,RE,0.));vec2 m=onMap(N);float r=length(m),mu=max(dot(N,-d),0.);float sl=dot(N,uSS),lit=smoothstep(-.1,.28,sl);
   // land and sea: our river mouth in the middle, made-up coasts everywhere else
   vec2 w=vec2(fbm(m*.05+1.7),fbm(m*.05+9.2));float n=fbm(m*.028+w*.9+4.)+.22*fbm(m*.3)+.08*fbm(m*1.7)-.19;float riv=.18*fbm(m*.9)+.1;float home=abs(m.x-clamp(m.x,-1.27,1.05)+.1+sin(m.y*.38)*.9*smoothstep(1.8,6.,abs(m.y)))>max(.4,1.05+riv+max(0.,m.y-2.)*.55-max(0.,-m.y-1.4)*.25)?.62:.3;n=mix(n,home+(n-.45)*.25,smoothstep(16.,5.,r));
   float land=smoothstep(.485,.497,n);float hgt=fbm(m*.45+w*2.);float lat=abs(N.z);vec3 g=mix(vec3(.045,.075,.028),vec3(.16,.13,.07),smoothstep(.4,.66,fbm(m*.09+w)+.12*hgt));g=mix(g,vec3(.10,.105,.06),smoothstep(3.,8.,r)*0.+.25);g=mix(g,vec3(.10,.088,.026),smoothstep(12.,4.,r)*.8);g*=.65+.8*hgt;g=mix(g,vec3(.7),smoothstep(.72,.8,lat+.1*hgt));
   vec3 sea=mix(vec3(.004,.016,.04),vec3(.012,.05,.075),smoothstep(.40,.485,n));vec3 sc=mix(vec3(1.,.5,.25),vec3(1.,.97,.92),smoothstep(0.,.35,sl))*4.;vec3 s=mix(sea,g,land)*lit*sc*(.15+max(sl,0.));vec3 H=normalize(uSS-d);s+=(1.-land)*sc*lit*pow(max(dot(N,H),0.),120.)*.7;
   // towns at night
   float nt=1.-smoothstep(-.12,.1,sl);nt=max(nt,uNight*smoothstep(14.,4.,r)*.8);float tw=smoothstep(.56,.8,fbm(m*.5+w*3.))*smoothstep(.45,.75,vn(m*5.))*(.4+.9*vn(m*17.));tw*=mix(1.,.12+1.9*pow(vn(m*47.),3.)+1.5*step(.955,h21(floor(m*90.))),inAir*.6+.4*exp(-uAlt*.05));s+=land*nt*vec3(1.,.55,.2)*tw*.8;s+=mix(sea*1.5,g,land)*vec3(.5,.65,1.)*.16*uNight*(1.-lit);
   // the city itself, photographed from above
   vec2 u=m/5.2;if(uDk>0.&&max(abs(u.x),abs(u.y))<.5){vec2 uv=vec2(u.x,-u.y)+.5;float dp=texture2D(uDD,uv).r;vec3 q=texture2D(uDT,uv).rgb;float e=1.-smoothstep(.3,.48,max(abs(u.x),abs(u.y))+.1*(fbm(m*1.3)-.5));float is=smoothstep(1.35,1.2,abs(m.x+.1));s=mix(s,q,e*uDk*(dp<.99999?1.:0.));}
   s=mix(s,sky,(1.-exp(-t*.035))*inAir);float air=1.-exp(-(.075+.0*mu)/max(mu,.05));vec3 ac=mix(vec3(.95,.42,.2),vec3(.16,.38,.95),smoothstep(-.02,.3,sl));s=mix(s,ac*lit*1.25,air*(1.-inAir)*.85);col=s;}
  // clouds on their own shell, so they slide over the ground as you climb
  float h2=uAlt-${(DECK/1000).toFixed(2)};if(h2>.02){float cs=h2*(rc+RE+${(DECK/1000).toFixed(2)}),ds=b*b-cs;if(ds>0.&&b<0.){float t=cs/(-b+sqrt(ds));vec3 N=normalize(uE+d*t+vec3(0.,RE,0.));vec2 m=onMap(N);float dd=length(uE.xz-m);float k=smoothstep(uFar*.55,uFar*.9,dd);if(uFar<=0.)k=1.;float f=cloudF(m)*k;if(f>.003){float sl=dot(N,uSS),lit=smoothstep(-.16,.25,sl);vec2 ls=normalize(uSS.xz+1e-4);float rel=clamp(.75+(f-cloudF(m+ls*.55))*1.5,.35,1.3);vec3 cc=mix(vec3(1.,.45,.24),vec3(1.),smoothstep(-.02,.32,sl))*lit*1.5*rel+vec3(.012,.016,.03);cc=mix(cc,mix(uCloud,uMid,.25)*rel*.9,inAir);cc=mix(cc,sky,(1.-exp(-t*.075))*inAir*.8);col=mix(col,cc,f*.93);}}}
  // the thin blue line
  if(!hit){float ma=b<0.?sqrt(max(rc*rc-b*b,0.))-RE:uAlt;vec3 T=normalize(uUp*rc-d*min(b,0.));float sl=dot(T,uSS),lit=smoothstep(-.2,.22,sl);float e=exp(-max(ma,0.)/HA);float outside=1.-inAir;vec3 ac=mix(vec3(1.,.36,.12),vec3(.2,.48,1.),clamp(smoothstep(-.08,.26,sl)+(1.-e)*.5,0.,1.));col+=ac*lit*(e*1.9+.35*exp(-max(ma,0.)/(HA*3.4)))*outside;}
  if(!hit)col=mix(col,sky,inAir);
  // the Sun: a white disc from home, a boiling world up close
  {float R2=RS+uSh,bs=sd*R2,cs=uSh*(2.*RS+uSh),ds=bs*bs-cs;float ma=sqrt(max(R2*R2-bs*bs,0.))-RS;if(bs<=0.)ma=uSh;
   if(ds>0.&&bs>0.){float t=cs/(bs+sqrt(ds));if(t<near){vec3 N=normalize(d*t-uSr);float mu=max(dot(N,-d),0.);float px=t*fwPx/max(mu,.06);vec3 s=sunFace(N,mu,px);s=mix(s,vec3(1.5,.32,.02),(1.-exp(-t/60.))*.4*exp(-uSh/30.));float edge=min(1.,sqrt(ds)/max(R2*fwPx*1.5,1e-6));vec3 w=mix(s,vec3(20.,18.6,16.5)*(.55+.45*mu),far);col=mix(col,w,mix(1.,smoothstep(0.,1.,edge),smoothstep(3.,120.,uSh)));}}
   else if(near>uSh)col+=corona(d,sc,max(ma,0.),uSh)*(1.-far)*(hit?0.:1.);}
  gl_FragColor=vec4(mix(col,uCloud*(.35+.65*uDay)+uMid*.2,uVeil),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
// the clouds you fly through
const deck=new T.Mesh(new T.CircleGeometry(9000,96).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:{...M.U,...U},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
 fragmentShader:`varying vec3 vP;uniform float uDeck,uFar;uniform vec3 uSS;${M.COMMON}${CLOUD}void main(){vec2 m=vP.xz*.001;float dd=distance(cameraPosition.xz*.001,m);float f=cloudF(m)*(1.-smoothstep(uFar*.55,uFar*.9,dd));if(f<.004)discard;vec2 ls=normalize(uSun.xz+1e-4);float up=step(vP.y,cameraPosition.y);float lt=clamp(.72+(f-cloudF(m+ls*.16))*2.6-(1.-up)*f*.35,.25,1.35);vec3 c=mix(uCloud*mix(.5,1.05,lt)+uMid*.1,uGlow*1.2,pow(max(dot(normalize(vP-cameraPosition),uSun),0.),5.)*.5);float L=distance(vP,cameraPosition);c=mix(c,skyCol(normalize(vec3(vP.x-cameraPosition.x,max(vP.y-cameraPosition.y,0.)+L*.02,vP.z-cameraPosition.z))),1.-exp(-L*.00012));gl_FragColor=vec4(c,f*uDeck*.94*smoothstep(12.,160.,L));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));deck.position.y=DECK;deck.visible=false;deck.frustumCulled=false;deck.renderOrder=6;
export const group=new T.Group();group.add(deck,Mo.ground,Su.arches);

// ---- moving about ----
export const gravity=()=>S.mode===3?W.g:1;
const onSun=()=>S.mode===3&&W===STAR;
export const surface=()=>S.mode===3?pl.y-ground():S.alt;
/** height of the Moon's ground under a point near you, in local terms */
export function ground(x=pl.x,z=pl.z){a.set(x-pl.x,W.R,z-pl.z).normalize();const y0=a.y*W.R-W.R;a.applyQuaternion(qi);return y0+W.relief(a.x,a.y,a.z)}
/** height above the Earth's round surface, out in space */
const up=()=>Math.hypot(S.p.x,S.p.y+RE,S.p.z)-RE;
/** how fast a flyer may go: faster and faster the further from anything you are */
export function top(v,run){if(S.mode===4)return Math.min(v,run?95:45);const h=S.mode===3?Math.max(0,pl.y-60):S.mode===2?Math.max(0,Math.min(up(),S.toMoon,S.toSun)):pl.y;const e=h-(S.mode===3?40:500);return e<=0?v:Math.min(v+e*(run?.42:.12),(run?42000:9000)+clamp((h-120000)*(run?.6:.12),0,run?280000:60000))}
const flown=()=>S.mode>1||S.mode===1||pl.y>900;
/** takes over from the ordinary movement above the rooftops. Returns false when the city's own rules apply */
export function move(dt,down){if(S.mode===4)return false;if(!S.mode){if(pl.y<=900||pl.up||pl.ride)return false;S.mode=1}
  if(S.mode===1){if(!S.free){/* the air gets too thin for anyone else */const m=Math.max(0,CEIL-pl.y)*.7;if(pl.vy>m){pl.vy=m;if(pl.y>CEIL-120&&!S.thin){S.thin=1;S.note='The air is too thin to go higher. Only Atlas, Thor and Odin can fly into space.'}}else if(pl.y<CEIL-900)S.thin=0;if(pl.y>CEIL+50)pl.y=CEIL}pl.x+=pl.vx*dt;pl.y+=pl.vy*dt;pl.z+=pl.vz*dt;const r=Math.hypot(pl.x,pl.z),m=1500+pl.y*1.1;if(r>m){const k=lerp(1,m/r,Math.min(1,dt*4));pl.x*=k;pl.z*=k}pl.ground=pl.under=pl.swim=false;if(pl.y<880){S.mode=0;return true}if(pl.y>SPACE&&pl.fly&&S.free){S.mode=2;S.p.set(pl.x,pl.y,pl.z);S.o=pl.y}}
  else if(S.mode===2){pl.fly=true;pl.ground=pl.under=false;S.p.x+=pl.vx*dt;S.p.y+=pl.vy*dt;S.p.z+=pl.vz*dt;const h0=up(),v1=Math.hypot(pl.vx,pl.vy,pl.vz),dive=(pl.vx*S.p.x+pl.vy*(S.p.y+RE)+pl.vz*S.p.z)/((RE+h0)*(v1||1))<-.5;
    const r=Math.hypot(S.p.x,S.p.z);if(dive&&r<24000&&S.p.y>0){const m=S.p.y*(1.1+S.p.y/9000)+1500;if(r>m){const k=lerp(1,m/r,Math.min(1,dt*4));S.p.x*=k;S.p.z*=k}}else{/* anywhere else the air holds you up, higher the further round you are: skim over it towards home */const h=up(),l=RE+h,arc=Math.acos(clamp((S.p.y+RE)/l,-1,1))*RE,m=4500*(Math.sqrt(1.21+4*Math.max(0,arc-1500)/9000)-1.1);if(h<m){const k=(RE+lerp(h,m,Math.min(1,dt*6)))/l;S.p.x*=k;S.p.z*=k;S.p.y=(S.p.y+RE)*k-RE}}
    /* no further than a little way past the Sun */const far=S.p.length();if(far>SD*1.1)S.p.multiplyScalar(SD*1.1/far);
    
    /* a shallow path skims over the air and carries on round the Earth (the way to the Sun at night); a dive goes home */
    const h1=up(),l1=RE+h1;if(h1<SPACE-400&&!dive){const k=(RE+lerp(h1,SPACE-400,Math.min(1,dt*6)))/l1;S.p.x*=k;S.p.z*=k;S.p.y=(S.p.y+RE)*k-RE}
    if(dive&&S.p.y<SPACE-600&&S.p.y>0&&Math.hypot(S.p.x,S.p.z)<24000){S.mode=1;pl.x=S.p.x;pl.y=S.p.y;pl.z=S.p.z}else if(S.p.distanceTo(MC)<MOON.near)arrive(MOON);else if(S.p.distanceTo(SC)<STAR.near)arrive(STAR)}
  else{const g0=ground(),h=W.R+Math.max(pl.y,-200),dx=pl.vx*dt,dz=pl.vz*dt;roll(dx/h,dz/h);/* the way down bends round towards the landing place */if(S.site!=null&&pl.vy<0&&pl.fly){const k=clamp(-pl.vy*dt/Math.max(60,pl.y-120),0,1),t=a.copy(SITE).applyQuaternion(q),w=Math.acos(clamp(t.y,-1,1)),l=Math.hypot(t.x,t.z);if(w<.002||pl.y<200)S.site=null;else if(l>1e-5)roll(t.x/l*w*k,t.z/l*w*k)}pl.x+=dx;pl.z+=dz;pl.y+=pl.vy*dt;/* whoever came through a portal stays near the ground */if(!S.free&&pl.y>900){pl.y=900;pl.vy=Math.min(pl.vy,0)}/* big boulders are solid */if(pl.y<60&&W===MOON)for(const o of Mo.big){b.copy(o.p).applyQuaternion(q);const l=Math.hypot(b.x,b.z),m=o.r*.85+.32;if(l<m&&b.y>0&&pl.y<b.y-RM+o.r*.45){const k=(m-l)/(l||1);roll(-b.x*k/RM,-b.z*k/RM);pl.x-=b.x*k;pl.z-=b.z*k}}const g=ground();
    if(pl.y<=g+(pl.ground&&!pl.fly&&pl.vy<=0?.4:0)&&pl.vy<=.01){pl.y=g;if(pl.fly&&down){pl.fly=false;touch()}pl.vy=0;pl.ground=true}else pl.ground=false;if(pl.y<g)pl.y=g;pl.under=pl.swim=false;if(pl.y>W.far-W.R)leave()}
  return true}
/** the ball turns under you as you walk */
function roll(x,z){dq.setFromAxisAngle(a.set(0,0,1),x);q.premultiply(dq);dq.setFromAxisAngle(a.set(1,0,0),-z);q.premultiply(dq);q.normalize();qi.copy(q).invert()}
let cam=null;const cq=new T.Quaternion();
/** change what "down" means, keep the picture still, then turn it upright over a second and a half */
function turn(w){const n=pl.face-pl.yaw;a.set(Math.sin(pl.yaw)*Math.cos(pl.pitch),Math.sin(pl.pitch),-Math.cos(pl.yaw)*Math.cos(pl.pitch)).applyQuaternion(w);b.set(0,1,0).applyQuaternion(w);cq.copy(cam.quaternion).premultiply(w);if(Math.abs(a.y)>.96){const s=a.y<0?1:-1;pl.yaw=Math.atan2(b.x*s,-b.z*s)}else pl.yaw=Math.atan2(a.x,-a.z);pl.pitch=clamp(Math.asin(clamp(a.y,-1,1)),-1.3,1.25);pl.face=pl.yaw+n;c.set(pl.vx,pl.vy,pl.vz).applyQuaternion(w);pl.vx=c.x;pl.vy=c.y;pl.vz=c.z;
  const e=new T.Euler(pl.pitch,-pl.yaw,0,'YXZ');off.setFromEuler(e).invert().premultiply(cq);offK=1}
function arrive(w){W=w;S.on=w===STAR?'sun':'moon';a.copy(S.p).sub(W.C);const h=a.length();a.normalize();q.setFromUnitVectors(a,Y);qi.copy(q).invert();turn(q);S.mode=3;pl.x=pl.z=X0;pl.y=h-W.R;S.site=w===MOON?1:null;if(w===STAR){if(!S.seenSun){S.seenSun=1;S.note='The Sun. Fly down through the arches, and hold C, Circle or the Down button to land.'}return}if(!S.seen){S.seen=1;S.note='The Moon. Fly down and hold C, Circle or the Down button to land.'}}
const lastP=new T.Vector3();function leave(){a.set(0,W.R+pl.y,0).applyQuaternion(qi);S.p.copy(W.C).add(a);turn(qi);S.mode=2;S.on=null;pl.x=pl.z=0;pl.y=SPACE}
function touch(){if(W===STAR){F.puff(pl.x,pl.y+.2,pl.z,{n:60,v:9,flat:1,dir:[0,3,0],r:.5,life:1.6,size:.5,grow:1.5,c:[2.6,.9,.12],a:.6,add:1,g:-1,drag:1});F.ring(pl.x,pl.y+.15,pl.z,14,{c:[2.6,1.2,.3],life:.9});if(S.seenSun<2){S.seenSun=2;S.note='You are standing on the Sun. Nobody else could.'}return}F.puff(pl.x,pl.y+.2,pl.z,{n:46,v:5,flat:1,dir:[0,1.4,0],r:.5,life:2.6,size:.5,grow:.8,c:[.34,.33,.31],a:.34,g:3.4,drag:.12,floor:pl.y});if(S.seen<2){S.seen=2;S.note='You are on the Moon. Jump: you weigh a sixth of what you do at home.'}}
/** another realm: a place with ground, walls and gravity like home, but a light and a sky of its own. r: {name, sky, ground(x,z), step(dt,cam,L,time), say(), leave()} */
export function realm(r){if(S.mode===4&&S.realm===r)return;reset();S.mode=4;S.on=r.name;S.realm=r;offK=0}
export function reset(){if(!S.mode)return;if(S.mode===4){S.realm.leave();S.realm=null}S.mode=0;S.on=null;S.alt=0;offK=0}
/** put you there straight away: for the map and for tests */
export function goMoon(h=300){Mo.bake(9999);pl.fly=true;pl.up=pl.ride=null;S.p.copy(MC).addScaledVector(SITE,RM+h);S.mode=2;arrive(MOON);pl.vx=pl.vy=pl.vz=0;pl.pitch=-.1;S.site=null;a.copy(moonDir).negate().applyQuaternion(q);pl.yaw=pl.face=Math.atan2(a.x,-a.z)}
export function goSun(h=300,dir=d3(20,8)){pl.fly=true;pl.up=pl.ride=null;S.p.copy(SC).addScaledVector(dir,RS+h);S.mode=2;arrive(STAR);pl.vx=pl.vy=pl.vz=0;pl.pitch=-.1}
/** set you down on your feet, for those who come through a portal */
export function land(w){w==='sun'?goSun(4):goMoon(4);pl.fly=false;pl.y=ground();pl.vx=pl.vy=pl.vz=0;pl.ground=true;pl.pitch=0;S.p.copy(W.C);offK=0;if(w==='sun')S.seenSun=2;else S.seen=2;S.note=null}
/** floating at a point in space, for whoever comes back through a portal that was opened there */
export function drift(x,y,z,yaw){if(S.mode===4)reset();pl.fly=true;pl.ground=pl.swim=pl.under=false;pl.up=pl.ride=null;S.p.set(x,y,z);S.mode=2;S.on=null;S.site=null;offK=0;pl.x=pl.z=0;pl.y=SPACE;pl.vx=pl.vy=pl.vz=0;pl.pitch=0;pl.yaw=pl.face=yaw}
/** drifting free, for tests and pictures: so many metres from the Sun's ground, looking at it */
export function nearSun(h){pl.fly=true;pl.up=pl.ride=null;S.p.copy(SC).multiplyScalar((SD-RS-h)/SD);S.mode=2;S.on=null;pl.x=pl.z=0;pl.y=SPACE;pl.vx=pl.vy=pl.vz=0;a.copy(SC).normalize();pl.yaw=pl.face=Math.atan2(a.x,-a.z);pl.pitch=Math.asin(a.y)}

// ---- the picture ----
let R,scene,rt,oc,shotOf=-1,step2=0;export function init(r,s){R=r;scene=s;s.add(group)}
/** one photograph of the city from straight above, laid on the Earth when you are too high for the real one */
function photo(key){if(!rt){const n=2048;rt=new T.WebGLRenderTarget(n,n,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:4,depthTexture:new T.DepthTexture(n,n,T.UnsignedIntType)});oc=new T.OrthographicCamera(-2600,2600,2600,-2600,10,6000);oc.position.set(0,4000,0);oc.up.set(0,0,-1);oc.lookAt(0,0,0)}
  const o=[],hide=(m)=>{if(m){o.push([m,m.visible]);m.visible=false}};for(const m of scene.children)if(m!==world&&!m.isLight)hide(m);hide(sheet);for(const l of lod){o.push([l.m,l.m.visible]);l.m.visible=!l.n||l.n>0}const f=M.U.uFog.value,cu=M.U.uCut.value,hi=M.U.uHigh.value;M.U.uFog.value=M.U.uCut.value=0;M.U.uHigh.value=1;R.setRenderTarget(rt);lodK.all=true;R.render(scene,oc);lodK.all=false;R.setRenderTarget(null);M.U.uFog.value=f;M.U.uCut.value=cu;M.U.uHigh.value=hi;for(const [m,v] of o)m.visible=v;U.uDT.value=rt.texture;U.uDD.value=rt.depthTexture;U.uDk.value=1;shotOf=key}
const sunE=new T.Vector3(),sunL=new T.Vector3(),pe=new T.Vector3();let stepD=0;
/** after the camera is placed: lights, sky and scenery for this height. t: {a,b,k} time of day; L: the lights */
export function step(dt,cm,t,L,dm){cam=cm;if(S.mode===4){S.alt=pl.y;S.high=false;deck.visible=world.visible=sheet.visible=Mo.ground.visible=Su.arches.visible=false;M.U.uVeil.value=M.U.uDeck.value=U.uDeck.value=M.U.uCut.value=M.U.uHigh.value=0;dm.material=S.realm.sky;if(cam.near!==.12||cam.far!==7500){cam.near=.12;cam.far=7500}cam.updateProjectionMatrix();return S.realm.step(dt,cm,L,M.U.uTime.value)}Mo.bake(3);const k=t.k*t.k*(3-2*t.k);sunE.copy(SUN[t.a]).lerp(SUN[t.b],k).normalize();U.uSS.value.copy(sunE);SC.copy(sunE).multiplyScalar(SD);
  if(offK>0){offK=Math.max(0,offK-dt/1.6);const e=offK*offK*(3-2*offK);dq.copy(id).slerp(off,e);b.set(pl.x,pl.y+1.6,pl.z);cam.position.sub(b).applyQuaternion(dq).add(b);cam.quaternion.premultiply(dq)}
  const m=S.mode;if(m===2)pe.copy(S.p);else if(m===3){a.set(0,W.R+pl.y,0).applyQuaternion(qi);pe.copy(W.C).add(a)}else pe.set(pl.x,pl.y,pl.z);
  a.copy(cam.position);a.x-=pl.x;a.y-=pl.y;a.z-=pl.z;if(m===3)a.applyQuaternion(qi);pe.add(a);
  c.copy(pe);c.y+=RE;const alt=m<2?pe.y:c.length()-RE;S.alt=m===2?up():m===3?W.C.length():pl.y;S.toMoon=pe.distanceTo(MC)-RM;S.toSun=pe.distanceTo(SC)-RS;const sun=m===3&&W===STAR;
  const hi=alt>DECK;S.high=hi;if(hi&&(dm.material!==dome)){dm.material=dome}else if(!hi&&dm.material!==M.sky)dm.material=M.sky;
  const veil=hi||alt>900?clamp(1.15-Math.abs(alt-DECK)/260,0,1)**2:0;M.U.uVeil.value=veil;
  deck.visible=alt>420&&alt<SPACE&&m<2;U.uDeck.value=smooth(420,1100,alt);U.uFar.value=m<2?8.4:0;deck.position.x=cam.position.x;deck.position.z=cam.position.z;M.U.uDeck.value=smooth(420,1100,alt);
  world.visible=m<2;sheet.visible=!hi;Mo.ground.visible=m===3&&!sun&&pl.y<9000;
  const want=t.k>=1&&hi&&shotOf!==t.b||shotOf<0&&alt>1300;if(want&&R)photo(t.b);
  cam.near=m===3?(pl.y>300?1.5:.25):alt>260&&m<2?2:.12;cam.far=sun||m===2&&S.toSun<900000?1.4e6:m===3?16000:m===1?Math.max(9000,alt*2.2+5000):7500;
  if(!m&&alt<420){cam.updateProjectionMatrix();M.U.uCut.value=M.U.uHigh.value=0;return null}
  // light: the city's own up to the clouds, hard white sun above the air
  const s=smooth(1500,9000,m>1?1e5:alt),e=M.applyPreset(t.a,t.b,k,L);sunL.copy(sunE);if(sun)sunL.set(.25,-.35,.9).normalize();else if(m===3)sunL.applyQuaternion(q);else if(m===2)sunL.copy(SC).sub(pe).normalize();if(s>0){M.U.uSun.value.lerp(sunL,s).normalize();const lit=sun?.55:m===3?smooth(-.03,.03,sunL.y):shade(c);L.sun.intensity=lerp(L.sun.intensity,5.4*lit+.02,s);L.sun.color.setRGB(lerp(L.sun.color.r,1,s),lerp(L.sun.color.g,.96,s),lerp(L.sun.color.b,.9,s));L.hemi.intensity=lerp(L.hemi.intensity,m===3?.15:.6,s);L.hemi.color.setRGB(lerp(L.hemi.color.r,.5,s),lerp(L.hemi.color.g,.62,s),lerp(L.hemi.color.b,.9,s));if(m===3)L.hemi.groundColor.setRGB(.34,.33,.32);/* fire below and all round */const f=m>1?1-smooth(2e4,5e5,S.toSun):0;if(f>0){L.sun.color.lerp(FIRE,f);L.hemi.intensity=lerp(L.hemi.intensity,3.2,f);L.hemi.color.lerp(EMBER,f);L.hemi.groundColor.lerp(FIRE,f)}}
  M.U.uHigh.value=m<2?smooth(700,2400,alt):0;M.U.uCut.value=hi&&m<2?1:0;M.U.uFog.value*=m>1?0:1/(1+Math.max(0,alt-300)/500);
  if(hi){U.uQ.value.identity();if(m===3)U.uQ.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(qi));U.uE.value.copy(pe).multiplyScalar(.001);c.copy(pe);c.y+=RE;U.uUp.value.copy(c).normalize();U.uAlt.value=alt/1000;b.copy(MC).sub(pe);U.uMh.value=m===3&&!sun?Math.max(.0005,(b.length()-RM)/1000):(b.length()-RM)/1000;U.uMr.value.copy(b).multiplyScalar(.001);b.copy(SC).sub(pe);const l=b.length();U.uSr.value.copy(b).multiplyScalar(.001);U.uSh.value=Math.max(.0004,(l-RS)/1000);
   const A=Su.arches;A.visible=m>1&&l-RS<900000;if(A.visible){A.material.uniforms.uK.value=1-smooth(350000,900000,l-RS);if(sun)b.applyQuaternion(q);A.matrix.compose(b.add(cam.position),sun?q:id,a.set(1,1,1));A.matrixWorldNeedsUpdate=true}}else Su.arches.visible=false
  if(m===3&&!sun){Mo.ground.matrix.compose(b.set(pl.x,-RM,pl.z),q,a.set(1,1,1));Mo.ground.matrixWorldNeedsUpdate=true;a.set(0,1,0).applyQuaternion(qi);Mo.lay(a,Math.max(0,pl.y-ground()),false);prints(dt)}
  effects(dt,m,alt,cam);if(sun)embers(dt);cam.updateProjectionMatrix();if(Su.arches.visible){cam.updateMatrixWorld();Su.arches.material.uniforms.uC.value.setFromMatrixPosition(Su.arches.matrix).applyMatrix4(cam.matrixWorldInverse)}return lerp(e,1.12,s)}
const FIRE=new T.Color(1,.5,.13),EMBER=new T.Color(1,.42,.16);let em=0;
/** sparks rising off the ground of the Sun */
function embers(dt){if(pl.y>1500)return;em+=dt;while(em>.022){em-=.022;const r=()=>(Math.random()-.5)*60;F.puff(pl.x+r(),pl.y<30?ground()+.2:pl.y-12+Math.random()*16,pl.z+r(),{n:1,v:1.2,dir:[0,6+Math.random()*9,0],life:2.4,size:.10+Math.random()*.16,grow:0,c:[3.4,1.3,.2],a:.95,add:1,drag:.1})}}
/** 0 when the Earth is between you and the sun */
function shade(c){const b=c.dot(sunE);if(b>0)return 1;const d=Math.sqrt(Math.max(0,c.lengthSq()-b*b));return smooth(RE-2500,RE+500,d)}
let side=1,went=0;function prints(dt){if(!pl.ground||pl.fly){went=0;return}went+=Math.hypot(pl.vx,pl.vz)*dt;if(went<.82)return;went=0;side=-side;const y=pl.face,x=Math.cos(y)*.12*side,z=Math.sin(y)*.12*side;b.set(x,0,z);const g=ground(pl.x+x,pl.z+z);b.set(x,RM+g+.02,z).applyQuaternion(qi);const g1=ground(pl.x+x+.3,pl.z+z),g2=ground(pl.x+x,pl.z+z+.3);a.set(g-g1,.3,g-g2).normalize();dq.setFromUnitVectors(Y,a);cq.setFromAxisAngle(Y,-y).premultiply(dq).premultiply(qi);Mo.footprint(b,cq);if(Math.hypot(pl.vx,pl.vz)>4)F.puff(pl.x,pl.y+.05,pl.z,{n:5,v:1.3,dir:[-pl.vx*.05,1.2,-pl.vz*.05],r:.15,life:1.8,size:.16,grow:.5,c:[.36,.35,.33],a:.3,g:3.4,drag:.1,floor:pl.y})}
let acc=0;function effects(dt,m,alt,cam){const v=pl.speed||0;if(v<60)return;const x=pl.vx/v,y=pl.vy/v,z=pl.vz/v;acc+=dt;
  // wisps of cloud racing past
  if(m<2&&Math.abs(alt-DECK)<420&&acc>.02){acc=0;for(let i=0;i<2;i++){const r=()=>(Math.random()-.5)*46;F.puff(pl.x+x*70+r(),pl.y+y*70+r(),pl.z+z*70+r(),{n:1,v:.2,life:.7,size:16,grow:5,c:M.U.uCloud.value.toArray().map(q=>q*.8),a:.16,drag:0})}}
  // coming home: the air in front of you burns
  if(m<2&&y<-.3&&v>420){const k=smooth(420,2200,v)*smooth(1700,3200,alt)*(1-smooth(8000,9900,alt));if(k>.02){a.set(-z,0,x).normalize();b.set(x,y,z).cross(a);for(let i=0;i<26;i++){const t=Math.random()*6.283,r=.35+Math.random()*.75,X=(a.x*Math.cos(t)+b.x*Math.sin(t))*r,Q=(a.y*Math.cos(t)+b.y*Math.sin(t))*r,Z=(a.z*Math.cos(t)+b.z*Math.sin(t))*r,h=1.9-r*.9+v*dt,l=2.5+Math.random()*7-v*dt;/* drawn a frame later, when you have moved on */F.streak([pl.x+x*h+X*.4,pl.y+1+y*h+Q*.4,pl.z+z*h+Z*.4],[pl.x-x*l+X*2,pl.y+1-y*l+Q*2,pl.z-z*l+Z*2],{w:.07+Math.random()*.16,c:[2.6,.7+Math.random()*.7,.2],a:.3*k,life:.05})}}}
  // specks of dust, so that you can feel the speed where there is nothing to pass
  if(m===2||m===3&&pl.y>900){if(acc>.03){acc=0;const n=v>8000?2:1;for(let i=0;i<n;i++){const t=Math.random()*6.283,r=5+Math.random()*26,u=a.set(y,z,x).cross(b.set(x,y,z)).normalize(),w=c.set(x,y,z).cross(u);const X=pl.x+(u.x*Math.cos(t)+w.x*Math.sin(t))*r,YY=pl.y+1+(u.y*Math.cos(t)+w.y*Math.sin(t))*r,Z=pl.z+(u.z*Math.cos(t)+w.z*Math.sin(t))*r,l=clamp(v/1200,1.5,26),o=20+Math.random()*50;F.streak([X+x*o,YY+y*o,Z+z*o],[X+x*(o-l),YY+y*(o-l),Z+z*(o-l)],{w:.035,c:[.8,.9,1.2],a:.34,life:.16})}}}}
/** where you are, for the screen: name, line under it, and how far to whom */
export function say(){if(S.mode===4)return S.realm.say();const ft=m=>m*3.281,mi=m=>m/1609;if(S.mode===3){const h=pl.y-ground();if(W===STAR)return{t:'The Sun',u:h>4?h<1600?Math.round(ft(h)).toLocaleString()+' ft above the fire':Math.round(mi(h))+' miles above the fire':'10,000 °F underfoot'};return{t:'The Moon',u:h>4?h<1600?Math.round(ft(h)).toLocaleString()+' ft above the ground':Math.round(mi(h))+' miles above the ground':'Gravity one sixth of home',to:pl.y>4000||!pl.fly?null:null}}
  const h=S.alt;return{t:S.mode===2&&S.toSun<SD*.86?'On the way to the Sun':S.toMoon<DIST*.45?'On the way to the Moon':h>DECK+6000?'Space':h>DECK?'Above the clouds':'Over the city',u:h<1600?Math.round(ft(h)).toLocaleString()+' ft up':Math.round(mi(h)).toLocaleString()+' miles up'}}
/** a point to draw a marker at, in local terms: whichever of the Moon, the Sun and home you are looking towards */
export function mark(o,cam){if(!S.mode||S.mode===4||S.mode===1&&(pl.y<DECK+300||!S.free))return null;const go=(v,n,m)=>{o.copy(cam.position).addScaledVector(v,900);return n+', '+Math.max(1,Math.round(m/1609)).toLocaleString()+' miles'};
  if(S.mode===3){if(pl.y<40&&!pl.fly)return null;return go(a.copy(W.C).negate().normalize().applyQuaternion(q),'Earth',W.C.length())}
  const p=S.mode===2?S.p:c.set(pl.x,pl.y,pl.z);cam.getWorldDirection(b);let best=null,top=-2;for(const [n,C,m] of[['Moon',MC,S.toMoon],['Sun',SC,S.toSun],['Home',null,p.length()]]){if(!C&&S.mode===1)continue;C?a.copy(C).sub(p):a.copy(p).negate();a.normalize();const k=a.dot(b);if(k>top){top=k;best=[a.clone(),n,m]}}return go(...best)}
