import * as T from 'three';
import {rng} from './atelier.js';

// A single point cloud beyond the glazing. Existing walls, mullions and
// balcony geometry occlude the particles through the depth buffer.
export function weather(scene){
 const random=rng(471),vertices=[];
 for(let i=0;i<2600;i++)vertices.push(random()*17-6,random()*5,-4.18-random()*4.5);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 const uniforms={seconds:{value:0},snow:{value:0},density:{value:1}};
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float seconds,snow,density;
   varying float strength;
   void main(){
    vec3 p=position;
    p.y=mod(p.y-seconds*mix(4.6,.48,snow),5.)-.3;
    p.x+=snow*.21*sin(seconds*1.2+position.x*5.+position.z);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(density*mix(64.,18.,snow)/max(.1,-eye.z),2.,32.);
    strength=.42+.34*fract(position.x*39.);
   }`,
  fragmentShader:`
   uniform float snow;
   varying float strength;
   void main(){
    vec2 q=gl_PointCoord-.5;
    q.x+=.15*q.y*(1.-snow);
    float r=length(q*vec2(mix(9.,1.,snow),1.));
    gl_FragColor=vec4(mix(vec3(.78,.88,.96),vec3(1.),snow),strength*(1.-smoothstep(.19,.5,r)));
   }`
 });
 const cloud=new T.Points(geometry,material);
 cloud.frustumCulled=false;
 scene.add(cloud);
 return {cloud,
  season(s){cloud.visible=s!==1;uniforms.snow.value=Number(s===3);},
  frame(time,ratio){uniforms.seconds.value=time;uniforms.density.value=ratio;}
 };
}
