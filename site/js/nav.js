// GPS: the streets, the bridge, the island roads and the ferry as one net, the shortest way through it, and what is shown of it while you travel:
// the line on both maps, arrows on the road, the next turn beside the round map and a pin over the place itself.
// For missions and the story: to({x,z,name}) shows the way to any spot, clear() ends it, S.t is the place it leads to. story:true keeps it on during a mission.
import * as T from 'three';
import * as P from './plan.js';
import * as K from './player.js';
import {bridgeY} from './build.js';
import {clamp,lerp} from './util.js';
const {pl}=K,I=P.isle,BL=P.black,hyp=Math.hypot,ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** the colour of the way, on the maps and on the road */export const COL='#ff5bd6';
/** t: the place, pts: the way as points {x,z}, s: how far along it he is, turns: what to do where, left: metres to go, air: he is not on the ground, so it points straight there */
export const S={t:null,pts:[],at:[],len:0,s:0,turns:[],left:0,air:false,shown:false,arrows:true};
try{S.arrows=localStorage.getItem('shc-arrows')!=='0'}catch{}
export function setArrows(v){S.arrows=v;try{localStorage.setItem('shc-arrows',v?'1':'0')}catch{}}
export const group=new T.Group();
// ---- the net ----
let N=null,E=null;/* nodes {x,z,e:[edge numbers]}, edges {a,b,L,n: name, r: which land, one: only this way with the traffic (+1 a to b, -1 b to a, 0 both), k: bridge or ferry} */
export const DIAG='the old diagonal road',BRIDGE='East River Bridge',FERRY='the Blackwater ferry';
function net(){if(N)return;N=[];E=[];const node=(x,z)=>N.push({x,z,e:[]})-1,edge=(a,b,n,r,one=0,k='')=>{const i=E.push({a,b,n,r,one,k,L:Math.max(.01,hyp(N[a].x-N[b].x,N[a].z-N[b].z))})-1;N[a].e.push(i);N[b].e.push(i)};
 /* the city's grid, and the old diagonal that cuts across it */const c=new Map(),at=(i,j)=>{const k=i*100+j;if(!c.has(k))c.set(k,node(P.ax(i),P.S[j].z));return c.get(k)},D=P.DIAG,on=new Map()/* crossings of the diagonal: "a3,15" on an avenue between two streets, "s3,14" on a street between two avenues */,cut=[];
 {const put=(t,x,z,key)=>cut.push({t,x,z,key});for(let j=11;j<=19;j++){const z=P.S[j].z,t=(z-D.a[1])/D.d[1],x=D.a[0]+D.d[0]*t,i=Math.floor((x-P.ax(0))/P.PITCH+1e-6);put(t,x,z,'s'+i+','+j)}{const t=(P.ax(3)-D.a[0])/D.d[0],z=D.a[1]+D.d[1]*t;let j=0;while(P.S[j+1].z<z)j++;put(t,P.ax(3),z,'a3,'+j)}cut.sort((a,b)=>a.t-b.t);
  let last=null;for(const q of cut){let n=null;for(let i=2;i<=4&&n==null;i++)for(let j=11;j<=19;j++)if(hyp(P.ax(i)-q.x,P.S[j].z-q.z)<13){n=at(i,j);break}if(n==null){n=node(q.x,q.z);on.set(q.key,n)}if(last!=null&&last!==n)edge(last,n,DIAG,'c');last=n}}
 const line=(a,b,key,n,one)=>{const m=on.get(key);if(m==null)edge(a,b,n,'c',one);else{edge(a,m,n,'c',one);edge(m,b,n,'c',one)}};
 for(let i=0;i<P.NA;i++)for(let j=0;j<P.NR;j++)if(P.aveAt(i,j))line(at(i,j),at(i,j+1),'a'+i+','+j,P.AVE[i],i%2?1:-1);
 for(let j=0;j<=P.NR;j++)for(let i=0;i<P.NA-1;i++)if(P.strAt(j,i)&&!(j===P.TRANSIT.bridgeJ&&i===6)/* the ramp of the bridge */)line(at(i,j),at(i+1,j),'s'+i+','+j,P.streetName(j),P.WIDE.has(j)?0:j%2?1:-1);
 /* Brickhaven */const h=[];for(let i=0;i<I.NB;i++)h.push(I.S.map(s=>node(I.BX[i],s.z)));for(let i=0;i<I.NB;i++)for(let j=0;j<=I.NR;j++){if(j<I.NR)edge(h[i][j],h[i][j+1],I.AVE[i],'i');if(i<I.NB-1&&I.strAt(j,i))edge(h[i][j],h[i+1][j],I.STREET[j],'i')}
 edge(at(6,P.TRANSIT.bridgeJ),h[1][I.MAIN],BRIDGE,'',0,'bridge');
 /* Blackwater: its roads are curves, so every point of them is a crossing */const R=BL.ROADS.map(r=>r.l.map(p=>node(...p)));R.forEach((q,k)=>{for(let i=1;i<q.length;i++)edge(q[i-1],q[i],BL.ROADS[k].n,'b');for(const e of[q[0],q[q.length-1]]){let b=null,d=14;R.forEach((o,m)=>{if(m!==k)for(const n of o){const l=hyp(N[n].x-N[e].x,N[n].z-N[e].z);if(l<d){d=l;b=n}}});if(b!=null&&b!==e)edge(e,b,BL.ROADS[k].n,'b')}});
 /* the trail that begins behind the research station: the way there leads across its yard, past the houses */{const j=BL.ROADS.findIndex(r=>r.dirt&&r.p[0][1]===340);if(j>0){const a=R[2][R[2].length-1],l=[a,node(-1745,212),node(-1745,335),R[j][0]];for(let i=1;i<4;i++)edge(l[i-1],l[i],BL.ROADS[j].n,'b')}}
 /* the ferry, and the way from the first avenue down to it */const fz=P.FERRY;let j=0;while(P.S[j+1].z<fz)j++;const f=node(P.ax(0),fz),q=node(P.westX(fz)+4,fz);const old=N[at(0,j)].e.find(i=>E[i].n===P.AVE[0]&&(E[i].a===at(0,j+1)||E[i].b===at(0,j+1)));if(old!=null){const o=E[old];o.k='gone';for(const n of[o.a,o.b])N[n].e=N[n].e.filter(i=>i!==old)}edge(at(0,j),f,P.AVE[0],'c',-1);edge(f,at(0,j+1),P.AVE[0],'c',-1);edge(f,q,'Ferry landing','c');edge(q,R[0][0],FERRY,'',0,'ferry')}
