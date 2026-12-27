"""The first methods, untuned and different in kind. What they find together is what the judges see.

    python lib/pool.py     writes .cache/pool.json: {question id: [titles]}, in the order of the titles, so that nobody
                           can tell from it which method found a note or how high

This runs on the held-out questions too. It prints no measure of any method.
"""

import json

import numpy as np

import rank as R
from common import CACHE, notes, query_text, questions

file = CACHE / "pool.json"
pool = json.loads(file.read_text(encoding="utf-8")) if file.exists() else {}
qs = [q for q in questions() if q["id"] not in pool]
Q = [query_text(q) for q in qs]
Qp = [query_text(q, "plain") for q in qs]
docs = [R.fields(n) for n in notes()]

mats = {}
mats["bm25"] = R.BM25F(docs, {"title": 4, "tags": 2, "excerpt": 1, "body": 1}).scores(Q)
mats["bm25-plain"] = R.BM25F(docs, {"title": 4, "tags": 2, "excerpt": 1, "body": 1}).scores(Qp)
for m in ("sentence-transformers/all-MiniLM-L6-v2", "BAAI/bge-small-en-v1.5", "BAAI/bge-m3", "Qwen/Qwen3-Embedding-0.6B", "microsoft/harrier-oss-v1-0.6b"):
    mats[m] = R.dense_passages(m, Q)
    print(m, flush=True)
mats["qwen-plain"] = R.dense_passages("Qwen/Qwen3-Embedding-0.6B", Qp)
mats["sparse"] = R.sparse_doc(Q)
print("sparse", flush=True)
first = R.rrf(mats["bm25"], mats["Qwen/Qwen3-Embedding-0.6B"], mats["sparse"])
mats["reranked"] = R.rerank("BAAI/bge-reranker-v2-m3", Qp, first, depth=30)
print("reranked", flush=True)

base = json.loads((CACHE / "baseline.json").read_text(encoding="utf-8"))
core = R.core_mask()
for i, q in enumerate(qs):
    found = set(base[q["id"]]["sent"])
    for name, m in mats.items():
        s = m[i]
        order = np.argsort(-s, kind="stable")
        found |= {notes()[j]["title"] for j in order[:8] if s[j] > 0 or name == "reranked"}
        found |= {notes()[j]["title"] for j in [j for j in order if core[j]][:8] if s[j] > 0}
    pool[q["id"]] = sorted(found)
file.write_text(json.dumps(pool, ensure_ascii=False), encoding="utf-8")
n = [len(p) for p in pool.values()]
print(f"{len(pool)} questions, {np.mean(n):.1f} notes each, {max(n)} at most")
