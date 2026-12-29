// 数学演示采用累积概率和固定抽签值。实际设备可以用另一种等价的采样算法。
let temperature=1,kept=3
function probabilities(){
 const words=['蓝','灰','黑']
 // 减去最大分数能避免指数过大，不会改变归一化后的比例。
 const weights=[2,1,0].map((s,i)=>i>=kept?0:temperature===0?Number(i===0):Math.exp((s-2)/temperature))
 const sum=weights.reduce((x,y)=>x+y),probs=weights.map(w=>w/sum)
 let total=0
 const pick=probs.findIndex(p=>(total+=p)>.72)
 $('dist').innerHTML=seq(3,i=>'<div class="meter">'+words[i]+'<i><b style="width:'+probs[i]*100+'%"></b></i><strong>'+(probs[i]*100).toFixed(1)+'%</strong></div>')+'<div class="formula">选出「'+words[pick]+'」<small>'+(temperature===0?'贪心直接选最高分，不需要抽签。':'“蓝”的区间从 0 到 '+probs[0].toFixed(3)+'，按累计概率定位 0.72。')+'</small></div>'
}
choices('temps',1,n=>{temperature=n;probabilities()})
choices('topCount',3,n=>{kept=n;probabilities()})
