// Browser regression test. Run in a fresh game after ready, like spacetest.js.
(async()=>{
  const {advance,stage,citySky,shortcut}=await import('./js/daynight.js');
  const sky=citySky(G.M.PRESETS),check=(ok,name)=>{if(!ok)throw Error(name)};
  const sample={},phases=new Set();
  for(const duration of [36,60]){
    let h=0,previous=sky.at(0);
    for(let sec=0;sec<duration*60*2;sec++){
      h=advance(h,1,duration);
      sky.at(h,sample);phases.add(stage(h));
      check(Math.abs(sample.sun.length()-1)<1e-6&&Math.abs(sample.orbit.length()-1)<1e-6,'sun vectors at '+h);
      check(sample.sun.angleTo(previous.sun)<.07,'lighting jump at '+h);
      check(sample.night>=0&&sample.night<=1&&sample.exp>0&&sample.fog>0,'invalid light at '+h);
      check(shortcut(h)>=0&&shortcut(h)<4,'invalid manual choice');
      previous.sun.copy(sample.sun);
    }
    check(Math.min(h,24-h)<1e-8,'duration '+duration);
  }
  check(phases.size===12&&advance(4,86400,0)===4,'phases and manual hold');
  const select=document.querySelector('#cycle'),prior=localStorage.getItem('shc-cycle');
  function settle(){for(let i=0;i<51;i++)G.sim(.05,0)}
  function mode(value){select.value=value;select.dispatchEvent(new Event('change'));settle()}
  try{
    G.begin();
    mode('0');G.setTime(0);settle();G.sim(.01,1800);
    check(G.M.U.uNight.value===0,'manual noon');
    mode('36');G.sim(.01,900);
    check(G.time()===3&&G.M.U.uNight.value===1,'automatic evening');
    mode('60');G.sim(.01,2100);
    check(G.time()===0&&G.M.U.uNight.value===0,'extended noon');
    return 'PASS: 12 stages, four full days, manual hold and both speeds';
  }finally{
    if(prior==null)localStorage.removeItem('shc-cycle');else localStorage.setItem('shc-cycle',prior);
  }
})()
