// PlayStation 4 controller. Button numbers follow the browser's "standard" layout.
import {clamp} from './util.js';import * as Yg from './worldtree.js';
const $=q=>document.querySelector(q);
export const X=0,CIRCLE=1,SQUARE=2,TRI=3,L1=4,R1=5,L2=6,R2=7,SHARE=8,OPTIONS=9,L3=10,R3=11,UP=12,DOWN=13,LEFT=14,RIGHT=15,TOUCH=17;
export const pad={on:false,active:false,move:[0,0],look:[0,0],rise:false,sink:false,boost:false,fire:false,aim:false,/* how far R2 and L2 are pulled, 0 to 1: gas and brake on the motorcycle */gas:0,brake:0,b:new Array(18).fill(false)};
export const opt={look:'1',flip:'0',rumble:'1'};
try{Object.assign(opt,JSON.parse(localStorage.getItem('pad')||'{}'))}catch{}
const save=()=>{try{localStorage.setItem('pad',JSON.stringify(opt))}catch{}};
/* face buttons that were pressed together with L1 do nothing else until they are let go */const eat=new Set(),SLOT=[[SQUARE,1],[TRI,2],[CIRCLE,3],[X,4]];
let h,cur=-1,prev=new Array(18).fill(false),sel=null,open=null,rep=0,dir='',cx=.5,cy=.5,useCross=false,mod=0,modT=0,seen=new Map(),toastT=0,recentre=null;

// Some browsers hand over a PS4 pad unsorted, so put its buttons in the standard order.
function read(g){const t=i=>{const b=g.buttons[i];if(!b)return 0;const v=b.value||(b.pressed?1:0);return v<.06?0:Math.min(1,(v-.06)/.88)},gas=t(7),brake=t(6),v=i=>{const b=g.buttons[i];return !!b&&(b.pressed||b.value>.4)},a=i=>g.axes[i]||0;
  if(g.mapping==='standard'||!/054c|wireless controller|dualshock/i.test(g.id)){const b=[];for(let i=0;i<18;i++)b[i]=v(i);return{b,gas,brake,ax:[a(0),a(1),a(2),a(3)]}}
  const b=new Array(18).fill(false);[SQUARE,X,CIRCLE,TRI,L1,R1,L2,R2,SHARE,OPTIONS,L3,R3,16,TOUCH,UP,DOWN,LEFT,RIGHT].forEach((to,i)=>b[to]=v(i));
  if(g.axes.length>9&&g.axes[9]<=1.01){const k=Math.round((g.axes[9]+1)*3.5);b[UP]||=k===7||k===0||k===1;b[RIGHT]||=k>=1&&k<=3;b[DOWN]||=k>=3&&k<=5;b[LEFT]||=k>=5&&k<=7}
  return{b,gas,brake,ax:[a(0),a(1),a(2),a(5)]}}
function stick(x,y,dead,pow){const m=Math.hypot(x,y);if(m<dead)return[0,0];const k=Math.pow(Math.min(1,(m-dead)/(.95-dead)),pow)/m;return[x*k,y*k]}
export function rumble(strong,weak,ms){if(!pad.active||opt.rumble!=='1')return;const g=navigator.getGamepads?.()[cur];g?.vibrationActuator?.playEffect?.('dual-rumble',{startDelay:0,duration:ms,strongMagnitude:strong,weakMagnitude:weak})?.catch?.(()=>{})}
export function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;toastT=5}
function use(on){if(pad.active===on)return;pad.active=on;document.body.classList.toggle('pad',on);if(!on){mark(null);$('#cross').hidden=true}}
addEventListener('keydown',()=>use(false));addEventListener('pointerdown',()=>use(false));

// ---- menus ----
const items=s=>[...s.querySelectorAll('button,select,input[type=range]')].filter(e=>!e.disabled&&e.offsetParent!==null&&!e.closest('.nopad'));
function mark(e){sel?.classList.remove('sel');sel=e;if(e){e.classList.add('sel');e.scrollIntoView({block:'nearest'})}}
function go(d){const L=items(open);if(!L.length)return;let i=L.indexOf(sel);if(sel?.type==='range'&&(d==='l'||d==='r')){sel[d==='r'?'stepUp':'stepDown']();sel.dispatchEvent(new Event('input'));return}if(sel?.tagName==='SELECT'&&(d==='l'||d==='r')){const n=clamp(sel.selectedIndex+(d==='r'?1:-1),0,sel.options.length-1);if(n!==sel.selectedIndex){sel.selectedIndex=n;sel.dispatchEvent(new Event('change'))}return}
  if(d==='u')i=i<=0?L.length-1:i-1;else if(d==='d')i=(i+1)%L.length;else return;mark(L[i])}
