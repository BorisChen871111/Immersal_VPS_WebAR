import {enterGate,resetGate} from './ticket.js?v=3';
import {award,renderPassport} from './engineering/passport.js?v=8';
import {setupZonePhotos} from '../js/zone-photos.js?v=22';

import {prepareMatte} from './photo-matte.js?v=2';

const byId = id => document.getElementById(id);
const feed = byId('feed');
const photos = setupZonePhotos({
  feed, testMode:true,
  createPortrait:async () => (await import('./portrait.js?v=8')).createPortrait(),
  prepareMatte:new URLSearchParams(location.search).get('photo') === 'standard' ? null : prepareMatte,
  shutterIcon:byId('takePhoto').querySelector('img')
});
const start = byId('start');
const entryStatus=byId('entryStatus');
const models = byId('models');
const noseWave = byId('noseWave');
const wave = noseWave.querySelector('img');
const waveURL = './scan/nose/wave-ui.webp';
const playNose = byId('playNose');
const clips = [
  ['進入隧道','entry'], ['波向前傳','travel'], ['隧道出口','exit']
];
let playing = null;
function pauseClip() {
  playing?.pause();
  playing = null;
  playNose.hidden = true;
}
function playClip() {
  const movie = cards[current]?.querySelector('video');
  if (!movie || !book.open || turning || document.hidden) return;
  playing = movie;
  playNose.hidden = true;
  if (movie.error) movie.load();
  movie.play().catch(()=>{
    if (playing === movie) playNose.hidden = false;
  });
}
playNose.onclick = playClip;
document.addEventListener('visibilitychange',()=>document.hidden ? pauseClip() : playClip());
const showcase = byId('showcase');
const hint = byId('hint');
const scanHint = '對準完整展圖，讓畫面保持穩定';
let controller, video, dimensions;
let active = -1;
let ready = false;
const guide = byId('guide');
const book = byId('book');
const pages = byId('pages');
let current = 0;
let turning = false;
let drag;
function makeGuide(title, folder, count, videos = []) {
  const leaves = Array.from({length:count}, (_,i) => {
    const card = new Image();
    card.alt = title + ' 第 ' + (i+1) + ' 頁';
    card.draggable = false;
    card.decoding = 'async';
    card.dataset.src = './scan/' + folder + '/cards/' + String(i+1).padStart(2,'0') + '.webp';
    const leaf = document.createElement('div');
    leaf.className = 'leaf';
    leaf.append(card);
    return leaf;
  });
  const intro = videos.map(([name,file])=>{
    const leaf = document.createElement('div');
    leaf.className = 'leaf';
    const movie = document.createElement('video');
    movie.setAttribute('aria-label',name);
    movie.muted = movie.defaultMuted = movie.playsInline = true;
    movie.preload = 'auto';
    movie.dataset.src = './scan/nose/'+file+'.mp4';
    movie.onended = ()=>{
      if (playing === movie && book.open) {
        award('03');
        showCard(current+1);
      }
    };
    leaf.append(movie);
    return leaf;
  });
  return {label:title + '圖文導覽', leaves:intro.concat(leaves)};
}
const guides = [
  makeGuide('列車模型','trains',5),
  makeGuide('動土第一鏟','groundwork',10),
  makeGuide('車鼻與隧道壓力波','nose',10,clips)
];
let cards = [];
function loadCard(i) {
  const card = cards[i]?.firstChild;
  if (card?.tagName === 'VIDEO') {
    if (!card.src) card.src = card.dataset.src;
    return cards[i];
  }
  if (card && !card.src) {
    card.onload = () => { if (cards[current]?.firstChild === card) pages.classList.remove('loading'); };
    card.onerror = () => {
      card.removeAttribute('src');
      if (cards[current]?.firstChild === card) {
        pages.classList.remove('loading');
        pages.textContent = '字卡載入失敗，請重新開啟導覽';
      }
    };
    card.src = card.dataset.src;
  }
  return cards[i];
}
function showCard(i, animate = true) {
  if (!cards[i] || turning) return;
  pauseClip();
  const old = cards[current];
  const card = loadCard(i);
  if (active===2 && animate && i>=clips.length) {
    const image=card.firstChild;
    if (image.naturalWidth) award('03');
    else image.addEventListener('load',()=>{
      if (active===2 && book.open && current===i) award('03');
    },{once:true});
  }
  const movie = card.querySelector('video');
  if (movie) movie.currentTime = 0;
  pages.classList.toggle('loading', !movie && !card.firstChild.complete);
  const forward = i > current;
  current = i;
  loadCard(i-1);
  loadCard(i+1);
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    pages.replaceChildren(card);
    playClip();
    return;
  }
  turning = true;
  const leaf = forward ? old : card;
  pages.replaceChildren(forward ? card : old, leaf);
  const turn = leaf.animate([
    {transform:'rotateY(0)',filter:'brightness(1)',opacity:1},
    {transform:'rotateY(-65deg)',filter:'brightness(.72)',opacity:1,offset:.75},
    {transform:'rotateY(-98deg)',filter:'brightness(.55)',opacity:0}
  ], {duration:460,easing:'ease-in-out',direction:forward?'normal':'reverse'});
  turn.onfinish = () => {
    pages.replaceChildren(card);
    turning = false;
    playClip();
  };
}
guide.onclick = () => {
  if (!byId('photoCountdown').hidden || (byId('photoFlash').classList.contains('firing') && byId('takePhoto').disabled)) return;
  book.showModal();
  showCard(0,false);
};
byId('closeBook').onclick = () => book.close();
book.onclose = () => {
  pauseClip();
  drag = null;
  for (const animation of pages.getAnimations({subtree:true})) animation.cancel();
  turning = false;
  pages.replaceChildren();
  if (active < 3 && active !== 1 && tracked === -1) enter(-1);
  else if (active === 0) setTimeout(warmTrains,350);
};
book.onkeydown = e => {
  if (e.key === 'ArrowLeft') showCard(current-1);
  if (e.key === 'ArrowRight') showCard(current+1);
};
pages.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0) return;
  pages.setPointerCapture(e.pointerId);
  drag = {id:e.pointerId,x:e.clientX,y:e.clientY};
};
pages.onpointercancel = () => { drag = null; };
pages.onpointerup = e => {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  drag = null;
  if (Math.abs(dx) > Math.max(30,Math.abs(dy))) showCard(current + (dx < 0 ? 1 : -1));
  else if (Math.hypot(dx,dy) < 8) {
    if (e.clientX < pages.clientWidth * .24) showCard(current-1);
    if (e.clientX > pages.clientWidth * .76) showCard(current+1);
  }
};

