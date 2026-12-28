// Prepare the file before the tap so the native share sheet retains user activation.
export function bindPhotoSave(button,blob,url,name){
  let data;
  const mobile=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
    (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  if(mobile && navigator.share && navigator.canShare){
    try{
      const files=[new File([blob],name,{type:blob.type})];
      if(navigator.canShare({files}))data={files};
    }catch{} // Fall back to the original image file.
  }
  button.onclick=async()=>{
    if(data){
      try{
        await navigator.share(data);
        return;
      }catch(e){
        if(e.name==='AbortError')return;
      }
    }
    const link=document.createElement('a');
    link.href=url;
    link.download=name;
    link.click();
  };
}
