import * as T from 'three';

// Lighting anchors are private to Earth. Realm loaders append to PRESETS.
export const jumps=[12,17.5,18.5,22];
const stages=[[0,'Midnight'],[2,'Deep night'],[5,'Predawn'],[6,'Sunrise'],[7,'Morning'],
  [10,'Late morning'],[12,'High noon'],[14,'Afternoon'],[17,'Golden hour'],
  [18,'Sunset'],[19,'Twilight'],[20,'Evening'],[23,'Midnight']];
export const advance=(hour,dt,minutes)=>minutes?(hour+dt/(minutes*2.5))%24:hour;
export function cityTime(hour){
  const total=Math.floor(hour*60+1e-8)%1440;
  return (Math.floor(total/60)%12||12)+':'+String(total%60).padStart(2,'0')+(total<720?' AM':' PM');
}
export const stage=h=>stages.findLast(([start])=>h>=start)[1];
export const shortcut=h=>h<6||h>=20?3:h<17?0:h<18?1:2;
const dir=(az,el)=>new T.Vector3().setFromSphericalCoords(1,(90-el)*Math.PI/180,(180-az)*Math.PI/180);
const colors=['zen','mid','hor','glow','cloud','sc','hs','hg'];
const values=['si','hemi','night','lit','exp','fog'];

export function citySky(presets){
  const [day,dusk,red,night]=presets;
  const keys=[];
  function key(h,base,az,el,changes={},below=null){
    const p={...base,...changes,h,sun:dir(az,el)};
    // At night the directional light belongs to the moon. The true sun stays below Earth.
    p.orbit=below||p.sun;
    for(const k of colors)p[k]=new T.Color(p[k]);
    keys.push(p);
  }
  key(0,night,45,40,{lit:.34},dir(350,-53));
  key(4,night,45,40,{lit:.17,zen:'#030716',hor:'#202941',hemi:.82},dir(63,-23));
  key(5,night,45,40,{lit:.20,hor:'#454263',mid:'#202944',si:.24},dir(78,-12));
  key(5.65,night,83,3,{si:.04,night:.993,lit:.27,mid:'#544e77',hor:'#c78580',glow:'#ee9276',cloud:'#815a7e',hemi:1.14},dir(83,-4));
  key(6,red,87,1,{zen:'#343e70',mid:'#a4718a',hor:'#ffa787',glow:'#ffb676',cloud:'#dc948d',night:.85,lit:.26,si:.76});
  key(7,dusk,99,12,{mid:'#949fca',hor:'#ffd6af',cloud:'#ffdfc9',sc:'#ffc08a',night:.33,lit:.16,fog:.00039});
  key(9,day,125,34,{zen:'#467bb4',hor:'#d7dfdf',si:6.3,sc:'#ffe1b8',fog:.00030});
  key(12,day,180,58);
  key(14,day,218,48);
  key(16,day,242,28,{si:6.1,sc:'#ffcf96',hor:'#ffd2ac',night:.12,lit:.15});
  key(17,dusk,251,17,{si:4.9,night:.31,lit:.24,glow:'#ffb751',hor:'#ffba78',mid:'#aa9197',cloud:'#ffd091'});
  key(17.5,dusk,255,11);
  key(18.5,red,266,2.5);
  key(19,night,271,2,{si:.04,night:.995,lit:.54,mid:'#463960',hor:'#ad6466',glow:'#f97850',cloud:'#553b59',hemi:1.16},dir(271,-4));
  key(19.5,night,329,26,{si:.14,lit:.55,hor:'#634d74'},dir(278,-10));
  key(20,night,45,40,{lit:.55},dir(286,-17));
  key(22,night,45,40,{},dir(313,-37));
  keys.push({...keys[0],h:24});
  function blend(a,b,t,out={}){
    for(const k of colors)(out[k]??=new T.Color()).copy(a[k]).lerp(b[k],t);
    for(const k of values)out[k]=a[k]+(b[k]-a[k])*t;
    for(const k of ['sun','orbit'])(out[k]??=new T.Vector3()).copy(a[k]).lerp(b[k],t).normalize();
    return out;
  }
  function at(h,out){
    const i=keys.findIndex(p=>p.h>h),a=keys[i-1],b=keys[i];
    return blend(a,b,(h-a.h)/(b.h-a.h),out);
  }
  const fixed=presets.slice(0,4).map((p,i)=>{
    const q={...p,orbit:[dir(218,30),dir(240,11),dir(236,2.5),dir(236,-24)][i]};
    for(const k of colors)q[k]=new T.Color(p[k]);
    return q;
  });
  return {at,blend,fixed};
}
