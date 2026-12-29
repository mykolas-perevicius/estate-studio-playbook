"""Deterministic rendering checks. Only the test page's animation clock is stepped."""
from pathlib import Path


def check_tour(browser, options, url):
    page = browser.new_page(**options)
    page.set_default_timeout(120000)
    page.add_init_script("""(() => {
      let now=1000, pending=[];
      window.requestAnimationFrame=fn=>pending.push(fn);
      window.step=ms=>{
        now+=ms;
        const batch=pending;
        pending=[];
        for(const fn of batch)fn(now);
      };
    })()""")
    page.goto(url)
    page.wait_for_function("document.querySelector('#busy').hidden", polling=100)
    results=page.evaluate(Path('tests/visual.js').read_text())
    print('Tour image checks', results, flush=True)
    page.close()
