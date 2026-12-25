// Freya's bow, quiver and arrows, things of their own, built from their design sheets. The bow bends and its string follows her hand;
// the carvings fill with golden light as she charges. Shapes are measured in pixels of the sheets.
import * as T from 'three';
import {patch} from './shaders.js';
import {pic} from './powerhero.js';
// S and Q are metres to a pixel for the bow and the quiver; the bow lies in x,y: +y the upper limb, +x towards the archer
const S=.00193,Q=.00108,CX=137,CY=380.5;
/** where the string rests, how far she draws it, and how long an arrow is */
export const REST=(246-CX)*S,DRAW=.53,LEN=.8;
// height, left edge, right edge and half the width of a limb
const LIMB=[[44.5,232,235,2.5],[47,232,238,5],[52,233,241.5,6.5],[62,235,245.5,7.5],[72,239,246,8],[82,240,246.5,7.5],[92,238,245.5,7.5],[104,233.5,243,8],[116,228,239,8.5],[130,219,230,9.5],[144,206.5,218,10],[158,191.5,205,10.5],[172,178.5,191,11],[186,167.5,180,11.5],[200,157,168.5,12],[214,147.5,160,13],[228,140.5,153,14],[242,134.5,148,15],[256,129.5,144,16],[270,126.5,142,17],[284,123,142.5,17.5],[298,119.5,144.5,18],[312,117.5,149.5,18.5],[321,117,152.5,19],[325,118,152.5,18.5],[337,124,150,13.5],[341,124,149.5,13],[380.5,124.5,150.5,13.5]];
class Mesh_{constructor(){this.p=[];this.n=[];this.k=[]}
 tri(a,b,c,na,nb,nc,k){this.p.push(...a,...b,...c);this.n.push(...na,...nb,...nc);this.k.push(k,k,k)}
 /** a skin over rings of points. smooth: round it off along the ring too, otherwise every side keeps its edges */
 skin(R,k,smooth){const m=R[0].length,F=[],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],N=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)};for(let i=0;i<R.length-1;i++){F.push([]);for(let j=0;j<m;j++){const a=sub(R[i+1][(j+1)%m],R[i][j]),b=sub(R[i+1][j],R[i][(j+1)%m]);F[i].push([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]])}}
  const at=(i,j,s)=>{const v=[0,0,0];for(const q of[i-1,i])if(F[q])for(const e of smooth?[j+s-1,j+s]:[j]){const f=F[q][(e+m)%m],l=Math.hypot(...f)||1;for(let c=0;c<3;c++)v[c]+=f[c]/l}return N(v)};
  for(let i=0;i<R.length-1;i++)for(let j=0;j<m;j++){const a=R[i][j],b=R[i][(j+1)%m],c=R[i+1][(j+1)%m],d=R[i+1][j],na=at(i,j,0),nb=at(i,j,1),nc=at(i+1,j,1),nd=at(i+1,j,0);this.tri(a,b,c,na,nb,nc,k);this.tri(a,c,d,na,nc,nd,k)}return this}
 rod(a,b,r1,r2,k,m=8){const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),u=new T.Vector3(1,0,0);if(Math.abs(d.x)>.9)u.set(0,0,1);u.cross(d).normalize();const w=new T.Vector3().crossVectors(d,u),r=(c,q)=>Array.from({length:m},(_,i)=>{const t=-i/m*6.28318,x=Math.cos(t)*q,y=Math.sin(t)*q;return[c[0]+u.x*x+w.x*y,c[1]+u.y*x+w.y*y,c[2]+u.z*x+w.z*y]});return this.skin([r(a,r1),r(b,r2)],k,true)}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('aK',new T.Float32BufferAttribute(this.k,1));return g}}
