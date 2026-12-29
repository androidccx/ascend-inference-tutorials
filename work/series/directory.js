// 一个子目录有多份独立练习。每次提交只读当前表单，避免别的系列一起被评分。
;(() => {
  const fold = document.getElementById('fold')
  const books = document.getElementById('lesson-books')
  fold.onclick = () => {
    const compact = books.classList.toggle('compact')
    fold.textContent = compact ? '展开讲目' : '只看系列'
    fold.setAttribute('aria-expanded', String(!compact))
    document.getElementById('lessons').scrollIntoView()
  }

  for (const form of document.querySelectorAll('.practice form')) {
    const panel = form.closest('details')
    const grade = form.querySelector('.grade')
    const status = panel.querySelector('summary em')
    const fields = Array.from(form.querySelectorAll('fieldset'))
    const storeKey = 'ascend-practice-1-' + form.dataset.series
    const values = () => fields.map(field => field.querySelector(':checked')?.value ?? null)
    function save(submitted) {
      // 只在当前标签页保留答案。禁用浏览器存储时，单次批改仍可正常使用。
      try {
        sessionStorage.setItem(storeKey, JSON.stringify({answers:values(),submitted}))
      } catch (_) {}
    }
    function clearGrade(filled = values().filter(x=>x!==null).length) {
      for (const feedback of form.querySelectorAll('.explain')) feedback.hidden = true
      grade.textContent = ''
      status.textContent = filled ? '已选 '+filled+' / '+fields.length : '开始练习'
    }
    function check() {
      let right = 0, empty = 0
      const answers = values()
      fields.forEach((field, i) => {
        const picked = answers[i]
        const correct = picked === field.dataset.correct
        const note = field.querySelector('.explain')
        if (correct) right++
        if (picked === null) empty++
        note.classList.toggle('ok',correct)
        note.classList.toggle('miss',!correct)
        note.querySelector('b').textContent = correct ? '正确。' :
          picked===null ? '还没有选择，可以先回看讲义。' : '再想一想。'
        note.querySelector('span').hidden = picked === null
        note.hidden = false
      })
      status.textContent = '答对 '+right+' / '+fields.length
      grade.textContent = status.textContent+' 题。'+(empty ? '还有 '+empty+' 题未选。' : '')+'解析已显示在每题下方。'
    }
    form.addEventListener('submit', event=>{
      event.preventDefault()
      check()
      save(true)
      grade.focus({preventScroll:true})
      grade.scrollIntoView({block:'nearest'})
    })
    form.addEventListener('change', ()=>{clearGrade();save(false)})
    form.addEventListener('reset', ()=>{
      // reset 触发时单选框还没有清空。立即清除本组记录，防止马上离开页面时再次读到旧答案。
      try { sessionStorage.removeItem(storeKey) } catch (_) {}
      clearGrade(0)
      panel.scrollIntoView()
    })
    try {
      const previous = JSON.parse(sessionStorage.getItem(storeKey))
      if (previous?.answers?.length === fields.length) {
        fields.forEach((field,i)=>{
          const options = Array.from(field.querySelectorAll('input'))
          for (const opt of options) opt.checked = opt.value===previous.answers[i]
        })
        if (previous.submitted) check()
        else clearGrade()
      }
    } catch (_) {}
  }
  // 从讲义点“练习题”后，自动展开对应系列。其他练习保持原来的展开状态。
  function openQuiz() {
    const panel = document.getElementById(location.hash.slice(1))
    if (panel?.matches('.practice')) {
      panel.open = true
      panel.scrollIntoView()
    }
  }
  document.addEventListener('click',e=>{
    const a = e.target.closest('a[href^="#quiz-"]')
    if (a && location.hash===a.hash) openQuiz()
  })
  addEventListener('hashchange',openQuiz)
  openQuiz()
  const tabs = document.querySelectorAll('.dir-tabs a')
  const exercise = document.getElementById('exercises')
  function markTab() {
    const practicing = exercise.getBoundingClientRect().top <= 105 ||
      window.scrollY+innerHeight >= document.documentElement.scrollHeight-2
    tabs[0].classList.toggle('chosen',!practicing)
    tabs[1].classList.toggle('chosen',practicing)
  }
  addEventListener('scroll',markTab,{passive:true})
  addEventListener('resize',markTab)
  markTab()
})()

// 根据链接展开一项。让检索、课程链接和浏览器后退都能打开同一段动画。
;(() => {
  const menu = document.querySelector('.base-menu')
  const choices = [...menu.querySelectorAll('a')]
  function openTopic() {
    const selected = choices.find(link => link.hash === location.hash)
    if (!selected && !['#basics',''].includes(location.hash)) return
    for (const link of choices) {
      const active = link === selected
      link.setAttribute('aria-expanded', String(active))
      document.getElementById(link.hash.slice(1)).hidden = !active
    }
    if (selected) {
      const target = document.getElementById(selected.hash.slice(1))
      target.querySelector('h3').focus({preventScroll:true})
      target.scrollIntoView({block:'start',behavior:'instant'})
    } else if (location.hash === '#basics') {
      document.getElementById('basics').scrollIntoView({block:'start',behavior:'instant'})
    }
  }
  addEventListener('hashchange',openTopic)
  openTopic()
})()
