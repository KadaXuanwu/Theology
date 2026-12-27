"""Rounds 3 to 5: mixtures, rerankers, links, word vectors, late interaction, steps with a language model, learned mixing."""

import sys

import numpy as np

import evaluate as E
import rank as R
from common import CACHE, by_title, by_url, interval, notes, questions
from round2 import QWEN, Q, Qp, bm25, dense_questions, labels, qs, question_texts

T = [n["title"] for n in notes()]
IDX = {t: i for i, t in enumerate(T)}


def row(name, s, ranked=None, base=None):
    """Prints a method on the development questions, and with `base` (a ranking) its gain in nDCG on that with a 95% interval."""
    r = ranked or R.ranked(s)
    out = []
    for u in ("chat", "debate"):
        m = E.measure(r, u)
        out.append("%s @3 %.3f @5 %.3f @8 %.3f ndcg %.3f" % (u, *[np.mean([x[f] for x in m]) for f in ("hit3", "hit5", "hit", "ndcg")]))
        if base:
            out[-1] += " (%+.3f, %+.3f to %+.3f)" % interval([x["ndcg"] - y["ndcg"] for x, y in zip(m, E.measure(base, u))])
    print(f"{name[:46]:46}", "   ".join(out), flush=True)
    return r


def dense(model=QWEN, q=Q, wq=1.0, batch=32):
    return R.norm(R.dense_passages(model, q, batch=batch)) + wq * R.norm(dense_questions(model, q=q, batch=batch))


def late(name, q=Q):
    """Late interaction: every word of the message looks for its best match among the words of a passage."""
    file = CACHE / "emb" / f"late-{R.digest(name, *q)}.npy"
    if file.exists():
        return np.load(file)
    import torch
    from sentence_transformers import MultiVectorEncoder
    m = MultiVectorEncoder(name, device="cuda", cache_folder=str(CACHE / "hf"))
    ps = R.passages() + question_texts()
    d = m.encode_document([t for _, t in ps], batch_size=32, show_progress_bar=False)
    e = m.encode_query(list(q), batch_size=32, show_progress_bar=False)
    out = np.zeros((len(q), len(ps)), np.float32)
    pad = torch.nn.utils.rnn.pad_sequence([x.half().cuda() for x in d], batch_first=True)
    for i, x in enumerate(e):
        x = x.half().cuda()
        for b in range(0, len(ps), 2048):
            out[i, b:b + 2048] = (pad[b:b + 2048] @ x.T).amax(1).sum(1).float().cpu().numpy()
    n = len(R.passages())
    s = np.stack([R.pool(out[:, :n], [i for i, _ in ps[:n]]), R.pool(out[:, n:], [i for i, _ in ps[n:]])])
    np.save(file, s)
    return s


if __name__ == "__main__":
    want = sys.argv[1:]
    D = dense()
    if "mix" in want:
        B, B1, S = bm25(), bm25(True), R.sparse_doc(Q)
        row("bm25 + questions", B1)
        row("qwen 0.6b passages + questions", D)
        for w in (0.5, 0.75, 1.5):
            row(f"  questions weigh {w}", dense(wq=w))
        row("  rank fusion with bm25+q", R.rrf(D, B1))
        for w in (0.1, 0.2, 0.4, 0.8):
            row(f"  + {w} bm25+q", D + w * R.norm(B1))
        row("  + 0.2 bm25+q + 0.2 sparse", D + 0.2 * R.norm(B1) + 0.2 * R.norm(S))
        row("rank fusion bm25 + qwen passages", R.rrf(B, R.dense_passages(QWEN, Q)))
        row("rank fusion bm25 + qwen + sparse", R.rrf(B, R.dense_passages(QWEN, Q), S))
    if "links" in want:
        A = R.link_matrix()
        und = np.maximum(A, A.T)
        P = und / np.maximum(und.sum(0, keepdims=True), 1)
        up = A.T / np.maximum(A.T.sum(0, keepdims=True), 1)
        for name, X in (("neighbours either way", und), ("notes it links", A), ("notes that link it", A.T)):
            N = X / np.maximum(X.sum(1, keepdims=True), 1)
            for w in (0.2, 0.5):
                row(f"{name}, {w}", D + w * R.norm(D @ N.T))
        for a in (0.15, 0.3, 0.5):
            seed = np.exp(D * 1.5)
            seed[np.argsort(np.argsort(-D, 1), 1) >= 10] = 0
            seed /= seed.sum(1, keepdims=True)
            x = seed.copy()
            for _ in range(30):
                x = (1 - a) * seed + a * x @ P.T
            row(f"walk over the links, {a}", x)
            row(f"  added to the score", D + 0.3 * R.norm(np.log(x + 1e-6)))
    if "rerank" in want:
        for m in [x for x in want if "/" in x] or ("BAAI/bge-reranker-base", "hindsight-ai/hs-rerank-1", "Alibaba-NLP/gte-reranker-modernbert-base", "BAAI/bge-reranker-v2-m3", "mixedbread-ai/mxbai-rerank-large-v2"):
            try:
                s = R.rerank(m, Q, D, depth=20)
            except Exception as e:
                print("skipped", m, str(e)[:150])
                continue
            row(f"{m.split('/')[1]}", s)
            row("  added to the first score", np.where(s > -1e8, R.norm(D) + 0.5 * R.norm(s), -1e9))
    if "late" in want:
        for m in ("lightonai/GTE-ModernColBERT-v1",):
            p, q = late(m)
            row(m.split("/")[1], p)
            row("  + questions", R.norm(p) + R.norm(q))
            row("  + qwen", R.norm(p) + R.norm(q) + D)
    if "static" in want:
        for m in ("minishlab/potion-retrieval-32M", "minishlab/potion-base-8M"):
            row(m.split("/")[1], R.dense_passages(m, Q))
            row("  + questions", dense(m))
            row("  + bm25+q", dense(m) + R.norm(bm25(True)))
