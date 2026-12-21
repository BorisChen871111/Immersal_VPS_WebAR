// Classic worker so the MediaPipe WASM loader can use importScripts.
let segmenter;
self.onmessage = async ({data}) => {
  try {
    if (data.init) {
      const {createSegmenter} = await import('./segment.js?v=1');
      segmenter = await createSegmenter();
      self.postMessage({ready:true});
    } else {
      const alpha = segmenter.mask(data.bitmap,data.time);
      self.postMessage({alpha},[alpha.buffer]);
    }
  } catch (error) {
    self.postMessage({error:String(error)});
  } finally {
    data.bitmap?.close();
  }
};
