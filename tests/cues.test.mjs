import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chapterAt,lightAt,movieAt} from '../src/cues.js';
const views=[{at:1},{at:6},{at:15}];
const day={id:'sun',season:1,hour:14,sceneAt:4,duration:3};
const clips=[day,{id:'moon',season:1,hour:23,sceneAt:4,duration:3}];
const film={id:'montage',duration:9,parts:[
 {start:0,sceneAt:14,season:1,hour:23},
 {start:3,sceneAt:0,season:1,hour:23},
 {start:6,sceneAt:4,season:1,hour:23}
]};
test('Light controls use the paused source view, including the first frame after a cut',()=>{
 assert.equal(chapterAt(film,2.999),film.parts[0]);
 assert.equal(chapterAt(film,3),film.parts[1]);
 assert.deepEqual(lightAt(film,3,views),{season:1,hour:23,view:0});
 assert.deepEqual(lightAt(day,1.5,views),{season:1,hour:14,view:1});
 assert.equal(lightAt({id:'personal'},3,views),null);
});
test('A room links back to its part of an edit, favoring a direct clip when possible',()=>{
 const library={clips,views,stories:[film]};
 const night={season:1,hour:23,view:0};
 assert.deepEqual(movieAt(library,night),{key:'stories',id:'montage',time:3,near:true});
 assert.deepEqual(movieAt(library,{...night,view:1}),{key:'clips',id:'moon',time:0,near:true});
 assert.equal(movieAt(library,{...night,hour:14}).near,false);
 assert.equal(movieAt(library,{...night,hour:0}),null);
});
