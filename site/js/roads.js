// The streets as a net of crossings, for cars that go their own way: the getaway car and the police.
import * as P from './plan.js';
import * as K from './player.js';
/* avenues and streets with a free middle: not those under the sky rail, and not the way to the bridge */export const FAST=new Set([0,2,3,4,5,7]);const NOT=new Set([3,16,20]);
export const node=(i,j)=>P.interAt(i,j)&&K.inland(P.ax(i),P.S[j].z)&&{i,j,x:P.ax(i),z:P.S[j].z};
/** every: also the roads where one has to keep to one side */export const ways=(q,every)=>{const A=every||FAST.has(q.i),B=every||!NOT.has(q.j);return[A&&P.aveAt(q.i,q.j-1)&&node(q.i,q.j-1),A&&q.j<P.NR&&P.aveAt(q.i,q.j)&&node(q.i,q.j+1),B&&q.i>0&&P.strAt(q.j,q.i-1)&&node(q.i-1,q.j),B&&P.strAt(q.j,q.i)&&node(q.i+1,q.j)].filter(Boolean)};/** how far right of the middle to drive between two crossings */export const keep=(a,b)=>a.i===b.i?FAST.has(a.i)?0:3.4:NOT.has(a.j)?3.4:0;
export const same=(a,b)=>a.i===b.i&&a.j===b.j,key=q=>q.i*100+q.j;
let all=null;/** every stretch between two crossings, once */
export function stretches(){if(all)return all;all=[];for(let i=0;i<P.NA;i++)for(let j=0;j<=P.NR;j++){const a=node(i,j);if(a)for(const b of ways(a,true))if(key(b)>key(a))all.push([a,b])}return all}
/** all crossings that can be reached from a without passing not, with the metres to them (streets against the traffic count more) and the way there */
export function reach(a,not,most=420){const D=new Map([[key(a),{q:a,d:0,from:null}]]),open=[D.get(key(a))],done=[];while(open.length){let m=0;for(let k=1;k<open.length;k++)if(open[k].d<open[m].d)m=k;const e=open.splice(m,1)[0];if(e.done)continue;e.done=true;done.push(e);if(e.d>most)continue;for(const n of ways(e.q,true)){if(not&&same(n,not))continue;/* the way will be driven from n to e.q */const st=n.j===e.q.j,right=st?(n.j%2?1:-1)*(e.q.x-n.x)>0:(n.i%2?1:-1)*(e.q.z-n.z)>0,d=e.d+Math.hypot(n.x-e.q.x,n.z-e.q.z)*(st?right?1.5:5:right?1:1.8),o=D.get(key(n));if(!o||d<o.d-1e-6){const q={q:n,d,from:e};D.set(key(n),q);open.push(q)}}}return done}
