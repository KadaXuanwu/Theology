"""The prototype of the recommended search. One command takes a message and prints what would be sent.

    python search.py "isnt the bible full of copying mistakes"
    python search.py "you only believe because you were born here" --use debate
    python search.py "who disagrees with this" --page claims/jesus-existed
    python search.py --build        makes the index again from data/labels.json and the notes; only what changed is embedded
    ... --no-rewrite                the chat's search without the small model that rewrites the message first
    ... --current                   the notes as they are in this checkout, not at the pinned commit
    ... --brief                     the titles and the size only

chat: the prompt for the answering model, in the form that won in part 8 of the report (WINNER in lib/send.py). If the model
asks to open notes, open_prompt there makes the second call. A small model rewrites the message first (Haiku, through the
`claude` command; without it the search goes on with the message alone). debate: the result of the search tool, for one search of the debate chatbot.
The score of a note is its best passage + its best written question + 0.4 of its keyword score, each on its own scale, added up
over the message and what the small model wrote.
"""

import argparse
import hashlib
import json
import subprocess
import sys
import time
from pathlib import Path

LAB = Path(__file__).resolve().parent
sys.path.insert(0, str(LAB / "lib"))
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("message", nargs="?")
ap.add_argument("--use", choices=["chat", "debate"], default="chat")
ap.add_argument("--page")
ap.add_argument("--build", action="store_true")
ap.add_argument("--no-rewrite", action="store_true")
ap.add_argument("--current", action="store_true")
ap.add_argument("--brief", action="store_true")
args = ap.parse_args()

import common as C

corpus = C.CACHE / ("corpus-current.json" if args.current else "corpus.json")
if args.current or not corpus.exists():
    subprocess.run(["node", "lib/corpus.mjs", *(["--current"] if args.current else [])], cwd=LAB, check=True, stdout=subprocess.DEVNULL)
if args.current:
    _notes = json.loads(corpus.read_text(encoding="utf-8"))["notes"]
    C.notes = lambda: _notes
    C.by_title = lambda: {n["title"]: n for n in _notes}

import rank as R
import send as S
from transformers.utils import logging

logging.disable_progress_bar()

MODEL = "Qwen/Qwen3-Embedding-0.6B"
DIMS = 512
INDEX = C.CACHE / "index"


def texts():
    """What is embedded: every passage, and every written question, with the number of its note."""
    lab = json.loads((C.DATA / "labels.json").read_text(encoding="utf-8"))
    qt = [(i, t) for i, n in enumerate(C.notes()) if n["title"] in lab for t in lab[n["title"]]["questions"] + lab[n["title"]]["objections"] + [lab[n["title"]]["plain"]]]
    docs = []
    for n in C.notes():
        x = lab.get(n["title"], {"questions": [], "objections": [], "plain": ""})
        docs.append({**R.fields(n), "questions": " ".join(x["questions"] + x["objections"]), "plain": x["plain"]})
    return R.passages(), qt, docs


def vectors(items):
    """Vectors by the hash of their text, 512 numbers of 8 bits each. Only a text that is not in the store is embedded."""
    INDEX.mkdir(parents=True, exist_ok=True)
    kf, vf = INDEX / "keys.json", INDEX / "vectors.npy"
    store = dict(zip(json.loads(kf.read_text()), np.load(vf))) if kf.exists() else {}
    keys = [hashlib.sha1(t.encode()).hexdigest()[:16] for t in items]
    new = {k: t for k, t in zip(keys, items) if k not in store}
    if new:
        m = R._st(MODEL)
        m.max_seq_length = 1024
        v = m.encode(list(new.values()), batch_size=32, normalize_embeddings=True, show_progress_bar=False)[:, :DIMS]
        v = np.round(v / np.linalg.norm(v, axis=1, keepdims=True) * 400).clip(-127, 127).astype(np.int8)
        store.update(zip(new, v))
        kf.write_text(json.dumps(list(store)))
        np.save(vf, np.stack(list(store.values())))
    return np.stack([store[k] for k in keys]).astype(np.float32), len(new)


t0 = time.time()
ps, qt, docs = texts()
V, new = vectors([t for _, t in ps] + [t for _, t in qt])
if args.build or new:
    print(f"index: {len(C.notes())} notes, {len(ps)} passages, {len(qt)} questions, {new} embedded in {time.time() - t0:.0f} s, vectors {len(V) * DIMS / 1e6:.1f} MB", file=sys.stderr)
if not args.message:
    sys.exit()

q = {"q": args.message, "history": [], "page": args.page, "use": args.use}
wanted = [C.query_text(q)]
if args.use == "chat" and not args.no_rewrite:
    import llm
    from llmsearch import STEPS, shown
    try:
        a = llm.call(shown(q), STEPS["rewrite"](), llm.HAIKU, "low")
        x = llm.parse_json(a["text"])
        wanted += [x["question"], "\n".join(x["queries"]), x["answer"]]
        print(f"rewritten in {a['ms'] / 1000:.1f} s, {a['in']} tokens in, {a['out']} out:\n  " + "\n  ".join([x["question"], *x["queries"], x["answer"]]), file=sys.stderr)
    except Exception as e:
        print(f"not rewritten: {str(e)[:120]}", file=sys.stderr)

e = R._st(MODEL).encode(wanted, prompt=R.QUERY_PROMPT[MODEL], normalize_embeddings=True, show_progress_bar=False)[:, :DIMS]
bm = R.BM25F(docs, {"title": 4, "tags": 3, "body": 1, "questions": 1, "plain": 1}, k1=2.0, b=0.6)
t1 = time.time()
sims = e @ V.T
p, w = sims[:, :len(ps)], sims[:, len(ps):]
near = R.norm(R.pool(p, [i for i, _ in ps])) + R.norm(R.pool(w, [i for i, _ in qt]))
score = near.sum(0, keepdims=True) + 0.4 * R.norm(bm.scores(wanted[:1]))
if len(wanted) > 1:
    score = score + 0.4 * R.norm(bm.scores([" ".join(wanted[1:])]))
titles = R.ranked(score)[0]
print(f"searched in {(time.time() - t1) * 1000:.0f} ms", file=sys.stderr)

if args.use == "chat":
    r = S.arm_prompt(S.WINNER, q, titles)
    out = f"{r['system']}\n\n{r['context']}\n\n---\n\n{r['question']}{r['after']}"
    names = r["used"]
else:
    names = titles[:5]
    out = S.debate_result(titles, p[0], k=5, budget=6000)
if args.brief:
    print("\n".join(f"{i + 1}. {t}" for i, t in enumerate(names)))
else:
    print(out)
print(f"{len(names)} notes, {len(out)} characters, about {len(out) / C.CHARS_PER_TOKEN:.0f} tokens", file=sys.stderr)
