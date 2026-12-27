"""Tries settings on the development questions. A scratch pad: what came out of it is in methods.py and in the report."""

import itertools
import sys

import numpy as np

import evaluate as E
import rank as R
from common import notes, query_text, questions

qs = questions()
Q = [query_text(q) for q in qs]
docs = [R.fields(n) for n in notes()]


def show(name, s, uses=("chat", "debate")):
    for u in uses:
        print(E.line(f"{u:6} {name}", E.measure(R.ranked(s), u)), flush=True)


if __name__ == "__main__" and "bm25" in sys.argv:
    rows = []
    for t, tag, ex, k1, b in itertools.product((1, 2, 4, 8), (0, 1, 3), (0, 1), (0.6, 1.2, 2.0), (0.3, 0.6, 0.9)):
        s = R.BM25F(docs, {"title": t, "tags": tag, "excerpt": ex, "body": 1}, k1=k1, b=b).scores(Q)
        r = R.ranked(s)
        rows.append((np.mean([x["ndcg"] for u in ("chat", "debate") for x in E.measure(r, u)]), t, tag, ex, k1, b))
    for r in sorted(rows, reverse=True)[:6]:
        print("bm25 title %s tags %s excerpt %s k1 %s b %s" % r[1:], f"ndcg {r[0]:.3f}")
