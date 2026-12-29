"""用本机 HTTP 服务模拟 Pages 的仓库子目录，再从浏览器下载并断网试学。"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copyfile
from tempfile import TemporaryDirectory
from threading import Thread
from zipfile import ZipFile
import re

from playwright.sync_api import sync_playwright

project = 'ascend-inference-tutorials'
online = f'https://androidccx.github.io/{project}/'
package = Path('outputs/ascend-inference-series.zip')


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def try_lesson(page, home, offline):
    """验证两种入口、首页动画、跨目录跳转和 KV 练习批改。"""
    page.goto(home)
    link = page.locator('#edition')
    assert link.is_visible() and page.locator('.journey').count() == 7
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    if offline:
        assert link.get_attribute('href') == online and link.get_attribute('download') is None
    else:
        assert link.evaluate('a => a.href') == home + package.name
        assert link.get_attribute('download') == package.name
    page.click('#film [data-jump="2"]')
    assert page.inner_text('#stepNum') == '3 / 4'
    page.fill('#lookup', 'Engram')
    page.locator('#hits a').first.click()
    page.wait_for_url('**/pooling/index.html#weights')
    page.locator('nav a').first.click()
    page.wait_for_url('**/directory-pooling.html#toc-pooling')
    page.goto(home)
    page.locator('.harbor[href="directory-model.html"]').click()
    page.click('#toc-kv .readbook')
    page.click('#begin')
    quiz = page.locator('#quiz-kv')
    quiz.locator('input').first.check()
    quiz.locator('button[type=submit]').click()
    assert '还有 8 题未选' in quiz.locator('.grade').inner_text()


with TemporaryDirectory(dir='work', prefix='双版本 ') as folder, sync_playwright() as engine:
    root = Path(folder).resolve()
    # 与发布工作流一致，网站直接使用 ZIP 里的内容。
    site = root / 'web' / project
    with ZipFile(package) as archive:
        archive.extractall(site)
    copyfile(package, site / package.name)
    # README 的每个在线入口都必须能定位到已发布文件。
    links = re.findall(r'\]\((' + re.escape(online) + r'[^)]*)\)', Path('README.md').read_text('utf8'))
    assert online in links and online + package.name in links
    for url in links:
        name, _, anchor = url[len(online):].partition('#')
        dest = site / (name or 'index.html')
        assert dest.is_file(), url
        if anchor:
            assert f'id="{anchor}"' in dest.read_text('utf8'), url
    handler = partial(QuietHandler, directory=str(site.parent))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{server.server_port}/{project}/'
        browser = engine.chromium.launch(channel='msedge', headless=True)
        page = browser.new_page(reduced_motion='reduce', accept_downloads=True)
        page.set_default_timeout(7000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        try:
            try_lesson(page, base, False)
            page.goto(base)
            for width in (320, 366, 390, 511, 768, 1280):
                page.set_viewport_size({'width': width, 'height': 840})
                assert page.locator('#edition').is_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
            with page.expect_download() as download:
                page.click('#edition')
            assert download.value.suggested_filename == package.name
            saved = root / package.name
            download.value.save_as(saved)
            assert saved.read_bytes() == package.read_bytes()
        finally:
            server.shutdown()
    # 关闭 HTTP 服务、浏览器断网，确保本地版没有暗中依赖服务器。
    with ZipFile(saved) as copy:
        copy.extractall(root / '离线 学习')
    page.context.set_offline(True)
    page.set_viewport_size({'width': 320, 'height': 680})
    try_lesson(page, (root / '离线 学习/index.html').as_uri(), True)
    assert not errors, errors
    browser.close()
    print(f'通过 {len(links)} 个 README 入口、浏览器下载和断网试学检查')
