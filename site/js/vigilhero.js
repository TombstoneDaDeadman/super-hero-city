// The vigilante as Triune's comic draws him: a sculpted body in armour, the fitted top of his coat, the helmet, and the coat's skirt as cloth (coat.js).
import * as T from 'three';
import {patch} from './shaders.js';
import {pic,geo,rig,skinned,skin} from './powerhero.js';
import {Coat,cuts} from './coat.js';
// where a point of the resting body lies in the pictures (pixels of the design sheet)
const MAP=`vec2 fr=vec2(179.-abs(vB.x)/uK,728.-vB.y/uK);float sx=848.-vB.z/uK;vec3 a=abs(vBn);float hx=max(length(vBn.xz),1e-4);float cs=clamp(a.x/hx,0.,1.),cz=vBn.z/hx;vec3 V=normalize(cameraPosition-vWP);`;
const END=`float blue=smoothstep(.02,.09,c.b-c.r);c*=mix(1.4,1.1,max(blue,smoothstep(.3,.6,c.g)));gE+=c*blue*(.25+1.6*uNight);float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),3.);gE+=c*(.42*uMid+.10*uNight)+(c*.7+.012)*rim*(.35+.6*uMid);`;
/* the other suits: the same sheet without its blue, black or white, with the marks of the new design drawn where they lie on the body */
const SUIT=`float l=dot(c,vec3(.333));l=min(l,.09);float ek=1.;if(uLook>2.5){c=vec3(.62,.63,.66)*mix(.36,1.,smoothstep(.0028,.017,l))*(.90+.10*smoothstep(.012,.05,l));ek=.16;}else c=vec3(.99,.99,1.02)*l*.72;`;
const MARK=`float ac=0.,sh=1.;
 if(k==4){float lim=236.6-.42*(fr.x-66.)-max(abs(sx-824.)-13.,0.)*.7;ac=smoothstep(.5,-.1,fr.y-lim);if(ac<1.)c*=mix(.25,1.,ac);sh=clamp(l*15.,.30,1.1);}
 if(k0==11||k0==12)ac=1.;
 if(k==9&&vB.z>.05&&abs(vB.x)/uK<4.6&&fr.y<137.&&fr.y>113.)ac=1.;
 if(k==1&&vBn.x*vB.x>0.&&fr.y>296.&&fr.y<372.){/* the plate on the forearm */vec2 q=vec2(sx-831.,fr.y-305.);float t=dot(q,vec2(.235,.972)),u=dot(q,vec2(.972,-.235)),R=mix(18.,12.5,smoothstep(15.,19.,t)),L=-6.5;R=mix(R,3.,smoothstep(47.,50.,t));R-=max(0.,5.-t)*1.1;L=mix(L,-7.4,smoothstep(47.,52.,t))+max(0.,4.-t)*.8;float d=max(max(u-R,L-u),max(-t,t-60.));d=max(d,(.06-cs)*30.);
  if(d<3.){sh=smoothstep(3.2,1.6,d);if(d<0.){ac=1.;sh=mix(.5,1.,smoothstep(0.,-1.6,d));}else c*=mix(.25,1.,smoothstep(.2,2.6,d));if(uLook>2.5&&d<0.)sh*=1.;}}
 if((k==2||k==3)&&cz<.15&&fr.y>488.&&fr.y<650.){vec2 q=vec2(fr.x-126.,fr.y-524.);float w=max(abs(q.x)+.30*abs(q.y)-19.,abs(q.y)-27.),d=abs(w)-1.35;if(uLook>1.5&&uLook<2.5){vec2 v=vec2(abs(fr.x-122.),fr.y-572.);d=min(d,max(abs(v.x+v.y)*.707-1.1,max(v.x-15.,-v.x)));if(fr.y>570.)d=min(d,abs(fr.x-122.+(fr.y-570.)*.018)-1.25);}float aa=max(fwidth(fr.y),.15);if(d<1.3)c*=.4;ac=max(ac,1.-smoothstep(-aa,aa,d));}
 if(ac>0.){vec3 q=uAcc*sh;if(uLook>2.5)q=vec3(.70,.71,.74)*mix(.6,1.,sh);c=mix(c,q,ac);if(uLook>1.5&&uLook<2.5){gM=.55*ac;gR=.36;gE+=ac*envCol(reflect(-V,normalize(vWN)),.35)*uAcc*sh*1.1;}else gR=mix(gR,.36,ac);}`;
