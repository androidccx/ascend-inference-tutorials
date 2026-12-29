// 只换位置，保留每个专家的命中次数，便于单独观察布局的作用。
let shift=0,placement=0
function compare(){
 const n=placement, counts=shift?{A:80,B:20,C:30,D:70}:{A:80,B:70,C:30,D:20}
 $('hits').textContent='本批命中次数　'+Object.entries(counts).map(([id,value])=>id+' '+value).join('　')
 const layout=[['AB','CD'],['AD','CB'],['AC','BD']][n]
 const totals=layout.map(pair=>counts[pair[0]]+counts[pair[1]])
 const peak=Math.max(...totals)
 $('loads').innerHTML=layout.map((pair,i)=>`<div class="loadbar"><span>卡 ${i}</span><div>${[...pair].map(id=>`<span style="width:${counts[id]/2}%">${id} ${counts[id]}</span>`).join('')}</div><b>${totals[i]} 次</b></div>`).join('')+`<p>平均每卡 100 次，最忙的卡承担 <b>${peak} 次</b>，是平均值的 ${(peak/100).toFixed(2)} 倍。${peak===100?'两卡同时完成。':'另一张卡算完后，还要等相当于 '+(peak-Math.min(...totals))+' 次计算的时间。'}</p>`
}
choices('balance',0,n=>{placement=n;compare()})
choices('traffic',0,n=>{shift=n;compare()})
