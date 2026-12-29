// 用四个数展示参考公式。保留完整精度计算，只有显示时才四舍五入。
choices('normModes',0,n=>{
 const x=[[3,4,0,0],[30,40,0,0],[0,0,0,0],[3,4,0,0]][n]
 const gain=n===3?2:1
 const mean=x.reduce((s,v)=>s+v*v,0)/x.length
 const rms=Math.sqrt(mean+1e-6)
 const y=x.map((v,i)=>+(v/rms*(i===0?gain:1)).toFixed(4))
 $('normOut').innerHTML=`<p>输入 [${x.join(', ')}]　权重 [${gain}, 1, 1, 1]</p><p>均方 = (${x.map(v=>v*v).join(' + ')}) ÷ 4 = ${mean}<br>分母 = √(${mean} + 0.000001) ≈ ${+rms.toFixed(7)}</p><div class="formula">输出 [${y.join(', ')}]</div><p>${['先记住第一个输出 1.2，再试整体放大。','分母也跟着变大，所以结果仍约为 [1.2, 1.6, 0, 0]。','分母是 0.001。零除以它得到零，避免了 0 ÷ 0。','第一个输出从 1.2 变成 2.4，其余位置保持不变。'][n]}</p>`
})
