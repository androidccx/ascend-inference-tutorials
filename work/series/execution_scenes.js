// @scene forward
forward(n){
 return lookup(n,'同一个架构名，逐级查到主干',
  ['architectures','昇腾注册项','语言模型类','model_cls'],
  ['模型架构名','vl_model.py','language_model','主干的层循环'],
  ['先记下查表用的名字','看实际生效的注册路径','包装层把输入传给语言模型','再进 L26 看一次调用'])
},
// @scene nestcall
nestcall(n){
 // 返回时去掉最内层的一格，保留仍在等待的调用者。
 const depth=[1,2,1,3][n],names=['文本主干','L26 解码层','前馈 FFN','MoE 路由']
 if(n===1)names[2]='注意力'
 const y=i=>50+i*34
 const path=n===2?'M325 127V86':'M325 36V'+y(depth)
 return plate(['进入 L26','层内调用注意力','注意力返回 L26','层内进入 MoE'][n],
  many(depth+1,i=>{
   const active=i===depth, x=26+i*22
   const entry=rect(x,y(i)-14,348-i*22,28,active?teal:soft)+
    ink(x+67,y(i),names[i],14,active?ivory:dark)+ink(278,y(i),active?'执行中':'等待返回',13,active?ivory:dark)
   return active?grow(.08,.48,190,y(i),entry):entry
  })+(n===2?hide(.25,card(208,120,265,'注意力交回 x',gold,28,14),.6):'')+
  fly(path,.05,.74),['主干在等本层的输出','主干和层都还没有返回','本层拿到 x，接着调前馈','此刻仍在主干的 forward 内'][n])
},
// @scene inlayer
inlayer(n){
 const path=['M65 110H136','M147 110H254','M266 110H344','M254 110H147'][n]
 return plate('L26　·　只追一条专家任务',
  rect(12,38,141,124,soft)+rect(247,38,141,124,soft)+
  ink(82,58,'卡 0 · 请求端',14)+ink(318,58,'卡 1 · 专家端',14)+
  card(82,110,106,n===3?'加权合并':'一行特征',n===3?teal:ivory,38,15)+
  line('M146 110H254',teal,2,'4 4')+card(318,110,106,n===2?'计算中':'E383',n===2?teal:ivory,38,15)+
  ink(200,80,['选中','分发 →','加工','← 返回'][n],14,teal)+
  fly(path,.05,.79,'',red)+grow(.38,.8,n<2?82:318,146,ink(n<2?82:318,146,['选中 6 位','发往卡 1','分量 = 1','权重 0.06'][n],13)),
  ['E383 落在 192～383 范围','发送特征和路由信息','卡 1 用自己的专家权重','这一项贡献 0.06 × 1'][n])
},
// @scene returnrow
returnrow(n){
 const steps=[
  ['专家输出','前馈结果','L26 返回','合并','更新状态','回到主干'],
  ['L27','…','L39','下一层','反复加工','末层'],
  ['最后一行','输出头','词表分数','隐藏向量','投影','每个候选一分'],
  ['词表分数','取最高分','词元 42','举例','贪心采样','示意编号']]
 return lane('离下一个词元还有哪一步？',steps[n],
  ['专家结果仍在模型内部','还要走完后面 13 层','得到候选分数，尚未选词','按词表把编号还原成文本'][n])
},
// @scene dp
dp(n){
 return lane(['有请求到达','引擎发起一波工作','全组汇总未完成标志','本波结束'][n],[
  ['DP0 · 甲','两组 DP','DP1 · 乙','本地队列','同一波工作','本地队列'],
  ['DP0','协调器','DP1','已运行','转发波次','检查波次'],
  ['DP0　1','加上 1','总数 2','未完成','DP1 未完成','继续'],
  ['DP0　0','加上 0','总数 0','已完成','DP1 已完成','可停止']][n],
  ['两端有各自的队列','传递波次号，无需复制问题','这里先忽略暂停等附加信息','下次有请求还可以再叫醒'][n])
},
// @scene dpmeta
dpmeta(n){
 // 画出两张私有表和共同结果，连线永远指向同一列。
 const cells=(x,y,left,right)=>card(x-36,y,64,left,left==='0'?ivory:teal,30,16)+card(x+36,y,64,right,right==='0'?ivory:teal,30,16)
 const pair=(x,y)=>ink(x-36,y,'列 0',12,ink2)+ink(x+36,y,'列 1',12,ink2)
 const paths=['M65 39V85','M335 39V85','M65 101L164 144','M164 144L65 100']
 return plate(n<2?'各自只写自己那列':n===2?'逐格求和':'每一端都拿到结果',
  ink(101,41,'DP0 的表',14)+ink(299,41,'DP1 的表',14)+pair(101,61)+pair(299,61)+
  cells(101,85,'8',n===3?'3':'0')+cells(299,85,n===3?'8':'0',n?'3':'0')+
  (n>=2?grow(.17,.69,200,145,cells(200,145,'8','3')):ink(200,144,'每张表的列顺序相同',14,ink2))+
  fly(paths[n],.02,.77)+(n>=2?fly(n===2?'M335 101L236 144':'M236 144L335 100',.08,.79):''),
  ['DP0 只贡献 8','DP1 只贡献 3','8 + 0 = 8，0 + 3 = 3','长度行保留了每端的信息'][n])
},
// @scene dpjoin
dpjoin(n){
 // 两端各有一行。沿 A 选中 E383 的分支观察去向和归属。
 const label=['选择专家','分发特征','专家计算','合并结果'][n]
 const path=n===3?'M295 130H105':'M105 130H295'
 return plate(label,
  card(96,55,163,'DP0 · 输入 A',teal,34,15)+card(304,55,163,'DP1 · 输入 C',gold,34,15)+
  ink(96,91,['5 本地 ＋ 1 远端','发出 A 的一份','5 份任务','A 取回结果'][n],14)+
  ink(304,91,['6 位本地专家','E383 收到 A','7 份任务','C 取回结果'][n],14)+
  line('M96 130H304',teal,2,'5 5')+dot(96,130,6,teal)+dot(304,130,6,teal)+
  (n===1||n===3?fly(path,.04,.75,n===1?'A':'结果',red,52):grow(.05,.72,200,130,card(200,130,122,n?'5 ＋ 7 ＝ 12':'A → E383',ivory,33,15))),
  ['每行各选六位专家','DP0 保留原请求和历史 KV','卡 1 处理来自两端的任务','两行各自收回六份贡献'][n])
},
// @scene dpreturn
dpreturn(n){
 // 上排始终是本地输入，右下角只画分发后属于 E383 的有效任务。
 // 给移动标签留出半张卡的高度，出发时不要遮住上排的输入说明。
 const send='M100 101C100 137 174 137 265 137',back='M232 137H164'
 const slot=rect(239,97,148,72,soft)+ink(313,112,'DP1 · E383',14,teal)
 const src=ink(95,46,'DP0 · 本地 x',14)+ink(313,46,'DP1 · 本地 x',14)+
  card(95,70,152,'A 选 E383',teal,27,15)+card(313,70,148,'C 选其他专家',gold,27,15)
 let action=''
 if(n===0){
  action=
   grow(.06,.56,95,122,card(95,122,149,'将 A 发往卡 1',ivory,32,15))+
   grow(.3,.81,313,140,ink(313,140,'等分发',15))
 }else if(n===1){
  action=line('M100 84V101',teal,2.5)+line(send,teal,2.5)+fly(send,.02,.72,'A',teal,34)+
   grow(.61,.89,313,140,card(313,140,130,'expand_x · A',teal,31,15))+
   show(.65,ink(120,159,'DP0 发出一份',14,teal),.86)
 }else if(n===2){
  action=ink(103,111,'保留合并信息',14)+card(103,140,166,'归 DP0 第 0 行',ivory,31,15)+
   card(269,140,37,'A',teal,29,15)+line('M289 140H325',teal,2)+
   fly('M291 140H325',.08,.62,'',teal)+grow(.49,.85,350,140,card(350,140,52,'1',dark,29,16))
 }else{
  action=card(313,140,124,'A 的结果 1',teal,30,15)+
   line('M251 137H151',teal,2)+fly(back,.03,.69,'1',teal,35)+
   ink(86,111,'DP0 第 0 行',14)+grow(.56,.86,86,140,card(86,140,133,'1 × 0.06',teal,30,15))
 }
 return plate(['发送前 · 两行各选六位专家','接收后 · 专家输入换成 A','同一层里完成专家计算','合并 · 回到 A 的原位置'][n],src+slot+action,
  ['上排是两个进程各自的本地输入','E383 只接到 A，C 交给其他专家','只取一个输出分量，假设算得 1','五份 2.06 ＋ 这一份 0.06 ＝ 2.12'][n])
},
// @scene dpidle
dpidle(n){
 const path=['M204 132H297','M99 132H301','M289 132H355','M301 132H99'][n]
 return plate('请求留在 DP0，专家分布在两端',
  card(96,54,160,'DP0 · 1 个请求',teal,34,15)+card(304,54,160,'DP1 · 0 个请求',ivory,34,15)+
  ink(96,90,['准备输入','选中 E383','等远端结果','收齐结果'][n],14)+
  ink(304,90,['空闲补齐','参与分发','执行 E383','参与合并'][n],14)+
  line('M67 132H361',teal,2,'5 5')+dot(96,132,6,teal)+dot(304,132,6,teal)+
  fly(path,.04,.75,['跟进','特征','','结果'][n],red,52)+
  grow(.5,.84,n===3?96:304,151,ink(n===3?96:304,151,['就绪','已接收','一份真实工作','回到原行'][n],14)),
  ['两端都要进入这一轮','分发会把真实输入送来','本地队列为空也有专家任务','两端完成相配的通信步骤'][n])
},
// @scene dprows
dprows(n){
 // 每端都从第 0 行开始编号。固定行的位置，只替换问题和布尔值。
 const home=card(71,83,112,'DP0 · A',teal,32)+card(71,140,112,'DP1 · D',gold,32)
 if(n===3){
  const into='M131 83C211 83 214 112 285 112'
  return plate('同时进入分发，各看自己的开关',
   home+ink(71,48,'本地输入',14)+ink(333,48,'DP1 收到',14)+
   line(into,teal,3)+line('M131 140H222',red,2,'5 5')+line('M224 126V154',red,5)+
   ink(183,65,'1 · 允许',14,teal)+ink(183,161,'0 · 拦下',14,red)+
   rect(284,72,100,80,soft)+ink(334,89,'E383',15,teal)+
   fly(into,.08,.74,'A',teal,32)+fly('M131 140H201',.02,.47,'D',gold,32)+
   grow(.64,.88,334,122,card(334,122,78,'A × 1',teal,29,15)),
   'DP1 本地发出 0 行，专家收到 1 行')
 }
 const headers=[['行号','内容'],['本地第 0 行','是占位吗？'],['原值 与 取反','允许发吗？']][n]
 return plate(['先让两边都只有一行','读 is_padding','得到 x_active_mask'][n],
  home+ink(71,47,'来源',14)+ink(203,47,headers[0],14)+ink(332,47,headers[1],14)+
  many(2,i=>{
   const y=83+i*57,active=i===0
   const middle=[['0','0'],['真实输入','空闲模拟'],['1 与 ~0','1 与 ~1']][n][i]
   const end=[['真实 A','占位 D'],['0 · 否','1 · 是'],['1 · 允许','0 · 拦下']][n][i]
   return line('M128 '+y+'H285',ink2,1.6,'4 4')+
    grow(.02+i*.12,.32+i*.12,203,y,card(203,y,98,middle,ivory,32,15))+
    fly('M256 '+y+'H278',.32+i*.12,.57+i*.12,'',active?teal:red)+
    grow(.46+i*.12,.75+i*.12,332,y,card(332,y,103,end,active?soft:n===2?red:gold,32,15))
  }),['行号相同，各自属于不同的输入批次','占位标记为 1，表示这行是补的','占位标记取反，再与原通信掩码相与'][n])
},
// @scene dpcost
dpcost(n){
 // 前三帧固定 A 的准备长度。只改变 DP1 的就绪时刻，横向位置表示相对先后。
 if(n<3){
  const late=n===2,gate=late?364:263
  const bar=(x,y,w,label,color,a,b)=>cue('stretch',a,b,
   rect(x,y-16,w,32,color,5),String(x))+show(a+(b-a)*.72,ink(x+w/2,y,label,14,color===gold?dark:ivory))
  const waiting=n===0?'':bar(late?265:162,late?78:134,99,late?'等 DP1':'等 DP0',red,.45,.84)
  return plate(['先看各自准备的工作','DP1 先到，等 A 就绪','DP0 先到，等 DP1 就绪'][n],
   ink(36,78,'DP0',15)+ink(36,134,'DP1',15)+
   line('M65 78H376',gray)+line('M65 134H376',gray)+
   bar(65,78,198,'准备真实行 A',teal,.02,n===0?.85:late?.45:.84)+
   bar(65,134,late?299:95,'准备 D',gold,.02,late?.84:.45)+waiting+
   line('M'+gate+' 57V160',ink2,2,'4 4')+ink(gate,44,'到齐',13,ink2),
   ['两边同时开始，准备时间可重叠','DP0 到达就能继续','DP0 的等待可能推迟后续输出'][n])
 }
 // 专家收到的是 A。单独画出结果的去向，避免把有用的计算也涂成等待。
 return plate('分发之后，E383 在为谁工作？',
  card(74,74,117,'DP0 · A',teal,34,15)+card(325,74,115,'DP1',ivory,34,15)+
  line('M133 74H267',teal)+fly('M144 74H256',.02,.33,'A',teal,31)+
  grow(.32,.62,325,134,card(325,134,115,'算 E383',teal,34,15))+
  card(74,134,117,'合并到 A',soft,34,15)+line('M133 134H267',teal)+
  fly('M256 134H144',.61,.94,'结果',teal,49),
  '这份专家结果属于真实请求 A')
},
// @scene dpkeys
dpkeys(n){
 // 每一排始终对应同一行输入。让读者同时看见“383”和它在各行中的不同下标。
 const experts=[[3,17,50,96,100,383],[8,383,19,54,98,101]]
 const titles=['DP0 · 找到两份 E383','分发 · 给每份特征记下三个数','DP0 发出特征，DP1 按专家整理','DP1 · 每一行带回自己的索引']
 const notes=['相同专家，分支下标不同','来源和原行确定归属，分支对应权重','两条记录仍与各自的特征配对','两份输出，一份归 A，一份归 B']
 let body=[
  ink(46,46,'原行',14)+many(6,j=>ink(112+j*50,46,'下标 '+j,13,ink2)),
  ink(64,46,'输入',14)+ink(179,46,'来源卡',14)+ink(257,46,'原行',14)+ink(335,46,'分支',14),
  ink(65,46,'DP0 · 特征',14)+ink(287,46,'DP1 · E383 收到',14),
  ink(77,46,'E383 输入',14)+ink(202,46,'专家输出',14)+ink(325,46,'对应的索引',14)
 ][n]
 body+=many(2,i=>{
  const y=84+i*58,c=i?gold:teal,name=i?'B':'A',j=i?1:5
  const idx='(0, '+i+', '+j+')',start=.04+i*.19
  if(n===0){
   return card(46,y,72,name+' 行 '+i,ivory,34,15)+many(6,k=>{
    const x=112+k*50
    return k===j?grow(start,start+.54,x,y,card(x,y,46,'383',c,36,16)):card(x,y,46,experts[i][k],gray,34,14)
   })
  }
  if(n===1){
   return card(64,y,107,name+' → E383',c,36,15)+line('M118 '+y+'H367',ink2,2,'4 5')+
    many(3,k=>grow(.04+k*.18+i*.12,.32+k*.18+i*.12,179+k*78,y,card(179+k*78,y,60,[0,i,j][k],c,34)))
  }
  if(n===2){
   const d='M111 '+y+'H203'
   return card(65,y,90,name,c,34)+line(d,ink2,2)+fly(d,start,start+.47,name,c,31)+
    grow(start+.42,start+.73,287,y,card(287,y,195,name+'  '+idx,c,36,16))
  }
  return card(77,y,110,name+' 的特征',c,36,15)+line('M132 '+y+'H288',ink2,2)+
   fly('M135 '+y+'H169',start,start+.35,'',c)+
   grow(start+.28,start+.55,202,y,card(202,y,64,i?'4':'1',dark,36,17))+
   show(start+.4,card(325,y,125,idx,c,36),start+.7)
 })
 return plate(titles[n],body,notes[n])
},
// @scene dpslots
dpslots(n){
 // 源行决定整排，分支决定列。格子里一直写地址，飞行中的数字才是输出分量。
 const titles=['DP1 专家输出　→　DP0 接收位置','先送 B · 第 1 行的下标 1','再送 A · 第 0 行的下标 5','DP0 · 分别对两行加权求和']
 const notes=['两排各有六格，格号从 0 开始','B 写入 1 × 6 ＋ 1 ＝ 7 号格','A 写入 0 × 6 ＋ 5 ＝ 5 号格','其余五份贡献已经分别加权']
 const body=many(2,i=>{
  const y=74+i*73,c=i?gold:teal,name=i?'B':'A',j=i?1:5,v=i?'4':'1'
  const addr=i*6+j,target=176+j*38,active=n===(i?1:2),done=n>(i?1:2)
  if(n===3){
   const a=.04+i*.24,d='M95 '+y+'H122'
   return card(52,y,87,name+' · '+addr+' 号格',c,34,14)+line(d,ink2,2)+fly(d,a,a+.26,'',c)+
    grow(a+.17,a+.49,211,y,card(211,y,182,i?'4 × 0.25 ＋ 1.50':'1 × 0.06 ＋ 2.06',ivory,36,16))+
    grow(a+.37,a+.7,351,y,card(351,y,72,i?'2.50':'2.12',c,36,17))
  }
  // 从标题和表格之间经过，留出数字的高度，避免滑动时擦过相邻行的说明。
  const d='M119 '+y+' Q138 '+(y-30)+' 163 '+(y-30)+' H'+(target-12)+' Q'+target+' '+(y-30)+' '+target+' '+(y-17)
  const receipt=ink(270,y+23,name+' 行 · '+addr+' 号格收到 '+v,14,teal)
  return card(62,y,109,name+' 算得 '+v,c,32,15)+ink(62,y+25,'(0, '+i+', '+j+')',14,ink2)+
   many(6,k=>{
    const cell=card(176+k*38,y,34,i*6+k,k===j?(done?c:ivory):gray,30,14)
    // 初次展示沿行编号，让第 6 格之后从 6 接着数的过程可见。
    if(n===0){
     const start=.02+(i*6+k)*.049
     return grow(start,start+.23,176+k*38,y,cell)
    }
    return active&&k===j?hide(.51,cell,.62):cell
   })+
   (active?line(d,ink2,1.6,'4 4')+fly(d,.03,.68,v,c,28)+grow(.62,.84,target,y,card(target,y,34,addr,c,30,14)):'')+
   (done?receipt:active?show(.66,receipt,.9):ink(270,y+23,name+' 行 · 等待 '+addr+' 号格',14,ink2))
 })
 return plate(titles[n],body,notes[n])
},
