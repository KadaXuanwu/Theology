"""Round 9: what a second look adds once the message is rewritten, and what the rewrite can do without. Development questions only."""

import numpy as np

import llmsearch as L
import rank as R
from methods import QWEN4, mix, rewritten, rewritten_vectors
from round2 import QWEN, Q, bm25, qs, question_texts
from round3 import dense, late
from round3 import row as plain_row

W = rewritten_vectors()
one, searches, answer = rewritten()
FIRST = plain_row("rewritten, vectors", W)
row = lambda name, s: plain_row(name, s, base=FIRST)

# A reranker reads the clear question
for m in ("Alibaba-NLP/gte-reranker-modernbert-base", "BAAI/bge-reranker-v2-m3"):
    s = R.rerank(m, one, W, depth=20)
    row(f"  read again by {m.split('/')[1]}", np.where(s > -1e8, R.norm(W) + 0.5 * R.norm(s), -1e9))

# A walk over the links from the best ten
A = np.maximum(R.link_matrix(), R.link_matrix().T)
P = A / np.maximum(A.sum(0, keepdims=True), 1)
seed = np.exp(R.norm(W) * 1.5)
seed[np.argsort(np.argsort(-W, 1), 1) >= 10] = 0
seed /= seed.sum(1, keepdims=True)
x = seed.copy()
for _ in range(30):
    x = 0.7 * seed + 0.3 * x @ P.T
row("  walk over the links", x)

# The vectors of the best three notes are added to the message (pseudo relevance feedback)
notes_v = R.embed(QWEN, [t for _, t in R.passages()], max_len=1024)
own = np.array([i for i, _ in R.passages()])
mean = np.stack([notes_v[own == i].mean(0) for i in range(W.shape[1])])
top = np.argsort(-W, 1)[:, :3]
v = mean[top].mean(1)
v /= np.linalg.norm(v, axis=1, keepdims=True)
row("  the best three notes as a further search", W + 0.5 * R.norm(R.pool(v @ notes_v.T, own)))

row("  Qwen3 4B vectors", rewritten_vectors(QWEN4))
l = lambda q: sum(R.norm(x) for x in late("lightonai/GTE-ModernColBERT-v1", tuple(q)))
row("  late interaction added", W + l(Q) + l(one))

# One lookup in place of four: the mean of the four vectors
qv = R.embed(QWEN, [t for _, t in question_texts()], max_len=256)
E4 = sum(R.embed(QWEN, t, query=True) for t in (Q, one, searches, answer)) / 4
words = 0.1 * R.norm(bm25(True)) + 0.1 * R.norm(bm25(True, q=[" ".join(t) for t in zip(one, searches, answer)]))
for d in (1024, 512, 256):
    cut = lambda m: m[:, :d] / np.linalg.norm(m[:, :d], axis=1, keepdims=True)
    e = cut(E4)
    row(f"  one mean vector, {d} numbers", R.norm(R.pool(e @ cut(notes_v).T, own)) + R.norm(R.pool(e @ cut(qv).T, [i for i, _ in question_texts()])) + words)

r = L.results("rewrite", "open")
if r:
    g = lambda f: [f(r[q["id"]]) if q["id"] in r else q["q"] for q in qs]
    t = [g(lambda x: x["question"]), g(lambda x: "\n".join(x["queries"])), g(lambda x: x["answer"])]
    joined = [" ".join(x) for x in zip(*t)]
    row("rewritten by Qwen3 4B, vectors", mix() + sum(dense(q=x) for x in t) + 0.4 * R.norm(bm25(True, q=joined)))
    row("rewritten by Qwen3 4B, bm25+questions", R.norm(bm25(True)) + sum(R.norm(bm25(True, q=x)) for x in t))
row("rewritten by Haiku, bm25+questions", R.norm(bm25(True)) + sum(R.norm(bm25(True, q=x)) for x in (one, searches, answer)))
row("  no written questions in the index", sum(R.norm(R.dense_passages(QWEN, t)) for t in (Q, one, searches, answer)) + 0.4 * R.norm(bm25()) + 0.4 * R.norm(bm25(q=[" ".join(t) for t in zip(one, searches, answer)])))