const trainView = byId('trainView');
const retryTrain = byId('retryTrain');
let viewer, viewerTask, selection;
function prepareViewer() {
  return viewerTask ??= import('./train-view.js?v=4').then(({createTrainView})=>{
    viewer = createTrainView(byId('trainCanvas'),()=>!!trainPress);
    return viewer;
  }).catch(error=>{viewerTask=null;throw error;});
}

async function showTrain(button,origin) {
  const request = selection = {button,origin};
  retryTrain.hidden = true;
  trainView.setAttribute('aria-busy','true');
  try {
    const [view,bytes] = await Promise.all([
      prepareViewer(),
      trainBytes(button)
    ]);
    if (selection !== request) return;
    await view.show(bytes,origin,()=>selection === request && trainView.open);
    if (selection !== request) return;
    trainView.classList.add('displaying');
    award('02');
    warmed.add(button);
    setTimeout(warmTrains,750);
  } catch (error) {
    if (selection !== request) return;
    console.warn('Train preview failed',error);
    retryTrain.hidden = false;
  } finally {
    if (selection === request) trainView.removeAttribute('aria-busy');
  }
}

function openTrain(button,origin) {
  if (book.open || active !== 0 || selection?.button === button) return;
  selection?.button.setAttribute('aria-pressed','false');
  viewer?.clear();
  trainView.classList.remove('displaying');
  setTimeout(warmTrains,350);
  button.setAttribute('aria-pressed','true');
  trainView.setAttribute('aria-label',button.textContent);
  if (!trainView.open) trainView.showModal();
  document.body.classList.add('viewing-train');
  showTrain(button,origin);
}

