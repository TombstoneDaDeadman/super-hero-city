// Loose objects: anything heavy enough to be worth throwing. They rest as part of the street until something moves them,
// then become rigid boxes with weight, spin, bounce and buoyancy, and settle back into the street as solids.
import * as T from 'three';
import {clamp} from './util.js';
import * as P from './plan.js';
import {near,solid,unsolid,world} from './build.js';
import * as F from './fx.js';
/** what is driving about: car, SUV, van, motorcycle */const NAME=['car','SUV','van','motorcycle'],MASS=[1300,1900,2600,210];
const KIND={car3:['motorcycle',210],car0:['car',1300],car1:['SUV',1900],car2:['van',2600],tree:['tree',700],hydrant:['hydrant',110],bin:['bin',30],mailbox:['mailbox',120],kiosk:['kiosk',900],bench:['bench',70],meter:['parking meter',25],bags:['rubbish bags',25],planter:['planter',160],cafe:['cafe table',35],cooler:['cooling unit',800],duct:['duct',300],dish:['satellite dish',60],papers:['newspaper boxes',90],cabinet:['cabinet',150],bikes:['bike rack',80],shelter:['bus shelter',900],solar:['solar panels',250]};
const CELL=32,grid=new Map(),K=(x,z)=>Math.floor(x/CELL)*4096+Math.floor(z/CELL);
export const items=[],bodies=[];
export function loose(kind,list){const [name,mass]=KIND[kind];for(const o of list){if(!o.inst||!o.sol)continue;const it={kind,name,mass,o,x:o.x,z:o.z,y:o.y??P.G(o.x,o.z)+.15};o.sol.item=it;items.push(it);const k=K(o.x,o.z);(grid.get(k)||grid.set(k,[]).get(k)).push(it)}}
const Z0=new T.Matrix4().makeScale(0,0,0),M=new T.Matrix4(),M2=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),w=new T.Vector3(),r=new T.Vector3(),e=new T.Euler(),one=new T.Color(1,1,1);
export const env={traffic:[],take:null,water:()=>0,wet:()=>false,floor:P.G,splash:()=>{},hit:()=>{},poly:()=>null};
function make(parts,mass,name,kind,x,y,z,yaw,sc,sh,col){const bb=new T.Box3();for(const [g] of parts){if(!g.boundingBox)g.computeBoundingBox();bb.union(g.boundingBox)}if(kind==='tree'){bb.min.set(-.8,0,-.8);bb.max.set(.8,bb.max.y*.86,.8)}
  const c=bb.getCenter(new T.Vector3()).multiply(v.set(sc,sh,sc)),h=bb.getSize(new T.Vector3()).multiplyScalar(.5).multiply(v.set(sc,sh,sc));if(kind.startsWith('car'))h.x*=.92;
  const b={kind,name,mass,h,c:c.clone(),s:new T.Vector3(sc,sh,sc),p:new T.Vector3(),q:new T.Quaternion().setFromEuler(e.set(0,yaw,0)),v:new T.Vector3(),w:new T.Vector3(),I:mass*(h.x*h.x+h.y*h.y+h.z*h.z)/3*.8,meshes:[],rest:0,sleep:false,held:null,float:1,age:0,smoke:0,last:0};
  b.p.set(x,y,z).add(c.applyQuaternion(b.q));for(const [g,m,cast] of parts){const k=new T.InstancedMesh(g,m,1);k.setColorAt(0,col||one);k.castShadow=cast;k.receiveShadow=true;k.frustumCulled=false;k.userData.dyn=1;world.add(k);b.meshes.push(k)}pose(b);bodies.push(b);return b}
