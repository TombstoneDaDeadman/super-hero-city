// Loki's powers: three balls of green fire at a time, daggers, a body for every occasion (wolf, troll, winged hunter, lindworm, other people),
// not being there at all, and portals of his own. His figure: lokihero.js. The creatures he turns into: puppet() in wilds.js; the green fire round them: aura() in foeskin.js.
import * as T from 'three';
import * as Sfx from './sound.js';
import {clamp,lerp} from './util.js';
import * as K from './player.js';
import * as F from './fx.js';
import * as B from './bodies.js';
import * as W from './water.js';
import * as Me from './melee.js';
import * as FS from './foeskin.js';
import {scare} from './people.js';
import {act as arms,cloth,hand,joints,wear,comic,look} from './figure.js';
import {proud} from './odin.js';
import {Twin} from './sigillook.js';
import {foes,hero,st,aimAt,blast,HERO} from './heroes.js';
/* these need the heroes to be there first, so they come later */let Wd=null,Tg=null,walkOn=null;
const {pl}=K,TAU=Math.PI*2,rn=(a,b)=>a+Math.random()*(b-a),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const GREEN=[.5,4.6,1.3],LIME=[2.2,6.4,2.4],DARK=[.02,.10,.035];
let hooks={rumble:()=>{},toast:()=>{},letGo:()=>{}},clock=0;export function init(h){hooks={...hooks,...h}}
export const extra=new T.Group();
/** what he can turn into. fly, walk, run, jump: how it moves; cam, up, side: where the view stands; keep: how much of a blow gets through; H: how high it stands */
export const FORMS={
 wolf:{name:'Wolf',kind:'wolf',size:1.5,glow:.19,walk:6,run:25,jump:15,cam:6.6,up:.35,side:.9,keep:.55,voice:['growl',.85],H:2.1},
 troll:{name:'Troll',kind:'troll',size:2.3,glow:.26,walk:5.4,run:14,jump:13,cam:8.6,up:1.9,side:1.7,keep:.30,voice:['roar',.8],H:4.2},
 hunter:{name:'Winged hunter',kind:'hunter',size:1.45,glow:.21,walk:5,run:9,jump:12,fly:[24,62],cam:9,up:1.0,side:1.2,keep:.55,voice:['screech',.8],H:2.6},
 worm:{name:'Dragon',kind:'worm',size:.95,glow:.26,walk:7,run:19,jump:12,fly:[22,52],cam:14,up:2.8,side:3.4,keep:.28,voice:['roar',.55],H:4}};
/** verb: the job in the control layout, cool: seconds until it can be used again */
export const POWERS=[
 {id:'wolf',name:'Wolf',line:'Become a wolf. Again: himself',verb:'s1',cool:1.2},
 {id:'troll',name:'Troll',line:'Become a troll',verb:'s2',cool:1.2},
 {id:'worm',name:'Dragon',line:'Become the dragon. It flies and breathes green fire',verb:'s3',cool:1.2}];
