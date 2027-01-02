// The hero figures: jointed bodies built from code, their capes, and every pose. Stand-ins until the real characters arrive;
// a replacement model only has to offer the same joints (body, head, upper and lower arms, upper and lower legs).
import * as T from 'three';
import {Builder,C,clamp,lerp} from './util.js';
import {outdoor,patch} from './shaders.js';
import {elastic} from './elastic.js';
import {pl,fig,groundAt,solidsAt} from './player.js';
import {Blend,Spring,foot,cadence,ankle,solve,reach,wrap,sm,drift,breath,perform,CH,I,STAND,READY,DO,HABITS} from './motion.js';
export const LOOK={
 comic:{cape:{c:'#a3161c',w:.44,flare:.42,len:1.36,comic:1}},
 vigilComic:{},magicComic:{},stretchComic:{},thorComic:{tall:1.15},freyaComic:{},odinComic:{tall:1.15},helaComic:{tall:1.06},lokiComic:{tall:1.06},speedComic:{},
 stretch:{suit:'#1d1d1f',trim:'#e0862a',boot:'#17171a',glove:'#17171a',skin:'#d9a684',hair:'#4a2f20',wide:1.08},
 power:{suit:'#20386b',trim:'#d9dde0',boot:'#d9dde0',glove:'#d9dde0',skin:'#c99570',hair:'#1b130e',wide:1.16,cape:{c:'#b8811f',w:.36,flare:.5,len:1.16}},
 thor:{suit:'#43464b',trim:'#8b8f96',boot:'#4a3123',glove:'#5a3a28',skin:'#d8a283',hair:'#a3431b',wide:1.3,tall:1.15,beard:1},
 freya:{suit:'#8f9498',trim:'#5a3826',boot:'#4f3222',glove:'#9a9ea2',skin:'#d3a17e',hair:'#2f2019',leg:'#8e2222',wide:.96,longhair:1},
 odin:{suit:'#b98a68',trim:'#d8a62c',boot:'#c4932c',glove:'#c4932c',skin:'#b98a68',hair:'#e4e6ea',leg:'#c08a22',wide:1.34,tall:1.15,beard:1,cape:{c:'#c98f1e',w:.5,flare:.6,len:1.5}},
 loki:{wide:1,suit:'#14171c',trim:'#8d9aa6',boot:'#101114',glove:'#6d7a86',skin:'#d7a184',hair:'#0b0b0d',leg:'#121519',longhair:1,cape:{c:'#8f1426',w:.36,flare:.4,len:1.0}},
 hela:{suit:'#10141d',trim:'#3a2c20',boot:'#1c1714',glove:'#121722',skin:'#b99a8c',hair:'#d8dade',leg:'#0c0f16',wide:.95,longhair:1,cape:{c:'#0d1119',w:.42,flare:.5,len:1.42}},
 bot:{suit:'#5a626e',trim:'#a3321f',boot:'#2b2e34',glove:'#8a2b20',skin:'#30343c',hair:'#30343c',wide:1.24,cowl:1,visor:'#ff4a30',armour:1},
 // street criminals: masks, jackets and jeans
 crook1:{suit:'#2c3036',trim:'#8d8f92',boot:'#1b1a1a',glove:'#1d1c1c',skin:'#c99570',hair:'#15161a',leg:'#26324a',cowl:1,mask:'#141518',visor:'#c99570',wide:1.1},
 crook2:{suit:'#6e2323',trim:'#d8d4ca',boot:'#d8d4ca',glove:'#8d5a3b',skin:'#8d5a3b',hair:'#141210',leg:'#1c1d21',cowl:1,mask:'#6e2323',visor:'#8d5a3b',wide:1.04},
 terror_:{suit:'#22251f',trim:'#55523c',boot:'#12110f',glove:'#141414',skin:'#b98a66',hair:'#111111',leg:'#2d3026',cowl:1,mask:'#0e0f10',visor:'#b98a66',wide:1.14},
 terror:{suit:'#22251f',trim:'#55523c',boot:'#12110f',glove:'#141414',skin:'#b98a66',hair:'#111111',leg:'#2d3026',cowl:1,mask:'#0e0f10',visor:'#b98a66',wide:1.14},
 worker:{suit:'#d4581a',trim:'#e9e04a',boot:'#5a3a22',glove:'#b88a4a',skin:'#8d5a3b',hair:'#17130f',leg:'#2b3550',wide:1.1},
 crook3:{suit:'#3c4a3a',trim:'#a08a5a',boot:'#3a2a1e',glove:'#e0b08c',skin:'#e0b08c',hair:'#4a2f1b',leg:'#4a4a4e',wide:1.18},
 speed:{suit:'#0f7f86',trim:'#f0d23c',boot:'#f0d23c',glove:'#f0d23c',skin:'#e0b08c',hair:'#0f7f86',wide:.95,cowl:1,visor:'#ffb52a'},
 vigil:{suit:'#4a505c',trim:'#a02a2a',boot:'#1d1f24',glove:'#24272d',skin:'#8d5a3b',hair:'#17181c',wide:1.03,cowl:1,visor:'#e8edf0',armour:1,cape:{c:'#30333c',w:.34,flare:.62,len:1.24,wing:1}},
 magic:{suit:'#3a2163',trim:'#d8b45a',boot:'#241540',glove:'#d8b45a',skin:'#7a4a30',hair:'#2a1748',wide:.95,hood:1,robe:1,cape:{c:'#5a2f96',w:.3,flare:.5,len:1.2}}};
const pistol=B=>{const mt=5;const q=C('#17181a'),w=C('#2c2e31');B.box(-.014,-.47,-.03,.014,-.345,.012,q,mt,0,'');B.box(-.013,-.375,-.085,.013,-.31,-.012,w,mt,0,'');B.box(-.016,-.56,-.034,.016,-.38,.004,q,mt,0,'');B.box(-.012,-.6,-.03,.012,-.56,-.004,w,mt,0,'')};
/** the vigilante's pistol, held in a hand that lies .33 below the elbow */
export function gun(){const B=new Builder();pistol(B);const m=new T.Mesh(B.geo(),outdoor);m.rotation.y=Math.PI;m.castShadow=m.receiveShadow=true;return m}
let L={};export const joints=()=>L;let cape=null,capeM=null;export const cloth=new T.Group();
function build(k){const o=LOOK[k],s=C(o.suit),t=C(o.trim),b=C(o.boot),g=C(o.glove),sk=C(o.skin),hr=C(o.hair),dark=s.map(v=>v*.62),W=o.wide,m=4,mt=5,root=new T.Group();const J={};
 const part=(fn,x=0,y=0,z=0,parent=root)=>{const B=new Builder();fn(B);const q=new T.Group();q.position.set(x,y,z);const a=new T.Mesh(B.geo(),outdoor);a.castShadow=a.receiveShadow=true;q.add(a);parent.add(q);return q};
 J.body=part(B=>{const e=(x,y,z,a,h,d,c,mm=m,q=18,r=12)=>B.ball(x*W,y,z,a*W,h,d,c,mm,0,q,r);e(0,.36,.005,.19,.2,.125,s);for(const i of[-1,1]){e(i*.085,.4,-.062,.1,.085,.066,s);e(i*.16,.33,.03,.075,.15,.09,s);e(i*.055,.23,-.085,.05,.05,.04,s);e(i*.052,.15,-.083,.048,.045,.038,s);e(i*.09,.5,.02,.1,.05,.07,s)}e(0,.16,0,.15,.17,.105,s);e(0,0,0,.165,.115,.12,dark);
   B.cyl(0,.005,.06,0,.166*W,.16*W,22,t,mt,0,false);B.box(-.04,.0,-.175,.04,.066,-.12,t,mt,0,'');B.cyl(0,.5,.66,.01,.068,.055,14,o.cowl?s:sk,m);
   if(k==='power'){B.quad([-.075,.45,-.138],[0,.33,-.152],[.075,.45,-.138],[0,.475,-.135],t,mt);B.quad([.075,.45,-.138],[0,.33,-.152],[-.075,.45,-.138],[0,.475,-.135],t,mt)}
   if(k==='speed')for(const i of[-1,1]){B.beam([i*.15*W,.47,-.1],[0,.3,-.15],.024,t,mt);B.beam([0,.3,-.15],[i*.1*W,.1,-.115],.02,t,mt)}
   if(o.armour){for(const i of[-1,1]){B.box(i*.09-.075,.33,-.158,i*.09+.075,.47,-.09,C('#2f333c'),mt);B.box(i*.045-.04,.12,-.128,i*.045+.04,.3,-.09,C('#2a2d35'),mt);e(i*.2,.49,0,.088,.07,.092,C('#2f333c'),mt,12,8)}for(let i=0;i<7;i++){const a=-1.35+i*.45;B.box(Math.sin(a)*.165*W-.026,-.02,-Math.cos(a)*.125-.028,Math.sin(a)*.165*W+.026,.07,-Math.cos(a)*.125+.02,C('#4a3a26'),4)}B.beam([-.14,.5,-.1],[.13,.08,-.125],.035,t,4)}
   if(o.leg&&k!=='freya'){/* a loose jacket with a zip, pockets and a hood on the back */B.cyl(0,-.1,.2,0,.182*W,.186*W,24,s,m,0,false);B.cyl(0,.2,.42,0,.186*W,.2*W,24,s,m,0,false);B.ball(0,.42,0,.2*W,.12,.17,s,m,0,20,12);B.cyl(0,-.13,-.08,0,.176*W,.186*W,24,dark,m,0,false);B.beam([0,.5,-.155],[0,-.08,-.2],.014,t,mt);for(const i of[-1,1])B.beam([i*.07,.02,-.195],[i*.13,.12,-.165],.016,dark,m);B.ball(0,.5,.12,.12,.075,.07,dark,m,0,14,8)}
   if(o.robe){B.beam([-.06,.52,-.1],[-.03,.02,-.135],.03,t,mt);B.beam([.06,.52,-.1],[.03,.02,-.135],.03,t,mt);B.ball(0,.44,-.14,.034,.034,.02,C('#b98bff'),14,2.4,10,8)}
   if(o.cape){B.cyl(0,.52,.6,.01,.13*W,.09,18,C(o.cape.c),m,0,false);for(const i of[-1,1])B.ball(i*.12*W,.53,-.07,.024,.024,.016,t,mt,0,10,6)}},0,.98);
 J.head=part(B=>{const e=(x,y,z,a,h,d,c,mm=m,ee=0,q=18,r=14)=>B.ball(x,y,z,a,h,d,c,mm,ee,q,r);e(0,.115,.005,.083,.112,.1,sk);e(0,.052,-.022,.058,.05,.068,sk);e(0,.1,-.1,.014,.024,.018,sk,m,0,8,6);for(const i of[-1,1])e(i*.083,.105,.008,.013,.028,.019,sk,m,0,8,6);B.box(-.024,.05,-.093,.024,.056,-.082,C('#6b3a32'),4,0,'');
   if(o.cowl){const s=C(o.mask||o.suit);e(0,.128,.012,.092,.112,.107,s);e(0,.098,.03,.09,.11,.094,s);for(const i of[-1,1])B.box(i*.036-.024,.118,-.103,i*.036+.024,.14,-.088,C(o.visor),o.mask?4:k==='vigil'?10:14,o.mask?0:k==='vigil'?.7:k==='bot'?3:1.6,'');if(o.armour){const c=C('#3a3e48');e(0,.13,.045,.112,.135,.118,c);e(0,.2,-.045,.088,.05,.07,c);for(const i of[-1,1])e(i*.094,.1,-.02,.022,.115,.075,c);B.box(-.04,.03,-.112,.04,.075,-.07,C('#2f333c'),mt,0,'')}}
   else{e(0,.16,.022,.09,.085,.1,hr,7);e(0,.19,-.045,.066,.036,.045,hr,7);e(0,.1,.055,.078,.09,.058,hr,7);for(const i of[-1,1]){e(i*.033,.12,-.089,.0135,.009,.01,C('#f1efe9'),m,0,8,6);e(i*.033,.12,-.0965,.006,.0075,.005,C('#1a2a38'),mt,0,6,5);B.box(i*.033-.018,.138,-.1,i*.033+.018,.1435,-.088,hr,4,0,'')}
    if(o.longhair){e(0,-.02,.085,.085,.2,.045,hr,7);for(const i of[-1,1])e(i*.075,-.02,-.02,.024,.13,.03,hr,7)}
    if(o.beard){e(0,.02,-.055,.062,.07,.05,hr,7);e(0,-.06,-.075,.045,.09,.034,hr,7);for(const i of[-1,1])e(i*.05,-.04,-.05,.02,.085,.022,hr,7);e(0,.02,.075,.095,.16,.05,hr,7)}
    if(o.hood){const c=C(o.cape.c);e(0,.13,.04,.118,.14,.125,c);e(0,.225,-.03,.09,.04,.08,c);for(const i of[-1,1])e(i*.098,.09,-.02,.026,.12,.08,c)}}},0,.64,0,J.body);
 const arm=i=>{const a=part(B=>{B.ball(0,-.01,0,.078*W,.082,.078*W,s,m,0,14,10);B.ball(0,-.13,-.008,.058*W,.12,.062*W,s,m,0,14,10);B.cyl(0,-.29,-.02,0,.041*W,.056*W,14,s,m,0,false);B.ball(0,-.29,0,.045*W,.045,.045*W,s,m,0,12,8)},i*.222*W,.47,0,J.body);a.fore=part(B=>{B.ball(0,-.09,0,.05*W,.1,.05*W,s,m,0,14,10);B.cyl(0,-.25,-.02,0,.031*W,.046*W,14,g,m,0,false);B.cyl(0,-.115,-.085,0,.05*W,.052*W,14,t,mt,0,false);B.ball(0,-.295,0,.03,.047,.043,g,m,0,12,8);for(let f=0;f<4;f++)B.beam([0,-.325,-.03+f*.02],[i*-.012,-.375+Math.abs(f-1.5)*.006,-.032+f*.021],.018,g,m);B.beam([i*-.01,-.28,-.035],[i*-.022,-.325,-.058],.019,g,m);
    if(k==='vigil'){/* pistol, hidden until drawn */}},0,-.29,0,a);
   if(k==='vigil'){a.gun=part(pistol,0,0,-.035,a.fore);a.gun.rotation.y=Math.PI;a.gun.visible=false}return a};J.al=arm(-1);J.ar=arm(1);
 const leg=i=>{const s=C(o.leg||o.suit),a=part(B=>{B.ball(0,-.13,0,.09*W,.2,.098,s,m,0,16,12);B.cyl(0,-.43,-.1,0,.056,.086*W,16,s,m,0,false);B.ball(0,-.43,-.004,.058,.062,.062,s,m,0,12,8);if(o.robe){B.cyl(0,-.62,.06,.0,.175,.12,16,s,m,0,false);B.cyl(0,-.64,-.6,0,.177,.176,16,t,mt,0,false)}if(k==='vigil'&&i>0)B.box(.06,-.28,-.05,.115,-.08,.05,C('#2a221a'),4,0,'')},i*.092,.93,0);
   a.shin=part(B=>{B.ball(0,-.13,.018,.056,.13,.062,o.boot===o.suit?s:b,m,0,14,10);B.cyl(0,-.4,-.05,0,.041,.056,14,b,m,0,false);B.cyl(0,-.085,-.05,0,.062,.064,14,t,mt,0,false)},0,-.43,0,a);
   a.shin.foot=part(B=>{B.ball(0,.01,.004,.043,.05,.048,b,m,0,12,8);B.ball(0,-.045,-.05,.047,.042,.12,b,m,0,14,8);B.box(-.042,-.09,-.16,.042,-.062,.065,C('#15161a'),4,0,'')},0,-.40,0,a.shin);return a};J.ll=leg(-1);J.lr=leg(1);return{root,J}}
