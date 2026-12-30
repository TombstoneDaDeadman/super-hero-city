// The city plan: geography, street grid, districts, blocks and buildings. Pure data, no rendering.
import {RNG,clamp,lerp,smooth,rectSub,clipPoly,polyArea,insetPoly,curve} from './util.js';
import * as I from './isle.js';/** the island across the bridge */export {I as isle};
import * as BL from './black.js';/** the island without a bridge, in the west */export {BL as black};
export const NA=8,NR=24,BW=92,BD=56,PITCH=122,ROAD=9.5,WALK=5.5;
export const ax=i=>(i-(NA-1)/2)*PITCH;
export const WIDE=new Set([3,11,16,20]);
const half=j=>WIDE.has(j)?15:9, roadHalf=j=>WIDE.has(j)?9.5:5;
export const S=[];{let z=0;for(let j=0;j<=NR;j++){z+=half(j);S.push({z,half:half(j),road:roadHalf(j)});z+=half(j)+(j<NR?BD:0)}const m=z/2;for(const s of S)s.z-=m}
export const Z0=S[0].z-S[0].road,Z1=S[NR].z+S[NR].road;
export const AVE=['Tidewater Ave','Foundry Ave','Liberty Ave','Beacon Ave','Meridian Ave','Union Ave','Citadel Ave','Harbor Ave'];
const ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
export const streetName=j=>({3:'Highland Blvd',11:'Parkside St',16:'Bridge St',20:'Exchange St'})[j]||ord(NR-j+1)+' St';
const cols=r=>r===0||r===22?[1,5]:r===23?[2,4]:[0,6];
export const isPark=(c,r)=>c>=2&&c<=4&&r>=5&&r<=10;
export const hasBlock=(c,r)=>{if(r<0||r>=NR)return false;const [a,b]=cols(r);return c>=a&&c<=b};
export const aveAt=(i,r)=>(hasBlock(i-1,r)||hasBlock(i,r))&&!(isPark(i-1,r)&&isPark(i,r));
export const strAt=(j,c)=>(hasBlock(c,j-1)||hasBlock(c,j))&&!(isPark(c,j-1)&&isPark(c,j));
export const interAt=(i,j)=>i>=0&&i<NA&&j>=0&&j<=NR&&!(isPark(i-1,j-1)&&isPark(i,j-1)&&isPark(i-1,j)&&isPark(i,j))&&(aveAt(i,j-1)||aveAt(i,j)||strAt(j,i-1)||strAt(j,i));
export const PARK={x0:ax(2)+ROAD,x1:ax(5)-ROAD,z0:S[5].z+S[5].road,z1:S[11].z-S[11].road};
export const LAKE={x:20,z:PARK.z1-130,rx:70,rz:46,y:0};
function G0(x,z){return 3.4+20*smooth(150,870,-z)*(.75+.25*Math.cos((x+180)/420))+3*Math.exp(-(x*x/9e4+(z-60)*(z-60)/67600))}
LAKE.y=G0(LAKE.x,LAKE.z+30)-.6;
/** ground height: harbour flats in the south, a mild rise under Midtown, bedrock heights in the north */
export function G(x,z){if(x>I.MID)return I.G(x,z);if(x<BL.MID)return BL.G(x,z);let g=G0(x,z);if(x>PARK.x0&&x<PARK.x1&&z>PARK.z0&&z<PARK.z1){const r=Math.hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz);if(r<1.7)g=lerp(g,LAKE.y-1.8,1-smooth(.86,1.35,r));
  const k=Math.hypot((x+95)/46,(z-PARK.z0-95)/40);if(k<1)g+=7*(1-smooth(0,1,k))}return g}
const W=[[-1000,-40],[-997,-105],[-988,-190],[-965,-290],[-921,-368],[-850,-462],[-700,-497],[-500,-514],[0,-530],[500,-516],[700,-498],[790,-468],[858,-392],[925,-268],[965,-160],[985,-88],[990,-40]],
  E=[[-1000,20],[-997,85],[-988,170],[-965,272],[-921,362],[-850,462],[-700,502],[-500,520],[0,508],[400,520],[700,502],[790,470],[858,392],[925,264],[965,150],[985,78],[990,30]];
