import { createZoneFace, createForeground } from './zone-face.js?v=9';

export function setupZonePhotos({ feed, getLiveVideo, testMode, shutterIcon, createPortrait }) {
  const ui = id => document.getElementById(id);
  const overlay = ui('zoneOverlay');
  const paint = overlay.getContext('2d');
  const shoot = ui('takePhoto');
  const countdown = ui('photoCountdown');
  const flash = ui('photoFlash');
  const faceStatus = ui('faceStatus');
  const result = ui('photoResult');
  const download = ui('downloadPhoto');
  const preview = ui('capturedPhoto');
  let zone;
  let zoneIdentity;
  let testVideo;
  let facePromise, foregroundPromise, foreground;
  let face;
  let portraitTask, portrait, composing = false, composed = false, portraitError = false;
  let faceError = false;
  let previousVideo;
  let videoTime = -1;
  let lastDetection = -Infinity;
  let points;
  let timer;
  let generation = 0;
  let shooting = false;
  let photoUrl;
  let stopped = false;
  let cameraAttempt = 0;
  let cameraOpening = false;

  const video = () => testMode ? testVideo : getLiveVideo();
  const hasPhoto = () => zone === 'photo' || zone === 'face';
  const updateButton = () => {
    const disabled = !hasPhoto() || shooting || !(video()?.readyState >= 2) ||
      (zone === 'face' && (!face || !foreground || faceError || (createPortrait && !composed)));
    if (shoot.disabled !== disabled) shoot.disabled = disabled;
  };
  const showFaceStatus = text => {
    if (faceStatus.textContent !== text) faceStatus.textContent = text;
    faceStatus.hidden = !text;
  };
  function clearPhoto() {
    if (result.open) result.close();
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = undefined;
    preview.removeAttribute('src');
    download.removeAttribute('href');
  }

  async function openTestCamera() {
    if (!testMode || stopped || cameraOpening) return false;
    if (testVideo) return true;
    cameraOpening = true;
    const attempt = ++cameraAttempt;
    let stream;
    let camera;
    let deadline;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('camera_unsupported');
      const opening = (async () => {
        const opened = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { exact: 'environment' } } });
        if (attempt !== cameraAttempt || stopped) {
          opened.getTracks().forEach(track => track.stop());
          return false;
        }
        stream = opened;
        if (stream.getVideoTracks()[0]?.getSettings().facingMode === 'user') throw new Error('rear_camera_unavailable');
        camera = document.createElement('video');
        camera.autoplay = camera.defaultMuted = camera.muted = camera.playsInline = true;
        camera.setAttribute('muted', '');
        camera.setAttribute('playsinline', '');
        feed.prepend(camera);
        camera.srcObject = stream;
        await camera.play();
        return true;
      })();
      const timeout = new Promise((_, reject) => {
        deadline = setTimeout(() => reject(new Error('camera_timeout')), 12000);
      });
      if (!await Promise.race([opening, timeout])) return false;
      if (stopped) {
        stream.getTracks().forEach(track => track.stop());
        camera.remove();
        return false;
      }
      testVideo = camera;
      return true;
    } catch (error) {
      cameraAttempt++;
      stream?.getTracks().forEach(track => track.stop());
      camera?.remove();
      if (['NotFoundError', 'OverconstrainedError'].includes(error.name)) throw new Error('rear_camera_unavailable');
      throw error;
    } finally {
      clearTimeout(deadline);
      cameraOpening = false;
      updateButton();
    }
  }
  function prepareForeground() {
    if (stopped || foregroundPromise) return;
    foregroundPromise = createForeground().then(draw => {
      foreground = draw;
    }).catch(() => { foregroundPromise = null; if (zone === 'face') faceError = true; });
  }

  function prepareFace() {
    if (stopped || faceError) return;
    prepareForeground();
    if (createPortrait && !portraitTask) {
      portraitTask = createPortrait().then(value=>{
        if (stopped) value.close();
        else portrait = value;
      }).catch(error=>{
        console.error(error);
        portraitError = true;
      });
    }
    facePromise ??= createZoneFace().then(model => {
      if (stopped) model.close();
      else face = model;
    }).catch(() => {
      facePromise = null;
      if (zone === 'face') faceError = true;
    });
  }

  function drawForeground() {
    const clearance = shutterIcon
      ? (overlay.getBoundingClientRect().bottom - shutterIcon.getBoundingClientRect().top) * overlay.height / feed.clientHeight
      : 0;
    foreground?.(paint, clearance);
  }

  async function renderPortrait(time,width,height) {
    if (composing || result.open || portraitError || faceError) return;
    const source = video();
    if (!portrait || !face || !foreground || !(source?.readyState >= 2)) return;
    if (time-lastDetection < 50 || videoTime === source.currentTime) return;
    const ticket = generation;
    composing = true;
    videoTime = source.currentTime;
    lastDetection = time;
    try {
      const [frame,landmarks] = await Promise.all([
        portrait.compose(source,width,height,time),
        Promise.resolve().then(()=>face.detectForVideo(source,time))
      ]);
      if (ticket !== generation || stopped || width!==overlay.width || height!==overlay.height) return;
      paint.drawImage(frame,0,0);
      face.draw(paint,landmarks,source);
      drawForeground();
      composed = true;
      showFaceStatus('');
    } catch (error) {
      console.error(error);
      portraitError = true;
      composed = false;
    } finally {
      composing = false;
    }
  }

  function drawFace(time) {
    if (zone !== 'face') return;
    const source = video();
    if (!(source?.readyState >= 2)) {
      if (faceStatus.hidden) showFaceStatus('開啟相機後，讓一張臉進入畫面。');
      return;
    }
    prepareFace();
    if (!face || !foreground || faceError) {
      showFaceStatus(faceError ? '臉部追蹤未能載入，請檢查網路後重新開啟。' : '正在載入臉部追蹤…');
      return;
    }
    if (previousVideo !== source) {
      previousVideo = source;
      videoTime = -1;
    }
    if (videoTime !== source.currentTime && time - lastDetection >= 65) {
      videoTime = source.currentTime;
      lastDetection = time;
      try {
        points = face.detectForVideo(source, time);
      } catch {
        points = undefined;
        faceError = true;
      }
    }
    face.draw(paint, points, source);
    showFaceStatus('');
  }

  function capture(ticket) {
    const source = video();
    if (!(source?.readyState >= 2) || (zone === 'face' && createPortrait && !composed)) {
      shooting = false;
      updateButton();
      return;
    }
    const width = Math.round(feed.clientWidth);
    const height = Math.round(feed.clientHeight);
    const canvas = document.createElement('canvas');
    const density = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    const ctx = canvas.getContext('2d', { alpha: false });
    const scale = Math.max(canvas.width / source.videoWidth, canvas.height / source.videoHeight);
    const w = source.videoWidth * scale;
    const h = source.videoHeight * scale;
    if (!createPortrait || zone !== 'face') ctx.drawImage(source, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    if (zone === 'face') ctx.drawImage(overlay, 0, 0, canvas.width, canvas.height);
    flash.classList.remove('firing');
    void flash.offsetWidth;
    flash.classList.add('firing');
    canvas.toBlob(blob => {
      if (generation !== ticket || stopped) return;
      timer = setTimeout(() => {
        if (generation !== ticket || stopped) return;
        shooting = false;
        updateButton();
        if (!blob) return;
        clearPhoto();
        photoUrl = URL.createObjectURL(blob);
        preview.src = download.href = photoUrl;
        download.download = `高鐵探索館-${new Date().toISOString().replace(/[:.]/g, '-')}.jpg`;
        result.showModal();
        download.click();
      }, 390);
    }, 'image/jpeg', .92);
  }

  shoot.onclick = () => {
    if (shoot.disabled || !hasPhoto() || shooting || !(video()?.readyState >= 2)) return;
    shooting = true;
    updateButton();
    const ticket = ++generation;
    const end = performance.now() + 3000;
    function tick() {
      if (ticket !== generation) return;
      const remaining = end - performance.now();
      if (remaining > 0) {
        const digit = Math.ceil(remaining / 1000);
        countdown.hidden = false;
        countdown.textContent = String(digit);
        timer = setTimeout(tick, Math.max(1, remaining - (digit - 1) * 1000));
      } else {
        countdown.hidden = true;
        capture(ticket);
      }
    }
    tick();
  };
  ui('closePhoto').onclick = clearPhoto;

  return {
    prepareForeground,
    prepareFace,
    openTestCamera,
    getCameraVideo() { return testVideo; },
    enter(next, identity = next) {
      if (zone === next && zoneIdentity === identity) return;
      zone = next;
      zoneIdentity = identity;
      generation++;
      composed = false;
      clearTimeout(timer);
      countdown.hidden = true;
      flash.classList.remove('firing');
      shooting = false;
      points = undefined;
      videoTime = -1;
      clearPhoto();
      showFaceStatus('');
      ui('photoControls').hidden = !hasPhoto();
      updateButton();
    },
    render(time, train, drawTrain) {
      const density = zone === 'face' ? Math.min(2, devicePixelRatio || 1) : 1;
      const width = Math.round(feed.clientWidth * density);
      const height = Math.round(feed.clientHeight * density);
      if (overlay.width !== width || overlay.height !== height) {
        composed = false;
        overlay.width = width;
        overlay.height = height;
      }
      overlay.hidden = zone !== 'face' && !train;
      if (zone === 'face' && createPortrait) {
        prepareFace();
        if (portraitError || faceError) {
          paint.clearRect(0,0,width,height);
          showFaceStatus('合照載入失敗，請重新整理網頁');
        } else {
          if (!composed) {
            paint.clearRect(0,0,width,height);
            drawForeground();
          }
          renderPortrait(time,width,height);
        }
        updateButton();
        return;
      }
      paint.clearRect(0, 0, width, height);
      if (train) drawTrain(paint);
      else if (zone === 'face') {
        drawFace(time);
        drawForeground();
      }
      if (hasPhoto()) updateButton();
    },
    stop() {
      stopped = true;
      this.enter(null);
      testVideo?.srcObject.getTracks().forEach(track => track.stop());
      portrait?.close();
      face?.close();
    },
  };
}
