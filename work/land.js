// 将山石、林木和建筑逐层画在同一张矢量长卷上。固定种子让每次打开时的山路一致。
function landscape(mobile){
let seed=734,rand=()=>((seed=seed*16807%2147483647)/2147483647),r=(a,b)=>a+(b-a)*rand(),n=x=>+x.toFixed(1);
const many=(k,fn)=>Array.from({length:k},(_,i)=>fn(i)).join(''),g=(x,y,s,b,more='')=>'<g transform="translate('+n(x)+' '+n(y)+') scale('+s+')" '+more+'>'+b+'</g>',
path=(d,f='none',st='none',w=1,o=1)=>'<path d="'+d+'" fill="'+f+'" stroke="'+st+'" stroke-width="'+w+'" opacity="'+o+'"/>',
ellipse=(x,y,a,b,c,o=1)=>'<ellipse cx="'+n(x)+'" cy="'+n(y)+'" rx="'+n(a)+'" ry="'+n(b)+'" fill="'+c+'" opacity="'+o+'"/>',
line=(x,y,a,b,c,w=1,o=1)=>path('M'+n(x)+' '+n(y)+'L'+n(a)+' '+n(b),'none',c,w,o),
grad=(id,a,b)=>'<linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
let dark='#123e3c',pine='#225450',gold='#d7a354',red='#a6341e',cream='#fff3ce';
let s='<defs>'+grad('sky','#f4e6ce','#fff5db')+grad('river','#e8e6cf','#83b5ab')+grad('far','#7faaa2','#f7eed6')+grad('mid','#32747a','#e3e5cd')+grad('near','#10464a','#568e7e')+grad('mist','#fff7e000','#fff7e0')+'<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".64" numOctaves="3" stitchTiles="stitch"/></filter></defs>';
function tree(x,y,k,autumn=false){
let b=path('M-3 1Q4 -14 -5 -25L0 -48L-2 -24Q7 -11 3 0Z','#463d28');
for(let i=0;i<6;i++){
let a=(i%2?1:-1)*(21-i*2)*r(.75,1.28),h=-15-i*5;
b+=path('M-1 '+(h+6)+'l'+n(a*.8)+' -3  '+n(a*.2)+' -6','none','#433924',1.9);
for(let j=0;j<10;j++)b+=ellipse(a+r(-10,10),h+r(-10,-5),r(3,10),r(1.4,4),autumn?['#8e331d','#cc5228','#d9963a'][j%3]:[dark,'#164845','#396953'][j%3],.91)
}
return g(x,y,k,b)
}
function peak(x,y,w,h,grade){
let pts=[],b='',a=r(-.17,.13),rough=0;
for(let i=0;i<=74;i++){
let t=i/37-1;rough=rough*.79+r(-.037,.037);
let z=Math.min(1,Math.max(0,1-Math.pow(Math.abs(t),1.32)+rough+Math.sin(10*t)*.047+Math.sin(23*t)*.024));
pts.push([n(w*(t+a*z+.02*Math.sin(8*z))),n(-h*z)])
}
b+=path('M'+pts.join('L')+'Z','url(#'+grade+')',grade=='near'?dark:'#4e847c',.65);
for(let i=3;i<72;i++){
let [px,py]=pts[i],l=-py*r(.25,1.08),dx=r(-.26,.13)*w;
let c=rand()>.5?'#fff1be':'#0c444c';
b+=path('M'+px+' '+py+'q'+n(dx*.3)+' '+n(l*.18)+' '+n(dx*.28)+' '+n(l*.38)+'t'+n(dx*.72)+' '+n(l*.62)+'l'+n(r(-10,10))+' 0Z',c,'none',1,r(.03,.19));
if(rand()<.55)b+=line(px,py,px+dx*.22,py+l*.33,c,r(.3,1.3),.32)
if(grade!='far'&&rand()<.25)b+=tree(px,py,n(r(.06,.21)),rand()<.08);
}
b+=path('M'+pts.join('L'),'none',grade=='near'?'#debd79':'#42685a',1.1,.61);
return g(x,y,1,b)
}
function tower(x,y,k,count){
let b=path('M-45 0L-38 -9H38L45 0Z','#665c44');
for(let i=0;i<count;i++){
let scale=1-i*.105;
b+=g(0,-7-i*28,scale,path('M-29 0V-35H29V0Z','#843322')+path('M-23 -4V-30H23V-4Z','#f2cd87')+many(7,j=>line(-23+j*7.65,-31,-23+j*7.65,0,'#733222',3))+path('M-49 -36Q-38 -25 -6 -49L0 -53L6 -49Q38 -25 49 -36L41 -26Q0 -19 -41 -26Z','#123938','#754522',1.4)+path('M-50 -36Q-24 -25 0 -52Q24 -25 50 -36 M-41 -26Q0 -19 41 -26','none',gold,1.6)+line(-36,-3,36,-3,red,4)+line(-36,-5,36,-5,cream,1.2))
}
let t=-7-(count-1)*28-49*(1-(count-1)*.105);
return g(x,y,k,b+line(0,t,0,t-23,dark,2)+ellipse(0,t-12,3,4,gold))
}
function isle(x,y,k,t){
let b=ellipse(0,3,144,9,'#306c63',.24);
for(let i=0;i<12;i++){let xx=r(-130,0);b+=line(xx,r(6,25),xx+r(32,150),r(6,20),cream,1,.52)}
b+=path('M-142 0 Q-83 -3 -64 -23 L-30 -32L-9 -26L28 -31L84 -10L142 1Q-7 10 -142 0Z',pine,dark,1);
b+=many(46,i=>{let x=r(-113,113),y=r(-14,0)*(1-Math.abs(x)/115);return ellipse(x,y,r(3,17),r(1,4),[dark,'#78956a',gold][i%3],.73)});
b+=many(14,i=>{let a=(i%2?1:-1)*r(30,108);return tree(a,-24+Math.abs(a)*.16,r(.26,1.1),rand()>.62)});
if(t)b+=tower(0,-22,1,t);
return g(x,y,k,b)
}
function sail(x,y,k){
return g(x,y,k,path('M-58 -13Q-14 -2 50 -16L36 -2Q-8 5 -47 -3Z','#512f24')+path('M-51 -9Q0 -1 47 -14','none',gold,2)+line(2,0,2,-103,dark,2.5)+path('M0 -99Q-38 -62 -36 -22L0 -17Z','#b03c21')+path('M6 -89Q16 -60 37 -32L6 -22Z','#de793f')+many(5,i=>line(-13-i*5.7,-82+i*14,1,-79+i*14,'#f4b779',1.1))+path('M1 -103l-19 4 19 3Z',red)+many(16,i=>ellipse(r(-37,35),r(4,44),r(5,19),1.2,i%2?cream:red,.35)))
}
s+='<rect width="1440" height="840" fill="url(#sky)"/>'+ellipse(860,148,53,53,'#cf5732',.87);
s+=many(13,i=>peak(400+i*95,425,r(96,228),r(80,220)+(i>5?80:0),'far'));
s+='<rect y="245" width="1440" height="200" fill="url(#mist)" opacity=".9"/>';
s+=many(8,i=>peak(620+124*i,464,r(115,217),r(120,265)+(i>2?64:0),'mid'));
s+=peak(1280,470,226,307,'near')+peak(1445,462,190,382,'near')+tower(1280,171,.86,5);
s+=many(62,i=>ellipse(r(510,1470),r(323,466),r(40,280),r(2,14),'#fffbdd',.31));
s+='<rect y="445" width="1440" height="395" fill="url(#river)"/>';
s+=many(780,i=>{let x=r(0,1440),y=r(445,840);return line(x,y,x+r(4,96),y,i%3?cream:'#22726a',r(.3,1.75),r(.1,.54))});
s+=peak(12,536,249,159,'mid')+peak(35,557,125,200,'near')+peak(1420,560,260,215,'mid');
s+=isle(940,470,1.08,2)+isle(1278,554,.9,1)+isle(225,655,.99,1)+isle(744,712,.72,0);
s+=g(488,526,.95,path('M-130 0Q-107 5 -73 -26Q-2 -94 74 -26Q112 7 130 0L130 7L65 7Q0 -90 -65 7H-130Z','#b59c70',dark,2)+path('M-117 -13Q-6 -116 117 -13','none','#703f29',4)+many(13,i=>line(-114+19*i,-14-50*Math.sin(i*Math.PI/12),-114+19*i,-1-46*Math.sin(i*Math.PI/12),red,3))+tree(-83,-9,.8,true)+tree(93,-4,1.2));
s+=sail(902,658,.91)+sail(354,727,.43)+sail(633,480,.36);
s+=many(9,i=>{let x=r(555,825),y=r(104,200);return g(x,y,r(.44,1.25),path('M-16 -6Q-7 -7 0 2Q5 -8 17 -8Q6 -4 0 5Q-8 -4 -16 -6Z',dark))});
s+=peak(-6,860,330,165,'near')+peak(1430,870,420,235,'near');
s+=many(28,i=>{let a=r(0,260);return tree(i%2?a:1440-a,710+a*.53,r(.67,2.5),rand()>.68)})+tree(1408,752,4.2)+tree(15,762,3.2,true);
s+='<rect width="1440" height="840" filter="url(#paper)" opacity=".115" style="mix-blend-mode:multiply"/>';
return '<svg class="scene" viewBox="0 0 1440 840" preserveAspectRatio="'+(mobile?'xMidYMid slice':'none')+'" aria-hidden="true">'+s+'</svg>'
}
