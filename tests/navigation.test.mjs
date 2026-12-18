import {test} from 'node:test';
import assert from 'node:assert/strict';
import {plan} from '../src/navigation.js';
test('A route bends through a door and a furniture swap can block it',()=>{
 const nav=plan([0,0,8,6],[[4,1.1,.2,2.2],[4,4.9,.2,2.2]]);
 let p=[2,1],q=[6,1];assert(!nav.line(p,q));
 let a=nav.route(p,q);assert(a.length>=2);assert.deepEqual(a.at(-1),q);
 for(const t of a){assert(nav.line(p,t));p=t;}
 nav.block([[4,3,.4,1.6]]);assert.equal(nav.route([2,1],q).length,0);
 assert(nav.step(2,1,7,0)[0]<4);
 nav.block([]);assert(nav.route([2,1],q).length>0);assert(!nav.free(-.2,0));
});
test('Large time steps stop at thin walls',()=>{
 const nav=plan([-1,-1,10,6],[[4,2.5,.06,7]]);
 assert(!nav.line([0,0],[9,0]));assert(nav.step(2,0,5,1)[0]<4);
 assert.equal(nav.route([0,0],[9,0]).length,0);
});
test('A short wall leaves a way around its far end',()=>{
 const nav=plan([-1,-1,10,6],[[4,2,.06,7]]);
 const path=nav.route([0,0],[9,0]);
 assert(path.some(p=>p[1]>5.5));
 assert.deepEqual(path.at(-1),[9,0]);
});
