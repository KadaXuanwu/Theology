"""How much the search steps with a language model vary: three runs on the same 160 questions.

    python lib/variance.py      after lib/llmsearch.py rewrite and pick-plain with --run 2 and 3 --sample 160
"""

import json

import numpy as np

import evaluate as E
import llmsearch as L
import rank as R
from common import DATA, covered, questions
from methods import mix
from round2 import bm25, qs
from round3 import dense
from round6 import listed

ids = set(L.results("rewrite", run="2")) & set(L.results("rewrite", run="3"))
at = [i for i, q in enumerate(qs) if q["id"] in ids and covered(q["id"]) and q["use"] in ("chat", "debate")]
M, W = mix(), R.norm(bm25(True))
fill = R.ranked(M)


def rank(run):
    r = L.results("rewrite", run=run)
    g = lambda f: [f(r[q["id"]]) if q["id"] in r else q["q"] for q in qs]
    t = [g(lambda x: x["question"]), g(lambda x: "\n".join(x["queries"])), g(lambda x: x["answer"])]
    joined = [" ".join(x) for x in zip(*t)]
    return {"rewritten, vectors": R.ranked(M + sum(dense(q=x) for x in t) + 0.4 * R.norm(bm25(True, q=joined))), "rewritten, bm25+questions": R.ranked(W + sum(R.norm(bm25(True, q=x)) for x in t)),
            "model picks, then vectors": listed(L.picked("pick-plain", run=run), fill)}


runs = [rank(r) for r in ("1", "2", "3")]
out = {"questions": len(at)}
for name in runs[0]:
    rows = []
    for r in runs:
        h = [E.hit(qs[i]["id"], r[name][i][:5]) for i in at]
        rows.append({"in5": round(float(np.mean(h)), 4), "ndcg": round(float(np.mean([E.ndcg(qs[i]["id"], r[name][i]) for i in at])), 4)})
    same = np.mean([len(set(a[name][i][:5]) & set(b[name][i][:5])) for i in at for a, b in ((runs[0], runs[1]), (runs[0], runs[2]), (runs[1], runs[2]))])
    out[name] = {"runs": rows, "same_of_5": round(float(same), 2)}
    print(name, out[name])
(DATA / "results-variance.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
