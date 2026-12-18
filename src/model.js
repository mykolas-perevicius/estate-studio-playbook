import * as T from 'three';
import {Navigation} from './navigation.js';
const safe=name=>{
 if(!/^[a-zA-Z0-9_-]+\.(webp|jpe?g|png|bin\.gz)$/.test(name))throw Error('Invalid local model asset');
 return './world/'+name;
};
// Albedo maps for paint, fabric and timber carry their own color. Normalize
// the sampled mean once so the material tint is not applied twice.
function average(map){
 if(map.userData.mean)return map.userData.mean;
 const el=document.createElement('canvas');el.width=el.height=16;
 const ctx=el.getContext('2d');ctx.drawImage(map.image,0,0,16,16);
 const data=ctx.getImageData(0,0,16,16).data;
 const sum=new T.Vector3();
 for(let i=0;i<data.length;i+=4){
   const c=new T.Color().setRGB(data[i]/255,data[i+1]/255,data[i+2]/255,T.SRGBColorSpace);
   sum.x+=c.r;sum.y+=c.g;sum.z+=c.b;
 }
 sum.divideScalar(256).max(new T.Vector3(.035,.035,.035));map.userData.mean=sum;
 return sum;
}
// A single light volume holds window access, fixture contribution and contact shadow.
function indirect(mat,uniforms){
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  const varying='varying vec3 roomPos; varying vec3 roomNormal;\n';
  shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    roomPos=(modelMatrix*vec4(transformed,1.)).xyz;
    roomNormal=normalize(mat3(modelMatrix)*objectNormal);
  `);
  if(mat.map&&mat.userData.balance){
    shader.uniforms.whitePoint={value:average(mat.map)};shader.uniforms.patternMix={value:mat.userData.balance};
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec4 texel=texture2D(map,vMapUv);
      diffuseColor.rgb*=mix(vec3(1.),clamp(texel.rgb/whitePoint,vec3(.15),vec3(2.2)),patternMix);
    `);
  }
  shader.fragmentShader=varying+`
    uniform vec3 whitePoint;
    uniform float patternMix;
    uniform highp sampler3D lightField;
    uniform vec3 fieldStart, fieldSize;
    uniform float daylight, amber, bluehour;
    uniform vec4 estateGates[4],estateGateHeight;
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 uvw=(roomPos+roomNormal*.095-fieldStart)/fieldSize;
    if(min(uvw.x,min(uvw.y,uvw.z))>0.0 && max(uvw.x,max(uvw.y,uvw.z))<1.0){
      vec3 probe=texture(lightField,uvw).rgb;
      float occlusion=clamp(.39+probe.b*.942,.51,1.);
      float windowTerm=(.182+2.28*probe.r)*daylight;
      float lampTerm=(.07+1.46*probe.g)*(1.-.81*daylight);
      vec3 daylightTint=mix(vec3(.97,1.,1.06),vec3(1.1,.805,.56),amber);
      vec3 lampTint=vec3(1.,.73,.52);
      vec3 fill=daylightTint*windowTerm+lampTint*lampTerm+vec3(.24,.39,.8)*bluehour*(.09+probe.r*.4);
      vec3 n=normalize(roomNormal);
      float ceiling=.98+.17*n.y;
      vec3 diffuseBounce=fill*diffuseColor.rgb*ceiling;
      // Approximate an area reflection at the registered apertures. A broad
      // reflection lobe works on timber even when the glass is off screen.
      vec3 ray=reflect(normalize(roomPos-cameraPosition),n);
      float glint=0.;
      if(ray.z<-.02 && n.y>.35 && roomPos.y<1.5){
        for(int j=0;j<4;j++){
          vec4 rect=estateGates[j];
          float d=(rect.y-roomPos.z)/ray.z;
          if(d<0.||rect.z<=0.)continue;
          vec2 at=roomPos.xy+ray.xy*d-vec2(rect.x,rect.w);
          vec2 edge=abs(at)-vec2(rect.z,estateGateHeight[j]);
          float spread=.06+roughnessFactor*d*.51;
          glint+=1.-smoothstep(-spread,spread,max(edge.x,edge.y));
        }
      }
      vec3 sheen=glint*max(0.,1.-roughnessFactor)*(.025+probe.r*.53)*daylightTint*daylight;
      outgoingLight=(outgoingLight-totalEmissiveRadiance+diffuseBounce+sheen)*occlusion+totalEmissiveRadiance;
    }else{
      outgoingLight+=diffuseColor.rgb*(vec3(.024,.052,.10)+daylight*mix(vec3(1.06,1.21,1.34),vec3(1.35,1.06,.78),amber)+bluehour*vec3(.10,.20,.35));
    }
    #include <opaque_fragment>
  `);
 };
 mat.customProgramCacheKey=()=> 'estate.irradiance.2.'+Number(!!mat.userData.balance);
}
export async function loadModel(scene,k,progress){
 const json=await fetch('./world/scene.json',{cache:'no-store'});
 if(!json.ok)throw Error('The model is still being prepared.');
 const data=await json.json();
 if(data.version!==1)throw Error('Please update the local model.');
 progress('Opening the model…');
 const reply=await fetch(safe(data.buffer));
 if(!reply.ok)throw Error('Scene geometry unavailable.');
 const binary=await reply.arrayBuffer();
 if(binary.byteLength!==data.size)throw Error('The model is incomplete.');
 if(crypto.subtle&&data.sha256){
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',binary)),a=>a.toString(16).padStart(2,'0')).join('');
   if(hash!==data.sha256)throw Error('Scene checksum mismatch.');
 }
 const roots={},palette=new Map(),surfaces=[],loader=new T.TextureLoader(),assets=new Map();
 const v=data.volume;
 const field=new T.Data3DTexture(new Uint8Array(binary,v.start,v.size.reduce((n,i)=>n*i,4)),...v.size);
 field.format=T.RGBAFormat;field.type=T.UnsignedByteType;field.unpackAlignment=1;
 field.minFilter=field.magFilter=T.LinearFilter;field.needsUpdate=true;
 const gates=Array.from({length:4},(_,i)=>data.windows?.[i]||[0,0,0,0,0]);
 const motion=[];
 const uniforms={lightField:{value:field},fieldStart:{value:new T.Vector3(...v.origin)},
   estateGates:{value:gates.map(w=>new T.Vector4(...w.slice(0,4)))},estateGateHeight:{value:new T.Vector4(...gates.map(w=>w[4]))},
   fieldSize:{value:new T.Vector3(...v.size).multiplyScalar(v.step)},daylight:{value:1},amber:{value:0},bluehour:{value:0}};
 progress('Matching finishes…');
 for(const m of Object.values(data.materials)){
   if(!m.tex||assets.has(m.tex))continue;
   const t=loader.loadAsync(safe(m.tex)).then(map=>{
     map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
     map.anisotropy=4;return map;
   }).catch(()=>null);assets.set(m.tex,t);
 }
 for(const [id,val] of assets)assets.set(id,await val);
 let count=0;
 for(const g of data.geometry){
   const spec=data.materials[g.mat],id=spec.kind;
   let mat=palette.get(g.mat);
   if(!mat){
     const foliage=['broadleaf','spruce','leaf'].includes(id);
     const alpha=spec.transparent||['glass','tabletop'].includes(id);
     const tint=new T.Color(...spec.color);
     let map=assets.get(spec.tex)||null;
     if(['oak','wood','linen','stone'].includes(id)&&!map)map=k.surface(id==='stone'?'marble':id==='oak'?'wood':id);
     if(id==='plate')tint.setScalar(1);
     if(map&&id==='oak'){tint.g*=.98;tint.b*=1.48;tint.r*=.74;}
     if(map&&id==='linen')tint.multiplyScalar(.96);
     if(foliage&&map)tint.setScalar(.84);
     if(alpha)tint.set('#c3e0e3');
     if(id==='screen')tint.set('#2c302e');
     const light=spec.emit>0&&id!=='windows';
     mat=new T.MeshStandardMaterial({color:tint,roughness:alpha?.14:Math.max(.17,spec.rough),
       metalness:alpha?.18:Math.min(.9,spec.metal),transparent:!!alpha,opacity:alpha?(id==='tabletop'?.27:.052):1,
       depthWrite:!alpha,side:T.DoubleSide,map,alphaTest:(foliage&&map?.isTexture) ? .5 : 0});
     if(light||id==='windows')mat.emissive.set(light?0xffd49c:0xffc483);
     if(map&&['oak','wood','linen','stone'].includes(id)){mat.bumpMap=map;mat.bumpScale=.004;}
     if(map)mat.userData.balance={oak:.69,wood:.56,linen:.36}[id]||0;
     if(!alpha)indirect(mat,uniforms);
     surfaces.push({mat,tint:tint.clone(),id,emit:spec.emit,light,foliage});palette.set(g.mat,mat);
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(new Int16Array(binary,g.pos,g.vertices*3),3,true));
   geo.setAttribute('normal',new T.BufferAttribute(new Int16Array(binary,g.norm,g.vertices*3),3,true));
   geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(binary,g.uv,g.vertices*2),2));
   geo.setIndex(new T.BufferAttribute(new (g.vertices<65536?Uint16Array:Uint32Array)(binary,g.index,g.corners),1));
   const piece=new T.Mesh(geo,mat);piece.scale.setScalar(g.extent);piece.position.set(...g.center);
   piece.receiveShadow=true;piece.castShadow=!mat.transparent;
   if(mat.transparent)piece.userData.pass=true;
   if(!roots[g.channel])roots[g.channel]=k.group(scene);
   if(g.parts?.length){
     const all=geo.index.array;
     const mask=new Uint8Array(all.length);
     for(const part of g.parts){
       const chunks=[];
       for(const [start,length] of part.ranges){
         if(start<0||start+length>all.length||length%3)throw Error('Incorrect furniture ranges.');
         mask.fill(1,start,start+length);
         chunks.push(all.subarray(start,start+length));
       }
       const detail=new T.BufferGeometry();
       for(const attr of ['position','normal','uv'])detail.setAttribute(attr,geo.getAttribute(attr));
       const idx=new all.constructor(chunks.reduce((n,x)=>n+x.length,0));let cursor=0;
       for(const chunk of chunks){idx.set(chunk,cursor);cursor+=chunk.length;}
       detail.setIndex(new T.BufferAttribute(idx,1));
       const pivot=new T.Group(),point=new T.Vector3(...(part.pivot||[0,0,0]));
       const child=new T.Mesh(detail,mat);child.scale.copy(piece.scale);child.position.copy(piece.position).sub(point);
       child.castShadow=piece.castShadow;child.receiveShadow=true;pivot.position.copy(point);pivot.add(child);
       roots[g.channel].add(pivot);motion.push({pivot,part});
     }
     const leftover=all.filter((v,i)=>!mask[i]);
     if(leftover.length){geo.setIndex(new T.BufferAttribute(leftover,1));roots[g.channel].add(piece);}
   }else roots[g.channel].add(piece);
   if(++count%70===0)await new Promise(done=>requestAnimationFrame(done));
 }
 const nav=new Navigation(data.nav,new Uint8Array(binary,data.nav.start,data.nav.shape[0]*data.nav.shape[1]));
 return {nav,roots,slots:data.slots,views:data.views,path:data.path,
  update(s,h,env){
   uniforms.daylight.value=env.day;uniforms.amber.value=env.gold;uniforms.bluehour.value=env.blue;
   for(const {part,pivot} of motion){
     if(part.action==='hour')pivot.rotation.x=-(h-part.origin)*Math.PI/6;
     if(part.action==='deciduous')pivot.visible=s!==3;
   }
   if(roots.growing)roots.growing.visible=s!==3;
   if(roots.canopy)roots.canopy.visible=s!==3;
   for(const {mat,tint,id,emit,light,foliage} of surfaces){
     mat.color.copy(tint);mat.visible=!(s===3&&id==='broadleaf');
     if(foliage){
       if(s===0)mat.color.multiply(new T.Color(.97,1.26,.74));
       if(s===2&&id==='broadleaf')mat.color.multiply(new T.Color(2.9,.83,.32));
       if(s===3)mat.color.lerp(new T.Color(.63,.7,.71),id==='spruce'?.19:.35);
     }
     if(id==='ground'&&s===3)mat.color.setScalar(.91);
     if(light)mat.emissiveIntensity=Math.min(2.,emit)*(.52+.65*env.night);
     if(id==='windows')mat.emissiveIntensity=.13*env.night;
   }
  },
  decorate:obj=>obj.traverse(o=>{
    if(o.isMesh&&o.material.isMeshStandardMaterial&&!o.material.transparent)indirect(o.material,uniforms);
  })
 };
}