// Resolve the touch against the displayed marker plane, before tracking moves
// the cabinet. This also handles browsers missing a hit on a CSS 3D transform.
function trainAt(event) {
  const direct = event.target.closest('#showcase button');
  if (direct) return direct;
  // The transparent viewer takes pointer events above the still-tracked cabinet.
  if (!trainPose || event.target.closest('button,dialog:not(#trainView)')) return null;
  const m = trainPose.matrix, x = event.clientX, y = event.clientY;
  const a=m[0]-x*m[3], b=m[4]-x*m[7], c=x*m[15]-m[12];
  const d=m[1]-y*m[3], e=m[5]-y*m[7], f=y*m[15]-m[13];
  const det=a*e-b*d;
  if (Math.abs(det)<1e-9) return null;
  const u=(c*e-b*f)/det;
  const v=(a*f-c*d)/det - (models.offsetHeight-showcase.offsetHeight)/2;
  // Extend the touch target into the gap, stopping short of the next button.
  const pad=showcase.offsetWidth*(event.pointerType==='touch' ? .030 : .024);
  return [...showcase.children].find(button=>
    Math.abs(u-button.offsetLeft-button.offsetWidth/2)<=button.offsetWidth/2+pad &&
    Math.abs(v-button.offsetTop-button.offsetHeight/2)<=button.offsetHeight/2+pad);
}

let trainPress;
document.addEventListener('pointerdown',event=>{
  trainPress = null;
  if (!event.isPrimary || event.button !== 0 || active !== 0 || models.hidden || book.open) return;
  const button = trainAt(event);
  if (!button) return;
  trainPress = {button,origin:button.getBoundingClientRect(),id:event.pointerId,
    x:event.clientX,y:event.clientY,slop:event.pointerType==='touch' ? 16 : 9};
},true);
function movedFromButton(press,event) {
  return Math.hypot(event.clientX-press.x,event.clientY-press.y)>press.slop;
}
document.addEventListener('pointermove',event=>{
  // Once a tap becomes a drag, returning to the start must not switch models.
  if (trainPress?.id === event.pointerId && movedFromButton(trainPress,event)) trainPress=null;
},true);
function cancelTrainPress(event) {
  if (event.pointerId === trainPress?.id) trainPress=null;
}
document.addEventListener('pointercancel',cancelTrainPress,true);
document.addEventListener('lostpointercapture',cancelTrainPress,true);
window.addEventListener('blur',()=>{trainPress=null;});
document.addEventListener('pointerup',event=>{
  const press = trainPress;
  if (!press || press.id !== event.pointerId) return;
  trainPress = null;
  if (movedFromButton(press,event)) return;
  openTrain(press.button,press.origin);
},true);
for (const button of showcase.children) {
  // Keyboard and assistive activation have no preceding pointer event.
  button.onclick = event=>{
    if (event.detail===0) openTrain(button,button.getBoundingClientRect());
  };
}
byId('closeTrain').onclick = ()=>trainView.close();
retryTrain.onclick = ()=>showTrain(selection.button,selection.origin);
trainView.onclose = ()=>{
  trainPress = null;
  selection?.button.setAttribute('aria-pressed','false');
  selection = null;
  document.body.classList.remove('viewing-train');
  trainView.removeAttribute('aria-busy');
  viewer?.clear();
  trainView.classList.remove('displaying');
};

