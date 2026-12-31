import assert from 'node:assert/strict';
import test from 'node:test';
import {scale,transition,StillTour,crop} from '../src/motion.js';

test('Scale never drops below 80% of native density, including high DPR',()=>{
 for(const dpr of [1,1.25,2,3,4]){
  for(let level=0;level<4;level++)assert(scale(level,dpr)>=.8*dpr);
  assert.equal(scale(3,dpr),dpr);
 }
});

test('Short fades join stationary cameras, wrap clips and end a guided walk',()=>{
 assert.deepEqual(transition(.7,3,true),[0,1,0]);
 assert.deepEqual(transition(.875,3,true),[0,1,.5]);
 assert.deepEqual(transition(3.875,3,true),[3,0,.5]);
 assert.deepEqual(transition(12,12,false),[12,12,0]);
});

test('Four full-resolution frames serve repeated loops and are released on close',t=>{
 const layers=new Set();
 const world={
  renderer:{domElement:{width:1200,height:700}},
  el:{dataset:{},append(o){layers.add(o);}},
  render(){this.renders++;},renders:0
 };
 globalThis.document={createElement:()=>({style:{},remove(){layers.delete(this);},
  getContext:()=>({drawImage(){}})})};
 t.after(()=>{delete globalThis.document;});
 const tour=new StillTour(world);
 for(let i=0;i<400;i++)tour.show(i/20%4,3,true,k=>[k]);
 assert.equal(world.renders,4);
 assert.equal(layers.size,4);
 for(const layer of layers)assert.deepEqual([layer.width,layer.height],[1200,700]);
 tour.show(2.875,3,true,k=>[k]);
 assert.equal(tour.right.style.opacity,'0.5');
 tour.dispose();
 assert.equal(layers.size,0);
 assert.equal(world.el.dataset.tour,undefined);
});

test('Baked crops must cover the viewport at sufficient resolution',()=>{
 const box=crop(59,370/402,370,402);
 assert.equal(box[0]*2+box[2],960);
 assert.equal(box[1]*2+box[3],800);
 assert.equal(crop(59,370/402,1110,1206),undefined);
 assert.equal(crop(55,2,1200,600),undefined);
});