export const body=build;
const plain=f=>{const J=f.J;for(const o of[J.body,J.head,J.al,J.ar,J.al.fore,J.ar.fore,J.ll,J.lr,J.ll.shin,J.lr.shin])o.rotation.set(0,0,0,'XYZ');for(const l of[J.ll,J.lr]){const f=l.shin.foot;if(f)f.userData.q0?f.quaternion.copy(f.userData.q0):f.rotation.set(0,0,0)}J.al.position.y=J.ar.position.y=0;J.chest?.scale.set(1,1,1);if(J.grip)J.grip.value=0;if(J.glow)J.glow.value=0;return f};
/** somebody else's body, for as long as its hero is not being played: the same detailed one, so that it costs nothing to have him as an opponent */
export const borrow=async k=>{await loadComic();return plain(made[COMIC[k]]||made[k]||(made[k]=build(k)))};
/** and back: every joint the way a hero expects it */
export function giveBack(f){plain(f);if(f.coat){f.coat.who=f.coat.o3=null;f.coat.reset=true}}
// ---- fighting poses ----
// left arm: swing, out, elbow; right arm the same; left leg, knee; right leg, knee; body twist and bow; lean; height; how far a leg swings out
const G0=[.8,-.12,1.95,.7,.12,2.05,.3,-.4,-.3,-.3,-.12,-.12,.08,-.05,0],mv=o=>{const k=['la','lo','le','ra','ro','re','ll','lk','rl','rk','tw','bw','ln','dy','out'];return G0.map((v,i)=>o[k[i]]??v)};
const MOVES={
 jab:[mv({la:.1,le:2.35,tw:.35}),mv({la:1.6,lo:.02,le:.03,tw:-.55,ln:.2,ll:.65,lk:-.7,rl:-.5})],
 cross:[mv({ra:-.35,ro:.35,re:2.3,tw:-.55,ln:0}),mv({ra:1.62,ro:-.02,re:.03,tw:.7,ln:.28,ll:.75,lk:-.75,rl:-.65,rk:-.15})],
 upper:[mv({la:-.7,le:1.5,tw:.45,dy:-.26,ll:.8,lk:-1.3,rl:.1,rk:-1.1,bw:-.35}),mv({la:2.55,lo:.05,le:.5,tw:-.6,ln:-.16,dy:.12,ll:-.1,lk:-.1,rl:-.35,rk:-.3,bw:.12})],
 hay:[mv({ra:-1.15,ro:1,re:1.5,tw:-1,ln:-.12,dy:-.1,la:1.2,le:.9}),mv({ra:1.6,ro:-.12,re:.04,tw:1.05,ln:.46,dy:-.14,ll:1,lk:-1.05,rl:-.85,rk:-.1,la:-.5,le:1.2})],
 elbow:[mv({ra:.4,ro:.9,re:2.5,tw:-.6}),mv({ra:1.55,ro:-.35,re:2.6,tw:1,ln:.24,ll:.7,lk:-.7,rl:-.45})],
 knee:[mv({ll:-.5,lk:-.9,la:1.9,le:.3,ra:1.9,re:.3,ln:.1}),mv({ll:1.75,lk:-2.1,rl:-.12,rk:-.05,la:.3,le:1.3,ra:.3,re:1.3,ln:-.16,dy:.05})],
 round:[mv({rl:-.4,rk:-1.2,tw:-.5,dy:-.08}),mv({rl:1.62,rk:-.03,ll:-.05,lk:-.12,ln:-.5,tw:.5,la:.4,lo:-.9,le:.8,ra:-.4,ro:.7,re:.6,out:.28})],
 spin:[mv({rl:.2,rk:-1.4,dy:.05}),mv({rl:1.6,rk:-.04,ll:-.05,lk:-.3,ln:-.45,la:.5,lo:-1,le:.5,ra:-.3,ro:.8,re:.5,out:.3,dy:.16})],
 palm:[mv({ra:.2,re:2.4,tw:-.45,la:1.1,le:1.2}),mv({ra:1.57,ro:-.05,re:.06,tw:.6,ln:.2,la:.2,lo:-.5,le:1.4,ll:.7,lk:-.7,rl:-.5})],
 back:[mv({la:1.2,lo:.7,le:1.9,tw:.6}),mv({la:1.55,lo:-.75,le:.1,tw:-.65,ln:.16,ra:.2,ro:.5,re:1.3,ll:.6,lk:-.7})],
 slam:[mv({la:3,lo:-.1,le:.5,ra:3,ro:.1,re:.5,bw:.25,ln:-.15,dy:.16,ll:.1,lk:-.6,rl:.1,rk:-.8,tw:0}),mv({la:.85,lo:-.08,le:.05,ra:.85,ro:.08,re:.05,bw:-.45,ln:.42,dy:-.34,ll:1.15,lk:-1.7,rl:-.1,rk:-1.25,tw:0})],
 clap:[mv({la:1.25,lo:-1.35,le:.35,ra:1.25,ro:1.35,re:.35,tw:0,bw:.24,ln:-.14,dy:.03,ll:.35,lk:-.45,rl:-.3,rk:-.35}),mv({la:1.5,lo:.2,le:.12,ra:1.5,ro:-.2,re:.12,tw:0,bw:-.22,ln:.24,dy:-.14,ll:.85,lk:-1.05,rl:-.55,rk:-.45})],
 // with the hammer: across, back across, up from below, down from above
 hamA:[mv({ra:.75,ro:1.5,re:1.25,tw:-1,ln:-.06,dy:-.12,la:.9,le:1.5}),mv({ra:1.45,ro:-.55,re:.2,tw:1.05,ln:.26,dy:-.16,la:-.4,lo:-.5,le:1.3,ll:.85,lk:-.95,rl:-.7,rk:-.2})],
 hamB:[mv({ra:1.35,ro:-.95,re:1.35,tw:.95,dy:-.12,la:.2,le:1.4}),mv({ra:1.4,ro:1.05,re:.12,tw:-.85,ln:.18,dy:-.12,la:.9,lo:-.4,le:1.2,ll:.7,lk:-.8,rl:-.55})],
 hamU:[mv({ra:-1.0,ro:.25,re:.35,tw:-.6,dy:-.26,bw:-.35,ll:.8,lk:-1.3,rl:.1,rk:-1.1,la:.9}),mv({ra:2.75,ro:.02,re:.15,tw:.55,ln:-.14,dy:.12,bw:.14,la:-.5,lo:-.5,le:.7,ll:-.05,lk:-.1,rl:-.35,rk:-.3})],
 hamS:[mv({la:2.6,lo:.15,le:1.0,ra:2.95,ro:-.05,re:1.0,bw:.28,ln:-.18,dy:.2,ll:.3,lk:-.9,rl:-.1,rk:-1.0,tw:-.15}),mv({la:-.4,lo:-.7,le:.7,ra:.95,ro:-.12,re:.05,bw:-.55,ln:.48,dy:-.4,ll:1.25,lk:-1.75,rl:-.2,rk:-1.3,tw:.35})],
 brace:[mv({la:1.35,lo:.35,le:1.0,ra:1.35,ro:-.35,re:1.0,dy:-.16,ll:.7,lk:-.95,rl:-.45,rk:-.45,ln:.16,tw:0,bw:-.12}),mv({la:1.42,lo:.30,le:.85,ra:1.42,ro:-.30,re:.85,dy:-.18,ll:.78,lk:-1.05,rl:-.55,rk:-.45,ln:.24,tw:0,bw:-.15})],
 charge:[mv({la:.1,lo:-.5,le:1.7,ra:.1,ro:.5,re:1.7,dy:-.12,ll:.55,lk:-.8,rl:.05,rk:-.7,tw:0}),mv({la:-.45,lo:-.75,le:1.55,ra:-.45,ro:.75,re:1.55,dy:-.16,ll:.75,lk:-1.15,rl:.15,rk:-1.1,tw:0,bw:-.25,ln:.1})]};
