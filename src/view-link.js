import {validRoom} from './fit.js';
import {validHour} from './season.js';
import {demoSlots,demoViews} from './demo.js';
import {choices} from './atelier.js';

// v1 has a fixed field order. Never serialize the project, URLs or arbitrary keys.
const prefix='#cedar1:',fitted='#cedar2:';
function checksum(text){
 let sum=0;
 for(const char of text)sum=(31*sum+char.charCodeAt(0))>>>0;
 return sum.toString(36);
}
export function viewHash({season,hour,view,walk,pose,dress,room}){
 const values=demoSlots.map(({id},i)=>{
  const choice=dress[id]??(room&&!room[5]&&i>=4?0:undefined);
  return choice==='off'?-1:choice;
 });
 if(room&&!validRoom(room))throw Error('Invalid room');
 const body=[season,hour,view,+walk,...pose,...values,...(room||[])].join(',');
 return (room?fitted:prefix)+body+':'+checksum(body);
}
export function readView(hash){
 if(typeof hash!=='string'||hash.length>300)return;
 const custom=hash.startsWith(fitted);
 if(!custom&&!hash.startsWith(prefix))return;
 const [body,check,...extra]=hash.slice(prefix.length).split(':');
 if(extra.length||checksum(body)!==check)return;
 const fields=body.split(','),numbers=fields.map(Number);
 if(numbers.length!==9+demoSlots.length+(custom?6:0)||numbers.some((n,i)=>!Number.isFinite(n)||String(n)!==fields[i]))return;
 const room=custom?numbers.slice(-6):null;
 if(custom&&!validRoom(room))return;
 const [season,hour,view,walk]=numbers,pose=numbers.slice(4,9),dress={};
 const index=(n,length)=>Number.isInteger(n)&&n>=0&&n<length;
 if(!index(season,4)||!validHour(hour)||!index(view,room?4:demoViews.length)||!index(walk,2))return;
 const [x,y,z,yaw,pitch]=pose;
 if(room?(Math.abs(x)>=room[0]/2000||Math.abs(z)>=room[1]/2000):(x< -4.42||x>8.934||z< -3.79||z>3.314))return;
 if(y<1||y>2||Math.abs(yaw)>1e6||pitch< -72||pitch>61)return;
 for(const [i,{id,type}] of demoSlots.entries()){
  const choice=numbers[9+i];
  if(choice!==-1&&!index(choice,choices[type].length))return;
  dress[id]=choice===-1?'off':choice;
 }
 return {season,hour,view,walk:!!walk,pose,dress,...(room?{room}:{})};
}
export function shareURL(location,state){
 const hash=viewHash(state);
 return location.protocol==='file:'?hash:location.origin+location.pathname+hash;
}
