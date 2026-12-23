import {createSegmenter} from './segment.js?v=1';
import {groupPhoto} from './group-photo.js?v=3';

function surface(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas.getContext('2d');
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
  background.src = new URL('./groundwork/background-ui.webp',import.meta.url);

  const input = surface(256), mask = surface(256);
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
  const startDetector = workerDetector().then(value=>{ detector=value; }).catch(fallback);
  try {
    await Promise.all([background.decode(),startDetector]);
  } catch (error) {
    closed=true;
    startDetector.then(()=>detector?.close(),()=>{});
    throw error;
  }
  // Serialize any shutter requests that overlap an exhibit change.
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
    getMask,
    groupPhoto:(frame,landmarks,geometry,foreground)=>groupPhoto(frame,background,landmarks,geometry,foreground),
    applyMask(frame,alpha) {
      const {width:w,height:h} = frame.canvas;
      for (let i=0;i<alpha.length;i++) pixels.data[4*i+3]=alpha[i];
      mask.putImageData(pixels,0,0);
      frame.save();
      frame.globalCompositeOperation='destination-in';
      frame.drawImage(mask.canvas,0,0,w,h);
      frame.restore();
    },
    close() { closed=true; detector.close(); }
  };
}
