// Lightning. A bolt is one jagged channel grown by halving: every half of it is bent again, so it is crooked at every size, and thinner branches
// leave it at an angle and fade out. A bolt from the sky first feels its way down, then flashes, and flashes again along the same channel
// a few hundredths of a second later, without the branches. Both ends can be tied to something that moves (a hand, an enemy); the whole bolt
// is stretched along with them each frame, after the figure has its pose, so it never comes loose.
import * as T from 'three';
import {clamp,lerp} from './util.js';
import * as F from './fx.js';
export const group=new T.Group();
const B=48,N=6000,H=900,rn=(a,b)=>a+(b-a)*Math.random(),gs=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.15;
const uI=[],uA=[],uB=[];for(let i=0;i<B;i++){uI.push(new T.Vector4());uA.push(new T.Vector3());uB.push(new T.Vector3())}
const uni={uI:{value:uI},uA:{value:uA},uB:{value:uB},uPx:{value:new T.Vector2(1,900)}};
const quad=new T.PlaneGeometry(1,1),pool=n=>{const g=new T.InstancedBufferGeometry(),a={};g.index=quad.index;g.setAttribute('position',quad.attributes.position);for(const k of['iA','iB','iS','iN'])g.setAttribute(k,a[k]=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage));for(let i=0;i<n;i++)a.iS.array[i*4]=-1;return{g,a,n,h:0,own:new Int32Array(n)}};
const core=pool(N),halo=pool(H);
// iA, iB: the two ends and how thick it is there. iS: which bolt, how far along each end is, brightness (over 1: a branch, less 2). iN: the bends at both ends
const VS=`uniform vec4 uI[${B}];uniform vec3 uA[${B}],uB[${B}];uniform vec2 uPx;attribute vec4 iA,iB,iS,iN;varying vec2 vQ;varying vec3 vW;
 vec3 at(vec3 p,float t,int k){return(viewMatrix*vec4(p+mix(uA[k],uB[k],t),1.)).xyz;}`;