const land=x=>x>I.MID?'i':x<BL.MID?'b':'c';
/** the nearest spot on a road: {e, u: metres from its a end, x, z, d}. here: where he is now, who may be on the bridge or the ferry */
function snap(x,z,here){net();const r=land(x);let b=null;for(let i=0;i<E.length;i++){const e=E[i];if(e.k==='gone')continue;const A=N[e.a],B=N[e.b],ux=(B.x-A.x)/e.L,uz=(B.z-A.z)/e.L,u=clamp((x-A.x)*ux+(z-A.z)*uz,0,e.L),X=A.x+ux*u,Z=A.z+uz*u,d=hyp(X-x,Z-z);if(e.r!==r&&!(here&&!e.r&&d<(e.k==='ferry'?30:9)&&!P.onLand(x,z)||here&&e.k==='bridge'&&d<9&&pl.y>K.terrain(x,z)+2))continue;if(!b||d<b.d)b={e:i,u,x:X,z:Z,d}}return b}
/** the shortest way between two spots on roads. dir: the way he is riding, so that it does not begin with a turn on the spot */
function search(a,b,dir){const D=new Float64Array(E.length*2).fill(1e12),from=new Int32Array(E.length*2).fill(-1),heap=[];/* a state is an edge and the way it is driven: 2e from a to b, 2e+1 back */
 const push=(k,d)=>{let i=heap.push([d,k])-1;while(i){const p=i-1>>1;if(heap[p][0]<=d)break;heap[i]=heap[p];i=p}heap[i]=[d,k]},pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=l[0])break;heap[i]=heap[c];i=c}heap[i]=l}return t};
 const cost=(e,back,m)=>m*(e.one&&e.one>0===back?1.3:1)*(e.n==='Lookout Trail'?1.6:1),head=(e,back)=>Math.atan2(N[e.b].x-N[e.a].x,-(N[e.b].z-N[e.a].z))+(back?Math.PI:0);
 const A=E[a.e];let best=1e12,end=-1;if(a.e===b.e){best=cost(A,b.u<a.u,Math.abs(b.u-a.u))+(dir!=null&&Math.abs(ang(head(A,b.u<a.u)-dir))>2?90:0);end=-2}
 for(const back of[0,1]){const k=a.e*2+back,c=cost(A,!!back,back?a.u:A.L-a.u)+(dir!=null&&Math.abs(ang(head(A,back)-dir))>2?90:0);D[k]=c;push(k,c)}
 while(heap.length){const [d,k]=pop();if(d>D[k])continue;if(d>=best)break;const e=E[k>>1],n=k&1?e.a:e.b,h=head(e,k&1);for(const m of N[n].e){const f=E[m],back=f.b===n;if(m===k>>1)continue;const turn=Math.abs(ang(head(f,back)-h)),c=d+(turn>.55?22:0);if(m===b.e){const t=c+cost(f,back,back?f.L-b.u:b.u);if(t<best){best=t;end=k}}const q=m*2+(back?1:0),g=c+cost(f,back,f.L);if(g<D[q]-1e-6){D[q]=g;from[q]=k;push(q,g)}}}
 if(end===-1)return null;const o=[{x:b.x,z:b.z,n:E[b.e].n,k:E[b.e].k}];if(end!==-2)for(let k=end;k!==-1;k=from[k]){const e=E[k>>1],n=N[k&1?e.a:e.b];o.push({x:n.x,z:n.z,n:e.n,k:e.k})}o.push({x:a.x,z:a.z});return o.reverse()/* n: the road that leads to this point */}
