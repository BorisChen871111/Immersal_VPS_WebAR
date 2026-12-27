// WebGL 2 無法使用時，以相同的場景、相機與 GLB 網格繪製低解析度畫面。
function createDisplay(canvas){
  let gl;
  try{gl=canvas.getContext('webgl2',{alpha:true,antialias:true});}catch(e){gl=null;}
  if(gl){
    canvas.dataset.renderer='webgl2';
    return new THREE.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});
  }
  canvas.dataset.renderer='software';
  const ctx=canvas.getContext('2d',{alpha:true});
  const vp=new THREE.Matrix4(),mvp=new THREE.Matrix4(),nmat=new THREE.Matrix3();
  const normal=new THREE.Vector3(),color=new THREE.Color();
  const sun=new THREE.Vector3(.42,.78,.52).normalize();
  let w,h,frame,depth,last=-Infinity;
  function setSize(width,height){
    const scale=Math.min(1.25,940/Math.max(width,height));
    canvas.width=w=Math.max(1,Math.round(width*scale));
    canvas.height=h=Math.max(1,Math.round(height*scale));
    frame=ctx.createImageData(w,h);depth=new Float32Array(w*h);
  }
  const frustum=THREE.Frustum?new THREE.Frustum():null;
  const isTrain=window.__FALLBACK_CFG.id==='09';
  function draw(mesh){
    if(isTrain&&frustum&&!frustum.intersectsObject(mesh))return;
    const mat=mesh.material, geo=mesh.geometry, attr=geo.attributes.position;
    let tex=null;
    if(mat?.map && mesh.name.includes('Finish')){
      if(!mat.userData.pixels){
        try{
          const img=mat.map.image;
          const surface=document.createElement('canvas');surface.width=img.width;surface.height=img.height;
          const g=surface.getContext('2d');g.drawImage(img,0,0);mat.userData.pixels=g.getImageData(0,0,img.width,img.height);
        }catch(e){mat.userData.pixels=false;}
      }
      tex=mat.userData.pixels;
    }
    if(!attr||!mat?.color||mat.opacity===0||(mat.map&&!mesh.name.includes('Finish')))return;
    let idx=geo.index?.array,n=attr.count;
    let v=new Float32Array(n*3),nearCut=false; const dist=isTrain?new Float32Array(n):null;
    mvp.multiplyMatrices(vp,mesh.matrixWorld); nmat.getNormalMatrix(mesh.matrixWorld);
    const e=mvp.elements;
    for(let i=0;i<n;i++){
      const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),j=i*3;
      const d=e[3]*x+e[7]*y+e[11]*z+e[15];
      if(isTrain){dist[i]=d;if(d<.055)nearCut=true;}
      v[j]=(1+(e[0]*x+e[4]*y+e[8]*z+e[12])/d)*w*.5;
      v[j+1]=(1-(e[1]*x+e[5]*y+e[9]*z+e[13])/d)*h*.5;
      v[j+2]=1/d;
    }
    // 車底視角的相機可能在一節車或一段軌道中央，裁掉近裁切面後方的部分。
    let uv=tex&&geo.attributes.uv?.array,normalIndex;
    if(nearCut){
      const cuts=[],faces=[],out=Array.from(v),coords=uv?Array.from(uv):null;
      normalIndex=[];
      function intersection(i,k){
        const d0=dist[i], d1=dist[k], f=(.055-d0)/(d1-d0),p=out.length/3;
        const a=3*i,b=3*k,t=attr.array;
        const x=t[a]+(t[b]-t[a])*f,y=t[a+1]+(t[b+1]-t[a+1])*f,z=t[a+2]+(t[b+2]-t[a+2])*f;
        out.push((1+(e[0]*x+e[4]*y+e[8]*z+e[12])/.055)*w*.5,(1-(e[1]*x+e[5]*y+e[9]*z+e[13])/.055)*h*.5,1/.055);
        if(coords)coords.push(uv[2*i]+(uv[2*k]-uv[2*i])*f,uv[2*i+1]+(uv[2*k+1]-uv[2*i+1])*f);
        normalIndex[p]=i;return p;
      }
      for(let a=0;a<(idx?idx.length:n);a+=3){
        cuts.length=0;
        for(let j=0;j<3;j++){
          const i=idx?idx[a+j]:a+j,b=a+(j+1)%3,k=idx?idx[b]:b;
          if(dist[i]>=.055)cuts.push(i);
          if((dist[i]>=.055)!==(dist[k]>=.055))cuts.push(intersection(i,k));
        }
        for(let j=2;j<cuts.length;j++)faces.push(cuts[0],cuts[j-1],cuts[j]);
      }
      v=out;idx=faces;uv=coords;
    }
    const pixels=frame.data,opacity=mat.transparent?mat.opacity:1;
    for(let i=0;i<(idx?idx.length:n);i+=3){
      const a=(idx?idx[i]:i)*3,b=(idx?idx[i+1]:i+1)*3,c=(idx?idx[i+2]:i+2)*3;
      const za=v[a+2],zb=v[b+2],zc=v[c+2];
      if(Math.min(za,zb,zc)<=0||Math.max(za,zb,zc)>20)continue;
      const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
      const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));
      const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
      if(x0>x1||y0>y1)continue;
      const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(Math.abs(area)<.0001)continue;
      color.copy(mat.color);
      if(mat.isMeshStandardMaterial){
        let light=.65;
        if(geo.attributes.normal){
          normal.fromBufferAttribute(geo.attributes.normal,normalIndex?.[a/3]??(a/3)).applyMatrix3(nmat).normalize();
          light=.38+.85*Math.max(0,normal.dot(sun));
        }
        color.multiplyScalar(light).add(mat.emissive);
      }
      color.convertLinearToSRGB();
      const r=Math.min(255,color.r*255),g=Math.min(255,color.g*255),blue=Math.min(255,color.b*255);
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const px=x+.5-ax,py=y+.5-ay;
        const q=(px*(cy-ay)-py*(cx-ax))/area;
        if(q<0||q>1)continue;
        const t=((bx-ax)*py-(by-ay)*px)/area, u=1-q-t;
        if(t<0||u<0 || (mat.wireframe&&Math.min(u,q,t)>.035))continue;
        const di=u*za+q*zb+t*zc,k=y*w+x;
        if(di<depth[k])continue;
        const j=k*4;
        if(tex&&geo.attributes.uv){

          const uu=(u*za*uv[2*a/3]+q*zb*uv[2*b/3]+t*zc*uv[2*c/3])/di;
          const vv=(u*za*uv[2*a/3+1]+q*zb*uv[2*b/3+1]+t*zc*uv[2*c/3+1])/di;
          const pos=4*((((vv%1+1)%1*tex.height)|0)*tex.width+(((uu%1+1)%1*tex.width)|0));
          pixels[j]=tex.data[pos]*r/255;pixels[j+1]=tex.data[pos+1]*g/255;pixels[j+2]=tex.data[pos+2]*blue/255;pixels[j+3]=255;
        }else if(opacity>=1){
          pixels[j]=r;pixels[j+1]=g;pixels[j+2]=blue;pixels[j+3]=255;
        }else{
          const mix=pixels[j+3]/255*(1-opacity),alpha=opacity+mix;
          pixels[j]=(r*opacity+pixels[j]*mix)/alpha;pixels[j+1]=(g*opacity+pixels[j+1]*mix)/alpha;
          pixels[j+2]=(blue*opacity+pixels[j+2]*mix)/alpha;pixels[j+3]=255*alpha;
        }
        if(mat.depthWrite)depth[k]=di;
      }
    }
  }
  function render(scene,camera){
    const now=performance.now();if(now-last<40)return;
    last=now;
    frame.data.fill(0);depth.fill(0);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(isTrain&&frustum)frustum.setFromProjectionMatrix(vp);
    const translucent=[];
    scene.traverseVisible(m=>{if(m.isMesh){if(m.material.transparent)translucent.push(m);else draw(m);}});
    translucent.forEach(draw);ctx.putImageData(frame,0,0);
  }
  return {setPixelRatio(){},setSize,render};
}

