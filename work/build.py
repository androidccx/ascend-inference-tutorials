from pathlib import Path
import json
from series.pathways import routes
w = Path("work")
out = Path("outputs")
out.mkdir(exist_ok=True)
text = (w/"page.html").read_text(encoding="utf8")
# 单课页也用总览中的方向名称和锚点。调整系列顺序时，两个入口会一起更新。
route_links = ''.join(
    f'<a href="directory-{anchor}.html"><span><i>{i:02}</i>{short}</span><small>{len(keys)} 个系列</small></a>'
    for i,(anchor,short,_,_,keys) in enumerate(routes,1)
)
text = text.replace('<!--DIRECTIONS-->', route_links)
for mod in ("land","book","lab","plan","game"):
    text = text.replace("/*"+mod.upper()+"*/", (w/(mod+".js")).read_text(encoding="utf8"))
probe = (out/"kv_probe.py").read_text(encoding="utf8")
text = text.replace("/*PROBE*/''", json.dumps(probe, ensure_ascii=False).replace("<", r"\u003c"))
(out/"kv-cache-ascend.html").write_text(text,encoding="utf8")
