// node shot.mjs index.html 960x540 @pausetest.js
(()=>{
  const {sim,pl,Mi,Tr,Pr,M,cam,Pe}=G;
  const check=(v,label)=>{if(!v)throw Error(label)};
  const help=document.querySelector('#help');
  const pad={mapping:'standard',connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))};
  const prior=Object.getOwnPropertyDescriptor(navigator,'getGamepads');
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
  const tick=(n=1)=>{for(let i=0;i<n;i++)sim(.025)};
  const press=i=>{pad.buttons[i].pressed=true;tick();pad.buttons[i].pressed=false;tick()};
  const snapshot=()=>JSON.stringify([M.U.uTime.value,pl.x,pl.y,pl.z,pl.vy,pl.yaw,cam.position,Mi.M.time,Mi.M.hp,
    Tr.trains.map(t=>[t.s,t.dwell,t.v]),Pr.cars.map(c=>[c.x,c.z]),Pe.folk.map(p=>[p.x,p.z,p.ph])]);
  try{
    G.begin();tick(8);G.jump();tick(3);
    const start=snapshot();
    press(9);
    check(!help.hidden,'Options opens pause');
    pad.axes[2]=.7;press(13);tick(200);
    check(help.querySelector('.sel')&&!help.querySelector('.close.sel'),'menu navigation');
    check(snapshot()===start,'world changed during pause');
    pad.axes[2]=0;
    const t=M.U.uTime.value;
    press(9);
    check(help.hidden&&M.U.uTime.value>t&&M.U.uTime.value-t<.04,'Options resumes without catch-up');
    press(9);press(1);check(help.hidden,'Circle resumes');
    press(9);press(0);check(help.hidden,'Resume button');
    const q=selector=>help.querySelector(selector);
    const heading=name=>check(q('#pauseTitle').textContent===name,'open '+name);
    press(9);press(13);press(0);heading('Settings');
    const intensity=q('#evs').value;
    const direction=intensity==='4'?14:15;
    press(direction);check(q('#evs').value!==intensity,'adjust intensity');
    press(direction===14?15:14);check(q('#evs').value===intensity,'restore intensity');
    press(5);check(q('[aria-current]').textContent==='Display','next category');
    const samples=G.pass().rt.samples,ratio=G.R.getPixelRatio();
    for(const name of ['Best','High','Medium','Fast','Auto']){
      press(15);
      check(q('[data-value=qual]').textContent===name,'select '+name);
      check(G.pass().rt.samples===samples&&G.R.getPixelRatio()===ratio,'no live resize for '+name);
    }
    press(4);press(1);heading('Paused');
    press(13);press(0);heading('Controls');
    check(q('.tester'),'controller selected');
    pad.buttons[2].pressed=true;tick();check(q('.tester .lit'),'button tester');
    pad.buttons[2].pressed=false;tick();
    press(1);press(13);press(0);heading('Hero Guide');
    press(13);press(15);
    check(q('.modes button:last-child').getAttribute('aria-pressed')==='true','special powers');
    press(9);check(help.hidden,'Options resumes from a submenu');
    const event=G.Ev.call('crime',{c:'robbery'});
    check(event?.c==='robbery','start robbery');
    tick(4);
    const elapsed=event.t;
    press(9);tick(120);
    check(event.t===elapsed&&Mi.M.ev===event,'robbery timer paused');
    press(9);tick(4);
    check(event.t>elapsed&&event.t<elapsed+.2,'robbery resumed');
    Mi.stop();
    return 'PASS: Options, D-pad, five seconds frozen, resume without catch-up, Circle, X, active robbery';
  }finally{
    if(prior)Object.defineProperty(navigator,'getGamepads',prior);else delete navigator.getGamepads;
  }
})()
