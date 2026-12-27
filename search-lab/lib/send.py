"""What goes to the model once the notes are found: the prompt for the chat bubble, and the search result for the debate chatbot.

Today's chat sends eight notes in full and one line for every note of the vault. Here a note is sent as its description and
the passages that fit the message best, and the list holds only the next best notes.
"""

import re

import numpy as np

import rank as R
from common import by_title, is_core, notes

T = [n["title"] for n in notes()]
IDX = {t: i for i, t in enumerate(T)}
OWN = {}
for _k, (_i, _t) in enumerate(R.passages()):
    OWN.setdefault(_i, []).append(_k)

RULES = """You are a reading assistant for a research vault about arguments for and against Christianity. The vault maps arguments, claims and evidence as linked notes, so that any statement can be traced back to what it rests on.

Rules, in order of importance:

1. Answer only from the notes given below. If they do not cover something, say so plainly: "The vault does not have a note on that yet." Never fill a gap from your own knowledge, and never guess what a note probably says. A note that mentions the subject only in passing still counts: name it and say how little it says.
2. Refer to any note by writing its exact title in double square brackets, like [[Jesus Existed]]. Copy the title exactly as it is spelled below. Do not write urls or links of your own; the brackets become links on their own.
3. You are given %s of the few notes that a search found for this message, and then a list of other notes that came next. The search always returns its nearest notes, so they may have nothing to do with the message: then rule 1 holds. If a note in the list would answer the question, name it in brackets and say plainly that you have not read it here.
4. Do not take a side. The vault exists to lay out both cases and show what each rests on, not to settle which is right. Describe what a note argues; do not endorse it or rebut it.
5. Do not soften or tidy an argument into something the note did not say. If you are paraphrasing, stay close. If precision matters, quote a short phrase.
6. Be short. A few sentences. This is a chat bubble, not an essay.
7. If asked what you are or what you do, say in a sentence or two that you find and explain notes in this vault, and suggest a question. If asked for something unrelated to the vault, such as a recipe, say that is outside what you can help with here.
8. Notes marked stub or drafted have not been source checked. Notes marked sourced-stale were checked under an earlier version of the process and may be incomplete or out of date. Say so if you lean on one."""


def passage_scores(query_vectors, passage_vectors):
    return query_vectors @ passage_vectors.T


def excerpt(i, scores, budget, always=("Limits",)):
    """A note as its description and its best passages, in the note's own order, up to `budget` characters."""
    n = notes()[i]
    ps = n["passages"]
    own = OWN.get(i, [])
    if not is_core(n) or sum(len(p["text"]) for p in ps) <= budget:
        keep = set(range(len(ps)))
    else:
        keep = {0}
        used = len(ps[0]["text"])
        for j in np.argsort(-scores[own]):
            j = int(j)
            if j in keep:
                continue
            if used + len(ps[j]["text"]) > budget and len(keep) > 2:
                continue
            keep.add(j)
            used += len(ps[j]["text"])
        for h in always:  # one passage under this heading, the best, so that what a note does not reach is never cut away
            under = [j for j in range(len(ps)) if ps[j]["heading"] == h]
            if under and not keep & set(under):
                keep.add(max(under, key=lambda j: scores[own[j]]))
    out, heading = [], None
    for j in sorted(keep):
        p = ps[j]
        if p["heading"] != heading:
            heading = p["heading"]
            if heading and heading != "Description":
                out.append(f"{heading}:")
        out.append(("- " if heading not in ("Description", "Origins", None, "") else "") + p["text"])
    return "\n".join(out), sorted(keep)


def head(n):
    status = f", {n['status']}" if n["status"] and n["status"] != "sourced" else ""
    return f"### {n['title']}\n({n['section']}{status})"


def chat_prompt(q, titles, scores, full=False, k=6, more=12, budget=2800):
    """titles: the ranking. scores: one number for each passage of the vault, for this message."""
    page = next((n for n in notes() if n["url"] == q.get("page")), None)
    order = ([page["title"]] if page else []) + [t for t in titles if not page or t != page["title"]]
    chosen, rest = order[:k], order[k:k + more]
    if full:
        bodies = [f"{head(by_title()[t])}\n\n{by_title()[t]['text']}" for t in chosen]
    else:
        bodies = [f"{head(by_title()[t])}\n\n{excerpt(IDX[t], scores, budget)[0]}" for t in chosen]
    listed = "\n".join(f"- {t} | {by_title()[t]['section']} | {by_title()[t]['excerpt']}" for t in rest)
    context = "## The notes found\n\n" + "\n\n---\n\n".join(bodies) + "\n\n## Other notes that came next, by title and first line\n\n" + listed
    asked = f"The reader is currently on the note \"{page['title']}\".\n\n{q['q']}" if page else q["q"]
    return {"system": RULES % ("the full text" if full else "the description and the best fitting passages"), "context": context, "question": asked, "used": chosen, "listed": rest}


# The debate chatbot

COUNTER = re.compile(r"^(Countered By|Disputed By|Disputed|Contested)", re.I)


def debate_result(titles, scores, k=8, budget=2600, seen=()):
    """The answer of the search tool. For each note: what it says on the point, its sources, what it admits, what is said
    against it, and the notes it rests on."""
    out = []
    for t in titles[:k]:
        n = by_title()[t]
        if t in seen:
            out.append(f"{head(n)}\n(given above)")
            continue
        text, kept = excerpt(IDX[t], scores, budget, always=("Limits", next((p["heading"] for p in n["passages"] if COUNTER.match(p["heading"])), "Limits")))
        keys = list(dict.fromkeys(s for j in kept for s in n["passages"][j]["sources"]))
        src = [re.sub(r"\s+", " ", n["sources"][s])[:260] for s in keys if s in n["sources"]][:8]
        links = [x for x in n["links"] if x in IDX and is_core(by_title()[x])][:6]
        up = [x for x in n["backlinks"] if x in IDX and is_core(by_title()[x])][:6]
        part = [head(n), "", text]
        if src:
            part += ["Sources:"] + [f"- {s}" for s in src]
        if links:
            part.append("Rests on or replies to: " + "; ".join(f"[[{x}]]" for x in links))
        if up:
            part.append("Used by: " + "; ".join(f"[[{x}]] ({by_title()[x]['section']})" for x in up))
        out.append("\n".join(part))
    return "\n\n---\n\n".join(out)