export const KEYS=[['melee','Two daggers, four blows. As a creature: bite, claw, smash'],['fire','Three balls of green fire. As a creature: pounce, smash, dive, or breathe fire'],['aim','Hold to be invisible. A blow out of nowhere hits much harder'],['a3','Become the winged hunter and fly. Again: himself'],['tri','Pick up or put down'],...POWERS.map(s=>[s.verb,s.line]),['s4','Portal: choose a realm on the World Tree. Again to close it'],['self','Take on the looks of somebody else: nobody attacks him until he strikes'],['jump','Jump. As hunter or dragon: fly']];
const FACES=[{w:'thor',name:'Thor'},{p:'cop',name:'a police officer'},{p:'girl',name:'a woman off the street'},{p:'cap',name:'one of the gang'},{w:'odin',name:'the Allfather himself'}];
export const S={wait:{wolf:0,troll:0,worm:0},form:null,/* the breath that keeps him unseen, 1 to 0 */veil:1,hid:false,/* seconds until he can vanish again after a blow */show:0,guise:-1,gate:null,breath:0,howl:0,mark:null};
const live=f=>!f.dead&&!f.quiet&&f.kind!=='bomb',firm=f=>proud(f)||f.H>7||f.rise>0,mid=f=>[f.p.x,f.H?clamp(pl.y+1,f.p.y+.9,f.p.y+f.H*.8):f.kind==='colossus'?clamp(pl.y+1,f.p.y+3,f.p.y+20):f.p.y+(f.eye||0),f.p.z];
const free=()=>!pl.ride&&!pl.up;
/** the creature he is, or null */export const form=()=>S.form?.id||null;
const deft=()=>S.form?FORMS[S.form.id]:null;
/** whom people take him for */export const face=()=>S.guise>=0?FACES[S.guise].w||'man':'loki';
export const unseen=()=>S.hid||S.guise>=0;
export const takes=()=>deft()?.keep??.62;
// ---- what is made once, unseen ----
let kit=null,job=null;const BALLS=30,bu={uT:{value:0}};
const ballM=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:bu,
 vertexShader:`attribute float aS;varying vec3 vO,vN,vP;varying float vS;uniform float uT;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){vS=aS;vO=position;float f=n3(position*2.6+vec3(aS*37.,-uT*5.,aS*9.));vec3 q=position*(.78+.42*f);
#ifdef USE_INSTANCING
vec4 p=modelViewMatrix*instanceMatrix*vec4(q,1.);vN=mat3(modelViewMatrix)*mat3(instanceMatrix)*position;
#else
vec4 p=modelViewMatrix*vec4(q,1.);vN=mat3(modelViewMatrix)*position;
#endif
vP=p.xyz;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 vO,vN,vP;varying float vS;uniform float uT;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){float l=length(vN),e=l>1e-6?abs(dot(vN/l,normalize(vP))):1.;vec3 q=vO*2.4+vec3(vS*31.,-uT*4.2,vS*7.);float a=n3(q)*.6+n3(q*2.3+vec3(0.,-uT*3.,0.))*.4;float k=clamp(a*1.9+e*.62-.98,0.,1.);vec3 c=mix(vec3(.002,.035,.012),vec3(.03,.95,.16),smoothstep(.05,.42,k));c=mix(c,vec3(1.0,3.4,.7),smoothstep(.50,.92,k));float A=smoothstep(.0,.40,e)*(.55+.45*smoothstep(.02,.25,k));gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*A,A*.85);}`});
/** he himself when nobody else can see him: a shimmer for whoever plays him */
const veilM=()=>new T.ShaderMaterial({transparent:true,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:bu,vertexShader:`#include <common>
 #include <skinning_pars_vertex>
 varying vec3 vN,vP,vW;void main(){
 #include <skinbase_vertex>
 #include <beginnormal_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.);vW=w.xyz;vec4 p=viewMatrix*w;vP=p.xyz;vN=normalMatrix*objectNormal;gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec3 vN,vP,vW;uniform float uT;
 void main(){float l=length(vN),f=1.-abs(dot(l>1e-5?vN/l:vec3(0.,0.,1.),normalize(vP)));float b=.5+.5*sin(vW.y*26.-uT*5.+sin(vW.x*9.+vW.z*7.+uT*2.)*1.6);vec3 c=vec3(.02,.22,.07)*pow(clamp(f,0.,1.),2.6)*(.55+.6*b)+vec3(.001,.007,.003);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb,.05+.16*f);}`});
/** for Loki as an enemy (lokifoe.js): his fire, and its clock */
let flame_=null;export const flame=()=>flame_||={g:new T.IcosahedronGeometry(1,3),m:ballM()};export const burn=dt=>{if(hero!=='loki'){clock+=dt;bu.uT.value=clock;FS.burnOn(dt)}};
export async function prepare(){if(!kit){const m=new T.InstancedMesh(new T.IcosahedronGeometry(1,4),ballM(),BALLS),a=new T.InstancedBufferAttribute(new Float32Array(BALLS),1);m.geometry.setAttribute('aS',a);m.userData.a=a;m.frustumCulled=false;m.count=0;m.visible=false;m.renderOrder=8;extra.add(m);kit={balls:m,ghost:new Twin('live',veilM()),pups:{}};extra.add(kit.ghost.g)}
 await(job||=(async()=>{const [w,t,m]=await Promise.all([import('./wilds.js'),import('./thugs.js'),import('./foemoves.js')]);Wd=w;Tg=t;walkOn=m.pose;await Promise.all([Wd.load('wolf','hunter','troll','worm'),Tg.load()])})().catch(e=>{job=null;console.warn('loki',e.message)}));if(!kit.all&&FS.has('worm'))kit.all=true;return[extra]}
