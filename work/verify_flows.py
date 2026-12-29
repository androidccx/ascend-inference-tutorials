"""用离线页面检查流程覆盖、输入变化、回程示例和移动端可读性，不采集图片。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from series.foundations import lookup
from series.flows import basics, lessons, sections
from series.added import course_path
from series.connections import case_url, links

root = Path('outputs').resolve()
assert set(basics) == set(lookup)
assert len(links) == 23
seen = set()
subtopics = set()
with sync_playwright() as pl:
    browser = pl.chromium.launch(channel='msedge',headless=True)
    page = browser.new_page(viewport={'width':320,'height':780},reduced_motion='reduce')
    page.context.set_offline(True)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror',lambda err:errors.append(str(err)))
    # 除复盘外，每讲都要有自己的流程。展开后读文字、测宽度，防止长公式被截断。
    for key in [*links,'case']:
        page.goto((root/(case_url if key == 'case' else course_path(key))).as_uri())
        subtopics.update(page.locator('[data-flow]').evaluate_all("els=>els.slice().filter(e=>e.parentElement.closest('article') && e.dataset.flow.split('.')[1]!=e.closest('article').id).map(e=>e.dataset.flow)"))
        data = page.evaluate("""() => {
          document.querySelectorAll('details.flow-mini').forEach(el=>el.open=true)
          return [...document.querySelectorAll('article:not(#review)')].map(box=>{
            const flows = box.querySelectorAll('[data-flow$=".'+box.id+'"]'), el = flows[0]
            const cuts = [...el.querySelectorAll('li, li>div, code, summary')].filter(n=>n.scrollWidth>n.clientWidth+3)
            return [box.id, flows.length, el.dataset.flow, el.querySelectorAll('li').length, cuts.map(n=>n.innerText)]
          })
        }""")
        for anchor, size, name, steps, cuts in data:
            assert size == 1 and name == key+'.'+anchor and name not in seen, (name,size)
            assert steps >= 3 and not cuts, (name,steps,cuts)
            seen.add(name)
    assert subtopics == set(sections)
    assert seen == set(lessons) | {'moe.router'}
    for group in {group for group,_ in lookup.values()}:
        page.goto((root/('directory-'+group+'.html')).as_uri())
        pairs = page.locator('.base-panel').evaluate_all("""els=>els.map(el=>[
            el.id,el.querySelector('.flow-base').dataset.flow,el.querySelectorAll('.flow-base li').length
        ])""")
        assert {name for _,name,_ in pairs} == {k for k,(g,_) in lookup.items() if g==group}
        assert all(anchor=='base-'+name and count==len(basics[name]) for anchor,name,count in pairs)
    page.goto((root/'index.html').as_uri())
    target = course_path('moe')+'#megagate'
    for q in ['MegaGate','mega_gate','gate_weight','hidden_states']:
        page.fill('#lookup',q)
        assert target in page.locator('#hits a').evaluate_all("as=>as.map(a=>a.getAttribute('href'))"),q
    page.locator('#hits a[href$="#megagate"]').first.click()
    assert page.url.endswith(target)
    assert page.locator('#megagate li').count() == 6
    for width in (320,390,768,1280):
        page.set_viewport_size({'width':width,'height':780})
        for t in (1,16,256):
            page.select_option('#gateRows',str(t))
            assert page.locator('[data-rows]').all_text_contents()==[str(t)]*5
            assert 'gate_weight [384, 5120]' in page.inner_text('.gate-inputs')
            assert page.inner_text('#gateCells')==f'{t*384:,}'
            assert page.inner_text('#gatePicks')==f'{t*6:,}'
            for eplb in (True,False):
                page.locator('#gateEplb').set_checked(eplb)
                card,slot = (3,144) if eplb else (2,96)
                assert f'逻辑 96 → 物理 {slot} → 卡 {card}' in page.inner_text('#gateMap')
                assert page.locator('[data-owner]').all_text_contents()==[f'卡 {card}']*2
                assert not page.locator('#megagate').evaluate("""el=>[el,...el.querySelectorAll('*')].some(
                    n=>n.clientWidth>0 && n.scrollWidth>n.clientWidth+3)"""),(width,t,eplb)
    page.click('#gateReplay')
    assert page.locator('.gate-steps li').first.evaluate("e=>getComputedStyle(e).animationName")=='none'
    page.emulate_media(reduced_motion='no-preference')
    page.click('#gateReplay')
    assert page.locator('.gate-steps li').last.evaluate("e=>getComputedStyle(e).animationName")=='stepglow'
    assert not errors,errors
    browser.close()
    print(f'通过 {len(basics)} 个基础流程、{len(seen)} 个讲义及案例流程、{len(subtopics)} 个小节、4 种屏宽和 24 组 MegaGate 形状与映射。')
