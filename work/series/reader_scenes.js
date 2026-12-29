// @scene reader
reader(n){
 return lookup(n,'模型目录　/　打开一份文件',['config.json','tokenizer.json','分片索引','权重分片'],['架构名','7　12　5','part-01','形状 × 精度'],['按架构名去搜注册表','文字 → 编号','权重名 → 文件名','分片里才有实际参数'])
},
// @scene fields
fields(n){
 if(!n)return lookup(1,'在配置里找文本主干',['architectures','text_config','vision_config','其他设置'],['','40 层 · 行宽 5120','',''],['','单独记录文本和视觉参数','',''])
 if(n===1)return plate('40 层，从 0 开始数',many(40,i=>{
  const x=47+34*(i%10),y=51+31*Math.floor(i/10)
  return grow(i*.016,i*.016+.25,x,y,card(x,y,30,'L'+i,i===26?red:i===39?teal:soft,25,12))
 }),'第 27 层是 L26，最后一层是 L39')
 if(n===2)return plate('投影能改变一行的宽度',strips(20,88,1,125,22,teal)+ink(81,134,'输入 5120',14)+line('M151 99H217')+fly('M151 99H217',.01,.52)+many(64,i=>grow(.2+i*.008,.42+i*.008,233+19*(i%8),46+14*Math.floor(i/8),rect(225+19*(i%8),41+14*Math.floor(i/8),16,11,i===0?red:teal,2)))+ink(183,75,'投影',14),'64 个查询头 × 每头 512 = 32,768')
 // 窗口右移一位在真实比例下太小。放大两端，保留中间 125 个位置的计数。
 return plate('128 个位置的局部窗口',card(48,101,50,'1',ivory,38)+card(110,101,50,'2',soft,38)+card(200,101,108,'3 … 127',soft,38)+card(290,101,50,'128',soft,38)+card(352,101,50,'129',ivory,38)+move(.02,.84,62,0,rect(16,75,306,52,'none',7,'stroke="'+teal+'" stroke-width="3"'))+show(.49,ink(48,148,'离开',14,red)+ink(352,148,'进入',14,teal))+ink(200,50,'两端放大，中间省略',14,ink2),'局部可见范围从 1–128 移到 2–129')
},
// @scene registry
registry(n){
 const data=[
 ['查同名的模型注册',['架构名','框架注册','插件注册','config.json','vLLM','Ascend'],'搜索 DeepseekV41ForCausalLM'],
 ['外层怎样把文本交出去？',['插件注册','包装类','语言模型','models','vl_model.py','model.py'],'追踪 language_model_cls'],
 ['定位到文本主干',['语言模型','model_cls','文本主干','外部入口','内部类型','forward'],'下一站是 DeepseekV41Model'],
 ['跟踪层与层之间的数据',['L25','L26','L27','上一层','当前层','下一层'],'位置和层间状态一起交给当前层']
 ]
 return lane(...data[n])
},
// @scene routeword
routeword(n){
 const ids=[7,12,5]
 if(n===0)return plate('把问题末尾三个位置编成编号',many(3,i=>card(83+i*117,57,86,'位置 '+(i+1),ivory)+line('M'+(83+i*117)+' 75v53')+fly('M'+(83+i*117)+' 76v50',.02+i*.13,.51+i*.13)+grow(.36+i*.13,.65+i*.13,83+i*117,143,card(83+i*117,143,54,ids[i],teal))),'示意编号　[7, 12, 5]')
 if(n===1)return plate('按编号查嵌入表',many(3,i=>{
  const y=58+43*i
  return card(59,y,54,ids[i],ivory)+line('M90 '+y+'H181')+fly('M90 '+y+'H181',.01+i*.16,.43+i*.16)+show(.28+i*.16,strips(188,y-12,1,182,24,teal),.62+i*.16)
 }),'取三行，每行 5,120 个数')
 if(n===2)return plate('三行经过多路残差通路',strips(16,75,3,84,15,teal)+strips(302,75,3,84,15,red)+many(3,i=>rect(127+i*10,45+i*9,112,92,[gold,soft,ivory][i],8))+ink(203,98,'L0 … L39')+ink(203,128,'R 路示意',14,teal)+many(3,i=>fly('M95 '+(82+i*20)+'H137',i*.08,.38+i*.08)+fly('M260 '+(82+i*20)+'H300',.48+i*.08,.83+i*.08)),'[3, 5120] → [3, R, 5120] → [3, 5120]')
 return plate('取末行，计算候选分数',strips(15,62,3,112,25,gray,2)+many(3,i=>{
  const y=58+i*44,path='M132 134Q165 134 200 '+y
  return line(path)+fly(path,.03,.49)+ink(221,y,['蓝','白','红'][i],15)+cue('stretch',.31,.84,rect(244,y-10,[124,79,43][i],20,i===0?teal:soft),244)
 }),'[1, V]　示意最高分对应“蓝”')
},
// @scene inside
inside(n){
 const captions=['从多路状态混出当前输入','末行能从哪些位置取信息？','从当前行分发到选中的专家','把更新写回多路状态']
 const names=[['通路 1','通路 2','通路 3'],['位置 1','位置 2','位置 3'],['专家 A','专家 B','专家 C'],['通路 1','通路 2','通路 3']][n]
 const from=n<2
 return plate(captions[n],many(3,i=>{
  const y=53+i*49,p=from?'M121 '+y+'Q185 '+y+' 257 102':'M143 102Q201 '+y+' 279 '+y
  const enabled=n!==2||i!==1
  return line(p,enabled?teal:gray, n===1?[4,1,2][i]:2)+card(from?69:331,y,98,names[i],enabled?ivory:gray,33,15)+(enabled?fly(p,i*.09,.68+i*.08):'')
 })+card(from?324:76,102,128,['混合与归一化','加权汇总','前馈输入','本次更新'][n],teal,50,15),['保留旧状态，取出一行','示意线宽表示注意力权重','这一行只走 A 与 C','每条通路保留旧信息并接收更新'][n])
},
// @scene matrix
matrix(n){
 const rows=[[1,2,3],[4,5,6]],weights=[[2,0,1],[0,1,2]],r=n>>1,c=n%2
 function grid(x,label,values,k){
  return ink(x+46,44,label,14,ink2)+many(2,i=>many(3,j=>card(x+13+33*j,77+i*34,28,values[i][j],i===k?teal:ivory,28,15)))
 }
 const mul=rows[r].map((v,j)=>v*weights[c][j]),sum=mul.reduce((a,b)=>a+b)
 return plate('选两行，对应相乘再相加',grid(16,'输入 X',rows,r)+grid(150,'权重 W',weights,c)+ink(339,44,'输出',14,ink2)+many(4,i=>{
  const x=320+(i%2)*39,y=77+(i>>1)*34
  return card(x,y,36,i<n?[5,8,14,17][i]:'',ivory,28)+
   (i===n?grow(.6,.96,x,y,card(x,y,36,sum,red,28)):'')
 })+many(3,j=>grow(.01+j*.14,.29+j*.14,76+j*123,152,card(76+j*123,152,109,rows[r][j]+' × '+weights[c][j]+' = '+mul[j],gold,29,14))),mul.join(' ＋ ')+' = '+sum)
},
// @scene pattern
pattern(n){
 if(n===3)return plate('位置从 1 开始　·　窗口宽 4',many(6,i=>card(50+60*i,109,47,i+1,i===0?gray:i===5?gold:teal,46)+(i===1?show(.48,card(110,109,47,2,gray,46)):''))+move(.02,.83,60,0,rect(78,78,244,62,'none',9,'stroke="'+red+'" stroke-width="2"'))+ink(200,53,'从第 5 个移到第 6 个位置',14),'当前可见 3、4、5、6')
 const sets=[4,2,1][n],cx=i=>200+(i-(sets-1)/2)*90
 return plate(['MHA　各用一套','GQA　组内共享','MQA　全部共享'][n],many(4,i=>{
  const x=65+i*90,p='M'+x+' 74L'+cx(Math.floor(i*sets/4))+' 128'
  return line(p,teal)+card(x,56,66,'Q'+(i+1),ivory)+fly(p,.05+i*.06,.72+i*.06)
 })+many(sets,i=>card(cx(i),145,74,'KV '+(i+1),teal)),'4 个查询头　/　'+sets+' 套 KV')
},
// @scene selectpath
selectpath(n){
 const labels=[['候选 A','候选 B','候选 C'],['选中 A','跳过 B','选中 C'],['4 × 0.75','跳过 B','8 × 0.25'],['A → 3','跳过 B','C → 2']][n]
 return plate(['比较三个候选','只留下两个路由专家','把输出乘上各自的权重','路由与共享两路相加'][n],many(3,i=>{
  const y=48+i*40,p='M91 92L146 '+y,enabled=!n||i!==1
  return line(p,enabled?teal:gray)+card(201,y,108,labels[i],enabled?soft:gray,30,14)+(enabled?fly(p,.04+i*.06,.6+i*.06):'')+
   (n>=2&&enabled?line('M256 '+y+'L304 92')+fly('M256 '+y+'L304 92',.41,.88):'')
 })+card(52,92,78,'路由器',teal,42,15)+card(345,92,87,['3 选 2','A、C','3 ＋ 2','合计 6'][n],n===3?red:gold,42,15)+card(201,161,108,'共享 ＋ 1',ivory,27,14)+(n===3?line('M256 161H345V115',teal)+fly('M256 161H345V115',.28,.9):''),['共享分支单独计算','下一行仍可选 B','路由分量为 5','5 ＋ 1 = 6'][n])
},
// @scene archive
archive(n){
 if(n===0)return lane('在文件里找 wkv',[ '分片索引','part-01','wkv','按名称搜','打开分片','读取形状'],'先确定是哪一块权重')
 if(n<3)return plate(n===1?'权重按输出行排列':'形状相乘得到参数个数',ink(213,46,'每行 5,120 个数',14)+ink(48,103,'512 行',14)+many(6,i=>grow(.02+i*.1,.28+i*.1,90,70+i*15,many(12,j=>rect(89+j*21,64+i*15,19,12,i===0?gold:teal,2))))+ (n===2?show(.33,card(214,107,191,'2,621,440 个参数',ivory,42),.8):''),n===1?'示意格子省略了大量元素':'512 × 5,120 = 2,621,440')
 return plate('每个元素所占字节减半',many(2,i=>ink(52,73+65*i,['FP32','BF16'][i],16)+cue('stretch',i*.26,.58+i*.26,rect(94,53+65*i,216/(1+i),40,i?teal:soft),94)+show(.51+i*.22,ink(i?240:351,73+65*i,i?'5 MiB':'10 MiB',15))),'同一块矩阵　·　4 字节 → 2 字节')
},
// @scene history
history(n){
 if(n===3)return plate('四卡中一张卡的第 129 个位置',many(2,i=>rect(19+i*192,60,168,79,ivory)+ink(103+i*192,46,'第 '+(i+1)+' 块',14)+many(128,j=>rect(24+i*192+(j%16)*10,64+Math.floor(j/16)*9,8,7,i?gray:teal,1)))+fly('M178 136Q192 63 222 68',.02,.85)+show(.66,rect(216,64,8,7,red,1))+ink(102,157,'128 个已写',14)+ink(292,157,'1 个已写',14),'2 × 128 × 256 B = 65,536 B / 卡')
 const cards=1<<n
 return plate('两套 KV，分给 '+cards+' 张卡',card(112,52,90,'KV 1',teal,31)+card(288,52,90,'KV 2',gold,31)+many(4,i=>{
  const x=59+i*94,s=i<2?112:288,p='M'+s+' 69L'+x+' 117'
  return line(p)+fly(p,.04+i*.08,.65+i*.08,'',red)+card(x,131,70,'Q'+(i+1),i<2?teal:gold,28,14)
 })+many(cards,i=>rect(12+i*376/cards,109,376/cards-2,61,'none',8,'stroke="'+ink2+'"')+ink(12+(i+.5)*376/cards,157,'卡 '+(i+1),12)),n?'每卡 1 套　·　256 B / 位置':'每卡 2 套　·　512 B / 位置')
},
// @scene port
port(n){
 if(n<2)return n?lane('沿加载路径核对',['权重名','切分与合并','模型参数','分片索引','加载方法','实际形状'],'检查缺失项与重复项'):lane('看实际生效的实现',['架构名','插件注册','模型类','配置','平台','执行模块'],'记录解析出的模块路径')
 const rows=n===2?[['参考实现','同一层'],['目标实现','同一层']]:[['整段','129'],['分段','128 ＋ 1']]
 return plate(n===2?'同一输入，找首个差异':'同一输入，比较两种读法',many(2,i=>{
  const y=66+70*i,p='M241 '+y+'L302 101'
  return card(60,y,99,rows[i][0],ivory)+line('M111 '+y+'h28')+fly('M111 '+y+'h28',.02,.38)+card(191,y,100,rows[i][1],i?gold:soft)+line(p)+fly(p,.32,.87)
 })+grow(.43,.84,345,101,card(345,101,84,'比数值',teal,45,15)),n===2?'逐层核对中间结果':'比较末行 logits')
},
// @scene transfercase
transfercase(n){
 return lookup(n,'你的模型分析笔记',['配置字段','前向实现','缓存预算','验证计划'],['层数、头数、头宽','投影与切分','字节 × 位置 × 层','整段与追加'],['把还不确定的字段圈出来','检查 K 与 V 是否独立','先按块长对齐位置数','对齐最后一行分数'])
},