// Keys include the asset revision so updates bypass older copies.
const localAssets = (async () => {
  try { return await caches.open('museum-scan-v1'); }
  catch { return null; }
})();
async function readAsset(path,priority='auto') {
  const cache = await localAssets;
  const saved = await cache?.match(path).catch(() => null);
  if (saved) return saved;
  const response = await fetch(path,{priority});
  if (!response.ok) throw new Error(path);
  cache?.put(path, response.clone()).catch(() => {});
  return response;
}

function canPrefetch(inExhibit=false) {
  const link = navigator.connection;
  return !document.hidden && !link?.saveData && !['slow-2g','2g'].includes(link?.effectiveType) &&
    (inExhibit || link?.effectiveType!=='3g');
}

// Share an in-flight download with a tap. Only the chosen train is parsed by Three.js.
const downloading = new Map();
function trainBytes(button,priority='high') {
  const id = button.dataset.model;
  const version = id==='thsr700' || id==='shell' ? 2 : 1;
  const path = './scan/trains/'+id+'.glb?v='+version;
  if (!downloading.has(path)) {
    downloading.set(path,readAsset(path,priority).then(r=>r.arrayBuffer())
      .finally(()=>downloading.delete(path)));
  }
  return downloading.get(path);
}

const warmed = new Set();
let warming = false;
document.addEventListener('visibilitychange',()=>{if (!document.hidden) warmTrains();});
async function warmTrains() {
  if (warming || active!==0 || !canPrefetch(true) || book.open) return;
  warming = true;
  try {
    if (!await localAssets) return;
    for (const button of showcase.children) {
      if (warmed.has(button)) continue;
      if (active!==0 || book.open || !canPrefetch(true) || trainView.hasAttribute('aria-busy')) return;
      await trainBytes(button,'low');
      warmed.add(button);
      await new Promise(resolve=>setTimeout(resolve,180));
    }
  } catch { /* A tap will retry on demand. */ }
  finally { warming = false; }
}

async function prepareArtwork(property, path) {
  const image = new Image();
  try {
    const response = await readAsset(path);
    image.src = URL.createObjectURL(await response.blob());
    await image.decode();
    showcase.style.setProperty(property, 'url("' + image.src + '")');
  } catch {
    showcase.style.setProperty(property, 'url("' + path + '")');
  }
  return image;
}

const trainArt = [
  prepareArtwork('--case-art','./scan/train-case-ui.webp'),
  prepareArtwork('--button-art','./scan/train-button.png?v=c68201600d9c')
];
window.addEventListener('pagehide', () => {
  for (const task of trainArt) task.then(image => URL.revokeObjectURL(image.src));
}, {once:true});

wave.onerror = () => {
  if (active === 2 && wave.hasAttribute('src')) hint.textContent = '壓縮波載入失敗，請重新掃描';
};

const engineeringIds=['04','06','08','09'];
let experience, dismissed=-1;
const supportsPhoto=()=>['06','08'].includes(engineeringIds[active-3]);
window.engineerSession={
  complete(child,id){
    if (child===experience?.contentWindow && id===engineeringIds[active-3]) return award(id);
  },
  render:renderPassport,
  takeExhibitPhoto(child,draw,done){
    if(child!==experience?.contentWindow || !supportsPhoto() || result.open) return;
    photos.enter('photo',child,draw);
    return photos.startExhibitShot(done);
  },
  resetExhibitPhoto(child){
    if(child===experience?.contentWindow && supportsPhoto()) photos.enter(null);
  },
  exit(child){
    if (child!==experience?.contentWindow) return;
    dismissed=tracked;
    enter(-1);
  }
};
const result=byId('photoResult');
new MutationObserver(()=>{
  if (result.open && active===1) award('01');
}).observe(result,{attributes:true,attributeFilter:['open']});

