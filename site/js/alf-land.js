// The shape of Alfheim, after Triune's picture: a lake between cliffs. A paved promenade runs along the western shore and climbs to the great bridge;
// the bridge leads over the gorge to the palace of the elves on its hill, and from the cliffs on both sides of it the falls come down into the lake.
// Everything here is about the ground itself and holds for every version of the realm: what is built or grown on it is in alfheim.js.
import * as T from 'three';
import {clamp,lerp,smooth} from './util.js';
import {vn,fbm,h1,inPoly,edgeIn} from './vana-land.js';
export {vn,fbm,h1,inPoly,edgeIn};
export const G=2,GX=-230,GZ=-270,GW=266,GH=251,X1=GX+(GW-1)*G,Z1=GZ+(GH-1)*G;
/** a smooth line through points, a point about every d metres */
const line=(P,d,closed=false)=>{const cv=new T.CatmullRomCurve3(P.map(p=>new T.Vector3(p[0],p[2]??0,p[1])),closed,'centripetal'),n=Math.round(cv.getLength()/d);return cv.getSpacedPoints(n).slice(0,closed?n:n+1).map(p=>[p.x,p.z,p.y])};
// ---- where things are ----
export const LAND={x:0,z:150,y:8},TREE={x:-10.5,z:64,y:7.2,r:5.4};
/** the bridge: from, to, middle, half width, height of its deck, number of arches */
export const BRIDGE={x0:-35,x1:85,z:-80,w:4.1,y:17,n:5};
/** the palace: middle, the way it faces, height of the forecourt and of the platform it stands on; the platform's outline in its own axes (u to the right, v to the front) */
export const PAL={x:178,z:-94,a:-.62,y:17,top:22.5,P:[[-26,34],[26,34],[40,20],[42,-24],[28,-42],[-28,-42],[-42,-24],[-40,20]]};
export const palPt=(u,v)=>[PAL.x+u*Math.cos(PAL.a)+v*Math.sin(PAL.a),PAL.z-u*Math.sin(PAL.a)+v*Math.cos(PAL.a)];
const COURT=palPt(0,59);
/** the ways: half width, points [x,z,height]. The first is the promenade of the picture */
export const WAYS=[
 {w:5.2,p:[[0,172,8.4],[0,150,8],[1,128,7.6],[4,108,7.2],[5,90,7],[2,72,7],[-5,54,7],[-16,38,7.4],[-28,22,8.4],[-38,4,10],[-44,-18,12.2],[-46,-40,14.6],[-46,-60,16.4],[-44,-80,17]]},
 {w:4.1,p:[[-46,-80,17],[-35,-80,17]]},
 {w:4.1,p:[[85,-80,17],[98,-78,17],[114,-69,17],[127,-56,17],[COURT[0],COURT[1],17]]},
 {w:2.2,p:[[-30,20,8.7],[-48,26,9.6],[-66,22,11],[-84,8,12.6],[-96,-12,14],[-98,-34,15.4],[-84,-54,16.4],[-64,-66,16.8],[-46,-66,16.7]]},
 {w:1.8,p:[[-3,57,7],[3,46,5.6],[9,34,3.4],[12,22,1.5],[12.5,14,.75]]},
 {w:2.3,p:[[COURT[0],COURT[1],17],[164,-27,17],[194,-23,17],[222,-38,17],[238,-66,17],[242,-96,17]]},
 {w:1.7,p:[[-44,-80,17],[-45,-100,16.8],[-34,-124,16.7],[-14,-138,16.6]]}];
/** round paved places: x, z, radius, height */
export const PLAZAS=[[COURT[0],COURT[1],13,17.03],[-46,-78,9.5,17.02],[LAND.x,LAND.z,9,8.03],[-14,-138,5,16.63],[242,-98,7,17.03],[13,13,3.4,.78],[-24,69,10.5,7.42]];
export const LINES=WAYS.map(W=>({w:W.w,p:line(W.p,1)}));
const near=new Map();for(const W of LINES)for(let i=0;i<W.p.length;i++){const p=W.p[i],k=Math.floor(p[0]/8)*1000+Math.floor(p[1]/8);(near.get(k)||near.set(k,[]).get(k)).push([W,i])}
const wo=[9,0];
/** [how far it is from the edge of the nearest way or round place (negative: on it; 9: far off), how high that lies] */
export function way(x,z){let d=9,y=0;const i=Math.floor(x/8),j=Math.floor(z/8);
 for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const [W,k] of near.get((i+u)*1000+j+v)||[]){const p=W.p[k],q=W.p[Math.min(k+1,W.p.length-1)],dx=q[0]-p[0],dz=q[1]-p[1],L=dx*dx+dz*dz,t=L?clamp(((x-p[0])*dx+(z-p[1])*dz)/L,0,1):0,e=Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t)-W.w;if(e<d){d=e;y=lerp(p[2],q[2],t)}}
 for(const p of PLAZAS){const e=Math.hypot(x-p[0],z-p[1])-p[2];if(e<d||e<0){if(e<0||e<d){d=Math.min(d,e);y=p[3]}}}wo[0]=d;wo[1]=y;return wo}
