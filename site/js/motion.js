// How bodies move: blending without jumps, a walk and a run whose feet stay where they are put, legs that solve themselves,
// and what everybody does while standing still. No drawing and no game state in here, so that any figure can use it.
import {clamp,lerp} from './util.js';
export const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
/** a table [[x,y],...] read between its lines */
export const tab=(L,x)=>{if(x<=L[0][0])return L[0][1];for(let i=1;i<L.length;i++)if(x<L[i][0])return lerp(L[i-1][1],L[i][1],(x-L[i-1][0])/(L[i][0]-L[i-1][0]));return L[L.length-1][1]};
/** slow, never repeating drift between -1 and 1 */
export const drift=(t,s=0)=>(Math.sin(t+s*7.3)+.6*Math.sin(t*1.71+s*3.1)+.35*Math.sin(t*2.93+s*5.7))/1.95;
/** a breath: in a little faster than out, then a rest. 0 to 1 */
export const breath=t=>{const u=((t%1)+1)%1;return u<.4?sm(0,.4,u):1-sm(.44,.9,u)};

/** Many numbers that follow their target exactly, yet never jump. When the target changes abruptly (cut), the difference is carried
 *  along, with the speed the body had, and dies away. Quick poses stay crisp, because nothing lags behind in between. */
export class Blend{constructor(n){this.o=new Float64Array(n);this.off=new Float64Array(n);this.v=new Float64Array(n);this.ov=new Float64Array(n);this.fresh=true}
 /** t: target, w: how fast a difference dies away (30 snappy, 8 soft) */
 step(t,dt,w,cut){const {o,off,v,ov}=this,n=o.length;if(this.fresh){for(let i=0;i<n;i++){o[i]=t[i];off[i]=v[i]=ov[i]=0}this.fresh=false;return o}if(dt<1e-5)return o;
  const e=Math.exp(-w*dt);for(let i=0;i<n;i++){if(cut){off[i]=o[i]-t[i];v[i]=clamp(ov[i],-14,14)*.6}const j=v[i]+w*off[i];off[i]=(off[i]+j*dt)*e;v[i]=(v[i]-w*j*dt)*e;const q=t[i]+off[i];ov[i]=(q-o[i])/dt;o[i]=q}return o}}
/** one number on a spring: w stiffness, z damping (1: no overshoot) */
export class Spring{constructor(w=12,z=1,x=0){this.w=w;this.z=z;this.x=x;this.v=0}to(t,dt,w=this.w){const n=Math.max(1,Math.ceil(dt*w*2)),h=dt/n;for(let i=0;i<n;i++){this.v+=((t-this.x)*w*w-2*this.z*w*this.v)*h;this.x+=this.v*h}return this.x}}

// ---- walking and running ----
const CAD=[[0,.55],[1.5,1.13],[3,1.55],[6.5,1.85],[12,2.15],[20,2.5],[60,3.2],[205,4]],DUTY=[[0,.64],[1.5,.6],[3,.44],[6.5,.265],[12,.19],[20,.165],[60,.15]],LIFT=[[0,.05],[1.5,.05],[3,.14],[6.5,.30],[12,.42],[25,.52]];
/** steps per second (both feet once) at speed v */
export const cadence=v=>tab(CAD,v);
/** where one foot is: u 0..1 from the moment it lands, v speed, k: size of the body. out: z (ahead is negative) and y (above the ground) of the ankle, p pitch
 *  (toes down is negative), free: 0 while it stands, 1 in the middle of its way through the air. The ankle rolls over the ball of the foot when the heel comes up:
 *  that carries it up and ahead, and is what lets a long step end without the hips having to drop. */
