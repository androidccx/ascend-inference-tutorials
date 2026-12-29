// 固定传输 24 MiB，链路的单位是 MiB/s，所以乘 1000 换算成毫秒。
choices('band',2000,speed=>{
 const ms=24000/speed,gain=18-(ms+2)
 $('pdCost').innerHTML='<div class="formula">传输 '+ms+' ＋ 协调 2 = '+(ms+2)+' ms<small>减去节省的排队时间，与原来相比'+(gain===0?'持平':(gain>0?'快 ':'慢 ')+Math.abs(gain)+' ms')+'。传输和计算若有重叠，要另算真正增加的时间。</small></div>'
})
