"""从实际首页找出学习页，并核对各子目录里是否有对应的练习。"""
def discover_courses(page):
    directions = page.eval_on_selector_all('.harbor', 'els=>els.map(e=>e.href)')
    assert len(set(directions)) == len(directions) == 7
    courses, lessons = [], []
    count = 0
    for url in directions:
        page.goto(url)
        books = page.eval_on_selector_all('.volume', 'els=>els.map(e=>[e.dataset.key,e.href])')
        ids = page.eval_on_selector_all('.practice', 'els=>els.map(e=>e.id)')
        assert books and ids == ['quiz-'+key for key,_ in books], url
        courses.extend(books)
        lessons.extend(page.eval_on_selector_all('.lesson', 'els=>els.map(e=>e.href)'))
        count += page.locator('.practice fieldset').count()
    assert len(courses) == len(set(url for _, url in courses)) == 23
    assert len(set(lessons)) == len(lessons) == count == 106
    return courses
