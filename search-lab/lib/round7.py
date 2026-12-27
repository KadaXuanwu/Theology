"""Round 7: what the gain hangs on, and three last ideas. Development questions only."""

import json

import numpy as np

import evaluate as E
import rank as R
from common import DATA, covered, judgements, notes, questions
from round2 import QWEN, Q, Qp, bm25, labels, qs
from round3 import IDX, T, dense, row

lab = labels()
P = R.norm(R.dense_passages(QWEN, Q))
B = 0.4 * R.norm(bm25(True))
B0 = 0.4 * R.norm(bm25())


def asked(pick, how="max"):
    ps = [(i, t) for i, n in enumerate(notes()) for t in pick(lab[n["title"]])]
    return R.norm(R.pool(R.embed(QWEN, Q, query=True) @ R.embed(QWEN, [t for _, t in ps], max_len=256).T, [i for i, _ in ps], how))


FULL = asked(lambda x: x["questions"] + x["objections"] + [x["plain"]])
row("all: passages, questions, keywords", P + FULL + B)
row("  without keywords", P + FULL)
row("  without the questions, keywords plain", P + B0)
row("  without the passages", FULL + B)
print("what is written for each note")
row("  only the plain description", P + asked(lambda x: [x["plain"]]) + B0)
row("  only the objections and description", P + asked(lambda x: x["objections"] + [x["plain"]]) + B0)
for k in (3, 5, 10):
    row(f"  the first {k} questions and the description", P + asked(lambda x: x["questions"][:k] + [x["plain"]]) + B0)
print("ideas")
row("  mean of the best three questions", P + asked(lambda x: x["questions"] + x["objections"] + [x["plain"]], "mean3") + B)
row("  message alone and in context, both", P + FULL + B + R.norm(R.dense_passages(QWEN, Qp)))
whole = R.norm(R.dense_notes(QWEN, Q))
row("  + one vector for the whole note", P + FULL + B + 0.5 * whole)

# Learned mixing: a model of boosted trees over all the scores, trained and tested on different fifths of the development questions
import lightgbm as lgb

core = R.core_mask()
feats = np.stack([P, FULL, B, B0, whole, R.norm(R.sparse_doc(Q)), R.norm(R.dense_passages(QWEN, Qp)), np.broadcast_to(core, P.shape).astype(np.float32),
                  np.array([[float(any(w in q.lower() for w in [n["title"].lower()] + [a.lower() for a in n["aliases"]])) for n in notes()] for q in Qp], np.float32)], -1)
dev = [i for i, q in enumerate(qs) if q["split"] == "dev" and q["use"] != "chat-de" and covered(q["id"])]
s = np.full(P.shape, -1e9, np.float32)
rng = np.random.default_rng(0)
fold = rng.integers(0, 5, len(dev))
y = np.zeros(P.shape, np.float32)
for i in dev:
    for t, g in judgements()[qs[i]["id"]].items():
        y[i, IDX[t]] = g
for f in range(5):
    tr = [i for i, k in zip(dev, fold) if k != f]
    top = [np.argsort(-(P + FULL + B)[i])[:60] for i in tr]
    X = np.concatenate([feats[i][t] for i, t in zip(tr, top)])
    Y = np.concatenate([y[i][t] for i, t in zip(tr, top)])
    m = lgb.LGBMRanker(n_estimators=120, num_leaves=7, learning_rate=0.05, min_child_samples=30, verbose=-1)
    m.fit(X, Y, group=[60] * len(tr))
    for i, k in zip(dev, fold):
        if k == f:
            t = np.argsort(-(P + FULL + B)[i])[:60]
            s[i, t] = m.predict(feats[i][t])
row("  learned mixing", s)
