const vision = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32';
const models = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/';

export async function createSegmenter(light = false) {
  const {FilesetResolver, ImageSegmenter} = await import(vision + '/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks(vision + '/wasm');
  const name = light ? 'selfie_segmenter' : 'selfie_multiclass_256x256';
  const modelAssetPath = models + name + (light ? '/float16/1/' : '/float32/1/') + name + '.tflite';
  const detector = await ImageSegmenter.createFromOptions(files,{
    baseOptions:{modelAssetPath, delegate:light ? 'CPU' : 'GPU'},
    outputConfidenceMasks:true, outputCategoryMask:false, runningMode:'VIDEO'
  });
  return {
    close:()=>detector.close(),
    mask(image,time) {
      let alpha;
      detector.segmentForVideo(image,time,result=>{
        // Multiclass channel 0 is background. Binary selfie channel 0 is person.
        const p = result.confidenceMasks[0].getAsFloat32Array();
        if (p.length !== 256*256) throw new Error('Unexpected portrait mask dimensions');
        alpha = new Uint8ClampedArray(p.length);
        for (let i=0;i<p.length;i++) {
          const confidence = light ? p[i] : 1-p[i];
          const x = Math.min(1,Math.max(0,(confidence-.18)/.55));
          alpha[i] = 255*x*x*(3-2*x);
        }
      });
      // Remove isolated pinholes and speckles without blending in older frames.
      const clean = alpha.slice();
      for (let y=1;y<255;y++) {
        for (let x=1;x<255;x++) {
          const i=y*256+x;
          const around=(alpha[i-1]+alpha[i+1]+alpha[i-256]+alpha[i+256])/4;
          if (around>235 || around<20) clean[i]=around;
          else clean[i]=alpha[i]*.65+around*.35;
        }
      }
      return clean;
    }
  };
}
