import {test} from 'node:test';
import assert from 'node:assert/strict';
import {begin,vote,current,valid,focus,favorite,extend} from '../src/ranking.js';
const ids=['a','b','c','d','e','f','g','h'];
test('All first-round voting patterns converge, including all keep and all pass',()=>{
 for(let count=1;count<=ids.length;count++){
  for(let mask=0;mask<2**count;mask++){
   let d=begin(ids.slice(0,count),'c');
   for(let i=0;i<count;i++){
    assert(valid(d,ids.slice(0,count)));
    const snapshot=JSON.stringify(d);
    const after=vote(d,!!(mask&(1<<i)));
    assert.equal(JSON.stringify(d),snapshot);
    d=JSON.parse(JSON.stringify(after));
   }
   assert(valid(d,ids.slice(0,count)));
   while(d.phase==='final'){
    assert(d.steps<2*count);
    d=vote(d,d.steps%2===0);
    assert(valid(d,ids.slice(0,count)));
   }
   if(mask){assert.equal(d.phase,'winner');assert(d.kept.includes(current(d)));}
   else assert.equal(d.phase,'empty');
  }
 }
});
test('Selecting a later shot cannot introduce an unrecognized candidate',()=>{
 let d=begin(ids);d=vote(d,true);const reordered=focus(d,'g');
 assert.equal(current(reordered),'g');assert.equal(current(d),'b');
 assert.equal(favorite(d,'x'),d);assert(!valid(d,ids.slice(0,-1)));
 assert.equal(favorite(d,'c').winner,'c');
});
test('Newly delivered clips join an open round and its undo history',()=>{
 const older=['a','b','c'],first=begin(older,'b'),kept=vote(first,true);
 const updated=extend(kept,ids);
 assert(valid(updated,ids));assert.deepEqual(updated.kept,['b']);
 assert.deepEqual(updated.queue,['a','c','d','e','f','g','h']);
 assert.equal(current(focus(updated,'h')),'h');
 assert.deepEqual(extend(first,ids).queue,['b','a','c','d','e','f','g','h']);
 assert.deepEqual(kept.queue,['a','c']);
 assert.equal(extend(updated,older),null);
 assert.equal(extend(null,older),null);
});
test('A new delivery leaves a favorite in place and reopens incomplete rounds',()=>{
 const d=begin(['a','b']);
 const none=vote(vote(d,false),false),finalists=vote(vote(d,true),true);
 const win=vote(finalists,false);
 for(const v of [none,finalists,win])assert(valid(extend(v,ids),ids));
 assert.equal(current(extend(win,ids)),win.winner);
 assert.equal(current(extend(finalists,ids)),'c');
 assert.equal(current(extend(none,ids)),'c');
});
