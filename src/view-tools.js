import {comparison} from './compare.js';
import {seasonNames,clock} from './daylight.js';

export function viewTools({stage,button,sheet,closeDialog,toast,current,fromFrame}){
 let split;
 const row=document.createElement('div'),hint=document.createElement('p');
 row.className='spread';
 row.hidden=hint.hidden=true;
 const compare=button('Compare',toggle,'plain');
 compare.id='compare';
 const actions=[];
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
  hint.textContent='Left stays at '+seasonNames[state.season]+' · '+clock(state.hour)+'. Edit the right side.';
  hint.hidden=false;
 }
 return {
  page(enabled){if(!enabled)close();row.hidden=!enabled;},
  menu(){
   if(!current())return [];
   return [[split?'Close comparison':'Compare',toggle],...actions].map(([label,run])=>button(label,()=>{closeDialog(false);run();},'item'));
  }
 };
}
