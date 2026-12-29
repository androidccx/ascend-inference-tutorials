const questions=[
[['下一步计算注意力时，上一位置需要长期保留哪些数据？',['旧 Q、K 和 V','已处理的 K 和 V','旧 Q 和输出门的值'],1,'新 Q 会和历史 K 匹配，并对 V 加权。旧 Q 和本轮门值不会参与下次匹配。'],
['刚读完 4 个提示 token 并采样出第 5 个，还没开始下一轮。缓存有几行？',4,'采样只产生 token ID。下一轮输入这个 ID 后才会有它的 K/V。'],
['32 个 Q 头、8 个 KV 头按组连续对应。编号 13 的 Q 头用哪一组 KV？头号从 0 开始。',3,'每 4 个 Q 头一组。编号 12…15 使用编号 3 的 KV 头。']],
[['固定 TP=1、8 个 KV 头，每头 128 维，K 与 V 均为 BF16。单层每 token 多少字节？',4096,'8 × (128 + 128) × 2 = 4096。按 32 个查询头计算会高估四倍。'],
['上述模型 36 层，页长 128。处理第 129 个 token 后，整条请求占页多少 MiB？',36,'一页一层 512 KiB，36 层每个块号 18 MiB。129 个 token 占两个块号。'],
['若 TP=16、全局 KV 头仍为 8，每卡持有几个 KV 头？',1,'KV 头少于 TP 时会复制，每卡仍需 1 个 KV 头。不能按半个头分配。']],
[['「江帆」只在标准注意力后增加一道当前输出门。优先改什么？',['为门新建缓存池','改调度器为每次保留全部 Q','接入模型类和权重，复用现有 Attention'],2,'门不改变下一轮读取的 K/V，可在模型侧实现，再验证权重与输出。'],
['4 卡 TP，32 个 Q 头和 8 个 KV 头。Attention 应收到哪组本地头数？',['8 个 Q 头、2 个 KV 头','32 个 Q 头、8 个 KV 头','8 个 Q 头、8 个 KV 头'],0,'QKVParallelLinear 构造时可以用全局数，Attention 消费的是本卡投影结果。'],
['另一模型每层只留 512 维压缩状态和 64 维位置分量，均为 BF16。单层每 token 多少字节？',1152,'(512 + 64) × 2 = 1152。这里已列全持久化张量，无需再按独立 K、V 翻倍。']],
[['请依次点选初始化阶段。',['建视图并绑定','上报逐层规格','申请原始存储','结合预算规划块数'],[1,3,2,0],'逐层规格和可用内存确定计划，原始内存分配完成后才能创建视图并绑定。'],
['V2 下跟到上游 init_kv_cache，下一步要查 Ascend 的哪个分配入口？',['allocate_kv_cache_main','KVCacheManager.free','QKVParallelLinear'],0,'patch_v2/patch_attn_utils.py 替换了入口。实际分配和改形逻辑在 worker/v2/attn_utils.py。'],
['相邻两层的 Attention 不小心用了相同 prefix，会怎样？',['自动省一半内存','自动变成共享前缀','层名登记冲突'],2,'prefix 对应静态上下文中的唯一层名。显式共享有专门的语义和配置。']],
[['请求 A 的块表 [7,2]，块长 128，p=127。写槽是多少？',1023,'逻辑页 0 查到物理块 7，块内偏移 127。7 × 128 + 127 = 1023。'],
['再往前走一步，p=128，写槽是多少？',256,'换到逻辑页 1，查到物理块 2。2 × 128 + 0 = 256。不能给上一槽简单加一。'],
['本轮只写一个槽，怎样告诉页式读取算子前面 128 行在哪里？',['只传 slot_mapping','按请求传块表和有效长度，并遵守因果边界','把物理块号从小到大排序'],1,'槽号管本轮写入，块表保留逻辑页序，长度和掩码限定可见范围。']],
[['首次 prefill 没有旧前缀，FIA 直接读本轮 K/V。可以省掉写缓存吗？',['可以，首次永远不写','只写 Q','后续还要 decode，就要保留本轮 K/V'],2,'本轮读来源和下一轮需要保留的状态是两个问题。'],
['历史 V 为 1、3，当前 V 为 2，分数全为 0。漏读当前值也输出 2。把当前值改为 8，正确输出是多少？',4,'正确输出是 (1+3+8)÷3 = 4。漏读仍得 2，可以打破巧合。'],
['单请求通过，交换长短请求的顺序后才错。优先查什么？',['批内请求行、块表、槽号和有效长度的对应关系','增大词表','只比较最终生成的句子'],0,'同一 token 在输入、位置和元数据中的排列必须一致。固定输入，定位首次偏离的层和位置。']]
];
const $=id=>document.getElementById(id),nums='一二三四五六',key='jiangfan.kv.tour.v1';
let c=0,q=0,done=Array(18).fill(false),pick=[],saved=true,mobile=matchMedia('(max-width:700px)');
try{let x=JSON.parse(localStorage.getItem(key));if(Array.isArray(x)&&x.length===18)done=x.map(Boolean)}catch{saved=false}
const score=i=>done.slice(i*3,i*3+3).filter(Boolean).length,total=()=>done.filter(Boolean).length;
function save(){try{localStorage.setItem(key,JSON.stringify(done))}catch{saved=false}}
function counts(){document.querySelectorAll('.count').forEach(e=>e.textContent=labs.filter((a,i)=>score(i)===3).length+'/6')}
function pop(t,b){$('dt').textContent=t;$('body').innerHTML=b;if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0}
function closeDialog(){$('dialog').close()}
function guide(){pop('行前须知',`<h3>你要接手一个新模型</h3><p>新模型「江帆」是教学设定。它沿用 Qwen3-8B 的注意力，只多一道当前输出门。沿江经过六站，完成从看懂 forward 到在昇腾上核对缓存读写的练习。</p><ol><li>初次接触先点「新手读模型」，从结构推导块长、分组和页数，再开始六站闯关。已经在接模型，可以直接跳到第三、四站。排查精度问题可先看第五、六站。</li><li>每站先操作实验，再答三题。点题号能切换题目，答错可重试。答完一站得一枚印。题目使用题干中的固定参数。</li><li>随时打开源码手册。正文、计算与题目均可离线使用，源码链接需要网络。进度保存在当前浏览器允许的本地存储中。</li></ol><p class="small">版本为 vLLM 0.30.0 和 vLLM-Ascend 0.30.0.post2。主线是 Model Runner V2 的普通 GQA。网页交互为教学模拟，未连接 NPU。</p><button class="primary next" onclick="resume()">启程 →</button>`)}
function journal(){
pop(total()===18?'六印齐全 · 渡江完成':'行旅印谱',`<p>已答对 ${total()} / 18 题。点击印章可直接回到该站。</p><div class="stamps">${labs.map(([t,l,,,mark],i)=>`<button onclick="go(${i})"><span class="stamp ${score(i)==3?'':'faded'}">${mark}</span><small>${t} · ${score(i)}/3</small>${l}</button>`).join('')}</div>`+(total()==18?'<h3>把这三问带回你的模型</h3><ol><li>下一步读取哪些历史张量，每层每页需多少字节？</li><li>现有规格和后端是否能表示这些状态，在哪个函数分配并绑定？</li><li>跨页、换批、共享前缀时，读回值能否和逐步重算对齐？</li></ol>':'')+`<div class="line"><button class="ghost" onclick="resetAsk()">重置进度</button><button class="primary" onclick="${total()==18?'book(7)':'resume()'}">${total()==18?'查看真机验收清单':'继续闯关'} →</button></div><p class="small">${saved?'进度只保存在本机当前浏览器中。':'当前环境无法保存进度，关闭页面后会丢失。'}</p>`)
}
function resetAsk(){pop('重置进度',`<p>将清除本教程的答题记录与印章。</p><div class="line next"><button onclick="journal()">保留记录</button><button class="primary" onclick="done.fill(false);save();home()">确认重置</button></div>`)}
function resume(){if(total()==18)journal();else go(Math.floor(done.indexOf(false)/3))}
function home(){
closeDialog();$('course').hidden=true;$('home').hidden=false;window.scrollTo(0,0);counts();let m=mobile.matches;
if(!$('paint').firstChild||$('paint').dataset.mode!==String(m)){$('paint').innerHTML=landscape(m);$('paint').dataset.mode=m}
let pts=m?[[24,49],[72,52],[28,63],[73,68],[25,80],[71,86]]:[[15,72],[34,63],[49,80],[64,52],[79,68],[89,31]];
let d='M'+pts.map(e=>e.join(' ')).join(' L');
if(!m)d='M15 72 Q22 54 34 63 C44 65 38 83 49 80 S54 52 64 52 S72 71 79 68 Q93 61 89 31';
let next=Math.floor(done.indexOf(false)/3);
$('pins').innerHTML=`<svg id="trail" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="#684825" opacity=".62" stroke-width="4" vector-effect="non-scaling-stroke"/><path d="${d}" fill="none" stroke="#ffe4a1" stroke-width="2.5" stroke-dasharray="5 6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`+labs.map(([t,l],i)=>`<button class="pin ${i==next?'here':score(i)==3?'done':''}" style="left:${pts[i][0]}%;top:${pts[i][1]}%" onclick="go(${i})"><span><b>${score(i)==3?'✓':nums[i]}</b>${t}</span><i></i><em>${l}</em></button>`).join('');
$('start').textContent=total()==18?'查看印谱 →':total()?'继续闯关 →':'沿江启程 →'
}
mobile.addEventListener('change',()=>{if(!$('home').hidden)home()})
function go(i,j=-1){
closeDialog();$('plan').hidden=true;$('ordinary').hidden=false;$('lesson').hidden=false;c=i;q=j<0?Math.max(0,done.slice(i*3,i*3+3).indexOf(false)):j;
$('home').hidden=true;$('course').hidden=false;window.scrollTo(0,0);
let [name,label,title,desc]=labs[i];
$('lesson').innerHTML=`<div class="eyebrow">第${nums[i]}站　${name}　/　${label}</div><h2>${title}</h2><p class="lead">${desc}</p>`;
lab();quiz(q)
}
function rail(){counts();$('rail').innerHTML=`<button onclick="planner(step)" class="pref ${c===-1?'active':''}"><span>序 </span>读模型</button>`+labs.map((a,i)=>`<button onclick="go(${i})" class="${i===c?'active':score(i)==3?'done':''}"><span>${score(i)==3?'✓':nums[i]} </span>${a[0]}</button>`).join('')}
function quiz(j){
q=j;pick=[];rail();let [title,opt,ans,why]=questions[c][q],num=typeof opt=='number',order=Array.isArray(ans),ok=done[c*3+q];
let a=`<div class="line"><h3 style="margin:0">随堂闯关</h3><div class="qnum">${[0,1,2].map(k=>`<button aria-label="第${k+1}题" onclick="quiz(${k})" class="${k===q?'on':done[c*3+k]?'good':''}">${done[c*3+k]?'✓':k+1}</button>`).join('')}</div></div><p class="ask">${q+1}. ${title}</p>`;
if(num)a+=`<form class="row" onsubmit="event.preventDefault();judge(+$('answer').value)"><input id="answer" required type="number" placeholder="填整数" aria-label="填写答案" min="0" ${ok?'value="'+opt+'" disabled':''}><button class="on" ${ok?'disabled':''}>核对</button></form>`;
else a+='<div class="opts">'+opt.map((x,i)=>`<button id="o${i}" class="${ok&&(order||i===ans)?'good':''}" ${ok?'disabled':''} onclick="judge(${i})"><b>${ok&&order?ans.indexOf(i)+1:'ABCD'[i]}</b>　${x}</button>`).join('')+'</div>';
if(order&&!ok)a+='<div class="line"><small id="order">按先后顺序点击</small><button class="ghost" onclick="quiz(q)">重新排</button></div>';
$('quiz').innerHTML=a+'<div id="msg" class="feedback" role="status"></div><div id="next" class="line next"></div>';
if(ok)right();else $('next').innerHTML=`<button class="ghost" onclick="hint()">看提示</button><button onclick="book(${c===4&&q===2?5:labs[c][6][0]})">翻手册</button>`
}
function hint(){
let msg=$('msg');msg.className='feedback note';msg.textContent=['留意下一个 Q 用到的历史张量和分组。切换左侧推理阶段，采样与输入相差一步。','先求本卡头数。每行大小乘 128 得一页，尾页也算整页。','区分当前输出和跨步状态。分别计算本地头数，压缩状态只计算实际存储的分量。','先知道需要多少，再申请内存。查手册第 4 节的补丁入口和层名绑定。','先做整除与取余，再用逻辑页号查表。页的物理顺序可能相反。','分别检查这次写入和下次读取。均匀权重下求和再除以实际读取个数。'][c]
}
function judge(i){
if(done[c*3+q])return;
let [,opt,ans,why]=questions[c][q],num=typeof opt==='number',order=Array.isArray(ans),ok;
if(order){
if(pick.includes(i))return;pick.push(i);$('o'+i).className='on';$('o'+i).disabled=true;$('order').textContent=pick.map(k=>'ABCD'[k]).join(' → ');if(pick.length<4)return;ok=pick.join()==ans.join()
}else ok=num?i===opt:i===ans;
if(ok){done[c*3+q]=true;save();quiz(q);return}
if(!num&&!order)$('o'+i).className='bad';
$('msg').className='feedback bad';$('msg').innerHTML='<b>再试一次</b>'+(num?ans:why);
if(num)$('answer').select()
}
function right(){
let [,opt,ans,why]=questions[c][q];$('msg').className='feedback good';$('msg').innerHTML='<b>答对了</b>'+(typeof opt==='number'?ans:why);
let complete=score(c)===3,k=done.slice(c*3,c*3+3).indexOf(false);
$('next').innerHTML=complete?`<span class="stamp">${labs[c][4]} · 已通关</span><button class="primary" onclick="${total()===18?'journal()':c<5?'go(c+1)':'resume()'}">${total()===18?'收齐六印':c<5?'下一站':'继续闯关'} →</button><p class="small wide">${labs[c][5]}</p>`:`<button class="primary wide" onclick="quiz(${k})">下一题 →</button>`
}
home()