// ---- the way ----
let off=0,wait=0,made=0;
/** works out the way anew from where he is */
export function plan(){const t=S.t;if(!t)return;const a=snap(pl.x,pl.z,true),b=snap(t.x,t.z),L=[{x:pl.x,z:pl.z}],r=a&&b&&!(hyp(t.x-pl.x,t.z-pl.z)<a.d+b.d)&&search(a,b,hyp(pl.vx,pl.vz)>4?Math.atan2(pl.vx,-pl.vz):null);
 if(r)for(const p of r)if(hyp(p.x-L[L.length-1].x,p.z-L[L.length-1].z)>.5)L.push(p);else if(L.length>1)Object.assign(L[L.length-1],{x:p.x,z:p.z});if(hyp(t.x-L[L.length-1].x,t.z-L[L.length-1].z)>.5)L.push({x:t.x,z:t.z,n:'',k:'foot'});
 S.pts=L;S.at=[0];for(let i=1;i<L.length;i++)S.at.push(S.at[i-1]+hyp(L[i].x-L[i-1].x,L[i].z-L[i-1].z));S.len=S.at[S.at.length-1];S.s=0;off=0;S.left=S.len;S.turns=turns();made++;road=[];roadK=-1}
let seg=0;/** the spot s metres along the way */
export function spot(s,o={}){const A=S.at,L=S.pts;s=clamp(s,0,S.len);if(!(A[seg]<=s))seg=0;while(seg<L.length-2&&A[seg+1]<s)seg++;const a=L[seg],b=L[seg+1]||a,k=(s-A[seg])/((A[seg+1]??s)-A[seg]||1);o.x=lerp(a.x,b.x,k);o.z=lerp(a.z,b.z,k);o.i=seg+1;return o}
const way=(s,d)=>{const a=spot(s),b=spot(s+d);return Math.atan2(b.x-a.x,-(b.z-a.z))};
/** where he has to do something: {s, a: how far round, to the right above 0, n: into which road, k} */
function turns(){const o=[],L=S.pts;for(let i=1;i<L.length-1;i++){const s=S.at[i],n=L[i+1].n,k=L[i+1].k;if(k==='ferry'){o.push({s,a:0,n:FERRY,k:'ferry'});continue}if(L[i].k==='ferry'||k==='foot'||i===1&&s<6)continue;const r=Math.min(12,s,S.len-s),a=ang(way(s,r)-way(s-r,r));/* on Blackwater the points lie close: only the sharpest spot of a bend counts */if(Math.abs(a)<.6||L[i].n===n&&Math.abs(a)<2.6)continue;const l=o[o.length-1];if(l&&s-l.s<14&&!l.k){if(Math.abs(a)>Math.abs(l.a))Object.assign(l,{s,a});l.n=n;continue}o.push({s,a,n,k:k==='bridge'?'bridge':''})}
 return o}
