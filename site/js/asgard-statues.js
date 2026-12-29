// The statues of Asgard: warriors, Valkyries and Odin. Their shapes are written in herobake/asgard-statues.mjs and baked into asgard-statues-data.js.
import * as T from 'three';
import D from './asgard-statues-data.js';
import {m} from './asgard-kit.js';
const raw=s=>{const t=atob(s),n=t.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=t.charCodeAt(i);return u.buffer};
/** one figure, handed out in portions (a generator, see realm.js), about 1.9 high, looking along +z; size 0 is the finest net */
export function* statue(name,size=0){const L=D[name],o=L[Math.min(size,L.length-1)],n=o.n,p=new Uint16Array(raw(o.p)),d=new Int8Array(raw(o.d)),s=new Uint8Array(raw(o.s));yield;const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),A=new Float32Array(n*2);
 for(let i=0;i<n;i++){if(i%6000===5999)yield;for(let k=0;k<3;k++){P[i*3+k]=o.lo[k]+p[i*3+k]/65535*o.sz[k];N[i*3+k]=d[i*3+k]/127;C[i*3+k]=(s[i*4+k]/255)**2}const e=s[i*4+3];A[i*2]=e===255?m.teal:m.cast;A[i*2+1]=e===255?1.2:e/254}
 yield;const g=new T.BufferGeometry();for(const [k,a,w] of[['position',P,3],['normal',N,3],['color',C,3],['aM',A,2]])g.setAttribute(k,new T.BufferAttribute(a,w));g.setIndex(new T.BufferAttribute(new Uint16Array(raw(o.i)),1));return g}
