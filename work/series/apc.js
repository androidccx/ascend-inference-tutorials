// 位置从 1 开始编号。完全相同用 14 表示，因为本例共有 13 个位置。
choices('changed',6,n=>{
 const common=n-1,limit=Math.min(common,12),used=Math.floor(limit/4)*4
 const labels=['1～4','5～8','9～12','13']
 $('prefixCount').innerHTML='<div class="pieces">'+seq(4,i=>'<span class="'+(i*4<used?'cached':'')+'">'+labels[i]+'<br>'+(i*4<used?'复用':'重算')+'</span>')+'</div><p>开头相同 '+common+' 个，保留最后一个位置后，上限为 '+limit+'。每 4 个凑一块。</p><div class="formula">复用 '+used+' 个，需算 '+(13-used)+' 个<small>取 '+limit+' ÷ 4 的整数部分，得到 '+(used/4)+' 个完整块。</small></div>'
})