export const westX=curve(W),eastX=curve(E),LZ0=-1000,LZ1=990;
/** the pier on the harbour side: planks at height y over these rectangles [x0,z0,x1,z1], and the festival ground on land in front of it */
export const PIER={y:3.62,z:302,rects:[[-606,285,-514,319],[-760,230,-600,374],[-814,282,-754,322]],land:[-520,224,-434,380]};
export const onPier=(x,z,m=0)=>PIER.rects.some(r=>x>r[0]+m&&x<r[2]-m&&z>r[1]+m&&z<r[3]-m);
/** the ferry to Blackwater Island leaves from here */export const FERRY=40;
/** gaps in the harbour railing [z, half width]: the pier, the tall ship's gangway and the two marina ramps */
export const GATES=[[FERRY,3.6],[302,16.5],[156,2.2],[436,2.4],[492,2.4]];
export const atGate=(x,z)=>x<-500&&x>westX(z)-2&&GATES.some(g=>Math.abs(z-g[0])<g[1]-.9);
/** inside the pier's railings; the three parts run into each other, so only the outer sides count */
export const inPier=(x,z,m)=>{const [n,d,h]=PIER.rects;return x>n[0]&&x<n[2]&&z>n[1]+m&&z<n[3]-m||x>d[0]+m&&x<d[2]-m&&z>d[1]+m&&z<d[3]-m||x>h[0]+m&&x<h[2]&&z>h[1]+m&&z<h[3]-m};
export const inFest=(x,z,m=0)=>x>PIER.land[0]-m&&x<PIER.land[2]+m&&z>PIER.land[1]-m&&z<PIER.land[3]+m;
export const onLand=(x,z)=>x>I.MID?I.on(x,z):x<BL.MID?BL.on(x,z):z>LZ0&&z<LZ1&&x>westX(z)&&x<eastX(z);

// Old diagonal road that predates the grid (as Broadway does), Midtown to Old Town
export const DIAG={a:[ax(2),S[11].z],b:[ax(4),S[19].z],hw:8,sw:4};
{const dx=DIAG.b[0]-DIAG.a[0],dz=DIAG.b[1]-DIAG.a[1],L=Math.hypot(dx,dz);DIAG.d=[dx/L,dz/L];DIAG.n=[dz/L,-dx/L];DIAG.c=DIAG.n[0]*DIAG.a[0]+DIAG.n[1]*DIAG.a[1];DIAG.L=L}
export const diagDist=(x,z)=>DIAG.n[0]*x+DIAG.n[1]*z-DIAG.c;

export const TRANSIT={sub:{ave:5,rows:[2,7,12,17,21]},sky:{a0:1,a1:6,j0:3,j1:20,R:26,ave:[7,13,18],col:3},bridgeJ:16};
// facade styles: bay width, floor height, window rectangle inside a bay as fractions
export const STY=[{n:'brick',bay:2.7,fh:3.3,w:[.27,.73,.25,.8]},{n:'deco',bay:2.5,fh:3.7,w:[.2,.8,.2,.86]},{n:'ribbon',bay:3.1,fh:3.8,w:[.03,.97,.32,.88]},{n:'glass',bay:1.7,fh:3.9,w:[.03,.97,.2,.97]},
 {n:'castiron',bay:2.9,fh:4.2,w:[.15,.85,.14,.86]},{n:'steel',bay:1.9,fh:3.8,w:[.09,.91,.2,.94]},{n:'grid',bay:3.5,fh:3.7,w:[.13,.87,.15,.86]},{n:'brownstone',bay:2.4,fh:3.5,w:[.26,.74,.2,.82]},
 {n:'siding',bay:2.7,fh:3,w:[.33,.67,.27,.8]},{n:'mill',bay:3.6,fh:4.4,w:[.09,.91,.2,.87]}];
