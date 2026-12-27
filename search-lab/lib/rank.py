"""The parts that search methods are made of. Each ranker returns a matrix: a score for every question and every note.

Embeddings and scores are kept in .cache/, by the hash of the model and of the texts, so a second run costs nothing.
"""

import re
from collections import Counter
from functools import lru_cache

import numpy as np
import snowballstemmer

from common import CACHE, by_title, digest, is_core, notes

_stem = snowballstemmer.stemmer("english")
# The stop words of the live chat, so that keyword methods differ from it in the ranking and not in this list.
STOP = set(("a an the and or but if then than that this these those is are was were be been being do does did have has had i you he she it "
            "we they what which who whom whose when where why how of in on at to for with about against between into through during before "
            "after above below from up down out off over under again further once here there all any both each few more most other some such "
            "no nor not only own same so too very can will just should now would could does me my your node nodes note notes vault page pages "
            "talk talks mention mentions mentioned say says discuss discusses its his her their our us them him as by s t re ve ll d m don "
            "isnt dont didnt doesnt cant im ive thats whats really actually like get got also because one").split())


def tokens(text, stem=True):
    w = [x for x in re.split(r"[^\w]+", text.lower().replace("'", "").replace("’", "")) if x and x not in STOP]
    return _stem.stemWords(w) if stem else w


# The texts a note is searched by

def fields(n):
    return {"title": n["title"] + " " + " ".join(n["aliases"]), "tags": " ".join(n["tags"]), "excerpt": n["excerpt"], "body": n["text"]}


@lru_cache
def passages(context=True):
    """Every passage of every note as (note index, text). With context, the title and the heading go in front."""
    out = []
    for i, n in enumerate(notes()):
        for p in n["passages"]:
            head = f"{n['title']}. {p['heading']}{': ' + p['group'] if p['group'] else ''}. " if context else ""
            out.append((i, head + p["text"]))
    return out


def whole(n, limit=None):
    t = f"{n['title']}\n{', '.join(n['tags'])}\n{n['text']}"
    return t[:limit] if limit else t


# Keywords

class BM25F:
    """BM25 over weighted fields: the counts are summed over the fields before they are saturated."""

    def __init__(self, docs, weights, k1=1.2, b=0.6, tok=tokens):
        self.k1, self.tok = k1, tok
        self.tf, df = [], Counter()
        lens = {f: np.array([len(tok(d.get(f, ""))) for d in docs], float) for f in weights}
        avg = {f: max(l.mean(), 1e-9) for f, l in lens.items()}
        for i, d in enumerate(docs):
            tf = Counter()
            for f, w in weights.items():
                bf = b if f == "body" else 0.3 if b else 0
                norm = 1 - bf + bf * lens[f][i] / avg[f]
                for t, c in Counter(tok(d.get(f, ""))).items():
                    tf[t] += w * c / norm
            self.tf.append(tf)
            df.update(tf.keys())
        N = len(docs)
        self.idf = {t: np.log(1 + (N - c + 0.5) / (c + 0.5)) for t, c in df.items()}
        self.post = {}
        for i, tf in enumerate(self.tf):
            for t, v in tf.items():
                self.post.setdefault(t, []).append((i, v * (k1 + 1) / (v + k1)))
        self.n = N

    def scores(self, queries, weigh=None):
        out = np.zeros((len(queries), self.n), np.float32)
        for q, text in enumerate(queries):
            for t, c in Counter(self.tok(text)).items():
                for i, v in self.post.get(t, ()):
                    out[q, i] += self.idf[t] * v * (weigh(t) if weigh else 1)
        return out


# Vectors

_models = {}


def _st(name, **kw):
    import torch
    from sentence_transformers import SentenceTransformer
    if name not in _models:
        _models.clear()
        torch.cuda.empty_cache()
        _models[name] = SentenceTransformer(name, device="cuda", cache_folder=str(CACHE / "hf"), **kw)
    return _models[name]


QUERY_PROMPT = {
    "Qwen/Qwen3-Embedding-0.6B": "Instruct: Given a reader's question about Christianity, retrieve notes that answer the question\nQuery:",
    "Qwen/Qwen3-Embedding-4B": "Instruct: Given a reader's question about Christianity, retrieve notes that answer the question\nQuery:",
    "microsoft/harrier-oss-v1-0.6b": "Instruct: Given a reader's question about Christianity, retrieve notes that answer the question\nQuery: ",
    "BAAI/bge-small-en-v1.5": "Represent this sentence for searching relevant passages: ",
    "Snowflake/snowflake-arctic-embed-m-v2.0": "query: ",
}
DTYPE = {"Qwen/Qwen3-Embedding-4B": "float16"}


def embed(name, texts, query=False, max_len=1024, batch=32):
    texts = list(texts)
    file = CACHE / "emb" / f"{name.replace('/', '_')}-{digest(query, max_len, QUERY_PROMPT.get(name) if query else '', *texts)}.npy"
    if file.exists():
        return np.load(file)
    kw = {"model_kwargs": {"dtype": DTYPE[name]}} if name in DTYPE else {}
    m = _st(name, **kw)
    m.max_seq_length = min(max_len, m.max_seq_length or max_len)
    args = {}
    if query and name in QUERY_PROMPT:
        args["prompt"] = QUERY_PROMPT[name]
    elif query and "query" in (m.prompts or {}):
        args["prompt_name"] = "query"
    elif not query and "document" in (m.prompts or {}):
        args["prompt_name"] = "document"
    v = m.encode(texts, batch_size=batch, normalize_embeddings=True, show_progress_bar=False, **args).astype(np.float32)
    file.parent.mkdir(exist_ok=True)
    np.save(file, v)
    return v


