"""一页千帆 · 分页 KV Cache 数值实验。运行 python kv_probe.py

只用 Python 标准库。用小向量模拟单层分组查询注意力和当前输出门。
本实验验证寻址、混批和因果可见性，不加载模型，不调用 vLLM 或 NPU。
"""
from functools import lru_cache
from math import cos, exp, sin, sqrt

BLOCK = 128
Q_HEADS, KV_HEADS, DIM = 4, 2, 4  # 每两个查询头共享一组 K/V
TABLE = {"A": [7, 2, 5], "B": [4]}
EPS = 1e-12  # 只适用于本实验中顺序相同的 Python 浮点运算


def slot(req, pos):
    """先查请求的逻辑页对应哪个物理块，再加块内偏移。"""
    page, offset = divmod(pos, BLOCK)
    return TABLE[req][page] * BLOCK + offset


def project(req, pos):
    """用确定性的输入代替权重投影。位置和请求都会影响数值，便于发现串读。"""
    token = (pos * 17 + (11 if req == "A" else 59)) % 97
    x = 0.07 * token + 0.023 * pos

    def heads(count, phase):
        return tuple(tuple(sin(x * (j + 1) + phase + h * 0.8)
                           for j in range(DIM)) for h in range(count))

    query = heads(Q_HEADS, 0.2)
    key = heads(KV_HEADS, 1.1)
    value = heads(KV_HEADS, 2.7)
    gate = 1 / (1 + exp(-cos(x)))
    return query, (key, value), gate


def attention(query, history, gate):
    """history 按逻辑顺序存放可见的 (K,V)，包含当前位置。"""
    result = []
    for h, q in enumerate(query):
        group = h // (Q_HEADS // KV_HEADS)
        scores = [sum(a * b for a, b in zip(q, k[group])) / sqrt(DIM)
                  for k, _ in history]
        # 减去最大分数再取指数，降低溢出的风险，归一化后即 softmax。
        peak = max(scores)
        weights = [exp(s - peak) for s in scores]
        denom = sum(weights)
        for j in range(DIM):
            weighted = sum(w * v[group][j] for w, (_, v) in zip(weights, history))
            result.append(gate * weighted / denom)
    return tuple(result)


@lru_cache(maxsize=None)
def reference(req, pos):
    # 基准路径不访问页表。每次独立生成整个前缀，只记住最终答案供不同测试复用。
    q, _, gate = project(req, pos)
    history = [project(req, i)[1] for i in range(pos + 1)]
    return attention(q, history, gate)


def distance(a, b):
    return max(abs(x - y) for x, y in zip(a, b))


def run_case(name, batches):
    # 池中只放 K/V。每轮可以同时调度多个请求，各自追加不同数量的 token。
    pool = {}
    lengths = {"A": 0, "B": 0}
    worst = 0.0
    count = 0
    for batch in batches:
        work = []
        for req, size in batch:
            start = lengths[req]
            lengths[req] += size
            work.extend((req, p) for p in range(start, lengths[req]))
        # 展平顺序变化时，slot_mapping 必须跟着变化。
        mapping = [slot(req, p) for req, p in work]
        for (req, p), dst in zip(work, mapping):
            if dst in pool:
                raise AssertionError(f"意外覆盖 {req} p={p} slot={dst}")
            pool[dst] = project(req, p)[1]
        # 本轮先写完所有 K/V，读时仍须屏蔽同一分块里靠后的 token。
        for req, p in work:
            q, _, gate = project(req, p)
            visible = [pool[slot(req, i)] for i in range(p + 1)]
            got = attention(q, visible, gate)
            error = distance(got, reference(req, p))
            if not error <= EPS:
                raise AssertionError(f"{name} 首次偏离 {req} p={p} 误差={error}")
            worst = max(worst, error)
            count += 1
    print(f"通过  {name}，核对 {count} 个位置，最大绝对误差 {worst:.3g}")
    return pool


def main():
    positions = [0, 126, 127, 128, 254, 255, 256]
    actual = [slot("A", p) for p in positions]
    # 独立写出预期地址。若读和写同时用错同一公式，单看输出可能发现不了。
    if actual != [896, 1022, 1023, 256, 382, 383, 640] or slot("B", 5) != 517:
        raise AssertionError("槽号不符合手算结果")
    print("A 的位置与槽号", dict(zip(positions, actual)), "B 的位置 5 对应槽 517")
    run_case("首个 token 后逐步解码", [[("A", 1)] for _ in range(257)])
    run_case("跨页分块预填充", [[("A", 127)], [("A", 3)], [("A", 127)]])
    prefix = [("A", 128), ("B", 5)]
    pool = run_case("混批 A、B", [prefix, [("A", 1), ("B", 1)]])
    swapped = run_case("换序 B、A", [prefix, [("B", 1), ("A", 1)]])
    if pool != swapped:
        raise AssertionError("批次换序后，缓存内容不一致")

    # 故意把 A 的最后一行换成 B 的数据，验证测试能发现错误。
    q, _, gate = project("A", 128)
    wrong = [pool[slot("A", i)] for i in range(128)] + [pool[slot("B", 5)]]
    delta = distance(attention(q, wrong, gate), reference("A", 128))
    if not delta > EPS:
        raise AssertionError("未能识别混批串读")
    print(f"成功检出故意注入的串读，A 在 p=128 的最大绝对误差为 {delta:.6g}")


if __name__ == "__main__":
    main()
