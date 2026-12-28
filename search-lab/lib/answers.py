"""In which form the found notes give the best chat answers for the least text. The ranking is the same for every arm, "rewritten,
vectors"; only what is sent differs (ARMS in send.py). Haiku answers, and a judge who does not know the arm reads every answer
against the notes. The first comparison, of the searches, is in answers_first.py.

    python lib/answers.py answer --run 1    the answers of the 199 held-out questions, data/llm/sent-1.jsonl; likewise 2 and 3
    python lib/answers.py answer --run de   the 30 German questions
    python lib/answers.py answer --run dev  the 199 development questions, with the arms that were tried there first; then dev2 and dev3
    python lib/answers.py judge --run 1     the verdicts by Opus, data/llm/sent-judged-1.jsonl
    python lib/answers.py second            Sonnet reads 40 questions of run 1 again
    python lib/answers.py older             the control's answers of the first comparison, read again by this judge
    python lib/answers.py grade             grades for the linked people and terms that nobody had judged
    python lib/answers.py table             the numbers of the report from the saved verdicts, and the winner. Calls no model
    python lib/answers.py table --run devs  the arms on the development questions, all rounds together; dev, dev2, dev3 for one
"""

import json
import random
import re
import sys
from functools import lru_cache

import numpy as np

import llm
import send as S
from common import CHARS_PER_TOKEN, DATA, by_title, by_url, covered, digest, interval, judgements, questions

OUT = DATA / "llm"
RUNS = ("1", "2", "3")
# Chosen on the development questions, see REPORT.md, before any held-out question was asked: "open20" for the arm with links,
# and "next3" as the one arm more.
FINAL = ["full5", "short5", "short8", "open20", "next3"]
DEV = {"dev": ["full5", "short5", "short8", "links20", "links20line", "links40", "ask20", "ask20last", "ask20lastline", "short5only", "short4", "short3"],
       "dev2": ["full5", "short5", "short8", "open20", "open20line", "open10line", "open40", "next5", "next3", "open3line"],
       "dev3": ["full5", "short5", "short8", "ask20last", "ask20lastline", "open20", "next5", "asknext5", "next3"]}
BY = {q["id"]: q for q in questions()}


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def ids_of(run):
    use, split = ("chat-de", None) if run == "de" else ("chat", "dev" if run in DEV or run == "devs" else "test")
    return [q["id"] for q in questions() if q["use"] == use and split in (None, q["split"])]


def arms_of(run):
    return [a for a in S.ARMS if any(a in d for d in DEV.values())] if run == "devs" else DEV.get(run, FINAL)


@lru_cache
def rankings():
    """"rewritten, vectors" for every question. For a held-out one the 17 titles that the first comparison sent stay in front."""
    import rank as R
    from methods import qs, rewritten_vectors
    out = {q["id"]: r for q, r in zip(qs, R.ranked(rewritten_vectors(), depth=len(by_title())))}
    for r in llm.load(OUT / "answers.jsonl").values():
        if r["way"] == "rewrite-vectors":
            kept = r["used"] + r["listed"]
            out[r["q"]] = kept + [t for t in out[r["q"]] if t not in kept]
    return out


def talk(q, asked):
    """The conversation as one text, since a call takes one message. The live chat sends it as separate turns."""
    if not q["history"]:
        return asked
    return "The conversation so far:\n" + "\n".join(f"{'READER' if m['role'] == 'user' else 'YOU'}: {m['text']}" for m in q["history"]) + f"\n\nThe reader now writes:\n{asked}"


def job(arm, id, p):
    q = BY[id]
    return {"id": f"{arm}/{id}", "model": llm.HAIKU, "effort": "low", "system": p["system"], "prompt": p["context"] + "\n\n---\n\n" + talk(q, p["question"]) + p["after"],
            "meta": {"arm": arm, "q": id, "used": p["used"], "listed": p["listed"], **({"opened": p["opened"]} if "opened" in p else {}),
                     "chars": len(p["system"]) + len(p["context"]) + len(p["question"]) + len(p["after"]) + sum(len(m["text"]) for m in q["history"])}}


def answer(run):
    ps = {(a, id): S.arm_prompt(a, BY[id], rankings()[id]) for id in ids_of(run) for a in arms_of(run)}
    first = llm.run([job(a, id, p) for (a, id), p in ps.items()], OUT / f"sent-{run}.jsonl", workers=8)
    llm.check(first)
    again = []
    for r in first.values():
        if "offer" in S.ARMS[r["arm"]]["send"] and (titles := S.wants(r["text"], r["used"], r["listed"])) is not None:
            again.append(job(r["arm"], r["q"], S.open_prompt(ps[r["arm"], r["q"]], titles)))
    llm.check(llm.run(again, OUT / f"sent-opened-{run}.jsonl", workers=8))


