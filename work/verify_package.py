"""把资料包解压到含中文和空格的临时路径，断网验证各级入口都能往返。"""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from series.pathways import first_reads, routes
from playwright.sync_api import sync_playwright

with TemporaryDirectory(prefix="推理 学习包 ",dir="work") as folder, sync_playwright() as pl:
    with ZipFile("outputs/ascend-inference-series.zip") as archive:
        archive.extractall(folder)
    home = (Path(folder).resolve()/"index.html").as_uri()
    browser = pl.chromium.launch(channel="msedge", headless=True)
    page = browser.new_page(viewport={"width":390,"height":844},reduced_motion="reduce")
    page.context.set_offline(True)
    errors = []
    page.on("pageerror",lambda exc:errors.append(str(exc)))
    page.set_default_timeout(4000)
    page.goto(home)
    dirs = page.locator(".journey").evaluate_all("els=>els.map(e=>e.href)")
    assert len(dirs)==7
    total = 0
    for i,url in enumerate(dirs):
        page.goto(home)
        page.locator(".journey").nth(i).click()
        page.wait_for_url(url)
        name = page.inner_text(".dir-head h1")
        # 模拟初学者沿推荐路线逐讲阅读，最后回到本方向查看学习目标。
        picks = page.locator(".picks a").evaluate_all("links=>links.map(a=>a.href)")
        # 按每个方向实际的推荐顺序核对，漏掉任何一讲都会报错。
        expected = first_reads[routes[i][0]][0]
        assert [p.split("#")[-1] for p in picks] == [chapter for _, chapter in expected]
        page.locator(".picks a").first.click()
        for selected in picks:
            page.wait_for_url(selected)
            page.locator("article:target .guide-next a").click()
        page.wait_for_url(url+"#first-read")
        assert page.locator("#first-read:target").is_visible()
        # 从最后一讲回目录，确保口头复盘可以先思考再揭晓。
        answer = page.locator("#first-read .retell p")
        assert answer.is_hidden()
        page.locator("#first-read .retell summary").click()
        assert answer.is_visible() and len(answer.inner_text())>40
        assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
        books = page.locator(".volume").evaluate_all("links=>links.map(a=>[a.dataset.key,a.href])")
        for j,(key,lesson) in enumerate(books):
            page.locator("#toc-"+key+" .readbook").click()
            page.wait_for_url(lesson)
            assert page.locator(".crumb .home").evaluate("a=>a.href")==home
            back = page.locator(".crumb a").last
            assert back.inner_text()==name
            for selector in (".entries a:last-child","nav a:last-child","#begin"):
                assert page.locator(selector).evaluate("a=>a.href")==url+"#quiz-"+key
            # 同方向接着学下一课，跨方向先看新目录，最后一课回到首页。
            if j+1<len(books):
                onward = books[j+1][1]
            else:
                onward = dirs[i+1] if i+1<len(dirs) else home
            assert page.locator(".onward").evaluate("a=>a.href")==onward
            assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
            back.click()
            page.wait_for_url(url+"#toc-"+key)
            assert page.locator("#toc-"+key+":target").is_visible()
            total+=1
        print(name,len(books),"个系列往返通过",flush=True)
    assert not errors,errors
    assert total==23
    browser.close()
