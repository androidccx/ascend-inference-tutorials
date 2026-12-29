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