function enter(index) {
  if (index === active) return;
  if (active === 0) resetTrain();
  if (index === 0) {
    prepareViewer().catch(()=>{});
    setTimeout(warmTrains,350);
  }
  if (index === 1) photos.prepareFace();
  if (book.open) { pauseClip(); book.close(); }
  const selected = guides[index];
  guide.hidden = !selected;
  cards = selected?.leaves ?? [];
  if (selected) {
    guide.setAttribute('aria-label',selected.label);
    book.setAttribute('aria-label',selected.label);
    current = 0;
    loadCard(0);
  }
  document.body.classList.toggle('shooting-zone',index === 1);
  document.body.classList.toggle('scanning',index === -1);
  active = index;
  // Share the scanner's live video beneath the transparent WebGL scene.
  document.body.classList.toggle('engineering',index>=3);
  experience?.remove();
  experience=null;
  if (index>=3) {
    experience=document.createElement('iframe');
    experience.id='experience';
    experience.title='高鐵小小工程師 · '+engineeringIds[index-3];
    experience.src='./scan/engineering/'+engineeringIds[index-3]+'/index.html?v=24';
    document.body.append(experience);
  }
  models.hidden = true; // Show only after the first valid projection.
  noseWave.hidden = index !== 2;
  if (index === 2) {
    wave.src = waveURL;
  } else {
    pauseClip();
    wave.removeAttribute('src');
  }
  photos.enter(index === 1 ? 'face' : null);
  if (index !== 1) byId('zoneOverlay').hidden = true;
  hint.textContent = index < 0 ? scanHint : '';
  if (index === 0) {
    for (const button of showcase.children) {
      button.setAttribute('aria-pressed',String(selection?.button === button));
    }
  }
}

let trainPose, trainJump, trainLossTimer;
function resetTrain() {
  clearTimeout(trainLossTimer);
  trainPose = trainJump = null;
}

// Compare screen corners so the threshold covers rotation and scale as well as translation.
function trainCorners(m,w,h) {
  const points = [];
  for (const x of [0,w]) for (const y of [0,h]) {
    const depth = m[3]*x + m[7]*y + m[15];
    if (!(depth > 0)) return null;
    const u = (m[0]*x + m[4]*y + m[12])/depth;
    const v = (m[1]*x + m[5]*y + m[13])/depth;
    if (!Number.isFinite(u) || !Number.isFinite(v)) return null;
    points.push([u,v]);
  }
  return points;
}

function cornerShift(a,b) {
  return Math.max(...a.map(([x,y],i)=>Math.hypot(x-b[i][0],y-b[i][1])));
}

function smoothTrain(matrix,w,h,cx,cy) {
  const now = performance.now();
  // Normalize by center depth before blending projective transforms.
  const depth = matrix[15] + (matrix[3]*w + matrix[7]*h)/2;
  if (!(depth > 0)) return;
  const next = matrix.map((v,i)=>i === 10 ? 1 : v/depth);
  const corners = trainCorners(next,w,h);
  if (!corners) return;
  const old = trainPose;
  if (!old || old.cx !== cx || old.cy !== cy || now-old.time > 400) {
    trainJump = null;
    trainPose = {matrix:next,corners,cx,cy,time:now};
    return next;
  }
  const dt = Math.min(80,now-old.time);
  old.time = now;
  const shift = cornerShift(corners,old.corners);
  const unit = Math.max(1,Math.min(cx,cy)/195);
  // Require a second consistent observation before accepting a large jump.
  if (shift > 55*unit && (!trainJump || cornerShift(corners,trainJump) > shift*.55)) {
    trainJump = corners;
    return;
  }
  trainJump = null;
  if (shift < 1.4*unit) return;
  // Dampen tiny movements but catch up quickly during intentional pans.
  const motion = Math.min(1,Math.max(0,(shift/unit-3)/15));
  const alpha = 1-Math.exp(-dt/(115-105*motion));
  const filtered = next.map((v,i)=>old.matrix[i]+alpha*(v-old.matrix[i]));
  trainPose = {matrix:filtered,corners:trainCorners(filtered,w,h),cx,cy,time:now};
  return filtered;
}

