"""静态检查所有站内跳转，随后把可独立使用的文件打包。"""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from series.added import course_path
from series.pathways import routes

root = Path("outputs").resolve()
# 只打包课程目录登记的网页。临时预览和历史页面即使还留在输出目录，也不会被发布。
published = ["index.html", "kv-cache-ascend.html", "deepseek-v41-inference.html"]
for slug, _, _, _, keys in routes:
    published.append(f"directory-{slug}.html")
    published.extend(course_path(key) for key in keys)
assert len(set(published)) == len(published)
pages = sorted(root / name for name in published)
entries = pages + [root / "kv_probe.py"]

class Links(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids, self.links = set(), []
        self.path = path
        src = path.read_text(encoding="utf-8")
        for marker in ("<!--LOCAL:", "<!--FILM:", "<!--LESSON ", "@page("):
            assert marker not in src, (path, marker)
        self.feed(src)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            assert attrs["id"] not in self.ids, (self.path, attrs["id"])
            self.ids.add(attrs["id"])
        if tag == "a" and "href" in attrs:
            self.links.append(attrs["href"])

# 同一页的锚点以及跨目录的相对路径，都按解压后的位置解析。
docs = {p: Links(p) for p in pages}
count = 0
for page, doc in docs.items():
    for link in doc.links:
        dest = urlsplit(link)
        if dest.scheme or dest.netloc:
            continue
        target = (page.parent / unquote(dest.path)).resolve() if dest.path else page
        assert target in entries, (page, link)
        if dest.fragment:
            assert unquote(dest.fragment) in docs[target].ids, (page, link)
        count += 1
print(len(pages), '个 HTML，', count, '个站内链接正常')

# 授权声明随离线包一起分发。只收录已检查的教材和声明，不打包工作目录。
files = {entry.relative_to(root).as_posix(): entry for entry in entries}
for notice in sorted(Path("third-party").glob("*.txt")):
    files[notice.as_posix()] = notice

# 写到临时文件，读回内容和源文件逐一比较，全部通过后再换掉旧包。
output = root / "ascend-inference-series.zip"
temp = output.with_suffix(".tmp")
with ZipFile(temp, "w") as archive:
    for name, entry in files.items():
        # 固定 ZIP 内的时间和权限，同一环境重复构建时不因文件时间变化产生差异。
        info = ZipInfo(name)
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        archive.writestr(info, entry.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
with ZipFile(temp) as archive:
    assert archive.testzip() is None
    assert set(archive.namelist()) == set(files)
    for name, entry in files.items():
        assert archive.read(name) == entry.read_bytes()
temp.replace(output)
print('离线包读回成功，共', len(files), '个文件，', output.stat().st_size, '字节')