// what happens to him in a story: on one knee, face down and trying to get up, thrown back
Object.assign(MOVES,{down:[mv({la:.6,lo:.5,le:1.6,ra:.7,ro:-.5,re:1.5,ln:1.36,dy:.10,ll:-.06,lk:-.10,rl:.10,rk:-.22,bw:-.05}),mv({la:1.02,lo:-.12,le:.42,ra:1.10,ro:.16,re:.30,ln:1.04,dy:.12,ll:.30,lk:-1.1,rl:-.10,rk:-.25,bw:.28})],
 reel:[mv({la:.5,lo:-.6,le:.9,ra:.4,ro:.7,re:.9,ln:-.2,bw:.2,tw:-.4,ll:.3,lk:-.4,rl:-.4,rk:-.4,dy:-.08}),mv({la:.2,lo:-1,le:.6,ra:.1,ro:1.1,re:.6,ln:-.42,bw:.3,tw:.6,ll:.45,lk:-.5,rl:-.6,rk:-.5,dy:-.14})],
 oneknee:[mv({la:.7,lo:-.2,le:.9,ra:.95,ro:.1,re:.2,ln:.16,bw:-.35,ll:1.5,lk:-1.6,rl:-.05,rk:-1.55,dy:-.44}),mv({la:.7,lo:-.2,le:.9,ra:.95,ro:.1,re:.2,ln:.10,bw:-.25,ll:1.5,lk:-1.6,rl:-.05,rk:-1.55,dy:-.44})]});
/** the same move with the other hand */
const flip=P=>P.map((_,i)=>[P[3],-P[4],P[5],P[0],-P[1],P[2],P[8],P[9],P[6],P[7],-P[10],P[11],P[12],P[13],P[14]][i]);
// with the spear: a thrust, a sweep, up from below, down on the ground
MOVES.odA=[mv({ra:-.75,ro:.3,re:1.9,tw:-.85,ln:-.05,dy:-.12,la:1.2,le:.5}),mv({ra:1.5,ro:-.12,re:.06,tw:.85,ln:.34,dy:-.18,la:-.5,lo:-.5,le:1.1,ll:.95,lk:-1.05,rl:-.8,rk:-.1})];for(const [a,b]of[['odB','hamB'],['odU','hamU'],['odS','hamS']])MOVES[a]=MOVES[b];/* the reaper has movements of its own, reaper.js */for(const q of['A','B','U','S'])MOVES['rp'+q]=MOVES['ham'+q];
// with the bow, which she holds in her left hand: across, back across, up from below, and round her with everything
for(const q of['A','B','U','S'])MOVES['bow'+q]=MOVES['ham'+q].map(flip);
// Afterburn fights like a capoeirista: armada (a standing turn, the heel comes round), meia-lua de compasso (hand on the ground, the leg sweeps over),
// martelo (three roundhouse kicks from the ginga), helicóptero (a cartwheel with the legs turning like blades)
Object.assign(MOVES,{armada:[mv({rl:-.3,rk:-1.1,tw:-.7,dy:-.12,ll:.3,lk:-.5,la:.9,lo:-.6,le:1.2,ra:.2,ro:.8,re:.9}),mv({rl:1.52,rk:-.04,ll:-.04,lk:-.22,ln:-.40,tw:.45,la:.9,lo:-1.1,le:.5,ra:-.5,ro:1.1,re:.4,out:.42,dy:.03})],
 compasso:[mv({la:1.2,lo:-.4,le:.7,ra:.6,ro:.4,re:.9,bw:-.5,ln:.5,dy:-.24,ll:.9,lk:-1.3,rl:-.2,rk:-.9,tw:.5}),mv({la:2.05,lo:-.12,le:.06,ra:1.5,ro:.5,re:.5,bw:-.62,ln:1.22,dy:-.27,ll:.95,lk:-.80,rl:-1.30,rk:-.03,tw:.25,out:.2})],
 martelo:[mv({rl:.9,rk:-1.9,ll:-.1,lk:-.3,ln:-.25,tw:-.35,la:.7,lo:-.9,le:.9,ra:.1,ro:.7,re:1}),mv({rl:1.85,rk:-.03,ll:-.1,lk:-.25,ln:-.52,tw:.55,la:.6,lo:-1,le:.8,ra:-.6,ro:.9,re:.5,out:.3})],
 heli:[mv({la:2.2,lo:-.3,le:.3,ra:2.2,ro:.3,re:.3,dy:-.22,ll:.5,lk:-.9,rl:-.2,rk:-.8,tw:-.4}),mv({la:3.0,lo:-.25,le:.12,ra:3.0,ro:.25,re:.12,ll:1.15,lk:-.05,rl:-1.05,rk:-.10,ln:0,bw:0,tw:0,dy:.12,out:.25})]});
/* a turn on the spot goes round the upright, however low he bends */let turned=0;const CAPO={armada:1,compasso:1,martelo:1,heli:1};
const punchR=mv({ra:1.6,re:.03,ro:0,le:2.3,la:.4,tw:.6,ln:.24,ll:.6,lk:-.7}),punchL=mv({la:1.6,le:.03,lo:0,re:2.3,ra:.4,tw:-.6,ln:.24,ll:.6,lk:-.7}),kickH=mv({rl:1.95,rk:-.05,ll:-.1,ln:-.4,out:.12}),kickL=mv({rl:1.15,rk:-.05,ll:-.1,ln:-.2}),kickW=mv({rl:.9,rk:-1.9,ll:-.1,ln:-.1});
/** the numbers of a move at this moment: it draws back, the hips go first and the fist last, it goes a little too far, and comes back to the guard */
const TAU_=Math.PI*2,LEAD=[2.6,2,2.2,2.6,2,2.2,1.3,1.3,1.3,1.3,.62,1,.9,1,1.5];const FP=new Float64Array(15);
function fight(m){/* a blow of a wolf or a dragon: Loki's own body is out of sight then */if(!MOVES[m.n]&&!CAPO[m.n]&&m.n!=='flurry'&&m.n!=='kicks')m={...m,n:'jab'};let u=m.u,spin=0,roll=0;const put=(a,b,k)=>{for(let i=0;i<15;i++)FP[i]=lerp(a[i],b[i],k)};
 if(m.n==='flurry')put((m.i??0)%2?punchL:punchR,G0,0);else if(CAPO[m.n]&&!m.hold){/* wind up, stay in the kick as long as it lands, come out of it into the ginga */const [a,b]=MOVES[m.n],k=clamp(u/(m.at[0]*.8),0,1),end=m.n==='martelo'?1:sm(m.at[m.at.length-1]+.04,1.02,u);for(let i=0;i<15;i++)FP[i]=lerp(lerp(a[i],b[i],Math.pow(k,LEAD[i]*.8)),G0[i],end*.8);
  if(m.n==='martelo'){/* the shin whips out and folds again before the next one */const j=Math.min(m.i,m.at.length-1),h=m.at[j],w=clamp((h-u)/.12,0,1);FP[9]=lerp(-.03,-1.9,w);FP[8]=lerp([1.35,1.75,2.15][j],1.1,w)}else if(m.n==='heli'){const e=sm(.04,.92,u);roll=TAU_*e;spin=-TAU_*sm(.1,.95,u);FP[13]=lerp(-.05,.34,Math.sin(Math.PI*e));const v=u*15;FP[6]=1.15*Math.cos(v);FP[8]=-1.15*Math.cos(v)}else spin=(m.n==='armada'?-2:2)*TAU_*sm(.05,.94,u)}
 else if(m.n==='kicks'){const at=m.at[Math.min(m.i,m.at.length-1)];put(u<at-.1?kickW:m.i%2?kickL:kickH,G0,0)}
 else{const [a,b]=MOVES[m.n];if(m.n==='charge'||m.n==='brace'||m.hold){put(a,b,u);const t=performance.now()*.05;for(let i=0;i<6;i++)FP[i]+=Math.sin(t+i)*.03*u}
  else{const h=m.at[0],h0=h*.42,k=clamp((u-h0)/(h-h0),0,1),over=u>h?Math.sin(Math.PI*clamp((u-h)/.26,0,1))*.11:0,r=sm(h+(m.wide?.30:.22),1.08,u)*.62;
   for(let i=0;i<15;i++){const v=lerp(a[i],b[i],Math.pow(k,LEAD[i])+over);FP[i]=lerp(v,G0[i],r)}
   if(m.n==='round')spin=-Math.PI*2*sm(.08,.80,u);if(m.n==='bowS')spin=Math.PI*2*sm(.02,.60,u);if(m.n==='spin')spin=-Math.PI*4*sm(0,1,u)}}
 return{legs:m.hold||pl.speed<7||FP[8]>.8||FP[6]>1.3||m.n==='slam'||m.n==='hamS'||m.n==='odS'||m.n==='bowS'||m.n==='clap'||!!CAPO[m.n],spin,roll,air:m.n==='heli'}}
