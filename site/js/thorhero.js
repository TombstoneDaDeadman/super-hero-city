// Thor as his design sheet shows him: a sculpted body in quilted leather and iron with the sheet projected on it, a kilt that follows both legs,
// braided beard, long hair that swings, and blue light in his eyes and in the wheel on his belt.
import * as T from 'three';
import {patch} from './shaders.js';
import {pic,geo,rig,skinned,skin} from './powerhero.js';
import {fig} from './player.js';
import {Tail,curve} from './magichero.js';
const MAP=`vec2 fr=vec2(179.-abs(vB.x)/uK,728.-vB.y/uK);float fx=179.-vB.x/uK,bx=1166.+vB.x/uK,mx=1166.-abs(vB.x)/uK,sx=848.-vB.z/uK;vec3 a=abs(vBn);float hx=max(length(vBn.xz),1e-4);float cs=clamp(a.x/hx,0.,1.),cz=vBn.z/hx;`;
// a cut-out of one of the pictures: texture, picture size, place of the cut-out, its first pixel on the sheet, enlargement
export const CUT=`vec3 cut(sampler2D t,vec2 size,float x0,float w,vec2 o,float k,vec2 p){vec2 q=(p-o)*k;return texture2D(t,vec2((x0+clamp(q.x,2.,w-2.))/size.x,clamp(q.y/size.y,.002,.998))).rgb;}`;
const QUILT=`vec3 quilt(vec2 p){vec2 q=vec2(p.x/15.2+p.y/17.,p.x/15.2-p.y/17.);vec2 f=abs(q-floor(q+.5));float d=min(f.x,f.y);vec3 c=vec3(.052,.056,.055)*mix(.22,1.,smoothstep(.0,.13,d))*(.75+.6*fract(q.x)*(1.-fract(q.y)));return mix(vec3(.26),c,smoothstep(.09,.13,length(f)));}`;
// iron is told from leather and skin by having no colour of its own
export const IRON=`vec3 V=normalize(cameraPosition-vWP);float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));float fe=iron*(1.-smoothstep(.16,.36,(hi-lo)/(hi+.004)))*smoothstep(.022,.075,hi);gR=mix(.62,.34,fe);gM=.62*fe;c*=1.+.35*fe;gE+=envCol(reflect(-V,normalize(vWN)),.32)*c*fe*.95;`;
export const END=`float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),3.);gE+=c*(.34*uMid+.14*uNight)+(c*.6+vec3(.005,.006,.008))*rim*(.3+.6*uMid)+vec3(.10,.35,.9)*rim*uChg*.35;diffuseColor.rgb=c;`;
const body={...skin,vc:skin.vc.replace('abs(position.x)>.304','abs(position.x)>(position.y<.818?.26:.3035)'),fd:'uniform sampler2D uL,uB,uSk,uSp;uniform float uK,uChg;flat varying float vK;varying vec3 vB,vBn;'+CUT+QUILT,
 fc:MAP+`int k=int(vK+.5);vec3 c;float iron=1.,ru=0.;const vec2 sL=vec2(1824.,2000.),sB=vec2(1600.,1220.),sK=vec2(2176.,768.),sP=vec2(1872.,660.);
 if(k==0||k==5){vec2 q=k==5&&abs(vB.x)<.09?vec2(fx,fr.y):vec2(fx,fr.y);c=cz>0.?cut(uB,sB,800.,800.,vec2(1086.,130.),5.,vec2(bx,fr.y)):cut(uB,sB,0.,800.,vec2(100.,130.),5.,q);
  if(k==0){vec3 s=quilt(vec2(sx,fr.y));if(fr.y>292.)s=vec3(.075,.040,.024)*(.75+.5*vn(vec2(sx*.5,fr.y*1.3)));c=mix(c,s,smoothstep(.84,.95,cs));if(fr.y<147.)c=vec3(.30,.13,.075);}
  else c=mix(c,vec3(.16),smoothstep(.55,.9,cs)*.8);
  ru=cz<0.?smoothstep(.02,.12,c.b-c.r*1.25)*(1.-smoothstep(21.,23.,length(vec2(fx,fr.y)-vec2(179.,329.)))):0.;}
 else if(k==7){vec3 f=cz>0.?cut(uSk,sK,1376.,800.,vec2(1066.,345.),4.,vec2(bx,fr.y)):cut(uSk,sK,0.,800.,vec2(80.,345.),4.,vec2(fx,fr.y)),s=cut(uSk,sK,800.,576.,vec2(772.,345.),4.,vec2(sx,fr.y));c=mix(f,s,smoothstep(.66,.82,cs));
  if(gl_FrontFacing==false)c*=.4;}
 else if(k==8){vec3 f=cz>0.?cut(uSp,sP,1344.,528.,vec2(1034.,138.),6.,vec2(mx,fr.y)):cut(uSp,sP,0.,528.,vec2(52.,138.),6.,fr),s=cut(uSp,sP,528.,816.,vec2(764.,138.),6.,vec2(sx,fr.y));c=mix(f,s,vBn.x*vB.x<0.?0.:smoothstep(.50,.78,cs));}
 else{vec3 f=cz>0.?cut(uL,sL,1200.,624.,vec2(1012.,232.),4.,vec2(mx,fr.y)):cut(uL,sL,0.,624.,vec2(24.,232.),4.,fr),s=cut(uL,sL,624.,576.,vec2(774.,232.),4.,vec2(sx,fr.y));
  float ws=smoothstep(.62,.80,cs);/* the inner side of a limb is not on the sheet */if(vBn.x*vB.x<0.)ws*=k==4?1.:0.;c=mix(f,s,ws);if(k==4&&vB.y<.034)c=vec3(.035,.026,.020);if(k==1)iron=0.;}
 `+IRON+`gE+=mix(c,vec3(.05,.42,1.),.45)*ru*(1.1+2.4*uNight+3.*uChg);if(k==1){gR=.5;gE+=c*vec3(1.,.42,.24)*(.03*uDay+.05*uMid);}
 `+END};