/** t: {x,z,name, r: how near counts as there} */
export function to(t){S.t={r:13,name:'Your marker',...t};wait=0;plan();return S.t}
export function clear(){S.t=null;S.pts=[];S.at=[];S.turns=[];S.len=S.left=0;S.shown=false;S.air=false;road=[];roadK=-1}
/** every frame. on: he is out in the city, nothing else has the say. Returns true in the moment he arrives */
export function step(dt,on){S.shown=!!(on&&S.t);if(!S.shown){draw(false);return false}const t=S.t,D=hyp(t.x-pl.x,t.z-pl.z),deck=pl.x>P.ax(6)&&pl.x<1160&&Math.abs(pl.z-302)<9;S.air=pl.fly||!pl.under&&!pl.ride&&!deck&&pl.y>K.terrain(pl.x,pl.z)+(pl.bike?25:9)&&P.onLand(pl.x,pl.z);
 if(D<t.r&&Math.abs(pl.y-K.terrain(t.x,t.z))<12){clear();draw(false);return true}
 if(S.air||pl.under||pl.ride){S.left=D;off=9;draw(false);return false}
 /* how far along he is: look near the last spot first */let b=1e9,bs=S.s;for(let i=1;i<S.pts.length;i++){if(S.at[i]<S.s-70||S.at[i-1]>S.s+260)continue;const A=S.pts[i-1],B=S.pts[i],l=S.at[i]-S.at[i-1]||1,u=clamp(((pl.x-A.x)*(B.x-A.x)+(pl.z-A.z)*(B.z-A.z))/l,0,l),d=hyp(A.x+(B.x-A.x)*u/l-pl.x,A.z+(B.z-A.z)*u/l-pl.z)+Math.abs(S.at[i-1]+u-S.s)*.02;if(d<b){b=d;bs=S.at[i-1]+u}}
 S.s=bs;S.left=S.len-bs;wait-=dt;/* riding the wrong way along it counts as leaving it */const v=hyp(pl.vx,pl.vz),wrong=v>5&&S.left>30&&Math.abs(ang(Math.atan2(pl.vx,-pl.vz)-way(bs,8)))>2.3;const ferry=S.pts.some((p,i)=>p.k==='ferry'&&bs>=S.at[i-1]-2&&bs<=S.at[i]+2);
 off=b>(ferry?45:20)||wrong&&!ferry?off+dt:0;if(off>.5&&wait<=0){plan();wait=1.6}draw(S.arrows&&!ferry);return false}
/** the next thing to do: {k, a, d: metres to it, text, sub} */
export function next(){const t=S.t;if(!t)return null;if(S.air||pl.under||pl.ride)return{k:'air',a:ang(Math.atan2(t.x-pl.x,-(t.z-pl.z))-pl.yaw),d:S.left,text:'Straight there'};const q=S.turns.find(q=>q.s>S.s+(q.k==='ferry'?-4:3));if(S.pts.some((p,i)=>p.k==='ferry'&&S.s>S.at[i-1]+4&&S.s<S.at[i]-4))return{k:'ferry',a:0,d:0,text:'Stay on the ferry'};
 if(!q)return{k:'end',a:0,d:S.left,text:t.name};const n=q.n,A=Math.abs(q.a);return{k:q.k||'turn',a:q.a,d:q.s-S.s,text:q.k==='ferry'?'Ride onto the ferry':A>2.6?'Turn round':!n?'Turn '+(q.a>0?'right':'left'):n==='Ferry landing'?'To the ferry':n}}