export function foot(u,v,k,out){u-=Math.floor(u);const b=tab(DUTY,v),T=Math.min(v*b/cadence(v)/k,1.12),run=sm(2.2,4.5,v),zf=-T*lerp(.39,.31,run),zb=zf+T,off=lerp(-.72,-1.05,run),hit=lerp(.28,.08,run);out.on=u<b;let up=0;
 if(u<b){const s=u/b;out.z=lerp(zf,zb,s);const q=sm(lerp(.50,.40,run),1,s);out.p=hit*(1-sm(0,.22,s))+off*Math.pow(q,1.5);out.free=0}
 else{const s=(u-b)/(1-b),m=T/b*(1-b)*lerp(.5,.3,run),s2=s*s,s3=s2*s;out.z=(2*s3-3*s2+1)*zb+(s3-2*s2+s)*m+(3*s2-2*s3)*zf+(s3-s2)*m;const mid=lerp(-.75,-1.45,run);
  out.p=s<.35?lerp(off,mid,sm(0,.35,s)):lerp(mid,hit,sm(.35,.92,s));up=tab(LIFT,v)*Math.sin(Math.PI*Math.pow(s,.86));out.free=Math.min(sm(0,.25,s),1-sm(.7,1,s))}
 const t=Math.max(0,-out.p),h=Math.max(0,out.p);out.y=.145*Math.sin(t)-.105*(1-Math.cos(t))+.05*Math.sin(h)+up;out.z-=.105*Math.sin(t)+.145*(1-Math.cos(t));return out}

// ---- legs ----
// A leg is {H:[x,y,z] hip, hz: how far its holder is tilted, k:[x,y,z] knee from hip, a:[x,y,z] ankle from knee}. Thigh turns y, x, z; the knee bends about x.
const ang=(y,z)=>Math.atan2(z,y),wrap=a=>a-Math.PI*2*Math.round(a/(Math.PI*2));
export {wrap};
/** ankle for given angles, in the frame of the hips */
export function ankle(L,x,y,z,b,o){const {k,a,H}=L,c=Math.cos(b),s=Math.sin(b);let X=k[0]+a[0],Y=k[1]+a[1]*c-a[2]*s,Z=k[2]+a[1]*s+a[2]*c,q;const cz=Math.cos(z),sz=Math.sin(z);q=X*cz-Y*sz;Y=X*sz+Y*cz;X=q;const cx=Math.cos(x),sx=Math.sin(x);q=Y*cx-Z*sx;Z=Y*sx+Z*cx;Y=q;const cy=Math.cos(y),sy=Math.sin(y);q=X*cy+Z*sy;Z=-X*sy+Z*cy;X=q;const ch=Math.cos(L.hz),sh=Math.sin(L.hz);o[0]=H[0]+X*ch-Y*sh;o[1]=H[1]+X*sh+Y*ch;o[2]=H[2]+Z;return o}
/** longest reach of a leg that still bends a little */
export const reach=L=>L.max||(L.max=.996*(Math.hypot(L.k[1],L.k[2])+Math.hypot(L.a[1],L.a[2])));
/** the angles that put the ankle at t: out = [x, y, z, knee]. step: while walking a folded leg stays in line, instead of throwing the knee out to the side for a few centimetres at the foot */
export function solve(L,t,y,out,step){const {k,a,H}=L,ch=Math.cos(L.hz),sh=Math.sin(L.hz),dx=t[0]-H[0],dy=t[1]-H[1],dz=t[2]-H[2],cy=Math.cos(y),sy=Math.sin(y);const X1=dx*ch+dy*sh,Y=-dx*sh+dy*ch;const X=X1*cy-dz*sy,Z=X1*sy+dz*cy;
 const x0=k[0]+a[0],lk=Math.hypot(k[1],k[2]),la=Math.hypot(a[1],a[2]),d=clamp(Math.sqrt(Math.max(.01,X*X+Y*Y+Z*Z-x0*x0)),Math.abs(lk-la)+.12,reach(L));
 const b=wrap(ang(k[1],k[2])-ang(a[1],a[2]))-Math.acos(clamp((d*d-lk*lk-la*la)/(2*lk*la),-1,1)),c=Math.cos(b),s=Math.sin(b),vy=k[1]+a[1]*c-a[2]*s,vz=k[2]+a[1]*s+a[2]*c,r=Math.hypot(x0,vy);
 const zm=step?.05+.5*sm(.45,.85,r):1.2,z=clamp(Math.asin(clamp(X/r,-.98,.98))-Math.atan2(x0,-vy),-zm,zm),yy=x0*Math.sin(z)+vy*Math.cos(z);out[0]=wrap(ang(Y,Z)-ang(yy,vz));out[1]=y;out[2]=z;out[3]=b;return out}

