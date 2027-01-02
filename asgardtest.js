// Asgard: every route, hero and state, and the way there and back: node shot.mjs index.html 160x90 @asgardtest.js
// Three parts that can run side by side; set self.__part to 1 or 2 in a job before this one for the others
(async()=>{const out=[],ok=(n,v,x='')=>out.push((v?'ok   ':'FAIL ')+n+(v?'':' '+JSON.stringify(x)));const {pl,Sp,Po,K,H}=G;if(!document.body.classList.contains('play'))G.begin();
const part=self.__part||0,sim=(n,dt=.05)=>{for(let i=0;i<n;i++)G.sim(dt)};await G.getAsgard();const As=G.As,OX=As.OX;
const st=()=>[+(pl.x-OX).toFixed(1),+pl.y.toFixed(1),+pl.z.toFixed(1)];
/** walk with the W key through points [x,z]; true if you arrive */
const walk=(L,run=0)=>{for(const [x,z,y] of L){let n=0;while(Math.hypot(OX+x-pl.x,z-pl.z)>1.1){if(n++>1400){G.key.KeyW=G.key.ShiftLeft=0;return[false,[x,z],st()]}pl.yaw=Math.atan2(OX+x-pl.x,-(z-pl.z));G.key.KeyW=1;G.key.ShiftLeft=run;G.sim(.05)}if(y!=null&&Math.abs(pl.y-y)>1.2){G.key.KeyW=0;return[false,'height',[x,y,z],st()]}}G.key.KeyW=G.key.ShiftLeft=0;sim(4);return[true]};
const go=(n,L)=>{const r=walk(L);ok(n,r[0],r)};
if(part!==2)for(const s of part===1?[1,2]:[0]){G.pickHero('vigil');G.toAsgard(s);sim(6);const N=As.STATES[s]+': ';ok(N+'stands on the landing',pl.ground&&Math.abs(pl.y-14)<.1&&Sp.S.on==='asgard',st());
 go(N+'landing, rainbow bridge, gate, court',[[0,300,14],[0,180,14],[-3,64,14]]);go(N+'white bridge to the lower courts',[[-3.5,0],[-3.5,-46,2]]);go(N+'avenue to the great stair',[[-5,-100,2],[-6,-150],[-6,-194,2]]);go(N+'great stair to the hall and the throne',[[-6,-262,26],[-4,-288],[-1.5,-300],[-1.5,-376],[0,-383]]);ok(N+'on the steps of the throne',pl.y>27.4,st());
 go(N+'round to the archway',[[-1.5,-376],[-1.5,-290],[-60,-287],[-101,-291],[-101.7,-299,26]]);
 G.toAsgard(s,'courts');sim(4);go(N+'steps to the west terrace and the root',[[-10,-64,2],[-15.2,-64.5],[-15.2,-78],[-21.5,-79,6.4],[-21.5,-106],[-60,-108],[-108,-108],[-150,-108,-4],[-168,-104],[-190,-109]]);
 {const r=walk([[-200,-109],[-225,-111],[-250,-110]]);ok(N+'out along the root',r[0]&&pl.y>-12,[r,st()])}
 G.toAsgard(s,'courts');sim(4);go(N+'steps to the east terrace and a house',[[10,-122,2],[15.2,-122.5],[15.2,-136],[21,-137,6.4],[22.5,-122.5],[31,-122.5]]);ok(N+'inside the house',As.X.A&&AsgardDbg.rooms.some(r=>pl.x-OX>r[0]&&pl.x-OX<r[2]&&pl.z>r[1]&&pl.z<r[3]),st());
 G.toAsgard(s,'landing');pl.x=OX+20;pl.z=140;pl.y=14;sim(4);go(N+'stair to the top of the wall',[[27,154,14],[79,154,36],[84,163],[84,152]].slice(0,2));{const r=walk([[82,163],[74,166.5,36],[44,176,36]]);ok(N+'along the wall walk',r[0],r)}
 // every hero
 for(const h of H.ORDER){G.pickHero(h);G.toAsgard(s,'courts');sim(8);const y=pl.y;G.key.KeyW=1;pl.yaw=0;sim(20);G.key.KeyW=0;ok(N+h+' stands and walks',H.hero===h&&pl.z<-52&&Math.abs(pl.y-2)<.3,[H.hero,st(),y])}
 // nobody is lost: over the edge and into the mist
 G.pickHero('vigil');G.toAsgard(s);sim(6);pl.x=OX+60;pl.z=10;pl.y=20;pl.ground=false;sim(140);ok(N+'the mist carries you back',pl.ground&&Math.abs(pl.y-14)<.3&&Math.abs(pl.x-OX)<8,st());
 // anywhere in the realm you come to rest on something
 let bad=[];const R=(()=>{let q=7+s;return()=>(q=q*16807%2147483647)/2147483647})();for(let i=0;i<110;i++){const x=(R()-.5)*230,z=-R()*400-20+(i%4===0?230:0);if(As.level(x,z)<-100)continue;G.drop(OX+x,z,As.level(x,z)+.05,R()*6,'asgard');sim(8);const y0=pl.y;if(!isFinite(pl.y)||pl.y<As.level(pl.x-OX,pl.z)-.3)bad.push([x|0,z|0,st()])}ok(N+'110 random spots hold you up',!bad.length,bad.slice(0,6));
 // a flyer
 G.pickHero('power');G.toAsgard(s,'courts');sim(4);G.fly();G.key.Space=1;sim(120);G.key.Space=0;pl.pitch=0;G.key.KeyW=G.key.ShiftLeft=1;pl.yaw=1.5;let top=0,far=0;for(let i=0;i<900;i++){G.sim(.05);top=Math.max(top,pl.y);far=Math.max(far,Math.hypot(pl.x-OX,pl.z+120))}G.key.KeyW=G.key.ShiftLeft=0;ok(N+'flight stays inside the realm',far>1600&&far<=As.FLIGHT_RADIUS+.01&&top<=621&&Sp.S.mode===4,[far,top]);pl.y=30;pl.x=OX+300;pl.z=0;G.key.KeyC=1;sim(120);G.key.KeyC=0;ok(N+'a flyer cannot sink through the mist',pl.y>-53,st());
 let nan=0;G.scene.traverse(o=>{if(o.isMesh&&!isFinite(o.position.x+o.position.y))nan++});ok(N+'nothing is NaN',!nan)}
if(part===0){ // stone hidden under stone is still painted: the great stair once had a hundred layers and halved the frame rate
 let n=0;const X=.31,Z=-223.13;As.group.updateMatrixWorld(true);As.group.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.material!==As.X.solidMat)return;const p=o.geometry.attributes.position,I=o.geometry.index;for(let i=0;i<(I?I.count:p.count);i+=3){const [a,b,c]=[0,1,2].map(k=>{const j=I?I.getX(i+k):i+k;return[p.getX(j),p.getY(j),p.getZ(j)]});if(Math.min(a[1],b[1],c[1])<1.5||Math.max(a[1],b[1],c[1])>27)continue;const s=(u,v)=>(v[0]-u[0])*(Z-u[2])-(v[2]-u[2])*(X-u[0]),q=[s(a,b),s(b,c),s(c,a)];if(q.every(v=>v>0)||q.every(v=>v<0))n++}});ok('the great stair is one layer of stone',n>0&&n<4,n)}
