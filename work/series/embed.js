// 三行属于 A，最后一行属于 B。错误示例故意忽略边界，帮助定位混批问题。
choices('methodPick',2,n=>{
 const sentenceA=[[1,2],[3,4],[5,6]],sentenceB=[[9,0]]
 function poolSentence(rows){
  if(n===0)return rows[0]
  if(n===1)return rows.at(-1)
  return rows[0].map((_,col)=>rows.reduce((s,row)=>s+row[col],0)/rows.length)
 }
 const vec=rows=>'['+poolSentence(rows).join(', ')+']'
 const val=n===3?'只剩 '+vec([...sentenceA,...sentenceB]):'A '+vec(sentenceA)+'　B '+vec(sentenceB)
 $('vectorsOut').innerHTML='<div class="formula">'+val+'<small>'+['分别取第 0 行和第 3 行。','分别取第 2 行和第 3 行。','A 为 [9 ÷ 3, 12 ÷ 3]，B 只有一行，保持原值。','错误示例把四行当成一句，无法再分别检索 A 和 B。'][n]+'</small></div>'
})
