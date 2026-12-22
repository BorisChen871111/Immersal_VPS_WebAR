import {setupZonePhotos} from '../js/zone-photos.js?v=15';

import {prepareMatte} from './photo-matte.js?v=2';

const byId = id => document.getElementById(id);
const feed = byId('feed');
const photos = setupZonePhotos({
  feed, testMode:true,
  createPortrait:async () => (await import('./portrait.js?v=6')).createPortrait(),
  prepareMatte:new URLSearchParams(location.search).get('photo') === 'standard' ? null : prepareMatte,
  shutterIcon:byId('takePhoto').querySelector('img')
});
const start = byId('start');
const models = byId('models');
const noseWave = byId('noseWave');
const wave = noseWave.querySelector('img');
const waveURL = './scan/nose/wave.webp?v=1';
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
    card.dataset.src = './scan/' + folder + '/cards/' + String(i+1).padStart(2,'0') + '.png';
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
      if (playing === movie && book.open) showCard(current+1);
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
  if (active !== 1 && tracked === -1) enter(-1);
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

for (const button of showcase.children) {
  button.onclick = () => {
    for (const item of showcase.children) item.setAttribute('aria-pressed', String(item === button));
    hint.textContent = button.dataset.detail;
  };
}

// Keys include the asset revision so updates bypass older copies.
const localAssets = (async () => {
  try { return await caches.open('museum-scan-v1'); }
  catch { return null; }
})();
async function readAsset(path) {
  const cache = await localAssets;
  const saved = await cache?.match(path).catch(() => null);
  if (saved) return saved;
  const response = await fetch(path);
  if (!response.ok) throw new Error(path);
  cache?.put(path, response.clone()).catch(() => {});
  return response;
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
  prepareArtwork('--case-art','./scan/train-case.png?v=ffe7a0cbb9d4'),
  prepareArtwork('--button-art','./scan/train-button.png?v=c68201600d9c')
];
window.addEventListener('pagehide', () => {
  for (const task of trainArt) task.then(image => URL.revokeObjectURL(image.src));
}, {once:true});

wave.onerror = () => {
  if (active === 2 && wave.hasAttribute('src')) hint.textContent = '壓縮波載入失敗，請重新掃描';
};

function enter(index) {
  if (index === active) return;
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
  models.hidden = index !== 0;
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
  if (index === 0) for (const button of showcase.children) button.setAttribute('aria-pressed','false');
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
  const matrix = [
    ...column(m[0],m[1],m[2]),
    ...column(-m[4],-m[5],-m[6]),
    0,0,1,0,
    ...column(m[12]+height*m[4],m[13]+height*m[5],-depth)
  ];
  element.style.width = width+'px';
  element.style.height = height+'px';
  element.style.transform = 'matrix3d('+matrix.join(',')+')';
}

// Full plates first, then a door detail, the construction site and a smaller train nose.
const stations = [0,1,2,2,1,2];
let tracked = -1;
function update({type,targetIndex,worldMatrix}) {
  if (type !== 'updateMatrix') return;
  if (!worldMatrix) {
    if (targetIndex === tracked) {
      tracked = -1;
      // Keep the reader open while visitors lower the phone to read.
      if (active === 2) noseWave.hidden = true;
      if (active !== 1 && !book.open) enter(-1);
    }
    return;
  }
  tracked = targetIndex;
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
  if (active === 1 && !book.open) photos.render(time,false);
  requestAnimationFrame(render);
}

// Only recognition blocks scanning. Start downloading it before requesting the camera.
let trackerTask;
function prepareTracker() {
  return trackerTask ??= Promise.all([
    import('https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image.prod.js'),
    readAsset('./scan/targets.mind?v=c7ab95547f15').then(response => response.arrayBuffer())
  ]).catch(error => {
    trackerTask = null;
    throw error;
  });
}

prepareTracker().then(() => {
  // Warm the browser cache only after the tracking data is ready.
  const preload = document.createElement('link');
  preload.rel = 'preload';
  preload.as = 'image';
  preload.fetchPriority = 'low';
  preload.href = waveURL;
  document.head.append(preload);
}).catch(() => { /* Retry on camera start. */ });
photos.prepareForeground();

const nextPaint = () => new Promise(resolve => requestAnimationFrame(resolve));

// MindAR reads video.width/height. Size only the preview, leaving its input intact.
function fitPreview() {
  if (!video?.videoWidth || !video.videoHeight) return;
  const scale = Math.max(feed.clientWidth / video.videoWidth, feed.clientHeight / video.videoHeight);
  video.style.setProperty('--preview-width', Math.ceil(video.videoWidth * scale) + 'px');
  video.style.setProperty('--preview-height', Math.ceil(video.videoHeight * scale) + 'px');
}
const previewObserver = new ResizeObserver(fitPreview);

async function revealCamera() {
  document.body.classList.add('revealing');
  const fadeOut = document.querySelector('main section').getAnimations()
    .filter(animation => animation.animationName === 'hintOut')
    .map(animation => animation.finished.catch(() => {}));
  // Let WebKit present the resized stream before removing the home screen.
  await nextPaint();
  if (video.requestVideoFrameCallback) {
    await new Promise(resolve => {
      const id = video.requestVideoFrameCallback(() => {
        clearTimeout(timeout);
        resolve();
      });
      // Some browsers throttle frames behind an opaque cover.
      const timeout = setTimeout(() => {
        video.cancelVideoFrameCallback(id);
        resolve();
      }, 150);
    });
  }
  await nextPaint();
  await Promise.all(fadeOut);
  fitPreview();
  document.body.classList.remove('opening','revealing');
  document.body.classList.add('live','scanning');
  start.hidden = true;
  hint.textContent = '正在載入三張展圖…';
  // Resume continuous detection once the camera has faded in.
  await Promise.all(feed.getAnimations({subtree:true}).map(a => a.finished.catch(() => {})));
}

start.onclick = async () => {
  start.disabled = true;
  document.body.classList.add('opening');
  hint.textContent = '正在開啟後鏡頭…';
  try {
    if (!await photos.openTestCamera()) throw new Error('camera_unavailable');
    video = photos.getCameraVideo();
    hint.textContent = '正在準備展圖辨識…';
    const ratio = Math.min(1,960/Math.max(video.videoWidth,video.videoHeight));
    video.width = Math.round(video.videoWidth*ratio);
    video.height = Math.round(video.videoHeight*ratio);
    fitPreview();
    video.addEventListener('resize',fitPreview);
    previewObserver.observe(feed);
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
    // Keep photo assets warm without competing with the first scan frames.
    setTimeout(() => { if (ready) photos.prepareFace(); }, 2000);
    hint.textContent = scanHint;
    requestAnimationFrame(render);
  } catch (error) {
    controller?.dispose();
    hint.textContent = error.name === 'NotAllowedError' ? '請允許瀏覽器使用相機' :
      video ? '辨識載入失敗，請確認網路及 WebGL 後重試' : '無法開啟後鏡頭，請使用手機瀏覽器';
    document.body.classList.remove('opening','revealing','live','scanning');
    start.hidden = false;
    start.disabled = false;
    start.textContent = '重試';
  }
};
window.addEventListener('pagehide',()=>{
  ready = false;
  previewObserver.disconnect();
  video?.removeEventListener('resize',fitPreview);
  controller?.dispose();
  pauseClip();
  photos.stop();
});
window.addEventListener('pageshow',event=>{if(event.persisted) location.reload();});
