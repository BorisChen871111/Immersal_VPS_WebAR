window.__FALLBACK_CFG = {"id":"04","title":"花魁車的測量臂｜台灣高鐵探索館 WebAR","header":"台灣高鐵探索館｜花魁車 WebAR","footerNote":"0系花魁車實車現典藏展示於高鐵台南站前「花魁車地景公園」","assets":{"models":{"train":"assets/models/oiran_train.glb","feelers":"assets/models/feeler_arms.glb"},"textures":{"anchorRing":"assets/textures/ar_anchor_ring.png"},"audio":{"click":"assets/audio/click.wav","alert":"assets/audio/alert.wav","success":"assets/audio/success.wav"}},"tabs":["01 花魁車","02 雙層光罩","03 沿線巡檢","04 結語護照"],"steps":[{"eyebrow":"STEP 01 / 認識 0 系花魁車","title":"車身外圍的放射狀「髮簪」測量臂","desc":"台灣高鐵通車營運前，花魁車由機關車牽引沿線巡檢，利用車外放射狀接觸式探針與超音波裝置確認路線淨空。"},{"eyebrow":"STEP 02 / 空間淨空原理","title":"車輛限界（藍）vs. 建築限界（橘）","desc":"藍罩為列車動態晃動空間；外圈橘網為「建築限界」，兩者之間保留安全淨空裕度，固定設施嚴禁侵入橘網。"},{"eyebrow":"STEP 03 / 沿線限界巡檢任務","title":"沿線設施淨空判斷","desc":"旋轉觀察 3D 空間，判斷沿線設施是否侵入橘色建築限界光罩。"},{"eyebrow":"STEP 04 / 巡檢任務完成","title":"已解鎖「限界巡檢員」認證章！","desc":"軌道暢通還不夠，花魁車確保了列車周圍不受侵入的安全空間。"}],"quizCases":[{"name":"情境 1/3：月台邊緣","answer":"safe","desc":"觀察右側月台與橘色建築限界光罩之間是否有安全淨空？","okMsg":"判斷正確！月台邊緣位於橘色建築限界之外，保留完整安全裕度。","badMsg":"再看一次：右側月台並沒有碰到橘色建築限界網格，淨空是足夠的。"},{"name":"情境 2/3：橋梁側牆","answer":"check","desc":"觀察右側橋梁側牆是否已侵入橘色建築限界網格？","okMsg":"判斷正確！橋梁側牆已跨入橘色光罩並觸動右側探針警報，必須量測調整。","badMsg":"注意看！橋梁側牆已經切入橘色建築限界光罩（右側探針亮紅燈），需要再確認。"},{"name":"情境 3/3：隧道拱壁","answer":"check","desc":"觀察上方與兩側隧道內壁與橘色建築限界光罩的距離？","okMsg":"判斷正確！隧道斷面過窄侵入橘色建築限界，多支探針觸發警示！","badMsg":"注意看！隧道拱壁已落入橘色建築限界網格內，列車高速通過會有風險。"}]};
// js/scene.js — 04 花魁車的測量臂
(async function(){
  const cfg = await THSRWebAR.loadConfig('config/content.json', window.__FALLBACK_CFG || {});
  THSRWebAR.initCommonUI();
  THSRWebAR.preloadAudio(cfg.assets && cfg.assets.audio);
  if(cfg.title) document.getElementById('pageTitle').textContent = cfg.title;
  if(cfg.header) document.getElementById('brandHeader').textContent = cfg.header;
  if(cfg.footerNote) document.getElementById('footerNote').textContent = cfg.footerNote;

  const canvas = document.getElementById('arCanvas');
  const renderer = createDisplay(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  THSRWebAR.setupStudioScene(renderer, scene);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  const orbit = THSRWebAR.createOrbitController(canvas, camera, new THREE.Vector3(0, 1.1, 0), { radius: 8.2, theta: 0.62, phi: 1.16 });

  const anchorGroup = new THREE.Group();
  scene.add(anchorGroup);
  orbit.setAnchorGroup(anchorGroup);
  THSRWebAR.initCommonUI(orbit);

  const ringTex = await THSRWebAR.loadTexture(cfg.assets.textures.anchorRing);
  const ringPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.9, 4.9),
    ringTex ? new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0.34, depthWrite: false })
            : new THREE.MeshBasicMaterial({ color: 0xef7625, wireframe: true, transparent: true, opacity: 0.22 })
  );
  ringPlane.rotation.x = -Math.PI / 2;
  ringPlane.position.z=2.65;
  anchorGroup.add(ringPlane);

  // Rails & Sleepers
  const railMat = new THREE.MeshStandardMaterial({ color: 0x566c73, metalness: 0.45, roughness: 0.45 });
  [-0.36625, 0.36625].forEach(rx => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.10, 13.9), railMat);
    rail.position.set(rx, 0.07, 0);
    anchorGroup.add(rail);
  });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x73848a, roughness: 0.85 });
  for(let z = -6.8; z <= 6.81; z += 0.34){
    const sl = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.045, 0.12), sleeperMat);
    sl.position.set(0, 0.0225, z);
    anchorGroup.add(sl);
  }

  function buildFallbackTrain(){
    const g = new THREE.Group();
    const wm = new THREE.MeshStandardMaterial({ color: 0xd9e0e3, roughness: 0.48, metalness: 0.10 });
    const bm = new THREE.MeshStandardMaterial({ color: 0x0f4f8e, roughness: 0.42, metalness: 0.16 });
    const sm = new THREE.MeshStandardMaterial({ color: 0xaeb8bd, roughness: 0.35, metalness: 0.50 });
    const gm = new THREE.MeshStandardMaterial({ color: 0x182d36, roughness: 0.22, metalness: 0.45 });
    const km = new THREE.MeshStandardMaterial({ color: 0x243840, roughness: 0.45, metalness: 0.45 });
    const hm = new THREE.MeshStandardMaterial({ color: 0xfff0b5, emissive: 0x8a6d20 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.66, 4.5), wm); body.position.set(0, 1.20, -0.45);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 4.5, 24, 1, false, 0, Math.PI), wm);
    roof.rotation.z = Math.PI/2; roof.rotation.y = Math.PI/2; roof.position.set(0, 1.52, -0.45);
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.42, 4.52), bm); winBand.position.set(0, 1.25, -0.45);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.36, 4.52), bm); skirt.position.set(0, 0.66, -0.45);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.84, 24, 16), wm); nose.scale.set(1, 0.88, 1.72); nose.position.set(0, 1.12, 1.78);
    const nBand = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 14), bm); nBand.scale.set(1, 0.40, 1.68); nBand.position.set(0, 1.10, 1.78);
    const nSkirt = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 14), bm); nSkirt.scale.set(1, 0.42, 1.64); nSkirt.position.set(0, 0.68, 1.76);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), wm); tip.position.set(0, 0.80, 3.16);
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.30, 0.66), gm); ws.rotation.x = 0.46; ws.position.set(0, 1.50, 2.28);
    g.add(body, roof, winBand, skirt, nose, nBand, nSkirt, tip, ws);
    [-0.46, 0.46].forEach(hx=>{
      const bez = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 18), sm); bez.rotation.x = Math.PI/2; bez.position.set(hx, 1.03, 2.82);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), hm); hl.position.set(hx, 1.03, 2.88);
      g.add(bez, hl);
    });
    [-2.1, -1.3, -0.5, 0.3, 1.1].forEach(wz=>{ const win = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.28, 0.50), gm); win.position.set(0, 1.26, wz); g.add(win); });
    [-1.6, 0.2].forEach(az=>{ const ac = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.12, 0.72), sm); ac.position.set(0, 1.92, az); g.add(ac); });
    [-1.75, 1.05].forEach(bz=>{
      const bf = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.20, 0.96), km); bf.position.set(0, 0.32, bz); g.add(bf);
      [-0.3, 0.3].forEach(wz=>{ const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.18, 16), km); ax.rotation.z = Math.PI/2; ax.position.set(0, 0.25, bz+wz); g.add(ax); });
    });
    return g;
  }
  function buildFallbackFeelers(){
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xef7625, emissive: 0x381200, roughness: 0.45 });
    const collar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 0.28), new THREE.MeshStandardMaterial({ color: 0xc95a16, roughness: 0.5 }));
    collar.position.set(0, 1.72, 0.85);
    g.add(collar);
    [-115, -92, -68, -45, -22, 0, 22, 45, 68, 92, 115].forEach(deg=>{
      const rad = THREE.MathUtils.degToRad(deg);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.72, 10), mat);
      rod.name = `FeelerRod_${deg}`;
      rod.position.set(Math.sin(rad)*1.24, 1.18+Math.cos(rad)*1.24, 0.85);
      rod.rotation.z = -rad;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), mat);
      tip.name='FeelerTip_'+deg; tip.position.set(Math.sin(rad)*1.60, 1.18+Math.cos(rad)*1.60, 0.85);
      g.add(rod, tip);
    });
    return g;
  }

  const trainRes = await THSRWebAR.loadGLBModel(cfg.assets.models.train, buildFallbackTrain);
  const feelersRes = await THSRWebAR.loadGLBModel(cfg.assets.models.feelers, buildFallbackFeelers);
  // The GLB's X axis points to the nose. Preserve its proportions and local animation tracks.
  const train = trainRes.group;
  const imported = trainRes.source === 'glb';
  const armZ=imported ? 2.65 : .85, armY=1.20;
  if(imported){
    train.rotation.y=-Math.PI/2;
    train.scale.setScalar(.5);
    train.position.set(0,.12,0);
  }
  anchorGroup.add(train,feelersRes.group);
  const originalFrame=feelersRes.group.getObjectByName('SensorMountFrame');
  if(originalFrame)originalFrame.visible=false;
  // Section sampled at local X=5.30, from the roof crown to the lower sidewall.
  const contour=[.9075,.9092,.9178,.9309,.9478,.9652,.9833,1.0011,1.0042,.9954,.9665,.917,.8711,.8338,.8096,.7887,.7746,.7668,.7609,.7648,.7746,.7908,.8141,.8397,.8738];
  const mountR={0:.9075,22:.9548,45:.9954,68:.8227,92:.7617,115:.8397};
  const frameGroup=new THREE.Group();
  frameGroup.name='MeasurementFrame';
  anchorGroup.add(frameGroup);
  const railMetal=new THREE.MeshStandardMaterial({color:0x465966,metalness:.43,roughness:.46});
  const socketMaterial=new THREE.MeshStandardMaterial({color:0xf3872b,metalness:.32,roughness:.43});
  const axis=new THREE.Vector3(0,1,0);
  function at(deg,dist){
    const a=deg*Math.PI/180;
    return new THREE.Vector3(Math.sin(a)*dist,armY+Math.cos(a)*dist,armZ);
  }
  if(imported){
    const rib=new THREE.BoxGeometry(.044,1,.108);
    for(let deg=-115;deg<115;deg+=5){
      const p=at(deg,contour[Math.abs(deg)/5]+.022), q=at(deg+5,contour[Math.abs(deg+5)/5]+.022);
      const link=new THREE.Mesh(rib,railMetal);
      link.position.copy(p).lerp(q,.5);link.scale.y=p.distanceTo(q)+.009;
      link.quaternion.setFromUnitVectors(axis,q.sub(p).normalize());
      frameGroup.add(link);
    }
  }
  const feelerRods=[];
  const socketGeo=new THREE.CylinderGeometry(.038,.056,.078,12);
  feelersRes.group.traverse(obj=>{
    if(!obj.isMesh||!obj.name.startsWith('FeelerRod_'))return;
    const deg=Number(obj.name.split('_')[1]);
    const tip=feelersRes.group.getObjectByName('FeelerTip_'+deg);
    const rad=deg*Math.PI/180,dir=new THREE.Vector3(Math.sin(rad),Math.cos(rad),0);
    const surface=imported ? mountR[Math.abs(deg)] : .88;
    const socket=new THREE.Mesh(socketGeo,socketMaterial);
    socket.position.copy(at(deg,surface+.054));
    socket.rotation.z=-rad;
    frameGroup.add(socket);
    obj.material=obj.material.clone();
    obj.rotation.z=-rad;
    if(tip)tip.material=obj.material;
    const rest=surface+.076;
    const f={mesh:obj,deg,tip,dir,base:at(deg,rest),travel:1.535-rest};
    feelerRods.push(f);
  });
  let extension=1;
  function poseArms(amount){
    for(const f of feelerRods){
      const length=.064+(f.travel-.064)*amount;
      f.mesh.scale.y=length/.72;
      f.mesh.position.copy(f.base).addScaledVector(f.dir,length*.5);
      if(f.tip)f.tip.position.copy(f.base).addScaledVector(f.dir,length);
    }
  }
  poseArms(1);

  const envelopeGroup = new THREE.Group();
  envelopeGroup.position.set(0, armY, 0);
  anchorGroup.add(envelopeGroup);

  const innerShell = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.18, 12.98, 32, 1, true, -Math.PI*0.72, Math.PI*1.44),
    new THREE.MeshBasicMaterial({ color: 0x36b2c4, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
  );
  innerShell.rotation.x = -Math.PI / 2;
  envelopeGroup.add(innerShell);

  const outerWireMat = new THREE.MeshBasicMaterial({ color: 0xef7625, wireframe: true, transparent: true, opacity: 0.42 });
  const outerWire = new THREE.Mesh(
    new THREE.CylinderGeometry(1.56, 1.56, 13.02, 28, 14, true, -Math.PI*0.74, Math.PI*1.48),
    outerWireMat
  );
  outerWire.rotation.x = -Math.PI / 2;
  envelopeGroup.add(outerWire);

  const obstacleGroup = new THREE.Group();
  anchorGroup.add(obstacleGroup);
  const platformMesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.95, 2.4), new THREE.MeshStandardMaterial({ color: 0x267488, transparent: true, opacity: 0.85 }));
  platformMesh.position.set(2.15, 0.48, armZ);
  const bridgeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.85, 2.4), new THREE.MeshStandardMaterial({ color: 0xdc3b2b, emissive: 0x440d06, transparent: true, opacity: 0.88 }));
  bridgeMesh.position.set(1.62, 0.92, armZ);
  const tunnelMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.36, 1.36, 2.4, 28, 1, true, -Math.PI*0.68, Math.PI*1.36),
    new THREE.MeshStandardMaterial({ color: 0xdc3b2b, emissive: 0x380a05, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  tunnelMesh.rotation.x = -Math.PI / 2; tunnelMesh.position.set(0, armY, armZ);
  obstacleGroup.add(platformMesh, bridgeMesh, tunnelMesh);

  const stepBar = document.getElementById('stepDots');
  stepBar.innerHTML = cfg.tabs.map((label, idx)=>`<button class="step-tab step-dot ${idx===0?'active':''}" data-step="${idx}" type="button" aria-label="${label}" title="${label}"></button>`).join('');

  let currentStep = 0, armExpanded = true, envelopeMode = 'both', quizIndex = 0, quizAnswered = false, quizScore = 0, lastCorrect = false;

  function updateVisibility(){
    envelopeGroup.visible = (currentStep === 1 || currentStep === 2);
    innerShell.visible = (currentStep === 1 || currentStep === 2);
    outerWire.visible = (currentStep === 2) || (currentStep === 1 && envelopeMode === 'both');
    obstacleGroup.visible = (currentStep === 2);
    platformMesh.visible = (currentStep === 2 && quizIndex === 0);
    bridgeMesh.visible = (currentStep === 2 && quizIndex === 1);
    tunnelMesh.visible = (currentStep === 2 && quizIndex === 2);

    feelerRods.forEach(f => {
      const end=at(f.deg,1.535);
      const isRight = end.x+.052>=1.295 && end.y<=1.9;
      const isUpperOrSide = Math.abs(f.deg) < 105;
      const hit = (currentStep === 2) && ((quizIndex === 1 && isRight) || (quizIndex === 2 && isUpperOrSide));
      f.mesh.material.color.setHex(hit ? 0xff2e1f : 0xef7625);
      f.mesh.material.emissive.setHex(hit ? 0x881100 : 0x381200);
    });
  }

  function renderStep(step){
    const stepBody = document.getElementById('stepBody');
    const changed = stepBody.dataset.step !== String(step);
    stepBody.dataset.focus='train';
    stepBody.dataset.step = String(step);
    stepBody.classList.toggle('quiz',cfg.id==='04' && step===2);
    if(changed) stepBody.scrollTop=0;
    currentStep = step;
    document.getElementById('nextBtn').disabled=false;
    document.querySelectorAll('.step-tab').forEach((b, i)=>{ b.classList.toggle('active', i===step); b.classList.toggle('done', i<step); b.setAttribute('aria-current',i===step?'step':'false'); });
    document.getElementById('prevBtn').hidden = (step === 0);
    const nextBtn = document.getElementById('nextBtn');
    nextBtn.disabled = false;
    const body = document.getElementById('stepBody');
    const st = cfg.steps[step];
    requestAnimationFrame(()=>orbit.fitView());

    if(step === 0){
      function viewTrain(detail){
        stepBody.dataset.focus=detail?'arms':'train';
        if(detail)orbit.setView(4.35,.46,1.23,new THREE.Vector3(0,1.42,armZ));
        else orbit.setView(10.6,window.innerWidth/window.innerHeight<.9 ? .39 : .77,window.innerWidth/window.innerHeight<.9?1.015:1.21,new THREE.Vector3(0,1.11,.20));
        orbit.resetPosition();
        document.getElementById('focusArmBtn').textContent=detail?'看整輛車':'測量臂特寫';
        document.getElementById('focusArmBtn').classList.toggle('active',detail);
      }
      body.innerHTML = `
        <div class="card-head"><span class="card-eyebrow">${st.eyebrow.replace(/^STEP [0-9]+ \/ /,'')}</span></div>
        <h2 class="card-title">${st.title}</h2>
        <p class="card-desc">${st.desc}</p>
        <div class="ctrl-grid cols3">
          <button class="chip-btn" id="toggleArmBtn" type="button"></button>
          <button class="chip-btn" id="focusArmBtn" type="button">測量臂特寫</button>
          <button class="chip-btn" id="resetViewBtn" type="button">重設視角</button>
        </div>`;
      const armButton=document.getElementById('toggleArmBtn');
      function labelArms(){
        armButton.textContent=armExpanded?'收合測量臂':'展開測量臂';
        armButton.classList.toggle('active',armExpanded);
        armButton.setAttribute('aria-pressed',String(armExpanded));
      }
      armButton.onclick=()=>{armExpanded=!armExpanded;THSRWebAR.playSound('click');labelArms();};
      document.getElementById('focusArmBtn').onclick=()=>{viewTrain(stepBody.dataset.focus!=='arms');THSRWebAR.playSound('click');};
      document.getElementById('resetViewBtn').onclick=()=>viewTrain(false);
      labelArms();
      viewTrain(false);

      nextBtn.textContent = '下一步：查看限界';
    } else if(step === 1){
      orbit.setView(10.2, .28, 1.07, new THREE.Vector3(0, 1.2, .4));
      body.innerHTML = `
        <div class="card-head"><span class="card-eyebrow">${st.eyebrow.replace(/^STEP [0-9]+ \/ /,'')}</span></div>
        <h2 class="card-title">${st.title}</h2>
        <p class="card-desc">${st.desc}</p>
        <div class="ctrl-grid">
          <button class="chip-btn ${envelopeMode==='inner'?'active':''}" id="envInnerBtn" type="button">車輛限界（藍）</button>
          <button class="chip-btn ${envelopeMode==='both'?'active':''}" id="envBothBtn" type="button">雙層限界（橘）</button>
        </div>`;
      document.getElementById('envInnerBtn').onclick = ()=>{ envelopeMode='inner'; THSRWebAR.playSound('click'); renderStep(1); };
      document.getElementById('envBothBtn').onclick = ()=>{ envelopeMode='both'; THSRWebAR.playSound('click'); renderStep(1); };
      nextBtn.textContent = '下一步：沿線巡檢';
    } else if(step === 2){
      orbit.setView(7.4, .18, 1.22, new THREE.Vector3(.34, 1.16, 3.1));
      const c = cfg.quizCases[quizIndex];
      if(quizIndex > 0) THSRWebAR.playSound('alert', 260);
      body.innerHTML = `
        <div class="card-head"><span class="card-eyebrow">${st.eyebrow.replace(/^STEP [0-9]+ \/ /,'')}</span><span style="font-size:11px;font-weight:900;color:#196d82">得分 ${quizScore}/3</span></div>
        <h2 class="card-title">${c.name}</h2>
        <p class="card-desc">${c.desc}</p>
        <div class="ctrl-grid">
          <button class="chip-btn ${quizAnswered && c.answer==='safe'?'active':''}" id="ansSafe" type="button" ${quizAnswered?'disabled':''}>距離足夠</button>
          <button class="chip-btn ${quizAnswered && c.answer==='check'?'orange':''}" id="ansCheck" type="button" ${quizAnswered?'disabled':''}>需要再確認</button>
        </div>
        ${quizAnswered ? `<div class="feedback-box ${lastCorrect?'ok':'warn'}">${lastCorrect ? c.okMsg : c.badMsg}</div>` : ''}`;
      if(!quizAnswered){
        document.getElementById('ansSafe').onclick = ()=>handleQuiz('safe');
        document.getElementById('ansCheck').onclick = ()=>handleQuiz('check');
        nextBtn.disabled = true; nextBtn.textContent = '請先判斷淨空狀態';
      } else {
        nextBtn.disabled = false; nextBtn.textContent = quizIndex < 2 ? '巡檢下一處設施' : '完成巡檢並集章';
      }
    } else if(step === 3){
      THSRWebAR.unlockStamp('04');
      orbit.setView(10.6, .42, 1.03, new THREE.Vector3(0, 1.1, .2));
      body.innerHTML = `
        <div class="card-head"><span class="card-eyebrow">${st.eyebrow.replace(/^STEP [0-9]+ \/ /,'')}</span></div>
        <h2 class="card-title">${st.title}</h2>
        <p class="card-desc">三個沿線斷面答對 <b>${quizScore} / 3</b> 題。${st.desc}</p>
        <div class="ctrl-grid">
          <button class="chip-btn orange" id="photoModeBtn" type="button">隱藏操作面板</button>
          <button class="chip-btn" id="replayBtn" type="button">重新巡檢</button>
        </div>`;
      document.getElementById('photoModeBtn').onclick = ()=>{
        document.getElementById('hudSheet').classList.add('photo-hidden');
        document.getElementById('restoreHudBtn').style.display = 'block';
      };
      document.getElementById('replayBtn').onclick = ()=>{ armExpanded=true; envelopeMode='both'; quizIndex=0; quizScore=0; quizAnswered=false; renderStep(0); orbit.resetPosition(); };
      nextBtn.textContent = '查看集章進度';
    }
    if(changed)orbit.resetPosition();
    updateVisibility();
  }

  function handleQuiz(choice){
    quizAnswered = true;
    lastCorrect = (choice === cfg.quizCases[quizIndex].answer);
    if(lastCorrect){ quizScore++; THSRWebAR.playSound('click', 720); }
    else { THSRWebAR.playSound('alert', 220); }
    renderStep(2);
  }

  document.querySelectorAll('.step-tab').forEach((btn, i)=>{ btn.onclick = ()=>{ if(i===3 && !(quizAnswered && quizIndex===2))i=2; if(i===2 && currentStep!==2){ quizIndex=0; quizScore=0; quizAnswered=false; } renderStep(i); }; });
  document.getElementById('prevBtn').onclick = ()=>renderStep(Math.max(0, currentStep - 1));
  document.getElementById('nextBtn').onclick = ()=>{
    if(currentStep === 2 && quizAnswered && quizIndex < 2){ quizIndex++; quizAnswered = false; renderStep(2); }
    else if(currentStep < 3){ if(currentStep === 1){ quizIndex = 0; quizScore = 0; quizAnswered = false; } renderStep(currentStep + 1); }
    else { document.getElementById('passportModal').classList.add('open'); }
  };

  const clock = new THREE.Clock();
  function animate(){
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const targetScale=(currentStep!==0 || armExpanded)?1:0;
    const moving=Math.abs(extension-targetScale)>.0001;
    if(moving){
      extension+=(targetScale-extension)*.16;
      if(Math.abs(extension-targetScale)<.0001)extension=targetScale;
      poseArms(extension);
    }
    if(outerWire.visible) outerWireMat.opacity = 0.32 + Math.sin(t * 3.2) * 0.1;
    // Reuse static frames on devices where software rendering is required.
    if(canvas.dataset.renderer==='software'){
      const key=[canvas.width,canvas.height,currentStep,quizIndex,envelopeMode,extension,
        ...camera.matrixWorld.elements,...camera.projectionMatrix.elements,
        ...anchorGroup.position.toArray(),...anchorGroup.quaternion.toArray(),anchorGroup.scale.x].join(',');
      if(animate.saved===key)return;
      if(performance.now()-(animate.last??-Infinity)<40)return;
      animate.saved=key;animate.last=performance.now();
    }
    renderer.render(scene, camera);
  }
  window.addEventListener('resize', ()=>{ camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); orbit.updateCamera(); });
  renderStep(0);
  orbit.fitView();
  animate();
  window.WebAROiran = { open: ()=>renderStep(0), start: ()=>renderStep(0), setAnchorPose: (pos, quat, scale)=>{ if(pos) anchorGroup.position.set(pos.x,pos.y,pos.z); if(quat) anchorGroup.quaternion.set(quat.x,quat.y,quat.z,quat.w); if(scale) anchorGroup.scale.setScalar(scale); } };
})().catch(THSRWebAR.showError);