const made={};
/** the heroes from Triune's comics, and whether they are worn; the stand-ins stay available */
export const look={comic:true,ready:null,now:'power'};const COMIC={power:'comic',vigil:'vigilComic',magic:'magicComic',stretch:'stretchComic',thor:'thorComic',freya:'freyaComic',odin:'odinComic',hela:'helaComic',loki:'lokiComic',speed:'speedComic'};
const put=(k,p)=>p.then(m=>m.hero(gun)).then(f=>{made[COMIC[k]]=f;if(look.now===k&&look.comic)wear(k);return true}).catch(e=>{console.warn('comic look',k,e.message);return false});
const FILES={power:()=>import('./powerhero.js'),vigil:()=>import('./vigilhero.js'),magic:()=>import('./magichero.js'),stretch:()=>import('./stretchhero.js'),thor:()=>import('./thorhero.js'),freya:()=>import('./freyahero.js'),odin:()=>import('./odinhero.js'),hela:()=>import('./helahero.js'),loki:()=>import('./lokihero.js'),speed:()=>import('./burnhero.js')},got={};
/** one hero's comic look, built once; loadComic() builds them all, the one being played first */
export const comic=k=>got[k]||=put(k,FILES[k]());
export function loadComic(){return look.ready||=(async()=>{look.first=comic(look.now);let all=await look.first;for(const k in FILES)all=await comic(k)&&all;return all})()}
/** everything drawn of a hero who is not being played: his body and what hangs from it. main.js sends it to the graphics card ahead of time */
export function parts(k){const c=COMIC[k],f=made[c];if(!f||k===look.now)return[];if(k==='stretch'){f.coat=elastic;if(!elastic.arms)elastic.make()}const o=LOOK[c].cape,q=f.coat||(o?f.cape||=new Cape(o):null);return q?[f.root,q.mesh]:[f.root]}
/** change between the comic look and the stand-in while playing */
export function setLook(on){look.comic=on;if(COMIC[look.now])wear(look.now)}
/** put another suit on a hero who has several */
export function dress(k,i){const f=made[COMIC[k]];if(!f?.dress)return false;f.dress(i);if(look.now===k&&look.comic)wear(k);return true}
export const suitOf=k=>made[COMIC[k]]?.suit??0;
export const worn=()=>look.now;
export function wear(k){look.now=k;if(look.comic&&made[COMIC[k]])k=COMIC[k];let f=made[k];if(!f)f=made[k]=build(k);fig.clear();fig.add(f.root);L=f.J;fresh();f.root.scale.setScalar(LOOK[k].tall||1);cape=null;cloth.clear();const o=LOOK[k].cape;if(k.startsWith('stretch'))f.coat=elastic;if(f.coat)cape=f.coat;else if(o)cape=made[k].cape||(made[k].cape=new Cape(o));if(cape){cape.reset=true;cloth.add(cape.mesh)}}
// ---- capes: a hanging chain of points per edge, pulled by gravity and by the air you move through ----
let comicM=null;class Cape{constructor(o){this.o=o;this.n=o.comic?17:13;this.m=o.comic?41:21;this.p=[];for(let i=0;i<this.n;i++)this.p.push(new T.Vector3());this.v=this.p.map(()=>new T.Vector3());const n=this.n,m=this.m,g=new T.BufferGeometry(),ix=[],col=[],c=C(o.c);for(let i=0;i<n;i++)for(let j=0;j<m;j++)col.push(...c.map(v=>v*(.75+.25*(1-i/n))));for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j;ix.push(a,a+1,a+m,a+1,a+m+1,a+m)}g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*m*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*m*3),3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);capeM||=patch(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),'cape',{fc:'vec3 c=diffuseColor.rgb;c*=.86+.28*vn(vWP.xy*46.+vWP.z*31.);gR=.78;diffuseColor.rgb=c;'});if(o.comic){const uv=[];for(let i=0;i<n;i++)for(let j=0;j<m;j++)uv.push(j/(m-1),i/(n-1));g.setAttribute('aU',new T.Float32BufferAttribute(uv,2));comicM||=patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'capeC',{vd:'attribute vec2 aU;varying vec2 vU;',vc:'vU=aU;',fd:'varying vec2 vU;',fc:'float hem=step(.975,vU.y)+step(vU.x,.022)+step(.978,vU.x);vec3 c=vec3(.36,.020,.024);if(gl_FrontFacing&&hem<.5)c=vec3(.52,.52,.53);c*=.9+.2*vn(vec2(vU.x*160.,vU.y*9.));gR=.7;diffuseColor.rgb=c;'})}this.mesh=new T.Mesh(g,o.comic?comicM:capeM);this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.receiveShadow=true;this.t=0;this.wing=0}
 step(dt,glide){if(dt<1e-4)return;const {o,n,m,p,v}=this;this.t+=dt;fig.updateMatrixWorld(true);const B=L.body.matrixWorld,top=TV[0].set(0,.55,.09).applyMatrix4(B),X=TV[1].setFromMatrixColumn(B,0).normalize(),Zb=TV[2].setFromMatrixColumn(B,2).normalize(),k1=this.reset?1:1-Math.exp(-dt*11),down=TV[3].setFromMatrixColumn(B,1).normalize().negate(),seg=o.len/(n-1);this.wing=lerp(this.wing,glide?1:0,1-Math.exp(-dt*9));
  if(this.reset||p[0].distanceToSquared(top)>40){for(let i=0;i<n;i++){p[i].copy(top).addScaledVector(down,seg*i);v[i].set(0,0,0)}this.reset=false}
  /* a quick turn of the shoulders does not whip it round at once */{const a=this.ax||=X.clone(),b=this.az||=Zb.clone();if(a.dot(X)<-.6){a.copy(X);b.copy(Zb)}X.copy(a.lerp(X,k1).normalize());b.lerp(Zb,k1);Zb.copy(b.addScaledVector(X,-b.dot(X)).normalize())}
  const shift=TV[4].subVectors(top,p[0]),h=dt/3;/* carry the cloth with the body, then let the air push it back */for(let i=0;i<n;i++)p[i].add(shift);const sp=Math.hypot(pl.vx,pl.vy,pl.vz),air=TV[5].set(-pl.vx,-pl.vy,-pl.vz).multiplyScalar(Math.min(1,26/(sp||1)));
  for(let s=0;s<3;s++)for(let i=1;i<n;i++){const q=v[i],k=i/n,g=Math.sin(this.t*(5+sp*.12)+i*.8)*Math.min(1.8,.12+sp*.06);q.addScaledVector(air,h*2.6*(.5+k));q.y-=11*h;q.addScaledVector(X,g*h*4*k);q.addScaledVector(Zb,(g*1.4+.6)*h*4*k);q.multiplyScalar(Math.exp(-h*3.6));/* heavy cloth: it does not fold on itself, and swings back under the shoulders */if(i>1){const e=TV[6].copy(p[i-1]).multiplyScalar(2).sub(p[i-2]).sub(p[i]);q.addScaledVector(e,h*150)}{const e=TV[6].subVectors(p[i],top).dot(X);q.addScaledVector(X,-e*h*26)}
    if(this.wing>.02){const T1=TV[6].copy(p[0]).addScaledVector(down,seg*i*.86).addScaledVector(Zb,.06+Math.sin(this.t*7+i)*.015);q.addScaledVector(T1.sub(p[i]),h*120*this.wing);q.multiplyScalar(1-h*9*this.wing)}
    const a=TV[7].copy(p[i]).addScaledVector(q,h);/* cloth this heavy bends, it does not crumple */if(i>1){const e=TV[6].subVectors(a,p[i-2]),l=e.length()||1e-4;if(l<seg*1.8)a.addScaledVector(e,(seg*1.8-l)/l*.8)}const d=TV[6].subVectors(a,p[i-1]),l=d.length()||1;a.copy(p[i-1]).addScaledVector(d,seg/l);/* follow the leader: hand the pull back up the chain, or the cloth whips itself into knots */if(i>1)v[i-1].addScaledVector(d,(l-seg)/l*.92/h);
    /* stay behind the back and off the floor */const r=TV[6].subVectors(a,top),z=r.dot(Zb),y=r.dot(down),lim=.035+.085*Math.sin(clamp(y/.9,0,1)*3.1);if(y>-.1&&y<1.25&&z<lim)a.addScaledVector(Zb,lim-z);if(pl.ground&&a.y<pl.y+.05)a.y=pl.y+.05;q.subVectors(a,p[i]).divideScalar(h);{const m=14+sp*.6;if(q.lengthSq()>m*m)q.setLength(m)}p[i].copy(a)}
  const A=this.mesh.geometry.attributes.position,O=fig.position;this.mesh.position.copy(O);for(let i=0;i<n;i++){const k=i/(n-1),wd=lerp(o.w*.5+o.flare*.5*Math.pow(k,.8),(o.wing?1.28:.6)*Math.sin(clamp(k*1.1+.12,0,1)*2.6)+.05,this.wing);for(let j=0;j<m;j++){const u=j/(m-1)*2-1,f=((o.comic?Math.sin(u*15+Math.sin(this.t*.9)*.35)*.03+Math.sin(u*27+1)*.009*Math.min(1,k*3):Math.sin(u*11+this.t*1.1+i*.1)*.034)+Math.sin(u*5.3-this.t*.7)*.03)*Math.sqrt(k)*(1-this.wing)+u*u*-.05*(1-k)*(1-this.wing);const sc=this.wing*o_(o)*.16*Math.abs(Math.sin(u*Math.PI*2))*Math.pow(k,3);TV[6].copy(p[i]).addScaledVector(X,u*wd).addScaledVector(Zb,f+(o.wing?this.wing*-.07*u*u:0)).addScaledVector(down,-sc);A.setXYZ(i*m+j,TV[6].x-O.x,TV[6].y-O.y,TV[6].z-O.z)}}A.needsUpdate=true;this.mesh.geometry.computeVertexNormals();this.mesh.visible=fig.visible}}