/** every body he can have goes through the graphics card before it is needed */
export async function rehearse(who){await prepare();if(who){kit.ghost.take(who);kit.ghost.hide()}if(kit.all&&!kit.seen){kit.seen=[];for(const k in FORMS){const p=pup(k);p.m.visible=false;extra.add(p.m)}}kit.balls.count=1;return[extra]}
const pup=k=>kit.pups[k]||=Wd.puppet(FORMS[k].kind,FORMS[k]);
export function reset(){if(S.form||S.guise>=0)plain();S.form=null;S.guise=-1;S.hid=false;S.show=0;S.veil=1;S.gate=null;S.breath=0;S.mark=null;burst=0;balls.length=0;embers.clear();st.cloak=false;if(hero==='loki'){pl.gone=pl.thin=false}move();if(kit){kit.ghost.hide();kit.balls.visible=false;for(const k in kit.pups)kit.pups[k].m.visible=false}}
/** how he moves depends on what he is */
function move(){const q=deft(),h=HERO.loki;Object.assign(h,{walk:5.6,run:20,jump:12},q?{walk:q.walk,run:q.run,jump:q.jump}:{});if(q?.fly)h.fly=q.fly;else delete h.fly}
// ---- changing ----
/** green fire closes round him, and something else steps out of it */
function flare(k=1,y=1){F.puff(pl.x,pl.y+y,pl.z,{n:26*k|0,v:3.4*k,dir:[0,3.4*k,0],r:.45*k,life:.75,size:.75*k,grow:1.1*k,c:[.12,1.15,.34],a:.55,add:.8,drag:2});F.puff(pl.x,pl.y+y,pl.z,{n:24*k|0,v:5*k,dir:[0,2.5,0],r:.4*k,life:.8,size:.09,c:LIME,a:1,add:1,drag:1.6,shape:2});for(let i=0;i<3;i++){const a0=rn(0,TAU);let p=null;for(let j=0;j<9;j++){const a=a0+j*.7,r=(.5+.06*j)*k*1.3,e=[pl.x+Math.cos(a)*r,pl.y+j*.26*k,pl.z+Math.sin(a)*r];if(p)F.streak(p,e,{w:.09*k,c:GREEN,a:.7,life:.2+j*.03});p=e}}if(pl.ground)F.ring(pl.x,pl.y+.12,pl.z,3.4*k,{c:[.14,1.9,.5],life:.45})}
/** takes off whatever he has on, without a word */
function plain(){if(S.form){const p=kit?.pups[S.form.id];if(p)p.m.visible=false;S.form=null}if(S.guise>=0){const g=FACES[S.guise];S.guise=-1;if(man){man.m.removeFromParent();man.m.dispose();man=null}if(g.w&&look.now!=='loki'&&hero==='loki')wear('loki')}if(hero==='loki')pl.gone=false}
export function become(id){const q=FORMS[id];if(S.form?.id===id){himself();return true}if(!free()||pl.indoor&&id!=='wolf'||pl.under&&id!=='wolf'){hooks.toast(id==='wolf'?'Not here.':'There is no room here for something that big.');return false}if(!kit?.all){prepare();hooks.toast('One moment.');return false}
 if(st.hold)hooks.letGo();Me.reset();plain();const p=pup(id);if(p.m.parent!==extra)extra.add(p.m);S.form={id,p,t:0};/* it starts where he stands */p.fresh();move();if(!q.fly)pl.fly=false;pl.gone=true;S.breath=0;flare(id==='wolf'?1.2:1.9,q.H*.45);const v=q.voice;Sfx.at(v[0],pl.x,pl.y+1,pl.z,.6,110,v[1]);Sfx.cue('magic',.34,.8);st.shake=Math.max(st.shake,.25);hooks.rumble(.6,.6,260);scare(pl.x,pl.z,id==='wolf'?16:26,0,pl.y);if(id==='hunter'&&!pl.under){pl.fly=true;pl.ground=false;pl.vy=Math.max(pl.vy,11);if(pl.swim){pl.swim=false;pl.y+=1}}return true}
/** back in his own skin */
export function himself(){if(!S.form&&S.guise<0)return;const big=S.form?1.5:1;Me.reset();plain();move();pl.fly=false;flare(big,1.1);smirk=2.2;Sfx.cue('magic',.32,1.15);Sfx.cue('air',.3,.9);hooks.rumble(.4,.5,180)}
/** D-pad down or F: the next face */
let man=null,smirk=0;
export function guise(){if(hero!=='loki'||st.still||!free())return;if(st.hold)hooks.letGo();let i=S.form?0:S.guise+1;while(i<FACES.length&&(FACES[i].p?!Tg?.ready():look.comic&&!kit))i++;if(i>=FACES.length){himself();hooks.toast('Himself again.');return}
 Me.reset();plain();S.guise=i;move();const g=FACES[i];if(g.w){comic(g.w);wear(g.w)}else{const m=Tg.person(g.p);extra.add(m);man={m,p:new T.Vector3(pl.x,pl.y,pl.z),v:new T.Vector3(),yaw:pl.face,hitT:0,fists:true,human:true};pl.gone=true}pl.fly=false;setMark();flare(.9);Sfx.cue('magic',.3,1.35);hooks.rumble(.3,.5,160);hooks.toast('He looks like '+g.name+' now.')}