// js/webar-core.js — 台灣高鐵探索館 WebAR 手機直式核心引擎（含上方視區構圖校準 + 按住拖動模型位置）
window.THSRWebAR = (function(){
  let cameraActive = false, mediaStream = null, muted = false, audioCtx = null, sheetExpanded = false;
  let gestureMode = 'rotate'; // 'rotate' | 'move'
  const audioBank = {};

  function preloadAudio(audioMap){
    if(!audioMap) return;
    Object.entries(audioMap).forEach(([key, url])=>{
      try{ const a = new Audio(window.__THSR_ASSETS?.[url]||url); a.preload = 'auto'; audioBank[key] = a; }catch(e){}
    });
  }

  function playSound(name, fallbackFreq=560){
    if(muted) return;
    if(audioBank[name]){
      try{
        audioBank[name].currentTime = 0;
        const p = audioBank[name].play();
        if(p && p.catch) p.catch(()=>synthTone(fallbackFreq));
        return;
      }catch(e){}
    }
    synthTone(fallbackFreq);
  }

  function synthTone(freq, dur=0.09, type='sine', vol=0.08){
    if(muted) return;
    try{
      if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if(audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(); osc.stop(audioCtx.currentTime + dur);
    }catch(e){}
  }

  function setupStudioScene(renderer, scene){
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.07;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const hemi = new THREE.HemisphereLight(0xd8eef2, 0x71899c, 1.65);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff9f0, 2.05);
    keyLight.position.set(7, 12, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x9ce3ef, 0.92);
    rimLight.position.set(-7, 4, -6);
    scene.add(rimLight);
  }

  // 僅校正載入後的副本。這批資產有些三角面頂點順序與頂點法線相反。
  function alignNormals(group){
    const fixed=new Set();
    const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3(),sum=new THREE.Vector3();
    group.traverse(obj=>{
      const g=obj.geometry;
      if(!obj.isMesh||!g?.index||!g.attributes.normal||fixed.has(g))return;
      fixed.add(g);
      const {position,normal}=g.attributes,index=g.index.array;
      let count=0;
      for(let i=0;i<index.length;i+=3){
        const ia=index[i],ib=index[i+1],ic=index[i+2];
        a.fromBufferAttribute(position,ia);
        b.fromBufferAttribute(position,ib).sub(a);
        c.fromBufferAttribute(position,ic).sub(a);
        sum.fromBufferAttribute(normal,ia).add(n.fromBufferAttribute(normal,ib)).add(n.fromBufferAttribute(normal,ic));
        if(b.cross(c).dot(sum)<-1e-12){index[i+1]=ic;index[i+2]=ib;count++;}
      }
      if(count)g.index.needsUpdate=true;
    });
  }
  function calibrateMaterial(obj){
    obj.traverse(child => {
      if(child.isMesh && child.material){
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach(m => {
          if(m.color && m.color.r > 0.90 && m.color.g > 0.90 && m.color.b > 0.90){
            m.color.multiplyScalar(0.88);
          }
          if(typeof m.roughness === 'number' && m.roughness < 0.40){
            m.roughness = 0.42;
          }
          if(typeof m.metalness === 'number' && m.metalness > 0.65 && !m.envMap){
            m.metalness = 0.35;
          }
          m.needsUpdate = true;
        });
      }
    });
  }

  let camTicket=0;
  function stopCamera(){
    if(mediaStream)mediaStream.getTracks().forEach(t=>t.stop());
    mediaStream=null;
    const video=document.getElementById('arVideo'), btn=document.getElementById('camToggleBtn');
    video.srcObject=null; video.style.display='none';cameraActive=false;
    document.getElementById('studioBg').style.opacity='1';
    btn.classList.remove('active');btn.textContent='📷 實景';btn.setAttribute('aria-pressed','false');
  }
  async function toggleCamera(forceState){
    const video=document.getElementById('arVideo'),btn=document.getElementById('camToggleBtn');
    const target=typeof forceState==='boolean'?forceState:!cameraActive;
    const ticket=++camTicket;
    if(!target){stopCamera();playSound('click',440);return;}
    btn.disabled=true;
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('無相機介面');
      const stream=parent.engineerSession?.camera(window) ?? await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
      if(ticket!==camTicket){stream.getTracks().forEach(t=>t.stop());return;}
      mediaStream=stream;
      video.srcObject=stream;video.muted=true;video.style.display='block';await video.play();
      if(ticket!==camTicket)return;
      stream.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>{if(mediaStream===stream)stopCamera();}));
      document.getElementById('studioBg').style.opacity='0';cameraActive=true;
      btn.classList.add('active');btn.textContent='📷 實景中';btn.setAttribute('aria-pressed','true');
      playSound('click',660);
    }catch(err){
      if(ticket!==camTicket)return;
      stopCamera();
      notice(err.name==='NotAllowedError'?'未取得相機權限，可繼續操作 3D 模型。':'無法使用相機。請確認有可用的鏡頭，並透過 HTTPS 開啟。');
    }finally{btn.disabled=false;}
  }
  window.addEventListener('pagehide',()=>{++camTicket;stopCamera();});

  // Portrait-Upper-Viewport Camera & Interactive Model Dragging Controller
  function createOrbitController(domEl, camera, targetVec, opts={}){
    let spherical = { radius: opts.radius || 7.5, theta: opts.theta || 0.48, phi: opts.phi || 1.12 };
    const minR = opts.minRadius || 0.85, maxR = opts.maxRadius || 24;
    const minPhi = opts.minPhi || 0.18, maxPhi = opts.maxPhi || 1.52;
    let target = targetVec.clone();
    let defaultState = { ...spherical, target: target.clone() };
    let anchorGroup = null;
    let baseAnchorPos = new THREE.Vector3(0, 0, 0);

    let isDown = false, activeButton = 0, lastX = 0, lastY = 0;
    let pinchDist = 0, lastMidX = 0, lastMidY = 0;

    function setAnchorGroup(grp){
      anchorGroup = grp;
      if(anchorGroup) baseAnchorPos.copy(anchorGroup.position);
    }

    // 模型視野依操作面板實際高度計算，手動縮放則保留使用者的倍率。
    const hud = document.getElementById('hudSheet');
    const bar = document.querySelector('.gesture-bar');
    const id = window.__FALLBACK_CFG.id;
    let fitScale=1, offX=0, offY=0;
    function fitView(){
      const w=Math.max(1,window.innerWidth), h=Math.max(1,window.innerHeight);
      const landscape=h<=490&&w>h&&!hud.classList.contains('photo-hidden');
      const areaWidth=landscape?w*.53:w;
      const top=bar.getBoundingClientRect().bottom+6;
      const bottom=landscape?h-6:hud.classList.contains('photo-hidden') ? h-60 : hud.getBoundingClientRect().top-6;
      const avail=Math.max(96,bottom-top);
      const t=defaultState.target;
      const step=Number(document.getElementById('stepBody').dataset.step || 0);
      const r=defaultState.radius;
      let box;
      if(id==='04') box=step===2?[-1.64,2.62,0,2.85,-2.8,4]:[-1.62,1.62,0,2.85,-2.72,step===1?4:3.45];
      if(id==='06') box=step===2?[-4.3,4.3,0,2.4,-1.4,1.4]:[-2.05,2.05,0,3.7,-1.45,1.45];
      if(id==='08') box=step===2?[-.65,.65,0,1.8,t.z-1.45,t.z+1.45]:[-.6,.6,0,1.8,-3.2,3.2];
      if(id==='09')box=camera.userData.trainBounds;
      const k=h/(2*Math.tan(camera.fov*Math.PI/360));
      offX=(areaWidth-w)/2;offY=(top+avail/2)-h/2; fitScale=1;
      if(box){
        const th=defaultState.theta,ph=defaultState.phi, s=Math.sin(th),c=Math.cos(th), sp=Math.sin(ph),cp=Math.cos(ph);
        const points=[];
        for(const x of box.slice(0,2)) for(const y of box.slice(2,4)) for(const z of box.slice(4)){
          const u=x-t.x,v=y-t.y,l=z-t.z,q=u*s+l*c;
          points.push([u*c-l*s,v*sp-q*cp,q*sp+v*cp]);
        }
        function bounds(dist){
          let x1=Infinity,x2=-Infinity,y1=Infinity,y2=-Infinity;
          for(const [u,v,z] of points){
            const f=k/Math.max(.01,dist-z);
            x1=Math.min(x1,u*f);x2=Math.max(x2,u*f);
            y1=Math.min(y1,-v*f);y2=Math.max(y2,-v*f);
          }
          return {x1,x2,y1,y2};
        }
        let lo=r*(id==='08'&&step===2 ? .72 : .78),hi=id==='09'?470:85;
        for(let i=0;i<15;i++){
          const mid=(lo+hi)/2,b=bounds(mid);
          if(b.x2-b.x1>areaWidth*.91 || b.y2-b.y1>avail*.92) lo=mid; else hi=mid;
        }
        const b=bounds(hi);
        offX-=(b.x1+b.x2)/2;offY-=(b.y1+b.y2)/2;
        fitScale=hi/r;
      }
      updateCamera();
    }
    function updateCamera(){
      const walk=camera.userData.walk;
      spherical.phi=walk?Math.max(.36,Math.min(2.83,spherical.phi)):Math.max(minPhi,Math.min(maxPhi,spherical.phi));
      spherical.radius=Math.max(minR,Math.min(maxR,spherical.radius));
      if(walk)camera.fov=Math.max(30,Math.min(94,71*spherical.radius/defaultState.radius));
      const effR=Math.min(camera.far*.78,spherical.radius*fitScale);
      const sinPhi=Math.sin(spherical.phi),w=Math.max(1,window.innerWidth),h=Math.max(1,window.innerHeight);
      camera.position.set(target.x+effR*sinPhi*Math.sin(spherical.theta),target.y+effR*Math.cos(spherical.phi),target.z+effR*sinPhi*Math.cos(spherical.theta));
      if(walk){
        camera.position.copy(target);
        camera.lookAt(target.x-sinPhi*Math.sin(spherical.theta),target.y-Math.cos(spherical.phi),target.z-sinPhi*Math.cos(spherical.theta));
      }else camera.lookAt(target);
      camera.setViewOffset(w,h,-offX,-offY,w,h);
      camera.updateMatrixWorld();
    }
    if(window.ResizeObserver){
      const ro=new ResizeObserver(fitView);
      ro.observe(hud);ro.observe(bar);
    }
    window.addEventListener('resize',fitView);
    hud.addEventListener('transitionend',fitView);
    function resetPosition(){
      if(anchorGroup) anchorGroup.position.copy(baseAnchorPos);
      spherical={radius:defaultState.radius,theta:defaultState.theta,phi:defaultState.phi};
      target.copy(defaultState.target);
      fitView();
    }

    function panModelByScreenDelta(dx, dy){
      if(!anchorGroup) return;
      if(camera.userData.walk){
        target.x=Math.min(.70,Math.max(-.70,target.x-dx*.003));
        target.z=Math.min(25.8,Math.max(-25.8,target.z-dy*.021));
        updateCamera();return;
      }
      const dist = camera.position.distanceTo(target);
      const factor=2*dist*Math.tan(camera.fov*Math.PI/360)/Math.max(1,window.innerHeight);
      // Camera right & up vectors in world space
      const right = new THREE.Vector3();
      const up = new THREE.Vector3();
      camera.matrixWorld.extractBasis(right, up, new THREE.Vector3());
      anchorGroup.position.addScaledVector(right, dx * factor);
      anchorGroup.position.addScaledVector(up, -dy * factor);
    }

    domEl.addEventListener('contextmenu', e=>e.preventDefault());

    domEl.addEventListener('pointerdown', e=>{
      if(!e.isPrimary && e.pointerType==='touch')return;
      isDown = true; activeButton = e.button; lastX = e.clientX; lastY = e.clientY;
      if(gestureMode === 'move' || activeButton === 2){
        domEl.classList.add('dragging-model');
      }
    });
    window.addEventListener('pointermove', e=>{
      if(camera.userData.lockTrain||!isDown || pinchDist > 0) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      if(gestureMode === 'move' || activeButton === 2){
        panModelByScreenDelta(dx, dy);
      } else {
        spherical.theta -= dx * 0.008;
        spherical.phi -= dy * 0.007;
        updateCamera();
      }
    });
    window.addEventListener('pointerup', ()=>{
      isDown = false;
      domEl.classList.remove('dragging-model');
    });

    window.addEventListener('pointercancel',()=>{isDown=false;pinchDist=0;domEl.classList.remove('dragging-model');});
    window.addEventListener('blur',()=>{isDown=false;pinchDist=0;domEl.classList.remove('dragging-model');});
    domEl.addEventListener('wheel', e=>{ e.preventDefault(); if(camera.userData.lockTrain)return; if(id==='09')spherical.radius*=Math.exp(Math.max(-.3,Math.min(.3,e.deltaY*.0012)));else spherical.radius += e.deltaY * 0.006; updateCamera(); }, { passive: false });

    domEl.addEventListener('touchstart', e=>{
      if(e.touches.length === 2){
        pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        lastMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        lastMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      }
    }, { passive: true });
    domEl.addEventListener('touchmove', e=>{
      if(!camera.userData.lockTrain&&e.touches.length === 2 && pinchDist > 0){
        const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        // Two-finger pinch zoom + simultaneous two-finger drag to reposition model!
        spherical.radius *= (pinchDist / Math.max(1,dist));
        panModelByScreenDelta(midX - lastMidX, midY - lastMidY);
        pinchDist = dist; lastMidX = midX; lastMidY = midY;
        updateCamera();
      }
    }, { passive: true });
    domEl.addEventListener('touchend', ()=>{ pinchDist = 0; });

    updateCamera();
    return {
      setAnchorGroup,updateCamera,fitView,resetPosition,
      setView(r,th,ph,newTarget){
        defaultState={radius:r,theta:th,phi:ph,target:(newTarget||target).clone()};
        spherical={radius:r,theta:th,phi:ph};
        target.copy(defaultState.target);
        fitView();
      }
    };
  }

  function setSheetExpanded(exp){
    sheetExpanded = !!exp;
    const sheet = document.getElementById('hudSheet');
    const btn = document.getElementById('expandSheetBtn');
    if(sheet) sheet.classList.toggle('expanded', sheetExpanded);
    if(btn) btn.setAttribute('aria-expanded',String(sheetExpanded));
    if(btn) btn.textContent = sheetExpanded ? '▾ 收合看 3D 模型' : '📖 展開大字解說 ▴';
  }

  function setGestureMode(mode){
    gestureMode = mode;
    const rBtn = document.getElementById('modeRotateBtn');
    const mBtn = document.getElementById('modeMoveBtn');
    if(rBtn) rBtn.classList.toggle('active', mode === 'rotate');
    if(mBtn) mBtn.classList.toggle('active', mode === 'move');
    playSound('click', mode === 'move' ? 640 : 520);
  }

  function unlockStamp(id){
    if (parent.engineerSession?.complete(window,id)) playSound('success',784);
    renderPassportUI();
  }
  function renderPassportUI(){
    parent.engineerSession?.render(document);
  }

  function notice(message){
    const el=document.getElementById('arNotice');
    el.textContent=message; el.hidden=false;
    clearTimeout(notice.timer); notice.timer=setTimeout(()=>{el.hidden=true;},5200);
  }

  async function loadConfig(url,fallbackObj){
    if(location.protocol==='file:' || window.__THSR_COLLECTION) return fallbackObj;
    const ctrl=new AbortController();
    const timer=setTimeout(()=>ctrl.abort(),3500);
    try{
      const res=await fetch(url,{signal:ctrl.signal});
      if(res.ok){
        const cfg=await res.json();
        if(cfg.id===fallbackObj.id&&cfg.steps?.length===4&&cfg.assets?.models&&cfg.tabs?.length===4) return cfg;
      }
    }catch(_){ /* use the bundled copy */ }
    finally{ clearTimeout(timer); }
    return fallbackObj;
  }
  async function loadGLBModel(url,fallbackBuilder){
    const data=window.__THSR_ASSETS?.[url];
    const loader=new THREE.GLTFLoader();
    const parse=buf=>new Promise((resolve,reject)=>loader.parse(buf,'',resolve,reject));
    let result;
    // 在 HTTP 部署優先讀取可替換的獨立模型。本機與合輯直接解碼同一份 GLB。
    if(location.protocol!=='file:' && !window.__THSR_COLLECTION){
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),20000);
      try{
        const res=await fetch(url,{signal:controller.signal});
        if(res.ok) result=await parse(await res.arrayBuffer());
      }catch(_){}
      finally{clearTimeout(timeout);}
    }
    if(!result && data){
      try{
        const binary=atob(data.slice(data.indexOf(',')+1));
        const bytes=new Uint8Array(binary.length);
        for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
        result=await parse(bytes.buffer);
      }catch(e){ console.warn('GLB',url,e); }
    }
    const group=result?.scene || fallbackBuilder();
    if(!result) notice('部分模型讀取失敗，已切換為簡化模型。');
    if(result && window.__FALLBACK_CFG.id!=='09')alignNormals(group);
    if(window.__FALLBACK_CFG.id!=='09')calibrateMaterial(group);
    group.userData.asset=url;
    group.userData.modelSource=result?'glb':'fallback';
    return { group,source:group.userData.modelSource };
  }

  function loadTexture(url){
    const src=window.__THSR_ASSETS?.[url]||url;
    return new Promise(resolve=>{
      const timer=setTimeout(()=>resolve(null),2500);
      new THREE.TextureLoader().load(src,tex=>{clearTimeout(timer);resolve(tex);},undefined,()=>{clearTimeout(timer);resolve(null);});
    });
  }
  function showError(e){
    console.error(e);
    const el=document.getElementById('stepBody');
    el.innerHTML='<h2 class="card-title">3D 場景未能啟動</h2><p>請使用新版 Edge、Chrome 或 Safari 開啟。若是分項版，請確認資料夾已完整解壓縮。</p>';
    const next=document.getElementById('nextBtn');
    next.textContent='重新載入';next.disabled=false;next.onclick=()=>location.reload();
  }


  function initCommonUI(orbitCtrl){
    renderPassportUI();
    const camBtn = document.getElementById('camToggleBtn');
    if(camBtn) camBtn.onclick = ()=>toggleCamera();
    const muteBtn = document.getElementById('muteBtn');
    if(muteBtn) muteBtn.onclick = ()=>{ muted = !muted; if(muted)Object.values(audioBank).forEach(a=>a.pause()); muteBtn.textContent = muted ? '🔇' : '🔊'; };
    const stampBtn = document.getElementById('stampBtn');
    const modal = document.getElementById('passportModal');
    if(stampBtn && modal){
      stampBtn.onclick = ()=>{ renderPassportUI(); modal.classList.add('open'); };
      modal.onclick = e=>{ if(e.target === modal) modal.classList.remove('open'); };
    }
    const expandBtn = document.getElementById('expandSheetBtn');
    if(expandBtn) expandBtn.onclick = ()=>{ setSheetExpanded(!sheetExpanded); playSound('click', 520); };
    const restoreBtn = document.getElementById('restoreHudBtn');
    const sheet = document.getElementById('hudSheet');
    if(restoreBtn && sheet){
      restoreBtn.onclick = ()=>{ sheet.classList.remove('photo-hidden'); restoreBtn.style.display = 'none'; orbitCtrl?.fitView(); };
    }
    const rBtn = document.getElementById('modeRotateBtn');
    const mBtn = document.getElementById('modeMoveBtn');
    const rstBtn = document.getElementById('resetPosBtn');
    if(rBtn) rBtn.onclick = ()=>setGestureMode('rotate');
    if(mBtn) mBtn.onclick = ()=>setGestureMode('move');
    if(rstBtn && orbitCtrl) rstBtn.onclick = ()=>{ orbitCtrl.resetPosition(); playSound('click', 580); };
  }

  return { showError, preloadAudio, playSound, setupStudioScene, calibrateMaterial, toggleCamera, unlockStamp, renderPassportUI, createOrbitController, setSheetExpanded, setGestureMode, loadConfig, loadGLBModel, loadTexture, initCommonUI };
})();
