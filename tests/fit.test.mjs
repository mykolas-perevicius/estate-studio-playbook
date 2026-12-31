import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {entry,layout,parseSize,validRoom} from '../src/fit.js';
import {makeFit,roomViews,windowSofa} from '../src/fit-scene.js';
import {atelier,buildItem} from '../src/atelier.js';
import {demoSlots} from '../src/demo.js';
import {viewHash,readView} from '../src/view-link.js';

test('Validate millimetre bounds, fractional feet and decimal commas',()=>{
 assert.equal(entry(4267,'ft'),14);
 assert.equal(entry(2743,'ft'),9);
 for(const unit of ['m','ft'])for(let mm=2000;mm<=9600;mm++)
  assert.equal(parseSize(String(entry(mm,unit)),unit,0),mm);
 assert.equal(parseSize('10','ft',0),3048);
 assert.equal(parseSize('2,65','m',0),2650);
 for(const bad of ['1e3','-3','0x3','Infinity','','1.999','9.601','2m'])assert.equal(parseSize(bad,'m',0),undefined);
 assert(validRoom([2000,2000,2100,0,0,0]));
 assert(validRoom([9600,7800,4200,3,1,1]));
 for(const bad of [null,{},[9],[9600,7801,4200,0,0,0],[2000,2000,2100,4,0,0],
  [2000,2000,2100,0,1,2],[2000,2000,2100,0,1.4,0]])assert(!validRoom(bad));
});

test('Exact sofa threshold includes the full arm span',()=>{
 const room=[2650,4200,2700,0,0,0];
 const full=layout(room);
 assert.equal(full.issues.find(s=>s.name==='Sofa').dw,110);
 assert.equal(layout(room,{sofa:1}).issues.find(s=>s.name==='Sofa').dw,111);
 room[4]=1;
 assert.deepEqual(layout(room).lines.map(([,x,z,u,v])=>Math.hypot(x-u,z-v)),[35,400,2026]);
 assert.equal(layout([2579,4000,2700,0,1,0]).issues[0].dw,1);
 assert(layout([2580,4000,2700,0,1,0]).boxes.some(b=>b.id==='sofa'));
 assert.equal(layout([4800,2700,2700,0,0,0]).issues.find(s=>s.name==='Coffee table').dd,145);
 assert.equal(layout([3000,4000,2700,0,0,0]).boxes.find(b=>b.id==='rug').w,2840);
});

test('No overlapping solids, out-of-bounds pieces or missing explanations across sizes',()=>{
 for(const w of [2000,2580,2760,2800,3350,3970,5100,9600])
 for(const d of [2000,2300,2850,3900,4200,5400,7800])
 for(const small of [0,1])for(const bedroom of [0,1])
 for(const sofa of [0,1,2,'off'])for(const table of [0,1,'off']){
  const dress={sofa,table};
  const {slots,boxes,issues,lines}=layout([w,d,2700,1,small,bedroom],dress);
  for(const [i,a] of boxes.entries()){
   assert(a.x>=0&&a.z>=0&&a.x+a.w<=w&&a.z+a.d<=d);
   if(a.id==='rug')continue;
   for(const b of boxes.slice(i+1)){
    if(b.id!=='rug')assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.z+a.d<=b.z||b.z+b.d<=a.z);
   }
  }
  for(const slot of slots)if(slot.out&&dress[slot.id]!=='off')
   assert(issues.some(q=>q.name===slot.name&&(q.dw||q.dd)));
  for(const [,x,z,u,v] of lines)assert(x>=0&&z>=0&&u>=x&&u<=w&&v>=z&&v<=d);
 }
});

function tools(t){
 // Stub only the canvas paint calls. The geometry and transforms are real.
 const ctx=new Proxy({getImageData:()=>({data:[]}),createRadialGradient:()=>({addColorStop(){}})},
  {get:(target,key)=>target[key]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 t.after(()=>{delete globalThis.document;});
 return atelier();
}

test('The shell has exact inner faces, one window, and constant floor UV density',t=>{
 const k=tools(t);
 for(let wall=0;wall<4;wall++){
  const scene=new T.Scene(),room=[3600+wall*1000,4200,2600,wall,0,0];
  const rig={sun:new T.DirectionalLight(),lamp(){}};
  makeFit(scene,k,rig,room,roomViews(room));
  scene.updateMatrixWorld(true);
  const shell=scene.children[0],floor=shell.children[0].geometry;
  const {position:p,uv,normal}=floor.attributes;
  const top=[];
  for(let i=0;i<p.count;i++)if(normal.getY(i)>0)top.push(i);
  const span=(a,get)=>Math.max(...top.map(i=>a[get](i)))-Math.min(...top.map(i=>a[get](i)));
  assert(Math.abs(span(p,'getX')/span(uv,'getX')-7.62)<.001);
  const shoot=(at,dir)=>new T.Raycaster(new T.Vector3(...at),new T.Vector3(...dir))
   .intersectObject(shell,true)[0]?.distance;
  assert(Math.abs(shoot([.4,0,0],[0,1,0])-2.6)<.0001);
  for(const [i,dir] of [[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]].entries()){
   const edge=room[i%2?0:1]/2000;
   assert(Math.abs(shoot([0,.6,0],dir)-edge)<.0001);
   const hit=shoot(i%2?[0,1.45,.25]:[.25,1.45,0],dir);
   assert.equal(hit===undefined,wall===i);
  }
 }
});

test('Actual mesh bounds match the floor plan to 1 mm for all finishes',t=>{
 const k=tools(t);
 for(const small of [0,1])for(const variant of [0,1,2]){
  const dress=Object.fromEntries(demoSlots.map(slot=>[slot.id,variant]));
  const {slots}=layout([6400,7000,2800,0,small,1],dress);
  for(const slot of slots){
   const mesh=(slot.compact?windowSofa:buildItem)(k,new T.Group(),slot,variant);
   mesh.updateMatrixWorld(true);
   const box=new T.Box3();
   mesh.traverse(m=>{if(m.isMesh&&!m.userData.pass)box.expandByObject(m,true);});
   const [x,z,w,d]=slot.rect;
   for(const err of [box.min.x-x+w/2,box.max.x-x-w/2,box.min.z-z+d/2,box.max.z-z-d/2])
    assert(Math.abs(err)<.001,slot.id+' error '+err);
  }
 }
});

test('Fitted links round-trip every wall, preserve legacy links and reject invalid dimensions',()=>{
 const old='#cedar1:1,13,1,0,1.54,1.45,2.21,-23,-8,0,0,0,0,0,0:17r74jy';
 assert.equal(viewHash(readView(old)),old);
 for(let wall=0;wall<4;wall++)for(const small of [0,1])for(const bedroom of [0,1]){
  const room=[2650,4000,2400,wall,small,bedroom];
  for(const [view,{pose}] of roomViews(room).entries()){
   const state={...readView(old),view,pose,room};
   const hash=viewHash(state);
   assert.deepEqual(readView(hash),state);
   assert.equal(readView(hash.replace('2650','2651')),undefined);
   assert.equal(readView(hash.replace('cedar2','cedar1')),undefined);
   assert.equal(readView(viewHash({...state,pose:[2,1.5,0,0,0]})),undefined);
  }
 }
 assert.throws(()=>viewHash({...readView(old),room:[-1,1,1,0,0,0]}));
});
