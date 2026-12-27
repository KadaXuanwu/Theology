"""What every method and every measurement shares: the notes, the questions, the judgements and the measures."""

import hashlib
import json
from functools import lru_cache
from pathlib import Path

import numpy as np

LAB = Path(__file__).resolve().parent.parent
CACHE = LAB / ".cache"
DATA = LAB / "data"
CHARS_PER_TOKEN = 4.24  # worker/README.md, measured on the live chat


@lru_cache
def notes():
    return json.loads((CACHE / "corpus.json").read_text(encoding="utf-8"))["notes"]


@lru_cache
def by_title():
    return {n["title"]: n for n in notes()}


@lru_cache
def by_url():
    return {n["url"]: n for n in notes()}


def is_core(n):
    return n["kind"] not in ("person", "term")


@lru_cache
def questions():
    out = []
    for f in ("questions.json", "followups.json", "public.json"):
        if (DATA / f).exists():
            out += json.loads((DATA / f).read_text(encoding="utf-8"))
    return out


@lru_cache
def judgements():
    """{question id: {title: grade}} with grades 1 to 3; a note that is not named has grade 0."""
    f = DATA / "judgements.json"
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}


def query_text(q, mode="context"):
    """The words a search is given. `plain` is the message alone; `context` adds the message before it and the start
    of the last answer, for a message in a conversation, and the title of the open page."""
    if mode == "plain":
        return q["q"]
    parts = [q["q"]]
    users = [m["text"] for m in q["history"] if m["role"] == "user"]
    answers = [m["text"] for m in q["history"] if m["role"] == "assistant"]
    if users:
        parts.append(users[-1])
    if answers:
        parts.append(answers[-1][:600])
    if q.get("page") and mode == "context":
        parts.append(by_url()[q["page"]]["title"])
    return "\n".join(parts)


def digest(*parts):
    return hashlib.sha1("\x00".join(map(str, parts)).encode("utf-8")).hexdigest()[:16]


# Measures. `sent` is a list of titles, best first.

def relevant(qid, least=2):
    return {t: g for t, g in judgements().get(qid, {}).items() if g >= least}


def covered(qid):
    return bool(relevant(qid))


def hit(qid, sent):
    """A note that answers the question is among those sent: one with the best grade that any note has for it."""
    rel = relevant(qid)
    best = max(rel.values())
    return float(any(rel.get(t) == best for t in sent))


def recall(qid, sent):
    rel = relevant(qid)
    return sum(t in rel for t in sent) / len(rel)


def rank_of_best(qid, ranked):
    rel = relevant(qid)
    best = max(rel.values())
    return next((i + 1 for i, t in enumerate(ranked) if rel.get(t) == best), None)


def ndcg(qid, ranked, k=8):
    g = judgements()[qid]
    gain = lambda x: 2 ** x - 1
    dcg = sum(gain(g.get(t, 0)) / np.log2(i + 2) for i, t in enumerate(ranked[:k]))
    ideal = sum(gain(x) / np.log2(i + 2) for i, x in enumerate(sorted(g.values(), reverse=True)[:k]))
    return dcg / ideal if ideal else 0.0


def interval(values, n=10000, seed=0):
    """Mean and 95% interval of the mean, by bootstrap over the questions."""
    v = np.asarray(values, float)
    if not len(v):
        return (float("nan"),) * 3
    rng = np.random.default_rng(seed)
    means = v[rng.integers(0, len(v), (n, len(v)))].mean(1)
    return v.mean(), *np.percentile(means, [2.5, 97.5])


def share(values, z=1.96):
    """Mean and 95% interval (Wilson) of a share of questions, which stays honest when all or nearly all of them pass."""
    n, p = len(values), float(np.mean(values))
    mid, half = p + z * z / 2 / n, z * np.sqrt(p * (1 - p) / n + z * z / 4 / n / n)
    return p, (mid - half) / (1 + z * z / n), (mid + half) / (1 + z * z / n)
