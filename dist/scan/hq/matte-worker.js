// Only model bytes are fetched. Camera pixels stay in this worker and the page.
importScripts('./ort.wasm.min.js');
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL('./',self.location.href).href;
const session = ort.InferenceSession.create('./modnet.onnx',{
  executionProviders:['wasm'], graphOptimizationLevel:'all'
});
session.then(()=>postMessage({ready:true}),error=>postMessage({error:String(error)}));

self.onmessage = async ({data:{rgba,width,height}}) => {
  try {
    const model = await session;
    const count = width*height;
    const rgb = new Float32Array(3*count);
    for (let i=0;i<count;i++) {
      rgb[i] = rgba[4*i]/127.5-1;
      rgb[count+i] = rgba[4*i+1]/127.5-1;
      rgb[2*count+i] = rgba[4*i+2]/127.5-1;
    }
    const input = new ort.Tensor('float32',rgb,[1,3,height,width]);
    const {output} = await model.run({input});
    const matte = output.data;
    if (matte.length !== count) throw new Error('Unexpected matte dimensions');
    const alpha = new Uint8ClampedArray(count);
    for (let i=0;i<count;i++) {
      if (!Number.isFinite(matte[i])) throw new Error('Invalid matte');
      alpha[i] = 255*matte[i];
    }
    input.dispose();
    output.dispose();
    postMessage({alpha},[alpha.buffer]);
  } catch (error) {
    postMessage({error:String(error)});
  }
};
