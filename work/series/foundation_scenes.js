// 每个片段按当前进度重新绘制，拖动或倒放时数值和颜色仍对应同一时刻。
// @scene tail
tail(n){
 const times=n<2?[2,3,4,5,6]:[1,2,3,4,10]
 if(n===3)return plate('整批吞吐 = 总输出 ÷ 全部用时',
  many(2,i=>ink(51,65+i*65,i?'第二种':'第一种')+
   cue('stretch',.06,.64,rect(96,46+i*65,i?132:220,36,i?gold:soft),'96 0')+
   show(.52,ink(203,65+i*65,i?'20 ÷ 10 = 2':'20 ÷ 6 ≈ 3.33'))),'单位为有效输出词元 / 秒')
 return plate(['同一时刻发出五份问题','第一种安排 · 最后等到第 6 秒','第二种安排 · 最后等到第 10 秒'][n],
  many(5,i=>{
   const y=50+i*26,t=times[i],x=55+27*t
   return ink(28,y,'甲乙丙丁戊'[i],15)+line('M55 '+y+'h270',gray,4)+
    (n?cue('stretch',0,.08*t,rect(55,y-6,27*t,12,i===4?gold:teal),'55 0')+show(.08*t,ink(x+26,y,t+' 秒',14)):grow(.1*i,.1*i+.27,55,y,dot(55,y,7,teal)))
  }),n?'中间那人等了 '+times[2]+' 秒':'每份答案都有四个词元')
},
// @scene engrams
engrams(n){
 return plate(['相同短语出现在不同句子里','两个编号一起去查表','门控决定提示能进来多少','提示 × 开门比例'][n],
  many(2,i=>{
   const y=68+68*i,c=i?gold:soft
   return card(60,y,95,i?'练习写':'去存款',ivory)+
    many(2,j=>grow(.04+j*.15,.27+j*.15,132+j*40,y,card(132+j*40,y,34,'银行'[j],c)))+
    (n===1?fly('M173 '+y+'L288 102',.1,.64,'编号',teal,48):'')+
    (n>=2?card(221,y,48,'0.8',ivory)+ink(260,y,'×')+
      show(.13+i*.17,card(302,y,56,i?'¼':'½',c,34,21))+
      (n===3?grow(.4,.8,365,y,ink(365,y,i?'0.2':'0.4',17,teal)):''):'')
  })+(n===1?card(312,102,125,'表中提示 0.8',soft):''),
  ['末尾是同一对编号','训练时学到的提示可共用','门开一半，或只开四分之一','同一表项，贡献不同'][n])
},
// @scene mix
mix(n){
 const base=card(49,60,54,'2',soft)+card(49,143,54,'6',gold)
 if(n<2)return plate(n?'各取一半，只算一次子层':'用两条路保存旧信息',base+
  many(2,i=>{
   const y=60+i*83,d='M76 '+y+'L174 '+(n?101:y)
   return line(d)+fly(d,.02,.5,n?'½':i?'6':'2',teal,34)+(n?'':show(.39,card(231,y,108,i?'下路  6':'上路  2',ivory)))
  })+(n?show(.34,card(190,101,52,'4',teal))+show(.54,ink(237,101,'→'))+show(.61,card(314,101,115,'子层更新 2',gold)):''),
  n?'2 × ½ + 6 × ½ = 4':'每路只画一个数字')
 return plate(n===2?'旧信息在两路间重新分配':'把同一份更新按比例写回',base+
  many(2,i=>{
   const y=60+i*83,d='M76 '+y+'H205',e='M76 '+y+'L205 '+(203-y)
   return line(d)+line(e,'#c39958',2,'4 4')+(n===2?fly(d,0,.45,'¾',teal,32)+fly(e,.37+i*.12,.78+i*.12,'¼',red,32):'')+
    show(n===2?.75:0,card(219,y,42,i?'5':'3',soft))+
    (n===3?show(.14+i*.18,ink(276,y,i?'+ 1':'+ 2'))+grow(.45,.84,349,y,card(349,y,66,i?'= 6':'= 5',teal)):'')
  }),n===2?'各留 ¾，再取另一路的 ¼':'下一层收到 5 和 6')
},
// @scene sparse
sparse(n){
 const cells=['1','2','交','4','5','6','票','8']
 return plate(['较早历史 · 交是交付地，票是发票','L20 留给后层的候选范围','L24 在候选内重选位置','L26 沿用位置，读 L20 的值'][n],
  many(4,i=>rect(10+96*i,42,90,68,n&&i%2?gold:gray)+ink(55+96*i,55,'第 '+(i+1)+' 组',13))+
  many(8,i=>{
   const x=34+i*48-(i%2)*6,c=card(x,85,34,cells[i],i===2?teal:i===6?red:ivory,33)
   if(!n)return grow(.07*i,.32+.07*i,x,85,c)
   if(i%4<2)return n===1?hide(.32,c):''
   if(n===1)return show(.05,c)+move(.3,.81,0,59,c)
   if(n===2)return c+(i===2?move(.36,.82,0,59,c):'')
   return c+(i===2?fly('M130 102L234 144',.06,.64,'值',teal)+show(.6,card(289,144,141,'取回交付信息',soft)):'')
  })+(n===2?show(.65,ink(251,144,'选中第 3 格',16,teal)):n===3?card(100,144,142,'沿用第 3 格',gold):''),
  ['先粗选，再细读','给后层 4 个位置','只需在这 4 格里重打分','省去再选一次位置'][n])
},
// @scene confidence
confidence(n){
 const chances=[100,90,81,16.2]
 return plate('连续通过的机会',
  many(4,i=>{
   const y=52+i*34,w=chances[i]*2.05
   return ink(47,y,['起点','第一格','前两格','前三格'][i],15)+rect(93,y-10,205,20,gray)+
    (i<=n?cue('stretch',0,i===n?.65:.01,rect(93,y-10,w,20,i===3?red:teal),'93 0')+show(i===n?.54:0,ink(349,y,chances[i]+'%',16)):'')
  }),['先从 100% 出发','100% × 90% = 90%','90% × 90% = 81%','81% × 20% = 16.2%'][n])
},
// @scene reject
reject(n){
 const row=(y,num)=>many(10,i=>card(77+i*32,y,27,i<num?'苏':'广',i<num?teal:gold,28,15))
 return plate(['草稿的十份机会','对齐两种概率','接受重合的部分','从缺的部分补回来'][n],
  ink(30,56,'草稿',14)+(n?row(56,4):grow(.03,.56,200,56,row(56,4)))+(n?ink(30,100,'目标',14)+(n===1?grow(.13,.64,200,100,row(100,7)):row(100,7)):'')+
  (n>1?ink(30,147,'输出',14)+many(10,i=>{
   const x=77+i*32,gap=i>=4&&i<7
   if(gap)return rect(x-13,133,26,28,gray)+(n===3?move(.04*(i-3),.56+.08*(i-4),0,47,card(x,100,27,'苏',teal,28,15)):'')
   const kept=card(x,n===2?56:147,27,i<4?'苏':'广',i<4?teal:gold,28,15)
   return n===2?move(.03*i,.48+.03*i,0,91,kept):kept
  }):''),
  ['苏占四份，广占六份','广多三份，苏少三份','四份苏、三份广，空出三份','七份苏、三份广，和目标一致'][n])
},
// @scene margin
margin(n){
 const yi=n<2?148:78.25,x=72,a=n%2
 return plate(n>=2?'继续放大 · 只画 3.96 到 4.00':'放大分数差距 · 只画 3.50 到 4.00',
  line('M72 55H326M72 148H326','#9cb9aa',2,'4 4')+
  ink(37,55,'4.00',14)+ink(37,148,n>=2?'3.96':'3.50',14)+
  many(2,i=>{
   const xx=x+66+i*125,y=i?yi:55,label=i?n<2?'广  3.50':'广  3.99':a?'苏  3.97':'苏  4.00'
   const marker=card(xx,y,100,label,i?gold:teal,32)
   return (i?show(.08,marker):a?move(.04,.62,0,n>=2?69.75:5.58,marker):grow(.04,.48,xx,y,marker))
  }),['苏领先 0.50','苏仍领先 0.47','苏只领先 0.01','广反超 0.02，改写为广'][n])
},
// @scene alltoall
alltoall(n){
 // 下标决定目的卡，字母保留来源。交叉时错开两个包，便于跟踪。
 const tile=(i,y)=>card(62+92*i,y,66,['A0','A1','B0','B1'][i],i<2?teal:gold)
 return plate(['上排按来源放好四份','本地两份先落位','两份跨卡，各去一处','下排按目的卡收齐'][n],
  many(2,j=>rect(12+194*j,37,182,132,gray)+ink(103+194*j,50,'卡 '+j,14))+
  many(4,i=>{
   const j=[0,2,1,3][i],x=62+92*i,tx=62+92*j,step=i===j?1:2
   const d='M'+x+' 78L'+tx+' 143'
   if(!n)return grow(.12*i,.38+.12*i,x,78,tile(i,78))
   if(n<step)return tile(i,78)
   if(n>step)return tileAt(i,tx)
   const a=i===2?.43:.02,b=a+.47
   return line(d,'#88a89a',2,'3 4')+move(a,b,tx-x,65,tile(i,78))
  }),['字母记来处，数字记去处','A0 和 B1 无需跨卡','A1 去卡 1，B0 去卡 0','卡 0 收到 A0、B0　卡 1 收到 A1、B1'][n])
 function tileAt(i,x){
  const landed=card(x,143,66,['A0','A1','B0','B1'][i],i<2?teal:gold)
  return n===3?grow(.06+.1*i,.42+.1*i,x,143,landed):landed
 }
},
// @scene collective
collective(n){
 const titles=['先看每张卡手上有什么','All-Gather · 拼到一起','All-Reduce · 每张卡都要总和','Reduce-Scatter · 每张卡留一段']
 return plate(titles[n],
  many(2,i=>{
   const x=101+i*198,input=n===3?['[2, 4]','[5, 6]'][i]:[2,5][i]
   return ink(x,47,'卡 '+i,14)+grow(.01,.26,x,77,card(x,77,111,input,i?gold:soft))+
    (n?line('M'+x+' 94V131')+fly('M'+x+' 94L'+(400-x)+' 131',.1,.6,'',teal)+
     show(.54,card(x,146,132,n===1?'[2, 5]':n===2?'2 + 5 = 7':i?'4 + 6 = 10':'2 + 5 = 7',teal)):show(.42,ink(x,139,'下一步需要什么？',15,ink2)))
  }),['先问输出应该长什么样','都得到两项','都得到同一个合计','合计是 [7, 10]，各留一列'][n])
},
// @scene groupsmm
groupsmm(n){
 const pos=[0,2,1]
 return plate(['原行和选择的专家','相同专家的行靠在一起','按组分别乘以权重','按字母恢复原来的顺序'][n],
  many(3,i=>{
   const y=56+43*i,j=pos[i],v=[2,3,4][i],w=i===1?3:2
   const item=card(99,n===1||!n?y:56+j*43,145,'ABC'[i]+'　'+v+'　专家'+(i===1?'乙':'甲'),i===1?gold:soft)
   const answer=card(296,56+j*43,125,'ABC'[i]+'　'+v+' × '+w+' = '+v*w,i===1?gold:teal)
   return (n===1?move(.06,.78,0,43*(j-i),item):show(.03*i,item))+
    (n===2?grow(.16*j,.16*j+.46,296,56+j*43,answer):n===3?move(.06,.82,0,43*(i-j),answer):'')
  }),['同一批有两套权重','排成 A、C、B','甲组乘 2，乙组乘 3','回到 A、B、C，结果是 4、9、8'][n])
},
// @scene quality
quality(n){
 return plate('同一份四道题，分两次核对',
  many(3,r=>{
   const y=58+r*42
   return ink(62,y,['原实现','新实现','标准答案'][r],15)+(n>=r?many(4,i=>grow(n===r?.13*i:0,n===r?.36+.13*i:.05,142+i*66,y,
    card(142+i*66,y,52,(r===2?'苏苏杭宁':'苏广杭宁')[i],n>1&&i===1?r===2?gold:red:r===2?soft:ivory))):'')
  }),['先记下每一题的回答','两次输出 4 题相同','第二题两次都答错','一致率 100%　准确率 75%'][n])
},
