// Brickhaven, the island across the bridge: its shape, its hills and its street grid. Pure numbers, used by plan.js, so that the ground there is
// known to everything that asks for it (who stands where, where the water begins). What stands on it is in borough.js.
import {clamp,lerp,smooth,curve} from './util.js';
/** everything east of the middle of the river belongs to this side */export const MID=770;
export const NAME='Brickhaven',ROAD=6.6,WALK=5,NB=7,NR=16,MAIN=10/* Bridge St comes in here */;
export const BX=[1042,1160,1300,1440,1580,1720,1860];
export const AVE=['Wharf Rd','Cooper Ave','Willow Ave','Garden Ave','Marlowe Ave','Linden Ave','Eastern Ave'];
export const STREET=['Cannon St','Orchard St','Juniper St','Hazel St','Sycamore St','Elm St','Dover St','Bell St','Mason St','Baker St','Bridge St','Weaver St','Tanner St','Smelter St','Anchor St','Rope St','Dry Dock St'];
const half=j=>j===MAIN?15:9.5,road=j=>j===MAIN?9.5:5;
export const S=[];{let z=302;const at=[];at[MAIN]=z;for(let j=MAIN;j>0;j--)at[j-1]=at[j]-half(j)-60-half(j-1);for(let j=MAIN;j<NR;j++)at[j+1]=at[j]+half(j)+60+half(j+1);for(let j=0;j<=NR;j++)S.push({z:at[j],half:half(j),road:road(j)})}
export const Z0=-600,Z1=884;
const W=curve([[-600,1230],[-596,1140],[-580,1065],[-550,1020],[-490,994],[-380,978],[-200,972],[100,968],[300,970],[520,966],[700,974],[770,992],[810,1020],[845,1080],[870,1150],[884,1230]]),
 E=curve([[-600,1250],[-596,1400],[-580,1600],[-560,1760],[-530,1850],[-480,1905],[-380,1945],[-200,1955],[0,1960],[300,1956],[550,1948],[700,1935],[770,1912],[810,1870],[845,1760],[870,1560],[880,1400],[884,1250]]);
export const west=W,east=E;
/** on the island, at least m metres from the edge */
export const on=(x,z,m=0)=>x>MID&&z>Z0+m&&z<Z1-m&&x>W(z)+m&&x<E(z)-m;
/** the ball field fills two blocks, so does the square: the street between them stops there */
export const FIELD={c:3,r:12,n:2},SQUARE={c:2,r:4,n:2};
const CUT=new Set([(SQUARE.r+1)+','+SQUARE.c,(FIELD.r+1)+','+FIELD.c,MAIN+',0']);
export const strAt=(j,c)=>c>=0&&c<NB-1&&j>=0&&j<=NR&&!CUT.has(j+','+c);
export const aveAt=(i,r)=>i>=0&&i<NB&&r>=0&&r<NR;
/** the kerb line of a block, n blocks deep */
export const pad=(c,r,n=1)=>[BX[c]+ROAD,S[r].z+S[r].road,BX[c+1]-ROAD,S[r+n].z-S[r+n].road];
function g0(x,z){const a=smooth(1000,1430,x)*(1-.8*smooth(1560,1935,x)),b=1-.62*smooth(400,800,z);return 3.4+a*b*(8+4.5*smooth(80,-420,z))*(1-.55*smooth(-440,-590,z))}
const FP=pad(FIELD.c,FIELD.r,2);export const FY=g0((FP[0]+FP[2])/2,(FP[1]+FP[3])/2);
/** height of the ground; the ball field is level */
export function G(x,z){const g=g0(x,z),d=Math.hypot(Math.max(FP[0]-x,0,x-FP[2]),Math.max(FP[1]-z,0,z-FP[3]));return d<26?lerp(g,FY,1-smooth(0,26,d)):g}
export const inStreet=(x,z)=>{for(let i=0;i<NB;i++)if(Math.abs(x-BX[i])<ROAD)return z>S[0].z-5&&z<S[NR].z+5;for(let j=0;j<=NR;j++)if(Math.abs(z-S[j].z)<S[j].road){for(let c=0;c<NB-1;c++)if(x>BX[c]&&x<BX[c+1])return strAt(j,c)}return false};
export const cell=(x,z)=>{let c=0,r=0;for(let i=1;i<NB-1;i++)if(x>BX[i])c=i;for(let j=1;j<NR;j++)if(z>S[j].z)r=j;return[c,r]};
export function districtOf(c,r){if(c===SQUARE.c&&r>=SQUARE.r&&r<SQUARE.r+2)return 'square';if(c===FIELD.c&&r>=FIELD.r&&r<FIELD.r+2)return 'field';if(c===0)return r<=10?'wharf':'works';if(c===1&&r>10)return 'works';if(r===9||r===10)return 'high';if(r>10)return 'rows';if(c>=3&&r<=2)return 'towers';if(c>=4)return 'gables';return 'brown'}
export const DNAME={wharf:'The Wharfside',works:'The Ironworks',high:'Bridge Street Market',rows:'Tanner’s Row',towers:'Cannon Houses',gables:'Orchard Side',brown:'Linden Hill',square:'Linden Square',field:'Union Field'};
export const streetName=j=>STREET[clamp(j,0,NR)];
/** nearest crossing: [avenue, street] */
export const corner=(x,z)=>{let i=0,j=0;for(let k=1;k<NB;k++)if(Math.abs(BX[k]-x)<Math.abs(BX[i]-x))i=k;for(let k=1;k<=NR;k++)if(Math.abs(S[k].z-z)<Math.abs(S[j].z-z))j=k;return[i,j]};
/** docks on the south-west shore: no railing there */export const DOCK={z0:475,z1:775};
