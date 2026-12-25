// The vigilante as Triune's comic draws him: a sculpted body in armour, the fitted top of his coat, the helmet, and the coat's skirt as cloth (coat.js).
import * as T from 'three';
import {patch} from './shaders.js';
import {pic,geo,rig,skinned,skin} from './powerhero.js';
import {Coat} from './coat.js';
// where a point of the resting body lies in the pictures (pixels of the design sheet)
const MAP=`vec2 fr=vec2(179.-abs(vB.x)/uK,728.-vB.y/uK);float sx=848.-vB.z/uK;vec3 a=abs(vBn);float hx=max(length(vBn.xz),1e-4);float cs=clamp(a.x/hx,0.,1.),cz=vBn.z/hx;vec3 V=normalize(cameraPosition-vWP);`;
const END=`float blue=smoothstep(.02,.09,c.b-c.r);c*=mix(1.4,1.1,max(blue,smoothstep(.3,.6,c.g)));gE+=c*blue*(.25+1.6*uNight);float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),3.);gE+=c*(.42*uMid+.10*uNight)+(c*.7+.012)*rim*(.35+.6*uMid);`;
const body={...skin,fd:'uniform sampler2D uT,uC;uniform float uK;flat varying float vK;varying vec3 vB,vBn;vec3 tl(float x0,float w,vec2 p){return texture2D(uT,vec2((x0+clamp(p.x,1.,w-1.))/1437.,clamp(p.y/2124.,.001,.999))).rgb;}vec3 tc(float x0,vec2 p){return texture2D(uC,vec2((x0+clamp(p.x,2.,846.))/1696.,clamp(p.y/1040.,.002,.998))).rgb;}',
 fc:MAP+`int k=int(vK+.5);float y=(fr.y-24.)*3.;vec3 c,plain=vec3(.046,.046,.047)*(.8+.4*vn(vB.xy*60.+vB.z*47.));gR=.42;
 if(k==10){c=vec3(.034,.034,.036);gR=.4;}
 else if(k==8){c=vec3(.016,.036,.17);gR=.7;}
 else if(k==9){float q=vBn.z>0.?1.:0.;c=vec3(.030,.030,.031)*(.75+.5*vn(vB.xy*31.+vB.z*23.));vec2 t=vec2(abs(vB.x)/uK,fr.y);if(vB.z>.05&&t.x<4.6&&t.y<136.&&t.y>113.)c=vec3(.03,.10,.42);gR=.46;}
 else if(k==7){vec3 f=tc(0.,vec2((179.-vB.x/uK-73.)*4.,(fr.y-104.)*4.)),b=tc(848.,vec2((1166.+vB.x/uK-1060.)*4.,(fr.y-104.)*4.));c=mix(cz>0.?b:f,plain,smoothstep(.80,.93,cs));gR=.46;}
 else{bool leg=k==2||k==3;vec3 f=cz>0.&&(!leg||fr.y>636.)?tl(975.,462.,vec2((1166.-abs(vB.x)/uK-1016.)*3.,y)):tl(0.,525.,vec2((fr.x-8.)*3.,y)),s=tl(525.,450.,vec2((sx-775.)*3.,y));float ws=k==0?0.:smoothstep(.62,.80,cs);
  if(leg&&fr.y<650.){s=plain;ws=max(smoothstep(.72,.92,cs),smoothstep(-.1,.25,cz));}if(k==0){s=plain;ws=max(smoothstep(.8,.95,cs),step(0.,cz));}c=mix(f,s,ws);
  if(k==3&&vB.y<.040)c=vec3(.022)*(fract(vB.z*30.+vB.x*9.)<.72||vB.y>.022?1.:.25);}
 `+END+`diffuseColor.rgb=c;`};
const head={vd:'varying vec3 vB,vBn;',vc:'vB=position;vBn=normal;',fd:'uniform sampler2D uT;uniform float uK;varying vec3 vB,vBn;vec3 tl(float x0,float w,vec2 p){return texture2D(uT,vec2((x0+clamp(p.x,2.,w-2.))/1928.,clamp(p.y/1040.,.002,.998))).rgb;}',
 fc:MAP+`float y=(fr.y-30.)*8.;vec3 f=tl(0.,544.,vec2((fr.x-115.)*8.,y)),s=tl(544.,840.,vec2((sx-800.)*8.,y)),b=tl(1384.,544.,vec2((1166.-abs(vB.x)/uK-1118.)*8.,y));float ws=smoothstep(.70,.86,cs)*smoothstep(.012,.022,abs(vB.x));vec3 c=mix(cz>0.?b:f,s,ws);
 if(fr.y>108.&&(fr.y-108.)>(sx-836.)*.80+1.5)c=vec3(.018);float eye=smoothstep(.55,.9,min(c.r,min(c.g,c.b)))*step(vB.z,-.05);gR=.36;`+END+`gE+=eye*vec3(1.5,1.75,2.3)*(1.+.8*uNight);diffuseColor.rgb=c;`};
/** build him; the same {root,J} as the stand-in, plus the coat that takes the place of a cape */
export async function hero(gun){const D=await import('./vigilhero-data.js'),d=D.default,[gb,gh,tb,tc,th]=await Promise.all([geo(d.body),geo(d.head),pic(D.bodyPic),pic(D.coatPic),pic(D.headPic)]),{root,J,bone}=rig(d.J),U={uK:{value:d.K},uGrip:J.grip};
 const sm=skinned(gb,patch(new T.MeshStandardMaterial(),'vgBody',{...body,uniforms:{...U,uT:{value:tb},uC:{value:tc}}}),root,bone),h=new T.Mesh(gh,patch(new T.MeshStandardMaterial(),'vgHead',{...head,uniforms:{...U,uT:{value:th}}}));h.position.set(-d.J.hd[0],-d.J.hd[1],-d.J.hd[2]);J.head.add(h);for(const e of[sm,h])e.castShadow=e.receiveShadow=true;
 /* the two clasps: a blue strap and a silver ring */
 const met=(q,m,r)=>patch(new T.MeshStandardMaterial(),'vgM'+q,{fc:`vec3 V=normalize(vWP-cameraPosition);vec3 c=${m};gM=${r};gR=.3;gE+=envCol(reflect(V,normalize(vWN)),.3)*c*.8;diffuseColor.rgb=c;`}),sil=met(0,'vec3(.6,.62,.64)','.85'),blu=met(1,'vec3(.03,.10,.40)','.3');
 for(const [p,z,k] of[[d.J.c1,-.05,1.1],[d.J.c2,.35,.85]]){const g=new T.Group();g.position.set(p[0],p[1]-.98,p[2]-(z<0?.036:.006));g.rotation.z=z;g.scale.setScalar(k);const a=new T.Mesh(new T.BoxGeometry(.036,.015,.007),blu),b=new T.Mesh(new T.TorusGeometry(.012,.0028,8,24),sil),e=new T.Mesh(new T.SphereGeometry(.0062,12,8),sil);b.scale.set(.75,1.7,1);b.position.set(-.017,.002,-.003);b.rotation.z=.35;e.position.set(.02,0,-.004);g.add(a,b,e);for(const q of[a,b,e])q.castShadow=true;J.body.add(g)}
 J.eye=[.043,(728-94.5)*d.K-d.J.hd[1],(848-890)*d.K-d.J.hd[2]];for(const a of[J.al,J.ar]){a.gun=gun();a.gun.visible=false;a.gun.position.set(a===J.ar?-.012:.012,.02,-.045);a.fore.add(a.gun)}return{root,J,coat:new Coat(J)}}
