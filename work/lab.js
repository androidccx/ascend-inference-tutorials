const labs=[
['识潮渡','存什么','下一步还要用哪些张量？','新模型「江帆」沿用 Qwen3-8B 的注意力，另加一个只处理当前输出的门。先看一次推理，再决定要给哪些张量留位置。','识','先看下一步会读什么，再定缓存字段。',[0,6]],
['量石矶','算容量','一个 token 在卡上占多少空间？','以 Qwen3-8B 的 36 层、32 个查询头、8 个 KV 头、每头 128 维为起点。先算单层一行，再算整条请求占用的页。','量','本地 KV 头数决定每行大小，页数决定请求占用。',[1]],
['织云阁','接模型','从新模型走到 Ascend 后端','逐项改变新模型的结构，看哪些代码能沿用。普通 GQA 优先复用 vLLM 的 Attention，让平台选择 NPU 实现。','接','缓存兼容时复用 Attention。语义变化时重新检查存储和算子。',[2,6]],
['开仓台','分配与绑定','模型只传 q、k、v，历史藏在哪里？','在请求到达之前，引擎已经询问每层的需求、规划缓存池，并把对应的视图挂到每个注意力层。沿着 V2 初始化路径追一次。','配','先收集规格，再规划、分配、绑定。运行时按层名取回。',[3]],
['寻址洲','写入与读取','位置 128 为什么写到槽 256？','请求 A 的第一块在物理块 7，第二块在物理块 2。拖动位置，观察块表怎样把连续的逻辑位置映射到不连续的存储。','寻','slot_mapping 指向本轮写槽。读取历史还要看块表、长度与掩码。',[4,5]],
['验真峰','验证与排错','回答通顺，缓存就一定正确吗？','把同一串 token 分别交给逐步重算和带缓存的实现。这里用一个可以手算的注意力头模拟错误，再找出第一个偏离的位置。','验','固定输入，逐步比较。首个不一致的位置比最终文字更有用。',[7,5]]
]
const state=[0,0,0,0,0,0];let tp=1,kv=8,T=129,pos=128,req=0,queryHead=5;
const flow=(...a)=>'<div class="flow">'+a.map(v=>'<strong>'+v+'</strong>').join('<i>→</i>')+'</div>';
const stats=(...a)=>'<div class="stat">'+a.map(([l,v])=>`<div><small>${l}</small><b>${v}</b></div>`).join('')+'</div>';
const note=t=>`<div class="note">${t}</div>`;
function tabs(...items){return '<div class="tags">'+items.map((v,i)=>`<button class="${state[c]===i?'on':''}" aria-pressed="${state[c]===i}" onclick="state[c]=${i};lab()">${v}</button>`).join('')+'</div>'}
function lab(){
const s=state[c],a=labs[c];let out='';
if(c===0){
let names=['山','河','入','海','天'];
out='<h3>读完「山河入海」之后</h3><p class="small">教学分词，假设每个字占一个 token，下一字采样得到「天」。</p>'+tabs('预填充','采样完成','下一轮解码');
out+=`<table><tr><th>位置</th>${names.map((x,i)=>`<th>${i} · ${x}</th>`).join('')}</tr>`+['Q 查询','K 匹配','V 内容'].map((x,i)=>`<tr><td>${x}</td>`+names.map((name,j)=>{
let written=j<4||s==2,live=s==0&&j<4||s==2&&j==4;
return `<td class="${live?'selected':''}">${i===0?(live?'本轮':'—'):written?(live?'写入':'保留'):'—'}</td>`
}).join('')+'</tr>').join('')+'</table>';
out+=flow(...[['输入 4 字','4 行 K/V','预测下一字'],['采样到「天」','尚未输入','仍是 4 行'],['输入「天」','写第 5 行','读 0…4']][s]);
out+=note(['预填充（prefill）一次处理提示词。每个查询只能看到自己和之前的位置。旧 K 负责与新 Q 匹配，旧 V 提供加权求和的内容。','刚采样出的「天」只是一枚 token ID。这一层还没计算它的 K 和 V。','解码（decode）把「天」作为新输入。新 Q 与五个 K 计算权重，再对五个 V 求和。之前四个 Q 无需保留。'][s]);
out+=`<div class="line" style="margin-top:14px"><b>分组查询注意力 GQA</b><label>查看 Q 头 <select onchange="queryHead=+this.value;lab()">${Array.from({length:32},(_,i)=>`<option ${i===queryHead?'selected':''}>${i}</option>`).join('')}</select></label></div>`;
let start=Math.floor(queryHead/4)*4;out+=flow(`Q ${start}…${start+3}`,`共用 KV ${start/4}`)+'<p class="small">头号从 0 算。32 个查询头每 4 个共用一组 K/V，所以每步只存 8 组。输出门不需要读过去的门值。</p>';
}
if(c===1){
function field(label,name,vs,v){return `<label>${label}<select onchange="${name}=+this.value;lab()">${vs.map(i=>`<option ${v===i?'selected':''}>${i}</option>`).join('')}</select></label>`}
out=`<h3>单请求 · 每张卡的缓存账本</h3><p class="small">BF16，每元素 2 字节。块长 128，单流水段，无共享和额外填充。</p><div class="tags">${[127,128,129,4096].map(i=>`<button onclick="T=${i};lab()" class="${T===i?'on':''}">${i} 词元</button>`).join('')}</div><div class="fields">${field('全局 KV 头','kv',[1,4,8,32],kv)}${field('并行度 TP','tp',[1,2,4,8,16],tp)}</div><div class="line" style="margin-top:14px"><label for="length">已处理的 token 数</label><input id="length" type="number" value="${T}" min="1" max="40960" onchange="T=Math.min(40960,Math.max(1,Math.floor(+this.value)));lab()"></div>`;
let h=Math.max(1,kv/tp),row=h*512,b=Math.ceil(T/128),used=T*row*36/1048576,alloc=b*128*row*36/1048576;
out+=stats(['本地 KV 头',h],['单层每行',row+' B'],['每层页数',b]);
out+=`<p><b>单层一页</b>　${h} 头 × (128 + 128) 维 × 2 字节 × 128 行 = <b>${row/8} KiB</b></p><div class="line"><span>有效内容 ${+used.toFixed(4)} MiB</span><b class="red">占页 ${alloc} MiB</b></div><div class="bar"><i style="width:${used/alloc*100}%"></i></div><p class="small">按 36 层相加。尾页还有 ${b*128-T} 个空位。颜色代表已用内容，浅色部分是占页内的空位。</p>`;
out+=note((tp>kv?`TP 超过 KV 头数，每卡至少 1 个头。同一 KV 头在 ${tp/kv} 张卡上复制。`:`本卡持有 ${kv} ÷ ${tp} = ${h} 个 KV 头。`)+` 这是请求在池中占用的页，未计权重、工作区等。`)+`<button class="ghost" onclick="tp=1;kv=8;T=129;lab()">恢复 Qwen3-8B 算例</button>`;
}
if(c===2){
out='<h3>选择一个模型改动</h3>'+tabs('输出加门','局部滑窗','压缩 KV','新索引');
const plans=[
['保留标准 GQA','门只依赖当前 hidden_states，位于注意力输出之后。','新增模型类和门的权重映射。保持每层唯一 prefix，传本卡头数、head_size、cache_config。','Attention','FullAttentionSpec','普通 GQA 后端','核对旧 K/V 形态不变，并把带门的输出与新模型参考值比较。'],
['每隔一层只看最近 256 个位置','全量层保留完整前缀，窗口层只关注最近的 256 个位置。','向相应层传 per_layer_sliding_window，检查规格、组和内核掩码。混合分配器关闭时可能仍按全量分配。','逐层窗口','按规格分组','滑窗读路径','位置 256 的窗口为 1…256。确认全量层依然能看到位置 0。'],
['改为普通 MLA','假设只保留 512 维压缩向量和 64 维位置分量，均为 BF16。','先核对已有 MLA 分支是否支持该投影和算子。每行 (512+64)×2 = 1152 字节，省略索引和对齐。','MLA 层','MLA 规格','MLA 后端','核对两个分量的次序与步长，逐步比较展开或吸收后的注意力结果。'],
['每 token 多存 16 个 BF16 索引值','今后选历史位置还要读索引。原来的 K/V 没有表达这份状态。','先对照已有稀疏后端。若不兼容，补充规格与分组、分配、元数据、写入和读取。单层每页至少多 128×16×2 = 4096 字节。','索引状态','新增或扩展规格','匹配读写算子','只写索引不读会退化。核对选中的位置、因果边界、回收与前缀复用。']
][s];
out+=`<b class="red">${plans[0]}</b><p>${plans[1]}</p>${flow(...plans.slice(3,6))}<p><b>接入动作</b>　${plans[2]}</p>${note('<b>验收</b>　'+plans[6])}`;
if(!s)out+=py(`# forward 中，先按模型定义处理 Q 和 K。
q, k = self.rotary_emb(positions, q, k)
y = self.attn(q, k, v)  # 框架从层名找到历史 K/V
y = y * self.gate(hidden_states).sigmoid()  # 仅处理本轮`)
}
if(c===3){
let chain=[
['登记','Attention.__init__','给第 7 层设置唯一的 model.layers.7.self_attn.attn。静态上下文把层名映射到模块。平台选择普通 AscendAttentionBackend。','层名 → Attention 实例'],
['规格','get_kv_cache_spec','遍历所有需要缓存的层。本层报出 block_size=128，num_kv_heads=8，head_size=128，head_size_v=128，dtype=BF16。','FullAttentionSpec · 512 KiB / 页 / 层'],
['预算','EngineCore._initialize_kv_caches','引擎收集规格，结合可用内存规划各组的块数。若可供这 36 层用的缓存恰为 9 GiB，理想上有 9216 ÷ 18 = 512 个块号。','KVCacheConfig · 例取 N = 512'],
['分配','allocate_kv_cache_main','V2 补丁替换了上游分配入口。先申请原始存储，再按后端给出的形状建立视图。本例 K 和 V 各为 [512,128,8,128]，轴依次为块、块内位置、头、头维。','_allocate_kv_cache → _reshape_kv_cache_v2'],
['绑定','bind_kv_cache_to_layers','Ascend 按层名把 (K,V) 视图赋给这个普通层。每个请求不必重新申请这一大块内存。','layer.kv_cache ← (K, V)'],
['取回','get_attention_context','运行时用同一层名取出模块、已绑定的缓存和当前批元数据。不同请求的块号和有效长度可以每轮变化。','缓存视图 + 本轮元数据 → 后端 forward']
];let [x,y,z,w]=chain[s];
out='<h3>追踪第 7 层 · TP = 1</h3>'+tabs(...chain.map(a=>a[0]))+`<p class="eyebrow">第 ${s+1} 步　${x}</p><b>${y}</b><p>${z}</p><div class="recap">${w}</div><div class="line next"><button ${s?'':'disabled'} onclick="state[3]--;lab()">上一步</button><button class="on" onclick="state[3]=(state[3]+1)%6;lab()">${s===5?'从头追踪':'下一步　→'}</button></div>`+note('打断点前先核对运行器，再查 patch_v2/patch_attn_utils.py。只沿着上游同名函数搜索，可能错过 Ascend 真正执行的分配入口。');
}
if(c===4){
out='<h3>地址实验 · 每块 128 槽</h3>'+tabs('单步寻址','双请求混批','分块预填充');
if(s===0)out+=`<div class="line"><b>请求 A　块表 [7, 2]</b><span id="pval"></span></div><input aria-label="逻辑位置" id="slider" type="range" min="0" max="255" value="${pos}" oninput="pos=+this.value;address()"><div class="tags">${[0,127,128,129,255].map(i=>`<button onclick="pos=${i};address()">p=${i}</button>`).join('')}</div><div id="addr"></div>`;
else if(s===1){
let rows=[['A','[7, 2]',128,256,129],['B','[4]',5,517,6]];if(req)rows.reverse();
out+='<p>一轮 decode 中，两条请求各输入一个 token。调换批内顺序，观察哪些数组需要跟着变化。</p><table><tr><th>请求</th><th>块表</th><th>位置</th><th>槽号</th><th>长度</th></tr>'+rows.map(row=>'<tr>'+row.map(a=>`<td>${a}</td>`).join('')+'</tr>').join('')+'</table>'+`<button onclick="req=1-req;lab()">交换请求顺序 ⇄</button>`+py(`# 按本轮展平输入的顺序记下元数据
slot_mapping = [${rows.map(a=>a[3]).join(', ')}]
seq_lens = [${rows.map(a=>a[4]).join(', ')}]
query_start_loc = [0, 1, 2]  # 两段各长 1`)+note('两条请求的 p 可以相同。写槽必须按各自的请求行查表。只有显式共享的前缀才允许复用同一份历史。')
}else out+=`<p>已有 127 个历史 token，本轮一次处理 3 个新 token。写完后总有效长度是 130，每个查询仍有自己的因果边界。</p><table><tr><th>查询位置</th><th>写槽</th><th>可见位置</th><th>屏蔽新位置</th></tr><tr><td>127</td><td>1023</td><td>0…127</td><td>128、129</td></tr><tr><td>128</td><td>256</td><td>0…128</td><td>129</td></tr><tr><td>129</td><td>257</td><td>0…129</td><td>无</td></tr></table>`+note('首次无历史的 prefill 可以直接用当前 K/V 计算，也要为下一轮写缓存。这里已有历史，读取必须把旧页算进去。')
}
if(c===5){
// 每个分数都为零，softmax 变成均匀权重，因此可用平均值手算。

out='<h3>故障注入 · 一个标量注意力头</h3>'+tabs('正确','漏读当前','串入别批','多读空位');
out+=`<p>让所有可见位置的注意力分数都等于 0，softmax 就会平均分配权重。历史两个 V 为 1、3，本轮 V 为 2。参考输出为 (1+3+2) ÷ 3 = 2。</p>`;
let vals=[[1,3,2],[1,3],[1,3,11],[1,3,2,10]][s];let actual=vals.reduce((a,b)=>a+b)/vals.length;let err=Math.abs(2-actual);
out+=flow(`实际 V<br>${vals.join('，')}`,`权重<br>各 1/${vals.length}`,`输出<br>${actual}`)+stats(['参考值',2],['实测值',actual],['绝对误差',err]);
out+=note(['本次读法与重算一致。继续测跨页和混批，单个样例无法证明实现正确。','只读旧值 (1+3)÷2 仍得 2！输出碰巧相同。检查有效长度和写槽，再把本轮 V 改成 8，参考值变为 4，漏读结果仍是 2。','本轮错误读取了另一请求的 11。检查请求行重排、slot_mapping 和块表是否跟同一批输入同步。','尾页空位里残留的 10 参与了计算。检查 seq_lens、因果掩码和 padding，未占用的槽不保证为零。'][s]);
out+='<p class="small" style="margin-top:12px">教学模拟。配套 kv_probe.py 会用真实的 softmax 和非均匀分数，对比逐步重算与分页读取。</p>'
}
$('experiment').innerHTML=out+`<div class="labfoot row">${a[6].map(i=>`<button onclick="book(${i})">查手册 · ${['缓存语义','页大小','模型接线','初始化','地址映射','NPU 算子','特殊结构','真机验证'][i]} ↗</button>`).join('')}</div>`;
if(c===4&&s===0)address()
}
function address(){
const page=Math.floor(pos/128),b=[7,2][page],off=pos%128,slot=b*128+off;
$('slider').value=pos;$('pval').textContent='当前位置 p = '+pos;
$('addr').innerHTML=stats(['逻辑页 p ÷ 128 向下取整',page],['查表得物理块',b],['块内偏移 p % 128',off])+`<p>块 ${b} 的局部视图 · 数字为槽号，红色是本轮写入</p><div class="slots">`+Array.from({length:8},(_,i)=>{let j=Math.floor(off/8)*8+i;return `<span class="${j<off?'past':j===off?'now':''}">${128*b+j}</span>`}).join('')+`</div><p><b>slot = ${b} × 128 + ${off} = <span class="red">${slot}</span></b></p>`+note(`写入看 slot_mapping。页式读取按块表${page?'先读块 7 的 128 行，再读块 2 的前 '+(off+1)+' 行':'读块 7 的前 '+(off+1)+' 行'}。有效长度为 ${pos+1}，槽号不是字节偏移。`)
}
