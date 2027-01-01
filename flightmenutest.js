// Run via shot.mjs like pausetest.js. Compare the output with the baseline
// under identical input and frame timings. No rendering or rig modifications.
(()=>{
  const {sim,pl,cam,drop,begin,fly}=G;
  const prior=Object.getOwnPropertyDescriptor(navigator,'getGamepads');
  const pad={mapping:'standard',index:0,connected:true,axes:[0,0,0,0],
    buttons:Array.from({length:18},()=>({pressed:false,value:0}))};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
  const states=[];
  const tick=()=>sim(1/60);
  const press=i=>{pad.buttons[i].pressed=true;tick();pad.buttons[i].pressed=false;tick()};
  const state=()=>[pl.x,pl.y,pl.z,pl.yaw,pl.pitch,...cam.position.toArray(),...cam.quaternion.toArray()];
  try{
    begin();tick();drop(0,0,320,0);fly();
    for(let i=0;i<360;i++){
      if(i===150){
        const before=state();
        press(9);
        if(document.querySelector('#help').hidden)throw Error('Pause failed');
        press(13);
        for(let j=0;j<30;j++)tick();
        if(state().some((x,j)=>x!==before[j]))throw Error('Moved while paused');
        press(9);
        if(!document.querySelector('#help').hidden)throw Error('Resume failed');
      }
      pad.axes=[0,-.9,i>=60&&i<230?.65:0,i<35?-.2:0];
      pad.buttons[0].pressed=i<30;
      pad.buttons[10].pressed=i===215;
      sim([1/60,1/60,1/55,1/60,1/40,1/60][i%6]);
      const sample=state();
      if(!pl.fly||!sample.every(Number.isFinite))throw Error('Flight failed at '+i);
      states.push(sample);
    }
    return states;
  }finally{
    if(prior)Object.defineProperty(navigator,'getGamepads',prior);
    else delete navigator.getGamepads;
  }
})()