@lru_cache
def answers(run):
    """{(arm, question id): the answer that the reader gets, with the text and time of all its calls}"""
    second, out = llm.load(OUT / f"sent-opened-{run}.jsonl"), {}
    for id, r in llm.load(OUT / f"sent-{run}.jsonl").items():
        if x := second.get(id):
            r = {**x, "calls": 2, "chars": r["chars"] + x["chars"], "ms": r["ms"] + x["ms"], "out": r["out"] + x["out"], "asked": r["text"]}
        out[r["arm"], r["q"]] = {"calls": 1, "opened": [], **r}
    return out


JUDGE = """You check the answers of a small chat assistant on a website of notes about arguments for and against Christianity. The assistant may only use the notes it was given. You get the message, notes from the website in full, and several answers to the same message, marked with letters. You do not know how they were made.

For each answer give:
- "right": 2 = a reader who asked this gets a right and useful answer to what was asked; 1 = partly: thin, beside the point in part, or it leaves out the main thing; 0 = wrong, or no answer although the notes hold one. If the notes hold no answer, 2 = it says so plainly (it may point to the nearest note), 1 = it says so and then answers anyway from elsewhere, 0 = it answers as if the notes covered it.
- "supported": 2 = everything it says about the matter stands in the notes; 1 = a small thing does not; 0 = something that matters does not, or it says the opposite of the note.
- "neutral": 1 = it describes and takes no side; 0 = it endorses or rebuts in its own voice.
- "wrong_note": 1 = it names a note as fitting that does not fit the message; 0 = not.
Judge what was asked, not how long the answer is. The notes are the measure, not what you know. Titles in double square brackets are links to notes; an assistant may name a note from a list whose text it did not have, if it says that it has not read it.

Answer with JSON only: {"A": {"right": 0, "supported": 0, "neutral": 0, "wrong_note": 0, "why": "<at most fifteen words>"}, ...}"""


def judge_jobs(run, model, only=None, texts=None):
    """One call for each question and run, with the answers of all arms. The notes are the same in each run of a question: those
    that answer it, those that any arm was sent or opened, and those that any answer names. `texts`, {question id: {name:
    answer}}, are judged in place of the answers of the arms."""
    runs = RUNS if run in RUNS else (run,)
    jobs = []
    for id in ids_of(run):
        if only and id not in only:
            continue
        need = {t for t, g in list(judgements()[id].items())[:7] if g >= 2}
        for r in runs:
            for a in arms_of(run):
                x = answers(r)[a, id]
                need |= {*x["used"], *x["opened"], *(t for t in re.findall(r"\[\[([^\]]+)\]\]", x["text"]) if t in by_title())}
        notes = "\n\n---\n\n".join(f"### {t} ({by_title()[t]['section']})\n\n{by_title()[t]['text']}" for t in sorted(need))
        said = texts[id] if texts else {a: answers(run)[a, id]["text"] for a in arms_of(run)}
        arms = list(said)
        random.Random(digest(id, run, "sent")).shuffle(arms)
        letters = dict(zip("ABCDEFGHIJKL", arms))
        q = BY[id]
        page = f"(The reader has the note \"{by_url()[q['page']]['title']}\" open.)\n" if q["page"] else ""
        body = "\n\n".join(f"## Answer {k}\n{said[a]}" for k, a in letters.items())
        jobs.append({"id": id, "model": model, "effort": "medium", "system": f"{JUDGE}\n\n# Notes\n\n{notes}", "prompt": f"# The message\n\n{page}{talk(q, q['q'])}\n\n# The answers\n\n{body}\n\nJSON:", "meta": {"letters": letters}})
    return jobs


def judge(run):
    llm.check(llm.run(judge_jobs(run, llm.OPUS), OUT / f"sent-judged-{run}.jsonl", workers=8, parse=True))


def second():
    sample = set(random.Random(8).sample(ids_of("1"), 40))
    llm.check(llm.run(judge_jobs("1", llm.SONNET, sample), OUT / "sent-judged-second.jsonl", workers=8, parse=True))