const TV=[];for(let i=0;i<8;i++)TV.push(new T.Vector3());const o_=o=>o.wing?1:0;
// ---- poses ----
// Every frame a pose is written down as numbers (P: joints, F: where the ankles are), blended, and only then put on the body. The feet are
// kept as places on the ground, and the legs work out for themselves how to reach them. motion.js explains the parts.
export const act={m:null,arm:0,armL:0,armR:0,punch:0,cast:0,throw_:0,zapL:0,zapR:0,call:0,bow:0,spear:0,/* pushed by a blow: {x,z,k} */hit:null,/* set by a story: a pose he cannot leave */story:null};
const N=CH.length,P=new Float64Array(N),F=new Float64Array(11),B=new Blend(N),BF=new Blend(11);/* F: left x y z pitch toe, right the same, how much the feet follow the body when it banks */
let O=B.o,ph=0,key='',lastDt=.016,clock_=0,yawV=0,yo=0,py=0,alert=0,idleFor=0,gest=null,gestT=0,wait=5,lastG=-1,airT=0,airY=0,jumpSide=1,wasG=true,ovx=0,ovz=0,moved=0,seenU=0,moves=0,spunk=0;
const hipS=new Spring(13,.5),leanS=new Spring(7,1),bankS=new Spring(7,1),lookY=new Spring(5.5,1),lookX=new Spring(5.5,1),jx=new Spring(15,.45),jz=new Spring(15,.45),lateY=new Spring(12,.45),lateX=new Spring(12,.45),armS=new Spring(9,.4),spS=new Spring(14,1);
const free_=[0,0];let sink=-1;const step_=[0,1].map(()=>({x:0,z:0,y:0,yaw:0,t:1,fx:0,fz:0,fy:0,fyaw:0,on:false}));let legsOf=null;
/** another body: start from its own resting place, without carrying anything over */
function fresh(){B.fresh=BF.fresh=true;legsOf=null;key='';gest=null;idleFor=0;gz.on=gz.was=false;gz.w=0;for(const s of step_)s.on=false;for(const s of[hipS,leanS,bankS,lookY,lookX,jx,jz,armS,lateY,lateX]){s.x=0;s.v=0}L.head.rotation.order='YXZ';for(const l of[L.ll,L.lr])l.rotation.order='YXZ'}
/* the bones of both legs, measured once per body */function measure(){const v=new T.Vector3();legsOf=[L.ll,L.lr].map(l=>{const h=l.parent===fig.children[0]?null:l.parent,H=h?h.position:l.position,f=l.shin.foot;const a=f?f.position:v.set(0,-.40,0);return{H:[H.x,H.y,H.z],hz:h?h.rotation.z:0,k:l.shin.position.toArray(),a:[a.x,a.y,a.z]}});const o=ankle(legsOf[1],0,0,0,-.02,[0,0,0]);legsOf.rest=h_(legsOf)?.105:.10}
const h_=q=>q[0].hz!==0;
const fr={},E3=[0,0,0],E4=[0,0,0,0],qa=new T.Quaternion(),qb=new T.Quaternion(),qc=new T.Quaternion(),eu=new T.Euler(),V0=new T.Vector3();
const near0=(v,w,dt)=>v*Math.exp(-w*dt);
/** st: name of the current state; k: extra numbers {aim: camera pitch, foe: somebody dangerous is near} */
export function pose(dt,st,k={}){if(act.story)act.m=act.story;dt=Math.min(dt,.1);lastDt=dt;clock_+=dt;const t=k.t||clock_,root=fig.children[0],Z=root.scale.y||1;if(!legsOf)measure();const now=look.now,S=STAND[now]||STAND.power,{ll,lr,al,ar,body,head}=L,big=now==='stretch'&&elastic.tall>.02;
 // ---- where he is and which way he faces ----
 /* steps, kerbs and stairs lift him softly */if(pl.ground&&wasG&&!pl.ride){const d=pl.y-py;if(Math.abs(d)>.05&&Math.abs(d)<.62)yo=clamp(yo-d,-.62,.62)}py=pl.y;yo=near0(yo,15,dt);
 fig.position.set(pl.x,pl.y+yo,pl.z);fig.rotation.order='YZX';fig.rotation.y-=turned;turned=0;const sp=spS.to(pl.speed,dt),mv=sp>.35&&pl.speed>.2,/* while the eyes burn, the body turns far enough for the neck to do the rest */fa=k.beam?pl.yaw+clamp(wrap(pl.face-pl.yaw),-1.15,1.15):pl.face,d=wrap(-fa-fig.rotation.y);{const w=k.beam?85:st==='aim'||act.m||k.guns?30:st==='fly'||st==='glide'?13:lerp(15,20,clamp(sp/12,0,1)),e=Math.exp(-w*dt);let x=-d,j=yawV+w*x;const n=(x+j*dt)*e;yawV=(yawV-w*j*dt)*e;fig.rotation.y=wrap(-fa+n)}
 // ---- what the body feels: speeding up, braking, curves, landing, blows ----
 {const c=Math.cos(pl.face),s=Math.sin(pl.face),ax=dt>1e-4?(pl.vx-ovx)/dt:0,az=dt>1e-4?(pl.vz-ovz)/dt:0,fwd=clamp(ax*s-az*c,-60,60);ovx=pl.vx;ovz=pl.vz;leanS.to(pl.ground||st==='fly'?clamp(fwd*.0075,-.20,.24):0,dt);bankS.to(clamp(yawV*Math.min(sp,40)*.011,-.42,.42)*(pl.ground?.8:1),dt)}
 if(pl.ground&&!wasG&&!pl.ride){hipS.v-=clamp(airY*.16,.35,3.4);armS.v+=clamp(airY*.25,.5,5)}if(!pl.ground)airY=Math.max(0,-pl.vy);wasG=pl.ground;hipS.to(0,dt);hipS.x=clamp(hipS.x,-.40,.06);armS.to(0,dt);
 if(act.hit){const h=act.hit,c=Math.cos(pl.face),s=Math.sin(pl.face);jx.v+=(h.x*c+h.z*s)*h.k;jz.v+=(-h.x*s+h.z*c)*h.k;hipS.v-=.5*h.k/3;act.hit=null}jx.to(0,dt);jz.to(0,dt);
 airT=pl.ground?0:airT+dt;if(st==='air'&&airT<.09&&pl.vy<=1)st='run';if(st==='air'&&airT<=dt*1.5)jumpSide=foot(ph,3,1,fr).z<foot(ph+.5,3,1,fr).z?-1:1;
 // ---- the pose itself ----
 P.fill(0);let feet=0;/* 0: given by angles, 1: on the ground */let w=12,name=st;const A=(i,x,z=0,y=0)=>{P[i]=x;P[i+2]=z;P[i+1]=y};
 const FK=[0,0,0,0,0,0,0,0];/* left thigh, out, toe, knee, right the same */let fl=-.25,fr_=-.25;
 const legs=(a,b,c,e,z=0,y=.12)=>{FK[0]=a;FK[4]=b;FK[1]=-z;FK[5]=z;FK[2]=y;FK[6]=-y;FK[3]=c;FK[7]=e},arms=(a,b,za,zb,fa,fb)=>{A(I.lax,a,za);A(I.rax,b,zb);P[I.le]=fa;P[I.re]=fb},HD=(x,y=0,z=0)=>A(I.hx,x,z,y),BD=(x,y=0,z=0)=>A(I.bx,x,z,y);
 const setFoot=(i,x,y,z,p,toe)=>{const o=i*5;F[o]=x;F[o+1]=y;F[o+2]=z;F[o+3]=p;F[o+4]=toe};
 let ln=0,rl=0,drop=0,spin=0,roll=0,idle=false,step=false;P[I.grip]=.14;F[10]=1;
 if(st==='fly'){const f=clamp(sp/28,k.chase?.85:0,1),h=1-f,q=Math.sin(t*1.5),q2=drift(t*.9,2),rush=clamp((sp-40)/60,0,1);/* point the way you fly: upright going up, head first going down */ln=f*clamp(1.32-Math.asin(clamp(pl.vy/(sp||1),-1,1))*.94,-.05,2.75);drop=f*clamp(ln-1.4,0,1.35)*1.15+h*q*.045;rl=clamp(yawV*.5,-.75,.75)*f;
  legs(-.05+h*(.10+q2*.06)+f*q2*.03,.22*(1-f*.6)+h*(.05-q2*.05)-f*q2*.03,-.10-h*(.10+q*.05),-.5*h-.08-h*q*.07,.03+h*.05);fl=-.55-f*.35;fr_=-.75-f*.2;
  arms(lerp(-.08+q*.05,-.22,f),lerp(-.05-q*.05,2.95,f),lerp(-.30-q2*.04,-.14,f),lerp(.30+q2*.04,.02,f),lerp(.35,.12,f)+h*q*.05,lerp(.35,.08,f)-h*q*.05);P[I.lax]+=Math.sin(t*23)*.012*rush;P[I.rax]+=Math.sin(t*21+1)*.012*rush;HD(f*.95+h*-.02,h*lookY.x);BD(h*.03+Math.sin(t*1.5+.7)*.02,clamp(yawV*.12,-.3,.3)+h*lookY.x*.2,clamp(yawV*.12,-.25,.25)*h);P[I.grip]=.2+.8*f;w=9}
 /* Odin: he stands upon the air, whatever his speed */
 else if(st==='stand'){const f=clamp(sp/40,0,1),b=breath(t*S.rate)*S.breath,q=drift(t*.6,3),h=S.arm;ln=clamp(leanS.x*.18,-.1,.1)+f*.05;rl=clamp(yawV*.06,-.08,.08);legs(-.02+q*.02,.07-q*.02,-.06,-.16,S.w*.45,.18);fl=-.30;fr_=-.38;arms(h[0]+q*.05-f*.12,h[0]-q*.05,-h[1]-.05-f*.10,h[1]+.05,h[2]+.12+b*.04,h[2]);BD(S.bx+b*.022,lookY.x*.22);HD(-S.bx*.6+f*.06,lookY.x);drop=Math.sin(t*1.2)*.05;P[I.grip]=.5;w=7}
 else if(st==='hover'){const f=clamp(sp/40,0,1),h=1-f,q=Math.sin(t*1.5),q2=drift(t*.8,1);ln=f*.75+leanS.x*.6;rl=clamp(yawV*.35,-.5,.5)*f;legs(.12+q2*.07,.5-f*.4+q*.05,-.35-q2*.08,-1.05+f*.6-q*.09,.05,.2);fl=-.75;fr_=-.85;arms(.22+q*.07,.22-q*.07,-.52+f*.2-q2*.05,.52-f*.2-q2*.05,.78+q2*.1,.78-q2*.1);HD(f*.55,h*lookY.x+q2*.05);BD(q*.03,h*lookY.x*.25);drop=q*.07;w=8}
 else if(st==='glide'){ln=1.18+clamp(-pl.pitch,-.25,.6)*.35;rl=clamp(yawV*.30-(k.bank||0)*.66,-.85,.85);const q=drift(t*2.2,3)*.035;legs(-.05+q,-.05-q,-.12-q,-.12+q,.12);fl=fr_=-.85;arms(.25+q,.25-q,-1.42+rl*.12,1.42+rl*.12,.12,.12);if(now==='stretch'){/* flat as a kite: legs apart, they hold the back edge */legs(-.02+q,-.02-q,-.05,-.05,.30,.3);P[I.le]=P[I.re]=.03}HD(.85,-(k.bank||0)*.35);BD(q*.5,-(k.bank||0)*.1);w=9}
 else if(st==='climb'){ph+=dt*(k.moving?1.15:0);/* one hand reaches quickly while the other holds and pulls */const u=ph*Math.PI*2,W=Math.sin(u)+.22*Math.sin(3*u),lead=Math.cos(u),b=k.moving?0:breath(t*.3)*.03;legs(.78+W*.48,.78-W*.48,-1.42-W*.32,-1.42+W*.32,.28,.35);fl=.25;fr_=.25;arms(2.35-W*.55,2.35+W*.55,-.30-.10*Math.max(0,lead),.30+.10*Math.max(0,-lead),.75+W*.42,.75-W*.42);HD(.30+b,W*-.12+lookY.x*.5);BD(-.10+b,W*.10,W*.07);P[I.sx]=W*.035;P[I.grip]=.6;drop=-.05;w=13}
 else if(st==='sit'){const b=breath(t*.22);legs(1.42,1.42,-1.35,-1.35,.05);fl=fr_=-.07;arms(1.05,1.05,-.12,.12,.5,.5);HD(b*.03,lookY.x,drift(t*.5,2)*.03);BD(.08+b*.02);drop=-.42}
 else if(st==='swim'){const f=clamp(sp/2.2,0,1);ph+=dt*lerp(.38,1.0,f);const u=ph*Math.PI*2,W=Math.sin(u),c=Math.cos(u),kick=Math.sin(u*3);ln=lerp(.12,1.38,f);rl=W*.20*f;legs(lerp(.4+W*.35,kick*.24,f),lerp(.4-W*.35,-kick*.24,f),lerp(-.8+c*.2,-.18-.14*Math.max(0,kick),f),lerp(-.8-c*.2,-.18-.14*Math.max(0,-kick),f),.1);fl=fr_=lerp(-.35,-.85,f);
  if(f>.5)arms(1.55+1.6*W,1.55-1.6*W,-.14-.12*Math.max(0,c),.14+.12*Math.max(0,-c),.35+.55*Math.max(0,c),.35+.55*Math.max(0,-c));else arms(.9+c*.25,.9+c*.25,-.9-W*.4,.9+W*.4,.6-c*.15,.6-c*.15);HD(f*.75,-W*.18*f);BD(0,W*.16*f,0);drop=(1-f)*Math.sin(u*2)*.03;w=8}
 else if(st==='air'){const v=clamp(pl.vy/9,-1,1),r=sm(-.2,.7,v),fall=sm(8,30,-pl.vy),push=1-sm(.05,.20,airT),run=clamp(sp/7,0,1),s=jumpSide,q=drift(t*3.1,1);/* push off with straight legs, then a knee comes up; coming down the feet reach for the ground */
  const lead=lerp(lerp(.40,.55+.40*run,r),-.05,push*run),kn=lerp(lerp(-.62,-1.30,r),-.05,push),tr=lerp(lerp(.12,.35-.62*run,r),-.45*run,push),tk=lerp(lerp(-.34,-.55-.4*(1-run),r),-.06,push);s<0?legs(lead,tr,kn,tk,.08):legs(tr,lead,tk,kn,.08);fl=fr_=lerp(lerp(-.15,-.7,r),-.95,push);
  const ua=lerp(lerp(.25,.85*run+.3,r),-.35,push),ub=lerp(lerp(.25,-.55*run+.2,r),-.35,push),out=lerp(.95,.38,r)+fall*.35,el=lerp(.55,.85,r);s<0?arms(ub+q*.05,ua,-out-q*.06*fall,out-q*.06*fall,el,el):arms(ua+q*.05,ub,-out-q*.06*fall,out-q*.06*fall,el,el);
  ln=.08+.10*run*r-.05*(1-r);HD(lerp(-.18,.12,r));BD(lerp(-.16,-.02,r)+.1*push,s*.18*run*r);P[I.grip]=.3;w=airT<.2?20:10}
 else if(st==='zip'){const q=drift(t*4,1)*.05;ln=.9;legs(-.1+q,.35-q,-.2,-.9);fl=fr_=-.8;arms(.1+q,2.8,-.35,.05,.4,.1);HD(.7);BD(.05,.15);P[I.grip]=1;w=16}
 /* down a cord, feet first, one hand over the line */else if(st==='slide'){const q=drift(t*4,1)*.05,v=clamp(sp/25,0,1);ln=-.16-.22*v;legs(.85+q,.42-q,-.75,-.70,.07);fl=.05;fr_=-.1;arms(.55+q,2.75,-.55-q,.10,.65,.25);HD(-.30,.1);BD(.10,.18);P[I.grip]=1;w=16}
 else if(st==='land'){/* one knee and one fist to the ground */feet=1;const a=legsOf.rest;setFoot(0,-.20,a,-.26,0,.25);setFoot(1,.19,a+.10,.36,-1.0,-.15);arms(-.55,.95,-.72,.16,.35,.05);P[I.ray]=.1;ln=.05;BD(-.62,.12);HD(.62,-.1);drop=-.40;P[I.grip]=1;w=24}
 else{feet=1;const run=clamp((sp-3)/7,0,1),dash=clamp((sp-26)/50,0,1),a=legsOf.rest,long=now==='stretch'?elastic.long||1:1,V=sp/Math.sqrt(long);/* on long legs the same walk, only slower and wider */if(act.m)alert=2.6;else alert=Math.max(k.foe&&pl.ground?1:0,alert-dt);
  if(mv){/* walking, running, sprinting: the same steps, faster and longer */
   idleFor=0;gest=null;ph=(ph+dt*cadence(V)/Math.sqrt(long))%1000;pl.steps=ph*2;const r=sm(2.2,4.5,V),wd=lerp(S.w*.72,.062,sm(1,7,V));const toe=lerp((S.tl+S.tr)*.28,.05,r);/* both feet alike, or it looks like a limp */foot(ph,V,Z,fr);setFoot(0,-wd,a+fr.y,fr.z,fr.p,toe);free_[0]=fr.free;foot(ph+.5,V,Z,fr);setFoot(1,wd,a+fr.y,fr.z,fr.p,-toe);free_[1]=fr.free;step=true;
   const b=lerp(.6,.26,r),c=2*Math.PI,sw=Math.cos(c*ph),lag=Math.cos(c*ph-.42),bob=Math.cos(2*c*(ph-b*.5));drop=lerp(-.026,-.080,r)-dash*.05+bob*lerp(.016*sm(0,1,V),-.030,r)*(1-dash*.7);P[I.sx]=-Math.cos(c*(ph-b*.5))*lerp(.022,.010,r);P[I.hr]=-sw*lerp(.05,.10,r);
   ln=dash*.38+run*.05+leanS.x;rl=bankS.x;const tw=lerp(.13,.27,r)*(1-dash*.35);BD(-(.02+.23*run)-Math.sin(2*c*ph)*.018,sw*tw,Math.cos(c*(ph-b*.5))*lerp(.014,.03,r));
   const am=lerp(lerp(.34,.86,run),1.08,dash),el=lerp(.28,1.45,sm(2.6,5,V)),bias=-.10*r,h=S.arm,out=lerp(h[1],.13,r);const L_=-lag,R_=lag;arms(L_*am+bias+lerp(h[0],0,r),R_*am+bias+lerp(h[0],0,r),-out-.05*r*Math.max(0,-L_),out+.05*r*Math.max(0,-R_),el+L_*lerp(.16,.30,r)+lerp(h[2]*.4,0,r),el+R_*lerp(.16,.30,r)+lerp(h[2]*.4,0,r));P[I.lay]=-.34*r*Math.max(0,L_)-.1*r;P[I.ray]=.34*r*Math.max(0,R_)+.1*r;
   HD(-P[I.bx]*.75+ln*.72,-P[I.by]*.8+clamp(yawV*.10,-.5,.5)+lookY.x*.25*(1-run),-rl*.5);P[I.grip]=lerp(.16,.78,r);w=13;name=V>2.6?'run':'walk'}
  else{idle=!act.m;const guard=sm(0,.6,alert),D=guard>.5?READY:S,bo=S.bounce||0,b=breath(t*S.rate)*S.breath,sh=drift(t*.55,now.length),shy=sh*S.sway;/* weight goes from one leg to the other */
   if(idle&&!guard)idleFor+=dt;else{idleFor=0;gest=null}
   P[I.sx]=shy*.034;drop=(S.dy||0)-.012-Math.abs(shy)*.010+b*.004;const j=bo*Math.max(0,Math.sin(t*5.2))*.5;drop-=j*.02;BD(S.bx+b*.022,drift(t*.41,4)*.05+lookY.x*.22,-shy*.035);
   const h=S.arm,q=drift(t*.7,6);arms(h[0]+q*.035-b*.015,h[0]-q*.035-b*.015,-h[1]-b*.028-Math.max(0,shy)*.03,h[1]+b*.028+Math.max(0,-shy)*.03,h[2]+b*.05+q*.05,h[2]+b*.05-q*.05);
   if(S.float){P[I.lax]+=Math.sin(t*1.1)*.07;P[I.rax]+=Math.sin(t*1.1+1.3)*.07;P[I.le]+=Math.sin(t*1.1+.6)*.10;P[I.re]+=Math.sin(t*1.1+1.9)*.10}
   HD(-S.bx*.6-b*.018+lookX.x,lookY.x,drift(t*.6,9)*.045);P[I.grip]=.17+.10*drift(t*.8,3);w=7.5;name='idle';
   if(guard>0){const y=Math.sin(t*4.4)*.5+.5,g=guard;for(const [n,v]of[['lax',G0[0]+y*.05],['laz',G0[1]],['le',G0[2]-y*.06],['rax',G0[3]-y*.04],['raz',G0[4]],['re',G0[5]+y*.05],['bx',-.12+b*.01],['by',-.20],['hy',.20+lookY.x*.4],['hx',.06],['grip',1]])P[I[n]]=lerp(P[I[n]],v,g);drop=lerp(drop,-.075-y*.018,g);if(g>.5){name='ready';w=11}}
   else if(idleFor>0){/* now and then a habit */wait-=dt;if(pose.show){gest=DO[pose.show];gestT=0;pose.show=null}/* for pictures */if(!gest&&wait<=0&&!k.carry&&!k.guns&&!k.beam&&!pl.ride&&!big){let H=HABITS[now]||HABITS.power;const busyR=act.spear||L.busyR,busyL=L.busyL;H=H.filter(n=>!((busyR||busyL)&&DO[n].k.some(q=>busyR&&'rax'in q[1]||busyL&&'lax'in q[1])));let i=Math.floor(Math.random()*H.length);if(H.length>1&&i===lastG)i=(i+1)%H.length;lastG=i;gest=DO[H[i]];gestT=0}
    if(gest){gestT+=dt;perform(gest,gestT,P);const e=sm(0,.4,gestT)*(1-sm(gest.d-.5,gest.d,gestT));if(gest.shake){P[I.le]+=Math.sin(t*31)*.16*e;P[I.re]+=Math.sin(t*31+1)*.16*e}drop+=P[I.dy];if(gestT>=gest.d){gest=null;wait=3.5+Math.random()*5}}}
   /* feet stay where they are; when he has turned or moved too far from over them, he takes a small step */
   const y0=fig.rotation.y,cy=Math.cos(y0),sy=Math.sin(y0),free=!pl.ride&&!big;let busy=step_[0].t<1||step_[1].t<1,worst=-1,we=0;
   for(let i=0;i<2;i++){const s=i?1:-1,q=step_[i],jog=gest?.step?sm(0,.3,gestT)*(1-sm(gest.d-.4,gest.d,gestT)):0,lx=s*D.w*Z,lz=(i?D.r:D.l)*Z,toe=i?-D.tr:D.tl,gx=pl.x+lx*cy+lz*sy,gz_=pl.z-lx*sy+lz*cy;
    if(!free){setFoot(i,s*D.w,a,i?D.r:D.l,0,toe);q.on=false;continue}
    if(!q.on){/* from wherever this foot is now */q.on=true;const o=i*5,X=BF.fresh?lx:BF.o[o]*Z,W=BF.fresh?lz:BF.o[o+2]*Z;q.x=pl.x+X*cy+W*sy;q.z=pl.z-X*sy+W*cy;q.y=BF.fresh?0:Math.max(0,BF.o[o+1]-a);q.yaw=y0+(BF.fresh?toe:BF.o[o+4]);q.t=1;if(q.y>.03||BF.fresh){q.t=0;q.fx=q.x;q.fz=q.z;q.fy=q.y;q.fyaw=q.yaw;busy=true}}
    const e=Math.hypot(q.x-gx,q.z-gz_),ye=Math.abs(wrap(y0+toe-q.yaw));if(e>2.2){q.x=gx;q.z=gz_;q.yaw=y0+toe;q.y=0;q.t=1}else if(q.t>=1){const m=e/.11+ye/.42;if(m>we){we=m;worst=i}}
    if(q.t<1){q.t=Math.min(1,q.t+dt/.27);const u=q.t,m=sm(0,1,u);if(u-dt/.27<=0||q.to==null){q.to=0;if(!pl.up){const g=groundAt(gx,gz_,pl.y+.3,solidsAt(gx,gz_))-pl.y;q.to=Math.abs(g)<.36?g/Z:0}}q.x=lerp(q.fx,gx,m);q.z=lerp(q.fz,gz_,m);q.yaw=q.fyaw+wrap(y0+toe-q.fyaw)*m;q.y=lerp(q.fy,q.to,m)+Math.sin(Math.PI*u)*.065;q.p=-.38*Math.sin(Math.PI*Math.min(1,u*1.25))*(1-u);if(q.t>=1){q.p=0;q.y=q.to;q.to=null}}
    const X=q.x-pl.x,W=q.z-pl.z,jy=jog*Math.max(0,Math.sin(t*15+i*Math.PI))*.20;setFoot(i,(X*cy-W*sy)/Z,a+q.y+jy+j*.012*(i?1:.4),(X*sy+W*cy)/Z,(q.p||0)-jy*2.6-j*.10*(i?1:.4),wrap(q.yaw-y0))}
   if(free&&!busy&&we>1&&worst>=0){const q=step_[worst];q.t=1e-6;q.to=null;q.fx=q.x;q.fz=q.z;q.fy=q.y;q.fyaw=q.yaw}}}
 if(st!=='run'||mv)for(const s of step_)s.on=false;if(name!=='idle')wait=Math.max(wait,2.2);
 /* where he looks: where the camera looks, and now and then somewhere else */{const calm=st==='run'&&!act.m,cam=wrap(-pl.yaw-fig.rotation.y),a=Math.abs(cam)<2?clamp(cam,-1,1)*.75:0,g=Math.floor(t*.31),n=x=>{const s=Math.sin(x*127.1+7)*43758.5453;return s-Math.floor(s)},r=S.scan?1.5:1,y=calm&&!mv&&n(g)>.35?(n(g+.5)-.5)*1.1*r:0,x=calm&&!mv?(n(g+.7)-.5)*.22:0;lookY.to(clamp(a+y,-1.15,1.15),dt);lookX.to(clamp(pl.pitch*.35+x,-.35,.35),dt)}
 // ---- what the arms are busy with goes on top ----
 /* a spear in the right hand: upright beside him, level at his side when he runs */if(act.spear&&!k.carry&&(st==='run'||st==='air'||st==='stand')){const r=st==='stand'?0:clamp((sp-5)/4,0,1),W=mv&&st!=='stand'?Math.cos(2*Math.PI*ph):0,b=breath(t*S.rate);if(st==='air')A(I.rax,.35,.34);else A(I.rax,lerp(.02+W*.10,-.28+W*.16,r)-b*.01,lerp(.30,.20,r)+b*.015);P[I.re]=lerp(1.04+b*.03,1.18,r);P[I.grip]=.9}
 if(k.carry==='over'){const b=mv?0:Math.sin(t*1.9)*.02;A(I.lax,2.82+b,-.16);A(I.rax,2.82+b,.16);P[I.le]=P[I.re]=.22-b;if(st!=='fly')HD(.12);P[I.grip]=.05;P[I.bx]+=.05;if(st==='run'&&!mv)drop-=.04}
 else if(k.carry==='mind'){const q=Math.sin(t*2)*.05;A(I.rax,1.5+pl.pitch*.6+q,.05);P[I.re]=.15;A(I.lax,.7-q,-.5);P[I.le]=1.1+q;P[I.grip]=0}
 for(const q of['punch','cast','throw_','armL','armR','zapL','zapR','call'])act[q]=Math.max(0,act[q]-dt);
 let up='';
 if(act.throw_>0){up='T';const u=1-act.throw_/.3,e=sm(0,.5,u);w=30;A(I.lax,lerp(3.0,.95,e),-.15);A(I.rax,lerp(3.0,.95,e),.15);P[I.le]=P[I.re]=lerp(.7,.1,e);P[I.bx]=lerp(.18,-.42,e)}
 /* the hammer drawn back over the shoulder, ready to be thrown */if(act.load>0){up='L';w=16;A(I.rax,2.55,.55);P[I.re]=1.25;P[I.lax]=1.35;P[I.le]=.2;P[I.by]=-.55;P[I.bx]=.12;P[I.hy]=.45}
 if(act.punch>0){const u=1-act.punch/.32;up=u<.3?'p':'P';w=32;P[I.rax]=u<.3?-1.1:1.62;P[I.re]=u<.3?1.7:.05;P[I.by]=u<.3?-.5:.45}
 if(act.cast>0){up='C';w=26;P[I.rax]=1.55+pl.pitch*.9-P[I.bx];P[I.re]=.08}
 for(const [q,x,s_]of[['zapR',I.rax,1],['zapL',I.lax,-1]])if(act[q]>0){up+=q;w=30;P[x]=1.55+pl.pitch+(st==='fly'?ln:0);P[x+1]=0;P[x+2]=-.05*s_;P[s_>0?I.re:I.le]=.06;P[I.by]=.28*s_;P[I.hy]=-.2*s_}
 if(act.call>0){up+=act.call<.45?'K':'k';w=18;for(const [x,s_]of[[I.lax,-1],[I.rax,1]]){if(s_<0&&act.call<.45)continue;P[x]=2.75;P[x+1]=0;P[x+2]=.42*s_;P[s_>0?I.re:I.le]=.12}P[I.hx]=.30;P[I.bx]+=.08}
 /* side on to the target like an archer: hips and feet turned, the chest a little further, bow arm first */if(act.bow>0&&!act.m){const b=act.bow,on=st==='run'&&!mv;up+=b>.5?'B':'';const hp=(on?.78:.3)*b;P[I.hr]=lerp(P[I.hr],-hp,b);P[I.by]=lerp(P[I.by],(on?.78:.3)-1.3,b);P[I.bx]*=1-b;P[I.bz]=lerp(P[I.bz],-pl.pitch*.38,b);if(on){const c=Math.cos(hp),s=Math.sin(hp),a=legsOf.rest;for(const i of[0,1]){const x=(i?.20:-.19),z=i?.02:-.03;setFoot(i,lerp(F[i*5],x*c-z*s,b),lerp(F[i*5+1],a,b),lerp(F[i*5+2],x*s+z*c,b),0,lerp(F[i*5+4],-hp+(i?-.3:.35),b))}drop=lerp(drop,-.03,b);for(const s of step_)s.on=false}}
 if(act.m){const m=act.m,r=fight(m);if(m.u<seenU-.02||m.n!==moved){moves++;moved=m.n}seenU=m.u;up='M'+moves+(m.n==='flurry'||m.n==='kicks'?m.i+(m.n==='kicks'&&m.u<m.at[Math.min(m.i,m.at.length-1)]-.1?'w':''):'');w=m.hold?10:m.n==='flurry'||m.n==='kicks'||CAPO[m.n]?58:m.n==='charge'||m.n==='brace'?14:34;spin=r.spin;roll=r.roll||0;
  P[I.lax]=FP[0];P[I.lay]=0;P[I.laz]=FP[1];P[I.le]=FP[2];P[I.rax]=FP[3];P[I.ray]=0;P[I.raz]=FP[4];P[I.re]=FP[5];P[I.by]=FP[10]*.80;P[I.hr]=r.legs?FP[10]*.22:0;P[I.bx]=FP[11]-FP[12]*.35;P[I.bz]=0;P[I.hy]=-FP[10]*.72;P[I.hx]=FP[12]*.55-FP[11]*.5;P[I.hz]=0;P[I.sx]=0;P[I.grip]=1;if(st!=='fly'||sp<14)ln=FP[12]*.7;
  if(r.legs){feet=!r.air&&pl.ground&&st!=='fly'&&st!=='hover'&&st!=='stand'?2:0;legs(FP[6],FP[8],FP[7],FP[9],0,.16);FK[5]=FP[14];fl=fr_=feet?-.1:-.55;if(pl.ground)drop=FP[13]}
  if(m.hold){/* in a story: exactly as written, and on the ground he lies on it, not stands */ln=FP[12];P[I.bx]=FP[11];P[I.grip]=.55;if(m.n==='down'||m.n==='oneknee'){feet=0;fl=fr_=-.9}}}
 if(k.beam){up+='b';P[I.hx]=clamp(pl.pitch+(st==='fly'?ln*.72:0),-.7,1.1);if(st!=='fly'&&!act.m){A(I.lax,-.25,-.42);A(I.rax,-.25,.42);P[I.le]=P[I.re]=.5;P[I.grip]=1}}
 const gun=k.guns&&!act.m;if(al.gun)al.gun.visible=ar.gun.visible=!!gun;if(gun){up+='g';w=Math.max(w,60);const gp=k.gp??pl.pitch,u=1.57+gp+(B.fresh?ln:O[I.ln]),rc=o=>o>0?o*2.2:0;P[I.lax]=u+rc(act.armL);P[I.rax]=u+rc(act.armR);P[I.lay]=P[I.laz]=P[I.ray]=P[I.raz]=0;P[I.lay]=0;P[I.laz]=.1;P[I.raz]=-.1;P[I.le]=P[I.re]=.02;P[I.bx]=P[I.by]=P[I.bz]=0;HD(gp*.6);P[I.grip]=1}
 if(act.m||st==='glide')P[I.grip]=Math.max(P[I.grip],.9);
 // ---- blend ----
 P[I.ln]=ln;P[I.rl]=rl;P[I.dy]=drop;const kk=name+'|'+up+'|'+(k.carry||'');let cut=kk!==key;key=kk;if(gz.was&&!gz.on){cut=true;gz.w=0}if(gz.on){O[I.hx]=head.rotation.x;O[I.hy]=head.rotation.y;O[I.hz]=head.rotation.z}gz.was=gz.on;gz.on=false;
 O=B.step(P,dt,w,cut);
 // ---- from numbers to feet on the ground ----
 const hipY=O[I.dy]+(pl.ground?hipS.x:0),l_=O[I.ln],r_=O[I.rl],cl=Math.cos(l_),sl=Math.sin(l_),cr=Math.cos(r_),sr=Math.sin(r_),ch=Math.cos(O[I.hr]),shr=Math.sin(O[I.hr]);
 const out=v=>{/* body frame to level frame */const x=v[0]*ch+v[2]*shr+O[I.sx],z=-v[0]*shr+v[2]*ch,y=v[1],Y=y*cl+z*sl,W=-y*sl+z*cl;v[0]=x*cr-Y*sr;v[1]=x*sr+Y*cr+hipY;v[2]=W;return v};
 const inn=(v,h)=>{const X=v[0],Y=v[1]-h,x=X*cr+Y*sr-O[I.sx],y=-X*sr+Y*cr,z=v[2],yy=y*cl-z*sl,zz=y*sl+z*cl;v[0]=x*ch-zz*shr;v[1]=yy;v[2]=x*shr+zz*ch;return v};
 if(feet!==1){F[10]=feet?0:1;for(let i=0;i<2;i++){const j=i*4;ankle(legsOf[i],FK[j],FK[j+2],FK[j+1],FK[j+3],E3);out(E3);setFoot(i,E3[0],E3[1],E3[2],FK[j]+FK[j+3]+(i?fr_:fl)-(feet?0:l_),FK[j+2]+O[I.hr])}
  if(feet===2){/* fighting on the ground: whoever stands, stands on the ground */const a=legsOf.rest;for(const o of[0,5]){const y=F[o+1]-a;if(y<.17){F[o+1]=a;F[o+3]=0}else F[o+3]=lerp(0,F[o+3],sm(.17,.4,y))}const o=F[1]<F[6]?0:5;F[o+1]=a;F[o+3]=0}}else F[10]=0;
 const Q=BF.step(F,dt,feet===2?Math.max(w,30):name==='idle'||name==='ready'?14:w,cut);let h2=hipY;
 let e_=Math.exp(-70*h2),lo=9;/* on the move the hips glide over the legs, just as high as both of them reach, without a corner */
 if(pl.ground&&(!big||step)&&st!=='climb'&&st!=='sit')for(let i=0;i<2;i++){const o=i*5,q=legsOf[i],a=legsOf.rest;/* never through the floor; and the hips come down if a planted foot is out of reach */if(Q[10]<.5&&Q[o+1]<a)Q[o+1]=a;if(step||feet===1&&Q[o+1]<a+.05){E3[0]=Q[o];E3[1]=Q[o+1];E3[2]=Q[o+2];inn(E3,h2);const dx=Math.abs(E3[0]-q.H[0])-.05,dz=E3[2]-q.H[2],m=reach(q)*.999,v=Math.sqrt(Math.max(.2,m*m-dx*dx*.6-dz*dz)),n=q.H[1]-E3[1]-v;if(step){const H=h2-n+.45*free_[i];e_+=Math.exp(-70*H);lo=Math.min(lo,H)}else if(n>0)h2-=Math.min(n,.3)}}
 if(step){const n=h2-Math.max(h2-.3,Math.min(lo,-Math.log(e_)/70));sink=sink<0?n:sink+(n-sink)*(1-Math.exp(-dt*26));h2-=sink}else sink=-1;
 if(act.m&&(act.m.n==='armada'||act.m.n==='compasso')){turned=spin;spin=0;fig.rotation.y+=turned}fig.rotation.x=-l_;fig.rotation.z=r_;fig.position.y+=h2*Z;root.rotation.y=O[I.hr]+spin;root.position.x=O[I.sx]*Z;/* head over heels, round the hips */root.rotation.order='YZX';root.rotation.z=roll;root.position.y=1-Math.cos(roll);if(roll){const k=Math.sin(roll);root.position.x+=k*Math.cos(root.rotation.y);root.position.z=-k*Math.sin(root.rotation.y)}else root.position.z=0;
 qa.setFromEuler(eu.set(-l_,0,r_,'YZX'));qb.setFromAxisAngle(V0.set(0,1,0),O[I.hr]);qa.multiply(qb).invert();/* level to body */
 for(let i=0;i<2;i++){const o=i*5,q=legsOf[i],l=i?lr:ll,f=l.shin.foot;E3[0]=Q[o];E3[1]=Q[o+1];E3[2]=Q[o+2];inn(E3,h2);const toe=Q[o+4]-O[I.hr];solve(q,E3,toe,E4,step);l.rotation.set(E4[0],E4[1],E4[2]);l.shin.rotation.x=E4[3];
  if(f){/* the sole lies as asked: flat, on the toes, or in line with the leg */qb.setFromEuler(eu.set(Q[o+3],Q[o+4],0,'YXZ'));if(Q[10]>.01){qc.setFromEuler(eu.set(0,0,r_*Q[10],'YXZ'));qb.premultiply(qc)}qb.premultiply(qa);qc.setFromAxisAngle(V0.set(0,0,1),q.hz).multiply(l.quaternion).multiply(f.quaternion.setFromAxisAngle(V0.set(1,0,0),E4[3])).invert();f.quaternion.copy(qc.multiply(qb));/* ankles only go so far */const w_=2*Math.acos(Math.min(1,Math.abs(f.quaternion.w)));if(w_>1.15)f.quaternion.slerp(f.userData.rest||=new T.Quaternion(),1-1.15/w_)}}
 if(now==='stretch'){/* where his feet belong, for elastic.js, which makes the legs long afterwards */const e=elastic.feet;e.on=feet===1&&pl.ground&&st!=='land'&&!pl.up;e.l=l_;e.h=h2;for(const i of[0,1]){e.y[i]=Q[i*5+1]-legsOf.rest;e.z[i]=Q[i*5+2];e.p[i]=Q[i*5+3];e.leg[i]=legsOf[i]}}
 // ---- the rest of the body, with breath, landing and blows in it ----
 const hs=pl.ground?hipS.x:0,ar_=clamp(armS.x,-.35,.5),br=breath(t*(S.rate||.22)*(mv?1.8:1));
 body.rotation.set(O[I.bx]+hs*.75-jz.x*.8,O[I.by],O[I.bz]-jx.x*.8);head.rotation.set(O[I.hx]-hs*.45+jz.x*.5,O[I.hy],O[I.hz]+jx.x*.4);
 al.rotation.set(O[I.lax]-ar_*.25,O[I.lay],O[I.laz]-Math.abs(ar_)*.55);ar.rotation.set(O[I.rax]-ar_*.25,O[I.ray],O[I.raz]+Math.abs(ar_)*.55);al.fore.rotation.x=O[I.le];ar.fore.rotation.x=O[I.re];if(gun){al.rotation.set(O[I.lax],O[I.lay],O[I.laz]);ar.rotation.set(O[I.rax],O[I.ray],O[I.raz])}
 {/* what hangs on a turning trunk comes after it, goes a little too far and settles */const Y=O[I.by]+O[I.hr],X=O[I.bx],y=clamp(Y-lateY.to(Y,dt),-.7,.7),x=clamp(X-lateX.to(X,dt),-.6,.6);if(!gun&&!k.beam&&!k.carry&&!(act.bow>0)&&st!=='aim'&&!big){const f=act.m?.35:1,l=f*(act.spear?.4:1);head.rotation.y-=y*.28*f;head.rotation.x-=x*.30*f;al.rotation.x+=(y*.55-x*.45)*f;ar.rotation.x-=(y*.55+x*.45)*l;al.fore.rotation.x+=Math.abs(y)*.35*f;ar.fore.rotation.x+=Math.abs(y)*.35*l}}
 if(L.chest){const b=br*S.breath;L.chest.scale.set(1+b*.012,1+b*.006,1+b*.05);al.position.y=ar.position.y=b*.007}
 if(L.grip)L.grip.value=clamp(O[I.grip],0,1);
 if(L.glow)L.glow.value=lerp(L.glow.value,act.m?.n==='charge'||act.cast>0||k.carry==='mind'?1:Math.max(L.storm||0,act.m?.45:0,gest?.glow&&idle?.55*sm(.3,1.2,gestT)*(1-sm(gest.d-1,gest.d,gestT)):0),1-Math.exp(-dt*9));
 /* he sits on something: it decides */k.after?.(dt);
 if(cape)cape.step(Math.min(dt,.05),st==='glide')}
