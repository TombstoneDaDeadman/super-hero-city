// Reference pictures of the heroes on a plain studio backdrop: node studio.mjs OUTDIR WxH [hero, view or hero-view ...]
import {spawnSync} from 'child_process';import fs from 'fs';
const [,,out,size,...want]=process.argv;fs.mkdirSync(out,{recursive:true});
// view: [camera angle from the front in radians (0 looks the hero in the face, + goes to their left), distance, height of the camera, height looked at, field of view, pose]
export const V={front:[0,4.6,1.15,.98,27],three:[.62,4.6,1.2,.98,27],side:[1.571,4.6,1.15,.98,27],back:[3.1416,4.6,1.2,.98,27],back3:[2.5,4.6,1.3,.98,27],upper:[.3,2.5,1.5,1.36,25],face:[.32,1.35,1.68,1.67,22],faceside:[1.35,1.35,1.68,1.67,22],pose:[.6,5,1.1,1.05,32,1]};
const act={power:`k.fire=1;run(.7)`,speed:`k.KeyW=k.ShiftLeft=1;run(.9)`,vigil:`k.fire=1;run(.35)`,magic:`k.KeyQ=1;H.press('melee');run(1.7)`};
const args=[];for(const h of['power','speed','vigil','magic'])for(const v in V){const n=h+'-'+v;if(want.length&&!want.some(w=>w===h||w===v||w===n))continue;const [a,d,cy,ly,f,p]=V[v];
 args.push(`${out}/${n}.jpg::(async()=>{const T=await import('three');G.begin();const pl=G.pl,k=G.key,H=G.H,run=s=>{for(let i=0;i<s*30;i++)G.sim(1/30)};for(const q in k)k[q]=0;G.now(0);H.choose('${h}');G.drop(G.P.ax(3),120,null,2.6);pl.pitch=0;run(2.5);${p?act[h]:''};
 if(!self.studio){const m=new T.Mesh(new T.SphereGeometry(60,48,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 q;void main(){float y=normalize(q).y;gl_FragColor=vec4(mix(vec3(.30,.31,.33),vec3(.52,.53,.55),smoothstep(-.35,.45,y)),1.);}'}));m.frustumCulled=false;const A=new T.DirectionalLight('#fff4e6',2.2),B=new T.DirectionalLight('#dfe8ff',1.3),C=new T.DirectionalLight('#ffffff',1.6);self.studio={m,A,B,C};G.scene.add(m,A,B,C,A.target,B.target,C.target)}
 const s=self.studio,keep=new Set([s.m,s.A,s.B,s.C,s.A.target,s.B.target,s.C.target,G.K.fig,G.cloth]);const fig=G.K.fig,y=pl.y,F=-fig.rotation.y;
 const at=(ang,D,hh)=>[pl.x+Math.sin(F+ang)*D,y+hh,pl.z-Math.cos(F+ang)*D];
 const off=[];for(const o of G.scene.children)if(!keep.has(o)&&!(${p?'o===G.F.group||o===H.extra||':''}o.isLight&&!o.isDirectionalLight)&&!o.isCamera&&o.type!=='Object3D'&&!(o.userData.cloth)){if(o.visible){off.push(o);o.visible=false}}
 for(const o of off)if(o.children.some(c=>c===G.Fi.cape()?.mesh))o.visible=true;
 s.m.position.set(pl.x,y+1,pl.z);const ca=${a};for(const [L,g,hh] of[[s.A,ca-.7,2.6],[s.B,ca+.9,1.4],[s.C,ca+3.0,3]]){L.position.set(...at(g,4,hh));L.target.position.set(pl.x,y+1.1,pl.z);L.target.updateMatrixWorld()}
 fig.visible=true;G.cam.fov=${f};G.cam.updateProjectionMatrix();G.cam.position.set(...at(ca,${d},${cy}));G.cam.lookAt(pl.x,y+${ly},pl.z);G.draw();for(const o of off)o.visible=true;return fig.children.length})()`)}
const r=spawnSync('node',['shot.mjs','index.html',size,...args],{encoding:'utf8'});console.log(r.stdout.split('\n').filter(l=>!/404|KHR/.test(l)).join('\n'),r.stderr.slice(0,800));
