"""The whole thing: a small model answers the chat's held-out questions from exactly what each search would send, and a judge
who does not know which search it was reads every answer against the notes.

    python lib/answers_first.py answer            the answers, data/llm/answers.jsonl
    python lib/answers_first.py judge             the verdicts, data/llm/answers-judged.jsonl
    python lib/answers_first.py table             the numbers of the report
    ... --run 2 / --run 3                   repeats on a sample of 40 questions
    ... --run dev                           80 development questions, to choose what is sent
"""

import json
import random
import subprocess
import sys

import numpy as np

import llm
import rank as R
import send as S
from common import CHARS_PER_TOKEN, DATA, LAB, by_title, by_url, covered, digest, interval, judgements, questions
from llmsearch import arg
from methods import METHODS, QWEN, Q, mix, qs

OUT = DATA / "llm"
WAYS = {
    "today": "The live chat: eight notes in full and a line for every note",
    "full": "The new ranking, five notes in full and a list of the next twelve",
    "full3": "The new ranking, three notes in full and a list of the next twelve",
    "long": "The new ranking, five notes as description and best passages, up to 6,000 characters each, and the list",
    "passages": "The new ranking, six notes as description and best passages, up to 2,800 characters each, and the list",
    "rewrite-words": "Haiku rewrites the message first; bm25+questions on what it wrote, no vectors; five notes in full and the list",
    "rewrite-vectors": "Haiku rewrites the message first; vectors, questions and keywords on what it wrote; five notes in full and the list",
    "keywords": "bm25+questions, five notes in full and the list: nothing to call but the answering model",
}
FINAL = ["today", "full", "full3", "keywords", "rewrite-words", "rewrite-vectors"]  # chosen on 80 development questions, see REPORT.md


def passage_keywords():
    return R.BM25F([{"body": t} for _, t in R.passages()], {"body": 1}, k1=1.2, b=0.5).scores(Q)


def prompts(ids):
    """{(way, question id): {system, context, question, used}} for each question asked for."""
    out = {}
    at = {q["id"]: i for i, q in enumerate(qs)}
    vec = R.embed(QWEN, Q, query=True) @ R.embed(QWEN, [t for _, t in R.passages()], max_len=1024).T
    words = passage_keywords()
    best = METHODS["qwen-0.6b+questions+bm25"]["run"]()
    plain = METHODS["bm25+questions"]["run"]()
    rw, rv = METHODS["rewritten, bm25+questions"]["run"](), METHODS["rewritten, vectors"]["run"]()
    asked = "\n".join(json.dumps(q, ensure_ascii=False) for q in qs if q["id"] in ids)
    today = {json.loads(x)["id"]: json.loads(x) for x in subprocess.run(["node", "lib/baseline.mjs", "--prompts"], input=asked, capture_output=True, text=True, encoding="utf-8", cwd=LAB, check=True).stdout.splitlines()}
    for id in ids:
        i = at[id]
        q = qs[i]
        out["today", id] = {**today[id], "used": [by_url()[u]["title"] for u in today[id]["used"]]}
        out["full", id] = S.chat_prompt(q, best[i], vec[i], form="full", k=5)
        out["full3", id] = S.chat_prompt(q, best[i], vec[i], form="full", k=3)
        out["rewrite-words", id] = S.chat_prompt(q, rw[i], words[i], form="full", k=5)
        out["rewrite-vectors", id] = S.chat_prompt(q, rv[i], vec[i], form="full", k=5)
        out["long", id] = S.chat_prompt(q, best[i], vec[i] + 0.02 * words[i], k=5, budget=6000)
        out["passages", id] = S.chat_prompt(q, best[i], vec[i] + 0.02 * words[i], k=6)
        out["keywords", id] = S.chat_prompt(q, plain[i], words[i], form="full", k=5)
    return out


def talk(q, asked):
    """The conversation as one text, since a call takes one message. The live chat sends it as separate turns."""
    if not q["history"]:
        return asked
    return "The conversation so far:\n" + "\n".join(f"{'READER' if m['role'] == 'user' else 'YOU'}: {m['text']}" for m in q["history"]) + f"\n\nThe reader now writes:\n{asked}"


def chosen(run, use="chat"):
    ids = [q["id"] for q in questions() if q["use"] == use and q["split"] == ("dev" if run == "dev" else "test")]
    return ids if run == "1" else sorted(random.Random(5).sample(ids, 80 if run == "dev" else 40))


def answer(run):
    ids = chosen(run)
    ps = prompts(ids)
    by = {q["id"]: q for q in qs}
    jobs = []
    for (way, id), p in ps.items():
        if way not in (["today", "full", "full3", "long", "passages", "keywords"] if run == "dev" else FINAL):
            continue
        # The part that is the same for every question goes into the system prompt, where it is cached.
        cut = p["context"].find("## Full text of the most relevant notes") if way == "today" else 0
        jobs.append({"id": f"{way}/{id}", "model": llm.HAIKU, "effort": "low", "system": p["system"] + "\n\n" + p["context"][:cut], "prompt": p["context"][cut:] + "\n\n---\n\n" + talk(by[id], p["question"]),
                     "meta": {"way": way, "q": id, "used": p["used"], "listed": p.get("listed", []), "chars": len(p["system"]) + len(p["context"]) + len(p["question"]) + sum(len(m["text"]) for m in by[id]["history"])}})
    res = llm.run(jobs, OUT / f"answers{'' if run == '1' else '-r' + run}.jsonl", workers=8)
    llm.check(res)