const COL={0:['#7a3b2c','#8a4a35','#6b3328','#9a5d42','#b08a66','#a3765a','#c2a57f','#5d2f27'],1:['#c9b28c','#bda27a','#d2c0a0','#b39c7c','#c4b7a2'],2:['#d8d0c6','#c9c4bd','#b7a894'],3:['#5f7f8c','#4a6b7a','#6c8f92','#50647e','#7d97a6'],
 4:['#d9d2c0','#a8b2a6','#c7b9a0','#8f9aa3','#b0645a','#e3dccd'],5:['#1e1c1c','#2a2420','#22282c'],6:['#cfc8bc','#b9b0a4','#a09a92','#ddd6ca'],7:['#5e3a2d','#6e4636','#54342b','#7a5341'],8:['#c9c4b4','#8fa3a8','#b9b48a','#a8553f','#d8cba6','#7f8f7a','#9aa0a6','#e0dcd0'],9:['#7a4030','#6b382b','#8a5038']};
export const DNAME={heights:'The Heights',uptown:'Uptown',park:'Sentinel Park',midtown:'Midtown',lofts:'Foundry District',oldtown:'Old Town',docks:'West Docks',financial:'Harbor Point',...I.DNAME,...BL.DNAME};
export function districtOf(c,r){if(isPark(c,r))return 'park';if(r<=4)return 'heights';if(r<=10)return 'uptown';if(c===0&&r<20)return 'docks';if(r<=15)return 'midtown';if(r<=19)return c<=2?'lofts':'oldtown';return 'financial'}
export function districtAt(x,z){if(x<BL.MID)return BL.districtOf(x,z);if(x>I.MID)return I.districtOf(...I.cell(x,z));const c=clamp(Math.floor((x-ax(0))/PITCH),0,6);let r=NR-1;for(let j=0;j<NR;j++)if(z<S[j+1].z){r=j;break}return districtOf(c,r)}
const SHOP=['diner','cafe','books','grocery','bar','clothes','laundry','pizza','barber','electronics','records','gym','florist','arcade','pharmacy','noodles','bakery','comics','hardware'];
export const NAMES={diner:['Skyline Diner','Blue Plate Diner','Night Owl Diner'],cafe:['Third Rail Coffee','Harbor Roast','Early Bird Cafe','Corner Cup'],books:['Paper Lantern Books','Old Town Books'],grocery:['Greenway Market','Union Grocery','Fresh Corner'],bar:['The Brass Lamp','Low Tide Tavern','The Iron Rivet'],clothes:['Thread & Tailor','Midtown Outfitters','Loom'],laundry:['Spin City Laundry','Bubble Laundromat'],pizza:['Luca\u2019s Pizza','Slice of Harbor','Two Brothers Pizza'],barber:['Sharp Edge Barber','Foundry Barbers'],electronics:['Volt Electronics','Circuit House'],records:['Needle Drop Records','B-Side Records'],gym:['Ironworks Gym','Citadel Fitness'],florist:['Wild Stem Florist','Petal & Vine'],arcade:['Pixel Palace Arcade','Extra Life Arcade'],pharmacy:['Meridian Pharmacy','CarePoint Drugs'],noodles:['Golden Noodle','Lucky Bowl'],bakery:['Morning Loaf Bakery','Sugar & Rye'],comics:['Longbox Comics','Splash Page Comics'],hardware:['Rivet Hardware','Nuts & Bolts'],
 bank:['Harbor Trust Bank','Citadel Savings'],hotel:['Hotel Meridian','The Beacon Hotel','Parkside Hotel'],office:['Union Plaza','Exchange Tower','Liberty Center','Beacon Building','Foundry House','Meridian Place'],apts:['The Highland','Parkview Arms','The Wexley','Citadel Court'],gallery:['Loft Gallery','White Box Gallery'],warehouse:['Dockside Storage','Pier Freight Co.'],
 police:['City Police'],hospital:['City General Hospital'],museum:['Museum of Natural Wonders'],library:['Public Library'],cityhall:['City Hall'],tower:['Sentinel Tower'],glasstower:['One Harbor Point'],press:['The Daily Signal']};
