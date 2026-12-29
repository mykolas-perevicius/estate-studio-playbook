import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,PointLight,Mesh,MeshStandardMaterial,BoxGeometry,Texture} from 'three';
import {lightVolume} from '../src/light-volume.js';

test('A fixed fixture bakes once per lighting change and leaves maps intact',()=>{
 const scene=new Scene(),light=new PointLight(0xffeedd,3,4,2);
 light.position.set(0,1,0);
 const map=new Texture();
 const rug=new Mesh(new BoxGeometry(),new MeshStandardMaterial({map}));
 scene.add(rug,light);
 const volume=lightVolume(scene);
 const shader={uniforms:{},fragmentShader:'#include <lights_fragment_maps>'};
 rug.material.onBeforeCompile(shader);
 const texture=shader.uniforms.cedarLight.value;
 volume.update();
 assert.equal(light.visible,false);
 assert.equal(rug.material.map,map);
 assert.ok(texture.image.data.some(v=>v>0));
 const version=texture.version;
 volume.update();
 assert.equal(texture.version,version);
 light.intensity=0;
 volume.update();
 assert.equal(texture.version,version+1);
 assert.ok(texture.image.data.every(v=>v===0));
 volume.dispose();
});
