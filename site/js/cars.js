// Vehicles: a smooth lofted body; glass, lamps, grille, doors and trim are drawn per pixel on it.
import {C,lerp,clamp,smooth,Builder} from './util.js';
import {patch} from './shaders.js';
import * as T from 'three';
// key heights along the length: [z, belt height, roof height, half width, underside]; zero is the middle of the car, + is the front
export const KINDS=[
 {name:'sedan',W:.93,roofW:.63,wheels:[-1.42,1.42],r:.335,zc:[-1.72,-.98,.32,1.12],doors:[-1.02,-.02,.98],hood:1.16,trunk:-1.74,front:2.36,back:-2.36,
  k:[[-2.36,.62,.62,.72,.44],[-2.32,.84,.84,.82,.34],[-2.2,.96,.97,.88,.25],[-1.72,.98,1.02,.92,.2],[-.98,.95,1.40,.93,.2],[-.35,.93,1.455,.93,.2],[.32,.92,1.42,.93,.2],[1.12,.92,.965,.92,.2],[1.7,.84,.885,.905,.2],[2.12,.74,.775,.85,.22],[2.3,.62,.64,.76,.28],[2.36,.5,.5,.66,.36]]},
 {name:'suv',W:.98,roofW:.74,wheels:[-1.45,1.47],r:.385,zc:[-2.26,-1.9,.3,1.06],doors:[-1.06,-.04,1.0],hood:1.1,trunk:-9,front:2.4,back:-2.4,
  k:[[-2.4,.66,.66,.84,.46],[-2.37,1.04,1.06,.92,.36],[-2.26,1.1,1.2,.95,.28],[-1.9,1.1,1.7,.975,.26],[-1.1,1.08,1.77,.98,.25],[-.3,1.06,1.78,.98,.25],[.3,1.05,1.73,.98,.25],[1.06,1.06,1.12,.97,.25],[1.8,1.0,1.045,.955,.25],[2.2,.92,.95,.9,.28],[2.36,.74,.75,.82,.32],[2.4,.56,.56,.74,.4]]},
 {name:'van',W:1.06,roofW:.96,wheels:[-1.95,2.0],r:.4,zc:[-9,-8.9,1.32,2.3],doors:[1.02,2.1,2.1],hood:2.36,trunk:-9,front:3.1,back:-3.2,
  k:[[-3.2,1.2,2.62,1.0,.42],[-3.16,1.2,2.72,1.04,.34],[-2.6,1.2,2.8,1.06,.3],[-.8,1.2,2.82,1.06,.3],[.8,1.2,2.8,1.06,.3],[1.32,1.2,2.72,1.06,.3],[2.3,1.2,1.32,1.04,.3],[2.8,1.04,1.1,.98,.3],[3.04,.84,.86,.9,.34],[3.1,.6,.6,.82,.42]]}];
