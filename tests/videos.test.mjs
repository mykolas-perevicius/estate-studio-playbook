import test from 'node:test';
import assert from 'node:assert/strict';
import {addVideos} from '../src/videos.js';
import {begin,extend,vote} from '../src/ranking.js';

test('Adding more videos keeps prior clips, votes and the undo queue',()=>{
 const library=[],ids=()=>library.map(c=>c.id);
 const clip=name=>new File(['sample'],name+'.mp4',{type:'video/mp4'});
 try{
  const first=addVideos(library,[clip('a'),clip('b')]);
  const start=begin(ids()),kept=vote(start,true);
  const batch=addVideos(library,[clip('a')]);
  assert.equal(batch.length,1);
  assert.deepEqual(library,[...first,...batch]);
  assert.equal(new Set(ids()).size,3);
  assert.deepEqual(extend(kept,ids()).kept,[first[0].id]);
  assert.deepEqual(extend(kept,ids()).queue,[first[1].id,batch[0].id]);
  assert.deepEqual(extend(start,ids()).queue,ids());
 }finally{for(const card of library)URL.revokeObjectURL(card.url);}
});
