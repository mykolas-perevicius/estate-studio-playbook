// Pause at path vertices, so each caption refers to a stable sightline.
export const stops=[
 [2,'The camera has moved closer to the living room windows.'],
 [5,'The view has turned from the windows to the kitchen counter.'],
 [11,'The camera has crossed the doorway into the bedroom.']
];
export function guidedFrame(seconds,last){
 const leg=4,hold=5;
 for(const [index,caption] of stops){
  if(seconds<index*leg)break;
  if(seconds<index*leg+hold)return {at:index,caption};
  seconds-=hold;
 }
 const n=seconds/leg,i=Math.floor(n),t=n-i;
 return {at:Math.min(last,i+t*t*(3-2*t)),caption:''};
}
