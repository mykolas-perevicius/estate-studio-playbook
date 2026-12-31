import {weather} from './weather.js';
import * as T from 'three';
import {rng,texture} from './atelier.js';
import {plan} from './navigation.js';

const rad=Math.PI/180;
export const demoViews=[
 ['Entry',2.21,1.54,2.9,-29,-9],['Living room',1.54,1.45,2.21,-23,-8],
 ['Reading chair',-2.99,1.57,1.02,65,-8],['Kitchen',1.82,1.55,2.32,-93,-7],
 ['Garden window',-.67,1.55,.69,-9,-5],['Bedroom',5.56,1.55,1.38,45,-9]
].map(([label,...pose])=>({label,pose}));
export const demoTour=[
 [2.3,1.54,2.9,-28,-9],[1.4,1.49,1.55,-25,-10],[.18,1.5,.84,-25,-11],
 [-.8,1.54,.89,-61,-10],[-1.34,1.56,1.04,-141,-9],[-1.02,1.56,1.37,-185,-6],
 [-.36,1.54,1.37,-234,-8],[.91,1.55,1.34,-281,-8],[2.88,1.52,1.26,-280,-9],[4.76,1.55,1.27,-280,-9],
 [5.61,1.56,1.12,-315,-10],[5.97,1.55,.52,-320,-10],[6.2,1.5,-.16,-328,-10]
];
export const demoSlots=[
 {id:'sofa',name:'Sofa',type:'sofa',x:.08,z:-2.46,w:2.76,d:1.01},
 {id:'table',name:'Coffee table',type:'coffee',x:.18,z:-.915,w:1.38,d:.765},
 {id:'rug',name:'Living room rug',type:'rug',x:.015,z:-1.26,w:3.97,d:2.84},
 {id:'seat',name:'Reading chair',type:'chair',x:-2.31,z:-1.54,w:.94,d:.97,yaw:1.03},
 {id:'bed',name:'Bed',type:'bed',x:7.66,z:-1.72,w:2.02,d:2.25,yaw:-Math.PI/2},
 {id:'seat2',name:'Bedroom chair',type:'chair',x:8.21,z:.94,w:.86,d:.865,yaw:-2.23}
];
export function art(kind){
 return texture((c,w,h)=>{
   c.fillStyle='#efe3ca';c.fillRect(0,0,w,h);
   const disc=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
   if(kind===0){
     disc(197,191,119,'#bf623d');
     c.fillStyle='#d2ac6f';c.fillRect(320,64,83,490);
     c.fillStyle='#324d40';c.beginPath();c.moveTo(47,580);c.lineTo(47,410);c.bezierCurveTo(90,260,280,260,360,385);c.bezierCurveTo(414,450,480,385,512,340);c.lineTo(512,620);c.fill();
     c.fillStyle='#1e2825';c.fillRect(258,136,14,437);
     for(let i=0;i<13;i++){c.beginPath();c.arc(360,580,82+i*7,Math.PI,2*Math.PI);c.strokeStyle='#e3c782';c.lineWidth=2;c.stroke();}
   }else{
     disc(292,253,142,'#bc9b76');disc(221,319,127,'#576762');disc(317,405,65,'#b7563c');
     c.strokeStyle='#332824';c.lineWidth=9;c.beginPath();c.moveTo(101,432);c.lineTo(331,98);c.stroke();
   }
   const d=c.getImageData(0,0,w,h),rnd=rng(191);
   for(let i=0;i<d.data.length;i+=4){const n=(rnd()-.5)*31;for(let j=0;j<3;j++)d.data[i+j]+=n;}
   c.putImageData(d,0,0);
 },512,640);
}
export function makeDemo(scene,k,rig){
 const {box,mesh,group,cyl,ball,ceramic,paint,rod,shade}=k,random=rng(736);
 const shell=group(scene),obstacles=[],outdoor=group(scene);
 const oak=paint('#b48557','wood',.53),rich=paint('#825136','wood',.53),plaster=paint('#f2e9db','plaster',.93);
 const dark=paint('#372b24','wood',.56),metal=paint('#332e25','',.37,.45),gold=paint('#a97946','',.36,.56);
 const stone=paint('#e6ded0','marble',.53),trim=paint('#f2efdf','',.56);
 const lampGlass=paint('#ffeac3','',.53);lampGlass.emissive.set(0xffcb8c);
 const lampShade=paint('#f5ddad','linen',.81);lampShade.emissive.set(0xffcc89);
 const greenery=new T.MeshStandardMaterial({color:0x667642,side:T.DoubleSide,roughness:.87});
 const haze=new T.Fog(0xb8c5bf,7.7,29);
 scene.fog=haze;
 const windowFill=new T.PointLight(0xe6f2ff,4.5,6.81,1.78);windowFill.position.set(-1.78,2.06,-3.021);
 const bedFill=new T.PointLight(0xf1f3f8,3.8,6.18,1.9);bedFill.position.set(6.25,1.8,-3.);
 scene.add(windowFill,bedFill);
 function wall(x,z,width,depth,height=3.15,base=0,painted=plaster){
    box(shell,x,base+height/2,z,width,height,depth,painted);
    if(base<1.75)obstacles.push([x,z,width,depth]);
    if(!base){
     box(shell,x,.062,z,width+.036,.129,depth+.036,trim,.004);
     box(shell,x,.135,z,width+.042,.009,depth+.042,trim);
    }
 }
 const floor=paint('#c38f5f','oak',.54);
 box(shell,2.3,-.068,-.2,13.9,.132,7.62,floor);
 box(shell,2.3,3.19,-.2,13.92,.088,7.62,plaster);
 wall(-4.52,-.2,.16,7.47);wall(9.06,-.2,.16,7.47);
 wall(2.27,3.44,13.7,.16);
 wall(4.48,-1.815,.156,4.12);wall(4.48,2.69,.156,1.41);
 wall(4.48,1.114,.156,1.79,.66,2.5);
 for(const z of [.25,1.969])box(shell,4.48,1.25,z,.219,2.51,.091,rich,.012);
 box(shell,4.48,2.49,1.112,.219,.126,1.82,rich,.012);
 const panes=new T.MeshBasicMaterial({color:0xcce1dc,transparent:true,opacity:.047,depthWrite:false});
 function glassWall(a,b){
   const z=-3.901,w=b-a,mid=(a+b)/2;
   wall(mid,z,w,.15,.273);wall(mid,z,w,.15,.33,2.836);
   box(shell,mid,.286,z,w+.108,.078,.36,stone,.011);
   for(const y of [.342,2.8,2.28])box(shell,mid,y,z,w,.055,.083,metal,.004);
   for(let i=0;i<=4;i++)box(shell,a+w*i/4,1.56,z,.053,2.49,.088,metal,.005);
   const pane=box(shell,mid,1.56,z+.008,w,2.435,.01,panes);
   pane.castShadow=false;pane.userData.pass=true;
   rod(shell,[a-.244,2.927,z+.22],[b+.244,2.927,z+.22],.021,gold,16);
   for(const side of [-1,1]){
     const fabric=paint('#e4d9c3','linen',.86);fabric.side=T.DoubleSide;
     const sheet=new T.PlaneGeometry(.75,2.87,96,12),v=sheet.attributes.position;
     for(let i=0;i<v.count;i++){
       const x=v.getX(i),y=v.getY(i);
       v.setXYZ(i,x*(1.02-.13*y),y+Math.cos(12*x)*.007,Math.sin(55*x+.34*y)*.066+Math.sin(14*x+.27*y)*.027);
     }
     sheet.computeVertexNormals();
     mesh(shell,sheet,fabric,side<0?a+.116:b-.116,1.466,z+.248);
   }
 }
 wall(-4.356,-3.9,.39,.17);glassWall(-4.16,.553);wall(2.804,-3.9,4.502,.17);
 glassWall(5.055,8.28);wall(8.73,-3.9,.90,.17);
 const {turf,windows,leaves,leafGeom,grove}=garden(outdoor,k,random,stone,metal,trim);
 function artwork(x,y,z,w,h,angle,index=0){
   const frame=group(shell,x,y,z,angle);const image=new T.MeshStandardMaterial({map:art(index),roughness:.94});
   box(frame,0,0,0,w+.084,h+.084,.042,dark,.007);
   box(frame,0,0,.026,w+.04,h+.04,.018,trim);
   mesh(frame,new T.PlaneGeometry(w,h),image,0,0,.039);
 }
 artwork(2.466,1.753,-3.794,1.25,1.52,0);
 artwork(-4.413,1.72,-1.95,1.30,1.54,Math.PI/2,1);
 artwork(8.947,1.87,-1.74,.872,1.031,-Math.PI/2,1);
 function olive(x,z,scale=1){
   const tree=group(shell,x,0,z);tree.scale.setScalar(scale);shade(tree,0,.003,0,1.16,1.16);
   cyl(tree,0,.249,0,.263,.204,.498,paint('#c09670','plaster'));
   cyl(tree,0,.50,0,.235,.23,.008,dark);
   for(let b=0;b<5;b++){
    const ang=b*2.4,end=[Math.cos(ang)*.36,1.39+random()*.85,Math.sin(ang)*.35];
    rod(tree,[0,.39,0],end,.014,walnut);
    for(let i=0;i<9;i++){
     const v=ang+i*2.37;
     const a=[end[0]*.66,.82+i*.10,end[2]*.67];
     const t=[end[0]+Math.cos(v)*.255,end[1]-.69+i*.099,end[2]+Math.sin(v)*.26];
     rod(tree,a,t,.005,walnut,5);
     for(let n=0;n<18;n++){
       const q=v+n*2.46,r=.032+random()*.203;
       const leaf=mesh(tree,leafGeom,greenery,t[0]+Math.cos(q)*r,t[1]+random()*.223-.076,t[2]+Math.sin(q)*r);
       leaf.rotation.set(random()*1.95,q+1.4,random()*1.22);
       leaf.scale.set(.068+random()*.056,.065,.067+random()*.077);
     }
    }
   }
   obstacles.push([x,z,.48*scale,.48*scale]);
 }
 const walnut=rich;
 olive(3.71,-3.038,1.16);olive(5.179,-3.19,.77);
 // Sideboard with slatted doors, a warm sphere and small ceramic vessels.
 const c=group(shell,2.51,0,-3.48);
 box(c,0,.37,0,1.87,.538,.504,rich,.021);
 for(let i=-25;i<=25;i++)box(c,i*.035,.38,.26,.023,.482,.016,oak,.005);
 for(const x of [-.77,.77])for(const z of [-.192,.192])cyl(c,x,.066,z,.039,.042,.14,dark);
 shade(c,0,.005,.04,2.65,.92);obstacles.push([2.51,-3.48,1.9,.55]);
 ceramic(c,-.524,.652,0,.274,'#9f6843',1.21);ceramic(c,-.21,.652,.018,.193,'#d7cab7',1.);
 cyl(c,.562,.692,.06,.091,.092,.088,gold);ball(c,.56,.859,.061,.145,.145,.145,lampGlass);
 rig.lamp(3.03,.93,-3.21,2.85,2.75,0xffb574,.07);
 // Tripod lamp and circular occasional table.
 const L=group(shell,-1.88,0,-3.12);
 for(let i=0;i<3;i++)rod(L,[.23*Math.cos(2.094*i),.02,.23*Math.sin(2.094*i)],[0,1.373,0],.019,rich,12);
 cyl(L,0,1.542,0,.251,.321,.461,lampShade,48);
 cyl(L,0,1.314,0,.31,.31,.008,lampGlass,48);
 shade(L,0,.003,0,.86,.86);
 rig.lamp(-1.882,1.495,-2.991,7.85,4.4,0xffba77,.08);obstacles.push([-1.88,-3.12,.49,.49]);
 const side=group(shell,-3.31,0,-1.91);
 cyl(side,0,.28,0,.058,.095,.555,metal);cyl(side,0,.57,0,.334,.334,.049,rich);
 ceramic(side,0,.593,.04,.143,'#f9e6c4',1.31);obstacles.push([-3.31,-1.91,.68,.68]);
 // Original built-in kitchen.
 for(let n=0;n<6;n++){
   const x=-4.08+n*.624;
   box(shell,x,.46,2.994,.617,.856,.654,oak,.009);
   for(let j=0;j<3;j++){
     box(shell,x,.198+j*.27,2.65,.61,.258,.035,oak,.006);
     box(shell,x,.257+j*.27,2.625,.224,.014,.03,gold,.005);
   }
   if(n<2||n>3)box(shell,x,1.977,3.113,.615,.899,.453,trim,.011);
 }
 box(shell,-2.524,.922,2.99,3.863,.062,.778,stone,.015);
 box(shell,-2.524,1.237,3.317,3.86,.575,.022,stone);
 box(shell,-2.56,.961,2.964,.71,.024,.488,metal,.009);
 box(shell,-2.562,1.923,3.054,1.084,.108,.52,metal,.018);
 rod(shell,[-1.26,.945,3.162],[-1.26,1.291,3.162],.024,gold,12);
 rod(shell,[-1.26,1.29,3.162],[-1.26,1.29,2.87],.024,gold,12);
 obstacles.push([-2.48,2.958,3.95,.82]);
 box(shell,-3.674,.461,1.006,1.38,.877,.756,rich,.016);
 box(shell,-3.674,.919,1.006,1.55,.066,.873,stone,.016);
 obstacles.push([-3.674,1.006,1.55,.87]);
 for(let i=0;i<5;i++)ball(shell,-3.8+random()*.26,.995,1+random()*.24,.061,.062,.065,i%2?'#c46f26':'#d9ae47');
 for(const x of [-4.02,-3.41]){
   rod(shell,[x,3.15,1],[x,2.04,1],.007,metal);
   cyl(shell,x,2.06,1,.098,.229,.24,metal);cyl(shell,x,1.94,1,.2,.2,.016,lampGlass);
 }
 rig.lamp(-3.31,1.82,1.05,3.52,3.84,0xffdbb5,.19);
 // Bedroom and front entry.
 for(const z of [-3.088,-.35]){
   box(shell,8.564,.34,z,.534,.614,.545,oak,.023);
   cyl(shell,8.534,.79,z,.092,.121,.25,stone);cyl(shell,8.54,1.041,z,.148,.192,.286,lampShade);
   obstacles.push([8.564,z,.534,.545]);
 }
 rig.lamp(8.324,1.01,-.309,5.19,4.07,0xffc685,.14);
 box(shell,6.98,.008,-1.831,2.706,.014,3.51,paint('#c3a587','rug'));
 box(shell,2.78,1.153,3.318,1.232,2.313,.085,rich,.021);
 box(shell,2.78,1.158,3.266,1.146,2.24,.028,oak,.006);ball(shell,2.316,1.09,3.232,.039,.039,.06,gold);
 rig.lamp(1.93,2.673,.915,6.32,5.55,0xffdfb9,.13);
 const nav=plan([-4.42,-3.79,8.934,3.314],obstacles);
 const precipitation=weather(scene);
 return {nav,grove,precipitation,slots:demoSlots,path:demoTour,views:demoViews,
  update(s,h,{day,night,lamps}){
   precipitation.season(s);
   lampGlass.emissiveIntensity=3.16*lamps;lampShade.emissiveIntensity=1.24*lamps;
   haze.color.set(0x263345).lerp(new T.Color(0xd3d9cd),day);
   windowFill.intensity=day*5.18+.5;bedFill.intensity=day*4.18+.25;
   leaves.color.set([0x9aa852,0x749047,0xcf6b22,0x9c998b][s]);
   grove.visible=s!==3;turf.color.set(s===3?0xe0e5ea:0x849064);
   windows.forEach((glass,i)=>{glass.emissiveIntensity=[.033,.012,.64,.08,.30][i]*night;});
  }
 };
}

