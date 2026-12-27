"""Steps with a small language model at question time, on the development questions."""

import sys

import numpy as np

import llmsearch as L
import rank as R
from common import by_title, questions
from round2 import QWEN, Q, Qp, bm25, dense_questions, labels, qs
from round3 import IDX, T, dense, row


def listed(p, fill=None):
    """The model's picks in its order, the person or term after the second pick, then the ranking of `fill`."""
    out = []
    for i, q in enumerate(qs):
        c, r = p.get(q["id"], ([], []))
        head = c[:2] + r + c[2:]
        if q["id"] in p and not c and r:
            head = r
        out.append(list(dict.fromkeys(head + (fill[i] if fill else []))))
    return out


def jql(res, soft=True, order=None):
    """Runs the label queries. Strict: every field of a clause must match. Soft: the share of the fields that match."""
    lab = labels()
    from common import notes
    s = np.zeros((len(qs), len(T)), np.float32)
    kinds = {n["title"]: n["kind"] for n in notes()}
    low = lambda xs: {str(x).lower() for x in xs}
    have = {t: {"topics": low(x["topics"]), "field": low(x["field"]), "books": low(x["books"]), "people": low(x["people"]) | {t.lower()}, "things": low(x["things"]) | {t.lower()}, "kind": {kinds[t]}} for t, x in lab.items()}
    for i, q in enumerate(qs):
        x = res.get(q["id"])
        for c, clause in enumerate((x or {}).get("clauses", [])):
            f = {k: low(v if isinstance(v, list) else [v]) for k, v in clause.items() if k in ("topics", "field", "books", "people", "things", "kind") and v}
            if not f:
                continue
            for t, j in IDX.items():
                m = [bool(v & have[t][k]) for k, v in f.items()]
                if all(m):
                    s[i, j] = max(s[i, j], 10 - c)
                elif soft:
                    s[i, j] = max(s[i, j], np.mean(m) * (5 - c * 0.5))
    if order is not None:
        s = np.where(s > 0, s + 0.9 / (1 + np.exp(-order / 3)), -1e9)
    return s


if __name__ == "__main__":
    D = dense() + 0.4 * R.norm(bm25(True))
    fill = R.ranked(D)
    for step in ("pick", "pick-plain"):
        p = L.picked(step)
        if p:
            row(step, None, listed(p))
            row("  filled up from the vectors", None, listed(p, fill))
    j = L.results("jql")
    if j:
        W = R.BM25F([R.fields(n) for n in __import__("common").notes()], {"title": 4, "tags": 3, "body": 1}, k1=2.0, b=0.6).scores([(j.get(q["id"]) or {}).get("words", "") or "" for q in qs])
        s = jql(j, False, W)
        row("label query, strict, ranked by its words", s)
        row("label query, soft, ranked by its words", jql(j, True, W))
        row("label query, soft, ranked by the vectors", jql(j, True, D))
        for w in (0.1, 0.3):
            row(f"  vectors + {w} label match", D + w * R.norm(jql(j, True)))
        n = [(x > -1e8).sum() for x in s]
        print("   notes a strict query matches: median", np.median(n), "none for", np.mean(np.array(n) == 0).round(3))
    r = L.results("rewrite")
    if r:
        g = lambda f: [f(r[q["id"]]) if q["id"] in r else q["q"] for q in qs]
        q1, qa = g(lambda x: x["question"]), g(lambda x: x["answer"])
        qs2 = g(lambda x: "\n".join(x["queries"]))
        row("vectors, message rewritten", dense(q=q1) + 0.4 * R.norm(bm25(True, q=q1)))
        row("  expected answer (HyDE)", dense(q=qa) + 0.4 * R.norm(bm25(True, q=qa)))
        row("  message + rewritten", D + dense(q=q1))
        row("  message + rewritten + expected answer", D + dense(q=q1) + dense(q=qa))
        row("  message + searches", D + dense(q=qs2) + 0.4 * R.norm(bm25(True, q=qs2)))
        row("bm25+q, message + rewrite + searches + answer", R.norm(bm25(True)) + R.norm(bm25(True, q=[a + " " + b + " " + c for a, b, c in zip(q1, qs2, qa)])))
