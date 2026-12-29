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
/** what a police car carries besides the paint: a bar of lights on the roof, a push bar, a spotlight by the driver's window, aerials. Materials 26 red, 27 blue, 28 white lamps, 29 metal */
function patrol(B,K,kind,lod){const blk=C('#08090a'),W=K.W,y=prof(K,-.12)[2]+.02,z=-.12,w=K.roofW*.94;
 B.box(-w*.8,y-.02,z-.05,-w*.7,y+.05,z+.05,blk,23,0,'');B.box(w*.7,y-.02,z-.05,w*.8,y+.05,z+.05,blk,23,0,'');B.box(-w,y+.045,z-.14,w,y+.075,z+.14,blk,23,0,'');
 const n=lod?1:4,g=lod?0:.008;for(const s of[-1,1])for(let i=0;i<n;i++){const a=.09+(w-.09)*i/n,b=.09+(w-.09)*(i+1)/n-g,t=i===n-1?.05:0;/* the outer lamps are cut back like a wing */const x0=s*a,x1=s*b,m=s>0?26:27,c=[1,1,1],q=[[x0,z+.135],[x1,z+.135-t],[x1,z-.135+t],[x0,z-.135]];if(s<0)q.reverse();for(let j=0;j<4;j++){const u=q[j],v=q[(j+1)%4];B.quad([u[0],y+.075,u[1]],[v[0],y+.075,v[1]],[v[0],y+.155,v[1]],[u[0],y+.155,u[1]],c,m,i)}B.quad([q[0][0],y+.155,q[0][1]],[q[1][0],y+.155,q[1][1]],[q[2][0],y+.155,q[2][1]],[q[3][0],y+.155,q[3][1]],c,m,i)}
 B.box(-.085,y+.075,z-.12,.085,y+.15,z+.12,[1,1,1],28,0,'');if(lod)return;
 /* push bar */const f=K.front+.09,h=kind?.86:.68,lo=kind?.36:.3;for(const s of[-1,1]){B.beam([s*.30,lo,f],[s*.30,h,f-.015],.055,blk,29);B.beam([s*.30,lo+.08,f],[s*.30,lo+.08,f-.24],.05,blk,29);B.beam([s*.30,h-.06,f],[s*.62,h-.12,f-.13],.04,blk,29);B.beam([s*.62,h-.12,f-.13],[s*.62,lo+.05,f-.13],.04,blk,29);B.beam([s*.30,lo+.05,f],[s*.62,lo+.05,f-.13],.04,blk,29)}for(const v of[lo+.04,(lo+h)/2,h-.02])B.beam([-.32,v,f],[.32,v,f],.05,blk,29);
 for(const s of[-1,1])B.box(s*.20-.05,h-.12,f+.02,s*.20+.05,h-.075,f+.045,[1,1,1],s>0?26:27,2,'');
 /* spotlight on the driver's side, aerials on the boot */const sy=prof(K,K.zc[3]-.1)[1]+.13,sz=K.zc[3]-.12;B.beam([W-.08,sy-.13,sz],[W-.04,sy,sz+.02],.03,blk,29);const t0=B.p.length/3;B.cyl(0,-.06,.05,0,.05,.075,12,blk,29);B.cyl(0,.05,.055,0,.066,.066,12,[1,1,1],28);for(let v=t0;v<B.p.length/3;v++){const a=v*3,[px,py,pz]=[B.p[a],B.p[a+1],B.p[a+2]],[nx,ny,nz]=[B.n[a],B.n[a+1],B.n[a+2]];B.p[a]=W-.03+px;B.p[a+1]=sy+.03-pz;B.p[a+2]=sz+.03+py;B.n[a]=nx;B.n[a+1]=-nz;B.n[a+2]=ny}
 const bz=kind?-2.0:-1.95,by=prof(K,bz)[2];B.beam([-.35,by,bz],[-.35,by+.55,bz-.08],.012,blk,29);B.beam([.22,by,bz+.1],[.22,by+.34,bz+.06],.012,blk,29);B.cyl(0,by,by+.05,bz+.12,.07,.05,10,blk,29)}
