const mediaPipe = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32';
const model = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const assets = new URL('../scan/groundwork/', import.meta.url);

async function loadImage(name) {
  const image = new Image();
  image.src = new URL(name, assets);
  await image.decode();
  return image;
}

export async function createForeground() {
  const [shovel,mound] = await Promise.all([loadImage('shovel.webp'),loadImage('mound.webp')]);
  const draw = (ctx,clearance,reserveFullGap = false) => {
    const {width:w,height:h} = ctx.canvas;
    const moundWidth = Math.min(w*1.04,h*.58);
    const moundHeight = moundWidth*mound.height/mound.width;
    // The lower quarter of the mound artwork is clear of lettering.
    const bottom = h - (reserveFullGap ? clearance : Math.max(0,clearance - moundHeight*.25));
    const shovelHeight = Math.min(h*.41,w*.78);
    const shovelWidth = shovelHeight*shovel.width/shovel.height;
    ctx.drawImage(shovel,w*.5-shovelWidth*.77,bottom-moundHeight*.78-shovelHeight,shovelWidth,shovelHeight);
    ctx.drawImage(mound,(w-moundWidth)/2,bottom-moundHeight,moundWidth,moundHeight);
  };
  draw.group = (ctx,height,top,closeUp) => {
    const h = closeUp ? 435 : height*.54;
    const w = h*shovel.width/shovel.height;
    const y = closeUp ? 868 : top+height*.37;
    ctx.drawImage(shovel,543-w*.47,y,w,h);
    const mw=1160, mh=mw*mound.height/mound.width;
    ctx.drawImage(mound,(1086-mw)/2,1448-mh+22,mw,mh);
  };
  return draw;
}

export async function createZoneFace() {
  const [{FaceLandmarker, FilesetResolver}, THREE, {GLTFLoader}, helmet] = await Promise.all([
    import(mediaPipe + '/vision_bundle.mjs'),
    import('https://cdn.jsdelivr.net/npm/three@0.180.0/+esm'),
    import('https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js/+esm'),
    fetch(new URL('helmet.glb',assets)).then(response => {
      if (!response.ok) throw new Error('helmet');
      return response.arrayBuffer();
    })
  ]);
  const glb = await new GLTFLoader().parseAsync(helmet,assets.href);
  // The supplied mesh is Y-up, with its brim pointing toward +X and -Z.
  // Use its local geometry without the presentation rotation of the FBX parent.
  const shell = glb.scene.getObjectByName('Body_1_Mtl1_0');
  shell.position.set(0,0,0);
  shell.rotation.set(0,-2.1,0);
  shell.material.roughness = .42;
  const bounds = new THREE.Box3().setFromObject(shell.removeFromParent(), true);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  shell.position.set(-center.x, -bounds.min.y - .09*size.y, -center.z);
  const head = new THREE.Group();
  head.add(shell);
  head.scale.setScalar(1 / size.x);
  const scene = new THREE.Scene();
  const light = new THREE.DirectionalLight(0xfff9ec, 2.2);
  light.position.set(-3,5,4);
  scene.add(head,light,new THREE.HemisphereLight(0xffffff,0xaaa5a1,1.65));
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.01,10);
  camera.position.z = 4;
  const renderer = new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(512,512,false);
  const rotation = new THREE.Matrix4();
  const orientation = new THREE.Quaternion();
  let visible = false;
  function close() {
    shell.geometry.dispose();
    shell.material.dispose();
    renderer.dispose();
  }
  let detector;
  try {
    detector = await FaceLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(mediaPipe + '/wasm'), {
      baseOptions:{modelAssetPath:model}, runningMode:'VIDEO', numFaces:1,
      outputFacialTransformationMatrixes:true
    });
  } catch (error) {
    close();
    throw error;
  }

  return {
    detectForVideo(video,time) {
      const result = detector.detectForVideo(video,time);
      const points = result.faceLandmarks[0];
      const matrix = result.facialTransformationMatrixes?.[0];
      if (!points || !matrix) {
        visible = false;
        return null;
      }
      rotation.fromArray(matrix.data);
      orientation.setFromRotationMatrix(rotation.extractRotation(rotation)).normalize();
      head.quaternion.slerp(orientation, visible ? .65 : 1);
      renderer.render(scene,camera);
      visible = true;
      return points;
    },
    draw(ctx,points,video) {
      const {width:w,height:h} = ctx.canvas;
      if (points) {
        const scale = Math.max(w/video.videoWidth,h/video.videoHeight);
        const vw = video.videoWidth*scale, vh = video.videoHeight*scale;
        const left = points[234], right = points[454];
        const faceWidth = Math.hypot((right.x-left.x)*vw,(right.y-left.y)*vh,(right.z-left.z)*vw);
        // Seat the brim just below the hairline, centered between both temples.
        const forehead = points[10];
        const x = w/2 + (.72*forehead.x + .14*(left.x+right.x) - .5)*vw;
        const y = h/2 + (forehead.y-.5)*vh + faceWidth*.055;
        const radius = faceWidth*1.33;
        ctx.drawImage(renderer.domElement,x-radius,y-radius,radius*2,radius*2);
      }
    },
    close() {
      detector.close();
      close();
    }
  };
}