function pose(b){M.makeRotationFromQuaternion(b.q);M.setPosition(b.p);M.multiply(M2.makeTranslation(-b.c.x,-b.c.y,-b.c.z)).scale(b.s);for(const m of b.meshes){m.setMatrixAt(0,M);m.instanceMatrix.needsUpdate=true}}
/** lift a street object out of its place; returns the moving body */
export function wake(it){if(it.body){const b=it.body;if(b.sleep){b.sleep=false;b.rest=0;if(b.sol){unsolid(b.sol);b.sol=null}}return b}
  const o=it.o,seen=new Set(),parts=[];for(const [I,i] of o.inst){if(!I.userData.far&&!seen.has(I)){parts.push([I.geometry,I.material,I.castShadow]);seen.add(I)}I.setMatrixAt(i,Z0);I.instanceMatrix.needsUpdate=true}
  if(o.ao){o.ao[0].setMatrixAt(o.ao[1],Z0);o.ao[0].instanceMatrix.needsUpdate=true}unsolid(o.sol);const k=grid.get(K(it.x,it.z)),n=k.indexOf(it);if(n>=0)k.splice(n,1);items.splice(items.indexOf(it),1);
  const b=make(parts,it.mass,it.name,it.kind,o.x,o.y??P.G(o.x,o.z)+.15,o.z,o.r||0,o.s||1,(o.h||1)*(o.s||1),o.c?new T.Color(...o.c):null);if(it.kind==='hydrant')jets.push({x:o.x,y:b.p.y-b.h.y,z:o.z,t:25});return b}
export function wakeCar(c){const t=env.take(c);if(!t)return null;const b=make([[t.geo,t.mat,true]],MASS[t.k],NAME[t.k],'car'+t.k,t.x,t.y,t.z,t.r,1,1,t.col);b.v.set(t.vx,0,t.vz);return b}
const jets=[];
/** a car that did not come out of the traffic: t as from takeCar */
export const spareCar=t=>make([[t.geo,t.mat,true]],MASS[t.k],NAME[t.k],'car'+t.k,t.x,t.y,t.z,t.r,1,1,t.col);
/** any other heavy thing a mission brings along */
export const spare=(geo,mat,mass,name,kind,x,y,z,yaw)=>make([[geo,mat,true]],mass,name,kind,x,y,z,yaw,1,1,null);
export const place=pose;
/** nearest thing that can be picked up around a point: returns {d, name, wake()} */
export function pick(x,y,z,R,maxMass=1e9,dir,cone=0){let best=null,bd=1e9;const test=(X,Y,Z,size,name,mass,f)=>{if(mass>maxMass)return;const dx=X-x,dy=Y-y,dz=Z-z,d=Math.max(0,Math.hypot(dx,dy,dz)-size);if(d>R)return;let s=d;if(dir){const l=Math.hypot(dx,dy,dz)||1,a=(dx*dir[0]+dy*dir[1]+dz*dir[2])/l;if(a<cone)return;s=cone>.5?(1-a)*60+d*.25:d+(1-a)*1.2}if(s<bd){bd=s;best={d,name,mass,x:X,y:Y,z:Z,wake:f}}};
  const n=Math.ceil((R+3)/CELL);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const it of grid.get(K(x+i*CELL,z+j*CELL))||[])test(it.x,it.y+(it.kind==='tree'?1.2:.6),it.z,it.kind.startsWith('car')||it.kind==='shelter'||it.kind==='kiosk'?1.5:.4,it.name,it.mass,()=>wake(it));
  for(const b of bodies)if(!b.held&&!b.gone)test(b.p.x,b.p.y,b.p.z,Math.min(b.h.x,b.h.z)+.4,b.name,b.mass,()=>wake({body:b}));
  for(const c of env.traffic)test(c.pos[0],c.pos[1]+.7,c.pos[2],1.5,NAME[c.k],MASS[c.k],()=>wakeCar(c));return best}
