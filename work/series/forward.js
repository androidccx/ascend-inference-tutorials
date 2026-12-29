// 这是调用关系演示。每行记录仍在栈中的对象、正在执行的语句和这一步的输出。
;(()=>{
 const model='文本主干', layer='L26 解码层', moe='前馈 → MoE'
 const steps=[
  [[model],'self.model(**model_inputs)','查嵌入表，准备多路残差状态。现在还没有词表分数。'],
  [[model,layer],'hidden_states, pre_mix = layer(...)','左侧还在等待。本层先用已有状态准备注意力的输入。'],
  [[model,layer,'注意力'],'x = self.self_attn(...)','查询可见历史，写入本步需要缓存的内容。返回值会交给 L26。'],
  [[model,layer],'x 已返回，准备调用 _forward_ffn(...)','刚退出的是注意力。L26 拿到了上下文特征，主干还在等 L26。'],
  [[model,layer,moe,'路由'],'self.mlp(x, ...) → self.experts(...)','沿普通打分路径，假设选中 6 位专家。此时主干和 L26 都还没返回。'],
  [[model,layer,moe,'专家合并'],'self.token_dispatcher.token_combine(...)','按原行位置合并专家输出。前馈还要交回结果，层再把状态传下去。'],
  [[model,'L27 解码层'],'下一次 layer(...)','L26 刚返回，主干拿到更新后的状态。下一层会用自己的权重再做计算。'],
  [['Runner'],'model_output = self.model(...) 已完成','省略 L27 至 L39 的重复计算。当前路径取回最终隐藏状态，还要对词表打分。'],
  [['Runner','输出头'],'compute_logits(hidden_states)','得到词表分数，再交给采样器。这里没有给本层专家重新打分。']
 ]
 let current=3
 const buttons=[...$('tracePick').querySelectorAll('button')]
 choices('tracePick',current,i=>{
  current=i
  const [stack,place,reason]=steps[i]
  const frames=stack.map((name,j)=>'<li><b>'+name+'</b><span>'+(j===stack.length-1?'执行中':'等待子调用')+'</span></li>').join('')
  $('traceOut').innerHTML='<ol class="callFrames">'+frames+'</ol><div><small>第 '+(i+1)+' / '+steps.length+' 步</small><p><code>'+place+'</code></p><p>'+reason+'</p></div>'
  $('traceBack').disabled=i===0
  $('traceNext').disabled=i===steps.length-1
 })
 $('traceBack').onclick=()=>buttons[current-1]?.click()
 $('traceNext').onclick=()=>buttons[current+1]?.click()
})()
