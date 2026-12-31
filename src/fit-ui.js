import {distance,entry,layout,limits,parseSize,walls} from './fit.js';

function node(tag,text){
 const el=document.createElement(tag);
 if(text)el.textContent=text;
 return el;
}

const names={sofa:'Sofa',table:'Table',seat:'Chair',bed:'Bed',seat2:'Chair',rug:'Rug'};
export function report(room,unit,dress){
 const root=node('div');root.className='fitReport';
 const [w,d,h,side]=room,{boxes,issues,lines}=layout(room,dress);
 const fmt=n=>distance(n,unit);
 root.append(node('p',[w,d,h].map(n=>entry(n,unit)+' '+unit).join(' × ')+' · '+walls[side]+' window'));
 const scale=Math.min(306/w,164/d),cx=165-w*scale/2,cy=12;
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 330 '+(d*scale+24));
 svg.setAttribute('role','img');svg.setAttribute('aria-label','Room from above. Window marked in blue.');
 root.append(svg);
 function mark(tag,attrs,label){
  const part=document.createElementNS(ns,tag);
  for(const [key,val] of Object.entries(attrs))part.setAttribute(key,val);
  if(label)part.textContent=label;
  svg.append(part);
 }
 const x=v=>cx+v*scale,y=v=>cy+v*scale;
 const line=(a,b,c,e,stroke,width=1.5)=>mark('line',{x1:x(a),y1:y(b),x2:x(c),y2:y(e),stroke,'stroke-width':width});
 mark('rect',{x:cx,y:cy,width:w*scale,height:d*scale,fill:'var(--back)',stroke:'currentColor'});
 const opening=Math.min((side%2?d:w)-460,4720)/2;
 const axis=(side%2?d:w)/2;
 if(side%2)line(side===1?w:0,axis-opening,side===1?w:0,axis+opening,'#509dda',5);
 else line(axis-opening,side===0?0:d,axis+opening,side===0?0:d,'#509dda',5);
 for(const box of [...boxes].sort((a,b)=>Number(b.id==='rug')-Number(a.id==='rug'))){
  const {id,x:a,z:b,w:width,d:depth}=box;
  mark('rect',{x:x(a),y:y(b),width:width*scale,height:depth*scale,rx:2,
   fill:id==='rug'?'var(--sheet)':'var(--lift)',stroke:'var(--sub)','stroke-dasharray':id==='rug'?'3 3':'none'});
  if(id!=='rug'&&width*scale>25)mark('text',{x:x(a+width/2),y:y(b+depth/2)+3,'font-size':9,fill:'currentColor','text-anchor':'middle'},names[id]);
 }
 for(const [i,[name,a,b,c,e]] of lines.entries()){
  const length=Math.hypot(c-a,e-b),letter='ABC'[i];
  line(a,b,c,e,'var(--accent)',2);
  for(const [u,v] of [[a,b],[c,e]])mark('circle',{cx:x(u),cy:y(v),r:2.4,fill:'var(--accent)'});
  mark('text',{x:x((a+c)/2)+(a===c?5:0),y:y((b+e)/2)+(a===c?3:-5),
   'font-size':10,fill:'var(--accent)','text-anchor':a===c?'start':'middle'},letter);
  root.append(node('div',letter+' · '+name+' — '+fmt(length)));
 }
 if(!lines.length)root.append(node('div','No sofa or table in this layout.'));
 if(boxes.some(b=>b.id==='rug'))root.append(node('small','Dashed outline · rug'));
 for(const {name,dw,dd,rule} of issues){
  const context=rule.replace('0.4 m',fmt(400)).replace('0.6 m',fmt(600));
  const gaps=[dw&&fmt(dw)+' more width',dd&&fmt(dd)+' more depth'].filter(Boolean);
  root.append(node('p',name+' left out. Needs '+gaps.join(' and ')+(context?' '+context:'')+'.'));
 }
 return root;
}

export function fitDialog({sheet,room,unit,dress,apply}){
 const form=node('form');form.id='fitRoom';form.noValidate=true;
 const initial=room||[4800,4200,2700,0,0,0];
 function select(title,options,value){
  const el=node('select'),label=node('label',title);
  for(const [id,text] of options)el.add(new Option(text,id));
  el.value=value;label.append(el);form.append(label);return el;
 }
 const units=select('Units',[['m','Metres'],['ft','Feet']],unit);
 const windowWall=select('Window wall',walls.map((text,i)=>[i,text]),initial[3]);
 const inputs=['Width','Depth','Ceiling height'].map((title,i)=>{
  const label=node('label',title),el=node('input');
  el.id='fit'+i;el.inputMode='decimal';el.maxLength=10;
  label.append(el);form.append(label);return el;
 });
 const sofa=select('Sofa',[['0','Cedar'],['1','Window']],initial[4]);
 const bedroom=node('input'),optional=node('label','Include bed and bedroom chair');
 bedroom.type='checkbox';bedroom.checked=!!initial[5];optional.prepend(bedroom);
 const output=node('div'),save=node('button','Use this room'),reset=node('button','Return to Cedar House');
 output.setAttribute('aria-live','polite');
 save.type='submit';save.className='solid';reset.type='button';reset.className='plain';
 reset.onclick=()=>apply(null,unit);
 form.append(optional,output,save,reset);
 function populate(values){
  inputs.forEach((el,i)=>el.value=entry(values[i],unit));
  sofa.options[0].text='Cedar · '+distance(dress.sofa===1?2761:2760,unit);
  sofa.options[1].text='Window · '+distance(2580,unit);
  if(dress.sofa==='off'){sofa.disabled=true;sofa.selectedOptions[0].text='Removed · restore in Furnish';}
 }
 function read(){
  const v=inputs.map((el,i)=>parseSize(el.value,unit,i));
  const bad=v.indexOf(undefined);
  for(const [i,input] of inputs.entries())input.setAttribute('aria-invalid',String(!v[i]));
  if(bad>=0){
   output.textContent='Enter '+['width','depth','ceiling height'][bad]+' between '+limits[bad].map(n=>distance(n,unit)).join(' and ')+'.';
   return;
  }
  return [...v,+windowWall.value,+sofa.value,+bedroom.checked];
 }
 function preview(){
  const value=read();
  if(!value)return;
  const details=report(value,unit,dress);
  output.replaceChildren(details);
  if(!value[4]&&dress.sofa!=='off'&&value[0]<(dress.sofa===1?2761:2760)){
   if(value[0]>=2580){
    const smaller=node('button','Try the smaller Window sofa · '+distance(2580,unit));
    smaller.type='button';smaller.className='soft';
    smaller.onclick=()=>{sofa.value='1';preview();};
    output.prepend(smaller);
   }else output.append(node('p','Even the smaller sofa needs '+distance(2580-value[0],unit)+' more width.'));
  }
 }
 form.oninput=e=>{if(e.target!==units)preview();};
 units.onchange=()=>{
  const value=read();
  if(!value){units.value=unit;return;}
  unit=units.value;populate(value);preview();
 };
 form.onsubmit=e=>{
  e.preventDefault();
  const value=read();
  if(value)apply(value,unit);
  else inputs.find(el=>el.getAttribute('aria-invalid')==='true')?.focus();
 };
 populate(initial);preview();
 sheet('Fit my room',[node('p','Enter inside dimensions. Blue marks the window. The sofa goes on the far wall.'),form]);
}
