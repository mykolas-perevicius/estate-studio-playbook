// Exercised only by the explicit --check mode of the desktop test window.
// The native host is offscreen, does not activate, and uses a disposable profile.
export async function verify(ui){
 const by=id=>document.getElementById(id);
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const assert=(pass,why)=>{if(!pass)throw Error(why);};
 const send=message=>window.chrome.webview.postMessage(message);
 const log=message=>send('status:'+message);
 const until=async(test,label,timeout=25000)=>{
   const limit=performance.now()+timeout;
   while(!test()){
    if(!by('problem').hidden)throw Error(by('problemReason').textContent);
    if(performance.now()>limit)throw Error('Timed out waiting for '+label);
    await delay(55);
   }
 };
 const host=async(cmd,expected)=>{
   const answer=new Promise(resolve=>{
     function read(e){if(e.data!==expected)return;window.chrome.webview.removeEventListener('message',read);resolve();}
     window.chrome.webview.addEventListener('message',read);
   });
   send(cmd);await answer;
 };
 const snap=async name=>{await delay(175);await host('capture:'+name,'captured');};
 const size=async grid=>host('size:'+grid,'resized');
 const click=id=>by(id).click();
 const tab=next=>document.querySelector('nav [data-page="'+next+'"]').click();
 const input=(id,value)=>{by(id).value=String(value);by(id).dispatchEvent(new Event('input'));};
 const room=i=>{by('view').value=String(i);by('view').dispatchEvent(new Event('change'));};
 const waitMedia=async()=>{await until(()=>by('busy').hidden&&by('problem').hidden,'media');await delay(205);};
 if(Math.abs(devicePixelRatio-1)>.02)await host('density:'+devicePixelRatio,'resized');
 log('Window '+innerWidth+' × '+innerHeight+' · pixel density '+devicePixelRatio);
 await waitMedia();
 await until(()=>ui.local||ui.thumbs.size===ui.cards().length,'shot strip');
 await delay(340);ui.pause();ui.seek(1.2);
 assert(document.documentElement.dataset.page==='watch','First page');
 if(ui.local)assert(by('film').videoWidth>0,'Real movie did not decode');
 await snap('watch');
 assert(document.documentElement.scrollWidth<=innerWidth+2,'Horizontal overflow');
 log('Opening shot, '+ui.cards().length+' clips, local project '+ui.local);
 const previous=ui.round().queue[0];
 if(ui.cards().length>1){
   click('keep');assert(ui.round().kept.includes(previous),'Keep failed');
   click('undo');assert(ui.round().queue[0]===previous,'Undo failed');
   click('pass');assert(ui.round().passed.includes(previous),'Pass failed');click('undo');
   for(let i=0;i<ui.cards().length;i++)click(i<2?'keep':'pass');
   assert(ui.round().phase==='final','Finalists not selected');
   const challenger=ui.round().queue[0];
   click('keep');assert(ui.round().winner===challenger,'Winner is not the chosen cut');
   await waitMedia();await snap('favorite');ui.reset();
 }
 log('Voting, undo and playoff passed');
 await waitMedia();ui.pause();ui.seek(1.1);
 tab('light');await waitMedia();
 room(ui.local?5:1);input('time',13);input('season',1);await waitMedia();await snap('day');
 input('time',23);input('season',3);await waitMedia();
 assert(by('timeLabel').textContent==='11 PM'&&by('seasonLabel').textContent==='Winter','Invalid slider stop');
 if(ui.local)assert(by('still').naturalHeight===2352,'Missing photo');
 await snap('night');
 click('goFilm');await waitMedia();
 assert(Math.abs((ui.local?by('film').currentTime:ui.time())-1.1)<.15,'Did not restore time');
 log('Light and return passed');
 tab('light');room(ui.local?4:1);input('season',1);input('time',13);await waitMedia();
 click('goWalk');await waitMedia();
 const w=ui.space(),n=w.model.nav;
 assert(!by('roomLabel').textContent.includes('undefined')&&by('view').selectedOptions[0]?.textContent,'Room label');
 const all=w.model.views.map(({pose})=>n.near(pose[0],pose[2],.85));
 const accessible=all.map((p,i)=>!!p&&(i===0||n.route(all[0],p).length>0));
 log('Connected room stops '+JSON.stringify(accessible)+' · '+JSON.stringify(all));
 log('Draw calls '+w.renderer.info.render.calls+' · triangles '+w.renderer.info.render.triangles);
 const original=w.pose.slice();
 w.held.add('KeyW');for(let i=0;i<9;i++)w.tick(.025);w.held.clear();
 assert(n.free(w.pose[0],w.pose[2]),'Moved into a wall');
 w.zoomTo(ui.local?4:1);w.render();
 await snap('walk');
 click('roomLabel');assert(by('time').offsetWidth>0,'View controls were hidden');click('closeSide');
 assert(by('stage').scrollTop===0&&by('stage').scrollLeft===0,'Preview unexpectedly scrolled');
 click('mapToggle');await snap('map');click('mapToggle');
 for(let i=0;i<all.length;i++){
   w.zoomTo(i);w.render();
   if(i===all.length-1||i===2||i===8||i===7||i===3)await snap('room-'+i);
 }
 w.zoomTo(ui.local?4:1);w.render();
 const initial=w.dress.sofa;
 click('furnish');
 by('object').value='sofa';by('object').dispatchEvent(new Event('change'));
 const options=by('options').children;
 options[ui.local?3:2].click();assert(w.dress.sofa===2,'Sofa did not change');
 await snap('furnish');
 click('lightingTab');input('time',22);await snap('walk-night');
 input('time',13);click('piecesTab');
 click('backEdit');assert(w.dress.sofa===initial,'Furniture undo failed');
 const d={...w.dress};
 for(const slot of w.model.slots){
   w.furniture(slot.id,'off');assert(w.dress[slot.id]==='off','Removal failed');
   for(let i=0;i<3;i++){w.furniture(slot.id,i);assert(w.dress[slot.id]===i,'Replacement failed');}
   w.setDress(d);
 }
 click('closeSide');click('home');w.render();
 click('guide');assert(w.guide,'Guide did not start');
 w.tick(1.2);click('guide');assert(!w.guide,'Could not stop guide');
 const gl=w.renderer.getContext();assert(!gl.isContextLost(),'Graphics context lost');
 const programs=w.renderer.info.programs||[];
 assert(!programs.some(p=>p.diagnostics?.runnable===false),'Shader failed');
 log('Furniture swaps, undo, original, guide, collision and room navigation tested');
 await size('408x852');tab('watch');await waitMedia();ui.pause();await snap('mobile');
 log('Phone '+innerWidth+' × '+innerHeight+' · document width '+document.documentElement.scrollWidth);
 assert(document.documentElement.scrollWidth<=innerWidth+3,'Mobile overflow');
 tab('walk');await waitMedia();click('furnish');await snap('mobile-walk');
 click('closeSide');await size('1000x670');tab('watch');await waitMedia();await snap('compact');
 log('Compact watch overflow '+Math.max(0,by('side').scrollHeight-by('side').clientHeight));
 tab('light');await waitMedia();await snap('compact-light');
 assert(by('goFilm').getBoundingClientRect().bottom<=by('side').getBoundingClientRect().bottom+1,'Return button clipped');
 log('Compact light overflow '+Math.max(0,by('side').scrollHeight-by('side').clientHeight));
 click('goFilm');await waitMedia();
 const saved=await ui.flush();
 if(ui.local){
    const project=await (await fetch('./api/project')).json();
    assert(project.settings?.look?.hour===13&&project.settings?.look?.season===1,'Choice did not persist');
    const stories=project.stories||[];
    if(stories.length){
      await size('1300x824');
      for(const story of stories){
        click('library');await until(()=>by('drawer').open,'updated library');
        const row=[...by('drawerContent').querySelectorAll('button.item')].find(b=>
          b.querySelector('span')?.firstChild?.textContent===story.title&&b.querySelector('small')?.textContent.includes('0:10'));
        assert(row,'Missing edit in the library');
        row.click();await waitMedia();ui.pause();
        assert(Math.abs(by('film').duration-story.duration)<.001&&by('film').videoWidth===story.width,'Wrong edit loaded');
        for(const part of story.parts){
          ui.seek(part.start+.3);
          await until(()=>!by('film').seeking&&by('tagText').textContent.startsWith(part.name+' · '),'chapter label');
        }
        if(story.default)await snap('edit');
      }
      const pick=stories.find(x=>x.default)?.parts?.at(-1);
      if(pick&&Number.isFinite(pick.sceneAt)){
        const stop=project.views.findIndex(v=>v.at>=pick.sceneAt&&v.at<pick.sceneAt+2.5);
        if(stop>=0){
          tab('light');room(stop);input('season',pick.season);input('time',pick.hour);
          await waitMedia();assert(!by('matchCut').hidden,'No shot available');
          click('matchCut');await waitMedia();
          assert(by('film').currentTime>=pick.start&&by('film').currentTime<pick.start+2.5,'Wrong room on return');
        }
      }
      log(stories.length+' edits, chapter timing and light links passed');
    }
 }
 log('Compact layout and persisted choices passed');
 assert(accessible.every(Boolean),'One or more camera positions are disconnected');
 if(window.checkRoom){
   await size('1220x810');
   const file=await (await fetch('example.glb')).blob();
   const drop=new DataTransfer();
   drop.items.add(new File([file],'Example.glb',{type:'model/gltf-binary'}));
   by('modelFile').files=drop.files;
   by('modelFile').dispatchEvent(new Event('change'));
   await until(()=>ui.space()?.model?.imported,'embedded GLB import');
   await waitMedia();const roomSpace=ui.space();
   assert(roomSpace.items.size===2&&roomSpace.model.views.length===2,'Example camera or furniture groups missing');
   await snap('example');
   click('furnish');
   by('options').children[1].click();
   assert(roomSpace.dress.piece0===0,'Imported replacement did not apply');
   click('backEdit');assert(roomSpace.dress.piece0===-1,'Original mesh was not restored');
   log('Passed standalone Blender GLB import and swap');
 }
 send('complete');
}
