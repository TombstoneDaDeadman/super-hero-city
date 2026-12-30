// The World Tree. Where Odin and Freya choose the realm their next portal leads to: Triune's picture of Yggdrasil (img/yggdrasil.webp) with the nine realms,
// and the Moon and the Sun beside it.
// Either stick, the D-pad, the arrow keys or the mouse moves the light from realm to realm; X, Space or a click chooses.
// A realm is lit as soon as GATES in main.js has a line for it. Several lines with one realm are versions of that place (Triangle, E).
import {clamp} from './util.js';
const $=q=>document.querySelector(q),TAU=Math.PI*2,IW=1024,IH=1536;
/** the places: where their rings are in the picture (1024 by 1536), how big, and what is said about them. nx, ny: where the Moon and the Sun go on a tall screen */
export const NODES=[
 {id:'asgard',name:'Asgard',x:512,y:229,r:146,say:'The realm of the gods, in the crown of the tree.'},
 {id:'vanaheim',name:'Vanaheim',x:266,y:444,r:143,say:'The realm of the Vanir, Freya\'s people.'},
 {id:'alfheim',name:'Alfheim',x:750,y:443,r:143,say:'The realm of the light elves.'},
 {id:'svartalfheim',name:'Svartalfheim',x:177,y:748,r:152,say:'The realm of the dwarves and their forges.'},
 {id:'earth',name:'Midgard',x:511,y:748,r:153,say:'Earth, and the city.'},
 {id:'jotunheim',name:'Jotunheim',x:840,y:748,r:153,say:'The realm of the ice giants.'},
 {id:'niflheim',name:'Niflheim',x:297,y:1043,r:147,say:'The realm of ice and mist.'},
 {id:'muspelheim',name:'Muspelheim',x:724,y:1043,r:146,say:'The realm of fire.'},
 {id:'helheim',name:'Helheim',x:504,y:1297,r:146,say:'The realm of the dead, at the roots.'},
 {id:'moon',name:'The Moon',x:-260,y:330,nx:92,ny:62,r:84,say:'Not a realm of the tree, but a portal reaches it.'},
 {id:'sun',name:'The Sun',x:1284,y:330,nx:932,ny:62,r:84,say:'Not a realm of the tree, but a portal reaches it.'}];
const by=id=>NODES.find(n=>n.id===id);
let box,cv,ring,art=null,artOk=false,sel=null,now=null,ver={},drawn='',view={};
export const S={get on(){return !!box&&!box.hidden},get sel(){return sel?.id}};
/* node: a place that is no realm of its own hangs on the circle of the one it belongs to */const gates=n=>now.gates.filter(g=>(g.node||g.realm)===n.id&&!(g.node&&g.realm===now.here)),free=n=>n.id!==now.here&&gates(n).length>0;
const gate=n=>{const L=gates(n);return L[(ver[n.id]||0)%L.length]};

/** fetches the picture; called when somebody who opens portals is chosen */
export function load(){if(art)return;art=new Image();art.onload=()=>{artOk=true;drawn='';if(S.on)fit()};art.onerror=()=>{art=null};art.src=new URL('../img/yggdrasil.webp',import.meta.url).href}
function build(){if(art===null)load();if(box)return;box=$('#tree');cv=box.querySelector('canvas');ring=box.querySelector('.ring');load();
 for(const n of NODES){const b=document.createElement('button');b.className='node';b.dataset.realm=n.id;b.innerHTML='<b></b><span></span>';b.firstChild.textContent=n.name;n.b=b;
  let kind='mouse';b.onpointerdown=e=>{kind=e.pointerType};b.onpointerenter=e=>{if(e.pointerType==='mouse')mark(n)};b.onfocus=()=>{if(kind!=='touch')mark(n)};
  /* with a finger the first tap shows the realm, the second one goes */b.onclick=()=>{if(kind==='touch'&&sel!==n)mark(n);else{mark(n);pick()}};box.querySelector('.nodes').append(b)}
 box.querySelector('.go').onclick=pick;box.querySelector('.ver').onclick=turn;box.querySelector('.close').onclick=()=>close();
 addEventListener('resize',()=>{if(S.on)fit()})}

