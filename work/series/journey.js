/* 同一份合同只有一份状态。分差、验证、计时与核对单共用同一个目标答案。 */
(() => {
  const el = id => document.getElementById(id);
  const press = (id, value) => el(id).querySelectorAll('button').forEach(b =>
    b.setAttribute('aria-pressed', Number(b.value) === value ? 'true' : 'false'));
  function bind(id, change) {
    for (const b of el(id).querySelectorAll('button'))
      b.addEventListener('click', () => change(Number(b.value)));
  }
  const item = (name, value, tone = '') => '<div class="case-item '+tone+'"><b>'+name+'</b>'+value+'</div>';
  const grid = (cols, ...cells) => '<div class="case-grid cg'+cols+'">'+cells.join('')+'</div>';

  function historyLayer(layer) {
    press('caseLayers', layer);
    const steps = [
      ['L20 · 保存和初选','写入长程 KV，给自己选位置，另给后续层圈出候选块。'],
      ['L24 · 重新挑选','沿用 L20 的长程 KV，换一个查询，在候选中重选。'],
      ['L26 · 直接沿用','内容来自 L20，选位来自 L24。用自己的查询读这些位置。']
    ];
    const current = {20:0, 24:1, 26:2}[layer];
    const notes = [
      '这里的 Full 表示负责这套完整的压缩和选位工作。实际读取仍然是稀疏的。解码时，L20 除了给自己挑位置，还独立划定候选范围。每 8 个长程位置为一块，按块内最高分比较，保留最新块，总共最多取 2,048 块。这里的候选块用来选内容，与分配显存的物理块用途不同。',
      '第二次挑选可以换掉第一次选中的位置，但不能随意跳出候选范围。配置里的 index_topk = 512 是选择数量的上限，有效位置少时用不到这么多。',
      '如果 L26 读错，先分别核对 L20 存的值和 L24 选的地址。共享节省了重复工作，也让一处错误可能在多个下游层出现。'
    ];
    el('caseHistory').innerHTML = grid(3,...steps.map(([name,desc],i) =>
      item(name,desc,i === current ? 'selected' : i > current ? 'later' : ''))) + '<p>'+notes[current]+'</p>';
  }
  bind('caseLayers',historyLayer);
  historyLayer(26);

  // 分发按目的卡分组，回程仍要按原行 A 或 B 取回同一位专家的结果。
  let layout = 0, stage = 0, timer = null;
  function drawMove() {
    press('casePlace',layout);
    press('caseStage',stage);
    const together = layout === 1, swapped = layout === 2;
    const views = [
      grid(2,item('卡 0 · 原行 A','甲 × 0.75　乙 × 0.25'),item('卡 1 · 原行 B','甲 × 0.25　乙 × 0.75'))+
        '<p>路由器给每一行选了两个专家。把四份任务按放置表分组，甲去卡 0，乙去卡 '+(together?'0':'1')+'。</p>',
      '<div class="case-matrix"><strong>来源 ＼ 去向</strong><strong>卡 0 收</strong><strong>卡 1 收</strong>'+
        '<b>卡 0 发</b><span>A甲'+(together?'　A乙':'')+'</span><span class="remote">'+(together?'—':'A乙 ↗')+'</span>'+
        '<b>卡 1 发</b><span class="remote">B甲'+(together?'　B乙':'')+' ↖</span><span>'+(together?'—':'B乙')+'</span></div>'+
        '<p>横着读，看一张卡分别发给谁。竖着读，看谁送来哪些任务。带箭头的格子需要跨卡，横线表示没有任务。</p>',
      grid(2,item('卡 0 · 计算','甲算 A → 4，B → 2'+(together?'<br>乙算 A → 8，B → 10':'')),
        item('卡 1 · '+(together?'等待':'计算'),together?'本轮没有分到专家任务。':'乙算 A → 8，B → 10'))+
        '<p>甲和乙各自处理了两行。只收到数字 8，还要知道它是乙给 A 的结果，才能正确归位。</p>',
      grid(2,item('卡 0 · 还给 A','4 × 0.75 + '+(swapped?'10':'8')+' × 0.25 = <strong>'+(swapped?'5.5':'5')+'</strong>',swapped?'warn':'selected'),
        item('卡 1 · 还给 B','2 × 0.25 + '+(swapped?'8':'10')+' × 0.75 = <strong>'+(swapped?'6.5':'8')+'</strong>',swapped?'warn':'selected'))+
        '<p>'+(swapped?'故意把乙给 A 的 8 和给 B 的 10 送反。即使专家自己都算对了，两个结果也都错了。':'把甲和乙给同一行的结果分别乘上权重再相加。移动专家后 A 仍是 5，B 仍是 8。')+'</p>'
    ];
    el('caseMotion').innerHTML = views[stage];
    el('caseTotals').innerHTML = '<b>分发时跨卡 2 份</b>　卡 0 算 '+(together?'4 份，卡 1 算 0 份。重活集中到了一张卡。':'2 份，卡 1 算 2 份。两卡分到的任务一样多。');
    el('casePlay').textContent = timer !== null ? '暂停' : stage === 3 ? '重播这一轮' : stage ? '继续播放' : '播放这一轮';
    el('caseStep').textContent = stage === 3 ? '回到路由' : '下一步 →';
  }
  function stop() { clearInterval(timer); timer = null; }
  bind('casePlace',v => { stop(); layout = v; drawMove(); });
  bind('caseStage',v => { stop(); stage = v; drawMove(); });
  el('caseStep').onclick = () => { stop(); stage = (stage+1)%4; drawMove(); };
  el('casePlay').onclick = () => {
    if (timer !== null) stop();
    else {
      if (stage === 3) stage = 0;
      timer = setInterval(() => { if (++stage === 3) stop(); drawMove(); }, 3000);
    }
    drawMove();
  };
  drawMove();

  const drafts = ['送到广州港','送到苏州港','运到苏州港'];
  let target = 0, draft = 0, length = 5, price = 2;
  function score() {
    press('caseMargin',target);
    press('caseTarget',target);
    const second = target ? '3.99' : '3.50';
    el('caseScores').innerHTML = grid(2,item('参考 · 选苏','苏 4.00　广 '+second+'<br>苏领先 '+(target?'0.01':'0.50')),
      item('变化后 · 选'+(target?'广':'苏'),'苏 3.97　广 '+second+'<br>'+(target?'广领先 0.02':'苏领先 0.47'),target?'warn':'selected'))+
      '<p>变化量 0.03 '+(target?'大于原来 0.01 的分差，第一名换了。下文目标模型会沿用错误的“广”。':'小于原来 0.50 的分差，第一名没变。下文目标模型继续选“苏”。')+'</p>';
    verify();
  }

  // 第一个不一致的位置要由目标模型改写。后面的候选即使字面相同，也不能跳过这一处继续用。
  function trial(k) {
    const baseline = target ? '送到广州港。' : '送到苏州港。';
    let accepted = 0;
    while (accepted < k && drafts[draft][accepted] === baseline[accepted]) accepted++;
    const prefix = drafts[draft].slice(0,accepted) + baseline[accepted];
    const answer = prefix + baseline.slice(prefix.length);
    const remaining = baseline.length - prefix.length;
    return {k,baseline,accepted,prefix,answer,remaining,time:4+10+price*k+remaining*10};
  }
  function verify() {
    press('caseDraft',draft);
    press('caseLength',length);
    const {accepted,prefix,answer,remaining} = trial(length);
    const cells = Array.from(answer,(ch,i) => {
      const label = i < accepted ? '通过' : i === accepted ? (accepted < length ? '改写' : '多给') : i < length ? '作废' : '后续';
      return '<div class="'+(i<accepted?'selected':i===accepted?'correct':i<length?'warn':'later')+'"><small>第 '+(i+1)+' 格</small><b>'+
        (i<length?drafts[draft][i]:'—')+'</b><small>'+label+'</small><strong>'+ch+'</strong></div>';
    });
    el('caseCheck').innerHTML = '<p>上排是送验的字，下排是最后输出。浅色的横线表示没有送验。</p><div class="case-strip">'+cells.join('')+'</div>'+
      '<p>连续通过 <b>'+accepted+' / '+length+'</b>。'+(accepted<length?'第 '+(accepted+1)+' 格由目标模型改写，后面 '+(length-accepted-1)+' 个已送验的候选作废。':'全部通过，目标模型顺带给出下一个字。')+
      '本轮确认“'+prefix+'”，共 '+prefix.length+' 格。'+(remaining?'余下 '+remaining+' 格用普通生成补完。':'已经写完。')+'</p>'+
      '<p><b>哪些输入的 KV 能接着用？</b>这一轮目标模型读了 1 个已知位置和 '+length+' 个候选。其中已知位置和 '+accepted+' 个通过的候选可以留在有效前文里。'+
      (accepted<length?'还要排除 '+(length-accepted)+' 个候选位置，包括猜错的那一格。':'没有要排除的候选。')+
      (remaining?'刚输出的“'+prefix.slice(-1)+'”还没有作为正确输入算过 KV，下一轮要从它接着算。':'句号是新输出，已经结束，无需为了它再跑一轮。')+'</p>'+
      '<p>最后输出 <b>'+answer+'</b>　'+(target?'错把发票地址当成交付地。':'符合第八条。')+' <a href="#cost">看这次用时 ↓</a></p>';
    cost();
  }

  // 固定输出为六格，同一轮草稿只改变送验长度。整批吞吐需要另测。
  function cost() {
    press('casePrice',price);
    const runs = [{k:0,time:60},...Array.from({length:5},(_,i)=>trial(i+1))];
    const best = Math.min(...runs.map(r => r.time));
    const {time,accepted,prefix,remaining,baseline,answer} = runs[length];
    const diff = time===60?'用时相同':(time<60?'省了 ':'多花了 ')+Math.abs(60-time)+' 个时间单位';
    const fastest = runs.filter(r=>r.time===best).map(r=>r.k?'验 '+r.k+' 格':'普通生成').join('、');
    const rows = runs.map(r => '<button type="button" class="case-bar" '+(r.k?'value="'+r.k+'" aria-pressed="'+(length===r.k)+'"':'disabled')+'>'+
      '<span>'+(r.k?'验 '+r.k+' 格':'普通')+'</span><span class="track"><i style="width:'+r.time+'%"></i></span><b>'+r.time+'</b><small>'+(r.time===best?'最短':'')+'</small></button>');
    el('caseCost').innerHTML = '<p>草稿“'+drafts[draft]+'”，目标按“'+(target?'广州港':'苏州港')+'”回答。点任意送验行可改长度。</p>'+
      rows.join('')+'<p>验 '+length+' 格，确认 '+prefix.length+' 格。写草稿 4 + 验证（10 + '+price+' × '+length+'）+ 普通生成 '+remaining+' × 10 = <b>'+time+'</b>。对照普通生成 6 × 10 = 60，'+diff+'。</p>'+
      '<p><b>这一组条件下，'+fastest+' 最省时。</b>和普通生成相比，少等了 '+accepted+' 轮，省下 '+(10*accepted)+'。草稿和额外验证共花 '+(4+price*length)+'。把两笔账相减，就能解释差值。</p>'+
      '<p>如果本轮可放 8 行，目标模型占 1 + '+length+' 行，其他请求最多还能用 <b>'+(7-length)+' 行</b>。这 '+(1+length)+' 行经过一个每行选 6 位专家的层，会产生 '+((length+1)*6)+' 份路由任务。'+(accepted<length?'未通过的候选也已参加计算。':'本轮送验的候选全部通过。')+'</p><a href="#evidence">查看这一轮核对单 ↓</a>';
    for (const b of el('caseCost').querySelectorAll('button[value]')) b.onclick = () => {
      length = Number(b.value); verify(); el('caseCost').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    };
    el('caseReceipt').innerHTML = grid(2,
      item('草稿猜中多少','送验“'+drafts[draft].slice(0,length)+'”，连续通过 '+accepted+' / '+length+'，首轮共确认 '+prefix.length+' 格。'),
      item('两种执行是否一致','逐字生成“'+baseline+'”<br>草稿验证“'+answer+'”<br>'+(answer===baseline?'本题一致。':'本题不同。')),
      item('交付地答对了吗',answer.includes('苏州港')?'答对。与第八条的苏州港相符。':'答错。广州港是第二十条的发票地址。',target?'warn':'selected'),
      item('六格用时如何','普通 60，送验 '+length+' 格用 '+time+'，'+diff+'。',time>60?'warn':''));
  }
  for (const id of ['caseMargin','caseTarget']) bind(id,v=>{target=v;score();});
  bind('caseDraft',v=>{draft=v;verify();});
  bind('caseLength',v=>{length=v;verify();});
  bind('casePrice',v=>{price=v;cost();});
  score();
})();