/** a button. True when it was his alone */
export function press(b){if(b==='self'){guise();return true}const q=POWERS.find(s=>s.verb===b);if(q){if(S.wait[q.id]>0&&S.form?.id!==q.id)return true;if(become(q.id))S.wait[q.id]=q.cool;return true}
 if(b==='a3'){become('hunter');return true}const id=form();if(id){if(b==='tri'){hooks.toast(id==='troll'?'The troll has its club in its hand.':'He needs hands for that.');return true}if(b==='fire'){if(id!=='worm')special(id);return true}return false}
 if(b==='tri'&&unseen())reveal();return false}
// ---- not being there ----
export const cloaked=()=>S.hid;const LAST=14,BACK=9;
function setMark(){const o=S.mark={x:pl.x,y:pl.y,z:pl.z,vx:0,vy:0,vz:0,take(){}};o.X=o.x;o.Z=o.z;o.a=rn(0,TAU)}
/** the next blow comes from nowhere */export const might=()=>unseen()?2.4:1;
/** they have seen him */
export function reveal(){if(S.hid){S.hid=false;S.show=1.6;flare(.7)}if(S.guise>=0){plain();flare(1);S.show=Math.max(S.show,.8)}smirk=1.8}
function stepVeil(dt,I){S.show=Math.max(0,S.show-dt);const want=I.aim&&!pl.up&&!pl.ride&&S.show<=0&&!st.hold&&(S.hid?S.veil>0:S.veil>.12);if(want&&!S.hid){S.hid=true;if(S.guise<0)setMark();Sfx.cue('air',.3,1.4);Sfx.cue('magic',.2,1.6);hooks.rumble(.15,.4,140);F.puff(pl.x,pl.y+1,pl.z,{n:16,v:1.6,r:.5,life:.7,size:.5,grow:.8,c:[.10,.9,.28],a:.4,add:.8})}else if(!want&&S.hid){S.hid=false;Sfx.cue('air',.24,1.1);if(!I.aim)smirk=1.2;else hooks.toast('He cannot hold it any longer.')}
 S.veil=clamp(S.veil+(S.hid?-dt/LAST:dt/BACK),0,1);st.cloak=unseen();pl.thin=S.hid;
 if(unseen()&&S.mark){/* they look for him where he was last, a few steps this way and that */const o=S.mark;o.a+=dt*.5;o.x=o.X+Math.cos(o.a)*2.4;o.z=o.Z+Math.sin(o.a*1.3)*2.4;for(const f of foes){if(f.dead)continue;if(f.rest!=null)f.rest=Math.max(f.rest,.7);if(f.t!=null&&f.kind!=='wisp')f.t=Math.max(f.t,.9);if(f.aimT!=null)f.aimT=Math.max(f.aimT,1.4);if(f.gap!=null)f.gap=Math.max(f.gap,.5)}}}