export const far=d=>d<305?Math.max(0,Math.round(d*3.281/(d<30?10:50))*(d<30?10:50))+' ft':(d/1609.3).toFixed(1)+' mi';
// ---- arrows on the road ----
const GAP=9,CNT=15;let mesh=null,road=[],roadK=-1,vis=0;const m4=new T.Matrix4(),q0=new T.Quaternion(),e0=new T.Euler(0,0,0,'YXZ'),v0=new T.Vector3(),v1=new T.Vector3();
/** how high the road is there, y: the height just before it. Cars and loose things are not the road */
const height=(x,z,y)=>{const s=pl.step;pl.step=1.4;let g=K.groundAt(x,z,y+.9,K.solidsAt(x,z).filter(o=>!o.car&&!o.item&&!o.moto&&!(o.y1-y>.5&&o.x1-o.x0<9&&o.z1-o.z0<9)));pl.step=s;return Math.abs(g-y)>3.5?y:g};
export function init(){const s=new T.Shape([[0,1.15],[1.3,-.25],[1.3,-1.15],[0,.2],[-1.3,-1.15],[-1.3,-.25]].map(p=>new T.Vector2(...p))),g=new T.ShapeGeometry(s);g.rotateX(-Math.PI/2);mesh=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:new T.Color('#ff2fc4').multiplyScalar(1.25),transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,side:T.DoubleSide,toneMapped:false}),CNT);mesh.frustumCulled=false;mesh.renderOrder=4;mesh.visible=false;group.add(mesh)}
function draw(on){if(!mesh)return;mesh.visible=on&&S.left>8;if(!mesh.visible)return;/* each arrow keeps its place on the road, so its height is asked for once */const k0=Math.ceil((S.s+5)/GAP);if(k0!==roadK){if(k0<roadK)road=[];roadK=k0;road=road.filter(r=>r.k>=k0);let l=road[road.length-1];for(let k=l?l.k+1:k0;k<k0+CNT;k++){const s=k*GAP;if(s>S.len-3)break;const a=spot(s-5),b=spot(s+5),c=spot(s),x=(a.x+b.x+2*c.x)/4,z=(a.z+b.z+2*c.z)/4,y=S.pts[c.i]?.k==='bridge'?bridgeY.f(x):height(x,z,l?l.y:pl.y);l={k,x,z,y,p:0,r:Math.atan2(b.x-a.x,-(b.z-a.z)),no:S.pts[c.i]?.k==='ferry'};road.push(l)}for(let i=0;i<road.length;i++){const a=road[Math.max(0,i-1)],b=road[Math.min(road.length-1,i+1)],d=hyp(b.x-a.x,b.z-a.z);road[i].p=d>1?clamp(Math.atan2(b.y-a.y,d),-.4,.4):0}}
 let n=0;for(const r of road){const d=r.k*GAP-S.s,q=r.no?0:clamp((d-3)/5,0,1)*clamp((GAP*CNT-d)/40,0,1);if(q<=.02)continue;e0.set(r.p,-r.r,0);q0.setFromEuler(e0);const w=1+d*.004;m4.compose(v0.set(r.x,r.y+.09+d*.0012,r.z),q0,v1.set(q*w,1,q*w*(1+d*.012)));mesh.setMatrixAt(n++,m4)}mesh.count=n;mesh.instanceMatrix.needsUpdate=true}
