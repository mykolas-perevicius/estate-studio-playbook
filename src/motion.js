// Compare the cost of consecutive frames with the 24 fps budget. Test
// at lower resolutions before switching to a short sequence of stills.
export function governor(){
 let level=0,count=0,total=0;
 return ms=>{
  if(ms<=0){count=total=0;return level;}
  total+=ms;count++;
  if(ms>250&&level>0)return level=3;
  if(count>=8||ms>125){
   if(total/count>1000/24&&level<3)level++;
   count=total=0;
  }
  return level;
 };
}

export function scale(level,dpr){
 return dpr*[1,.9,.8,1][level];
}

export function transition(position,last,loop){
 const start=Math.min(last,Math.floor(position));
 const next=start===last?(loop?0:last):start+1;
 const t=Math.max(0,Math.min(1,(position-start-.75)*4));
 return [start,next,t*t*(3-2*t)];
}

// The four default poses were rendered at a wider vertical field of view.
// Crop the same perspective to the current aspect. A different layout,
// light, camera or denser screen always gets a freshly rendered frame.
let opening;
export function warmOpening(){
 if(opening)return;
 opening=CEDAR_OPENING.map(url=>{
  const image=new Image();
  image.src=url;
  return image;
 });
}
export function crop(fov,aspect,width,height,sw=960,sh=800,field=62){
 const h=sh*Math.tan(fov*Math.PI/360)/Math.tan(field*Math.PI/360),w=h*aspect;
 if(w>sw||h>sh||w<width*.8||h<height*.8)return;
 return [(sw-w)/2,(sh-h)/2,w,h];
}
function baked(world,index,ctx){
 if(world.model?.room||world.walking||world.lightKey!=='1:13'||Object.values(world.dress).some(v=>v!==0))return false;
 const image=opening?.[index],{width,height}=ctx.canvas;
 const rect=crop(world.camera.fov,world.camera.aspect,width,height);
 if(!rect||!image?.complete||!image.naturalWidth)return false;
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(image,...rect,0,0,width,height);
 return true;
}

// Only the opacity changes between stops. Sample the same lit WebGL
// scene, including post-processing, at native resolution. Bound storage
// even on a long walk and release it on navigation or layout changes.
export class StillTour {
 constructor(world){
  this.world=world;
  this.frames=new Map();
  world.el.dataset.tour='stills';
 }
 frame(index,pose){
  const w=this.world;
  let frame=this.frames.get(index);
  if(frame)this.frames.delete(index);
  else{
   const source=w.renderer.domElement;
   if(this.frames.size>=Math.min(4,Math.max(2,Math.floor(8000000/(source.width*source.height))))){
    const oldest=this.frames.keys().next().value;
    frame=this.frames.get(oldest);this.frames.delete(oldest);
   }else{
    frame=document.createElement('canvas');
    frame.width=source.width;frame.height=source.height;
    frame.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    w.el.append(frame);
   }
   const ctx=frame.getContext('2d',{alpha:false});
   frame.pose=pose(index);
   if(!baked(w,index,ctx)){
    w.pose=frame.pose;w.dirty=true;w.render();
    ctx.drawImage(source,0,0);
   }
  }
  this.frames.set(index,frame);
  return frame;
 }
 show(position,last,loop,pose){
  const [a,b,mix]=transition(position,last,loop);
  const fade=this.world.reduce?0:mix;
  const left=this.frame(a,pose);
  // Prepare the next camera while this one is stationary, before the fade.
  const prepare=position-a>.10&&!this.frames.has(b);
  const other=a!==b&&(fade||prepare)?this.frame(b,pose):null;
  const right=fade?other:null;
  for(const frame of this.frames.values()){
   frame.hidden=frame!==left&&frame!==right;
   if(!frame.hidden){
    frame.style.zIndex=frame===left?'0':'1';
    frame.style.opacity=frame===left?'1':String(fade);
   }
  }
  this.world.pose=[...(right&&fade>=.5?right:left).pose];
  this.left=left;this.right=right;this.fade=fade;
  this.world.dirty=false;
 }
 copy(ctx){
  ctx.drawImage(this.left,0,0);
  if(this.right){ctx.globalAlpha=this.fade;ctx.drawImage(this.right,0,0);ctx.globalAlpha=1;}
 }
 dispose(){
  for(const frame of this.frames.values()){frame.remove();frame.width=frame.height=0;}
  this.frames.clear();
  delete this.world.el.dataset.tour;
 }
}

// Paint the existing first pose while WebGL compiles its shaders. This
// layer never participates in editing, playback timing or scene export.
export async function firstPicture(stage,active){
 const canvas=document.createElement('canvas'),w=stage.clientWidth,h=stage.clientHeight;
 canvas.width=Math.ceil(w*devicePixelRatio);canvas.height=Math.ceil(h*devicePixelRatio);
 const fov=Math.max(47,Math.min(80,73-15*w/h));
 let rect=crop(fov,w/h,canvas.width,canvas.height),image=opening[0];
 if(!rect){
  rect=crop(fov,w/h,canvas.width,canvas.height,1040,1100,61);
  if(!rect)return;
  image=new Image();image.src=CEDAR_PORTRAIT;
 }
 try{await image.decode();}catch{return;}
 if(!active())return;
 canvas.getContext('2d').drawImage(image,...rect,0,0,canvas.width,canvas.height);
 canvas.id='firstPicture';stage.append(canvas);
 await new Promise(done=>{
  const timer=setTimeout(done,180);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(timer);done();}));
 });
 return canvas;
}
