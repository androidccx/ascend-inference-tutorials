// 教学条件固定为单步解码，实际调度还要匹配完整批次描述。
choices('graphSizes',3,n=>{
 const size=[1,2,4,8].find(x=>x>=n)
 const outside=!n||!size
 const rows=n||3
 $('graphAnswer').innerHTML=`<div class="formula">${outside?'图外执行':`${size} 行图 · 补 ${size-n} 行`}</div><div class="graphSlots">${seq(outside?rows:size,i=>i<rows?`<b>${i+1}</b>`:'<span>补</span>')}</div><p>${!n?'本例的预填充不使用解码图。':!size?'最大只捕获了 8 行。9 行超出范围，本例整批走图外路径。':`有 ${n} 行有效输入。${n===size?'刚好装满。':'只取真实请求的输出，占位行不产生新 token。'}`}</p>`
})