const OUT={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
const TAIL='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// the channel: round-ended pieces that are not added up where they overlap, so the bends do not turn into beads
const mc=new T.ShaderMaterial({...OUT,uniforms:uni,blendEquation:T.MaxEquation,blendEquationAlpha:T.AddEquation,vertexShader:VS+`varying float vL;void main(){int k=int(iS.x);vec4 I=k<0?vec4(0.):uI[k];bool br=iS.w>1.;float i=(br?I.y*(iS.w-2.):I.x*iS.w);if(k<0||I.z<=0.||min(iS.y,iS.z)>I.z)i=0.;else if(I.z<1.&&max(iS.y,iS.z)>I.z-.05)i+=.5;
  if(i<.004){gl_Position=vec4(9.,9.,9.,1.);return;}
  vec3 a=at(iA.xyz,iS.y,k),b=at(iB.xyz,iS.z,k);float z=max(.05,-.5*(a.z+b.z)),px=z*uPx.x,w0=mix(iA.w,iB.w,.5),w=max(w0,.62*px);i*=clamp(w0/w*1.6,.16,1.);
  vec2 d=b.xy/max(.05,-b.z)-a.xy/max(.05,-a.z);float l=length(d);d=l>1e-6?d/l:vec2(0.,1.);vec2 s=vec2(-d.y,d.x);float r=w*3.4,e=position.y+.5;vec3 p=mix(a,b,e);p.xy+=s*position.x*2.*r+d*(e*2.-1.)*r;
  vL=l*z;vQ=vec2(position.x*2.*r,mix(-r,vL+r,e))/w;vL/=w;vW=vec3(i,0.,0.);gl_Position=projectionMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec2 vQ;varying vec3 vW;varying float vL;void main(){float d=length(vec2(vQ.x,vQ.y-clamp(vQ.y,0.,max(vL,0.))));float g=exp(-d*d*1.9),h=exp(-d*1.55)*smoothstep(3.4,2.,d);vec3 c=(vec3(9.,9.6,12.)*g+vec3(1.05,1.25,4.2)*h)*vW.x;if(c.b<.01)discard;gl_FragColor=vec4(c,1.);${TAIL}}`});
// the lit air around it: one wide soft ribbon along the coarse course of the channel
const mh=new T.ShaderMaterial({...OUT,uniforms:uni,vertexShader:VS+`void main(){int k=int(iS.x);vec4 I=k<0?vec4(0.):uI[k];float i=I.x*iS.w*step(1.,I.z);if(i<.004){gl_Position=vec4(9.,9.,9.,1.);return;}
  bool e=position.y>0.;vec3 p=e?at(iB.xyz,iS.z,k):at(iA.xyz,iS.y,k);vec3 t=mat3(viewMatrix)*(e?iB.xyz-iA.xyz+iN.xyz*iN.w:iB.xyz-iA.xyz);vec3 s=cross(t,normalize(p));float l=length(s);s=l>1e-5?s/l:vec3(1.,0.,0.);float w=max(e?iB.w:iA.w,5.*max(.05,-p.z)*uPx.x);p+=s*position.x*2.*w;vQ=position.xy*2.;vW=vec3(i,0.,0.);gl_Position=projectionMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec2 vQ;varying vec3 vW;void main(){float x=abs(vQ.x),a=(exp(-x*x*9.)*.7+exp(-x*3.2)*.3)*smoothstep(1.,.6,x)*vW.x;gl_FragColor=vec4(vec3(.30,.46,1.25)*a,1.);${TAIL}}`});
for(const [p,m,o] of[[core,mc,10],[halo,mh,9]]){p.m=new T.Mesh(p.g,m);p.m.frustumCulled=false;p.m.renderOrder=o;p.m.visible=false;p.g.instanceCount=p.n;group.add(p.m)}
let ids=0;const live=new Array(B).fill(null);
function piece(P,b,a,c,wa,wc,ta,tc,i,n){const s=P.h;P.h=(s+1)%P.n;const q=s*4,{iA,iB,iS,iN}=P.a;iA.array.set([a[0],a[1],a[2],wa],q);iB.array.set([c[0],c[1],c[2],wc],q);iS.array.set([b.k,ta,tc,i],q);if(n)iN.array.set(n,q);P.own[s]=b.id;b.at.push(P,s);mark(P,s)}
function mark(P,s){const r=P.r||=[];const l=r[r.length-1];if(l&&s<=l[1]+1&&s>=l[0])l[1]=Math.max(l[1],s);else r.push([s,s])}
function send(P){if(!P.r?.length)return;for(const k in P.a){const a=P.a[k];/* a range stays until it has been drawn once; three.js clears it then */if(a.updateRanges.length>60){a.clearUpdateRanges();a.addUpdateRange(0,P.n*4)}else for(const [s,e] of P.r)a.addUpdateRange(s*4,(e-s+1)*4);a.needsUpdate=true}P.r.length=0}
/** a crooked line from a to b: bend the middle, then the middles of the halves, and so on */
function course(a,b,seg,rough,bow){const L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||.01,lv=clamp(Math.round(Math.log2(L/seg)),2,7),n=1<<lv,p=new Array(n+1);p[0]=a;p[n]=b;let d=L*rough;for(let st=n;st>1;st>>=1){for(let i=st>>1;i<n;i+=st){const u=p[i-(st>>1)],v=p[i+(st>>1)],t=st===n&&n>4?.5+rn(-.1,.1):.5+rn(-.12,.12);p[i]=[0,1,2].map(k=>lerp(u[k],v[k],t)+gs()*d+(bow&&st===n?bow[k]:0))}d*=.54}return p}
function grow(b,p,w0,w1,t0,t1,i0,i1){const n=p.length-1;for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n;piece(core,b,p[i],p[i+1],lerp(w0,w1,u),lerp(w0,w1,v),lerp(t0,t1,u),lerp(t0,t1,v),lerp(i0,i1,u))}}
function branch(b,p,i,L,w,t,deep){const n=p.length-1,s=p[i],q=p[Math.min(n,i+Math.max(2,n>>3))],d=[0,1,2].map(k=>q[k]-s[k]),l=Math.hypot(...d)||1,o=[gs(),gs()*.7,gs()],m=Math.hypot(...o)||1,an=rn(.35,.95),e=[0,1,2].map(k=>s[k]+(d[k]/l*Math.cos(an)+o[k]/m*Math.sin(an))*L);
 const c=course(s,e,b.seg*(deep?1.1:1),.17),br=deep?.45:.8;grow(b,c,w,w*.25,t,Math.min(1,t+.25*L/b.L),2+br,2.02);if(!deep&&c.length>8)for(let j=0;j<2;j++)if(Math.random()<.6)branch(b,c,(c.length*rn(.15,.6))|0,L*rn(.25,.5),w*.55,t,true)}
const val=v=>v?(v.isVector3?[v.x,v.y,v.z]:v):null;
/** lightning from a to b (points, or functions that say where the end is now). o: w half width of the channel, br about how many branches, life seconds,
    a brightness, sky a bolt that comes down and flashes more than once, re seconds until it jumps to a new course, glow size of the light at its start, rough, bow */