const head={...skin,fd:'uniform sampler2D uT;uniform float uK,uChg;flat varying float vK;varying vec3 vB,vBn;'+CUT,
 fc:MAP+`int k=int(vK+.5);const vec2 sH=vec2(1750.,1554.);vec3 f=cut(uT,sH,0.,854.,vec2(118.,32.),7.,vec2(fx,fr.y)),s=cut(uT,sH,854.,896.,vec2(796.,32.),7.,vec2(sx,fr.y)),pn=k==0?vec3(.42,.21,.135):vec3(.26,.062,.020)*(.6+.8*vn(vec2(vB.x*520.,vB.y*60.)));
 float ws=k==2?(fr.y>158.&&abs(fx-179.)<16.?smoothstep(.90,.985,cs):smoothstep(.70,.88,cs)):smoothstep(.62,.86,cs);vec3 c=mix(f,s,ws);c=mix(c,pn,smoothstep(.0,.35,cz)*(1.-ws));if(k!=0&&fr.y>120.&&sx<846.)c=pn;if(k==0&&fr.y>128.&&sx<862.)c=pn*.7;
 /* what is grey here is armour from behind the beard, except the silver rings */if(k==2){vec2 r=vec2(abs(fx-179.),fr.y);float ring=max(step(r.x,14.)*step(196.,r.y)*step(r.y,212.),step(15.,r.x)*step(184.,r.y)*step(r.y,199.));float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));c=mix(c,ring>.5?vec3(.17,.16,.15):pn,(1.-smoothstep(.40,.62,(hi-lo)/(hi+.004)))*step(118.,fr.y)*(ring>.5?step(.75,cs):1.));gM=ring*.5;}
 vec3 V=normalize(cameraPosition-vWP);gR=k==0?.5:.6;vec2 e=vec2(abs(fx-178.6)-14.2,fr.y-95.6);float ey=cz<0.&&k==0?(1.-smoothstep(1.4,3.6,length(e*vec2(.62,1.25)))):0.;
 gE+=c*vec3(1.,.42,.24)*(.03*uDay+.05*uMid)+c*(.16*uMid+.05*uNight);gE+=vec3(.16,.62,1.)*ey*(.35+.9*uNight+2.6*uChg);
 float rim=pow(clamp(1.-dot(normalize(vWN),V),0.,1.),3.);gE+=c*rim*.25*uMid+vec3(.10,.35,.9)*rim*uChg*.35;diffuseColor.rgb=c;`};
