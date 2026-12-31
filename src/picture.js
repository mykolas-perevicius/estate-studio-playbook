// Web Share needs a fresh user gesture after the asynchronous PNG encoding.
export function offerPicture(blob,{button,sheet}){
 const url=URL.createObjectURL(blob),name='cedar-house.png';
 const download=()=>{
  const a=document.createElement('a');
  a.href=url;a.download=name;a.click();
 };
 const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 if(!ios){
  download();setTimeout(()=>URL.revokeObjectURL(url),1500);
  return;
 }
 const image=new Image();
 image.alt='Cedar House preview';image.className='picture';image.src=url;
 const note=document.createElement('p');
 note.textContent='Touch and hold the picture to save it to Photos.';
 const list=[image,note];
 const files=[new File([blob],name,{type:'image/png'})];
 if(navigator.canShare?.({files}))list.push(button('Share or save',async()=>{
  try{await navigator.share({files});}
  catch(error){if(error.name!=='AbortError')note.textContent='Touch and hold the picture above, or download the PNG.';}
 },'solid'));
 list.push(button('Download PNG',download,'soft'));
 sheet('Save picture',list);
 document.getElementById('drawer').addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
}