/** push everything loose away from a point; force in m/s for a one-tonne object */
/** who wants to know where the hero strikes, shoots and sets off explosions. Each gets {kind,...} and answers how many it hit */
export const ears=[];export const heard=q=>ears.reduce((n,f)=>n+(f(q)||0),0);
export function blast(x,y,z,R,force,o={}){const hit=[],n=Math.ceil((R+3)/CELL);const near1=(X,Y,Z,m,f)=>{const d=Math.hypot(X-x,Y-y,Z-z);if(d>R+1||m>(o.max??1e9))return;if(o.dir){const a=((X-x)*o.dir[0]+(Z-z)*o.dir[2])/(Math.hypot(X-x,Z-z)||1);if(a<.55)return}hit.push([d,f])};
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const it of grid.get(K(x+i*CELL,z+j*CELL))||[])near1(it.x,it.y+.7,it.z,it.mass,()=>wake(it));for(const b of bodies)if(!b.held&&!b.gone&&b!==o.not)near1(b.p.x,b.p.y,b.p.z,b.mass,()=>wake({body:b}));for(const c of env.traffic)near1(c.pos[0],c.pos[1]+.8,c.pos[2],MASS[c.k],()=>wakeCar(c));
  hit.sort((a,b)=>a[0]-b[0]);let k=0;for(const [d,f] of hit.slice(0,14)){const b=f();if(!b)continue;k++;const s=force*(1-.65*clamp(d/R,0,1))*clamp(Math.pow(1000/b.mass,.45),.6,1.9);v.set(b.p.x-x,0,b.p.z-z);if(v.lengthSq()<.01)v.set(Math.random()-.5,0,Math.random()-.5);v.normalize();if(o.dir)v.lerp(w.set(...o.dir).setY(0),.6).normalize();b.v.addScaledVector(v,s);b.v.y+=s*(o.up??.55);b.w.set((Math.random()-.5)*3,(Math.random()-.5)*2,(Math.random()-.5)*3).addScaledVector(w.crossVectors(new T.Vector3(0,1,0),v),s*.22)}return k}
const G=17,HARD=[];
function floorAt(x,z){return env.wet(x,z)?-60:env.floor(x,z)}
function contact(b,x,y,z,nx,ny,nz,pen,e0,mu){r.set(x-b.p.x,y-b.p.y,z-b.p.z);v.crossVectors(b.w,r).add(b.v);const vn=v.x*nx+v.y*ny+v.z*nz;b.p.x+=nx*pen;b.p.y+=ny*pen;b.p.z+=nz*pen;if(vn>=0)return 0;
  const rx=r.y*nz-r.z*ny,ry=r.z*nx-r.x*nz,rz=r.x*ny-r.y*nx,k=1/b.mass+(rx*rx+ry*ry+rz*rz)/b.I,j=-(1+(vn<-2?e0:0))*vn/k;let tx=v.x-vn*nx,ty=v.y-vn*ny,tz=v.z-vn*nz;const tl=Math.hypot(tx,ty,tz);let jx=j*nx,jy=j*ny,jz=j*nz;if(tl>.01){tx/=tl;ty/=tl;tz/=tl;const ax=r.y*tz-r.z*ty,ay=r.z*tx-r.x*tz,az=r.x*ty-r.y*tx,jt=Math.min(mu*j,tl/(1/b.mass+(ax*ax+ay*ay+az*az)/b.I));jx-=tx*jt;jy-=ty*jt;jz-=tz*jt}
  b.v.x+=jx/b.mass;b.v.y+=jy/b.mass;b.v.z+=jz/b.mass;b.w.x+=(r.y*jz-r.z*jy)/b.I;b.w.y+=(r.z*jx-r.x*jz)/b.I;b.w.z+=(r.x*jy-r.y*jx)/b.I;return -vn}
function thump(b,x,y,z,s,o){if(s<4||b.age-b.last<.09)return;b.last=b.age;const k=clamp(s/14,.35,2)*(b.mass>500?1:.5);F.dust(x,y,z,k);if(b.kind.startsWith('car')||b.mass>=100&&b.kind!=='tree'){F.sparks(x,y,z,k*.8);if(s>8)F.chips(x,y+.3,z,k,[.3,.36,.4],y-.1)}if(b.kind==='tree'&&s>5)F.puff(b.p.x,b.p.y+1,b.p.z,{n:16,v:3,r:1.5,life:2,size:.16,c:[.08,.14,.03],a:1,g:3,drag:1.5,shape:1,floor:y});
  if(b.kind.startsWith('car')&&s>15){if(!b.smoke)F.boom(b.p.x,b.p.y,b.p.z,.8);b.smoke=12}env.hit(x,y,z,s*Math.min(1.4,b.mass/1000),b)}
