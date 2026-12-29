// 保持来源、行和分支固定。切换到达顺序时，数据和索引一起移动。
;(()=>{
 const routes=[
  {name:'A',i:0,j:5,value:1,weight:.06,others:2.06},
  {name:'B',i:1,j:1,value:4,weight:.25,others:1.50}
 ]
 let first=1,swapped=0
 function render(){
  const slots=Array(12)
  const log=[first,1-first].map((idx,t)=>{
   const r=routes[idx],slot=r.i*6+r.j
   // 故障实验只调换专家输出，保留原来的索引。于是地址仍然对，写入的内容却错了。
   const data=routes[swapped?1-idx:idx]
   slots[slot]=data
   return '<div><b>第 '+(t+1)+' 份</b>　'+data.name+' 的 '+data.value+'　→　(0, '+r.i+', '+r.j+')　→　DP0 的 '+slot+' 号格</div>'
  }).join('')
  const result=routes.map(r=>{
   const slot=r.i*6+r.j,received=slots[slot],total=r.others+r.weight*received.value
   const cells=Array.from({length:6},(_,k)=>{
    const key=r.i*6+k
    return key===slot?'<strong>'+key+' 号格<em>收到 '+received.value+'</em></strong>':'<span>'+key+'</span>'
   }).join('')
   return '<div class="destination"><b>'+r.name+' · 第 '+r.i+' 行</b><div class="slotCells">'+cells+'</div>'+
    '<div>'+received.value+' × '+r.weight.toFixed(2)+' ＋ '+r.others.toFixed(2)+' ＝ <b class="total">'+total.toFixed(2)+'</b></div></div>'
  }).join('')
  const why=swapped?'索引还在原位，数值却互换了。A 用自己的权重乘了 B 的 4，B 用自己的权重乘了 A 的 1。收件数仍是两份，单看数量发现不了这个错误。':
   '无论谁先到，5 号格收到 A 的 1，7 号格收到 B 的 4。改变先后顺序不会改变归属。'
  $('returnOut').innerHTML='<div class="landingLog">'+log+'</div><div class="landings'+(swapped?' mismatched':'')+'">'+result+'</div><p>'+why+'</p>'
 }
 choices('returnOrder',first,n=>{first=n;render()})
 choices('returnPair',swapped,n=>{swapped=n;render()})
})()

// 同一层只改变两件事。C 决定本端能发几行，A 的最后一支决定跨卡任务数。
;(()=>{
 let local=0,cross=1
 function showRows(){
  const own=local*6,received=own+cross
  // C 的六支都在卡 1。占位 D 不进入专家，仍要参加本轮通信。
  const why=cross?'E383 收到来自 DP0 的 A，算完后将贡献送回 DP0。':
   (local?'卡 1 只处理 C 的六个分支，E383 没有收到 A。':'这一层卡 1 没有收到真实专家任务。两端仍进入分发，其他层的路由还会重新选择。')
  $('rowOut').innerHTML='<div class="ribbon"><div><b>DP1 本地行 '+(local?'C':'D')+'</b>is_padding = '+(1-local)+'<small>x_active_mask = '+local+'</small></div>'+
   '<div><b>卡 1 收到 '+received+' 份</b>来自 C 的 '+own+' 份<small>来自 A 的 '+cross+' 份</small></div>'+
   '<div><b>核对两卡总数</b>卡 0 有 '+(6-cross)+' 份<small>'+(6-cross)+' ＋ '+received+' ＝ '+(6+own)+' 份</small></div></div><p>'+why+'</p>'
 }
 choices('rowLocal',local,n=>{local=n;showRows()})
 choices('rowExpert',cross,n=>{cross=n;showRows()})
})()
