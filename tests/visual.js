() => {
 const world=document.getElementById('world'),screen=world.querySelector('canvas');
 const scrub=document.getElementById('scrub');
 const width=world.clientWidth,height=world.clientHeight;
 const buffer=document.createElement('canvas');
 buffer.width=width;buffer.height=height;
 const ctx=buffer.getContext('2d',{willReadFrequently:true});
 function capture(canvas){
  ctx.drawImage(canvas,0,0,width,height);
  return ctx.getImageData(0,0,width,height).data;
 }
 function seek(ms){
  scrub.value=0;
  scrub.dispatchEvent(new Event('input'));
  step(ms);
  return capture(screen);
 }
 // Exercise the actual playback renderer at the same camera and light.
 const full=seek(0);
 seek(150);
 const slow=seek(150);
 const ratio=Math.min(screen.width/width,screen.height/height)/devicePixelRatio;
 if(ratio<.8||ratio>.82)throw Error('Expected 80% motion resolution, got '+ratio);
 document.getElementById('play').click();
 step(150);
 const still=world.querySelector('canvas:nth-child(2)');
 if(!still||still.width<width*devicePixelRatio)throw Error('No native-resolution fallback');
 // Average absolute RGB error alone can miss a blank painting or a flat
 // curtain. Also bound the worst region and compare local edge energy.
 function compare(pixels){
  let total=0,worst=0,detail=0,reference=0;
  for(let top=0;top<height;top+=48)for(let left=0;left<width;left+=48){
   let err=0,count=0;
   for(let y=top;y<Math.min(height,top+48);y++)
    for(let x=left;x<Math.min(width,left+48);x++)
     for(let c=0;c<3;c++){
      const i=4*(x+y*width)+c;
      err+=Math.abs(full[i]-pixels[i]);count++;
      if(x){
       detail+=Math.abs(pixels[i]-pixels[i-4]);
       reference+=Math.abs(full[i]-full[i-4]);
      }
     }
   total+=err;
   worst=Math.max(worst,err/count);
  }
  return {mean:total/(width*height*3),worst,edges:detail/reference};
 }
 const result={slow:compare(slow),still:compare(capture(still))};
 for(const v of Object.values(result)){
  if(!Number.isFinite(v.edges)||v.mean>9||v.worst>30||v.edges<.62)
   throw Error('Tour lost scene detail: '+JSON.stringify(result));
 }
 return result;
}
