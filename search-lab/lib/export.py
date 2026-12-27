"""Writes the index of the recommended search as a Worker would load it: .cache/worker-index.json (words, owners) and
.cache/worker-index.bin (vectors, 512 numbers of 8 bits each). Only for measuring; nothing on the site reads it."""

import json

import numpy as np

import rank as R
from common import CACHE, notes
from round2 import QWEN, docs, question_texts

DIMS = 512
ps, qt = R.passages(), question_texts()
v = np.concatenate([R.embed(QWEN, [t for _, t in ps], max_len=1024), R.embed(QWEN, [t for _, t in qt], max_len=256)])[:, :DIMS]
v = np.round(v / np.linalg.norm(v, axis=1, keepdims=True) * 400).clip(-127, 127).astype(np.int8)
(CACHE / "worker-index.bin").write_bytes(v.tobytes())
bm = R.BM25F(docs(True), {"title": 4, "tags": 3, "body": 1, "questions": 1, "plain": 1}, k1=2.0, b=0.6)
word = {j: w for w, j in R._vocab.items()}
m = bm.m.tocsr()
post = {}
for j in range(m.shape[0]):
    a, b = m.indptr[j], m.indptr[j + 1]
    if b > a:
        post[word[j]] = [[int(i), round(float(x), 2)] for i, x in zip(m.indices[a:b], m.data[a:b])]
(CACHE / "worker-index.json").write_text(json.dumps({"notes": len(notes()), "dims": DIMS, "owner": [i for i, _ in ps], "questionOwner": [i for i, _ in qt], "postings": post}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(v), "vectors,", len(post), "words")
