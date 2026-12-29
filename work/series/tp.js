// 两卡分别计算一个点积的前半和后半。切换偏置次数，其他输入不变。
choices('bias',1,n=>{
 const p=5+(n>=1?2:0),q=25+(n===2?2:0)
 $('partials').innerHTML='<div class="pieces"><span class="cached">卡 0<br>5 ＋ '+(p-5)+' = '+p+'</span><span class="remote">卡 1<br>25 ＋ '+(q-25)+' = '+q+'</span></div><div class="formula">合并得到 '+(p+q)+'<small>'+['遗漏偏置，少了 2。','与单卡 32 一致。','偏置加了两次，多了 2。'][n]+'</small></div>'
})
