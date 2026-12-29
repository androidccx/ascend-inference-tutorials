// 离线阅读时，只有点击源码链接才会访问外部网站。
const $=id=>document.getElementById(id), fmt=x=>x.toLocaleString('en-US'), seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
$('paint').innerHTML=landscape(false)
const base='https://github.com/vllm-project/vllm-ascend/blob/v0.30.0.post2/',a=base+'vllm_ascend/',d=a+'models/deepseek_v41/',m=d+'model.py#L',cc=d+'cache_config.py#L',test=base+'tests/ut/models/test_deepseek_v41_cache.py#L',v='https://github.com/vllm-project/vllm/blob/v0.30.0/vllm/v1/core/',att=a+'attention/dsa_v41.py#L',hook=a+'patch/platform/patch_kv_cache_utils.py#L'
const links={ringrow:base+'tests/deepseek_v41_utils.py#L220-L242',cfg:'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/main/config.json',plan:m+510,write:m+715,topk:att+567,guide:base+'docs/source/tutorials/models/DeepSeek-V4.1-Flash.md#L306',map:a+'models/layer/attention/layer.py#L33',state:d+'compressor.py#L36',slots:cc+149,test:test+274,alloc:cc+248,ring:v+'single_type_kv_cache_manager.py#L1193',null:v+'block_pool.py#L193',swa:m+625,layer:att+1455,spec:cc+42,hook:hook+392,dispatch:hook+614,worker:a+'worker/v2/attn_utils.py#L1540',bind:a+'patch/worker/patch_bind_kv_cache.py#L80',meta:att+1006,source:att+497,forward:att+613,isolate:test+305,draft:test+431}
Object.assign(links,{model:m+955,decoder:m+799,alloc1:a+'worker/model_runner_v1.py#L5030',view1:a+'worker/model_runner_v1.py#L5476'})
const upstream='https://github.com/vllm-project/vllm/blob/v0.30.0/vllm/'
Object.assign(links,{
 graphguide:base+'docs/source/tutorials/models/DeepSeek-V4.1-Flash.md#L399-L400',wrapper:a+'worker/model_runner_v1.py#L4546',gcheck:a+'compilation/acl_graph.py#L275-L282',
 gkeys:upstream+'v1/cudagraph_dispatcher.py#L235-L324',graphdoc:'https://docs.vllm.ai/projects/ascend/en/main/user_guide/feature_guide/graph_mode.html',
 rn:m+896,rncast:m+912,opreg:a+'utils.py#L819-L951',actcall:m+145,
 hw:'https://www.hiascend.com/en-sg/document/detail/en/CANNCommunityEdition/920/programug/Ascendcopdevg/docs/en/guide/programming_guide/advanced_programming/hardware_implementation/basic_architecture.md',
 movehw:'https://www.hiascend.com/zh/developer/techArticles/20240823-1',gapi:'https://www.hiascend.com/document/detail/zh/Pytorch/60RC2/apiref/apilist/ptaoplist_000466.html'
})
Object.assign(links,{
 registry:upstream+'model_executor/models/registry.py#L1126', qmodel:upstream+'model_executor/models/qwen3.py#L271',
 qload:upstream+'model_executor/models/qwen3.py#L337',qproj:upstream+'model_executor/models/qwen3.py#L105',
 vgroups:v+'kv_cache_utils.py#L2252',vpool:v+'kv_cache_utils.py#L1648',specbase:upstream+'model_executor/layers/attention/attention.py#L604',
 backend:a+'platform.py#L248',ameta:a+'attention/attention_v1.py#L326',acall:a+'attention/attention_v1.py#L1271',
 factory:m+236,mix:m+300,epgroup:m+168,dispatchMoE:a+'ops/fused_moe/moe_comm_method.py#L159',
 epguide:base+'docs/source/tutorials/models/DeepSeek-V4.1-Flash.md#L299',
 stats:a+'distributed/eplb/eplb_state.py#L340',move:a+'distributed/eplb/eplb_state.py#L470',
 policy:base+'docs/source/user_guide/feature_guide/expert_parallelism_load_balancer.md#L36',
 ppbase:upstream+'model_executor/models/utils.py#L875',ppref:upstream+'model_executor/models/llama.py#L420',
 ppforward:m+1505,targets:m+1556,storeDraft:d+'dspark.py#L295',proposer:a+'spec_decode/dspark_proposer.py#L24',
 bonus:upstream+'v1/sample/rejection_sampler.py#L747'
})
document.querySelectorAll('[data-src]').forEach(el=>{el.href=links[el.dataset.src];el.target='_blank';el.rel='noopener noreferrer'})
// 读者可以先看原理和例子。只切换包含代码的折叠框，不干扰其他提示和练习。
const sourceFolds=Array.from(document.querySelectorAll('main details')).filter(panel=>{
 if(panel.querySelector('.excerpt'))return true
 // 手写示例以讲解注释开头，普通配置表仍保留原来的展开状态。
 return Array.from(panel.querySelectorAll('pre')).some(p=>/^(#|\/\/)/.test(p.textContent))
})
const sourceSwitch=$('sourceSwitch')
function updateSourceSwitch(){
 const allOpen=sourceFolds.every(f=>f.open)
 sourceSwitch.textContent=allOpen?'收起本系列源码':'展开本系列源码'
 sourceSwitch.setAttribute('aria-expanded',String(allOpen))
}
sourceSwitch.hidden=!sourceFolds.length
sourceSwitch.onclick=()=>{
 const expand=!sourceFolds.every(f=>f.open)
 sourceFolds.forEach(f=>f.open=expand)
 updateSourceSwitch()
}
sourceFolds.forEach(f=>f.addEventListener('toggle',updateSourceSwitch))
updateSourceSwitch()
// 源码默认带讲解。只隐藏本讲义添加的行，保留上游注释和可复制的原始缩进。
document.querySelectorAll('.excerpt').forEach(box=>{
 const notes=box.querySelectorAll('.guide-note')
 if(!notes.length)return
 const label=box.querySelector('small')
 const button=document.createElement('button')
 button.type='button'
 button.className='noteToggle'
 function toggle(visible){
  notes.forEach(note=>note.hidden=!visible)
  button.textContent=visible?'隐藏讲解注释':'显示讲解注释'
  button.setAttribute('aria-expanded',String(visible))
 }
 button.onclick=()=>toggle(notes[0].hidden)
 toggle(true)
 label.after(button)
})
// 当前章节在页首目录中高亮。小屏幕上仅移动目录本身，避免页面跳动。
const chapters=Array.from(document.querySelectorAll('article')),navs=document.querySelectorAll('nav a')
function markChapter(){
 const now=chapters.filter(x=>x.getBoundingClientRect().top<120).at(-1)
 navs.forEach(n=>{
 const active=!!now&&n.hash==='#'+now.id
 if(active&&!n.classList.contains('active'))n.parentElement.scrollLeft=n.offsetLeft-n.parentElement.offsetLeft-12
 n.classList.toggle('active',active)
 })
}
window.addEventListener('scroll',markChapter,{passive:true});markChapter()