function sub(b,h){b.v.y-=G*h;const wetHere=env.wet(b.p.x,b.p.z);if(wetHere){const s=env.water(b.p.x,b.p.z),dp=clamp((s-(b.p.y-b.h.y))/(2*b.h.y),0,1);if(dp>0){if(!b.inWater){b.inWater=true;env.splash(b.p.x,b.p.z,Math.abs(b.v.y)+Math.hypot(b.v.x,b.v.z)*.3,Math.max(b.h.x,b.h.z))}b.float=Math.max(0,b.float-h*(b.kind==='tree'||b.kind==='bench'?.0:.1));b.v.y+=G*dp*(1.05+.85*b.float-(b.float<=0?.55:0))*h;const d=Math.exp(-h*1.9*dp);b.v.multiplyScalar(d);b.w.multiplyScalar(Math.exp(-h*2.5*dp));const tilt=v.set(0,1,0).applyQuaternion(b.q);b.w.x+=(-tilt.z)*h*3*dp;b.w.z+=tilt.x*h*3*dp;if(b.p.y<-9)b.gone=true}}else b.inWater=false;
  b.p.addScaledVector(b.v,h);const a=b.w.length();if(a>16)b.w.multiplyScalar(16/a);if(a>1e-4){q.setFromAxisAngle(v.copy(b.w).divideScalar(a),Math.min(a,16)*h);b.q.premultiply(q).normalize()}
  let mx=0,at=null;const e0=b.kind==='tree'?.1:.28;for(let i=0;i<9;i++){if(i<8)w.set(i&1?b.h.x:-b.h.x,i&2?b.h.y:-b.h.y,i&4?b.h.z:-b.h.z);else w.set(0,0,0);w.applyQuaternion(b.q).add(b.p);const x=w.x,y=w.y,z=w.z,g=floorAt(x,z);if(y<g){const s=contact(b,x,y,z,0,1,0,Math.min(.25,g-y),e0,.6);if(s>mx){mx=s;at=[x,g,z,null]}}
   for(const o of near(x,z)){if(y<o.y0||y>o.y1||x<o.x0||x>o.x1||z<o.z0||z>o.z1||o===b.sol)continue;let nx=0,ny=0,nz=0,pen;if(o.poly){const p=env.poly(o.poly,x,z,.02);if(!p)continue;pen=Math.hypot(p[0],p[1]);nx=p[0]/(pen||1);nz=p[1]/(pen||1)}else{const a=x-o.x0,c=o.x1-x,d=z-o.z0,f=o.z1-z,t=o.y1-y;pen=Math.min(a,c,d,f,t);if(pen===t)ny=1;else if(pen===a)nx=-1;else if(pen===c)nx=1;else if(pen===d)nz=-1;else nz=1}
     if(o.item&&b.v.lengthSq()>25&&b.mass>o.item.mass*.25){HARD.push([o.item,b.v.x,b.v.y,b.v.z,b.mass]);const k=1-.45*Math.min(1,o.item.mass/(b.mass+o.item.mass)*2);b.v.multiplyScalar(k);thump(b,x,y,z,b.v.length()*.7);continue}
     const s=contact(b,x,y,z,nx,ny,nz,Math.min(.5,pen),e0,.5);if(s>mx){mx=s;at=[x,y,z,o]}break}}
  if(at)thump(b,at[0],at[1],at[2],mx,at[3]);return mx}