def pool(passage_scores, owner, how="max"):
    """Passage scores to note scores: the best passage, or the mean of the best three."""
    n = len(notes())
    owner = np.asarray(owner)
    out = np.full((passage_scores.shape[0], n), -1e9, np.float32)
    for i in range(n):
        s = passage_scores[:, owner == i]
        if s.shape[1] == 0:
            continue
        if how == "max":
            out[:, i] = s.max(1)
        else:
            k = min(3, s.shape[1])
            out[:, i] = np.sort(s, 1)[:, -k:].mean(1)
    return out


def dense_notes(name, queries, max_len=4096, limit=None, batch=4):
    d = embed(name, [whole(n, limit) for n in notes()], max_len=max_len, batch=batch)
    return embed(name, queries, query=True) @ d.T


def dense_passages(name, queries, how="max", context=True, batch=32):
    ps = passages(context)
    d = embed(name, [t for _, t in ps], max_len=1024, batch=batch)
    return pool(embed(name, queries, query=True) @ d.T, [i for i, _ in ps], how)


# Learned word weights, where the question needs no model: the note is expanded once, when it is indexed

def sparse_doc(queries, name="opensearch-project/opensearch-neural-sparse-encoding-doc-v3-distill", how="max"):
    file = CACHE / "emb" / f"sparse-{digest(name, how, *queries, *[t for _, t in passages()])}.npy"
    if file.exists():
        return np.load(file)
    import torch
    from sentence_transformers import SparseEncoder
    m = SparseEncoder(name, device="cuda", cache_folder=str(CACHE / "hf"))
    ps = passages()
    d = m.encode_document([t for _, t in ps], batch_size=32, show_progress_bar=False, convert_to_sparse_tensor=True).cpu().to_dense()
    q = m.encode_query(list(queries), batch_size=32, show_progress_bar=False, convert_to_sparse_tensor=True).cpu().to_dense()
    s = pool((q @ d.T).numpy().astype(np.float32), [i for i, _ in ps], how)
    file.parent.mkdir(exist_ok=True)
    np.save(file, s)
    del m
    torch.cuda.empty_cache()
    return s


# Rerankers: read the question and a note together

def rerank(name, queries, scores, depth=30, text="passages", batch=32):
    """Scores the best `depth` notes of a first ranking again. The note is read as its three best passages by BM25,
    or as its opening."""
    top = np.argsort(-scores, 1, kind="stable")[:, :depth]
    pairs, where = [], []
    ps_by_note = {}
    for i, t in passages(False):
        ps_by_note.setdefault(i, []).append(t)
    for q, query in enumerate(queries):
        qt = set(tokens(query))
        for i in top[q]:
            if scores[q, i] <= -1e8:
                continue
            n = notes()[i]
            if text == "passages":
                best = sorted(ps_by_note.get(i, []), key=lambda p: -len(qt & set(tokens(p))))[:3]
                doc = f"{n['title']}. {n['excerpt']}\n" + "\n".join(b[:700] for b in best)
            else:
                doc = whole(n, 3000)
            pairs.append((query[:1500], doc))
            where.append((q, i))
    file = CACHE / "emb" / f"rerank-{digest(name, *[a + b for a, b in pairs])}.npy"
    if file.exists():
        s = np.load(file)
    else:
        import torch
        from sentence_transformers import CrossEncoder
        _models.clear()
        torch.cuda.empty_cache()
        m = CrossEncoder(name, device="cuda", cache_folder=str(CACHE / "hf"), max_length=1024, model_kwargs={"dtype": "float16"})
        s = np.asarray(m.predict(pairs, batch_size=batch, show_progress_bar=False, activation_fn=torch.nn.Identity()), np.float32)
        file.parent.mkdir(exist_ok=True)
        np.save(file, s)
    out = np.full_like(scores, -1e9)
    for (q, i), v in zip(where, s):
        out[q, i] = v
    return out


# Putting rankings together

def rrf(*mats, k=20, weights=None):
    out = np.zeros_like(mats[0])
    for m, w in zip(mats, weights or [1] * len(mats)):
        order = np.argsort(-m, 1, kind="stable")
        ranks = np.empty_like(order)
        np.put_along_axis(ranks, order, np.arange(m.shape[1])[None, :].repeat(len(m), 0), 1)
        out += w / (k + ranks + 1)
    return out


def norm(m):
    """Each question's scores to mean 0 and spread 1, over the notes that have a score."""
    x = np.where(m <= -1e8, np.nan, m)
    mu, sd = np.nanmean(x, 1, keepdims=True), np.nanstd(x, 1, keepdims=True)
    return np.nan_to_num((x - mu) / (sd + 1e-9), nan=-5.0).astype(np.float32)


@lru_cache
def core_mask():
    return np.array([is_core(n) for n in notes()])


@lru_cache
def link_matrix():
    """A[i, j] = 1 if note i links note j."""
    idx = {t: i for i, t in enumerate(by_title())}
    A = np.zeros((len(idx),) * 2, np.float32)
    for i, n in enumerate(notes()):
        for t in n["links"]:
            if t in idx:
                A[i, idx[t]] = 1
    return A


def ranked(scores, floor=None, depth=50):
    """Titles, best first, for each question."""
    titles = [n["title"] for n in notes()]
    out = []
    for s in scores:
        order = np.argsort(-s, kind="stable")[:depth]
        out.append([titles[i] for i in order if s[i] > (floor if floor is not None else -1e8)])
    return out
