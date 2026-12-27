"""The parts that search methods are made of. Each ranker returns a matrix: a score for every question and every note.

Embeddings and scores are kept in .cache/, by the hash of the model and of the texts, so a second run costs nothing.
"""

import json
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

@lru_cache(200000)
def _tok_cached(text, tok):
    return tuple(tok(text))


_field_cache = {}


def _field_matrix(texts, vocab_key, tok):
    """Counts of every word in one field of every note, as a sparse matrix over a vocabulary shared by all fields."""
    key = (digest(*texts), tok.__name__)
    if key not in _field_cache:
        rows, cols, vals = [], [], []
        for i, t in enumerate(texts):
            for w, c in Counter(_tok_cached(t, tok)).items():
                rows.append(i), cols.append(_vocab.setdefault(w, len(_vocab))), vals.append(c)
        _field_cache[key] = (rows, cols, vals)
    return _field_cache[key]


_vocab = {}


class BM25F:
    """BM25 over weighted fields: the counts are summed over the fields before they are saturated."""

    def __init__(self, docs, weights, k1=1.2, b=0.6, b_short=0.3, tok=tokens):
        from scipy.sparse import csr_matrix
        self.tok = tok
        weights = {f: w for f, w in weights.items() if w}
        parts = {f: _field_matrix([d.get(f, "") for d in docs], None, tok) for f in weights}
        N, V, total = len(docs), len(_vocab), None
        for f, w in weights.items():
            r, c, v = parts[f]
            m = csr_matrix((np.array(v, np.float32), (r, c)), shape=(N, V))
            lens = np.asarray(m.sum(1)).ravel()
            bf = b if f in ("body", "questions") else b_short
            nrm = 1 - bf + bf * lens / max(lens.mean(), 1e-9)
            m = m.multiply((w / np.maximum(nrm, 1e-9))[:, None]).tocsr()
            total = m if total is None else total + m
        total = total.tocsr()
        df = np.asarray((total > 0).sum(0)).ravel()
        self.idf = np.log(1 + (N - df + 0.5) / (df + 0.5))
        total.data = total.data * (k1 + 1) / (total.data + k1)
        self.m = total.multiply(self.idf[None, :]).tocsr().T.tocsr()
        self.V = V

    def scores(self, queries):
        from scipy.sparse import csr_matrix
        r, c, v = [], [], []
        for i, text in enumerate(queries):
            for w, n in Counter(_tok_cached(text, self.tok)).items():
                j = _vocab.get(w)
                if j is not None and j < self.V:
                    r.append(i), c.append(j), v.append(1.0)
        q = csr_matrix((v, (r, c)), shape=(len(queries), self.V))
        return np.asarray((q @ self.m).todense(), np.float32)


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
# A model that needs its authors' own code is loaded at the one version whose code was read.
OWN_CODE = {"MongoDB/voyage-4-nano": "587d8d6dcaec029a9779c2098d6af020e4a07c01"}


def embed(name, texts, query=False, max_len=1024, batch=32):
    texts = list(texts)
    file = CACHE / "emb" / f"{name.replace('/', '_')}-{digest(query, max_len, QUERY_PROMPT.get(name) if query else '', *texts)}.npy"
    if file.exists():
        return np.load(file)
    kw = {"model_kwargs": {"dtype": DTYPE[name]}} if name in DTYPE else {}
    if name in OWN_CODE:
        kw.update(trust_remote_code=True, revision=OWN_CODE[name])
    m = _st(name, **kw)
    if not name.startswith("minishlab"):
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
        qt = set(_tok_cached(query, tokens))
        for i in top[q]:
            if scores[q, i] <= -1e8:
                continue
            n = notes()[i]
            if text == "passages":
                best = sorted(ps_by_note.get(i, []), key=lambda p: -len(qt & set(_tok_cached(p, tokens))))[:3]
                doc = f"{n['title']}. {n['excerpt']}\n" + "\n".join(b[:700] for b in best)
            else:
                doc = whole(n, 3000)
            pairs.append((query[:1500], doc))
            where.append((q, i))
    file = CACHE / "emb" / f"rerank-{name.replace('/', '_')}.json"  # one score for each pair, so new questions add to it
    known = json.loads(file.read_text(encoding="utf-8")) if file.exists() else {}
    keys = [digest(a, b) for a, b in pairs]
    todo = [i for i, k in enumerate(keys) if k not in known]
    if todo:
        import torch
        from sentence_transformers import CrossEncoder
        _models.clear()
        torch.cuda.empty_cache()
        m = CrossEncoder(name, device="cuda", cache_folder=str(CACHE / "hf"), max_length=512 if name == "BAAI/bge-reranker-base" else 1024, model_kwargs={"dtype": "float16"})
        for b in range(0, len(todo), 2000):
            part = todo[b:b + 2000]
            s = m.predict([pairs[i] for i in part], batch_size=batch, show_progress_bar=False, activation_fn=torch.nn.Identity())
            known.update({keys[i]: round(float(v), 4) for i, v in zip(part, s)})
            file.parent.mkdir(exist_ok=True)
            file.write_text(json.dumps(known), encoding="utf-8")
    s = [known[k] for k in keys]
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
