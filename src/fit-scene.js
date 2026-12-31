import * as T from 'three';
import {art,garden} from './demo.js';
import {rng} from './atelier.js';
import {layout} from './fit.js';
import {weather} from './weather.js';
import {plan} from './navigation.js';

// Port of ES_SLOT_sofa_Window from examples/room.py, with Blender Z up
// mapped to viewer Y up. Both arms project 10 mm beyond the base.
export function windowSofa(k,parent,slot){
 const root=k.group(parent,slot.x,0,slot.z);
 const block=(x,y,z,w,h,d,r,color='#b26648')=>k.box(root,x,y,z,w,h,d,color,r);
 block(0,.224,0,2.56,.404,.94,.09);
 block(0,.60,-.357,2.56,.637,.26,.092);
 for(const sign of [-1,1]){
  block(sign*1.18,.401,0,.22,.51,.94,.085);
  block(sign*.52,.64,-.12,.835,.441,.32,.124,'#dcc1a0');
 }
 k.shade(root,0,.017,0,3.12,1.5,.57);
 return root;
}

export function roomViews([width,depth,,wall]){
 const x=width/2000-.29,z=depth/2000-.29;
 return [
  {label:'Entry',pose:[x,1.55,z,-Math.atan2(x,2*z)*180/Math.PI,-15]},
  {label:'Living room',pose:[0,1.48,z,0,-Math.atan2(.8,2*z)*180/Math.PI]},
  {label:'Left corner',pose:[-x,1.55,z,Math.atan2(x,2*z)*180/Math.PI,-15]},
  {label:'Window wall',pose:[[.1,1.55,z,0,0],[-x,1.55,0,90,0],[0,1.55,-z,180,0],[x,1.55,0,-90,0]][wall]}
 ];
}

export function makeFit(scene,k,rig,room,views){
 const [width,depth,height,wall]=room;
 const w=width/1000,d=depth/1000,h=height/1000;
 const shell=k.group(scene);
 const paint=k.paint('#f2e9db','plaster'),oak=k.paint('#c38f5f','oak'),trim=k.paint('#f2efdf');
 // UVs in metres on every face. Never change a cached geometry's UVs.
 function surface(parent,x,y,z,a,b,c,material,tile=2){
  const m=k.box(parent,x,y,z,a,b,c,material);
  const {position:p,normal:n,uv}=(m.geometry=m.geometry.clone()).attributes;
  for(let i=0;i<p.count;i++){
   const u=n.getX(i)?p.getZ(i):p.getX(i),v=n.getY(i)?p.getZ(i):p.getY(i);
   uv.setXY(i,(u+x)/tile,(v+z+y)/tile);
  }
 }
 surface(shell,0,-.06,0,w,.12,d,oak,7.62);
 surface(shell,0,h+.06,0,w,.12,d,paint);
 let outside,fill;
 for(let i=0;i<4;i++){
  const span=i%2?d:w,z=-(i%2?w:d)/2;
  const side=k.group(shell,0,0,0,-i*Math.PI/2);
  const panel=(x,y,a,b)=>surface(side,x,y,z-.06,a,b,.12,paint);
  if(i!==wall){
   panel(0,h/2,span,h);
   if((i+4-wall)%2){
    k.box(side,0,1.51,z+.019,.86,.95,.038,'#372b24');
    k.mesh(side,new T.PlaneGeometry(.8,.89),new T.MeshStandardMaterial({map:art(i%2)}),0,1.51,z+.04);
   }
  }else{
   const opening=Math.min(span-.46,4.72),sill=1.18,top=Math.min(h-.19,2.94);
   const rail=k.paint('#372b24','wood');
   panel(0,sill/2,span,sill);panel(0,(h+top)/2,span,h-top);
   for(const s of [-1,1])panel(s*(span+opening)/4,(sill+top)/2,(span-opening)/2,top-sill);
   for(const y of [sill,top])k.box(side,0,y,z-.04,opening,.055,.10,rail);
   for(let j=0;j<=4;j++)k.box(side,opening*(j/4-.5),(sill+top)/2,z-.04,.046,top-sill,.09,rail);
   for(const s of [-1,1]){
    const cloth=new T.PlaneGeometry(.45,top-sill,48,1),{position:p,uv}=cloth.attributes;
    for(let j=0;j<p.count;j++){
     p.setZ(j,.028*Math.sin(p.getX(j)*72));
     uv.setXY(j,p.getX(j),p.getY(j));
    }
    cloth.computeVertexNormals();
    k.mesh(side,cloth,k.paint('#e4d9c3','linen'),s*(opening/2-.11),(top+sill)/2,z+.03);
   }
   outside=k.group(scene,0,0,0,side.rotation.y);
   outside.translateZ(z+3.9);
   fill=new T.PointLight(0xe6f2ff,5,6,1.8);
   fill.position.set(0,1.8,z+.45).applyAxisAngle(new T.Vector3(0,1,0),side.rotation.y);
   scene.add(fill);
  }
  k.box(side,0,.048,z,.1+span,.096,.014,trim);
 }
 const gardenView=garden(outside,k,rng(736),k.paint('#e6ded0','marble'),k.paint('#332e25'),trim);
 scene.fog=new T.Fog(0xb8c5bf,7.7,29);
 const shade=k.paint('#ffe7bf','linen');
 shade.emissive.set(0xffca88);
 k.cyl(shell,0,h-.1,0,.22,.28,.18,shade);
 rig.lamp(0,h-.36,0,8,8);
 const precipitation=weather(scene);
 outside.add(precipitation.cloud);

 rig.sun.target.position.set(0,.5,0);
 const nav=plan([.16-w/2,.16-d/2,w/2-.16,d/2-.16],[]);
 const {slots}=layout(room);
 return {nav,slots,views,precipitation,room,
  update(season,hour,env){
   gardenView.leaves.color.set([0x9aa852,0x749047,0xcf6b22,0x9c998b][season]);
   gardenView.grove.visible=season!==3;
   gardenView.turf.color.set(season===3?0xe0e5ea:0x849064);
   scene.fog.color.set(0x263345).lerp(new T.Color(0xd3d9cd),env.day);
   shade.emissiveIntensity=env.lamps;
   fill.intensity=.5+env.day*5;
   precipitation.season(season);
  }
 };
}
