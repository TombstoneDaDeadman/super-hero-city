// Run in an isolated, normally loaded desktop game at 1920x1080, after ready.
// Leave requestAnimationFrame, the production clock and all Best effects on.
(async()=>{
  const {G}=window,{H,Mo,K,pl,P,cam,R,key}=G;
  const raf=()=>new Promise(requestAnimationFrame);
  const q=document.querySelector('#qual');
  q.value='0';
  q.dispatchEvent(new Event('change'));
  G.begin();
  const results=[];
  try{
    for(const hero of ['vigil','power','thor']){
      key.KeyW=0;
      if(Mo.S.on)Mo.off(true);
      G.pickHero(hero,false);
      await G.ready(hero);
      await raf();
      if(H.hero!==hero)throw Error('Hero unavailable: '+hero);
      G.drop(P.ax(5)+3,P.S[13].z,null,0);
      if(hero==='vigil'&&!Mo.mount(pl.x,pl.y,pl.z,0))throw Error('Mount failed');
      await raf();
      key.KeyW=1;
      const start=pl.z,intervals=[];
      let t=await raf(),offset=0,shake=0,prev,prior,jerk=0;
      for(let i=0;i<240;i++){
        const next=await raf();
        intervals.push(next-t);
        t=next;
        const pos=K.fig.position;
        offset=Math.max(offset,Math.hypot(pos.x-pl.x,pos.z-pl.z));
        shake=Math.max(shake,H.st.shake);
        const screen=pos.clone().project(cam);
        if(i>45)jerk=Math.max(jerk,screen.clone().sub(prev).sub(prev).add(prior).length()*innerHeight/2);
        prior=prev;prev=screen;
      }
      if(q.value!=='0'||R.getContext().isContextLost()||!Number.isFinite(offset)||Math.abs(pl.z-start)<5)
        throw Error('Invalid street sample: '+hero);
      const result={hero,metres:start-pl.z,frames:intervals.length,
        fps:1000*intervals.length/intervals.reduce((a,b)=>a+b),
        over24ms:intervals.filter(t=>t>24).length,worstMs:Math.max(...intervals),
        horizontalOffset:offset,shake,screenChange:jerk};
      console.log('MEAS '+JSON.stringify(result));
      results.push(result);
    }
    return results;
  }finally{key.KeyW=0}
})()
