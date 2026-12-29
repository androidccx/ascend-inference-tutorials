"""把案例里要用到的概念放回第一次接触它的方向。目录、检索和返回链接共用这份清单。"""
from dataclasses import dataclass
from html import escape
import re

from .films import films
from .flows import flow
from .foundation_films import extras

references = {
    'v41': ('模型说明', 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash'),
    'code': ('公开参考实现', 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/main/inference/model.py'),
    'cfg': ('公开模型配置', 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/main/config.json'),
    'mhc': ('mHC 论文', 'https://arxiv.org/abs/2512.24880'),
    'att': ('注意力论文', 'https://arxiv.org/abs/1706.03762'),
    'ds': ('DSpark 论文', 'https://arxiv.org/abs/2607.05147'),
    'spec': ('投机采样论文', 'https://arxiv.org/abs/2211.17192'),
    'comm': ('PyTorch 集合通信', 'https://docs.pytorch.org/docs/stable/distributed.html#torch.distributed.all_to_all_single'),
}

@dataclass(frozen=True)
class Topic:
    scene: str
    title: str
    lesson: str
    step: str
    why: str
    effect: str
    aliases: str = ''
    refs: str = ''

# 每个词条对应一段四步动画。已有动画直接复用，避免手算、解说和讲义各讲一套数字。
basics = {
'start': [
    Topic('home','预填充与解码','schedule.budget','input',
        '把模型想成每次只接一句话的下一小段。分词器把文字切成小片段，每片叫一个 token（词元），可能是半个词，也可能是几个字。模型先一起读完已知输入，叫预填充（Prefill）。根据末尾的分数选出第一片，接着把刚选中的片段喂回去，叫解码（Decode）。',
        '发一段很长的合同，只问一个地名，开头可能等得久。让模型接着写几千字，选出第一片后还得反复计算。先分清用户等的是开头，还是后面一片片的输出。','token prefill decode 自回归 词元'),
    Topic('metrics','首字延迟与输出间隔','metrics.clock','cost',
        '在对话框按下发送，到第一次看到输出，叫首词元延迟（TTFT）。相邻两次词元到达之间隔了多久，叫 ITL。把第一片之后的总时间除以剩下的词元数，就是常用的平均每词元用时（TPOT）。',
        '四个词元只有三个间隔。若三个间隔分别是 5、5、50 毫秒，平均是 20 毫秒，你依然会感到最后那一下停顿。只输出一个词元时没有间隔。流式接口若一次发多个词元，还要区分网络包和词元。','TTFT ITL TPOT 首字时间 延迟'),
    Topic('schedule','连续批处理与预算','schedule.join','cost',
        '几个人一起做同一道工序，能共用一次读入的模型权重。把多条请求合在一次计算里叫批处理。每轮都能换掉已完成的请求、加入新请求，就叫连续批处理。调度器要同时看能容纳多少条请求、这一轮能算多少个位置、还有多少缓存。',
        '一次能算 8 个位置时，甲续写占 1 个，乙就能读 7 个。若甲这轮改为占 5 个位置验证草稿，乙最多读 3 个。甲可能提早完成，乙看到第一个字却可能更晚。','batch 并发 调度 token预算 continuous batching'),
    Topic('sample','分数、概率与采样','sample.scores','scores',
        '每轮模型给词表里的每个候选一个原始分数，叫 logit。贪心解码直接选分数最高的。想让同一个开头有不同续写，就用 Softmax 把分数变成合计为 1 的概率，再按概率抽签。温度越低，领先者通常越占优势。',
        '两个候选若概率是 0.8 和 0.2，贪心总取第一个，抽签也可能取第二个。0.8 表示模型倾向写它，不能据此断定合同有八成概率答对。比较两个实现时先固定选词规则。','logits softmax temperature greedy 温度 贪心'),
    Topic('tail','吞吐量与 P95','metrics.average','evidence',
        '吞吐量回答“一秒服务了多少”，这里数最终交给用户的输出词元。分位数回答“慢的人要等多久”。把用时从小到大排，按向上取整的办法，100 条中的第 95 个就是 P95。它后面还有 5 个位置。',
        '动画只有五条请求，按这个定义，向上取整 5 × 0.95 得第 5 条。P95 碰巧就是最大值。真实比较需要更多样本，还要保持输入长度、输出长度和并发条件可比，丢弃的草稿不计入产出。','吞吐 性能 P99 长尾 分位数 端到端'),
],
'primer': [
    Topic('fields','读懂模型配置','reader.config','input',
        '先把配置里的数字分成三类。层数告诉你这套计算要重复几次，隐藏宽度告诉你每个词元带着多长的一行数字，注意力头数和每头宽度则描述查询如何展开。多模态模型还要先区分文本和视觉部分。',
        'V4.1-Flash 文本主干有 40 层，编号从 0 到 39。输入一行有 5,120 个数，投影后查询可以展开成 64 × 512 个数。这里算的是查询宽度。历史要存多大，还得看键和值的布局及压缩方式。','config.json text_config hidden_size 读模型','cfg'),
    Topic('routeword','词元、编号与向量','reader.token','input',
        '编号像书架上的索引，编号 18 并不比 9 更接近两倍的意思。模型用编号在嵌入表（Embedding）里找到一行数字，这行数字叫向量。后面的层才能对这些数字做运算，结合上下文改变它们。',
        '两个“行”若是同一个编号，查到同一行。前面分别写着“银”和“步”，两处“行”的表示就可以不同。换了聊天模板，角色标记和换行也可能改变输入编号，排查时先对齐输入。','embedding tokenizer 聊天模板 向量'),
    Topic('matrix','矩阵与线性层','reader.shape','scores',
        '一句话有好几个词元，把每个词元那行数字摞起来，就是一张矩阵。线性层拿一套学好的权重，把每行改写成一组新的特征。每个输出都来自输入与一组权重对应相乘后求和，有时还要加偏置。',
        '动画按输出通道把权重排成行，所以用一行输入去对一行权重，等价于把权重转置后做矩阵乘。两行输入各有三个数，权重有两组，每组三个数，输出就是两行两列。先核对配对的长度是否相同，再核对输出形状。','矩阵乘 Linear matmul 形状 转置'),
    Topic('query','注意力与 Q、K、V','reader.attention','history',
        '读“货物送达哪里”时，模型要从前文找线索。当前要找什么叫查询 Q，历史里每个位置拿来比对的特征叫键 K，能取回的信息叫值 V。拿 Q 和各个 K 算匹配程度，转成权重，再按权重把 V 加起来。因果遮罩让当前词看不见未来的答案。',
        '同一份历史，问发票和问货物时，Q 可以不同。动画里只改权重，两个旧值就能算出不同结果。因此可以保存旧 K、V，每次问新问题仍要计算当前的注意力。','attention causal mask 遮罩 Query Key Value','att'),
    Topic('pattern','多头与共享 KV','reader.attention','history',
        '同一段话可以同时从几个角度找线索，每个角度叫一个注意力头。标准多头注意力（MHA）给每个查询头配一套键和值。分组查询（GQA）让一组查询共用一套。多查询（MQA）让所有查询共用一套。',
        '四个查询头在动画里分别搭配四套、两套、一套 KV。每套大小相同、没有额外复制时，单层历史用量随套数变化。再看窗口允许读多少位置。头的共享和位置的限制是两个不同问题，遇到压缩注意力还得另查布局。','GQA MQA MHA 查询头 KV heads'),
    Topic('inside','前馈网络和残差','reader.decoder','history',
        '一层有两种工作。注意力从别的位置取线索，前馈网络（FFN）把每个位置收到的特征再加工。为了让原有信息也能往后走，常见做法是给子层留一条旁路，把输入和加工出的更新相加，这叫残差连接。',
        '某个分量原来为 6，子层只要学会加上 −2，就得到 4。即使更新是 0，原值也能传下去。MoE 可以替换其中的前馈部分，注意力和残差仍各有工作。','decoder FFN MLP residual 隐藏状态'),
    Topic('mix','多路残差 mHC','reader.decoder','history',
        '一条残差旁路只能带着一份表示往前走。mHC 让多路表示并排保留，先混合出一份输入给子层，再把子层更新按不同力度写回。旧路彼此混合时，系数非负、每行每列之和接近 1，目的是减少反复叠加带来的失控放大。',
        'DeepSeek-V4.1-Flash 的配置是四路。动画缩成两路，先看 2 和 6 混成 3 和 5，旧值总和仍是 8。加上子层更新后总和就可以改变。多路要读写更多数据，但四路并不要求把同一子层完整算四遍。','mHC hc_mult 多路连接 残差流 Single-Pass','mhc cfg code'),
    Topic('engrams','条件记忆 Engram 与门控','reader.weights','input',
        '“银行”这种常见组合每次都从头推导，可能浪费计算。Engram 用相邻几个词元的编号组合（n-gram）去查训练学到的表。当前上下文再决定这条提示放进来多少，这个调节过程叫门控，就像给提示调音量。',
        '相同的词组可以共用表项，却不保证门开得一样大。表属于模型权重，可以跨请求共用。KV 是读某一段前文算出的历史。查表还要搬数据，能省多少时间取决于表在哪里和读取速度。','Engram ngram 条件记忆 门控 gate','v41 code'),
    Topic('requesttrip','框架和设备插件','bridge.roundtrip','input',
        '输入一句话后，需要有人排队、分缓存、调用模型、把结果送回。vLLM 负责组织这条流程。vLLM-Ascend 把它接到昇腾设备上，提供平台、运行器、注意力后端和适用的算子实现。模型结构决定要算什么，后端决定怎样在设备上做。',
        '能识别设备只说明第一步成功。换新模型，接着要核对模型类、权重形状、缓存规格和首个输出。设备调用成功也可能因为行序错了，给出另一个人的答案。','平台插件 runner worker 对接 注册'),
],
'model': [
    Topic('nestcall','一次前向计算','forward.nest','exchange',
        '把输入交给模型，顺着已经训练好的计算步骤得到表示，这趟计算叫前向（forward）。模型调用一层，一层再调用注意力和前馈模块。遇到专家层时，路由就在这趟计算里面发生。模型返回的隐藏状态还可以交给输出层，换成词表分数。',
        '像翻书时夹了几张书签。小模块说“返回”，只表示回到调用它的上一层。想知道谁做路由、谁挑下一个字，先看眼前返回的是专家编号、特征向量还是词表分数。','forward 调用栈 hidden states logits'),
    Topic('kv','历史缓存与滑动窗口','kv.read','history',
        '生成下一个词时，前文在各层算过的键和值还能用。把它们留下叫 KV Cache。窗口注意力只直接看最近一段，限制每次读取的长度。物理存储则按固定大小的块分配，窗口起点每次前移一格，就可能跨过块边界。',
        '窗口和块都长 128。看第 1～128 格只碰一块，看第 2～129 格要从第一块拿 127 格、第二块拿 1 格。仍只读 128 格。理解这一点，才能给跨块的读取准备正确的块表。','SWA sliding window KV Cache 窗口'),
    Topic('bytes','块长、分组和页大小','kv.groups','history',
        '块长（block size）按位置数算，页大小按字节算。先问一层每个位置要存多少数，每个数几字节，再乘这页实际存的位置数。可以共用一套分配规则的层组织进缓存组，组内各层仍然要分开保存内容。',
        '教学例子每位置 512 个数，每数 2 字节，得到 1,024 字节。128 个位置就是每层 131,072 字节。四层合计 524,288 字节。算池容量还要看对齐、组间共享的物理布局和可用预算，不能把一层的字节数当全组总量。','block_size page group 分组 131072'),
    Topic('ring','为什么状态可以循环写','kv.layer','history',
        '有的层只需要最近几步的中间状态。把固定数量的槽首尾相接，用到末尾就从头写，叫环形缓冲。前提是即将覆盖的那份旧状态已经不会再用。它与需要长期保留的历史承担不同任务。',
        'G1 的例子有 32 行，从第 0 行编号。第 1 个位置写第 0 行，第 32 个位置写第 31 行。第 33 个位置的下标是 32，32 除以 32 余 0，正好绕回第 0 行。已压缩的记录另存 G0。实际行数要根据哪些旧状态仍会被用到来定。','G1 环形状态 ring buffer'),
    Topic('pool','预算能分出多少页','kv.pages','history',
        '先弄清申请一个块号，底层要在哪几列各留一页。动画里的不同组轮流使用同一批块号，每一列要能放下该列最宽的页。把各列最大值相加，才是多给一个块号要多留的字节数。',
        '前三列各预留 131,072 字节，末列留 128 × 1,154 = 147,712 字节。合计 540,928 字节。1 GiB 是 1,073,741,824 字节，整除得到 1,984 个块号，每列各有 1,984 页。四列共 7,936 个分片，按同一块号成套使用。若还有系统预留，可交给请求的数量会更少。','page 页数 num_blocks 预算 容量'),
    Topic('sparse','稀疏注意力 CSA2','kv.layer','history',
        '长合同里绝大多数位置与当前问题无关。稀疏注意力先挑一部分较早的历史，再在选中的位置上细算。压缩是把多处信息合成更少的记录，稀疏选择是决定读哪些记录。两者可以同时用。近处的窗口还有自己的读取路径。',
        '在 V4.1-Flash 的这个例子里，L20（Full）建立可共享的历史和候选块，L24（Reindex）在候选内重新选，L26（Reuse）沿用选位。共享能减少重复工作。若早期漏掉了交付条款，后面仅靠这批候选就补不回来。动画把候选块画小了，窗口和其他层仍可能带来线索。','CSA2 索引 TopK 跨层共享 Full Reindex Reuse 压缩 长文召回','code cfg'),
    Topic('selectpath','混合专家 MoE 与路由','moe.router','exchange',
        '在前馈层里准备许多可选的子网络，每个叫专家。路由器（Router）给当前词元的向量打分，挑出分数靠前的 K 位，这叫 Top-K。选中的专家各算一份，再按路由权重合起来。有些层还设有每行都经过的共享专家。',
        '动画只选两位，路由贡献合计 5，共享分支再加 1。多准备专家能增加模型容量，每行只需运行其中一部分。选得不合适会改变输出，大家都选同一位又可能让一张卡排长队。','MoE Router 路由器 Top-K shared expert 专家权重','code'),
    Topic('moe','路由权重怎么用','moe.weights','exchange',
        '专家编号决定找谁算，路由权重决定算完用多少。把各专家给同一个位置的输出乘以各自权重，再逐项相加。共享专家走自己的分支。模型还可以规定一个系数，把路由分支整体放大或缩小。',
        '回到 V4.1-Flash 的打分选路示例，从 384 位路由专家里选 6 位。专家 96 的一个分量为 4，权重为 0.12，贡献就是 0.48。六份合计 2.12，乘 1.5 再加共享分支的 0.50，得到 3.68。跨卡前后要用同一套对应关系。','Router 路由权重 加权和 shared expert','cfg code'),
    Topic('dspark','投机解码与 DSpark','dspark.dspark','speculation',
        '平常要让大模型一步步写。投机解码先让较轻的草稿模型猜几步，再让目标模型一次检查多个位置。DSpark 利用目标模型的中间特征做草稿，结合并行预测和轻量的逐步处理，尽量用更小的代价提出多个候选。',
        '先按贪心理解。第三格“欢”被改成“爱”，后面的字依据旧前文猜出，必须放弃。前两格加一次纠正，共前进三格。全中时，若未遇停止条件，目标还可给出下一格。通过只说明符合目标模型，目标本身也可能答错。','DSpark speculative decoding 草稿模型 目标模型 投机解码 验证','ds v41'),
    Topic('confidence','连续通过与送验长度','dspark.budget','cost',
        '验证靠前的字才有机会用到后面的字。草稿对下一格有多大把握叫置信度。它只是估计，能否接受由验证规则决定。把“前面全通过时这一格通过的机会”依次相乘，得到能连过这么多格的概率。',
        '例子里每轮平均通过 0.9 + 0.81 + 0.162 = 1.872 格草稿。第三格平均只多贡献 0.162 格，还会占用验证位置。判断送验多长，要比较每轮总时间除以平均确认的词元数，并考虑同一批里别人的等待。','置信度 条件概率 接受率 DSpark 动态长度 草稿长度','ds'),
    Topic('reject','随机采样怎样验草稿','dspark.acceptance','speculation',
        '目标模型如果也要抽签，光看两个模型的第一名是否一样，保不住目标的概率分布。经典投机采样让草稿先抽一个候选。若目标给它的概率更高就接收，否则以“目标概率 ÷ 草稿概率”的机会接收。',
        '被拒绝时，从目标比草稿多出的那部分概率重新抽，先去掉负差，再把剩余部分按比例放大到总和为 1。这样保证的是理想条件下的分布，单次文字可以不同。这是经典算法示例，具体后端支持哪种验证模式还要核对。','拒绝采样 rejection sampling 概率校正 残差分布','spec'),
],'device': [
    Topic('npu','芯片怎样算矩阵乘','npu.gemm','cost',
        '矩阵乘把输入的一行和权重的一列对应相乘再相加。通用矩阵乘常写作 GEMM。昇腾 NPU 的 Cube 单元擅长成块做乘加。数据最初放在容量较大的全局内存里，计算前需要搬到靠近计算单元的小块片上存储。',
        '两个分量也能手算，2 × 4 + 3 × 5 = 23。一次可以搬一片数据供多次使用。若大部分时间都在等数据，只增加乘法速度，整轮时间也不会按比例缩短。','GEMM Cube HBM 内存带宽 NPU'),
    Topic('groupsmm','分组矩阵乘 GMM','npu.gmm','exchange',
        '多位专家用的权重不同。若给每位专家都单独启动一次小矩阵乘，准备工作可能占去很多时间。Grouped MatMul（GMM）把多个矩阵乘放在一次调用里描述，每组指明自己的输入范围和权重。',
        '三行交给两位专家，重排成 A、C、B，分组大小是 2 和 1。先检查每组边界，再核对行序。组大小很不均匀时，一次调用也可能有不少计算单元等活。','Grouped MatMul GMM 分组矩阵乘'),
    Topic('op','算子和 RMSNorm','op.numbers','scores',
        '把输入变成输出的一项规定运算叫算子。比如 RMSNorm 用一整行数字的典型大小给这一行调整尺度，避免大小差异遮住特征。先平方求均值再开方，最后各分量除以这个数并乘自己的权重。实际还会加一个很小的稳定项。',
        '3、4、0、0 的平方和是 25，除以 4 再开方是 2.5。忽略稳定项且权重全为 1，就得到 1.2、1.6、0、0。若把两个请求混在一起求均值，彼此就会错误地影响结果。','算子 均方根 归一化 RMSNorm'),
    Topic('archive','精度、量化与权重大小','op.opcheck','scores',
        '同一个数在设备里要用有限位数保存。减少位数能少占内存，却可能让两个接近的数写成同一个值。常见整数定点量化还要选一个刻度，把一段实数映射到有限个整数，再用刻度还原近似值。',
        '动画先只比较存储位宽。再想一个量化例子，刻度是 0.1 时，1.04 舍入到 10，读回 1.0。小误差可能无关紧要，也可能让两个候选交换名次。评估时既要量实际搬运和计算开销，也要测答案。','量化 BF16 FP16 INT8 舍入'),
    Topic('margin','分差与首处分叉','op.opcheck','scores',
        '两个实现算出的分数略有差别，要先看领先者比第二名多几分，这叫分差。用贪心策略时，只要最高分的位置不变，这一步仍选同一个词元。一旦名次交换，下一步的输入就已经不同了。',
        '动画后半段换了放大刻度，让你看清 0.03 能越过 0.01 的差距。定位时找到第一次选出不同词元的位置，给双方同样的前文，比较前几名和原始分数。再查偏差来自输入、缓存还是算子。','margin 数值误差 logits 分差 准确度'),
    Topic('fusion','算子融合与搬运','fusion.traffic','cost',
        '两步运算紧挨着时，第一步的中间结果可能先写回全局内存，再被第二步读回来。融合让一个执行单元接着做两步，中间值有机会留在片上，省掉一次写和一次读。',
        '先跟着动画中的 1.7616 走一遍，再把写出和读回划掉。若中间结果还要给别的分支用，或者片上空间放不下，节省会打折。验证时先比较输出，再量相同输入下的整段时间。','fusion kernel 融合 访存'),
    Topic('graph','图捕获与重放','graph.buckets','cost',
        '主机逐个向设备发指令也花时间。图捕获先把可重复的一串设备操作和依赖关系记录下来。重放时给固定的输入缓冲区填新数据，按记录的顺序执行，减少反复提交的开销。',
        '同一张图读到 5，能重新算出 12。请求行数经常变化时，可准备几种固定大小的图，这些规格叫桶。若 5 行用 8 行的桶，另 3 行需要妥善隔离，补齐的工作量也要算进去。','ACL Graph capture replay 图模式 桶 padding'),
],
'parallel': [
    Topic('pp','流水线并行 PP','pp.pp','history',
        '一个模型的层太多，可以把前半段放到卡 0，后半段放到卡 1。这叫流水线并行（PP）。同一小批得先做前半段，卡 0 交出中间结果后就能接下一批，两张卡才有机会同时忙起来。',
        '两段处理三个小批，各段用时相同，理想情况需要四格时间。开头和末尾各有一段在等，这叫流水线气泡。模型若跨层共享历史，还要确认接收端能取到它依赖的数据。','PP 流水线气泡 pipeline 微批'),
    Topic('tp','张量并行 TP','tp.combine','exchange',
        '一大张权重表放不下一张卡时，可以把同一层的矩阵沿某个维度切开，让多卡共同完成这一层。这叫张量并行（TP）。切的是求和方向时，每张卡只能算出部分和，最后得加起来。',
        '图中 7 和 25 合成 32。若每张卡都重复加同一份偏置再相加，最终就多加了一次。切分方向决定下一步该求和、拼接，还是继续用分片。','TP 张量并行 归约'),
    Topic('collective','集合通信与归约','tp.combine','exchange',
        '一组参与计算的进程彼此交换数据，叫集合通信。组内每个参与者有自己的编号（rank）。All-Gather 让每人拿到所有分片。All-Reduce 先把相同位置的数按规则合起来，再让每人都拿到结果。Reduce-Scatter 则把合并结果分段交给各人。',
        '下一步要完整列表就拼接，只要总和就归约，若只要总和的一部分还可分片。所有参与者得按约定加入。同样搬了两个数，选错通信操作，下一层拿到的意义就变了。','All-Gather All-Reduce Reduce-Scatter rank 集合通信','comm'),
    Topic('ep','专家并行与分发 Dispatch','ep.dispatch','exchange',
        '专家并行（EP）把不同专家的权重放在不同卡上。路由器先选逻辑专家，映射表告诉运行时专家在哪张卡。分发（Dispatch）再按目的地整理输入，把每个专家需要的特征送过去，同时保留回程所需的对应关系。',
        '一行选六位专家，可能只涉及四张卡。有的后端去同一卡只传一次特征，再在接收端拆成多份任务。因此专家任务数、去往几张卡、真正过网的字节数要分开算。','EP Dispatch 专家并行 分发 路由'),
    Topic('alltoall','全互换 All-to-All','ep.dispatch','exchange',
        '大家各有几封信，每封写着不同收件人。全互换让每位参与者分出给不同人的那一份，再收齐别人给自己的份。它适合把按来源排好的词元改成按专家所在卡排好。实际有的方向可以是零份，收发双方要对齐数量。',
        '动画里的 A1 只去卡 1，卡 0 留 A0。若用 All-Gather，两卡都会拿到全部四份。Dispatch 和 Combine 描述要完成什么工作，全互换是搬数据的一种办法，框架也可以用融合通信算子。','All-to-All alltoall A2A 全互换 通信量','comm'),
    Topic('dpkeys','分发时怎样记住来处','dp.keys','exchange',
        '两行可能都选中同一个专家，只看专家号分不出是谁。想把计算结果送回去，逻辑上至少要能还原来源、原始行、这行选中的第几个分支。路由权重也要和这个分支对得上。',
        '可以把这三项想成回程票。实际实现能通过计数、排列顺序和索引表共同还原它，未必每份数据都附三栏文字。试着盖住原始行号，问自己能否区分同去 E383 的 A 和 B。','Dispatch 元数据 映射 专家槽 反向索引'),
    Topic('dpslots','合并结果 Combine','dp.slots','exchange',
        '专家算完交回的是向量，不是下一个字。Combine 沿分发时保留的对应关系，把贡献归还给原来的行，并在正确的阶段用路由权重合并同一行的多份结果。真实实现可能提前乘权重，整条路径只能乘一次。',
        '每行有六个分支且从 0 编号时，可以把行号乘 6 再加分支号。第 0 行第 5 号落在 5，第 1 行第 1 号落在 7。即使 7 先回来也不能填到 5。这个编号例子对应动画中的具体实现。','Combine 加权求和 结果归位 回传'),
    Topic('dpmeta','两份请求进度怎样互相看见','dp.meta','exchange',
        '两份数据并行副本各自接单，彼此无法直接看见对方的本地队列。需要一起计算时，可以约好各自在表的一列填本轮长度，再用一次集合通信交换信息。每一列只有一个来源时，按列求和就能拼出完整的表。',
        '动画演示使用求和归约的分支。DP0 交出 [8, 0]，DP1 交出 [0, 3]，两边都得到 [8, 3]。若只加两个总数，就只知道合计 11。长度表说明各自有多少行，专家去向要等进入模型、执行路由后才知道。','DP AllReduce 同步 元数据 长度表 DP1'),
    Topic('dprows','数据并行 DP 和占位行','dp.rows','exchange',
        '数据并行（DP）让不同副本分别处理各自的请求。若这些副本又共享一个专家并行组，某个副本没接到本地请求，也可能被其他副本选中来算专家。大家需要协调进度，空闲一端有时要构造占位输入，参加同一轮前向。',
        '在这段分发示例里，发送掩码把 DP1 的占位行挡住。DP0 发来的是真实任务，在 DP1 的接收区交给本地专家。两边都可以有“第 0 行”，要看来自哪个缓冲区、哪个阶段。','DP dummy forward padding mask 空跑 is_padding'),
    Topic('dpcost','同步等待与空跑代价','dp.idlecost','cost',
        '多卡共同做一件事，最早准备好的一方也可能要等其他人。决定一轮何时结束的那串相互依赖的工作叫关键路径。没有本地输出的前向仍可能占用主机调度、设备计算和通信资源。',
        '沿动画找出真实行最早什么时候能发出去。若它被另一端的准备拖住，等待可能拉长输出间隔。若两边工作重叠，不能把所有时长直接相加。给远端真实词元做的专家计算也要单列。','同步 空跑 性能劣化 dummy 关键路径'),
    Topic('eplb','专家负载均衡 EPLB','eplb.move','exchange',
        '不同输入喜欢的专家不同。有一张卡排着长队，其余卡已经空下来，整批仍得等它。专家并行负载均衡（EPLB）根据负载调整专家的放置，或让热门专家有相同权重的多个副本，把工作分给它们。',
        '路由器选的是逻辑专家，负载均衡处理由哪个物理副本接活。副本权重和行映射必须正确。比较收益时看最忙卡的时间，还得算复制权重、额外显存和通信的代价。','EPLB 热点 副本 负载均衡'),
],
'pooling': [
    Topic('apc','前缀复用与上下文','apc.limit','input',
        '前面读到的内容会影响后面每个位置的特征。请求开头一段完全相同且模型、位置和其他计算条件一致，才可能直接沿用相应的历史。自动前缀缓存（APC）帮我们寻找这些已经算好的完整块。',
        '块长 4，第 6 个词元改了。第 1 块可能复用，第 2 块需要重新计算，第 3 块即使表面文字相同，前文也变了。复用少算的是读入阶段的工作，后面生成仍要继续。','APC prefix cache 前缀命中'),
    Topic('pooling','缓存池与取回成本','pooling.profit','input',
        '把多个请求或实例能用的缓存交给一处统一管理，叫缓存池化。请求先查自己手上已有几块，再查池里有几块能用，缺的部分才需要搬。取回来后还要放到本机能正确读取的位置。',
        '动画里池中有三块，自己已有第一块，所以只补两块。若传输和等待超过重算所需时间，即使命中了，首字也可能更晚。还要核对模型版本、布局、可见范围和位置，避免读错上下文。','KV 池化 命中率 远端 缓存池'),
    Topic('embed','向量池化与掩码','embed.method','input',
        '查找相似句子时，需要让长短不同的句子各有一个固定长度的表示。把一句话的多行向量汇成一行，也叫池化（Pooling）。常见办法是取有效行的平均、取最后一个有效位置，或取模型约定的特殊位置。',
        '两句一起算时，短句补齐的行只为凑形状，不能算进平均数。向量池化改变输出的表示，缓存池化改变数据放在哪里。换了训练时约定的取法，检索排序也可能变。','MEAN LAST CLS embedding pooling 向量检索'),
],
'architecture': [
    Topic('arch','从服务请求到设备','arch.surface','input',
        '把推理服务分成几个问题看。谁接收请求，谁分配实例，谁把多条请求排成一批，谁在设备上计算。客户端能看见接口和响应时间，调度器、运行器和设备内核则需要各自的证据。',
        '拿 DeepInfra 的公开服务接口与自建 vLLM-Ascend 对照时，只比较能验证的同一层。第二次回复更快可能来自排队变化或前缀命中，只凭接口用时，推不出服务内部采用哪种缓存实现。','DeepInfra API 服务 架构 引擎'),
    Topic('pd','预填充和解码分离','pd.ids','cost',
        '读长输入和持续续写对计算、带宽与延迟的要求不同。把两段交给不同实例叫 PD 分离。P 负责读入，D 接手续写。两边用的物理块号可以不同，但必须对齐同一条请求的逻辑位置和各层状态。',
        '知道下一个字还不够，D 也要能读到此前的历史。交接的等待和传输可能抵消分开排队的收益。比较时把首字和第二个字的间隔也记下来，免得漏掉中间的停顿。','P/D 分离 PD disaggregated 交接'),
    Topic('port','适配正确性与对照','arch.verify','evidence',
        '接入新模型时先选一条可信的参考路径，固定模型权重、输入编号、位置和选词规则，一次只改一项。整段计算与先算前缀再追加，逻辑上应在同一位置给出相符的分数。这样能单独检查缓存读写。',
        '让第 129 个位置刚好跨过 128 的边界，再比较最后一行。若短输入正确、跨块后才错，先查位置和块映射。若从开头就错，回查输入、权重和第一层。数值容差需要结合数据类型和任务判断。','参考实现 对照 正确性 适配 验证'),
    Topic('quality','一致率与任务准确率','arch.verify','evidence',
        '检查实现时，问题是“这两条计算路径是否给出了相同结果”。检查任务时，问题是“结果和标准答案是否相符”。前者可以比较逐题输出，后者需要独立的标准答案或明确评分规则。',
        '四题里两个实现犯了同一个错误，所以完全一致也只有 75% 答对。评价投机解码还要单看草稿通过多少，以及每秒实际交付的词元数。随机生成时需要多次抽样比较分布，逐字相同并非必要条件。','准确率 质量 评测 一致性 准确度'),
],
}

library = {**films, **extras}
lookup = {t.scene: (group, t) for group, entries in basics.items() for t in entries}
assert len(lookup) == sum(map(len, basics.values()))
assert extras.keys() <= lookup.keys() <= library.keys()

def url(scene):
    return f'directory-{lookup[scene][0]}.html#base-{scene}'



# 沿着同一个具体问题跳到另一个方向，不必先学完当前方向的所有内容。
related = {
    'home': ('kv','续写时，为什么不用重读整篇？'),
    'metrics': ('pd','首字到了，第二个字为什么要等？'),
    'schedule': ('confidence','草稿占了几个验证位置，值得吗？'),
    'sample': ('reject','草稿和目标偏好不同，还能按原概率抽签吗？'),
    'tail': ('dpcost','有些卡等得久，整轮会变慢吗？'),
    'fields': ('bytes','这些字段怎样换算成缓存字节？'),
    'matrix': ('tp','一行太宽，怎样分给两张卡？'),
    'query': ('sparse','合同太长，全读一遍太贵怎么办？'),
    'pattern': ('kv','历史有几套和能读多远有什么区别？'),
    'inside': ('selectpath','换成许多套前馈网络，谁来选？'),
    'mix': ('sparse','多路残差和跨层共享历史各传什么？'),
    'engrams': ('apc','查到同一条提示，可以复用前文吗？'),
    'requesttrip': ('nestcall','运行器调用模型后，谁调用谁？'),
    'nestcall': ('inside','一次层调用到底做了什么？'),
    'sparse': ('pp','用到前面层的数据，跨卡怎么接？'),
    'pool': ('pooling','自己的空间不够，能从哪里取回历史？'),
    'moe': ('ep','选出的专家散在不同卡上，怎么送过去？'),
    'dspark': ('quality','草稿都被接受，答案就一定对吗？'),
    'confidence': ('schedule','多验几格，会挤掉谁的位置？'),
    'reject': ('sample','从原始分数到抽签概率还要哪一步？'),
    'groupsmm': ('dpslots','算完的结果怎么回到原来的行？'),
    'margin': ('sample','如果改为随机抽签，比较方法还一样吗？'),
    'graph': ('schedule','这一轮需要多少行，谁来决定？'),
    'alltoall': ('groupsmm','收到许多行后，一张卡怎样算多位专家？'),
    'dpslots': ('moe','找回各个分支后，要乘什么权重？'),
    'dpcost': ('tail','一轮多等一会儿，用户会看到什么？'),
    'eplb': ('selectpath','换了物理位置，谁决定逻辑专家？'),
    'apc': ('engrams','重复的词组也可以跨请求共用吗？'),
    'pd': ('metrics','怎样量出交接时的停顿？'),
    'quality': ('margin','第一次写出不同的字，该查哪里？'),
}


def extension(scene):
    if scene not in related:
        return ''
    other, question = related[scene]
    return f'<p class="base-related">接着想　<a href="{url(other)}">{question} →</a></p>'


def foundation_section(group, short, path, case_url, steps, player, index):
    entries = basics[group]
    choices, panels = [], []
    for i, t in enumerate(entries):
        topic_id = 'base-' + t.scene
        key, anchor = t.lesson.split('.')
        question = library[t.scene][0]
        index.append([url(t.scene),short+' · 基础原理',t.title,question,t.aliases,short])
        choices.append(f'<a href="#{topic_id}" aria-controls="{topic_id}" aria-expanded="false"><small>{i+1:02}</small>{t.title}</a>')
        following = (f'<a href="#base-{entries[i+1].scene}">下一项 · {entries[i+1].title} →</a>'
                     if i+1 < len(entries) else '<a href="#first-read">接着读本方向讲义 →</a>')
        sources = ''.join(f'<a href="{references[r][1]}" target="_blank" rel="noopener">{references[r][0]} ↗</a>'
                          for r in t.refs.split())
        panels.append(f"""<section id="{topic_id}" class="base-panel" hidden aria-labelledby="{topic_id}-title">
<div class="base-tools"><small>基础原理　{1+i:02} / {len(entries):02}</small><a href="#basics">收起 · 换一个原理 ↑</a></div>
<h3 id="{topic_id}-title" tabindex="-1">{t.title}</h3>
<p>{escape(t.why)}</p>
{flow(t.scene)}
{player(t.scene)}
<p class="takeaway"><b>看完再想一步</b>　{escape(t.effect)}</p>
{extension(t.scene)}
<div class="base-actions"><a href="{path(key)}#{anchor}">去读对应讲义 →</a><a href="{case_url}#{t.step}">用到合同里 · {steps[t.step][0]} →</a>{sources}</div>
<div class="base-tools"><a href="#basics">↑ 原理目录</a>{following}</div></section>""")
    return f"""<section id="basics">
<div class="base-tools"><h3>先看基础原理</h3><a href="#first-read">跳到初读讲义 ↓</a></div>
<p>从 01 顺着读，或直接点一个概念。先顺着箭头看流程，再对照下方动画。每段动画分四步，可以暂停、单看一步或拖动回放。数字用来演示原理。</p>
<div class="base-menu">{''.join(choices)}</div>
{''.join(panels)}</section>"""


def home_index(routes):
    buttons = ''.join(f'<a href="directory-{group}.html#basics">{short} · {len(basics[group])}</a>'
                      for group, short, *_ in routes)
    return f"""<section class="base-index" id="principles"><h2>基础原理 · {len(lookup)} 个概念看动画</h2>
<p>刚入门，先看<a href="{url('home')}">模型怎么写出下一个字</a>。想读懂合同案例，可以先看<a href="{url('sparse')}">长文怎么找证据</a>、<a href="{url('alltoall')}">两张卡怎么换数据</a>、<a href="{url('dspark')}">草稿猜错怎么办</a>。</p>
<div>{buttons}</div></section>"""


def preface(scenes):
    items = ''.join(f'<a href="{url(s)}">{lookup[s][1].title}</a>' for s in scenes)
    return f'<div class="basis-links"><b>先看原理动画</b>{items}</div>'


# 合同每一步只列最相关的几个入口。展开讲义后也可以退回同一知识点。
case_topics = {
    'input': ('home','routeword','engrams','apc'),
    'history': ('query','mix','kv','sparse'),
    'exchange': ('selectpath','ep','alltoall','dpkeys','dpslots','eplb'),
    'scores': ('sample','archive','margin'),
    'speculation': ('dspark','confidence','reject'),
    'cost': ('schedule','metrics','fusion','graph','tail'),
    'evidence': ('port','quality','tail'),
}

def with_prerequisites(story):
    return re.sub(r'(<article id="(\w+)">.*?</h2>\s*<p class="principle">.*?</p>)',lambda m:m[1]+preface(case_topics[m[2]]),story,flags=re.S)


def course_prerequisites(key):
    scenes = [s for s, (_, t) in lookup.items() if t.lesson.split('.')[0] == key]
    assert scenes, key
    return preface(scenes)