export function carGeo(kind,on,lod,pol=false){const K=KINDS[kind],zs=[];const n=lod?14:34;for(let i=0;i<=n;i++)zs.push(lerp(K.back,K.front,.5-.5*Math.cos(Math.PI*lerp(i/n,.5-.5*Math.cos(Math.PI*i/n),-.25))));for(const z of[...K.zc,...K.k.map(a=>a[0])])if(z>K.back&&z<K.front&&!lod)zs.push(z);zs.sort((a,b)=>a-b);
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
 if(pol)patrol(B,K,kind,lod);else if(kind<2){const y=prof(K,-.3)[2];B.box(-.3,y+.015,-.42,.3,y+.17,-.2,C('#ffe7a0'),25,on?1.6:.2,'')}
 B.box(-W*.8,.2,K.back+.3,W*.8,.26,K.front-.3,C('#060606'),23,0,'');
 const o=p.length/3;for(let i=0;i<B.p.length/3;i++)g.push(0,0);const all=(a,b)=>a.concat(b);const R=new T.BufferGeometry(),f=(a,k)=>new T.Float32BufferAttribute(a,k);R.setAttribute('position',f(all(p,B.p),3));R.setAttribute('normal',f(all([...N.array],B.n),3));R.setAttribute('color',f(all(col,B.c),3));R.setAttribute('aM',f(all(m,B.m),2));R.setAttribute('aG',f(g,2));R.setIndex(all(ix,B.i.map(i=>i+o)));R.computeBoundingSphere();return R}
const fl=v=>`(${Number(v).toFixed(4)})`;
/** the lettering of the police cars, drawn once: POLICE in white and in black, the star, the numbers of the cars */
let livery=null;function letters(){if(livery)return livery;const c=document.createElement('canvas');c.width=2048;c.height=1024;const g=c.getContext('2d');/* red: how much of it is letter, green: how light it is, blue: gold */g.fillStyle='#000';g.fillRect(0,0,2048,1024);g.textAlign='center';g.textBaseline='middle';
 g.fillStyle='#f00';g.font='italic 900 236px "Arial Black",Arial,sans-serif';g.fillText('POLICE',700,134,1340);g.font='900 200px "Arial Black",Arial,sans-serif';g.fillText('911',1700,130,560);
 g.font='800 74px Arial,sans-serif';g.fillText('EMERGENCY',1700,300,600);for(let i=0;i<8;i++){g.font='900 210px "Arial Black",Arial,sans-serif';g.fillText([417,208,533,126,714,342,651,905][i],256+(i%4)*512,640+(i>>2)*256,470)}
 /* a seven-pointed star with a ring of letters */const X=256,Y=390,star=(r,q,n=7)=>{g.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,l=i%2?q:r;g.lineTo(X+Math.cos(a)*l,Y+Math.sin(a)*l)}g.closePath()};g.fillStyle='#f0f';star(120,72);g.fill();for(let i=0;i<7;i++){const a=i*2*Math.PI/7-Math.PI/2;g.beginPath();g.arc(X+Math.cos(a)*118,Y+Math.sin(a)*118,9,0,7);g.fill()}g.fillStyle='#f00';g.beginPath();g.arc(X,Y,62,0,7);g.fill();g.fillStyle='#f0f';g.font='900 30px Arial,sans-serif';g.fillText('POLICE',X,Y-20,104);g.beginPath();g.moveTo(X-26,Y+4);g.lineTo(X+26,Y+4);g.lineTo(X+22,Y+34);g.lineTo(X,Y+48);g.lineTo(X-22,Y+34);g.fill();
 livery=new T.CanvasTexture(c);livery.anisotropy=8;return livery}
/* black car, white doors and roof, a blue line; what stands where in the picture above */const LIV=(K,k)=>{const d=K.doors,ym=[.735,.83][k],yh=[.105,.12][k],mid=(d[0]+d[2])/2;return`
    {float sx=L.x<0.?-1.:1.,u=-z*sx;bool sd=si<6.1;vec3 bk=vec3(.0065,.007,.0085),wh=vec3(.62,.63,.64);bool door=sd&&z>${fl(d[0])}&&z<${fl(d[2])},roof=si>7.95&&z<${fl(K.zc[2]+.1)}&&z>${fl(K.zc[1]-.1)}&&h>.1;c=door||roof||si>=6.1&&si<=7.95&&z>${fl(K.zc[1]-.35)}&&z<${fl(K.zc[2]+.5)}?wh:bk;vec3 pt=vec3(0.);float num=floor(vIC.b*7.99);
     #define LT(a,b,q0,q1) if(a>0.&&a<1.&&b>0.&&b<1.)pt=texture2D(uLiv,mix(q0,q1,vec2(a,b))).rgb;
     if(sd){float a=(u-${fl(mid)}*-sx)/1.74+.5,b=(y-${fl(ym)})/${fl(yh*2.3)}+.5;LT(a,b,vec2(.012,.755),vec2(.672,.985))
      a=(u+${fl((d[2]+K.zc[3])/2+.55)}*sx)/.34+.5;b=(y-${fl(ym-.03)})/.34+.5;LT(a,b,vec2(.0586,.4922),vec2(.1914,.7460))
      a=(u-${fl(-(K.back+.42))}*sx)/.42+.5;b=(y-${fl(ym+.02)})/.17+.5;LT(a,b,vec2(.69,.78),vec2(.97,.965))
      float st=smoothstep(.004,.0,abs(y-${fl(ym-yh*1.55)})-.016);c=mix(c,vec3(.012,.05,.24),st);c=mix(c,vec3(.62,.40,.10),smoothstep(.003,.0,abs(y-${fl(ym-yh*1.55-.032)})-.005));}
     else if(roof){float a=.5-L.x/.95,b=.5+(z-${fl(K.zc[1]+.42)})/.5;vec2 o=vec2(mod(num,4.)*.25,num>3.5?0.:.25);LT(a,b,o+vec2(.0,.02),o+vec2(.25,.23))}
     else if(si>6.1&&z>${fl(K.hood)}+.12){float a=.5+L.x/1.1,b=.5-(z-${fl((K.hood+K.front)/2-.08)})/.32;LT(a,b,vec2(.012,.755),vec2(.672,.985))}
${k?'':`if(si>6.1&&z<-1.76){float a=.5-L.x/.86,b=.5+(z+1.97)/.24;LT(a,b,vec2(.012,.755),vec2(.672,.985))}`}
     float dk=step(.3,dot(c,vec3(.33)));c=mix(c,pt.b>.5?vec3(.75,.47,.12):mix(vec3(.72),vec3(.007,.012,.035),dk),pt.r*step(.02,pt.r));}`};
