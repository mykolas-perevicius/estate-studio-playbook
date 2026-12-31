import {makeFit,windowSofa} from './fit-scene.js';
import {layout} from './fit.js';
import {governor,scale,StillTour} from './motion.js';
import {lightVolume} from './light-volume.js';
import {guidedFrame} from './guide.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {atelier,buildItem,choices} from './atelier.js';
import {makeDemo} from './demo.js';
import {lightRig} from './daylight.js';
import {loadModel} from './model.js';
import {finish} from './finish.js';

const DEG=Math.PI/180;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const mix=(a,b,f)=>a+(b-a)*f;
const lerpPose=(a,b,f)=>a.map((v,i)=>i===3?v+(((b[i]-v+540)%360)-180)*f:mix(v,b[i],f));
const obstacle=o=>o.rect||[o.x,o.z,...(Math.abs(Math.sin(o.yaw||0))>.52?[o.d,o.w]:[o.w,o.d])];
function combine(group){
  group.updateWorldMatrix(true,true);
  const inv=group.matrixWorld.clone().invert(),byMaterial=new Map();
  group.traverse(m=>{
    if(!m.isMesh||m.isInstancedMesh||m.material.transparent||m.userData.pass)return;
    if(!byMaterial.has(m.material))byMaterial.set(m.material,[]);
    byMaterial.get(m.material).push(m);
  });
  for(const [material,meshes] of byMaterial){
    if(meshes.length<4)continue;
    // Repeated parts (slats, legs, leaves) keep one copy of their geometry.
    const repeated=new Map();
    for(const m of meshes){
      if(!repeated.has(m.geometry))repeated.set(m.geometry,[]);
      repeated.get(m.geometry).push(m);
    }
    const batch=[];
    for(const [geometry,parts] of repeated){
      if(parts.length<6){batch.push(...parts);continue;}
      const instanced=new T.InstancedMesh(geometry,material,parts.length);
      parts.forEach((m,i)=>{
        instanced.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));
        m.removeFromParent();
      });
      instanced.castShadow=parts[0].castShadow;instanced.receiveShadow=true;
      group.add(instanced);
    }
    if(batch.length<2)continue;
    const instances=batch.map(m=>{
      const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
      return g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));
    });
    const geo=mergeGeometries(instances);
    instances.forEach(g=>g.dispose());if(!geo)continue;
    const joined=new T.Mesh(geo,material);joined.castShadow=batch[0].castShadow;joined.receiveShadow=true;
    for(const mesh of batch)mesh.removeFromParent();
    group.add(joined);
  }
}

