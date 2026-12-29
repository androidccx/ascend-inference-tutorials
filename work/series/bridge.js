// 三个实验只模拟公开源码里的判断分支，不修改用户机器上的环境变量。
;(()=>{
 const presets=[null,'ascend','ascend_model','ascend,ascend_model','']
 const input=$('allowInput')
 const plugins=['ascend','ascend_model','ascend_kv_connector','ascend_model_loader','ascend_service_profiling']
 // 文字均来自本页预设。用户输入只用于匹配入口名，不拼进 HTML。
 function result(title,value,explain,ok=true){
  return '<div class="bridgeResult'+(ok?'':' pending')+'"><small>'+title+'</small><b>'+value+'</b>'+explain+'</div>'
 }
 function filterList(value){
  // 未设置对应 None；显式空字符串切分后只有一个空名字，无法匹配以上入口。
  const names=value===null?plugins:value.split(',')
  const accepted=plugins.filter(name=>names.includes(name))
  const platform=accepted.includes('ascend'),model=accepted.includes('ascend_model')
  const others=plugins.slice(2).filter(name=>accepted.includes(name))
  const hint=names.some(name=>name!==name.trim())?'有名字带了首尾空格，按原样比较就会漏选。':
   value===''?'空字符串会筛掉全部 5 个入口。想恢复默认行为，请点“未设置”。':
   value===null?'当前未设置名单，两个组都不筛选。':'两个组共用同一份名单，只有名字完全相同才会入选。'
  $('allowReport').innerHTML='<p><b>入选 '+accepted.length+' / 5</b>　'+hint+'</p><div class="bridgeGrid">'+
   result('平台组 · ascend',platform?'NPUPlatform':'未选入昇腾平台',platform?'入口返回平台类路径。':'继续判断内置平台候选。',platform)+
   result('通用组 · ascend_model',model?'模型登记入口入选':'保留内置条目',model?(platform?'本例解析到昇腾包装类。':'名单允许登记，仍需单独确认平台。'):'插件没有通过此入口覆盖 V4.1。',model)+
   '</div><small>其余入选的通用入口　'+(others.length?others.join('、'):'无')+'</small>'
 }
 choices('pluginPresets',0,i=>{
  input.value=presets[i]??''
  input.placeholder=i===0?'未设置，当前两个组均不筛选':'已设置为空字符串，没有入口入选'
  filterList(presets[i])
 })
 input.oninput=()=>{
  const value=input.value
  input.placeholder='已设置为空字符串，没有入口入选'
  $('pluginPresets').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',presets[Number(b.value)]===value))
  filterList(value)
 }
 // 构造类和选择前向方法是两个判断。即使类没有变，enabled 也可能改变最后调用的方法。
 let clamp=false,enabled=true
 function branch(){
  const cls='AscendSiluAndMul'+(clamp?'WithClamp':'')
  const method=enabled?'forward_oot':'forward_native'
  const target=clamp?'DeviceOperator.clipped_swiglu':'torch_npu.npu_swiglu'
  const next=enabled?'跟到 activation.py 第 '+(clamp?'46':'39')+' 行，检查传入的张量。':
   '在 custom_op.py 第 195 行提前返回，原生方法可能被编译。还要看输入设备才能判断在哪儿计算。'
  $('branchReport').innerHTML='<div class="bridgeGrid">'+
   result('① 构造的对象',cls,clamp?'保留限幅参数。':'使用普通版。')+
   result('② 绑定的方法',method,enabled?'当前平台来自外部插件。':'已在原生分支返回。',enabled)+
   '</div><p><b>下一步</b>　'+(enabled?'<code>'+target+'</code>。':'')+next+'</p>'
 }
 choices('limitCase',0,n=>{clamp=Boolean(n);branch()})
 choices('enabledCase',1,n=>{enabled=Boolean(n);branch()})
 // 从可观察到的现象出发，回到能确认或排除猜测的第一处源码。
 const cases=[
  ['查不到 ascend','当前解释器查询平台组，结果为空。','在启动服务的环境打印 sys.executable 和入口列表。先核对包是否安装在同一环境，再看加载错误。','discovery','查看入口查询脚本'],
  ['平台正确，模型仍来自 vllm.models','能找到两个入口，但 VLLM_PLUGINS 只有 ascend。','核对通用组的 ascend_model 是否被排除。在新进程复查实际类的模块名，再查有没有后续覆盖。','registry','试改插件名单'],
  ['实际 Worker 与默认值不同','传给平台前，worker_cls 已经是指定的类路径。','回到创建并行配置的位置，查清谁提供了路径。此时默认值 auto 的分支不会执行。','workers','追踪 worker_cls'],
  ['没有进入 npu_swiglu','即时执行中，普通激活层选中了 forward_native。','从 dispatch_forward 检查最终的 enabled。提前返回后，断点应放在原生方法，设备类型要另查。','dispatch','对照算子分支'],
  ['同一段文字续写不同','两次运行的输入编号一致，还没有比较采样前的分数。','先固定权重、位置和缓存状态，比较采样前的分数。若一致，检查采样设置与随机性。若有偏差，再逐层定位。','roundtrip','回顾一次解码']
 ]
 choices('symptomCase',0,n=>{
  const [title,fact,next,anchor,label]=cases[n]
  $('debugReport').innerHTML=result('当前观测',title,fact,false)+'<p><b>先查这里</b>　'+next+'</p><a href="#'+anchor+'">'+label+' →</a>'
 })
})()
