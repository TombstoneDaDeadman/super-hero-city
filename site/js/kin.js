// The people of the origin stories, after Triune's sheets: Marlon Maddox as a boy, his mother and father, and four kids of the block. They are
// persons of thugs.js (same bones, same poses), dressed in pieces of their own (herobake/sculpt_kin.py). A child is the small body with a
// larger head; `shape` turns a grown face into a young one: larger eyes, a shorter chin, rounder cheeks.
import {C,clamp} from './util.js';
import {load as people,adopt} from './wardrobe.js';
import {WHO,person} from './thugs.js';
const fr=x=>x-Math.floor(x),h11=p=>{p=fr(p*.1031);p*=p+33.33;p*=p+p;return fr(p)},sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
/** a seed whose dice fall as wanted: shoe (0 white, 1 black, 2 second colour), freckles, boots */
const seed=(from,test)=>{for(let i=0;i<4000;i++){const s=fr(from+i*.6180339);if(test({shoe:h11(s*7.7),boot:h11(s*9.1),f:h11(s*311),eye:h11(s*173+4)}))return s}return from};
const plain=q=>q.f<.88&&q.eye<.5,BROWN=C('#8f5630'),DARK=C('#7a4526'),INK=C('#0c0d14');
/** k: how much of a child (1 about thirteen, .4 about sixteen) */
const young=k=>(x,y,z,kd,mt)=>{if(kd!==3)return[x,y,z];const a=Math.abs(x);
 /* the chin comes up, the skull grows */if(y<1.60&&y>1.44){const t=sm(1.44,1.53,y);y+=(1.60-y)*.13*k*t;x*=1-.03*k*sm(1.57,1.54,y)*t}
 if(y>1.5){/* eyes */const ex=a-.0315,ey=y-1.639,d=Math.hypot(ex,ey);if(z<-.045&&d<.028){const q=(1-sm(0,.028,d))*.17*k;x+=Math.sign(x)*ex*q;y+=ey*q}const u=sm(1.62,1.74,y)*.045*k;x*=1+u;z*=1+u*.7;y+=u*.10}return[x,y,z]};
const kid=(near,top,leg,o)=>({near,top:['#ffffff'],mask:0,bw:1,f:1,shape:young(o.k??1),size:o.size,sd:o.sd,look:{top:C(top),leg:C(leg),cloth:o.cloth??0,hair:o.hair||INK,skin:o.skin,acc:C(o.acc||'#8a8c90'),crop:o.crop,f:o.girl,face:o.face||0}});
const arms=['arm_k'],feet='s_fsneak',grey=seed(.11,q=>plain(q)&&q.shoe>.62&&q.shoe<.78),white=n=>seed(n,q=>plain(q)&&q.shoe<.33),black=(n,t=plain)=>seed(n,q=>t(q)&&q.shoe>.37&&q.shoe<.58);
const marlon=(size,k)=>kid(['head_kid','h_marlon','k_tee',...arms,'k_jeans',feet],'#26305c','#1a2138',{size,k,sd:grey,skin:BROWN,hair:C('#0b0f1c'),acc:'#77797d'});
const KIN={marlon:marlon(.875,1),/* three years later */teen:marlon(.955,.45),
 kidA:kid(['head_kid','h_fade','k_tee',...arms,'k_shorts','leg_k',feet],'#8a2618','#8a6b3e',{size:.895,sd:white(.3),skin:DARK,cloth:1,crop:1}),
 kidB:kid(['head_kid2','h_tousle','k_zip','hand_k','k_jeans',feet],'#1f3524','#1d2c4a',{size:.875,sd:black(.52),skin:C('#b0744a'),hair:C('#21150e')}),
 kidC:kid(['head_kid','h_puff','k_sweater','hand_k','k_jeans',feet],'#b8800c','#1b2130',{size:.865,sd:white(.77),skin:DARK,girl:1}),
 kidD:kid(['head_kid2','h_waves','k_tee',...arms,'k_cargo',feet],'#4a4a4d','#39435a',{size:.91,sd:black(.2,q=>q.f>.92),skin:C('#c98a64'),hair:C('#5c2810'),cloth:1}),
 mother:{near:['head_ma','h_mother','studs','w_sweater','hand_f','w_jeans','s_flat'],top:['#ffffff'],mask:0,bw:1.02,f:1,size:.965,sd:seed(.42,q=>plain(q)&&q.shoe>.58&&q.shoe<.78),look:{top:C('#5f7a52'),leg:C('#1a2238'),hair:INK,skin:BROWN,f:1,face:.15,age:.35}},
 father:{near:['head_pa','h_father','goatee','p_polo','arm_m','m_jeans','s_dress'],top:['#ffffff'],mask:0,bw:1.0,size:1.03,sd:seed(.66,q=>plain(q)&&q.shoe>.58&&q.shoe<.78),look:{top:C('#5c1822'),leg:C('#2c2c2e'),cloth:1,hair:INK,skin:C('#8a522c'),face:.35,age:.5}}};
/** how large the head of a child is against the rest */const HEAD={marlon:1.10,teen:1.045,kidA:1.08,kidB:1.10,kidC:1.09,kidD:1.07};
Object.assign(WHO,KIN);
export const has=n=>!!KIN[n];
let job=null,here=false;export const ready=()=>here,load=()=>job||=(async()=>{await people();await adopt((await import('./kin-data.js')).default);here=true})();
export const make=name=>{const m=person(name);const h=m.userData.J.head;h.scale.setScalar(HEAD[name]||1);/* and a shorter neck */h.position.y=HEAD[name]?.512:.54;return m};
