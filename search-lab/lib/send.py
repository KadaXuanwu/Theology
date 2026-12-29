"""What goes to the model once the notes are found: the prompt for the chat bubble, and the search result for the debate chatbot.

Today's chat sends eight notes in full and one line for every note of the vault. Here only a few notes are sent, in one of
three forms, and the list holds only the next best notes or the notes that the sent ones link to.
"""

import re
from difflib import get_close_matches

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
3. %s
4. Do not take a side. The vault exists to lay out both cases and show what each rests on, not to settle which is right. Describe what a note argues; do not endorse it or rebut it.
5. Do not soften or tidy an argument into something the note did not say. If you are paraphrasing, stay close. If precision matters, quote a short phrase.
6. Be short. A few sentences. This is a chat bubble, not an essay.
7. If asked what you are or what you do, say in a sentence or two that you find and explain notes in this vault, and suggest a question. If asked for something unrelated to the vault, such as a recipe, say that is outside what you can help with here.
8. Notes marked stub or drafted have not been source checked. Notes marked sourced-stale were checked under an earlier version of the process and may be incomplete or out of date. Say so if you lean on one."""


FORMS = {
    "full": "the full text of the few notes that a search found for this message",
    "passages": "the description and the best fitting passages of the few notes that a search found for this message",
    "short": "the text of the few notes that a search found for this message, without the source lists at their foot",
}
NEAREST = "The search always returns its nearest notes, so they may have nothing to do with the message: then rule 1 holds."
UNREAD = " If a note in the list would answer the question, name it in brackets and say plainly that you have not read it here."
SOURCES = " If the reader asks where something comes from, give the names and years that the notes give, and say that the page of the note lists its sources."

# The ways to offer notes from the list, tried on the development questions: what is said, and whether it stands at the end of
# the rules or after the message, as the last thing the model reads.
OPEN_IF_MISSING = """Before you answer, look at the list of linked notes. If the notes given leave out the answer or a main part of it, and a title in the list promises just that, you may open one or two notes from the list. Then write only this line and nothing else:
OPEN: [[exact title]] [[exact title]]
You then get their text and answer. If the notes given are enough, or nothing in the list promises more, answer right away."""
OPEN_FIRST = """You work in two steps. First compare the message with the notes given and with the list of linked notes. If a title in the list seems to deal with the message, or with a part of it that the notes given leave out or treat only in passing, open it: one or two notes, by writing only this line and nothing else:
OPEN: [[exact title]] [[exact title]]
You then get their text and answer in the second step. Answer at once only if the notes given cover the whole message, or if no title in the list fits it."""
OPEN_LIST = """You work in two steps. First compare the message with the notes given and with the titles in the list at the end. The notes given are open already. If a title in the list seems to deal with the message, or with a part of it that the notes given leave out or treat only in passing, open it: one or two notes from the list, by writing only this line and nothing else:
OPEN: [[exact title]] [[exact title]]
You then get their text and answer in the second step. Answer at once if the notes given cover the whole message, or if no title in the list fits it."""
OFFERS = {None: ("", None), "if missing": (OPEN_IF_MISSING, "rules"), "first": (OPEN_FIRST, "rules"), "first, last": (OPEN_FIRST, "end"), "list": (OPEN_LIST, "end")}
OPENED = "\n\nYou have opened notes from the list once, and cannot open more: answer now."


def rules(form, listed="next"):
    """The rules with what this message is given: `listed` is "next" for the notes that came next in the search, "links" for
    the notes that the sent ones link to or are linked from, and None for no list."""
    then = {"next": ", and then a list of other notes that came next", "links": ", and then a list of notes that these link to or are linked from", None: ""}[listed]
    return RULES % (f"You are given {FORMS[form]}{then}. {NEAREST}" + (UNREAD if listed else "") + (SOURCES if form == "short" else ""))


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


def linked(sent, ranking):
    """The notes that the sent ones link to or are linked from, in the order of the ranking; those it does not hold come last,
    the ones with most links to the sent notes first."""
    count = {}
    for t in sent:
        for x in set(by_title()[t]["links"]) | set(by_title()[t]["backlinks"]):
            if x in by_title() and x not in sent:
                count[x] = count.get(x, 0) + 1
    at = {t: i for i, t in enumerate(ranking)}
    return sorted(count, key=lambda t: (at.get(t, len(at)), -count[t], t))


def line(t, first=True):
    n = by_title()[t]
    return f"- {t} | {n['section']}" + (f" | {n['excerpt']}" if first else "")


def body(t, form, scores=None, budget=None):
    n = by_title()[t]
    return f"{head(n)}\n\n{excerpt(IDX[t], scores, budget)[0] if form == 'passages' else n['text'] if form == 'full' else n['short']}"


def note_list(titles, links=False, first=True):
    name = "Notes that these link to or are linked from, by title" if links else "Other notes that came next, by title"
    return f"\n\n## {name}{' and first line' if first else ''}\n\n" + "\n".join(line(t, first) for t in titles) if titles else ""


def chat_prompt(q, titles, scores=None, form="passages", k=6, more=12, budget=2800, links=0, first=True, offer=None):
    """titles: the ranking. scores: one number for each passage of the vault, for this message, where form is "passages".
    k notes are sent and the next `more` listed, or with `links` that many of the notes linked with the sent ones. `offer`: how the model is told that it may open notes from the list."""
    page = next((n for n in notes() if n["url"] == q.get("page")), None)
    order = ([page["title"]] if page else []) + [t for t in titles if not page or t != page["title"]]
    chosen = order[:k]
    listed = linked(chosen, titles)[:links] if links else order[k:k + more]
    assert len(set(chosen + listed)) == len(chosen + listed), "a note is sent or listed twice"
    asked = f"The reader is currently on the note \"{page['title']}\".\n\n{q['q']}" if page else q["q"]
    found = "## The notes found\n\n" + "\n\n---\n\n".join(body(t, form, scores, budget) for t in chosen)
    say, at = OFFERS[offer if listed else None]
    say = say if links else say.replace("list of linked notes", "list of other notes")
    return {"system": rules(form, "links" if links else "next" if listed else None) + (f"\n\n{say}" if at == "rules" else ""), "after": f"\n\n---\n\n{say}" if at == "end" else "", "context": found + note_list(listed, bool(links), first),
            "found": found, "links": bool(links), "first": first, "question": asked, "used": chosen, "listed": listed}


def wants(text, sent, listed):
    """What an answer asks to open: None if it is an answer, else the titles that can be opened, at most two. A title that does
    not exist, or a note that was sent already, is left out."""
    m = re.search(r"^[\W_]*OPEN:(.*)", text, re.M | re.S)
    if not m:
        return None
    names = re.findall(r"\[\[([^\]]+)\]\]", m[1]) or re.split(r"[\n;]", m[1])
    out = []
    for name in names:
        t = as_title(name, listed)
        if t and t not in sent and t not in out:
            out.append(t)
    return out[:2]


def as_title(name, listed):
    """A title as a model writes it, to the title of a note, or None."""
    flat = lambda s: re.sub(r"[^\w ]+", "", s.split(" | ")[0]).strip().casefold()
    if name.strip() in by_title():
        return name.strip()
    near = {flat(t): t for t in listed}
    return {flat(t): t for t in by_title()}.get(flat(name)) or next((near[x] for x in get_close_matches(flat(name), near, 1, 0.9)), None)


def open_prompt(p, opened, form="short"):
    """The second call, after the model asked to open notes: the same prompt with their text, and without them in the list."""
    listed = [t for t in p["listed"] if t not in opened]
    text = "\n\n---\n\n".join(body(t, form) for t in opened) or "None: what you named is not a note in the list."
    return {**p, "system": rules(form, "links" if p["links"] else "next") + OPENED, "after": "", "context": f"{p['found']}\n\n## The notes you opened\n\n{text}{note_list(listed, p["links"], p["first"])}", "listed": listed, "opened": opened}


# The arms of lib/answers.py: what is sent of one and the same ranking. Which of them went to the held-out questions is in FINAL
# there, the others were only tried on the development questions.
ARMS = {
    "full5": {"name": "Five notes in full, and the next twelve as a line each", "send": {"form": "full", "k": 5, "more": 12}},
    "short5": {"name": "Five notes without sources and Related, and the same list", "send": {"form": "short", "k": 5, "more": 12}},
    "short8": {"name": "Eight notes cut the same way, and the next nine as a line each", "send": {"form": "short", "k": 8, "more": 9}},
    "short5only": {"name": "Five cut notes, no list", "send": {"form": "short", "k": 5, "more": 0}},
    "short4": {"name": "Four cut notes, and the next thirteen as a line each", "send": {"form": "short", "k": 4, "more": 13}},
    "short3": {"name": "Three cut notes, and the next fourteen as a line each", "send": {"form": "short", "k": 3, "more": 14}},
    "links20": {"name": "Five cut notes, 20 linked titles, may open two if the answer is missing", "send": {"form": "short", "k": 5, "links": 20, "first": False, "offer": "if missing"}},
    "links20line": {"name": "The same, each title with its first line", "send": {"form": "short", "k": 5, "links": 20, "offer": "if missing"}},
    "links40": {"name": "The same with 40 titles alone", "send": {"form": "short", "k": 5, "links": 40, "first": False, "offer": "if missing"}},
    "ask20": {"name": "Five cut notes, 20 linked titles, told to look at the list first", "send": {"form": "short", "k": 5, "links": 20, "first": False, "offer": "first"}},
    "ask20last": {"name": "The same, told after the message", "send": {"form": "short", "k": 5, "links": 20, "first": False, "offer": "first, last"}},
    "ask20lastline": {"name": "The same, each title with its first line", "send": {"form": "short", "k": 5, "links": 20, "offer": "first, last"}},
    "open20": {"name": "Five cut notes, 20 linked titles, told after the message to look at the list first, and that the notes given are open already", "send": {"form": "short", "k": 5, "links": 20, "first": False, "offer": "list"}},
    "open20line": {"name": "The same, each title with its first line", "send": {"form": "short", "k": 5, "links": 20, "offer": "list"}},
    "open10line": {"name": "The same with 10 titles", "send": {"form": "short", "k": 5, "links": 10, "offer": "list"}},
    "open40": {"name": "The same with 40 titles alone", "send": {"form": "short", "k": 5, "links": 40, "first": False, "offer": "list"}},
    "next5": {"name": "Five cut notes and the next twelve as a line each, of which the model may open two", "send": {"form": "short", "k": 5, "more": 12, "offer": "list"}},
    "asknext5": {"name": "The same, told in the words of ask20last", "send": {"form": "short", "k": 5, "more": 12, "offer": "first, last"}},
    "next3": {"name": "Three cut notes and the next fourteen as a line each, of which the model may open two", "send": {"form": "short", "k": 3, "more": 14, "offer": "list"}},
    "open3line": {"name": "Three cut notes and 20 linked notes as a line each, of which the model may open two", "send": {"form": "short", "k": 3, "links": 20, "offer": "list"}},
}


WINNER = "open20"  # by the rule in winner() of lib/answers.py, on the held-out questions


def arm_prompt(arm, q, titles):
    return chat_prompt(q, titles, **ARMS[arm]["send"])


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
