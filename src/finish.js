import * as T from 'three';

// Local view-space contact shade. The color and depth come from the same camera draw.
export function finish(renderer,camera){
 if(!renderer.extensions.has('EXT_color_buffer_float'))return null;
 const target=new T.WebGLRenderTarget(4,4,{
   type:T.HalfFloatType,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType),
   samples:Math.min(renderer.capabilities.maxSamples,4),depthBuffer:true
 });
 const v=new T.Vector2(1,1);
 const scene=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const mat=new T.ShaderMaterial({
   uniforms:{frame:{value:target.texture},depths:{value:target.depthTexture},pixel:{value:v},
     focal:{value:new T.Vector2()},nearPlane:{value:camera.near},farPlane:{value:camera.far}},
   depthTest:false,depthWrite:false,
   vertexShader:`varying vec2 coord;
   void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`
   uniform sampler2D frame,depths;
   uniform vec2 pixel,focal;
   uniform float nearPlane,farPlane;
   varying vec2 coord;
   vec3 point(vec2 uv){
     float d=texture2D(depths,uv).x;
     float z=nearPlane*farPlane/(farPlane-d*(farPlane-nearPlane));
     return vec3((uv*2.-1.)/focal,-1.)*z;
   }
   void main(){
     vec3 source=texture2D(frame,coord).rgb;
     vec3 origin=point(coord);
     float ao=0.;
     if(-origin.z<16.){
       vec3 a=point(coord+vec2(pixel.x,0.))-origin;
       vec3 b=origin-point(coord-vec2(pixel.x,0.));
       vec3 x=abs(a.z)<abs(b.z)?a:b;
       a=point(coord+vec2(0.,pixel.y))-origin;
       b=origin-point(coord-vec2(0.,pixel.y));
       vec3 y=abs(a.z)<abs(b.z)?a:b;
       vec3 n=normalize(cross(x,y)+vec3(0.,0.,1e-9));
       vec2 radius=min(.32*focal/(-origin.z),vec2(.22));
       vec2 ray=vec2(1.,0.);
       mat2 rotate=mat2(-.737369,.67549,-.67549,-.737369);
       for(int i=0;i<20;i++){
         float u=(float(i)+.7)/20.;
         ray=rotate*ray;
         vec3 delta=point(coord+ray*max(radius*u*u,1.55*pixel))-origin;
         float distance=length(delta)+.0001;
         float facing=max(0.,dot(n,delta)/distance-.067);
         ao+=facing*(1.-smoothstep(.025,.58,distance));
       }
       ao=clamp(ao*.106,0.,.54);
     }
     vec2 st=coord*2.-1.;
     source*=1.-.047*dot(st,st);
     gl_FragColor=vec4(source*(1.-ao),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`
 });
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;scene.add(quad);
 return {
   draw(space){
     const w=renderer.domElement.width,h=renderer.domElement.height;
     if(w!==target.width||h!==target.height)target.setSize(w,h);
     mat.uniforms.focal.value.set(camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5]);
     v.set(1/w,1/h);
     renderer.setRenderTarget(target);
     renderer.render(space,camera);
     renderer.setRenderTarget(null);
     renderer.render(scene,flat);
   },
   dispose(){target.dispose();quad.geometry.dispose();mat.dispose();}
 };
}
