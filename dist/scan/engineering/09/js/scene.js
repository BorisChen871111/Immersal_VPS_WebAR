window.__FALLBACK_CFG={"id":"09","title":"整列頂升 12 節車廂｜台灣高鐵探索館 WebAR","header":"台灣高鐵探索館｜整列頂升 WebAR","footerNote":"Q 版教學示意，車身比例、四輪頂升平台及移載方式均經簡化。","assets":{"models":{"leadCar":"assets/models/thsr_700t_lead.glb","middleCar":"assets/models/thsr_700t_car.glb","bogie":"assets/models/bogie_unit.glb","jack":"assets/models/lifting_jack.glb"},"audio":{"click":"assets/audio/click.wav","scan":"assets/audio/scan.wav","success":"assets/audio/success.wav"}},"tabs":["01 全列12節","02 同步頂升","03 走入車底","04 復位護照"],"steps":[{"eyebrow":"STEP 01 / Q 版示意・設備與比例經簡化","title":"700T 全列 12 節，準備頂升","desc":"每節車廂設有 4 個頂升點。點選「啟動同步頂升」，看 48 個平台如何一起托起整列車體。"},{"eyebrow":"STEP 02 / 同步頂升・設備與比例為示意","title":"48 支千斤頂同步托起整列車體","desc":"電腦同步控制 48 支千斤頂，抬升 12 節車體。24 組轉向架留在軌道上，方便與車體分開檢修。"},{"eyebrow":"STEP 03 / 車底作業空間體驗","title":"走入車底，觀察檢修空間","desc":"單指旋轉可環顧管線與設備。切換「拖動模型位置」並上下拖曳，沿車底移動。點選「推出轉向架」可從車側觀察輪組移出。"},{"eyebrow":"STEP 04 / 復位流程與認證章","title":"已解鎖「機廠大修工程師」認證章！","desc":"先將 24 組轉向架推回車底，確認對位後再同步降下 12 節車體，完成復位即可集章。"}]};
// 09 • 700T 頂升模型，端車、客車、轉向架、頂升機分開驅動。
(async function(){
  const api=THSRWebAR;
  const cfg=await api.loadConfig('config/content.json',window.__FALLBACK_CFG);
  const el=id=>document.getElementById(id);
  api.preloadAudio(cfg.assets.audio);
  el('pageTitle').textContent=cfg.title;
  el('brandHeader').textContent=cfg.header;
  el('footerNote').textContent=cfg.footerNote;
  const canvas=el('arCanvas'),renderer=createDisplay(canvas),scene=new THREE.Scene();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setSize(window.innerWidth,window.innerHeight);
  api.setupStudioScene(renderer,scene);
  const V=(...x)=>new THREE.Vector3(...x);
  const camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.055,820);
  const orbit=api.createOrbitController(canvas,camera,V(0,1.5,0),{radius:18,theta:.42,phi:1.2,minRadius:.26,maxRadius:470,maxPhi:1.55});
  const anchor=new THREE.Group();
  scene.add(anchor);orbit.setAnchorGroup(anchor);api.initCommonUI(orbit);
  async function readPart(key){
    const part=await api.loadGLBModel(cfg.assets.models[key],()=>new THREE.Group());
    if(part.source!=='glb'||!part.group.children.length)throw new Error('無法載入 '+key);
    return part.group;
  }
  const [endCar,coach,bogie,jack]=await Promise.all(['leadCar','middleCar','bogie','jack'].map(readPart));
  const bodies=[],trucks=[],lifts=[];
  const pitch=4.22,leadZ=5*pitch+2.961,tip=leadZ+2.92,LIFT=2.36,OUT=3.31;
  const paint=(color,metalness=.19,roughness=.56)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
  const apron=paint(0x8298a0),edge=paint(0x354e5d),silver=paint(0xabbac3,.48),mark=paint(0xf7b349),pit=paint(0x304754);
  const unit=new THREE.BoxGeometry(1,1,1);
  function block(mat,sx,sy,sz,x,y,z){
    const mesh=new THREE.Mesh(unit,mat);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);anchor.add(mesh);return mesh;
  }
  // Deck sections keep the inspection channel open in the low viewpoint.
  for(let i=0;i<12;i++){
    const dir=i===0?-1:1,isEnd=i===0||i===11;
    const z=isEnd?dir*leadZ:(i-5.5)*pitch;
    const body=(isEnd?endCar:coach).clone();
    body.position.set(0,0,z);if(i===0)body.rotation.y=Math.PI;
    body.name='Car_'+(i+1);anchor.add(body);bodies.push(body);
    const axles=isEnd?[-1.33*dir,1.28*dir]:[-.895,.895];
    const len=isEnd?6.34:pitch,deckZ=isEnd?dir*(5*pitch+len/2):z;
    // 示意移載平台和平台上的短軌與輪組一起橫移。
    function railSpan(a,b){
      if(b-a<.001)return;
      for(const side of [-1,1]){
        block(edge,.19,.29,b-a,side*.497,.145,(a+b)/2);
        block(silver,.064,.056,b-a,side*.494,.31654,(a+b)/2);
      }
    }
    let last=deckZ-len/2;
    for(const offset of axles.sort((a,b)=>a-b)){
      const t=bogie.clone(); t.position.set(0,0,z+offset);t.name='Bogie_'+(trucks.length+1);
      const half=.505;
      railSpan(last,z+offset-half);last=z+offset+half;
      function bed(mat,w,h,d,x,y){
        const mesh=new THREE.Mesh(unit,mat);mesh.scale.set(w,h,d);mesh.position.set(x,y,0);t.add(mesh);
      }
      bed(pit,1.83,.136,2*half,0,.076);
      bed(edge,1.87,.048,2*half,0,.168);
      for(const side of [-1,1]){
        bed(edge,.19,.098,2*half,side*.497,.241);
        bed(silver,.064,.056,2*half,side*.494,.31654);
        bed(mark,.035,.032,2*half-.03,side*.917,.153);
      }
      anchor.add(t);trucks.push(t);
    }
    for(const jz of isEnd?[-2.263*dir,2.18*dir]:[-1.766,1.766]){
      for(const side of [-1,1]){
        const j=jack.clone();j.position.set(side*1.425,0,z+jz);if(side===-1)j.rotation.y=Math.PI;
        const table=j.getObjectByName('JackTable'),stem=j.getObjectByName('JackStem');
        if(!table||!stem)throw new Error('頂升平台節點缺失');
        j.name='Lift_'+(lifts.length+1);anchor.add(j);
        lifts.push({j,table,stem});
      }
    }
    railSpan(last,deckZ+len/2);
    block(pit,.78,.08,len,0,-.11,deckZ);
    for(const side of [-1,1]){
      block(apron,1.72,.137,len,side*1.25,-.0685,deckZ);
      block(mark,.052,.008,len,side*1.87,.004,deckZ);
      block(edge,.042,.014,len,side*2.09,.007,deckZ);
    }
  }
  const bay=block(apron,2.44,.134,54.88,3.33,-.068,0);
  bay.name='InspectionBay';
  // WebGL 將共用網格、材質的物件集中繪製。保留原節點以獨立計算托臂和輪組的位置。
  const batches=[];
  if(canvas.dataset.renderer==='webgl2'&&THREE.InstancedMesh){
    const sets=new Map();
    anchor.traverse(o=>{
      if(o===bay||!o.isMesh||!o.visible||Array.isArray(o.material))return;
      const key=o.geometry.uuid+'/'+o.material.uuid;
      if(!sets.has(key))sets.set(key,[]);
      sets.get(key).push(o);
    });
    for(const objects of sets.values()){
      if(objects.length<2)continue;
      const {geometry,material}=objects[0];
      const group=new THREE.InstancedMesh(geometry,material,objects.length);
      group.name='Batch_'+objects[0].name;
      group.frustumCulled=false;
      objects.forEach(o=>o.visible=false);
      anchor.add(group);batches.push({objects,group});
    }
  }
  const inverse=new THREE.Matrix4(),local=new THREE.Matrix4();
  function updateBatches(){
    if(!batches.length)return;
    anchor.updateWorldMatrix(true,true);inverse.copy(anchor.matrixWorld).invert();
    for(const {objects,group} of batches){
      for(let i=0;i<objects.length;i++)group.setMatrixAt(i,local.multiplyMatrices(inverse,objects[i].matrixWorld));
      group.instanceMatrix.needsUpdate=true;
    }
  }
  function applyPose(height,shift){
    for(const b of bodies)b.position.y=height;
    for(const x of lifts){
      x.table.position.y=.84+height;
      x.stem.position.y=.295;
      x.stem.scale.y=.403+height;
    }
    bay.visible=shift>0;
    for(const t of trucks)t.position.x=shift;
    updateBatches();
  }
  let step=0,view='full',height=0,shift=0,motion=null,phase=0,dirty=true,cacheKey='';
  Mission.init(orbit,cfg,'整列頂升');
  function focus(name,center=true){
    view=name;
    const vertical=innerWidth/innerHeight<.94||innerHeight<=490;
    const portraitAngle=Math.max(.19,Math.min(.55,.304*innerWidth/Math.max(240,innerHeight-320)));
    const pose={
      full:[60,vertical ? portraitAngle:1.225,vertical ? 1.248:1.272,V(0,2.7,0),[-2.12,2.12,-.15,5.6,-27.46,27.46]],
      nose:[9.2,vertical ? .49:.78,1.245,V(0,1.62,leadZ+.36),[-1.88,1.88,-.1,3.23,leadZ-2.63,tip+.23]],
      axle:[8.2,vertical ? 1.04:1.20,1.37,V(1.1,2.05,0),[-.88,4.32,0,4.36,-2.2,2.2]],
      restore:[11,.76,1.29,V(1.09,2.42,0),[-1.63,4.36,0,5.65,-2.3,2.3]],
      under:[1.8,0,vertical?1.728:1.827,V(0,1.69,0),null]
    }[name];
    camera.fov=name==='full'?(vertical?8.5:14):name==='under'?71:43;
    if(name==='under')api.setGestureMode('rotate');
    camera.userData.trainBounds=pose[4];camera.userData.walk=name==='under';
    orbit.setView(pose[0],pose[1],pose[2],pose[3]);
    if(center)orbit.resetPosition();
    dirty=true;

  }

  const raiseSound=new Audio('assets/audio/raise.wav?v=3');
  const lowerSound=new Audio('assets/audio/lower.wav?v=2');
  const bogieOutSound=new Audio('assets/audio/bogie-out.wav');
  const bogieInSound=new Audio('assets/audio/bogie-in.wav');
  let activeSound;
  function playMotionSound(sound){
    activeSound?.pause();
    activeSound=sound;
    sound.currentTime=0;
    sound.play().catch(()=>{});
  }
  window.addEventListener('pagehide',()=>activeSound?.pause());

  function startLift(){
    if(motion)return;
    step=1;shift=0;phase=0;
    renderStep('full');focus('full');
    camera.userData.lockTrain=true;
    const done=()=>{
      camera.userData.lockTrain=false;

    };
    run(height?[[0,0,1350],[0,0,400],[LIFT,0,3000]]:[[0,0,340],[LIFT,0,3000]],done);
  }
  function run(stages,done){
    if(motion)return;
    motion={stages,done,start:performance.now(),y:height,x:shift};
    const [finalHeight,finalShift]=stages[stages.length-1];
    if(finalHeight!==height)playMotionSound(finalHeight>height?raiseSound:lowerSound);
    else if(finalShift!==shift)playMotionSound(finalShift>shift?bogieOutSound:bogieInSound);
    renderStep();
  }
  function go(i){
    if(motion)return;
    camera.userData.lockTrain=false;
    if(i===1&&step===0){startLift();return;}
    step=i;phase=0;shift=i===3?OUT:0;height=i>=1?LIFT:0;
    applyPose(height,shift);
    const target=['full','full','under','restore'][i];
    renderStep(target);focus(target);
  }
  function renderStep(){
    if(motion){
      Mission.show(step,step===1?1:step===2?3:4+phase,5,
        step===1?'正在升起 12 節車廂…':step===2?'正在推出轉向架…':phase===0?'轉向架正在對位…':'車體正在下降…',null);
    }else if(step===0){
      Mission.show(0,1,5,'讓 12 節車廂一起升起','升起列車',startLift,'lift');
    }else if(step===1){
      Mission.show(1,2,5,'車體升起，輪組留在軌道上','查看車底',()=>go(2));
    }else if(step===2){
      if(!shift)Mission.show(2,3,5,'把車底的轉向架移到車側','推出轉向架',()=>{
        focus('axle');
        run([[LIFT,OUT,1350]],()=>go(3));
      });
    }else if(phase===0){
      Mission.show(3,4,5,'檢修後，先讓轉向架回到原位','推回轉向架',()=>{
        run([[LIFT,0,1400]],()=>{phase=1;focus('full');});
      });
    }else if(phase===1){
      Mission.show(3,5,5,'轉向架已對準，可以降下車體','降下列車',()=>run([[0,0,1700]],()=>phase=2),'check');
    }else Mission.finish('列車復位完成');
  }

  // At full-train distances the original 0.055 near plane caused the glass
  // and roof details to share depth values with the body. Allow 32 units
  // around the train origin for the 54.88-unit deck and all moving parts.
  const cameraSpaceCenter=V();
  function fitDepthRange(){
    const depth=-cameraSpaceCenter.copy(anchor.position).applyMatrix4(camera.matrixWorldInverse).z;
    const near=camera.userData.walk ? .055 : Math.max(.055,depth-32*anchor.scale.x);
    if(camera.near===near)return;
    camera.near=near;
    camera.updateProjectionMatrix();
  }

  function animate(){
    requestAnimationFrame(animate);
    const now=performance.now();
    if(motion){
      const [y,x,d]=motion.stages[0],a=Math.min(1,Math.max(0,(now-motion.start)/d)),v=a*a*(3-2*a);
      height=motion.y+(y-motion.y)*v;shift=motion.x+(x-motion.x)*v;
      if(a===1){
        height=y;shift=x;motion.stages.shift();
        if(!motion.stages.length){const cb=motion.done;motion=null;if(cb)cb();renderStep();}
        else{motion.start=now;motion.y=y;motion.x=x;}
      }
      applyPose(height,shift);dirty=true;
    }
    fitDepthRange();
    const key=[canvas.width,canvas.height,...camera.matrixWorld.elements,...camera.projectionMatrix.elements,...anchor.position.toArray(),...anchor.quaternion.toArray(),anchor.scale.x].join(',');
    if(!dirty&&key===cacheKey)return;
    if(canvas.dataset.renderer==='software'&&now-(animate.last??-Infinity)<55)return;
    renderer.render(scene,camera);dirty=false;cacheKey=key;animate.last=now;
  }
  window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);focus(view,false);});
  canvas.addEventListener('webglcontextrestored',()=>{dirty=true;});
  go(0);animate();
  window.WebARTrainJack={open:()=>go(0),start:()=>go(0),setAnchorPose:(pos,quat,scale)=>{if(pos)anchor.position.copy(pos);if(quat)anchor.quaternion.copy(quat);if(scale)anchor.scale.setScalar(scale);dirty=true;}};
})().catch(THSRWebAR.showError);
