import test from 'node:test';
import assert from 'node:assert/strict';
import {readView,viewHash,shareURL} from '../src/view-link.js';

const state={season:3,hour:0,view:5,walk:true,pose:[-2.12,1.55,1e-8,433.3,-16],
 dress:{sofa:2,seat:'off',rug:1,bed:0,seat2:2,table:1}};
test('All six pieces, precise camera and light survive sharing',()=>{
 for(const walk of [true,false])for(let season=0;season<4;season++)for(let hour=0;hour<24;hour++){
  const scene={...state,walk,season,hour};
  assert.deepEqual(readView(viewHash(scene)),scene);
 }
});
test('Only demo fields are shared, with no credentials, queries or local paths',()=>{
 const noisy={...state,model:'private',videos:['private'],dress:{...state.dress,private:42}};
 const hash=viewHash(state);
 assert.equal(shareURL(new URL('file:///private/index.html'),noisy),hash);
 assert.equal(shareURL(new URL('https://private@example.org/app/?private#private'),noisy),'https://example.org/app/'+hash);
});
test('Reject corrupted, oversized and out-of-range fragments even with a valid checksum',()=>{
 const hash=viewHash(state);
 for(const bad of ['',hash.slice(0,-1),hash.replace('3,0','2,0'),hash+':x','#cedar1:__proto__','x'.repeat(10000)])assert.equal(readView(bad),undefined);
 for(const patch of [{view:6},{hour:-1},{hour:24},{season:1.5},{walk:2},{pose:[0,1,2,0,90]},
  {pose:[NaN,1,0,0,0]},{pose:[0,1,0,Infinity,0]},{dress:{...state.dress,sofa:3}},{dress:{}}])
  assert.equal(readView(viewHash({...state,...patch})),undefined);
});
