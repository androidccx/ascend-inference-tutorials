"""联网核对摘录库中的原文。运行本脚本无需本地推理框架或 GitHub 账号。"""
from concurrent.futures import ThreadPoolExecutor
from collections import defaultdict
from textwrap import dedent
from time import sleep
from urllib.request import urlopen
from extend41 import snapshot, urls
from series.added import excerpts, public_source


def collect():
    # 同一文件中可能引用了好几段。先按完整版本和路径分组，每个文件只下载一次。
    groups = defaultdict(list)
    for key, (repo, rev, path, lo, hi, _, raw) in excerpts.items():
        slug, commit = public_source(repo, rev)
        url = f'https://raw.githubusercontent.com/{slug}/{commit}/{path}'
        groups[url].append((key, lo, hi, raw))
    for key, (path, lo, hi, raw) in snapshot.items():
        repo, name = path.split('/', 1)
        source = urls[repo].replace('/blob/', '/')
        url = f'https://raw.githubusercontent.com/vllm-project/{source}{name}'
        groups[url].append((key, lo, hi, raw))
    return groups


def check(item):
    url, pieces = item
    for attempt in range(3):
        try:
            with urlopen(url, timeout=25) as response:
                lines = response.read().decode('utf-8').splitlines()
            break
        except OSError as error:
            if attempt == 2:
                return [f'{url} 无法读取，{error}']
            sleep(1 + attempt)
    failures = []
    for key, lo, hi, raw in pieces:
        # 网页行号从 1 开始。原文只允许去掉整段公共缩进，不忽略行内差异。
        original = '\n'.join(lines[lo - 1:hi])
        if len(lines) < hi or raw not in (original, dedent(original)):
            failures.append(f'{key} 与 {url} 第 {lo}–{hi} 行不一致')
    return failures


if __name__ == '__main__':
    groups = collect()
    with ThreadPoolExecutor(max_workers=6) as pool:
        errors = [err for batch in pool.map(check, groups.items()) for err in batch]
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'已逐行核对 {len(groups)} 个公开文件中的 {len(excerpts) + len(snapshot)} 段原文。')
