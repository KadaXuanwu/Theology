"""Runs every method against the test set and prints the table.

    python run.py                 methods that need no language model, on the development questions
    python run.py --final         the same on the held-out questions: the table of the report
    python run.py --all           adds the methods whose language model answers are saved in data/llm/
    python run.py --found         writes what all methods found, for `lib/judge.py --topup`
"""

import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "lib"))
import common as C

if not (C.CACHE / "corpus.json").exists():
    subprocess.run(["node", "lib/corpus.mjs"], cwd=C.LAB, check=True)
if not (C.CACHE / "baseline.json").exists() or len(json.loads((C.CACHE / "baseline.json").read_text(encoding="utf-8"))) != len(C.questions()):
    subprocess.run(["node", "lib/baseline.mjs"], cwd=C.LAB, check=True)

import numpy as np

import evaluate as E
from methods import METHODS

split = "test" if "--final" in sys.argv else "dev"
chosen = {n: m for n, m in METHODS.items() if "--all" in sys.argv or "--found" in sys.argv or "language model" not in m["asks"]}
runs = {}
# A ranking is kept until the questions, the labels, the saved model answers or the methods change.
state = C.digest(*[(C.DATA / f).read_text(encoding="utf-8") for f in ("questions.json", "followups.json", "public.json", "labels.json")],
                 *[f"{f.name} {f.stat().st_size}" for f in sorted((C.DATA / "llm").glob("search-*.jsonl"))],
                 *[(C.LAB / "lib" / f).read_text(encoding="utf-8") for f in ("methods.py", "rank.py", "round2.py", "round3.py", "round6.py", "llmsearch.py", "corpus.mjs")])
(C.CACHE / "runs").mkdir(exist_ok=True)
for n, m in chosen.items():
    kept = C.CACHE / "runs" / f"{C.digest(state, n)}.json"
    if kept.exists():
        runs[n] = json.loads(kept.read_text(encoding="utf-8"))
        continue
    try:
        runs[n] = m["run"]()
        kept.write_text(json.dumps(runs[n], ensure_ascii=False), encoding="utf-8")
    except Exception as e:
        print(f"skipped {n}: {str(e)[:160]}", file=sys.stderr)

if "--found" in sys.argv:
    E.found(list(runs.values()))
    seen = {q: set(v) for q, v in json.loads((C.DATA / "judged-refs.json").read_text(encoding="utf-8")).items()}
    pool = json.loads((C.CACHE / "found.json").read_text(encoding="utf-8"))
    print("not judged yet:", sum(len(set(v) - seen.get(q, set())) for q, v in pool.items()))
    sys.exit()

out = {}
for use in ("chat", "debate", "chat-de", "chat-real"):
    base = E.measure(runs["today"], use, split)
    if not base:
        continue
    print(f"\n{use}: {len(base)} covered questions, {'held out' if split == 'test' else 'development'}")
    print(f"{'method':34} {'in 3':>5} {'in 5':>5} {'in 8 (95% interval)':>22} {'all notes':>9} {'nDCG@8 (95% interval)':>24} {'nDCG gain on today':>24}")
    for n, r in runs.items():
        rows = E.measure(r, use, split)
        f = {k: (C.share if k.startswith("hit") else C.interval)([x[k] for x in rows]) for k in ("hit3", "hit5", "hit", "recall", "ndcg")}
        gain = C.interval([x["ndcg"] - b["ndcg"] for x, b in zip(rows, base)])
        gh = C.interval([x["hit"] - b["hit"] for x, b in zip(rows, base)])
        out.setdefault(use, {})[n] = {"asks": METHODS[n]["asks"], "n": len(rows), **{k: [round(float(y), 4) for y in v] for k, v in f.items()}, "gain_ndcg": [round(float(y), 4) for y in gain], "gain_hit": [round(float(y), 4) for y in gh]}
        print(f"{n:34} {f['hit3'][0]:5.2f} {f['hit5'][0]:5.2f} {f['hit'][0]:7.3f} ({f['hit'][1]:.2f} to {f['hit'][2]:.2f}) {f['recall'][0]:9.2f} {f['ndcg'][0]:7.3f} ({f['ndcg'][1]:.2f} to {f['ndcg'][2]:.2f}) {gain[0]:+8.3f} ({gain[1]:+.2f} to {gain[2]:+.2f})")
if split == "test":
    f = C.DATA / "results-search.json"
    kept = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
    out = {u: {**kept.get(u, {}), **m} for u, m in out.items()}  # without --all, the rows of the language model methods stay
    f.write_text(json.dumps(out, indent=1), encoding="utf-8")