const END2=`{float rim=pow(clamp(1.-abs(dot(normalize(vWN),V)),0.,1.),3.);gE+=ek*(c*(.42*uMid+.10*uNight)+(c*.7+.012)*rim*(.35+.6*uMid));}`;
const LK='uniform float uLook;uniform vec3 uAcc;';
const body={...skin,fd:LK+'uniform sampler2D uT,uC;uniform float uK;flat varying float vK;varying vec3 vB,vBn;vec3 tl(float x0,float w,vec2 p){return texture2D(uT,vec2((x0+clamp(p.x,1.,w-1.))/1437.,clamp(p.y/2124.,.001,.999))).rgb;}vec3 tc(float x0,vec2 p){return texture2D(uC,vec2((x0+clamp(p.x,2.,846.))/1696.,clamp(p.y/1040.,.002,.998))).rgb;}',
 fc:MAP+`int k0=int(vK+.5),k=k0==11?9:k0==12?10:k0;float y=(fr.y-24.)*3.;vec3 c,plain=vec3(.046,.046,.047)*(.8+.4*vn(vB.xy*60.+vB.z*47.));gR=.42;
 if(k==10){c=vec3(.034,.034,.036);gR=.4;}
 else if(k==8){c=vec3(.016,.036,.17);gR=.7;}
 else if(k==9){float q=vBn.z>0.?1.:0.;c=vec3(.030,.030,.031)*(.75+.5*vn(vB.xy*31.+vB.z*23.));vec2 t=vec2(abs(vB.x)/uK,fr.y);if(vB.z>.05&&t.x<4.6&&t.y<136.&&t.y>113.)c=vec3(.03,.10,.42);gR=.46;}
 else if(k==7){vec3 f=tc(0.,vec2((179.-vB.x/uK-73.)*4.,(fr.y-104.)*4.)),b=tc(848.,vec2((1166.+vB.x/uK-1060.)*4.,(fr.y-104.)*4.));c=mix(cz>0.?b:f,plain,smoothstep(.80,.93,cs));gR=.46;}
 else{bool leg=k==2||k==3;vec3 f=cz>0.&&(!leg||fr.y>636.)?tl(975.,462.,vec2((1166.-abs(vB.x)/uK-1016.)*3.,y)):tl(0.,525.,vec2((fr.x-8.)*3.,y)),s=tl(525.,450.,vec2((sx-775.)*3.,y));float ws=k==0?0.:smoothstep(.62,.80,cs);
  if(leg&&fr.y<650.){s=plain;ws=max(smoothstep(.72,.92,cs),smoothstep(-.1,.25,cz));}if(k==0){s=plain;ws=max(smoothstep(.8,.95,cs),step(0.,cz));}c=mix(f,s,ws);
  if(k==3&&vB.y<.040)c=vec3(.022)*(fract(vB.z*30.+vB.x*9.)<.72||vB.y>.022?1.:.25);}
 if(uLook>.5){`+SUIT+`if(k==8)c=uLook>2.5?vec3(.42,.43,.46):uLook<1.5?uAcc*.34:vec3(.014);`+MARK+END2+`}else{`+END+`}diffuseColor.rgb=c;`};
const head={vd:'varying vec3 vB,vBn;',vc:'vB=position;vBn=normal;',fd:LK+'uniform sampler2D uT;uniform float uK;varying vec3 vB,vBn;vec3 tl(float x0,float w,vec2 p){return texture2D(uT,vec2((x0+clamp(p.x,2.,w-2.))/1928.,clamp(p.y/1040.,.002,.998))).rgb;}',
 fc:MAP+`float y=(fr.y-30.)*8.;vec3 f=tl(0.,544.,vec2((fr.x-115.)*8.,y)),s=tl(544.,840.,vec2((sx-800.)*8.,y)),b=tl(1384.,544.,vec2((1166.-abs(vB.x)/uK-1118.)*8.,y));float ws=smoothstep(.70,.86,cs)*smoothstep(.012,.022,abs(vB.x));vec3 c=mix(cz>0.?b:f,s,ws);
 if(fr.y>108.&&(fr.y-108.)>(sx-836.)*.80+1.5)c=vec3(.018);float eye=smoothstep(.55,.9,min(c.r,min(c.g,c.b)))*step(vB.z,-.05);gR=.36;if(uLook>.5){/* the seams over the crown */float cr=abs(abs(vB.x)/uK-17.1);if(fr.y<52.&&cz>-.9)c*=mix(.2,1.,smoothstep(.35,.8,cr));float ey=eye;`+SUIT+END2+`c=mix(c,vec3(1.),ey);}else{`+END+`}gE+=eye*vec3(1.5,1.75,2.3)*(1.+.8*uNight);diffuseColor.rgb=c;`};
/** his suits: name, colour of the marks (linear light), metal of the clasps. The first is the one of the first design sheet */
export const SUITS=[{id:'blue',name:'Black and blue',acc:[.03,.10,.42]},{id:'red',name:'Black and red',acc:[.235,.021,.026],met:[.62,.63,.65]},{id:'gold',name:'Black and gold',acc:[.40,.245,.085],met:[.62,.40,.13]},{id:'white',name:'All white',acc:[.70,.71,.74],met:[.74,.75,.78]}];
let stuff=null;/* shapes and pictures are the same for all who wear them: him, and the suits in the glass cases */
const load=()=>stuff||=(async()=>{const [D,E]=await Promise.all([import('./vigilhero-data.js'),import('./vigilhood-data.js')]),d=D.default,[gb,gh,g2,tb,tc,th,t2]=await Promise.all([geo(d.body),geo(d.head),geo(E.default),pic(D.bodyPic),pic(D.coatPic),pic(D.headPic),pic(E.hoodPic)]);
 /* the bake wrote the collar (two sides of 12x64 outside, 12x64 inside, 6x64 rim, 128 end) and then four cords: two down the open edge, two round the armholes. The rim and the open edge get numbers of their own */const K=gb.attributes.aK.array,n=K.length,cord=n-2688,col=cord-4096;for(const s of[0,2048])for(let i=col+s+1536;i<col+s+2048;i++)K[i]=11;for(let i=cord;i<cord+1152;i++)K[i]=12;return{d,gb,gh,g2,tb,tc,th,t2}})();
