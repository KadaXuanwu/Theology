"""Round 1: one plain version of each kind of search, side by side, on the development questions."""

import sys

import numpy as np

import evaluate as E
import rank as R
from common import notes, query_text, questions

qs = questions()
Q = [query_text(q) for q in qs]
Qp = [query_text(q, "plain") for q in qs]
docs = [R.fields(n) for n in notes()]
core = R.core_mask()
M = {}
M["bm25 (title 4, tags 3, k1 2)"] = R.BM25F(docs, {"title": 4, "tags": 3, "body": 1}, k1=2.0, b=0.6).scores(Q)
MODELS = ["sentence-transformers/all-MiniLM-L6-v2", "BAAI/bge-small-en-v1.5", "BAAI/bge-m3", "Qwen/Qwen3-Embedding-0.6B", "microsoft/harrier-oss-v1-0.6b",
          "google/embeddinggemma-2", "Linkup-Platform/linkup-racine-dense", "Snowflake/snowflake-arctic-embed-m-v2.0", "Qwen/Qwen3-Embedding-4B"]
for m in MODELS:
    try:
        M[m.split("/")[1]] = R.dense_passages(m, Q, batch=8 if "4B" in m else 32)
    except Exception as e:
        print("skipped", m, str(e)[:200], flush=True)
M["sparse doc-v3"] = R.sparse_doc(Q)

if __name__ == "__main__":
    base = E.base_ranked()
    for u in ("chat", "debate"):
        print(E.line(f"{u} baseline", E.measure(base, u)))
        for name, s in M.items():
            print(E.line(f"{u} {name}", E.measure(R.ranked(s), u)), flush=True)
            print(E.line(f"   core notes first", E.measure(R.ranked(np.where(core, s + 100, s)), u)), flush=True)
