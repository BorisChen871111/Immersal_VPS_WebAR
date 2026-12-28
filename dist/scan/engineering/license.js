import {bindPhotoSave} from '../save-photo.js?v=1';
const navy='#123544', orange='#c6460d', cream='#fffaf3';

// Draw the printable card at double resolution, independently of the phone viewport.
function draw(canvas,name,photo){
  const c=canvas.getContext('2d');
  c.setTransform(2,0,0,2,0,0);
  function rect(x,y,w,h,color,r=0){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function path(d,color){c.fillStyle=color;c.fill(new Path2D(d))}
  function text(str,x,y,size,color,width,bold=false){
    c.font=(bold?'bold ':'')+size+'px Huninn,system-ui,sans-serif';
    c.fillStyle=color;c.fillText(str,x,y,width);
  }
  rect(0,0,1080,704,cream);
  rect(0,0,1080,120,navy);
  path('M0 120H1080V130H0Z M987 0H1030L958 120H915Z M1046 0H1080V120H974Z','#f97928');
  text('高鐵小小工程師執照',44,80,56,'white',655,true);
  text('JUNIOR RAIL',707,55,26,'#ffbe85',197,true);
  text('ENGINEER',707,88,26,'white',197,true);
  rect(44,166,248,308,'#dce7e6',18);
  c.save();c.clip();
  if(photo)c.drawImage(photo,44,166,248,308);
  else{
    rect(115,225,106,106,'#94abae',53);
    rect(58,346,220,220,'#94abae',110);
    text('證件照',114,420,34,navy,110);
  }
  c.restore();
  text('工程師姓名    /    NAME',340,204,26,orange,500);
  text(name||'你的名字',336,296,72,name?navy:'#82989b',696,true);
  rect(340,324,694,2,'#c1d1cf');
  text('發照日期    /    ISSUED',340,382,25,orange,330);
  const date=new Date();
  text([date.getFullYear(),date.getMonth()+1,date.getDate()].map(v=>String(v).padStart(2,'0')).join(' . '),340,437,36,navy,305,true);
  text('全站認證    /    7 STOPS',694,382,25,orange,340);
  rect(710,420,300,4,orange);
  for(let i=0;i<7;i++){
    const x=710+i*50;
    rect(x-17,405,34,34,orange,17);
    c.save();c.translate(x,422);path('M-11 0L-8 -3L-3 2L7 -8L11 -5L-3 9Z','white');c.restore();
  }
  // Mountains, a streamlined train and the track along the ticket edge.
  path('M0 482L177 555L365 489L435 522L580 477L756 538L960 468L1080 500V630H0Z','#dde9e6');
  path('M0 557L155 504L360 582L568 521L714 551L965 492L1080 553V632H0Z','#adc8c8');
  path('M1080 516H439Q350 516 294 546L134 579Q81 590 94 607Q102 616 169 617H1080Z','white');
  path('M310 546Q375 516 444 522L415 543L288 556Z',navy);
  for(let i=0;i<13;i++)rect(485+i*48,534,29,22,navy,6);
  path('M94 607Q218 612 343 581Q400 565 490 565H1080V589H490Q431 589 340 604Q185 628 94 607Z','#f86c19');
  path('M166 617Q375 608 445 596H1080V623H226Z',navy);
  rect(0,628,1080,76,navy);
  text('台灣高鐵探索館   /   參觀紀念',44,678,29,'white',590);
  text('THSR     •     07 / 07',737,678,28,'#ffbe85',294,true);
}

// Keep only the finished PNG, scoped to this site's installation.
function storedCard(blob){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('thsr-license:'+new URL('.',location.href).pathname,1);
    request.onupgradeneeded=()=>request.result.createObjectStore('cards');
    request.onerror=request.onblocked=()=>reject();
    request.onsuccess=()=>{
      const db=request.result;
      try{
        const tx=db.transaction('cards',blob?'readwrite':'readonly');
        const store=tx.objectStore('cards');
        const op=blob?store.put(blob,'issued'):store.get('issued');
        tx.oncomplete=()=>resolve(op.result);
        tx.onabort=()=>reject(tx.error);
      }catch(e){reject(e)}
      finally{db.close()}
    };
  });
}

