// One short mechanical double click, prepared on the shutter gesture for iOS.
let context, buffer;
export function armShutter(){
  try{
    if(!context){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      context=new Audio();
    }
    if(context.state!=='running')context.resume().catch(()=>{});
    if(buffer)return;
    const rate=context.sampleRate;
    buffer=context.createBuffer(1,Math.ceil(rate*.24),rate);
    const samples=buffer.getChannelData(0);
    // Curtain release, a small latch, then the spring returning.
    for(const [start,gain,decay,hz] of [[0,.8,.022,940],[.017,.31,.012,2030],[.091,.64,.028,670],[.106,.22,.015,1460]]){
      const offset=Math.round(start*rate);
      let low=0;
      for(let i=0;i+offset<samples.length;i++){
        const t=i/rate;
        const noise=Math.random()*2-1;
        low+=.38*(noise-low);
        const click=.76*low+.24*Math.sin(2*Math.PI*hz*t)*Math.exp(-t*130);
        samples[i+offset]+=gain*click*Math.min(1,t*3000)*Math.exp(-t/decay);
      }
    }
  }catch{} // Sound must never block the photo.
}
export function playShutter(){
  if(!buffer || context.state!=='running')return;
  try{
    const source=context.createBufferSource();
    source.buffer=buffer;
    source.connect(context.destination);
    source.start();
  }catch{}
}