const mane=t=>patch(new T.MeshStandardMaterial(),'thMane',{uniforms:{uT:{value:t}},vd:'attribute vec2 aU;attribute float aW;varying vec2 vU;varying float vW;',vc:'vU=aU;vW=aW;',fd:'uniform sampler2D uT;varying vec2 vU;varying float vW;',
 fc:`vec2 q=vec2(1166.+cos(vU.x*6.28318)*min(vW*.96,46.)-1108.,72.+vU.y*132.-36.)*5.;vec3 c=texture2D(uT,clamp(q/vec2(580.,890.),.004,.996)).rgb;float sd=smoothstep(.80,.97,abs(cos(vU.x*6.28318)));float st=.55+.6*vn(vec2(vU.x*70.,vU.y*5.))*(.7+.7*vn(vec2(vU.x*190.,vU.y*9.)));c=mix(c,vec3(.30,.075,.024)*st,sd*.85);vec3 V=normalize(cameraPosition-vWP);float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),2.5);gR=.55;gE+=c*(.18*uMid+.06*uNight)+c*rim*(.25+.5*uMid);diffuseColor.rgb=c;`});
// how far behind the spine the hair has to stay, by height above the hips
const BACK=[[.20,.24],[.52,.245],[.60,.225],[.68,.17],[.76,.135],[.86,.125]];
export class Mane extends Tail{step(dt){if(dt>1e-4)super.step(dt);this.mesh.position.copy(this.o3||fig.position)}}
/** build him; the same {root,J} as the stand-in, plus the hair that takes the place of a cape. J.glow: how much lightning is in him, 0 to 1 */
export async function hero(){const D=await import('./thorhero-data.js'),d=D.default,[gb,gh,...t]=await Promise.all([geo(d.body),geo(d.head),...['limbs','torso','kilt','plates','head','hair'].map(n=>pic(D[n+'Pic']))]),m=d.J,{root,J,bone}=rig(m,.11,.055,.17);J.glow={value:0};
 const U={uK:{value:d.K},uGrip:J.grip,uChg:J.glow},L=[skinned(gb,patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'thBody',{...body,uniforms:{...U,uL:{value:t[0]},uB:{value:t[1]},uSk:{value:t[2]},uSp:{value:t[3]}}}),root,bone)];
 for(const n of['skinWeight','skinIndex'])gh.deleteAttribute(n);const e=new T.Mesh(gh,patch(new T.MeshStandardMaterial(),'thHead',{...head,uniforms:{...U,uGrip:{value:0},uT:{value:t[4]}}}));e.position.set(-m.hd[0],-m.hd[1],-m.hd[2]);J.head.add(e);L.push(e);
 for(const q of L)q.castShadow=q.receiveShadow=true;J.eye=[.0395,(728-95.5)*d.K-m.hd[1],(848-890)*d.K-m.hd[2]];
 return{root,J,coat:new Mane(J,m.tie,m.hd,{s:1.15,len:.39,over:.88,wall:y=>curve(BACK,y),jag:.028,mat:mane(t[5]),W:[[0,8],[.12,20],[.28,36],[.42,44],[.57,49],[.71,46],[.82,38],[.92,24],[1,6]],dep:[[0,8],[.12,10],[.28,11],[.57,11],[.82,8],[1,2]]})}}