let dialog;
export function openLicense(){
  if(!dialog) dialog=createDialog();
  if(!dialog.open) dialog.showModal();
}
function createDialog(){
  const modal=document.createElement('dialog');
  modal.id='license';
  modal.setAttribute('aria-labelledby','licenseTitle');
  modal.innerHTML=`
    <div class="licenseHeader"><h2 id="licenseTitle">讀取執照中…</h2>
      <button type="button" class="close" aria-label="關閉">×</button></div>
    <canvas hidden width="2160" height="1408" aria-label="執照預覽"></canvas>
    <form hidden>
      <label>姓名<input name="holder" maxlength="16" placeholder="輸入你的名字" required autocomplete="off"></label>
      <label>證件照<input type="file" accept="image/*" required></label>
      <div class="processing" role="status" hidden><span></span><progress aria-label="照片處理進度"></progress></div>
      <button type="submit">送出並製作執照</button>
    </form>
    <div class="result" hidden>
      <img alt="專屬高鐵小小工程師執照">
      <button type="button" class="savePhoto">儲存至相簿</button>
    </div>
    <p role="alert"></p>`;
  document.body.append(modal);
  const get=s=>modal.querySelector(s);
  const canvas=get('canvas'),form=get('form'),holder=get('[name=holder]'),file=get('[type=file]');
  const error=get('[role=alert]'),submit=get('[type=submit]'),result=get('.result');
  let photo, revision=0;
  const processing=get('.processing');
  function status(message){
    processing.hidden=!message;
    get('.processing span').textContent=message||'';
    form.setAttribute('aria-busy',String(!!message));
  }
  const preview=()=>draw(canvas,holder.value.trim(),photo);
  get('.close').onclick=()=>modal.close();
  holder.oninput=()=>{error.textContent='';preview()};
  file.onchange=async()=>{
    const current=++revision, source=file.files[0];
    photo=null;error.textContent='';preview();
    submit.disabled=!!source;
    status(source?'正在讀取證件照…':'');
    if(!source)return;
    const img=new Image();
    img.src=URL.createObjectURL(source);
    try{
      await img.decode();
      if(current!==revision)return;
      status('正在裁切證件照…');
      const crop=document.createElement('canvas');
      crop.width=496;crop.height=616;
      const scale=Math.max(crop.width/img.naturalWidth,crop.height/img.naturalHeight);
      const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
      crop.getContext('2d').drawImage(img,(496-w)/2,(616-h)/2,w,h);
      photo=crop;preview();
    }catch{
      if(current===revision){file.value='';error.textContent='無法讀取照片，請改選 JPG 或 PNG。'}
    }finally{
      URL.revokeObjectURL(img.src);
      if(current===revision){submit.disabled=false;status()}
    }
  };
  function showCard(blob){
    error.textContent='';
    const url=URL.createObjectURL(blob);
    get('img').src=url;
    bindPhotoSave(get('.savePhoto'),blob,url,'高鐵小小工程師執照.png');
    canvas.hidden=form.hidden=true;
    form.reset();
    photo=null;
    canvas.width=0;
    result.hidden=false;
    get('h2').textContent='你的專屬執照';
    modal.scrollTop=0;
  }
  form.onsubmit=event=>{
    event.preventDefault();
    if(!holder.value.trim()){error.textContent='請輸入名字';holder.focus();return}
    if(!photo||submit.disabled)return;
    preview();
    submit.disabled=file.disabled=holder.disabled=true;
    status('正在製作執照…');
    canvas.toBlob(blob=>{
      status();
      submit.disabled=file.disabled=holder.disabled=false;
      if(!blob){error.textContent='製作失敗，請再試一次。';return}
      showCard(blob);
      storedCard(blob).catch(()=>{
        error.textContent='此瀏覽器無法保留執照，請先儲存至相簿。';
      });
    },'image/png');
  };
  storedCard().catch(()=>null).then(blob=>{
    if(blob instanceof Blob && blob.type==='image/png')return showCard(blob);
    get('h2').textContent='集滿七章！製作你的執照';
    canvas.hidden=form.hidden=false;
    preview();
  });
  return modal;
}
