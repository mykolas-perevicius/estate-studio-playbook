"""After npm run build, run under Xvfb. Set LIBGL_ALWAYS_SOFTWARE=1 for Mesa.
Use CHROMIUM_PATH to select a system Chromium. No page screenshots during timing.
"""
import json
import os
from pathlib import Path
from subprocess import Popen
from playwright.sync_api import sync_playwright

# A draw is a callback with one or more WebGL submissions. A fade update is
# a change in opacity of a visible second layer. Neither counts idle refreshes.
probe = """(()=>{
 const raw=window.requestAnimationFrame.bind(window);
 const proto=WebGL2RenderingContext.prototype;
 let start,still,drew=false;
 window.traceFrames=[];
 for(const key of ['drawArrays','drawElements','drawElementsInstanced']){
  const original=proto[key];
  proto[key]=function(...args){
   if(!drew&&this.canvas.parentNode?.id==='world')drew=true;
   return original.apply(this,args);
  };
 }
 window.requestAnimationFrame=callback=>raw(t=>{
  const w=document.querySelector('#world');
  if(!window.finished&&w?.querySelector('canvas')&&document.querySelector('#busy').hidden){
   const ts=performance.now();
   start??=ts;
   const fallback=w.dataset.tour==='stills';
   if(fallback)still??=ts;
   const blend=[...w.children].find(c=>!c.hidden&&c.style.zIndex==='1');
   traceFrames.push([ts-start,drew,Number(document.querySelector('#scrub').value)*.007,
                     fallback,blend?.style.opacity||null,w.firstElementChild.width]);
   drew=false;
   window.finished=ts-start>20000||(still&&ts-still>14000);
  }
  callback(t);
 });
})()"""


def measure(pw, profile, width, height):
    software = profile=='swiftshader'
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),headless=software,
        args=['--enable-unsafe-swiftshader'] if software else
             ['--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist'])
    page=browser.new_page(viewport=dict(width=width,height=height),device_scale_factor=1,
                          has_touch=width==402,is_mobile=width==402)
    if profile=='6x':
        page.context.new_cdp_session(page).send('Emulation.setCPUThrottlingRate',{'rate':6})
    page.add_init_script(probe)
    page.goto('http://127.0.0.1:'+os.getenv('PORT','4173')+'/',wait_until='commit')
    page.wait_for_function('window.finished',polling=100,timeout=240000)
    frames=page.evaluate('traceFrames')
    browser.close()
    switch=next((r[0] for r in frames if r[3]),None)
    count=sum(r[1] and not r[3] for r in frames if r[0]<5000)
    print(profile,width,height,'first 5s live WebGL draws/s',count/5,'switch ms',switch)
    if os.getenv('TRACE_DIR'):
        path=Path(os.environ['TRACE_DIR'])
        path.mkdir(parents=True,exist_ok=True)
        (path/f'{profile}-{width}.json').write_text(json.dumps(frames))


server=Popen(['node','scripts/serve.mjs'])
try:
    with sync_playwright() as pw:
        for speed in ['normal','6x','swiftshader']:
            for size in [(402,874),(1280,800)]:
                measure(pw,speed,*size)
finally:
    server.terminate()
    server.wait()
