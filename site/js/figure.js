// The hero figures: jointed bodies built from code, their capes, and every pose. Stand-ins until the real characters arrive;
// a replacement model only has to offer the same joints (body, head, upper and lower arms, upper and lower legs).
import * as T from 'three';
import {Builder,C,clamp,lerp} from './util.js';
import {outdoor,patch} from './shaders.js';
import {elastic} from './elastic.js';
import {pl,fig} from './player.js';
export const LOOK={
 comic:{cape:{c:'#a3161c',w:.44,flare:.42,len:1.36,comic:1}},
 vigilComic:{},magicComic:{},stretchComic:{},thorComic:{tall:1.15},freyaComic:{},odinComic:{tall:1.15},
 stretch:{suit:'#1d1d1f',trim:'#e0862a',boot:'#17171a',glove:'#17171a',skin:'#d9a684',hair:'#4a2f20',wide:1.08},
 power:{suit:'#20386b',trim:'#d9dde0',boot:'#d9dde0',glove:'#d9dde0',skin:'#c99570',hair:'#1b130e',wide:1.16,cape:{c:'#b8811f',w:.36,flare:.5,len:1.16}},
 thor:{suit:'#43464b',trim:'#8b8f96',boot:'#4a3123',glove:'#5a3a28',skin:'#d8a283',hair:'#a3431b',wide:1.3,tall:1.15,beard:1},
 freya:{suit:'#8f9498',trim:'#5a3826',boot:'#4f3222',glove:'#9a9ea2',skin:'#d3a17e',hair:'#2f2019',leg:'#8e2222',wide:.96,longhair:1},
 odin:{suit:'#b98a68',trim:'#d8a62c',boot:'#c4932c',glove:'#c4932c',skin:'#b98a68',hair:'#e4e6ea',leg:'#c08a22',wide:1.34,tall:1.15,beard:1,cape:{c:'#c98f1e',w:.5,flare:.6,len:1.5}},
 bot:{suit:'#5a626e',trim:'#a3321f',boot:'#2b2e34',glove:'#8a2b20',skin:'#30343c',hair:'#30343c',wide:1.24,cowl:1,visor:'#ff4a30',armour:1},
 // street criminals: masks, jackets and jeans
 crook1:{suit:'#2c3036',trim:'#8d8f92',boot:'#1b1a1a',glove:'#1d1c1c',skin:'#c99570',hair:'#15161a',leg:'#26324a',cowl:1,mask:'#141518',visor:'#c99570',wide:1.1},
 crook2:{suit:'#6e2323',trim:'#d8d4ca',boot:'#d8d4ca',glove:'#8d5a3b',skin:'#8d5a3b',hair:'#141210',leg:'#1c1d21',cowl:1,mask:'#6e2323',visor:'#8d5a3b',wide:1.04},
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
   a.shin=part(B=>{B.ball(0,-.13,.018,.056,.13,.062,o.boot===o.suit?s:b,m,0,14,10);B.cyl(0,-.4,-.05,0,.041,.056,14,b,m,0,false);B.cyl(0,-.085,-.05,0,.062,.064,14,t,mt,0,false);B.ball(0,-.445,-.05,.047,.042,.12,b,m,0,14,8);B.box(-.042,-.49,-.16,.042,-.462,.065,C('#15161a'),4,0,'')},0,-.43,0,a);return a};J.ll=leg(-1);J.lr=leg(1);return{root,J}}
