"""Run after npm run build with Playwright and an X display on Linux."""
import base64
import os
from pathlib import Path
import subprocess
import sys
from visual import check_tour
from fit_phone import check_fit
from playwright.sync_api import sync_playwright

engine = sys.argv[1]
path = Path('dist/index.html')
assert path.stat().st_size < 900_000
assert 'console.warn' in path.read_text()
url = 'http://127.0.0.1:'+os.getenv('PORT','4173')+'/'
errors = []


def check_picture(page):
    # A PNG read from WebGL can succeed even when the compositor is blank.
    page.bring_to_front()
    page.evaluate("scrollTo(0,0)")
    page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
    png = page.locator('#world').screenshot()
    contrast = page.evaluate("""async encoded=>{
      const img=new Image();
      img.src='data:image/png;base64,'+encoded;
      await img.decode();
      const ctx=document.createElement('canvas').getContext('2d');
      ctx.drawImage(img,0,0,100,100);
      const data=ctx.getImageData(20,25,60,50).data;
      const red=data.filter((_,i)=>i%4===0);
      return Math.max(...red)-Math.min(...red);
    }""",base64.b64encode(png).decode())
    assert contrast>20, f'Blank still in {engine} (contrast {contrast})'


def run(pw):
    args = {'headless': False}
    if engine == 'chromium':
        args['args'] = ['--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist']
        if os.getenv('CHROMIUM_PATH'):
            args['executable_path'] = os.environ['CHROMIUM_PATH']
    if engine == 'firefox':
        args['firefox_user_prefs'] = {'webgl.force-enabled': True}
    browser = getattr(pw, engine).launch(**args)
    opts = dict(viewport={'width': 402, 'height': 874}, has_touch=True,
                is_mobile=engine != 'firefox', reduced_motion='reduce')
    if engine == 'webkit':
        opts['user_agent'] = pw.devices['iPhone 13']['user_agent']
    page = browser.new_page(**opts)
    page.set_default_timeout(120000)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' or
            'different (or lost)' in msg.text else None)
    # Start on an existing v1 link to exercise backwards compatibility.
    page.goto(url+'#cedar1:1,13,1,0,1.54,1.45,2.21,-23,-8,0,0,0,0,0,0:17r74jy')
    page.wait_for_selector('#world canvas')
    page.wait_for_selector('#busy', state='hidden')
    assert page.evaluate('[innerWidth,innerHeight]') == [402, 874]
    print(engine, browser.version, 'touch viewport ready')
    check_picture(page)
    tap = page.tap
    tap('#compare')
    tap('#seasons button:last-child')
    slider = page.locator('#comparison input')
    slider.press('Home')
    slider.press('ArrowRight')
    assert slider.input_value() == '1'
    slider.press('End')
    assert slider.input_value() == '100'
    slider.tap(position={'x': 190, 'y': 20})
    assert 35 < int(slider.input_value()) < 65
    if engine == 'webkit':
        page.locator('#editor').get_by_text('Save picture').tap()
        page.wait_for_selector('img.picture')
        assert page.eval_on_selector('img.picture','async img=>{await img.decode();return img.naturalWidth>0}')
        tap('#dismiss')
    else:
        with page.expect_download() as pending:
            page.locator('#editor').get_by_text('Save picture').tap()
        assert pending.value.path().read_bytes().startswith(b'\x89PNG')
    tap('#compare')
    page.evaluate("""async()=>{
      const button=document.querySelector('#compare');
      for(let i=0;i<200;i++){
        button.click();
        document.querySelector('#hours').children[i%2?2:3].click();
        await new Promise(requestAnimationFrame);
        const left=document.querySelector('#comparison canvas');
        if(!left.width||left.hidden)throw Error('Missing reference frame');
        button.click();
      }
    }""")
    tap('#hours button:nth-child(3)')
    assert page.locator('canvas').count()==2
    assert not page.locator('#comparison').count()
    print('PNG, slider and 200 cycles passed')
    page.evaluate("""()=>{
      const canvas=document.querySelector('#world canvas');
      const gl=canvas.getContext('webgl2');
      const ext=gl.getExtension('WEBGL_lose_context');
      canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),200),{once:true});
      ext.loseContext();
    }""")
    page.wait_for_function("document.querySelector('#toast').textContent==='Preview restored.'")
    page.wait_for_function("!document.querySelector('#world canvas').getContext('webgl2').isContextLost()")
    assert not errors, errors[:2]
    check_picture(page)
    print('graphics recovered')
    page.evaluate("""()=>{
      window.link=()=>{
        document.querySelector('#compare').nextElementSibling.click();
        const result=document.querySelector('#drawer input').value;
        document.querySelector('#dismiss').click();
        return result;
      }
    }""")
    for view in range(6):
        for season in range(4):
            page.evaluate("""async ([v,s])=>{
              const q=id=>document.getElementById(id);
              q('view').value=v;q('view').dispatchEvent(new Event('change'));
              q('seasons').children[s].click();
              await Promise.resolve();
              const before=link();
              q('time').value='16.35';q('time').dispatchEvent(new Event('input'));
              await Promise.resolve();
              if(before===link())throw Error('time did not change');
              const done=new Promise(r=>addEventListener('hashchange',r,{once:true}));
              location.hash=before.split('#')[1];await done;
              if(link()!==before||+q('view').value!==v||+q('season').value!==s)throw Error('view mismatch');
            }""",[view,season])
        print('all seasons', view)
    page.evaluate("location.hash='cedar1:__proto__'")
    page.wait_for_timeout(100)
    assert page.input_value('#view')=='5' and page.input_value('#season')=='3'
    page.locator('#time').press('ArrowRight')
    assert page.input_value('#time')=='12.05'
    assert page.inner_text('#timeLabel')=='12:03 PM'
    safe=page.add_style_tag(content=':root{--top:47px;--bottom:34px}')
    tap('#goWalk')
    page.evaluate('scrollTo(0,0)')
    page.wait_for_selector('#guide')
    assert page.locator('header').bounding_box()['y']>=47
    assert page.locator('#guide').bounding_box()['y']+page.locator('#guide').bounding_box()['height']<=840
    safe.evaluate('style=>style.remove()')
    tap('#furnish')
    tap('#compare')
    tap('#options button:nth-child(2)')
    assert page.inner_text('#options .active')=='Cognac'
    tap('#compare')
    shared=page.evaluate('link()')
    tap('#backEdit')
    assert page.inner_text('#options .active')=='Cloud linen'
    tap('#closeSide')
    tap('#guide')
    assert 'Stop' in page.inner_text('#guide')
    tap('#guide')
    page.goto(shared)
    page.wait_for_selector('#furnish')
    tap('#furnish')
    assert page.inner_text('#options .active')=='Cognac'
    assert not errors, errors[:3]
    print('walk, sofa, undo, safe insets and restore passed')
    tap('#restore')
    check_fit(page, url)
    assert not errors, errors[:3]
    tap('#more')
    page.set_input_files('#modelFile',dict(name='short.glb',mimeType='model/gltf-binary',buffer=b'bad'))
    page.wait_for_function("document.querySelector('#toast').textContent.includes('incomplete')")
    tap('nav [data-page=watch]')
    tap('#keep')
    assert page.inner_text('#counter')=='2 of 8'
    tap('#undo')
    assert page.inner_text('#counter')=='1 of 8'
    tap('#more')
    page.set_input_files('#files',dict(name='bad.mp4',mimeType='video/mp4',buffer=b'broken'))
    page.wait_for_selector('#problem')
    assert page.is_disabled('#winner')
    tap('#more')
    assert 'Share this view' not in page.inner_text('#drawer')
    print('vote, undo, invalid files and import privacy passed')
    page.close()
    check_tour(browser, opts, url)
    check_tour(browser, dict(viewport={"width":1280,"height":800},reduced_motion="reduce"), url)
    browser.close()


server = subprocess.Popen(['node','scripts/serve.mjs'])
try:
    with sync_playwright() as pw:
        run(pw)
finally:
    server.terminate()
    server.wait()
