import {setupZonePhotos} from '../js/zone-photos.js?v=7';
import {loadVisitSequences, drawVisitFrame} from '../js/visit-sequences.js';

const byId = id => document.getElementById(id);
const feed = byId('feed');
const photos = setupZonePhotos({feed, testMode:true});
const start = byId('start');
const models = byId('models');
const media = byId('media');
const movie = media.querySelector('video');
const paint = media.querySelector('canvas').getContext('2d');
const resume = byId('resume');
const hint = byId('hint');
const scanHint = '對準完整展圖，讓畫面保持穩定';
let controller, video, dimensions, sequence, startedAt;
let active = -1;
let ready = false;
let ignoreFace = false;

const trains = [
  ['德國 ICE 3','德國城際特快車，連接德國與鄰近國家的主要城市。'],
  ['歐洲之星','行經英法海底隧道，連接倫敦、巴黎與布魯塞爾。'],
  ['法國 TGV','法國高速列車，展板標示最高營運時速 320 公里。'],
  ['日本 700 系','短鼻車頭設計有助降低列車進入隧道時的噪音。'],
  ['台灣 700T','以日本 700 系為藍本，依台灣高鐵需求設計。'],
  ['700T 素胚','觀察未塗裝的 1:20 模型，看看車頭的曲線。']
];
for (const [name, detail] of trains) {
  const button = document.createElement('button');
  button.textContent = name;
  button.onclick = () => {
    for (const item of models.children) item.setAttribute('aria-pressed', String(item === button));
    hint.textContent = detail;
  };
  models.append(button);
}

function playMovie() {
  resume.hidden = true;
  movie.play().catch(() => { resume.hidden = active !== 2; });
}
resume.onclick = playMovie;

function enter(index) {
  if (index === active) return;
  active = index;
  models.hidden = index !== 0;
  media.hidden = index !== 2;
  photos.enter(index === 1 ? 'face' : null);
  if (index !== 1) byId('zoneOverlay').hidden = true;
  hint.textContent = ['點選車款，看列車介紹','動土第一鏟 · 後鏡頭合照','車鼻與隧道壓力波'][index] || scanHint;
  if (index === 0) for (const button of models.children) button.setAttribute('aria-pressed','false');
  if (index === 2) {
    startedAt = performance.now();
    movie.currentTime = 0;
    playMovie();
  } else {
    movie.pause();
    resume.hidden = true;
  }
}

byId('back').onclick = () => {
  ignoreFace = true;
  enter(-1);
  hint.textContent = '請移開鏡頭，再對準展圖';
  setTimeout(() => { ignoreFace = false; }, 1800);
};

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
  if (type !== 'updateMatrix' || active === 1) return;
  if (!worldMatrix) {
    if (targetIndex === tracked) enter(-1);
    if (stations[targetIndex] === 1) ignoreFace = false;
    return;
  }
  if (stations[targetIndex] === 1 && ignoreFace) return;
  tracked = targetIndex;
  enter(stations[targetIndex]);
  if (active !== 1) project(active === 0 ? models : media, worldMatrix, dimensions[targetIndex],
    targetIndex === 3 ? 590*480/760 : 0);
}

function render(time) {
  if (!ready) return;
  if (active === 1) photos.render(time,false);
  if (active === 2) drawVisitFrame(paint,sequence,time-startedAt);
  requestAnimationFrame(render);
}

start.onclick = async () => {
  start.disabled = true;
  hint.textContent = '正在開啟後鏡頭…';
  try {
    if (!await photos.openTestCamera()) return;
    video = photos.getCameraVideo();
    document.body.classList.add('live');
    hint.textContent = '正在載入三張展圖…';
    const [{Controller},buffer,sequences] = await Promise.all([
      import('https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image.prod.js'),
      fetch('./scan/targets.mind').then(response => {
        if (!response.ok) throw new Error('targets');
        return response.arrayBuffer();
      }),
      loadVisitSequences()
    ]);
    sequence = sequences[0];
    const ratio = Math.min(1,960/Math.max(video.videoWidth,video.videoHeight));
    video.width = Math.round(video.videoWidth*ratio);
    video.height = Math.round(video.videoHeight*ratio);
    controller = new Controller({inputWidth:video.width,inputHeight:video.height,maxTrack:1,
      warmupTolerance:1,missTolerance:5,onUpdate:update});
    dimensions = controller.addImageTargetsFromBuffer(buffer).dimensions;
    controller.dummyRun(video);
    controller.processVideo(video);
    ready = true;
    start.hidden = true;
    hint.textContent = scanHint;
    requestAnimationFrame(render);
  } catch (error) {
    controller?.dispose();
    hint.textContent = error.name === 'NotAllowedError' ? '請允許瀏覽器使用相機' :
      video ? '辨識載入失敗，請確認網路及 WebGL 後重試' : '無法開啟後鏡頭，請使用手機瀏覽器';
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
