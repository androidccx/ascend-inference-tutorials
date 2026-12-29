// 所有内容均在当前文件内。断网或直接双击 HTML，目录和搜索也能使用。
;(() => {
  const byId = id => document.getElementById(id)
  const art = byId('riverArt')
  art.innerHTML = landscape(false)
  // 给原画中的帆船加一层平移，保留画师设置的位置和比例。
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const [start, drift, time] of [['902 658',36,16],['633 480',-21,12],['354 727',28,19]]) {
      const sail = art.querySelector('g[transform^="translate(' + start + ')"]')
      if (!sail) continue
      const motion = document.createElementNS('http://www.w3.org/2000/svg','animateTransform')
      for (const [key,value] of Object.entries({
        attributeName:'transform', type:'translate', additive:'sum',
        values:'0 0;'+drift+' 1;0 0', dur:time+'s', repeatCount:'indefinite',
        calcMode:'spline', keySplines:'.45 0 .55 1;.45 0 .55 1'
      })) motion.setAttribute(key,value)
      sail.append(motion)
    }
  }

})()
