// Borrow the live camera for one pass. Skip collision and navigation updates:
// only the editable (right) side owns the walk state.
export function referencePass(world,reference,draw){
 const dress={...world.dress},light=world.lightKey.split(':').map(Number);
 function apply(values){
  for(const [id,value] of Object.entries(values)){
   if(world.dress[id]!==value)world.furniture(id,value,false);
  }
  world.shadows=true;
 }
 try{
  apply(reference.dress);
  world.lighting(reference.season,reference.hour);
  draw();
 }finally{
  apply(dress);
  world.lighting(...light);
 }
}

export function comparison(stage,world,reference){
 world.endTour?.();
 const layer=document.createElement('div');
 layer.id='comparison';
 layer.innerHTML='<canvas hidden></canvas><span></span><input type="range" min="0" max="100" value="50" aria-label="Compare, percentage of starting view">';
 const canvas=layer.querySelector('canvas'),slider=layer.querySelector('input');
 const split=()=>Number(slider.value)/100;
 slider.oninput=()=>{
  layer.style.setProperty('--split',slider.value+'%');
  slider.setAttribute('aria-valuetext',slider.value+'% starting view, '+(100-slider.value)+'% current view');
 };
 const handle=layer.querySelector('span');
 handle.onpointerdown=e=>{handle.setPointerCapture(e.pointerId);slider.focus({preventScroll:true});};
 handle.onpointermove=e=>{
  if(!handle.hasPointerCapture(e.pointerId))return;
  const box=layer.getBoundingClientRect();
  slider.value=100*(e.clientX-box.left)/box.width;
  slider.oninput();
 };
 slider.oninput();
 stage.append(layer);
 let last,shadow,generation;
 world.wetReference=reference.season!==1;
 world.reference=draw=>{
  const different=world.lightKey!==reference.season+':'+reference.hour||
   Object.keys(reference.dress).some(id=>world.dress[id]!==reference.dress[id]);
  canvas.hidden=!different;
  if(!different)return;
  const source=world.renderer.domElement;
  const key=[reference.season===1?0:world.weatherTime,world.generation,...world.pose,world.bob,world.camera.fov,source.width,source.height].join(',');
  if(key===last)return;
  // The pinned sun and furniture share one shadow map across camera moves.
  const sun=world.rig?.sun,original=sun?.shadow,dirty=world.shadows;
  if(sun){
   if(!shadow||generation!==world.generation){
    shadow=original.clone();generation=world.generation;
   }
   sun.shadow=shadow;
  }
  try{
   referencePass(world,reference,()=>{
    world.shadows=!shadow?.map;
    draw();
    if(canvas.width!==source.width)canvas.width=source.width;
    if(canvas.height!==source.height)canvas.height=source.height;
    canvas.getContext('2d').drawImage(source,0,0);
    last=key;
   });
  }finally{
   if(sun){sun.shadow=original;world.shadows=dirty;}
  }
 };
 slider.focus({preventScroll:true});
 return {
  composite(ctx){
   if(canvas.hidden)return;
   const w=Math.round(canvas.width*split());
   if(w)ctx.drawImage(canvas,0,0,w,canvas.height,0,0,w,canvas.height);
  },
  close(){
   if(generation===world.generation)shadow?.dispose();
   world.reference=null;world.wetReference=false;
   layer.remove();
   canvas.width=canvas.height=0;
  }
 };
}