const at=(K,z)=>{const k=K.k;let i=0;while(i<k.length-2&&z>k[i+1][0])i++;const a=k[i],b=k[i+1],t=clamp((z-a[0])/(b[0]-a[0]),0,1);return a.map((v,j)=>lerp(v,b[j],t))};
// smoothed profile, so panels curve instead of folding
const prof=(K,z)=>{const s=.06,q=[-1.5,-.75,0,.75,1.5].map(o=>at(K,clamp(z+o*s,K.back,K.front))),e=clamp(Math.min(z-K.back,K.front-z)/.1,0,1),m=q[0].map((_,j)=>(q[0][j]+2*q[1][j]+3*q[2][j]+2*q[3][j]+q[4][j])/9),r=at(K,z);return m.map((v,j)=>lerp(r[j],v,e))};
export function carGeo(kind,on,lod){const K=KINDS[kind],zs=[];const n=lod?14:34;for(let i=0;i<=n;i++)zs.push(lerp(K.back,K.front,.5-.5*Math.cos(Math.PI*lerp(i/n,.5-.5*Math.cos(Math.PI*i/n),-.25))));for(const z of[...K.zc,...K.k.map(a=>a[0])])if(z>K.back&&z<K.front&&!lod)zs.push(z);zs.sort((a,b)=>a-b);
 const Z=zs.filter((z,i)=>!i||z-zs[i-1]>.02);const p=[],col=[],m=[],g=[],ix=[],S=13;
 for(const z of Z){const [,yb,yt,w,yu]=prof(K,z),h=Math.max(0,yt-yb),q=clamp(h/.35,0,1),rw=lerp(w*.80,K.roofW*(w/K.W),q),mid=lerp(yu,yb,.52);
  const half=[[w*.86,yu],[w*.965,yu+.05],[w*.995,yu+.14],[w*1.0,mid],[w*.985,lerp(mid,yb,.62)],[w*.955,yb-.035],[w*.915,yb+.004],[lerp(w*.86,lerp(w*.915,rw,.5),q),lerp(yb+.012,lerp(yb,yt-.05,.5),q)],[lerp(w*.8,rw,q),lerp(yb+.02,yt-.055,q)],[rw*.93,yt-.018],[rw*.72,yt+.006],[rw*.38,yt+.018],[0,yt+.022]];
  for(const s of[1,-1])half.forEach(([x,y],i)=>{p.push(s*x,y,z);g.push(i,h);col.push(1,1,1);m.push(20,on)})}
 for(let i=0;i<Z.length-1;i++)for(const s of[0,1])for(let k=0;k<S-1;k++){const a=i*2*S+s*S+k,b=a+1,c=a+2*S,d=c+1;s?ix.push(a,b,c,b,d,c):ix.push(a,c,b,b,c,d)}
 for(const [i,f] of[[0,0],[Z.length-1,1]])for(let k=0;k<S-1;k++){const a=i*2*S+k,b=a+1,c=a+S,d=c+1;f?ix.push(a,c,b,b,c,d):ix.push(a,b,c,b,d,c)}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}G.setIndex(ix);
 // normals shared across the centre line
 G.computeVertexNormals();const N=G.attributes.normal;for(let i=0;i<Z.length;i++){const a=i*2*S+S-1,b=a+S;let x=0,y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b);const l=Math.hypot(y,z)||1;N.setXYZ(a,0,y/l,z/l);N.setXYZ(b,0,y/l,z/l)}
 // wheels, wells, mirrors, roof sign
 const B=new Builder(),W=K.W,tyre=C('#0c0c0d'),rim=C('#a7abae');const seg=lod?10:22;
 for(const s of[-1,1])for(const zz of K.wheels){const t0=B.p.length/3,r=K.r;B.cyl(0,-.115,.1,0,r,r,seg,tyre,21,0,false);B.cyl(0,.1,.12,0,r,r*.93,seg,tyre,21,0,false);B.cyl(0,.119,.121,0,r*.93,r*.93,seg,tyre,21);B.cyl(0,.1,.128,0,r*.7,r*.66,seg,rim,22);for(let v=t0;v<B.p.length/3;v++){const a=v*3,px=B.p[a],py=B.p[a+1],pz=B.p[a+2],nx=B.n[a],ny=B.n[a+1],nz=B.n[a+2];B.p[a]=s*(W-.125+py);B.p[a+1]=r+px*s;B.p[a+2]=zz-pz;B.n[a]=s*ny;B.n[a+1]=nx*s;B.n[a+2]=-nz}
   B.box(s*W*.45,.18,zz-r-.09,s*(W-.27),r*2+.12,zz+r+.09,C('#050505'),23,0,'')}
 if(!lod){const mz=K.zc[2]+(kind===2?.7:.52),my=prof(K,K.zc[2]+.4)[1]+.06;for(const s of[-1,1]){B.ball(s*(W+.1),my+.05,mz,.105,.075,.06,[1,1,1],24,0,10,6);B.beam([s*(W-.06),my,mz+.02],[s*(W+.05),my+.02,mz],.035,C('#0b0b0c'),23)}}
 if(kind<2){const y=prof(K,-.3)[2];B.box(-.3,y+.015,-.42,.3,y+.17,-.2,C('#ffe7a0'),25,on?1.6:.2,'')}
 B.box(-W*.8,.2,K.back+.3,W*.8,.26,K.front-.3,C('#060606'),23,0,'');
 const o=p.length/3;for(let i=0;i<B.p.length/3;i++)g.push(0,0);const all=(a,b)=>a.concat(b);const R=new T.BufferGeometry(),f=(a,k)=>new T.Float32BufferAttribute(a,k);R.setAttribute('position',f(all(p,B.p),3));R.setAttribute('normal',f(all([...N.array],B.n),3));R.setAttribute('color',f(all(col,B.c),3));R.setAttribute('aM',f(all(m,B.m),2));R.setAttribute('aG',f(g,2));R.setIndex(all(ix,B.i.map(i=>i+o)));R.computeBoundingSphere();return R}
