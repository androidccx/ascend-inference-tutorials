// 各章使用相同的图例和时间轴。首帧保留问题和输入，停下时展示运算结果。
function plate(title,body,note){
 return ink(200,18,title,16,teal,700)+body+show(.63,ink(200,190,note,15,dark),.9)
}
// 左边列出四个线索，沿当前行追踪到右边的结果。
function lookup(n,title,rows,notes,foot){
 const top=43+n*34,track='M167 '+(top+12)+'C205 '+(top+12)+' 177 104 218 104'
 return plate(title,
  many(4,i=>card(91,55+i*34,148,rows[i],i===n?teal:ivory,27,14))+
  line(track,teal,2)+fly(track,.02,.71)+
  rect(218,61,172,86,soft)+ink(304,83,'本次读到',13,ink2)+
  grow(.4,.84,304,113,ink(304,113,notes[n],15)),foot[n])
}
// 每一条横线代表一行向量。省略号用省略掉的格子表示，不能用格子数推算真实宽度。
function strips(x,y,count,width,height,fill,selected=-1){
 return many(count,i=>many(6,j=>rect(x+j*(width/6),y+i*(height+5),width/6-3,height,i===selected?red:fill,2)))
}
function lane(title,words,foot){
 return plate(title,many(3,i=>{
  const x=69+i*131,track='M'+(x-80)+' 89h29'
  return (i?line(track,teal)+fly(track,.05+(i-1)*.4,.42+(i-1)*.4):'')+
   grow(i*.32,i*.32+.24,x,89,card(x,89,102,words[i],i===2?teal:i?gold:ivory,48,15))+
   ink(x,138,words[i+3],13,ink2)
 }),foot)
}
