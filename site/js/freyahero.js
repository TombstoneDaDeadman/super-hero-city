// Freya as her design sheet shows her: steel and leather over a sculpted body, shoulder plates with steel feathers, a torn red skirt that
// follows both legs, and long dark hair that swings. J.glow is how much of her golden light is in her.
import * as T from 'three';
import {patch} from './shaders.js';
import {pic,geo,rig,skinned,skin} from './powerhero.js';
import {curve} from './magichero.js';
import {CUT,IRON,END,Mane} from './thorhero.js';
const MAP=`vec2 fr=vec2(179.-abs(vB.x)/uK,728.-vB.y/uK);float fx=179.-vB.x/uK,bx=1165.+vB.x/uK,mx=1165.-abs(vB.x)/uK,sx=848.-vB.z/uK;vec3 a=abs(vBn);float hx=max(length(vBn.xz),1e-4);float cs=clamp(a.x/hx,0.,1.),cz=vBn.z/hx;`;
// her hands are smaller and sit elsewhere than the powerhouse's, so the fingers fold at other places
const HAND=q=>q.replace('abs(position.x)>.304','abs(position.x)>(position.y<.831?.255:.297)').replace('position.y<.892','position.y<.897').replace('smoothstep(.822,.836','smoothstep(.834,.847').replace('vec2(.336,.830)','vec2(.3263,.8414)').replace('smoothstep(.874,.890','smoothstep(.881,.8954').replace('vec2(.344,.880)','vec2(.3335,.8864)');
const GOLD=e=>e.replace('vec3(.10,.35,.9)','vec3(1.,.62,.16)');
const body={...skin,vc:HAND(skin.vc),fd:'uniform sampler2D uL,uB,uSk,uSp;uniform float uK,uChg;flat varying float vK;varying vec3 vB,vBn;'+CUT,
 fc:MAP+`int k=int(vK+.5);vec3 c;float iron=1.;const vec2 sL=vec2(1824.,2104.),sB=vec2(1600.,1220.),sK=vec2(2176.,928.),sP=vec2(1820.,658.);
 if(k==0){c=cz>0.?cut(uB,sB,800.,800.,vec2(1086.,130.),5.,vec2(bx,fr.y)):cut(uB,sB,0.,800.,vec2(100.,130.),5.,vec2(fx,fr.y));float o=abs(fx-179.);
  vec3 s=fr.y<268.?mix(vec3(.10,.055,.036),vec3(.17,.175,.17),smoothstep(222.,240.,fr.y))*(.8+.4*vn(vec2(sx*.4,fr.y*.5))):vec3(.082,.043,.026)*(.7+.6*vn(vec2(sx*.5,fr.y*1.3)));c=mix(c,s,smoothstep(.86,.96,cs));
  if(fr.y<176.&&cz<0.&&o<mix(17.,30.,smoothstep(146.,176.,fr.y)))iron=0.;if(cz>0.&&fr.y>334.)c=vec3(.30,.30,.29);if(iron<.5){gR=.5;}}
 else if(k==7){vec3 f=cz>0.?cut(uSk,sK,1376.,800.,vec2(1066.,325.),4.,vec2(bx,fr.y)):cut(uSk,sK,0.,800.,vec2(80.,325.),4.,vec2(fx,fr.y)),s=cut(uSk,sK,800.,576.,vec2(772.,325.),4.,vec2(sx,fr.y));c=mix(f,s,smoothstep(.66,.82,cs));c*=vec3(1.05,.92,.92);
  if(gl_FrontFacing==false)c*=.4;}
 else if(k==8){vec3 f=cz>0.?cut(uSp,sP,1260.,560.,vec2(1052.,142.),7.,vec2(mx,fr.y)):cut(uSp,sP,0.,560.,vec2(66.,142.),7.,fr),s=cut(uSp,sP,560.,700.,vec2(780.,142.),7.,vec2(sx,fr.y));c=mix(f,s,vBn.x*vB.x<0.?0.:smoothstep(.50,.78,cs));if(a.y>.8&&fr.y<175.)c=mix(c,vec3(.24,.245,.24),.5);}
 else{vec3 f=cz>0.?cut(uL,sL,1200.,624.,vec2(1012.,206.),4.,vec2(mx,fr.y)):cut(uL,sL,0.,624.,vec2(24.,206.),4.,fr),s=cut(uL,sL,624.,576.,vec2(774.,206.),4.,vec2(sx,fr.y));
  float ws=smoothstep(.62,.80,cs);if(vBn.x*vB.x<0.)ws*=k==4?1.:0.;c=mix(f,s,ws);if(k==4&&vB.y<.026)c=vec3(.035,.026,.020);if(k==3&&fr.y<476.)c=vec3(.048,.033,.023)*(.75+.5*vn(vB.xy*70.+vB.z*50.));if(k==4)iron=1.-smoothstep(694.,700.,fr.y);if(k==1){iron=0.;if(fr.y<222.)c=vec3(.40,.20,.125);}}
 `+IRON+`if(iron<.5){gR=.5;gE+=c*vec3(1.,.42,.24)*(.03*uDay+.05*uMid);}`+GOLD(END)};
