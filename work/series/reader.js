// 读配置、算矩阵和做练习都留在浏览器本地，不上传模型文件。
;(()=>{
const tips=[
 '先找 architectures 和文本主干的层数、宽度。多模态模型还要找 text_config。',
 '查看词表和分词规则。同一句话如何变成一串编号，取决于这里的设置以及配套实现。',
 '检查对话模板与特殊词元。即使正文相同，套用不同模板也可能改变实际编号。',
 '查 weight_map。一行给出一个张量名及所在分片，很多行可能指向同一个文件。',
 '这里装着训练好的数值。先读头部的张量名、形状和精度，估算大小后再加载。',
 '这里可能给出生成默认值，例如停止编号与采样参数。服务端和单次请求还可以覆盖它们。'
]
choices('whichFile',0,i=>$('fileTip').textContent=tips[i])
// 从讲义中的同一份配置抽取字段，保证两门课的大小和层数一致。
const full=/*CONFIG*/null
const fields=['num_hidden_layers','hidden_size','num_attention_heads','num_key_value_heads','head_dim','sliding_window']
const example={architectures:['DeepseekV41ForCausalLM'],text_config:Object.fromEntries(fields.map(k=>[k,full[k]]))}
const report=$('modelReport'),input=$('modelJson')
const valid=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
function analyze(){
 $('saveNotes').disabled=true
 let root
 try{root=JSON.parse(input.value)}catch{report.textContent='JSON 格式有误。请检查双引号、括号和末尾逗号。';return}
 if(!valid(root)||('text_config' in root&&!valid(root.text_config))){
  report.textContent='请粘贴 JSON 对象。若有 text_config，它也需要是一个对象。';return
 }
 const obj=root.text_config??root, arch=root.architectures??obj.architectures
 const [layers,width,heads,kv,dim,windowSize]=fields.map(k=>Number.isSafeInteger(obj[k])&&obj[k]>0?obj[k]:null)
 const value=n=>Number.isSafeInteger(n)&&n>0?fmt(n):'待确认'
 const lines=[
  '读取位置　'+(root.text_config?'text_config':'根对象'),
  '注册名　'+(Array.isArray(arch)&&typeof arch[0]==='string'&&arch[0].trim()?arch[0]:'待确认'),
  '主干　'+(layers?fmt(layers)+' 层，L0 至 L'+(layers-1):'层数待确认')+'　·　行宽 '+value(width),
  'Q 头 '+value(heads)+'　·　KV 头 '+value(kv)+'　·　每头 '+value(dim),
  '按给定头宽展开的 Q　'+value(heads*dim)+' 个数 / 位置',
  '局部窗口　'+value(windowSize)+(windowSize?' 个位置':'')
 ]
 if(heads&&kv)lines.push(heads%kv?'头数不能均分，查实现对分组的限制。':'若使用常规等分，每套 KV 对应 '+fmt(heads/kv)+' 个查询头。还需查实际投影和缓存。')
 if(!dim)lines.push('没有有效的 head_dim。请在实现中确认是否用行宽除以头数，或采用独立维度。')
 if(fields.some(k=>obj[k]!=null&&(!Number.isSafeInteger(obj[k])||obj[k]<1)))lines.push('有字段不是正整数。可能有特殊约定，本页将其列作待确认。')
 lines.push('待补证据　实际模型类 → 层间差异 → 权重映射 → 缓存读写 → 目标设备验证')
 // 用户提供的任意名称只按纯文本显示。
 report.textContent=lines.join('\n')
 $('saveNotes').disabled=false
}
function restore(){input.value=JSON.stringify(example,null,2);analyze()}
input.oninput=()=>{$('saveNotes').disabled=true;report.textContent='配置已改变，点“读这份配置”更新笔记。'}
$('analyze').onclick=analyze;$('restoreModel').onclick=restore;restore()
// 只导出选定的模型结构信息和空白记录表。文本格式避免在笔记里执行陌生内容。
$('saveNotes').onclick=()=>{
 const summary=['模型分析笔记　/　读懂模型结构','一、配置初读（请核对实际版本）',report.textContent,
  '二、查源码　每条结论附文件名、行号或提交号',
  '模型版本 ______　vLLM ______　vLLM-Ascend ______',
  '注册名 → 实际类 → 文本主干 → 解码层 ______',
  '3 个编号 → 嵌入 ______ → 层间状态 ______ → 末行 logits ______',
  '层号 ______　注意力投影 ______　可见范围 ______　历史来源 ______',
  '前馈网络 ______　专家总数 / 选中数 / 共享数 ______',
  '权重名 → 加载后的参数名 ______　共享或切片 ______　精度与字节 ______',
  '三、缓存与并行　每种实际保存的状态各写一行',
  '名称 ______　谁写 / 谁读 ______　单卡每位置字节 ______　保留多久 ______',
  '支持的块长 ______　页大小 ______　分组依据 ______　预算与可用块数 ______',
  'TP 切分或复制 ______　PP 层范围 ______　EP 专家分布 ______',
  '四、适配验证　没有实测的项目请注明待验证',
  '可复用模块 ______　需要补的实现 ______　未确认条件 ______',
  '设备与精度 ______　参考实现 ______　输入编号 ______　误差容限 ______',
  '测试长度（块长前一位、整块、后一位）______',
  '整段与增量末行分数的最大误差 ______　首处差异 ______　结论 ______']
 const blob=new Blob(['\uFEFF',summary.join('\r\n\r\n')],{type:'text/plain;charset=utf-8'})
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob);link.download='模型分析笔记.txt';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1500)
}

