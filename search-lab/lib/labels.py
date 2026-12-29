"""Labels and questions for every note, written once by a model that sees the note and never a test question.

    python lib/labels.py [--cheap]     writes data/labels-vocabulary.json and data/labels.json

Two different ideas use the file: labels that a query can filter on (the owner's JQL idea), and the questions a note answers,
which are indexed with it so that a reader's words can meet other readers' words instead of the note's own.
"""

import json
import re
import sys

import llm
from common import DATA, is_core, notes

RAW = DATA / "llm"


def vocabulary():
    core = "\n".join(f"- {n['title']} ({n['section']}) [{', '.join(n['tags'])}]: {n['excerpt']}" for n in notes() if is_core(n))
    prompt = f"""These are the main notes of a website on arguments for and against Christianity. The site also has short notes on people and terms, and it grows.

{core}

Design a closed list of topic labels to put on every note, so that a search can ask for "topic = hell AND field = philosophy". Forty to fifty-five labels. Each is one subject a reader could ask about, in a short lowercase-hyphen form, with a line that says what falls under it and the everyday words people use for it. Cover the notes and the obvious neighbours the site will reach later. No two labels for one thing.

Answer with JSON only: [{{"label": "...", "covers": "..."}}]"""
    r = llm.run([{"id": "vocabulary", "prompt": prompt, "model": llm.OPUS, "effort": "medium"}], RAW / "labels-vocabulary.jsonl", parse=True)
    v = r["vocabulary"]["json"]
    (DATA / "labels-vocabulary.json").write_text(json.dumps(v, ensure_ascii=False, indent=1), encoding="utf-8")
    return v


FIELDS = ["philosophy", "theology", "biblical-studies", "archaeology", "history", "science", "psychology", "ethics", "sociology", "textual-criticism"]

SHAPE = """{"topics": ["<labels from the list, the main one first, two to six>"],
 "field": ["<one to three of: %s>"],
 "stance": "for" | "against" | "neutral",
 "books": ["<books of the Bible it works with, English names, or empty>"],
 "people": ["<people it is about or leans on, at most eight>"],
 "things": ["<places, objects, texts, events, studies it is about, at most eight>"],
 "objections": ["<objections or statements people make that this note deals with, in the blunt words they use, at most six>"],
 "plain": "<two sentences that say what the note covers in everyday words, for somebody who knows none of the terms>",
 "questions": ["<%s>"]}"""


def jobs(vocab):
    vl = "\n".join(f"- {v['label']}: {v['covers']}" for v in vocab)
    head = f"You label the notes of a website on arguments for and against Christianity, so that readers find them.\n\nTopic labels:\n{vl}\n\n"
    out = []
    for n in notes():
        if not is_core(n):
            continue
        shape = SHAPE % (", ".join(FIELDS), "fifteen different questions this note answers, as real people would type them: plain, blunt, badly put, without the terms, from doubters, believers, students and scoffers; about the whole note and about single points in it")
        out.append({"id": n["title"], "model": llm.OPUS, "effort": "low", "prompt": f"{head}The note:\n\n# {n['title']} ({n['section']})\n\n{n['text']}\n\nAnswer with JSON only, in this shape:\n{shape}"})
    ref = [n for n in notes() if not is_core(n)]
    for b in range(0, len(ref), 10):
        part = ref[b:b + 10]
        shape = SHAPE % (", ".join(FIELDS), "four questions this note answers, as real people would type them, one of them without the name or the term")
        text = "\n\n".join(f"## {i + 1}. {n['title']} ({n['section']})\n{n['text']}" for i, n in enumerate(part))
        out.append({"id": f"ref-{b}", "model": llm.SONNET, "effort": "low", "prompt": f"{head}Ten short notes on people and terms:\n\n{text}\n\nAnswer with JSON only: an object with the numbers of the notes as keys, each value in this shape:\n{shape}", "meta": {"titles": [n["title"] for n in part]}})
    return out


if __name__ == "__main__":
    vocab = vocabulary()
    # --cheap: the small model writes them all, to see whether the gain hangs on a large one
    cheap = "--cheap" in sys.argv
    todo = [{**j, "model": llm.HAIKU} if cheap else j for j in jobs(vocab)]
    res = llm.run(todo, RAW / f"labels-raw{'-cheap' if cheap else ''}.jsonl", workers=6, parse=True)
    llm.check(res)
    ok = {v["label"] for v in vocab}
    out = {}
    for id, r in res.items():
        items = {t: r["json"].get(str(i + 1)) for i, t in enumerate(r["titles"])} if "titles" in r else {id: r["json"]}
        for t, x in items.items():
            if x:
                x["topics"] = [y for y in x.get("topics", []) if y in ok]
                x["questions"] = [re.sub(r"\s+", " ", y) for y in x.get("questions", [])]
                out[t] = x
    missing = [n["title"] for n in notes() if n["title"] not in out]
    print(len(out), "notes labelled, missing", missing[:5])
    (DATA / f"labels{'-cheap' if cheap else ''}.json").write_text("{\n" + ",\n".join(f"{json.dumps(t, ensure_ascii=False)}: {json.dumps(out[t], ensure_ascii=False)}" for t in sorted(out)) + "\n}\n", encoding="utf-8")
