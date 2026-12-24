"""Learn the quick test, compare the rules and write reports/, assets/ and web/data.json."""
import json
from pathlib import Path

import matplotlib
import yaml

from .model import compare, learn

matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[2]
C = yaml.safe_load((ROOT / "config.yml").read_text())


def main():
    m, error = learn(C)
    base = compare(C, m)
    limits = [3, 4, 5, 6, 7, 8]
    by_limit = {x: {k: v["ok"] for k, v in compare({**C, "limit": x}, m).items()} for x in limits}
    by_bags = {n: compare({**C, "sort_bags": n}, m)["sort"]["ok"] for n in (0, 2, 5, 10)}
    out = {"learned": m, "mean_error_pp": error, "rules": base, "by_limit": by_limit, "by_bags_sorted": by_bags}
    (ROOT / "reports/results.json").write_text(json.dumps(out, indent=1))
    (ROOT / "web/data.json").write_text(json.dumps({"config": C, "learned": m}))
    fig, ax = plt.subplots(figsize=(8, 3.8), dpi=150)
    for k, col in (("arrive", "#777777"), ("supplier", "#a8741a"), ("test", "#1f6f9c"), ("sort", "#0f6b62")):
        ax.plot(limits, [by_limit[l][k] for l in limits], color=col, lw=2.4, marker="o", ms=4)
    for k, name, col, x, y in (("arrive", "In order of arrival", "#666666", 4.15, 24), ("supplier", "Mix by supplier history", "#a8741a", 6.25, 63), ("test", "Test and mix", "#1f6f9c", 4.45, 67), ("sort", "Test, mix, pick caps", "#0f6b62", 3.0, 82)):
        ax.text(x, y, name, color=col, bbox={"fc": "white", "ec": "none", "pad": 1})
    ax.set(ylim=(0, 104), xlabel="Most PP the buyer accepts in a lot, %", ylabel="Lots within the limit, %")
    ax.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(ROOT / "assets/limits.png")
    print(error)
    for k, v in base.items():
        print(k, {a: round(b, 1) for a, b in v.items()})
    print(by_limit, by_bags)


if __name__ == "__main__":
    main()
