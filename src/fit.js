import {demoSlots} from './demo.js';

export const limits=[[2000,9600],[2000,7800],[2100,4200]];
export const walls=['Far · south','Right · west','Near · north','Left · east'];
export function validRoom(r){
 return Array.isArray(r)&&r.length===6&&Array.from(r).every((n,i)=>{
  const [min,max]=limits[i]||[0,i===3?3:1];
  return Number.isInteger(n)&&n>=min&&n<=max;
 });
}
export const factor=unit=>unit==='ft'?304.8:1000;
export const distance=(mm,unit)=>Number((mm/factor(unit)).toFixed(3))+' '+unit;
// Prefer the shortest input that round-trips to the same millimetre.
// For example 14 ft is stored as 4267 mm, but must not reopen as 13.999 ft.
export function entry(mm,unit){
 const f=factor(unit);
 for(let decimals=0;decimals<=3;decimals++){
  const n=Number((mm/f).toFixed(decimals));
  if(Math.round(n*f)===mm)return n;
 }
}
export function parseSize(value,unit,i){
 if(typeof value!=='string'||!/^\d{1,2}([.,]\d{1,6})?$/.test(value.trim()))return;
 const mm=Math.round(Number(value.replace(',','.'))*factor(unit));
 if(mm>=limits[i][0]&&mm<=limits[i][1])return mm;
}

// Outside dimensions and offsets from the centre of each procedural mesh.
// Rounded out to mm, excluding transparent contact-shadow planes.
function bounds(id,variant,small){
 const first=variant===0;
 return {
  sofa:small?[2580,487,470]:[variant===1?2761:2760,525,variant===1?505:503],
  table:first?[1383,383.5,383.5]:[1380,382.5,382.5],
  rug:[3970,1420,1420],
  seat:[first?941:940,504,first?485:483],
  bed:[2040,1135,1120],
  seat2:[first?861:860,451,first?433:431]
 }[id];
}

// The plan and renderer use the same rectangles. Coordinates start at the
// far left corner. Positive z points towards the visitor.
export function layout(room,dress={}){
 const [width,depth,,,small,bedroom]=room;
 const boxes={},issues=[],lines=[];
 const slots=demoSlots.slice(0,bedroom?6:4).map(source=>{
  const {id}=source;
  const [w,back,front]=bounds(id,dress[id]??0,small);
  const side=id==='seat',d=back+front;
  boxes[id]={id,name:source.name,w:side?d:w,d:side?w:d,back,front};
  return {...source,x:0,z:0,yaw:0,compact:id==='sofa'&&!!small};
 });
 function place(box,x,z,requiredW,requiredD,rule=''){
  if(dress[box.id]==='off')return false;
  const dw=Math.ceil(requiredW-width),dd=Math.ceil(requiredD-depth);
  if(dw>0||dd>0){
   issues.push({name:box.name,dw:Math.max(dw,0),dd:Math.max(dd,0),rule});
   return false;
  }
  Object.assign(box,{x,z,placed:true});
  return true;
 }
 const {sofa,table,rug,seat,bed,seat2}=boxes;
 const centre=width/2;
 const seated=place(sofa,(width-sofa.w)/2,50,sofa.w,sofa.d+650);
 const end=seated?sofa.z+sofa.d:0;
 const tableZ=seated?end+400:100;
 const tableIn=place(table,centre-table.w/2,tableZ,table.w,tableZ+table.d+600,
  seated?'with a 0.4 m sofa gap and 0.6 m aisle':'with a 0.6 m aisle');
 const edge=tableIn?tableZ+table.d:end;
 const sideWidth=2*(50+seat.w+250)+(tableIn?table.w:0);
 const alongside=width>=sideWidth;
 const sideZ=(alongside?end:edge)+100;
 const chairIn=place(seat,50,sideZ,2*(50+seat.w+150),sideZ+seat.d+50,
  alongside?'beside the table':'past the table');
 const rotate=width<rug.w&&depth>=rug.w&&width>=rug.d;
 if(rotate)[rug.w,rug.d]=[rug.d,rug.w];
 const row=Math.max(edge,chairIn?seat.z+seat.d:0);
 place(rug,centre-rug.w/2,Math.min(200,depth-rug.d),rug.w,rug.d);
 if(bedroom){
  const bedIn=place(bed,width-bed.w-50,depth-bed.d-50,bed.w+650,row+600+bed.d+50,'across the aisle');
  place(seat2,50,depth-seat2.d-50,seat2.w+650+(bedIn?bed.w+50:0),row+600+seat2.d+50,'beside the bed area');
 }
 for(const slot of slots){
  const box=boxes[slot.id],side=slot.id==='seat',reverse=['seat2','bed'].includes(slot.id);
  slot.out=!box.placed;
  if(slot.out)continue;
  if(slot.id==='rug'&&rotate)slot.yaw=Math.PI/2;
  slot.x=(box.x+(side?box.back:box.w/2)-centre)/1000;
  slot.z=(box.z+(side||slot.id==='rug'?box.d/2:reverse?box.front:box.back)-depth/2)/1000;
  slot.yaw=side?Math.PI/2:reverse?Math.PI:slot.yaw;
  slot.rect=[(box.x+box.w/2-centre)/1000,(box.z+box.d/2-depth/2)/1000,box.w/1000,box.d/1000];
 }
 if(seated){
  lines.push(['Each sofa end',0,sofa.z+sofa.d/2,sofa.x,sofa.z+sofa.d/2]);
  if(tableIn)lines.push(['Sofa to table',centre,end,centre,tableZ]);
 }
 const solids=Object.values(boxes).filter(b=>b.placed&&b!==rug);
 const near=solids.filter(b=>b.x<=centre&&b.x+b.w>=centre&&b.z>=edge);
 if(edge)lines.push(['Centre aisle',centre,edge,centre,Math.min(depth,...near.map(b=>b.z))]);
 return {slots,boxes:Object.values(boxes).filter(b=>b.placed),issues,lines};
}