function cross(){const e=$('#cross');e.hidden=!(useCross&&open?.id==='map');if(e.hidden)return;const r=$('#bigmap').getBoundingClientRect();e.style.left=r.left+cx*r.width+'px';e.style.top=r.top+cy*r.height+'px'}
/** the World Tree: either stick or the D-pad moves the light from realm to realm, X chooses, Triangle another version, Circle back */
let far=false;function tree(dt,hit,ax){const b=pad.b,L=Math.hypot(ax[0],ax[1]),K=Math.hypot(ax[2],ax[3]);let x=(b[RIGHT]?1:0)-(b[LEFT]?1:0),y=(b[DOWN]?1:0)-(b[UP]?1:0);if(!x&&!y&&Math.max(L,K)>(far?.35:.55))[x,y]=L>=K?[ax[0],ax[1]]:[ax[2],ax[3]];
  const on=!!(x||y);if(on&&!far)rep=0;far=on;if(on&&(rep-=dt)<=0){rep=rep>-1&&dir==='t'?.2:.42;dir='t';if(Yg.move(x,y))rumble(.08,.2,40)}if(!on)dir='';
  if(hit(X))Yg.pick();else if(hit(TRI))Yg.turn();else if(hit(CIRCLE))Yg.close();return true}
function menus(dt,hit,ax){const s=[...document.querySelectorAll('section')].find(s=>!s.hidden)||null;
  if(s!==open){open=s;dir='';mark(s&&s.id!=='tree'&&s.id!=='help'?items(s)[0]:null);if(s){s.scrollTop=0;$('#toast').hidden=true}useCross=false;if(s?.id==='map')[cx,cy]=h.where()}
  if(!s)return false;
  if(s.id==='tree')return tree(dt,hit,ax);
  if(s.id==='map'){const m=stick(ax[0],ax[1],.16,1.6);if(m[0]||m[1]){if(!useCross){useCross=true;mark(null)}const r=$('#bigmap').getBoundingClientRect(),x=cx+m[0]*dt*.55,y=cy+m[1]*dt*.55*Math.min(1.6,r.width/r.height);cx=clamp(x,0,1);cy=clamp(y,0,1);/* at the edge the sheet moves on */if(x!==cx||y!==cy)h.panMap(x-cx,y-cy)}if(pad.b[R2]||pad.b[L2])h.zoomMap(Math.exp((pad.b[R2]?1:-1)*dt*1.5),useCross?cx:.5,useCross?cy:.5)}
  const b=pad.b,st=s.id!=='map';const d=b[UP]||st&&ax[1]<-.55?'u':b[DOWN]||st&&ax[1]>.55?'d':b[LEFT]||st&&ax[0]<-.6?'l':b[RIGHT]||st&&ax[0]>.6?'r':'';
  const move=()=>s.id==='help'?s.navigate(d):go(d);
  if(d!==dir){dir=d;rep=.38;if(d){useCross=false;move()}}else if(d&&(rep-=dt)<0){rep=.11;move()}
  if(s.id==='help'){
    if(hit(OPTIONS))s.querySelector('.close').click();
    else if(hit(CIRCLE))s.navigate('back');
    else if(hit(X))s.navigate('ok');
    else if(hit(L1)||hit(R1))s.navigate(hit(L1)?'prev':'next');
    s.highlight(pad.b,ax);
    return true;
  }
  const y=stick(ax[2],ax[3],.16,1.4)[1];if(y)s.scrollTop+=y*900*dt;
  cross();
  if(hit(X)){if(useCross){if(!h.goMap(cx,cy))toast('That spot is in the water.')}else if(sel?.tagName==='BUTTON')sel.click()}
  else if(s.id==='map'&&hit(SQUARE))h.jumpThere();else if(s.id==='map'&&hit(TRI))h.noWay();
  else if(hit(CIRCLE)||hit(OPTIONS)&&s.id==='help'||hit(TOUCH)&&s.id==='map'||hit(SHARE)&&s.id==='brief')s.querySelector('.close,.x').click();
  return true}