const mats=[];export const carMat=(k,pol=false)=>mats[k+(pol?3:0)]||=(K=>patch(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),'car'+k+(pol?'p':''),{uniforms:pol?{uLiv:{value:letters()}}:{},vd:'attribute vec2 aM,aG;varying vec2 vM,vG;varying vec3 vL;varying vec3 vIC;varying float vF;',vc:`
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
 `,fd:(pol?'uniform sampler2D uLiv;':'')+'varying vec2 vM,vG;varying vec3 vL,vIC;varying float vF;float ln(float d,float w){float f=fwidth(d);return 1.-smoothstep(w-f*.5,w+f,abs(d));}',fc:/*glsl*/`
 int m=int(vM.x+.5);vec3 c=diffuseColor.rgb,L=vL,N=normalize(vWN);vec3 V=normalize(vWP-cameraPosition);if(dot(N,V)>0.&&m!=20)N=-N;float x=abs(L.x),z=L.z,y=L.y,D=distance(cameraPosition,vWP);float nr=1.-smoothstep(14.,45.,D);bool taxi=${pol?'false&&':''}vIC.r>.55&&vIC.g>.2&&vIC.g<.55&&vIC.b<.05;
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
   else{${pol?LIV(K,k):''}float fk=nr*(h21(floor(vWP.xz*700.)+floor(vWP.y*700.))-.5);c*=1.+.12*fk;gR=.42;gM=.25;gE+=E*mix(F,1.,.05)*(.85);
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
 else if(m==24){vec3 R=reflect(V,N);c=${pol?'vec3(.007)':'vIC'};gE+=envCol(R,.31)*(.05+.9*pow(1.-clamp(-dot(N,V),0.,1.),5.));gR=.4;if(L.z<${fl(K.zc[2])}+${k===2?'.66':'.49'}){c=vec3(.02);}}
 else if(m==25){if(!taxi)discard;c=vec3(1.,.86,.5);if(abs(L.z+.31)>.1&&abs(y-${fl(k<2?prof(K,-.3)[2]+.09:0)})<.035&&fract(L.x*12.)>.3&&x<.2)c=vec3(.02);gE+=c*vM.y*(.25+uNight);c*=.5;}
${pol?` else if(m==26||m==27||m==28){ /* the lamps take turns: two quick flashes left, two right, and the white one in between */
  float a=step(.5,vIC.r),t=uTime*1.55+vF,q=fract(t),i=vM.y,sd=m==26?0.:.5,ph=fract(q+sd+(i>1.5?.12:0.)),fl_=m==28?step(.44,q)*step(q,.50)+step(.94,q):step(ph,.42)*step(.35,fract(ph*7.2+i*.25));vec3 lc=m==26?vec3(1.,.018,.012):m==27?vec3(.012,.06,1.):vec3(1.,.96,.88);
  vec3 R=reflect(V,N);c=lc*(m==28?.5:.16)*(.7+.3*step(.5,fract(L.x*46.)));gR=.12;gE+=envCol(R,.31)*(.05+.9*pow(1.-clamp(-dot(N,V),0.,1.),5.))+lc*a*fl_*(m==28?7.:11.)+lc*a*.10;}
 else if(m==29){c=vec3(.012);gM=.5;gR=.45;gE+=envCol(reflect(V,N),.31)*.10;}`:''}
 gE+=diffuseColor.rgb*0.+c*vec3(1.,.66,.36)*.22*uNight*uNight*max(vWN.y,.3);
 diffuseColor.rgb=c;`}))(KINDS[k]);
function kindGlassSide(k){return k===2?'min(z-1.06,2.02-z)':'min(z-(z0+.30),(z3-.26)-z)'}
function profY(K){return at(K,-.3)[1]-.13}