const _n=new T.Vector3();
export function stepBodies(dt,cam){
  for(let i=jets.length-1;i>=0;i--){const j=jets[i];j.t-=dt;if(j.t<=0){jets.splice(i,1);continue}if(Math.hypot(j.x-cam.x,j.z-cam.z)<140)F.puff(j.x,j.y+.1,j.z,{n:3,v:.7,dir:[0,11,0],life:1.3,size:.5,grow:.8,c:[.72,.8,.86],a:.4,g:13,drag:.2,floor:j.y})}
  let live=0;for(const b of bodies){if(b.sleep||b.gone)continue;b.age+=dt;if(b.held){pose(b);continue}live++;const sp=b.v.length(),n=clamp(Math.ceil(dt*Math.max(90,sp*4)),1,10),h=dt/n;let mx=0;for(let k=0;k<n&&!b.gone;k++)mx=Math.max(mx,sub(b,h));
    // cars in traffic and other loose things in the way
    if(sp>5)for(const c of env.traffic){const dx=c.pos[0]-b.p.x,dz=c.pos[2]-b.p.z,dy=c.pos[1]+.8-b.p.y;if(dx*dx+dz*dz<7&&Math.abs(dy)<b.h.y+1.1){const o=wakeCar(c);if(o){const k=2*b.mass/(b.mass+o.mass)*.55;o.v.addScaledVector(b.v,k);o.v.y+=2.5;o.w.set(Math.random()*3-1.5,Math.random()*3-1.5,Math.random()*3-1.5);b.v.multiplyScalar(.5);thump(b,(b.p.x+o.p.x)/2,b.p.y,(b.p.z+o.p.z)/2,sp)}break}}
    for(const o of bodies){if(o===b||o.gone||o.held)continue;_n.subVectors(b.p,o.p);const R=(Math.min(b.h.x,b.h.z)+Math.min(o.h.x,o.h.z))*1.05+Math.min(b.h.y,o.h.y)*.3,d=_n.length();if(d>=R||d<1e-3)continue;_n.divideScalar(d);const rv=(b.v.x-o.v.x)*_n.x+(b.v.y-o.v.y)*_n.y+(b.v.z-o.v.z)*_n.z;if(o.sleep){if(rv>-3)continue;wake({body:o})}const t=o.mass/(b.mass+o.mass);b.p.addScaledVector(_n,(R-d)*t*.6);o.p.addScaledVector(_n,-(R-d)*(1-t)*.6);if(rv<0){const j=-1.25*rv/(1/b.mass+1/o.mass);b.v.addScaledVector(_n,j/b.mass);o.v.addScaledVector(_n,-j/o.mass);if(rv<-5)thump(b,b.p.x,b.p.y,b.p.z,-rv)}}
    if(b.smoke>0){b.smoke-=dt;if(Math.random()<dt*22)F.puff(b.p.x,b.p.y+.5,b.p.z,{n:1,v:.6,dir:[.4,2.6,.2],r:.6,life:2.6,size:1.1,grow:1.5,c:[.05,.05,.055],a:.5,drag:.5});if(Math.random()<dt*30)F.puff(b.p.x,b.p.y+.2,b.p.z,{n:1,v:.5,dir:[0,1.8,0],r:.7,life:.5,size:.8,grow:-.6,c:[5,1.8,.4],a:.8,add:.9,drag:1})}
    // come to rest
    const slow=b.v.lengthSq()<.5&&b.w.lengthSq()<.35&&!b.inWater;b.rest=slow?b.rest+dt:0;if(slow){b.v.multiplyScalar(Math.exp(-dt*3));b.w.multiplyScalar(Math.exp(-dt*4))}if(b.rest>.45||b.age>40&&sp<2&&!b.inWater){b.sleep=true;b.v.set(0,0,0);b.w.set(0,0,0);M.makeRotationFromQuaternion(b.q);const m=M.elements,E=k=>Math.abs(m[k])*b.h.x+Math.abs(m[4+k])*b.h.y+Math.abs(m[8+k])*b.h.z,x=E(0)*.92,y=E(1),z=E(2)*.92;b.sol=solid({x0:b.p.x-x,x1:b.p.x+x,y0:b.p.y-y,y1:b.p.y+y,z0:b.p.z-z,z1:b.p.z+z,item:{body:b,mass:b.mass}})}
    pose(b);if(b.p.y<-80)b.gone=true}
  while(HARD.length){const [it,x,y,z,m]=HARD.pop(),was=it.body?.sleep||!it.body,o=wake(it);if(o&&was){const k=m/(m+o.mass)*1.15;o.v.set(x*k,Math.abs(y)*k*.3+Math.hypot(x,z)*k*.28,z*k);o.w.set(z*.12,(Math.random()-.5)*3,-x*.12)}}
  for(let i=bodies.length-1;i>=0;i--){const b=bodies[i];if(b.gone||bodies.length>70&&b.sleep&&b.p.distanceTo(cam)>90){if(b.sol)unsolid(b.sol);for(const m of b.meshes){world.remove(m);m.dispose()}bodies.splice(i,1)}}
  return live}
