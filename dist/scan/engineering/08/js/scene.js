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


  let currentStep = 0, probeZ = -1.4, lastAlertZone = false;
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

  Mission.init(orbit,cfg,'鋼軌探傷');
  let comparisonTimer;
  const nextButton=document.getElementById('nextBtn');
  function renderStep(step){
    clearTimeout(comparisonTimer);
    nextButton.style.visibility='';
    currentStep=step;
    probeGroup.visible=step===1||step===2;
    ringA.visible=ringB.visible=probeGroup.visible;
    railMats.forEach(m=>m.opacity=step===0?1:.42);
    flawGroup.visible=step!==0;
    if(step===0){
      orbit.setView(6.2,.75,1.08,new THREE.Vector3(0,.85,.2));
      Mission.show(0,1,4,'外觀平整的鋼軌，裡面有傷嗎？','透視鋼軌',()=>renderStep(1),'scan');
    }else if(step===1){
      probeZ=-1.4;
      updateProbePhysics();
      orbit.setView(6,1.25,1.12,new THREE.Vector3(0,.9,0));
      Mission.show(1,2,4,'向右拖曳探頭，尋找異常回波',null);
      Mission.slider('probeSlider',-140,160,-140,value=>{
        probeZ=value/100;
        updateProbePhysics();
        if(isDefectDetected(probeZ)){
          probeZ=1.22;
          updateProbePhysics();
          Mission.show(1,2,4,'偵測異常','比較兩段波形',()=>renderStep(2),'wave');
          // Reserve the button space so the probe stays still when it appears.
          nextButton.style.visibility='hidden';
          nextButton.disabled=true;
          comparisonTimer=setTimeout(()=>{
            nextButton.style.visibility='';
            nextButton.disabled=false;
          },1000);
          const status=document.getElementById('prompt');
          status.classList.add('detected');
          status.insertAdjacentHTML('afterbegin',Mission.icon('wave'));
        }
      });
    }else if(step===2){
      orbit.setView(5.6,1.32,1.12,new THREE.Vector3(0,.85,probeZ));
      Mission.show(2,3,4,'哪一段多了中間的回波？',null);
      Mission.choose([['wBtnA','A 段','A'],['wBtnB','B 段','B']],choice=>{
        Mission.show(2,4,4,choice==='B'?'答對了！B 段可能有內部傷損':'B 段多了一道回波，可能有傷損','完成探傷',()=>renderStep(3),'check');
        Mission.feedback(choice==='B');
        waves(true);
      });
      waves(false);
    }else{
      orbit.setView(6.2,.75,1.08,new THREE.Vector3(0,.85,.2));
      Mission.finish('鋼軌探傷完成');
      const modes=document.getElementById('railMode');
      const buttons=[...modes.children];
      buttons.forEach((button,index)=>{
        button.onclick=()=>{
          const xray=index===0;
          railMats.forEach(m=>{
            m.transparent=xray;
            m.opacity=xray ? .42 : 1;
            m.needsUpdate=true;
          });
          flawGroup.visible=xray;
          buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
        };
      });
      modes.hidden=false;
      Mission.enablePhoto(renderer,scene,camera,canvas);
    }
    orbit.resetPosition();
  }
  function waves(result){
    document.getElementById('interaction').insertAdjacentHTML('afterbegin',
      '<svg class="waves" viewBox="0 0 300 54" role="img" aria-label="A 段兩個波峰，B 段三個波峰">'+
      '<path stroke="#123544" d="M1 48H16L21 6L26 48H114L119 12L124 48H139M161 48H176L181 6L186 48H229M239 48H274L279 36L284 48H299"/>'+
      '<path stroke="'+(result?'#c6460d':'#123544')+'" d="M229 48L234 14L239 48"/></svg>');
  }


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
