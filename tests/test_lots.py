import json
import subprocess
from pathlib import Path

import pytest
import yaml

from lots.model import RULES, compare, learn, plan, share

ROOT = Path(__file__).resolve().parents[1]
C = yaml.safe_load((ROOT / "config.yml").read_text())
M, ERROR = learn(C)
R = compare(C, M)


def test_every_bag_is_used_once():
    for r in RULES:
        for d in range(1, 30):
            bs, lots = plan(C, M, d, r)
            assert sorted(b["id"] for l in lots for b in l) == list(range(C["batches"])) and {len(l) for l in lots} == {5}


def test_each_step_gives_more_good_lots():
    ok = [R[r]["ok"] for r in RULES]
    assert ok == sorted(ok) and ok[-1] > 90


def test_mixing_removes_no_plastic():
    """Only hand sorting changes how much PP there is. Mixing just moves it."""
    a, b, s = (sum(share(l) for l in plan(C, M, 3, r)[1]) for r in ("arrive", "test", "sort"))
    assert a == pytest.approx(b) and s < a


def test_three_readings_beat_infrared_alone_on_new_bags():
    assert ERROR["test"] < ERROR["infrared"] < ERROR["supplier"]


def test_a_very_loose_limit_makes_planning_pointless():
    r = compare({**C, "limit": 40}, M, 20)
    assert all(v["ok"] == 100 for v in r.values())


def test_web_page_makes_the_same_lots():
    js = """import{plan,share,score}from'./web/model.js';const[c,m]=JSON.parse(process.argv[1]);
    console.log(JSON.stringify(['arrive','supplier','test','sort'].map(r=>[score(c,m,r),[1,2,3,4,5,6].map(d=>plan(c,m,d,r).lots.map(l=>[l.map(b=>b.id),share(l)]))])))"""
    got = json.loads(subprocess.run(["node", "--input-type=module", "-e", js, json.dumps([C, M])], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    for r, (ok, days) in zip(RULES, got):
        assert ok == pytest.approx(R[r]["ok"])
        for d, lots in enumerate(days, 1):
            for l, (ids, s) in zip(plan(C, M, d, r)[1], lots):
                assert [b["id"] for b in l] == ids and share(l) == pytest.approx(s)