// ---- standing still ----
// names of the numbers a pose is made of
export const CH=['bx','by','bz','hx','hy','hz','lax','lay','laz','rax','ray','raz','le','re','ln','rl','dy','sx','hr','grip'];
export const I=Object.fromEntries(CH.map((n,i)=>[n,i]));
/** how each hero stands. w: feet apart, l r: left and right foot ahead or behind, tl tr: toes out, arm: swing, out, elbow; sway, breath: how much */
export const STAND={
 power:{w:.205,l:.02,r:-.03,tl:.34,tr:.36,arm:[-.06,.17,.24],bx:.05,sway:.8,breath:1.25,rate:.21},
 speed:{w:.13,l:-.07,r:.10,tl:.14,tr:.32,arm:[.10,.16,.62],bx:-.05,sway:1.2,breath:1.2,rate:.36,dy:-.03,bounce:1},
 vigil:{w:.17,l:-.09,r:.11,tl:.18,tr:.46,arm:[.05,.14,.38],bx:-.04,sway:.8,breath:.9,rate:.24,dy:-.022,scan:1},
 magic:{w:.12,l:-.05,r:.06,tl:.16,tr:.36,arm:[.16,.24,.62],bx:.02,sway:1.1,breath:1,rate:.2,float:1},
 stretch:{w:.15,l:.03,r:-.06,tl:.25,tr:.3,arm:[.0,.13,.22],bx:.0,sway:1.6,breath:1,rate:.25},
 thor:{w:.215,l:-.05,r:.06,tl:.36,tr:.42,arm:[-.04,.16,.30],bx:.05,sway:.8,breath:1.35,rate:.19},
 freya:{w:.125,l:.05,r:-.05,tl:.24,tr:.18,arm:[-.02,.12,.24],bx:.03,sway:1.25,breath:1,rate:.22},
 hela:{w:.15,l:-.06,r:.06,tl:.20,tr:.34,arm:[-.04,.22,.36],bx:.045,sway:.7,breath:.9,rate:.17},
 loki:{w:.13,l:-.09,r:.05,tl:.16,tr:.38,arm:[-.03,.17,.30],bx:.02,sway:1.1,breath:.95,rate:.2},
 odin:{w:.19,l:-.05,r:.05,tl:.3,tr:.4,arm:[-.02,.14,.24],bx:.03,sway:.5,breath:1.2,rate:.16}};