/** whom an enemy sees while it cannot see him */
export function decoy(f){return hero==='loki'&&unseen()&&S.mark?S.mark:null}
// ---- fighting as a creature ----
/** his sets of blows are in melee.js under wolf, troll, hunter, worm */
const SPECIAL={wolf:{n:'wfL',d:.62,at:[.55],dmg:7,f:16,up:.8,reach:1.6,r:2.3,fin:1,far:26,v:60},troll:{n:'tlS',d:1.0,at:[.55],dmg:13,f:26,up:1.2,wide:9.5,reach:3.4,fin:1,far:12,v:22},hunter:{n:'huD',d:.72,at:[.6],dmg:8.5,f:19,up:.9,wide:4.6,reach:1.8,fin:1,far:48,v:82}};let rest=0;
function special(id){if(rest>0||!free())return;if(Me.special(SPECIAL[id])){rest={wolf:.9,troll:1.7,hunter:1.0}[id];const v=deft().voice;Sfx.at(v[0],pl.x,pl.y+1,pl.z,.5,90,v[1]*rn(.95,1.1))}}
/** a blow has landed (or gone past): what is heard and seen of it */
export function blow(m,n,x,y,z,fin){const id=form();if(n&&unseen())reveal();if(!id)return;const big=id==='troll'||id==='worm';if(id!=='troll'&&!/[C]$/.test(m.n))Sfx.at('bite',x,y,z,n?.55:.3,70,{wolf:.95,hunter:1.05,worm:.6}[id]);const dir=[Math.sin(pl.face),-Math.cos(pl.face)];if(n)F.puff(x,y,z,{n:fin?22:10,v:fin?7:4,life:.35,size:.12,c:GREEN,a:.9,add:1,drag:3});
 if(/C$/.test(m.n)||id==='hunter'&&m.n==='huA')for(let i=-1;i<2;i++){let p=null;for(let j=0;j<6;j++){const a=-.9+j*.36,r=(big?3:1.5)+i*.16,e=[pl.x+dir[0]*r*Math.cos(a)-dir[1]*r*Math.sin(a),y+i*.28+(3-j)*.14,pl.z+dir[1]*r*Math.cos(a)+dir[0]*r*Math.sin(a)];if(p)F.streak(p,e,{w:.05,c:LIME,a:.7,life:.2});p=e}}
 if(m.n==='tlS'||m.n==='woS'){const R=m.wide||8;F.ring(x,pl.y+.15,z,R*1.6,{c:[.14,1.7,.45],life:.55});F.dust(x,pl.y,z,3);F.chips(x,pl.y+.2,z,2.6,[.2,.2,.19],pl.y);blast(x,pl.y+.5,z,R*.8,14,{up:1,kind:'none'});Sfx.cue('boom',.6,.6);st.shake=Math.max(st.shake,.75);hooks.rumble(1,.8,380);scare(x,z,40,7,pl.y);if(pl.ground)for(let i=0;i<9;i++){const a=i/9*TAU;let p=[x,pl.y+.12,z];for(let j=1;j<5;j++){const b=a+rn(-.3,.3),e=[x+Math.cos(b)*R*.22*j,pl.y+.12,z+Math.sin(b)*R*.22*j];F.streak(p,e,{w:.16-.02*j,c:GREEN,a:.9,life:.35+j*.06});p=e}}}
 if(m.n==='huD'){F.ring(x,y-.6,z,7,{c:[.14,1.6,.45],life:.4});st.shake=Math.max(st.shake,.35)}if(m.n==='huC'){for(let i=0;i<14;i++)F.puff(x+rn(-2,2),y+rn(-1,1.5),z+rn(-2,2),{n:1,v:3,dir:[dir[0]*22,1,dir[1]*22],life:.7,size:1.2,grow:2.4,c:[.34,.42,.36],a:.22,drag:1});Sfx.cue('air',.6,.5)}}
/** the last of four blows with the daggers: a ring of green blades */
export function wave(x,y,z){if(form())return;for(let i=0;i<10;i++){const a=i/10*TAU,c=Math.cos(a),s=Math.sin(a);F.streak([pl.x+c*.7,y+1.1,pl.z+s*.7],[pl.x+c*2.7,y+1.1+rn(-.3,.3),pl.z+s*2.7],{w:.10,c:GREEN,a:.9,life:.22})}F.ring(pl.x,y+1.05,pl.z,4.4,{c:[.16,2,.55],life:.35})}
export const lands=()=>{smirk=Math.max(smirk,.6)};
// ---- three balls of green fire ----
const balls=[],embers=new Map(),vA=new T.Vector3(),m4=new T.Matrix4();let burst=0,gapT=0,ballT=0,side=1,nth=0;
/** the balls on their way */export const shots=()=>balls;
const hit3=(o,p,f)=>[.35,.7,1].some(u=>f.dist(lerp(o[0],p[0],u),lerp(o[1],p[1],u),lerp(o[2],p[2],u))<.7);
function cast(){side=-side;arms[side>0?'zapR':'zapL']=.22;pl.face=pl.yaw;hand(side,vA,.38);const p=[vA.x,vA.y,vA.z],a=aimAt(130),l=Math.hypot(a.x-p[0],a.y-p[1],a.z-p[2])||1,v=54,d=[(a.x-p[0])/l,(a.y-p[1])/l,(a.z-p[2])/l],w=[-1,1,0][nth++%3]*.16;balls.push({p,v:[(d[0]-d[2]*w)*v,(d[1]+(w?.02:.10))*v,(d[2]+d[0]*w)*v],to:[a.x,a.y,a.z],f:a.f||null,t:0,s:v,q:Math.random(),mul:might()});if(balls.length>BALLS)balls.shift();F.puff(...p,{n:8,v:2,life:.28,size:.32,c:GREEN,a:.7,add:1});Sfx.cue('magic',.17,1.0+.16*(nth%3),.03);Sfx.cue('air',.2,1.5,.03);hooks.rumble(.22,.35,70);if(unseen())reveal()}
function stepBalls(dt){for(let i=balls.length-1;i>=0;i--){const b=balls[i];b.t+=dt;if(b.f&&!live(b.f))b.f=null;const m=b.f?mid(b.f):b.t<.5?b.to:null;if(m){const d=[m[0]-b.p[0],m[1]-b.p[1],m[2]-b.p[2]],l=Math.hypot(...d)||1,k=1-Math.exp(-dt*(2.5+b.t*(b.f?15:7)));for(let q=0;q<3;q++)b.v[q]=lerp(b.v[q],d[q]/l*b.s,k)}
  const o=b.p.slice(),V=Math.hypot(...b.v)||1,h=K.ray(...o,b.v.map(q=>q/V),V*dt);for(let q=0;q<3;q++)b.p[q]+=b.v[q]*dt;let hit=null;for(const f of foes)if(live(f)&&hit3(o,b.p,f)){hit=f;break}
  if(hit||h||b.t>2.6){if(h&&!hit)b.p=[h.x+(h.nx||0)*.2,h.y+(h.ny||0)*.2,h.z+(h.nz||0)*.2];burstAt(b,hit);balls.splice(i,1);continue}
  F.puff(...b.p,{n:1,v:.4,r:.06,dir:[0,.9,0],life:.34,size:.34,grow:-.6,c:[.10,1.2,.30],a:.4,add:1});if(Math.random()<dt*26)F.puff(...b.p,{n:1,v:1.4,life:.6,size:.07,c:LIME,a:1,add:1,g:3});F.streak(o,b.p,{w:.17,c:[.06,.9,.22],a:.5,life:.16})}
 const m=kit?.balls;if(!m)return;m.count=balls.length;m.visible=balls.length>0;for(const [i,b]of balls.entries()){const s=.34*Math.min(1,.35+b.t*7)*(1+.07*Math.sin(clock*31+b.q*9));m4.makeRotationY(b.q*6+b.t*4).scale(sV.set(s,s,s)).setPosition(...b.p);m.setMatrixAt(i,m4);m.userData.a.setX(i,b.q)}if(balls.length){m.instanceMatrix.needsUpdate=true;m.userData.a.needsUpdate=true}}
