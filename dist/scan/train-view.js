import { Scene, Group, WebGLRenderer, OrthographicCamera, HemisphereLight,
  DirectionalLight, Box3, Vector3, GLTFLoader, MeshoptDecoder } from './trains/viewlib.js';

function release(model) {
  const resources = new Set();
  model.traverse(node=>{
    if (!node.isMesh) return;
    resources.add(node.geometry);
    for (const material of [node.material].flat()) {
      resources.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
    }
  });
  for (const item of resources) {
    if (item.isTexture) item.image?.close?.();
    item.dispose();
  }
}

export function createTrainView(canvas, isButtonTap) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const renderer = new WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(1.75,devicePixelRatio || 1));
  const scene = new Scene(), pivot = new Group();
  const camera = new OrthographicCamera(-1,1,1,-1,.1,30);
  camera.position.z = 10;
  const sun = new DirectionalLight(0xfff4df,2.1);
  sun.position.set(-3,5,4);
  const rim = new DirectionalLight(0xd6ebff,2.4);
  rim.position.set(2,3,-4);
  scene.add(pivot,sun,rim,new HemisphereLight(0xffffff,0xd4e2f0,1.85));
  const touches = new Map();
  let model, animation, pending, landscape, zoom = 1;
  const localBox = new Box3(), rotatedBox = new Box3();
  function render() {
    pending = null;
    if (!model) return;
    // Keep the train inside the viewport when turned upright.
    pivot.updateMatrix();
    rotatedBox.copy(localBox).applyMatrix4(pivot.matrix);
    const extent = Math.max(rotatedBox.max.y,-rotatedBox.min.y);
    camera.zoom = zoom * Math.min(1,camera.top*.88/extent);
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  function invalidate() {
    if (!pending && model) pending = requestAnimationFrame(render);
  }
  function resize() {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!model || !w || !h) return;
    if (landscape !== (w > h)) zoom = 1;
    landscape = w > h;
    renderer.setSize(w,h,false);
    camera.right = w / Math.min(w,h*1.48);
    camera.left = -camera.right;
    camera.top = camera.right*h/w;
    camera.bottom = -camera.top;
    render();
  }
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener('webglcontextrestored',invalidate);
  document.addEventListener('visibilitychange',()=>{
    touches.clear();
    if (!document.hidden) invalidate();
  });
  window.addEventListener('blur',()=>touches.clear());
  function clear() {
    touches.clear();
    animation?.cancel();
    cancelAnimationFrame(pending);
    pending = null;
    if (!model) return;
    pivot.remove(model);
    release(model);
    model = null;
    renderer.clear();
    renderer.renderLists.dispose();
  }
  async function show(bytes,origin,current) {
    const {scene:train} = await loader.parseAsync(bytes,'');
    if (!current()) { release(train); return; }
    clear();
    model = train;
    const bounds = new Box3().setFromObject(train,true);
    const size = bounds.getSize(new Vector3());
    localBox.setFromCenterAndSize(new Vector3(),size);
    // Both 700T exports use a different longitudinal axis from the European stock.
    const length = Math.max(size.x,size.z);
    if (!Number.isFinite(length) || length<=0) throw new Error('Invalid train bounds');
    train.position.sub(bounds.getCenter(new Vector3()));
    pivot.add(train);
    pivot.scale.setScalar(1.84/length);
    pivot.rotation.set(.32, size.z>size.x ? -1.02 : .55,0,'XYZ');
    zoom = 1;
    resize();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const dx=origin.left+origin.width/2-canvas.clientWidth/2;
      const dy=origin.top+origin.height/2-canvas.clientHeight/2;
      const k=Math.min(.52,Math.max(.09,origin.width/canvas.clientWidth));
      animation=canvas.animate([
        {transform:'translate('+dx+'px,'+dy+'px) scale('+k+')',opacity:.55},
        {transform:'translate(0,0) scale(1)',opacity:1}
      ],{duration:680,easing:'cubic-bezier(.2,.7,.23,1)'});
    }
  }

  function rotate(dx,dy) {
    pivot.rotation.y+=dx;
    pivot.rotation.x=Math.max(-1.55,Math.min(1.55,pivot.rotation.x+dy));
    invalidate();
  }
  function magnify(ratio) {
    zoom=Math.max(.65,Math.min(3,zoom*ratio));
    invalidate();
  }
  function span() {
    const [a,b]=touches.values();
    return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
  }
  canvas.onpointerdown=e=>{
    // A new primary contact starts a fresh gesture, even after an interrupted pinch.
    if (e.isPrimary) touches.clear();
    if (!model || touches.size>=2) return;
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,e);
  };
  canvas.onpointermove=e=>{
    const prev=touches.get(e.pointerId);
    if (!prev) return;
    if (isButtonTap()) {
      // Keep an up-to-date pinch origin during the tap tolerance window.
      touches.set(e.pointerId,e);
      return;
    }
    const before=touches.size===2 && span();
    touches.set(e.pointerId,e);
    if (before) magnify(span()/before);
    else rotate((e.clientX-prev.clientX)*.012,(e.clientY-prev.clientY)*.01);
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
  canvas.onwheel=e=>{ e.preventDefault(); magnify(Math.exp(-e.deltaY*.001)); };
  canvas.onkeydown=e=>{
    const direction={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}[e.key];
    if (direction) {e.preventDefault();rotate(...direction);}
  };
  return {show,clear};
}
