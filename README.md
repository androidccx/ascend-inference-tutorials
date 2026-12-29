# 一页千帆 · 昇腾推理入门

从一次聊天请求出发，跟着 DeepSeek-V4.1-Flash 读模型、查源码、算缓存，再看 vLLM 和 vLLM-Ascend 怎样让模型在昇腾上运行。

**[在线学习](https://androidccx.github.io/ascend-inference-tutorials/)**　·　**[下载离线学习包 ZIP](https://androidccx.github.io/ascend-inference-tutorials/ascend-inference-series.zip)**

- **在线学**　用手机或电脑打开首页，点江图上的方向，或直接搜索 `KV Cache`、`DP` 等关键词。
- **离线学**　下载上面的学习包，完整解压到一个文件夹，用浏览器打开最外层的 `index.html`。保留子目录，跨章节链接才能正常跳转。要更新时，从本地首页右上角进入「在线版」，再点「下载离线包」。

两个版本包含相同的讲义、动画、检索和练习。无需安装推理框架或准备 NPU。查看外部源码和论文需联网。GitHub 的「Code → Download ZIP」下载的是项目源码，直接学习请使用上方的离线学习包。

## 第一次学，从哪里开始

七个方向的 50 个基础原理都配有箭头流程。23 个系列的 109 讲和合同案例的 7 步也可以从第一段原理接着看流程。试试 [MegaGate 如何选出 6 位专家](https://androidccx.github.io/ascend-inference-tutorials/deepseek-v41-moe.html#megagate)，把 256 行改为 1 行，再切换 EPLB，分别观察打分表的大小和专家所在的卡。

从首页进入 **01 请求入门**，先点「先看基础原理」里的[预填充与解码](https://androidccx.github.io/ascend-inference-tutorials/directory-start.html#base-home)。七个方向共有 50 个原理入口，每项都能播放四步动画。点片段可以单看一步，拖动进度条就能回看。原理目录复用讲义中的 39 段动画，另有 11 段新动画。

可以顺着一个问题往下学。比如[专家怎样挑出来](https://androidccx.github.io/ascend-inference-tutorials/directory-model.html#base-selectpath)，接着看[两张卡如何交换数据](https://androidccx.github.io/ascend-inference-tutorials/directory-parallel.html#base-alltoall)和[结果如何回到原来的行](https://androidccx.github.io/ascend-inference-tutorials/directory-parallel.html#base-dpslots)。想了解投机解码，可以先看[猜错一格为什么丢掉后续草稿](https://androidccx.github.io/ascend-inference-tutorials/directory-model.html#base-dspark)，再看[随机采样如何校正概率](https://androidccx.github.io/ascend-inference-tutorials/directory-model.html#base-reject)。

读完请求入门的原理，点击「测量首字延迟 TTFT」。试着给四次输出标上到达时间。如果它们分别在发送后的第 80、100、120 和 140 毫秒到达，每次只收到一个 token，开头等了 80 毫秒，后面三个间隔平均是 20 毫秒。接下来再去查谁在排队、谁在计算、谁选出了下一个词。

每讲先解释原理和用途，再用例子推演。源码默认折叠，读懂例子后可以逐段展开，也可以在页首一次展开本系列的源码。每个方向的目录都标出了初读路线。读完一讲，沿「初读」链接继续。第一遍共 38 讲，每个方向读完后，回目录试着讲解一个新例子，展开核对思路，再选做练习或阅读进阶内容。完整资料共 23 个系列、109 讲、67 段动画和 109 道目录练习。模型内部另有 Qwen3-8B 缓存加练，共 18 题。

学完基础，打开 [一份合同，七步看懂推理](https://androidccx.github.io/ascend-inference-tutorials/deepseek-v41-inference.html)。跟着同一个问题读长文、分发专家任务、选择下一字，再亲手改变 [投机解码的送验长度](https://androidccx.github.io/ascend-inference-tutorials/deepseek-v41-inference.html#draftLab)。最后把草稿连续通过数、与目标模型的一致性、合同答对率和生成时间分开核对。合同和时间数字均为教学假设。七个方向的练习区各有一道不计分的案例推演，可以先判断再展开核对。离线时在首页七个方向下方进入，也可以从各系列第一讲末尾的「接着想」进入。

想弄懂 DP 空跑，可以从 [DP1 没有本地请求，为什么还要进入前向](https://androidccx.github.io/ascend-inference-tutorials/inference-dp.html#idle) 开始，动手切换 [占位行和真实行](https://androidccx.github.io/ascend-inference-tutorials/inference-dp.html#rows)，再看 [什么时候会拖慢推理](https://androidccx.github.io/ascend-inference-tutorials/inference-dp.html#idlecost)。离线阅读时，在「05 多卡分工」的 DP 目录中也能找到这三讲。

继续打开 [DP · Combine 怎样回到原位](https://androidccx.github.io/ascend-inference-tutorials/inference-dp.html#slots)，交换专家结果的到达顺序，看看两行输入如何各自取回结果。课程中的源码节选可回到公开仓库核对。手算数字和浏览器动画用于演示原理。

| 顺序 | 学习方向 | 读完能解决的问题 |
| --- | --- | --- |
| 01 | [请求入门](https://androidccx.github.io/ascend-inference-tutorials/directory-start.html) | 怎样用一条时间线区分开头等待和后续输出慢？调度器与采样器各做什么？ |
| 02 | [模型与框架](https://androidccx.github.io/ascend-inference-tutorials/directory-primer.html) | 拿到一份 `config.json`，怎样找到框架实际加载的模型类，画出一层的结构？ |
| 03 | [模型内部](https://androidccx.github.io/ascend-inference-tutorials/directory-model.html) | 在 `forward` 的哪一步读取前文、选出专家？换新模型时，怎样确定缓存块长、分组和页数？ |
| 04 | [昇腾执行](https://androidccx.github.io/ascend-inference-tutorials/directory-device.html) | 怎样追踪一个算子在 NPU 上的计算？算子融合、图捕获各省了什么？ |
| 05 | [多卡分工](https://androidccx.github.io/ascend-inference-tutorials/directory-parallel.html) | 怎样按层、矩阵或专家切分？两张卡各接一行输入，为什么会分到 5 份和 7 份专家任务？ |
| 06 | [池化学习](https://androidccx.github.io/ascend-inference-tutorials/directory-pooling.html) | 两次请求共享一份长文，能复用多少完整块？跨机读回比重算便宜吗？ |
| 07 | [架构对照](https://androidccx.github.io/ascend-inference-tutorials/directory-architecture.html) | 预填充与解码分离后要交接什么？比较 DeepInfra 与自建服务时，哪些结论有证据支持？ |

先观察一次请求，再读模型源码，就知道要追踪哪些输入和输出。看懂一张卡怎样算，再看多张卡怎样拆分、交换和合并。理解了缓存复用和传输开销，最后才能用同一批请求比较两套系统。

**想接入一个新模型**，可以分两次读框架。方向 02 先找到模型类和推理循环。学完方向 04，再沿「进阶选读」追到插件注册和算子替换。最后在方向 07 回到「列出昇腾适配项」「新模型适配步骤」和「独立分析一份配置」，试着为一份陌生配置列出要核对的源码、形状、缓存和测试。

每个系列的练习都放在所属方向的子目录。提交后可以看解析并跳回对应讲义。浏览器允许时，答题记录仅保存在当前标签页的会话中。

## 维护与构建

推送到 `main` 后，[发布工作流](.github/workflows/pages.yml) 会生成离线学习包，再把包内文件和 ZIP 一起发布到 GitHub Pages。在线版和离线版共用同一份内容。首次配置仓库时，在 Settings → Pages 的 Source 中选择 GitHub Actions。

使用 Python 3.10 或更高版本，在仓库根目录依次执行。构建只依赖标准库和仓库内的文件。

```powershell
# 先生成 Qwen3-8B 加练页，再生成七个方向、讲义和练习
python work/build.py
python work/build_series.py

# 检查文件与页内跳转，写出可直接分发的离线压缩包
python work/package_series.py
```

本地预览请打开 `outputs/index.html`，离线学习包位于 `outputs/ascend-inference-series.zip`。

- [路线和初读选讲](work/series/pathways.py) 控制首页、目录和讲末的衔接。
- [目录生成器](work/series/atlas.py) 汇总讲目、搜索词和练习入口。[系列生成器](work/build_series.py) 把正文、动画、源码和交互合成独立页面。
- [课程源文件](work/series/) 按主题存放。构建 Qwen3-8B 加练页时还会读取 [KV 核算工具](outputs/kv_probe.py)，请保留这个文件。

已安装 Python Playwright 和 Microsoft Edge 的环境可以运行下列浏览器测试。

```powershell
# 验证合同案例的 60 种选择组合和跨系列跳转
python work/verify_journey.py
# 断网检查各方向的原理菜单、分步动画、手机布局和返回入口
python work/verify_foundations.py
# 检查每一讲的流程和 MegaGate 的输入与分发
python work/verify_flows.py
# 验证首页、目录、检索和手机布局
python work/verify_atlas.py
# 模拟解压后断网阅读，逐讲检查初读路线和返回入口
python work/verify_package.py
# 模拟 GitHub Pages 项目路径，实际下载 ZIP 并断网核对两个版本
python work/verify_delivery.py
# 验证交互、练习批改、动画和中文注释开关
python work/verify_series.py
python work/verify_films.py
python work/verify_notes.py
```

## 源码与资料

每篇讲义标有对应版本。源码节选保存在 [公开提交摘录](work/series/excerpts.json) 和 [发行版摘录](work/series/upstream_excerpts.json)。点击文件名可核对公开原文。讲解补充的中文注释可切换显示，标准 JSON 的字段说明放在代码块外。联网运行 `python work/verify_sources.py` 可以逐段核对两个摘录库。

主要材料来自 [vLLM](https://github.com/vllm-project/vllm)、[vLLM-Ascend](https://github.com/vllm-project/vllm-ascend)、DeepInfra 文档及相关公开组件。架构对照区分托管服务的可观察行为与公开代码的实现范围。相关许可与声明见 [third-party](third-party/)。互动讲解风格参考 [DeepSeek 教程](https://elvisqy.github.io/deepseek_tutorials/deepseek-v41-flash-game/)。
