// 两种方式采用相同的贪心选择。表中只写共同提示词之后的部分。
choices('compareDecode',0,verify=>{
 const rows=verify
  ? [['开头','我','我','接受'],['我','喜','喜','接受'],['我喜','欢','爱','纠正'],['我喜欢','读','—','前文已变'],['我喜欢读','书','—','前文已变']]
  : [['开头','第 1 轮','我','得到“我”'],['我','第 2 轮','喜','得到“我喜”'],['我喜','第 3 轮','爱','得到“我喜爱”']]
 // 被舍弃的行也可能已经算过。横线表示该判断不能沿用。
 $('prefixView').innerHTML=`<div class="table"><table><thead><tr><th>依据的前文</th><th>${verify?'草稿':'等到'}</th><th>目标模型选字</th><th>处理</th></tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
 <p>${verify?'<b>目标模型验证 1 轮。</b>草稿预先给出了所有前文。前两字一致，第三字纠正为“爱”。横线表示后面的判断即使算了也不能用。':'<b>目标模型生成 3 轮。</b>第 1 轮结束才知道“我”，第 2 轮结束才知道“我喜”，之后才能选出“爱”。'}</p>`
})
// 贪心验证在第一处不符时停止，后续候选不能跨过这个位置继续采用。
choices('guess',2,k=>{
 const draft='我喜欢读书', next={0:'他',2:'爱',4:'报',5:'。'}[k]
 $('verdict').innerHTML=`<div class="verdict">${seq(6,i=>{
  const tag=i<k?'接受':i===k?k===5?'追加':'纠正':i===5?'未追加':'舍弃'
  return `<div class="${i<k?'keep':i===k?'replace':'omit'}"><small>${draft[i]||'额外'}</small><strong>${i<k?draft[i]:i===k?next:'—'}</strong><small>${tag}</small></div>`
 })}</div><div class="formula">本轮确认「${draft.slice(0,k)+next}」<small>${k} 个草稿命中 + 1 个${k===5?'额外':'纠正'} token = <b>${k+1} 个新 token</b></small></div>`
})
choices('draftToggle',1,n=>{
 $('draftLayout').innerHTML=`<div class="ribbon"><div><b>${51+3*n} 份规格</b>每份对应一种缓存需求</div><div><b>${12+n} 个组</b>${n?'G12 新增三个窗口':'主干使用 G0～G11'}</div><div><b>4 个底层张量</b>每个全局块号仍占 540,928 B</div></div>
 <p>${n?'新增一组 G12，三个窗口分别使用槽 0、1、2，槽 3 空着。':'仅主干时，最后一组 G11 放 L36～39 的四个窗口。'}</p><div class="rankList">${seq(4,i=>`<div><small>槽 ${i}</small><b>${n?i===3?'空位':'草稿层 '+(i+1):'L'+(36+i)}${n&&i===3?'':' 窗口'}</b></div>`)}</div>`
})