export const body=build;
/** somebody else's body, for as long as its hero is not being played: the same detailed one, so that it costs nothing to have him as an opponent */
export const borrow=async k=>{await loadComic();return made[COMIC[k]]||made[k]||(made[k]=build(k))};
/** and back: every joint the way a hero expects it */
export function giveBack(f){const J=f.J;for(const o of[J.body,J.head,J.al,J.ar,J.al.fore,J.ar.fore,J.ll,J.lr,J.ll.shin,J.lr.shin])o.rotation.set(0,0,0,'XYZ');if(f.coat){f.coat.who=f.coat.o3=null;f.coat.reset=true}if(J.glow)J.glow.value=0}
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
MOVES.odA=[mv({ra:-.75,ro:.3,re:1.9,tw:-.85,ln:-.05,dy:-.12,la:1.2,le:.5}),mv({ra:1.5,ro:-.12,re:.06,tw:.85,ln:.34,dy:-.18,la:-.5,lo:-.5,le:1.1,ll:.95,lk:-1.05,rl:-.8,rk:-.1})];for(const [a,b]of[['odB','hamB'],['odU','hamU'],['odS','hamS']])MOVES[a]=MOVES[b];
// with the bow, which she holds in her left hand: across, back across, up from below, and round her with everything
for(const q of['A','B','U','S'])MOVES['bow'+q]=MOVES['ham'+q].map(flip);
const punchR=mv({ra:1.6,re:.03,ro:0,le:2.3,la:.4,tw:.6,ln:.24,ll:.6,lk:-.7}),punchL=mv({la:1.6,le:.03,lo:0,re:2.3,ra:.4,tw:-.6,ln:.24,ll:.6,lk:-.7}),kickH=mv({rl:1.95,rk:-.05,ll:-.1,ln:-.4,out:.12}),kickL=mv({rl:1.15,rk:-.05,ll:-.1,ln:-.2}),kickW=mv({rl:.9,rk:-1.9,ll:-.1,ln:-.1});
function fight(m,dt){let P,u=m.u,spin=0,w=1;if(m.n==='flurry')P=(m.i??0)%2?punchL:punchR;else if(m.n==='kicks'){const at=m.at[Math.min(m.i,m.at.length-1)];P=u<at-.1?kickW:m.i%2?kickL:kickH}else{const [a,b]=MOVES[m.n];if(m.n==='charge'||m.n==='brace'||m.hold){P=a.map((v,i)=>lerp(v,b[i],u)+(i<6?Math.sin(performance.now()*.05+i)*.03*u:0))}else{const h=m.at[0],k=u<h*.55?0:clamp((u-h*.55)/(h*.45),0,1);P=a.map((v,i)=>lerp(v,b[i],k*k));if(m.n==='round')spin=-Math.PI*2*clamp((u-.12)/.62,0,1);if(m.n==='bowS')spin=Math.PI*2*clamp((u-.06)/.46,0,1);if(m.n==='spin')spin=-Math.PI*4*clamp((u-.05)/.9,0,1)}if(m.n!=='charge'&&m.n!=='brace'&&!m.hold)w=1-clamp((u-.82)/.18,0,1)*.6}
 const K=(1-Math.exp(-dt*(m.hold?11:m.n==='flurry'||m.n==='kicks'?90:48)))*w,q=(o,a,v)=>o.rotation[a]=lerp(o.rotation[a],v,K),{ll,lr,al,ar,body}=L,legs=m.hold||pl.speed<7||P[8]>.8||P[6]>1.3||m.n==='slam'||m.n==='hamS'||m.n==='odS'||m.n==='bowS'||m.n==='clap';q(al,'x',P[0]);q(al,'z',P[1]);q(al.fore,'x',P[2]);q(ar,'x',P[3]);q(ar,'z',P[4]);q(ar.fore,'x',P[5]);if(legs){q(ll,'x',P[6]);q(ll.shin,'x',P[7]);q(lr,'x',P[8]);q(lr.shin,'x',P[9]);q(lr,'z',P[14])}q(body,'y',P[10]);q(body,'x',P[11]);return{ln:P[12],dy:legs&&pl.ground?P[13]:0,spin}}
