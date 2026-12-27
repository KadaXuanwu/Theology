"""Round 8: what in the rewritten message brings the gain, and what still adds to it. Development questions only."""

import numpy as np

import llmsearch as L
import rank as R
from methods import mix
from round2 import QWEN, Q, bm25, qs
from round3 import dense
from round3 import row as plain_row
from round6 import jql, listed

r = L.results("rewrite")
g = lambda f: [f(r[q["id"]]) if q["id"] in r else q["q"] for q in qs]
q1, an, se = g(lambda x: x["question"]), g(lambda x: x["answer"]), g(lambda x: "\n".join(x["queries"]))
M = mix()
one, ans, sea = dense(q=q1), dense(q=an), dense(q=se)
FIRST = plain_row("recommended without a rewrite", M)
row = lambda name, s, ranked=None: plain_row(name, s, ranked, FIRST)
row("  + clear question", M + one)
row("  + drafted answer", M + ans)
row("  + searches", M + sea)
row("  + clear question + drafted answer", M + one + ans)
row("  + searches, keywords on the searches too", M + sea + 0.4 * R.norm(bm25(True, q=se)))
row("  + all three", M + one + ans + sea)
B = 0.4 * R.norm(bm25(True, q=[" ".join(x) for x in zip(q1, se, an)]))
row("  + all three, keywords too", M + one + ans + sea + B)
W = M + one + ans + sea + B
row("the last + label match", W + 0.5 * R.norm(jql(L.results("jql"), True)))
row("the last, model picks first", None, listed(L.picked("pick-plain"), R.ranked(W)))
P = lambda q: R.norm(R.dense_passages(QWEN, q))
row("without the written questions in the index", P(Q) + P(q1) + P(an) + P(se) + 0.4 * R.norm(bm25()))
row("no vectors: bm25+questions on all texts", R.norm(bm25(True)) + R.norm(bm25(True, q=q1)) + R.norm(bm25(True, q=se)) + R.norm(bm25(True, q=an)))
G = "google/embeddinggemma-2"
row("embeddinggemma-2, + all three, keywords too", dense(G) + dense(G, q=q1) + dense(G, q=an) + dense(G, q=se) + 0.4 * R.norm(bm25(True)) + B)