/** world position of a hand: side -1 left, 1 right */
export function hand(i,o=new T.Vector3(),len=L.hand||.33){if(cape===elastic){const e=elastic.hand(i,o);if(e)return e}const a=i<0?L.al:L.ar;a.fore.updateWorldMatrix(true,false);return o.set(0,-len,0).applyMatrix4(a.fore.matrixWorld)}
/** world position of an eye */
export function eye(i,o=new T.Vector3()){L.head.updateWorldMatrix(true,false);const e=L.eye;return(e?o.set(i*e[0],e[1],e[2]):o.set(i*.033,.12,-.105)).applyMatrix4(L.head.matrixWorld)}
/** turn the head so that the eyes face a point, as far as a neck allows. It swings there, and back afterwards */
const gq=new T.Quaternion(),gv=new T.Vector3(),gz={on:false,was:false,w:0};export function gaze(p){const h=L.head,q=gz.q||(gz.q=new T.Quaternion());q.copy(h.quaternion);gz.w=Math.min(1,gz.w+(gz.on?0:lastDt*14));gz.on=true;for(let i=0;i<2;i++){eye(0,gv);h.parent.getWorldQuaternion(gq).invert();gv.set(p[0]-gv.x,p[1]-gv.y,p[2]-gv.z).normalize().applyQuaternion(gq);h.rotation.set(clamp(Math.asin(clamp(gv.y,-1,1)),-1.1,1.45),clamp(Math.atan2(-gv.x,-gv.z),-1.35,1.35),0)}if(gz.w<1)h.quaternion.copy(q.slerp(h.quaternion,sm(0,1,gz.w)));h.updateWorldMatrix(false,true)}
export const getCape=()=>cape;
