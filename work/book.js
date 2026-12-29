// 源码索引固定到同一套版本。手册的片段是教学写法，便于和完整实现对照。
const repo={pool:'v1/core/block_pool.py',single:'v1/core/single_type_kv_cache_manager.py',Autils:'utils.py',m:'model_executor/models/qwen3.py',reg:'model_executor/models/registry.py',att:'model_executor/layers/attention/attention.py',sp:'v1/kv_cache_interface.py',eng:'v1/engine/core.py',conf:'v1/core/kv_cache_utils.py',sched:'v1/core/sched/scheduler.py',mgr:'v1/core/kv_cache_manager.py',up:'v1/worker/gpu/attn_utils.py',
Aplat:'platform.py',Arun:'worker/v2/model_runner.py',Autil:'worker/v2/attn_utils.py',Apatch:'patch/worker/patch_v2/patch_attn_utils.py',Ainit:'patch/worker/patch_v2/patch_model_runner.py',Abind:'patch/worker/patch_bind_kv_cache.py',Aact:'attention/attention_v1.py',Ablock:'worker/v2/block_table.py',Akernel:'ops/triton/v2/block_table/compute_slot_mappings.py',Amla:'attention/mla_v1.py',Aworker:'worker/worker.py',Av1:'worker/model_runner_v1.py',Asp:'core/kv_cache_interface.py'};
const ext=(url,label)=>`<a href="${url}" target="_blank" rel="noopener">${label} ↗</a>`;
function refs(...args){return '<div class="booklinks">'+args.map(([k,l,t])=>{
let a=k.startsWith('A'),f=(a?'vllm_ascend/':'vllm/')+repo[k];
return ext('https://github.com/vllm-project/'+(a?'vllm-ascend/blob/v0.30.0.post2/':'vllm/blob/v0.30.0/')+f+'#L'+l,t)+`<small>${f} · L${l}</small>`
}).join('')+'</div>'}
function py(t){return '<pre>'+t.replaceAll('&','&amp;').replaceAll('<','&lt;').replace(/#[^\n]*/g,s=>'<span>'+s+'</span>')+'</pre>'}
// 离线保存的脚本和独立交付的 .py 文件来自同一份源码。
const probeSource=/*PROBE*/'';
function saveProbe(){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([probeSource],{type:'text/plain;charset=utf-8'}));
    link.download='kv_probe.py';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
const sections=[
['从参考模型找出下一步会用到的张量',`<p>假设新模型叫「江帆」，注意力沿用 Qwen3-8B，额外加一道只作用于当前输出的门。这个门是教学假设。拿到配置、参考 forward 和权重名后，先沿每一层找出哪些张量会被下一步重新读取。</p>
<p>第 t 步，每个查询头用 qₜ 与可见的 K₀…Kₜ 做点积，除以 √D 再取 softmax，用所得权重对 V₀…Vₜ 求和。旧 q 不参与本步计算。只要因果前缀不变，旧 K、V 就可以复用。输出门在求和之后工作，下一步无需读旧门值，所以它不会增加缓存字段。</p>
<p>Qwen3-8B 配置中的 num_attention_heads 是查询头数，num_key_value_heads 是 KV 头数，head_dim 是头宽。这里分别是 32、8、128，36 层均为全注意力。该模型按头归一化 Q、K，再对二者做旋转位置编码 RoPE。写入的是处理过的 K 和投影得到的 V。读回时若再旋转一次，尺寸仍对，结果却会错。</p>
<p>一次 prefill 输入 128 个 token，位置为 0…127。最后一行输出用于采样下一个 token。刚采样出来时它还没有自己的 K、V。下轮 decode 把它当作位置 128 的输入，才会新增一行。</p>
${refs(['m',65,'Qwen3Attention 的分头与投影'],['m',158,'归一化、RoPE、Attention 和输出投影'])}`],
['从一行算到整张卡',`<p>这里 PP=1，无上下文并行、共享和量化。TP 表示把一层分到几张卡，rank 是其中一份。32 个 Q 头按 TP 均分。8 个 KV 头够分时也均分，若 TP=16，每卡仍需一个 KV 头，全系统会复制 KV。先检查整除条件。</p>
${py(`# H 是全局 KV 头数，Q 是查询头数，T 是已处理的 token 数。
assert Q % tp == 0 and Q % H == 0
assert (H % tp == 0 if H >= tp else tp % H == 0)
h = max(1, H // tp)   # 每张卡实际持有的 KV 头
row = h * (dk + dv) * element_bytes
page = B * row        # 单层一页，未加对齐填充
blocks = (T + B - 1) // B
reserved = blocks * page * layers  # 同构各层，单请求占用的页`)}
<p>TP=1、BF16 时，单层每 token 为 8 × (128 + 128) × 2 = 4096 字节。每层每页 512 KiB，36 层合计每个块号 18 MiB。处理 129 个 token，已有内容 18.140625 MiB，两个块号占 36 MiB。这里是请求占用，设备端的池已在初始化阶段分配。</p>
<p>若专门用于缓存的预算为 9 GiB，理想同构池有 512 个这样的块号，名义上共 65,536 个 token 槽。普通块池保留 1 个空块，初始可分配 511 个块号。单请求还受最大上下文限制。权重、工作区、图捕获和页对齐都要分别考虑。读 page_size_bytes 时检查 page_size_padded。量化可能额外存 scale，混合层可能需要统一页长。</p>${refs(['m',86,'Q 头切分与 KV 复制条件'],['sp',479,'AttentionSpec 的状态字节数与页对齐'],['sp',539,'FullAttentionSpec 的适用范围'])}`],
['向 vLLM 注册新模型，复用现成注意力',`<p>如果只换权重，配置和格式完全兼容，可直接复用已有类。真正增加输出门时，注册独立的模型类，保留模型入口、层、权重加载和 logits 计算。下方只展示缓存相关接线，省略完整模型定义。</p>
${py(`# 在已安装的 vLLM 通用插件入口中注册，确保各进程都能导入。
# 类名与配置的 architectures 对应，右边是你实现的模块和类。
from vllm import ModelRegistry
ModelRegistry.register_model(
    "JiangFanForCausalLM", "jiangfan.model:JiangFanForCausalLM"
)`)}
<p>可通过 Python 包的 <code>vllm.general_plugins</code> 入口点加载注册函数。核对 model_type 能否加载配置、Q/K/V 权重分片、层号及新增 gate 权重。注册只解决“找哪个类”，权重加载与模型语义仍需实现。</p>
${py(`# 放在每层注意力模块的构造函数内。qh、kh 是本卡头数。
# prefix 必须包含层号并在全模型唯一。
from vllm.model_executor.layers.attention.attention import Attention
self.attn = Attention(
    num_heads=qh, head_size=d, scale=d ** -0.5,
    num_kv_heads=kh, cache_config=cache_config,
    quant_config=quant_config, prefix=f"{prefix}.attn",
)
# 以下是 forward 内的逻辑，假设已初始化投影、归一化及门。
qkv, _ = self.qkv_proj(hidden_states)
q, k, v = qkv.split([qh*d, kh*d, kh*d], dim=-1)
# 每个头独立归一化，恢复展平形状再做位置编码。
q = self.q_norm(q.reshape(-1, qh, d)).reshape(-1, qh*d)
k = self.k_norm(k.reshape(-1, kh, d)).reshape(-1, kh*d)
q, k = self.rotary_emb(positions, q, k)
y = self.attn(q, k, v)  # 历史缓存由框架绑定，只给本轮输入
# 假设 gate 输出与本卡 y 同形，只作用于本轮结果。
y = y * self.gate(hidden_states).sigmoid()
out, _ = self.o_proj(y)`)}
<p>TP=1、这轮有 M 个 token 时，展平后 Q 为 [M,4096]，K 和 V 各为 [M,1024]。模型层无需按 request_id 自建字典，也不用在 forward 里拼接整个历史。</p>
${refs(['reg',1126,'外部模型的延迟注册'],['m',133,'现成构造参数示例'],['att',439,'层名登记与重复检查'],['att',604,'逐层缓存规格'],['Aplat',248,'平台根据注意力特征选后端'])}`],
['初始化时，谁申请内存，谁绑定到层',`<p>本卷选择 <b>Model Runner V2</b> 的普通 GQA 分支。先在 worker 看 use_v2_model_runner。这里的 V2 是运行器版本，路径中的 v1 也可能出现在这条链上。</p>
<ol><li><b>登记。</b> 构造 Attention 时设置唯一 prefix，平台在普通分支选择 AscendAttentionBackend。后端决定实现类、元数据构造器和缓存形状。</li>
<li><b>报规格。</b> EngineCore 发起收集。V2 遍历各层，调用 get_kv_cache_spec。本例用 FullAttentionSpec 报出块长、本地头数、K/V 维度和 dtype。共享其他层缓存的层可以跳过独立分配。</li>
<li><b>定预算。</b> 引擎拿到可用内存，按各 worker 的规格生成 KVCacheConfig。其中 kv_cache_groups 描述哪些层共同管理块号，kv_cache_tensors 记录底层分配计划，num_blocks 给出可用块数。</li>
<li><b>分配和改形状。</b> V2 的初始化进入上游 init_kv_cache。Ascend 补丁将分配入口替换成 <code>allocate_kv_cache_main</code>。它先分配原始存储，再由 <code>_reshape_kv_cache_v2</code> 按后端形状创建视图。</li>
<li><b>按名绑定。</b> Ascend 绑定补丁给普通层的 layer.kv_cache 赋值。每轮通过 forward context 找到本层缓存和本批元数据。模型代码里只见 q、k、v，就是因为这一步已经做好。</li></ol>
<p>令页长与内核块长同为 128。常规形状描述 [2, N, 128, 8, 128]，依次是 K/V、物理块、块内 token、KV 头、头维。层实际拿到 (K,V) 两个视图。HND 或 LBHNC 分支中头与块内 token 顺序可交换。两者可能来自同一份存储，应同时核对 shape、stride、dtype、storage_offset。</p>
${refs(['Aworker',510,'选择运行器'],['eng',254,'EngineCore 询问规格与可用内存'],['conf',2617,'根据预算生成每个 worker 的计划'],['Arun',394,'NPUModelRunner 的 V2 入口'],['Apatch',26,'先看这里，确认被替换的符号'],['Autil',200,'逐层收集规格'],['Ainit',186,'初始化进入上游 init_kv_cache'],['up',330,'上游分配和绑定调用处'],['Autil',1441,'Ascend 的实际分配入口'],['Autil',1832,'推导内核形状与 K/V 视图'],['Abind',63,'将缓存挂到普通层'],['Av1',4775,'对照入口，使用 V1 运行器时看这里'])}`],
['跟踪跨页写入和同批两条请求',`<p>初始化分好的是池，运行时调度器分给请求的是块号。A 的块表行是 [7,2]，读作“第 0 页去块 7，第 1 页去块 2”。物理块号无需递增。同组内共享块号，各层有自己的 K、V 数据。</p>
${py(`# 普通等长分页，无上下文并行。p 是从 0 开始的逻辑位置。
logical_page, offset = divmod(p, 128)
block_id = block_table[request_row][logical_page]
slot = block_id * 128 + offset   # 一个 token 的槽号，不是字节地址
# 只为本轮有效输入写入。下式以默认视图为例。
key_cache[block_id, offset] = k_now
value_cache[block_id, offset] = v_now`)}
<p>A 本轮处理位置 128，B 处理位置 5 且 B 的块表为 [4]。按 A、B 的顺序，<code>slot_mapping = [256,517]</code>。本轮输入边界 <code>query_start_loc = [0,1,2]</code>，含本轮的有效长度 <code>seq_lens = [129,6]</code>。前者切分本轮展平输入，后者限制读取的历史范围。交换请求顺序时，需要同步重排输入、块表行和元数据。</p>
<p>分块预填充时，若 A 已有 127 个 token，又处理位置 127、128、129，写入槽为 [1023,256,257]。总长度是 130，第一条新 query 只能看 0…127，还要有因果掩码阻止它提前看见后两条。图模式的 padding 行也不能成为真实写入。</p>
<p>请求结束时归还引用。启用前缀复用时，完整前缀块可以被其他请求命中，回收不能覆盖仍在使用的共享块。</p>
${refs(['sched',1159,'调度器向缓存管理器申请块'],['mgr',370,'KVCacheManager.allocate_slots'],['mgr',603,'结束时释放引用'],['Ablock',82,'计算批内映射'],['Akernel',98,'内核查表取槽'],['Autil',512,'组装公共元数据'],['Aact',326,'构造 AscendMetadata'])}`],
['进入 NPU 后端，区分写缓存和读缓存',`<p>普通因果注意力下，get_attention_context 取出层和本轮元数据。AscendAttentionBackendImpl.forward 拿到 K、V 后先走 reshape_and_cache，再走 forward_impl。</p>
${py(`# 简化伪代码，省略图捕获与专用分支。K、V、槽号须同序。
n = meta.num_actual_tokens
write_kv(k[:n], v[:n], meta.slot_mapping[:n], cache)
# 写完才决定怎样读。是否走 PA 还取决于后端判断。
if decode_only and no_sliding_window and pa_supported:
    y = paged_attention(q, cache, meta.block_tables, meta.seq_lens)
elif prefill_no_cache:
    y = fused_attention(q, k, v, causal=True)  # 本批 K/V 已齐
else:
    y = fused_from_pages(q, cache, meta)  # 含命中前缀和分块读`)}
<p>PA 指 Paged Attention，FIA 指 Fused Infer Attention。首次无前缀的 PrefillNoCache 可以传空的 block_table 给 FIA，直接用本轮 K/V。“无缓存”描述这次读取没有旧前缀，本轮写入仍要为下一步保留。DecodeOnly 也可能走 FIA。要在实际分支看 block_table、有效长度、掩码和算子视图。</p>
${refs(['att',673,'从 forward context 取缓存与元数据'],['Aact',109,'形状与支持的内核块长'],['Aact',1318,'普通 forward 的写入与计算顺序'],['Aact',1170,'DeviceOperator.reshape_and_cache 的入参'],['Aact',1248,'PA 与 FIA 的分支条件'],['Aact',853,'FIA 在各阶段的 K/V 来源'],['Aact',1102,'PA 调用与块表'])}`],
['新结构要改到哪一层',`<p>看下一步读取什么，历史能保留多久，算子需要怎样的排列。先和现有实现逐项比对，再确定改动范围。</p>
<table><tr><th>变化</th><th>优先检查</th></tr><tr><td>仅加输出门或换 MLP</td><td>模型 forward、权重加载。若 K/V 语义与形状兼容，可复用缓存。</td></tr><tr><td>部分层变成滑窗</td><td>逐层窗口、SlidingWindowSpec、分组、掩码和回收策略。混合分配器关闭时可能按全量分配。全注意力层仍需完整历史。</td></tr><tr><td>普通 MLA</td><td>先看已有 AscendMLABackend。若存压缩向量与位置分量，按各自宽度核算，读路径还要匹配吸收或展开逻辑。</td></tr><tr><td>另存索引或 scale</td><td>明确哪个层写、何时读、粒度、字节数和对齐。检查专用规格、分配、元数据、读写及块复制。</td></tr></table>
<p><b>反例。</b> 假设一个普通 MLA 层只存 512 维压缩向量和 64 维旋转位置分量，均为 BF16，每 token 是 (512 + 64) × 2 = 1152 字节。宽度已包含持久化内容，再乘 2 会重复计算。此例不含索引器、量化或其他状态。</p>
<p><b>若现有后端都不匹配</b>，先写小规模参考读写，列出状态名、每行字节、每页行数、生命周期和分片。若仅物理打包变化，核对已有规格能否表达。若新增状态改变页数或回收语义，再检查规格注册、缓存分组和单类型管理器。随后接入后端选择、shape、V2 分配与改形、metadata builder、写入和注意力读取两端。最后覆盖前缀复用、抢占、图模式，跨设备传输时还要验证两端布局协议。</p>
<h3>例题延伸 · 多出 16 维索引时怎么接</h3>
<p>假设每个 token 还有一行 16 维 BF16 向量，后续查询要先用它选位置，再取普通 K/V。假设索引与 K/V 同生同灭，块长一致。下面是一种设计草案，实际落地还需实现匹配的后端。</p>
<ol><li><b>报规格。</b> 把索引作为独立的缓存状态登记，使用唯一层名。每页增加 128 × 16 × 2 = 4096 字节，原 K/V 为 524288 字节，合计至少 528384 字节。先检查分组与合并条件，避免把 4 KiB 的索引页当作 512 KiB 的普通页。</li>
<li><b>分配和绑定。</b> 假设可与主缓存共用逻辑块号，索引仍要有自己的物理视图 [N,128,16]。参照 AscendSFAIndexerCacheSpec 理解“共用块号，独立存储”。如果分成不同缓存组，分别查各自的表，不能假设两组的物理块号相等。</li>
<li><b>写入和选取。</b> 元数据里确认索引写槽与本轮顺序一致。对位置 128 的查询，先限定 0…128，再按索引选出逻辑位置。若选中 3、127、128，按主缓存块表 [7,2] 取槽 899、1023、256。普通全量算子忽略索引，因此还要接入支持这些位置的读算子。</li>
<li><b>验证。</b> 对照参考模型，依次比对索引向量、选中的位置、读回的 K/V、注意力输出。再做整块复用、抢占和恢复，确认索引与主缓存同步。只移动 K/V 会让索引指向过期内容。</li></ol>
${refs(['Asp',226,'已有索引缓存规格与每页字节计算'],['Autil',1060,'按计划申请原始存储'],['Autil',1524,'为不同缓存状态创建视图'],['Aplat',248,'GQA、MLA、稀疏与压缩的分流'],['sp',646,'MLAAttentionSpec 的单份潜变量语义'],['Asp',122,'Ascend 专用缓存规格'],['Autil',672,'Ascend 分离 MLA 两个分量'],['Amla',126,'MLA 后端的缓存形状'],['Autil',167,'混合层对齐处理'])}`],
['在真实环境验收和定位首个错误',`<p>固定权重、配置、token ID、dtype 和运行器。确认 vLLM、Ascend 插件、CANN、torch_npu 的配套关系。单卡 eager 下关闭前缀复用和推测解码建立基线，再逐项开启。以下是测试计划，未在 NPU 上执行。</p>
<ol><li>参考模型禁用缓存，每一步重算前缀，保留最后位置的 logits。被测端按 prefill 加逐步 decode，强制输入相同 token。逐步比较，找首个偏离位置，再逐层查 Q、写入前 K/V、从对应槽读回的 K/V、attention 输出。</li>
<li>覆盖长度 1、127、128、129、255、256、257。另测 127+3 分块、两个不同长度请求交换顺序、共享完整前缀后各自续写、释放再复用、TP=1 与 TP=2。保持同样的 position IDs 和掩码。</li>
<li>记录最大绝对误差、相对误差和 top-1 差异。用同 dtype 的已知正确实现标定阈值，低精度或算子归约顺序可能引入差异。不要只看生成文字。</li></ol>
${py(`# 在普通 GQA 的 reshape_and_cache 中临时观察一小批。
# 仅限本地 eager 调试。把 NPU 张量搬到 CPU 会同步设备。
kc, vc = kv_cache[0], kv_cache[1]
for t in (kc, vc):
    print(t.shape, t.stride(), t.dtype, t.storage_offset())
n = attn_metadata.num_actual_tokens
print(attn_metadata.slot_mapping[:min(n, 8)].cpu().tolist())
print(attn_metadata.block_tables[:2, :3].cpu().tolist())
print(attn_metadata.seq_lens[:2].cpu().tolist())`)}
<p>首轮就错，先查权重、Q/K 归一化和 RoPE。首次 decode 才错，查写入、绑定和长度。跨块才错，查内核块长和偏移。混批才错，查请求行和 padding。单卡正确多卡错，先查本地头数和分片。症状本身不能证明根因。</p>
<h3>先在自己电脑上复现跨页和混批</h3>
<p>配套 <b>kv_probe.py</b> 只依赖 Python 3 标准库，用小向量做数值对照，不加载权重，也不测试 NPU 内核。保存后在文件所在目录运行 <code>python kv_probe.py</code>。四组对照应通过，最后一行应报告成功检出故意注入的串读。</p>
<button class="on" onclick="saveProbe()">保存 kv_probe.py ↓</button>
<details><summary>展开带中文注释的完整实验</summary>${py(probeSource)}</details>`] ,
['从逐层声明到最终页数，代码里看哪里',`<p>先将真实层号、类型、每卡状态形状、缓存 dtype、保留范围列成表。这里用 FSSFSS 作为教学简写，约定模型级 cache_config.sliding_window 为空，各层独立指定窗口。若模型有全局窗口，需先核对回退逻辑。</p>
${py(`# 每一层构造 Attention 时声明窗口。这里假设没有全局窗口。
# 实际从模型配置和层号取类型。字母串只用于这个例子。
kind = "FSSFSS"[layer_idx]
window = 256 if kind == "S" else None
self.attn = Attention(
    num_heads=32, num_kv_heads=8, head_size=128,  # TP=1
    scale=128 ** -0.5, cache_config=cache_config,
    per_layer_sliding_window=window,
    prefix=f"model.layers.{layer_idx}.self_attn.attn",
)`)}
<p>模型构造后，Attention.get_kv_cache_spec 按层返回 FullAttentionSpec 或 SlidingWindowSpec。引擎把所有层的规格交给 get_kv_cache_groups，再根据各组规划 KVCacheConfig。调度层管理的是同组块表。后端为选算子建立的 AttentionGroup 还可能进一步细分。</p>
${py(`# 仅调试使用。在 V2 allocate_kv_cache_main 入口检查实参。
# 这时已完成规划，无需在模型 forward 中手动创建组。
cfg = kv_cache_config
print("池内块号数", cfg.num_blocks)
print("内核块长列表", kernel_block_sizes)
for gid, group in enumerate(cfg.kv_cache_groups):
    spec = group.kv_cache_spec
    print("组号", gid, "本组层名", group.layer_names)
    # 聚合规格可能为每层单独记录页宽，不能拿整组字节当作单层值。
    by_layer = getattr(spec, "kv_cache_specs", {})
    for name in group.layer_names:
        s = by_layer.get(name, spec)
        print(name, type(s).__name__, s.block_size, s.page_size_bytes,
              getattr(s, "sliding_window", None))`)}
<p>单卡全量例子。每层一页 512 KiB，36 层同组，一个块号占 18 MiB。9 GiB 预算得到 512 个块号，相当于 18,432 个单层页的存储，含空块。若提示 128 个 token，生成 2 个但只回填 1 个，T=129。请求占 2 个块号，即 72 个单层页，共 36 MiB。</p>
<p>混合例子。FSSFSS 启用混合管理时分三组，每组两层，每个块号 1 MiB。T=513，最后位置 512，全量组看逻辑页 0…4，两个窗口组各看位置 257…512，落在页 2…4。共需 5+3+3=11 个块号，展开是 22 个单层页，占 11 MiB。若把所有层按全量分配，合为 1 组，需 5 个块号，每块号 3 MiB，共 15 MiB。比较时必须同时看块号数和每块字节数。</p>
<p>以上按单步解码时的保留范围计算。长 prefill 可能有更多在途数据。真实请求要查每组块表和空块标记，前缀共享时按实际物理块去重。池大小以最终 num_blocks 为准，单层 K 与 V 合计一页。</p>
${refs(['att',263,'逐层窗口与全局窗口的优先级'],['att',604,'从窗口和后端得到逐层规格'],['conf',2252,'分组入口'],['sp',1234,'异宽同类型能否合组'],['conf',1588,'从组求每块字节数'],['conf',2760,'取各 rank 最小块数'],['Autil',1441,'建议查看规划结果的位置'],['single',681,'过期整页的回收与空块标记'])}
${ext('https://docs.vllm.ai/en/latest/design/hybrid_kv_cache_manager/','vLLM 混合缓存管理器设计说明（最新版）')}`]

];
function book(idx=-1){
pop('源码手册',`<div class="eyebrow">vLLM 0.30.0　×　vLLM-Ascend 0.30.0.post2</div><p>主线采用 Model Runner V2，普通 GQA、因果全注意力、BF16，未启用稀疏、跨卡上下文并行或特殊后端。示例和中文注释均为教学编写。源码链接固定到上述版本，联网后可查原文。</p><p class="small">${ext('https://docs.vllm.ai/projects/ascend/zh-cn/latest/community/versioning_policy.html','官方配套表')}　·　${ext('https://huggingface.co/Qwen/Qwen3-8B/blob/main/config.json','Qwen3-8B 配置')}　·　${ext('https://elvisqy.github.io/deepseek_tutorials/deepseek-v41-flash-game/','闯关形式参考')}</p>`+sections.map(([t,b],i)=>`<details id="d${i}" ${i===idx?'open':''}><summary>${i+1}　${t}</summary>${b}</details>`).join(''));
if(idx>=0) $('dialog').scrollTop=$('d'+idx).offsetTop-78
}
