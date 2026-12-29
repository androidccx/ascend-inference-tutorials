"""讲义与基础目录共用的动画检查。只读取浏览器中的文字和坐标。"""
# 在每一段内取几个时间点，确保确实发生连续位移，暂停和拖动也能还原同一帧。
probe="""film=>{
 const find=x=>film.querySelector('[data-part="'+x+'"]')
 const slide=find('seek'),stage=find('scene'),tabs=film.querySelectorAll('[data-jump]')
 const result=[],issues=new Set()
 const jump=value=>{slide.value=value;slide.dispatchEvent(new Event('input'))}
 for(let n=0;n<4;n++){
  let states=new Set(),positions=new Set()
  for(const q of [0,12,35,50,77,102,125,154,187,218,246]){
   jump(n*250+q)
   const svg=stage.querySelector('svg')
   if(!svg||!tabs[n].matches('[aria-pressed=true]'))throw Error('动画段落错位')
   if(/undefined|NaN|Infinity/.test(stage.innerHTML))throw Error('数据无效')
   states.add(stage.innerHTML)
   positions.add([...stage.querySelectorAll('g[transform]')].map(el=>el.getAttribute('transform')).join(' '))
   const area=svg.getBoundingClientRect()
   for(const txt of svg.querySelectorAll('text')){
    let visible=true
    for(let g=txt.parentNode;g!==svg;g=g.parentNode){
      if(g.hasAttribute('opacity')&&+g.getAttribute('opacity')<.2)visible=false
    }
    if(!visible)continue
    const b=txt.getBoundingClientRect()
    if(b.left+1<area.left||b.right>area.right+1||b.top+1<area.top||b.bottom>area.bottom+1)issues.add(n+' '+txt.textContent)
   }
  }
  const last=stage.innerHTML
  jump(8);jump(n*250+246)
  if(last!==stage.innerHTML)throw Error('前后拖动结果不同')
  result.push([find('stepText').textContent,states.size,positions.size])
 }
 jump(1000)
 if(!find('play').textContent.includes('重播'))throw Error('结尾状态')
 return [result,[...issues]]
}"""
