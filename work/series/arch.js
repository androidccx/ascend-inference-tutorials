// 每种证据只支持对应层次的判断。最后一行告诉读者接下来要采集什么。
const clues=[
 ['5,000 个输入里 4,800 个命中','输入命中占比为 96%。','排队和读取花多久仍未知。补记首个输出时间，再与同长度的冷请求对照。'],
 ['A 上报存入一批块','A 曾经报告这些块可用。','事件可能已经过时。查询是否有后续删除或清空事件，再查实际读取。'],
 ['目标缓冲区收到数据','本次读取成功，目标端有了这批字节。','还要核对组号、位置和布局。用相同输入比较复用与重算的首步分数。'],
 ['历史分支里有 MLA 实现','这个提交提供了一种模型实现。','当前服务使用哪个引擎仍未知。需要部署清单、加载日志或可关联的执行追踪。']
]
choices('clues',0,i=>{
 const [fact,yes,next]=clues[i]
 $('proof').innerHTML='<p>'+fact+'</p><div class="formula">'+yes+'<small>'+next+'</small></div>'
})
// 每种布局都装下 256 个位置。分开存时先算两份有效字节，再合并，避免把头数或 K/V 重算一遍。
choices('layoutMode',0,mode=>{
 const widths=mode===2?[512,64]:[576]
 const rows=widths.map(width=>{
  const shape=mode===0?[2,128,width]:[2,128,1,width]
  const bytes=shape.reduce((a,b)=>a*b,1)*2
  return {bytes,html:'<p><code>['+shape.join(', ')+']</code><br>'+shape.join(' × ')+' × 2 = <b>'+bytes.toLocaleString('en-US')+' B</b></p>'}
 })
 const total=rows.reduce((sum,r)=>sum+r.bytes,0)
 const notes=['旧版省略了头数为 1 的维度。','形状中的 1 是 KV 头数。最后一维把 512 和 64 排在一起。','内容 262,144 B，位置 32,768 B。相加得到同一份有效数据量。']
 $('layoutOut').innerHTML=rows.map(r=>r.html).join('')+'<div class="formula">合计 '+total.toLocaleString('en-US')+' B<small>'+notes[mode]+'</small></div>'
})
