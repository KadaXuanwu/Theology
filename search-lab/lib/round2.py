"""Round 2: written questions in the index, mixtures, rerankers, links between notes. Development questions only."""

import json
import sys
from functools import lru_cache

import numpy as np

import evaluate as E
import rank as R
from common import DATA, notes, query_text, questions

qs = questions()
Q = [query_text(q) for q in qs]
Qp = [query_text(q, "plain") for q in qs]
QWEN = "Qwen/Qwen3-Embedding-0.6B"


@lru_cache
def labels():
    return json.loads((DATA / "labels.json").read_text(encoding="utf-8"))


def docs(extra=False):
    out = []
    for n in notes():
        d = R.fields(n)
        if extra:
            x = labels()[n["title"]]
            d["questions"] = " ".join(x["questions"] + x["objections"])
            d["plain"] = x["plain"]
        out.append(d)
    return out


def bm25(extra=False, q=Q, w=1.0):
    f = {"title": 4, "tags": 3, "body": 1}
    if extra:
        f |= {"questions": w, "plain": w}
    return R.BM25F(docs(extra), f, k1=2.0, b=0.6).scores(q)


def question_texts():
    """The written questions, objections and plain description of every note, as passages."""
    out = []
    for i, n in enumerate(notes()):
        x = labels()[n["title"]]
        out += [(i, t) for t in x["questions"] + x["objections"] + [x["plain"]]]
    return out


def dense_questions(model=QWEN, q=Q, how="max", batch=64):
    ps = question_texts()
    d = R.embed(model, [t for _, t in ps], max_len=256, batch=batch)
    return R.pool(R.embed(model, q, query=True) @ d.T, [i for i, _ in ps], how)


def show(name, s):
    r = R.ranked(s)
    for u in ("chat", "debate"):
        print(E.line(f"{u:6} {name}", E.measure(r, u)), flush=True)
    return r


if __name__ == "__main__":
    want = sys.argv[1:]
    if not want or "index" in want:
        show("bm25", bm25())
        for w in (0.5, 1, 2):
            show(f"bm25 + written questions, weight {w}", bm25(True, w=w))
        show("bm25 + written questions, message alone", bm25(True, q=Qp))
        for m in (QWEN, "Qwen/Qwen3-Embedding-4B", "google/embeddinggemma-2", "BAAI/bge-m3", "Snowflake/snowflake-arctic-embed-m-v2.0"):
            b = 8 if "4B" in m else 32
            p, d = R.dense_passages(m, Q, batch=b), dense_questions(m, batch=b)
            show(f"{m.split('/')[1]} passages", p)
            show("  best three passages", R.dense_passages(m, Q, how="mean3", batch=b))
            show("  written questions only", d)
            show("  the better of both", np.maximum(p, d))
            show("  sum of both", p + d)
            show("  message alone, sum", R.dense_passages(m, Qp, batch=b) + dense_questions(m, q=Qp, batch=b))
