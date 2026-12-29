// @scene home
home(n){
 // 只追踪最后一个位置。真实模型在预填充时也会处理前面的行。
 const words=['小林','…','蓝色','…','伞','…','？'],x=i=>32+i*56
 const input=many(7,i=>card(x(i),29,49,words[i],i===6?red:i===2?gold:ivory))
 if(!n)return input+many(7,i=>fly('M'+x(i)+' 49v55',.04+i*.066,.43+i*.066,'',teal)+
 show(.4+i*.066,rect(x(i)-22,104,44,42,i===6?red:teal)+many(4,j=>rect(x(i)-15,111+j*8,10+((i+j+1)*17)%21,4,ivory,2))))+
 ink(200,180,'每个片段变成一行数',18)
 if(n===1)return input+line('M368 51 Q368 104 144 104 Q144 104 144 51',teal,3)+
 fly('M368 51 Q368 104 144 104 Q144 104 144 51',0,.48,'查找',red,54)+
 fly('M144 51 Q75 115 203 141',.44,.8,'线索',teal,55)+show(.73,card(200,163,258,'这一行带上了前文的信息',teal,42))
 if(n===2)return card(200,26,180,'一层里的专家网络',dark)+
 many(7,i=>{
  const d='M200 44L'+x(i)+' 92',e='M'+x(i)+' 124L200 169'
  return line(d)+line(e)+card(x(i),108,49,i===6?'共享':'选 '+(i+1),i===6?gold:soft,32,14)+
   fly(d,.01,.35,'',red)+fly(e,.46,.84,'',teal)
 })+show(.78,card(200,184,214,'合并后交给后续计算',teal))
 return ink(200,19,'最后一层之后，给候选打分',17)+
 many(3,i=>{const y=63+46*i;return card(42,y,48,['蓝','绿','白'][i],i?ivory:gold)+
 show(0,grow(0,.42,80,y,rect(80,y-9,[149,86,47][i],18,i?soft:teal,5)))})+
 fly('M231 63Q321 63 322 102',.42,.82,'蓝',red)+show(.78,card(323,107,114,'蓝 → 下一轮',red,38))+
 ink(200,193,'候选与分数仅供演示',15,ink2)
},
// @scene query
query(n){
 const values=[10,2],weights=n<2?[.75,.25]:[.25,.75],x=i=>99+202*i
 const qs=n===0?'先记下 K、V':n===1?'查询 Q₁':'查询 Q₂'
 return card(200,22,160,qs,dark)+many(2,i=>{
  const d='M200 40L'+x(i)+' 73',e='M'+x(i)+' 105L200 166'
  return line(d)+card(x(i),87,158,'K'+(i?'₂':'₁')+'  ·  V = '+values[i],soft)+
   (n?fly(d,.02,.29,'',red)+show(.27,card(x(i),131,90,(weights[i]*100)+'%',i===(n===1?0:1)?red:ivory,31))+
    (n===2?'':fly('M'+x(i)+' 145L200 176',.46,.84,(weights[i]*values[i]).toFixed(1),teal,50)) :
    fly(d,.06+i*.17,.51+i*.17,'',teal))
 })+(n===0?ink(200,157,'两份历史留在原处',18):n===2?show(.53,ink(200,180,'同样的历史，新的权重',17)):
 show(.8,card(200,182,223,n===1?'7.5 + 0.5 = 8':'2.5 + 1.5 = 4',teal)))
},
// @scene bytes
bytes(n){
 // 前两步从单个数扩大到一个 token。后两步里的小格统一表示一整行。
 if(n===0)return ink(200,21,'一个 BF16 数有 16 位',17)+
  many(2,i=>rect(15+i*191,57,179,58,gray)+
   many(8,j=>show(.01+i*.32+j*.035,rect(21+i*191+j*21,66,19,40,i?teal:dark,3)))+
   show(.26+i*.32,ink(105+i*191,135,'8 位 = 1 字节',16)))+
  show(.72,card(200,179,322,'16 位 ÷ 8 = 2 字节',teal,36,18))
 if(n===1)return ink(200,20,'1 个 KV 头 · 只存一份共享向量',16)+
  many(5,i=>{
   const x=51+i*74,tag=['第 1 个','第 2 个','第 3 个','…','第 512 个'][i]
   return ink(x,59,tag,14)+show(i*.1,grow(i*.1,.23+i*.1,x,94,card(x,94,67,i===3?'…':'2 B',i===3?gray:soft)))
  })+show(.6,line('M18 119v10H382v-10M200 129v17',teal,2))+
  show(.72,card(200,173,340,'每行 512 × 2 = 1,024 字节',teal,40,17))
 if(n===2)return ink(200,19,'每格画一行 · 每行存 1 个位置',16)+
  many(8,i=>many(16,j=>show(.005*(i*16+j),rect(33+i*42,38+j*6.8,39,5.8,i%2?dark:teal,1))))+
  show(.73,card(200,178,368,'128 行 × 1,024 字节 = 131,072 字节',teal,42,16))
 return ink(200,18,'G2 · 同时看 4 层的窗口',16)+many(4,i=>{
  const x=56+i*96
  return show(.15*i,ink(x,46,'L'+i,15)+rect(x-42,59,84,68,gray)+
   many(8,col=>many(16,row=>rect(x-38+col*9.6,64+row*3.65,8.4,2.75,i%2?dark:teal,0)))+
   ink(x,143,'128 KiB',15))
 })+show(.66,card(200,181,350,'四层的有效数据共 512 KiB',dark,36,16))
},
// @scene ring
ring(n){
 // 32 个刻度逐行编号。跳过的 30 个位置也逐一经过，而非反向抄近路。
 const i=[0,1,31,32][n],j=[0,0,1,31][n],angle=k=>k*Math.PI/16
 const tick=k=>dot(102+75*Math.sin(angle(k)),105-75*Math.cos(angle(k)),k===i%32?6:4,k===i%32?red:k<=i?teal:'#b8cdc1')
 const label=['0','1','31','0'][n]
 return many(32,tick)+ink(102,13,'0',14)+ink(193,105,'8',14)+ink(102,196,'16',14)+ink(12,105,'24',14)+
 turn(.02,.67,102,105,j*11.25,i*11.25,line('M102 43V30',red,4)+dot(102,30,7,red))+
 dot(102,105,51,ivory)+ink(102,91,'G1 状态',16)+show(.58,ink(102,119,'行 '+label,20,red))+
 card(302,42,164,'下标 '+i+' % 32 = '+label,soft,35,16)+
 ink(302,82,n===1||n===2?'两行凑成一对':'等下一个位置',16)+
 (n===1||n===2?fly('M188 112 Q260 113 302 144',.6,.88,'压缩',teal,52):fly('M218 44L102 30',.35,.69,'写',red,31))+
 show(.77,card(302,156,161,'G0 已存 '+[0,1,16,16][n]+' 行',teal,38))+
 ink(302,192,'只看 L2 这一份',14,ink2)
},
// @scene pool
pool(n){
 const widths=[[73856,73856,73856,147712],[131072,131072,131072,0],[131072,131072,131072,131072],[131072,131072,131072,147712]][n]
 return ink(200,17,['G0 · 内容和索引','G1 · 压缩状态','任一组窗口 · 每列一层','相同块号 · 四列同时预留'][n],17)+
 many(4,i=>{
  const x=56+i*96,h=widths[i]/147712*81,prev=n?i===3?81:n===1?40.5:131072/147712*81:0
  return rect(x-40,131-prev,80,prev,'#c7d4ca',5)+
   cue('rise',.02,.52,rect(x-38,131-h,76,h,i===3?red:teal,4),'0 131')+
   ink(x,149,'槽 '+i,15)+
   show(.48,ink(x,117-h,widths[i]?widths[i].toLocaleString('en-US'):'空',16,i===3?red:teal))
 })+show(.58,card(200,184,370,['先记下每列需要的字节数','灰色是之前需要的空间，不能缩小','第四列仍要能放下 G0','1 GiB ÷ 540,928 B 取整得 1,984'][n],dark,34,n===3?14:16))
},
// @scene kv
kv(n){
 // 256 个位置沿同一条横轴展开。128 格的绿色读窗平移，两块的分界线固定。
 const t=[128,129,255,256][n],last=[128,128,129,255][n],unit=1.4
 const begin=20.8+(last-128)*unit,dx=(t-last)*unit,span=128*unit
 const counts=[256-t,t-128],blocks=counts.filter(Boolean).length
 const axis=many(2,i=>card(111+i*178,22,172,'块 '+i+' · '+(1+i*128)+'～'+(128+i*128),i?ivory:soft,30,15)+
  rect(20.8+i*span,60,span,38,'#cfdbd0',1))+
  many(17,i=>line('M'+(20.8+i*22.4)+' 59v11',ivory,2))
 const slide=move(0,.7,dx,0,rect(begin,72,span,26,teal,1)+
  rect(begin,106,span,6,teal,3)+ink(begin+span/2,129,'读 128 格',15,teal)+
  line('M'+(begin+span-.7)+' 48v49',red,3)+dot(begin+span-.7,51,6,red))
 return axis+(n===0?cue('stretch',.01,.52,slide,'20.8 0'):slide)+line('M200 42V116',dark,1.4,'3 3')+
 show(n ? .6:.52,many(2,i=>ink(109+i*182,154,counts[i]?'读 '+counts[i]+' 格':i?'尚未写入':'已滑出',16,counts[i]?teal:ink2))+
 card(200,187,339,'每组 '+blocks+' 块  ×  10 组  =  '+blocks*10+' 个块号',dark))+
 (n===1||n===3?fly('M'+(n===1?265:306)+' 48L'+(n===1?201:370)+' 48',.01,.62,'+1 格',red,55):'')
},
// @scene moe
moe(n){
 const ids=[3,17,50,96,100,383],parts=['0.60','0.24','0.54','0.48','0.20','0.06']
 const head=card(133,23,196,n?'路由分支 · 384 选 6':'「行」的一行输入',teal,34)+card(330,23,116,'共享专家',gold)
 if(!n)return head+line('M133 41V132M133 77H330V41')+card(133,146,167,'待打分',ivory)+
 fly('M133 41V132',.02,.73,'行',red)+fly('M133 41V77H330V41',.02,.79,'行',red)+
 ink(200,189,'共享分支无需参与排名',16,ink2)
 return head+many(6,i=>{
  const x=40+64*i,d='M133 41Q133 56 '+x+' 75'
  return line(d)+card(x,90,56,ids[i],i===3?red:ivory,30)+
  (n===1?fly(d,.01+.073*i,.4+.073*i,'',i===3?red:teal):
    line('M'+x+' 106v19')+show(n===2 ? .13+.074*i:0,card(x,140,56,parts[i],i===3?red:soft,30))+
    (n===3?fly('M'+x+' 154L200 183',.11,.72,'',teal):fly('M'+x+' 105v21',.02+i*.074,.21+i*.074,'',red)))
 })+(n===3?fly('M330 42Q398 131 226 183',.32,.82,'0.50',red,54):'')+
 show(.69,card(200,186,318,['','本次入选的六个专家编号','专家 96     4 × 0.12 = 0.48','0.50 + 1.5 × 2.12 = 3.68'][n],dark))
},
// @scene ep
ep(n){
 const dest=['3、17','50','96、100','383']
 const d=i=>'M200 45Q200 74 '+(53+98*i)+' 113'
 return many(4,i=>line(d(i)))+
 card(200,27,190,n===3?'卡 0 · 第 1 行合并':'卡 0 · 输入第 1 行',dark,36)+
 many(4,i=>{
  const x=53+98*i
  const packet=n===3?'M'+x+' 113Q200 74 200 45':d(i)
  return card(x,129,87,'卡 '+[0,1,2,7][i],i?teal:red,32)+
   ink(x,166,!n?(i?'远端':'本地'):n===2?[2,1,2,1][i]+' 份计算':dest[i],16)+
   (n===1||n===3?fly(packet,.02+.1*i,.57+.1*i,'',i===2?red:teal):
   n===2?show(.06+i*.09,grow(.06+i*.09,.58+i*.09,x,92,card(x,92,70,i===0||i===2?'× 2':'× 1',gold,27))):i?'':fly(d(0),0,.6,'行',red))
 })+ink(200,195,['输入的来源要记下来','每条线表示一张目的卡','共 2 + 1 + 2 + 1 = 6 份','仍然归回原来的一行'][n],15,ink2)
},
// @scene eplb
eplb(n){
 const layout=n<2?['AB','CD']:['AD','CB']
 if(n%2===0){
  const start=card(156,64,90,'A · 80',teal,39)+card(156,133,90,'C · 30',teal,39)
  const upper=card(298,64,88,'B · 70',red,39),lower=card(298,133,88,'D · 20',gold,39)
  const swap=n===2?move(.11,.71,0,69,move(.04,.27,48,0,move(.56,.8,-48,0,upper)))+
   move(.11,.71,0,-69,move(.04,.27,-48,0,move(.56,.8,48,0,lower))):grow(.04,.48,298,64,upper)+grow(.3,.8,298,133,lower)
  return ink(200,18,'每个专家收到的任务数',17)+ink(53,64,'卡 0')+ink(53,133,'卡 1')+start+swap+
   show(.74,ink(200,186,n?'100 对 100 · 共 200 次':'150 对 50 · 共 200 次',17))
 }
 return ink(206,18,'同一时间轴 · 每次算一个单位',16)+
 many(4,i=>ink(65+i*102,45,i*50,14,ink2)+line('M'+(65+i*102)+' 59V158','#b2c6b7',1,'3 3'))+
 many(2,i=>{
   const size=n===3?100:i?50:150,y=79+i*58
   return ink(32,y,'卡 '+i)+rect(65,y-17,306,34,gray,3)+
    cue('stretch',.01,n===3 ? .85:.85*size/150,rect(65,y-17,2.04*size,34,i?dark:teal,3),'65 0')+
    show(n===3 ? .85:.85*size/150,ink(65+size*1.02,y,layout[i]+' '+size,15,ivory))+
    (size===50?show(.35,ink(268,y,'空等 100',16,red)):'')
 })+move(.01,.85,n===3?204:306,0,line('M65 54V158',red,2))+
 show(.82,ink(200,187,'最晚完成时间 = '+(n===3?100:150),18,teal))
},
// @scene pp
pp(n){
 const colors=[teal,gold,red],x=t=>119+t*76,y=s=>83+s*68
 return many(4,i=>card(x(i),24,70,'第 '+(i+1)+' 格',i===n?dark:gray,29,14))+
 many(2,s=>ink(43,y(s)-10,'第 '+(s+1)+' 段',15)+ink(43,y(s)+11,s?'L20～39':'L0～19',14,ink2)+
 many(4,t=>{
  const i=t-s,cell=msg=>card(x(t),y(s),66,msg,gray,44)
  if(t>n)return cell('·')
  if(i<0||i>2)return cell('空等')
  const batch=card(x(t),y(s),66,'ABC'[i],colors[i],44,21)
  return t===n?cell('')+show(.55,batch):batch
 }))+(n?fly('M'+x(n-1)+' 85L'+x(n)+' 151',.03,.6,'ABC'[n-1],colors[n-1],42):'')+
 (n<3?fly('M'+x(n)+' 40v43',.16,.6,'ABC'[n],colors[n],42):'')+
 ink(200,195,n===3?'6 个忙碌格 ÷ 8 = 75%':'同一列内，两段可以同时工作',15,ink2)
},
// @scene dspark
dspark(n){
 const draft='我喜欢读书',final='我喜爱'
 return ink(200,18,'上排是草稿，下排是已确认的字',16)+many(5,i=>{
  const x=52+i*74
  const word=card(x,61,57,draft[i],n>=2&&i===2?red:n===3&&i>2?gray:ivory,42,20)
  const accepted=i<(n?2:0)||n>1&&i===2
  const tile=card(x,150,57,final[i],i===2?red:teal,42,20)
  return (!n?show(i*.14,grow(i*.14,i*.14+.22,x,61,word)):n===3&&i>2?hide(.42,move(0,.65,0,24,word),.79):word)+
   card(x,150,57,'·',gray,42)+
   (accepted?((n===1&&i<2)||(n===2&&i===2)?fly('M'+x+' 81V129',.02+i*.14,.47+i*.14,final[i],i===2?red:teal)+show(.43+i*.14,tile):tile):'')+
   (n===3&&i>2?show(.51,ink(x,106,'舍弃',15,red)):'')
 })+ink(200,192,['五个候选等待验证','前两个位置一致','第三个位置采用「爱」','确认「我喜爱」 · 前进 3 个位置'][n],16,teal)
},
// @scene npu
npu(n){
 const lanes=['2、3','4、5']
 return ink(60,19,'全局内存',16)+ink(199,19,'片上缓冲',16)+ink(333,19,'矩阵乘加',16)+
 many(2,i=>{
  const y=60+i*55,d='M111 '+y+'H146',e='M252 '+y+'L302 86'
  return line(d)+line(e)+card(60,y,102,lanes[i],ivory,39)+
   card(199,y,106,i?'L0B':'L0A',gray,39)+
   (n>=1?show(n===1 ? .5+i*.16:0,card(199,y,106,'L0'+(i?'B':'A')+'  '+lanes[i],teal,39,15)):'')+
   (n===1?fly('M61 '+y+'H199',.01+i*.16,.55+i*.16,lanes[i],red,63):
    n===2?fly(e,.01+i*.12,.42+i*.12,'',red):n===0?cue('stretch',.03+i*.32,.42+i*.32,rect(24,y+22,72,3,red,1),'24 0'):'')
 })+card(333,86,99,'Cube',dark,59,19)+
 line('M333 116V161H60V141','#8ab2a1',2)+
 (n>=2?show(n===2 ? .57:0,card(332,161,112,'L0C · 23',teal,36)):card(332,161,112,'L0C',gray,36))+
 (n===3?fly('M277 161H60',.08,.75,'23',red)+show(.69,card(60,161,102,'23',red)):'' )+
 ink(200,195,['输入的一行和权重的一列','搬运前后数值相同','2 × 4 + 3 × 5 = 23','结果写回显存'][n],16,teal)
},
// @scene op
op(n){
 const input=[3,4,0,0],output=[1.2,1.6,0,0],x=i=>62+i*92
 if(n===2)return card(200,32,206,'均方 6.25',teal)+
  line('M200 50V149')+card(200,100,140,'开平方',gold)+
  fly('M200 54V81',0,.36,'',red)+fly('M200 118V156',.4,.76,'',red)+
  show(.69,card(200,172,216,'均方根 2.5',teal,39,19))
 return ink(200,18,['原始输入','平方后的四个数','','共用同一个分母'][n],16)+
 many(4,i=>{
  const v=input[i],z=x(i),d=n===1?'M'+z+' 74L200 126':n===3?'M200 68L'+z+' 134':'M'+z+' 74V134'
  return line(d)+(n===3?'':card(z,54,75,n===1?v*v:v,teal,36,19))+
   fly(d,.04+i*.053,.5+i*.053,n===3?'2.5':n===0?'× '+v:'',red,49)+
   (n===1?'':show(.49+i*.053,card(z,153,75,n===3?output[i]:v*v,teal,36,19)))
 })+(n===1?show(.64,card(200,143,279,'(9 + 16 + 0 + 0) ÷ 4 = 6.25',teal,40,17)):
 n===3?card(200,52,179,'除以 2.5',dark):'')+
 ink(200,192,['每个数乘自己','别忘了分母包括两个零','','3 ÷ 2.5 = 1.2　　4 ÷ 2.5 = 1.6'][n],16,ink2)
},
// @scene fusion
fusion(n){
 const write='M70 111V59H146',read='M254 59H330V111',direct='M128 133H272'
 return ink(200,17,n===3?'一个融合内核':'两个独立内核',17)+
  line(write,n===3?'#b6c9c0':red,2,'5 4')+line(read,n===3?'#b6c9c0':red,2,'5 4')+
  card(200,59,108,n===2?'1.7616':'显存',n===3?gray:gold,37)+
  (n===3?rect(7,101,386,65,'#ccdfd1',12)+line(direct,teal,3):'')+
  card(70,133,114,'SiLU(2)',teal,38)+card(330,133,114,'乘以 3',teal,38)+
  (n===0?fly('M70 60V113',.04,.57,'2',red)+fly('M330 60V113',.24,.79,'3',red):
   n===1?fly(write,.02,.77,'1.7616',red,69)+show(.73,card(200,59,108,'1.7616',gold,37)):
   n===2?fly(read,.02,.74,'1.7616',red,69):fly(direct,.03,.74,'1.7616',dark,68))+
  show(n<2 ? .34:.71,ink(200,188,['两个输入各走一支','中间值写入显存','读回后再乘，结果约 5.2848','片上相乘，结果仍约 5.2848'][n],16,n===3?teal:red))
},
// @scene graph
graph(n){
 const x=i=>49+i*101
 return ink(200,17,'主机 CPU',16)+
  (n===0?card(130,54,105,'下发加一',ivory)+card(270,54,105,'下发乘二',ivory):
   card(200,54,197,['','捕获两个任务','往 A 写入 5','重放整张图'][n],n===2?red:teal))+
  (n===0?fly('M130 72L150 109',0,.27,'',red)+fly('M270 72L251 109',.39,.67,'',red):
  n===2?fly('M157 72L49 109',.02,.57,'5',red,32):fly('M200 72v29',.01,.25,'',teal))+
  rect(6,101,388,65,n===1||n===3?soft:gray,10)+
  many(4,i=>card(x(i),133,75,i===0?'A = '+(n===3?5:3):i===3?'B = '+(n===0?'?':8):i===1?'+ 1':'× 2',i===0||i===3?ivory:dark,39))+
  (n===2?show(.54,card(49,133,75,'A = 5',red,40)):
   n===1?move(.13,.78,365,0,rect(15,100,4,66,red,2)):
   many(3,i=>fly('M'+x(i)+' 133H'+x(i+1),.16+i*.23,.4+i*.23,(n===3?[5,6,12]:[3,4,8])[i]+'',red,33))+
   show(.83,card(352,133,75,'B = '+(n===3?12:8),teal,40)))+
  ink(200,190,['设备按顺序执行','记录 A → 加一 → 乘二 → B','还未重放，B 仍是 8','设备重算，B 更新为 12'][n],16,ink2)
},
