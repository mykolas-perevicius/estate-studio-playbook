import test from 'node:test';
import assert from 'node:assert/strict';
import {solar,validHour,skyState} from '../src/season.js';
import {daylight,clock} from '../src/daylight.js';
import {stops,guidedFrame} from '../src/guide.js';
import {governor} from '../src/motion.js';
import {demoViews,demoSlots,demoTour} from '../src/demo.js';
import {viewHash,readView} from '../src/view-link.js';

test('South-facing facade at 45 N sees a higher, longer summer sun',()=>{
 const elevations=[45,68.44,45,21.56];
 for(let season=0;season<4;season++){
  const noon=solar(season,12);
  assert(Math.abs(noon.altitude*180/Math.PI-elevations[season])<1e-6);
  assert(noon.direction[2]<0);
  assert(solar(season,9).direction[0]<0);
  assert(solar(season,15).direction[0]>0);
  assert(Math.abs(solar(season,noon.rise).altitude)<1e-6);
  const lamps=[-1,0,1].map(delta=>daylight(season,noon.set+delta).lamps);
  assert.equal(lamps[0],0);
  assert(lamps[1]>0&&lamps[1]<1);
  assert.equal(lamps[2],1);
 }
 assert(solar(1,12).rise<solar(3,12).rise);
 assert.deepEqual([0,1,2,3].map(skyState),['Rain','Clear','Rain','Snow']);
});
test('Every day slider position survives a share round trip for each view and season',()=>{
 const dress=Object.fromEntries(demoSlots.map(({id},i)=>[id,i===2?'off':i%3]));
 for(let view=0;view<demoViews.length;view++)for(let season=0;season<4;season++){
  for(let t=0;t<480;t++){
   const state={view,season,hour:t/20,dress,walk:false,pose:demoViews[view].pose};
   assert.deepEqual(readView(viewHash(state)),state);
  }
 }
 assert.equal(clock(0.05),'12:03 AM');
 assert.equal(clock(12),'12 PM');
 assert.equal(clock(23.95),'11:57 PM');
 for(const h of [-1,24,Infinity,1.111])assert(!validHour(h));
});
test('Three five-second holds occur at stable poses in path order',()=>{
 const last=demoTour.length-1;
 for(const [i,[at,caption]] of stops.entries()){
  const start=at*4+i*5;
  for(const t of [start,start+2.5,start+4.99])assert.deepEqual(guidedFrame(t,last),{at,caption});
  assert.equal(guidedFrame(start+5,last).caption,'');
 }
 assert.equal(guidedFrame(63,last).at,last);
});
test('The governor keeps a 24 fps tour live and falls back after sustained misses',()=>{
 const step=governor();
 for(let i=0;i<80;i++)assert.equal(step(1000/24),0);
 for(let i=0;i<6;i++)step(55);
 assert.equal(step(0),0);
 for(let level=1;level<=3;level++){
  for(let i=0;i<8;i++)step(i%2?36:56);
  assert.equal(step(0),level);
 }
 const cold=governor();
 assert.equal(cold(280),1);
 assert.equal(cold(280),3);
});
