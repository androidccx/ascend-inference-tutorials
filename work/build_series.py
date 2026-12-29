"""生成不依赖外部资源的总目录和独立学习系列。"""
import ast,re,json
from pathlib import Path
from series.flows import add_flows
from series.catalog import catalog,extra
from series.atlas import render_atlas, guide_lessons
from series.foundations import library as films, with_prerequisites, course_prerequisites
from series.connections import case_url, steps as case_steps, connect
from series.pathways import routes,transfer
from extend41 import excerpt
from series.added import local_excerpt,volumes,folders,course_path as path
def read(name):
    return (Path('work')/name).read_text(encoding='utf-8')
def src(name):
    return read('series/'+name)
def write(name,text):
    out=Path('outputs')/name
    out.parent.mkdir(exist_ok=True,parents=True)
    # 子目录的跨篇链接以总目录为起点，页内链接仍然指向当前页。
    if out.parent!=Path('outputs'):
        text=re.sub(r'href="(?!#|https?:|/)', 'href="../',text)
    out.write_text(text,encoding='utf-8')
css=read('v41.css')+read('more.css')+src('style.css')+src('reader.css')+src('flows.css')
land=read('land.js')
def page(title,heading,sub,desc,entries,body,script,nav,direction,back,num_lessons):
    return f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · 昇腾推理手记</title><style>{css}</style></head>
<body id="top"><header><div id="paint" aria-hidden="true"></div><div class="wide">
<div class="brand crumb" role="navigation" aria-label="所在位置">
<a class="home" href="index.html"><b class="seal">手记</b>七大学习方向</a>
<a href="{back}">{direction}</a><span aria-current="page">本系列共 {num_lessons} 讲</span></div>
<h1>{heading}</h1><div class="sub">{sub}</div><p>{desc}</p>{entries}</div></header>
{nav}{body}
<script>
{land}
{script}
</script></body></html>"""
def fold_sources(body):
    """已有的讲解折叠框保留原题目，连续引用的源码放在同一个开关下。"""
    depth=0
    def fold(match):
        nonlocal depth
        part=match[0]
        if part.startswith('<details'):
            depth+=1
        elif part=='</details>':
            depth-=1
        elif not depth:
            # 文件名让读者在展开前知道将要看到哪部分实现。JSON 配置保留在正文中。
            names=re.findall(r'</pre><a [^>]+>([^<·]+)',part)
            names=dict.fromkeys(name.strip().split('/')[-1] for name in names)
            label='对照源码 · '+'、'.join(names) if names else '展开代码示例与中文注释'
            return f'<details class="source-read"><summary>{label}</summary>{part}</details>\n'
        return part
    pattern=r'<details\b[^>]*>|</details>|(?:<div class="excerpt"[^>]*>.*?</div>\s*)+|<pre>(?:<code>)?(?:#|//).*?</pre>'
    result=re.sub(pattern,fold,body,flags=re.S)
    assert depth==0
    return result

def lessons(k):
    raw=re.sub(r'<!--LOCAL:(\w+)-->',local_excerpt,src(k+'.html'))
    raw=re.sub(r'@page\((\w+)\)',lambda m:path(m[1]),raw)
    if k=='kv':
        raw+=src('adapt.html')+src('lab.html')
        labels=['读模型','追读写','选块长','分组','算页数','V4.1 源码','适配路线','换模型练习']
        ids=re.findall('<article id="(.*?)">',raw)
        assert len(ids)==len(labels)
        return re.sub(r'<!--SNIP:(\w+)-->',excerpt,raw),list(zip(ids,labels))
    parts=re.split(r'<!--LESSON (\w+) (.*?)-->',raw)
    body=''
    items=[]
    for i in range(1,len(parts),3):
        key,topic,inner=parts[i:i+3]
        items.append((key,topic))
        body+=f'<article id="{key}"><div class="kicker">第 {len(items):02} 讲　/　{topic}</div>\n{inner}</article>\n'
    return re.sub(r'<!--SNIP:(\w+)-->',excerpt,body),items

def film(key, basic=False):
    title,hint,labels,notes=films[key]
    assert len(labels)==len(notes)==4
    prefix=key+'-' if key not in catalog and key!='home' else ''
    if basic:
        prefix='demo-'+key+'-'
    def part(name):
        return f'id="{prefix}{name}" data-part="{name}"'
    jumps=''.join(f'<button type="button" data-jump="{i}">{label}</button>' for i,label in enumerate(labels))
    return f"""<section id="{prefix}film" data-film="{key}" class="cinema" aria-label="{title}">
