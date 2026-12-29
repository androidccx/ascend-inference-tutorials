// 专家编号、归一化权重、一个分量的值均为演示输入，教学编号按从小到大排列。
const route=[[3,.30,2],[17,.24,1],[50,.18,3],[96,.12,4],[100,.10,2],[383,.06,1]]
$('experts').innerHTML=route.map(([id,w],i)=>`<button value="${i}">专家 ${id}<span>权重 ${w.toFixed(2)}</span></button>`).join('')
choices('experts',3,i=>{
 const [id,w,x]=route[i]
 $('part').innerHTML=`<p>专家 ${id} 返回 ${x}，乘以权重 ${w.toFixed(2)}，贡献 <b>${(x*w).toFixed(2)}</b>。把六项加起来得到路由分支的输出。</p><div class="terms">${route.map(([,weight,value],j)=>`<span class="${j===i?'picked':''}">${(weight*value).toFixed(2)}</span>`).join(' + ')} = 2.12</div>`
})
