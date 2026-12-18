// The movie clock and the source scene both use seconds. A story can cut
// between non-consecutive source times or repeat a move in different light.
export function chapterAt(card,t){
  return card?.parts?.findLast(p=>p.start<=t);
}
export function lightAt(card,t,views){
  const cue=chapterAt(card,t)||card;
  if(!cue||!Number.isInteger(cue.season)||!Number.isInteger(cue.hour))return null;
  const match={season:cue.season,hour:cue.hour};
  if(!Number.isFinite(cue.sceneAt))return match;
  const at=cue.sceneAt+t-(cue.start||0);
  let best=Infinity;
  views.forEach((v,i)=>{
    const gap=Math.abs(v.at-at);
    if(gap<best){best=gap;match.view=i;}
  });
  return match;
}
export function movieAt(data,look){
  const at=data.views[look.view]?.at;
  const matches=c=>c.hour===look.hour&&c.season===look.season;
  const direct=data.clips.find(matches);
  const fits=(cue,duration)=>Number.isFinite(cue.sceneAt)&&
    at>=cue.sceneAt-.1&&at<cue.sceneAt+duration+.1;
  if(direct&&fits(direct,direct.duration))return {key:'clips',id:direct.id,time:0,near:true};
  for(const film of data.stories||[]){
    const parts=film.parts||[];
    for(let i=0;i<parts.length;i++){
      const p=parts[i],end=parts[i+1]?.start??film.duration;
      if(matches(p)&&fits(p,end-p.start))return {key:'stories',id:film.id,time:p.start,near:true};
    }
  }
  return direct?{key:'clips',id:direct.id,time:0,near:false}:null;
}