const sV=new T.Vector3();
/** pop */
function burstAt(b,f){const p=b.p,V=Math.hypot(...b.v)||1,d=b.v.map(q=>q/V);if(f){f.hit(3*b.mul,'blast',{dir:[d[0],0,d[2]],f:5,up:.4});if(!f.dead)embers.set(f,{t:2.4,n:0})}for(const q of[...foes])if(q!==f&&live(q)&&q.dist(...p)<2.4){const X=q.p.x-p[0],Z=q.p.z-p[2],l=Math.hypot(X,Z)||1;q.hit(1.3*b.mul,'blast',{dir:[X/l,0,Z/l],f:4,up:.3})}
 F.puff(...p,{n:13,v:4.4,r:.12,life:.34,size:.55,grow:1,c:[.16,1.9,.48],a:.6,add:.9,drag:3});F.puff(...p,{n:14,v:7,life:.7,size:.08,c:LIME,a:1,add:1,g:9,drag:1,shape:2});F.puff(...p,{n:1,v:0,life:.09,size:1.5,c:[.6,2.6,.8],a:.7,add:1});F.puff(...p,{n:5,v:1.5,dir:[0,1.4,0],life:1,size:.7,grow:1,c:DARK,a:.4});F.ring(...p,2.6,{c:[.16,1.9,.5],life:.28});Sfx.at('boom',...p,.3,110,rn(1.5,1.8),.03);B.blast(...p,2.2,7,{up:.5,max:700,kind:'none'});scare(p[0],p[2],16,2,p[1]);st.shake=Math.max(st.shake,.12)}
