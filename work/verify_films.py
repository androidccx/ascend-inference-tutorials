"""用浏览器验证离线动画。只收集 DOM、文本和数值，不采集图像。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from series.films import films
from navigation_check import discover_courses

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
with sync_playwright() as pl:
 b=pl.chromium.launch(channel='msedge',headless=True)
 t=b.new_page(viewport={'width':1280,'height':880},reduced_motion='no-preference')
 t.set_default_timeout(3200)
 errors=[]
 t.on('pageerror',lambda err:errors.append(str(err)))
 home=Path('outputs/index.html').resolve().as_uri()
 t.goto(home)
 pages=[url for _,url in discover_courses(t)]
 seen=[]
 for link in [home]+pages:
    t.goto(link)
    assert t.evaluate("""()=>{const ids=[...document.querySelectorAll('[id]')].map(x=>x.id);return new Set(ids).size===ids.length}""")
    assert t.evaluate("""()=>[...document.querySelectorAll('a[href^="#"]')].every(a=>document.getElementById(a.hash.slice(1)))""")
    for f in t.locator('[data-film]').all():
        k=f.get_attribute('data-film')
        seen.append(k)
        data,issues=f.evaluate(probe)
        assert [x[0] for x in data]==films[k][3]
        assert all(x[1]>2 for x in data),data
        print(k, '运动状态', [(s,p) for note,s,p in data], '越界',issues,flush=True)
        f.locator('[data-part=speed]').select_option('2')
        f.locator('[data-part=restart]').click()
        f.locator('[data-part=seek]').evaluate("el=>new Promise(r=>{if(el.value>4)r();else{const id=setInterval(()=>{if(el.value>4){clearInterval(id);r()}},25);setTimeout(()=>{clearInterval(id);r()},1500)}})")
        assert f.locator('[data-part=play]').inner_text().endswith('暂停')
        f.locator('[data-part=play]').click()
        pos=f.locator('[data-part=seek]').input_value()
        assert 0<int(pos)<250,(k,pos)
        t.wait_for_timeout(100)
        assert f.locator('[data-part=seek]').input_value()==pos
    for w in [1280,940,768,390,320]:
        t.set_viewport_size({'width':w,'height':800})
        assert t.evaluate('document.documentElement.scrollWidth')==w,(w,link)
        assert t.evaluate("""()=>[...document.querySelectorAll('.cinema button, .cinema select, .stage, .cinema input')].every(e=>e.getBoundingClientRect().right<=innerWidth && e.getBoundingClientRect().left>=0)""")
    t.set_viewport_size({'width':1280,'height':880})
    assert not errors,errors
 assert sorted(seen)==sorted(films)
 t.goto(home)
 t.locator('.cinema').scroll_into_view_if_needed()
 t.click('[data-jump="2"]')
 t.select_option('#speed','2')
 t.wait_for_function("document.querySelector('#play').innerText.includes('播放')")
 assert t.inner_text('#stepNum')=='3 / 4'
 print('通过',len(seen),'段动画、',4*len(seen),'个片段，暂停与重播正常')
 b.close()
