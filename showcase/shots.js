// The showcase film: every shot is a path for the camera through the game's own city. No heroes, only the town going about its day.
import * as T from 'three';
import {farShadow} from '/js/post.js';import {lodK} from '/js/lod.js';
const {pl,cam,P,K,M,H,Pe,Pr,Tr,Fw,Mi,We}=G,V=(...a)=>new T.Vector3(...a);export const FPS=30;
const L={sun:G.scene.children.find(o=>o.isDirectionalLight),hemi:G.scene.children.find(o=>o.isHemisphereLight)};
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=t=>{t=cl(t);return t*t*(3-2*t)};
/** 0 to 1 at nearly even speed, a little softer at both ends (k: how soft), so that a cut never lands on a standing camera */
const glide=(t,k=.35)=>mix(t,sm(t),k);
const X=P.ax,Z=j=>P.S[j].z,g=(x,z)=>P.G(x,z);
const curve=a=>new T.CatmullRomCurve3(a.map(p=>V(...p)),false,'centripetal');
/** p: where the camera goes, l: where it looks, f: field of view, t: time of day (0 midday, 1 violet dusk, 2 red sunset, 3 night), at: where the people are */
const fly=o=>({f:[45,45],soft:.35,...o,P:curve(o.p),L:curve(o.l)});
const TW=P.buildings.find(b=>b.special==='tower'),tx=(TW.x0+TW.x1)/2,tz=(TW.z0+TW.z1)/2,ty=TW.top;
const train=(line,test)=>Tr.trains.filter(t=>t.line===line&&test(t.cars[0].pos))[0];
export const SH={
 open:fly({d:10.23,t:0,fog:.45,p:[[-820,470,1010],[-560,400,740],[-330,335,500],[-190,285,350]],l:[[60,60,120],[90,90,80],[tx,140,tz]],f:[42,46]}),
 above:fly({d:5.62,t:0,fog:.6,p:[[X(3)+10,520,330],[X(3)+34,470,180],[X(4)+4,430,40]],l:[[X(3)+10,0,322],[X(3)+34,0,172],[X(4)+4,0,32]],f:[44,44],roll:[.35,-.1]}),
 tower:fly({d:8.12,t:0,fog:.5,orbit:{c:[tx,0,tz],r:[120,88],y:[ty+74,ty+2],a:[4.1,2.75],ly:[ty+4,ty-12]},p:[[0,0,0],[1,1,1]],l:[[0,0,0],[1,1,1]],f:[42,44]}),
 dive:fly({d:8.12,t:0,fog:.7,p:[[X(3),170,480],[X(3),92,390],[X(3),34,290],[X(3)+1,13,180],[X(3)+1,10,60]],l:[[X(3),70,250],[X(3),30,180],[X(3),18,60],[X(3)+1,18,-90],[X(3)+1,24,-240]],f:[50,56],at:[X(3),110]}),
 rail:{d:5.62,t:0,f:[42,42],train:1,at:[X(6),0]},
 park:fly({d:8.12,t:0,p:[[P.LAKE.x-60,26,P.LAKE.z-190],[P.LAKE.x-30,14,P.LAKE.z-110],[P.LAKE.x,11,P.LAKE.z-30],[P.LAKE.x+14,24,P.LAKE.z+50]],l:[[P.LAKE.x+10,16,P.LAKE.z],[P.LAKE.x+20,34,P.LAKE.z+90],[70,95,60]],f:[50,46],at:[P.LAKE.x-20,P.LAKE.z-70]}),
 walk:{d:5.62,crowd:110,t:0,f:[48,46],door:1,at:0},
 pier:fly({d:8.12,t:1,p:[[-900,5,470],[-850,9,420],[-790,20,400],[-700,40,410]],l:[[-700,26,300],[-690,26,300],[-640,22,300],[-560,30,250]],f:[46,46],at:[-690,310]}),
 bridge:fly({d:5.62,t:1,p:[[470,30,326],[600,24,318],[740,62,312],[890,104,306]],l:[[720,34,302],[860,34,302],[1100,14,300],[1400,8,290]],f:[50,46]}),
 haven:fly({d:5.62,t:1,p:[[1300,64,540],[1300,50,430],[1300,38,320],[1300,30,230]],l:[[1310,8,350],[1325,8,200],[1345,8,80],[1360,8,0]],f:[48,46],at:[1370,70]}),
 stoop:fly({d:5.62,t:1,p:[[1300,3.2,60],[1300,3.0,40]],l:[[1301,5,10],[1301,5,-20]],f:[46,46],rel:1,at:[1300,30]}),
 sunset:fly({d:10.63,t:[1,2],p:[[1720,70,60],[1600,60,100],[1480,54,140]],l:[[400,60,236],[300,70,240],[200,80,244]],f:[38,34]}),
 night:fly({d:8.12,t:3,p:[[X(4),70,470],[X(4),24,380],[X(4),11,280],[X(4),9,170]],l:[[X(4),20,250],[X(4),16,150],[X(4),20,40],[X(4),30,-90]],f:[52,54],at:[X(4),220]}),
 finale:fly({d:11.70,t:3,p:[[-900,34,520],[-980,48,560],[-1060,74,600],[-1150,112,640]],l:[[-520,96,200],[-560,120,195],[-650,134,240]],f:[48,54],show:46}),
};
/** a cafe on an avenue, with shops beside it: the camera walks along the pavement */
const cafe=()=>{const L=P.buildings.filter(b=>b.enter&&b.type==='cafe'&&b.dir>1&&b.x1<700);return L[self.CAFE||0]};
let S=null,name='',X0=null,near=0;
function place(u){const s=S;let p,l;if(s.train){const c=X0.cars[1].pos,d=X0.dir||1;p=V(X(6)-mix(12.5,11,u),c[1]+mix(9,4.5,u),c[2]+d*mix(36,21,u));l=V(c[0],c[1]+1.5,c[2]-d*4)}
 else if(s.door){const b=X0,o=b.dir===2?1:-1,x=b.door[0]+o*3.1,z=b.door[1];p=V(x,0,mix(z+6.3,z+2,u));l=V(x-o*1.6,0,z-14);p.y=g(p.x,p.z)+2.4;l.y=g(x,z)+2.9}
 else if(s.orbit){const o=s.orbit,a=mix(...o.a,u),r=mix(...o.r,u);p=V(o.c[0]+Math.sin(a)*r,mix(...o.y,u),o.c[2]+Math.cos(a)*r);l=V(o.c[0],mix(...o.ly,u),o.c[2])}
 else{p=s.P.getPointAt(u);l=s.L.getPoint(u);if(s.rel){p.y+=g(p.x,p.z);l.y+=g(p.x,p.z)}}
 return[p,l]}
