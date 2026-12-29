"""从对应版本源码按行提取，单独标明讲解补充的中文注释。"""
from pathlib import Path
import json
from series.annotations import annotate, upstream_notes

model = 'a/models/deepseek_v41/model.py'
sources = {
 'blockborrow':('v/v1/core/single_type_kv_cache_manager.py',393,400,'取出该请求已经持有的块。所需块数向上取整，再减去已有数量。','只有数量不足才向池里借块，追加到本组的块列表末尾。',6),
 'popfree':('v/v1/core/block_pool.py',675,678,'先检查空闲数量是否足够。','从空闲队列取出指定数量的块，块对象带有各自的物理编号。',3),
 'padmap':('v/v1/cudagraph_dispatcher.py',83,91,'遍历相邻的捕获档位。假设 start 是 2，end 是 4。','2 保持原样。3 放不进 2 行，就用 4 行的图。',5),
 'aclcapture':('a/compilation/acl_graph.py',210,213,'在捕获范围内执行，记录后续能重放的设备任务。'),
 'aclreplay':('a/compilation/acl_graph.py',297,302,'有的注意力后端需要更新图参数，另一些可以直接重放。','返回本轮在原输出缓冲区写出的新结果。',5),
 'rmsv':('v/model_executor/layers/layernorm.py',80,86,'没有额外残差时，传入当前数据、可选权重、稳定项和可选统计宽度。'),
 'rmsa':('a/ops/layernorm.py',97,101,'走无残差分支，只保留设备接口返回的第一个结果。','只有额外偏置确实已加载时才加上它。',1),
 'rmsres':('a/ops/layernorm.py',92,95,'有残差时还要提供相加后的结果，供后续层使用。'),
 'actselect':(model,139,142,'根据模型的限幅配置选择激活函数，不能只看函数名字。'),
 'actv':('v/model_executor/layers/activation.py',140,141,'将末维等分。左半做 SiLU 激活，再与右半逐项相乘。'),
 'acta':('a/ops/activation.py',35,38,'普通分支把合在一起的输入交给昇腾 SwiGLU 接口。'),
 'actclamp':('a/ops/activation.py',43,48,'左半只限制上界，右半同时限制上下界。','拼回接口要求的布局，再计算激活和乘法。',3),
 'linearv':('v/model_executor/layers/linear.py',234,238,'上游非量化线性层。特定平台走特殊分支，否则调用选好的矩阵乘实现。'),
 'gmmgroups':('a/ops/fused_moe/moe_utils.py',321,324,'输入和目标格式相同就直接返回。','从每组的行数转为累计结束位置，需要沿第零维累加。',2),
 'gmmdevice':('a/device/device_op.py',418,429,'这是带量化参数的一条设备分支。输入按组排好，每组匹配自己的权重。','这里按行分组。解释 group_list 之前，先核对 group_list_type。',7),
 'ringrows':('a/models/deepseek_v41/cache_config.py',27,27,'这版实现直接规定每份环形状态有 32 行。'),
 'ringvalues':('a/attention/dsa_v41.py',530,532,'同一份输入算出待压缩的内容和门控分数，各有 512 个数。','压缩器把两份数据一起使用。',2),
 'ringlayout':('a/models/deepseek_v41/compressor.py',40,46,'每行把内容和分数放在一起。width 取自模型的 head_dim。','每个数按 FP32 存储，行末不再追加独立的 V。',4),
 'ringcount':('v/v1/kv_cache_interface.py',884,886,'不管请求有多长，环形状态始终只需一个块号。'),
 'lastsource':(model,506,507,'从后往前查源层编号。找到第一个不超过当前层号的就停，找不到就返回 None。'),
 'columnsize':('a/models/deepseek_v41/cache_config.py',171,174,'有对应的草稿窗口时，把它也列为这列空间的使用者。','再与共用这一列的其他缓存分别比较，取最大值。',3),
 'qread':('v/model_executor/models/qwen3.py',167,170,'前面已经把输入拆成 Q、K、V。这里给 Q 和 K 加上位置信息。','注意力层负责读写历史。最后把各个头的结果变回模型使用的宽度。',1),
 'fullspec':('v/model_executor/layers/attention/attention.py',663,670,'普通全注意力分支。框架用块长、KV 头数和每个头的宽度计算一页要多大。','每个数占多少字节，还要看缓存精度和量化方式。',5),
 'ashape':('a/attention/attention_v1.py',116,118,'最前面的 2 代表 K 和 V。两种布局中，块长和头数所在的位置不同。'),
 'aswrite':('a/attention/attention_v1.py',1195,1202,'把本轮有效的 K、V 写进各自的缓存。','每个新位置写到哪一格，由这张表指定。',5),
 'factory': (model,238,242,'gate 是路由器，负责为每个词元给候选专家打分。','intermediate_size 决定每个专家内部的中间宽度。',4),
 'send': ('a/ops/fused_moe/moe_comm_method.py',159,159,'发出输入，保留返回对象，供本地计算和最后合并使用。'),
 'refresh': ('a/distributed/eplb/eplb_state.py',499,501,'普通的同步重排完成后，逐个模型刷新路由表。性能探测和异步路径另行处理。'),
 'handoff': ('v/model_executor/models/llama.py',421,423,'这是上游 Llama 中非首段的分支。检查上游交接结果，取出隐藏状态和残差。'),
 'sample': ('a/distributed/eplb/eplb_state.py',350,359,'先排除占位执行和性能探测，再看本轮是否需要收集本卡的负载。','清掉旧映射的样本，避免把先前槽位的热度算到新专家头上。',5),
 'anchor': ('a/spec_decode/dspark_proposer.py',39,43,'若锚点也负责预测，查询数与候选数相同。','否则需要单独给锚点留一个查询位置。',4),
 'gate': (model,292,298,'有现成的 FP32 输入就复用，否则先转精度。每行打出 384 个分数。','把输入和分数交给专家模块，后续再挑出 6 个专家。',2),
 'ep': (model,185,191,'逻辑专家加冗余副本得到物理槽总数，再按 EP 组大小均分。','本卡从 start 开始持有槽位，直到 end 之前，右端点不计入。',5),
 'comm': ('a/ops/fused_moe/moe_comm_method.py',181,184,'把本地前馈网络的输出送回去。分发时留下的元数据记录了对应关系。'),
 'replica': ('a/distributed/eplb/eplb_state.py',105,109,'根据新的副本位置重新构造路由表。','结合本进程在 EP 组内的编号，生成当前卡使用的路由表。',3),
 'pp': (model,963,967,'传入总层数与单层构造函数，得到本段起点、终点和层列表。'),
 'split': ('v/model_executor/models/utils.py',875,877,'根据当前阶段编号和阶段总数，计算本段负责的层范围，终点不包含在内。'),
 'runner': ('a/worker/model_runner_v1.py',793,795,'V1 在此分支读取配置。非空时，把每个层号转为从 1 开始的编号。'),
 'hidden': (model,1560,1564,'模型也把层号加 1 再匹配。对多个残差流取平均，得到草稿需要的表示。','若序列分散在多卡，先收齐再去掉填充部分，然后保存这一层的结果。',2),
 'draftCfg': ('a/models/deepseek_v41/dspark.py',154,157,'依次读取草稿块长、主干取样层列表、草稿层数。','草稿层的编号从主干层数开始，沿用从 0 开始的编号。',3),
 'greedy': ('v/v1/sample/rejection_sampler.py',760,761,'本位置写入目标模型的首选 token。若与草稿不同，就标记为拒绝。'),
}
urls = {'a':'vllm-ascend/blob/v0.30.0.post2/vllm_ascend/', 'v':'vllm/blob/v0.30.0/vllm/'}
# 仅携带讲义实际引用的原文，克隆后不需要另行获取两套推理框架。
snapshot = json.loads(Path(__file__).with_name('series').joinpath('upstream_excerpts.json').read_text(encoding='utf8'))
def excerpt(match):
    path,lo,hi,comment,*extra = sources[match[1]]
    repo,name = path.split('/',1)
    url = 'https://github.com/vllm-project/'+urls[repo]+name+f'#L{lo}-L{hi}'
    file, start, end, raw = snapshot[match[1]]
    # 改了引用范围却没有更新原文时，停止生成，避免原文和注释错位。
    if (file,start,end)!=(path,lo,hi) or len(raw.split('\n'))!=hi-lo+1:
        raise ValueError(f'需要更新源码节选 {match[1]}')
    # 原有的第二条说明从 0 开始计行，统一转成读者看到的片段行号。
    notes = {1: comment}
    if extra:
        notes[extra[1]+1] = extra[0]
    notes.update(upstream_notes.get(match[1], {}))
    code = annotate(raw, notes)
    version = 'vLLM-Ascend v0.30.0.post2' if repo=='a' else 'vLLM v0.30.0'
    return f'<div class="excerpt" data-excerpt="upstream-{match[1]}"><small>{version} 源码节选 · Apache-2.0 · 中文注释为讲解补充</small><pre>{code}</pre><a target="_blank" rel="noopener noreferrer" href="{url}">{name} · L{lo}–{hi} ↗</a></div>'