const made={};
/** the heroes from Triune's comics, and whether they are worn; the stand-ins stay available */
export const look={comic:true,ready:null,now:'power'};const COMIC={power:'comic',vigil:'vigilComic',magic:'magicComic',stretch:'stretchComic',thor:'thorComic',freya:'freyaComic',odin:'odinComic'};
const put=(k,p)=>p.then(m=>m.hero(gun)).then(f=>{made[COMIC[k]]=f;if(look.now===k&&look.comic)wear(k);return true}).catch(e=>{console.warn('comic look',k,e.message);return false});
export function loadComic(){return look.ready||=put('power',import('./powerhero.js')).then(a=>put('vigil',import('./vigilhero.js')).then(b=>put('magic',import('./magichero.js')).then(c=>put('stretch',import('./stretchhero.js')).then(d=>put('thor',import('./thorhero.js')).then(e=>put('freya',import('./freyahero.js')).then(f=>put('odin',import('./odinhero.js')).then(g=>a&&b&&c&&d&&e&&f&&g)))))))}
/** change between the comic look and the stand-in while playing */
export function setLook(on){look.comic=on;if(COMIC[look.now])wear(look.now)}
export function wear(k){look.now=k;if(look.comic&&made[COMIC[k]])k=COMIC[k];let f=made[k];if(!f)f=made[k]=build(k);fig.clear();fig.add(f.root);L=f.J;f.root.scale.setScalar(LOOK[k].tall||1);cape=null;cloth.clear();const o=LOOK[k].cape;if(k.startsWith('stretch'))f.coat=elastic;if(f.coat)cape=f.coat;else if(o)cape=made[k].cape||(made[k].cape=new Cape(o));if(cape){cape.reset=true;cloth.add(cape.mesh)}}
// ---- capes: a hanging chain of points per edge, pulled by gravity and by the air you move through ----
let comicM=null;class Cape{constructor(o){this.o=o;this.n=o.comic?17:13;this.m=o.comic?41:21;this.p=[];for(let i=0;i<this.n;i++)this.p.push(new T.Vector3());this.v=this.p.map(()=>new T.Vector3());const n=this.n,m=this.m,g=new T.BufferGeometry(),ix=[],col=[],c=C(o.c);for(let i=0;i<n;i++)for(let j=0;j<m;j++)col.push(...c.map(v=>v*(.75+.25*(1-i/n))));for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j;ix.push(a,a+1,a+m,a+1,a+m+1,a+m)}g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*m*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*m*3),3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);capeM||=patch(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),'cape',{fc:'vec3 c=diffuseColor.rgb;c*=.86+.28*vn(vWP.xy*46.+vWP.z*31.);gR=.78;diffuseColor.rgb=c;'});if(o.comic){const uv=[];for(let i=0;i<n;i++)for(let j=0;j<m;j++)uv.push(j/(m-1),i/(n-1));g.setAttribute('aU',new T.Float32BufferAttribute(uv,2));comicM||=patch(new T.MeshStandardMaterial({side:T.DoubleSide}),'capeC',{vd:'attribute vec2 aU;varying vec2 vU;',vc:'vU=aU;',fd:'varying vec2 vU;',fc:'float hem=step(.975,vU.y)+step(vU.x,.022)+step(.978,vU.x);vec3 c=vec3(.36,.020,.024);if(gl_FrontFacing&&hem<.5)c=vec3(.52,.52,.53);c*=.9+.2*vn(vec2(vU.x*160.,vU.y*9.));gR=.7;diffuseColor.rgb=c;'})}this.mesh=new T.Mesh(g,o.comic?comicM:capeM);this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.receiveShadow=true;this.t=0;this.wing=0}
 step(dt,glide){if(dt<1e-4)return;const {o,n,m,p,v}=this;this.t+=dt;fig.updateMatrixWorld(true);const B=L.body.matrixWorld,top=TV[0].set(0,.55,.09).applyMatrix4(B),X=TV[1].setFromMatrixColumn(B,0).normalize(),Zb=TV[2].setFromMatrixColumn(B,2).normalize(),down=TV[3].setFromMatrixColumn(B,1).normalize().negate(),seg=o.len/(n-1);this.wing=lerp(this.wing,glide?1:0,1-Math.exp(-dt*9));
  if(this.reset||p[0].distanceToSquared(top)>40){for(let i=0;i<n;i++){p[i].copy(top).addScaledVector(down,seg*i);v[i].set(0,0,0)}this.reset=false}
  const shift=TV[4].subVectors(top,p[0]),h=dt/3;/* carry the cloth with the body, then let the air push it back */for(let i=0;i<n;i++)p[i].add(shift);const sp=Math.hypot(pl.vx,pl.vy,pl.vz),air=TV[5].set(-pl.vx,-pl.vy,-pl.vz).multiplyScalar(Math.min(1,26/(sp||1)));
  for(let s=0;s<3;s++)for(let i=1;i<n;i++){const q=v[i],k=i/n,g=Math.sin(this.t*(5+sp*.12)+i*.8)*Math.min(1.8,.12+sp*.06);q.addScaledVector(air,h*2.6*(.5+k));q.y-=11*h;q.addScaledVector(X,g*h*4*k);q.addScaledVector(Zb,(g*1.4+.6)*h*4*k);q.multiplyScalar(Math.exp(-h*3.6));/* heavy cloth: it does not fold on itself, and swings back under the shoulders */if(i>1){const e=TV[6].copy(p[i-1]).multiplyScalar(2).sub(p[i-2]).sub(p[i]);q.addScaledVector(e,h*150)}{const e=TV[6].subVectors(p[i],top).dot(X);q.addScaledVector(X,-e*h*26)}
    if(this.wing>.02){const T1=TV[6].copy(p[0]).addScaledVector(down,seg*i*.86).addScaledVector(Zb,.06+Math.sin(this.t*7+i)*.015);q.addScaledVector(T1.sub(p[i]),h*120*this.wing);q.multiplyScalar(1-h*9*this.wing)}
    const a=TV[7].copy(p[i]).addScaledVector(q,h),d=TV[6].subVectors(a,p[i-1]),l=d.length()||1;a.copy(p[i-1]).addScaledVector(d,seg/l);/* follow the leader: hand the pull back up the chain, or the cloth whips itself into knots */if(i>1)v[i-1].addScaledVector(d,(l-seg)/l*.92/h);
    /* stay behind the back and off the floor */const r=TV[6].subVectors(a,top),z=r.dot(Zb),y=r.dot(down),lim=.035+.085*Math.sin(clamp(y/.9,0,1)*3.1);if(y>-.1&&y<1.25&&z<lim)a.addScaledVector(Zb,lim-z);if(pl.ground&&a.y<pl.y+.05)a.y=pl.y+.05;q.subVectors(a,p[i]).divideScalar(h);if(q.lengthSq()>1600)q.setLength(40);p[i].copy(a)}
  const A=this.mesh.geometry.attributes.position,O=fig.position;this.mesh.position.copy(O);for(let i=0;i<n;i++){const k=i/(n-1),wd=lerp(o.w*.5+o.flare*.5*Math.pow(k,.8),(o.wing?1.28:.6)*Math.sin(clamp(k*1.1+.12,0,1)*2.6)+.05,this.wing);for(let j=0;j<m;j++){const u=j/(m-1)*2-1,f=((o.comic?Math.sin(u*15+Math.sin(this.t*.9)*.35)*.03+Math.sin(u*27+1)*.009*Math.min(1,k*3):Math.sin(u*11+this.t*1.1+i*.1)*.034)+Math.sin(u*5.3-this.t*.7)*.03)*Math.sqrt(k)*(1-this.wing)+u*u*-.05*(1-k)*(1-this.wing);const sc=this.wing*o_(o)*.16*Math.abs(Math.sin(u*Math.PI*2))*Math.pow(k,3);TV[6].copy(p[i]).addScaledVector(X,u*wd).addScaledVector(Zb,f+(o.wing?this.wing*-.07*u*u:0)).addScaledVector(down,-sc);A.setXYZ(i*m+j,TV[6].x-O.x,TV[6].y-O.y,TV[6].z-O.z)}}A.needsUpdate=true;this.mesh.geometry.computeVertexNormals();this.mesh.visible=fig.visible}}