/** how near the camera comes to a wall, along the whole shot */
export function check(n){S=SH[n];if(S.train||S.door)return'-';let best=1e9,w='';for(let i=0;i<=60;i++){const [p]=place(i/60);let d=p.y-g(p.x,p.z);if(d<best&&d<4){best=d;w='ground '+i}for(const b of P.buildings)for(const t of b.tiers){const q=Math.hypot(Math.max(t.x0-p.x,0,p.x-t.x1),Math.max(0,p.y-t.y1),Math.max(t.z0-p.z,0,p.z-t.z1));if(q<best){best=q;w=(b.name||b.type)+' at '+(i/60).toFixed(2)}}}return best.toFixed(1)+' m, '+w}
function aim(u){const [p,l]=place(u);if(S.shake!==0){/* a breath of movement, as from a real aircraft */const t=clock*.9;p.y+=Math.sin(t*1.3)*.05;p.x+=Math.sin(t)*.05}
 Mi.M.cine={p:p.toArray(),l:l.toArray()};const a=S.at||[l.x,l.z];pl.x=p.x;pl.z=p.z;pl.y=Math.max(g(p.x,p.z)+12,p.y);pl.vx=pl.vy=pl.vz=0;pl.fly=true;pl.ground=false;pl.gone=true;K.fig.visible=false;if(p.y<130)Pe.focus(...a);return[p,l]}
let clock=0,fog0=0;
function sky(u){const t=S.t;if(!fog0)fog0=M.U.uFog.value;if(Array.isArray(t)){const k=sm(u);G.R.toneMappingExposure=M.applyPreset(t[0],t[1],k,L);fog0=M.U.uFog.value;farShadow(G.R,G.B.world,Pr.moving3)}M.U.uFog.value=fog0*(S.fog??1)}
function set(p,l,u){cam.up.set(0,1,0);const dn=Math.hypot(l.x-p.x,l.z-p.z)<20&&p.y-l.y>100;if(dn)cam.up.set(0,0,-1);cam.position.copy(p);cam.lookAt(l);if(S.roll)cam.rotateZ(mix(...S.roll,u));cam.fov=mix(...S.f,u);cam.updateProjectionMatrix();cam.updateMatrixWorld()}
export async function start(n){S=SH[n];name=n;if(!S)throw'no shot '+n;G.quality(0);Pe.setReach(45);Pe.setCrowd(S.crowd||300);for(const o of G.B.lod)if(!o.t)o.d=Math.max(o.d,2500);L.sun.shadow.mapSize.set(4096,4096);L.sun.shadow.map?.dispose();L.sun.shadow.map=null;G.begin();G.Ev.set(0);Mi.stop?.();G.setTime(0);const t=Array.isArray(S.t)?S.t[0]:S.t;We.reset(0);Fw.stop();Fw.show.auto=false;clock=0;G.now(t);fog0=M.U.uFog.value;
 if(S.door){X0=cafe();S.at=[X0.door[0]+(X0.dir===2?4:-4),X0.door[1]-20]}
 if(S.train){X0=Tr.trains.find(t=>t.line==='sky'&&t.cars[0].pos[0]>250);const run=()=>{Mi.M.cine={p:[X(6)-30,30,0],l:[X(6),10,0]};pl.x=X(6);pl.z=0;pl.y=40;pl.fly=true;pl.gone=true;G.sim(.1)};for(let i=0;i<1500;i++){run();const q=Tr.trains.find(t=>t.line==='sky'&&t.v>9&&Math.abs(t.cars[1].pos[0]-X(6))<5&&Math.abs(t.cars[1].pos[2]-30)<60&&t.dwell<=0);if(q){X0=q;break}}const c=X0.cars[1],z=c.pos[2];run();X0.dir=Math.sign(X0.cars[1].pos[2]-z)}
 const [p,l]=place(0);set(p,l,0);for(let i=0;i<(S.warm??50);i++){aim(0);G.sim(.1)}
 if(S.show!=null){Fw.start();for(let i=0;i<S.show*10;i++){aim(0);G.sim(.1)}}
 return Math.round(S.d*FPS)}
/** e: how many frames to go on by (previews skip some) */
export function frame(i,e=1,draw=true){const u=glide(i/Math.max(1,Math.round(S.d*FPS)-1),S.soft);const n=Math.ceil(e/3);for(let q=0;q<n;q++){clock+=e/n/FPS;aim(u);G.sim(e/n/FPS)}sky(u);const [p,l]=aim(u);set(p,l,u);if(!draw)return'';G.draw();return document.querySelector('canvas').toDataURL('image/jpeg',.96)}
