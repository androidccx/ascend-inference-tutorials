"""接入与执行系列的读取清单。行号以固定提交为准，讲解只写在注释表里。"""
from .execution_sources import add_sections
# 左端编号用于精确截取源文件，讲解也用源文件行号，便于对照编辑器。
plugins = 'vllm/plugins/__init__.py'
platforms = 'vllm/platforms/__init__.py'
asc = 'vllm_ascend/__init__.py'
platform = 'vllm_ascend/platform.py'
wrap = 'vllm/v1/worker/worker_base.py'
worker = 'vllm_ascend/worker/worker.py'
uni = 'vllm/v1/executor/uniproc_executor.py'
core = 'vllm/v1/engine/core.py'
ops = 'vllm/model_executor/custom_op.py'
utils = 'vllm_ascend/utils.py'
model = 'vllm_ascend/models/deepseek_v41/model.py'
bridge_sources = {}

def section(key, repo, path, start, end, comments):
    assert key not in bridge_sources and all(start <= i <= end for i in comments)
    bridge_sources[key] = (repo, path, start, end, {i-start+1: note for i, note in comments.items()})

add_sections(section)

section('advertise','a','setup.py',506,513,{
    506:'安装包把下列名称写入 Python 能查询的元数据。这里还没有创建 NPU 对象。',
    507:'组名说明用途。等号左边是插件名，右边是模块名和入口函数名。',
    508:'通用组可以挂多个函数。连接器、加载器和模型登记各占一个名字。',
    512:'要找昇腾版的模型类，沿 ascend_model 继续往下看。'})
section('commandentry','v','pyproject.toml',42,43,{
    42:'安装 vLLM 后，下面的名字会变成一个可以在终端运行的命令。',
    43:'输入 vllm 就会调用 main 模块的 main 函数，serve 是交给它的子命令。'})
section('parserplugins','v','vllm/engine/arg_utils.py',3442,3451,{
    3443:'这里正在为命令行添加参数。parser 负责识别用户传入的选项。',
    3449:'在读取具体请求之前就加载通用插件。插件可以让参数解析器认识新的选项。',
    3450:'是否添加通用引擎参数由这个条件决定，前面的插件加载并不受它控制。'})
section('envplugins','v','vllm/envs.py',1268,1272,{
    1268:'读取名单时先判断环境里有没有设置这个变量。',
    1269:'没设置才返回 None，后面就不按名字过滤本讲的两个组。',
    1271:'已设置时只按英文逗号切分。空字符串会变成只有一个空名字的列表。'})
section('enginesetup','v','vllm/entrypoints/launchers/api_server/entry.py',82,82,{
    82:'服务端用启动参数创建引擎配置，之后的平台检查和 Worker 选择都依赖这份配置。'})
section('filterplugins','v',plugins,44,51,{
    44:'未设置时为 None。若设置，则取出允许加载的插件名列表。',
    45:'这是 HTTP 端点组的特殊规则，本讲的两个组都会继续往下走。',
    49:'只枚举当前 Python 环境中属于指定组的入口。',
    50:'没有名单就保留全部。给了名单，入口名必须在里面。'})
section('loadentry','v',plugins,81,89,{
    81:'这里遍历的已经是按组和允许名单筛选后的入口。日志里能发现的名字可能更多。',
    86:'按入口指向的路径导入对象。对 ascend 来说，得到的是 register 函数。',
    87:'先把函数存下来，调用它的时机由插件组决定。',
    88:'导入失败会记下异常。发现入口后还要检查这里是否成功。'})
section('ascpath','a',asc,72,75,{
    72:'入口被调用后，要告诉 vLLM 应该使用哪个平台类。',
    75:'返回完整的类路径字符串。这一行没有检查驱动或分配显存。'})
section('probepf','v',platforms,254,263,{
    254:'拿到平台组的外部入口函数。内置平台的探测函数另有一张表。',
    258:'把内置与外部的候选放在一起，逐个调用。',
    261:'到这里才执行入口函数。昇腾入口返回 NPUPlatform 的完整路径。',
    262:'返回 None 表示不参与选择。其他结果先记下插件名，稍后判断冲突。'})
section('choosepf','v',platforms,273,282,{
    273:'取交集，只数激活的外部平台。通用组的四个函数不在这里计数。',
    275:'两个外部平台同时激活时直接报错，不能靠安装先后决定。',
    280:'恰有一个外部平台时先选它。这里会再次调用入口取回类路径。'})
section('lazyplatform','v',platforms,319,325,{
    320:'第一次读取 current_platform 时，本进程还没有缓存的平台对象。',
    321:'先取得胜出平台的类路径，例如 vllm_ascend.platform.NPUPlatform。',
    322:'解析字符串得到类，最后一对括号才创建实例。',
    325:'以后再读取时复用这个平台对象。'})
