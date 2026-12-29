"""断网核对合同案例的推演结果、方向入口和跨系列链接。只读文字和布局尺寸。"""
from itertools import product
from pathlib import Path
from playwright.sync_api import sync_playwright
from series.connections import steps, directions, case_url, links
from series.added import course_path

root = Path("outputs").resolve()
story = (root / case_url).as_uri()
home = (root / "index.html").as_uri()
for key in links:
    doc = (root / course_path(key)).read_text(encoding="utf-8")
    assert doc.count('class="branch-out"') == 1 and case_url+'#'+links[key][0] in doc, key
    assert course_path(key)+'#' in (root / case_url).read_text(encoding="utf-8"), key
assert len(links) == 23
with sync_playwright() as pl:
    browser = pl.chromium.launch(channel="msedge", headless=True)
    page = browser.new_page(viewport={"width":390, "height":844}, reduced_motion="reduce")
    page.context.set_offline(True)
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror",lambda error: errors.append(str(error)))
    for slug, step in directions.items():
        page.goto((root / f"directory-{slug}.html").as_uri())
        page.click("#case-review summary")
        assert page.locator("#case-review details p").is_visible()
        assert page.locator("#case-review a").evaluate("a=>a.href") == story + "#" + step
        assert page.locator(".case-read a").evaluate("a=>a.href") == story + "#" + step
    page.goto(home)
    for term, step in (("All-to-All","exchange"), ("投机解码","speculation"), ("CSA2","history"), ("准确率","evidence")):
        page.fill("#lookup",term)
        assert story+"#"+step in page.locator("#hits a").evaluate_all("list=>list.map(a=>a.href)"),term
    page.fill("#lookup","")
    page.click("#case-study h2 a")
    page.wait_for_url(story)
    assert page.locator("article").count() == len(steps) == 7
    assert "54" in page.inner_text("#caseReceipt")
    for width in (320,390,768,1280):
        page.set_viewport_size({"width":width,"height":844})
        for layer in (20,24,26):
            page.click(f'#caseLayers [value="{layer}"]')
            assert f'L{layer}' in page.inner_text('#caseHistory .selected')
        page.click('#caseStage [value="1"]')
        assert "A乙" in page.inner_text("#caseMotion")
        page.click("#caseStep")
        page.click("#caseStep")
        for layout, pair in ((0,["5","8"]),(1,["5","8"]),(2,["5.5","6.5"])):
            page.click(f'#casePlace [value="{layout}"]')
            assert page.locator('#caseMotion strong').all_text_contents()==pair
            assert ('算 4 份' in page.inner_text('#caseTotals')) == (layout==1)
        page.click('#casePlace [value="0"]')
        page.click('#caseMargin [value="1"]')
        assert "答错" in page.inner_text("#caseReceipt")
        page.click('#caseTarget [value="0"]')
        assert page.get_attribute('#caseMargin [aria-pressed=true]','value') == '0'
        assert not page.evaluate("""() => Array.from(document.querySelectorAll('html,main,.box,.case-bar,.case-strip>div,.case-matrix>*'))
            .filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.innerText.slice(0,28)])"""),width
    # 由屏幕上的有效输出和算式验算，不读取页面的计算函数。
    cases = page.evaluate("""() => {
      const results = [];
      const set = (id,value)=>document.querySelector('#'+id+' [value="'+value+'"]').click();
      const read = id=>document.getElementById(id).innerText;
      for(const t of [0,1]) for(const d of [0,1,2]) for(const k of [1,2,3,4,5]) for(const p of [2,6]) {
        set('caseTarget',t); set('caseDraft',d); set('caseLength',k); set('casePrice',p);
        results.push([read('caseReceipt'), read('caseCheck'), read('caseCost'),
          [...document.querySelectorAll('.case-strip strong')].map(n=>n.textContent).join(''),
          [...document.querySelectorAll('.case-bar b')].map(n=>Number(n.textContent))]);
      }
      return results;
    }""")
    assert len(cases)==60
    for args, result in zip(product(range(2),range(3),range(1,6),(2,6)),cases):
        t,d,k,p = args
        receipt, check, cost, chars, bars = result
        # 两份普通草稿只在地名的第一个字上有分歧，第三份从开头就错。
        longest = 0 if d==2 else (5 if t!=d else 2)
        n = min(k,longest)
        assert chars == ("送到广州港。" if t else "送到苏州港。"),args
        assert ("答错" if t else "答对") in receipt and "本题一致" in receipt,args
        assert f"连续通过 {n} / {k}" in receipt and f"确认 {n+1} 格" in receipt,args
        assert f"排除 {k-n} 个" in check if k>n else "没有要排除" in check,args
        # 从普通生成的 60 中减去省下的轮数，再加草稿和验证的额外开销。
        assert bars == [60]+[60-10*min(i,longest)+4+p*i for i in range(1,6)],args
        assert f"格用 {bars[k]}" in receipt and f"{(1+k)*6} 份路由任务" in cost,args
        assert f"还能用 {7-k} 行" in cost,args
    page.click('#caseCost button[value="2"]')
    assert page.get_attribute('#caseLength [aria-pressed=true]','value') == '2'
    page.click('#casePlay')
    page.wait_for_selector('#caseStage [value="1"][aria-pressed=true]')
    page.click('#casePlay')
    assert page.inner_text("#casePlay") == "继续播放"
    assert not errors, errors
    print('通过 7 个方向、23 组讲义、4 种宽度、专家往返和 60 组草稿验证与计时核算')
    browser.close()
