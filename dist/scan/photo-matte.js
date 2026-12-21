function context(w,h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d');
}

// One session per visit to the photo exhibit. Keep inference off the UI thread.
export function prepareMatte() {
  const worker = new Worker(new URL('./hq/matte-worker.js?v=1',import.meta.url));
  let complete, stopped = false;
  const ready = new Promise(resolve=>{ complete = resolve; });
  function close() {
    stopped = true;
    worker.terminate();
    complete(null);
  }
  worker.onerror = close;
  worker.onmessage = ({data}) => {
    if (data.error) {
      console.warn('MODNet unavailable',data.error);
      close();
    } else complete(data.ready || data.alpha);
  };
  return {
    close,
    get available() { return !stopped; },
    async apply(frame,background,reference) {
      // Keep aspect ratio and multiples of 32. Bound activation memory on phones.
      const {width:w,height:h} = frame.canvas;
      const scale = Math.min(512/Math.min(w,h),896/Math.max(w,h));
      const align = n=>Math.max(32,Math.round(n*scale/32)*32);
      const width = align(w), height = align(h);
      const mask = context(width,height);
      mask.imageSmoothingQuality='high';
      mask.drawImage(frame.canvas,0,0,width,height);
      const pixels = mask.getImageData(0,0,width,height);
      let deadline;
      try {
        const timeout = new Promise(resolve=>{deadline=setTimeout(()=>resolve(null),5500);});
        if (!await Promise.race([ready,timeout]) || stopped) return false;
        const result = new Promise(resolve=>{complete=resolve;});
        const rgba = pixels.data;
        worker.postMessage({rgba,width,height},[rgba.buffer]);
        const [alpha,guide] = await Promise.all([
          Promise.race([result,timeout]), Promise.race([reference,timeout])
        ]);
        if (!alpha || !guide || stopped) {
          close();
          return false;
        }
        // Retain soft MODNet edges. Only override matte values where a
        // five-pixel neighborhood agrees on solid background or foreground.
        const bounds = context(256,256);
        const limits = bounds.createImageData(256,256);
        for (let y=0;y<256;y++) for (let x=0;x<256;x++) {
          let low=255, high=0;
          for (let j=Math.max(0,y-2);j<=Math.min(255,y+2);j++) {
            for (let k=Math.max(0,x-2);k<=Math.min(255,x+2);k++) {
              const a = guide[j*256+k];
              low = Math.min(a,low);
              high = Math.max(a,high);
            }
          }
          const n = 4*(y*256+x);
          limits.data[n] = low;
          limits.data[n+1] = high;
          limits.data[n+3] = 255;
        }
        bounds.putImageData(limits,0,0);
        mask.drawImage(bounds.canvas,0,0,width,height);
        const range = mask.getImageData(0,0,width,height).data;
        for (let i=0;i<alpha.length;i++) {
          alpha[i] = Math.max(range[i*4],Math.min(range[i*4+1],alpha[i]));
        }
        const image = mask.createImageData(width,height);
        for (let i=0;i<alpha.length;i++) image.data[i*4+3] = alpha[i];
        mask.putImageData(image,0,0);
        frame.save();
        frame.globalCompositeOperation='destination-in';
        frame.drawImage(mask.canvas,0,0,w,h);
        frame.globalCompositeOperation='destination-over';
        const ratio=Math.max(w/background.naturalWidth,h/background.naturalHeight);
        const bw=background.naturalWidth*ratio,bh=background.naturalHeight*ratio;
        frame.drawImage(background,(w-bw)/2,(h-bh)/2,bw,bh);
        frame.restore();
        return true;
      } finally { clearTimeout(deadline); }
    }
  };
}