/** build him; the same {root,J} as the stand-in, plus the coat that takes the place of a cape. f.dress(i) puts another suit on him */
export async function hero(gun,suit=worn()){const {d,gb,gh,g2,tb,tc,th,t2}=await load(),{root,J,bone}=rig(d.J),L={uLook:{value:0},uAcc:{value:new T.Vector3()}},U={uK:{value:d.K},uGrip:J.grip,...L},A=(g,m,p)=>{const e=new T.Mesh(g,m);e.position.set(...p);return e},hd=d.J.hd.map(v=>-v);
 const sm=skinned(gb,patch(new T.MeshStandardMaterial(),'vgBody',{...body,uniforms:{...U,uT:{value:tb},uC:{value:tc}}}),root,bone),[h,hood]=[[gh,th],[g2,t2]].map(([g,t])=>A(g,patch(new T.MeshStandardMaterial(),'vgHead',{...head,uniforms:{...U,uT:{value:t}}}),hd));J.head.add(h,hood);for(const e of[sm,h,hood])e.castShadow=e.receiveShadow=true;
 /* the two clasps: a blue strap and a silver ring; on the other suits two rings and the link between them */
 const uM={value:new T.Vector3(.6,.62,.64)},met=(q,m,r,uniforms={})=>patch(new T.MeshStandardMaterial(),'vgM'+q,{uniforms,fd:q===2?'uniform vec3 uM;':'',fc:`vec3 V=normalize(vWP-cameraPosition);vec3 c=${m};gM=${r};gR=.3;gE+=envCol(reflect(V,normalize(vWN)),.3)*c*.8;diffuseColor.rgb=c;`}),sil=met(0,'vec3(.6,.62,.64)','.85'),blu=met(1,'vec3(.03,.10,.40)','.3'),ring=met(2,'uM','.7',{uM}),old=[],neu=[];
 for(const [p,z,k,x] of[[d.J.c1,-.05,1.1,0],[d.J.c2,.35,.85,0]]){const g=new T.Group();g.position.set(p[0],p[1]-.98,p[2]-(z<0?.036:.006));g.rotation.z=z;g.scale.setScalar(k);const a=new T.Mesh(new T.BoxGeometry(.036,.015,.007),blu),b=new T.Mesh(new T.TorusGeometry(.012,.0028,8,24),sil),e=new T.Mesh(new T.SphereGeometry(.0062,12,8),sil);b.scale.set(.75,1.7,1);b.position.set(-.017,.002,-.003);b.rotation.z=.35;e.position.set(.02,0,-.004);g.add(a,b,e);J.body.add(g);old.push(g);
  /* seen from the front, his right is on the left */const n=new T.Group();n.position.copy(g.position);n.position.z-=.004;n.rotation.z=-.22;const r1=new T.Mesh(new T.TorusGeometry(.0105,.0036,10,28),ring),r2=new T.Mesh(new T.TorusGeometry(.0135,.0042,10,28),ring),l=new T.Mesh(new T.CapsuleGeometry(.0042,.024,4,10),ring);r1.position.x=.021;r2.position.x=-.023;l.rotation.z=Math.PI/2;l.position.z=-.004;n.add(r1,r2,l);J.body.add(n);neu.push(n);for(const q of[a,b,e,r1,r2,l])q.castShadow=true}
 J.eye=[.043,(728-94.5)*d.K-d.J.hd[1],(848-890)*d.K-d.J.hd[2]];for(const a of[J.al,J.ar]){a.gun=gun();a.gun.visible=false;a.gun.position.set(a===J.ar?-.012:.012,.02,-.045);a.fore.add(a.gun)}
 const coats=cuts(L).map(c=>new Coat(J,c)),f={root,J,coats,dress(i){const s=SUITS[i]||SUITS[0],o=i>0;f.suit=i;L.uLook.value=i;L.uAcc.value.set(...s.acc);if(s.met)uM.value.set(...s.met);h.visible=!o;hood.visible=o;for(const g of old)g.visible=!o;for(const g of neu)g.visible=o;f.coat=coats[o?1:0];f.coat.reset=true;return f}};return f.dress(suit)}
/** the suit he left the house in, remembered on this computer */
export const worn=()=>{try{return Math.max(0,SUITS.findIndex(s=>s.id===localStorage.getItem('shc-blackline')))}catch{return 0}};
export const keep=i=>{try{localStorage.setItem('shc-blackline',SUITS[i].id)}catch{}};
