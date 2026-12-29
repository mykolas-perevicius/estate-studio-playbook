import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectGLB} from '../src/import-room.js';

test('A short GLB reports incomplete data instead of a size limit',()=>{
 for(const n of [0,6,31])assert.throws(()=>inspectGLB(new ArrayBuffer(n)),/GLB is incomplete/);
 assert.throws(()=>inspectGLB(new ArrayBuffer(32)),/glTF 2 binary/);
 assert.throws(()=>inspectGLB({byteLength:268435457}),/256 MB/);
});