export function init(hooks){h=hooks;for(const k in opt){const e=$('#o_'+k);e.value=opt[k];e.onchange=()=>{opt[k]=e.value;save();if(k==='rumble')rumble(.6,.6,180)}}}
/** read the controller once per frame, before the player moves */
export function poll(dt){if(toastT>0&&(toastT-=dt)<=0)$('#toast').hidden=true;
  let list=[];try{list=[...(navigator.getGamepads?.()||[])].filter(g=>g&&g.connected!==false)}catch{}
  // with more than one pad, the last one touched is in charge
  let best=null;for(const g of list){const r=read(g),busy=r.b.some(Boolean)||r.ax.some(a=>Math.abs(a)>.35);if(busy)seen.set(g.index,performance.now());if(!best||(seen.get(g.index)||0)>(seen.get(best.g.index)||0))best={g,r,busy}}
  const was=pad.on;pad.on=!!best;
  if(!best){if(was){toast('Controller disconnected');use(false)}cur=-1;pad.gas=pad.brake=0;pad.b.fill(false);prev.fill(false);pad.move=[0,0];pad.look=[0,0];pad.rise=pad.sink=pad.boost=pad.fire=pad.aim=pad.gale=pad.travel=pad.slots=false;mod=0;eat.clear();if(was||!$('#padState').textContent)$('#padState').textContent='No controller found yet. Plug it in or pair it, then press any button.';return}
  if(!was)toast('Controller connected. Press Options to pause and see controls.');
  const {g,r,busy}=best;if(cur!==g.index||!was){cur=g.index;$('#padState').textContent='Controller connected. Press a button to see it light up.'}
  if(busy)use(true);pad.b=r.b;const hit=i=>pad.b[i]&&!prev[i],ax=r.ax;
  pad.gas=pad.brake=0;pad.move=[0,0];pad.look=[0,0];pad.rise=pad.sink=pad.fire=pad.aim=pad.melee=pad.gale=pad.travel=pad.slots=false;
  if(!h.playing()){if(hit(X)||hit(OPTIONS))$('#go').hidden||$('#go').click()}
  else if(!menus(dt,hit,ax)){
    if(hit(OPTIONS)){mod=0;recentre=null;h.help();prev=pad.b.slice();return}
    $('#cross').hidden=true;
    pad.move=stick(ax[0],ax[1],.15,1.25);const l=stick(ax[2],ax[3],.12,1.9),k=[.6,1,1.5][+opt.look]??1;pad.look=[l[0]*3.1*k*dt,l[1]*2*k*dt*(opt.flip==='1'?-1:1)];
    if(l[0]||l[1])recentre=null;h.turn(pad.look[0],pad.look[1]);
    /* L1 held opens the four special powers, a tap centres the view */const L=pad.b[L1];for(const i of eat)if(!pad.b[i])eat.delete(i);if(hit(L1)){mod=1;modT=0}if(L){modT+=dt;if(modT>.35)mod=2;for(const [i,n]of SLOT)if(hit(i)){mod=2;eat.add(i);h.spell(n)}}else{if(mod===1)recentre=h.face();mod=0}
    pad.slots=L&&(mod===2||modT>.12);pad.gale=L&&eat.has(SQUARE);const tap=i=>hit(i)&&!eat.has(i),down=i=>pad.b[i]&&!eat.has(i);if(recentre!=null){let d=recentre-h.yaw();d=Math.atan2(Math.sin(d),Math.cos(d));const q=1-Math.exp(-dt*10);h.turn(d*q,h.pitch()*q+.08*q);if(Math.abs(d)<.02)recentre=null}
    /* the same job for every hero; heroes.js knows what each of them does with it */
    if(tap(X))h.jump();if(tap(CIRCLE))h.down();if(tap(SQUARE))h.press('melee');if(tap(TRI))h.hands();
    if(hit(L2))h.press('aim');if(hit(R2))h.press('fire');if(hit(R1))h.press('a3');
    if(hit(L3)){pad.boost=!pad.boost;if(pad.boost)rumble(.25,.5,130)}if(hit(R3))h.first();if(hit(UP))h.call();if(hit(DOWN))h.self();if(hit(LEFT))h.hero(-1);if(hit(RIGHT))h.hero(1);
    if(hit(TOUCH))h.map();else if(hit(SHARE))h.mission();
    pad.gas=r.gas;pad.brake=r.brake;pad.fire=pad.b[R2];pad.aim=pad.b[L2];pad.travel=pad.b[R1];pad.melee=down(SQUARE);pad.rise=down(X);pad.sink=down(CIRCLE)}
  prev=pad.b.slice()}
