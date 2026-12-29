"""从实际讲义生成离线总览。每一讲的入口和问题都取自正文。"""
from html import escape, unescape
import re
from .foundations import foundation_section, home_index
from .pathways import first_reads, retelling
from .connections import steps, case_url, directions, case_link, challenge

# 讲义页的顶部导航字数很短，总览多给一点上下文，让读者能跨系列选课。
# 每项用 | 分隔仅用于检索的别名。用锚点做键，调整讲课顺序不会让链接串行。
topics = {
    'reader': {
        'files':'语言模型怎样处理文字|模型目录 权重分片 safetensors tokenizer',
        'config':'读懂 config.json|模型结构 配置 层数',
        'entry':'从架构名找模型类|architectures DeepseekV41ForCausalLM',
        'token':'从 token 到词表分数|embedding logits',
        'decoder':'拆开一层 Decoder|Transformer Attention FFN',
        'shape':'算张量形状|shape hidden_size 矩阵',
        'attention':'辨认注意力结构|Attention MHA GQA MLA KV头',
        'experts':'384 个专家怎样选 6 个|MoE topk',
        'weights':'估算权重大小|显存 dtype 量化',
        'strategy':'估算 KV 与并行开销|缓存 TP',
        'porting':'列出昇腾适配项|新模型 NPU',
        'practice':'独立分析一份配置|新模型 实战',
    },
    'bridge': {
        'discovery':'为什么需要昇腾插件|发现 plugin entry_points',
        'platform':'选中 NPU 平台|AscendPlatform',
        'registry':'注册与选择模型类|ModelRegistry 架构名',
        'workers':'创建 NPUWorker|worker_class',
        'roundtrip':'跟一次推理循环|EngineCore Scheduler ModelRunner',
        'dispatch':'从 SiluAndMul 到算子|算子替换',
        'diagnose':'排查接入问题|排错 插件',
    },
    'schedule': {'budget':'分配 token 预算|调度 prefill decode','join':'为什么请求会等|显存 KV block','runner':'交给 ModelRunner|执行器'},
    'sample': {'scores':'从 logits 到概率|softmax','temp':'温度与候选筛选|temperature top_k top_p','draw':'随机抽样与复现|采样源码'},
    'metrics': {'clock':'测量首字延迟 TTFT|首包 时间线','average':'计算输出间隔 TPOT|ITL','trial':'设计性能对照实验|缓存 压测'},
    'forward': {'owner':'前向计算做了什么|谁实现了 forward 模型厂家 DeepseekV41ForCausalLM forword','nest':'Attention 和 MoE 的顺序|调用栈','route':'路由与跨卡传输|dispatch EP','output':'从专家输出到下一个词|采样 logits'},
    'kv': {'read':'找出要保留的状态|注意力 前文','layer':'跨层复用 KV|L26 L20 共享','block':'选择 block_size|块长 窗口 跨块','groups':'定义缓存组 group|分组 page_size_bytes','pages':'计算页数与池容量|page num_blocks 显存','code':'追踪缓存读写源码|V4.1 slot_mapping 块表','adapt':'新模型适配步骤|接入 vLLM-Ascend','lab':'八层模型练习|实战'},
    'moe': {'moe':'MoE 是什么，为什么要选专家|路由 topk','weights':'合并六份贡献|权重 加权','router':'验证每行选几位专家|路由器 gate experts'},
    'dspark': {'dspark':'DSpark 怎样一次验证多个词|草稿模型 推测解码 投机解码 draft speculative decoding','acceptance':'目标模型验证|接受率','draftcode':'草稿怎样利用前文|草稿模型源码','budget':'估算额外显存和收益'},
    'tp': {'split':'矩阵按行或按列切分|行并行 列并行','combine':'拼接还是相加|集合通信 AllGather AllReduce','compare':'验证只加一次|偏置'},
    'ep': {'ep':'从专家编号找卡|rank','dispatch':'Dispatch 与 Combine 往返|分发 合并 AllToAll','rank':'计算本卡专家范围|rank'},
    'dp': {
        'wave':'DP 怎样分请求，何时需要同步|DP0 如何唤醒 DP1 同步 请求 感知',
        'meta':'交换各卡的行数|集合通信 AllReduce 元数据 DP0 DP1',
        'join':'一行特征怎样跨卡|DP1 EP E383',
        'receipt':'专家实际收到哪些行|E383 DP1 Dispatch',
        'idle':'DP 空跑怎样触发|DP1 没有本地请求 Dummy Forward execute_dummy_batch is_idle_dp',
        'rows':'怎样分清占位行和真实行|DP1 掩码 is_padding x_active_mask MC2 E383',
        'idlecost':'空跑什么时候会拖慢推理|DP 空跑 性能劣化 延迟 等待 关键路径 吞吐 TTFT ITL Dummy Forward',
        'keys':'Dispatch 保留哪些信息|分发 来源 DP0 DP1 token',
        'slots':'Combine 怎样回到原位|合并 归位 回传 DP0 DP1 token',
    },
    'eplb': {'eplb':'发现负载不均|热点','move':'调整专家布局|重排','copies':'复制热门专家|冗余','sampling':'流量变化与专家重排|源码 采样'},
    'pp': {'pp':'按层拆模型|rank','schedule':'看懂流水线时间表|气泡','boundary':'从 make_layers 找边界','check':'检查跨层依赖'},
    'npu': {'inside':'数据在卡上怎样流动|HBM Cube Vector 搬运','gemm':'GEMM 矩阵乘法|matmul','gmm':'GMM 分组矩阵乘法|GRMM grouped matmul','npucheck':'定位计算和搬运瓶颈|带宽'},
    'op': {'oneline':'认识 RMSNorm|归一化','numbers':'手算一行归一化','optrace':'从模型追到昇腾实现|源码','opcheck':'核实新模型能否复用'},
    'fusion': {'whyfuse':'中间结果去了哪里','traffic':'计算省下的读写量|带宽','branches':'检查融合接口的限制|源码','bench':'对照精度和速度|性能'},
    'graph': {'record':'捕获与重放|capture replay ACLGraph','buckets':'选择批次大小|分桶 补齐 padding','replay':'检查重放输入|地址','graphcheck':'验证精度与收益|排错'},
    'arch': {'surface':'读懂接口返回值|API','stack':'对照推理服务各层|vLLM-Ascend','events':'区分索引和缓存数据|KV 事件','execute':'从请求追到 NPU','layouts':'比较 KV 布局|缓存','verify':'设计架构对照实验'},
    'pd': {'split':'两台机器交接什么|prefill decode P/D 分离','ids':'映射两端的块编号|KV 传输','time':'比较排队与传输耗时'},
    'apc': {'chain':'前缀为什么要完全相同|APC','limit':'整块命中的边界|block_size','check':'验证缓存复用'},
    'pooling': {'share':'跨机复用前文|KV Connector','keys':'核对共享条件|分片','count':'计算新增命中量|调度器','io':'从查找到读回|Mooncake Connector','profit':'估算传输收益|V4.1','beyond':'除了 KV 还能存什么|Attention 论文 推理池化','states':'复用计算结果|论文 Mamba 递归状态 快照','weights':'共享模型参数与 Engram|论文 Engram 条件记忆 HIXL 查表'},
    'embed': {'vectors':'从多行到句向量|检索','method':'首行、末行与均值|CLS LAST MEAN','output':'从哪里返回向量|pooler'},
}

