// 本地和外部长度都是从零开始量的前缀。不能把重叠的部分算两次。
let localCount=128,externalCount=384
function showLoad(){
 const extra=Math.max(0,externalCount-localCount),end=localCount+extra
 const strips=seq(5,i=>{
  const start=i*128,own=start<localCount,remote=!own&&start<end
  return '<span class="'+(own?'cached':remote?'remote':'')+'">'+(own?'本地':remote?'读池':'新算')+'<br>'+(start+1)+(i<4?'～'+(start+128):'')+'</span>'
 })
 $('poolResult').innerHTML='<div class="pieces">'+strips+'</div><p>新增 = max(0, '+externalCount+' − '+localCount+') = <b>'+extra+'</b>，相当于 '+(extra/128)+' 个完整块。还需计算 513 − '+end+' = '+(513-end)+'。</p><div class="formula">本地 '+localCount+' ＋ 读池 '+extra+' ＋ 新算 '+(513-end)+' = 513<small>'+(extra?'从第 '+(localCount+1)+' 个位置读到第 '+end+' 个位置。':'池没有延长当前前缀，这一轮不用补数据。')+'</small></div>'
}
choices('localN',128,n=>{localCount=n;showLoad()})
choices('outerN',384,n=>{externalCount=n;showLoad()})
// 单独比较固定两块的串行开销。负收益时说明慢了多少。
choices('linkMs',5,n=>{
 const saved=9-(1+n+1)
 $('trade').innerHTML='<div class="formula">查询 1 ＋ 传输 '+n+' ＋ 等待 1 = '+(n+2)+' ms<small>与重算 9 ms 相比，'+(saved===0?'时间持平。':(saved>0?'提前 ':'延后 ')+Math.abs(saved)+' ms。')+'</small></div>'
})

// 只选公共前缀以内的快照。四格各表示 256 个位置，第四格已经是旧问题。
choices('resumePick',512,extra=>{
 const prefix=768
 const snapshots=extra===768?[512,768,1024]:extra===512?[512,1024]:[1024]
 const end=Math.max(0,...snapshots.filter(n=>n<=prefix))
 const pieces=seq(4,i=>{
  const last=(i+1)*256,hit=last<=end,old=last>prefix
  return '<span class="'+(hit?'cached':old?'remote':'')+'">'+(hit?'跳过':old?'旧问题':'重放')+'<br>'+(last-255)+'～'+last+'</span>'
 })
 const reason=end===768?'第 768 个位置有完整状态，直接从新问题开始。':end?'先恢复第 512 个位置的状态，再处理第 513 到 768 个 token。':'唯一的快照越过了分叉点。按本例策略，必须从头更新递归状态。'
 $('resumeOut').innerHTML='<div class="pieces">'+pieces+'</div><div class="formula">跳过 '+end+' 个，重放 '+(prefix-end)+' 个<small>'+reason+'</small></div>'
})

// 比较每层每个位置的原始字节数。两条用同一个 16 KiB 刻度，便于看出大小变化。
choices('headPick',32,heads=>{
 const hidden=4096*2/1024,kv=heads*128*2*2/1024
 const meter=(name,value)=>'<div class="meter"><b>'+name+'</b><i><b style="width:'+value/16*100+'%"></b></i><strong>'+value+' KiB</strong></div>'
 const delta=kv-hidden
 const verdict=delta===0?'两种存法一样大，恢复隐藏状态还要额外做投影。':'存隐藏状态比存 KV '+(delta>0?'少':'多')+Math.abs(delta)+' KiB。'
 $('headOut').innerHTML=meter('隐藏值',hidden)+meter('K + V',kv)+'<div class="formula">隐藏向量 = 4,096 × 2 = 8,192 B<br>KV = '+heads+' × (128 + 128) × 2 = '+(kv*1024).toLocaleString('en-US')+' B<small>'+verdict+'</small></div>'
 animatePoolStep('#headOut .meter i b')
})

// 把行号请求与向量传输分成两步。所有文案都在本地，关闭动画时仍可逐步读完。
const rowSteps=[
 ['行号 17、42、91','请求 →','整表常驻','读者通过 TCP 发送表的标识和三个行号。当前请求的历史 KV 仍由原来的缓存管理。'],
 ['等待就绪','← 已就绪','打包三行','持表进程在主机内存中找到这三行，把量化值和缩放信息放进供本次读取的缓冲区，再通知读者。'],
 ['收到量化行','← HIXL 读取','保留原表','读者发起 HIXL READ，把三行读入 NPU 的高带宽内存。假设每行打包后为 320 字节，有效载荷就是 3 × 320 = 960 字节，未计控制消息。'],
 ['还原 BF16','读取结束','原表不变','NPU 用缩放信息还原三行向量，随后沿用模型原有的并行交换和门控计算。320 字节只是手算条件。']
]
function animatePoolStep(selector){
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 document.querySelectorAll(selector).forEach(el=>el.animate([{opacity:.4,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:320}))
}
choices('lookupPick',0,step=>{
 const [local,link,owner,explain]=rowSteps[step]
 $('lookupOut').innerHTML='<div class="pieces"><span class="cached">读者 NPU<br>'+local+'</span><span>通信<br>'+link+'</span><span class="remote">持表主机<br>'+owner+'</span></div><p>'+explain+'</p>'
 animatePoolStep('#lookupOut .pieces span')
})
