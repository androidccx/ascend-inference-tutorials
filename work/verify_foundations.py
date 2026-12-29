"""在断网浏览器里检查原理入口、分步回放和讲义衔接。仅读取文本和布局数值。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from series.foundations import basics, case_topics, library, extras, lookup, url
from series.added import course_path
from series.connections import case_url, links
from verify_film_probe import probe

root = Path('outputs').resolve()
home = (root/'index.html').as_uri()
for key in links:
    doc = (root/course_path(key)).read_text(encoding='utf-8')
    assert doc.count('class="basis-links"') == 1, key
for step, scenes in case_topics.items():
    part = (root/case_url).read_text(encoding='utf-8').split('<article id="'+step+'">')[1].split('</article>')[0]
    assert all(url(s) in part for s in scenes), step

with sync_playwright() as pl:
    browser = pl.chromium.launch(channel='msedge',headless=True)
    page = browser.new_page(viewport={'width':1280,'height':820},reduced_motion='no-preference')
    page.context.set_offline(True)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto(home)
    assert page.locator('#principles div a').count() == len(basics)
    for scene, (_, item) in lookup.items():
        page.fill('#lookup',item.title)
        assert url(scene) in page.locator('#hits a').evaluate_all("as=>as.map(a=>a.getAttribute('href'))"),scene
    for group, entries in basics.items():
        address = (root/f'directory-{group}.html').as_uri()
        page.goto(address+'#base-'+entries[0].scene)
        assert page.locator('.base-menu a').count() == len(entries)
        assert page.evaluate("()=>{const ids=[...document.querySelectorAll('[id]')].map(x=>x.id);return new Set(ids).size===ids.length}")
        for width in [1280,320,390,768,1161]:
            page.set_viewport_size({'width':width,'height':820})
            for t in entries:
                name = t.scene
                # 按菜单链接切换后，面板、标题和播放器必须对应同一个概念。
                page.evaluate("""id => new Promise(done=>{
                  const link=document.querySelector('[aria-controls=base-'+id+']')
                  if(location.hash===link.hash) return done()
                  window.addEventListener('hashchange',()=>done(),{once:true})
                  link.click()
                })""",name)
                film=page.locator('#base-'+name+' .cinema')
                film.wait_for()
                assert page.locator('.base-panel:visible').count() == 1,name
                assert page.locator('.base-menu [aria-expanded=true]').inner_text().endswith(t.title), name
                overflow = page.evaluate("""()=>{
                  const err = [...document.querySelectorAll('#basics,#basics *:not(svg *)')].filter(e=>e.clientWidth && (e.scrollWidth>e.clientWidth+4||e.getBoundingClientRect().right>innerWidth+1))
                  return err.map(e=>e.tagName+' '+e.className+' '+(e.scrollWidth-e.clientWidth))
                }""")
                assert not overflow,(width,name,overflow)
                if width == 1280 or width == 320 and name in extras:
                    states,issues=film.evaluate(probe)
                    assert [row[0] for row in states]==library[name][3], name
                    assert all(row[1]>2 for row in states),(name,states)
                    assert not issues,(name,issues)
                if width == 1280 and name in extras:
                    film.locator('[data-part=restart]').click()
                    page.wait_for_function("el=>el.value>3",arg=film.locator('[data-part=seek]').element_handle())
                    film.locator('[data-part=play]').click()
                    slider=film.locator('[data-part=seek]')
                    pos=slider.input_value()
                    page.wait_for_timeout(80)
                    assert slider.input_value()==pos and 0<int(pos)<250, name
        page.locator('.base-panel:visible .base-tools a[href="#basics"]').first.click()
        page.wait_for_selector('.base-panel:visible', state='hidden')
        print(group,len(entries),'通过',flush=True)
        assert not errors,errors
    page.emulate_media(reduced_motion='reduce')
    page.goto((root/case_url).as_uri()+'#exchange')
    page.locator('#exchange .basis-links a[href$="#base-alltoall"]').click()
    page.locator('#base-alltoall [data-jump="2"]').click()
    assert 'B0 去卡 0' in page.locator('#base-alltoall .narrate').inner_text()
    page.go_back()
    assert page.url.endswith('#exchange')
    assert not errors,errors
    browser.close()
print('通过',len(lookup),'个原理入口、',len(extras),'段新增动画、5 种宽度与减少动态模式')