// 每个输出元素只取输入的一行、权重的一行。高亮与算式共用同一次选择。
const x=[[1,2,3],[4,5,6]],w=[[2,0,1],[0,1,2]]
const y=x.map(row=>w.map(col=>row.reduce((sum,v,j)=>sum+v*col[j],0)))
choices('dotChoices',0,index=>{
 const r=Math.floor(index/2),c=index%2
 function grid(label,rows,lit){
  return '<div><b>'+label+'</b>'+rows.map((row,i)=>'<div>'+row.map((v,j)=>'<span class="'+(lit(i,j)?'active':'')+'">'+v+'</span>').join('')+'</div>').join('')+'</div>'
 }
 const exp=x[r].map((n,k)=>n+' × '+w[c][k]).join(' ＋ ')
 $('dotExplain').innerHTML='<div class="readGrid">'+grid('输入 X',x,i=>i===r)+grid('权重 W',w,i=>i===c)+grid('输出',y,(i,j)=>i===r&&j===c)+'</div><div class="formula">'+exp+' = '+y[r][c]+'<small>输入第 '+(r+1)+' 行与权重第 '+(c+1)+' 行配对，填到输出第 '+(r+1)+' 行第 '+(c+1)+' 列。</small></div>'
})
choices('precision',2,bytes=>{
 const count=512*5120,size=count*bytes
 $('weightOut').innerHTML='<div class="formula">'+fmt(count)+' × '+bytes+' = '+fmt(size)+' B = '+fmt(size/1048576)+' MiB<small>1 MiB = 1,048,576 B。只算权重本身，忽略量化尺度、填充和额外副本。</small></div>'
})
choices('tpPick',1,tp=>{
 // 本例只有两套 KV。四卡时每卡仍至少需要一套。
 const per=Math.max(1,2/tp),bytes=2*per*64*2
 const how=['两套 KV 都在本卡。','每张卡拿一套。','每套复制到两张卡，四张卡各拿一套。'][Math.log2(tp)]
 $('kvMath').innerHTML='<p>'+how+' 每卡有 '+4/tp+' 个查询头，'+per+' 个 KV 头。</p><div class="formula">每位置 '+fmt(bytes)+' B × 128 × 2 块 = '+fmt(bytes*256)+' B / 卡<small>第 1 块写满 128 个位置，第 2 块只写 1 个。每块预留 '+fmt(bytes*128)+' B，所有卡合计预留 '+fmt(bytes*256*tp)+' B。</small></div>'
})
// 独立练习只在提交后显示反馈，允许先读推导再修正其中一项。
const rows=[
 ['注意力如何共享？','GQA','6 个查询头使用 2 套 KV。',['MHA','GQA','MQA']],
 ['每套 KV 对应几个查询头？',3,'用查询头数除以 KV 头数。'],
 ['每行 Q 投影的总宽度？',384,'查询头数乘头宽。'],
 ['每行 K 投影的宽度？',128,'只算 K，使用 KV 头数。'],
 ['每层每个位置的 KV 字节数？',512,'K 和 V 各占一份，BF16 每个数占 2 字节。'],
 ['129 个位置，每层需要几个块？',2,'按每块 128 个位置向上取整。'],
 ['4 层预留的 KV 总字节数？',524288,'用层数乘块数、块长与每层每位置的字节数。'],
 ['目前能确认什么？','可评估复用，仍要实测','形状相符后，还需核对计算和加载并验证分数。',['已确认设备完全支持','可评估复用，仍要实测','一定要重写所有算子']]
]
$('caseRows').innerHTML=rows.map(([label,_,hint,opts],i)=>{
 const attrs='id="case'+i+'" aria-describedby="caseNote'+i+'"'
 const field=opts?'<select '+attrs+'><option value="">请判断</option>'+opts.map(o=>'<option>'+o+'</option>').join('')+'</select>':'<input '+attrs+' type="text" autocomplete="off" inputmode="numeric">'
 return '<div><label for="case'+i+'">'+(i+1)+'　'+label+'</label>'+field+'<small id="caseNote'+i+'"></small></div>'
}).join('')
function clean(i){$('caseNote'+i).textContent='';$('caseScore').textContent=''}
$('caseForm').onreset=()=>rows.forEach((_,i)=>clean(i))
rows.forEach((_,i)=>$('case'+i).oninput=()=>clean(i))
$('caseForm').onsubmit=e=>{
 e.preventDefault()
 let total=0,empty=0
 rows.forEach(([label,answer,hint],i)=>{
  const val=$('case'+i).value.trim(),el=$('caseNote'+i)
  const pass=typeof answer==='number'?/^(?:\d+|\d{1,3}(?:[,，]\d{3})+)$/.test(val)&&Number(val.replace(/[,，]/g,''))===answer:val===answer
  if(pass)total++
  if(!val)empty++
  el.className=pass?'ok':'miss'
  el.textContent=pass?'正确。'+hint:(val?'再算一次。':'还没填。')+hint
 })
 $('caseScore').textContent='答对 '+total+' / '+rows.length+' 项。'+(empty?empty+' 项未填。':'')+(total===rows.length?'可以换自己的模型试试了。':'可以修改后再核对，或展开下方推导。')
}
})()
