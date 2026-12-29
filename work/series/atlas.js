// 首页搜索读取构建时生成的讲义索引，七个目录各自保存题目和解析。
;(() => {
  const byId = id => document.getElementById(id)
  // 网站和离线包共用同一个首页。直接打开文件时保留在线入口，避免在解压目录里找 ZIP。
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    const edition = byId('edition')
    // 使用相对地址，让项目位于 GitHub Pages 的仓库子目录时也能下载。
    edition.href = 'ascend-inference-series.zip'
    edition.download = 'ascend-inference-series.zip'
    edition.textContent = '↓ 下载离线包'
    edition.title = '下载全部课程，完整解压后打开 index.html'
    byId('edition-note').textContent = '在页首选择「下载离线包」，将 ZIP 全部解压到一个文件夹，再用浏览器打开 index.html。'
  }
  const [rows, legacy] = JSON.parse(byId('search-index').textContent)
  // 旧总目录中的方向和系列书签，跳到新的对应目录。
  function followBookmark() {
    const key = location.hash.slice(1)
    if (Object.hasOwn(legacy,key)) location.replace(legacy[key])
  }
  followBookmark()
  addEventListener('hashchange',followBookmark)
  const directory = byId('directory'), lookup = byId('lookup'), results = byId('results')
  const clear = byId('clearQuery'), hits = byId('hits')
  const panorama = document.querySelector('.panorama')
  const index = []
  // 让 block_size、Block Size 和 blocksize，以及带逗号的字节数都能查到同一讲。
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[\s·,_，、.。－–\-/?？]+/g,'')
  const add = (a,where,title,details,keywords,group='') => {
    const tokens = (title+' '+details+' '+keywords+' '+group).toLowerCase().match(/[a-z]+/g) || []
    index.push({a,where,title,details,heading:normalize(title),tokens,aliases:keywords.split(' ').map(normalize),
      specific: normalize(title+' '+details+' '+keywords), group:normalize(group)})
  }
  for (const row of rows) add(...row)
  for (const link of document.querySelectorAll('.plans a')) {
    add(link.getAttribute('href'),'专题延伸 · 相关阅读',link.previousElementSibling.textContent,link.textContent,'专题延伸')
  }

  // 结果中的问题和链接来自已生成的讲义。只写文本，不把用户输入当成 HTML。
  function resultRow(entry, term) {
    const row = document.createElement('a'), where = document.createElement('small')
    const main = document.createElement('div'), title = document.createElement('strong')
    const detail = document.createElement('small')
    row.href = entry.a
    where.textContent = entry.where
    const pos = entry.title.toLowerCase().indexOf(term.toLowerCase())
    if (pos >= 0) {
      const mark = document.createElement('mark')
      mark.textContent = entry.title.slice(pos,pos+term.length)
      title.append(entry.title.slice(0,pos),mark,entry.title.slice(pos+term.length))
    } else title.textContent = entry.title
    main.append(title)
    if (entry.details) { detail.textContent = entry.details; main.append(detail) }
    row.append(where,main)
    return row
  }
  // 标题命中优先，再查正文中的问题和别名，最后列出所属系列的其他讲目。
  function search() {
    const term = lookup.value.trim(), query = normalize(term)
    const searching = Boolean(query)
    directory.hidden = searching
    results.hidden = !searching
    clear.hidden = !lookup.value
    document.querySelector('.searchbox kbd').hidden = !clear.hidden
    hits.replaceChildren()
    if (!searching) return
    const words = term.split(/\s+/).map(normalize).filter(Boolean)
    const matches = []
    for (const item of index) {
      // 短缩写按整词找。例如 EP 表示专家并行，DeepSeek 中间的 ep 不算。
      if (/^[a-z]{1,2}$/.test(query) && !item.tokens.includes(query)) continue
      const all = item.specific + ' ' + item.group
      if (!all.includes(query) && !words.every(word=>all.includes(word))) continue
      const priority = item.heading === query || item.heading.startsWith(query) ? 0 :
        item.heading.includes(query) ? 1 : item.aliases.includes(query) ? 2 :
        item.specific.includes(query) ? 3 : words.every(w=>item.specific.includes(w)) ? 4 : 5
      matches.push({item, priority})
    }
    matches.sort((x,y)=>x.priority-y.priority)
    byId('status').textContent = matches.length ? '找到 '+matches.length+' 个入口' :
      '没有找到相关内容，试试“分组”“DP1”或“图捕获”'
    hits.append(...matches.map(({item})=>resultRow(item,term)))
  }

  // 从讲义回退后保留搜索词。只记录在这条浏览记录里。
  function remember() {
    try {
      history.replaceState({query:lookup.value},'')
    } catch (_) { /* 个别离线阅读器不支持修改历史记录，仍可正常跳转。 */ }
  }
  function restore() {
    lookup.value = history.state?.query || ''
    search()
  }
  function startSearch() {
    search()
    remember()
    if (panorama.getBoundingClientRect().bottom !== 0) {
      window.scrollTo(0,window.scrollY+panorama.getBoundingClientRect().bottom)
    }
  }
  function showDirectory() {
    lookup.value = ''
    startSearch()
    lookup.focus({preventScroll:true})
  }
  clear.onclick = byId('showAll').onclick = showDirectory
  for (const button of document.querySelectorAll('.popular button')) {
    button.onclick = () => {
      lookup.value = button.textContent
      startSearch()
      lookup.focus({preventScroll:true})
      lookup.select()
    }
  }
  lookup.addEventListener('input',startSearch)
  document.addEventListener('keydown',event=>{
    if (event.isComposing || event.altKey) return
    if ((event.key==='/' && !event.ctrlKey && event.target!==lookup) ||
        ((event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='k')) {
      event.preventDefault()
      lookup.focus({preventScroll:true})
      lookup.select()
      startSearch()
    } else if (event.key==='Escape' && lookup.value) {
      event.preventDefault()
      showDirectory()
    } else if (event.key==='Enter' && event.target===lookup && !results.hidden) {
      event.preventDefault()
      hits.querySelector('a')?.click()
    }
  })
  // 搜索时目录暂时隐藏。打开同页的动画或目录前，先恢复正文再定位。
  document.addEventListener('click',event=>{
    const link = event.target.closest('a[href^="#"]')
    if (link && !results.hidden) {
      lookup.value = ''
      search()
      remember()
    }
  })
  addEventListener('pageshow',restore)
  addEventListener('popstate',event=>{if(event.state) restore()})
  restore()
})()
