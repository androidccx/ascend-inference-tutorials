// 两种前文共用一个 token 编号。演示分数随上下文改变，每次只选两位专家。
choices('contextPick',0,which=>{
 const word=which?'步行':'银行'
 const [x,y]=which?[1,2]:[2,1]
 const input='['+x+', '+y+']'
 // 用正文里的三条算式打分。专家各自的计算留到选中之后再执行。
 const scores=[2*x-1,x+y-1,2*y-1]
 const experts=[()=>2*x,()=>x+y-1,()=>3*y]
 const chosen=scores.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]).slice(0,2)
 // 这里只演示正分数的归一化。未入选的专家不参加加权。
 const sum=chosen.reduce((s,i)=>s+scores[i],0)
 const outputs=experts.map((run,i)=>chosen.includes(i)?run():null)
 const terms=chosen.map(i=>[outputs[i],scores[i]/sum])
 const result=terms.reduce((s,[value,w])=>s+value*w,0)
 $('miniMixture').innerHTML=`<p>“${word}”中“行”的输入行简化为 <b>${input}</b>。路由器看到这行，给出下面的分数。</p>
 <div class="ribbon">${scores.map((s,i)=>`<div class="${chosen.includes(i)?'worked':''}"><b>专家 ${'甲乙丙'[i]} · ${s} 分</b>${chosen.includes(i)?`输出第一格为 ${outputs[i]}<small>权重 ${s} ÷ ${sum} = ${s/sum}</small>`:'未入选，跳过计算'}</div>`).join('')}</div>
 <div class="formula">第一格 = ${terms.map(([v,w])=>v+' × '+w).join(' + ')} = <b>${result.toFixed(1)}</b></div>`
})
// 专家编号、归一化权重、一个分量的值均为演示输入，教学编号按从小到大排列。
const route=[[3,.30,2],[17,.24,1],[50,.18,3],[96,.12,4],[100,.10,2],[383,.06,1]]
$('experts').innerHTML=route.map(([id,w],i)=>`<button value="${i}">专家 ${id}<span>权重 ${w.toFixed(2)}</span></button>`).join('')
choices('experts',3,i=>{
 const [id,w,x]=route[i]
 $('part').innerHTML=`<p>专家 ${id} 返回 ${x}，乘以权重 ${w.toFixed(2)}，贡献 <b>${(x*w).toFixed(2)}</b>。把六项加起来得到路由分支的输出。</p><div class="terms">${route.map(([,weight,value],j)=>`<span class="${j===i?'picked':''}">${(weight*value).toFixed(2)}</span>`).join(' + ')} = 2.12</div>`
})
