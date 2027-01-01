// Each reference entry lists action, keyboard, controller, standard Gamepad indices.
const guide={
  Movement:[
    ['Move','W A S D','Left stick','left'],['Look around','Mouse','Right stick','right'],
    ['Sprint or boost','Shift','L3','10'],['Jump • press again to fly or leap','Space','✕','0'],
    ['Rise or glide','Hold Space','Hold ✕','0'],['Dodge, descend or release wall','C','○','1']],
  Combat:[
    ['Combo • press four times','Q / Middle mouse','□','2'],['Heavy attack if available','Hold Q','Hold □','2'],
    ['Pick up, use or drop','E','△','3'],['Shoot or throw','Left mouse','R2','7'],['Defend or focus','Right mouse','L2','6']],
  Powers:[
    ['Travel ability','R','R1','5'],['Special powers','Z / X / G / V','L1 + □ / △ / ○ / ✕','4'],
    ['Summon','B','D-pad ↑','12'],['Transform or change gear','F','D-pad ↓','13'],['Switch hero','1 – 9, 0','D-pad ← / →','14 15']],
  Motorcycle:[
    ['Mount or dismount','E','△','3'],['Accelerate • brake / reverse','W / S','R2 / L2','7 6'],
    ['Steer','A / D','Left stick','left'],['Turbo','Hold R','Hold R1','5'],['Handbrake turn','Hold C + steer','Hold ○ + steer','1'],
    ['Fire or kick','Q / Left mouse','□','2'],['Hop • twice to leap off','Space','✕','0']],
  General:[
    ['Map','M','Touchpad','17'],['Missions','N','Share','8'],['Pause or resume','H','Options','9'],
    ['First person','Y','R3','11'],['Center camera',null,'Tap L1','4'],['Time of day','T',null],['Music','U',null]]
};
const tips={
  Movement:'Try jumping twice. In a glide, steer left or right and pull back to slow down.',
  Combat:'Try a quick attack, then hold the same button for a heavy blow. See Hero Guide for exceptions.',
  Powers:'Open Hero Guide to see what each power does for your hero.',
  Motorcycle:'As Blackline, use Summon to call the motorcycle. Brake to a stop before getting off.',
  General:'Open the map and select a destination to get directions.'
};
const categories={
  Gameplay:[
    ['Crime Intensity','evs','Higher levels bring more frequent attacks and larger enemy groups.'],
    ['City Clock','cycle','Choose a 36- or 60-minute day, or Manual to keep the current light.'],
    ['Time of Day','hTime','Skip to the next or previous lighting preset.'],
    ['Hero Appearance','suit','Switch between comic suits and stand-in models.']],
  Display:[['Graphics Quality','qual','Auto uses the game’s original graphics adjustments. Choose Fast for smoother play.']],
  Audio:[['Music Volume','music','Adjust the soundtrack independently of sound effects.'],['Sound Effects','effects','Adjust the volume of game sounds.']],
  Camera:[['Look Speed','o_look','Adjust how quickly the right stick turns the camera.'],['Vertical Look','o_flip','Flipped reverses up and down on the right stick.']],
  Interface:[['Home Marker','o_home','Show the way to your hero’s home.'],['Navigation Arrows','o_arrows','Show arrows on the road when following a route.']],
  Controller:[['Vibration','o_rumble','Enable vibration on supported controllers.']]
};
function add(parent,tag,label,cls){
  const el=document.createElement(tag);
  if(label)el.textContent=label;
  if(cls)el.className=cls;
  parent.append(el);
  return el;
}
export function pauseMenu(root,game){
  const $=q=>root.querySelector(q), home=$('#homeMenu'), pages=$('#pages'), nav=$('nav'), detail=$('#details'), back=$('#backPage');
  let page,tab,device,previous,helpText,special=false;
  const active={}, list=el=>[...el.querySelectorAll('button:enabled')];
  const select=el=>{
    if(!el)return;
    root.querySelector('.sel')?.classList.remove('sel');
    el.classList.add('sel');
    el.focus({preventScroll:true});
    el.scrollIntoView({block:'nearest'});
    if(el.dataset.tip)helpText.textContent=el.dataset.tip;
    if(el.classList.contains('restore'))helpText.textContent='Reset only the preferences in '+tab+'. Press again to confirm.';
  };
  root.addEventListener('focusin',e=>{
    if(e.target.matches('button')&&!e.target.classList.contains('sel'))select(e.target);
  });
  const button=(parent,name,fn,cls)=>{
    const b=add(parent,'button',name,cls);
    b.onclick=fn;
    return b;
  };
  const exit=()=>$('.close').click();
  function show(restore=false){
    page='Paused';root.dataset.view='home';
    home.hidden=false;
    pages.hidden=back.hidden=true;
    $('#pauseTitle').textContent=page;
    $('#mapOpen').disabled=game.mission();
    $('#mapOpen').textContent=game.mission()?'Map unavailable in mission':'City Map';
    $('#hints').textContent=game.pad.active?'✕ Select    ○ Resume':document.body.classList.contains('touch')?'Tap an option':'↑ ↓ Move     Enter Select     H Resume';
    select(restore?previous:$('.close'));
  }
  for(const [id,name] of [['settings','Settings'],['controls','Controls'],['guide','Hero Guide']]){
    const b=$('#'+id+'Open');
    b.onclick=()=>{
      previous=b;special=false;
      page=name;
      device=game.pad.active?1:0;
      home.hidden=true;
      pages.hidden=back.hidden=false;
      $('#pauseTitle').textContent=name;
      tab=id==='guide'?game.hero():active[name]||Object.keys(id==='settings'?categories:guide)[0];
      render();
    };
  }
  for(const [id,target] of [['map','bMap'],['missions','bMission']]){
    $('#'+id+'Open').onclick=()=>{game.leave();document.getElementById(target).click()};
  }
  back.onclick=()=>show(true);
  function value(id){
    if(id==='qual'&&game.automatic())return 'Auto';
    if(id==='evs')return $('#evn').textContent;
    if(id==='music'||id==='suit'||id==='hTime'){
      const s=$(id==='hTime'?'#hTime':'.'+id).textContent.split(': ').pop();
      return s.charAt(0).toUpperCase()+s.slice(1);
    }
    return $('#'+id).selectedOptions[0].textContent;
  }
  function change(id,d){
    if(id==='music')game.music(d);
    else if(id==='suit')$('.suit').click();
    else if(id==='hTime')game.travelTime(d);
    else{
      const el=$('#'+id);
      if(id==='evs')el[d>0?'stepUp':'stepDown']();
      else{
        const current=id==='qual'&&game.automatic()?0:el.selectedIndex;
        const next=(current+d+el.length)%el.length;
        if(id==='qual'&&next===0){game.autoQuality();refresh();return}
        el.selectedIndex=next;
      }
      el.dispatchEvent(new Event(id==='evs'?'input':'change'));
    }
    refresh();
  }
  function refresh(){
    for(const el of detail.querySelectorAll('[data-value]'))el.textContent=value(el.dataset.value);
  }
  function settings(){
    for(const [name,id,tip] of categories[tab]){
      const row=button(detail,null,e=>row.adjust(e.target.closest('.minus')?-1:1),'setting');
      add(row,'span',id==='hTime'&&game.realm()?$('#hTime').textContent.split(':')[0]:name);
      row.adjust=d=>change(id,d);
      row.dataset.tip=tip;
      if((id==='cycle'&&game.realm())||(id==='hTime'&&game.fixed())){
        row.disabled=true;
        add(row,'span',id==='cycle'?'City only':'Story locked');
        continue;
      }
      const control=add(row,'span',null,'value');
      add(control,'i','‹','minus');
      add(control,'b',value(id)).dataset.value=id;
      add(control,'i','›');
      row.setAttribute('aria-describedby','settingTip');
    }
    helpText=add(detail,'p',null,'tip');
    helpText.id='settingTip';
    helpText.setAttribute('aria-live','polite');
    if(tab==='Display')add(detail,'p',$('#fps').textContent,'status');
    if(tab==='Controller'){
      add(detail,'p',game.pad.on?'Controller connected':'Pair a controller and press a button to connect.','status');
      button(detail,'Test controller',()=>{page='Controls';device=1;tab='Movement';$('#pauseTitle').textContent=page;render()});
    }
  }
  function reference(){
    const hero=page==='Hero Guide'?game.heroes[tab]:null;
    const toggle=add(detail,'div',null,'device');
    ['Keyboard & Mouse','Controller'].forEach((label,i)=>{
      const b=button(toggle,label,()=>{device=i;render()});
      b.setAttribute('aria-pressed',i===device);
    });
    if(hero){
      const groups=add(detail,'div',null,'device modes');
      ['Basics','Special Powers'].forEach((title,i)=>{
        const b=button(groups,title,()=>{special=!!i;render();select(list(detail)[2+i])});
        b.setAttribute('aria-pressed',!!i===special);
      });
      add(detail,'p',hero.line,'status');
    }
    const rows=add(detail,'div');
    const entry=(action,key,index)=>{
      if(!key)return;
      const r=add(rows,'div',null,'binding');
      add(r,'span',action);
      const k=add(r,'b',key);
      if(device&&index!=null)k.dataset.b=index;
    };
    if(hero){
      for(const [key,action,custom] of hero.keys.filter(([id])=>/^s[1-4]$/.test(id)===special))entry(action,(custom||game.bindings()[key])?.[device]);
    }else{
      for(const row of guide[tab])entry(row[0],row[1+device],row[3]);
      add(detail,'p',tips[tab],'tip');
      if(device){
        const test=add(detail,'div',null,'tester');
        for(const [i,n] of ['✕','○','□','△','L1','R1','L2','R2','Share','Options','L3','R3','↑','↓','←','→',null,'Pad'].entries())
          if(n)add(test,'span',n).dataset.b=i;
        add(detail,'small',$('#padState').textContent,'connection');
      }
    }
  }
  function render(){
    root.dataset.view=page==='Settings'?'settings':'reference';
    nav.replaceChildren();detail.replaceChildren();
    const groups=page==='Settings'?categories:page==='Controls'?guide:game.heroes;
    for(const [key,item] of Object.entries(groups)){
      const b=button(nav,item.name||key,()=>{tab=active[page]=key;render()});
      if(key===tab)b.setAttribute('aria-current','true');
    }
    if(page==='Settings'){
      settings();
      const restore=button(detail,'Restore defaults',()=>{
        if(restore.textContent==='Restore defaults'){
          restore.textContent='Confirm reset of '+tab;
          restore.onblur=()=>restore.textContent='Restore defaults';
          return;
        }
        const defaults={evs:2,cycle:36,effects:2,o_look:1,o_flip:0,o_home:1,o_arrows:1,o_rumble:1};
        for(const [,id] of categories[tab]){
          if(id==='qual')game.autoQuality();
          else if(id==='music')game.resetMusic();
          else if(id==='suit')game.resetSuit();
          else if(id in defaults){
            const el=$('#'+id);
            el.value=defaults[id];
            el.dispatchEvent(new Event(id==='evs'?'input':'change'));
          }
        }
        render();
      },'restore');
    }else reference();
    $('#hints').textContent=document.body.classList.contains('touch')?'':game.pad.active?
      'L1 / R1 Browse    ← → Adjust    ○ Back':'Q / E Browse    ← → Adjust    Esc Back';
    select(list(detail)[device&&page!=='Settings'?1:0]);
    root.scrollTop=0;
  }
  root.navigate=d=>{
    const el=$('.sel'),main=page==='Paused';
    if(d==='back')return main?exit():show(true);
    if(d==='ok')return el?.click();
    if(!main&&(d==='prev'||d==='next')){
      const tabs=list(nav),n=tabs.length;
      return tabs[(tabs.indexOf($('[aria-current]'))+(d==='next'?1:-1)+n)%n].click();
    }
    if(d==='l'||d==='r'){
      if(el?.adjust)return el.adjust(d==='l'?-1:1);
      if(el?.closest('.modes'))return list(detail)[special?2:3].click();
      if(!main&&page!=='Settings'){device=1-device;render()}
      return;
    }
    const buttons=list(main?home:pages), n=buttons.length;
    select(buttons[(buttons.indexOf(el)+(d==='u'?-1:1)+n)%n]);
  };
  root.highlight=(buttons,axes)=>{
    if(page!=='Controls'||!device)return;
    for(const e of detail.querySelectorAll('[data-b]')){
      const k=e.dataset.b;
      e.classList.toggle('lit',k==='left'?Math.hypot(...axes.slice(0,2))>.3:k==='right'?Math.hypot(...axes.slice(2,4))>.3:k.split(' ').some(i=>buttons[i]));
    }
  };
  function key(e){
    const d={ArrowUp:'u',ArrowDown:'d',ArrowLeft:'l',ArrowRight:'r',Escape:'back',KeyQ:'prev',KeyE:'next'}[e.code];
    if(!d)return false;
    if(!e.repeat||d!=='back')root.navigate(d);
    return true;
  }
  new MutationObserver(()=>{
    const info=$('.connection');
    if(info)info.textContent=$('#padState').textContent;
    if(!game.pad.on)for(const k of detail.querySelectorAll('.lit'))k.classList.remove('lit');
  }).observe($('#padState'),{childList:true});
  return {show,key,refresh};
}
