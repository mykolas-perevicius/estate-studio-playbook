"""Measure a full guided walk on the local build with software WebGL and 4x CPU slowdown."""
from bisect import bisect_right
from itertools import groupby
import json
import os
from statistics import mean, quantiles
from subprocess import Popen
from playwright.sync_api import sync_playwright

server = Popen(['node','scripts/serve.mjs'])
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                     args=['--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width':402,'height':874},device_scale_factor=2,
                                is_mobile=True,has_touch=True)
        cdp=page.context.new_cdp_session(page)
        cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
        page.set_default_timeout(180000)
        page.goto('http://127.0.0.1:'+os.getenv('PORT','4173')+
                  '/#cedar1:1,13,1,0,1.54,1.45,2.21,-23,-8,0,0,0,0,0,0:17r74jy')
        page.tap('#goWalk')
        page.wait_for_selector('#guide')
        samples=page.evaluate("""async()=>{
          const q=s=>document.querySelector(s);
          const gl=q('#world canvas').getContext('webgl2');
          let drew=false;
          for(const name of ['drawArrays','drawElements']){
            const draw=gl[name].bind(gl);
            gl[name]=(...args)=>{drew=true;return draw(...args)};
          }
          const frames=[];
          await new Promise(requestAnimationFrame);
          q('#guide').click();
          while(q('#guide').textContent.includes('Stop')){
            const t=await new Promise(requestAnimationFrame);
            frames.push([t,Number(q('#world').dataset.quality||0),drew,q('#walkNote').textContent,
                         q('#world').dataset.tour==='stills']);
            drew=false;
          }
          return frames;
        }""")
        browser.close()
        assert len(set(f[3] for f in samples if f[3]))==3
        print('Elapsed seconds',round((samples[-1][0]-samples[0][0])/1000,2))
        # Do not inflate FPS by counting rAF callbacks over a static image.
        moving=[(b[0]-a[0],a[1]) for a,b in zip(samples,samples[1:])
                if a[2] and b[2] and not a[3] and not b[3] and not a[4] and not b[4]]
        for label,values in [('all movement',[dt for dt,_ in moving]),
                             ('adapted',[dt for dt,q in moving if q>=2])]:
            if len(values)>1:
                print(label,len(values),'intervals',round(1000/mean(values),2),'fps',
                      'p95 ms',round(quantiles(values,n=100)[94],2),'worst ms',round(max(values),2))
        # Restrict rolling windows to uninterrupted motion between captions.
        windows=[]
        for paused,group in groupby(samples,key=lambda row:bool(row[3])):
            if paused:
                continue
            times=[row[0] for row in group if row[2]]
            windows.extend(bisect_right(times,t+1000)-i-1 for i,t in enumerate(times)
                           if t+1000<=times[-1])
        if any(row[4] for row in samples):
            print('Still crossfades active. No continuous 3D minimum.')
        elif windows:
            print('Minimum frames in a moving second',min(windows))
        if os.getenv('FRAME_LOG'):
            with open(os.environ['FRAME_LOG'],'w') as f:
                json.dump(samples,f)
finally:
    server.terminate()
    server.wait()
