// Afterburn, the speedster, as Triune's design sheet draws him: a sculpted body in a charcoal suit. The stripes are worked out here for every
// pixel, so their edges stay sharp however close the camera comes; only the bare part of the face is a picture. Data from herobake/*_burn.py.
import * as T from 'three';
import {patch} from './shaders.js';
import {pic,geo,un,rig,skinned,skin} from './powerhero.js';
const LIB=`flat varying float vK;varying vec3 vB,vBn;varying vec2 vS;uniform float uK;
 float ed(float d){float w=max(fwidth(d),1e-4)*.75;return smoothstep(-w,w,d);}
 const vec3 COAL=vec3(.047,.047,.049),ORA=vec3(.86,.135,.004),WHI=vec3(.80,.79,.77);`;
// the knit of the suit up close and its sheen. Triune does not want the suit to light up (2026-12-29): only a little at night, as on the others
const CLOTH=`{float D=distance(cameraPosition,vWP),nr=1.-smoothstep(1.6,4.5,D);vec3 q=vB*1150.;float kn=(vn(q.xy+q.z*.7)-.5)*(1.-smoothstep(.25,.9,max(fwidth(q.y),fwidth(q.x)+fwidth(q.z))));c*=1.+.5*nr*kn;c*=.94+.12*vn(vB.xy*38.+vB.z*29.);
 vec3 V=normalize(cameraPosition-vWP);float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),3.);gR=mix(.56,.40,ora+whi);c*=mix(.42,1.,vS.y);
 gE+=c*(.30*uMid+.10*uNight)+(c*.5+vec3(.014))*rim*(.35+.6*uMid);gE+=ora*vec3(1.,.22,.02)*(.02+.07*uNight)+whi*.04*uNight;}`;
const body={...skin,vd:skin.vd+'attribute vec2 aS;varying vec2 vS;',vc:skin.vc+'vS=aS;',fd:LIB,fc:`
 float X=abs(vB.x)/uK,Y=728.-vB.y/uK,t=vS.x,ora=0.,whi=0.,pan=0.;int k=int(vK+.5);vec3 c=COAL;
 if(k==0){ // the great A over chest and back
  ora=ed(Y-143.8-1.30*X)*(1.-ed(Y-169.-2.2*X));whi=ed(Y-149.-1.5*X)*(1.-ed(Y-166.5-1.5*X));}
 if(k<2){ // shoulders
  float s=ed(177.+32.*pow(clamp((X-40.)/61.,0.,1.3),2.)-Y)*ed(Y-173.5+26.*(1.-exp(-max(X-25.6,0.)/20.)))*ed(X-25.6-(Y-172.)*.4);ora=max(ora*(1.-s),s);whi*=1.-s;}
 if(k==1){float e=289.+79.*pow(t,1.9),lo=1.-ed(Y-370.);whi=max(whi,ed(Y-e+4.4)*lo);float g=ed(Y-e)*lo;ora=max(ora,g);whi*=1.-g;} // gauntlets
 if(k==0||k==2){ // the stripe from the waist down the outside of the leg, on a darker panel at the hip
  float w=.20*smoothstep(312.,372.,Y)+.03*smoothstep(540.,600.,Y),b=.012+.036*smoothstep(330.,380.,Y),on=ed(Y-313.);float o=ed(w-t)*on;pan=ed(.30*sqrt(max(sin(3.1416*clamp((Y-277.)/122.,0.,1.)),0.))-t)*step(277.,Y);float h=ed(w+b-t)*on;whi=max(whi,h*(1.-o));ora=max(ora,o)*(1.-whi*(1.-o));}
 if(k==3){vec2 f=vec2(abs(vB.x)-(178.5-120.5)*uK,vB.z-19.*uK);f=vec2(f.x*.9713+f.y*.2377,-f.x*.2377+f.y*.9713);ora=max(ed((f.y+.052-vB.y*.62+.35*max(-f.x,0.))*300.),1.-ed((vB.y-.0245)*300.));c*=.86;if(vB.y<.0225&&vB.y>.0185)ora*=.55;}
 ora*=1.-whi;c=mix(c,vec3(.010,.010,.011),pan);c=mix(c,ORA,ora);c=mix(c,WHI,whi);
 `+CLOTH+`diffuseColor.rgb=c;`};
