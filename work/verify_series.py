from navigation_check import discover_courses
from playwright.sync_api import sync_playwright
from pathlib import Path
from series.catalog import catalog
with sync_playwright() as pl:
 b=pl.chromium.launch(channel='msedge',headless=True)
 t=b.new_page(viewport={'width':1280,'height':880},reduced_motion='reduce')
 t.set_default_timeout(2500)
 errors=[]
 t.on('pageerror',lambda err:errors.append(str(err)))
 url=Path('outputs/index.html').resolve().as_uri()
 t.goto(url)
 keys,pages=zip(*discover_courses(t))
 assert len(set(pages))==len(catalog)==23
 for page,key in zip(pages,keys):
    t.goto(page)
    print(key,t.title(),t.locator('article').count()-1,errors,flush=True)
    # 每讲标题之后先解释原理。只读正文的初学者不必逐个收起代码。
    assert t.evaluate("[...document.querySelectorAll('article:not(#review)')].every(a=>a.querySelector('h2').nextElementSibling.matches('p.principle'))"),key
    assert t.locator('.excerpt').count()>0
    for visible in (False, True, False):
        if visible or t.locator('#sourceSwitch').get_attribute('aria-expanded')=='true':
            t.click('#sourceSwitch')
        assert t.locator('.excerpt:visible').count()==(t.locator('.excerpt').count() if visible else 0),key
    assert t.locator('form#quiz,.practice').count()==0,errors
    assert t.locator('nav a').first.get_attribute('href').endswith('.html#toc-'+key)
    assert t.locator('#begin').get_attribute('href').endswith('.html#quiz-'+key)
    assert t.evaluate("Array.from(document.querySelectorAll('a[href^=\"#\"]')).every(x=>document.getElementById(x.hash.slice(1)))"),t.eval_on_selector_all('a','els=>els.filter(a=>a.hash&&!document.getElementById(a.hash.slice(1))).map(a=>a.hash)')
    assert t.evaluate("Array.from(document.querySelectorAll('[data-src]')).every(x=>x.href.startsWith('https://'))")
    assert not errors
    t.locator('#film').scroll_into_view_if_needed()
    for step in range(4):
        if step:t.click('#next')
        assert t.inner_text('#stepNum')==f'{step+1} / 4'
        assert t.inner_text('#scene').strip()
    t.click('#prev')
    t.click('#next')
    t.click('#play')
    t.wait_for_timeout(120)
    t.click('#play')
    assert t.inner_text('#stepNum')=='1 / 4'
    if key=='forward':
        assert '主干还在等' in t.inner_text('#traceOut')
        t.click('#traceNext')
        assert '路由' in t.inner_text('#traceOut li:last-child')
        assert t.locator('#traceOut li').count()==4
        t.click('#traceBack')
        assert t.locator('#traceOut li').count()==2
        for i in range(9):
            t.click(f'#tracePick button[value="{i}"]')
            assert f'第 {i+1} / 9 步' in t.inner_text('#traceOut')
            assert t.is_disabled('#traceBack')==(i==0)
            assert t.is_disabled('#traceNext')==(i==8)
    if key=='dp':
        # 分别切换本地输入和远端专家，核对发送掩码与收到的真实任务是否相互独立。
        for local in (1,0):
            t.click(f'#rowLocal button[value="{local}"]')
            for cross in (0,1):
                t.click(f'#rowExpert button[value="{cross}"]')
                assert t.locator('#rowExpert [aria-pressed=true]').get_attribute('value')==str(cross)
                out=t.inner_text('#rowOut')
                assert f'is_padding = {1-local}' in out and f'x_active_mask = {local}' in out
                assert f'卡 1 收到 {6*local+cross} 份' in out
                assert f'{6-cross} ＋ {6*local+cross} ＝ {6+6*local} 份' in out
        # 两种到达顺序的落点一致。只交换数据、不带走索引时，计数不变但结果出错。
        for order in (0,1):
            t.click(f'#returnOrder button[value="{order}"]')
            for swap in (0,1):
                t.click(f'#returnPair button[value="{swap}"]')
                records=t.locator('#returnOut .landingLog div').all_text_contents()
                assert len(records)==2
                assert '(0, 0, 5)　→　DP0 的 5 号格' in records[order]
                assert '(0, 1, 1)　→　DP0 的 7 号格' in records[1-order]
                assert t.locator('#returnOut .slotCells em').all_text_contents()==(['收到 4','收到 1'] if swap else ['收到 1','收到 4'])
                assert t.locator('#returnOut .total').all_text_contents()==(['2.30','1.75'] if swap else ['2.12','2.50'])
    if key=='kv':
        for i,table in enumerate(((7,19),(9,4))):
            t.click(f'#addressReq button[value="{i}"]')
            for token in (128,129,130):
                t.click(f'#addressToken button[value="{token}"]')
                block,row=divmod(token-1,128)
                assert f'{table[block]*131072+row*1024:,} B' in t.inner_text('#addressOut')
        assert t.locator('#reels a').count()==5
        assert t.inner_text('#cost')=='540,928'
        assert t.inner_text('#capacity')=='1,984'
        for end,blocks in [(128,12),(129,23),(255,23),(256,13),(257,24)]:
            t.fill('#len',str(end))
            assert t.inner_text('#need')==str(blocks)
        t.fill('#len','129')
        assert t.inner_text('#need')=='23'
        t.click('#layers button[value="26"]')
        assert 'L20' in t.inner_text('#trace')
        # 验证自愿练习。空白能看推导，错一题可单独修正。
        t.locator('#adapt details').evaluate_all('items=>items.forEach(x=>x.open=true)')
        assert t.locator('#adapt .excerpt').count()==4
        t.click('#transfer button[type=submit]')
        assert '10 项未填' in t.inner_text('#labScore')
        for j,n in enumerate([1,2,0,1,'262,144',2097152,256,2,1153,1]):
            if j in (0,1,2,9):
                t.select_option(f'#ans{j}',str(n))
            else:
                t.fill(f'#ans{j}',str(n))
        t.click('#transfer button[type=submit]')
        assert '9 / 10' in t.inner_text('#labScore')
        t.fill('#ans8','1152')
        t.click('#transfer button[type=submit]')
        assert '10 / 10' in t.inner_text('#labScore')
        for width in [1280,390,320]:
            t.set_viewport_size({'width':width,'height':800})
            assert t.evaluate('document.documentElement.scrollWidth')==width
            assert t.evaluate('Array.from(document.querySelectorAll("#transfer input,#transfer select")).every(e=>e.getBoundingClientRect().right<=innerWidth)')
        t.click('#transfer button[type=reset]')
        assert not t.inner_text('#labScore') and t.input_value('#ans8')==''
        t.set_viewport_size({'width':1280,'height':880})
    if key=='bridge':
        assert t.locator('#reels a').count()==7
        assert t.locator('.excerpt').count()==52
        assert t.locator('#reels a').evaluate_all("xs=>xs.every(x=>document.querySelector(x.hash).matches('.cinema'))")
        # 同一份名单作用在两个组。保留空字符串和未设置的区别。
        for i,total in enumerate([5,1,1,2,0]):
            t.click(f'#pluginPresets button[value="{i}"]')
            report=t.inner_text('#allowReport')
            assert f'入选 {total} / 5' in report
            assert ('NPUPlatform' in report)==(i in [0,1,3])
            assert ('模型登记入口入选' in report)==(i in [0,2,3])
        t.fill('#allowInput','ascend, ascend_model')
        report=t.inner_text('#allowReport')
        assert '入选 1 / 5' in report and '空格' in report
        t.fill('#allowInput','<em>ascend</em>,ascend_model_loader,ascend_model_loader')
        assert '入选 1 / 5' in t.inner_text('#allowReport') and not t.locator('#allowReport em').count()
        t.fill('#allowInput','')
        assert t.locator('#pluginPresets [aria-pressed=true]').inner_text()=='空字符串'
        t.click('#pluginPresets button[value="0"]')
        assert '入选 5 / 5' in t.inner_text('#allowReport')
        for limit in [0,1]:
            t.click(f'#limitCase button[value="{limit}"]')
            for enabled in [1,0]:
                t.click(f'#enabledCase button[value="{enabled}"]')
                report=t.inner_text('#branchReport')
                assert ('WithClamp' in report)==bool(limit)
                assert ('forward_native' in report)==(not enabled)
                assert ('torch_npu.npu_swiglu' in report)==bool(enabled and not limit)
                assert ('DeviceOperator.clipped_swiglu' in report)==bool(enabled and limit)
        for i,anchor in enumerate(['discovery','registry','workers','dispatch','roundtrip']):
            t.click(f'#symptomCase button[value="{i}"]')
            assert t.get_attribute('#debugReport a','href')=='#'+anchor
        # 展开全部源码，检查窄屏下的长模块名和输入框。
        t.locator('details').evaluate_all('xs=>xs.forEach(x=>x.open=true)')
        assert t.eval_on_selector_all('pre:not(.excerpt pre)','els=>els.some(e=>e.innerText.startsWith("{")&&JSON.parse(e.innerText).architectures[0]==="DeepseekV41ForCausalLM")')
        for w in [390,320,1280]:
            t.set_viewport_size({'width':w,'height':880})
            assert t.evaluate('document.documentElement.scrollWidth')==w
            assert t.locator('#allowInput').evaluate('el=>el.getBoundingClientRect().right<=innerWidth')
        t.locator('details').evaluate_all('xs=>xs.forEach(x=>x.open=false)')
    if key=='reader':
        assert t.locator('#reels a').count()==12
        assert t.locator('.excerpt').count()==28
        assert t.locator('#reels a').evaluate_all("xs=>xs.every(x=>document.querySelector(x.hash).matches('.cinema'))")
        t.click('#whichFile button[value="3"]')
        assert 'weight_map' in t.inner_text('#fileTip')
        assert 'L39' in t.inner_text('#modelReport') and '32,768' in t.inner_text('#modelReport')
        # 检查粘贴的陌生配置、缺少头宽、错误 JSON 和纯文本输出。
        for raw,phrase in [('[]','JSON 对象'),('{','JSON 格式'),('{"num_hidden_layers":4}','L3'),('{"text_config":{"num_attention_heads":6,"head_dim":64}}','384'),('{"hidden_size":8}','待确认'),('{"architectures":["<b>example</b>"]}','<b>example</b>')]:
            t.fill('#modelJson',raw)
            t.click('#analyze')
            assert phrase in t.inner_text('#modelReport')
            assert not t.locator('#modelReport b').count()
        t.click('#restoreModel')
        assert '5,120' in t.inner_text('#modelReport')
        # 读回本地下载的笔记，检查中文与换行、模型字段和待验证项。
        with t.expect_download() as result:
            t.click('#saveNotes')
        note=result.value.path().read_text(encoding='utf-8-sig')
        assert 'DeepseekV41ForCausalLM' in note and '误差容限' in note and 'L39' in note
        t.fill('#modelJson','{')
        assert t.is_disabled('#saveNotes')
        t.click('#restoreModel')
        for i,n in enumerate([5,8,14,17]):
            t.click(f'#dotChoices button[value="{i}"]')
            assert t.locator('#dotExplain .active').count()==7
            assert f'= {n}' in t.inner_text('#dotExplain')
        for p,n in [(1,2.5),(2,5),(4,10)]:
            t.click(f'#precision button[value="{p}"]')
            assert f'{n} MiB' in t.inner_text('#weightOut')
        for p,n in [(1,'131,072'),(2,'65,536'),(4,'65,536')]:
            t.click(f'#tpPick button[value="{p}"]')
            assert f'{n} B / 卡' in t.inner_text('#kvMath')
        t.click('#caseForm [type=submit]')
        assert '8 项未填' in t.inner_text('#caseScore')
        for i,n in enumerate(['GQA',3,384,128,512,2,'524,289','可评估复用，仍要实测']):
            if i in (0,7):t.select_option(f'#case{i}',str(n))
            else:t.fill(f'#case{i}',str(n))
        t.click('#caseForm [type=submit]')
        assert '7 / 8' in t.inner_text('#caseScore')
        t.fill('#case6','524,288')
        t.click('#caseForm [type=submit]')
        assert '8 / 8' in t.inner_text('#caseScore')
        t.click('#caseForm [type=reset]')
        assert not t.inner_text('#caseScore') and not t.input_value('#case6')
    if key=='arch':
        t.click('#clues button[value="2"]')
        assert '目标缓冲区' in t.inner_text('#proof')
        # 三种视图的有效字节相同。额外检查拆开后的分量，避免只有合计数正确。
        for mode,shape in enumerate(['[2, 128, 576]', '[2, 128, 1, 576]', '[2, 128, 1, 64]']):
            t.click(f'#layoutMode button[value="{mode}"]')
            result=t.inner_text('#layoutOut')
            assert shape in result and '合计 294,912 B' in result
        assert '262,144 B' in result and '32,768 B' in result
        assert t.locator('.excerpt').count()>=8
    if key=='pooling':
        for local in (0,128,256,384):
            t.click(f'#localN button[value="{local}"]')
            for ext in (0,128,384,512):
                t.click(f'#outerN button[value="{ext}"]')
                want=f'本地 {local} ＋ 读池 {max(0,ext-local)} ＋ 新算 {513-max(ext,local)} = 513'
                assert want in t.inner_text('#poolResult')
        t.click('#linkMs button[value="10"]')
        assert '延后 3 ms' in t.inner_text('#trade')
        # 快照只能在公共前缀内选择。随着 KV 头数减少，保存隐藏值的相对收益会反转。
        for end in (512,768,0):
            t.click(f'#resumePick button[value="{end}"]')
            assert f'跳过 {end} 个，重放 {768-end} 个' in t.inner_text('#resumeOut')
        for heads,expected in ((32,'少8 KiB'),(16,'一样大'),(8,'多4 KiB')):
            t.click(f'#headPick button[value="{heads}"]')
            assert expected in t.inner_text('#headOut')
        for step,expected in enumerate(('TCP','通知读者','960 字节','BF16')):
            t.click(f'#lookupPick button[value="{step}"]')
            assert expected in t.inner_text('#lookupOut')
    if key=='embed':
        for i,item in enumerate(['A [1, 2]','A [5, 6]','A [3, 4]','[4.5, 3]']):
            t.click(f'#methodPick button[value="{i}"]')
            assert item in t.inner_text('#vectorsOut')
    if key=='tp':
        for i,amount in enumerate([30,32,34]):
            t.click(f'#bias button[value="{i}"]')
            assert f'合并得到 {amount}' in t.inner_text('#partials')
    if key=='apc':
        for i,count in [(1,0),(5,4),(6,4),(9,8),(14,12)]:
            t.click(f'#changed button[value="{i}"]')
            assert f'复用 {count} 个' in t.inner_text('#prefixCount')
    if key=='pd':
        for i,item in [(1000,'慢 8 ms'),(1500,'持平'),(2000,'快 4 ms')]:
            t.click(f'#band button[value="{i}"]')
            assert item in t.inner_text('#pdCost')
    if key=='schedule':
        assert 'B 预填 7' in t.inner_text('#dispatchOut')
        t.click('#chunked button[value="0"]')
        assert 'B 预填 0' in t.inner_text('#dispatchOut')
        t.click('#slots button[value="12"]')
        assert 'B 预填 10' in t.inner_text('#dispatchOut')
    if key=='sample':
        assert '选出「灰」' in t.inner_text('#dist')
        t.click('#temps button[value="0.5"]')
        assert '选出「蓝」' in t.inner_text('#dist')
        t.click('#topCount button[value="1"]')
        assert '100.0%' in t.inner_text('#dist')
    if key=='metrics':
        for i,item in enumerate(['TPOT 20 ms','TTFT 140 ms','最长停顿 50 ms','不可计算']):
            t.click(f'#ticks button[value="{i}"]')
            assert item in t.inner_text('#clockOut')
    if key=='ep':
        t.click('#epSizes button[value="2"]')
        assert '192～383' in t.inner_text('#epMap') and '命中 383' in t.inner_text('#epMap')
        t.click('#epSizes button[value="16"]')
        assert '24' in t.inner_text('#epMap')
    if key=='eplb':
        t.click('#balance button[value="1"]')
        assert '100 次' in t.inner_text('#loads p')
        t.click('#traffic button[value="1"]')
        assert '150 次' in t.inner_text('#loads p')
    if key=='pp':
        assert t.input_value('#batches')=='3' and '75%' in t.inner_text('#timetable')
        t.select_option('#stages','4')
        t.select_option('#batches','6')
        assert t.locator('.schedule span[class]').count()==24
    if key=='moe':
        # 同一个字换了前文，入选专家和加权结果都应跟着变。
        for i,total,selected in [(1,'4.4','乙丙'),(0,'3.2','甲乙')]:
            t.click(f'#contextPick button[value="{i}"]')
            assert t.inner_text('#miniMixture .formula b')==total
            assert ''.join(s[3] for s in t.locator('#miniMixture .worked b').all_text_contents())==selected
        t.click('#experts button[value="3"]')
        assert t.inner_text('.terms .picked')=='0.48'
    if key=='dspark':
        for i,n,label in [(1,5,'目标模型验证 1 轮'),(0,3,'目标模型生成 3 轮')]:
            t.click(f'#compareDecode button[value="{i}"]')
            assert t.locator('#prefixView tbody tr').count()==n
            assert label in t.inner_text('#prefixView')
        t.click('#guess button[value="5"]')
        assert '6 个新 token' in t.inner_text('#verdict')
    # 切换边界条件，核对公式和结果，避免页面只显示初始值。
    if key=='graph':
        for size,expected in [(3,'4 行图 · 补 1 行'),(5,'8 行图 · 补 3 行'),(9,'图外执行'),(0,'图外执行')]:
            t.click(f'#graphSizes button[value="{size}"]')
            assert expected in t.inner_text('#graphAnswer')
    if key=='op':
        for mode,expected in [(2,'[0, 0, 0, 0]'),(3,'[2.4, 1.6, 0, 0]')]:
            t.click(f'#normModes button[value="{mode}"]')
            assert expected in t.inner_text('#normOut .formula')
    if key=='fusion':
        for size in [8,1024,8192]:
            t.click(f'#fuseSizes button[value="{size}"]')
            assert f'少读写 {size*4:,} 字节' in t.inner_text('#fuseOut')
    if key=='npu':
        for j,value in enumerate([23,8,24,9]):
            t.click(f'#matrix button[value="{j}"]')
            assert f'= {value}' in t.inner_text('#dotResult .formula')
            assert t.locator('#matrix .lit').count()==4
        t.click('#gmmCases button[value="1"]')
        assert '累计结束位置 [2, 2, 5]' in t.inner_text('#gmmOut')
        for rows,avg in [(1,5254144),(8,666624),(32,175104),(128,52224)]:
            t.click(f'#reuseRows button[value="{rows}"]')
            assert f'每行平均读写 {avg:,} 字节' in t.inner_text('#reuseOut')
    for w in [1440,768,390,320]:
        t.set_viewport_size({'width':w,'height':800})
        assert t.evaluate('document.documentElement.scrollWidth')==w
        issues=t.evaluate("""Array.from(document.querySelectorAll('main *,header .wide')).filter(x=>x instanceof HTMLElement && x.clientWidth && x.scrollWidth>x.clientWidth+2 && x.className!=='table').map(x=>x.id||x.tagName).slice(0,5)""")
        if issues:print(w,issues)
    t.set_viewport_size({'width':1280,'height':880})
    t.click('#begin')
    quiz=t.locator('#quiz-'+key)
    quiz.locator('form').wait_for(state='visible')
    quiz.locator('[type=submit]').click()
    answers={'forward':[1,0,2,1,2],'dp':[0,2,1,2,0,1,0,2,1,2,0,1],'bridge':[1,0,2,1,0,2,1,2,0],'reader':[1,1,2,2,0,0,1,2,0,1,2,0],'schedule':[1,2,0],'sample':[2,0,1],'metrics':[1,0,2],'tp':[1,2,0],'arch':[1,0,2,1],'pd':[1,0,2],'apc':[0,2,1],'pooling':[1,0,2,1],'embed':[0,1,2],'kv':[1,0,2,1,2,1,0,2,1],'eplb':[0,1,2,0],'ep':[2,0,1],'pp':[1,2,0],'moe':[1,2,0],'dspark':[2,1,0,2],'graph':[2,1,2,0],'op':[1,1,0,2],'fusion':[0,2,1,0],'npu':[1,0,1,2]}[key]
    for i,n in enumerate(answers):
        quiz.locator(f'input[name=q{i}][value="{n}"]').check()
    quiz.locator('[type=submit]').click()
    assert quiz.locator('.ok').count()==len(answers),quiz.locator('.grade').inner_text()
    assert t.evaluate("Array.from(document.querySelectorAll('a[href^=\"#\"]')).every(x=>document.getElementById(x.hash.slice(1)))")
    quiz.locator('[type=reset]').click()
    assert not t.locator('input:checked').count(), t.locator('input:checked').evaluate_all('els=>els.map(e=>[e.form.dataset.series,e.name])')
    assert t.evaluate('key=>sessionStorage.getItem("ascend-practice-1-"+key)',key) is None
    t.set_viewport_size({'width':1280,'height':880})
    assert not errors,errors
 t.emulate_media(reduced_motion='no-preference')
 t.goto(pages[1])
 t.locator('#film').scroll_into_view_if_needed()
 t.wait_for_function("document.getElementById('stepNum').innerText.startsWith('2')",timeout=6500)
 t.click('#play')
 print('autoplay and pause',t.inner_text('#play'),errors)
 assert not errors
 b.close()
