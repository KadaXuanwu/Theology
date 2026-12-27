"""How the search holds as the vault grows: the held-out questions again, with a random part of the notes that do not answer
them taken away. The slope from a quarter to all of today's notes says what more notes would do.

    python lib/scale.py
"""

import random

import numpy as np

from common import covered, hit, judgements, notes, questions
from methods import METHODS

titles = [n["title"] for n in notes()]
for use in ("chat", "debate"):
    at = [i for i, q in enumerate(questions()) if q["use"] == use and q["split"] == "test" and covered(q["id"])]
    for name in ("today", "qwen-0.6b+questions+bm25", "rewritten, bm25+questions", "rewritten, vectors"):
        ranked = METHODS[name]["run"]()
        out = []
        for part in (0.25, 0.5, 1):
            h = []
            for seed in range(1 if part == 1 else 20):
                gone = set(random.Random(seed).sample(titles, round(len(titles) * (1 - part))))
                for i in at:
                    g = judgements()[questions()[i]["id"]]
                    h.append(hit(questions()[i]["id"], [t for t in ranked[i] if g.get(t, 0) >= 2 or t not in gone][:5]))
            out.append(f"{round(len(titles) * part)} notes {np.mean(h):.3f}")
        print(f"{use:7} {name:28}", "   ".join(out))
