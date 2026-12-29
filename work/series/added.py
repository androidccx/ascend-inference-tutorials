"""示例引用指定提交的公开源码。两个专题目录可直接以 index.html 进入。"""
from html import escape
from pathlib import Path
from .annotations import annotate, notes
from . import bridge
import json

folders={'arch':'architecture/index.html','pd':'architecture/pd.html','pooling':'pooling/index.html','apc':'pooling/prefix.html','embed':'pooling/embedding.html'}
volumes={
 'bridge':bridge.volume,
 'reader':('系列','如何读懂一个大模型','拿到一份新模型，怎样读出结构，判断在昇腾上要适配什么？','以 DeepSeek-V4.1-Flash 为例，从文字到下一词分数，先拆开一层，再用模型配置和源码验证，再算权重和缓存，最后独立分析一份陌生模型。','能用一份配置和对应源码画出调用关系，写出关键形状，估算权重和历史占用，并列出 vLLM 与昇腾插件要核对的实现及测试。','inspector','读我的配置'),
 'arch':('DeepInfra','推理架构对照','两次提问共用一份长文，谁在帮你省计算？','从 DeepInfra 的响应字段读到事件索引，再沿 vLLM 调度器走到昇腾执行器。区分能观察的行为和能确认的实现。','能把输入、命中统计、缓存事件和设备计算分层比较，指出还缺哪些证据才能确认实际部署。','evidence','判断证据'),
 'pooling':('KV Pool','跨实例池化','换了一台机器，除了注意力 KV，还能复用什么？','先跟一段前缀从 A 写入 Ascend Store，再看 B 怎样读回。后面用 14 篇论文和昇腾源码讲清递归状态、图像特征和模型权重的共享条件。','能算出跨机命中实际少算了多少，分清哪些数据跟着请求走、哪些可以由多个实例共用，并找到对应的读写代码。','poolLab','算搬运量'),
 'apc':('APC','本地前缀缓存','问题只改一个词，为什么后面相同的段落也要重算？','用三块历史追踪前缀变化。算清一台机器可以直接复用到哪里，再看换一台机器会怎样。','能从真实的 token ID 找到最早的差异位置，并结合块边界和最后一个位置计算可复用长度。','prefixLab','换一个词'),
 'pd':('PD 分离','预填充与解码','读完长文后，能换一台机器接着写吗？','跟踪同一条请求的交接。用本地块号、远端块号和一笔时间账判断拆开运行的代价。','能说清谁持有块、谁分配目标位置、何时能释放，并能估计在什么条件下拆分有收益。','handoff','算交接时间'),
 'schedule':('Scheduler','连续批处理','一个人还在等下一个字，另一个人发来长文，先算谁？','把每轮的计算位置分给两条请求。观察新请求怎样加入，长输入怎样分块，以及剩余预算为什么会闲置。','能从每条请求已完成的位置数推导下一轮预算，并区分调度、缓存分配和模型执行。','rounds','排一轮请求'),
 'sample':('Sampling','采样','模型打完分，为什么两次回答会不一样？','从三个候选的分数出发，动手调整温度和 Top-k，找出结果首次分歧的位置。','能用同一行分数检查贪心、温度和候选过滤，区分模型前向差异和随机选择。','prob','调温度'),
 'metrics':('TTFT 与 TPOT','性能测量','开始回答慢，和写到一半变慢，该查同一处吗？','给一条流式响应标时间，算首个输出、后续间隔和总耗时，再对照 vLLM 的压测代码。','能选对起止点、单位和分母，并设计一次控制变量的冷暖对照实验。','clockLab','读时间线'),
 'tp':('TP','张量并行','一层矩阵太大，怎样拆给两张卡还算出同一个数？','跟着四个数字走过按列切分和按行切分，亲手合并局部结果，找出偏置多加一次的错误。','能标出每卡输入输出维度，判断需要拼接还是求和，并用单卡结果检查多卡误差。','shards','拆一次矩阵'),
 'embed':('Embedding','向量池化','三行 token 怎样变成一个句向量？','用同一批数字对照 CLS、LAST、MEAN，找出补齐行和相邻请求混入平均值的错误。','能按每条请求的有效长度计算向量，核对模型指定的池化方法并验证单条与混批输出一致。','vecLab','算句向量'),
}
follow={
 'bridge':bridge.followup,
'reader':('换个新模型，怎样证明自己读懂了？',[
('config','圈出配置','区分能直接从配置得到的字段与必须查实现的部分。'),
('token','跟踪形状','选三个编号，标出每一步传了几行、每行多宽、哪一步留下了历史。'),
('porting','列出证据','写清哪些模块可以复用，哪些需要新增，准备一份能发现跨块错误的测试。')]),
'arch':('换成新模型，接口能回答就算适配完了吗？',[
('surface','对齐输入','记录模型版本、模板和实际输入长度。先证明两边问的是同一个问题。'),
('events','区分证据','标出每条日志来自接口、索引还是存储。没有部署配置时，把生产路由算法留为未知。'),
('execute','检查执行','在自建环境记录选中的后端、缓存布局和首步分数，用单请求和并发请求分别回归。')]),
'pooling':('同样的输入，为什么 B 端没有少算？',[
('keys','核对身份','比对模型、首个不同的词元、组号、分片和缓存用途，再确认角色允许写和查。'),
('count','核对增量','分别记下本地命中、调整后的池命中和差值，排除完全重叠。'),
('io','核对落地','检查各键返回码和加载完成时刻，再与关闭池化时的首个输出对比。')]),
'apc':('模板加了一个换行，命中会受影响吗？',[
('chain','比词元','导出两次模板渲染后的编号，找到首个变化位置。'),
('limit','算边界','先取可复用上限，再按这条路径支持的完整块向下取整。'),
('check','做三次对照','固定实例，先冷跑，再原样重放，最后只改开头。')]),
'pd':('新模型单机正常，拆开后第一个续写词就错了',[
('split','查交接点','核对最后一个位置由谁计算，首个采样结果是否只传了一次。'),
('ids','查映射','按层和组对照远端块、目标块、有效长度与分片布局。'),
('time','查时序','把接收完成、首次读取、发送侧释放时间放在同一条请求记录里。')]),
'schedule':('单请求正确，长短请求混跑时丢了一个位置',[
('budget','手排一轮','先固定输入，关掉额外草稿，用较小的预算逐步推演。'),
('join','看队列','记录每轮的请求编号和本轮分到的位置数，查哪里发生分块或等待。'),
('runner','对照执行','核对展开后的行顺序、位置编号和写入缓存的槽位。')]),
'sample':('两台机器的首个输出不同，先看哪里？',[
('scores','先对齐分数','固定模板、输入和模型参数，比最后一个有效位置过滤前的候选分数。'),
('temp','再对齐策略','先比较贪心选择，再检查温度、惩罚和过滤后的集合。'),
('draw','最后看随机','固定实现、种子和位置。跨设备先比较概率分布，再查单次结果。')]),
'metrics':('换了后端，怎样判断优化有没有用？',[
('clock','统一口径','固定是否流式、客户端位置、起止点和输出长度。'),
('average','拆开报告','分别比较首个输出和后续平均间隔，同时查看慢请求的分位数。'),
('trial','核对原因','固定并发和前缀，记录成功率、命中数、加载耗时及吞吐量。')]),
'tp':('TP 变成 2 后，输出恰好多了一个偏置',[
('split','画维度','为每层写出逻辑矩阵的两个维度和每卡权重范围。'),
('combine','还原部分和','检查每个分片都只参与一次，归约前别给每张卡都加完整偏置。'),
('compare','比对权重','核对加载切片、量化尺度、实际通信路径和单卡基准。')]),
'embed':('单条检索正确，拼成一批后向量却变了',[
('vectors','先看形状','记录每句有效长度、首尾下标和训练时约定的池化方式。'),
('method','再看分段','用两条不同长度的句子检查分母与切分点，排除填充行。'),
('output','核对返回','对照投影和归一化步骤，再和单条完整输入的结果比较。')])
}
from . import execution
volumes.update(execution.volumes)
follow.update(execution.follow)
excerpts=json.loads(Path(__file__).with_name('excerpts.json').read_text('utf-8'))
# 只允许引用已核对的公开仓库和提交，避免意外混入其他版本的源码。
public_revisions = {
    'vllm': ('vllm-project/vllm', 'b279cf7c8569d3ac85256a5d38aac2dae352a472'),
    'vllm-ascend': ('vllm-project/vllm-ascend', '34b9007cdc8e3af8a0ecc4c7d5502757ac6ebaa3'),
    'deepinfra/docs': ('deepinfra/docs', '38fc693da611d8fe8dcf0f87ce3b59c39e55fb52'),
    'deepinfra/kv-local-indexer': ('deepinfra/kv-local-indexer', '1d19de8ba0b52998d4c073353e7cb76223ce09bd'),
    'deepinfra/vllm-deep-mla': ('deepinfra/vllm', 'cd092c3988ac99eeea996ac8f6995f9765fa0376'),
}