// Project the marker's top-left CSS coordinates through the camera, including object-fit: cover.
function project(element, m, [width,height]) {
  const cx = feed.clientWidth / 2;
  const cy = feed.clientHeight / 2;
  const scale = Math.max(cx * 2 / video.width, cy * 2 / video.height);
  const focal = controller.getProjectionMatrix()[5] * video.height * scale / 2;
  const depth = -m[14] - height * m[6];
  if (!(depth > 0)) return;
  function column(x,y,z) {
    return [(focal*x-cx*z)/depth,(-focal*y-cy*z)/depth,0,-z/depth];
  }
  let matrix = [
    ...column(m[0],m[1],m[2]),
    ...column(-m[4],-m[5],-m[6]),
    0,0,1,0,
    ...column(m[12]+height*m[4],m[13]+height*m[5],-depth)
  ];
  if (element === models) {
    matrix = smoothTrain(matrix,width,height,cx,cy);
    if (!matrix) return;
    models.hidden = false;
  }
  element.style.width = width+'px';
  element.style.height = height+'px';
  element.style.transform = 'matrix3d('+matrix.join(',')+')';
}

// Full plates first, then a door detail, the construction site and a smaller train nose.
const stations = [0,1,2,2,1,2,3,4,5,6];
let tracked = -1, candidate = -1, sightings = 0;
function update({type,targetIndex,worldMatrix}) {
  if (type !== 'updateMatrix') return;
  if (supportsPhoto() && (photos.busy || result.open)) return;
  if (trainView.open && targetIndex !== 0) return;
  if (!worldMatrix) {
    if (candidate===targetIndex) candidate=-1;
    if (targetIndex === tracked) {
      tracked = -1;
      dismissed = -1;
      if (active === 0) {
        // MindAR has already tolerated five misses. Bridge only a brief reacquisition.
        trainLossTimer = setTimeout(()=>{
          if (tracked !== -1 || active !== 0) return;
          resetTrain();
          models.hidden = true;
          if (!book.open) enter(-1);
        },160);
        return;
      }
      // Keep the reader open while visitors lower the phone to read.
      if (active === 2) noseWave.hidden = true;
      if (active < 3 && active !== 1 && !book.open) enter(-1);
    }
    return;
  }
  if (dismissed===targetIndex) return;
  // Avoid tearing down a running scene on a transient match during transitions.
  if (targetIndex!==candidate) {
    candidate=targetIndex;
    sightings=0;
  }
  if ((active>=3 || stations[targetIndex]>=3) && ++sightings<5) return;
  dismissed=-1;
  tracked = targetIndex;
  if (targetIndex === 0) clearTimeout(trainLossTimer);
  enter(stations[targetIndex]);
  if (active === 0) project(models, worldMatrix, dimensions[targetIndex]);
  if (active === 2) {
    noseWave.hidden = false;
    const [width, height] = dimensions[targetIndex];
    // Target 3 is a 760-wide crop starting at x=590 on the 1500-wide plate.
    // Anchor the animation to the full plate center even when only the door is seen.
    const center = targetIndex === 3 ? (750 - 590) * width / 760 : width / 2;
    project(noseWave, worldMatrix, [2 * center, height]);
  }
}

function render(time) {
  if (!ready) return;
  if (!book.open && !byId('photoResult').open) {
    if (active<3) paintPreview();
    if (active === 1) photos.render(time,false);
  }
  requestAnimationFrame(render);
}

// Only recognition blocks scanning. Start downloading it before requesting the camera.
let trackerTask;
function prepareTracker() {
  return trackerTask ??= Promise.all([
    import('https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image.prod.js'),
    readAsset('./scan/engineering/seven.mind?v=1').then(response => response.arrayBuffer())
  ]).catch(error => {
    trackerTask = null;
    throw error;
  });
}

