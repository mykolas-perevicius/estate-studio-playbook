import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clock,daylight,seasons} from '../src/daylight.js';

test('The clock switches from AM to PM at noon',()=>{
 assert.equal(clock(0),'12 AM');
 assert.equal(clock(11),'11 AM');
 assert.equal(clock(12),'12 PM');
 assert.equal(clock(13),'1 PM');
 assert.equal(clock(23),'11 PM');
});

const hours=Array.from({length:48},(_,i)=>i/2);
for(const [season,name] of seasons.entries()){
 test(`Daylight weights and altitude stay in range throughout a ${name} day`,()=>{
  for(const hour of hours){
   const light=daylight(season,hour);
   assert.equal(light.day+light.night,1,`day + night at hour ${hour}`);
   for(const key of ['day','night','sun','gold','blue','position']){
    assert(light[key]>=0&&light[key]<=1,`${key} at hour ${hour} was ${light[key]}`);
   }
   assert(light.altitude>=.06,`altitude at hour ${hour} was ${light.altitude}`);
  }
 });
 test(`In ${name}, midnight has no sun and noon has full daylight`,()=>{
  assert.equal(daylight(season,0).sun,0);
  assert.equal(daylight(season,12).day,1);
 });
}

test('Summer has more hours of daylight than winter',()=>{
 const daylightHours=season=>hours.filter(hour=>daylight(season,hour).day>=.5).length/2;
 assert(daylightHours(seasons.indexOf('summer'))>daylightHours(seasons.indexOf('winter')));
});