export const buildings=[],blocks=[],courts=[];/** the warehouse in his old neighborhood */export const OLD={b:null};
const rnd=RNG(71421);let shopK=0;
const SPECIAL={'4,13':'tower','3,21':'glasstower','1,8':'museum','5,3':'hospital','4,21':'cityhall','5,14':'library','1,14':'police','5,12':'press'};
export function add(b){b.id=buildings.length+1;const [nx,nz]=b.poly?[0,1]:[[0,1],[0,-1],[1,0],[-1,0]][b.dir];
  const S0=STY[b.style];b.fh=b.fh||S0.fh;b.gh=b.gh||(b.type==='home'?3.6:4.8);b.seed=rnd();b.col=b.col||rnd.p(COL[b.style]);
  const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;b.door=b.dir<2?[cx,b.dir===0?b.z1:b.z0]:[b.dir===2?b.x1:b.x0,cz];
  b.y=G(b.door[0]+nx*.6,b.door[1]+nz*.6)+.16+(b.raise||0);b.W=b.dir<2?b.x1-b.x0:b.z1-b.z0;b.D=b.dir<2?b.z1-b.z0:b.x1-b.x0;
  if(!b.tiers)b.tiers=makeTiers(b);for(const t of b.tiers){t.y0+=b.y;t.y1+=b.y}b.top=b.tiers[b.tiers.length-1].y1;
  const nm=NAMES[b.type];if(b.enter&&nm&&!b.name){b.name=nm[Math.floor(rnd()*nm.length)]}/* the old warehouse of Atlas's story, see oldware.js: a low one in place of an empty house */if(!b.enter&&b.dir===3&&b.x1<-300&&cz>560&&cz<575){OLD.b=b;b.old=true;b.tiers=[{x0:b.x0,z0:b.z0,x1:b.x1,z1:b.z1,y0:b.y,y1:b.y+11}];b.top=b.y+11}buildings.push(b);return b}
function makeTiers(b){const {fh,gh}=b,H=b.h,n=Math.max(1,Math.round((H-gh)/fh)),T=[];const w=b.x1-b.x0,d=b.z1-b.z0;
  if(b.style===3||b.style===2||b.style===5||n<12||Math.min(w,d)<15){T.push({x0:b.x0,z0:b.z0,x1:b.x1,z1:b.z1,y0:0,y1:gh+n*fh})}
  else{ // 1916-style setbacks: a street wall, then steps back, then a tower on about a quarter to a half of the lot
    let r=[b.x0,b.z0,b.x1,b.z1],f=0,k=Math.max(5,Math.round(n*rnd.r(.28,.42))),steps=n>30?4:n>18?3:2;
    for(let s=0;s<steps;s++){const f1=s===steps-1?n:Math.min(n-2,f+k);T.push({x0:r[0],z0:r[1],x1:r[2],z1:r[3],y0:f?gh+f*fh:0,y1:gh+f1*fh});f=f1;if(f>=n)break;k=Math.max(3,Math.round((n-f)*(s===steps-2?1:rnd.r(.2,.4))));
      const ix=Math.min(rnd.r(1.8,4),(r[2]-r[0])*.16),iz=Math.min(rnd.r(1.8,4),(r[3]-r[1])*.16);r=[r[0]+ix,r[1]+iz,r[2]-ix,r[3]-iz]}}
  return T}
const lot=(x0,z0,x1,z1,dir,o)=>add({x0,z0,x1,z1,dir,...o});
function pickShop(){return SHOP[(shopK++*7+rnd.i(0,2))%SHOP.length]}
function rowLots(B,o){ // narrow lots back to back with yards between, as on the 25-by-100-foot lots
  const {x0,z0,x1,z1}=B,e=21;for(const s of[0,1]){const n=o.ends||4,d=(z1-z0)/n;for(let k=0;k<n;k++)o.make(s?x1-e:x0,z0+k*d,s?x1:x0+e,z0+(k+1)*d,s?2:3,true)}
  for(const s of[0,1]){let x=x0+e;const X=x1-e;while(x<X-.1){let w=rnd.r(o.w[0],o.w[1]);if(X-x-w<o.w[0])w=X-x;if(w>o.w[1]*1.7)w/=2;const d=rnd.r(20,24);s?o.make(x,z1-d,x+w,z1,0,false):o.make(x,z0,x+w,z0+d,1,false);x+=w}}}
