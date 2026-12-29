// 先让读者独立推演，再逐条列出依据。选择题用选项序号，计算题用整数。
;(() => {
 const items = [
 ['下一步要从这一层读回什么？',['旧的 Q、K、V','旧的 K、V','旧的 K、V 和门值'],1,'读历史的是 attend。它用新的 Q 查询历史中的 K、V。门值每次都从 x 重新算。'],
 ['在 vLLM 里怎样接入？',['只改配置里的模型名','每层再存一份历史','注册新模型，复用注意力'],2,'门改变了本次计算，没改变历史的读写方式。投影合并后仍要单独加载 g_proj，在输出投影前乘上门值。'],
 ['昇腾已经支持题中的布局和计算，还要做什么？',['核对布局，复用算子','为每个门值加一页','照搬 V4.1 的 12 组布局'],0,'先核对后端、形状和槽号。这里没有窗口、长程压缩和共享源，也没有额外的跨步状态。'],
 ['这 8 层分成几个调度组？',null,1,'全部是规格相同的全注意力，申请和回收时机一致。每组查询头怎样共享 K、V 与调度组数无关。'],
 ['一层的一页有多少字节？',null,262144,'K、V 两份 × 128 个位置 × 4 个 KV 头 × 128 个数 × 2 字节 = 262,144 字节。不要乘 16 个查询头。'],
 ['全模型取一个块号，要多少字节？',null,2097152,'8 层共用同一编号，内容各自存。8 × 262,144 = 2,097,152 字节，正好是 2 MiB。'],
 ['512 MiB 最多能给出多少个块号？',null,256,'512 MiB ÷ 2 MiB = 256。这里算的是整个池的 num_blocks。'],
 ['这条请求用几个块号？',null,2,'129 = 128 + 1。只多一个位置也要申请第二块。该组的 8 层共同使用这两个编号。'],
 ['第 129 个位置写到几号槽？',null,1152,'从零编号是 128，块内偏移为 0。查块表的第二项得到 9，所以槽号是 9 × 128 + 0 = 1,152。'],
 ['单独运行正确，两条请求换序后出错，先查什么？',['改大显存预算','核对请求和块表的对应关系','把查询头数量减半'],1,'同一个请求换了批次内的顺序，仍应找到原来的历史。固定输入，逐步核对请求、位置和槽号。']
 ]
 const form=$('transfer')
 $('labFields').innerHTML=items.map(([prompt,options],i)=>{
   const control=options?`<select id="ans${i}"><option value="">请选择</option>${options.map((label,n)=>`<option value="${n}">${label}</option>`).join('')}</select>`:`<input id="ans${i}" inputmode="numeric" placeholder="填整数" autocomplete="off">`
   return `<div class="task"><label for="ans${i}">${i+1}．${prompt}</label>${control}<div id="reason${i}"></div></div>`
 }).join('')
 const clear=()=>{items.forEach((_,i)=>$('reason'+i).replaceChildren());$('labScore').textContent=''}
 form.onreset=clear
 form.oninput=e=>{
   $('labScore').textContent=''
   $('reason'+e.target.id.slice(3)).replaceChildren()
 }
 form.onsubmit=e=>{
   e.preventDefault()
   let right=0,blank=0
   items.forEach(([,options,key,why],i)=>{
     let val=$('ans'+i).value.trim()
     // 支持按千位分隔书写的字节数。
     if(/^\d{1,3}([,，]\d{3})+$/.test(val))val=val.replace(/[,，]/g,'')
     const pass=val!==''&&/^\d+$/.test(val)&&Number(val)===key
     if(pass)right++
     if(!val)blank++
     const answer=options?options[key]:fmt(key)
     $('reason'+i).innerHTML=`<p class="${pass?'correct':'check'}"><b>${pass?'答对了':val?'再想想':'参考推导'}　${answer}</b><br>${why}</p>`
   })
   $('labScore').textContent=`答对 ${right} / ${items.length} 项${blank?'，有 '+blank+' 项未填':''}。${right===items.length?'试着用自己的话讲一遍适配方案。':'每一项下面都写出了判断依据。'}`
   const first=form.querySelector('.check')||$('labScore')
   first.scrollIntoView({block:'center'})
 }
})()