# 这些是某一讲里的小节，保留直达入口，但不重复计算讲数。
sections = {
    'moe': [('megagate','MegaGate · 从输入到专家分发','mega_gate bf16_mega_gate hidden_states gate_weight Top6 路由打分')],
    'kv': [('window-cost','窗口组的 131,072 B','窗口缓存 128 1024 字节'),
           ('ring-cost','G1 环形状态怎么算','131072 B 环形缓冲区'),
           ('address','谁决定 KV 块的物理位置','block 物理分布 布局 映射')],
    'pooling': [('visionReuse','多模态复用','视觉 编码器 扫描件 论文'),
                ('hiddenReuse','隐藏状态','HCache 论文'),
                ('expertPool','专家权重','MoE 论文'),
                ('adapterPool','LoRA 适配器','基座 论文'),
                ('coldStart','模型冷启动','权重加载 论文')],
}

# 尚未独立成课的题目只链接到已经讲过的相关章节。
planned = [
    ('基础原理与适配', [
        ('Attention 专题','reader','attention'), ('量化技术','reader','weights'),
        ('集合通信','tp','combine'), ('显存管理','kv','pages'),
        ('新模型完整适配实战','kv','adapt'), ('性能分析实战','metrics','trial')]),
    ('并行与服务', [
        ('调度器进阶','schedule','budget'), ('通信计算重叠','pp','schedule'),
        ('权重加载','reader','files'), ('精度问题定位','fusion','bench'),
        ('分布式组网','ep','rank'), ('推理服务工程','arch','stack')]),
    ('开发与排障', [
        ('自定义算子开发','op','optrace'), ('长上下文推理','kv','block'),
        ('推理故障排查','bridge','diagnose')]),
]

