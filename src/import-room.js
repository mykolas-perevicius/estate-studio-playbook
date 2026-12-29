import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Navigation} from './navigation.js';
import {choices} from './atelier.js';

const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const label=name=>name.replace(/_/g,' ').trim();
const box=o=>new T.Box3().setFromObject(o,true);
function area(o){
 const b=box(o),s=b.getSize(new T.Vector3()),p=b.getCenter(new T.Vector3());
 return [p.x,p.z,s.x,s.z];
}
function walkSurface(floor,blockers){
 const b=box(floor),size=b.getSize(new T.Vector3());
 check(size.x>1&&size.z>1&&Math.max(size.x,size.z)<150,'The walk surface must be a single floor in meters.');
 check(Math.abs(b.max.y)<.055,'The top of ES_FLOOR or ES_WALK should be at ground height.');
 const cell=Math.max(.042,Math.max(size.x,size.z)/920),nx=Math.ceil(size.x/cell),nz=Math.ceil(size.z/cell);
 const plane=document.createElement('canvas');plane.width=nx;plane.height=nz;
 const c=plane.getContext('2d',{willReadFrequently:true}),p=new T.Vector3();
 floor.traverse(o=>{
   if(!o.isMesh)return;
   const g=o.geometry,a=g.getAttribute('position'),index=g.index,n=index?index.count:a.count;
   check(n<1800000,'Use a simplified ES_WALK mesh for the walk surface.');
   for(let i=0;i<n;i+=3){
     if(i%3000===0)c.beginPath();
     const xy=[];
     for(let j=0;j<3;j++){
       p.fromBufferAttribute(a,index?index.getX(i+j):i+j).applyMatrix4(o.matrixWorld);
       xy.push([(p.x-b.min.x)/cell,(p.z-b.min.z)/cell]);
     }
     // A solid slab has a bottom face with opposite winding. Give all
     // projected triangles the same winding so the footprints add up.
     const [a0,a1,a2]=xy;
     const reversed=(a1[0]-a0[0])*(a2[1]-a0[1])<(a1[1]-a0[1])*(a2[0]-a0[0]);
     c.moveTo(...a0);c.lineTo(...(reversed?a2:a1));c.lineTo(...(reversed?a1:a2));
     c.closePath();if(i%3000===2997||i+3>=n)c.fill();
   }
 });
 const mask=new Uint8Array(nx*nz),a=c.getImageData(0,0,nx,nz).data;
 const r=Math.max(1,Math.ceil(.14/cell));
 for(let z=r;z<nz-r;z++)for(let x=r;x<nx-r;x++){
    let ok=true;
    for(let j=-r;j<=r&&ok;j++)for(let i=-r;i<=r;i++){
      if(i*i+j*j<=r*r&&a[((z+j)*nx+x+i)*4+3]<32){ok=false;break;}
    }
    if(ok)mask[z*nx+x]=1;
 }
 const nav=new Navigation({offset:[b.min.x,b.min.z],shape:[nx,nz],cell},mask);
 nav.block(blockers);nav.base.set(nav.clear);
 return nav;
}
function view(o){
 const p=o.getWorldPosition(new T.Vector3());
 const d=new T.Vector3(0,0,-1).applyQuaternion(o.getWorldQuaternion(new T.Quaternion()));
 return {label:label(o.name.slice(8))||'View',pose:[p.x,p.y,p.z,Math.atan2(d.x,-d.z)*180/Math.PI,Math.asin(Math.min(1,Math.max(-1,d.y)))*180/Math.PI]};
}
function track(nav,views){
 const points=[views[0].pose];
 for(const v of views.slice(1)){
  const start=points.at(-1),goal=v.pose;
  const way=nav.route([start[0],start[2]],[goal[0],goal[2]]);
  if(!way.length)continue;
  let angle=start[3];
  for(const [x,z] of way){
    const a=points.at(-1),yaw=Math.atan2(x-a[0],a[2]-z)*180/Math.PI;
    const n=Math.max(2,Math.ceil(Math.hypot(x-a[0],z-a[2])*10));
    const rotation=(yaw-angle+540)%360-180;
    for(let j=1;j<=n;j++){
      const t=j/n;
      points.push([a[0]+(x-a[0])*t,a[1]+(goal[1]-a[1])*t,z*t+a[2]*(1-t),angle+rotation*Math.min(1,t*1.6),-8]);
    }
    angle=yaw;
  }
  points.push(goal);
 }
 if(points.length===1)points.push([...points[0]]);
 return points;
}
export function inspectGLB(buffer){
 check(buffer.byteLength>=32,'This GLB is incomplete. Choose a complete .glb file.');
 check(buffer.byteLength<=268435456,'Select an embedded GLB under 256 MB.');
 const header=new DataView(buffer);
 check(header.getUint32(0,true)===0x46546c67&&header.getUint32(4,true)===2&&header.getUint32(8,true)===buffer.byteLength&&header.getUint32(16,true)===0x4e4f534a,
       'Choose a complete glTF 2 binary file (.glb).');
 const length=header.getUint32(12,true);
 check(length>0&&length<=Math.min(buffer.byteLength-20,16777216),'Check the glTF metadata.');
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,length)));
 check(doc.buffers?.length===1&&doc.buffers[0].uri===undefined,'Embed the geometry in the GLB.');
 check((doc.images||[]).every(im=>Number.isInteger(im.bufferView)&&im.uri===undefined),'Embed all images in the GLB.');
 check(!(doc.extensionsRequired||[]).some(x=>/draco|meshopt|basisu/i.test(x)),'Export standard geometry with embedded PNG or JPEG textures.');
 check((doc.nodes||[]).length<24000,'Simplify the scene hierarchy for a real-time preview.');
 return doc;
}
export async function readRoom(buffer){
 inspectGLB(buffer);
 const manager=new T.LoadingManager();
 manager.setURLModifier(url=>{
   if(!url.startsWith('blob:'))throw Error('External resources are disabled. Embed every image in the GLB.');
   return url;
 });
 const result=await new GLTFLoader(manager).parseAsync(buffer,'');
 const root=result.scene;root.updateMatrixWorld(true);
 const surfaces=[],walks=[],blockers=[],roots={},slots=[],views=[],leaves=[],lights=[];
 let tris=0;
 root.traverse(o=>{
   if(o.isMesh){
     o.receiveShadow=true;o.castShadow=!(o.material?.transparent);
     tris+=(o.geometry.index?.count||o.geometry.attributes.position?.count||0)/3;
     if(/^ES_LEAVES/i.test(o.name)&&o.material.color){o.material=o.material.clone();leaves.push([o,o.material.color.clone()]);}
   }
   if(/^ES_WALK(?:_|$)/i.test(o.name)){walks.push(o);o.visible=false;}
   if(/^ES_FLOOR(?:_|$)/i.test(o.name))surfaces.push(o);
   if(/^ES_BLOCK(?:_|$)/i.test(o.name)){blockers.push(area(o));o.visible=false;}
   if(/^ES_VIEW_/i.test(o.name))views.push(view(o));
   // glTF specifies punctual light intensity in candela. Compress the range
   // into this exposure-normalized live preview, retaining its color and location.
   if(o.isLight){
     const limit=o.isDirectionalLight?2.35:9.2;
     lights.push([o,limit*(1-Math.exp(-Math.max(0,o.intensity)/limit))]);
   }
   const match=/^ES_SLOT_([a-z]+)_(.+)$/i.exec(o.name);
   if(!match)return;
   const type=match[1].toLowerCase();check(Object.hasOwn(choices,type),'Unknown furniture type '+type);
   const id='piece'+slots.length;
   const [x,z,a,b]=area(o),dir=new T.Vector3(0,0,1).applyQuaternion(o.getWorldQuaternion(new T.Quaternion()));
   const turn=Number.isFinite(o.userData?.estateYaw)?o.userData.estateYaw*Math.PI/180:Math.round(Math.atan2(dir.x,dir.z)*2/Math.PI)*Math.PI/2;
   const swap=Math.abs(Math.sin(turn))>.55;
   const w=swap?b:a,d=swap?a:b;
   check(w>.25&&d>.25&&w<12&&d<12,'Check the dimensions and origin of '+o.name);
   roots[id]=o;slots.push({id,type,x,z,w,d,name:label(match[2]),yaw:turn,original:true});
 });
 check(tris>0&&tris<=5000000,'Use a display model with fewer than five million triangles.');
 const floors=walks.length?walks:surfaces;
 check(floors.length===1,'Name one floor surface ES_FLOOR, or include one simplified ES_WALK mesh.');
 const nav=walkSurface(floors[0],blockers);
 check(views.length>0,'Include a camera named ES_VIEW_Entry.');
 const footprints=slots.filter(v=>v.type!=='rug').map(v=>area(roots[v.id]));
 nav.block(footprints);
 for(const item of views){
   const p=item.pose,q=nav.near(p[0],p[2],.55);
   check(q&&p[1]>.65&&p[1]<2.4,'Place '+item.label+' at eye height above the walkable floor.');
   p[0]=q[0];p[2]=q[1];
 }
 const path=track(nav,views);
 const sceneBox=box(root);
 return {root,slots,roots,views,path,nav,imported:true,center:sceneBox.getCenter(new T.Vector3()),
   update(season,hour,env){
     for(const [o,color] of leaves){
       o.visible=season!==3;o.material.color.copy(color);
       if(season===0)o.material.color.lerp(new T.Color(0xaac34b),.28);
       if(season===2)o.material.color.lerp(new T.Color(0xd97536),.66);
     }
     for(const [o,intensity] of lights)o.intensity=intensity*(.1+.9*env.night);
   }};
}
