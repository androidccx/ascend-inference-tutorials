"""逐段检查讲解注释的开关，确保隐藏后的代码仍与原始节选一致。"""
from pathlib import Path
from textwrap import dedent
import json
from playwright.sync_api import sync_playwright
from extend41 import sources, snapshot
from navigation_check import discover_courses

# 区分公开提交与发行版源码，两个来源里可能出现同名节选。
data = json.loads(Path('work/series/excerpts.json').read_text(encoding='utf8'))
expected = {'local-' + key: value[-1] for key, value in data.items()}
for key, (path, start, end, *_) in sources.items():
    # 仓库内的节选可以独立验证。有完整上游文件时，再核对一次来源行号与原文。
    raw = snapshot[key][-1]
    source = Path('work', path)
    if source.is_file():
        lines = source.read_text(encoding='utf8').splitlines()
        assert raw == dedent('\n'.join(lines[start-1:end])), key
    expected['upstream-' + key] = raw

seen = set()
count = 0
with sync_playwright() as pl:
    browser = pl.chromium.launch(channel='msedge', headless=True)
    page = browser.new_page(reduced_motion='reduce')
    page.goto(Path('outputs/index.html').resolve().as_uri())
    pages = [url for _,url in discover_courses(page)]
    for url in pages:
        page.goto(url)
        # 展开折叠区，用 innerText 检查实际可见的文本，包含原有空行和缩进。
        page.eval_on_selector_all('details', 'els=>els.forEach(e=>e.open=true)')
        excerpts = page.eval_on_selector_all('[data-excerpt]', r"""boxes=>boxes.map(box=>{
            const pre=box.querySelector('pre'), button=box.querySelector('.noteToggle')
            const notes=Array.from(pre.querySelectorAll('.guide-note'))
            const before=pre.innerText
            const ready=notes.every(e=>!e.hidden&&/[\u4e00-\u9fff]/.test(e.textContent))
            if(button) button.click()
            const hidden=notes.every(e=>e.hidden&&getComputedStyle(e).display==='none')
            const original=pre.innerText
            if(button) button.click()
            const restored=notes.every(e=>!e.hidden)&&before===pre.innerText
            return [box.dataset.excerpt,original,notes.length,!!button,ready&&hidden&&restored]
        })""")
        if url.endswith('inference-reader.html'):
            assert len(excerpts) == 28
        for key, actual, total, button, toggled in excerpts:
            assert actual == expected[key], (key, repr(actual), repr(expected[key]))
            if key == 'local-usage':
                # 标准 JSON 不能写行内注释，需保留可直接解析的原文。
                assert not total and not button and json.loads(actual)
            else:
                assert total and button and toggled, key
            count += total
            seen.add(key)
    assert seen == set(expected), set(expected) - seen
    print(f'{len(pages)} 个系列，{len(seen)-1} 段代码，{count} 行讲解注释，1 段 JSON。切换前后原文一致。')
    browser.close()