def quiz_panel(k, label, questions, href):
    """在所属方向生成练习，反馈中的链接直接返回题目所依据的那一讲。"""
    fields = []
    for i, (q, opts, correct, reason, anchor) in enumerate(questions):
        assert 0 <= correct < len(opts)
        choices = ''.join(f'<label><input type="radio" name="q{i}" value="{j}"> {escape(opt)}</label>'
                          for j,opt in enumerate(opts))
        fields.append(f'''<fieldset data-correct="{correct}"><legend>{i+1}　{escape(q)}</legend>{choices}
<p hidden class="explain"><b></b><span>{escape(reason)}</span> <a href="{href}#{anchor}">回看讲义 ↗</a></p></fieldset>''')
    conditions = '<p>沿用非打包主干示例，B = 128、W = 128。</p>' if k=='kv' else ''
    return f'''<details id="quiz-{k}" class="practice">
<summary><span>{label}</span><small>{len(fields)} 题</small><em>开始练习</em></summary>
<form data-series="{k}">{conditions}{''.join(fields)}
<div class="grade-actions"><button class="action" type="submit">检查答案</button><button type="reset">清空重做</button>
<a href="{href}">打开讲义 ↗</a></div>
<div class="grade" role="status" tabindex="-1"></div></form></details>'''


def first_link(key, anchor, path):
    """初读路线与详细目录使用同一个讲名，改标题时两处会一起更新。"""
    caption = escape(topics[key][anchor].split('|')[0])
    return f'<a href="{path(key)}#{anchor}">{caption}</a>'


def guide_lessons(body, key, group, path):
    """在选读的每一讲末尾接上下一讲，其余正文仍可按原顺序阅读。"""
    picks = first_reads[group][0]
    for pos, (course, anchor) in enumerate(picks, 1):
        if course != key:
            continue
        link = (first_link(*picks[pos], path) if pos < len(picks)
                else f'<a href="directory-{group}.html#first-read">回到目录，看看学会了什么</a>')
        hint = f'<div class="guide-next"><span>初读 {pos} / {len(picks)}</span>{link} →</div>'
        end = body.index('</article>', body.index(f'<article id="{anchor}">'))
        body = body[:end] + hint + body[end:]
    return body


