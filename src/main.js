import {fitDialog,report} from './fit-ui.js';
import {validRoom} from './fit.js';
import {roomViews} from './fit-scene.js';
import {warmOpening,firstPicture} from './motion.js';
import {validHour,skyState} from './season.js';
import {viewTools} from './view-tools.js';
import {readView} from './view-link.js';
import {addVideos} from './videos.js';
import {Space} from './space.js';
import {verify} from './verify.js';
import {readRoom} from './import-room.js';
import {choices} from './atelier.js';
import {demoViews} from './demo.js';
import {demoShots,clock,seasonNames} from './daylight.js';
import {begin,extend,current,focus,favorite,vote,standing} from './ranking.js';
import {chapterAt,lightAt,movieAt} from './cues.js';
import {icon,setIcons} from './icons.js';

const doc=document.documentElement;
let local=doc.dataset.source==='local';
const host=window.chrome?.webview;
const $=id=>document.getElementById(id);
const show=(id,visible)=>$(id).hidden=!visible;
const on=(id,fn)=>$(id).addEventListener('click',fn);
const text=(id,value)=>$(id).textContent=value;
const html=(tag,cl='',value='')=>{const el=document.createElement(tag);el.className=cl;el.textContent=value;return el;};
const button=(title,fn,cl='plain',glyph='')=>{
 const b=html('button',cl,title);b.addEventListener('click',fn);if(glyph)b.prepend(icon(glyph));return b;
};
const action=(id,glyph,label)=>$(id).replaceChildren(icon(glyph),...(label?[label]:[]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ix=(n,count=1)=>Number.isInteger(n)&&n>=0&&n<count?n:0;
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const film=$('film'),stage=$('stage'),scrub=$('scrub'),dialog=$('drawer');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const dayKey=i=>seasonNames[i]||'Summer';
let stateKey='estate-studio-1';
const json=async url=>{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('Cannot open the project');return r.json();};
const sample={title:'Cedar House',key:'sample',views:demoViews,clips:demoShots,films:[],description:'Fictional home · Live 3D study'};
let data,settings={},page='watch',cards,round,history=[],cut,selected,peek=false,look,space,ready,videoMode=false,photoMode=false;
let mediaKey=0,playing=false,time=0,speed=1,then=0,duration=7,noticeTimer,saveTimer,saved=Promise.resolve();
let durable={};
let furniture='sofa',edits=[],imported=[],group='clips',tempState={},lastShot,viewId=0,watched=0,pausedAt=0;
let restoreAfterDialog=false;
const thumbs=new Map();
let tools,room=null,unit='m';
function installRoom(next){
 if(JSON.stringify(next)===JSON.stringify(room))return;
 tools?.page(false);
 space?.dispose();space=null;ready=null;edits=[];
 room=next;sample.views=room?roomViews(room):demoViews;
 furniture='sofa';viewId=1;
 look.view=1;sliders();
}
function showPlan(){
 $('roomPlan')?.remove();$('roomSummary')?.remove();
 if(data!==sample||!room||page==='watch')return;
 const plan=html('section');plan.id='roomPlan';
 plan.append(button('Edit dimensions',openFit,'smallLink'),report(room,unit,space?.dress||settings.dress||{}));
 const summary=button('View clearances ↓',()=>plan.scrollIntoView({block:'nearest'}),'smallLink');
 summary.id='roomSummary';
 $('editTabs').before(summary);
 $('editor').append(plan);
}
function openFit(){
 if(data!==sample)return;
 fitDialog({sheet,room,unit,dress:space?.dress||settings.dress||{},apply:(value,units)=>{
  closeDialog(false);
  unit=units;installRoom(value);
  settings.room=value;settings.unit=unit;
  if(readView(location.hash))historyURL();
  remember();switchPage('light');
 }});
}
function historyURL(){
 try{window.history.replaceState(null,'',location.pathname+location.search);}catch{}
}
function ensureTools(){
 if(data===sample&&!tools)tools=viewTools({stage,button,sheet,closeDialog,toast,current:currentView,
  fromFrame:pose=>switchPage('light',{pose,fromFrame:true})});
}
function currentView(){
 if(data!==sample||videoMode||space?.lost||!space?.model||!$('busy').hidden||!$('problem').hidden)return;
 const pose=[...space.pose];pose[1]+=space.bob;
 const light=page==='watch'?{season:cut.season,hour:cut.hour,view:1}:look;
 return {...light,view:page==='walk'?viewId:light.view,walk:page==='walk',pose,room,dress:{...settings.dress,...space.dress},world:space};
}
function restoreView(){
 if(data!==sample)return;
 const shared=readView(location.hash);
 if(!shared)return;
 const {season,hour,view,dress,walk,pose}=shared;
 closeDialog(false);tools?.page(false);
 installRoom(shared.room||null);
 if(space?.model)space.setDress(dress);
 edits=[];settings.dress=dress;
 settings.look=look={season,hour,view};
 switchPage(walk?'walk':'light',{pose});
 return true;
}

function toast(msg){
 text('toast',msg);show('toast',true);clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>show('toast',false),3100);
}
function syncVoting(){
 const blocked=!$('busy').hidden||!$('problem').hidden;
 for(const b of document.querySelectorAll('#pass,#keep,#winner,#peekFavorite'))b.disabled=blocked;
}
function loader(msg){text('busyText',msg);show('busy',!!msg);syncVoting();}
function notify(err){
 show('problem',true);loader('');
 text('problemTitle',videoMode?'Movie unavailable':'Preview unavailable');
 text('problemReason',err?.message||String(err));
 show('external',local&&!!cut?.url&&!cut?.imported);
 pause();
}
function remember(){
 clearTimeout(saveTimer);saveTimer=null;
 if(!local){try{localStorage.setItem(stateKey,JSON.stringify(settings));}catch{toast('Preferences are available for this session.');}return;}
 const snapshot=JSON.parse(JSON.stringify(settings));
 saved=saved.catch(()=>{}).then(async()=>{
   const delta=Object.fromEntries(Object.entries(snapshot).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(durable[k])));
   if(!Object.keys(delta).length)return;
   const body=JSON.stringify(delta);
   const res=await fetch('./api/choice',{method:'POST',headers:{'Content-Type':'application/json','X-Studio':'1'},body,keepalive:body.length<47000});
   if(!res.ok)throw Error('Couldn’t save this choice.');
   Object.assign(durable,delta);
 }).catch(e=>toast(e.message));
}
function saveSoon(){clearTimeout(saveTimer);saveTimer=setTimeout(remember,220);}
function saveRound(){
 const entry={round,history:history.slice(-32),selected:selected?.id};
 if(group==='files')tempState=entry;
 else{settings[group]=entry;settings.last=group;remember();}
}
function useGroup(key){
 if(key==='stories'&&!data.stories?.length)key='clips';
 if(key==='films'&&!data.films.length)key='clips';
 cards=key==='files'?imported:key==='films'?data.films:key==='stories'&&data.stories?.length?data.stories:data.clips;
 if(!cards.length){cards=data.films;key='films';}
 if(!cards.length)throw Error('This project has no completed movies yet.');
 group=key;
 const ids=cards.map(c=>c.id),entry=(group==='files'?tempState:settings[group])||{};
 const start=cards.find(c=>c.hour===settings.look?.hour&&c.season===settings.look?.season&&c.kind!=='film')?.id||cards.find(c=>c.default)?.id;
 const restored=extend(entry.round,ids);
 round=restored||begin(ids,entry.round?.winner||start);
 history=restored?(entry.history||[]).map(x=>extend(x,ids)).filter(Boolean):[];
 selected=cards.find(c=>c.id===current(round))||cards[0];peek=false;
}
function choice(id){return cards.find(c=>c.id===id);}
function select(id,force=false,start=0){
 if(!choice(id))return;
 if(round.queue.includes(id)&&round.phase!=='winner')round=focus(round,id);
 selected=choice(id);peek=force||id!==current(round);saveRound();
 switchPage('watch',{fromChoice:true,start});
}
function apply(next){
 if(next===round)return;
 history.push(round);if(history.length>32)history.shift();
 round=next;selected=choice(current(round));peek=false;saveRound();watchClip();
}
function decide(yes){
 if(page!=='watch'||$('keep').disabled||peek||!['first','final'].includes(round.phase))return;
 apply(vote(round,yes));
 if(round.phase==='winner')toast(group==='files'?'Favorite picked':'Favorite saved');
}
function undo(){
 if(!history.length)return;
 round=history.pop();selected=choice(current(round));peek=false;saveRound();watchClip();
}
function restart(){apply(begin(cards.map(x=>x.id),selected?.id));}
function cloneLook(){return {season:look.season,hour:look.hour,view:look.view};}
function commitLook(){settings.look=cloneLook();saveSoon();}
function cameraLabel(){return data.views[look.view]?.label||'Room';}
function colorChip(c){
 const chip=html('div','chip');chip.style.background='linear-gradient(145deg,'+(c.hi||'#899c84')+','+(c.lo||'#343432')+')';
 return chip;
}
function preview(c){
 const src=c.poster||(!room&&thumbs.get(c.id));
 if(!src)return colorChip(c);
 const img=new Image();img.loading='lazy';img.src=src;img.alt='';img.draggable=false;return img;
}
function drawRail(){
 const root=$('rail');root.replaceChildren();
 const list=cards.length<=8?cards:cards.slice(clamp(cards.indexOf(selected)-3,0,cards.length-8),clamp(cards.indexOf(selected)-3,0,cards.length-8)+8);
 for(const c of list){
   const b=button('',()=>select(c.id),'tile');
   const flag=standing(round,c.id);
   b.setAttribute('aria-pressed',String(selected.id===c.id));b.setAttribute('aria-label',c.title+' · '+flag);
   b.title=c.title+' · '+flag;
   b.append(preview(c));
   if(Number.isInteger(c.hour)&&c.kind!=='film')b.append(html('span','tile-caption',dayKey(c.season)+' '+(c.hour%12||12)+(c.hour<12?'a':'p')));
   if(c.kind==='story')b.append(html('span','tile-caption',c.title));
   if(c.kind==='film')b.append(html('span','tile-caption',c.short||c.title));
   if(flag!=='Unseen'){
    const m=html('span','badge '+flag.toLowerCase());
    m.append(icon(flag==='Passed'?'down':flag==='Kept'?'up':'star'));b.append(m);
   }
   root.append(b);
 }
}
function renderBallot(){
 const c=selected,full=c.kind==='film';
 text('title',c.title);
 $('title').title=c.title;
 const tags=[];
 if(Number.isInteger(c.season)&&!full)tags.push([c.hour<6||c.hour>=20?'moon':'sun',dayKey(c.season)],['clock',clock(c.hour)]);
 if(c.detail)tags.push(['playback',c.detail]);
 if(c.imported)tags.push(['playback','Local video']);
 $('meta').replaceChildren(...tags.map(([glyph,label])=>{const t=html('span','',label);t.prepend(icon(glyph));return t;}));
 const n=round.all.length,finals=round.phase==='final',live=['first','final'].includes(round.phase)&&!peek;
 show('rating',live);show('after',!live);
 show('opponent',live&&finals);
 if(live){
   text('roundLabel',finals?'Final round':'First round');
   const total=finals?round.kept.length-1:n;
   text('counter',(total-round.queue.length+1)+' of '+total);
   $('progress').replaceChildren(...Array.from({length:total},(_,j)=>{
     const voted=total-round.queue.length;
     const cl=j===voted?'next':j>voted?'':finals||j<round.kept.length?'kept':'passed';
     return html('span',cl);
   }));
   text('question',finals?'Do you prefer this cut to '+choice(round.champ).title+'?':'Which cuts would you keep for the final round?');
   action('pass','down',finals?'Keep leader':'Pass');action('keep','up',finals?'Choose this':'Keep');
   if(finals)text('opponent','Watch leader · '+choice(round.champ).title);
   $('undo').disabled=!history.length;
 }else{
   const area=$('after');area.replaceChildren();
   if(peek){
     const pick=button('Make favorite',()=>apply(favorite(round,c.id)),'solid','star');
    pick.id='peekFavorite';
    area.append(html('h2','',standing(round,c.id)),pick,
       button(round.phase==='winner'?'Show favorite':'Return to voting',()=>select(current(round)),'soft','undo'));
   }else{
     const winner=round.phase==='winner';
     area.append(html('h2','',winner?'Your favorite':'Nothing kept yet'),
       html('p','',winner?(group==='files'?'This selection stays in your current session.':'Your choice is saved on this device.'):'You passed on every cut. Give them another look when you’re ready.'));
     if(winner&&c.url&&!c.imported)area.append(button('Open movie',()=>openMovie(c),'solid','play'));
     area.append(button('New round',restart,winner?'soft':'solid'),button('Undo last choice',undo,'plain','undo'));
   }
 }
 syncVoting();
 text('notice',c.note||(!local&&!c.imported?'Live camera study of a fictional home. Add your own videos in the library.':''));
 drawRail();
}
function keyText(items){
 $('keys').replaceChildren(...items.map(([key,name])=>{const t=html('span','',name);t.prepend(html('kbd','',key));return t;}));
}
function openMovie(c){
 if(!c?.url)return;
 if(local&&host&&!c.imported)hostCommand('movie:'+c.id);
 else {const a=html('a');a.href=c.url;a.target='_blank';a.rel='noopener';a.click();}
}
function position(){
 const v=videoMode?film.currentTime:time;
 const d=videoMode?(Number.isFinite(film.duration)?film.duration:duration):duration;
 if(cut?.parts&&page==='watch'){
    const part=chapterAt(cut,v);
    if(part)text('tagText',part.name+' · '+clock(part.hour));
 }
 text('elapsed',fmt(v));text('duration',d<5?d.toFixed(1)+' s':fmt(d));
 const f=clamp(v/d||0,0,1);scrub.value=Math.round(f*1000);scrub.style.setProperty('--fill',(100*f)+'%');
}
function playbackUI(){
 const active=videoMode?!film.paused:playing;
 action('play',active?'pause':'play');$('play').title=active?'Pause (Space)':'Play (Space)';
}
function pause(){playing=false;film.pause();playbackUI();}
async function play(){
 if(page!=='watch')return;
 if(videoMode){
   try{film.playbackRate=speed;await film.play();}
   catch(e){if(e.name==='NotSupportedError')notify(new Error('This player could not decode the movie. Try opening the original.'));}
 }else playing=true;
 playbackUI();
}
function toggle(){if((videoMode&&!film.paused)||playing)pause();else play();}
function setTime(t){
 const value=clamp(t,0,duration-.0001);
 if(videoMode)film.currentTime=value;
 else{
  time=value;
  if(space?.model){
   if(space.tour)text('tagText',cut.badge||'Live 3D · Sample tour');
   space.endTour();space.clip(time/duration);
  }
 }
 position();
}
function veil(c){
 const url=c?.poster||(!room&&thumbs.get(c?.id));
 $('bleed').style.backgroundImage=url?'url('+JSON.stringify(url)+')':'none';
}
async function watchClip(start=0,autoplay=!reduce){
 const id=++mediaKey;
 pause();space?.endTour();show('problem',false);loader('Opening clip…');
 selected=selected||choice(current(round));cut=selected;lastShot=cut;
 videoMode=!!cut.url;photoMode=false;
 stage.classList.add('film');stage.classList.remove('walk');stage.classList.toggle('portrait',videoMode);
 show('still',false);show('film',videoMode);show('world',!videoMode);
 show('transport',true);show('tag',true);show('walking',false);
 text('tagText',cut.badge||'Live 3D · Sample tour');
 text('location',cut.imported?'Personal clips':data.title);
 renderBallot();veil(cut);duration=cut.duration||7;time=start;position();playbackUI();
 if(videoMode){
   if(space)space.halt();
   if(local&&space?.model){space.dispose();space=null;ready=null;}
   const card=cut;
   film.onloadedmetadata=()=>{
     if(id!==mediaKey)return;
     duration=film.duration;
     if(start)film.currentTime=clamp(start,0,Math.max(0,duration-.05));
     position();
   };
   film.onloadeddata=()=>{if(id===mediaKey){loader('');if(autoplay)play();}};
   film.onerror=()=>{if(id===mediaKey)notify(new Error('This movie needs a compatible decoder. Try the original file or a phone edition.'));};
   if(card.poster)film.poster=card.poster;else film.removeAttribute('poster');
   film.src=card.url;film.load();
 }else{
   film.removeAttribute('src');film.removeAttribute('poster');film.load();
   let preview;
   try{
     if(data===sample&&!room&&cut===demoShots[0]){
      warmOpening();
      if(!space&&!start&&!reduce&&innerWidth<=860&&!Object.values(settings.dress||{}).some(Boolean)){
       preview=await firstPicture(stage,()=>id===mediaKey);
       if(id!==mediaKey)return;
      }
     }
     const w=await ensureSpace();if(id!==mediaKey)return;
     w.mode(false);w.lighting(cut.season,cut.hour);w.clip(time/duration);
     w.render();loader('');if(autoplay)play();
     schedulePosters();
   }catch(e){if(id===mediaKey)notify(e);}finally{preview?.remove();}
 }
}
let painting=false;
function schedulePosters(){
 if(local||painting||thumbs.size>=data.clips.length||!space?.model||page!=='watch'||videoMode)return;
 painting=true;
 const draw=()=>{
   if(page!=='watch'||videoMode||space?.lost){painting=false;return;}
   const other=data.clips.find(c=>!thumbs.has(c.id));
   if(!other){painting=false;return;}
   const c=document.createElement('canvas');c.width=228;c.height=160;
   const renderer=space.renderer;
   space.lighting(other.season,other.hour);space.clip(.49);space.render();
   const w=renderer.domElement.width,h=renderer.domElement.height;
   const ratio=Math.min(w/228,h/160);
   c.getContext('2d').drawImage(renderer.domElement,(w-228*ratio)*.5,(h-160*ratio)*.5,228*ratio,160*ratio,0,0,228,160);
   thumbs.set(other.id,c.toDataURL('image/jpeg',.88));drawRail();
   space.lighting(selected.season,selected.hour);space.clip(time/duration);space.render();
   setTimeout(()=>requestAnimationFrame(draw),250);
 };
 // Give the first preview a paint before rendering other cuts.
 requestAnimationFrame(()=>setTimeout(draw,500));
}
function hideMap(){show('mapPanel',false);show('stick',true);}
function panelMode(lighting){
 doc.classList.toggle('tuning',lighting);
 $('piecesTab').classList.toggle('active',!lighting);$('lightingTab').classList.toggle('active',lighting);
 if(page==='walk'){
  text('editorTitle',lighting?'View & light':'Furnish');
  text('roomLabel',lighting?data.views[viewId].label:space?.items.get(furniture)?.slot.name||data.views[viewId].label);
  text('editorNote',lighting?'This light changes the 3D preview. The original movies stay unchanged.':'Select a piece in the room or choose one above. Your original movies stay unchanged.');
 }
 $('side').scrollTop=0;
}
function setSide(on){
 doc.classList.toggle('furnishing',on&&page==='walk');
 if(on){space?.halt();space?.guided(false);hideMap();panelMode(!space?.items.size);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});}
 else if(page==='walk'&&space?.model)space.updateRoom(true);
}
function visibleMap(){return !$('mapPanel').hidden;}
function map(){
 if(!space?.model||page!=='walk')return;
 if(visibleMap()){hideMap();return;}
 setSide(false);show('stick',false);show('mapPanel',true);space.drawMap();
}
function setView(i){
 look.view=ix(i,data.views.length);
 $('view').value=look.view;
 if(page==='walk'&&space?.model)space.zoomTo(look.view);
 if(page==='light')showLight();
 commitLook();
}
function chooseFurniture(id,move=true){
 if(!space?.items.has(id))return;
 furniture=id;setSide(true);
 $('object').value=id;
 if(move)space.focus(id);
 drawFurniture();$('side').scrollTop=0;
}
function drawFurniture(){
 if(!space?.model)return;
 const entry=space.items.get(furniture);if(!entry)return;
 const {slot,base}=entry;
 const options=slot.compact?[[0,'Window sofa','#b26648']]:choices[slot.type].map(([label,tone],index)=>[index,label,tone]);
 if(base)options.unshift([-1,'Original',slot.color||'#ad9072']);
 options.push(['off','Remove',null]);
 $('options').replaceChildren(...options.map(([id,label,tone])=>{
    const b=button(label,()=>{
      edits.push({...space.dress});if(edits.length>32)edits.shift();
      space.furniture(furniture,id);settings.dress={...settings.dress,...space.dress};remember();drawFurniture();
      if(visibleMap())space.drawMap();
    });
    const active=slot.compact&&space.dress[furniture]!=='off'?0:space.dress[furniture];
    b.classList.toggle('active',active===id);b.setAttribute('aria-pressed',String(active===id));
    if(tone){const sample=html('span');sample.style.background=tone;b.prepend(sample);}
    else b.prepend(icon('x'));
    return b;
 }));
 showPlan();
 $('backEdit').disabled=!edits.length;text('furnishStatus',slot.out&&space.dress[furniture]!=='off'?'Left out · see clearances':edits.length?'Saved locally':'');
}
function hookWorld(){
 const hover=$('hoverItem');
 return {
   caption:line=>{
    if($('walkNote').textContent===line)return;
    text('walkNote',line);show('walkNote',!!line);
   },
   fit:room,views:data.views,model:data.model,message:toast,room:i=>{
    if(page!=='walk')return;
    viewId=i;
    const editing=doc.classList.contains('furnishing')&&!doc.classList.contains('tuning');
    text('roomLabel',editing&&space?.items.has(furniture)?space.items.get(furniture).slot.name:data.views[i].label+(data.views[i].estimated?' · Estimated':''));
    $('view').value=i;
   },guide:active=>{
    action('guide',active?'pause':'play',active?'Stop walk':'Guided walk');
    if(active)setSide(false);
   },map:()=>$('floorMap'),mapVisible:visibleMap,pad:$('stick'),
   stick:(x,y)=>$('stick').firstElementChild.style.transform='translate('+x+'px,'+y+'px)',
   select:id=>chooseFurniture(id),hover:(name,event)=>{
     hover.hidden=!name;if(!name)return;
     const b=stage.getBoundingClientRect();
     hover.textContent=name;hover.style.left=clamp(event.clientX-b.left+12,0,Math.max(0,b.width-190))+'px';hover.style.top=clamp(event.clientY-b.top+9,52,b.height-58)+'px';
   }
 };
}
function ensureSpace(){
 if(ready)return ready;
 loader('Opening the apartment…');
 ready=(async()=>{
    try{
      space=new Space($('world'),local,hookWorld());
      await space.init(settings.dress||{},s=>{if(!videoMode)loader(s);});
      const slots=space.model.slots;
      $('object').replaceChildren(...slots.map(s=>new Option(s.name,s.id)));
      if(!space.items.has(furniture))furniture=slots[0]?.id;
      $('object').value=furniture;
      show('object',slots.length>0);
      show('guide',!room&&(!data.model||data.model.views.length>1));
      return space;
    }catch(e){ready=null;throw e;}
 })();
 return ready;
}
function sliders(){
 const demo=data===sample;
 $('time').step=demo?'0.05':'1';$('time').max=demo?'23.95':'23';
 document.querySelector('label[for=time]').textContent=demo?'Day · solar time':'Time of day';
 $('view').replaceChildren(...data.views.map((v,i)=>new Option(v.label,i)));
 $('view').value=look.view;
 const ticks=(id,values,forKey,format)=>{
   $(id).replaceChildren(...values.map(value=>{
     const b=button(format(value),()=>{look[forKey]=value;applyLight();});
     b.dataset.value=value;return b;
   }));
 };
 ticks('hours',[0,6,12,18,23],'hour',clock);ticks('seasons',[0,1,2,3],'season',dayKey);
 syncSliders();
}
function syncSliders(){
 text('timeLabel',clock(look.hour));text('seasonLabel',dayKey(look.season)+(data===sample?' · '+skyState(look.season):''));
 $('time').value=look.hour;$('season').value=look.season;
 for(const h of ['time','season'])$(h).setAttribute('aria-valuetext',h==='time'?clock(look.hour):dayKey(look.season));
 for(const id of ['hours','seasons'])for(const b of $(id).children){
   b.classList.toggle('active',+b.dataset.value===look[id==='hours'?'hour':'season']);
 }
}
function applyLight(){
 syncSliders();commitLook();
 if(page==='light')showLight(undefined,true);
 if(page==='walk'&&space?.model)space.lighting(look.season,look.hour);
}
function fitStill(){
 if(!local||page!=='light')return;
 const aspect=lastShot?.width===1206?1080/2348:9/16;
 const w=Math.min(stage.clientWidth,stage.clientHeight*aspect);
 Object.assign($('still').style,{width:w+'px',height:w/aspect+'px',objectFit:'cover',margin:'auto'});
}
async function showLight(pose,adjust=false){
 const token=++mediaKey;const {view,season,hour}=cloneLook();
 const v=data.views[view];
 $('view').value=view;
 text('tagText',cameraLabel()+' · '+dayKey(season)+' · '+clock(hour));
 show('problem',false);show('tag',true);stage.classList.toggle('portrait',local);
 show('film',false);show('world',!local);show('walking',false);show('transport',false);
 photoMode=local;videoMode=false;
 const matching=movieAt(data,look);
 show('matchCut',!!matching);
 if(matching)action('matchCut','playback',matching.near?'Watch this view in motion':'Watch this light');
 $('matchCut').onclick=matching?()=>{if(group!==matching.key)useGroup(matching.key);select(matching.id,false,matching.time);}:null;
 if(adjust&&data===sample&&space?.model){
   space.lighting(season,hour);
   return;
 }
 if(local){
   const src=data.stills?.[season]?.[view]?.[hour];
   if(!src){show('still',false);notify(new Error('No rendered image for this combination yet.'));return;}
   const img=new Image();img.src=src;
   let loading=setTimeout(()=>{if(token===mediaKey)loader('Opening still…');},180);
   try{
     await img.decode();if(token!==mediaKey)return;
     $('still').src=src;$('still').alt=cameraLabel()+', '+dayKey(season)+' at '+clock(hour);
     show('still',true);fitStill();veil({poster:src});loader('');
   }catch(e){if(token===mediaKey){show('still',false);notify(new Error('This still could not be read. Your film is unchanged.'));}}
   finally{clearTimeout(loading);}
 }else{
   try{
    const w=data===sample&&space?.model?space:await ensureSpace();if(token!==mediaKey)return;
    w.mode(false);w.lighting(season,hour);w.zoomTo(view);if(pose)w.pose=pose;w.render();loader('');
   }catch(e){if(token===mediaKey)notify(e);}
 }
}
async function walk(pose){
 const token=++mediaKey;videoMode=false;photoMode=false;
 show('film',false);show('world',true);show('still',false);show('tag',false);show('walking',false);show('transport',false);
 stage.classList.remove('portrait');
 try{
  const w=data===sample&&space?.model?space:await ensureSpace();if(token!==mediaKey)return;
  w.mode(true);w.lighting(look.season,look.hour);w.zoomTo(look.view);
  if(pose&&(!room||w.model.nav.free(pose[0],pose[2]))){w.pose=pose;w.updateRoom(true);}
  w.render();show('walking',true);hideMap();drawFurniture();loader('');
 }catch(e){if(token===mediaKey)notify(e);}
}
function switchPage(next,options={}){
 if(!['watch','light','walk'].includes(next))return;
 if(next!==page){show('toast',false);clearTimeout(noticeTimer);}
 if(page==='watch'&&next!=='watch'){
   pausedAt=videoMode?film.currentTime:time;watched=pausedAt;
  if(options.fromFrame)Object.assign(look,{season:cut.season,hour:cut.hour,view:1});
  else if(!settings.look&&lastShot)Object.assign(look,lightAt(lastShot,pausedAt,data.views)||{});
 }
 if(page==='walk'&&next==='light'&&!options.pose){look.view=viewId;commitLook();}
 pause();space?.halt();if(space?.guide)space.guided(false);setSide(false);
 page=next;doc.dataset.page=page;
 if(page!=='watch')ensureTools();
 tools?.page(data===sample&&page!=='watch');
 for(const b of document.querySelectorAll('nav button')){
   const active=b.dataset.page===page;b.classList.toggle('active',active);
   if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 }
 const isWatch=page==='watch',isWalk=page==='walk';
 show('problem',false);show('watch',isWatch);show('editor',!isWatch);
 show('closeSide',isWalk);show('lightActions',page==='light');
 show('furniture',isWalk&&(!data.model||data.model.slots.length>0));
 show('editTabs',isWalk&&(!data.model||data.model.slots.length>0));
 text('editorTitle',isWalk?'Furnish':'Light & seasons');
 text('location',data.title);
 text('editorNote',isWalk?'Furniture changes stay in this 3D model. Select an item or choose one from the list.':
  data===sample?'Fictional Cedar House · Seasonal simulation at 45° N with south-facing windows.':local?'Rendered stills · Seasonal light and the room layout are illustrative. The movie stays unchanged.':'Live 3D study · The sun, sky, lamps and trees change together.');
 if(!isWatch)text('notice','');
 if(room)text('editorNote','Window and furniture placement are illustrative. Blue marks the window.');
 showPlan();
 stage.classList.toggle('walk',isWalk);stage.classList.toggle('film',isWatch);
 $('side').scrollTop=0;syncSliders();
 text('modeNote',local?(isWalk?'Live 3D · Estimated layout':isWatch?'Local films · Virtual staging':'Illustrative stills · Saved on this PC'):
   (group==='files'&&isWatch?'Local files · No upload':data.model?'Local model · Live 3D':'Fictional home · Live 3D'));
 if(isWatch){
   keyText([['↑','Keep'],['↓','Pass'],['U','Undo'],['Space','Play']]);
   watchClip(options.returning?watched:options.start||0,options.returning?false:!reduce);
 }else if(isWalk){
   keyText([['W A S D','Move'],['Drag','Look'],['M','Map'],['Esc','Back']]);walk(options.pose);
 }else{
   keyText([['← →','Time'],['↑ ↓','Season'],['Esc','Back']]);showLight(options.pose);
 }
 if(matchMedia('(max-width:860px)').matches)window.scrollTo(0,0);
}
function closeDialog(restore=true){
 if(!dialog.open)return;
 dialog.close();if(restore&&restoreAfterDialog&&page==='watch')play();
 restoreAfterDialog=false;
}
function sheet(title,list){
 if(!dialog.open){restoreAfterDialog=videoMode?!film.paused:playing;pause();space?.halt();}
 text('drawerTitle',title);$('drawerContent').replaceChildren(...list);
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function deckRow(c,key){
 const entry=group===key?round:(key==='files'?tempState.round:settings[key]?.round);
 const state=entry?standing(entry,c.id):'Unseen';
 const b=button('',()=>{
    closeDialog(false);if(group!==key)useGroup(key);
    select(c.id);
 },'item');
 const t=html('span','',c.title);
 const length=c.duration>0?c.duration<10?c.duration+'s':fmt(c.duration):'';
 const details=[c.detail||c.badge,length,c.hour!=null&&c.kind!=='film'?dayKey(c.season)+' · '+clock(c.hour):'',state==='Unseen'?'':state].filter(Boolean);
 t.append(html('small','',details.join(' · ')));
 b.append(preview(c),t);
 b.classList.toggle('active',selected.id===c.id);
 if(state==='Favorite')b.append(icon('star'));return b;
}
async function refreshMovies(){
 if(!local)return;
 try{
    const latest=await json('./api/project');
    for(const field of ['clips','films','stories'])if(latest[field])data[field]=latest[field];
    if(group!=='files'&&data[group]?.length){
      const fresh=data[group],ids=fresh.map(c=>c.id);
      const updated=extend(round,ids);
      if(updated){
        round=updated;cards=fresh;selected=choice(selected.id)||choice(current(round));
        history=history.map(x=>extend(x,ids)).filter(Boolean);
        peek=selected.id!==current(round);
        if(page==='watch')renderBallot();
        if(page==='light')showLight();
      }
    }
 }catch{toast('The local project is unavailable. Reopen Estate Studio to reconnect.');}
}
function showLibrary(only=null){
 const list=[];
 const deck=(name,items,key)=>{
   if(!items.length||(only&&only!==key))return;
   list.push(html('div','kicker',name+'  ·  '+items.length));
   for(const card of items)list.push(deckRow(card,key));
 };
 if(!only)list.push(button('Add videos from this device',()=>$('files').click(),'soft','upload'));
 deck('My videos',imported,'files');
 deck('Lighting cuts',data.clips,'clips');
 deck('Ten-second edits',data.stories||[],'stories');
 deck('Full tours',data.films,'films');
 if(only)list.push(button('Full library',()=>showLibrary(),'soft','stack'));
 if(local&&data.classic)list.push(button('Original library & comparisons',()=>hostCommand('classic'),'soft','lines'));
 if(!local)list.push(html('p','','Your files stay in this tab. Add them again after reopening the browser.'));
 sheet(only?'Your round':'Library',list);
}
function hostCommand(cmd){
 if(host&&cmd==='browser')host.postMessage(cmd);
 else if(local)fetch('./api/open',{method:'POST',headers:{'Content-Type':'application/json','X-Studio':'1'},body:JSON.stringify({action:cmd})}).then(r=>{if(!r.ok)throw Error('Desktop launch failed');}).catch(e=>toast(e.message));
 closeDialog();
}
function theme(value){settings.theme=value;doc.dataset.theme=value;}
function menu(){
 const list=[button(doc.dataset.theme==='day'?'Use dark theme':'Use light theme',()=>{theme(doc.dataset.theme==='day'?'night':'day');remember();closeDialog();},'item',doc.dataset.theme==='day'?'moon':'sun'),
  button('Add my videos',()=>$('files').click(),'item','upload')];
 if(!data.model){
   list.push(button('Open a Blender model (.glb)',modelGuide,'item','house'));
   if(host)list.push(button('Open in browser',()=>hostCommand('browser'),'item','browse'));
 }else list.push(button('Return to startup project',()=>location.reload(),'item','house'));
 if(local&&data.classic)list.push(button('Original library & comparisons',()=>hostCommand('classic'),'item','stack'));
 if(cut?.url&&page==='watch'&&!cut.imported)list.push(button('Open original movie',()=>{closeDialog(false);openMovie(cut);},'item','playback'));
 list.push(button('Restart this round',()=>{closeDialog(false);switchPage('watch');restart();},'item','undo'));
 list.push(button('Controls & details',help,'item','help'));
 if(local)list.push(html('small','',data.credits||''));
 ensureTools();
 if(tools)list.unshift(...tools.menu());
 if(data===sample)list.unshift(button('Fit my room',openFit,'item','house'));
 sheet('Studio',list);
}
function help(){
 const lines=[
  ['Watch','Use ↑ to keep, ↓ to pass, and U to undo. Pick a favorite immediately or let your shortlist compete in the final round. Space pauses playback. F toggles full screen.'],
  ['Light & seasons','Select a view. Use ← and → to change the hour, ↑ and ↓ to change the season. Start exploring with “Walk from here”.'],
  ['Walk through','Drag to look, then tap an open floor area to walk there. Use W A S D or the arrow keys, M for the floor map, and Home to return to the entry. On a phone use the movement pad.'],
  ['Furnish','Select a piece in the room or open Furnish. Try a different model, remove an item, undo a change or reset the room. The original movies are always preserved.']
 ];
 sheet('Controls',lines.flatMap(([t,p])=>[html('h3','smallTitle',t),html('p','',p)]));
}
function modelGuide(){
 sheet('Bring a room',[
   html('p','','Select a self-contained GLB in meters. The file stays on your device.'),
   html('p','','Name one walkable floor ES_FLOOR, or add a hidden ES_WALK surface. Include a camera named ES_VIEW_Entry.'),
   html('p','','Use ES_BLOCK for wall boundaries. Name furniture groups like ES_SLOT_sofa_Lounge to enable swapping.'),
   button('Choose a GLB',()=>$('modelFile').click(),'solid','upload')
 ]);
}
async function openRoom(){
 const file=$('modelFile').files?.[0];$('modelFile').value='';
 if(!file)return;
 if(file.size>268435456){toast('Choose an embedded GLB under 256 MB.');return;}
 closeDialog(false);pause();space?.halt();loader('Checking the model…');
 try{
   const source=await file.arrayBuffer();
   const model=await readRoom(source);
   if(ready)await ready.catch(()=>{});
   const key=crypto.subtle?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',source))).slice(0,12).join('-'):'session';
   remember();await saved;
   space?.dispose();space=null;ready=null;thumbs.clear();edits=[];room=null;
   stateKey='estate-room-'+key;local=false;
   const variant=demoShots.map(item=>({...item,note:'Local model · Illustrative conditions',badge:'Local model · Live 3D'}));
   data={...sample,model,views:model.views,clips:variant,title:file.name.replace(/\\.glb$/i,'')};
   settings={};try{settings=JSON.parse(localStorage.getItem(stateKey)||'{}')||{};}catch{}
   theme(settings.theme==='day'?'day':'night');useGroup('clips');
   look={hour:ix(settings.look?.hour??13,24),season:ix(settings.look?.season??1,4),view:ix(settings.look?.view,model.views.length)};
   sliders();switchPage('walk');toast('Opened locally. Return to the startup project in More.');
 }catch(e){loader('');toast(e.message);}
}
function fullscreen(){
 if(page==='walk')setSide(false);
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 else if(stage.requestFullscreen)stage.requestFullscreen().catch(()=>toast('Full screen is unavailable in this window.'));
 else if(videoMode&&film.webkitEnterFullscreen)film.webkitEnterFullscreen();
}
function importFiles(){
 const picks=Array.from($('files').files||[]).filter(f=>f.type.startsWith('video/')||/\.(mov|mp4|webm)$/i.test(f.name));
 if(!picks.length)return;
 closeDialog(false);
 const batch=addVideos(imported,picks);
 $('files').value='';useGroup('files');switchPage('watch');
 (async()=>{
  for(const c of batch){
    const v=document.createElement('video');v.muted=true;v.preload='auto';v.playsInline=true;
    try{
     await new Promise((ok,fail)=>{const timer=setTimeout(fail,6000);v.onloadeddata=()=>{clearTimeout(timer);ok();};v.onerror=()=>{clearTimeout(timer);fail();};v.src=c.url;});
     c.duration=v.duration;const a=document.createElement('canvas');a.width=180;a.height=132;
     const ctx=a.getContext('2d');const s=Math.max(a.width/v.videoWidth,a.height/v.videoHeight);
     ctx.drawImage(v,(a.width-v.videoWidth*s)/2,(a.height-v.videoHeight*s)/2,v.videoWidth*s,v.videoHeight*s);
     c.poster=a.toDataURL('image/jpeg',.83);if(page==='watch'&&group==='files')drawRail();
    }catch{}finally{v.removeAttribute('src');v.load();}
  }
 })();
}
function wire(){
 setIcons();
 for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{if(page!==b.dataset.page)switchPage(b.dataset.page,{returning:true});};
 on('brand',e=>{e.preventDefault();switchPage('watch',{returning:true});});
 on('keep',()=>decide(true));on('pass',()=>decide(false));
 on('undo',undo);on('winner',()=>apply(favorite(round,selected.id)));
 on('opponent',()=>select(round.champ,true));
 on('library',async()=>{await refreshMovies();showLibrary();});on('showDeck',()=>showLibrary(group));
 on('more',menu);on('dismiss',()=>closeDialog());on('help',help);
 dialog.oncancel=e=>{e.preventDefault();closeDialog();};
 dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeDialog();});
 $('files').onchange=importFiles;$('modelFile').onchange=openRoom;
 on('play',toggle);on('film',toggle);on('expand',fullscreen);
 on('world',()=>{if(page==='watch')toggle();});
 film.addEventListener('play',playbackUI);film.addEventListener('pause',playbackUI);
 scrub.addEventListener('input',()=>setTime(duration*Number(scrub.value)/1000));
 let preceding=false;
 scrub.addEventListener('pointerdown',()=>{preceding=videoMode?!film.paused:playing;pause();});
 scrub.addEventListener('change',()=>{if(preceding)play();preceding=false;});
 on('rate',()=>{speed=speed===1?.5:speed===.5?.25:speed===.25?2:1;film.playbackRate=speed;text('rate',speed+'×');});
 on('external',()=>openMovie(cut));on('retry',()=>{if(ready&&!space?.model)ready=null;switchPage(page);});
 on('prevRoom',()=>setView(((page==='walk'?viewId:look.view)-1+data.views.length)%data.views.length));
 on('nextRoom',()=>setView(((page==='walk'?viewId:look.view)+1)%data.views.length));
 $('view').onchange=e=>setView(+e.target.value);
 $('time').oninput=e=>{look.hour=+e.target.value;applyLight();};
 $('season').oninput=e=>{look.season=+e.target.value;applyLight();};
 on('goFilm',()=>switchPage('watch',{returning:true}));on('goWalk',()=>switchPage('walk'));
 on('roomLabel',()=>{setSide(true);panelMode(true);});
 on('mapToggle',map);on('home',()=>{space.zoomTo(0);hideMap();});
 on('guide',()=>space.guided(!space.guide));
 on('furnish',()=>{if(doc.classList.contains('furnishing'))setSide(false);else if(space.items.has(furniture))chooseFurniture(furniture);else setSide(true);});
 on('piecesTab',()=>{panelMode(false);if(space?.items.has(furniture))space.focus(furniture);});
 on('lightingTab',()=>panelMode(true));
 on('closeSide',()=>setSide(false));$('object').onchange=e=>chooseFurniture(e.target.value,true);
 on('restore',()=>{edits.push({...space.dress});space.setDress({});settings.dress={};remember();drawFurniture();});
 on('backEdit',()=>{if(edits.length){space.setDress(edits.pop());settings.dress={...settings.dress,...space.dress};remember();drawFurniture();}});
 document.addEventListener('keydown',e=>{
   if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return;
   const code=e.code;
   if(code==='Escape'){
    if(doc.classList.contains('furnishing'))setSide(false);
    else if(visibleMap())hideMap();
    else if(page!=='watch')switchPage('watch',{returning:true});
    else if(peek)select(current(round));
    return;
   }
   if(e.target.closest('select')||e.target.closest('input')&&code!=='Space')return;
   if(code==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
   if(page==='walk'&&space?.model){
     if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft'].includes(code)){
       if(space.guide)space.guided(false);space.held.add(code);
     }else if(code==='Home')space.zoomTo(0);
     else if(code==='KeyM'&&!e.repeat)map();
     else if(code==='Space'&&!e.repeat)space.guided(!space.guide);
     else if(code==='KeyF'&&!e.repeat)fullscreen();
     else return;
   }else if(page==='watch'){
    if(e.repeat&&['ArrowUp','ArrowDown','KeyU','Space'].includes(code)){e.preventDefault();return;}
    if(code==='ArrowUp')decide(true);
    else if(code==='ArrowDown')decide(false);
    else if(code==='KeyU')undo();
    else if(code==='Space')toggle();
    else if(code==='ArrowLeft'||code==='ArrowRight')setTime((videoMode?film.currentTime:time)+(code==='ArrowRight'?1:-1)*(duration<10?.25:3));
    else if(code==='KeyF')fullscreen();
    else if(code==='KeyL')switchPage('light');else return;
   }else if(page==='light'){
    if(code==='ArrowLeft'||code==='ArrowRight')look.hour=Math.round(((look.hour+(code==='ArrowLeft'?23:1))%24)*20)/20;
    else if(code==='ArrowUp'||code==='ArrowDown')look.season=(look.season+(code==='ArrowUp'?1:3))%4;
    else if(code==='KeyF'){fullscreen();return;}
    else return;
    applyLight();
   }else return;
   e.preventDefault();
 });
 document.addEventListener('keyup',e=>space?.held.delete(e.code));
 document.addEventListener('visibilitychange',()=>{then=0;if(document.hidden){pause();space?.halt();if(saveTimer)remember();}else space?.resume();});
 window.addEventListener('pageshow',()=>space?.resume());
 window.addEventListener('pagehide',()=>{if(saveTimer)remember();});
 new ResizeObserver(()=>{if(space?.model)space.resize();fitStill();}).observe(stage);
 document.addEventListener('fullscreenchange',()=>space?.resize());
}
function tick(now){
 if(document.hidden||(space?.lost&&!videoMode)){requestAnimationFrame(tick);return;}
 const elapsed=then?now-then:0;then=now;
 const dt=Math.min(.055,Math.max(0,elapsed/1000));
 if(page==='watch'){
   if(!videoMode&&playing&&space?.model&&dt){time=(time+dt*speed)%duration;space.clip(time/duration);}
   if(cut&&(videoMode?!film.paused:playing))position();
 }
 if(space?.model&&!videoMode&&!photoMode&&space.el.clientWidth){
   space.tick(dt,page!=='watch'||playing);
   const before=space.tour;
   space.adapt(elapsed,page==='watch'&&playing?time/duration:null);
   if(page==='watch'&&before!==space.tour)text('tagText',space.tour?'Sample tour · Stills':cut.badge||'Live 3D · Sample tour');
   space.render();
 }
 requestAnimationFrame(tick);
}
async function main(){
 data=local?await json('./api/project'):sample;
 if(data===sample)demoShots.forEach((cut,i)=>thumbs.set(cut.id,CEDAR_PREVIEWS[i]));
 if(local){
    settings=data.settings||{};durable=JSON.parse(JSON.stringify(settings));
    setInterval(()=>fetch('./api/ping',{cache:'no-store'}).catch(()=>{}),35000);
 }else{
    try{settings=JSON.parse(localStorage.getItem(stateKey)||'{}')||{};}catch{}
 }
 if(typeof settings!=='object'||Array.isArray(settings))settings={};
 wire();theme(settings.theme==='day'?'day':'night');
 look={season:ix(settings.look?.season??1,4),hour:data===sample&&validHour(settings.look?.hour)?settings.look.hour:ix(settings.look?.hour??13,24),view:ix(settings.look?.view??data.firstView??1,data.views.length)};
 sliders();
 const opening=data.clips.length<2&&data.films.length?'films':'clips';
 useGroup(['films','clips','stories'].includes(settings.last)?settings.last:opening);
 if(data===sample)window.addEventListener('hashchange',restoreView);
 unit=settings.unit==='ft'?'ft':'m';
 if(!restoreView()){
  if(data===sample&&validRoom(settings.room))installRoom(settings.room);
  switchPage(room?'light':'watch');
 }
 requestAnimationFrame(tick);
 if(window.estateAutomatedCheck&&host){
   const fail=e=>host.postMessage('fail:'+(e.stack||e.message||String(e)));
   window.addEventListener('error',e=>fail(e.error||e.message));
   verify({local,thumbs,space:()=>space,cards:()=>cards,round:()=>round,time:()=>time,pause,seek:setTime,
     reset:restart,flush:()=>{remember();return saved;}}).catch(fail);
 }
}
main().catch(e=>{notify(e);$('retry').onclick=()=>location.reload();});
