"""Every search method of the report under one name, with the settings that the development questions chose.

A method gives a list of titles, best first, for every question. `asks` says what it needs when a reader asks:
nothing, an embedding of the message, or a language model.
"""

import json
from functools import lru_cache

import numpy as np

import evaluate as E
import llmsearch as L
import rank as R
from common import CACHE, is_core, notes, questions
from llm import HAIKU
from round2 import QWEN, Q, Qp, bm25, dense_questions, labels, qs, question_texts
from round3 import T, dense, late
from round6 import jql, listed

GEMMA = "google/embeddinggemma-2"
M3 = "BAAI/bge-m3"
ARCTIC = "Snowflake/snowflake-arctic-embed-m-v2.0"
QWEN4 = "Qwen/Qwen3-Embedding-4B"
VOYAGE = "MongoDB/voyage-4-nano"
METHODS = {}


def method(name, asks, idea):
    def wrap(f):
        METHODS[name] = {"run": lru_cache(f), "asks": asks, "idea": idea}
        return f
    return wrap


def passages_only(m, batch=32):
    return R.ranked(R.dense_passages(m, Q, batch=batch))


@lru_cache
def mix(model=QWEN, batch=32):
    """The recommended score: best passage + best written question + 0.4 keywords, each on its own scale."""
    return dense(model, batch=batch) + 0.4 * R.norm(bm25(True))


@method("today", "nothing", "The live chat: counts words, no weight for rare ones")
def _():
    return E.base_ranked()


@method("bm25", "nothing", "Standard keyword ranking, tuned: rare words weigh more, word endings cut, title and tags count extra")
def _():
    return R.ranked(bm25())


@method("bm25+questions", "nothing", "The same, with the written questions of each note in its index")
def _():
    return R.ranked(bm25(True))


for _m, _label in (("sentence-transformers/all-MiniLM-L6-v2", "vectors MiniLM"), ("BAAI/bge-small-en-v1.5", "vectors bge-small"), (M3, "vectors bge-m3"), (ARCTIC, "vectors arctic-m-v2"),
                   (GEMMA, "vectors gemma-2"), (VOYAGE, "vectors voyage-4-nano"), ("microsoft/harrier-oss-v1-0.6b", "vectors harrier-0.6b"), (QWEN, "vectors qwen-0.6b"), (QWEN4, "vectors qwen-4b")):
    METHODS[_label] = {"run": lru_cache(lambda m=_m: passages_only(m, 8 if "4B" in m else 32)), "asks": "embedding", "idea": f"One vector for each passage, best passage counts ({_m})"}


@method("vectors qwen-0.6b, whole notes", "embedding", "One vector for each note")
def _():
    return R.ranked(R.dense_notes(QWEN, Q))


@method("vector database, hybrid", "embedding", "LanceDB with its own full text search and rank fusion over the same qwen-0.6b vectors")
def _():
    return lance()


@method("sparse", "nothing", "Learned word weights (opensearch doc-v3-distill): the note is expanded at indexing, the message needs no model")
def _():
    return R.ranked(R.sparse_doc(Q))


@method("late interaction", "embedding", "GTE-ModernColBERT: every word of the message against every word of a passage")
def _():
    return R.ranked(late("lightonai/GTE-ModernColBERT-v1")[0])


@method("late interaction+questions", "embedding", "The same with the written questions")
def _():
    p, q = late("lightonai/GTE-ModernColBERT-v1")
    return R.ranked(R.norm(p) + R.norm(q))


@method("word vectors+questions+bm25", "nothing", "A table of word vectors (potion-base-8M) that needs no model at question time, with questions and keywords")
def _():
    return R.ranked(dense("minishlab/potion-base-8M") + R.norm(bm25(True)))


@method("fusion bm25 + vectors", "embedding", "The usual hybrid: rank fusion of bm25 and qwen-0.6b vectors")
def _():
    return R.ranked(R.rrf(bm25(), R.dense_passages(QWEN, Q)))


for _m, _label in ((M3, "bge-m3"), (ARCTIC, "arctic-m-v2"), (GEMMA, "gemma-2"), (VOYAGE, "voyage-4-nano"), (QWEN, "qwen-0.6b"), (QWEN4, "qwen-4b")):
    METHODS[f"{_label}+questions"] = {"run": lru_cache(lambda m=_m: R.ranked(dense(m, batch=8 if "4B" in m else 32))), "asks": "embedding", "idea": "Best passage plus best written question"}
    METHODS[f"{_label}+questions+bm25"] = {"run": lru_cache(lambda m=_m: R.ranked(mix(m, 8 if "4B" in m else 32))), "asks": "embedding", "idea": "The same plus 0.4 of the keyword score"}


def walk(D):
    """A walk over the links between notes, either way, that starts at the best ten: a note linked to several of them rises."""
    A = np.maximum(R.link_matrix(), R.link_matrix().T)
    P = A / np.maximum(A.sum(0, keepdims=True), 1)
    seed = np.exp(D * 1.5)
    seed[np.argsort(np.argsort(-D, 1), 1) >= 10] = 0
    seed /= seed.sum(1, keepdims=True)
    x = seed.copy()
    for _ in range(30):
        x = 0.7 * seed + 0.3 * x @ P.T
    return x


@method("links", "embedding", "qwen-0.6b+questions+bm25, then a walk over the links between notes")
def _():
    return R.ranked(walk(mix()))


