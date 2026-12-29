// 专家编号、归一化权重、一个分量的值均为演示输入，教学编号按从小到大排列。
const route=[[3,.30,2],[17,.24,1],[50,.18,3],[96,.12,4],[100,.10,2],[383,.06,1]]
choices('epSizes',8,n=>{
 const per=384/n, hits=new Map()
 for(const [id] of route){
  const rank=Math.floor(id/per)
  if(!hits.has(rank))hits.set(rank,[])
  hits.get(rank).push(id)
 }
 $('epMap').innerHTML=`<p>每卡持有 384 ÷ ${n} = <b>${per}</b> 个专家。专家 100 的目的地为 rank ⌊100 ÷ ${per}⌋ = ${Math.floor(100/per)}。</p>
 <div class="rankList">${[...hits].map(([rank,ids])=>`<div><small>rank ${rank} · ${rank?'远端':'本地'}</small>持有 ${rank*per}～${(rank+1)*per-1}<b>命中 ${ids.join('、')}</b></div>`).join('')}</div>
 <div class="formula">6 个路由专家 → ${hits.size} 张卡<small>其中有 ${hits.size-Number(hits.has(0))} 张远端卡。这里只统计路由分支。</small></div>`
})
