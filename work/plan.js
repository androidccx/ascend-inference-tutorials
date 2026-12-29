// 新手推演采用同一份输入。F 为全注意力，S 为普通滑窗，两者的 K/V 行宽相等。
const design={pattern:'F'.repeat(36),kv:8,tp:1,window:256,hybrid:true,prompt:512,generated:2,mem:9216,trial:128};
let step=0;
function layerPlan(){
 const d=design,types=[...d.pattern],heads=Math.max(1,d.kv/d.tp),row=2*128*2*heads;
 const hybrid=d.hybrid&&types.includes('F')&&types.includes('S');
 // 混合管理关闭时，混合模型按全量分配。纯滑窗仍保留自己的规格。
 const buckets={};
 types.forEach((t,i)=>{
   let k=!d.hybrid&&types.includes('F')?'F':t;
   (buckets[k]??=[]).push(i)
 });
 const sizes=Object.values(buckets).map(x=>x.length),min=Math.min(...sizes),max=Math.max(...sizes);
 // 复现指定版本的普通等页分支。先定目标组宽，再交错取层。
 const width=max<1.5*min?max:min;
 let groups=[];
 for(const [kind,ids] of Object.entries(buckets)){
   let count=Math.ceil(ids.length/width);
   for(let j=0;j<count;j++)groups.push({kind,ids:ids.filter((_,i)=>i%count===j)})
 }
 const T=d.prompt+d.generated-1, last=Math.floor((T-1)/128);
 for(const g of groups){
   g.first=g.kind==='F'?0:Math.floor(Math.max(0,T-d.window)/128);
   g.pages=last-g.first+1;
 }
 const page=row*128,block=Math.max(...groups.map(g=>g.ids.length))*page;
 const blocks=groups.reduce((s,g)=>s+g.pages,0),layerPages=groups.reduce((s,g)=>s+g.pages*g.ids.length,0);
 return {types,heads,row,buckets,min,max,width,hybrid,groups,T,last,page,block,blocks,layerPages}
}
function designModel(p){
 Object.assign(design,{pattern:p,hybrid:true,window:256,tp:1,kv:8});
 planner(step,false)
}
function configure(){
 let str=$('pattern').value.toUpperCase().replace(/[\s,，]/g,'');
 if(!/^[FS]{1,96}$/.test(str)){$('patternErr').textContent='请输入 1 至 96 个 F 或 S，可以用空格或逗号分隔。';return}
 Object.assign(design,{pattern:str,kv:+$('hk').value,tp:+$('pt').value,window:+$('win').value});
 planner(step,false)
}
function pageInputs(){
 for(let [id,max] of [['prompt',1000000],['generated',1000000],['mem',1000000]]){
  design[id]=Math.min(max,Math.max(1,Math.trunc(+$('in'+id).value)))
 }
 planner(3,false)
}
function planner(index=0,scroll=true){
 closeDialog();step=index;
 $('home').hidden=true;$('course').hidden=false;$('lesson').hidden=true;$('ordinary').hidden=true;$('plan').hidden=false;
 if(scroll)window.scrollTo(0,0);
 c=-1;rail();
 const d=design,{types,heads,row,buckets,min,max,width,hybrid,groups,T,last,page,block,blocks,layerPages}=layerPlan();
 const names=['读模型结构','选 block_size','划分 group','算 page 数'];
 const sel=(label,id,vs,v)=>`<label>${label}<select id="${id}">${vs.map(x=>`<option ${v==x?'selected':''}>${x}</option>`).join('')}</select></label>`;
 const arr=a=>a.length>8?a.slice(0,4).join('、')+' … '+a.slice(-2).join('、'):a.join('、');
 const unit=b=>b>=1048576?+(b/1048576).toFixed(5)+' MiB':b/1024+' KiB';
 const desc=Object.entries(buckets).map(([k,v])=>`${k} × ${v.length}`).join(' ＋ ');
 let model=`<h3>本次推演的模型</h3><div class="tags"><button onclick="designModel('F'.repeat(36))">36 层全量</button><button onclick="designModel('FSSFSS')">2 全量 + 4 滑窗</button><button onclick="designModel('FSFSS')">2 全量 + 3 滑窗</button></div>
 <p class="small">F 表示全注意力，S 表示滑窗。每个字母代表一层，顺序从层 0 开始。这里用字母简记模型，实际字段名随模型变化。</p>
 <form onsubmit="event.preventDefault();configure()"><label>逐层结构<input id="pattern" class="layerinput" value="${d.pattern}" required maxlength="200" spellcheck="false" autocomplete="off"></label>
 <div class="planfields">${sel('全局 KV 头','hk',[1,2,4,8,16,32],d.kv)}${sel('并行度 TP','pt',[1,2,4,8,16],d.tp)}${sel('窗口 W','win',[128,256,512,1024],d.window)}</div>
 <div class="line"><small role="alert" id="patternErr">固定 32 个 Q 头，头维 128，BF16</small><button class="on">应用结构</button></div></form>
 <div class="layerstrip">${types.map((k,i)=>`<span class="${k==='S'?'local':''}">${i}·${k}</span>`).join('')}</div>
 <p>共 <b>${types.length}</b> 层，全量 ${types.filter(t=>t==='F').length} 层，滑窗 ${types.filter(t=>t==='S').length} 层。每卡 ${32/d.tp} 个 Q 头、${heads} 个 KV 头。</p>`;
 let lesson='',aside='',title='';
 if(index===0){
 title='先读懂一层，再数有多少种层';
 lesson=`<h3>① 找到配置里描述注意力的字段</h3><p>从模型目录的 config.json 看 architectures 和 model_type，找到对应模型类。下面是 Qwen3-8B 的起始参数。切换算例后，表里的数字随你的实验设置变化。</p>
 <table><tr><th>字段</th><th>当前值</th><th>读法</th></tr>${[['num_hidden_layers',types.length,'沿层号逐层检查'],['hidden_size',4096,'每个 token 进入层时的向量宽度'],['num_attention_heads',32,'查询头，决定 Q 的分组'],['num_key_value_heads',d.kv,`KV 头，${32/d.kv} 个 Q 头共用一组 K/V`],['head_dim',128,'每个头的宽度，优先读显式值'],['layer_types 等','见结构表','确认哪些层受窗口限制']].map(row=>`<tr>${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</table>
 <p>看 <code>layer_types</code>、<code>sliding_window</code> 或按层号切换的条件。字段可能缺失，也可能只在部分层生效。最大上下文描述能处理多长，块长要另查后端。</p>
 <h3>② 顺着 forward 找跨 token 的依赖</h3>
 ${flow('词嵌入','重复解码层','词表分数')}
 ${flow('归一化','注意力 + 残差','前馈 + 残差')}
 <p>先定位模型里的 layers 循环，再进某个 DecoderLayer，展开 self_attn。这里的前馈层、普通 MoE 路由和输出门只处理本轮输入。注意力会回看过去，继续追它读了哪些数据。</p>
 ${py(`# 一层的教学伪代码。M 是本轮展平后的 token 数。
q, k, v = project_and_split(x)  # 本卡分别宽 ${32/d.tp*128}、${heads*128}、${heads*128}
q, k = normalize_and_rotate(q, k, positions)
y = attention(q, k, v)  # 新 Q 要匹配过去的 K，再加权读取 V
out = output_projection(y)  # 当前输出交给下一层`)}
 <p>如果用融合投影，先查 split 的三段宽度，再看 reshape 后的头数。当前 Q/K/V 展平总宽 ${128*(32/d.tp+heads*2)}，应按投影定义切分，只有三段等宽时才能直接三等分。沿参考实现搜索 past_key_values 或 cache.update，记录哪一步把什么状态写进去。</p>
 ${note(`读完应能写出一行规格。本卡每 token 需存 K[${heads},128] 和 V[${heads},128]，各元素 2 字节，合计 ${row} B。F 保留整个前缀，S 只需窗口内的历史。若实际模型存的是潜变量、索引或循环状态，先改状态清单。`)}
 <h3>③ 换一个模型，怎么识别例外？</h3>
 <table><tr><th>在配置或实现里看到</th><th>下一步核对</th></tr>
 <tr><td>Q 头和 KV 头的比例</td><td>两者相等通常是 MHA，多个 Q 只用一组 KV 是 MQA，分成多组共享是 GQA。要用投影和分头逻辑确认。</td></tr>
 <tr><td>kv_lora_rank、qk_rope_head_dim</td><td>可能采用 MLA。找到写缓存的那一行，看存的是压缩向量和位置分量，还是已经展开的 K/V。</td></tr>
 <tr><td>indexer、topk</td><td>看选的是历史位置还是 MoE 专家。若要回读历史索引向量，把它单独记一行。</td></tr>
 <tr><td>conv_state、ssm_state</td><td>跟踪状态如何递推和覆盖，按实际状态形状与检查点策略算。不能直接按 token 数乘 K/V 行宽。</td></tr></table>
 <p>下列推演只计算普通等宽 F/S 两类层。遇到其他状态，请先看手册第 7 节。</p><button onclick="book(6)">查看特殊结构的接法 ↗</button>
 ${refs(['m',173,'从 DecoderLayer 找到 self_attn 和 MLP'],['m',158,'进入注意力，辨认归一化和位置编码'])}`;
 aside=note('第一次读模型，先试「2 全量 + 4 滑窗」。这是教学变体。每层要记录层号、读写状态、行宽和保留范围。只有这四项清楚，才能设计后面的分配。')+`<p class="small">${ext('https://huggingface.co/Qwen/Qwen3-8B/blob/main/config.json','查看原始 Qwen3-8B 配置')}</p>`;
 }
 if(index===1){
 title='块长从后端约束开始选';
 let B=d.trial,n=Math.ceil(T/B);
 lesson=`<h3>先分清三个量</h3>${stats(['块长 B','128 行'],['一行 K + V',row+' B'],['单层一页',unit(page)])}
 <p>把每层 K/V 想成一张表，每行对应一个位置。<b>block_size</b> 是每块容纳的 token 数。<b>page_size_bytes</b> 是这一层的一页占多少字节。<b>num_blocks</b> 是整个池按预算切出的块号数。</p>
 <ol><li><b>从投影算行宽。</b> 本卡 ${heads} 个 KV 头 × (128 + 128) 维 × 2 字节 = ${row} 字节。head_dim 也恰好为 128，单位是维，与块长无关。</li>
 <li><b>从后端查允许值。</b> 本卷的普通 AscendAttentionBackend 报告内核块长 [128]。普通非特殊模型的 refresh_block_size 在未指定时设 128，开启前缀缓存或分块预填充时也可能改回 128。先按 128 走通。</li>
 <li><b>核对最终规格。</b> 比较 cache_config.block_size、各组 spec.block_size 与 kernel_block_sizes。本例三者都为 128，单层一页 ${row} × 128 = ${page} 字节。其他后端要重新查支持范围。</li></ol>
 <h3>如果块长变了，浪费在哪？</h3><div class="tags">${[64,128,256].map(v=>`<button class="${v===B?'on':''}" onclick="design.trial=${v};planner(1,false)">${v} 行</button>`).join('')}</div>
 <p>假设全量层处理 ${T} 个 token，按 ${B} 行切一页，需要向上取整得 ${n} 页。尾页空 ${n*B-T} 行，每层占 ${unit(n*B*row)}。</p>
 ${note(B===128?'这是后面两步实际使用的块长。较小的块常能减少尾页空位，较大的块能减少块表项。只有后端允许多个候选值时才需要实测权衡。':'此处只演示算术。64 不能直接交给本例内核，256 若作逻辑块还需要配置允许并正确拆成两个 128 行内核块。后两步固定使用 128。')}
 ${refs(['Aact',147,'查当前内核支持的块长'],['Autils',1482,'检查平台是否会修改请求的块长'],['Autil',1830,'逻辑块与内核块的换算'])}`;
 aside=note('特殊模型需单独核对。混合状态可能触发页对齐。若两个组最终使用 128 和 256 的块长，在无上下文并行的普通多组路径，调度对齐粒度取最小公倍数 256。')+refs(['conf',717,'调度对齐粒度']);
 }
 if(index===2){
 title='哪些层能用同一张块表？';
 lesson=`<h3>同组共享块号，每层保存自己的数据</h3>
 <p>对同一请求，组内每层都用同一行块表。例如逻辑页 0 指向块 7，组里的各层都去自己的第 7 块找 K/V。全量层以后还得读第 0 页，滑窗层却可以提前回收，因此两者通常要分开管理。</p>
 <div class="tags"><button class="${d.hybrid?'on':''}" onclick="design.hybrid=true;planner(2,false)">启用混合管理</button><button class="${!d.hybrid?'on':''}" onclick="design.hybrid=false;planner(2,false)">关闭混合管理</button></div>
 <p><b>第一步　按缓存规格归类</b>　${desc}。${hybrid?'F 报 FullAttentionSpec，S 报 SlidingWindowSpec，窗口为 '+d.window+'。':!d.hybrid&&types.includes('S')&&types.includes('F')?'这里将滑窗层提升为全量分配，计算时仍限制窗口。':'所有层的缓存规则相同，直接用一组。'}</p>
 <p><b>第二步　确定每组放几层</b>　${hybrid?`等页分支中，较少的一类有 ${min} 层，较多的一类有 ${max} 层。若较多数严格小于较少数的 1.5 倍，取较多数，否则取较少数。因此目标组宽为 ${width}。`:'当前同规格分支把 '+width+' 层放在一起。'}</p>
 <p><b>第三步　分配层号</b>　${hybrid?Object.entries(buckets).map(([k,a])=>`${k} 分成 ⌈${a.length} ÷ ${width}⌉ = ${Math.ceil(a.length/width)} 组`).join('，')+'。同类中按顺序轮流放进各组，得到下表。':'同组的各层保留独立的 K/V 视图。'}</p>
 <table><tr><th>组号</th><th>分配规则</th><th>层号</th><th>每块内容</th></tr>${groups.map((g,i)=>`<tr><td>G${i}</td><td>${g.kind==='F'?'全量':'窗 '+d.window}</td><td>${arr(g.ids)}</td><td>${unit(g.ids.length*page)}</td></tr>`).join('')}</table>
 ${note(`合计 ${groups.length} 组，每个池块按最宽的一组预留 ${unit(block)}。${groups.some(g=>g.ids.length<width)?'较小组用不满整块，多出的空间是填充开销，模型里没有新增层。':''} 这种分组使不同组可以从同一个池申请等大的块，并各自决定何时归还。`)}
 <p>试试 F S S F S S。全量层 0、3 一组，滑窗层 1、2、4、5 交错拆为 [1,4] 和 [2,5]。两类层得到三组。组号展示按层首次出现顺序，实机请看配置。</p>
 ${refs(['sp',1392,'KVCacheGroupSpec 的定义'],['conf',2252,'先判断分组走哪个分支'],['conf',1503,'等页分支的合并、组宽与交错取层'],['conf',1919,'关闭混合管理时如何提升规格'])}`;
 aside=note('通常由模型逐层声明计算需求，由框架自动分组。不要手填 group_id。本例固定同一行宽和窗口。不同页宽、MLA、Mamba 等要检查实际分支，不能照搬这里的组宽规则。')+`<button class="next" onclick="book(8)">查看逐层接线与打印分组的代码 ↗</button>`;
 }
 if(index===3){
 title='最终有多少页？先分池容量与请求占用';
 const N=Math.floor(d.mem*1048576/block),free=Math.max(0,N-1),str=g=>g.first===last?last:g.first+'…'+last;
 const item=(k,t)=>`<label>${t}<input id="in${k}" type="number" required min="1" max="1000000" value="${d[k]}"></label>`;
 lesson=`<h3>输入一条请求 · 统计刚采样后的状态</h3><form onsubmit="event.preventDefault();pageInputs()"><div class="planfields">${item('prompt','提示 token')}${item('generated','已采样 token')}${item('mem','KV 预算 MiB')}</div><div class="line"><button type="button" onclick="design.prompt=128;design.generated=2;planner(3,false)">试 128 + 2</button><button type="button" onclick="design.prompt=512;design.generated=2;planner(3,false)">试 512 + 2</button><button class="on">重新计算</button></div></form>
 ${stats(['池内总块号',N],['本轮所需块号',blocks],['按层展开的页',layerPages])}
 <h3>① 启动时分配多少</h3>
 <p>单层一页 = ${row} B × 128 = ${unit(page)}。最大组有 ${Math.max(...groups.map(g=>g.ids.length))} 层，池中一个块号对应 ${unit(block)}。池总块数取整为 ⌊${d.mem} MiB ÷ ${unit(block)}⌋ = <b>${N}</b>。${N?'普通块池留 1 个 null_block 作为空位标记，空池最多还可取 '+free+' 个块号。':'预算连一个块都放不下。'}</p>
 <p>池的总字节数按单层页宽折算为 ${N} × ${block/page} = <b>${N*block/page} 个单层页</b>，含预留位置。池中不同组复用同一批存储空间，不能再乘一次组数。</p>
 <h3>② 当前请求需要多少</h3>
 <p>提示 ${d.prompt} 个，已采样 ${d.generated} 个，最后一个尚未回填。已处理 T = ${d.prompt} + ${d.generated} − 1 = <b>${T}</b>，最后位置 ${T-1}。全量层需要 ⌈${T} ÷ 128⌉ = ${last+1} 页。${buckets.S?`滑窗层只看 ${Math.max(0,T-d.window)}…${T-1}。起止位置分别整除 128，再用末页减首页加 1。`:''}</p>
 <table><tr><th>组</th><th>需保留的逻辑页号</th><th>块号数</th><th>按层展开</th></tr>${groups.map((g,i)=>`<tr><td>G${i}·${g.kind}</td><td>${str(g)}</td><td>${g.pages}</td><td>${g.pages} × ${g.ids.length} = ${g.pages*g.ids.length}</td></tr>`).join('')}</table>
 ${note(`各组所需块号相加为 ${blocks}，占池 ${blocks} × ${unit(block)} = ${unit(blocks*block)}。按层展开共 ${layerPages} 页，每页包含 K 和 V。${blocks*block>layerPages*page?`组宽不齐，含 ${unit(blocks*block-layerPages*page)} 填充。`:''}${blocks>free?'当前空池容量不足。':'按本次静态估算，空池能容纳这些块。'}`)}
 <p>这是最后一次单步解码所需的页。若只做过一次长 prefill，历史页可能尚未回收。滑窗列按移除已过期整页后的需求计算，不表示整段推理峰值。请求结束后块会归还或作为可复用前缀保留。</p>
 ${refs(['conf',1588,'计算一个池块的字节数'],['conf',1746,'可用字节整除块大小得到 num_blocks'],['pool',193,'块池保留空块'],['single',1146,'滑窗层可跳过多少历史 token'])}`;
 aside=note('单卡预算指可供 KV 使用的空间，已扣除权重、运行时和工作区。这里按每卡计算，假设各卡相同、无共享、无推测预留、无额外页对齐。多卡还要在各 rank 之间取最小块数。')+`<p>要估算把最后一个采样结果也输入后的页数，用 T = 提示长度 + 已采样数。多个独立请求按各自页数相加，不能先合并长度再取整。</p><button onclick="book(8)">到源码核对 num_blocks ↗</button>`;
 }
 $('plan').innerHTML=`<div class="eyebrow">新手推演　/　${index+1} · 4</div><h2>${title}</h2><div class="tags plansteps">${names.map((n,i)=>`<button class="${index===i?'on':''}" onclick="planner(${i})">${i+1}　${n}</button>`).join('')}</div><div class="grid"><section class="sheet">${lesson}<div class="line next"><button onclick="${index?'planner('+(index-1)+')':'home()'}">← ${index?'上一步':'江图'}</button><button class="primary" onclick="${index===3?'go(0)':'planner('+(index+1)+')'}">${index===3?'开始六站闯关':names[index+1]} →</button></div></section><section class="sheet">${model}${aside}</section></div>`
}
