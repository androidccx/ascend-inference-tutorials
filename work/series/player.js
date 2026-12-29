// 每段动画共用一条时间轴。进度条、逐步查看和自动播放读取同一份状态。
;(()=>{
const notes=/*NOTES*/{}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const teal='#0a695f',red='#ac432e',gold='#f4cc8f',dark='#183f3c',soft='#c5e1d5',ivory='#fffef6',gray='#dfe6db',ink2='#4e6760'
const clamp=f=>Math.max(0,Math.min(1,f))
const ease=f=>f*f*(3-2*f)
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
// 视图统一用 400 × 210 的坐标。文字和卡片按中心定位，移动时保持对齐。
const ink=(x,y,msg,sz=16,color=dark,wt=600)=>`<text x="${x}" y="${y}" font-size="${sz}" font-weight="${wt}" fill="${color}" text-anchor="middle" dy=".34em">${msg}</text>`
const rect=(x,y,w,h,c,r=6,attr='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${attr}/>`
const card=(x,y,w,msg,c=ivory,h=34,sz=16)=>rect(x-w/2,y-h/2,w,h,c,7,c===ivory?'stroke="#aec8ba"':'')+ink(x,y,msg,sz,[teal,red,dark].includes(c)?ivory:dark)
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const line=(d,c='#89aa9b',w=2,dash='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-dasharray="${dash||'none'}"/>`
// 移动、显现、淡出、增长、旋转都按当前时间求值。后退时不累积误差。
function cue(type,a,b,html,params=''){
 return `<g data-cue="${type} ${a} ${b} ${params}">${html}</g>`
}
const show=(a,html,b=a+.1)=>cue('show',a,b,html)
const hide=(a,html,b=a+.1)=>cue('hide',a,b,html)
const move=(a,b,x,y,html)=>cue('move',a,b,html,x+' '+y)
const grow=(a,b,x,y,html)=>cue('grow',a,b,html,x+' '+y)
const turn=(a,b,x,y,start,end,html)=>cue('turn',a,b,html,[x,y,start,end].join(' '))
// 用路径的真实长度确定运动位置。空标签画成小球，带标签时显示正在搬运的数据。
function fly(d,a,b,msg='',c=red,width=42){
 const token=msg?card(0,0,width,msg,c,26,15):dot(0,0,7,c)+dot(-2,-2,2,ivory)
 return cue('fly',a,b,'<path d="'+d+'" fill="none"/><g>'+token+'</g>')
}
function bind(g){
 const [type,...nums]=g.dataset.cue.split(' '),[a,b,x,y,start,end]=nums.map(Number)
 const length=type==='fly'?g.firstChild.getTotalLength():0
 return u=>{
  const q=clamp((u-a)/(b-a)),f=ease(q)
  if(type==='show'||type==='hide')g.setAttribute('opacity',type==='show'?f:1-f)
  if(type==='move')g.setAttribute('transform',`translate(${x*f} ${y*f})`)
  if(type==='grow')g.setAttribute('transform',`translate(${x*(1-f)} ${y*(1-f)}) scale(${f} ${f})`)
  if(type==='stretch')g.setAttribute('transform',`translate(${x*(1-f)} 0) scale(${f} 1)`)
  if(type==='rise')g.setAttribute('transform',`translate(0 ${y*(1-f)}) scale(1 ${f})`)
  if(type==='turn')g.setAttribute('transform',`rotate(${start+(end-start)*f} ${x} ${y})`)
  if(type==='fly'){
   g.setAttribute('opacity',clamp(Math.min(q,1-q)*9))
   if(q>0&&q<1){
    const p=g.firstChild.getPointAtLength(length*f)
    g.lastChild.setAttribute('transform',`translate(${p.x} ${p.y})`)
   }else g.lastChild.removeAttribute('transform')
  }
 }
}
/*HELPERS*/
const scenes={
/*SCENES*/
}
let active=null
for(const film of document.querySelectorAll('[data-film]')){
 const key=film.dataset.film, steps=notes[key]
 const find=name=>film.querySelector('[data-part="'+name+'"]')
 const stage=find('scene'),caption=find('stepText'),slider=find('seek'),btn=find('play'),speed=find('speed')
 const tabs=[...film.querySelectorAll('[data-jump]')]
 const length=4800, end=steps.length*length
 let t=0,n=-1,run=false,limit=end,then=0,raf=0,auto=!reduced,updates=[]
 const pause=()=>{
  cancelAnimationFrame(raf);run=false
  if(active===pause)active=null
  btn.textContent=t>=end?'↻ 重播':'▶ 播放'
 }
 function paint(){
  const i=Math.min(steps.length-1,Math.floor(t/length))
  if(i!==n){
   n=i
   stage.innerHTML='<svg aria-hidden="true" viewBox="0 0 400 210">'+scenes[key](n)+'</svg>'
   updates=[...stage.querySelectorAll('[data-cue]')].map(bind)
   find('stepNum').textContent=(n+1)+' / '+steps.length
   caption.textContent=steps[n]
   tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
   find('prev').disabled=n===0
   find('next').disabled=n===steps.length-1
  }
  // 留出最后一小段时间读静止画面。偏好减少动态时直接显示各段结尾。
  const u=reduced?1:clamp((t/length-n)/.80)
  updates.forEach(fn=>fn(u))
  slider.value=Math.round(t/end*1000)
  slider.setAttribute('aria-valuetext',tabs[n].textContent+'，'+Math.round(t/end*100)+'%')
  slider.style.setProperty('--percent',100*t/end+'%')
 }
 function tick(now){
  if(!run)return
  t=Math.min(limit,t+Math.max(0,now-then)*Number(speed.value))
  then=now;paint()
  if(t>=limit){pause();return}
  raf=requestAnimationFrame(tick)
 }
 function play(stop=end){
  if(active)active()
  limit=stop;run=true;active=pause;then=performance.now()
  btn.textContent='Ⅱ 暂停'
  raf=requestAnimationFrame(tick)
 }
 // 单步模式演完本段后停下，读者可以反复看同一段。
 function jump(i){
  auto=false;pause()
  t=i*length;paint()
  if(reduced){t=(i+1)*length-(i===steps.length-1?0:1);paint();pause()}
  else play((i+1)*length-(i===steps.length-1?0:1))
 }
 tabs.forEach((b,i)=>b.onclick=()=>jump(i))
 find('prev').onclick=()=>jump(n-1)
 find('next').onclick=()=>jump(n+1)
 btn.onclick=()=>{
  auto=false
  if(run){pause();return}
  if(t>=end){t=0;paint()}
  play()
 }
 find('restart').onclick=()=>{auto=false;pause();t=0;paint();play()}
 slider.oninput=()=>{auto=false;pause();t=end*Number(slider.value)/1000;paint();pause()}
 speed.onchange=()=>{then=performance.now()}
 paint()
 // 到达读者视野才开始播放。手动调整后不会被自动播放抢走进度。
 const watcher=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting||entry.intersectionRatio<.12){if(run)pause();return}
  if(auto&&entry.intersectionRatio>=.58&&!document.hidden&&!active){auto=false;play()}
 },{threshold:[0,.12,.58]})
 watcher.observe(stage)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&run)pause()})
}
})()