export const path=(x,z)=>way(x,z)[0];
// ---- the lake ----
export const LAKE=line([[44,152],[84,162],[124,148],[156,116],[176,78],[192,46],[204,14],[170,8],[140,-6],[112,-24],[94,-44],[80,-62],[78,-104],[62,-130],[28,-133],[-6,-130],[-28,-114],[-38,-92],[-37,-74],[-24,-54],[-6,-26],[9,4],[19,34],[25,64],[26,95],[29,126]],3,true);
const LB=[Math.min(...LAKE.map(p=>p[0]))-40,Math.max(...LAKE.map(p=>p[0]))+40,Math.min(...LAKE.map(p=>p[1]))-40,Math.max(...LAKE.map(p=>p[1]))+40];
/** how far a point lies inside the lake (negative: on land); -40 where that no longer matters */
export const lakeIn=(x,z)=>x<LB[0]||x>LB[1]||z<LB[2]||z>LB[3]?-40:edgeIn(LAKE,x,z);
// ---- the cliffs: high places that end in walls of rock. edge: the line of the wall; back: how its outline closes behind; top: its height ----
const ROCK=[
 {id:'shelf',top:()=>9.5,edge:[[84,-50],[97,-31],[114,-14],[134,0],[154,9],[178,18],[207,20],[240,9],[268,-18],[300,-46]],back:[[330,-90],[200,-70],[110,-60]]},
 {id:'north',top:(x,z)=>16.6-.5*Math.max(0,z+70)+.11*Math.max(0,-142-z)+1.2*Math.max(0,fbm(x*.04,z*.04)-.45)*smooth(-128,-150,z),edge:[[-8,-48],[-24,-61],[-33,-77],[-32,-96],[-22,-112],[-2,-123],[28,-127],[58,-123],[76,-113],[86,-103]],back:[[88,-340],[-300,-340],[-300,-66],[-60,-58]]},
 {id:'palace',top:(x,z)=>17+.10*Math.max(0,-150-z)+.08*Math.max(0,x-256),edge:[[88,-112],[82,-94],[82,-67],[91,-54],[106,-42],[122,-29],[140,-17],[158,-11],[179,-3],[207,-3],[236,-14],[257,-42],[268,-80],[300,-118]],back:[[330,-130],[330,-340],[86,-340]]},
 {id:'isle1',top:()=>3.4,edge:[[106,9],[113,2],[122,7],[121,16],[112,18]],closed:true},{id:'isle2',top:()=>3.9,edge:[[140,27],[150,20],[162,24],[161,35],[149,38]],closed:true},{id:'isle3',top:()=>2.2,edge:[[56,-42],[62,-46],[68,-42],[66,-36],[58,-35]],closed:true}];
export const MESAS=ROCK.map(q=>{const E=line(q.edge,1.5,!!q.closed);const P=[...E,...(q.back||[])],o={id:q.id,top:q.top,E,P,closed:!!q.closed,x0:Math.min(...P.map(p=>p[0])),x1:Math.max(...P.map(p=>p[0])),z0:Math.min(...P.map(p=>p[1])),z1:Math.max(...P.map(p=>p[1]))};
 /* which way is out */o.N=E.map((p,i)=>{const a=E[q.closed?(i+E.length-1)%E.length:Math.max(0,i-1)],b=E[q.closed?(i+1)%E.length:Math.min(E.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[1]-a[1])/l,-(b[0]-a[0])/l]});const k=E.length>>1;if(inPoly(P,E[k][0]+o.N[k][0]*.6,E[k][1]+o.N[k][1]*.6))for(const n of o.N){n[0]*=-1;n[1]*=-1}return o});
