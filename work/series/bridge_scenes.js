// @scene bridge
bridge(n){
 // 上下两条线代表两种职责。分组显示，避免画成先注册平台再注册模型的固定顺序。
 const left=['安装包','vLLM','平台组','通用组'][n]
 const paths=['M97 102C118 102 104 64 137 64','M97 102C118 102 104 139 137 139']
 return plate(['环境中留下了哪些名字？','分别按组查入口','平台分支 · register()','通用分支 · register_model()'][n],
  card(54,102,82,left,teal,48)+many(2,i=>{
   const y=64+75*i,on=n<2||i===n-2
   const out=(n<2?['平台组','通用组']:['NPUPlatform','模型注册表'])[i]
   return line(paths[i],on?teal:gray)+(on?fly(paths[i],.01,.43):'')+
    card(195,y,120,i?'ascend_model':'ascend',on?gold:gray,37,14)+
    line('M255 '+y+'h25',on?teal:gray)+(on?fly('M255 '+y+'h25',.4,.68):'')+
    grow(on?.47:0,on?.82:.05,336,y,card(336,y,110,out,on?teal:gray,37,14))
  }),['这里画出本讲关注的两个入口','每组各有自己的入口列表','确定在哪类设备上运行','确定按哪个类来构造模型'][n])
},
// @scene activate
activate(n){
 // 每个画面只转一步，保留返回值的类型，区别函数对象和调用结果。
 const [action,before,after,kind,foot]=[
  ['plugin.load()','ascend','register','入口函数','找到函数，还没有调用它'],
  ['register()','register','…NPUPlatform','类路径字符串','返回文本，等待选择与解析'],
  ['resolve_obj_by_qualname(路径)','类路径字符串','NPUPlatform','类','拿到类，下一步才能创建实例'],
  ['NPUPlatform()','NPUPlatform','current_platform','当前平台实例','读取 device_type 得到 npu']
 ][n]
 const route='M151 101H247'
 return plate('第 '+(n+1)+' 步　/　'+action,
  ink(82,57,'输入',14,ink2)+ink(319,57,kind,14,ink2)+
  card(82,101,138,before,ivory,45,15)+line(route,teal)+fly(route,.02,.65)+
  grow(.37,.78,319,101,card(319,101,144,after,teal,45,14))+
  many(4,i=>rect(139+32*i,151,26,5,i<=n?teal:gray,2)),foot)
},
// @scene modelkey
modelkey(n){
 // 键保持不动。只有写入新条目后，查表得到的模块才会改变。
 const old=n<2
 const title=['初始注册表','收到同名登记','按原来的键写入','加载时查表'][n]
 const target=old?'vllm.models':'vllm_ascend.models'
 const route=n===1?'M314 137V104':n===2?'M294 142V104':'M137 88H207'
 return plate(title+'　/　模块路径只显示前缀',
  card(200,47,264,'DeepseekV41ForCausalLM',ivory,29,15)+
  card(75,88,122,'架构名',soft,34,15)+line('M136 88H207',teal)+
  (n===1?card(292,151,194,'vllm_ascend.models',gold,28,15):'')+
  line(route,teal)+fly(route,.04,.59)+
  grow(n===1?0:.35,n===1?.07:.76,294,88,card(294,88,176,target,old?teal:gold,34,15))+
  (n===1?ink(94,151,'新条目待写入',14,ink2):show(.63,ink(200,151,['内置实现','', '同名条目已更新','解析到 vl_model.py 中的类'][n],15))),
  ['记住键与值分别是什么','通用组提供新的类路径','变的是实现，架构名保持不变','查表之后才轮到构造模型'][n])
},
// @scene prepareworker
prepareworker(n){
 const [title,from,action,to,note,foot]=[
  ['框架组装配置','VllmConfig','交给平台','检查配置','worker_cls = auto','还没有创建执行对象'],
  ['平台写回配置','A3 常规分支','写入','worker_cls','…worker.worker.NPUWorker','写入完整的类路径'],
  ['包装层创建对象','包装层','解析并创建','NPUWorker','self.worker 已就位','初始化时还会登记昇腾算子'],
  ['初始化设备','NPUWorker','设置设备','npu:0','torch.npu.set_device','接下来构造 NPUModelRunner']
 ][n]
 const route='M132 90H268'
 return plate(title,card(72,90,119,from,n===1||n===3?gold:teal,41,15)+
  ink(200,60,action,14,ink2)+line(route,teal)+fly(route,.02,.63)+
  grow(.3,.72,328,90,card(328,90,119,to,n===1?teal:gold,41,15))+
  grow(.52,.86,200,143,card(200,143,284,note,ivory,32,15)),foot)
},
// @scene requesttrip
requesttrip(n){
 // 沿同一张图走一圈。前三段交接计划或输入，最后一段展示采样得到的新编号。
 const stops=[[86,57,'调度器'],[314,57,'执行器'],[314,146,'Worker / Runner'],[86,146,'模型与采样']]
 const routes=['M159 57H241','M314 74V129','M241 146H159','M86 129V74']
 const foot=['安排 1 个位置，尚未生成新编号','执行器经包装层调用 Worker','运行器根据计划和状态准备输入','用结果更新请求，下一轮可输入 17']
 return plate('EngineCore.step　/　一次解码',
  many(4,i=>line(routes[i],i===n?red:gray,i===n?3:2))+
  many(4,i=>{
   const [x,y,msg]=stops[i],active=i===(n+1)%4
   return rect(x-71,y-16,142,32,i===n?teal:ivory)+
    (active?grow(.56,.88,x,y,rect(x-71,y-16,142,32,gold)):'')+
    ink(x,y,msg,15,i===n?ivory:dark)
  })+ink(200,102,['安排工作','交给执行层','本轮输入','新词元'][n],14,ink2)+
  fly(routes[n],.01,.8,['计划','计划','42','17'][n],red,44),foot[n])
},
// @scene oproute
oproute(n){
 if(n<3){
  const steps=[
   ['登记类名',['Worker','登记表','昇腾子类','启动时','SiluAndMul','Ascend 实现'],'准备好对应关系'],
   ['创建激活层',['普通分支','查登记表','昇腾对象','建层时','__new__','实际类型'],'得到 AscendSiluAndMul 实例'],
   ['选择前向方法',['已启用','外部平台','保存方法','enabled','OOT','forward_oot'],'随后调用对象时复用这个方法']
  ]
  return lane(...steps[n])
 }
 // 四列拆成两半。每列门控经过 SiLU 后乘以内容半区的同一列。
 return plate('npu_swiglu　/　最后一维 4 → 2',
  ink(98,48,'门控',14,ink2)+ink(302,48,'内容',14,ink2)+
  many(4,i=>card([65,131,269,335][i],77,53,['0','1','4','2'][i],i<2?soft:gold,31,16))+
  many(2,i=>{
   const y=118+i*33,p='M'+(65+i*66)+' 93V'+y+'H144',q='M'+(269+i*66)+' 93V'+y+'H256'
   const color=i?red:teal
   return show(i*.24,line(p,color)+line(q,color))+fly(p,i*.24,.42+i*.24,'',color)+fly(q,i*.24,.42+i*.24,'',color)+
    grow(.26+i*.24,.56+i*.24,200,y,card(200,y,114,i?'≈ 1.46':'0',color,27,15))
  }),'SiLU(0) × 4 和 SiLU(1) × 2')
},
// @scene troubleshoot
troubleshoot(n){
 // 只改变插件允许名单，按观察顺序标出第一个不符的结果。
 const rows=['入口存在','当前平台','模型模块','允许名单']
 const got=['两个都找到','NPUPlatform','vllm.models','只有 ascend']
 const route='M138 '+(52+34*n)+'H218'
 return plate('先找第一处与预期不同的值',
  many(4,i=>{
   const y=52+34*i
   return card(78,y,117,rows[i],i===n?gold:ivory,27,14)+
    line('M138 '+y+'H218',i<=n?teal:gray)+
    (i<=n?grow(i===n?.37:0,i===n?.79:.02,303,y,card(303,y,165,got[i],i<2?teal:red,27,14)):
     card(303,y,165,'待核对',gray,27,14))
  })+fly(route,.03,.61),
  ['名字存在，能否加载还未知','平台符合预期，继续查模型','期望前缀为 vllm_ascend','缺少通用入口 ascend_model'][n])
},