<div class="caption"><b>{title}</b><span>点选片段可单独播放　<i {part("stepNum")}></i></span></div>
<p class="watch">{hint}</p><div class="stage" {part("scene")}></div>
<div class="jumpSteps" role="group" aria-label="点选一段单独看">{jumps}</div>
<p class="narrate" {part("stepText")} aria-live="polite"></p>
<input {part("seek")} class="scrubber" type="range" min="0" max="1000" value="0" aria-label="拖动动画进度">
<div class="controls"><button {part("play")} class="action">▶ 播放</button><button {part("prev")}>上一步</button><button {part("next")}>下一步</button><button {part("restart")}>从头看</button>
<select {part("speed")} aria-label="播放速度"><option value="0.5">0.5 倍</option><option selected value="1">1 倍</option><option value="1.5">1.5 倍</option><option value="2">2 倍</option></select></div>
</section>"""

# 每个文件只带本篇的画面和解说，离线打开也能独立播放。
parts=re.split(r'// @scene (\w+)\s*\n','\n'.join(src(file) for file in ('scenes.js','more_scenes.js','reader_scenes.js','bridge_scenes.js','execution_scenes.js','foundation_scenes.js')))
draws=dict(zip(parts[1::2],parts[2::2]))
def script_for(keys, basic=False):
    notes=json.dumps({key:films[key][3] for key in keys},ensure_ascii=False)
    helpers = src('reader_anim.js') if basic or set(keys) & {'reader','bridge','forward','dp'} else ''
    return src('player.js').replace('/*HELPERS*/',helpers).replace('/*NOTES*/{}',notes).replace('/*SCENES*/','\n'.join(draws[key] for key in keys))

chapters={}
quizzes={}
parents={k:(short,'directory-'+a+'.html') for a,short,_,_,keys in routes for k in keys}
order=[key for *_,keys in routes for key in keys]
assert len(order)==len(set(order)) and set(order)==set(catalog)==set(transfer)
for i,k in enumerate(order):
    name,cn,problem,desc,why,lab,verb=catalog[k]
    if name=='系列':
        name=f'系列 {i+1:02}'
    body,items=lessons(k)
    body=connect(fold_sources(body),k,path)
    group, family = next((anchor, members) for anchor,_,_,_,members in routes if k in members)
    body=guide_lessons(body,k,group,path)
    body=add_flows(k,body)
    body=re.sub(r'<p class="principle">.*?</p>',lambda m:m[0]+course_prerequisites(k),body,count=1,flags=re.S)
    first=items[0][0]
    chapters[k]=(items,body)
    direction, directory = parents[k]
    practice = f'{directory}#quiz-{k}'
    nav=f'<nav><div class="wide"><a href="{directory}#toc-{k}">‹ {direction}目录</a>'+''.join(f'<a href="#{key}">{topic}</a>' for key,topic in items)+f'<a href="#review">适配要点</a><a href="{practice}">练习题 ↗</a></div></nav>'
    # 把每段动画放在问题刚提出的地方，读完紧接着手算或查源码。
    keys=re.findall(r'<!--FILM:(\w+)-->',body)
    assert k in keys and len(keys)==len(set(keys)),k
    player=script_for(keys)
    body=re.sub(r'<!--FILM:(\w+)-->',lambda m:film(m[1]),body)
    target='film'
    reel_label='看原理动画'
    if k=='kv':
        target='reels'
        reel_label='选看 5 段动画'
        names={'query':'历史复用','bytes':'131,072 字节','ring':'G1 环形状态','pool':'池容量','kv':'第 129 个位置'}
        assert keys==list(names)
        jumps=''.join(f'<a href="#{key+"-" if key!="kv" else ""}film">{label}</a>' for key,label in names.items())
        body=f'<div class="reels" id="reels"><b>动画索引</b>{jumps}</div>'+body
    if k in ('reader','bridge','forward','dp'):
        target='reels'
        reel_label=f'选看 {len(keys)} 段动画'
        assert len(keys)==len(items),(k,keys,items)
        jumps=''.join(f'<a href="#{key+"-" if key!=k else ""}film">{j+1:02} {topic}</a>' for j,(key,(_,topic)) in enumerate(zip(keys,items)))
        body=f'<div class="reels" id="reels"><b>动画索引</b>{jumps}</div>'+body
    # 同一方向可连续阅读。读到最后一个系列时先去下一方向的目录，自选想学的内容。
    if i+1==len(order):
        onward='<a class="onward" href="index.html"><small>已到最后一个系列</small>回到首页，选择学习方向　→</a>'
    else:
        later=order[i+1]
        next_name,next_dir=parents[later]
        if next_dir==directory:
            onward=f'<a class="onward" href="{path(later)}"><small>继续阅读　/　{catalog[later][1]}</small>{catalog[later][2]}　→</a>'
        else:
            onward=f'<a class="onward" href="{next_dir}"><small>下一方向　/　{next_name}</small>查看{next_name}的学习目录与练习题　→</a>'
    symptom,steps=transfer[k]
    revisit=''.join(f'<li><a href="#{anchor}">{label}</a><span>{tip}</span></li>' for anchor,label,tip in steps)
    # 旧题库每行是一个列表。仅解析数据，不执行文件中的代码。
    original=[] if k in volumes else ast.literal_eval('['+src(k+'-quiz.js')+']')
    quizzes[k]=original+list(extra.get(k,[]))
    num=len(quizzes[k])
    assert num, k
    subtitle='DeepSeek-V4.1-Flash <span>×</span> vLLM-Ascend'
    version='DeepSeek-V4.1-Flash　·　vLLM-Ascend v0.30.0.post2　·　vLLM v0.30.0<br>推演与练习可离线使用，查看上游源码需联网。'
    if k in volumes:
        subtitle=('DeepInfra <span>×</span> vLLM-Ascend' if k=='arch' else 'vLLM <span>×</span> vLLM-Ascend')
        version='公开源码　·　vLLM b279cf7c　·　vLLM-Ascend 34b9007cd<br>源码链接标明仓库与版本。动画和手算示例用于讲解原理。'
        if k=='dp':
            version=version.replace('vLLM b279cf7c','vLLM b279cf7c / da4e20a293')
        if k in ('reader','bridge','forward','dp'):
            subtitle='DeepSeek-V4.1-Flash <span>×</span> vLLM <span>×</span> vLLM-Ascend'
        if k in folders:
            body='<div class="trail"><b>'+direction+'</b>'+''.join(f'<a href="{path(z)}">{catalog[z][1]}</a>' if z!=k else f'<strong>{cn}</strong>' for z in family)+'</div>'+body
    body+=f"""<article id="review"><div class="kicker">{name}　/　换一个模型试试</div><h2>{symptom}</h2>
