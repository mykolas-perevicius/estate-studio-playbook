import * as T from 'three';

// Only count consecutive rendered frames. Idle time and background tabs must
// not lower quality. Once motion stops the full scene replaces the proxy.
export function governor(){
 let level=0,count=0,total=0;
 return ms=>{
  if(ms<=0){count=total=0;return level;}
  total+=ms;count++;
  if(count>=10||ms>160){
   if(total/count>32)level=Math.min(3,level+(ms>160?2:1));
   count=total=0;
  }
  return level;
 };
}

// Record transforms before mesh batching. The moving view uses the same
// architecture and furniture with fewer curved faces and one material.
const plane=new T.PlaneGeometry(),cube=new T.BoxGeometry(),round=new T.IcosahedronGeometry(1,0),column=new T.CylinderGeometry(1,1,1,8);
export function record(group){
 const parts=[];
 group.updateWorldMatrix(true,true);
 group.traverse(o=>{
  if(!o.isMesh||o.material.transparent||o.isInstancedMesh)return;
  const g=o.geometry,p=g.parameters,m=o.matrixWorld.clone();
  let geometry=cube;
  if(g.type==='RoundedBoxGeometry'||g.type==='BoxGeometry'){
   m.scale(new T.Vector3(p.width,p.height,p.depth));
  }else if(g.type==='CylinderGeometry'){
   const r=Math.max(p.radiusTop,p.radiusBottom);
   if(r<.018)return;
   geometry=column;m.scale(new T.Vector3(r,p.height,r));
  }else if(g.type==='SphereGeometry')geometry=round;
  else if(g.type==='PlaneGeometry'){geometry=plane;m.scale(new T.Vector3(p.width,p.height,1));}
  else return;
  parts.push({geometry,m,material:o.material});
 });
 return parts;
}
function bake(parts,material){
 const positions=[],colors=[],normals=[];
 const v=new T.Vector3(),normal=new T.Matrix3();
 for(const {geometry:g,m,material:paint} of parts){
  normal.getNormalMatrix(m);
  const c=paint.color;
  for(let i=0;i<(g.index||g.attributes.position).count;i++){
   const j=g.index?g.index.getX(i):i;
   v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(m);
   positions.push(v.x,v.y,v.z);
   v.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(normal);
   normals.push(v.x,v.y,v.z);
   colors.push(c.r,c.g,c.b,paint.emissive?.r||0);
  }
 }
 const geometry=new T.BufferGeometry();
 for(const [key,data,n] of [['position',positions,3],['normal',normals,3],['tint',colors,4]])
  geometry.setAttribute(key,new T.Float32BufferAttribute(data,n));
 return new T.Mesh(geometry,material);
}
export function motionScene(world){
 const scene=new T.Scene(),items=new Map(),uniforms={sun:{value:new T.Vector3()},light:{value:1},lamp:{value:0}};
 const material=new T.ShaderMaterial({
  uniforms,
  vertexShader:`
   attribute vec4 tint;
   varying vec3 pos,base;
   uniform float light,lamp;
   uniform vec3 sun;
   void main(){
    pos=position;
    float diffuse=.51+.22*normal.y+.23*max(dot(normal,sun),0.);
    base=tint.rgb*diffuse*mix(vec3(.14,.12,.11),vec3(1.),light)+lamp*tint.w*vec3(1.,.6,.28);
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 pos,base;
   uniform float lamp;
   uniform vec3 sun;
   void main(){
    vec3 ray=pos+sun*((pos.z+3.9)/max(.01,-sun.z));
    float windowLight=float(sun.y>0.&&sun.z<0.&&ray.y>.32&&ray.y<2.8&&
      ((ray.x> -4.16&&ray.x<.553)||(ray.x>5.055&&ray.x<8.28)));
    float pool=lamp/(.7+length(pos-vec3(-1.88,1.5,-3.)));
    vec3 c=base*(1.+windowLight*.75)+pool*vec3(.5,.25,.08);
    gl_FragColor=vec4(sqrt(max(c,vec3(0.))),1.);
   }`
 });
 for(const parts of world.shell)scene.add(bake(parts,material));
 const grove=world.model.grove;
 const crowns=[];
 for(let i=0;i<grove.count;i+=228){
  const m=new T.Matrix4();
  m.makeScale(.79,.57,.79).setPosition(new T.Vector3().fromArray(grove.instanceMatrix.array,16*i+12));
  crowns.push({geometry:round,m,material:grove.material});
 }
 const leaves=bake(crowns,material);
 scene.add(leaves);
 const cloud=world.model.precipitation.cloud.clone();
 scene.add(cloud);
 return {
  draw(){
   for(const obj of items.values())obj.visible=false;
   for(const [id,index] of Object.entries(world.dress)){
    if(index==='off')continue;
    const parts=world.items.get(id).variants.get(index).userData.parts;
    if(!items.has(parts)){
     const obj=bake(parts,material);scene.add(obj);items.set(parts,obj);
    }
    items.get(parts).visible=true;
   }
   leaves.visible=grove.visible;
   if(leaves.visible&&leaves.userData.season!==world.lightKey[0]){
    const tint=leaves.geometry.attributes.tint,c=grove.material.color;
    for(let i=0;i<tint.count;i++)tint.setXYZ(i,c.r,c.g,c.b);
    tint.needsUpdate=true;
    leaves.userData.season=world.lightKey[0];
   }
   cloud.visible=world.model.precipitation.cloud.visible;
   scene.background=world.scene.background;
   uniforms.sun.value.fromArray(world.env.direction);
   uniforms.light.value=world.env.day;uniforms.lamp.value=world.env.lamps;
   world.renderer.render(scene,world.camera);
  },
  dispose(){for(const child of scene.children)if(child!==cloud)child.geometry.dispose();material.dispose();}
 };
}
