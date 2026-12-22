// Coordinates are measured on the supplied 1086 x 1448 groundbreaking backdrop.
const center = 543, ground = 1054;
function surface(width,height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

// Find the connected silhouette containing the tracked face, or the largest
// silhouette if the visitor is too far away for face tracking.
function isolate(frame,head) {
  const w=256, h=256;
  const small=surface(w,h);
  small.drawImage(frame,0,0,w,h);
  const image=small.getImageData(0,0,w,h);
  const labels=new Uint32Array(w*h), queue=new Uint32Array(w*h);
  const target=head && Math.floor(head.y*h)*w+Math.floor(head.x*w);
  let best=null, id=0;
  for(let i=0;i<labels.length;i++) {
    if(labels[i] || image.data[i*4+3]<90) continue;
    let size=1, left=w, right=0, top=h, bottom=0;
    labels[i]=++id;
    queue[0]=i;
    for(let j=0;j<size;j++) {
      const k=queue[j], x=k%w, y=Math.floor(k/w);
      left=Math.min(x,left); right=Math.max(x,right);
      top=Math.min(y,top); bottom=Math.max(y,bottom);
      for(const n of [k-w,k+w,k-1,k+1]) {
        if(n<0 || n>=labels.length || labels[n] || Math.abs(n%w-x)>1 || image.data[n*4+3]<90) continue;
        labels[n]=id;
        queue[size++]=n;
      }
    }
    if(size<140) continue;
    const score=size+(head && labels[target]===id ? w*h : 0);
    if(!best || score>best.score) best={id,score,left,right,top,bottom};
  }
  if(!best) return null;
  // Leave a soft margin for hair and the antialiased edges of the matte.
  image.data.fill(0);
  for(let i=0;i<labels.length;i++) {
    if(labels[i]!==best.id) continue;
    const x=i%w, y=Math.floor(i/w);
    for(let row=Math.max(y-2,0);row<=Math.min(y+2,h-1);row++) {
      for(let col=Math.max(x-2,0);col<=Math.min(x+2,w-1);col++)
        image.data[(row*w+col)*4+3]=255;
    }
  }
  small.putImageData(image,0,0);
  const ctx=frame.getContext('2d');
  ctx.save();
  ctx.globalCompositeOperation='destination-in';
  ctx.drawImage(small.canvas,0,0,frame.width,frame.height);
  ctx.restore();
  return {
    cx:(best.left+best.right+1)*frame.width/(2*w),
    top:best.top*frame.height/h,
    width:(best.right-best.left+1)*frame.width/w,
    height:(best.bottom-best.top+1)*frame.height/h,
    cropped:best.bottom>=h-3
  };
}

export function groupPhoto(frame,background,landmarks,geometry,foreground) {
  const fit=Math.max(frame.width/geometry.videoWidth,frame.height/geometry.videoHeight);
  const head=landmarks && {
    x:.5+(landmarks[1].x-.5)*geometry.videoWidth*fit/frame.width,
    y:.5+(landmarks[1].y-.5)*geometry.videoHeight*fit/frame.height,
    width:Math.abs(landmarks[234].x-landmarks[454].x)*geometry.videoWidth*fit
  };
  const box=isolate(frame,head);
  const ctx=surface(1440,1920);
  ctx.scale(ctx.canvas.width/1086,ctx.canvas.height/1448);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(background,0,0,1086,1448);
  if(!box) {
    // Empty scene: keep the fixed shovel and mound, with no camera layer or shadow.
    foreground.group(ctx,0,0,true);
    return ctx.canvas;
  }
  const closeUp=box.cropped || (head && box.height < head.width*6);
  // Leave the title (y=225..330) clear and tuck cropped torsos behind the mound.
  const base=closeUp ? 1130 : ground;
  const scale=Math.min((closeUp ? 644 : 660)/box.height,(closeUp ? 585 : 540)/box.width,
    head && closeUp ? 245/head.width : Infinity);
  const height=box.height*scale;
  const cx=head ? .65*head.x*frame.width+.35*box.cx : box.cx;
  const top=base-height;
  if(!closeUp) {
    ctx.save();
    ctx.translate(center+15,ground-9);
    ctx.rotate(-.1);
    ctx.scale(1.38,.23);
    const shade=ctx.createRadialGradient(0,0,2,0,0,96);
    shade.addColorStop(0,'rgba(48,22,12,.56)');
    shade.addColorStop(1,'rgba(48,22,12,0)');
    ctx.fillStyle=shade;
    ctx.fillRect(-96,-96,192,192);
    ctx.restore();
  }
  ctx.drawImage(frame,center-cx*scale,top-box.top*scale,frame.width*scale,frame.height*scale);
  foreground.group(ctx,height,top,closeUp);
  return ctx.canvas;
}