const hv={vd:'uniform float uGrip;attribute vec2 aS;flat varying float vK;varying vec3 vB,vBn;varying vec2 vS;',vc:'vB=position;vBn=normal;vK=0.;vS=aS;'};
const head={...hv,fd:LIB+'uniform sampler2D uT;uniform vec3 uPiv;uniform float uHs;',fc:`
 float w=(vS.x-.5)*12.,ora=0.,whi=0.;vec3 h=uPiv+(vB-uPiv)/uHs;float skn=1.-ed(w);vec3 c=COAL*mix(1.,.35,1.-smoothstep(0.,1.5,abs(w-.7)));
 if(skn<.99){`+CLOTH+`}
 vec3 f=texture2D(uT,vec2((h.x/uK+32.)/64.,(728.-h.y/uK-58.)/88.)).rgb*mix(.62,1.,vS.y)*mix(.7,1.,smoothstep(0.,2.5,-w)),V=normalize(cameraPosition-vWP);float rim=pow(clamp(1.-dot(normalize(vWN),V),0.,1.),3.);
 vec3 fe=f*vec3(1.,.42,.24)*(.035*uDay+.05*uMid)+f*(.16*uMid+.05*uNight)+f*rim*.25*uMid;gE=mix(gE,fe,skn);gR=mix(gR,.47,skn);gN*=1.-skn;diffuseColor.rgb=mix(c,f,skn);`};
const goggle={...hv,fd:LIB,fc:`
 float a=vS.x*3.1416,m=vS.y*16.,lens=ed(m-2.3)*(1.-ed((a-1.06)*20.)),arm=ed((a-1.24)*20.)*ed(m-.55);vec3 N=normalize(vWN),V=normalize(vWP-cameraPosition),R=reflect(V,N);float F=.10+.9*pow(clamp(1.-abs(dot(V,N)),0.,1.),4.),up=smoothstep(1.67,1.735,vB.y);
 vec3 c=mix(vec3(.012),ORA,arm),l=mix(vec3(.80,.09,.002),vec3(1.,.26,.006),up);c=mix(c,l*.55,lens);gR=mix(.38,.12,lens);gM=.55*lens;
 gE+=lens*(envCol(R,.6)*mix(l*1.1,vec3(1.,.8,.55),F)*.62+l*(.22+.16*uNight+.10*uMid))+(1.-lens)*envCol(R,.6)*F*.18+arm*vec3(1.,.22,.02)*(.03+.08*uNight);diffuseColor.rgb=c;`};
const two=async(g,d)=>{g.setAttribute('aS',new T.BufferAttribute(await un(d.s,Uint8Array),2,true));return g};
/** build him; the same {root,J} as the stand-in */
export async function hero(){const D=await import('./burnhero-data.js'),d=D.default,m=d.J,[gb,gh,gg,tf]=await Promise.all([geo(d.body).then(g=>two(g,d.body)),geo(d.head).then(g=>two(g,d.head)),geo(d.goggle).then(g=>two(g,d.goggle)),pic(D.facePic)]),{root,J,bone}=rig(m,.13,.045);
 const U={uK:{value:d.K},uGrip:J.grip},M=(k,o,u)=>patch(new T.MeshStandardMaterial(),k,{...o,uniforms:{...U,...u}}),L=[skinned(gb,M('bnBody',body),root,bone)];
 for(const q of[new T.Mesh(gh,M('bnHead',head,{uT:{value:tf},uPiv:{value:new T.Vector3(...d.piv)},uHs:{value:d.hs}})),new T.Mesh(gg,M('bnGoggle',goggle))]){q.position.set(-m.hd[0],-m.hd[1],-m.hd[2]);J.head.add(q);L.push(q)}
 for(const e of L)e.castShadow=e.receiveShadow=true;const at=(y,z)=>[d.piv[1]+((728-y)*d.K-d.piv[1])*d.hs-m.hd[1],d.piv[2]+((848-z)*d.K-d.piv[2])*d.hs-m.hd[2]];J.eye=[.034,...at(93.5,886)];return{root,J}}
