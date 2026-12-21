import {createSegmenter} from './segment.js?v=1';

function surface(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas.getContext('2d');
}
function cover(ctx, source) {
  const {width:w,height:h} = ctx.canvas;
  const sw = source.videoWidth || source.naturalWidth;
  const sh = source.videoHeight || source.naturalHeight;
  const scale = Math.max(w/sw,h/sh);
  ctx.drawImage(source,(w-sw*scale)/2,(h-sh*scale)/2,sw*scale,sh*scale);
}

async function workerDetector() {
  const worker = new Worker(new URL('./portrait-worker.js?v=1',import.meta.url));
  function request(data, transfers, limit) {
    return new Promise((resolve,reject)=>{
      const timer = setTimeout(()=>reject(new Error('Segmentation timeout')),limit);
      worker.onerror = e=>{ clearTimeout(timer); reject(new Error(e.message)); };
      worker.onmessage = ({data})=>{
        clearTimeout(timer);
        if (data.error) reject(new Error(data.error));
        else resolve(data.alpha);
      };
      worker.postMessage(data,transfers);
    });
  }
  try {
    await request({init:true},[],20000);
    return {
      async mask(input,time) {
        const bitmap = await createImageBitmap(input);
        return request({bitmap,time},[bitmap],3000);
      },
      close:()=>worker.terminate()
    };
  } catch (e) {
    worker.terminate();
    throw e;
  }
}

export async function createPortrait() {
  const background = new Image();
  background.src = new URL('./groundwork/background.png',import.meta.url);
  await background.decode();
  const frame = surface(1), input = surface(256), mask = surface(256);
  const pixels = mask.createImageData(256,256);
  let detector, light = false, closed = false;
  async function fallback(error) {
    detector?.close();
    if (closed || light) throw error;
    console.warn('Switching to lightweight person segmentation',error);
    light = true;
    detector = await createSegmenter(true);
    if (closed) detector.close();
  }
  try { detector = await workerDetector(); } catch (e) { await fallback(e); }
  // The detector worker accepts one request at a time. A shutter request may
  // follow an unfinished preview, but uses its own frozen source pixels.
  let pending = Promise.resolve();
  function getMask(source,time) {
    const task = pending.then(async()=>{
      if (closed) return;
      input.drawImage(source,0,0,256,256);
      try { return await detector.mask(input.canvas,time); }
      catch (e) {
        await fallback(e);
        if (!closed) return detector.mask(input.canvas,time);
      }
    });
    pending = task.catch(()=>{});
    return task;
  }
  return {
    background, getMask,
    async compose(video,w,h,time) {
      // Hold one snapshot until its own mask arrives. Never queue older frames.
      if (frame.canvas.width !== w || frame.canvas.height !== h) {
        frame.canvas.width=w;
        frame.canvas.height=h;
      }
      cover(frame,video);
      const alpha = await getMask(frame.canvas,time);
      if (closed) return;
      for (let i=0;i<alpha.length;i++) pixels.data[4*i+3]=alpha[i];
      mask.putImageData(pixels,0,0);
      frame.save();
      frame.globalCompositeOperation='destination-in';
      frame.drawImage(mask.canvas,0,0,w,h);
      frame.globalCompositeOperation='destination-over';
      cover(frame,background);
      frame.restore();
      return frame.canvas;
    },
    close() { closed=true; detector.close(); }
  };
}