section('pftype','a',platform,107,110,{
    107:'继承上游 Platform，框架便能通过同一组方法提问。',
    108:'OOT 表示实现来自 vLLM 主仓之外。它描述来源，设备类型由下面的 npu 表示。'})
section('generalentry','v',plugins,99,107,{
    100:'本进程已经执行过加载流程就返回。别把这个变量看成所有进程共用的开关。',
    104:'DEFAULT_PLUGINS_GROUP 在这里指 vllm.general_plugins。',
    106:'每个入选的函数都要执行。登记效果留在注册表中，不用比较返回值。'})
section('modelplug','a',asc,114,117,{
    115:'从 models 子包导入登记函数。这里的局部名字指向另一个模块。',
    117:'调用导入的函数，让它把架构名写入 vLLM 的 ModelRegistry。'})
section('modelput','v','vllm/model_executor/models/registry.py',1396,1396,{
    1396:'架构名是字典的键。同一个键再次赋值时，后登记的条目会覆盖之前的条目。'})
section('modelget','v','vllm/model_executor/model_loader/utils.py',387,392,{
    387:'从模型配置里拿到候选架构名列表。它与权重分片文件名无关。',
    389:'返回最终解析出的 Python 类和命中的架构名。调试时两者一起看。'})
section('earlyhook','v','vllm/engine/arg_utils.py',2420,2424,{
    2420:'调用当前平台提供的准备方法，允许它在配置创建前做适配。',
    2422:'平台已经给出设备类型。昇腾路径下传入的是 npu。',
    2424:'检查运行环境。能识别平台与能在设备上执行还隔着这些检查。'})
section('patchwhen','a',platform,403,407,{
    403:'这是 NPUPlatform 对上游准备方法的实现。',
    407:'显式传 True，选择影响本进程的平台补丁。'})
section('patchwhat','a',utils,981,985,{
    982:'为 True 时，导入负责平台级适配的补丁模块。',
    984:'Worker 初始化时调用 adapt_patch()，参数默认为 False，走这一支。'})
section('updatecfg','v','vllm/config/vllm.py',2407,2407,{
    2407:'self 是正在组装的 VllmConfig。平台会检查它，并可直接更新其中的字段。'})
section('updateworker','a',platform,653,653,{
    653:'在 NPUPlatform.check_and_update_config 内继续跟踪这个函数，观察 worker_cls 的变化。'})
section('chooseworker','a',platform,1166,1175,{
    1166:'取出并行配置。这里保存稍后要创建的 Worker 的类路径。',
    1167:'只处理自动选择。显式指定了类路径时，这一段不会替你改写。',
    1169:'Xlite 路径要同时满足功能已启用和硬件支持这两个条件。',
    1175:'本例关闭 Xlite，读取这款硬件的默认值。'})
section('hwdefault','a','vllm_ascend/device/hardware_profile.py',467,467,{
    467:'A3 配置在同文件第 510 行使用这个常量。此时仍然只是字符串。'})
section('newworker','v',wrap,358,362,{
    359:'读取刚才写好的类路径。配置里的字符串现在才要变成可调用的类。',
    360:'解析后 worker_class 指向 NPUWorker，下一段才会创建它。'})
section('makeworker','v',wrap,411,413,{
    411:'在构造期间让 Worker 能读到这份 vLLM 配置。',
    413:'把设备编号、并行配置等参数传给真正的实现，包装对象保存这个实例。'})
section('initorder','v',uni,59,65,{
    59:'先构造 Worker。插件在这个阶段登记自定义算子。',
    60:'随后绑定设备，准备运行模型的对象。',
    62:'弹性扩容有自己的加载流程。',
    65:'普通启动才走到这里，开始加载模型。'})
section('devicebind','a',worker,635,638,{
    635:'本地进程序号通过可见设备映射得到设备下标，两者未必相同。',
    636:'把类型和编号组合成设备，例如 npu:0。',
    638:'设置当前 NPU。此处的运行时错误应与入口发现失败分开排查。'})
section('makerunner','a',worker,748,750,{
    748:'本例是文本生成，前面的纯多模态编码器分支没有提前返回。',
    750:'把配置和设备传给 V2 运行器。它随后负责准备输入与执行模型。'})
section('exectask','v',uni,108,113,{
    108:'单进程执行器也用这套方法调用接口，此处无需跨机器发网络请求。',
    109:'方法名是 execute_model，下一行把本轮调度结果作为参数交出去。',
    111:'是否以 Future 的形式交回结果，取决于 non_block。'})
section('forwardtask','v',wrap,450,455,{
    453:'先处理多模态输入缓存。纯文本例子可以先略过这一步。',
    455:'self.worker 就是启动时创建的 NPUWorker，调度结果继续传给它。'})
