import { drawVisitFrame, loadVisitSequences } from './visit-sequences.js';
import { setupZonePhotos } from './zone-photos.js?v=16';

const start = document.querySelector('#startAr');
const status = document.querySelector('#status');
const controls = document.querySelector('#sequenceControls');
const next = document.querySelector('#nextSequence');
const title = document.querySelector('#sequenceTitle');
const feed = document.querySelector('#feed');
let experience;
let currentPage = 0;
let stopped = false;
const params = new URLSearchParams(location.search);
const testMode = document.body.hasAttribute('data-zone-test') || params.get('zones') === 'test';
const photos = setupZonePhotos({ feed, testMode, getLiveVideo: () => feed.querySelector('video') });

function setSequences(sequences, restart) {
  title.textContent = sequences[currentPage].title;
  next.onclick = () => {
    currentPage = (currentPage + 1) % sequences.length;
    title.textContent = sequences[currentPage].title;
    restart();
  };
}

async function previewSequences() {
  start.hidden = true;
  status.textContent = '序列圖預覽 · 不使用相機或定位';
  try {
    const sequences = await loadVisitSequences();
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 432;
    feed.append(canvas);
    const ctx = canvas.getContext('2d');
    let startedAt = performance.now();
    setSequences(sequences, () => { startedAt = performance.now(); });
    controls.hidden = false;
    next.disabled = false;
    function render(time) {
      if (stopped) return;
      drawVisitFrame(ctx, sequences[currentPage], time - startedAt);
      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  } catch {
    status.textContent = '序列圖載入失敗，請檢查素材檔。';
  }
}

async function startZoneTests() {
  document.body.classList.add('zone-test');
  const nav = document.querySelector('#zoneTests');
  nav.removeAttribute('aria-busy');
  const buttons = [...nav.querySelectorAll('[data-test-zone]')];
  const lose = document.querySelector('#loseZone');
  const worldLock = document.querySelector('#worldLockTest');
  let currentZone = null;
  let worldExperience;
  let worldSequences;
  let testVideo;
  let worldStatusMap;
  let worldStatusError = false;
  let sequences;
  let sequencesFailed = false;
  let startedAt = performance.now();
  const resetPlayback = () => { startedAt = performance.now(); };
  const zoneNames = { train: '展區 1 · 列車', photo: '展區 2 · 拍照', face: '展區 3 · 臉部追蹤' };
  function changeZone(zone) {
    worldExperience?.stop();
    worldExperience = null;
    worldLock?.setAttribute('aria-pressed', 'false');
    if (worldLock) worldLock.textContent = '實際定位固定測試';
    currentZone = zone;
    photos.enter(zone);
    resetPlayback();
    controls.hidden = zone !== 'train' || !sequences;
    next.disabled = controls.hidden;
    lose.disabled = !zone;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(zone === button.dataset.testZone)));
    status.textContent = zone ? '模擬已定位 · ' + zoneNames[zone] : '尚未定位 · 選擇展區開始測試';
    if (zone === 'train' && !sequences) {
      status.textContent = sequencesFailed ? '序列圖載入失敗，請重新整理後再試。' : '模擬已定位 · 正在載入列車動畫…';
    }
  }
  buttons.forEach(button => {
    button.onclick = () => {
      const selected = button.dataset.testZone;
      if (selected !== currentZone) changeZone(selected);
    };
  });
  lose.onclick = () => changeZone(null);
  if (worldLock) {
    worldLock.hidden = false;
    worldLock.disabled = true;
    worldLock.onclick = async () => {
      if (worldExperience) {
        worldExperience.stop();
        worldExperience = null;
        buttons.forEach(button => { button.disabled = false; });
        lose.disabled = false;
        worldLock.setAttribute('aria-pressed', 'false');
        changeZone(null);
        status.textContent = '已結束實際定位測試 · 可選擇模擬展區';
        return;
      }
      if (!globalThis.WEBAR_VPS_ENDPOINT) {
        status.textContent = '實際定位尚未設定 VPS 網址；請先完成 GitHub Pages 的 VPS_API_BASE 設定。';
        return;
      }
      if (!testVideo || !worldSequences) {
        status.textContent = '相機或序列圖尚未準備好，請稍候再試。';
        return;
      }
      buttons.forEach(button => { button.disabled = true; });
      lose.disabled = true;
      worldLock.disabled = true;
      status.textContent = '正在啟動實際定位 · 請對準已掃描的地圖';
      try {
        const module = await import('./public-world.js?v=2');
        if (stopped || !testVideo) return;
        worldExperience = await module.startPublicWorld(feed, globalThis.WEBAR_VPS_ENDPOINT, worldSequences, { video: testVideo });
        if (stopped) {
          worldExperience.stop();
          worldExperience = null;
          return;
        }
        currentZone = null;
        photos.enter(null);
        controls.hidden = false;
        next.disabled = false;
        worldLock.disabled = false;
        worldLock.textContent = '結束實際定位測試';
        worldLock.setAttribute('aria-pressed', 'true');
        worldStatusMap = undefined;
        worldStatusError = false;
      } catch {
        worldExperience?.stop();
        worldExperience = null;
        worldLock.disabled = false;
        buttons.forEach(button => { button.disabled = false; });
        lose.disabled = false;
        status.textContent = '無法啟動實際定位，請確認定位服務與網路後重試。';
      }
    };
  }
  status.textContent = '開啟後鏡頭後，即可選擇測試展區。';
  start.onclick = async () => {
    start.disabled = true;
    status.textContent = '正在開啟後鏡頭，請允許相機權限。';
    try {
      if (!await photos.openTestCamera() || stopped) return;
      testVideo = photos.getCameraVideo();
      document.body.classList.add('camera-active');
      start.hidden = true;
      nav.hidden = false;
      buttons.forEach(button => { button.disabled = false; });
      if (worldLock) worldLock.disabled = false;
      changeZone(null);
    } catch (error) {
      status.textContent = error.message === 'rear_camera_unavailable' ? '找不到後鏡頭，請用有後鏡頭的手機重新開啟。' :
        error.name === 'NotAllowedError' ? '請在瀏覽器允許相機，再點「重試相機」。' :
        error.message === 'camera_timeout' ? '相機未在時間內開啟，請確認相機權限後重試。' :
        '無法開啟相機，請使用手機 Safari 或 Chrome 再試。';
      start.textContent = '重試相機';
      start.disabled = false;
    }
  };
  loadVisitSequences().then(loaded => {
    sequences = loaded;
    worldSequences = loaded;
    if (testVideo && worldLock) worldLock.disabled = false;
    setSequences(sequences, () => {
      if (worldExperience) worldExperience.restartSequence();
      else resetPlayback();
    });
    if (currentZone === 'train') changeZone('train');
  }).catch(() => {
    sequencesFailed = true;
    if (currentZone === 'train') changeZone('train');
  });
  function render(time) {
    if (stopped) return;
    if (worldExperience) {
      const map = worldExperience.render(time, currentPage);
      const error = Boolean(worldExperience.trackingError);
      if (map !== worldStatusMap || error !== worldStatusError) {
        status.textContent = map ? `已定位 · ${map.name} · 序列圖固定在地圖座標` :
          error ? '定位服務暫未回應 · 正在重試' : '正在定位 · 請對準已掃描的展區';
      }
      worldStatusMap = map;
      worldStatusError = error;
    } else photos.render(time, currentZone === 'train' && Boolean(sequences),
      ctx => drawVisitFrame(ctx, sequences[currentPage], time - startedAt));
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
  window.addEventListener('pagehide', () => worldExperience?.stop(), { once: true });
}

