// 演示规定先安排 A。B 只有在分块开启或整段放得下时才获得位置。
let budget=8,chunked=true
function allocateRound(){
 const free=budget-1,work=chunked?Math.min(free,10):free>=10?10:0,left=free-work
 const msg=work===10?'B 已读完，可以预测首个输出。':work?'B 还要读 '+(10-work)+' 个位置，下一轮从编号 '+work+' 继续。':budget<10?'整个预算也装不下 10 个位置，检查配置。':'A 结束后，B 才有机会独占 10 个位置。'
 $('dispatchOut').innerHTML='<div class="pieces"><span class="cached">A 解码 1</span><span class="remote">B 预填 '+work+'</span><span>空闲 '+left+'</span></div><div class="formula">1 ＋ '+work+' ＋ '+left+' = '+budget+'<small>'+msg+'</small></div>'
}
choices('slots',8,n=>{budget=n;allocateRound()})
choices('chunked',1,n=>{chunked=!!n;allocateRound()})