section('parentstep','a','vllm_ascend/worker/v2/model_runner.py',871,880,{
    871:'NPUModelRunner 在这里复用父类 GPUModelRunner 的执行流程。设备已经在 Worker 中选好。',
    872:'这份调度结果说明本轮谁要算几个位置。',
    873:'有流水线前段时还要接收它交出的中间张量。',
    874:'样例执行和性能探测也能进入这条路径，调试时要区分真实请求。'})
section('modelcall','v','vllm/v1/worker/gpu/model_runner.py',2353,2355,{
    2353:'本例走普通即时执行。前面的整图、分段图和微批分支有各自的调用入口。',
    2355:'传入已经准备好的模型输入。self.model 指向加载好的模型对象。'})
section('takeout','v',core,716,718,{
    716:'拿到本轮结果。即使调度器已经安排了计算，也要等它真正完成。',
    717:'此路径若还没给出结果，就另行执行采样，选出要输出的词元。'})
section('updatestep','v',core,724,726,{
    724:'把本轮的计划与实际结果一起交回调度器。它才能更新请求进度，安排下一轮。'})
section('opinit','a',worker,265,275,{
    267:'这里没有传 True，导入的是 Worker 侧补丁。',
    273:'硬件具备对应能力才额外登记 ATB 扩展。',
    275:'注意缩进。这行在上面的条件之外，负责登记昇腾自定义算子。'})
section('opnames','a',utils,1176,1179,{
    1176:'先建立名字到实现类的映射。这段只截取表头三项。',
    1178:'普通版和带限幅版是两个键。后面还会按硬件调整映射。'})
section('opput','a',utils,1263,1264,{
    1263:'逐项读取本平台选定的名字和实现类。',
    1264:'把对应关系写到 vLLM 的外部算子注册表，供模型建层时查询。'})
section('opget','v',ops,120,123,{
    120:'op_name 来自要构造的类名。找不到外部实现时保留原类。',
    123:'找到同名项就选登记的类。此时只确定对象类型，还未执行设备算子。'})
section('opcache','v',ops,134,137,{
    134:'构造时选好本对象要走的前向方法，把这个方法保存下来。',
    137:'模型真正传入张量时，调用上面选好的方法。'})
section('opnative','v',ops,192,195,{
    192:'本次没有启用自定义算子时，流程会提前返回。',
    195:'此处选原生实现。是否编译这个实现还由 compile_native 决定。'})
section('opdispatch','v',ops,205,206,{
    205:'能走到这里，说明没有在前面提前返回。昇腾平台标为 OOT。',
    206:'返回绑定到当前对象的前向方法，调用它时才真正处理输入。'})
section('mlpbranch','a',model,241,250,{
    241:'有上限时选择带限幅的实现。即使值为 0，也与 None 不同。',
    244:'本次示例没有设置上限，构造普通 SiluAndMul。',
    247:'先算出门控和内容两部分，合在 gate_up 的末维。',
    248:'这一行才把实际张量交给前面选好的激活层。',
    249:'再将激活结果投影回模型的隐藏宽度。'})
section('npuswi','a','vllm_ascend/ops/activation.py',37,40,{
    37:'这是普通版对应的昇腾子类，继承 vLLM 的 SiluAndMul。',
    39:'调用 torch_npu 接口。末维前半做 SiLU，再与后半逐元素相乘。'})
section('npulimit','a','vllm_ascend/ops/activation.py',43,50,{
    43:'设置上限时，模型构造的是另一个类。',
    46:'先到设备适配层，再由它根据硬件决定怎样实现带限幅的计算。',
    48:'除了输入，还要携带上限和激活参数。'})
section('attquery','v','vllm/v1/attention/selector.py',229,239,{
    229:'通用选择器向平台提问，传下后端选项、注意力配置和头数。',
    234:'没有拿到可用的类路径就报错。',
    238:'用类路径找回实现类。这里只选实现，尚未拿 Q、K、V 做计算。'})
section('attmap','a','vllm_ascend/attention/backend_selector.py',330,335,{
    330:'三个开关按 MLA、稀疏、压缩的顺序组成键。前面的专用分支可能先返回。',
    332:'三个都关闭时，这张表对应普通 AscendAttentionBackend。',
    334:'启用 MLA 和压缩时，对应另一种实现。还需核对硬件、并行与缓存精度。'})
section('attv41','a',model,1020,1032,{
    1020:'V4.1 的这个注意力模块直接读自己的后端配置。',
    1025:'选到 FlashMLA，先准备对应的长程缓存，再验证配置并选计算实现。',
    1031:'另一条路径从并行适配函数取得实现类，同时改用相匹配的缓存层。'})
