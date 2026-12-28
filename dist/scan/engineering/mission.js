const Mission = (() => {
  const get=id=>document.getElementById(id);
  const paths={
    medal:'M8 10 4 2h6l2 4 2-4h6l-4 8 M12 9a6 6 0 1 0 .01 0 M10 15l1.5 1.5L15 13',
    close:'M6 6l12 12M18 6 6 18',
    more:'M4 12h.1M12 12h.1M20 12h.1',
    reset:'M12 2v5m0 10v5M2 12h5m10 0h5M12 4a8 8 0 1 1-.01 0',
    move:'M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3',
    rotate:'M3 11a9 5 0 1 1 9 6H6m3-3-3 3 3 3',
    replay:'M4 10a8 8 0 1 1 2 8M4 4v6h6',
    book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    arrow:'M4 12h16m-6-6 6 6-6 6',
    lift:'M3 19h18M6 15V4l-4 4m4-4 4 4m8 7V4l-4 4m4-4 4 4',
    layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    scan:'M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5M2 12h20',
    wave:'M2 12h5l3-9 4 18 3-9h5',
    check:'M4 12l5 5L20 6'
  };
  const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(name==='more'?3.5:1.8)+'"><path d="'+paths[name]+'"/></svg>';
  for(const button of document.querySelectorAll('[data-icon]')) button.insertAdjacentHTML('afterbegin',icon(button.dataset.icon));
  const panel=get('utilities');
  get('toolsBtn').onclick=()=>panel.showModal();
  panel.onclick=e=>{if(e.target===panel || e.target.closest('button'))panel.close()};
  get('restart').onclick=()=>location.reload();
  let orbit,config,heading,timer;
  const sheet=get('hudSheet'),body=get('stepBody'),next=get('nextBtn');
  const effects=new Map();
  function init(ctrl,cfg,title){
    if(['04','08'].includes(cfg.id)){
      for(const key of ['correct','incorrect']) effects.set(key,new Audio('../'+key+'.wav?v=fx2'));
    }
    orbit=ctrl; config=cfg; heading=title;
    get('toolTitle').textContent=title;
  }
  function show(step,n,total,title,label,action,glyph='arrow',detail){
    get('toggleArms')?.remove();
    get('prompt').removeAttribute('class');
    body.dataset.step=step;
    get('toolText').textContent=detail||config.steps[step].desc;
    get('progress').textContent=n+' / '+total;
    get('station').textContent=heading;
    get('bar').style.width=n/total*100+'%';
    get('prompt').textContent=title;
    get('interaction').replaceChildren();
    next.hidden=!label;
    next.disabled=false;
    next.innerHTML=label?icon(glyph)+'<span>'+label+'</span>':'';
    next.onclick=action;
    sheet.scrollTop=0;
    requestAnimationFrame(()=>orbit.fitView());
  }
  function slider(id,min,max,value,update){
    const range=document.createElement('input');
    range.type='range';range.id=id;range.min=min;range.max=max;range.value=value;
    range.setAttribute('aria-labelledby','prompt');
    range.oninput=()=>update(Number(range.value));
    get('interaction').append(range);
  }
  function choose(options,answer){
    for(const [id,label,val] of options){
      const b=document.createElement('button');
      b.type='button';b.id=id;b.textContent=label;b.onclick=()=>answer(val);
      get('interaction').append(b);
    }
  }
  function enablePhoto(renderer,scene,camera,canvas){
    const shutter=get('exhibitPhoto');
    // Copy the WebGL frame before the browser clears the drawing buffer.
    function draw(ctx,w,h){
      renderer.render(scene,camera);
      ctx.drawImage(canvas,0,0,w,h);
    }
    const toast=get('complete');
    function done(error){
      shutter.disabled=false;
      document.body.classList.remove('taking-photo');
      if(error){
        clearTimeout(timer);
        toast.textContent=error;
        toast.hidden=false;
        timer=setTimeout(()=>toast.hidden=true,3500);
      }
    }
    shutter.onclick=()=>{
      if(shutter.disabled)return;
      toast.hidden=true;
      shutter.disabled=true;
      document.body.classList.add('taking-photo');
      if(!parent.engineerSession?.takeExhibitPhoto(window,draw,done)){
        done('相機尚未就緒，請再拍一次');
      }
    };
    window.addEventListener('pagehide',()=>parent.engineerSession?.resetExhibitPhoto(window));
    shutter.hidden=false;
  }
  function finish(message){
    body.dataset.step=3;
    get("toolText").textContent=config.steps[3].desc;
    THSRWebAR.unlockStamp(config.id);
    sheet.classList.add('photo-hidden');
    sheet.inert=true;
    document.body.classList.add('finished');
    const toast=get('complete');
    toast.innerHTML=icon('medal')+'<span></span>';
    toast.lastChild.textContent=message;
    toast.hidden=false;
    clearTimeout(timer);
    timer=setTimeout(()=>toast.hidden=true,3200);
    orbit.fitView();
  }
  function feedback(correct){
    const key=correct?'correct':'incorrect';
    const prompt=get('prompt');
    prompt.className=key;
    prompt.insertAdjacentHTML('afterbegin',icon(correct?'check':'close'));
    for(const audio of effects.values()) audio.pause();
    const effect=effects.get(key);
    if(!effect)return;
    effect.currentTime=0;
    effect.play().catch(()=>THSRWebAR.playSound(correct?'click':'alert'));
  }
  return {init,show,enablePhoto,slider,choose,finish,icon,feedback};
})();
