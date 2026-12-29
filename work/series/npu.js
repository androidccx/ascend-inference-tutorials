// 由选中输出的位置决定参与点积的一行和一列，使用同一组值计算高亮和结果。
;(()=>{
 const A=[[2,3],[1,4]],B=[[4,1],[5,2]]
 const dot=(r,c)=>A[r].reduce((sum,x,k)=>sum+x*B[k][c],0)
 function render(pos){
   const row=Math.floor(pos/2),col=pos%2
   $('matrix').innerHTML=['输入 A','权重 B','输出 C'].map((title,i)=>`<div><b>${title}</b><div class="matrixBody">${seq(4,j=>{
     const r=Math.floor(j/2),c=j%2
     if(i===2)return `<button value="${j}" aria-label="第${r+1}行第${c+1}列，${dot(r,c)}" aria-pressed="${j===pos}">${dot(r,c)}</button>`
     return `<span class="${(i===0?r===row:c===col)?'lit':''}">${(i===0?A:B)[r][c]}</span>`
   })}</div></div>`).join('')
   $('dotResult').innerHTML=`<div class="formula">${A[row].map((x,k)=>x+' × '+B[k][col]).join(' + ')} = ${dot(row,col)}<small>输入第 ${row+1} 行，与权重第 ${col+1} 列做点积。</small></div>`
 }
 $('matrix').onclick=e=>{const b=e.target.closest('button');if(b){const pos=+b.value;render(pos);$('matrix').querySelector(`button[value="${pos}"]`).focus({preventScroll:true})}}
 render(0)
})()
// 输入和输出随行数增长，理想情况下整批只读一次权重。
choices('reuseRows',1,m=>{
 const k=5120,n=512,weight=k*n*2,io=(k+n)*2
 const perRow=weight/m+io
 $('reuseOut').innerHTML=`<p>每行分摊的权重读取量<br>${fmt(weight)} ÷ ${m} = ${fmt(weight/m)} 字节</p>
 <div class="formula">每行平均读写 ${fmt(perRow)} 字节<small>${fmt(weight/m)} + ${fmt(io)} = ${fmt(perRow)}</small></div>
 <p>整批共读写 ${fmt(weight)} + ${m} × ${fmt(io)} = ${fmt(weight+m*io)} 字节。</p>`
})
// 按行数累加得到每组的结束位置。空组不会占用行。
choices('gmmCases',0,n=>{
 const counts=[[2,1,2],[2,0,3],[5,0,0]][n],names=['甲','乙','丙']
 let end=0
 const ends=counts.map(k=>end+=k)
 $('gmmOut').innerHTML=`<div class="graphSlots">${counts.map((k,i)=>seq(k,()=>`<b class="expert${i}">${names[i]}</b>`)).join('')}</div><p>每组行数 [${counts.join(', ')}]<br>累计结束位置 [${ends.join(', ')}]</p><div class="ribbon">${seq(3,i=>`<div><b>专家${names[i]}</b>${counts[i]?`第 ${ends[i]-counts[i]+1} 至 ${ends[i]} 行`:'没有分到行'}<small>累计 ${ends[i]} 行</small></div>`)}</div>`
})