/** the arrow: nock at the origin, pointing down -y; cut short where only its end shows */
function arrow(M,o=[0,0,0],tilt=[0,0],len=LEN,turn=0){const at=(x,y,z)=>[o[0]+x+y*tilt[0],o[1]+y,o[2]+z+y*tilt[1]],r=.0046;M.rod(at(0,-.004,0),at(0,-len,0),r,r,3);for(const s of[1,-1])M.rod(at(s*.0030*Math.cos(turn),.012,s*.0030*Math.sin(turn)),at(s*.0030*Math.cos(turn),-.006,s*.0030*Math.sin(turn)),.0022,.0026,3,5);for(const [a,b]of[[-.022,-.044],[-.142,-.168]])M.rod(at(0,a,0),at(0,b,0),.0062,.0062,8);
 // three feathers, each a thin blade that is swept back and torn at its edge
 const P=[[-.044,.0],[-.030,.010],[-.034,.020],[-.050,.0215],[-.047,.0235],[-.070,.0235],[-.066,.0250],[-.090,.0225],[-.087,.0235],[-.112,.0175],[-.130,.0095],[-.142,.002]];for(let v=0;v<3;v++){const a=turn+v*2.0944,c=Math.cos(a),s=Math.sin(a),n=[-s,0,c];for(let i=0;i<P.length-1;i++){const q=(w,y)=>at(c*(r*.6+w),y,s*(r*.6+w)),A=q(0,P[i][0]-.008),B=q(P[i][1],P[i][0]),C=q(P[i+1][1],P[i+1][0]),D=q(0,Math.min(P[i+1][0]-.008,P[i][0]-.009));M.tri(A,B,C,n,n,n,4);M.tri(A,C,D,n,n,n,4)}}
 if(len>=LEN){/* a leaf of steel */const y=-LEN,R=[[0,.0055,.0055],[-.012,.007,.006],[-.03,.0150,.0040],[-.055,.0105,.0032],[-.088,.0004,.0004]].map(([d,a,b])=>[[a,b*.15],[0,b],[-a,b*.15],[-a,-b*.15],[0,-b],[a,-b*.15]].map(([x,z])=>at(x,y+d,z)));M.skin(R,5)}return M}
function bow(){const M=new Mesh_(),R=[];const ring=([y,a,b,w],s)=>{const x0=(a+.8-CX)*S,x1=(b-.8-CX)*S,h=(w-.5)*S,c=Math.min((x1-x0)*.28,h*.45),Y=(CY-y)*S*s;return[[x0+c,h],[x1-c,h],[x1,h-c],[x1,c-h],[x1-c,-h],[x0+c,-h],[x0,c-h],[x0,h-c]].map(([x,z])=>[x,Y,z])};for(const l of LIMB)R.push(ring(l,1));for(const l of LIMB.slice(0,-1).reverse())R.push(ring(l,-1));M.skin(R,0);
 // the ends of the string, wound round the horns
 for(const s of[1,-1])for(let i=0;i<3;i++){const y=(CY-74-i*3.2)*S*s,r=Array.from({length:12},(_,j)=>j/12*6.28318);M.skin([[-.003,1],[0,1.12],[.003,1]].map(([d,k])=>r.map(t=>[(242.8-CX)*S+Math.cos(t)*4.4*S*k,y+d,Math.sin(-t)*8.6*S*k])),8,true)}
 // the string itself: x is how far from the horn to her fingers, y which half, z the angle round it
 const n=10,m=6;for(const s of[1,-1])for(let i=0;i<n;i++)for(let j=0;j<m;j++){const v=(a,b)=>[(i+a)/n,s,(j+b)/m*6.28318],N=[0,0,1];const a=v(0,0),b=v(0,1),c=v(1,1),d=v(1,0);if(s<0){M.tri(a,b,c,N,N,N,1);M.tri(a,c,d,N,N,N,1)}else{M.tri(a,c,b,N,N,N,1);M.tri(a,d,c,N,N,N,1)}}return M.geo()}
function quiver(){const M=new Mesh_(),m=40,sec=(w,d,y,k=2.5)=>Array.from({length:m},(_,i)=>{const t=-i/m*6.28318,c=Math.cos(t),s=Math.sin(t),x=Math.sign(c)*Math.pow(Math.abs(c),2/k),z=Math.sign(s)*Math.pow(Math.abs(s),2/k);return[x*w*Q,(722-(typeof y==='function'?y(Math.abs(x),z):y))*Q,z*d*Q]}),rim=(x,z)=>252-31*x-5*(1-Math.abs(z))*x,hem=x=>324-26*x;
 M.skin([sec(1,1,721),sec(58,34,721.5),sec(62,38,719),sec(62.5,38.5,700),sec(62.5,39,666),sec(61.5,38.5,661),sec(62.5,40,600),sec(64,43,500),sec(65.5,47,400),sec(66.5,51,hem)],2,true);M.skin([sec(66,50,hem),sec(74,55,hem),sec(77,57,x=>hem(x)-4),sec(79.5,59,(x,z)=>rim(x,z)+3),sec(78.5,58,rim),sec(75,55,rim),sec(72,52,(x,z)=>rim(x,z)+6),sec(66,47,300)],2,true);M.skin([sec(67,48,300),sec(1,1,301)],7,true);
 // brass rings on their leather tabs
 for(const y of[350,582])for(const s of[1,-1]){const c=[s*(y<400?83:78)*Q,(722-y)*Q,0],n=18;M.skin(Array.from({length:n+1},(_,i)=>{const a=i/n*6.28318;return Array.from({length:7},(_,j)=>{const b=j/7*6.28318*-s,q=(17+2.1*Math.cos(b))*Q;return[c[0]+Math.cos(a)*q*.8,c[1]+Math.sin(a)*q,Math.sin(b)*2.1*Q]})}),6,true);M.skin([[s*62*Q,1],[s*74*Q,1],[s*77*Q,.8]].map(([x,k])=>[[-9,-3],[9,-3],[9,3],[-9,3]].map(([u,v])=>[x,c[1]+u*Q*k,v*Q*(s>0?-1:1)])),7)}
 // ten arrows, and it never holds fewer
 for(const [i,[x,z,h]]of[[-.80,.15,4],[-.46,.55,16],[-.22,-.45,4],[0,.62,18],[.2,-.5,2],[.44,.55,15],[.78,.2,6],[-.52,-.4,8],[.58,-.4,7],[.02,.05,10]].entries())arrow(M,[x*76*Q,(722-72+h)*Q,z*46*Q],[x*.10,z*.05],.42,i*1.7);return M.geo()}