/** green fire goes on burning for a moment */
function stepEmbers(dt){for(const [f,q]of embers){q.t-=dt;q.n-=dt;if(f.dead||q.t<=0||!foes.includes(f)){embers.delete(f);continue}const m=mid(f);if(Math.random()<dt*16)F.puff(m[0]+rn(-.35,.35),m[1]+rn(-.8,.5),m[2]+rn(-.35,.35),{n:1,v:.3,dir:[0,1.8,0],life:.5,size:.24,c:[.25,2.6,.65],a:.6,add:1});if(q.n<=0){q.n=.6;f.hp>.5&&(f.hp-=.35)}}}
// ---- the breath of the dragon ----
let breathT=0,roarT=0;const vM=new T.Vector3();
function breathe(dt,on){if(on&&!S.breath){Sfx.at('roar',pl.x,pl.y+2,pl.z,.5,140,.6);roarT=0}S.breath=on?S.breath+dt:0;if(!on)return;if(unseen())reveal();S.form.p.mouth(vM);const a=aimAt(60),d=[a.x-vM.x,a.y-vM.y,a.z-vM.z],l=Math.hypot(...d)||1;for(let q=0;q<3;q++)d[q]/=l;pl.face=pl.yaw;const L=25*Math.min(1,.2+S.breath*2.6),w=K.ray(vM.x,vM.y,vM.z,d,L),far=w?w.t:L;
 for(let n=dt*120+Math.random();n>=1;n--){const v=rn(24,36),j=()=>rn(-.13,.13);F.puff(vM.x,vM.y,vM.z,{n:1,v:.5,r:.12,dir:[(d[0]+j())*v,(d[1]+j())*v+1,(d[2]+j())*v],life:Math.max(.12,far/v*rn(.7,1)),size:.45,grow:4.6,c:Math.random()<.3?[1.1,4.6,1.1]:[.16,2.0,.42],a:.42,add:.92,drag:.5})}if(Math.random()<dt*40){const s=rn(2,far),q=.14*s;F.puff(vM.x+d[0]*s+rn(-q,q),vM.y+d[1]*s+rn(-q,q),vM.z+d[2]*s+rn(-q,q),{n:1,v:1,dir:[0,2,0],life:1,size:.08,c:LIME,a:1,add:1})}
 if((roarT-=dt)<=0){roarT=.22;Sfx.at('air',vM.x,vM.y,vM.z,.45,90,.6);if(w&&w.ny>.4){F.puff(w.x,w.y+.2,w.z,{n:5,v:2.4,flat:1,dir:[0,1,0],life:.9,size:.7,grow:1,c:[.2,2.2,.5],a:.5,add:.9})}scare(vM.x+d[0]*8,vM.z+d[2]*8,20,4,pl.y);B.blast(vM.x+d[0]*Math.min(far,9),vM.y+d[1]*Math.min(far,9),vM.z+d[2]*Math.min(far,9),3,5,{dir:d,up:.2,max:500,kind:'none'})}
 if((breathT-=dt)<=0){breathT=.12;for(const f of[...foes]){if(!live(f))continue;const m=mid(f),e=[m[0]-vM.x,m[1]-vM.y,m[2]-vM.z],s=e[0]*d[0]+e[1]*d[1]+e[2]*d[2];if(s<-1||s>far+2)continue;const D=f.dist(vM.x+d[0]*s,vM.y+d[1]*s,vM.z+d[2]*s);if(D<.5+s*.13){f.hit(.95,'beam',{dir:[d[0],0,d[2]],f:2.2,up:.1});if(!f.dead)embers.set(f,{t:3,n:.3})}}hooks.rumble(.35,.3,110)}st.shake=Math.max(st.shake,.08)}
// ---- his own way between the realms ----
/** he draws a circle of green fire in the air, and then it is a door */
export function gate(at,then){if(S.gate||!free())return false;himself();S.gate={at,then,t:0};arms.call=.8;pl.face=pl.yaw=Math.atan2(at[0]-pl.x,-(at[2]-pl.z));smirk=2.5;Sfx.cue('magic',.36,.7);Sfx.cue('air',.3,.8);hooks.rumble(.2,.5,600);return true}
function stepGate(dt){const g=S.gate;if(!g)return;g.t+=dt;const k=clamp(g.t/.75,0,1),[x,y,z]=g.at,fx=x-pl.x,fz=z-pl.z,l=Math.hypot(fx,fz)||1,rx=-fz/l,rz=fx/l;for(let i=0;i<3;i++){const a=k*TAU*1.15+i*TAU/3,c=Math.cos(a)*1.4*k,s=Math.sin(a)*1.75*k,e=[x+rx*c,y+.2+s,z+rz*c];F.puff(...e,{n:3,v:.8,life:.5,size:.3,c:GREEN,a:.8,add:1});if(g.L?.[i])F.streak(g.L[i],e,{w:.12,c:LIME,a:.9,life:.35});(g.L||=[])[i]=e}if(Math.random()<dt*30){hand(1,vA);F.puff(vA.x,vA.y,vA.z,{n:1,v:.6,life:.4,size:.2,c:GREEN,a:.7,add:1})}if(k>=1){S.gate=null;g.then()}}
// ---- one frame ----
export const lift=()=>deft()?.up??.10;
/** bar under the cross: how long he can stay unseen */export const left=()=>S.hid||S.veil<.995?S.veil:0;
export function step(dt,I){for(const k in S.wait)S.wait[k]=Math.max(0,S.wait[k]-dt);rest=Math.max(0,rest-dt);gapT-=dt;ballT-=dt;S.howl=Math.max(0,S.howl-dt);stepVeil(dt,I);stepGate(dt);
 const id=form();if(id&&(pl.up||pl.ride||(pl.indoor||pl.under)&&id!=='wolf'))himself();else if(S.guise>=0&&pl.ride)reveal();
 const fire=I.fire&&!st.hold&&free()&&!Me.busy()&&!S.gate&&!S.old;if(form()==='worm')breathe(dt,fire);else{S.breath=0;if(!form()){if(fire&&burst<=0&&gapT<=0){burst=3;ballT=0}if(burst>0&&ballT<=0&&!Me.busy()&&free()){cast();burst--;ballT=.115;if(!burst)gapT=.42}}}if(!I.fire)S.old=false;else if(st.hold)S.old=true;
 const q=deft();if(q){st.near=null;pl.step=q.H>3?2.2:1.1}}
