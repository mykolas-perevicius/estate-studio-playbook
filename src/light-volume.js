import * as T from 'three';

// Cedar's fixtures are stationary. Cache distance and cosine falloff at
// probes across the room. Six faces per probe preserve the light direction.
const nx=48,ny=12,nz=28,faceSize=nx*ny*nz;
function probes(light){
 const {position:p,distance,decay}=light,offsets=[],weights=[];
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const dx=p.x+5-15*x/(nx-1),dy=p.y-3.5*y/(ny-1),dz=p.z+4-8*z/(nz-1);
  const r=Math.max(.15,Math.hypot(dx,dy,dz));
  if(r>=distance)continue;
  const gain=(1-(r/distance)**4)**2/r**(decay+1);
  const index=x+nx*(y+ny*z);
  for(const [axis,d] of [dx,dy,dz].entries()){
   offsets.push(4*(index+(axis*2+Number(d<0))*faceSize));
   weights.push(Math.abs(d)*gain);
  }
 }
 return {light,offsets:Uint32Array.from(offsets),weights:Float32Array.from(weights)};
}

export function lightVolume(scene){
 const fixtures=scene.children.filter(o=>o.isPointLight).map(probes);
 for(const {light} of fixtures)light.visible=false;
 const sums=new Float32Array(24*faceSize);
 const tex=new T.Data3DTexture(new Uint8Array(sums.length),nx,ny,nz*6);
 tex.minFilter=tex.magFilter=T.LinearFilter;
 let last;
 function update(){
  const key=fixtures.map(f=>f.light.intensity).join(',');
  if(key===last)return;
  last=key;sums.fill(0);
  for(const {light,weights,offsets} of fixtures){
   if(!light.intensity)continue;
   const {r,g,b}=light.color;
   for(let i=0;i<offsets.length;i++){
    const a=weights[i]*light.intensity,j=offsets[i];
    sums[j]+=a*r;sums[j+1]+=a*g;sums[j+2]+=a*b;
   }
  }
  const data=tex.image.data;
  for(let i=0;i<data.length;i++)data[i]=Math.min(255,Math.round(Math.sqrt(sums[i])*48));
  tex.needsUpdate=true;
 }
 function attach(group){
  group.traverse(({material:m})=>{
   if(!m?.isMeshStandardMaterial||m.userData.baked)return;
   m.userData.baked=true;
   m.onBeforeCompile=shader=>{
    shader.uniforms.cedarLight={value:tex};
    shader.fragmentShader=`
     uniform highp sampler3D cedarLight;
     vec3 probeFace(vec3 uv,float f){
      vec3 c=texture(cedarLight,vec3(uv.xy,(uv.z+f)/6.)).rgb*(255./48.);
      return c*c;
     }
    `+shader.fragmentShader.replace('#include <lights_fragment_maps>',`
     #include <lights_fragment_maps>
     vec3 pos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     vec3 unit=(pos+vec3(5.,0.,4.))/vec3(15.,3.5,8.);
     if(all(greaterThanEqual(unit,vec3(0.)))&&all(lessThanEqual(unit,vec3(1.)))){
      vec3 size=vec3(${nx}.,${ny}.,${nz}.);
      vec3 uvw=(unit*(size-1.)+.5)/size;
      vec3 n=inverseTransformDirection(geometryNormal,viewMatrix);
      irradiance+=abs(n.x)*probeFace(uvw,n.x<0.?1.:0.)
                 +abs(n.y)*probeFace(uvw,n.y<0.?3.:2.)
                 +abs(n.z)*probeFace(uvw,n.z<0.?5.:4.);
     }
    `);
   };
  });
 }
 attach(scene);
 return {update,attach,dispose:()=>tex.dispose()};
}