/** ready to fight: one foot ahead, knees soft */
export const READY={w:.16,l:-.20,r:.20,tl:.10,tr:.62};
// Small things to do while waiting: [seconds, {name of number: value}]. Numbers that are not named keep on breathing.
const hipsL={lax:-.62,lay:-.42,laz:-.62,le:1.30},hipsR={rax:-.62,ray:.42,raz:.62,re:1.30};
export const DO={
 proud:{d:7.5,k:[[.9,{...hipsL,...hipsR,bx:.10,hx:.06,grip:.9}],[6.4,{...hipsL,...hipsR,bx:.12,hx:.04,grip:.9}]]},
 fist:{d:4.6,k:[[.8,{rax:.35,ray:.28,raz:.22,re:1.50,hx:-.42,hy:-.34,grip:.1}],[1.6,{rax:.40,ray:.28,raz:.22,re:1.58,hx:-.45,hy:-.34,grip:1}],[2.3,{rax:.38,ray:.50,raz:.22,re:1.55,hx:-.45,hy:-.28,grip:1}],[3.4,{rax:.38,ray:.28,raz:.22,re:1.55,hx:-.40,hy:-.24,grip:.95}]]},
 roll:{d:3.6,k:[[.7,{lax:-.35,rax:-.35,laz:-.34,raz:.34,le:.7,re:.7,bx:.08,hz:.20}],[1.5,{lax:.30,rax:.30,laz:-.30,raz:.30,le:.8,re:.8,bx:-.07,hz:-.22,hx:-.1}],[2.4,{lax:-.25,rax:-.25,laz:-.28,raz:.28,le:.5,re:.5,bx:.09,hz:.02,hx:.05}]]},
 rollL:{d:3.4,k:[[.7,{lax:-.40,laz:-.36,le:.8,bx:.06,bz:.05,hz:-.20}],[1.5,{lax:.35,laz:-.34,le:.9,bx:-.04,bz:-.03,hz:.16}],[2.3,{lax:-.2,laz:-.25,le:.4,bx:.06}]]},
 sky:{d:5.2,k:[[1.1,{hx:.52,hy:.35,bx:.10,by:.12}],[2.6,{hx:.56,hy:-.30,bx:.10,by:-.12}],[4,{hx:.30,hy:-.42,bx:.06}]]},
 jog:{d:3.4,step:1,k:[[.4,{lax:.35,rax:.35,le:1.6,re:1.6,laz:-.16,raz:.16,bx:-.10,grip:.8}],[2.9,{lax:.35,rax:.35,le:1.6,re:1.6,laz:-.16,raz:.16,bx:-.10,grip:.8}]]},
 shake:{d:3,shake:1,k:[[.5,{lax:.10,rax:.10,laz:-.42,raz:.42,le:.35,re:.35,hz:.18}],[1.4,{laz:-.42,raz:.42,le:.35,re:.35,hz:-.2}],[2.4,{laz:-.3,raz:.3,le:.3,re:.3,hz:0}]]},
 watch:{d:4,k:[[.7,{lax:.75,lay:-1.05,laz:-.10,le:1.75,hx:-.42,hy:.22,by:-.08}],[2.4,{lax:.78,lay:-1.05,laz:-.10,le:1.78,hx:-.45,hy:.24,by:-.08}],[3.2,{hx:.05,hy:-.4}]]},
 glove:{d:5,k:[[.8,{lax:.62,lay:-.95,laz:-.08,le:1.6,rax:.72,ray:.85,raz:.04,re:1.55,hx:-.40,hy:.10}],[1.7,{lax:.62,lay:-.80,laz:-.08,le:1.6,rax:.80,ray:.95,raz:.04,re:1.62,hx:-.42,hy:.10}],[2.5,{lax:.62,lay:-.95,laz:-.08,le:1.6,rax:.68,ray:.80,raz:.04,re:1.52,hx:-.42,hy:.12}],[3.9,{lax:.45,lay:-.8,laz:-.1,le:1.3,hx:-.1,hy:.0}]]},
 scan:{d:6,k:[[1.1,{hy:.85,by:.28,hx:-.02,dy:-.05}],[2.4,{hy:.80,by:.26,dy:-.05}],[3.7,{hy:-.85,by:-.30,hx:-.02,dy:-.05}],[5,{hy:-.75,by:-.26,dy:-.04}]]},
 cross:{d:8,k:[[1,{lax:.42,lay:-1.10,laz:-.05,le:1.62,rax:.50,ray:1.05,raz:.05,re:1.78,bx:.05}],[6.8,{lax:.42,lay:-1.10,laz:-.05,le:1.62,rax:.50,ray:1.05,raz:.05,re:1.78,bx:.05}]]},
 palm:{d:6,glow:1,k:[[1,{rax:.40,ray:.20,raz:.24,re:1.30,hx:-.34,hy:-.20,by:.06,grip:0}],[2.6,{rax:.52,ray:.05,raz:.32,re:1.22,hx:-.36,hy:-.24,by:.08,grip:.1}],[4.4,{rax:.44,ray:.25,raz:.20,re:1.34,hx:-.32,hy:-.18,by:.04,grip:0}]]},
 weave:{d:6.5,glow:1,k:[[.9,{lax:.72,lay:-.55,laz:-.12,le:1.25,rax:.72,ray:.55,raz:.12,re:1.25,hx:-.22,grip:.05}],[2.2,{lax:1.05,lay:-.25,laz:-.34,le:.95,rax:.55,ray:.70,raz:.08,re:1.35,by:.12,hx:-.16}],[3.6,{lax:.55,lay:-.70,laz:-.08,le:1.35,rax:1.05,ray:.25,raz:.34,re:.95,by:-.12,hx:-.16}],[5.1,{lax:.75,lay:-.5,laz:-.2,le:1.2,rax:.75,ray:.5,raz:.2,re:1.2,hx:-.2}]]},
 reachUp:{d:5.4,k:[[1.2,{lax:2.95,laz:-.12,le:.35,rax:2.95,raz:.12,re:.35,bx:.14,hx:.30}],[2.4,{lax:3.0,laz:-.05,le:.15,rax:3.0,raz:.05,re:.15,bx:.10,bz:.26,hx:.2}],[3.6,{lax:3.0,laz:-.05,le:.15,rax:3.0,raz:.05,re:.15,bx:.10,bz:-.26,hx:.2}],[4.4,{lax:1.4,laz:-1.0,le:.3,rax:1.4,raz:1.0,re:.3,bz:0}]]},
 twist:{d:4.4,k:[[.8,{by:.85,hy:.3,lax:.2,laz:-.7,le:1.2,rax:.6,raz:.5,re:1.2}],[1.9,{by:-.85,hy:-.3,lax:.6,laz:-.5,le:1.2,rax:.2,raz:.7,re:1.2}],[3.1,{by:.55,hy:.2,lax:.2,laz:-.5,le:.9,rax:.4,raz:.4,re:.9}]]},
 beard:{d:5.4,k:[[1,{lax:.88,lay:-.55,laz:.02,le:2.12,hx:-.12,hy:.12}],[1.9,{lax:.70,lay:-.60,laz:.02,le:1.86,hx:-.05,hy:.14}],[2.8,{lax:.88,lay:-.55,laz:.02,le:2.12,hx:-.12,hy:.10}],[3.9,{lax:.68,lay:-.60,laz:.02,le:1.82,hx:.02,hy:-.05}]]},
 hair:{d:4.6,k:[[1,{rax:1.55,ray:.35,raz:.55,re:2.25,hz:.14,hx:-.06,hy:-.18}],[1.9,{rax:1.35,ray:.10,raz:.72,re:2.15,hz:.20,hx:.05,hy:-.28}],[2.9,{rax:.5,ray:.1,raz:.5,re:1.1,hz:0,hx:.08,hy:.2}]]},
 hipR:{d:7,k:[[1,{...hipsR,bz:-.05,hz:.08,by:-.08}],[5.8,{...hipsR,bz:-.05,hz:.06,by:-.08}]]},
 bowlook:{d:4.4,k:[[.9,{lax:.55,lay:-.35,laz:-.12,le:1.0,hx:-.36,hy:.30,by:-.08}],[2.6,{lax:.62,lay:-.25,laz:-.12,le:1.05,hx:-.30,hy:.34,by:-.08}],[3.4,{hx:.1,hy:-.1}]]},
 nod:{d:3.6,k:[[.9,{hx:-.26,hy:.10}],[1.9,{hx:-.22,hy:-.06}],[2.6,{hx:.10}]]}};
export const HABITS={power:['proud','fist','roll','sky','scan'],speed:['jog','shake','watch','twist','roll'],vigil:['scan','glove','cross','roll','sky'],magic:['palm','weave','sky','scan'],stretch:['reachUp','twist','proud','fist','shake'],thor:['beard','rollL','sky','scan'],freya:['hair','hipR','bowlook','sky'],odin:['beard','nod','scan','sky'],hela:['palm','scan','weave','roll'],loki:['palm','weave','scan','hipR']};
/** put a small thing to do over a pose: P the numbers, t seconds since it began */
export function perform(g,t,P){const L=g.L||(g.L=(()=>{const o={};for(const [s,q]of g.k)for(const n in q)(o[n]||=[]).push([s,q[n]]);return o})());for(const n in L){const p=L[n],i=I[n],base=P[i];let a=[0,base],b=null;for(const q of p){if(t<q[0]){b=q;break}a=q}b||=[g.d,base];P[i]=lerp(a[1],b[1],sm(a[0],b[0],t))}}