function midLots(B,o){const {x0,z0,x1,z1}=B;for(const s of[0,1]){const n=rnd.i(o.n[0],o.n[1]);let x=x0;const ws=[];let t=0;for(let k=0;k<n;k++){const w=rnd.r(.8,1.25);ws.push(w);t+=w}
  for(let k=0;k<n;k++){const w=ws[k]/t*(x1-x0),m=(z0+z1)/2;let dir=s?0:1;if(k===0&&rnd.c(.45))dir=3;if(k===n-1&&rnd.c(.45))dir=2;o.make(x,s?m+1:z0,x+w,s?z1:m-1,dir,k===0||k===n-1);x+=w}}}
function bigLots(B,o){const {x0,z0,x1,z1}=B,m=(x0+x1)/2,mz=(z0+z1)/2;const f=rnd();
  if(f<.35){o.make(x0,z0,m-1,z1,3,true);o.make(m+1,z0,x1,z1,2,true)}else if(f<.7){const s=rnd.c(.5);const a=s?[x0,m-1]:[m+1,x1],q=s?[m+1,x1]:[x0,m-1];o.make(a[0],z0,a[1],z1,s?3:2,true);o.make(q[0],z0,q[1],mz-1,1,true);o.make(q[0],mz+1,q[1],z1,0,true)}
  else midLots(B,{n:[2,3],make:o.make})}
const closed=()=>rnd.c(.2);
function tenement(h,homeP){return(x0,z0,x1,z1,dir,corner)=>{const home=!corner&&rnd.c(homeP),st=home?7:0;lot(x0,z0,x1,z1,dir,{style:st,h:home?rnd.r(10.5,15):rnd.r(h[0],h[1]),type:home?'home':corner||rnd.c(.62)?pickShop():'apts',enter:!closed()})}}
function towerMk(hf,styles){return(x0,z0,x1,z1,dir)=>{const st=rnd.p(styles);let h=hf((x0+x1)/2,(z0+z1)/2)*rnd.r(.55,1.25);const glassy=st===2||st===3||st===5;const A=(x1-x0)*(z1-z0);h=Math.min(h,Math.sqrt(A)*6.4);
  let r=[x0,z0,x1,z1];if(glassy&&A>1500&&h>60){const p=rnd.r(4,8);r=[x0+(dir===3?p:1),z0+(dir===1?p:2),x1-(dir===2?p:1),z1-(dir===0?p:2)]} // modernist tower standing back on its own plaza
  const f=rnd();lot(...r,dir,{style:st,h,type:A<900&&f<.45?pickShop():f<.62?'office':f<.72?'bank':f<.86?'hotel':'apts',enter:!closed()})}}
function special(B,t){const {x0,z0,x1,z1}=B,cx=(x0+x1)/2,cz=(z0+z1)/2;
  if(t==='tower'){const g=6,f=3.7,R=(i,j)=>({x0:cx-i,x1:cx+i,z0:cz-j,z1:cz+j}),L=[[42,25,0,5],[34,21,5,17],[27,17.5,17,24],[22,15,24,62],[18.5,12.5,62,70],[14,9.5,70,74]];
    lot(cx-42,cz-25,cx+42,cz+25,0,{style:1,col:'#cdb891',type:'tower',enter:true,gh:g,h:290,special:t,tiers:L.map(a=>({...R(a[0],a[1]),y0:a[2]?g+a[2]*f:0,y1:g+a[3]*f}))});return}
  if(t==='glasstower'){const r=23;lot(cx-r,cz-r,cx+r,cz+r,0,{style:3,col:'#6d8fa3',type:'glasstower',enter:true,gh:6,h:262,special:t});return}
  const o={museum:[80,38,18,6,'#d9d0bd'],hospital:[84,40,42,6,'#d9d6cf'],cityhall:[70,34,22,6,'#ddd5c4'],library:[78,38,20,6,'#d6cbb5'],police:[60,40,26,6,'#b8b0a3'],press:[52,42,96,1,'#b7a17d']}[t];
  const dir=0;lot(cx-o[0]/2,z0+3,cx+o[0]/2,z0+3+o[1],dir,{style:o[3],col:o[4],h:o[2],type:t,enter:true,gh:5.6,special:t})}