const head={...skin,fd:'uniform sampler2D uT;uniform float uK,uChg;flat varying float vK;varying vec3 vB,vBn;'+CUT,
 fc:MAP+`int k=int(vK+.5);const vec2 sH=vec2(1968.,1376.);vec3 f=cut(uT,sH,0.,976.,vec2(118.,34.),8.,vec2(fx,fr.y)),s=cut(uT,sH,976.,992.,vec2(784.,34.),8.,vec2(sx,fr.y)),hr=vec3(.060,.034,.022)*(.5+.6*vn(vec2(vB.x*300.+vB.z*170.,vB.y*26.))+.5*vn(vec2(vB.x*700.-vB.z*500.,vB.y*50.)));
 float ws=k==0?smoothstep(.66,.88,cs):smoothstep(.58,.84,cs);vec3 c=mix(f,s,ws);
 if(k==1){c=mix(c,hr,smoothstep(-.1,.35,cz)*(1.-ws));if(fr.y>94.)c=mix(c,hr,.8);c=mix(c,hr,max(smoothstep(.10,.17,max(c.r,max(c.g,c.b))),smoothstep(.035,.07,c.r-c.b)));}
 else if(k==2){float lo=min(c.r,min(c.g,c.b));c=mix(c,hr,max(smoothstep(.055,.11,lo),max(.55+ws*.35,step(0.,cz))))*1.1;}
 else{vec3 pn=vec3(.40,.20,.125);if(fr.y>141.){float o=abs(fx-179.);c=mix(pn,f,(1.-smoothstep(16.,21.,o))*step(cz,0.)*(1.-smoothstep(.55,.8,cs))*(1.-smoothstep(170.,176.,fr.y)));}else if(cz>0.)c=mix(c,pn,smoothstep(.0,.35,cz)*(1.-ws));float hi=max(c.r,max(c.g,c.b));if(sx<858.&&fr.y<92.)c=hr;}
 vec3 V=normalize(cameraPosition-vWP);gR=k==0?.48:.55;vec2 e=vec2(abs(fx-179.2)-15.,fr.y-99.);float ey=cz<0.&&k==0?(1.-smoothstep(1.4,3.4,length(e*vec2(.62,1.25)))):0.;
 gE+=c*vec3(1.,.45,.28)*(k==0?1.:.4)*(.03*uDay+.05*uMid)+c*(.16*uMid+.05*uNight);gE+=vec3(1.,.66,.18)*ey*2.2*uChg;
 float rim=pow(clamp(1.-dot(normalize(vWN),V),0.,1.),3.);gE+=c*rim*.25*uMid+vec3(1.,.62,.16)*rim*uChg*.35;diffuseColor.rgb=c;`};
const mane=t=>patch(new T.MeshStandardMaterial(),'thHair',{uniforms:{uT:{value:t}},vd:'attribute vec2 aU;attribute float aW;varying vec2 vU;varying float vW;',vc:'vU=aU;vW=aW;',fd:'uniform sampler2D uT;varying vec2 vU;varying float vW;',
 fc:`vec2 q=vec2(1165.+cos(vU.x*6.28318)*min(vW*.92,39.)-1108.,80.+vU.y*156.-40.)*6.;vec3 c=texture2D(uT,clamp(q/vec2(696.,1224.),.004,.996)).rgb;float sd=smoothstep(.80,.97,abs(cos(vU.x*6.28318)));float st=.55+.6*vn(vec2(vU.x*70.,vU.y*5.))*(.7+.7*vn(vec2(vU.x*190.,vU.y*9.)));c=mix(c,vec3(.060,.034,.022)*st,sd*.85);vec3 V=normalize(cameraPosition-vWP);float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),2.5);gR=.5;gE+=c*(.18*uMid+.06*uNight)+c*rim*(.35+.6*uMid);diffuseColor.rgb=c;`});
// how far behind the spine the hair has to stay, by height above the hips
const BACK=[[.20,.17],[.40,.17],[.52,.165],[.60,.15],[.68,.135],[.76,.128],[.86,.122]];
/** build her; the same {root,J} as the stand-in, plus the hair that takes the place of a cape */
export async function hero(){const D=await import('./freyahero-data.js'),d=D.default,[gb,gh,...t]=await Promise.all([geo(d.body),geo(d.head),...['limbs','torso','kilt','plates','head','hair'].map(n=>pic(D[n+'Pic']))]),m=d.J,{root,J,bone}=rig(m,.13,.05,.12);J.glow={value:0};
 const U={uK:{value:d.K},uGrip:J.grip,uChg:J.glow},L=[skinned(gb,patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'thFreya',{...body,uniforms:{...U,uL:{value:t[0]},uB:{value:t[1]},uSk:{value:t[2]},uSp:{value:t[3]}}}),root,bone)];
 for(const n of['skinWeight','skinIndex'])gh.deleteAttribute(n);const e=new T.Mesh(gh,patch(new T.MeshStandardMaterial(),'thFreyaHead',{...head,uniforms:{...U,uGrip:{value:0},uT:{value:t[4]}}}));e.position.set(-m.hd[0],-m.hd[1],-m.hd[2]);J.head.add(e);L.push(e);
 for(const q of L)q.castShadow=q.receiveShadow=true;J.eye=[.0405,(728-99)*d.K-m.hd[1],(848-890)*d.K-m.hd[2]];
 return{root,J,coat:new Mane(J,m.tie,m.hd,{s:1,len:.43,over:.88,wall:y=>curve(BACK,y),jag:.03,mat:mane(t[5]),W:[[0,8],[.08,24],[.2,38],[.4,45],[.6,46],[.76,40],[.9,24],[1,7]],dep:[[0,8],[.12,11],[.3,12],[.57,12],[.82,9],[1,2]]})}}