/** the view while he is something bigger than himself */
export function view(){const q=deft();if(!q)return;pl.cam=q.cam+(pl.fly?Math.min(4,pl.speed*.04):0);pl.side=q.side;if(pl.fly)st.fov=Math.max(st.fov,clamp((pl.speed-20)/40,0,1)*9)}
const seen_=new T.Vector3();let blink=2,stepT=0;
/** after he has his pose */
export function late(dt,I){clock+=dt;bu.uT.value=clock;FS.burnOn(dt);stepBalls(dt);stepEmbers(dt);smirk=Math.max(0,smirk-dt);const own=look.now==='loki',J=own?joints():null,busy=Me.busy(),cp=Math.cos(pl.pitch),L=[Math.sin(pl.yaw)*cp,Math.sin(pl.pitch),-Math.cos(pl.yaw)*cp],show=!pl.first;
 if(J?.face){const e=J.face,u=1-Math.exp(-dt*9),want=smirk>0||burst>0||S.gate||busy&&Me.combo.n>1?1:0;e.grin.value=lerp(e.grin.value,want,u*(want?1:.4));e.eye.value=lerp(e.eye.value,burst>0||arms.zapR>0||arms.zapL>0||S.gate||S.hid?1:0,u);blink-=dt;if(blink<-.16)blink=rn(2,5.5);e.lid.value=blink<0?Math.sin(clamp(-blink/.16,0,1)*Math.PI):0;J.mag.value=lerp(J.mag.value,burst>0||S.gate?.10:busy?.07:0,u);for(const g of J.dag||[])g.visible=busy&&!st.hold}
 if(S.form){const {id,p}=S.form;S.form.t+=dt;pl.gone=true;const a=busy?arms.m:null;p.step(dt,{x:pl.x,y:pl.y,z:pl.z,vx:pl.vx,vy:pl.vy,vz:pl.vz,speed:pl.speed>.35?Math.min(pl.speed,26):0,yaw:pl.face,look:L,fly:pl.fly,ground:pl.ground,swim:pl.swim,act:a,hid:S.hid,seen:show,breath:S.breath,howl:S.howl});
  const q=FORMS[id];/* green sparks come off it wherever it goes */if(show&&Math.random()<dt*(S.hid?6:20)){let x=pl.x+rn(-.5,.5)*q.H*.5,y=pl.y+rn(.1,.9)*q.H,z=pl.z+rn(-.5,.5)*q.H*.5;if(id==='worm'){const b=p.f.pts[Math.random()*11|0];x=b.x+rn(-.8,.8);y=b.y+rn(-.4,.9);z=b.z+rn(-.8,.8)}F.puff(x,y,z,{n:1,v:.3,dir:[0,1.5,0],life:1,size:.09,c:GREEN,a:.9,add:1})}
  if(!S.hid&&(stepT-=dt)<=0){stepT=.6;scare(pl.x,pl.z,pl.fly?9:13,0,pl.y)}
  /* a heavy tread */if(id==='troll'&&pl.ground&&pl.speed>2){const n=Math.floor(p.f.ph/Math.PI);if(n!==S.tread){S.tread=n;F.dust(pl.x,pl.y,pl.z,.8);Sfx.at('boom',pl.x,pl.y,pl.z,.16,70,.7,.1);st.shake=Math.max(st.shake,.07);hooks.rumble(.3,.15,90)}}
 }else if(man){man.p.set(pl.x,pl.y,pl.z);man.yaw+=wrap(pl.face-man.yaw)*Math.min(1,dt*12);walkOn(man,dt,'walk',false,L[0]*9,L[1]*9,L[2]*9,9);man.m.visible=show&&!S.hid;pl.gone=true}
 const g=kit?.ghost;if(g){if(S.hid&&!S.form&&show){const src=man?[man.m]:[K.fig,cloth];if(man)man.m.visible=true;src[0].updateMatrixWorld(true);g.take(src);g.put(m4.identity());if(man)man.m.visible=false;pl.gone=true;S.ghost=true}else if(S.ghost){S.ghost=false;g.hide();pl.gone=!!(S.form||man)}}
 if(S.hid&&Math.random()<dt*9)F.puff(pl.x+rn(-.4,.4),pl.y+rn(.1,1.8),pl.z+rn(-.4,.4),{n:1,v:.2,dir:[0,.6,0],life:.8,size:.05,c:GREEN,a:.6,add:1})}