async function getSettings() {
  const response = await fetch('./local-vps-config', { cache: 'no-store' });
  if (!response.ok) throw new Error('settings_missing');
  const settings = await response.json();
  if (!settings.encrypted) return settings;
  try {
    const fragment = new URLSearchParams(location.hash.slice(1)).get('test');
    const bytes = value => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', bytes(fragment), 'AES-GCM', false, ['decrypt']);
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(settings.iv) }, key, bytes(settings.encrypted));
    return JSON.parse(new TextDecoder().decode(data));
  } catch {
    throw new Error('phone_link');
  }
}

async function requestOrientation() {
  if (typeof window.DeviceOrientationEvent?.requestPermission === 'function' &&
      await window.DeviceOrientationEvent.requestPermission() !== 'granted') {
    throw new Error('orientation_permission');
  }
}

start.onclick = async () => {
  start.disabled = true;
  status.textContent = '正在準備相機與展區…';
  try {
    const endpoint = globalThis.WEBAR_VPS_ENDPOINT;
    let sequences;
    if (endpoint) {
      const [world, images] = await Promise.all([import('./public-world.js'), loadVisitSequences()]);
      sequences = images;
      experience = await world.startPublicWorld(feed, endpoint, sequences);
    } else {
      await requestOrientation();
      const settings = await getSettings();
      const [world, images] = await Promise.all([import('./visit-world.js'), loadVisitSequences()]);
      sequences = images;
      experience = await world.startVisitorWorld(feed, settings, sequences);
    }
    if (stopped) {
      experience.stop();
      return;
    }
    start.hidden = true;
    document.body.classList.add('camera-active');
    let previousMap;
    let previousError = false;
    function render(time) {
      if (stopped) return;
      const map = experience.render(time, currentPage);
      const trackingError = Boolean(experience.trackingError);
      if (map !== previousMap || trackingError !== previousError) {
        status.textContent = map ? `已定位 · ${map.name}` :
          trackingError ? '定位服務暫未回應 · 正在重試' : '正在定位 · 請對準掃描過的展區';
        const zone = map ? map.experience || 'train' : null;
        photos.enter(zone, map);
        controls.hidden = zone !== 'train';
        next.disabled = controls.hidden;
      }
      photos.render(time, false);
      previousMap = map;
      previousError = trackingError;
      requestAnimationFrame(render);
    }
    setSequences(sequences, () => experience.restartSequence());
    status.textContent = '正在定位 · 請對準掃描過的展區';
    requestAnimationFrame(render);
  } catch (error) {
    document.body.classList.remove('camera-active');
    feed.querySelector('video')?.srcObject?.getTracks().forEach(track => track.stop());
    feed.replaceChildren();
    status.textContent = error.message === 'settings_missing' ? '展區尚未設定，請聯絡工作人員。' :
      error.message === 'phone_link' ? '請從完整的手機測試連結開啟此頁。' :
      error.name === 'NotAllowedError' || error.message === 'orientation_permission' ?
        '請在瀏覽器允許相機與方向感測器，再重新開啟。' :
        '目前無法開啟展區，請檢查相機與網路。';
    start.disabled = false;
  }
};
if (testMode) {
  startZoneTests();
} else if (params.get('preview') === '1' ||
    (globalThis.WEBAR_PAGES_MODE && !globalThis.WEBAR_VPS_ENDPOINT)) {
  previewSequences();
} else if (globalThis.WEBAR_VPS_ENDPOINT) {
  status.textContent = '開啟相機後，定位會將畫格送到 Immersal。請對準展區。';
}
window.addEventListener('pagehide', () => {
  stopped = true;
  photos.stop();
  experience?.stop();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});