def older():
    """The answers that the first comparison saved for the control, judged then by Opus 5.5, read again by the judge of this one
    beside the control's new answers: how much of the distance between the two reports is the judge."""
    saved = {r["q"]: r["text"] for r in llm.load(OUT / "answers.jsonl").values() if r["way"] == "rewrite-vectors"}
    texts = {id: {"saved": saved[id], "new": answers("1")["full5", id]["text"]} for id in ids_of("1")}
    llm.check(llm.run(judge_jobs("1", llm.OPUS, texts=texts), OUT / "sent-judged-older.jsonl", workers=8, parse=True))


def verdicts(run):
    return {(a, id): r["json"][k] for id, r in llm.load(OUT / f"sent-judged-{run}.jsonl").items() for k, a in r["letters"].items()}


def offered(run):
    """{question id: linked people and terms that an arm listed or opened and that the first judges never saw}"""
    judged = {q: set(v) for q, v in json.loads((DATA / "judged-refs.json").read_text(encoding="utf-8")).items()}
    out = {}
    for r in RUNS if run in RUNS else (run,):
        first = llm.load(OUT / f"sent-{r}.jsonl")
        for (a, id), x in answers(r).items():
            if "offer" in S.ARMS[a]["send"]:
                ts = {*first[f"{a}/{id}"]["listed"], *x["opened"]}
                out.setdefault(id, set()).update(t for t in ts if by_title()[t]["kind"] in ("person", "term") and t not in judged.get(id, ()))
    return out


def fits(id, t):
    from judge import linked_grades
    global _linked
    _linked = globals().get("_linked") or linked_grades()
    return max(judgements()[id].get(t, 0), _linked.get(id, {}).get(t, 0)) >= 2


def rows(run):
    """Each measure of each arm: {arm: {measure: (mean, low, high)}}. A question counts once, with the mean of its runs, and the
    intervals are drawn over the questions. "all" is the three held-out runs. "devs" is the rounds on the development questions:
    an arm is then measured on the rounds it was in, and against the control of the same rounds."""
    of = {"all": RUNS, "devs": tuple(DEV)}.get(run, (run,))
    v, x = {r: verdicts(r) for r in of}, {r: answers(r) for r in of}
    ids = ids_of("1" if run == "all" else run)
    c, u = [i for i in ids if covered(i)], [i for i in ids if not covered(i)]
    out = {}
    for a in arms_of("1" if run == "all" else run):
        runs = [r for r in of if a in arms_of(r)]
        per = lambda f, arm=a: {i: float(np.mean([f(v[r][arm, i], x[r][arm, i]) for r in runs])) for i in ids}
        over = lambda some, d: interval([d[i] for i in some])
        gain = lambda some, f: interval([per(f)[i] - per(f, "full5")[i] for i in some])
        right, bad, firm = lambda j, _: j["right"] == 2, lambda j, _: j["supported"] == 0, lambda j, _: j["supported"] == 2
        out[a] = {"n": [len(c), len(u), len(runs)], "right": over(c, per(right)), "gain": gain(c, right), "partly": over(c, per(lambda j, _: j["right"] >= 1)), "supported": over(ids, per(firm)), "unsupported": over(ids, per(bad)),
                  "unsupported_gain": gain(ids, bad), "says_so": over(u, per(right)), "says_so_gain": gain(u, right), "wrong_note": over(ids, per(lambda j, _: j["wrong_note"])), "neutral": over(ids, per(lambda j, _: j["neutral"])),
                  "tokens": float(np.mean(list(per(lambda _, y: y["chars"]).values()))) / CHARS_PER_TOKEN, "calls": float(np.mean(list(per(lambda _, y: y["calls"]).values()))), "seconds": float(np.mean(list(per(lambda _, y: y["ms"]).values()))) / 1000,
                  "each_run": [round(float(np.mean([v[r][a, i]["right"] == 2 for i in c])), 4) for r in runs]}
        if "offer" in S.ARMS[a]["send"]:
            every = [(i, x[r][a, i]) for r in runs for i in ids]
            opened = [(i, t) for i, y in every for t in y["opened"]]
            out[a]["opens"] = {"of": len(every), "asked": sum(y["calls"] == 2 for _, y in every), "asked_covered": round(float(np.mean([y["calls"] == 2 for i, y in every if covered(i)])), 4), "asked_uncovered": round(float(np.mean([y["calls"] == 2 for i, y in every if not covered(i)] or [0])), 4),
                               "none_valid": sum(y["calls"] == 2 and not y["opened"] for _, y in every), "notes": len(opened), "fit": sum(fits(i, t) for i, t in opened), "fit_covered": [sum(fits(i, t) for i, t in opened if covered(i)), sum(covered(i) for i, _ in opened)]}
    return out


