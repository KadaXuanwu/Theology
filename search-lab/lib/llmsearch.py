"""Search steps that ask a language model at question time. Their answers are kept in data/llm/, one file for each step.

    python lib/llmsearch.py pick        the model reads the list of all arguments, claims and evidence, and picks
    python lib/llmsearch.py pick-plain  the same list with each note's plain description and the objections it deals with
    python lib/llmsearch.py jql         the model turns the message into a query on labels
    python lib/llmsearch.py rewrite     the model writes search queries and the answer it would expect
    ... --model <full name> --run 2            another model, or a repeat, kept in a file of its own
"""

import json
import re
import sys
from difflib import get_close_matches

import llm
from common import DATA, by_title, by_url, is_core, notes, questions


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def shown(q):
    out = []
    if q.get("page"):
        out.append(f"(The reader has this page open: \"{by_url()[q['page']]['title']}\")")
    if q["history"]:
        out.append("(Before it: " + " / ".join(f"{'READER' if m['role'] == 'user' else 'ANSWER'}: {m['text'][:900]}" for m in q["history"][-4:]) + ")")
    out.append(("Message to a debater who argues for Christianity: " if q["use"] == "debate" else "Message: ") + q["q"])
    return "\n".join(out)


def labels():
    return json.loads((DATA / "labels.json").read_text(encoding="utf-8"))


def core_list(plain=False):
    lab = labels()
    rows = []
    for i, n in enumerate([n for n in notes() if is_core(n)]):
        if plain:
            x = lab[n["title"]]
            rows.append(f"{i + 1}. {n['title']} | {n['section']} | {x['plain']} | Deals with: {'; '.join(x['objections'])}")
        else:
            rows.append(f"{i + 1}. {n['title']} | {n['section']} | {', '.join(n['tags'])} | {n['excerpt']}")
    return "\n".join(rows)


NEED = ("For a reader's question, pick the notes that answer it. For a message to a debater who argues for Christianity, pick the notes that deal with that "
        "objection or statement, the ones that support a reply, and the objection to expect next.")

STEPS = {
    "pick": lambda: (f"You find notes on a website of arguments for and against Christianity. These are all its arguments, claims and evidence notes. The site also has short notes on people and terms, which you name by the person or the term.\n\n{core_list()}\n\n{NEED} Up to eight, the best first. None if nothing fits; do not stretch.\n"
                     'Answer with JSON only: {"notes": [<numbers>], "people_and_terms": ["<at most three names or terms the message asks about>"]}'),
    "pick-plain": lambda: (f"You find notes on a website of arguments for and against Christianity. These are all its arguments, claims and evidence notes. The site also has short notes on people and terms, which you name by the person or the term.\n\n{core_list(True)}\n\n{NEED} Up to eight, the best first. None if nothing fits; do not stretch.\n"
                           'Answer with JSON only: {"notes": [<numbers>], "people_and_terms": ["<at most three names or terms the message asks about>"]}'),
    "jql": lambda: ("You turn a message into a query on the labels of a website of notes on arguments for and against Christianity.\n\nFields and values:\n"
                    "topics: " + "; ".join(f"{v['label']} ({v['covers']})" for v in json.loads((DATA / 'labels-vocabulary.json').read_text(encoding='utf-8'))) + "\n"
                    "kind: argument-for, argument-against, claim, evidence, person, term\nfield: philosophy, theology, biblical-studies, archaeology, history, science, psychology, ethics, sociology, textual-criticism\n"
                    "books: books of the Bible\npeople: names\nthings: places, objects, texts, events\n\n"
                    f"{NEED.replace('pick the notes', 'write the query that finds the notes')}\nThe query is a list of clauses joined by OR, the most exact first. Within a clause every field must match, and a field matches when the note has any one of its values. Leave out fields that do not matter. One to four clauses.\n"
                    'Answer with JSON only: {"clauses": [{"topics": ["..."], "kind": ["..."], "people": ["..."]}], "words": "<three to eight words to rank the matches by>"}'),
    "rewrite": lambda: ("A reader's message goes to a search over notes on arguments for and against Christianity. Write what the search should look for.\n"
                        'Answer with JSON only: {"question": "<the message as one clear question that stands on its own, with what it refers to filled in>", '
                        '"queries": ["<two to four short searches in the words a scholarly note would use, one for each subject in the message>"], '
                        '"answer": "<three sentences such as a note that answers it might contain>"}'),
}


def file(step, model=llm.HAIKU, run="1"):
    return DATA / "llm" / f"search-{step}-{model}{'' if run == '1' else '-r' + run}.jsonl"


def go(step, model=llm.HAIKU, run="1", ids=None, workers=8):
    system = STEPS[step]()
    jobs = [{"id": q["id"], "model": model, "effort": "low", "system": system, "prompt": shown(q)} for q in questions() if ids is None or q["id"] in ids]
    res = llm.run(jobs, file(step, model, run), workers=workers, parse=True)
    llm.check(res)
    return res


def results(step, model=llm.HAIKU, run="1"):
    return {k: r["json"] for k, r in llm.load(file(step, model, run)).items()}


def resolve_name(name):
    """A person or a term as a model writes it, to the note that has it."""
    titles = by_title()
    if name in titles:
        return name
    low = {t.lower(): t for t in titles}
    for n in notes():
        for a in n["aliases"]:
            low.setdefault(a.lower(), n["title"])
    key = re.sub(r"\s*\(.*\)", "", name).strip().lower()
    if key in low:
        return low[key]
    if len(key.split()) == 1:  # a surname
        c = [t for t in titles if not is_core(titles[t]) and t.lower().split()[-1] == key]
        if len(c) == 1:
            return c[0]
    m = get_close_matches(key, [k for k, t in low.items() if not is_core(titles[t])], 1, 0.86)
    return low[m[0]] if m else None


def picked(step="pick", model=llm.HAIKU, run="1"):
    """Titles for each question id, best first."""
    core = [n["title"] for n in notes() if is_core(n)]
    out = {}
    for id, x in results(step, model, run).items():
        c = [core[int(i) - 1] for i in x.get("notes", []) if str(i).isdigit() and 0 < int(i) <= len(core)]
        r = [t for t in (resolve_name(n) for n in x.get("people_and_terms", []) if isinstance(n, str)) if t]
        out[id] = (c, r)
    return out


if __name__ == "__main__":
    ids = None
    if "--sample" in sys.argv:
        import random
        n = int(arg("--sample", "0"))
        ids = {q["id"] for q in random.Random(9).sample(questions(), n)}
    r = go(sys.argv[1], arg("--model", llm.HAIKU), arg("--run", "1"), ids)
    print(len(r), "answers; tokens in", sum(x["in"] for x in r.values()) // len(r), "out", sum(x["out"] for x in r.values()) // len(r), "ms", sum(x["ms"] for x in r.values()) // len(r))
