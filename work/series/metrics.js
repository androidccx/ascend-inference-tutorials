// 用同一组起点计算首个输出、各次间隔和平均值。单输出没有后续间隔。
choices('ticks',0,i=>{
 const times=[[80,100,120,140],[140,160,180,200],[80,85,135,140],[80]][i]
 const gaps=times.slice(1).map((v,j)=>v-times[j])
 const avg=gaps.length?(times.at(-1)-times[0])/gaps.length+' ms':'不可计算'
 $('clockOut').innerHTML='<div class="pieces">'+times.map((n,j)=>'<span class="'+(j?'remote':'cached')+'">第 '+(j+1)+' 个<br>'+n+' ms</span>').join('')+'</div><div class="formula">TTFT '+times[0]+' ms · TPOT '+avg+'<small>'+(gaps.length?'间隔依次为 '+gaps.join('、')+' ms，最长停顿 '+Math.max(...gaps)+' ms。':'没有第二个输出，不能把平均间隔写成 0。')+'</small></div>'
})