const FD=`uniform sampler2D uH;uniform vec2 uHs;uniform float uCh;varying vec3 vHp,vHn;flat varying float vHk;vec3 bcut(float x0,vec2 s,vec2 o,float k,vec2 p){vec2 q=clamp((p-o)*k,vec2(2.),s-2.);return texture2D(uH,(vec2(x0,0.)+q)/uHs).rgb;}`;
const VD='uniform float uDr;uniform vec3 uNk;attribute float aK;varying vec3 vHp,vHn;flat varying float vHk;\nvec3 flex(vec3 p){float f=clamp((abs(p.y)-.09)/.56,0.,1.);f*=f*uDr;p.x+=.115*f;p.y-=sign(p.y)*.045*f;return p;}\n';
const VC=`vHp=position;vHn=normal;vHk=aK;if(aK<.5||aK>7.5&&uNk.x>0.)transformed=flex(position);else if(aK<1.5){vec3 a=flex(vec3(${((246-CX)*S).toFixed(5)},${((CY-79)*S).toFixed(5)}*position.y,0.)),d=uNk-a;vec3 u=normalize(vec3(-d.y,d.x,0.)),n=u*cos(position.z)+vec3(0.,0.,1.)*sin(position.z);transformed=mix(a,uNk,position.x)+n*(position.x>.79?.0034:.0022);vHn=n;}vWP=(modelMatrix*vec4(transformed,1.)).xyz;`;
const mat=(t,size,o)=>patch(new T.MeshStandardMaterial({side:T.DoubleSide}),o.key||'thBow',{uniforms:{uH:{value:t},uHs:{value:new T.Vector2(...size)},uCh:o.glow,uDr:o.draw,uNk:o.nock},vd:VD,vc:o.key?'vHp=position;vHn=normal;vHk=aK;':VC,fd:FD,
 fc:`int k=int(vHk+.5);vec3 c,N=normalize(vWN),V=normalize(cameraPosition-vWP);if(dot(N,V)<0.)N=-N;float ru=0.,me=0.,hot=0.,rk=1.;gR=.5;
 if(k==0){vec2 f=vec2(${CX}.+vHp.x/${S},${CY}-abs(vHp.y)/${S});vec3 a=bcut(0.,vec2(576.,1392.),vec2(108.,38.),4.,f),b=bcut(576.,vec2(208.,1392.),vec2(1148.,38.),4.,vec2(1172.8+vHp.z/${S},f.y));float w=smoothstep(.45,.6,abs(vHn.x));c=mix(a,b,w);if(vHn.x>.5)c=mix(c,vec3(.23,.105,.045)*(.7+.5*vn(vHp.yz*vec2(60.,300.))),step(f.y,322.)*.9);
  float pan=mix(step(262.,f.y)*step(f.y,318.),step(206.,f.y)*step(f.y,314.)*step(vHn.x,0.),w);ru=pan*(1.-smoothstep(.030,.085,c.r));gR=f.y>338.?.75:.42;}
 else if(k==1){float t=vHp.x>.79?0.:sin(vHp.x*900.+vHp.z);c=vHp.x>.79?vec3(.10,.05,.03):vec3(.34,.25,.16)*(.75+.35*t);hot=.7;gR=.8;}
 else if(k==2){vec2 f=vec2(0.,722.-vHp.y/${Q});vec3 a=abs(vHn);float x=vHp.x/${Q},z=vHp.z/${Q};vec3 s=bcut(1324.,vec2(408.,1536.),vec2(776.,212.),3.,vec2(842.+z*.97,f.y)),b=vHp.z>0.?bcut(784.,vec2(540.,1536.),vec2(92.,212.),3.,vec2(181.5+x*.98,f.y)):bcut(1732.,vec2(546.,1536.),vec2(1070.,212.),3.,vec2(1162.-x*.98,f.y));c=mix(b,s,smoothstep(.55,.75,a.x/max(a.x+a.z,1e-4)));if(a.y>.8)c=vec3(.16,.062,.030);gR=.55;}
 else if(k==3){c=vec3(.40,.215,.095)*(.7+.5*vn(vec2(vHp.x*500.+vHp.z*400.,vHp.y*22.)));hot=.55;}
 else if(k==4){float v=vHp.y*1.+vHp.x*.6+vHp.z*.6,b=vn(vec2(v*900.,3.)),g=vn(vec2(v*260.,8.));c=mix(vec3(.045,.034,.026),vec3(.150,.120,.092),smoothstep(.15,.85,b*.6+g*.4));hot=.8;gR=.95;rk=.2;}
 else if(k==5){c=vec3(.42,.43,.44);me=1.;hot=.7;gR=.28;}
 else if(k==6){c=vec3(.42,.30,.12);me=1.;gR=.3;}
 else if(k==7){c=vec3(.17,.066,.031)*(.7+.6*vn(vHp.xy*140.+vHp.z*90.));gR=.6;if(vHp.y>.40&&vHp.y<.47&&abs(vHp.x)<.07)c*=.2;}
 else{c=vec3(.16,.10,.065)*(.65+.5*sin(vHp.y*3600.));gR=.85;hot=.3;}
 gM=.75*me;gE+=envCol(reflect(-V,N),gR)*c*(me>.5?1.1:.12)+c*(.16*uMid+.06*uNight);float rim=pow(clamp(1.-dot(N,V),0.,1.),3.);gE+=c*rim*.35*uMid*rk;
 vec3 G=vec3(1.,.60,.14);gE+=G*ru*(.16+4.2*uCh+.5*uNight)+G*hot*uCh*(1.1+1.6*rim)+G*rim*uCh*.4;diffuseColor.rgb=c;`});