def public_source(repo, rev):
    slug, commit = public_revisions[repo]
    # DP 讲义还对照了 make_dummy 接口变更前的 vLLM 公开提交。
    if repo == 'vllm' and rev == 'da4e20a293':
        commit = 'da4e20a293575bcde15a98105928160a140f5a7a'
    if len(rev) < 7 or not commit.startswith(rev):
        raise ValueError(f'请核对公开来源 {repo} {rev}')
    return slug, commit


def local_excerpt(match):
    repo,rev,path,start,end,why,raw=excerpts[match[1]]
    slug,commit=public_source(repo,rev)
    url=f'https://github.com/{slug}/blob/{commit}/{path}#L{start}-L{end}'
    data=path.endswith('.mdx')
    prefix='//' if path.endswith('.rs') else '#'
    line=f'L{start}' + (f'–{end}' if end!=start else '')
    header='文档中的响应原文' if data else '源码节选 · 中文注释为讲解补充'
    # 标准 JSON 保留原始格式，讲解放在紧邻的段落。程序源码按行加注。
    code=escape(raw) if data else annotate(raw, notes.get(match[1], {1:why}), prefix)
    tail=f'<p>{escape(why)}</p>' if data else ''
    return f'<div class="excerpt" data-excerpt="local-{match[1]}"><small>{slug} · {rev} · {header}</small><pre>{code}</pre>{tail}<a class="atfile" href="{url}" target="_blank" rel="noopener noreferrer">{path} · {line} ↗</a></div>'



# 生成网页和离线包使用同一套路由，避免目录和实际文件不一致。
def course_path(k):
    if k in folders: return folders[k]
    if k in volumes: return 'inference-'+k+'.html'
    return 'deepseek-v41-'+k+'.html'
