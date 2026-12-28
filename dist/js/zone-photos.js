import { createZoneFace, createForeground } from './zone-face.js?v=13';

export function setupZonePhotos({ feed, getLiveVideo, testMode, shutterIcon, createPortrait, prepareMatte }) {
  const ui = id => document.getElementById(id);
  const overlay = ui('zoneOverlay');
  const paint = overlay.getContext('2d');
  const shoot = ui('takePhoto');
  const countdown = ui('photoCountdown');
  const flash = ui('photoFlash');
  const faceStatus = ui('faceStatus');
  const result = ui('photoResult');
  const preview = ui('capturedPhoto');
  const finishing = ui('finishing');
  let matte, processing = false;
  let zone;
  let zoneIdentity, drawScene, onShotEnd;
  function endShot(error=''){
    shooting=false;
    updateButton();
    const done=onShotEnd;
    onShotEnd=null;
    done?.(error);
  }
  let testVideo;
  let facePromise, foregroundPromise, foreground;
  let face;
  let portraitTask, portrait, portraitError = false, captureError = false;
  let faceError = false;
  let previousVideo;
  let videoTime = -1;
  let lastDetection = -Infinity;
  let lastSample = -1;
  // Animation-frame timestamps may precede a shutter event in the same frame.
  function sampleTime() {
    lastSample = Math.max(lastSample + 1, performance.now());
    return lastSample;
  }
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
      (zone === 'face' && (!face || !foreground || faceError || (createPortrait && !portrait)));
    if (shoot.disabled !== disabled) shoot.disabled = disabled;
  };
  const showFaceStatus = text => {
    if (faceStatus.textContent !== text) faceStatus.textContent = text;
    faceStatus.hidden = !text;
  };
  // Keep the native image menu when available. Otherwise use the release
  // gesture to start a download without requiring a separate button.
  let hold;
  function cancelHold() { hold = null; }
  preview.onpointerdown = event => {
    cancelHold();
    if (event.isPrimary && event.button === 0 && photoUrl) {
      hold = { id:event.pointerId, x:event.clientX, y:event.clientY, start:event.timeStamp };
    }
  };
  preview.onpointermove = event => {
    if (hold && Math.hypot(event.clientX-hold.x,event.clientY-hold.y)>12) cancelHold();
  };
  preview.oncontextmenu = preview.onpointercancel = preview.onpointerleave = cancelHold;
  preview.onpointerup = event => {
    const press = hold;
    cancelHold();
    if (!press || press.id !== event.pointerId || event.timeStamp-press.start < 550 ||
        !result.open || !photoUrl) return;
    const link = document.createElement('a');
    link.href = photoUrl;
    link.download = `高鐵探索館-${Date.now()}.jpg`;
    link.click();
  };

  function clearPhoto() {
    cancelHold();
    if (result.open) result.close();
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = undefined;
    preview.removeAttribute('src');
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
        const opened = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { exact: 'environment' }, ...(prepareMatte ? {width:{ideal:1920},height:{ideal:1080}} : {}) } });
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

  function drawForeground(ctx = paint) {
    const showPrompt = finishing && !finishing.hidden;
    const control = showPrompt ? finishing : shutterIcon;
    const clearance = control
      ? (overlay.getBoundingClientRect().bottom - control.getBoundingClientRect().top + (showPrompt ? 5 : 0)) * ctx.canvas.height / feed.clientHeight
      : 0;
    foreground?.(ctx, clearance, showPrompt);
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
        points = face.detectForVideo(source, sampleTime());
      } catch {
        points = undefined;
        faceError = true;
      }
    }
    face.draw(paint, points, source);
    showFaceStatus(portraitError ? '合照載入失敗，請重新整理網頁' : captureError ? '照片合成失敗，請再拍一次' : '');
  }

  async function finishPortrait(source,width,height,ticket) {
    const frame = document.createElement('canvas');
    const scale = Math.min(source.videoWidth/width,source.videoHeight/height,1920/Math.max(width,height));
    frame.width = Math.round(width*scale);
    frame.height = Math.round(height*scale);
    const ctx = frame.getContext('2d');
    const fit = Math.max(frame.width/source.videoWidth,frame.height/source.videoHeight);
    const w = source.videoWidth*fit, h=source.videoHeight*fit;
    // Snapshot and landmarks come from the same camera frame, before any await.
    ctx.drawImage(source,(frame.width-w)/2,(frame.height-h)/2,w,h);
    const timestamp = sampleTime();
    const landmarks = face.detectForVideo(source,timestamp);

    const geometry = {videoWidth:source.videoWidth,videoHeight:source.videoHeight};
    // Hold the real scene during processing. Only the exported canvas gets the background.
    paint.drawImage(frame,0,0,overlay.width,overlay.height);
    face.draw(paint,landmarks,source);
    drawForeground();
    const reference = portrait.getMask(frame,timestamp);
    let enhanced = false;
    if (matte?.available) {
      try {
        enhanced = await matte.apply(ctx,reference);
      } catch (error) {
        console.warn('Using MediaPipe for this photo',error);
      }
    }
    if (ticket !== generation) return;
    if (!enhanced) {
      const alpha = await reference;
      if (!alpha || ticket !== generation) return;
      portrait.applyMask(ctx,alpha);
    }
    face.draw(ctx,landmarks,geometry);
    preview.dataset.method = enhanced ? 'modnet' : 'mediapipe';
    return portrait.groupPhoto(frame,landmarks,geometry,foreground);
  }

  async function capture(ticket) {
    const source = video();
    if (!(source?.readyState >= 2) || (zone === 'face' && createPortrait && !portrait)) {
      endShot('相機尚未就緒，請再拍一次');
      return;
    }
    const width = Math.round(feed.clientWidth);
    const height = Math.round(feed.clientHeight);
    flash.classList.remove('firing');
    void flash.offsetWidth;
    flash.classList.add('firing');
    let output;
    if (zone === 'face' && portrait) {
      processing = true;
      finishing.hidden = false;
      try {
        output = await finishPortrait(source,width,height,ticket);
      } catch (error) {
        console.warn('Portrait processing failed',error);
      }
      if (ticket !== generation || stopped) return;
      processing = false;
      finishing.hidden = true;
      if (!output) {
        // Never show an unmasked camera frame on failure.
        shooting = false;
        captureError = true;
        updateButton();
        return;
      }
    } else {
      output = document.createElement('canvas');
      const density = Math.min(2, devicePixelRatio || 1);
      output.width = Math.round(width * density);
      output.height = Math.round(height * density);
      const ctx = output.getContext('2d', { alpha: false });
      const scale = Math.max(output.width / source.videoWidth, output.height / source.videoHeight);
      const w = source.videoWidth * scale;
      const h = source.videoHeight * scale;
      ctx.drawImage(source, (output.width-w)/2, (output.height-h)/2, w,h);
      if (drawScene) drawScene(ctx,output.width,output.height);
      if (zone === 'face') ctx.drawImage(overlay,0,0,output.width,output.height);
    }
    output.toBlob(blob => {
      if (generation !== ticket || stopped) return;
      timer = setTimeout(() => {
        if (generation !== ticket || stopped) return;
        endShot(blob?'':'照片產生失敗，請再拍一次');
        if (!blob) return;
        clearPhoto();
        photoUrl = URL.createObjectURL(blob);
        preview.src = photoUrl;
        result.showModal();
      }, 390);
    }, 'image/jpeg', .92);
  }

  function beginCountdown(){
    if (shoot.disabled || !hasPhoto() || shooting || !(video()?.readyState >= 2)) return;
    captureError = false;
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
        capture(ticket).catch(error=>{
          if(ticket!==generation || stopped)return;
          console.warn('Photo capture failed',error);
          endShot('照片合成失敗，請再拍一次');
        });
      }
    }
    tick();
  };
  shoot.onclick=beginCountdown;
  ui('closePhoto').onclick = clearPhoto;

  return {
    prepareForeground,
    prepareFace,
    openTestCamera,
    getCameraVideo() { return testVideo; },
    get busy(){return shooting;},
    startExhibitShot(done){
      if(stopped || shooting || !drawScene || result.open)return false;
      const source=video();
      if(source?.paused)source.play().catch(()=>{});
      // The camera can recover after a temporary stall without changing zones.
      updateButton();
      if(shoot.disabled)return false;
      onShotEnd=done;
      beginCountdown();
      return shooting;
    },
    enter(next, identity = next, draw = null) {
      if (zone === next && zoneIdentity === identity) return;
      matte?.close();
      matte = null;
      processing = false;
      if (finishing) finishing.hidden=true;
      if (next === 'face' && prepareMatte) {
        try { matte = prepareMatte(); }
        catch (error) { console.warn('Photo enhancement unavailable',error); }
      }
      zone = next;
      zoneIdentity = identity;
      onShotEnd=null;
      drawScene = draw;
      generation++;
      captureError = false;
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
        overlay.width = width;
        overlay.height = height;
      }
      overlay.hidden = zone !== 'face' && !train;
      if (processing || result.open) return;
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
