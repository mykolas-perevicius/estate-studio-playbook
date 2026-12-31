import test from 'node:test';
import assert from 'node:assert/strict';
import {comparison,referencePass} from '../src/compare.js';

test('Both passes use the exact camera and restore the live scene even on draw failure',()=>{
 const pose=[1,1.5,0,15,0],dress={sofa:1,rug:'off'};
 const world={pose,dress:{...dress},lightKey:'3:18',
  lighting(s,h){this.lightKey=s+':'+h;},
  furniture(id,value,collide){assert.equal(collide,false);this.dress[id]=value;}};
 const reference={season:0,hour:6,dress:{sofa:'off',rug:2}};
 for(let i=0;i<50;i++){
  pose[3]++;
  const draw=()=>{
   assert.equal(world.pose,pose);
   assert.deepEqual(world.dress,reference.dress);
   assert.equal(world.lightKey,'0:6');
   if(!i)throw Error('draw failed');
  };
  const render=()=>referencePass(world,reference,draw);
  if(!i)assert.throws(render,/draw failed/);else render();
  assert.deepEqual(world.dress,dress);
  assert.equal(world.lightKey,'3:18');
  assert.equal(world.shadows,true);
 }
});

test('Reuse a still reference, follow the live camera, crop the PNG and release the buffer',t=>{
 const source={width:400,height:300};
 const world={renderer:{domElement:source},pose:[0,1,1,15,0],bob:0,camera:{fov:65},
  dress:{sofa:1},lightKey:'2:13',lighting(s,h){this.lightKey=s+':'+h;}};
 const reference={season:1,hour:10,dress:{sofa:1}};
 let mounted,draws=0;
 const canvas={getContext:()=>({drawImage(image){assert.equal(image,source);}})};
 const slider={value:'25',focus(){},setAttribute(){}};
 const layer={style:{setProperty(){}},querySelector:s=>({canvas,input:slider,span:{}})[s],
  remove(){mounted=null;}};
 const stage={append(node){mounted=node;}};
 globalThis.document={createElement:()=>layer};
 t.after(()=>{delete globalThis.document;});
 const split=comparison(stage,world,reference);
 assert.equal(mounted,layer);
 const render=()=>world.reference(()=>{draws++;});
 render();render();
 assert.equal(draws,1);
 world.pose[3]+=20;
 render();
 assert.equal(draws,2);
 source.width=800;
 render();
 assert.equal(draws,3);
 let crop;
 split.composite({drawImage:(...args)=>{crop=args;}});
 assert.deepEqual(crop,[canvas,0,0,200,300,0,0,200,300]);
 split.close();
 assert.equal(world.reference,null);
 assert.equal(mounted,null);
 assert.equal(canvas.width*canvas.height,0);
});
