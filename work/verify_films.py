"""用浏览器验证离线动画。只收集 DOM、文本和数值，不采集图像。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from series.films import films
from navigation_check import discover_courses

from verify_film_probe import probe

with sync_playwright() as pl:
 b=pl.chromium.launch(channel='msedge',headless=True)
 t=b.new_page(viewport={'width':1280,'height':880},reduced_motion='no-preference')
 t.set_default_timeout(3200)
 errors=[]
 t.on('pageerror',lambda err:errors.append(str(err)))
 home=Path('outputs/index.html').resolve().as_uri()
 t.goto(home)
 pages=[url for _,url in discover_courses(t)]
 seen=[]
 for link in [home]+pages:
    t.goto(link)
    assert t.evaluate("""()=>{const ids=[...document.querySelectorAll('[id]')].map(x=>x.id);return new Set(ids).size===ids.length}""")
    assert t.evaluate("""()=>[...document.querySelectorAll('a[href^="#"]')].every(a=>document.getElementById(a.hash.slice(1)))""")
    for f in t.locator('[data-film]').all():
        k=f.get_attribute('data-film')
        seen.append(k)
        data,issues=f.evaluate(probe)
        assert [x[0] for x in data]==films[k][3]
        assert all(x[1]>2 for x in data),data
        print(k, '运动状态', [(s,p) for note,s,p in data], '越界',issues,flush=True)
        f.locator('[data-part=speed]').select_option('2')
        f.locator('[data-part=restart]').click()
        f.locator('[data-part=seek]').evaluate("el=>new Promise(r=>{if(el.value>4)r();else{const id=setInterval(()=>{if(el.value>4){clearInterval(id);r()}},25);setTimeout(()=>{clearInterval(id);r()},1500)}})")
        assert f.locator('[data-part=play]').inner_text().endswith('暂停')
        f.locator('[data-part=play]').click()
        pos=f.locator('[data-part=seek]').input_value()
        assert 0<int(pos)<250,(k,pos)
        t.wait_for_timeout(100)
        assert f.locator('[data-part=seek]').input_value()==pos
    for w in [1280,940,768,390,320]:
        t.set_viewport_size({'width':w,'height':800})
        assert t.evaluate('document.documentElement.scrollWidth')==w,(w,link)
        assert t.evaluate("""()=>[...document.querySelectorAll('.cinema button, .cinema select, .stage, .cinema input')].every(e=>e.getBoundingClientRect().right<=innerWidth && e.getBoundingClientRect().left>=0)""")
    t.set_viewport_size({'width':1280,'height':880})
    assert not errors,errors
 assert sorted(seen)==sorted(films)
 t.goto(home)
 t.locator('.cinema').scroll_into_view_if_needed()
 t.click('[data-jump="2"]')
 t.select_option('#speed','2')
 t.wait_for_function("document.querySelector('#play').innerText.includes('播放')")
 assert t.inner_text('#stepNum')=='3 / 4'
 print('通过',len(seen),'段动画、',4*len(seen),'个片段，暂停与重播正常')
 b.close()
