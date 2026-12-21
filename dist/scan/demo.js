import {setupZonePhotos} from '../js/zone-photos.js?v=10';
import {visitSequences, loadVisitSequences, drawVisitFrame} from '../js/visit-sequences.js?v=2';

const byId = id => document.getElementById(id);
const feed = byId('feed');
const photos = setupZonePhotos({feed, testMode:true, shutterIcon:byId("takePhoto").querySelector("img")});
const start = byId('start');
const models = byId('models');
const showcase = byId('showcase');
const media = byId('media');
const movie = media.querySelector('video');
const paint = media.querySelector('canvas').getContext('2d');
const resume = byId('resume');
const hint = byId('hint');
const scanHint = '對準完整展圖，讓畫面保持穩定';
let controller, video, dimensions, sequence, startedAt;
let active = -1;
let ready = false;
const guide = byId('guide');
const book = byId('book');
const pages = byId('pages');
let current = 0;
let turning = false;
let drag;
function makeGuide(title, folder, count) {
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
  return {label:title + '圖文導覽', leaves};
}
const guides = [
  makeGuide('列車模型','trains',5),
  makeGuide('動土第一鏟','groundwork',10),
  makeGuide('車鼻與隧道壓力波','nose',10)
];
let cards = [];
function loadCard(i) {
  const card = cards[i]?.firstChild;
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
  const old = cards[current];
  const card = loadCard(i);
  pages.classList.toggle('loading', !card.firstChild.complete);
  const forward = i > current;
  current = i;
  loadCard(i-1);
  loadCard(i+1);
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    pages.replaceChildren(card);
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
  };
}
guide.onclick = () => {
  if (!byId('photoCountdown').hidden || (byId('photoFlash').classList.contains('firing') && byId('takePhoto').disabled)) return;
  showCard(0,false);
  book.showModal();
  if (active === 2) movie.pause();
};
byId('closeBook').onclick = () => book.close();
book.onclose = () => {
  drag = null;
  for (const animation of pages.getAnimations({subtree:true})) animation.cancel();
  turning = false;
  pages.replaceChildren();
  if (active !== 1 && tracked === -1) enter(-1);
  else if (active === 2 && movie.paused) playMovie();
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

function playMovie() {
  resume.hidden = true;
  movie.play().catch(() => { resume.hidden = active !== 2; });
}
resume.onclick = playMovie;

function enter(index) {
  if (index === active) return;
  if (book.open) book.close();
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
  media.hidden = index !== 2;
  photos.enter(index === 1 ? 'face' : null);
  if (index !== 1) byId('zoneOverlay').hidden = true;
  hint.textContent = ['點選車款，看列車介紹','','車鼻與隧道壓力波'][index] ?? scanHint;
  if (index === 0) for (const button of showcase.children) button.setAttribute('aria-pressed','false');
  if (index === 2) {
    prepareArrival();
    startedAt = performance.now();
    movie.currentTime = 0;
    playMovie();
  } else {
    movie.pause();
    resume.hidden = true;
  }
}

// Project the marker's top-left CSS coordinates through the camera, including object-fit: cover.
function project(element, m, [width,height], offsetX = 0) {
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
    ...column(m[12]+height*m[4]-offsetX*m[0],m[13]+height*m[5]-offsetX*m[1],-depth-offsetX*m[2])
  ];
  element.style.width = (offsetX ? height*3 : width)+'px';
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
      if (active !== 1 && !book.open) enter(-1);
    }
    return;
  }
  tracked = targetIndex;
  enter(stations[targetIndex]);
  if (active !== 1) project(active === 0 ? models : media, worldMatrix, dimensions[targetIndex],
    targetIndex === 3 ? 590*480/760 : 0);
}

function render(time) {
  if (!ready) return;
  if (active === 1 && !book.open) photos.render(time,false);
  if (active === 2 && sequence && !book.open) drawVisitFrame(paint,sequence,time-startedAt);
  requestAnimationFrame(render);
}

// Only recognition blocks scanning. Start downloading it before requesting the camera.
let trackerTask, arrivalTask;
function prepareTracker() {
  return trackerTask ??= Promise.all([
    import('https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image.prod.js'),
    readAsset('./scan/targets.mind?v=c7ab95547f15').then(response => response.arrayBuffer())
  ]).catch(error => {
    trackerTask = null;
    throw error;
  });
}

function prepareArrival() {
  arrivalTask ??= loadVisitSequences([visitSequences[0]]).then(([arrival]) => {
    sequence = arrival;
    if (active === 2) startedAt = performance.now();
  }).catch(() => {
    arrivalTask = null;
    if (active === 2) hint.textContent = '序列圖載入失敗，請重新掃描';
  });
}

prepareTracker().then(() => {
  photos.prepareFace();
  prepareArrival();
}).catch(() => { /* Retry on camera start. */ });
photos.prepareForeground();

start.onclick = async () => {
  start.disabled = true;
  hint.textContent = '正在開啟後鏡頭…';
  try {
    if (!await photos.openTestCamera()) return;
    video = photos.getCameraVideo();
    document.body.classList.add('live','scanning');
    start.hidden = true;
    hint.textContent = '正在載入三張展圖…';
    const [{Controller},buffer] = await prepareTracker();
    const ratio = Math.min(1,960/Math.max(video.videoWidth,video.videoHeight));
    video.width = Math.round(video.videoWidth*ratio);
    video.height = Math.round(video.videoHeight*ratio);
    controller = new Controller({inputWidth:video.width,inputHeight:video.height,maxTrack:1,
      warmupTolerance:1,missTolerance:5,onUpdate:update});
    dimensions = controller.addImageTargetsFromBuffer(buffer).dimensions;
    controller.dummyRun(video);
    controller.processVideo(video);
    trackerTask = null;
    photos.prepareFace();
    prepareArrival();
    ready = true;
    hint.textContent = scanHint;
    requestAnimationFrame(render);
  } catch (error) {
    controller?.dispose();
    hint.textContent = error.name === 'NotAllowedError' ? '請允許瀏覽器使用相機' :
      video ? '辨識載入失敗，請確認網路及 WebGL 後重試' : '無法開啟後鏡頭，請使用手機瀏覽器';
    document.body.classList.remove('scanning');
    start.hidden = false;
    start.disabled = false;
    start.textContent = '重試';
  }
};
window.addEventListener('pagehide',()=>{
  ready = false;
  controller?.dispose();
  photos.stop();
  movie.pause();
});
window.addEventListener('pageshow',event=>{if(event.persisted) location.reload();});
