// 只估算两个输入、一份中间值和一个输出的显式读写，不将它当作实测带宽。
choices('fuseSizes',8,n=>{
 const bytes=n*2
 $('fuseOut').innerHTML=`<p>每份 ${fmt(n)} × 2 = ${fmt(bytes)} 字节</p>`+
 [['分开做',5],['理想融合',3]].map(([label,count])=>`<div>${label}　${count} 份 · ${fmt(bytes*count)} 字节<div class="trafficBar">${seq(count,i=>`<i class="${count===5&&(i===1||i===2)?'mid':''}"></i>`)}</div></div>`).join('')+
 `<div class="formula">少读写 ${fmt(bytes*2)} 字节<small>橙色的两段是中间值的一次写入和一次读回。</small></div>`
})
