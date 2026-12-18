// A single player is enough for both the first pass and a final two-way choice.
const unique=a=>[...new Set(a)];
export const deckKey=ids=>JSON.stringify([...ids].sort());
export function begin(ids,leading){
  const queue=unique(ids);
  if(leading&&queue.includes(leading))queue.unshift(...queue.splice(queue.indexOf(leading),1));
  return {v:1,all:[...queue],queue,kept:[],passed:[],champ:null,winner:null,phase:'first',steps:0};
}
export function valid(d,ids){
  if(!d||d.v!==1||!Array.isArray(d.all)||deckKey(d.all)!==deckKey(ids)||
     !Array.isArray(d.queue)||!Array.isArray(d.kept)||!Array.isArray(d.passed)||
     !Number.isInteger(d.steps)||d.steps<0||!['first','final','empty','winner'].includes(d.phase))return false;
  const keys=[...d.queue,...d.kept,...d.passed,d.champ,d.winner].filter(x=>x!==null);
  if(keys.some(x=>!ids.includes(x)))return false;
  if(d.phase==='winner')return ids.includes(d.winner);
  if(d.phase==='empty')return d.queue.length===0&&d.passed.length===ids.length;
  if(!d.queue.length||d.winner!==null)return false;
  if(d.phase==='final')return d.kept.includes(d.champ)&&!d.queue.includes(d.champ)&&d.queue.every(x=>d.kept.includes(x));
  return !d.champ&&deckKey(keys)===deckKey(ids);
}
export function current(d){return d.winner||d.queue[0]||d.all[0];}
// An open window may receive new takes partway through a round.
// Existing votes and a completed favorite belong to the viewer.
export function extend(d,ids){
  if(valid(d,ids))return d;
  if(!Array.isArray(d?.all)||!valid(d,d.all)||d.all.some(k=>!ids.includes(k)))return null;
  const fresh=ids.filter(k=>!d.all.includes(k));
  if(!fresh.length)return null;
  if(d.phase==='winner')return {...d,all:[...ids]};
  const queue=d.phase==='first'?d.queue.concat(fresh):fresh;
  return {...d,phase:'first',champ:null,all:[...ids],queue};
}
export function focus(d,id){
  if(!d.queue.includes(id))return d;
  return {...d,queue:[id,...d.queue.filter(k=>k!==id)]};
}
export function favorite(d,id){
  if(!d.all.includes(id))return d;
  return {...d,winner:id,phase:'winner',steps:d.steps+1};
}
export function vote(d,yes){
  if(!d.queue.length||!['first','final'].includes(d.phase))return d;
  const [id,...remaining]=d.queue;
  let n={...d,queue:remaining,steps:d.steps+1};
  if(d.phase==='final'){
    n.champ=yes?id:d.champ;
    if(!remaining.length){n.winner=n.champ;n.phase='winner';}
  }else{
    if(yes)n.kept=d.kept.concat(id);else n.passed=d.passed.concat(id);
    if(!remaining.length){
      if(n.kept.length>1){n.phase='final';n.champ=n.kept[0];n.queue=n.kept.slice(1);}
      else if(n.kept.length===1){n.phase='winner';n.winner=n.kept[0];}
      else n.phase='empty';
    }
  }
  return n;
}
export function standing(d,id){
  return id===d.winner?'Favorite':id===d.champ?'Leading':d.passed.includes(id)?'Passed':d.kept.includes(id)?'Kept':'Unseen';
}