/** o: {title, here, gates, choose(gate), closed()} */
export function open(o){build();now=o;box.querySelector('h2').textContent=o.title;box.hidden=false;for(const n of NODES){n.b.classList.toggle('shut',!gates(n).length&&n.id!==o.here);n.b.classList.toggle('here',n.id===o.here);n.b.lastChild.textContent=n.id===o.here?'You are here':''}
 fit();/* the light starts where a portal can lead */const first=[by('asgard'),by('earth'),...NODES].find(free);sel=null;mark(first||NODES[0])}
export function close(quiet){if(!S.on)return;box.hidden=true;if(!quiet)now.closed?.()}

function mark(n){if(sel===n&&!ring.hidden)return;sel=n;for(const q of NODES)q.b.classList.toggle('on',q===n);tell();
 const p=at(n);ring.hidden=false;ring.style.width=ring.style.height=p.r*2+18+'px';ring.style.transform=`translate(${p.x-p.r-9}px,${p.y-p.r-9}px)`;ring.classList.toggle('no',!free(n))}
function tell(){const n=sel,c=box.querySelector('.say'),L=gates(n),f=free(n);const g=L.length?gate(n):null,own=g?.node&&f;/* a place that hangs on this circle says its own name */c.querySelector('h3').textContent=own?g.name.split(', ')[0]:n.name;c.querySelector('p').textContent=own?g.say:n.say;c.querySelector('.st').textContent=n.id===now.here?'You are here.':L.length?'':'No way leads there yet.';
 const v=c.querySelector('.ver');v.hidden=!f||L.length<2;if(!v.hidden)v.firstChild.textContent='Version: '+gate(n).name.split(', ').slice(1).join(', ');c.querySelector('.go').hidden=!f}
/** the next place in a direction; dx, dy as on the screen */
export function next(from,dx,dy){const m=Math.hypot(dx,dy);if(!m)return from;dx/=m;dy/=m;let best=from,c=1e9;for(const n of NODES){if(n===from)continue;const x=n.x-from.x,y=n.y-from.y,a=x*dx+y*dy,s=Math.abs(x*dy-y*dx);if(a<30||s>a*1.75)continue;const v=a+s*1.6;if(v<c){c=v;best=n}}return best}
export function move(dx,dy){if(!S.on)return false;const n=next(sel,dx,dy);if(n===sel)return false;mark(n);return true}
/** another version of the same place, such as Asgard before the fall and fallen */
export function turn(){if(!S.on||!free(sel)||gates(sel).length<2)return false;ver[sel.id]=((ver[sel.id]||0)+1)%gates(sel).length;tell();return true}
export function pick(){if(!S.on)return false;if(!free(sel)){const c=box.querySelector('.st');c.classList.remove('no');void c.offsetWidth;c.classList.add('no');return false}const g=gate(sel),f=now.choose;box.hidden=true;now.closed?.();f(g);return true}

// ---- where things are on this screen ----
function fit(){const W=innerWidth,H=innerHeight,narrow=W<H*1.35,h=narrow?H-240:H,s=Math.min(W*(narrow?.98:.56)/IW,h*.985/IH);view={W,H,s,narrow,ox:(W-IW*s)/2,oy:(narrow?50:0)+(h-IH*s)/2};box.classList.toggle('narrow',narrow);
 for(const n of NODES){const p=at(n);Object.assign(n.b.style,{left:p.x-p.r+'px',top:p.y-p.r+'px',width:p.r*2+'px',height:p.r*2+'px'});n.b.style.setProperty('--f',clamp(s*46,11,30)+'px')}
 const k=[W,H,artOk,now.here,...now.gates.map(g=>g.realm)].join();if(k!==drawn){drawn=k;paint()}if(sel){const n=sel;sel=null;mark(n)}}
const X=x=>view.ox+x*view.s,Y=y=>view.oy+y*view.s,at=n=>({x:X(view.narrow&&n.nx||n.x),y:Y(view.narrow&&n.ny||n.y),r:n.r*view.s});