/** everything she carries. bow and quiver are groups to hang on her; arrow is the one on the string; fly draws the arrows in the air and in the walls */
export async function build(){const D=await import('./bow-data.js'),t=await pic(D.pic),glow={value:0},draw={value:0},nock={value:new T.Vector3(REST,0,0)},on={glow,draw,nock},cold={glow:{value:0},draw:{value:0},nock:{value:new T.Vector3()},key:'thQuiver'},g=new T.Group(),qg=new T.Group(),m=mat(t,D.size,on),b=new T.Mesh(bow(),m),q=new T.Mesh(quiver(),mat(t,D.size,cold)),ag=arrow(new Mesh_()).geo(),a=new T.Mesh(ag,mat(t,D.size,{...cold,glow})),lit={value:.55},fly=new T.InstancedMesh(ag,mat(t,D.size,{...cold,glow:lit,key:'thArrow'}),96);
 b.frustumCulled=false;fly.frustumCulled=false;fly.count=0;fly.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(b,a);qg.add(q);for(const o of[b,a,q])o.castShadow=o.receiveShadow=true;a.visible=false;const e=new T.Euler();
 return{bow:g,quiver:qg,arrow:a,fly,glow,draw,nock,mat:q.material,
  /** pull the string back to x, with or without an arrow on it */
  pull(x,has,k){nock.value.set(x,0,0);draw.value=k;a.visible=has;a.position.set(x-.004,.004,.030*k);/* it rests on her fist, beside the bow */a.quaternion.setFromEuler(e.set(0,-.030*(1-k*.2),-Math.PI/2));}}}
/** a leather strap over the right shoulder and round to the left hip, laid round the body it is given */
export function strap(P,K,m,x=.092,y=1.47,x2=-.13,y2=1.06,off=.009){const d=new T.Vector3(x2-x,y2-y,0).normalize(),n=new T.Vector3(-d.y,d.x,0),pts=[];for(let i=0;i<P.count;i++){if(K&&K.getX(i)>.5)continue;const X=P.getX(i)-x,Y=P.getY(i)-y;if(Math.abs(X*n.x+Y*n.y)<.02)pts.push([X*d.x+Y*d.y,P.getZ(i)])}
 pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=L=>{const h=[];for(const p of L){while(h.length>1&&cr(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}h.pop();return h};if(pts.length<8)return null;const H=[...half(pts),...half([...pts].reverse())];
 const c=new T.CatmullRomCurve3(H.map(p=>new T.Vector3(...p,0)),true,'centripetal'),R=[],N=64;for(let i=0;i<=N;i++){const p=c.getPointAt(i/N%1),t=c.getTangentAt(i/N%1),o=[t.y,-t.x];R.push([[off+.004,-.017],[off+.006,0],[off+.004,.017],[0,.017],[0,-.017]].map(([u,w])=>{const a=p.x+o[0]*u,z=p.y+o[1]*u;return[x+d.x*a+n.x*w,y+d.y*a+n.y*w,z]}))}
 const s=new T.Mesh(new Mesh_().skin(R,7).geo(),m);s.castShadow=s.receiveShadow=true;return s}