export class Space {
 constructor(element,local,hooks){
   this.el=element;this.local=local;this.hooks=hooks;
   this.held=new Set();this.thumb=[0,0];this.goal=[];this.drag=null;
   this.camera=new T.PerspectiveCamera(65,1,.034,92);
   this.scene=new T.Scene();this.camera.rotation.order='YXZ';
   this.pointer=new T.Vector2();this.ray=new T.Raycaster();
   this.items=new Map();this.pose=[0,1.54,1,0,0];this.time=0;this.dirty=true;this.clock=0;this.shadows=true;
   this.walking=false;this.guide=false;this.dress={};
   this.motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
   this.velocity=[0,0];this.stride=0;this.bob=0;
 }
 get reduce(){return this.motionPreference.matches;}
 async init(saved,progress){
   // The detailed pass already multisamples. Skip duplicate MSAA on touch
   // Chromium only: WebKit can present an empty still without canvas MSAA.
   const touchChromium=matchMedia('(pointer:coarse)').matches&&navigator.vendor==='Google Inc.';
   this.renderer=new T.WebGLRenderer({antialias:!touchChromium,alpha:false,stencil:false,powerPreference:'high-performance'});
   const renderer=this.renderer;
   renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
   this.generation=0;this.level=0;this.quality=0;this.govern=governor();
   renderer.domElement.setAttribute('aria-label','Interactive 3D interior');
   this.el.replaceChildren(renderer.domElement);
   this.el.style.imageRendering='auto';
   renderer.domElement.addEventListener('webglcontextlost',event=>{
    if(this.disposed)return;
    event.preventDefault();this.lost=true;this.halt();
    // Detach Three's old buffer/texture listeners while the lost context
    // still owns them. The CPU geometry and images can be uploaded again.
    this.releaseScene();
    this.hooks.message('Graphics paused. Recovering the preview…');
   });
   renderer.domElement.addEventListener('webglcontextrestored',()=>{
    if(this.disposed)return;
    this.lost=false;this.generation++;
    // Context loss already invalidated all GL objects, including the old
    // render targets. Deleting them in the restored context is invalid.
    this.rig.sun.shadow.map=null;this.shadows=true;
    this.prepareGraphics();this.resume();
    this.hooks.message('Preview restored.');
   });
   this.k=atelier();
   this.demo=!this.local&&!this.hooks.model;
   this.rig=lightRig(this.scene,this.local,this.demo);
   this.weatherTime=0;
   if(this.hooks.model){
     this.model=this.hooks.model;
     this.scene.add(this.model.root);
     const p=this.model.center;
     this.rig.sun.target.position.set(p.x,0,p.z);
   }else if(this.local){
     this.model=await loadModel(this.scene,this.k,progress);
   }else{
     this.model=this.hooks.fit?makeFit(this.scene,this.k,this.rig,this.hooks.fit,this.hooks.views):makeDemo(this.scene,this.k,this.rig);
     const groups=this.scene.children.filter(o=>o.isGroup);
     this.bake=lightVolume(this.scene);
     groups.forEach(combine);
   }
   this.prepareGraphics();
   this.scene.environmentIntensity=.19;
   for(const slot of this.model.slots){
     const base=this.model.roots?.[slot.id],variants=new Map();
     if(base)variants.set(-1,base);
     this.items.set(slot.id,{slot,variants,base});
     this.furniture(slot.id,saved?.[slot.id]??(base?-1:0),false);
   }
   this.collision();
   this.events=new AbortController();
   this.addInputs();this.resize();this.zoomTo(0);this.lighting(1,13);
   return this;
 }
 prepareGraphics(){
   const renderer=this.renderer;
   this.post=finish(renderer,this.camera);renderer.info.autoReset=false;
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
   const baker=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
   this.roomLight=baker.fromScene(room,.04, .1,48,{size:this.demo?128:256});this.scene.environment=this.roomLight.texture;
   baker.dispose();room.dispose();
 }
 resume(){
   if(!this.model||this.disposed||this.lost)return;
   this.w=0;this.resize();this.dirty=true;
 }
 resize(){
   const w=Math.max(this.el.clientWidth,1),h=Math.max(this.el.clientHeight,1);
   if(this.w===w&&this.h===h)return;
   this.endTour();
   this.w=w;this.h=h;this.camera.aspect=w/h;
   const ratio=scale(this.quality,window.devicePixelRatio||1);
   // Round up: even an odd-sized viewport must meet the 80% floor.
   this.renderer.setDrawingBufferSize(w,h,Math.max(Math.ceil(w*ratio)/w,Math.ceil(h*ratio)/h)+1e-8);
   this.renderer.domElement.style.width='100%';this.renderer.domElement.style.height='100%';
   this.camera.fov=this.walking?clamp(75-11*(w/h-1),56,87):clamp(73-15*w/h,47,80);
   this.camera.updateProjectionMatrix();this.dirty=true;
 }
 furniture(id,index,update=true){
   const item=this.items.get(id);if(!item)return;
   const {slot,variants,base}=item;
   if(index!=='off'&&!(index===-1&&base)&&!(Number.isInteger(index)&&choices[slot.type][index]))index=base?-1:0;
   if(index!=='off'&&!variants.has(index)){
     const object=slot.compact?windowSofa(this.k,this.scene,slot):buildItem(this.k,this.scene,slot,index);
     this.bake?.attach(object);
     combine(object);
     this.model.decorate?.(object);variants.set(index,object);
   }
   for(const [key,g] of variants){g.visible=index===key;g.userData.slot=id;}
   this.dress[id]=index;this.needsLayout=true;
   if(update){this.collision();this.shadows=this.dirty=true;}
 }
 setDress(next){
   for(const [id,item] of this.items){const n=next[id]??(item.base?-1:0);if(n!==this.dress[id])this.furniture(id,n,false);}
   this.collision();this.shadows=this.dirty=true;
 }
 arrange(){
   if(!this.model.room||!this.needsLayout)return;
   this.needsLayout=false;
   const fitted=layout(this.model.room,this.dress);
   for(const slot of fitted.slots){
    const item=this.items.get(slot.id);
    Object.assign(item.slot,slot);
    const obj=item.variants.get(this.dress[slot.id]);
    if(!obj)continue;
    obj.visible=!slot.out;
    obj.position.set(slot.x,0,slot.z);
    obj.rotation.y=slot.yaw;
   }
 }
 collision(){
   this.arrange();
   this.endTour();
   const nav=this.model.nav;
   nav.block(this.model.slots.filter(o=>!o.out&&o.type!=='rug'&&this.dress[o.id]!=='off').map(obstacle));
   this.goal=[];this.mapBase=null;this.clipOrigin=null;
   if(this.walking&&!nav.free(this.pose[0],this.pose[2])){
     const safe=nav.near(this.pose[0],this.pose[2],3);
     if(safe){this.pose[0]=safe[0];this.pose[2]=safe[1];}else this.zoomTo(0);
   }
 }
 lighting(season,hour){
   const key=season+':'+hour;
   if(this.lightKey===key)return;
   this.endTour();
   this.lightKey=key;const env=this.env=this.rig.update(season,hour);
   this.model.update(season,hour,env);
   this.bake?.update();
   this.shadows=this.dirty=true;
   this.scene.environmentIntensity=(this.local?.096:.175)*env.day+.018;
   this.renderer.toneMappingExposure=(this.local?1.08:1.17)+env.night*.36;
 }
 mode(walk){
   this.walking=walk;this.w=0;this.resize();this.guided(false);
   this.halt();this.hooks.hover(null);
 }
 zoomTo(index){
   const pos=this.model.views[index]?.pose;if(!pos)return;
   this.guided(false);this.halt();
   this.pose=[...pos];const safe=this.model.nav.near(pos[0],pos[2],this.model.room?12:1.3);
   if(safe){this.pose[0]=safe[0];this.pose[2]=safe[1];}
   this.dirty=true;this.updateRoom(true);
 }
 focus(id){
   const slot=this.items.get(id)?.slot;if(!slot||slot.out)return;
   const p=this.pose,dist=Math.hypot(slot.x-p[0],slot.z-p[2]);
   const direction=Math.atan2(slot.x-p[0],p[2]-slot.z);
   if(dist<3.25&&dist>1.98&&Math.cos(p[3]*DEG-direction)>.981&&this.visible(slot)){
     this.pose[3]=direction/DEG;this.pose[4]=-21;this.dirty=true;return;
   }
   let best=null;
   const nav=this.model.nav;
   for(const offset of [0,.57,-.57,1.04,-1.04,1.57,-1.57,2.8,-2.8]){
    for(const d of [2.48,2.02,1.58,3.04]){
     const a=offset+(slot.yaw||0);
     const q=nav.near(slot.x+Math.sin(a)*d,slot.z+Math.cos(a)*d,.37);
     if(!q)continue;
     const f=[q[0],1.51,q[1],Math.atan2(slot.x-q[0],q[1]-slot.z)/DEG,-Math.atan2(slot.type==='rug'?1.34:1.05,d)/DEG];
     const score=Math.abs(offset)+Math.abs(d-2.48)*.57+(this.visible(slot,f)?0:6);
     if(!best||score<best.score)best={score,f};
    }
   }
   if(best){this.halt();this.guided(false);this.pose=best.f;this.dirty=true;this.updateRoom(true);}
 }
 visible(slot,pos=this.pose){
   const p=[pos[0],pos[2]],nav=this.model.nav,save=nav.clear;
   nav.clear=nav.base;
   try{return nav.line(p,[slot.x,slot.z]);}finally{nav.clear=save;}
 }
 clipPose(t){
   const end=Math.max(0,Math.min(1,t)),u=end*end*(3-2*end);
   if(this.model.room){
    const p=this.model.views[1].pose;
    const q=this.clipOrigin??=this.model.nav.near(p[0],p[2],12);
    return [q?.[0]??p[0],p[1],q?.[1]??p[2],(u-.5)*26,p[4]];
   }
   if(this.model.imported){
    const p=this.model.views[0].pose;
    return [p[0],p[1],p[2],p[3]+(u-.5)*19,p[4]];
   }else return [mix(1.97,.71,u),1.438+.013*Math.sin(u*11),mix(2.995,1.754,u),mix(-27,-12,u),mix(-8.8,-10.2,u)];
 }
 clip(t){
   this.pose=this.clipPose(t);
   this.dirty=true;
 }
 endTour(){
   if(!this.tour)return;
   this.tour.dispose();this.tour=null;this.dirty=true;
 }
 guided(on){
   if(on&&this.model?.room)return;
   this.endTour();
   this.guideSeconds=0;this.caption='';this.hooks.caption('');
   this.guide=on;this.goal=[];this.guideAt=0;this.hooks.guide(on);
   this.velocity=[0,0];this.bob=0;
   if(!on&&this.walking&&this.model){
    const q=this.model.nav.near(this.pose[0],this.pose[2],1);
    if(q){this.pose[0]=q[0];this.pose[2]=q[1];}
   }
 }
 walkTo(q){
   this.guided(false);
   const nav=this.model.nav;
   const path=nav.route([this.pose[0],this.pose[2]],q);
   if(!path.length){this.hooks.message('No clear route here. Choose an open area.');return;}
   this.goal=path;
 }
 halt(){this.held.clear();this.goal=[];this.thumb=[0,0];this.drag=null;this.velocity=[0,0];this.bob=0;this.hooks.stick(0,0);}
 tick(dt,animate=true){
   const precipitation=this.demo&&(!this.lightKey.startsWith('1:')||this.wetReference);
   if(precipitation&&animate&&!this.reduce&&this.level<3){
    this.weatherTime+=dt;
    this.dirty=true;
   }
   if(!this.walking)return;
   this.clock+=dt;
   const p=this.pose;
   if(this.guide){
     const a=this.model.path;
     this.guideSeconds+=dt;
     const last=a.length-1;
     const {at,caption}=this.demo?guidedFrame(this.guideSeconds,last):
      {at:Math.min(1,this.guideSeconds/(this.local?60:29))*last,caption:''};
     if(caption&&caption===this.caption)return;
     this.caption=caption;this.hooks.caption(caption);
     this.guideAt=at/last;
     const f=at,i=Math.min(last-1,Math.floor(f));
     this.pathPosition=f;
     this.pose=lerpPose(a[i],a[i+1],f-i);
     if(this.guideAt>=1)this.guided(false);
     this.dirty=true;
   }else{
    const k=id=>Number(this.held.has(id));
    let x=k('KeyD')-k('KeyA')+this.thumb[0],z=k('KeyW')-k('KeyS')+k('ArrowUp')-k('ArrowDown')+this.thumb[1];
    const turn=(k('ArrowRight')-k('ArrowLeft'))*dt*71;
    if(turn){p[3]+=turn;this.dirty=true;}
    const length=Math.max(1,Math.hypot(x,z)),speed=k('ShiftLeft')?2.22:1.37;
    const decay=this.reduce?1:1-Math.exp(-dt*(x||z?10.5:18));
    this.velocity[0]=mix(this.velocity[0],x*speed/length,decay);
    this.velocity[1]=mix(this.velocity[1],z*speed/length,decay);
    const movedFrom=[p[0],p[2]];
    if(Math.hypot(...this.velocity)>.012){
     this.goal=[];const a=p[3]*DEG;
     const [side,fwd]=this.velocity;
     const moved=this.model.nav.step(p[0],p[2],dt*(side*Math.cos(a)+fwd*Math.sin(a)),dt*(side*Math.sin(a)-fwd*Math.cos(a)));
     p[0]=moved[0];p[2]=moved[1];this.dirty=true;
    }else if(this.goal.length){
     const q=this.goal[0],d=Math.hypot(q[0]-p[0],q[1]-p[2]);
     const pace=dt*(this.goal.length===1?Math.min(speed,Math.max(.24,d*3.2)):speed);
     const v=Math.min(1,pace/(d||1));
     p[0]=mix(p[0],q[0],v);p[2]=mix(p[2],q[1],v);
     if(v===1||d<.0001)this.goal.shift();this.dirty=true;
    }
    if(!this.reduce){
     const distance=Math.hypot(p[0]-movedFrom[0],p[2]-movedFrom[1]);
     this.stride+=distance*9.2;
     if(distance>.0001||Math.abs(this.bob)>.00001){
       this.bob=mix(this.bob,distance>.0001?.009*Math.sin(this.stride):0,1-Math.exp(-dt*17));
       this.dirty=true;
     }
    }
   }
   if(this.dirty)this.updateRoom();
 }
 updateRoom(force=false){
   if(!this.walking&&!force)return;
   const p=this.pose;
   let nearest=0,best=Infinity;
   this.model.views.forEach(({pose:t},n)=>{const d=Math.hypot(t[0]-p[0],t[2]-p[2]);if(d<best){best=d;nearest=n;}});
   if(force||nearest!==this.room){this.room=nearest;this.hooks.room(nearest);}
   if(this.hooks.mapVisible())this.drawMap();
 }
 drawMap(){
   const c=this.hooks.map(),ctx=c.getContext('2d'),nav=this.model.nav;
   if(!this.mapBase){
     const b=document.createElement('canvas');b.width=nav.w;b.height=nav.h;
     const g=b.getContext('2d');const im=g.createImageData(nav.w,nav.h);
     for(let i=0;i<nav.clear.length;i++){
       const q=i*4,p=nav.clear[i]?171:nav.base[i]?92:42;
       im.data[q]=p-15;im.data[q+1]=p+7;im.data[q+2]=p;im.data[q+3]=nav.base[i]?243:75;
     }
     g.putImageData(im,0,0);this.mapBase=b;
   }
   ctx.drawImage(this.mapBase,0,0,c.width,c.height);
   const p=this.pose,sx=c.width/(nav.cell*nav.w),sz=c.height/(nav.cell*nav.h);
   const aX=x=>(x-nav.offset[0])*sx,aZ=z=>(z-nav.offset[1])*sz;
   ctx.save();ctx.fillStyle='#fff9';
   for(const {pose:q} of this.model.views){ctx.beginPath();ctx.arc(aX(q[0]),aZ(q[2]),4,0,Math.PI*2);ctx.fill();}
   ctx.beginPath();ctx.strokeStyle='#fffcc4';ctx.lineWidth=3;ctx.moveTo(aX(p[0]),aZ(p[2]));
   this.goal.forEach(q=>ctx.lineTo(aX(q[0]),aZ(q[1])));ctx.stroke();
   ctx.translate(aX(p[0]),aZ(p[2]));ctx.rotate(DEG*p[3]);ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(11,12);ctx.lineTo(0,7);ctx.lineTo(-11,12);ctx.closePath();ctx.lineWidth=3;ctx.strokeStyle='#14251a';ctx.stroke();ctx.fillStyle='#edfebb';ctx.fill();ctx.restore();
 }
 pointerRay(e){
   const b=this.el.getBoundingClientRect();this.pointer.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);
   this.ray.setFromCamera(this.pointer,this.camera);return this.ray.ray;
 }
 pick(e){
   const ray=this.pointerRay(e);
   const target=new T.Vector3();let nearest=5,id=null;
   for(const [key,{slot}] of this.items){
     if(slot.out||this.dress[key]==='off')continue;
     const [x,z,w,d]=obstacle(slot);
     const h=({sofa:.95,coffee:.56,rug:.032,chair:.96,dining:1,bed:.86})[slot.type];
     const bounds=new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,h,z+d/2));
     if(!ray.intersectBox(bounds,target))continue;
     const value=ray.origin.distanceTo(target);
     if(value<nearest&&this.visible(slot)){nearest=value;id=key;}
   }
   return id;
 }
 addInputs(){
   const el=this.renderer.domElement;
   const stop=()=>{this.halt();this.hooks.hover(null);};
   const signal=this.events.signal;
   window.addEventListener('blur',stop,{signal});
   el.addEventListener('pointerdown',e=>{
     if(!this.walking||e.button!==0)return;
     this.guided(false);el.setPointerCapture(e.pointerId);this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:this.pose[3],b:this.pose[4],moved:false};
   });
   el.addEventListener('pointermove',e=>{
     if(!this.walking)return;
     const d=this.drag;
     if(!d){
       if(e.pointerType==='touch')return;
       const id=this.pick(e);this.el.classList.toggle('target',!!id);this.hooks.hover(id?this.items.get(id).slot.name:null,e);return;
     }
     if(e.pointerId!==d.id)return;
     const dx=e.clientX-d.x,dy=e.clientY-d.y;
     if(!d.moved&&dx*dx+dy*dy<13)return;
     d.moved=true;this.hooks.hover(null);
     this.pose[3]=d.a-dx*110/Math.min(875,this.w);this.pose[4]=clamp(d.b+dy*92/Math.min(815,this.h),-72,61);this.dirty=true;
   });
   el.addEventListener('pointerup',e=>{
     if(!this.walking||!this.drag||e.pointerId!==this.drag.id)return;
     const {moved}=this.drag;this.drag=null;if(moved)return;
     const id=this.pick(e);
     if(id){this.hooks.select(id);return;}
     const floor=this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
     if(floor)this.walkTo([floor.x,floor.z]);else this.hooks.message(e.pointerType==='touch'?'Tap the floor or use the movement pad.':'Click the floor or use W A S D.');
   });
   el.addEventListener('pointerleave',()=>this.hooks.hover(null));
   el.addEventListener('pointercancel',stop);
   const pad=this.hooks.map();
   pad.addEventListener('click',e=>{
     const b=pad.getBoundingClientRect(),nav=this.model.nav;
     this.walkTo([nav.offset[0]+(e.clientX-b.left)/b.width*nav.w*nav.cell,nav.offset[1]+(e.clientY-b.top)/b.height*nav.h*nav.cell]);
   },{signal});
   const joy=this.hooks.pad;
   const move=e=>{
     if(!joy.hasPointerCapture(e.pointerId))return;
     const b=joy.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
     const ratio=Math.max(24,Math.hypot(dx,dy));this.thumb=[dx/ratio,-dy/ratio];this.hooks.stick(dx/ratio*24,dy/ratio*24);
   };
   joy.addEventListener('pointerdown',e=>{this.guided(false);joy.setPointerCapture(e.pointerId);move(e);},{signal});
   joy.addEventListener('pointermove',move,{signal});
   for(const ev of ['pointerup','pointercancel','lostpointercapture'])joy.addEventListener(ev,()=>{this.thumb=[0,0];this.hooks.stick(0,0);},{signal});
 }
 adapt(ms,progress){
   if(!this.demo||this.lost)return;
   const autoplay=progress!==null||this.guide;
   if(this.dirty&&!this.tour)this.level=this.govern(this.idle?0:ms);
   this.idle=this.dirty?0:(this.idle||0)+ms;
   const stills=this.level===3&&autoplay&&!this.reference;
   if(this.tour&&!stills)return;
   const next=stills||this.idle>220?0:Math.min(this.level,2);
   if(this.quality!==next){
    this.quality=next;this.el.dataset.quality=String(next);
    this.resume();
   }
   if(stills){
    this.tour??=new StillTour(this);
    if(this.guide){
      const path=this.model.path;
      this.tour.show(this.pathPosition,path.length-1,false,i=>[...path[i]]);
    }else this.tour.show(progress*4,3,true,i=>this.clipPose(i/4));
   }
 }
 releaseScene(){
   this.bake?.dispose();
   this.scene.traverse(o=>{
    if(o.isInstancedMesh)o.dispose();
    o.geometry?.dispose();
    if(o.material?.dispose){o.material.map?.dispose();o.material.dispose();}
   });
 }
 dispose(){
   this.endTour();this.rig?.sun.shadow.dispose();
   this.disposed=true;this.events?.abort();this.releaseScene();
   this.post?.dispose();this.roomLight?.dispose();this.renderer?.dispose();this.renderer?.forceContextLoss();this.el.replaceChildren();
 }
 render(){
   if(this.lost||!this.dirty||this.w<2||this.h<2)return;
   this.reference?.(()=>this.draw());
   this.draw();
 }
 draw(){
   this.arrange();
   this.model.precipitation?.frame(this.weatherTime,this.renderer.getPixelRatio());
   const p=this.pose;this.camera.position.set(p[0],p[1]+this.bob,p[2]);
   this.camera.rotation.set(DEG*p[4],-DEG*p[3],0,'YXZ');
   if(this.shadows)this.renderer.shadowMap.needsUpdate=true;
   this.renderer.info.reset();
   if(this.post)this.post.draw(this.scene);
   else this.renderer.render(this.scene,this.camera);
   this.dirty=this.shadows=false;
 }
}