def render_atlas(routes, catalog, chapters, quizzes, path, film, film_count, player):
    """首页只展示方向。子目录提供分讲入口和本方向所有练习。"""
    import json
    pins, overview, future, index, directories, redirects = [], [], [], [], {}, {}
    theory_index = []
    total = sum(len(items) for items, body in chapters.values())
    pending = sum(len(items) for _, items in planned)
    number = 0
    assert topics.keys() == chapters.keys() == quizzes.keys()
    for i, (anchor, short, title, intro, keys) in enumerate(routes, 1):
        url = f'directory-{anchor}.html'
        redirects[anchor] = url
        pins.append(f'<a class="harbor h{i}" href="{url}"><i>{i:02}</i>{short}</a>')
        books, papers = [], []
        n = sum(len(chapters[k][0]) for k in keys)
        count = sum(len(quizzes[k]) for k in keys)
        summary = '　·　'.join(catalog[k][1] if catalog[k][0].startswith('系列') else catalog[k][0] for k in keys)
        overview.append(f'''<a class="journey" href="{url}"><i>{i:02}</i><b>{short}</b>
<span>{title}<small>{summary}</small></span><small>{len(keys)} 系列 · {n} 讲</small><em>进入目录 →</em></a>''')
        index.append([url,'学习方向 '+str(i).zfill(2),short,title,'',summary])
        picks, goal, review = first_reads[anchor]
        prompt, explanation = retelling[anchor]
        assert all(k in keys for k, a in picks)
        shortcuts = ''.join(first_link(k, a, path) for k, a in picks)
        supplements = ''.join(first_link(k, a, path) for k, a in review)
        more = f'<div class="deeper"><b>进阶选读</b>{supplements}</div>' if review else ''
        for k in keys:
            number += 1
            name, cn, question, *_ = catalog[k]
            items, body = chapters[k]
            assert set(topics[k]) == {a for a, _ in items}, k
            headings = dict(re.findall(r'<article id="([^"]+)">.*?<h2[^>]*>(.*?)</h2>',body,re.S))
            assert headings.keys() == topics[k].keys(), k
            label = cn if name.startswith('系列') else name+' · '+cn
            redirects['toc-'+k] = f'{url}#toc-{k}'
            index.append([path(k),f'{short} · 系列 {number:02}',label,question,'',short])
            links = []
            for j, (a, original) in enumerate(items, 1):
                caption, _, alias = topics[k][a].partition('|')
                detail = unescape(re.sub('<[^>]*>', '', headings[a]))
                links.append(f'<a class="lesson" href="{path(k)}#{a}" title="{escape(detail)}"><i>{j:02}</i>{escape(caption)}</a>')
                index.append([f'{path(k)}#{a}',f'{label} / 第 {j:02} 讲',caption,detail,original+' '+alias,short+' '+label])
            deep = ''
            if k in sections:
                deep = '<div class="subheads"><b>小节直达</b>' + ''.join(
                    f'<a href="{path(k)}#{a}">{text}</a>' for a,text,alias in sections[k]) + '</div>'
                for a,text,alias in sections[k]:
                    index.append([f'{path(k)}#{a}',label+' / 小节',text,'',alias,short+' '+label])
            reel = 'reels' if k in ('reader','bridge','forward','dp','kv') else 'film'
            books.append(f'''<section class="book" id="toc-{k}">
<div class="bookline"><h3><a class="volume" data-key="{k}" href="{path(k)}"><i>{number:02}</i>{label}</a></h3>
<div class="aux"><a href="{path(k)}" class="readbook">进入学习 →</a><a href="{path(k)}#{reel}">▷ 动画</a><a class="practice-link" href="#quiz-{k}">练习 {len(quizzes[k])} 题</a></div></div>
<p>{question}</p><div class="chapterlist">{''.join(links)}</div>{deep}</section>''')
            papers.append(quiz_panel(k, label, quizzes[k], path(k)))
        rail = ''.join(f'<a href="directory-{dest}.html"'+(' aria-current="page"' if dest==anchor else '')+
                       f'><i>{j:02}</i>{s}<small>{len(ks)}</small></a>'
                       for j,(dest,s,_,_,ks) in enumerate(routes,1))
        extra_lab = '''<a class="extra-kv" href="kv-cache-ascend.html"><span>加练 · Qwen3-8B 的 KV Cache</span><span>六站互动练习 · 18 题 →</span></a>''' if anchor=='model' else ''
        nxt = routes[i % len(routes)]
        forward = f'<a href="directory-{nxt[0]}.html">下一方向　{nxt[1]} →</a>' if i<len(routes) else '<a href="index.html">回到七大学习方向 ↑</a>'
        directories[url] = (short,f'''
<div class="mast"><div class="frame">
<a class="logotype" href="index.html"><i>卷</i>一页千帆<span>vLLM-Ascend</span></a>
<div class="mastlinks"><a href="index.html">‹ 七大学习方向</a><a href="#exercises">本方向练习题</a></div>
</div></div>
<div class="dir-head"><div id="riverArt" aria-hidden="true"></div><div class="frame">
<div class="eyebrow">学习方向 {i:02}　/　{len(keys)} 个系列　·　{n} 讲　·　{count} 道练习</div>
<h1>{short}</h1><p>{title}</p>
</div></div>
<div class="dir-tabs"><div class="frame">
<a href="#lessons">学习目录 <small>{len(keys)}</small></a><a href="#exercises">练习题 <small>{count}</small></a>
<button id="fold" type="button" aria-expanded="true" aria-controls="lesson-books">只看系列</button>
<a href="#top" aria-label="回到页首">↑</a></div></div>
<main class="frame"><div id="directory"><div class="rail" role="navigation" aria-label="切换方向">{rail}</div>
<div id="books"><section class="direction" id="lessons">
<div class="chapterhead"><h2>学习目录</h2><small>先看原理和例子，再展开源码</small></div>
<p>{intro}</p>
{foundation_section(anchor,short,path,case_url,steps,player,theory_index)}
<div class="first-read" id="first-read">
<div class="picks"><b>初读这 {len(picks)} 讲</b>{shortcuts}</div>
<p><b>学完能做什么</b>　{goal}</p>
<p><b>换个例子讲一遍</b>　{escape(prompt)}</p>
<details class="retell"><summary>说完再展开，核对思路</summary><p>{escape(explanation)}</p></details>
<div class="case-read">{case_link(directions[anchor])}</div>
{more}</div>
<div id="lesson-books">{''.join(books)}</div></section>
<section id="exercises" class="extra-pane"><div class="chapterhead"><h2>练习题</h2><small>{count} 题</small></div>
<p>先试着用自己的话解释原因，再做题。提交后会显示解析，每题都能回到对应讲义。</p>
{''.join(papers)}{extra_lab}{challenge(anchor)}</section>
<div class="dir-end"><a href="#lessons">↑ 回到学习目录</a>{forward}</div>
</div></div></main>''')

    for rank,(label, rows) in enumerate(planned):
        cards = []
        for title,k,a in rows:
            caption = topics[k][a].split('|')[0]
            cards.append(f'<div><strong>{title}</strong><a href="{path(k)}#{a}">先读「{caption}」</a></div>')
        future.append(f'<div class="plans"><h3><i>P{rank}</i>{label}</h3><div>{"".join(cards)}</div></div>')

    index.extend(theory_index)
    for step, (label, question, keywords) in steps.items():
        index.append([f'{case_url}#{step}','综合案例 · DeepSeek-V4.1-Flash', label, question, keywords, '合同案例 V4.1 准确度与性能'])
    # 搜索只携带小型文本索引。答题数据仅写进所属方向的子目录。
    data = json.dumps([index,redirects],ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    home = f'''
<a class="jump-main" href="#shelf">跳到学习方向</a>
<div class="mast"><div class="frame">
<a class="logotype" href="#top"><i>卷</i>推理手札<span>vLLM-Ascend</span></a>
<div class="mastlinks"><a href="#shelf">方向目录</a><a href="#film">推理动画</a><a href="#future">专题延伸</a>
<a id="edition" href="https://androidccx.github.io/ascend-inference-tutorials/" title="联网查看最新课程">在线版 ↗</a></div>
</div></div>
<div class="panorama">
<div id="riverArt" aria-hidden="true"></div>
<div class="frame scenery">
<div class="foreword"><div class="eyebrow">DeepSeek-V4.1-Flash　×　vLLM-Ascend</div>
<h1>一页千帆<i>昇腾篇</i></h1>
<h2>大模型推理 · 七大学习方向</h2>
<p>第一次学，跟着编号从 01 读到 07。<br>每个方向先读推荐的几讲，再回到目录做练习。</p>
<div class="stats"><span><b>{len(routes)}</b> 个方向</span><span><b>{number}</b> 个系列</span><span><b>{total}</b> 讲</span><span><b>{film_count}</b> 段动画</span></div>
<div class="launch"><a href="directory-{routes[0][0]}.html">从{routes[0][1]}开始 →</a><a href="#film">▷　看一次推理</a></div></div>
<div class="waypoints" role="navigation" aria-label="七大学习方向">
<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M10 26 C24 26 34 32 34 45 S10 52 12 65 S23 83 44 84 S69 78 71 67 S88 58 88 44 S78 22 60 22" fill="none" vector-effect="non-scaling-stroke"/></svg>
{''.join(pins)}</div>
</div></div>
<div id="shelf" class="findbar"><div class="frame">
<a class="shelftitle" href="#shelf">全卷检索</a>
<div role="search" class="searchbox"><svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
<input id="lookup" type="search" autocomplete="off" placeholder="搜方向、知识点或问题" aria-label="搜索方向、知识点或问题" aria-controls="results">
<kbd>/</kbd><button type="button" id="clearQuery" hidden>清空</button></div>
<div class="popular"><span>常查</span><button>KV Cache</button><button>Dispatch</button><button>池化</button></div>
<a class="to-top" href="#top" aria-label="回到江图">↑</a>
</div></div>
<main class="frame">
<section id="results" hidden><h2 id="status" role="status"></h2><div id="hits"></div><button id="showAll">返回七大方向</button></section>
<div id="directory" class="portal">
<div class="chapterhead"><h2>初学者学习顺序</h2><small>从一次请求到系统架构</small></div>
{''.join(overview)}
{home_index(routes)}
<section class="case-access" id="case-study">
<b>学完基础，串起来用　·　DeepSeek-V4.1-Flash</b>
<h2><a href="{case_url}">一份合同，七步看懂推理 →</a></h2>
<p>交付地是苏州港，收发票的地方是广州港。草稿全猜中，货物怎么还会送错？亲手改一次，分开看答案、用时和整批吞吐。</p>
<div><a href="{case_url}#history">长文怎样找证据</a><a href="{case_url}#exchange">跟两行数据跨卡</a><a href="{case_url}#draftLab">试五种送验长度</a><a href="{case_url}#evidence">核对准确度和性能</a></div></section>
<section id="tour" class="extra-pane"><div class="chapterhead"><h2>跟一次推理</h2></div>
{film}
<div class="trace"><b>跟着一行数据跨卡</b>
<a href="directory-model.html#toc-forward">认识前向计算</a> → <a href="directory-model.html#toc-moe">挑专家</a> → <a href="directory-parallel.html#toc-ep">找目的卡</a> → <a href="directory-parallel.html#toc-dp">追踪专家任务的分发与合并</a></div>
</section>
<section id="future" class="extra-pane"><div class="chapterhead"><h2>专题延伸</h2><small>{pending} 项</small></div>
<p>按建议的阅读顺序整理。点击每项下方的链接，进入相关讲义。</p>{''.join(future)}</section>
</div></main>
<footer class="frame"><span id="edition-note">你正在阅读本地版。更新课程时，请联网打开在线版，重新下载并完整解压。</span><br>
讲义、动画、检索和练习均可离线使用。查看上游源码和论文需联网。　<a href="#top">回到江图 ↑</a></footer>
<script id="search-index" type="application/json">{data}</script>'''
    return home, directories
