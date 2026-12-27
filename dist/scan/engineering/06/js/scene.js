window.__FALLBACK_CFG = {"id":"06","title":"橋梁盤式支承墊｜台灣高鐵探索館 WebAR","header":"台灣高鐵探索館｜橋梁支承墊 WebAR","footerNote":"盤式支承墊負責承重與容許變形；高程調整須依工程團隊評估執行","assets":{"models":{"potBase":"assets/models/pot_base.glb","elastomer":"assets/models/elastomer_disc.glb","pistonPtfe":"assets/models/piston_ptfe.glb","boxGirder":"assets/models/box_girder_top.glb"},"audio":{"click":"assets/audio/click.wav","success":"assets/audio/success.wav"}},"tabs":["01 爆炸透視","02 結構功能","03 地層沉降","04 維護護照"],"steps":[{"eyebrow":"STEP 01 / 剖面與構造拆解","title":"鋼盆、合成橡膠盤與 PTFE 滑動層","desc":"拖動下方滑桿在 3D 空間中垂直拆解支承墊，觀察鋼盆如何包覆橘色合成橡膠盤與藍色 PTFE 滑動層。"},{"eyebrow":"STEP 02 / 結構力學互動","title":"支承墊三種力學功能","desc":"切換下方模式，觀察垂直承重、容許梁端轉動與滑動型水平位移。"},{"eyebrow":"STEP 03 / 地層變化互動觀察","title":"中墩高程變化時，簡支梁接縫產生折角","desc":"拖動滑桿模擬中央橋墩發生差異沉降，觀察兩跨簡支箱型梁在接縫處的角變量與軌道坡度變化。"},{"eyebrow":"STEP 04 / 長期監測與工程處置","title":"已解鎖「橋梁結構守護者」認證章！","desc":"台灣高鐵透過持續監測地層、橋墩角變量與軌道平順度，必要時由工程團隊執行支承墊頂升加墊或軌道調整。"}],"modes":{"load":["垂直承重與應力傳遞","列車與箱型梁荷重透過鋼製活塞均勻壓向密閉合成橡膠盤（亮橘色高壓狀態），再傳往下部橋墩。"],"turn":["容許梁端微幅轉動","活塞在鋼盆內隨梁端傾轉並保持密合；鋼盆內橡膠盤呈「右側受壓變薄、左側膨脹」的近似流體行為。"],"move":["滑動型支承水平位移","活塞始終穩固限位在鋼盆內不動，僅上部箱型梁與不鏽鋼滑板在藍色 PTFE 滑動層上平順滑移。"]}};
// js/scene.js — 06 橋梁盤式支承墊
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
  const orbit = THSRWebAR.createOrbitController(canvas, camera, new THREE.Vector3(0, 1.5, 0), { radius: 6.8, theta: 0.58, phi: 1.12 });

  const anchorGroup = new THREE.Group();
  scene.add(anchorGroup);
  orbit.setAnchorGroup(anchorGroup);
  THSRWebAR.initCommonUI(orbit);

  const bearingDetailGroup = new THREE.Group();
  anchorGroup.add(bearingDetailGroup);

  const potRes = await THSRWebAR.loadGLBModel(cfg.assets.models.potBase, ()=>{
    const g = new THREE.Group();
    const pier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 2.6), new THREE.MeshStandardMaterial({ color: 0x80949a, roughness: 0.85 }));
    pier.position.y = 0.35;
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 2.15), new THREE.MeshStandardMaterial({ color: 0x264854, roughness: 0.45 }));
    base.position.y = 0.77;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.44, 36, 1, true), new THREE.MeshStandardMaterial({ color: 0x1a4250, transparent: true, opacity: 0.58, side: THREE.DoubleSide, roughness: 0.4 }));
    pot.position.y = 1.06;
    g.add(pier, base, pot); return g;
  });
  const rubRes = await THSRWebAR.loadGLBModel(cfg.assets.models.elastomer, ()=>{
    return new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.26, 36), new THREE.MeshStandardMaterial({ color: 0xef7625, emissive: 0x381200, roughness: 0.5 }));
  });
  const pisRes = await THSRWebAR.loadGLBModel(cfg.assets.models.pistonPtfe, ()=>{
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.24, 36), new THREE.MeshStandardMaterial({ color: 0x336373, roughness: 0.45 })));
    const ptfe = new THREE.Mesh(new THREE.CylinderGeometry(0.80, 0.80, 0.04, 36), new THREE.MeshStandardMaterial({ color: 0x3ab8c9, roughness: 0.35 }));
    ptfe.position.y = 0.14; g.add(ptfe); return g;
  });
  const boxRes = await THSRWebAR.loadGLBModel(cfg.assets.models.boxGirder, ()=>{
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 2.1), new THREE.MeshStandardMaterial({ color: 0xc8d6d8, metalness: 0.45, roughness: 0.35 })));
    const box = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.72, 2.4), new THREE.MeshStandardMaterial({ color: 0x7c9ca3, roughness: 0.75 }));
    box.position.y = 0.39; g.add(box); return g;
  });

  const potBase = potRes.group;
  const elastomer = rubRes.group;
  const pistonGroup = pisRes.group;
  const upperGroup = boxRes.group;
  bearingDetailGroup.add(potBase, elastomer, pistonGroup, upperGroup);

  let rubberMat = null;
  elastomer.traverse(o=>{ if(o.isMesh){ o.material = o.material.clone(); rubberMat = o.material; } });

  const arrowGroup = new THREE.Group();
  bearingDetailGroup.add(arrowGroup);
  const arrowMat = new THREE.MeshStandardMaterial({ color: 0xef7625, emissive: 0x381200, roughness: 0.45 });
  [-0.9, 0, 0.9].forEach(ax => {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 12), arrowMat);
    shaft.position.set(ax, 2.65, 0);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 16), arrowMat);
    cone.rotation.x = Math.PI; cone.position.set(ax, 2.32, 0);
    arrowGroup.add(shaft, cone);
  });

  // Two-span Viaduct Settlement Sandbox (Step 2)
  const viaductGroup = new THREE.Group();
  viaductGroup.visible = false;
  anchorGroup.add(viaductGroup);
  const groundPlane = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.18, 2.8), new THREE.MeshStandardMaterial({ color: 0x8ea69c, roughness: 0.9 }));
  groundPlane.position.y = 0.09; viaductGroup.add(groundPlane);

  const concMat = new THREE.MeshStandardMaterial({ color: 0x80949a, roughness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x264854, roughness: 0.5 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x7c9ca3, roughness: 0.75 });
  function makePier(x){
    const g = new THREE.Group(); g.position.set(x, 0.18, 0);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.45, 0.85), concMat); col.position.y = 0.725;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 1.25), darkMat); cap.position.y = 1.52;
    g.add(col, cap); viaductGroup.add(g); return g;
  }
  makePier(-3.0); const centerPier = makePier(0.0); makePier(3.0);
  function makeSpan(pivotX, dir){
    const pivot = new THREE.Group(); pivot.position.set(pivotX, 1.84, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.44, 1.35), boxMat); beam.position.set(dir*1.47, 0.22, 0);
    const track = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.07, 0.7), darkMat); track.position.set(dir*1.47, 0.47, 0);
    pivot.add(beam, track); viaductGroup.add(pivot); return pivot;
  }
  const leftSpanPivot = makeSpan(-3.0, 1), rightSpanPivot = makeSpan(3.0, -1);
  const refLine = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.03, 1.42), new THREE.MeshBasicMaterial({ color: 0xef7625, transparent: true, opacity: 0.65 }));
  refLine.position.set(0, 2.34, 0); viaductGroup.add(refLine);

  const stepBar = document.getElementById('stepDots');
  stepBar.innerHTML = cfg.tabs.map((label, idx)=>`<button class="step-tab step-dot ${idx===0?'active':''}" data-step="${idx}" type="button" aria-label="${label}" title="${label}"></button>`).join('');

  let currentStep = 0, explodeFactor = 0.35, bearingMode = 'load', settlementMm = 0;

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

    bearingDetailGroup.visible = (step !== 2);
    viaductGroup.visible = (step === 2);
    arrowGroup.visible = (step === 1 && bearingMode === 'load');

    const body = document.getElementById('stepBody');
    const st = cfg.steps[step];
    requestAnimationFrame(()=>orbit.fitView());
    if(step === 0){
      bearingMode = 'load';
      orbit.setView(6.6, 0.56, 1.08, new THREE.Vector3(0, 1.45, 0));
      body.innerHTML = `
        <div class="card-head"><span class="card-eyebrow">${st.eyebrow.replace(/^STEP [0-9]+ \/ /,'')}</span></div>
        <h2 class="card-title">${st.title}</h2>
        <p class="card-desc">${st.desc}</p>
        <div class="slider-row"><span>構造爆炸拆解</span><input type="range" aria-label="構造爆炸拆解" id="explodeSlider" min="0" max="100" value="${Math.round(explodeFactor*100)}"><span id="explodeVal">${Math.round(explodeFactor*100)}%</span></div>`;
      document.getElementById('explodeSlider').oninput = e=>{ explodeFactor = Number(e.target.value)/100; document.getElementById('explodeVal').textContent = e.target.value+'%'; };
      nextBtn.textContent = '下一步：測試支承墊';
    } else if(step === 1){
      explodeFactor = 0;
      orbit.setView(6.2, 0.35, 1.18, new THREE.Vector3(0, 1.35, 0));
      const mInfo = cfg.modes[bearingMode];
      body.innerHTML = `
        <div class="card-head"><span class="card-eyebrow">${st.eyebrow.replace(/^STEP [0-9]+ \/ /,'')}</span></div>
        <h2 class="card-title">${mInfo[0]}</h2>
        <p class="card-desc">${mInfo[1]}</p>
        <div class="ctrl-grid cols3">
          <button class="chip-btn ${bearingMode==='load'?'active':''}" data-m="load" type="button">垂直承重</button>
          <button class="chip-btn ${bearingMode==='turn'?'active':''}" data-m="turn" type="button">轉動</button>
          <button class="chip-btn ${bearingMode==='move'?'active':''}" data-m="move" type="button">水平位移*</button>
        </div>`;
      body.querySelectorAll('[data-m]').forEach(btn=>{ btn.onclick = ()=>{ bearingMode = btn.dataset.m; THSRWebAR.playSound('click'); renderStep(1); }; });
      nextBtn.textContent = '下一步：觀察沉降';
    } else if(step === 2){
      orbit.setView(8.4, 0.22, 1.15, new THREE.Vector3(0, 1.4, 0));
      body.innerHTML = `
        <div class="card-head"><span class="card-eyebrow">${st.eyebrow.replace(/^STEP [0-9]+ \/ /,'')}</span></div>
        <h2 class="card-title">${st.title}</h2>
        <p class="card-desc">${st.desc}</p>
        <div class="slider-row"><span>中墩沉降模擬</span><input type="range" aria-label="中墩沉降模擬" id="settleSlider" min="0" max="100" value="${settlementMm}"><span id="settleVal">${settlementMm===0?'原有平順':'沉降 '+settlementMm+'%'}</span></div>`;
      document.getElementById('settleSlider').oninput = e=>{ settlementMm = Number(e.target.value); document.getElementById('settleVal').textContent = settlementMm===0?'原有平順':`沉降 ${settlementMm}%`; };
      nextBtn.textContent = '下一步：監測與維護';
    } else if(step === 3){
      explodeFactor = 0.15; bearingMode = 'load';
      THSRWebAR.unlockStamp('06');
      orbit.setView(6.6, 0.56, 1.08, new THREE.Vector3(0, 1.45, 0));
      body.innerHTML = `
        <div class="card-head"><span class="card-eyebrow">${st.eyebrow.replace(/^STEP [0-9]+ \/ /,'')}</span></div>
        <h2 class="card-title">${st.title}</h2>
        <p class="card-desc">${st.desc}</p>
        <div class="ctrl-grid">
          <button class="chip-btn orange" id="photoModeBtn" type="button">隱藏操作面板</button>
          <button class="chip-btn" id="replayBtn" type="button">重新體驗</button>
        </div>`;
      document.getElementById('photoModeBtn').onclick = ()=>{ document.getElementById('hudSheet').classList.add('photo-hidden'); document.getElementById('restoreHudBtn').style.display = 'block'; };
      document.getElementById('replayBtn').onclick = ()=>{ settlementMm=0; explodeFactor=0.35; renderStep(0); orbit.resetPosition(); };
      nextBtn.textContent = '查看集章進度';
    }
  }

  document.querySelectorAll('.step-tab').forEach((b, i)=>{ b.onclick = ()=>renderStep(i); });
  document.getElementById('prevBtn').onclick = ()=>renderStep(Math.max(0, currentStep - 1));
  document.getElementById('nextBtn').onclick = ()=>{ if(currentStep < 3) renderStep(currentStep + 1); else document.getElementById('passportModal').classList.add('open'); };

  const clock = new THREE.Clock();
  function animate(){
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const ex = explodeFactor;
    elastomer.position.y = 1.06 + ex * 0.45;
    pistonGroup.position.y = 1.28 + ex * 0.85;
    upperGroup.position.y = 1.46 + ex * 1.35;

    pistonGroup.rotation.z = 0; upperGroup.rotation.z = 0; upperGroup.position.x = 0;
    elastomer.rotation.z = 0; elastomer.scale.set(1, 1, 1);

    if(currentStep === 1){
      if(bearingMode === 'load'){
        const pulse = 0.5 + 0.5 * Math.sin(t * 4);
        if(rubberMat) rubberMat.emissive.setRGB(0.20 + pulse * 0.28, 0.06 + pulse * 0.08, 0);
        arrowGroup.position.y = -pulse * 0.12;
      } else if(bearingMode === 'turn'){
        const ang = Math.sin(t * 2.2) * 0.085;
        pistonGroup.rotation.z = ang; upperGroup.rotation.z = ang;
        elastomer.rotation.z = ang * 0.5; elastomer.scale.set(1.02, 0.96, 1.02);
      } else if(bearingMode === 'move'){
        upperGroup.position.x = Math.sin(t * 2.0) * 0.48;
      }
    }
    if(currentStep === 2){
      const drop = (settlementMm / 100) * 0.38;
      centerPier.position.y = 0.18 - drop;
      const angle = Math.atan2(drop, 3.0);
      leftSpanPivot.rotation.z = -angle; rightSpanPivot.rotation.z = angle;
    }
    renderer.render(scene, camera);
  }
  window.addEventListener('resize', ()=>{ camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); orbit.updateCamera(); });
  renderStep(0);
  orbit.fitView();
  animate();
  window.WebARBridgeBearing = { open: ()=>renderStep(0), start: ()=>renderStep(0), setAnchorPose: (pos, quat, scale)=>{ if(pos) anchorGroup.position.set(pos.x,pos.y,pos.z); if(quat) anchorGroup.quaternion.set(quat.x,quat.y,quat.z,quat.w); if(scale) anchorGroup.scale.setScalar(scale); } };
})().catch(THSRWebAR.showError);