// ---- the picture ----
let seed=1;const R=()=>(seed=seed*16807%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*R();
function paint(){seed=77;const {W,H,s}=view,q=Math.min(devicePixelRatio||1,2);cv.width=W*q;cv.height=H*q;const c=cv.getContext('2d');c.setTransform(q,0,0,q,0,0);c.imageSmoothingQuality='high';
 const g=c.createLinearGradient(0,0,0,H);[[0,'#090c28'],[.5,'#1a1748'],[1,'#0b0820']].forEach(a=>g.addColorStop(...a));c.fillStyle=g;c.fillRect(0,0,W,H);
 for(let i=0;i<W*H/2200;i++){c.globalAlpha=rr(.15,.95);c.fillStyle=['#ffe3b0','#dfe8ff','#dfe8ff','#cbb2ff'][R()*4|0];c.beginPath();c.arc(R()*W,R()*H,rr(.4,1.5),0,TAU);c.fill()}c.globalAlpha=1;
 /* northern lights in the colours of the leaves */c.globalCompositeOperation='lighter';for(let k=0;k<3;k++){const y0=H*(.2+.13*k),a=rr(0,6),col=['40,190,190','90,110,255','165,80,235'][k];for(let x=0;x<W;x+=2){const t=x/W*6+a,y=y0+Math.sin(t)*H*.07+Math.sin(t*2.7)*H*.02,h=H*(.17+.07*Math.sin(t*5.1+k)),f=.17*(.55+.45*Math.sin(t*1.7+k)),l=c.createLinearGradient(0,y-h,0,y+h*.2);l.addColorStop(0,`rgba(${col},0)`);l.addColorStop(.8,`rgba(${col},${f})`);l.addColorStop(1,`rgba(${col},0)`);c.fillStyle=l;c.fillRect(x,y-h,2,h*1.2)}}
 {const l=c.createRadialGradient(X(512),Y(720),0,X(512),Y(720),1000*s);l.addColorStop(0,'rgba(120,80,230,.42)');l.addColorStop(1,'rgba(60,40,160,0)');c.fillStyle=l;c.fillRect(0,0,W,H)}c.globalCompositeOperation='source-over';
 if(artOk)c.drawImage(art,X(0),Y(0),IW*s,IH*s);
 for(const n of NODES){const {x,y,r}=at(n);if(SCENE[n.id]){c.save();c.shadowColor=n.id==='sun'?'rgba(255,150,40,.9)':'rgba(190,205,255,.7)';c.shadowBlur=r*.6;c.fillStyle='#222';c.beginPath();c.arc(x,y,r*.96,0,TAU);c.fill();c.restore();c.save();c.beginPath();c.arc(x,y,r*.97,0,TAU);c.clip();c.translate(x,y);c.scale(r,r);SCENE[n.id](c);const v=c.createRadialGradient(-.25,-.25,.3,0,0,1.02);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(4,3,12,.6)');c.fillStyle=v;c.fillRect(-1,-1,2,2);c.restore();continue}
  /* no way there yet: the picture sleeps */if(!gates(n).length&&n.id!==now.here){c.save();c.beginPath();c.arc(x,y,r*.985,0,TAU);c.clip();c.globalAlpha=.6;c.globalCompositeOperation='saturation';c.fillStyle='hsl(230 8% 50%)';c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='rgba(10,10,30,.5)';c.fillRect(x-r,y-r,r*2,r*2);c.restore()}}}
const fill=(c,...s)=>{const g=c.createLinearGradient(0,-1,0,1);s.forEach((q,i)=>g.addColorStop(i/(s.length-1),q));c.fillStyle=g;c.fillRect(-1.2,-1.2,2.4,2.4)},disc=(c,x,y,r,a,b)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
const SCENE={
 moon(c){fill(c,'#cfd0d6','#a9aab4','#8a8b98');for(const [x,y,r]of[[-.35,-.3,.28],[.25,.1,.34],[-.2,.5,.2],[.5,-.45,.16],[-.62,.2,.14],[.1,-.6,.1]]){c.fillStyle='rgba(90,92,108,.42)';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=.025;c.beginPath();c.arc(x,y,r,2,4.6);c.stroke()}},
 sun(c){fill(c,'#ffd35a','#ff9a24','#ff6a10');disc(c,-.1,-.1,.95,'rgba(255,250,210,.95)','rgba(255,170,40,0)');c.strokeStyle='rgba(255,90,10,.45)';c.lineWidth=.06;for(let i=0;i<6;i++){c.beginPath();c.arc(rr(-.6,.6),rr(-.6,.6),rr(.12,.35),rr(0,3),rr(4,6));c.stroke()}}};