export function garden(outdoor,k,random,stone,metal,trim){
 const {paint,box,rod}=k;
 // Balcony, distant plaster buildings, tree trunks and individually placed leaves.
 const turf=paint('#849064','linen',.92);box(outdoor,0,-.61,-13,50,.18,22,turf);
 box(outdoor,2,-.23,-4.98,14,.25,2.28,stone);
 box(outdoor,2,.78,-5.96,14,.043,.046,metal);
 for(let i=0;i<64;i++)box(outdoor,-4.6+i*.212,.317,-5.96,.022,.91,.022,metal);
 const windows=['#637379','#676e72','#899899','#617277','#475959'].map((color,i)=>{
   const glass=paint(color,'',.32,.18);glass.emissive.set(i===2?0xffb359:0xffdbae);return glass;
 });
 const homePaint=['#e2bf99','#cfb696','#cbb5a6','#dfd3ba','#c7bda8'];
 for(let b=-3;b<=3;b++){
   const x=b*6.34+.321,h=4+random()*5,z=-16.8-random()*3;
   box(outdoor,x,h/2-1,z,6.2,h,6,homePaint[(b+3)%5]);
   box(outdoor,x,h-1,z,6.5,.21,6.3,trim);
   for(let l=0;l<3;l++)for(let n=-1;n<2;n++){
     const px=x+n*1.81,py=h-2.31-l*2.41,dz=z+3.02;
     box(outdoor,px,py,dz,1.11,1.55,.046,trim);
     box(outdoor,px,py,dz+.04,1.01,1.44,.04,windows[Math.abs(b*3+l*13+n*7)%5]);
     box(outdoor,px,py,dz+.086,.04,1.44,.05,trim);
     box(outdoor,px,py+.19,dz+.09,1.04,.035,.043,trim);
     box(outdoor,px,py-.78,dz+.10,1.35,.095,.29,trim);
   }
 }
 const pool=[],leaves=new T.MeshStandardMaterial({color:'#879048',roughness:.88,side:T.DoubleSide});
 const leafGeom=new T.BufferGeometry();
 leafGeom.setAttribute('position',new T.Float32BufferAttribute([
   0,-.15,-1,-.45,.09,-.46,0,.28,-.45,.44,.16,-.47,-.44,.0,.36,0,.21,.34,.48,.11,.32,0,-.12,1],3));
 leafGeom.setIndex([0,1,2,0,2,3,1,4,2,4,5,2,2,5,6,2,6,3,4,7,5,5,7,6]);leafGeom.computeVertexNormals();
 for(let t=0;t<12;t++){
   const x=-7+t*1.55,z=-7.4-random()*4.6,h=2.3+random()*3.7;
   const trunk=paint('#655240','wood',.92);
   rod(outdoor,[x,-.61,z],[x+.099,h*.39,z-.18],.090,trunk);
   rod(outdoor,[x+.099,h*.39,z-.18],[x+.16,h*.8,z-.35],.062,trunk);
   for(let b=0;b<7;b++){
    const end=[x+random()*2.4-1.2,h+random()*2.7-1.8,z+random()*2-1];
    const elbow=[(x+end[0])*.5+.24*Math.sin(t+b),h*.34+.41*end[1],(z+end[2])*.5];
    rod(outdoor,[x+.092,h*.39,z-.18],elbow,.033,trunk);
    rod(outdoor,elbow,end,.022,trunk);
    for(let n=0;n<5;n++){
      const ang=4.18*n+b*2.802;
      const twig=[end[0]+Math.cos(ang)*.53,end[1]+.122+.095*n,end[2]+Math.sin(ang)*.47];
      rod(outdoor,end,twig,.012,trunk,5);
      rod(outdoor,twig,[twig[0]+Math.sin(ang)*.22,twig[1]+.23,twig[2]-.09],.007,trunk,5);
    }
    for(let n=0;n<228;n++){
      const q=random()*Math.PI*2,v=Math.sqrt(random())*.91;
      const off=Math.sin(random()*Math.PI)*(.45+random()*.57);
      pool.push([end[0]+v*Math.sin(q),end[1]+off-.55,end[2]+v*Math.cos(q)]);
    }
   }
 }
 const grove=new T.InstancedMesh(leafGeom,leaves,pool.length),tmp=new T.Object3D();
 pool.forEach((p,i)=>{
   tmp.position.set(...p);tmp.rotation.set(random()*1.8,random()*6,random()*6);tmp.scale.set(.088+random()*.16,.089,.073+random()*.16);
   tmp.updateMatrix();grove.setMatrixAt(i,tmp.matrix);
   grove.setColorAt(i,new T.Color().setScalar(.45+random()*.74));
 });
 grove.receiveShadow=true;grove.castShadow=true;outdoor.add(grove);
 return {turf,windows,leaves,leafGeom,grove};
}
