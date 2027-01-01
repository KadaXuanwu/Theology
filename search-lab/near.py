"""A short list of linked notes, filtered by search score, on the development questions. Run from search-lab/.

    python near.py left          how many verdicts are missing. Calls no model
    python near.py judge dev4    the missing verdicts by Opus; likewise dev5. What is saved is not asked again
    python near.py table         all rounds together, then each round. Calls no model
    python near.py cut           how many of the linked notes fit at other cut-offs. Calls no model, but needs the vectors in .cache/
    python near.py answer dev4   the answers, which are saved already

dev4 and dev5 reuse the saved answers of dev2 and dev3 for the four older forms; near and nearline were answered anew. All
six were put before the judge together, so the verdicts of dev2 and dev3 are not reused.
"""
import json
import sys
from functools import lru_cache

sys.path.insert(0, "lib")
import numpy as np

import answers as A
import llm
import send as S
from common import covered, interval, notes, questions

MIN, WITHIN = 2.5, 8  # chosen on the development questions from the grades of the listed notes
OLD = {"dev4": "dev2", "dev5": "dev3"}
SAVED, NEW = ["full5", "short5", "open20", "next5"], ["near", "nearline"]
S.ARMS["near"] = {"name": "Five cut notes, and the linked notes among the next 8 that score 2.5 or more, titles alone", "send": {"form": "short", "k": 5, "offer": "list"}}
S.ARMS["nearline"] = {"name": "The same, each title with its first line", "send": {"form": "short", "k": 5, "offer": "list"}}
A.DEV.clear()
A.DEV.update({r: SAVED + NEW for r in OLD})
linked, prompt, reopen = S.linked, S.arm_prompt, S.open_prompt


@lru_cache
def scores():
    """The summed score of every note for every question, as the search ranks by it. Needs the vectors."""
    import rank as R
    from methods import rewritten_vectors
    return np.asarray(R.norm(rewritten_vectors())), {q["id"]: i for i, q in enumerate(questions())}, {n["title"]: i for i, n in enumerate(notes())}


def arm_prompt(arm, q, titles):
    if arm not in NEW:
        return prompt(arm, q, titles)
    w, row, col = scores()

    def short(sent, ranking):
        of = set(linked(sent, ranking))
        return [t for t in [t for t in ranking if t not in sent][:WITHIN] if t in of and w[row[q["id"]], col[t]] >= MIN]

    S.linked = short
    try:
        p = S.chat_prompt(q, titles, form="short", k=5, links=WITHIN, first=arm == "nearline", offer="list")
        return p if p["listed"] else S.chat_prompt(q, titles, form="short", k=5, more=0)
    finally:
        S.linked = linked


def open_prompt(p, opened, form="short"):
    out = reopen(p, opened, form)
    if not out["listed"]:
        out["system"] = S.rules(form, None) + S.OPENED
    return out


S.arm_prompt, S.open_prompt = arm_prompt, open_prompt


def against(*controls):
    """The difference of each form to other controls than full5, in right and useful answers, over both rounds."""
    v, c = {r: A.verdicts(r) for r in OLD}, [i for i in A.ids_of("dev4") if covered(i)]
    right = lambda a, i: np.mean([v[r][a, i]["right"] == 2 for r in OLD])
    for a in SAVED + NEW:
        print(f"{a:10}", *(f"against {b} {m * 100:+.1f} ({lo * 100:+.1f} to {hi * 100:+.1f})" for b in controls if b != a for m, lo, hi in [interval([right(a, i) - right(b, i) for i in c])]))


def lists():
    """How long the list of each form is, and how many of its notes fit the question. The list is the same in both rounds."""
    sent, ids = llm.load(A.OUT / "sent-dev4.jsonl"), A.ids_of("dev4")
    for a in SAVED + NEW:
        listed = {i: sent[f"{a}/{i}"]["listed"] for i in ids}
        fit = [A.fits(i, t) for i in ids if covered(i) for t in listed[i]]
        print(f"{a:10} lists {np.mean([len(x) for x in listed.values()]):.1f} notes, none for {sum(not x for x in listed.values())} of {len(ids)} questions; on covered questions {sum(fit)} of {len(fit)} fit ({np.mean(fit) * 100:.0f}%)")


def cut():
    """The linked notes that other cut-offs would keep, on the covered questions. The choice was made on these numbers' questions."""
    (w, row, col), sent, ids = scores(), llm.load(A.OUT / "sent-dev4.jsonl"), A.ids_of("dev4")
    for least in (0, 2, MIN, 3, 3.5):
        kept, fit, all_fit, empty = 0, 0, 0, 0
        for i in ids:
            used, ranking = sent[f"open20/{i}"]["used"], A.rankings()[i]
            of = linked(used, ranking)
            keep = [t for t in [t for t in ranking if t not in used][:WITHIN] if t in of and w[row[i], col[t]] >= least]
            empty += not keep
            if covered(i):
                kept, fit, all_fit = kept + len(keep), fit + sum(A.fits(i, t) for t in keep), all_fit + sum(A.fits(i, t) for t in of)
        print(f"score {least} or more: {fit} of {kept} listed notes fit ({fit / kept * 100:.0f}%), {fit / all_fit * 100:.0f}% of the {all_fit} linked notes that fit are kept, no list for {empty} of {len(ids)} questions")


if __name__ == "__main__":
    what, run = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None
    if what == "answer":
        A.answer(run)
    elif what == "judge":
        A.judge(run)
    elif what == "left":
        for r in OLD:
            print(r, len(A.ids_of(r)) - len(llm.load(A.OUT / f"sent-judged-{r}.jsonl")), "verdicts missing of", len(A.ids_of(r)))
    elif what == "table":
        for r in ("devs", *OLD):
            print(f"\n{r}")
            A.show(A.rows(r))
        print()
        against("open20", "short5", "next5")
        print()
        lists()
    elif what == "cut":
        cut()
