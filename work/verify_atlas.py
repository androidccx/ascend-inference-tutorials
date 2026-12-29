"""从离线入口实际点击。仅检查文本、链接与布局尺寸，不读取图片。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from navigation_check import discover_courses

home = Path('outputs/index.html').resolve().as_uri()

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True)
    page = browser.new_page(viewport={'width': 1366, 'height': 820}, reduced_motion='reduce')
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.context.set_offline(True)
    page.goto(home)
    # 首页先选方向，讲目与练习只出现在子目录。
    assert not page.locator('.book,.lesson,.practice').count()
    assert len(discover_courses(page)) == 23
    page.goto(home)
    assert page.locator('.plans a').count() == 15
    assert page.locator('#riverArt animateTransform').count() == 0

    # 从旧书签进入 KV 互动课时，也必须在第一屏看到总览的全部方向。
    course = Path('outputs/kv-cache-ascend.html').resolve().as_uri()
    waypoints = page.locator('.harbor').evaluate_all('els=>els.map(e=>e.href)')
    assert page.locator('.journey').evaluate_all('els=>els.map(e=>e.href)') == waypoints
    order = ['start','primer','model','device','parallel','pooling','architecture']
    assert [url.split('/')[-1] for url in waypoints] == [f'directory-{name}.html' for name in order]
    assert page.locator('.launch a').first.evaluate('el=>el.href') == waypoints[0]
    for width, height in [(320,568),(390,844),(768,900),(1024,768),(1440,850)]:
        page.set_viewport_size({'width':width,'height':height})
        for url, selector in [(home, '.harbor'), (course, '.routeLinks a')]:
            page.goto(url)
            assert page.locator(selector).evaluate_all('els=>els.map(e=>e.href)') == waypoints
            assert page.locator(selector).evaluate_all("""els=>els.every(e=>{
              const r=e.getBoundingClientRect()
              return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
                e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
            })"""), (width, selector)
            assert page.evaluate('document.documentElement.scrollWidth===innerWidth'), (width, selector)
        if width in (390,1440):
            for i,anchor in enumerate(waypoints):
                page.goto(course)
                page.locator('.routeLinks a').nth(i).click()
                page.wait_for_url(anchor)
                assert page.locator('.dir-head h1').is_visible()
    print('两个入口的 7 个方向首屏可见，手机及桌面逐项跳转通过',flush=True)
    page.goto(home)

    # 保证江图上的入口不会互相遮挡，也不会盖住标题或起步按钮。
    for w in [1920,1440,1366,1280,1121,1024,901,900,768,761,760,600,512,510,390,375,350,320]:
        page.set_viewport_size({'width':w, 'height':820})
        issues = page.evaluate("""() => {
          const e = [...document.querySelectorAll('.harbor,.foreword h1,.launch a,.stats')]
          const errors = []
          e.forEach((a,i)=>{
            const x = a.getBoundingClientRect()
            if (x.x<0 || x.right>innerWidth) errors.push(a.textContent)
            for(const b of e.slice(0,i)) {
              const y=b.getBoundingClientRect()
              if(x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top)
                errors.push([a.textContent,b.textContent])
            }
          })
          if(document.documentElement.scrollWidth>innerWidth) errors.push('页面横向溢出')
          return errors
        }""")
        assert not issues, (w, issues)
    print('18 个屏幕宽度下，江图无重叠或横向溢出', flush=True)

    for width in [390,1280]:
        page.set_viewport_size({'width':width,'height':820})
        page.goto(home)
        for i,url in enumerate(waypoints):
            page.goto(home)
            page.locator('.harbor').nth(i).click()
            page.wait_for_url(url)
            assert page.locator('.rail [aria-current]').evaluate('el=>el.href') == url
            assert page.locator('.rail a').evaluate_all('els=>els.map(e=>e.href)') == waypoints
            lessons = page.locator('.lesson').count()
            assert lessons
            page.click('#fold')
            assert not page.locator('.lesson:visible').count()
            assert page.locator('#fold').inner_text()=='展开讲目'
            page.click('#fold')
            assert page.locator('.lesson:visible').count()==lessons
            page.locator('.dir-tabs a[href="#exercises"]').click()
            assert page.locator('#exercises h2').inner_text()=='练习题'
            assert 55 <= page.locator('#exercises h2').bounding_box()['y'] < 650
            page.locator('.dir-tabs a[href="#lessons"]').click()
            page.locator('.practice-link').first.click()
            page.wait_for_selector('.practice[open] form')
            assert 55 <= page.locator('.practice[open]').bounding_box()['y'] <= 110
            page.locator('.practice').evaluate_all('els=>els.forEach(el=>el.open=true)')
            for w in ([320,390,510,760,900] if width == 390 else [901,1024,1280,1440]):
                page.set_viewport_size({'width':w,'height':820})
                assert page.evaluate('document.documentElement.scrollWidth===innerWidth'), (w,url)
                issues = page.evaluate("""()=>Array.from(document.querySelectorAll('.first-read,.first-read *,.book,.dir-tabs .frame,.practice,.practice *'))
                   .filter(e=>e.clientWidth>0 && e.scrollWidth>e.clientWidth+3)
                   .map(e=>[e.className,e.tagName,e.textContent.slice(0,40)])""")
                assert not issues,(w,url,issues[:4])
            page.set_viewport_size({'width':width,'height':820})
        page.goto(home)
        page.click('.launch a[href="#film"]')
        page.click('#film [data-jump="2"]')
        assert page.inner_text('#stepNum')=='3 / 4'
        page.click('#play') if '暂停' in page.inner_text('#play') else None
        page.keyboard.press('/')
        assert page.evaluate("document.activeElement.id") == 'lookup'
        for phrase, anchor in [
            ('G1','#ring-cost'), ('block size','#block'), ('131072','#window-cost'),
            ('EP','deepseek-v41-ep.html'),('MoE','deepseek-v41-moe.html'),
            ('page','#pages'), ('Engram','#weights'),('NPU','deepseek-v41-npu.html'),
            ('ACL Graph','deepseek-v41-graph.html'),('DP1 Dispatch','#keys'),('DP1 AllReduce','#meta'),
            ('DP 空跑','#idle'), ('is_padding','#rows'), ('性能劣化','#idlecost'),
            ('Combine','#slots'), ('DP1 EP','#join'), ('池化 论文','#beyond')
        ]:
            page.fill('#lookup', phrase)
            links=page.locator('#hits a').evaluate_all('as=>as.map(a=>a.getAttribute("href"))')
            assert any(a.endswith(anchor) for a in links), (phrase,links)
            if phrase in {'EP','MoE','page','NPU','Engram','Combine'}:
                assert links[0].endswith(anchor),(phrase,links)
            if phrase=='EP':
                assert not any('architecture' in a for a in links)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.fill('#lookup','未命中的查询')
        assert '没有找到' in page.inner_text('#status')
        page.keyboard.press('Escape')
        assert page.is_visible('#directory')
        page.fill('#lookup','G1')
        page.press('#lookup','Enter')
        page.wait_for_url('**/deepseek-v41-kv.html#ring-cost')
        assert '131,072' in page.inner_text('#ring-cost')
        page.go_back()
        page.wait_for_selector('#hits a')
        assert page.input_value('#lookup') == 'G1'
        page.click('#clearQuery')
        page.fill('#lookup','Engram')
        page.locator('#hits a').first.click()
        page.wait_for_url('**/pooling/index.html#weights')
        page.locator('nav a').first.click()
        page.wait_for_url('**/directory-pooling.html#toc-pooling')
        assert 60 <= page.locator('#toc-pooling').bounding_box()['y'] < 140
        page.goto(home)
        page.fill('#lookup','KV cache')
        page.locator('.harbor[href="directory-parallel.html"]').click()
        page.wait_for_url('**/directory-parallel.html')
        assert page.inner_text('.dir-head h1') == '多卡分工'
        print(width,'目录、折叠、动画、搜索、跨目录跳转与返回通过',flush=True)
    # 检验从讲义回到练习并查阅解析。另一份练习不应被本次提交或清空影响。
    page.goto(home+'#model')
    page.wait_for_url('**/directory-model.html')
    page.click('#toc-kv .readbook')
    page.wait_for_url('**/deepseek-v41-kv.html')
    page.click('#begin')
    page.wait_for_url('**/directory-model.html#quiz-kv')
    quiz = page.locator('#quiz-kv')
    assert quiz.locator('form').is_visible()
    quiz.locator('input').first.check()
    quiz.locator('button[type=submit]').click()
    assert '还有 8 题未选' in quiz.locator('.grade').inner_text()
    assert quiz.locator('.miss:visible').count()==9
    note = quiz.locator('.explain a').first
    target = note.evaluate('e=>e.href')
    note.click()
    page.wait_for_url(target)
    assert page.locator(':target').is_visible()
    page.click('#begin')
    page.wait_for_url('**/directory-model.html#quiz-kv')
    assert quiz.locator('input:checked').count()==1
    assert '还有 8 题未选' in quiz.locator('.grade').inner_text()
    page.click('#quiz-moe summary')
    page.locator('#quiz-moe input').first.check()
    quiz.locator('button[type=reset]').click()
    assert quiz.locator('input:checked').count()==0
    assert page.locator('#quiz-moe input:checked').count()==1
    page.goto(home+'#toc-dp')
    page.wait_for_url('**/directory-parallel.html#toc-dp')
    print('旧书签、练习分组、未答题提示、回看讲义和答题记录通过',flush=True)
    assert not errors, errors
    browser.close()