const inside=(M,x,z)=>x>M.x0&&x<M.x1&&z>M.z0&&z<M.z1&&inPoly(M.P,x,z);
/** the nearest point of a wall: [number of the point, distance] */
export function wallNear(M,x,z){let b=1e9,k=0;for(let i=0;i<M.E.length;i++){const d=(M.E[i][0]-x)**2+(M.E[i][1]-z)**2;if(d<b){b=d;k=i}}return[k,Math.sqrt(b)]}
// ---- streams and falls. Each stream runs to the edge of its cliff and goes over it ----
export const STREAMS=[
 {m:'north',w:5.4,p:[[4,-262],[-2,-220],[10,-180],[12,-150],[8,-125]],y:16.35},
 {m:'north',w:6.4,p:[[66,-262],[74,-214],[60,-176],[54,-148],[51,-124.5]],y:16.35},
 {m:'palace',w:4.2,p:[[180,-19],[172,-18],[166,-8]],y:16.8},
 {m:'shelf',w:7.4,p:[[166,0],[165,7],[164,13]],y:9.25},
 {m:'shelf',w:2.6,p:[[112,-30],[118,-22],[121,-9]],y:9.3}].map(q=>{const M=MESAS.find(o=>o.id===q.m),e=q.p.at(-1),[k]=wallNear(M,e[0],e[1]),P=[...q.p.slice(0,-1),M.E[k]];return{...q,M,k,p:line(P,1.5),n:M.N[k],e:M.E[k]}});
/** [distance from the edge of the nearest stream (negative: in it), height of its water] */
const so=[9,0];export function stream(x,z){so[0]=9;for(const q of STREAMS)for(const p of q.p){const d=Math.hypot(x-p[0],z-p[1])-q.w;if(d<so[0]){so[0]=d;so[1]=q.y}}return so}
/** how far the rock stands out in front of the edge at point i of wall M; k: 0 at the foot, 1 at the top. Behind the falls it steps back */
export function rockOut(M,i,k){let f=0;for(const q of STREAMS)if(q.M===M)f=Math.max(f,1-smooth(q.w*.8,q.w*1.4,Math.abs(i-q.k)*1.5));const s=i*1.5,c=Math.floor(s/5+.8*Math.sin(k*3+s*.05)),b=h1(c,Math.floor(k*4+h1(c)*3)),r=1.7+2.8*b+1.9*vn(s*.14,k*3)+3.2*Math.pow(1-k,2.2);return M.closed?.9+r*.5:lerp(r,1+1.8*(1-k),f)}
// ---- the land ----
function base(x,z){let h=lerp(7.3,16.4,smooth(44,-72,z))+1.6*(fbm(x*.03,z*.03)-.45);h+=13*smooth(-104,-240,x)+7*smooth(-70,-150,x)*fbm(x*.02+4,z*.02)+12*smooth(168,232,z)*(1-.6*smooth(60,10,x)*smooth(-60,-10,x));
 /* east and south of the lake: meadows that rise to the hills */if(x>40){const e=smooth(40,90,x);h=lerp(h,2.4+.085*Math.max(0,x-170)+.12*Math.max(0,z-160)+3*fbm(x*.025,z*.025+7),e)}return h}