const fl=v=>`(${Number(v).toFixed(4)})`;
const mats=[];export const carMat=k=>mats[k]||=(K=>patch(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),'car'+k,{vd:'attribute vec2 aM,aG;varying vec2 vM,vG;varying vec3 vL;varying vec3 vIC;varying float vF;',vc:`
 vM=aM;vG=aG;vL=position;
 #ifdef USE_INSTANCING_COLOR
 vIC=instanceColor;
 #else
 vIC=vec3(.5);
 #endif
 #ifdef USE_INSTANCING
 vF=fract(sin(dot(instanceMatrix[3].xz*0.+vIC.rg,vec2(12.9,78.2)))*437.5);
 #else
 vF=0.;
 #endif
 `,fd:'varying vec2 vM,vG;varying vec3 vL,vIC;varying float vF;float ln(float d,float w){float f=fwidth(d);return 1.-smoothstep(w-f*.5,w+f,abs(d));}',fc:/*glsl*/`
 int m=int(vM.x+.5);vec3 c=diffuseColor.rgb,L=vL,N=normalize(vWN);vec3 V=normalize(vWP-cameraPosition);if(dot(N,V)>0.&&m!=20)N=-N;float x=abs(L.x),z=L.z,y=L.y,D=distance(cameraPosition,vWP);float nr=1.-smoothstep(14.,45.,D);bool taxi=vIC.r>.55&&vIC.g>.2&&vIC.g<.55&&vIC.b<.05;
 if(m==20){float on=vM.y;
  for(int i=0;i<2;i++){float wz=i==0?${fl(K.wheels[0])}:${fl(K.wheels[1])};if(x>${fl(K.W*.55)}&&length(vec2(z-wz,y-${fl(K.r)}))<${fl(K.r+.065)})discard;}
  if(!gl_FrontFacing){c=vec3(.004);gR=1.;}
  else{float si=vG.x,h=vG.y;float z0=${fl(K.zc[0])},z1=${fl(K.zc[1])},z2=${fl(K.zc[2])},z3=${fl(K.zc[3])};
   float cab=smoothstep(.05,.2,h);
   bool side=si>6.12&&si<8.05&&h>.12;bool top=si>=8.05;bool gl=false;float edge=0.;
   if(side){float a=${kindGlassSide(k)};gl=a>0.&&si>6.22&&si<7.9;for(int i=0;i<3;i++){float dz=i==0?${fl(K.doors[0])}:i==1?${fl(K.doors[1])}:${fl(K.doors[2])};if(abs(z-dz)<.045)gl=false;}if(!gl)edge=a>-.05?1.:0.;}
   if(si>8.55){if(z>z2+.05&&z<z3-.045){gl=true;}else if(z>z2-.0&&z<z3+.02)edge=1.;if(z<z1-.05&&z>z0+.05&&${k===2?'false':'true'}){gl=true;}else if(z<z1&&z>z0&&${k===2?'false':'true'})edge=1.;}
   vec3 R=reflect(V,N);float nv=clamp(-dot(N,V),0.,1.),F=.045+.955*pow(clamp(1.-nv,0.,1.),5.);vec3 E=envCol(normalize(R),.31);
   if(gl){vec3 t=vec3(.012,.015,.017);float seat=smoothstep(.35,.4,vn(vec2(z*3.3,x*3.)+vF*9.))*.012;c=t+seat*uDay;gE+=E*max(F,.09)*(top?.75:1.);gR=.06;}
   else if(edge>.5){c=vec3(.008);gR=.4;gE+=E*F*.3;}
   else{float fk=nr*(h21(floor(vWP.xz*700.)+floor(vWP.y*700.))-.5);c*=1.+.12*fk;gR=.42;gM=.25;gE+=E*mix(F,1.,.05)*(.85);
    float dirt=smoothstep(.62,.22,y);c=mix(c,vec3(.10,.09,.08),dirt*.35*(.5+vn(vL.zy*7.)));
    float sm=0.;if(si<6.1){for(int i=0;i<3;i++){float dz=i==0?${fl(K.doors[0])}:i==1?${fl(K.doors[1])}:${fl(K.doors[2])};sm=max(sm,ln(z-dz,.0045)*step(.3,y));}sm=max(sm,ln(y-.3,.004)*step(${fl(K.doors[0])},z)*step(z,${fl(K.doors[2])}));}
    if(si>5.6)sm=max(sm,max(ln(z-${fl(K.hood)},.007),ln(z-(${fl(K.trunk)}),.007)));if(z>${fl(K.hood)}&&si>5.)sm=max(sm,ln(x-${fl(K.W*.78)},.005));sm=max(sm,ln(z-${fl(K.front-.2)},.004)*step(si,6.)*step(.3,y)*step(x,9.));
    c*=1.-.85*sm*nr;gE*=1.-.8*sm*nr;
    for(int i=0;i<2;i++){float dz=(i==0?${fl(K.doors[1])}:${fl(K.doors[2])})-.86;vec2 q=abs(vec2(z-dz-.02,y-${fl(profY(K))}))-vec2(.075,.012);if(si<6.&&max(q.x,q.y)<0.&&x>.5){c=vec3(.25);gM=.8;gR=.25;}}
    if(y<.29+.02*float(${k})){c=vec3(.014);gE*=.1;gR=.8;}
    ${k===2?'':`if(taxi&&si<6.&&abs(y-.74)<.035){float ck=step(.5,fract(z*7.))==step(.5,fract((y-.705)*14.3))?1.:0.;c=mix(c,vec3(.015),ck*step(-1.9,z)*step(z,1.9));}`}
    // nose
    float fz=${fl(K.front)}-z,bz=z-(${fl(K.back)});float hy=${fl([.665,.83,.86][k])};
    if(fz<.42&&N.z*0.+fz<.42){vec2 q=vec2((x-${fl(K.W*.70)})/.2,(y-hy-.02+(x-${fl(K.W*.7)})*-.05)/.062);float d=length(max(abs(q)-vec2(.62,.45),0.));if(d<.5&&fz<.40){float in1=length(vec2((x-${fl(K.W*.72)})/.055,(y-hy-.015)/.05));c=vec3(.12);gR=.1;gM=.6;gE=E*.35+on*(vec3(1.,.93,.8)*(in1<1.?7.:.8))+vec3(.12)*uDay;}
      else if(x<${fl(K.W*.46)}&&y>${fl([.40,.52,.5][k])}&&y<${fl([.60,.80,.82][k])}&&fz<.24){float b=step(.45,fract(y*22.));c=vec3(.01+.07*b);gR=.3;gM=.7;gE*=.25+.5*b;}
      else if(x<${fl(K.W*.72)}&&y<${fl([.37,.46,.42][k])}&&y>.27&&fz<.24){c=vec3(.012);gE*=.1;}}
    if(bz<.34){vec2 q=vec2((x-${fl(K.W*.74)})/.2,(y-${fl([.80,.98,.8][k])})/${fl([.06,.1,.12][k])});if(length(max(abs(q)-vec2(.7,.6),0.))<.4&&bz<.30){c=vec3(.16,.004,.004);gR=.12;gE=E*.1+vec3(1.,.006,.004)*(on>.5?.5:.05);}
      else if(x<.27&&abs(y-${fl([.70,.74,.62][k])})<.065){c=vec3(.62,.6,.5);gE*=.1;gR=.6;float gx=fract(L.x*13.);if(abs(y-${fl([.70,.74,.62][k])})<.032&&gx>.25&&gx<.8&&x<.2)c=vec3(.03,.05,.16);}
      ${k===2?'else if(ln(L.x,.008)>.5&&y>.45){c*=.15;}else if(x<.8&&x>.12&&y>1.5&&y<2.2){c=vec3(.012);gE=E*max(F,.09);gR=.06;}':''}}
   }
   if(taxi&&false)c=c;
  }
 }else if(m==21){float r=length(vec2(y-${fl(K.r)},min(abs(z-${fl(K.wheels[0])}),abs(z-${fl(K.wheels[1])}))));c=vec3(.016+.012*step(.5,fract(r*38.))*nr);gR=.95;
 }else if(m==22){vec2 q=vec2(z-(z<0.${k===2?'':''}?${fl(K.wheels[0])}:${fl(K.wheels[1])}),y-${fl(K.r)});float a=atan(q.y,q.x),r=length(q)/${fl(K.r)};float sp=abs(fract(a/6.28318*5.+.5)-.5)*r;c=vec3(.42,.43,.44);if(r<.6&&r>.17&&sp>.115)c=vec3(.012);if(r<.1)c=vec3(.12);gM=.85;gR=.32;gE+=envCol(reflect(V,N),.3)*.10*step(.05,c.r);
 }else if(m==23){gR=1.;}
 else if(m==24){vec3 R=reflect(V,N);c=vIC;gE+=envCol(R,.31)*(.05+.9*pow(1.-clamp(-dot(N,V),0.,1.),5.));gR=.4;if(L.z<${fl(K.zc[2])}+${k===2?'.66':'.49'}){c=vec3(.02);}}
 else if(m==25){if(!taxi)discard;c=vec3(1.,.86,.5);if(abs(L.z+.31)>.1&&abs(y-${fl(k<2?prof(K,-.3)[2]+.09:0)})<.035&&fract(L.x*12.)>.3&&x<.2)c=vec3(.02);gE+=c*vM.y*(.25+uNight);c*=.5;}
 gE+=diffuseColor.rgb*0.+c*vec3(1.,.66,.36)*.22*uNight*uNight*max(vWN.y,.3);
 diffuseColor.rgb=c;`}))(KINDS[k]);
function kindGlassSide(k){return k===2?'min(z-1.06,2.02-z)':'min(z-(z0+.30),(z3-.26)-z)'}
function profY(K){return at(K,-.3)[1]-.13}
