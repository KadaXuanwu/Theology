"""Measures rankings against the judgements. Held-out questions are measured only when it is asked for by name."""

import json
from functools import lru_cache

import numpy as np

from common import CACHE, DATA, covered, hit, interval, is_core, by_title, judgements, ndcg, questions, rank_of_best, recall


@lru_cache
def baseline():
    return json.loads((CACHE / "baseline.json").read_text(encoding="utf-8"))


def subset(use, split="dev"):
    """Positions and questions of one use. Only covered ones have something to find."""
    return [(i, q) for i, q in enumerate(questions()) if q["use"] == use and (split == "all" or q["split"] == split) and covered(q["id"])]


def measure(ranked, use, split="dev", k=8, page_first=False):
    """ranked: titles for every question, best first. The first k are what is sent."""
    rows = []
    for i, q in subset(use, split):
        r = ranked[i]
        rows.append({"id": q["id"], "kind": q["kind"], "seen": q["seen"], "hit": hit(q["id"], r[:k]), "hit3": hit(q["id"], r[:3]), "hit5": hit(q["id"], r[:5]),
                     "recall": recall(q["id"], r[:k]), "ndcg": ndcg(q["id"], r, k), "mrr": 1 / x if (x := rank_of_best(q["id"], r)) else 0.0})
    return rows


def line(name, rows, base=None):
    m = lambda f: np.mean([r[f] for r in rows])
    s = f"{name[:44]:44} hit@3 {m('hit3'):.3f}  @5 {m('hit5'):.3f}  @8 {m('hit'):.3f}  recall@8 {m('recall'):.3f}  ndcg@8 {m('ndcg'):.3f}  mrr {m('mrr'):.3f}"
    if base:
        d = [r["ndcg"] - b["ndcg"] for r, b in zip(rows, base)]
        lo, hi = interval(d)[1:]
        s += f"  d-ndcg [{lo:+.3f} {hi:+.3f}]"
    return s


def base_ranked():
    return [baseline()[q["id"]]["ranked"] for q in questions()]


def misses(ranked, use, k=8, n=20):
    """Development questions for which nothing that answers was sent."""
    out = []
    for i, q in subset(use):
        if not hit(q["id"], ranked[i][:k]):
            g = judgements()[q["id"]]
            best = max(g.values())
            out.append(f"{q['id']} [{q['kind']}] {q['q'][:150]!r}\n     want {[(t, ranked[i].index(t) + 1 if t in ranked[i] else None) for t, x in g.items() if x == best][:3]}\n     sent {ranked[i][:4]}")
    return out[:n], len(out)


def found(all_ranked, k=10):
    """What later methods found, for the judges: people and terms nobody has judged yet."""
    pool = {}
    for i, q in enumerate(questions()):
        ts = set()
        for r in all_ranked:
            ts |= {t for t in r[i][:k] if not is_core(by_title()[t])}
        pool[q["id"]] = sorted(ts)
    (CACHE / "found.json").write_text(json.dumps(pool, ensure_ascii=False), encoding="utf-8")