prepareTracker().catch(() => { /* Retry on camera start. */ });
photos.prepareForeground();

const nextPaint = () => new Promise(resolve => requestAnimationFrame(resolve));

// Never expose the native camera layer. Paint the whole frame first and let
// object-fit crop it around the same center used for AR projection and capture.
const preview = byId('preview');
const previewContext = preview.getContext('2d', {alpha:false});
let previewTime = -1;
function paintPreview() {
  const {videoWidth:w,videoHeight:h,currentTime} = video;
  if (!w || !h || video.readyState < 2) return false;
  const scale = Math.min(1,1440 / Math.max(w,h));
  const width = Math.round(w * scale), height = Math.round(h * scale);
  if (preview.width !== width || preview.height !== height) {
    preview.width = width;
    preview.height = height;
  } else if (previewTime === currentTime) return true;
  previewContext.drawImage(video,0,0,width,height);
  previewTime = currentTime;
  return true;
}

async function revealCamera() {
  const deadline = performance.now() + 5000;
  while (!paintPreview()) {
    if (performance.now() > deadline) throw new Error('preview_timeout');
    await nextPaint();
  }
  start.hidden = true;
  document.body.classList.add('live','scanning');
  resetGate();
}

start.onclick = async () => {
  start.disabled = true;
  entryStatus.textContent = '正在感應票卡…';
  try {
    // Let the last gate frame clear before the browser opens its permission prompt.
    await enterGate();
    byId('gateStatus').textContent = entryStatus.textContent = '進站成功，正在開啟相機…';
    await nextPaint();
    if (!await photos.openTestCamera()) throw new Error('camera_unavailable');
    video = photos.getCameraVideo();
    byId('gateStatus').textContent = entryStatus.textContent = '正在準備展圖辨識…';
    const ratio = Math.min(1,960/Math.max(video.videoWidth,video.videoHeight));
    video.width = Math.round(video.videoWidth*ratio);
    video.height = Math.round(video.videoHeight*ratio);
    await nextPaint();
    const [{Controller},buffer] = await prepareTracker();
    controller = new Controller({inputWidth:video.width,inputHeight:video.height,maxTrack:1,
      warmupTolerance:1,missTolerance:5,onUpdate:update});
    await nextPaint();
    dimensions = controller.addImageTargetsFromBuffer(buffer).dimensions;
    await nextPaint();
    // Compile the first detection shaders before exposing the preview.
    await controller.detect(video);
    await revealCamera();
    controller.processVideo(video);
    trackerTask = null;
    ready = true;
    // Speculative downloads wait until the camera is live and the visitor
    // has not yet selected an exhibit. Do not initialize unused ML pipelines.
    setTimeout(()=>{
      if (!ready || active!==-1 || !canPrefetch()) return;
      const preload = document.createElement('link');
      preload.rel = 'preload';
      preload.as = 'image';
      preload.fetchPriority = 'low';
      preload.href = waveURL;
      document.head.append(preload);
    },1500);
    hint.textContent = scanHint;
    requestAnimationFrame(render);
  } catch (error) {
    resetGate();
    controller?.dispose();
    entryStatus.textContent = error.name === 'NotAllowedError' ? '請允許瀏覽器使用相機' :
      video ? '辨識載入失敗，請確認網路及 WebGL 後重試' : '無法開啟後鏡頭，請使用手機瀏覽器';
    document.body.classList.remove('live','scanning');
    start.hidden = false;
    start.disabled = false;
    start.querySelector('span').textContent = '重試';
  }
};
window.addEventListener('pagehide',()=>{
  ready = false;
  resetTrain();
  controller?.dispose();
  pauseClip();
  photos.stop();
});
window.addEventListener('pageshow',event=>{if(event.persisted) location.reload();});
