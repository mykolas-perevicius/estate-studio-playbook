// Original geometry and textures. The demo never needs an external asset pack.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const TAU=Math.PI*2;
export function rng(seed=713){
 let s=seed|0;
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
}
export function texture(draw,w=512,h=w){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');draw(ctx,w,h);
 const out=new T.CanvasTexture(canvas);out.colorSpace=T.SRGBColorSpace;
 out.wrapS=out.wrapT=T.RepeatWrapping;out.anisotropy=4;return out;
}
export function atelier(){
 const shapes=new Map(),paints=new Map(),textures=new Map();
 const random=rng();
 function shape(key,build){if(!shapes.has(key))shapes.set(key,build());return shapes.get(key);}
 function surface(kind){
  if(textures.has(kind))return textures.get(kind);
  const tex=texture((ctx,w,h)=>{
   ctx.fillStyle='#f1f0ed';ctx.fillRect(0,0,w,h);
   if(kind==='wood'||kind==='oak'){
    const rows=kind==='oak'?18:1,rh=h/rows;
    ctx.save();
    for(let j=0;j<rows;j++){
      const y=j*rh;
      ctx.save();ctx.beginPath();ctx.rect(0,y,w,rh);ctx.clip();
      let x=-random()*w*.7;
      while(x<w){
       const len=(kind==='oak'?.32+random()*.43:2)*w;
       ctx.fillStyle='hsl(36 28% '+(80+random()*17)+'%)';ctx.fillRect(x,y,len,rh);
       ctx.lineWidth=.75;ctx.strokeStyle='#47362575';ctx.strokeRect(x,y,len,rh);
       const knot=x+random()*len,ky=y+rh*random();
       for(let k=0;k<rh*2;k++){
        const py=y+random()*rh,dy=py-ky,phase=random()*8;
        ctx.beginPath();ctx.moveTo(x,py);
        for(let a=x;a<x+len+8;a+=7){
         const radial=Math.exp(-Math.pow((a-knot)/(90+Math.abs(dy)),2));
         ctx.lineTo(a,py+Math.sin(a*.012+phase)*.55+Math.sign(dy)*4*radial*Math.exp(-Math.abs(dy)/7));
        }
        ctx.lineWidth=.28+random()*.75;
        ctx.strokeStyle=random()>.54?'rgba(96,51,13,.18)':'rgba(255,251,238,.36)';ctx.stroke();
       }
       x+=len;
      }
      ctx.restore();
    }
    ctx.restore();
   }
   if(kind==='linen'||kind==='rug'){
    for(let j=0;j<w;j+=3){
     ctx.fillStyle='rgba(79,65,51,'+(.06+.1*random())+')';ctx.fillRect(j,0,1,h);ctx.fillRect(0,j,w,1);
    }
    if(kind==='rug'){
      for(let j=-h;j<h;j+=42)for(let i=0;i<w;i+=64){
        ctx.strokeStyle='rgba(156,126,95,.18)';ctx.lineWidth=3;
        ctx.beginPath();ctx.moveTo(i,j);ctx.lineTo(i+32,j+21);ctx.lineTo(i+64,j);ctx.stroke();
      }
      for(let i=18;i<39;i+=6){ctx.strokeStyle='#63553e77';ctx.lineWidth=i===24?3:1;ctx.strokeRect(i,i,w-i*2,h-i*2);}
    }
   }
   if(kind==='marble'){
     for(let k=0;k<19;k++){
      ctx.strokeStyle='rgba(94,76,61,.092)';ctx.lineWidth=random()*1.7;
      let x=random()*w*1.7-w*.2;ctx.beginPath();ctx.moveTo(x,0);
      for(let z=0;z<=h+8;z+=6){x+=random()*8-6;ctx.lineTo(x,z);}ctx.stroke();
     }
   }
   const pixels=ctx.getImageData(0,0,w,h);
   for(let i=0;i<pixels.data.length;i+=4){
     const n=(random()-.5)*(kind==='plaster'?9:kind==='linen'?40:22);
     for(let c=0;c<3;c++)pixels.data[i+c]+=n;
   }
   ctx.putImageData(pixels,0,0);
  },kind==='oak'?1024:512);
  if(kind==='linen')tex.repeat.set(2,2);
  if(kind==='oak')tex.repeat.set(2,2);
  textures.set(kind,tex);return tex;
 }
 function paint(color,kind='',rough=.77,metal=0){
  if(color?.isMaterial)return color;
  const key=[color,kind,rough,metal].join('-');
  if(!paints.has(key)){
    const m=new T.MeshStandardMaterial({color,roughness:rough,metalness:metal});
    if(kind){m.map=surface(kind);if(kind==='linen'||kind==='plaster'||kind==='marble') {m.bumpMap=m.map;m.bumpScale=kind==='plaster'?.001:.002;}}
    paints.set(key,m);
  }
  return paints.get(key);
 }
 function group(parent,x=0,y=0,z=0,ry=0){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;parent.add(g);return g;
 }
 function mesh(parent,g,mat,x,y,z,cast=true){
   const m=new T.Mesh(g,paint(mat));m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;
 }
 function box(parent,x,y,z,w,h,d,mat,round=0){
   const r=Math.min(round,w*.497,d*.497,h*.497);
   const key=['b',w,h,d,r].join('_');
   const g=shape(key,()=>r>0?new RoundedBoxGeometry(w,h,d,r>.04?4:2,r):new T.BoxGeometry(w,h,d));
   return mesh(parent,g,mat,x,y,z);
 }
 function cyl(parent,x,y,z,top,bottom,height,mat,n=36){
   const g=shape(['c',top,bottom,height,n].join('_'),()=>new T.CylinderGeometry(top,bottom,height,n));
   return mesh(parent,g,mat,x,y,z);
 }
 function ball(parent,x,y,z,sx,sy,sz,mat,n=24){
   const g=shape('s'+n,()=>new T.SphereGeometry(1,n,Math.max(7,n/2)));
   const a=mesh(parent,g,mat,x,y,z);a.scale.set(sx,sy,sz);return a;
 }
 function rod(parent,a,b,r,mat,n=9){
   const v=new T.Vector3(...a),u=new T.Vector3(...b),mid=v.clone().lerp(u,.5);
   const m=cyl(parent,mid.x,mid.y,mid.z,r,r,v.distanceTo(u),mat,n);
   m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.sub(v).normalize());return m;
 }
 function rim(parent,x,y,z,r,thick,mat){
   const m=mesh(parent,shape('r'+r+'/'+thick,()=>new T.TorusGeometry(r,thick,6,48)),mat,x,y,z);
   m.rotation.x=Math.PI/2;return m;
 }
 const shadeTexture=texture((c,w)=>{
   const grad=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);
   grad.addColorStop(0,'rgba(23,13,5,1)');grad.addColorStop(.45,'rgba(33,18,11,.72)');grad.addColorStop(.8,'rgba(33,18,11,.12)');grad.addColorStop(1,'rgba(42,22,12,0)');
   c.fillStyle=grad;c.fillRect(0,0,w,w);
 },128);
 const shadeGeo=new T.PlaneGeometry(1,1);
 function shade(parent,x,y,z,width,depth,dark=.48){
   const k='shade'+dark;
   if(!paints.has(k))paints.set(k,new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:dark,map:shadeTexture,polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-.5}));
   const a=mesh(parent,shadeGeo,paints.get(k),x,y+.003,z,false);a.rotation.x=-Math.PI/2;a.scale.set(width,depth,1);a.userData.pass=true;return a;
 }
 function ceramic(parent,x,y,z,h,color='#aa6645',wide=.45){
   const m=paint(color,'plaster',.58);
   const profile=[[.03,0],[.30,.005],[.33,.075],[.39,.24],[.39,.45],[.355,.60],[.22,.78],[.17,.9],[.175,.986],[.155,.99],[.145,.915],[.165,.81],[.22,.74],[.04,.55]];
   const g=shape('pot'+h+'_'+wide,()=>new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*h*wide,b*h)),40));
   const a=mesh(parent,g,m,x,y,z);a.castShadow=true;return a;
 }
 return {group,paint,surface,mesh,box,cyl,ball,rod,rim,shade,ceramic};
}
export const choices={
 sofa:[['Cloud linen','#e1d3b8'],['Cognac','#a55c3b'],['Olive flutes','#66755b']],
 chair:[['Walnut lounge','#ad7151'],['Bouclé tub','#e8d9bb'],['Pine velvet','#466556']],
 coffee:[['Travertine','#e1d2b2'],['Walnut slats','#72442b'],['Smoked glass','#6a736b']],
 rug:[['Oat weave','#d8c6a5'],['Clay border','#ba694e'],['Forest stripe','#354f42']],
 bed:[['Oat & linen','#ded3c5'],['Indigo quilt','#4d697c'],['Sage bolster','#82937b']],
 dining:[['Light oak','#cb9e70'],['Espresso','#4e392d'],['Smoked ash','#967a66']]
};
export function buildItem(k,parent,slot,index){
 const {paint,box,ball,cyl,group,shade,ceramic,rim,rod}=k;
 const {type,x,z,w,d,yaw=0}=slot;
 const root=group(parent,x,slot.y??0,z,yaw);
 const tone=choices[type][index][1],wood=paint('#865533','wood',.48),walnut=paint('#553425','wood',.46),iron=paint('#292724','',.37,.71);
 const linen=c=>paint(c,'linen',.86);
 function cushion(at,px,py,pz,sx,sy,sz,color,ax,az){
   const t=group(at,px,py,pz);t.rotation.x=ax;t.rotation.z=az;
   const core=box(t,0,0,0,sx,sy,sz,linen(color),Math.min(.105,sz*.495));
   core.scale.z=1.05;
   box(t,0,0,0,sx+.012,sy+.012,.013,linen(color),.006);
 }
 if(type==='sofa'||type==='chair'){
   const chair=type==='chair',up=paint(tone,index===1&&!chair?'':'linen',index===1&&!chair?.54:.91);
   const leg=index===0&&!chair?.095:.15,back=chair?.81:.84;
   const n=chair?1:w>2.28?3:2;
   shade(root,0,.017,0,w*1.38,d*1.66,.57);
   for(const side of [-1,1])for(const a of [-1,1]){
     const atX=side*(w/2-.11),atZ=a*(d/2-.13);
     cyl(root,atX,leg/2,atZ,.043,.029,leg,walnut,12);
     shade(root,atX,.018,atZ,.23,.23,.68);
   }
   const arm=chair?.106:.16;
   if((index===0&&chair)||(!chair&&index===1)){
     box(root,0,leg+.045,0,w,.092,d,walnut,.022);
     for(const a of [-1,1]){
       const dx=a*(w/2-.042);
       box(root,dx,.49,-.01,.085,.065,d-.04,wood,.02);
       box(root,dx,.32,d*.36,.054,.40,.07,walnut,.01).rotation.x=-.1;
       box(root,dx,.42,-d*.34,.052,.62,.065,walnut,.01).rotation.x=-.16;
     }
   }else{
     box(root,0,leg+.085,0,w-.02,.19,d-.035,up,.066);
     for(const a of [-1,1])box(root,a*(w-arm)/2,leg+.237,-.025,arm,.485,d-.05,up,arm*.47);
   }
   box(root,0,(back+.18)/2,-d/2+.098,w-.07,back-.18,.185,up,.073).rotation.x=-.1;
   const interior=w-2*arm+.018;
   const baseH=leg+.087,seatTop=chair?.424:.442;
   for(let i=0;i<n;i++){
     const dx=interior*((i+.5)/n-.5);
     box(root,dx,(seatTop+baseH)/2,.088,interior/n-.009,seatTop-baseH,d-.18,up,.076);
     if(index!==2)box(root,dx,.619,-d/2+.20,interior/n-.009,.505,.215,up,.097).rotation.x=-.175;
   }
   if(index===2){
     const flutes=Math.max(4,Math.floor(interior/.132));
     for(let j=0;j<flutes;j++)box(root,interior*((j+.5)/flutes-.5),.596,-d/2+.185,interior/flutes-.003,.53,.178,up,.067).rotation.x=-.145;
   }
   if(!chair){
     cushion(root,-interior*.38,.622,.02,.436,.42,.19,index===2?'#dfa57b':'#a35737',-.265,.19);
     cushion(root,interior*.37,.63,-.015,.423,.445,.18,'#e8dcc3',-.31,-.17);
     if(w>2.1)cushion(root,-interior*.26,.564,.145,.42,.287,.15,'#7b8768',-.25,-.14);
   }
 }else if(type==='coffee'){
   const h=.395,stone=paint(tone,'marble',.44);
   shade(root,0,.018,0,w*1.28,d*1.5);
   if(index===0){
     cyl(root,0,.20,0,.26,.31,.37,stone,56).scale.set(w,1,d*1.1);
     cyl(root,0,h,0,.5,.497,.065,stone,72).scale.set(w,1,d);
     rim(root,0,h+.028,0,.495,.006,stone).scale.set(w,d,1);
   }else{
     const metal=index===2,frame=metal?iron:walnut;
     for(const a of [-1,1]){
       if(metal){
         for(const b of [-1,1])box(root,a*(w/2-.06),.215,b*(d/2-.055),.032,.38,.032,iron,.004);
         box(root,a*(w/2-.06),.036,0,.032,.032,d-.078,iron,.004);
       }else for(let i=0;i<7;i++)box(root,a*w*.35,.219,(i/7-.428)*d*.85,.067,.39,d*.071,frame,.007);
     }
     const glass=paintsafe();
     function paintsafe(){const a=paint('#636b66','',.17,.3);a.transparent=true;a.opacity=.65;return a;}
     box(root,0,h+.012,0,w,.048,d,metal?glass:paint(tone,'wood',.4),.019);
   }
   const books=group(root,-.162*w,h+.039,.02,-.24);
   for(let j=0;j<2;j++)box(books,0,.017+j*.033,0,.29,.032,.19,j?'#eee5d0':'#886b52',.004).rotation.y=.15*j;
   ceramic(root,.19*w,h+.039,-.03,.179,'#633e2d',1.08);
   rim(root,.19*w,h+.215,-.03,.033,.003,'#e6c49d');
 }else if(type==='rug'){
   const base=paint(tone,'rug',.965);
   box(root,0,.009,0,w,.014,d,base,.006).castShadow=false;
   if(index!==0){
    const stripe=linen(index===1?'#dfb896':'#9baf9c');
    for(const sign of [-1,1])for(const offset of [.053,.116,.167])box(root,0,.0165,sign*(d/2-offset),w-.065,.002,offset>.08?.014:.029,stripe).castShadow=false;
   }
 }else if(type==='bed'){
   const color=linen(tone),cloud=linen('#ede7db');
   shade(root,0,.005,0,w*1.3,d*1.2);
   box(root,0,.22,0,w*.97,.31,d*.975,walnut,.035);
   box(root,0,.451,0,w,.23,d-.12,cloud,.09);
   const panels=index===1?8:index===0?1:3;
   for(let i=0;i<panels;i++)box(root,((i+.5)/panels-.5)*w,.57,-d/2+.055,w/panels-.006,1.09,.13,color,.046);
   box(root,0,.56,d*.16,w+.02,.165,d*.675,color,.082);
   box(root,0,.64,-.18*d,w-.04,.11,.23,color,.05);
   for(const a of [-1,1]){
     cushion(root,a*w*.238,.726,-.348*d,w*.464,.432,.227,'#e9dfd2',-.439,0);
     cushion(root,a*w*.217,.666,-.275*d,w*.385,.327,.168,tone,-.552,0);
   }
   if(index===2)cyl(root,0,.733,-.15*d,.09,.09,w*.74,cloud).rotation.z=Math.PI/2;
   box(root,0,.656,d*.33,w,.045,.31,linen(index===1?'#9b6541':'#b6a38b'),.02);
 }else if(type==='dining'){
   const m=paint(tone,'wood',.52),small=w<1.9;
   shade(root,0,.005,0,w*1.32,d*1.3,.31);
   cyl(root,0,.742,0,.5,.493,.065,m,54).scale.set(w*.68,1,d*.66);
   cyl(root,0,.35,0,.115,.196,.7,walnut,22);
   for(let j=0;j<(small?2:6);j++){
     const t=TAU*j/(small?2:6);
     const c=group(root,Math.cos(t)*(w*.5-.232),0,Math.sin(t)*(d*.5-.229),-t-Math.PI/2);
     box(c,0,.449,0,.424,.077,.41,m,.04);
     for(const x of [-1,1])for(const z of [-1,1])rod(c,[x*.17,.45,z*.15],[x*.198,.012,z*.19],.02,walnut);
     for(const x of [-1,1])rod(c,[x*.17,.44,.17],[x*.185,.89,.22],.022,walnut);
     box(c,0,.826,.203,.41,.167,.058,index===1?linen('#a28771'):m,.026);
   }
   ceramic(root,0,.78,0,.244,'#c3b591',1.18);
 }
 return root;
}