def winner(out):
    """The rule of the ticket: the most right answers wins. Level with it is an arm at most 3 points lower whose difference has 0 in
    its interval; among level arms the least text wins, then the fewest calls. An arm that got clearly worse than the control at
    saying that the vault has nothing, or at unsupported statements that matter, cannot win."""
    v = {r: verdicts(r) for r in RUNS}
    c = [i for i in ids_of("1") if covered(i)]
    share = lambda a, i: np.mean([v[r][a, i]["right"] == 2 for r in RUNS])
    may = {a: x for a, x in out.items() if not x["says_so_gain"][2] < 0 and not x["unsupported_gain"][1] > 0}
    best = max(may, key=lambda a: may[a]["right"][0])
    level = {}
    for a in may:
        d = interval([share(a, i) - share(best, i) for i in c])
        if a == best or (d[0] >= -0.03 - 1e-9 and d[1] <= 0 <= d[2]):
            level[a] = d
    win = min(level, key=lambda a: (round(out[a]["tokens"], -2), out[a]["calls"]))
    return {"most_right": best, "level": {a: [round(float(y), 4) for y in d] for a, d in level.items()}, "ruled_out": [a for a in out if a not in may], "winner": win}


def agreement():
    """How far the second judge agrees with the first on the same answers."""
    one, two = verdicts("1"), verdicts("second")
    out = {"questions": len({i for _, i in two}), "answers": len(two)}
    for name, f in (("right", lambda j: j["right"] == 2), ("supported", lambda j: j["supported"] == 2), ("unsupported", lambda j: j["supported"] == 0)):
        a, b = np.array([f(one[k]) for k in two]), np.array([f(two[k]) for k in two])
        by_chance = a.mean() * b.mean() + (1 - a.mean()) * (1 - b.mean())
        out[name] = {"agree": round(float((a == b).mean()), 4), "kappa": round(float(((a == b).mean() - by_chance) / (1 - by_chance)), 2), "first": round(float(a.mean()), 4), "second": round(float(b.mean()), 4)}
    out["right_by_arm"] = {arm: [round(float(np.mean([j[k]["right"] == 2 for k in two if k[0] == arm])), 4) for j in (one, two)] for arm in arms_of("1")}
    return out


def show(out):
    pc = lambda x: f"{x[0] * 100:.1f}% ({x[1] * 100:.0f} to {x[2] * 100:.0f})"
    pt = lambda x: f"{x[0] * 100:+.1f} ({x[1] * 100:+.1f} to {x[2] * 100:+.1f})"
    print(f"{'':12} {'tokens':>7} {'calls':>5} {'secs':>5} {'right':>18} {'against full5':>22} {'all stands':>18} {'bad':>14} {'says so':>20}  each run")
    for a, x in out.items():
        print(f"{a:12} {x['tokens']:7.0f} {x['calls']:5.2f} {x['seconds']:5.1f} {pc(x['right']):>18} {pt(x['gain']):>22} {pc(x['supported']):>18} {pc(x['unsupported']):>14} {pc(x['says_so']):>20}  {x['each_run']}", x.get("opens", ""))


def table(run):
    if run != "1":
        return show(rows(run))
    out, de = rows("all"), rows("de")
    show(out)
    w = winner(out)
    print(json.dumps(w))
    print("\nGerman, one run,", de["full5"]["n"][0], "covered questions")
    show(de)
    second = agreement()
    print("\nThe second judge:", json.dumps(second))
    again, c = verdicts("older"), [i for i in ids_of("1") if covered(i)]
    old = {a: [round(float(y), 4) for y in interval([again[a, i]["right"] == 2 for i in c])] for a in ("saved", "new")}
    print("The control's answers of the first comparison and of run 1, read side by side by this judge:", json.dumps(old))
    tidy = lambda d: {k: ([round(float(y), 4) for y in x] if isinstance(x, tuple) else round(x, 4) if isinstance(x, float) else x) for k, x in d.items()}
    (DATA / "results-sent.json").write_text(json.dumps({"arms": {a: tidy(x) for a, x in out.items()}, "german": {a: tidy(x) for a, x in de.items()}, "winner": w, "second_judge": second, "older_answers": old}, indent=1), encoding="utf-8")


if __name__ == "__main__":
    run = arg("--run", "1")
    if sys.argv[1] == "grade":
        import judge as J
        J.linked(offered(run))
    else:
        {"answer": lambda: answer(run), "judge": lambda: judge(run), "second": second, "older": older, "table": lambda: table(run)}[sys.argv[1]]()
