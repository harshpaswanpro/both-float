"""Bags of HDPE flakes with an unknown share of PP, and four ways to group them into granule lots.
web/model.js is the same model."""
import math

import numpy as np

RULES = ["arrive", "supplier", "test", "sort"]


class Rng:
    """mulberry32. One stream a day, so that every rule meets the same bags."""

    def __init__(self, seed):
        self.s = seed * 2654435761 & 0xFFFFFFFF

    def u(self):
        self.s = self.s + 0x6D2B79F5 & 0xFFFFFFFF
        t = (self.s ^ self.s >> 15) * (self.s | 1) & 0xFFFFFFFF
        t ^= t + ((t ^ t >> 7) * (t | 61) & 0xFFFFFFFF) & 0xFFFFFFFF
        return (t ^ t >> 14) / 4294967296

    def n(self):
        a, b = self.u(), self.u()
        return math.sqrt(-2 * math.log(1 - a)) * math.cos(2 * math.pi * b)


def suppliers(c):
    r = Rng(77)
    return [c["usual"][0] * math.exp(c["usual"][1] * r.n()) for _ in range(c["suppliers"])]


def bags(c, day):
    """One truck brings a few bags from one supplier, so neighbours in the queue are alike."""
    r, sup, out = Rng(day * 7919 + 13), suppliers(c), []
    while len(out) < c["batches"]:
        s, k = int(r.u() * c["suppliers"]), 2 + int(r.u() * 4)
        for _ in range(min(k, c["batches"] - len(out))):
            pp = min(40.0, sup[s] * math.exp(c["batch_spread"] * r.n()))
            a, b, d = r.n(), r.n(), r.n()
            z = c["noise"]
            # infrared reads a little low, melt flow rises with PP, cap pieces miss the white caps
            read = [0.9 * pp + z[0] * a, 6 + 0.8 * pp + z[1] * b, 0.7 * pp + z[2] * d]
            out.append({"id": len(out), "s": s, "pp": pp, "read": read})
    return out


def learn(c):
    """Linear regression from the three readings to the laboratory result, on other days."""
    rows, d = [], 100001
    while len(rows) < 2 * c["learn_bags"]:
        rows += bags(c, d)
        d += 1
    X = np.array([[1, *b["read"]] for b in rows])
    y = np.array([b["pp"] for b in rows])
    n = c["learn_bags"]
    w = np.linalg.lstsq(X[:n], y[:n], rcond=None)[0]
    past = [float(np.mean([b["pp"] for b in rows[:n] if b["s"] == s] or [y[:n].mean()])) for s in range(c["suppliers"])]
    e = lambda p: float(np.abs(p - y[n:]).mean())
    return {"w": w.tolist(), "past": past}, {"test": e(X[n:] @ w), "supplier": e(np.array([past[b["s"]] for b in rows[n:]])), "infrared": e(X[n:, 1] / 0.9)}


def guess(m, b, rule):
    return m["past"][b["s"]] if rule == "supplier" else max(0.0, sum(w * x for w, x in zip(m["w"], [1, *b["read"]])))


def plan(c, m, day, rule):
    """Returns the day's bags and the lots, each a list of five bags in the order they are melted."""
    bs, size = bags(c, day), c["batches"] // c["lots"]
    if rule == "arrive":
        return bs, [bs[i:i + size] for i in range(0, len(bs), size)]
    for b in bs:
        b["guess"] = guess(m, b, rule)
    order = sorted(bs, key=lambda b: (-b["guess"], b["id"]))
    if rule == "sort":
        for b in order[:c["sort_bags"]]:
            b["was"] = b["pp"]
            b["pp"] *= 1 - c["sort_removes"]
            b["guess"] *= 1 - c["sort_removes"]
        order.sort(key=lambda b: (-b["guess"], b["id"]))
    # if the whole day is too high, give up on the worst lots and keep the others good
    give = 0
    while give < c["lots"] - 1 and sum(b["guess"] for b in order[give * size:]) / (len(order) - give * size) > c["limit"] - c["margin"]:
        give += 1
    good = [[] for _ in range(c["lots"] - give)]
    for b in order[give * size:]:
        min((g for g in good if len(g) < size), key=lambda g: (sum(x["guess"] for x in g), len(g))).append(b)
    return bs, good + [order[i * size:(i + 1) * size] for i in range(give)]


def share(lot):
    return sum(b["pp"] for b in lot) / len(lot)


def compare(c, m, days=None):
    n, out, ton = days or c["days"], {}, c["batches"] * c["bag"] / c["lots"] / 1000
    for r in RULES:
        v = [share(l) for d in range(1, n + 1) for l in plan(c, m, d, r)[1]]
        ok = sum(x <= c["limit"] for x in v) / len(v)
        out[r] = {"ok": 100 * ok, "tons": ok * ton * c["lots"], "worst": float(np.quantile(v, 0.95)), "spread": float(np.std(v))}
    return out