export function layout(){
 for(let r=0;r<NR;r++)for(let c=0;c<7;c++){if(!hasBlock(c,r))continue;const d=districtOf(c,r);if(d==='park')continue;
  const pad=[ax(c)+ROAD,S[r].z+S[r].road,ax(c+1)-ROAD,S[r+1].z-S[r+1].road],B={x0:ax(c)+15,z0:S[r].z+S[r].half,x1:ax(c+1)-15,z1:S[r+1].z-S[r+1].half,c,r,d,pad,polys:null};blocks.push(B);const first=buildings.length;
  const sp=SPECIAL[c+','+r];
  // blocks cut by the diagonal road
  if((c===2||c===3)&&r>=11&&r<=18){const P=[[pad[0],pad[1]],[pad[2],pad[1]],[pad[2],pad[3]],[pad[0],pad[3]]],inner=[[B.x0,B.z0],[B.x1,B.z0],[B.x1,B.z1],[B.x0,B.z1]];
    const h=DIAG.hw,s=DIAG.hw+DIAG.sw,n=DIAG.n,A=clipPoly(P,n[0],n[1],DIAG.c-h),Q=clipPoly(P,-n[0],-n[1],-(DIAG.c+h));
    if(A.length>2&&Q.length>2&&Math.abs(polyArea(A))>30&&Math.abs(polyArea(Q))>30||Math.abs(polyArea(A))<Math.abs(polyArea(P))-5&&Math.abs(polyArea(Q))<Math.abs(polyArea(P))-5){B.polys=[A,Q].filter(p=>p.length>2);
      const parts=[clipPoly(inner,n[0],n[1],DIAG.c-s),clipPoly(inner,-n[0],-n[1],-(DIAG.c+s))];
      for(const p of parts){if(p.length<3||Math.abs(polyArea(p))<60)continue;let xa=Math.min(...p.map(a=>a[0])),xb=Math.max(...p.map(a=>a[0]));const k=Math.max(1,Math.round((xb-xa)/27)),w=(xb-xa)/k;
        for(let i=0;i<k;i++){const X0=xa+i*w+(i?.0:0),X1=xa+(i+1)*w;let q=clipPoly(clipPoly(p,-1,0,-X0),1,0,X1);if(q.length<3||Math.abs(polyArea(q))<60)continue;
          // a slice that is a clean rectangle becomes an ordinary building that can be entered
          const bx=[Math.min(...q.map(a=>a[0])),Math.min(...q.map(a=>a[1])),Math.max(...q.map(a=>a[0])),Math.max(...q.map(a=>a[1]))],area=(bx[2]-bx[0])*(bx[3]-bx[1]);
          const mid=r<=15,mk=mid?towerMk((x,z)=>90,[1,1,0,6]):tenement([16,26],0);
          if(area-Math.abs(polyArea(q))<1&&bx[2]-bx[0]>8){const m=(bx[1]+bx[3])/2;mk(bx[0],bx[1],bx[2],m-1,1,true);mk(bx[0],m+1,bx[2],bx[3],0,true);continue}
          const st=mid?rnd.p([1,6,1]):rnd.p([0,4]),H=mid?rnd.r(45,95):rnd.r(16,28),fh=STY[st].fh,gh=4.8,nF=Math.round((H-gh)/fh);
          add({poly:q,x0:bx[0],z0:bx[1],x1:bx[2],z1:bx[3],dir:0,style:st,type:'office',enter:false,tiers:[{x0:bx[0],z0:bx[1],x1:bx[2],z1:bx[3],y0:0,y1:gh+nF*fh}]})}}}}
  if(!B.polys){
   if(sp)special(B,sp);
   else if(c===4&&r===11){B.site=true;courts.push({...B})}
   else if(d==='heights')rnd.c(.75)?rowLots(B,{w:[8,11],make:tenement([14,22],.6)}):midLots(B,{n:[3,4],make:tenement([18,32],.2)});
   else if(d==='uptown'){if(c===1||c===5)midLots(B,{n:[3,4],make:(x0,z0,x1,z1,dir)=>lot(x0,z0,x1,z1,dir,{style:rnd.p([0,1,1,6]),h:rnd.r(34,68),type:rnd.p(['apts','apts','hotel','cafe','florist','pharmacy','books']),enter:!closed()})});else rowLots(B,{w:[8,10.5],make:tenement([15,24],.7)})}
   else if(d==='docks')bigLots(B,{make:(x0,z0,x1,z1,dir)=>lot(x0,z0,x1,z1,dir,{style:rnd.p([0,0,4]),h:rnd.r(10,24),type:rnd.p(['warehouse','warehouse','bar','gym','gallery','hardware']),enter:!closed()})});
   else if(d==='midtown'){const hf=(x,z)=>58+165*Math.exp(-((x-60)**2/38000+(z-40)**2/26000));(rnd.c(.5)?bigLots:midLots)(B,{n:[2,4],make:towerMk(hf,[1,1,1,0,2,3,5,6])})}
   else if(d==='lofts')midLots(B,{n:[4,6],make:(x0,z0,x1,z1,dir)=>lot(x0,z0,x1,z1,dir,{style:rnd.c(.7)?4:0,h:rnd.r(18,31),type:rnd.c(.7)?pickShop():rnd.p(['gallery','gallery','office']),enter:!closed()})});
   else if(d==='oldtown')rowLots(B,{w:[8,11],make:tenement([14,24],.3)});
   else{const hf=(x,z)=>62+130*Math.exp(-(x*x/42000+(z-790)**2/16000));(rnd.c(.5)?bigLots:midLots)(B,{n:[2,4],make:towerMk(hf,[1,1,3,3,2,5,6,0])})}}
  B.b=buildings.slice(first);
  if(!B.polys){let y=[[B.x0,B.z0,B.x1,B.z1]];for(const b of B.b)y=rectSub(y,[b.x0,b.z0,b.x1,b.z1]);B.yards=y}}
 /* Blackline's place, see hideout.js: the cast-iron house in the Foundry District */{const b=buildings.find(b=>b.name==='Foundry House'&&b.dir===1&&b.style===4&&b.x1<0&&b.z0>380&&b.z1<456);if(b)b.hide=true}
 return{buildings,blocks}}