<ol class="revisit">{revisit}</ol>
<h3>学到什么程度算读懂了？</h3><p>{why}</p><a class="action" id="begin" href="{practice}">回到{direction}目录做练习 · {num} 题 →</a>
{onward}<div class="bookend"><a href="#top">↑ 回到系列开头</a><a href="{directory}#toc-{k}">回到{direction}目录 →</a></div></article>
<footer>{version}</footer>"""
    script=src('base.js')+'\n'+(src('choices.js') if k!='pp' else '')+src(k+'.js').replace('/*CONFIG*/null',read('textcfg.txt').strip())+'\n'+player
    # 旧版书签若带有高级主题的锚点，继续跳到对应独立系列。
    if k=='kv':
        script+='\n'+src('lab.js')
        script+="\nif(['#moe','#ep','#eplb','#pp','#dspark'].includes(location.hash))location.replace('deepseek-v41-'+location.hash.slice(1)+'.html')"
    entries=f'<div class="entries"><a class="action" href="#{first}">从第一讲开始　↓</a><a class="quiet" href="#{target}">{reel_label}</a><a class="quiet" href="#{lab}">{verb}</a><button type="button" class="quiet" id="sourceSwitch">展开本系列源码</button><a class="quiet" href="{practice}">练习题 · {num} 题 ↗</a></div>'
    write(path(k),page(name+' · '+cn,name+' · '+cn,subtitle,problem,entries,'<main>'+body+'</main>',script,nav,direction,f'{directory}#toc-{k}',len(items)))

# 首页和七个子目录同级存放，子目录只带本方向的题目。
home, directories = render_atlas(routes, catalog, chapters, quizzes, path, film('home'), len(films), lambda k:film(k, basic=True))
def front(title, body, script, kind):
    return f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>一页千帆 · {title}</title><style>{css}{src('atlas.css')}{src('directory.css')}{src('edition.css') if kind=='atlas-home' else ''}</style></head>
<body class="atlas {kind}" id="top">{body}
<script>
{land}
{src('river.js')}
{script}
</script></body></html>"""

write('index.html',front('昇腾推理 · 七大学习方向',home,src('atlas.js')+'\n'+script_for(['home']),'atlas-home'))
for url,(short,body) in directories.items():
    keys = re.findall(r'data-film="(\w+)"',body)
    write(url,front(short+' · 学习目录与练习题',body,src('directory.js')+'\n'+script_for(keys,basic=True),'atlas-sub'))

# 同一份合同贯穿全部方向，放在根目录便于从嵌套讲义返回。
story = re.sub(r'@page\((\w+)\)', lambda m:path(m[1]), src('journey.html'))
story = add_flows('case', with_prerequisites(story))
assert re.findall(r'<article id="([^"]+)">', story) == list(case_steps)
tabs = ''.join(f'<a href="#{key}">{i:02} {row[0]}</a>' for i,(key,row) in enumerate(case_steps.items(),1))
write(case_url, f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>一份合同，七步看懂推理 · DeepSeek-V4.1-Flash</title>
<style>{css}{src('journey.css')}</style></head>
<body id="top"><header><div id="paint" aria-hidden="true"></div><div class="wide">
<div class="brand crumb"><a class="home" href="index.html"><b class="seal">手记</b>七大学习方向</a>
<span>综合案例 · DeepSeek-V4.1-Flash</span></div>
<h1>一份合同，七步看懂推理</h1>
<div class="sub">草稿五个字全中，货物怎么还送错了地方？</div>
<p>从两条容易读混的条款出发，追到每个字怎么选、每张卡在算什么、用户究竟等了多久。<br>案例使用虚构合同和手算数据，浏览器里就能试。</p>
<div class="entries"><a class="action" href="#input">从合同开始 ↓</a><a class="quiet" href="#draftLab">直接试投机解码</a><a class="quiet" href="#evidence">查看验证步骤</a></div>
</div></header>
<nav aria-label="案例步骤"><div class="wide">{tabs}</div></nav>
<main>{story}</main>
<script>
{land}
{src('journey.js')}
</script></body></html>""")
