window.__FALLBACK_CFG = {"id":"08","title":"鋼軌內部傷損｜台灣高鐵探索館 WebAR","header":"台灣高鐵探索館｜鋼軌探傷 WebAR","footerNote":"高鐵探傷車採用 0°/37°/45°/70° 多角度探頭檢測軌頭核傷與軌腰裂紋","assets":{"models":{"rail":"assets/models/steel_rail_60kg.glb","flaws":"assets/models/internal_flaws.glb"},"audio":{"click":"assets/audio/click.wav","scan":"assets/audio/scan.wav","alert":"assets/audio/alert.wav","success":"assets/audio/success.wav"}},"tabs":["01 X-Ray透視","02 超音波掃描","03 回波比對","04 判讀護照"],"steps":[{"eyebrow":"STEP 01 / X-Ray 透視鋼軌內部","title":"鋼軌外觀光滑，內部也可能藏有傷損","desc":"反覆載重與應力可能使軌頭產生「橫向核傷」或軌腰出現內部裂紋，單靠目視無法察覺。"},{"eyebrow":"STEP 02 / 手持多角度超音波探傷","title":"拖動探頭沿鋼軌縱向滑動掃描","desc":"藍色 0° 垂直波偵測軌底與水平裂紋；橘色 70° 斜射波專門偵測軌頭橫向核傷。試著滑向右側 B 待查里程段！"},{"eyebrow":"STEP 03 / 回波能量與底波衰減判讀","title":"比較 A / B 里程段回波波形","desc":"內部缺陷反射部分聲波能量時，會提前出現異常中途回波，同時到達軌底的底部回波明顯衰減變矮。"},{"eyebrow":"STEP 04 / 檢測與專業判讀","title":"已解鎖「軌道探傷專家」認證章！","desc":"外觀正常 ≠ 內部無傷損。透過日常目視、多角度超音波探查與人工手持複測判讀，三道防線守護行車安全。"}]};
// js/scene.js — 08 鋼軌內部傷損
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
  const orbit = THSRWebAR.createOrbitController(canvas, camera, new THREE.Vector3(0, 0.85, 0), { radius: 6.4, theta: 0.72, phi: 1.08 });

  const anchorGroup = new THREE.Group();
  scene.add(anchorGroup);
  orbit.setAnchorGroup(anchorGroup);
  THSRWebAR.initCommonUI(orbit);

  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x73848a, roughness: 0.88 });
  for(let z = -2.8; z <= 2.8; z += 0.8){
    const sl = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.34), sleeperMat);
    sl.position.set(0, 0.07, z); anchorGroup.add(sl);
  }

  const railRes = await THSRWebAR.loadGLBModel(cfg.assets.models.rail, ()=>{
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: 0x7a9299, metalness: 0.45, roughness: 0.38, transparent: true, opacity: 0.45 });
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.16, 6.4), m); f.position.y = 0.08;
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.82, 6.4), m); w.position.y = 0.57;
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 6.4), m); h.position.y = 1.15;
    g.add(f, w, h); return g;
  });
  const flawRes = await THSRWebAR.loadGLBModel(cfg.assets.models.flaws, ()=>{
    const g = new THREE.Group();
    const fm = new THREE.MeshStandardMaterial({ color: 0xef7625, emissive: 0x882800, roughness: 0.4 });
    const hf = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.035, 24), fm); hf.rotation.x = Math.PI/2-0.32; hf.position.set(0, 1.18, 1.65);
    const wf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.04), fm); wf.rotation.x = 0.45; wf.position.set(0, 0.62, 1.15);
    g.add(hf, wf); return g;
  });

  const railGroup = railRes.group; railGroup.position.y = 0.14;
  const flawGroup = flawRes.group; flawGroup.position.y = 0.14;
  anchorGroup.add(railGroup, flawGroup);

  const railMats = [];
  railGroup.traverse(o=>{
    if(o.isMesh){ o.material = o.material.clone(); o.material.transparent = true; railMats.push(o.material); }
  });

  const ringA = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.64, 32), new THREE.MeshBasicMaterial({ color: 0x2692a9, transparent: true, opacity: 0.38, side: THREE.DoubleSide }));
  ringA.position.set(0, 0.82, -1.4);
  const ringB = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.64, 32), new THREE.MeshBasicMaterial({ color: 0xef7625, transparent: true, opacity: 0.38, side: THREE.DoubleSide }));
  ringB.position.set(0, 0.82, 1.25);
  anchorGroup.add(ringA, ringB);

  const probeGroup = new THREE.Group();
  probeGroup.position.set(0, 1.52, -1.4);
  anchorGroup.add(probeGroup);
  const probeHousing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.56), new THREE.MeshStandardMaterial({ color: 0x176f80, metalness: 0.35, roughness: 0.4 }));
  probeHousing.position.y = 0.12; probeGroup.add(probeHousing);

  const beam0Mat = new THREE.MeshBasicMaterial({ color: 0x36b2c4, transparent: true, opacity: 0.85 });
  const beam0 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.32, 12), beam0Mat);
  beam0.position.set(0, -0.66, -0.10); probeGroup.add(beam0);

  const beam70Mat = new THREE.MeshBasicMaterial({ color: 0xef7625, transparent: true, opacity: 0.85 });
  const beam70 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.65, 12), beam70Mat);
  beam70.rotation.x = -THREE.MathUtils.degToRad(58); beam70.position.set(0, -0.17, 0.28); probeGroup.add(beam70);

  const stepBar = document.getElementById('stepDots');
  stepBar.innerHTML = cfg.tabs.map((label, idx)=>`<button class="step-tab step-dot ${idx===0?'active':''}" data-step="${idx}" type="button" aria-label="${label}" title="${label}"></button>`).join('');

  let currentStep = 0, xrayMode = true, probeZ = -1.4, waveChoice = 'B', lastAlertZone = false;
  function isDefectDetected(z){ return (z > 0.82 && z < 1.68); }

  function updateProbePhysics(){
    probeGroup.position.z = probeZ;
    const hit = isDefectDetected(probeZ);
    const len0 = (probeZ > 0.95 && probeZ < 1.35) ? 0.76 : 1.32;
    beam0.scale.y = len0 / 1.32; beam0.position.y = -len0 / 2;
    const hitHead = (probeZ > 1.05 && probeZ < 1.62);
    const len70 = hitHead ? 0.36 : 0.65;
    beam70.scale.y = len70 / 0.65; beam70.position.set(0, -0.17*(len70/0.65), 0.12 + 0.16*(len70/0.65));
    if(hit && !lastAlertZone && currentStep === 1) THSRWebAR.playSound('scan', 880);
    lastAlertZone = hit;
  }

  function renderStep(step){
    const stepBody = document.getElementById('stepBody');
    const changed = stepBody.dataset.step !== String(step);
    stepBody.dataset.step = String(step);
    stepBody.classList.toggle('quiz',cfg.id==='04' && step===2);
    if(changed) stepBody.scrollTop=0;
    currentStep = step;
    document.getElementById('nextBtn').disabled=false;
    document.querySelectorAll('.step-tab').forEach((b, i)=>{ b.classList.toggle('active', i===step); b.classList.toggle('done', i<step); b.setAttribute('aria-current',i===step?'step':'false'); });
    document.getElementById('prevBtn').hidden = (step === 0);
    const nextBtn = document.getElementById('nextBtn');

    probeGroup.visible = (step === 1 || step === 2);
    ringA.visible = (step >= 1); ringB.visible = (step >= 1);

    const body = document.getElementById('stepBody');
    const st = cfg.steps[step];
    requestAnimationFrame(()=>orbit.fitView());
    if(step === 0){
      railMats.forEach(m=>{ m.opacity = xrayMode ? 0.42 : 1.0; });
      flawGroup.visible = xrayMode;
      orbit.setView(6.2, 0.75, 1.08, new THREE.Vector3(0, 0.85, 0.2));
      body.innerHTML = `
        <div class="card-head"><span class="card-eyebrow">${st.eyebrow.replace(/^STEP [0-9]+ \/ /,'')}</span></div>
        <h2 class="card-title">${st.title}</h2>
        <p class="card-desc">${st.desc}</p>
        <div class="ctrl-grid">
          <button class="chip-btn ${!xrayMode?'active':''}" id="extBtn" type="button">看鋼軌外觀</button>
          <button class="chip-btn ${xrayMode?'active':''}" id="intBtn" type="button">透視內部</button>
        </div>`;
      document.getElementById('extBtn').onclick = ()=>{ xrayMode=false; THSRWebAR.playSound('click'); renderStep(0); };
      document.getElementById('intBtn').onclick = ()=>{ xrayMode=true; THSRWebAR.playSound('click'); renderStep(0); };
      nextBtn.textContent = '下一步：超音波掃描';
    } else if(step === 1){
      railMats.forEach(m=>{ m.opacity = 0.42; }); flawGroup.visible = true;
      orbit.setView(6.0, 1.25, 1.12, new THREE.Vector3(0, 0.9, probeZ * 0.4));
      const hit = isDefectDetected(probeZ);
      body.innerHTML = `
        <div class="card-head"><span class="card-eyebrow">${st.eyebrow.replace(/^STEP [0-9]+ \/ /,'')}</span><span style="font-size:11px;font-weight:900;color:${hit?'#dc3b2b':'#196d82'}">${hit?'偵測到異常反射！':'✓ 正常里程段'}</span></div>
        <h2 class="card-title">${st.title}</h2>
        <p class="card-desc">${st.desc}</p>
        <div class="slider-row"><span>A 對照段</span><input type="range" aria-label="探頭位置" id="probeSlider" min="-220" max="220" value="${Math.round(probeZ*100)}"><span>B 待查段</span></div>`;
      document.getElementById('probeSlider').oninput = e=>{
        probeZ = Number(e.target.value)/100; updateProbePhysics();
        const nowHit = isDefectDetected(probeZ);
        const badge = body.querySelector('.card-head span:last-child');
        if(badge){ badge.style.color = nowHit?'#dc3b2b':'#196d82'; badge.textContent = nowHit?'偵測到異常反射！':'✓ 正常里程段'; }
      };
      nextBtn.textContent = '下一步：比較波形';
    } else if(step === 2){
      railMats.forEach(m=>{ m.opacity = 0.42; }); flawGroup.visible = true;
      probeZ = (waveChoice === 'A') ? -1.4 : 1.22; updateProbePhysics();
      orbit.setView(5.6, 1.32, 1.12, new THREE.Vector3(0, 0.85, probeZ));
      body.innerHTML = `
        <div class="card-head"><span class="card-eyebrow">${st.eyebrow.replace(/^STEP [0-9]+ \/ /,'')}</span></div>
        <h2 class="card-title">${waveChoice==='A'?'A 對照段：僅有完整底部回波':'B 待查段：中途回波出現＋底部回波衰減'}</h2>
        <p class="card-desc">${waveChoice==='A'?'聲波順利貫穿鋼軌到達軌底後折返，波幅完整且無中途雜訊。':'部分聲波能量被內部缺陷提前反射，波形中途多出異常尖峰，同時到達軌底的能量減少、底部回波明顯變矮！'}</p>
        <div class="ctrl-grid">
          <button class="chip-btn ${waveChoice==='A'?'active':''}" id="wBtnA" type="button">A 對照段波形</button>
          <button class="chip-btn ${waveChoice==='B'?'orange':''}" id="wBtnB" type="button">B 待查段波形</button>
        </div>
        <div style="background:rgba(255,255,255,0.88);border-radius:11px;padding:6px 10px;margin-bottom:9px">
          <svg viewBox="0 0 320 64" style="width:100%;height:56px;display:block">
            <path d="M8 50H312" stroke="#bfd5d8" stroke-width="2"/>
            ${waveChoice==='A'
              ? `<path d="M10 50L26 50L31 10L36 50H254L260 16L266 50H310" fill="none" stroke="#196d82" stroke-width="3" stroke-linejoin="round"/><text x="24" y="61" font-size="9.5" fill="#5a757e">發射波</text><text x="234" y="61" font-size="9.5" fill="#196d82" font-weight="800">完整底部回波</text>`
              : `<path d="M10 50L26 50L31 10L36 50H142L148 18L154 50H254L260 39L266 50H310" fill="none" stroke="#196d82" stroke-width="3" stroke-linejoin="round"/><circle cx="148" cy="18" r="7" fill="none" stroke="#ef7625" stroke-width="2.5"/><text x="24" y="61" font-size="9.5" fill="#5a757e">發射波</text><text x="116" y="61" font-size="9.5" fill="#dc3b2b" font-weight="800">異常中途回波</text><text x="234" y="61" font-size="9.5" fill="#dc3b2b" font-weight="800">底部回波衰減</text>`}
          </svg>
        </div>`;
      document.getElementById('wBtnA').onclick = ()=>{ waveChoice='A'; THSRWebAR.playSound('click'); renderStep(2); };
      document.getElementById('wBtnB').onclick = ()=>{ waveChoice='B'; THSRWebAR.playSound('click'); renderStep(2); };
      nextBtn.textContent = '下一步：確認結果';
    } else if(step === 3){
      THSRWebAR.unlockStamp('08'); railMats.forEach(m=>{m.opacity=.42;}); flawGroup.visible=true;
      orbit.setView(6.2, 0.72, 1.08, new THREE.Vector3(0, 0.85, 0.2));
      body.innerHTML = `
        <div class="card-head"><span class="card-eyebrow">${st.eyebrow.replace(/^STEP [0-9]+ \/ /,'')}</span></div>
        <h2 class="card-title">${st.title}</h2>
        <p class="card-desc">${st.desc}</p>
        <div class="ctrl-grid">
          <button class="chip-btn orange" id="photoModeBtn" type="button">隱藏操作面板</button>
          <button class="chip-btn" id="replayBtn" type="button">重新掃描</button>
        </div>`;
      document.getElementById('photoModeBtn').onclick = ()=>{ document.getElementById('hudSheet').classList.add('photo-hidden'); document.getElementById('restoreHudBtn').style.display = 'block'; };
      document.getElementById('replayBtn').onclick = ()=>{ probeZ=-1.4; xrayMode=true; waveChoice='B'; updateProbePhysics(); renderStep(0); orbit.resetPosition(); };
      nextBtn.textContent = '查看集章進度';
    }
    updateProbePhysics();
  }

  document.querySelectorAll('.step-tab').forEach((b, i)=>{ b.onclick = ()=>renderStep(i); });
  document.getElementById('prevBtn').onclick = ()=>renderStep(Math.max(0, currentStep - 1));
  document.getElementById('nextBtn').onclick = ()=>{ if(currentStep < 3) renderStep(currentStep + 1); else document.getElementById('passportModal').classList.add('open'); };

  const clock = new THREE.Clock();
  function animate(){
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    if(probeGroup.visible){ beam0Mat.opacity = 0.65 + 0.25*Math.sin(t*8); beam70Mat.opacity = 0.65 + 0.25*Math.cos(t*8); }
    renderer.render(scene, camera);
  }
  window.addEventListener('resize', ()=>{ camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); orbit.updateCamera(); });
  renderStep(0);
  orbit.fitView();
  animate();
  window.WebARRailUT = { open: ()=>renderStep(0), start: ()=>renderStep(0), setAnchorPose: (pos, quat, scale)=>{ if(pos) anchorGroup.position.set(pos.x,pos.y,pos.z); if(quat) anchorGroup.quaternion.set(quat.x,quat.y,quat.z,quat.w); if(scale) anchorGroup.scale.setScalar(scale); } };
})().catch(THSRWebAR.showError);