for _m, _label in (("BAAI/bge-reranker-base", "bge-base"), ("BAAI/bge-reranker-v2-m3", "bge-v2-m3"), ("Alibaba-NLP/gte-reranker-modernbert-base", "gte-modernbert"), ("hindsight-ai/hs-rerank-1", "hs-1")):
    def _f(m=_m):
        s = R.rerank(m, Q, mix(), depth=20)
        return R.ranked(np.where(s > -1e8, R.norm(mix()) + 0.5 * R.norm(s), -1e9))
    METHODS[f"reranked by {_label}"] = {"run": lru_cache(_f), "asks": "embedding and reranker", "idea": f"The best 20 of qwen-0.6b+questions+bm25 read again by {_m}, both scores added"}


@method("labels, strict query", "language model", "The model writes a query on labels, as in JQL; matches ranked by its search words")
def _():
    j = L.results("jql")
    return R.ranked(jql(j, False, _words(j)))


@method("labels, soft query", "language model", "The same, but a note that matches some of the fields still counts")
def _():
    j = L.results("jql")
    return R.ranked(jql(j, True, _words(j)))


@method("labels + vectors", "embedding and language model", "qwen-0.6b+questions+bm25 plus 0.3 of the label match")
def _():
    return R.ranked(mix() + 0.3 * R.norm(jql(L.results("jql"), True)))


@method("model picks from the list", "language model", "Haiku reads one line for each of the 97 main notes and picks up to eight")
def _():
    return listed(L.picked("pick"))


@method("model picks from described list", "language model", "The same with a plain description and the objections in each line")
def _():
    return listed(L.picked("pick-plain"))


@method("model picks, then vectors", "embedding and language model", "The picks first, then qwen-0.6b+questions+bm25")
def _():
    return listed(L.picked("pick-plain"), R.ranked(mix()))


@lru_cache
def rewritten(model=HAIKU):
    """What a small model made of the message: one clear question, two to four searches, and the answer it would expect."""
    r = L.results("rewrite", model)
    g = lambda f: [f(r[q["id"]]) if q["id"] in r else q["q"] for q in qs]
    return g(lambda x: x["question"]), g(lambda x: chr(10).join(x["queries"])), g(lambda x: x["answer"])


@lru_cache
def rewritten_words():
    return R.norm(bm25(True)) + sum(R.norm(bm25(True, q=t)) for t in rewritten())


@lru_cache
def rewritten_vectors(model=QWEN, by=HAIKU):
    t = rewritten(by)
    return mix(model) + sum(dense(model, q=x) for x in t) + 0.4 * R.norm(bm25(True, q=[" ".join(x) for x in zip(*t)]))


@method("rewritten, bm25+questions", "language model", "Haiku rewrites the message as a clear question, searches and a drafted answer; all are searched by bm25+questions, with no vectors")
def _():
    return R.ranked(rewritten_words())


@method("rewritten, vectors", "embedding and language model", "The same texts, each searched by qwen-0.6b+questions+bm25, scores added")
def _():
    return R.ranked(rewritten_vectors())


@method("rewritten by Qwen3-4B, vectors", "embedding and language model", "The same, but a small open model on this PC does the rewriting")
def _():
    return R.ranked(rewritten_vectors(by="open"))


@method("rewritten, one short vector", "embedding and language model", "The mean of the four vectors, cut to 512 numbers, so one lookup in the index does")
def _():
    cut = lambda m: m[:, :512] / np.linalg.norm(m[:, :512], axis=1, keepdims=True)
    ps, qt = R.passages(), question_texts()
    e = cut(sum(R.embed(QWEN, t, query=True) for t in (Q, *rewritten())))
    near = lambda items, size: R.norm(R.pool(e @ cut(R.embed(QWEN, [t for _, t in items], max_len=size)).T, [i for i, _ in items]))
    return R.ranked(near(ps, 1024) + near(qt, 256) + 0.1 * R.norm(bm25(True)) + 0.1 * R.norm(bm25(True, q=[" ".join(x) for x in zip(*rewritten())])))


@method("rewritten, vectors, links", "embedding and language model", "rewritten, vectors, then the walk over the links between notes")
def _():
    return R.ranked(walk(R.norm(rewritten_vectors())))


@method("rewritten, vectors, reranked", "embedding, reranker and language model", "The best 20 of rewritten, vectors read again by gte-reranker-modernbert-base with the clear question")
def _():
    W = rewritten_vectors()
    s = R.rerank("Alibaba-NLP/gte-reranker-modernbert-base", rewritten()[0], W, depth=20)
    return R.ranked(np.where(s > -1e8, R.norm(W) + 0.5 * R.norm(s), -1e9))


def _words(j):
    return R.BM25F([R.fields(n) for n in notes()], {"title": 4, "tags": 3, "body": 1}, k1=2.0, b=0.6).scores([(j.get(q["id"]) or {}).get("words", "") or "" for q in qs])


def lance():
    file = CACHE / "emb" / f"lance-{R.digest(*Q)}.json"
    if file.exists():
        return json.loads(file.read_text(encoding="utf-8"))
    import lancedb
    from lancedb.rerankers import RRFReranker
    ps = R.passages()
    v = R.embed(QWEN, [t for _, t in ps], max_len=1024)
    db = lancedb.connect(str(CACHE / "lance"))
    t = db.create_table("passages", [{"vector": v[i], "text": x, "note": o} for i, (o, x) in enumerate(ps)], mode="overwrite")
    t.create_fts_index("text", replace=True)
    e = R.embed(QWEN, Q, query=True)
    out = []
    for i, text in enumerate(Q):
        words = " ".join(R.tokens(text, stem=False)) or "nothing"
        hits = t.search(query_type="hybrid").vector(e[i]).text(words).rerank(RRFReranker()).limit(120).to_list()
        out.append(list(dict.fromkeys(T[h["note"]] for h in hits))[:50])
    file.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out