/** flat ground for houses and pavilions: x, z, radius, height (null: as it lies), how softly it ends */
const pads=[];
/** houses of the elves: x, z, which way the door looks (0: south, + east), kind of furniture */
export const HOMES=[[-54,38,2.75,'home'],[-74,34,2.6,'weaver'],[-78,-6,.95,'home'],[-108,4,1.45,'music'],[-114,-30,1.55,'home'],[-86,-34,-1.45,'books'],[-98,-68,.6,'home'],[-68,-82,.1,'kitchen'],[208,-8.5,3.05,'books'],[228,-20,2.55,'home'],[222,-62,1.35,'music']];
export const HR=4.7;for(const [x,z] of HOMES)pads.push([x,z,HR+2.6,null,5]);
/** open pavilions: x, z, radius, sides, turn */
export const PAVS=[[-24,69,6.6,8,.2],[-21,24,3.8,6,.1],[-33,-22,3.8,6,0],[184,-12,3.7,6,.3],[-14,-138,3.4,6,.5236],[242,-98,4.6,6,0]];
for(const [x,z,r] of PAVS)pads.push([x,z,r+2,null,5]);
for(const p of pads)p[3]=x_(p[0],p[1]);function x_(x,z){for(const M of[...MESAS].reverse())if(inside(M,x,z))return Math.max(base(x,z)*(M.id==='north'?1:0),M.top(x,z));return base(x,z)}
{const w=way(PAVS[0][0],PAVS[0][1]);pads.find(p=>p[0]===PAVS[0][0])[3]=7.4;for(const [i,k] of[[4,16.6],[5,17]])pads.find(p=>p[0]===PAVS[i][0])[3]=k}
export const padY=(x,z)=>pads.find(p=>p[0]===x&&p[1]===z)?.[3];
function raw(x,z){let h=base(x,z);for(const [a,b,r,y,f] of pads){const d=Math.hypot(x-a,z-b);if(d<r+f)h=lerp(h,y,1-smooth(r,r+f,d))}
 let on=null;for(const M of MESAS)if(inside(M,x,z)){on=M;h=M.id==='north'?Math.max(h,M.top(x,z)):M.top(x,z)}
 if(!on){const k=lakeIn(x,z);if(k>-34){if(k<0){const b=.25+(-k)*.30+.5*smooth(0,-3,k)+.006*k*k;h=lerp(Math.min(h,b),h,smooth(-18,-34,k));if(k>-6)h=Math.max(h,.1)}else h=Math.min(h,.16-Math.min(4.6,k*.34)-(k>1?.12:0))}}
 else if(!on.closed){const s=stream(x,z);if(s[0]<3)h=lerp(h,Math.min(h,s[1]-lerp(1.1,-.2,smooth(-2,1.2,s[0]))),1-smooth(1.2,3,s[0]))}
 const w=way(x,z);if(w[0]<7&&!(on&&on.closed)){const y=w[1]-.12,f=Math.abs(h-y)>2?7:4.5;h=lerp(y,h,smooth(.9,f,w[0]))}
 return h}
const H=new Float32Array(GW*GH);let made=false;
/** works the grid out, a few rows at a time */
export function* shape(){if(made)return;for(let j=0;j<GH;j++){for(let i=0;i<GW;i++)H[j*GW+i]=raw(GX+i*G,GZ+j*G);if((j&1)===1)yield}made=true}
export const node=(i,j)=>H[clamp(j,0,GH-1)*GW+clamp(i,0,GW-1)];
/** height of the bare ground, as it is drawn */
export function level(x,z){const u=clamp((x-GX)/G,0,GW-1.001),v=clamp((z-GZ)/G,0,GH-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*GW+i;return a+b<1?H[k]+(H[k+1]-H[k])*a+(H[k+GW]-H[k])*b:H[k+GW+1]+(H[k+GW]-H[k+GW+1])*(1-a)+(H[k+1]-H[k+GW+1])*(1-b)}
/** height of the water at a point, or null on dry land */
export function water(x,z){let y=null;if(lakeIn(x,z)>-2.5)y=0;if(z<20){const s=stream(x,z);if(s[0]<1.5&&level(x,z)<s[1]&&level(x,z)>s[1]-3)y=s[1]}return y!==null&&level(x,z)<y?y:null}
export function deep(x,z){const y=water(x,z);return y!==null&&y-level(x,z)>1.35}
/** inside or close to something built: nothing grows there */
export function taken(x,z,m=0){for(const [a,b] of HOMES)if(Math.hypot(x-a,z-b)<HR+1+m)return true;for(const [a,b,r] of PAVS)if(Math.hypot(x-a,z-b)<r+.8+m)return true;const c=Math.cos(PAL.a),s=Math.sin(PAL.a),u=(x-PAL.x)*c-(z-PAL.z)*s,v=(x-PAL.x)*s+(z-PAL.z)*c;if(Math.abs(u)<44+m&&v>-44-m&&v<36+m)return true;if(Math.abs(u)<11+m&&v>0&&v<50+m)return true;return Math.hypot(x-TREE.x,z-TREE.z)<TREE.r+m||Math.hypot(x-LAND.x,z-LAND.z-9)<4+m}
/** close to the edge of a cliff */
export const brink=(x,z)=>{let b=99;for(const M of MESAS)if(x>M.x0-9&&x<M.x1+9&&z>M.z0-9&&z<M.z1+9)b=Math.min(b,wallNear(M,x,z)[1]);return b};