/** local frame of a building: x to the right along the front, z inward from the front wall (seen by someone facing the door) */
export function frame(b,r=b){return{0:(x,z)=>[r.x0+x,r.z1-z],1:(x,z)=>[r.x1-x,r.z0+z],2:(x,z)=>[r.x1-z,r.z1-x],3:(x,z)=>[r.x0+z,r.z0+x]}[b.dir]}
/** openings of an enterable ground floor, in local coordinates */
export function front(b){const W=b.W,h=b.gh-.35,rw=Math.min(W-.7,b.special==='tower'?40:b.special?34:27),rx=(W-rw)/2,D=Math.min(b.D-.35,b.deep?b.D-.35:b.special?26:b.D>26?22:b.D-.35),c=W/2,big=!!b.special||b.type==='hotel'||b.type==='office'||b.type==='bank';
  const dw=big?1.6:.95,dh=big?2.9:2.5,top=b.type==='home'?2.75:3.15,door={x0:c-dw,x1:c+dw,y1:dh},glass=[];
  if(b.type==='home'){const w=1.1;for(const s of[-1,1]){const m=c+s*(dw+(W/2-dw)/2);if(W/2-dw>1.8)glass.push([m-w/2,.8,m+w/2,2.7])}}
  else if(b.type!=='church'&&b.type!=='cells'){const e=.35,n=Math.max(1,Math.round((rw/2-dw-.25)/2.6));for(const s of[0,1]){const a=s?c+dw+.25:rx+e,z=s?rx+rw-e:c-dw-.25,w=(z-a)/n;if(w>.5)for(let k=0;k<n;k++)glass.push([a+k*w+.06,b.type==='warehouse'||b.type==='factory'?1.4:.5,a+(k+1)*w-.06,top])}}
  /* the workshop that hides Blackline's place: a plain door, a few grimy panes, a roller door that is always down */if(b.hide){door.x0=c-.95;door.x1=c+.95;door.y1=2.5;glass.length=0;for(let k=0;k<3;k++)glass.push([.9+k*2,1.05,2.78+k*2,3.1]);return{door,glass,rx,rw,D,h,top,roll:[10.2,0,15.6,3.25]}}
  return{door,glass,rx,rw,D,h,top}}
