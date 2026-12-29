// 横轴为时间，纵轴为阶段。批次 i 在第 i+s 个时间格抵达阶段 s。
function pipeline(){
 const p=Number($('stages').value), b=Number($('batches').value), t=p+b-1, span=40/p
 $('timetable').innerHTML=`<div class="schedule" style="--ticks:${t}"><small>时间格</small>${seq(t,i=>`<small>${i+1}</small>`)}${seq(p,s=>`<b class="${s===Math.floor(26/span)?'picked':''}">L${s*span}～${(s+1)*span-1}</b>${seq(t,k=>{
  const i=k-s
  return i>=0&&i<b?`<span class="batch${i%3}">${'ABCDEF'[i]}</span>`:'<span>·</span>'
 })}`)}</div><p>L26 在<b>第 ${Math.floor(26/span)+1} 段</b>。每段做 ${b} 格工作，全部跑完需要 ${b} + ${p} − 1 = ${t} 格。理想忙碌比例为 <b>${b} ÷ ${t} ≈ ${+(100*b/t).toFixed(1)}%</b>。</p>`
}
$('stages').onchange=$('batches').onchange=pipeline
pipeline()