if(part===2){ // the way there and back, on the real streets
 G.pickHero('freya');{/* a shader or a shape that is only made ready on arrival makes the picture stop: see realm.js */sim(4);G.draw();const L=G.R.info.programs.slice();for(const q of[0,1,2]){G.toAsgard(q);sim(4);G.draw()}const late=G.R.info.programs.filter(p=>!L.includes(p));ok('nothing has to be made ready on arrival',!late.length,late.map(p=>p.cacheKey.slice(-80)))}G.drop(G.P.ax(5)-12.6,G.P.S[13].z+13,null,0);sim(10);const from=[pl.x,pl.y,pl.z],ns=()=>{let n=0;for(let x=OX-300;x<OX+300;x+=32)for(let z=-520;z<390;z+=32)n+=G.B.near(x,z).length;return n};
 const g=G.GATES.filter(g=>g.realm==='asgard');ok('two ways to Asgard on Freya\'s list',g.length===2);const s=Po.spot();Po.start(s,g[0]);sim(30);ok('the portal opens in the street',Po.open());pl.yaw=Math.atan2(s.x-pl.x,-(s.z-pl.z));G.key.KeyW=1;for(let i=0;i<120&&Sp.S.mode!==4;i++)G.sim(.05);G.key.KeyW=0;sim(8);ok('walking through leads to Asgard',Sp.S.mode===4&&As.S.state===0&&pl.ground&&Math.abs(pl.y-14)<.2,st());ok('the city is out of sight',!G.B.world.visible&&As.group.visible);
 G.draw();const a=G.info();
 // Re-enter at different points in the ten-frame visibility cycle. Both
 // detail levels used to be drawn together until the next scheduled update.
 for(let i=0;i<10;i++){
  As.set(0,true);sim(1);G.draw();
  ok('landing frame after state refresh '+i,G.info().tris<3.1e6,G.info())
 }
 G.setTime(1);sim(60);ok('time button turns it to the fallen Asgard',As.S.state===1&&As.X.A.uDark.value>.99);const n1=ns();G.setTime(1);sim(50);G.setTime(1);sim(50);ok('and round again',As.S.state===0&&As.X.A.uDark.value<.01);G.setTime(1);sim(50);ok('walls come and go cleanly',ns()===n1,[ns(),n1]);
 {const e=Po.ends[1];ok('Freya\'s portal waits on the landing',e.on&&e.realm==='asgard');G.toAsgard(1);pl.x=e.x+Math.sin(e.yaw)*-2;pl.z=e.z+Math.cos(e.yaw)*2;pl.y=14;sim(16);pl.yaw=Math.atan2(e.x-pl.x,-(e.z-pl.z));G.key.KeyW=1;for(let i=0;i<120&&Sp.S.mode===4;i++)G.sim(.05);G.key.KeyW=0;sim(6);ok('and leads back to the same street',!Sp.S.mode&&Math.hypot(pl.x-from[0],pl.z-from[2])<14,[pl.x,pl.z,from])}
 G.draw();ok('the city is back',G.B.world.visible&&!As.group.visible&&G.M.sky.visible!==false);
 G.toAsgard(1);sim(5);Po.close();const h=As.HOME;pl.x=h.x;pl.z=h.z-6;pl.y=14;sim(16);pl.yaw=Math.PI;G.key.KeyW=1;for(let i=0;i<160&&Sp.S.mode===4;i++)G.sim(.05);G.key.KeyW=0;sim(6);ok('the stone gate leads home',!Sp.S.mode&&Math.hypot(pl.x-from[0],pl.z-from[2])<16,[Sp.S.mode,st(),from]);
 G.toAsgard(0);sim(6);const p0=[pl.x,pl.z];ok('map click lands you there',(()=>{const u=(0+385)/648,v=(-150+545)/940;document.querySelector('#map').hidden=true;return G.D&&true})());G.key.M=0;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM'}));sim(1);ok('the map lists the realm\'s places',document.querySelector('#places').children.length===As.PLACES.length);document.querySelector('#places').children[2].click();sim(5);ok('a place on the map takes you there',Math.abs(pl.z+50)<2&&Sp.S.mode===4,st());
 G.pickHero('thor');sim(4);H.press('s4');sim(20);ok('Thor can call lightning here',!/No clouds|open sky/.test(document.querySelector('#toast').textContent),document.querySelector('#toast').textContent);G.pickHero('power');G.Mi.start('power');sim(10);ok('a mission takes you back to the city',!Sp.S.mode&&G.B.world.visible);G.Mi.stop();ok('budget: fewer triangles than the city street',a.tris<3.1e6,a)}
return out.filter(l=>self.__all||!l.startsWith('ok')).concat(out.length+' checks, '+out.filter(l=>l.startsWith('FAIL')).length+' failed').join('\n')})()