export function strike(a,b,o={}){let k=live.indexOf(null);if(k<0){k=0;for(let i=1;i<B;i++)if(live[i].t/live[i].T>live[k].t/live[k].T)k=i;free(k)}
 const fa=typeof a==='function'?a:null,fb=typeof b==='function'?b:null,A=[...(fa?val(fa()):a)],C=[...(fb?val(fb()):b)],L=Math.hypot(C[0]-A[0],C[1]-A[1],C[2]-A[2])||.01,w=o.w??.03,q={k,id:++ids,t:0,T:o.life??.22,o,a,b,fa,fb,A,C,L,at:[],seg:clamp(L/70,.05,2.6),al:o.a??1,s:rn(0,99)};
 if(o.sky){q.lead=o.lead??.05;const r=q.lead;q.st=[[r,1],[r+rn(.05,.09),.55]];if(Math.random()<.75)q.st.push([q.st[1][0]+rn(.05,.13),rn(.5,.9)]);q.T=q.st[q.st.length-1][0]+.24}
 live[k]=q;const p=course(A,C,q.seg,o.rough??(L<3?.15:.11),o.bow),n=p.length-1;grow(q,p,w,w*(o.sky?.9:.65),0,1,1,1);
 for(let j=Math.floor((o.br??2)+Math.random());j>0;j--){const i=Math.max(1,(n*rn(.08,.82))|0);branch(q,p,i,L*rn(.1,.34)*(1-.45*i/n),w*.5,i/n)}
 if(o.halo!==0){const m=Math.max(1,n>>3),g=(o.halo??1)*.5,W=Math.min(w*16,.5+L*.05);for(let i=0;i<n;i+=m){const u=p[i],v=p[i+m],x=p[Math.min(n,i+2*m)];piece(halo,q,u,v,W*(i?1:.25),W*(i+m>=n&&!o.sky?.25:1),i/n,(i+m)/n,g,[x[0]-v[0],x[1]-v[1],x[2]-v[2],i+m<n?1:0])}}
 uI[k].set(0,0,1,0);uA[k].set(0,0,0);uB[k].set(0,0,0);place(q);return q}
function free(k){const q=live[k];if(!q)return;for(let i=0;i<q.at.length;i+=2){const P=q.at[i],s=q.at[i+1];if(P.own[s]===q.id){P.a.iS.array[s*4]=-1;P.own[s]=0;mark(P,s)}}live[k]=null;uI[k].set(0,0,0,0)}
/** where the ends are now */
function place(q){if(q.fa){const v=val(q.fa());uA[q.k].set(v[0]-q.A[0],v[1]-q.A[1],v[2]-q.A[2])}if(q.fb){const v=val(q.fb());if(v)uB[q.k].set(v[0]-q.C[0],v[1]-q.C[1],v[2]-q.C[2])}
 const t=q.t,I=uI[q.k];if(q.st){let m=0,b=0;q.st.forEach(([s,k],i)=>{if(t>=s){const e=Math.exp(-(t-s)*24)*k+.10*Math.exp(-(t-s)*9);m=Math.max(m,e);if(!i)b=Math.exp(-(t-s)*30)}});if(t<q.lead){m=.10;b=.22}I.set(m*q.al,b*q.al,t<q.lead?t/q.lead:1.1,0)}
 else{const u=t/q.T,f=.62+.38*Math.sin(t*170+q.s)*Math.sin(t*97+q.s*3);I.set((1-u*u)*f*q.al,(1-u)*f*q.al,1.1,0)}
 if(q.o.glow&&I.x>.05)F.puff(q.A[0]+uA[q.k].x,q.A[1]+uA[q.k].y,q.A[2]+uA[q.k].z,{once:1,n:1,v:0,r:0,size:q.o.glow*(.8+.4*I.x),c:[1.3,2.1,5],a:.75*Math.min(1,I.x+.2),add:1})}
/** once a frame, after everybody has their pose and before the effects are drawn */
export function step(dt){let any=false;for(let k=0;k<B;k++){let q=live[k];if(!q)continue;q.t+=dt;if(q.t>=q.T){free(k);continue}const re=q.o.re;if(re&&q.t>re&&q.T-q.t>.03){const {a,b,o,T,t}=q;free(k);q=strike(a,b,{...o,life:T-t,br:(o.br??2)*.7});any=true;continue}any=true;place(q)}
 core.m.visible=halo.m.visible=any;send(core);send(halo)}
/** the size of a pixel, for channels too thin to see from afar */
export function view(cam,h){uni.uPx.value.set(2*Math.tan(cam.fov*Math.PI/360)/Math.max(1,h),h)}
export function reset(){for(let k=0;k<B;k++)free(k)}
export const count=()=>live.filter(Boolean).length;
/** for the tests: where the ends of the living bolts are drawn */
export const ends=()=>live.filter(Boolean).map(q=>({a:[0,1,2].map(i=>q.A[i]+uA[q.k].getComponent(i)),b:[0,1,2].map(i=>q.C[i]+uB[q.k].getComponent(i)),fa:!!q.fa,o:q.o}));