// ---- on the maps ----
/** the way as a path in city metres. w: width of the line in metres */
export function line(g,w){if(!S.t||!S.pts.length)return;g.save();g.lineJoin=g.lineCap='round';const dash=(a,b)=>{g.beginPath();g.moveTo(a.x,a.z);g.lineTo(b.x,b.z);g.setLineDash([w*.2,w*2]);g.stroke();g.setLineDash([])},L=S.pts;
 if(S.air||pl.under||pl.ride){g.strokeStyle='#12141f';g.lineWidth=w*1.5;dash(pl,S.t);g.strokeStyle=COL;g.lineWidth=w;dash(pl,S.t);g.restore();return}
 const s=spot(S.s),i0=s.i;for(const [c,k] of[['#12141f',1.7],[COL,1]]){g.strokeStyle=c;g.lineWidth=w*k;g.beginPath();g.moveTo(s.x,s.z);let e=L.length;while(e>i0&&(L[e-1].k==='foot'))e--;for(let i=i0;i<e;i++)g.lineTo(L[i].x,L[i].z);g.stroke();for(let i=Math.max(i0,e);i<L.length;i++)dash(L[i-1],L[i])}g.restore()}
/** the pin at the place. r: its half width */
export function pin(g,x,y,r){g.save();g.translate(x,y);g.beginPath();g.arc(0,-r*1.7,r,Math.PI*.82,Math.PI*2.18);g.lineTo(0,0);g.closePath();g.lineJoin='round';g.lineWidth=r*.45;g.strokeStyle='#12141f';g.stroke();g.fillStyle=COL;g.fill();g.beginPath();g.arc(0,-r*1.7,r*.38,0,7);g.fillStyle='#12141f';g.fill();g.restore()}
/** on the round map: at the rim while it is further away */
export function onMini(g,w,s){if(!S.shown)return;const X=(S.t.x-pl.x)*s,Z=(S.t.z-pl.z)*s,c=Math.cos(-pl.yaw),n=Math.sin(-pl.yaw),x=X*c-Z*n,y=X*n+Z*c,l=hyp(x,y),k=Math.min(1,(w/2-24)/(l||1));pin(g,w/2+x*k,w/2+y*k+(k<1?10:0),k<1?9:11)}
/** the sign for the next turn, on a square of side w */
export function sign(g,w,n){g.clearRect(0,0,w,w);g.save();g.translate(w/2,w/2);g.scale(w/64,w/64);g.lineCap='butt';g.lineJoin='round';g.strokeStyle=g.fillStyle='#fff';g.lineWidth=8;const tip=(x,y,a)=>{g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,-13);g.lineTo(13,4);g.lineTo(-13,4);g.closePath();g.fill();g.restore()};
 if(n.k==='ferry'){g.beginPath();g.moveTo(-26,6);g.lineTo(26,6);g.lineTo(18,20);g.lineTo(-18,20);g.closePath();g.fill();g.fillRect(-14,-8,28,11);g.fillRect(-4,-20,8,10)}
 else if(n.k==='end'){g.fillStyle=COL;pin(g,0,26,16)}
 else if(n.k==='air'){g.rotate(n.a);g.beginPath();g.moveTo(0,-26);g.lineTo(18,22);g.lineTo(0,12);g.lineTo(-18,22);g.closePath();g.fill()}
 else if(Math.abs(n.a)>2.6){const q=n.a>0?1:-1;g.beginPath();g.moveTo(-q*12,26);g.lineTo(-q*12,-6);g.arc(0,-6,12,q>0?Math.PI:0,q>0?0:Math.PI,q<0);g.lineTo(q*12,8);g.stroke();tip(q*12,10,Math.PI)}
 else{const a=n.a,x=Math.sin(a)*17,y=-4-Math.cos(a)*17,q=a>0?-6:a<0?6:0;g.beginPath();g.moveTo(q,28);g.lineTo(q,-4);g.lineTo(q+x,y);g.stroke();tip(q+x*1.05,y,a)}
 g.restore()}
/** for tests: how many roads, and whether every one can be reached from the first */
export function check(){net();const seen=new Set([0]),o=[0];while(o.length){const n=o.pop();for(const i of N[n].e){const e=E[i],m=e.a===n?e.b:e.a;if(!seen.has(m)){seen.add(m);o.push(m)}}}return{nodes:N.length,edges:E.filter(e=>e.k!=='gone').length,cut:N.filter((n,i)=>n.e.length&&!seen.has(i)).length}}
export const roads=()=>{net();return{N,E}};
