// 缓存参数取自文本模型配置。
const c=/*CONFIG*/null, kv=c.kv_source_layer_ids, ix=c.index_source_layer_ids
$('cfg').textContent='{\n'+Object.entries(c).map(([k,v])=>`  "${k}": ${JSON.stringify(v)}`).join(',\n')+'\n}'
// 每层找到本层及之前的最后一个源。KV 和选位结果独立查找。
const latest=(src,i)=>src.filter(n=>n<=i).at(-1)
$('layers').innerHTML=seq(40,i=>`<button class="c${c.compress_ratios[i]}" value="${i}" aria-label="查看 L${i}">L${i}<small>${kv.includes(i)?'●':ix.includes(i)?'◇':'　'}</small></button>`)
function layer(i){
 const ratio=c.compress_ratios[i], k=latest(kv,i), j=latest(ix,i), own=k===i,pick=j===i
 for(const b of $('layers').children)b.setAttribute('aria-pressed',Number(b.value)===i)
 const write=own?'，长程 KV、索引 K'+(ratio===2?' 和环形状态':''):''
 const desc=!ratio?'这一层只使用短期窗口，没有长程读写。':(own?'本层产生长程 KV 和索引 K。':`长程数据保存在 L${k}。`)+(i===20?'本层还负责选出候选块。':'')+(pick?`本层用 L${k} 的索引 K ${i>20?'在 L20 给出的候选范围内':''}重新选 Top-K。`:`直接沿用 L${j} 的 Top-K 行号${j>20?'，这些行号由它在 L20 的候选范围内选出':''}。`)
 $('trace').innerHTML=`<div class="ribbon"><div><b>L${i} · ${ratio?'C'+ratio:'纯窗口'}</b>独立维护最近 128 个位置</div><div><b>${ratio?'L'+k:'无'}</b>长程 KV 来源</div><div><b>${ratio?'L'+j:'无'}</b>选位结果来源</div></div><p>${desc}</p><p><strong>本层写入的持久缓存</strong>　自己的窗口${write}。</p>`
}
$('layers').onclick=e=>{const b=e.target.closest('button');if(b)layer(+b.value)}
$('jump').onclick=e=>{if(e.target.dataset.go)layer(+e.target.dataset.go)}
layer(26)
// 横排展示组，纵列展示共用一份底层张量的不同缓存视图。
$('grid').innerHTML='<div>组 / 槽</div>'+seq(4,i=>`<button data-col="${i}">槽 ${i}</button>`)+seq(12,g=>`<button data-row="${g}">G${g}</button>`+seq(4,i=>`<div>${g===0?`L${kv[i]}<small>KV + 索引</small>`:g===1?(i===3?'—':`L${kv[i]}<small>状态</small>`):`L${4*(g-2)+i}<small>窗口</small>`}</div>`))
function grid(row,n){
 Array.from($('grid').children).forEach((e,i)=>{const flag=row?Math.floor(i/5)===n+1:i%5===n+1;e.classList.toggle('on',flag);if(e.tagName==='BUTTON')e.setAttribute('aria-pressed',flag)})
 $('note').textContent=row?(n===0?'G0 · 每个长程源在自己的列里同时放 KV 和索引。共 8 份规格，一次申请一个全局块号。':n===1?'G1 · 3 个 C2 状态共用一个块号，槽 3 留空。请求变长时继续在原来的环形缓冲里写。':`G${n} · L${4*n-8}～L${4*n-5} 的窗口一同换页。每层使用一列，四层一起申请一个块号。`):`槽 ${n} · L${kv[n]} 的长程数据${n===3?'':'、其压缩状态'}和 L${n}、L${n+4} … L${n+36} 的窗口分别占不同块号。每页步长取本列最大值 ${n===3?'147,712':'131,072'} B。`
}
$('grid').onclick=e=>{const b=e.target.closest('button');if(b)grid(b.hasAttribute('data-row'),Number(b.dataset.row??b.dataset.col))}
grid(true,0)
// 单步读窗口按闭区间计算。启动池则取各物理列最大字节数的总和。
function calc(){
 const t=$('len').valueAsNumber,b=+$('bs').value,mem=$('mem').valueAsNumber
 const bad=![t,mem].every(x=>Number.isInteger(x)&&x>=1&&x<=1048576)
 $('results').hidden=bad;$('warning').textContent=bad?'长度和预算请填 1 到 1,048,576 的整数。':''
 if(bad)return
 const p=t-1,a=Math.max(0,t-c.sliding_window),first=Math.floor(a/b),last=Math.floor(p/b),sw=last-first+1,long=last+1,req=long+1+10*sw
 const row=c.head_dim*2, idx=c.index_head_dim+2, ring=32*2*c.head_dim*4, pair=Math.max(b/2*(row+idx),ring,b*row),single=Math.max(b*(row+idx),b*row),bytes=3*pair+single,budget=mem*1048576,num=Math.floor(budget/bytes)
 for(const btn of $('times').children)if(btn.id!=='reset')btn.setAttribute('aria-pressed',+btn.textContent===t)
 $('window').innerHTML=`<p>窗口位置 <b>${fmt(a)} ～ ${fmt(p)}</b>，共 ${t-a} 个 token。下图只画窗口碰到的逻辑块，青色表示需要读取的位置。</p><div class="bars">${seq(sw,i=>{
 const j=first+i,start=j*b,left=Math.max(start,a)-start,count=Math.min(start+b,t)-start-left
 return `<div>块 ${fmt(j)}<div class="track"><div style="width:${count*100/b}%;margin-left:${left*100/b}%"></div></div>${count} / ${b} 行</div>`})}</div>`
 $('charges').innerHTML=`<div class="ribbon"><div><b>G0　${fmt(long)} 块</b>⌈${fmt(t)} / ${b}⌉</div><div><b>G1　1 块</b>环形状态复用</div><div><b>G2～11　${10*sw} 块</b>10 × (${fmt(last)} − ${fmt(first)} + 1)</div></div><div class="formula">${fmt(long)} + 1 + ${10*sw} = <b id="need">${fmt(req)}</b> 个块号</div><p>每个 C2 源已完成 ${fmt(Math.floor(t/2))} 行，${t%2?'还有 1 个 token 等待配对':'恰好配完'}。每个 C1 源已写 ${fmt(t)} 行。</p>`
 $('pool').innerHTML=`<p>前三列分别取 max(${fmt(b/2*(row+idx))}, ${fmt(ring)}, ${fmt(b*row)})。第四列取 max(${fmt(single)}, ${fmt(b*row)})。</p><p>每个编号占 3 × ${fmt(pair)} + ${fmt(single)} = <b id="cost">${fmt(bytes)}</b> B。</p><div class="formula">⌊${fmt(budget)} / ${fmt(bytes)}⌋ = <b id="capacity">${fmt(num)}</b> 个块号<small>四列合计 ${fmt(num*4)} 个页位置　·　余 ${fmt(budget%bytes)} B</small></div><p>${req>num-1?'扣掉一个空块后，预算连这一步的覆盖量都不够。请增大 KV 预算或减小长度。':'若仅扣除一个空块，最多还可分配 '+fmt(num-1)+' 个块号。实际启动还要通过最大长度等准入检查。'}</p>${b===64?'<aside>对照组的前三列仍由固定状态决定。块长减半，每个全局块号的成本并未减半，单请求用的块号却可能增加。</aside>':''}`
}
for(const n of ['len','bs','mem'])$(n).oninput=calc
$('times').onclick=e=>{if(e.target.tagName!=='BUTTON')return;if(e.target.id==='reset'){$('len').value=129;$('bs').value=128;$('mem').value=1024}else $('len').value=e.target.textContent;calc()}
calc()
// 固定本例布局，独立切换请求块表和写入位置。这里的偏移从槽 2 的张量起点算。
;(()=>{
 const tables=[[7,19],[9,4]]
 let request=0,token=129
 function locate(){
  const pos=token-1,logical=Math.floor(pos/128),row=pos%128
  const id=tables[request][logical],offset=id*131072+row*1024
  $('addressOut').innerHTML='<div class="ribbon"><div><b>① 换成位置</b>'+token+' − 1 = '+pos+'<small>位置从 0 开始</small></div>'+
   '<div><b>② 除以 128</b>逻辑块 '+logical+'，行 '+row+'<small>商决定查哪一项，余数决定行</small></div>'+
   '<div><b>③ 查请求 '+(request?'B':'A')+' 的表</b>物理块 '+id+'<small>block_table['+logical+'] = '+id+'</small></div></div>'+
   '<div class="formula">'+id+' × 131,072 ＋ '+row+' × 1,024 = <b>'+fmt(offset)+' B</b><small>物理块号 × 跨页步长 ＋ 行号 × 每行字节数</small></div>'
 }
 choices('addressReq',request,n=>{request=n;locate()})
 choices('addressToken',token,n=>{token=n;locate()})
})()
