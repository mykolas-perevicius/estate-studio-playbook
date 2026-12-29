import {solar} from './season.js';
import * as T from 'three';
export const seasons=['spring','summer','fall','winter'];
export const seasonNames=['Spring','Summer','Fall','Winter'];
export const titleCase=s=>s[0].toUpperCase()+s.slice(1);
export function clock(h){
 const m=Math.round(h*60),minutes=m%60;
 return (Math.floor(m/60)%12||12)+(minutes?':'+String(minutes).padStart(2,'0'):'')+(h<12?' AM':' PM');
}
export const demoShots=[
 ['Summer daylight',1,13,'#d9d5b6','#658068'],['Blue hour',3,17,'#9bb4d0','#384558'],
 ['First light',0,7,'#cfcfa4','#7e8e6e'],['Amber evening',2,17,'#e2ae71','#784932'],
 ['Winter sun',3,13,'#dde2db','#8d9fa6'],['After dark',1,22,'#8a6357','#222d39'],
 ['Spring bloom',0,13,'#dbdcaa','#92ae74'],['Last light',1,20,'#e2a06d','#555d61']
].map(([title,season,hour,hi,lo],n)=>({id:'scene-'+n,kind:'demo',season,hour,title,hi,lo,duration:7}));
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
export function daylight(season,hour,demo=true){
 const sunPath=solar(season,hour);
 const [rise,set,elevation]=demo?[sunPath.rise,sunPath.set,0]:[[6.15,19.55,53],[5.4,20.46,60],[7,18.2,39],[7.4,16.75,27]][season];
 const position=clamp((hour-rise)/(set-rise)),sine=Math.sin(position*Math.PI);
 const edge=Math.min(hour-rise,set-hour);
 const day=smooth((edge+.65)/1.82),sun=smooth((edge+.04)/.85);
 const gold=day*(1-smooth((edge-.32)/2.6));
 const blue=(1-day)*smooth((edge+2)/1.63);
 const sky=new T.Color(0x172544).lerp(new T.Color(0x96b9e4),blue).lerp(new T.Color(0xc8dff2),day).lerp(new T.Color(0xffcca5),gold*.84);
 const ground=new T.Color(0x967861).lerp(new T.Color(0xe5d5c4),day*.75);
 const beam=new T.Color(0xffecc7).lerp(new T.Color(0xffa35d),gold);
 return {direction:sunPath.direction,lamps:1-smooth((edge+.38)/.84),day,night:1-day,gold,blue,sky,ground,beam,position,altitude:demo?sunPath.altitude:Math.max(.06,elevation*sine*Math.PI/180),sun};
}
export function lightRig(scene,real,demo=false){
 const sky=new T.HemisphereLight(0xfff9ed,0xe1c5a6,1);
 const sun=new T.DirectionalLight(0xffe9ca,1),target=new T.Object3D();
 target.position.set(real?4.1:1,.45,real?2.65:.15);sun.target=target;
 sun.castShadow=true;
 const radius=real?10.8:8.7;
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.016;sun.shadow.bias=-.00013;
 Object.assign(sun.shadow.camera,{left:-radius,right:radius,bottom:-radius,top:radius,near:.5,far:52});
 sun.shadow.camera.updateProjectionMatrix();
 scene.add(sky,sun,target);
 const lights=[];
 function lamp(x,y,z,power,range,color=0xffc98e,base=.12){
   const o=new T.PointLight(color,power,range,1.85);o.position.set(x,y,z);scene.add(o);lights.push({o,power,base});return o;
 }
 function update(season,hour){
  const env=daylight(season,hour,demo),{day,night,gold,blue}=env;
  const bearing=(env.position-.5)*1.9-.45;
  const direction=demo?new T.Vector3(...env.direction):new T.Vector3(Math.sin(bearing),Math.tan(env.altitude)*(real?.68:.315),-Math.cos(bearing)).normalize();
  sun.position.copy(target.position).addScaledVector(direction,24);
  sun.color.copy(env.beam);
  sun.intensity=(demo&&env.altitude<=0?0:real?2.38:3.74)*env.sun*(.7+.3*day);
  sky.color.copy(env.sky).lerp(new T.Color(0xfff6e7),day*.43);
  sky.groundColor.copy(env.ground);
  sky.intensity=(real?.20:.30)+(real?.55:.84)*day+.32*blue;
  scene.background=env.sky.clone().multiplyScalar(.6+day*.68+blue*.32);
  for(const {o,power,base} of lights)o.intensity=power*(demo?env.lamps:base+(1-base)*night);
  return env;
 }
 return {update,lamp,sun,sky};
}