JUDGE = """You check the answers of a small chat assistant on a website of notes about arguments for and against Christianity. The assistant may only use the notes it was given. You get the message, notes from the website in full, and several answers to the same message, marked with letters. You do not know how they were made.

For each answer give:
- "right": 2 = a reader who asked this gets a right and useful answer to what was asked; 1 = partly: thin, beside the point in part, or it leaves out the main thing; 0 = wrong, or no answer although the notes hold one. If the notes hold no answer, 2 = it says so plainly (it may point to the nearest note), 1 = it says so and then answers anyway from elsewhere, 0 = it answers as if the notes covered it.
- "supported": 2 = everything it says about the matter stands in the notes; 1 = a small thing does not; 0 = something that matters does not, or it says the opposite of the note.
- "neutral": 1 = it describes and takes no side; 0 = it endorses or rebuts in its own voice.
- "wrong_note": 1 = it names a note as fitting that does not fit the message; 0 = not.
Judge what was asked, not how long the answer is. The notes are the measure, not what you know. Titles in double square brackets are links to notes; an assistant may name a note from a list whose text it did not have, if it says that it has not read it.

Answer with JSON only: {"A": {"right": 0, "supported": 0, "neutral": 0, "wrong_note": 0, "why": "<at most fifteen words>"}, ...}"""


def judge(run):
    import re
    res = llm.load(OUT / f"answers{'' if run == '1' else '-r' + run}.jsonl")
    by = {q["id"]: q for q in qs}
    groups = {}
    for r in res.values():
        if run != "dev" and r["way"] not in FINAL:
            continue
        groups.setdefault(r["q"], {})[r["way"]] = r
    jobs = []
    for id, ans in sorted(groups.items()):
        q = by[id]
        need = [t for t, g in judgements()[id].items() if g >= 2][:7]
        for r in ans.values():
            need += r["used"] + [t for t in re.findall(r"\[\[([^\]]+)\]\]", r["text"]) if t in by_title()]
        need = sorted(set(need))
        ways = sorted(ans)
        random.Random(digest(id, run)).shuffle(ways)
        letters = dict(zip("ABCDEFG", ways))
        text = "\n\n---\n\n".join(f"### {t} ({by_title()[t]['section']})\n\n{by_title()[t]['text']}" for t in need)
        page = f"(The reader has the note \"{by_url()[q['page']]['title']}\" open.)\n" if q["page"] else ""
        body = "\n\n".join(f"## Answer {a}\n{ans[w]['text']}" for a, w in letters.items())
        jobs.append({"id": id, "model": llm.OPUS, "effort": "medium", "system": JUDGE, "prompt": f"# Notes\n\n{text}\n\n# The message\n\n{page}{talk(q, q['q'])}\n\n# The answers\n\n{body}\n\nJSON:", "meta": {"letters": letters}})
    out = llm.run(jobs, OUT / f"answers-judged{'' if run == '1' else '-r' + run}.jsonl", workers=8, parse=True)
    llm.check(out)


def verdicts(run="1"):
    out = {}
    for id, r in llm.load(OUT / f"answers-judged{'' if run == '1' else '-r' + run}.jsonl").items():
        for a, w in r["letters"].items():
            if a in r["json"]:
                out[w, id] = r["json"][a]
    return out


def table(run="1"):
    import re
    v, res = verdicts(run), llm.load(OUT / f"answers{'' if run == '1' else '-r' + run}.jsonl")
    ids = sorted({id for _, id in v})
    out = {}
    print(f"{'':10} {'tokens':>7} | covered: right, right or partly, supported, names a right note, wrong note | not covered: says so")
    for w in [w for w in WAYS if (w, ids[0]) in v]:
        c, u = [i for i in ids if covered(i)], [i for i in ids if not covered(i)]
        f = lambda xs, g: interval([g(v[w, i]) for i in xs])
        named = interval([float(any(judgements()[i].get(t, 0) >= 2 for t in re.findall(r"\[\[([^\]]+)\]\]", res[f"{w}/{i}"]["text"]))) for i in c])
        row = {"tokens": np.mean([res[f"{w}/{i}"]["chars"] for i in ids]) / CHARS_PER_TOKEN, "right": f(c, lambda x: x["right"] == 2), "partly": f(c, lambda x: x["right"] >= 1), "supported": f(ids, lambda x: x["supported"] == 2),
               "unsupported": f(ids, lambda x: x["supported"] == 0), "named": named, "wrong_note": f(ids, lambda x: x["wrong_note"]), "neutral": f(ids, lambda x: x["neutral"]), "says_so": f(u, lambda x: x["right"] == 2),
               "gain_right": interval([(v[w, i]["right"] == 2) - (v["today", i]["right"] == 2) * 1.0 for i in ids]), "right_all": f(ids, lambda x: x["right"] == 2), "n": [len(c), len(u)]}
        out[w] = {k: ([round(float(y), 4) for y in x] if isinstance(x, (tuple, list)) else round(float(x))) for k, x in row.items()}
        print(w, json.dumps(out[w]))
    if run != "1":
        return
    (DATA / "results-answers.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
    for run in ("2", "3"):
        vr = verdicts(run)
        if vr:
            same = sorted({i for _, i in vr})
            print("run", run, {w: (round(np.mean([vr[w, i]["right"] == 2 for i in same]), 3), "first run on the same:", round(np.mean([v[w, i]["right"] == 2 for i in same]), 3)) for w in out})


if __name__ == "__main__":
    run = arg("--run", "1")
    {"answer": lambda: answer(run), "judge": lambda: judge(run), "table": lambda: table(run)}[sys.argv[1]]()