const TV=[];for(let i=0;i<8;i++)TV.push(new T.Vector3());const o_=o=>o.wing?1:0;
// ---- poses ----
let ph=0,lean=0,roll=0,ty=0,hip=0;export const act={m:null,arm:0,armL:0,armR:0,punch:0,cast:0,throw_:0,zapL:0,zapR:0,call:0,bow:0,spear:0,/* set by a story: a pose he cannot leave */story:null};
/** st: name of the current state; k: extra numbers {aim: camera pitch} */
export function pose(dt,st,k={}){if(act.story)act.m=act.story;fig.position.set(pl.x,pl.y,pl.z);/* lying flat in a glide, the lean into a curve is a roll about the way ahead */fig.rotation.order=st==='glide'?'YZX':'YXZ';const sp=pl.speed,mv=sp>.3;let d=((-pl.face-fig.rotation.y+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;const turn=d;fig.rotation.y+=d*(1-Math.exp(-dt*(k.beam?40:st==='aim'?22:12)));if(turned&&!k.beam){const h=L.head.rotation,q=Math.exp(-dt*10);h.y*=q;h.z*=q;if(Math.abs(h.y)<.01){h.y=0;turned=0}}
 const E=1-Math.exp(-dt*(st==='run'?26:12)),s=(o,a,v)=>o.rotation[a]+=(v-o.rotation[a])*E,A=(o,x,z=0,y=0)=>{s(o,'x',x);s(o,'z',z);s(o,'y',y)};let ln=0,rl=0,drop=0;const {ll,lr,al,ar,body,head}=L;let hz=0,bz=0,by=0;
 const legs=(a,b,c,e,z=0)=>{A(ll,a,-z);A(lr,b,z);A(ll.shin,c);A(lr.shin,e)},arms=(a,b,za,zb,fa,fb)=>{A(al,a,za);A(ar,b,zb);A(al.fore,fa);A(ar.fore,fb)};
 if(st==='fly'){const f=clamp(sp/28,0,1);/* point the way you fly: upright going up, head first going down */ln=f*clamp(1.32-Math.asin(clamp(pl.vy/(sp||1),-1,1))*.94,-.05,2.75);drop=f*clamp(ln-1.4,0,1.35)*1.15;rl=clamp(-turn*1.2,-.6,.6)*f;legs(-.05,.22*(1-f*.6),-.08,-.5*(1-f));arms(lerp(-.1,-.2,f),lerp(-.1,2.95,f),-.22*(1-f*.5),.22*(1-f),.15,.1);A(head,f*.95);A(body,0)}
 else if(st==='hover'){const f=clamp(sp/40,0,1),q=Math.sin(k.t*1.7);ln=f*.75;rl=clamp(-turn,-.4,.4)*f;legs(.12+q*.03,.5-f*.4,-.35,-1.05+f*.6);arms(.25+q*.05,.25-q*.05,-.55+f*.2,.55-f*.2,.75,.75);A(head,f*.55);A(body,0);drop=q*.05}
 else if(st==='glide'){ln=1.18+clamp(-pl.pitch,-.25,.6)*.35;rl=clamp(turn*1.2-(k.bank||0)*.66,-.8,.8);legs(-.05,-.05,-.12,-.12,.12);arms(.25,.25,-1.42,1.42,.12,.12);A(head,.85);A(body,0)}
 else if(st==='climb'){ph+=dt*(k.moving?7.5:0);const w=Math.sin(ph);ln=0;legs(.75+w*.45,.75-w*.45,-1.35-w*.3,-1.35+w*.3,.28);arms(2.35-w*.5,2.35+w*.5,-.32,.32,.75+w*.35,.75-w*.35);A(head,.25);A(body,-.1)}
 else if(st==='sit'){legs(1.42,1.42,-1.35,-1.35,.05);arms(1.05,1.05,-.12,.12,.5,.5);A(head,0);A(body,.08);drop=-.42}
 else if(st==='swim'){const f=clamp(sp/2.2,0,1);ph+=dt*lerp(2.4,6.4,f);const w=Math.sin(ph),c=Math.cos(ph);ln=lerp(.12,1.38,f);legs(lerp(.4+w*.35,w*.3,f),lerp(.4-w*.35,-w*.3,f),lerp(-.8,-.15,f),lerp(-.8,-.15,f),.1);if(f>.5)arms(1.55+1.6*w,1.55-1.6*w,-.12,.12,.35+.4*Math.max(0,c),.35+.4*Math.max(0,-c));else arms(.9+c*.2,.9+c*.2,-.9-w*.35,.9+w*.35,.6,.6);A(head,f*.75);A(body,0,Math.sin(ph)*.12*f)}
 else if(st==='air'){const up=pl.vy>0;legs(up?.9:.55,up?-.25:.15,up?-1.25:-.7,-.45);arms(up?1.4:.4,up?-.5:.5,-.35,.55,.7,.6);ln=.1;A(body,-.08);A(head,.05)}
 else if(st==='zip'){ln=.9;legs(-.1,.35,-.2,-.9);arms(.1,2.8,-.25,.05,.3,.1);A(head,.7);A(body,0)}
 else if(st==='land'){legs(1.35,-.35,-1.95,-1.45);arms(-.5,.75,-.5,.1,.3,.05);ln=.3;A(body,-.55);A(head,.35);drop=-.42}
 else{const run=clamp((sp-3)/7,0,1),dash=clamp((sp-26)/50,0,1);ph+=dt*(mv?lerp(lerp(5.2,10.5,run)*Math.min(1.35,.5+sp/8),25,dash):0);const w=Math.sin(ph),c=Math.cos(ph),a=mv?lerp(lerp(.42,.95,run),1.18,dash):0;ln=dash*.42;legs(w*a+dash*.25,-w*a+dash*.25,mv?-Math.max(0,c)*(.6+run*1.05)-.08:-.02,mv?-Math.max(0,-c)*(.6+run*1.05)-.08:-.02);const q=Math.sin((k.t||0)*1.6)*.02*(mv?0:1);arms(-w*a*.85+q,w*a*.85-q,-.11,.11,.2+run*1.25,.2+run*1.25);A(body,-run*.16,0,w*.1*run);A(head,run*.12+dash*.3)}
 /* a spear in the right hand: upright beside him, level at his side when he runs */if(act.spear&&!k.carry&&(st==='run'||st==='air')){const r=clamp((sp-5)/4,0,1),w=mv?Math.sin(ph):0;if(st==='air')A(ar,.35,.34);else A(ar,lerp(.02+w*.10,-.28+w*.16,r),lerp(.30,.20,r));s(ar.fore,'x',lerp(1.12,1.18,r))}
 // what the arms are busy with goes on top
 if(k.carry==='over'){A(al,2.82,-.16);A(ar,2.82,.16);A(al.fore,.22);A(ar.fore,.22);if(st!=='fly')A(head,.12)}
 else if(k.carry==='mind'){A(ar,1.5+pl.pitch*.6,.05);A(ar.fore,.15);A(al,.7,-.5);A(al.fore,1.1)}
 for(const q of['punch','cast','throw_','armL','armR','zapL','zapR','call'])act[q]=Math.max(0,act[q]-dt);
 if(act.throw_>0){const t=act.throw_/.3;A(al,1.1+1.9*t,-.15);A(ar,1.1+1.9*t,.15);A(body,-.35*(1-t))}
/* the hammer drawn back over the shoulder, ready to be thrown */if(act.load>0){const u=.35;ar.rotation.x=lerp(ar.rotation.x,2.55,u);ar.rotation.z=lerp(ar.rotation.z,.55,u);ar.fore.rotation.x=lerp(ar.fore.rotation.x,1.25,u);al.rotation.x=lerp(al.rotation.x,1.35,u);al.fore.rotation.x=lerp(al.fore.rotation.x,.2,u);s(body,'y',-.55);s(body,'x',.12)}
 if(act.punch>0){const t=1-act.punch/.32;const e=t<.3?-1.1+t*2:1.62;ar.rotation.x=lerp(ar.rotation.x,e,.55);ar.fore.rotation.x=lerp(ar.fore.rotation.x,t<.3?1.7:.05,.55);s(body,'y',t<.3?-.5:.45)}
 if(act.cast>0){const u=1.55+pl.pitch*.9;ar.rotation.x=lerp(ar.rotation.x,u,.5);ar.fore.rotation.x=lerp(ar.fore.rotation.x,.08,.5)}
 for(const [q,o,s_] of[['zapR',ar,1],['zapL',al,-1]])if(act[q]>0){const u=1.55+pl.pitch+(st==='fly'?ln:0);o.rotation.x=lerp(o.rotation.x,u,.6);o.rotation.z=lerp(o.rotation.z,-.05*s_,.5);o.fore.rotation.x=lerp(o.fore.rotation.x,.06,.6);s(body,'y',.28*s_)}
 if(act.call>0){const u=clamp(act.call*6,0,1)*.45;for(const [o,s_] of[[al,-1],[ar,1]]){if(s_<0&&act.call<.45)continue;o.rotation.x=lerp(o.rotation.x,2.75,u);o.rotation.z=lerp(o.rotation.z,.42*s_,u);o.fore.rotation.x=lerp(o.fore.rotation.x,.12,u)}s(head,'x',-.3)}
 /* side on to the target like an archer: hips and feet turned, the chest a little further, bow arm first */if(act.bow>0&&!act.m){const b=act.bow,on=st==='run'&&sp<1;hip=lerp(hip,on?.78:.3,E);s(body,'y',(hip-1.3)*b);s(body,'x',body.rotation.x*(1-b));s(body,'z',-pl.pitch*.38*b);if(on){A(ll,.07*b,-.17*b);A(lr,-.05*b,.19*b);s(ll.shin,'x',-.06*b);s(lr.shin,'x',-.06*b);drop=-.022*b}}else hip*=1-E;
 let sp0=-hip*act.bow;if(act.m){sp0=0;const r=fight(act.m,dt);if(st!=='fly'||sp<14)ln=r.ln;if(pl.ground)drop=r.dy;sp0=r.spin}fig.children[0].rotation.y=sp0;
 if(k.beam){s(head,'x',clamp(pl.pitch+(st==='fly'?ln*.72:0),-.7,1.1));if(st!=='fly'&&!act.m){A(al,-.25,-.42);A(ar,-.25,.42);A(al.fore,.5);A(ar.fore,.5)}}
 const gun=k.guns&&!act.m;if(al.gun){al.gun.visible=ar.gun.visible=!!gun}if(gun){const gp=k.gp??pl.pitch,u=1.57+gp+ln,rc=o=>o>0?o*2.2:0;al.rotation.set(u+rc(act.armL),0,.1);ar.rotation.set(u+rc(act.armR),0,-.1);al.fore.rotation.x=ar.fore.rotation.x=.02;s(body,'y',0);s(body,'x',0);s(head,'x',gp*.6)}
 if(L.grip){const q=gun||act.m||act.punch>0||st==='zip'?1:st==='run'&&sp>8?.75:st==='glide'?.9:.12;L.grip.value=lerp(L.grip.value,q,1-Math.exp(-dt*22))}
 if(L.glow)L.glow.value=lerp(L.glow.value,act.m?.n==='charge'||act.cast>0||k.carry==='mind'?1:Math.max(L.storm||0,act.m?.45:0),1-Math.exp(-dt*9));
 lean=lerp(lean,ln,1-Math.exp(-dt*(st==='fly'||st==='swim'?5:9)));roll=lerp(roll,rl,1-Math.exp(-dt*5));fig.rotation.x=-lean;fig.rotation.z=roll;ty=lerp(ty,drop,1-Math.exp(-dt*14));fig.position.y+=ty;
 if(st==='climb')fig.position.y-=.05;if(cape)cape.step(Math.min(dt,.05),st==='glide')}
/** world position of a hand: side -1 left, 1 right */
export function hand(i,o=new T.Vector3(),len=L.hand||.33){if(cape===elastic){const e=elastic.hand(i,o);if(e)return e}const a=i<0?L.al:L.ar;a.fore.updateWorldMatrix(true,false);return o.set(0,-len,0).applyMatrix4(a.fore.matrixWorld)}
/** world position of an eye */
export function eye(i,o=new T.Vector3()){L.head.updateWorldMatrix(true,false);const e=L.eye;return(e?o.set(i*e[0],e[1],e[2]):o.set(i*.033,.12,-.105)).applyMatrix4(L.head.matrixWorld)}
/** turn the head so that the eyes face a point, as far as a neck allows */
const gq=new T.Quaternion(),gv=new T.Vector3();export function gaze(p){const h=L.head;for(let i=0;i<2;i++){eye(0,gv);h.parent.getWorldQuaternion(gq).invert();gv.set(p[0]-gv.x,p[1]-gv.y,p[2]-gv.z).normalize().applyQuaternion(gq);h.rotation.order='YXZ';h.rotation.set(clamp(Math.asin(clamp(gv.y,-1,1)),-1.1,1.45),clamp(Math.atan2(-gv.x,-gv.z),-1.35,1.35),0);turned=1}h.updateWorldMatrix(false,true)}
let turned=0;
export const getCape=()=>cape;
