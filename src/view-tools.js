import {comparison} from './compare.js';
import {shareURL} from './view-link.js';
import {seasonNames,clock} from './daylight.js';

export function viewTools({stage,button,sheet,closeDialog,toast,current,fromFrame}){
 let split;
 const row=document.createElement('div'),hint=document.createElement('p');
 row.className='spread';
 row.hidden=hint.hidden=true;
 const compare=button('Compare',toggle,'plain');
 compare.id='compare';
 const actions=[['Share this view',share],['Save picture',save]];
 row.append(compare,...actions.map(([label,run])=>button(label,run,'plain')));
 document.getElementById('editTabs').before(row,hint);

 function close(){
  split?.close();
  split=null;
  hint.hidden=true;
  compare.textContent='Compare';
  compare.removeAttribute('aria-label');
  compare.setAttribute('aria-pressed','false');
 }
 function toggle(){
  if(split){close();return;}
  const state=current();
  if(!state)return;
  if(row.hidden)fromFrame(state.pose);
  split=comparison(stage,state.world,state);
  compare.textContent='Close';
  compare.setAttribute('aria-label','Close comparison');
  compare.setAttribute('aria-pressed','true');
  hint.textContent='Left stays at '+seasonNames[state.season]+' · '+clock(state.hour)+'. Edit and share the right side.';
  hint.hidden=false;
 }
 function share(){
  const state=current();
  if(!state)return;
  const link=shareURL(location,state),field=document.createElement('input');
  field.readOnly=true;field.value=link;field.setAttribute('aria-label','View link');
  field.style.minWidth='0';
  field.onfocus=()=>field.select();
  const note=document.createElement('p');
  note.textContent=link.startsWith('#')?'Append this fragment to your copy of the offline page.':'Open this link to see the same Cedar House view.';
  const copy=button('Copy link',async()=>{
   try{await navigator.clipboard.writeText(link);copy.textContent='Copied';}
   catch{field.select();note.textContent='Copy the selected link.';}
  },'solid');
  sheet('Share this view',[note,field,copy]);
  field.focus();
 }
 function save(){
  const state=current();
  if(!state)return;
  const world=state.world,source=world.renderer.domElement;
  // Read the WebGL buffer synchronously, before the browser clears it.
  world.dirty=true;world.render();
  const picture=document.createElement('canvas');
  picture.width=source.width;picture.height=source.height;
  const ctx=picture.getContext('2d');
  ctx.drawImage(source,0,0);
  split?.composite(ctx);
  picture.toBlob(blob=>{
   if(!blob){toast('Could not save the picture.');return;}
   const a=document.createElement('a');
   a.download='cedar-house.png';a.href=URL.createObjectURL(blob);
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  },'image/png');
 }
 return {
  page(enabled){if(!enabled)close();row.hidden=!enabled;},
  menu(){
   if(!current())return [];
   return [[split?'Close comparison':'Compare',toggle],...actions].map(([label,run])=>button(label,()=>{closeDialog(false);run();},'item'));
  }
 };
}
