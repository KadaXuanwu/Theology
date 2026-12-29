"""Which notes answer which question. The judges see the question and the notes in full, and not which method found what.

    python lib/judge.py            every question against every argument, claim and evidence note, and against the people
                                   and terms that any method found; then writes data/judgements.json
    python lib/judge.py --second   a second judge, apart from the first, on a sample; prints how often the two agree
    python lib/judge.py --topup    people and terms that a later method found and nobody has judged yet
    python lib/judge.py --names    people and terms again, answered by title: see names()

The 97 arguments, claims and evidence notes are read in full for every question, found or not, so a later method cannot be
punished for finding one that nobody judged. The 681 people and terms are judged when a method finds them.
"""

import json
import random
import re
import sys
from collections import defaultdict

import llm
from common import CACHE, DATA, by_title, by_url, is_core, notes, questions

SHARDS = 5
BATCH = 10

RULES = """You judge a search on a website of notes about arguments for and against Christianity. You get notes in full, each with a number, and then messages that readers typed. For each message, decide how well each note answers it.

For a message in the site's chat (CHAT):
3 = the note answers it. The reader gets the answer, or its main part, from what this note itself says.
2 = the note gives a real part of the answer: one side of the matter, or evidence or a reply that bears directly on it.
1 = the note touches the subject in passing. A sentence or two, or a neighbouring subject.
0 = nothing for this reader.

For a message to a debater who argues for Christianity and may only use these notes (DEBATE):
3 = the note deals with this very objection or statement: with it the debater can answer on the point.
2 = the note gives real help with the reply: evidence for it, a limit the debater must admit, or the objection to expect next.
1 = in passing. 0 = nothing.
After a DEBATE grade of 2 or 3 put letters for what the note gives: a = a reply or answer to the message, s = evidence or support for a reply, o = the objection itself in its strong form, or the next one to expect.

How to judge:
- Judge what the note says, not its title and not what you know. If the message asks about something specific and the notes only treat something near it, the grade is 1 or 0, however similar the words.
- Take a message in its conversation and on its open page where these are given. A short or vague message means what a person in that place would most likely mean.
- Several subjects in one message: a note that fully deals with one of the main ones gets 3.
- A message with nothing to look up (a greeting, an insult, a request outside the subject) gets no notes at all.
- Most messages have between zero and six notes with a grade of 2 or 3. Do not stretch.
- Under each message some notes are listed to CHECK, because somebody proposed them, in no order. Some are right and many are wrong. Look at each one, and then add any other note above that deserves a grade.

Answer with JSON only: {"<message id>": {"<note number>": <grade>, ...}, ...} with every message id once, leaving out notes with grade 0. For CHAT the grade is a number, for DEBATE a string such as "3a", "2so" or "1"."""


def show(q):
    out = [f"### {q['id']} ({'DEBATE' if q['use'] == 'debate' else 'CHAT'})"]
    if q.get("page"):
        out.append(f"(open page: \"{by_url()[q['page']]['title']}\")")
    if q["history"]:
        out.append("(before it: " + " / ".join(f"{'READER' if m['role'] == 'user' else 'ANSWER'}: {m['text']}" for m in q["history"]) + ")")
    out.append("MESSAGE: " + q["q"])
    return "\n".join(out)


def block(n, num):
    return f"## Note {num}: {n['title']} ({n['section']})\n\n{n['text']}"


def core_jobs(qs, pool, tag, seed, model, batch=BATCH):
    rng = random.Random(seed)
    core = [n for n in notes() if is_core(n)]
    rng.shuffle(core)
    qs = qs[:]
    rng.shuffle(qs)
    jobs, keys = [], {}
    for s in range(SHARDS):
        shard = core[s::SHARDS]
        num = {n["title"]: i + 1 for i, n in enumerate(shard)}
        text = "\n\n---\n\n".join(block(n, num[n["title"]]) for n in shard)
        for b in range(0, len(qs), batch):
            part = qs[b:b + batch]
            asked = "\n\n".join(f"{show(q)}\nCHECK: {', '.join(str(x) for x in sorted(num[t] for t in pool.get(q['id'], []) if t in num)) or 'none proposed'}" for q in part)
            id = f"{tag}-s{s}-{llm_id(part)}"
            jobs.append({"id": id, "model": model, "effort": "medium", "system": f"{RULES}\n\n# Notes\n\n{text}", "prompt": f"# Messages\n\n{asked}\n\nJSON:", "meta": {"qs": [q["id"] for q in part]}})
            keys[id] = {i: t for t, i in num.items()}
    return jobs, keys


def llm_id(part):
    from common import digest
    return digest(*[q["id"] for q in part])


def ref_jobs(qs, pool, tag, seed, model, seen=None, batch=8):
    """People and terms: only those found, each batch with its own notes."""
    rng = random.Random(seed)
    qs = [q for q in qs if any(not is_core(by_title()[t]) and t not in (seen or {}).get(q["id"], ()) for t in pool.get(q["id"], []))]
    rng.shuffle(qs)
    jobs, keys = [], {}
    for b in range(0, len(qs), batch):
        part = qs[b:b + batch]
        want = {q["id"]: [t for t in pool[q["id"]] if not is_core(by_title()[t]) and t not in (seen or {}).get(q["id"], ())] for q in part}
        titles = sorted({t for ts in want.values() for t in ts})
        num = {t: i + 1 for i, t in enumerate(titles)}
        text = "\n\n".join(block(by_title()[t], num[t]) for t in titles)
        asked = "\n\n".join(f"{show(q)}\nCHECK: {', '.join(str(num[t]) for t in sorted(want[q['id']], key=num.get))}" for q in part)
        id = f"{tag}-r-{llm_id(part)}"
        jobs.append({"id": id, "model": model, "effort": "medium", "system": RULES, "prompt": f"# Notes\n\nThese are short notes on people and terms. A note on a person or a term answers a message that asks about that person or term, or needs the term explained; it seldom answers anything else.\n\n{text}\n\n# Messages\n\n{asked}\n\nJSON:",
                     "meta": {"qs": [q["id"] for q in part], "asked": want}})
        keys[id] = {i: t for t, i in num.items()}
    return jobs, keys


def collect(results, keys):
    grades, roles = defaultdict(dict), defaultdict(dict)
    for id, r in results.items():
        if id not in keys:
            continue
        for qid, marks in r["json"].items():
            qid = qid.strip()
            if qid not in r["qs"]:
                continue
            for num, g in (marks or {}).items():
                m = re.match(r"\s*([0-3])\s*([aso]*)", str(g))
                t = keys[id].get(int(re.sub(r"\D", "", str(num)) or 0))
                if not m or not t or m[1] == "0":
                    continue
                grades[qid][t] = int(m[1])
                if m[2]:
                    roles[qid][t] = m[2]
    return grades, roles


OUT = DATA / "llm"


def first():
    """The questions of questions.json, then those of followups.json, which could only be written after the first."""
    pool = json.loads((CACHE / "pool.json").read_text(encoding="utf-8"))
    late = lambda q: next((x for x in ("debate-extra-2", "debate-extra-3", "debate-extra-4") if q["job"].startswith(x)), None)
    for tag, start in (("j1", "cgd"), ("j1f", "f"), ("j1p", "p"), ("j1x", "debate-extra-2"), ("j1y", "debate-extra-3"), ("j1z", "debate-extra-4")):
        group = [q for q in questions() if (late(q) == start if late(q) else q["id"][0] in start and len(start) < 4)]
        cj, ck = core_jobs(group, pool, tag, 1, llm.OPUS)
        rj, rk = ref_jobs(group, pool, tag, 1, llm.OPUS)
        save(cj + rj, {**ck, **rk}, "judge-1", pool)


def save(jobs, keys, name, pool):
    """Keeps the numbering of the notes beside the raw answers, so judgements.json can be made again from them."""
    kf = OUT / f"{name}-keys.json"
    old = json.loads(kf.read_text(encoding="utf-8")) if kf.exists() else {}
    old.update({k: {str(i): t for i, t in v.items()} for k, v in keys.items()})
    kf.parent.mkdir(parents=True, exist_ok=True)
    kf.write_text(json.dumps(old, ensure_ascii=False), encoding="utf-8")
    res = llm.run(jobs, OUT / f"{name}.jsonl", workers=8, parse=True)
    llm.check(res)
    return res


def first_grades():
    """The grades as the first judge gave them, and which people and terms it was asked about."""
    grades, roles, refs = defaultdict(dict), defaultdict(dict), defaultdict(set)
    for f in sorted(OUT.glob("judge-1*.jsonl")):
        keys = {k: {int(i): t for i, t in v.items()} for k, v in json.loads((OUT / f"{f.stem}-keys.json").read_text(encoding="utf-8")).items()}
        res = llm.load(f)
        g, r = collect(res, keys)
        for q in g:
            grades[q].update(g[q])
        for q in r:
            roles[q].update(r[q])
        for x in res.values():
            for q, ts in x.get("asked", {}).items():
                refs[q] |= set(ts)
    first_grades.roles = roles
    return grades, refs


def rebuild():
    grades, refs = first_grades()
    roles, changed = first_grades.roles, 0
    for r in llm.load(OUT / "names.jsonl").values():
        for q, marks in r["json"].items():
            for t in r["near"].get(q, []):
                m = re.match(r"\s*([0-3])\s*([aso]*)", str(marks.get(t, "")))
                if not m:
                    continue
                g = int(m[1])
                changed += (grades[q].get(t, 0) >= 2) != (g >= 2)
                grades[q].pop(t, None), roles[q].pop(t, None)
                if g:
                    grades[q][t] = g
                if g and m[2]:
                    roles[q][t] = m[2]
    print(changed, "grades moved across the line between 1 and 2 by the check by title")
    order = [q["id"] for q in questions()]
    dump = lambda f, d: (DATA / f).write_text("{\n" + ",\n".join(f"{json.dumps(q)}: {json.dumps(d[q], ensure_ascii=False)}" for q in order if q in d) + "\n}\n", encoding="utf-8")
    dump("judgements.json", {q: dict(sorted(grades.get(q, {}).items(), key=lambda x: (-x[1], x[0]))) for q in order})
    dump("roles.json", roles)
    dump("judged-refs.json", {q: sorted(v) for q, v in refs.items()})
    n = [sum(g >= 2 for g in grades.get(q, {}).values()) for q in order]
    print(f"{len(order)} questions, {sum(x > 0 for x in n)} with a note of grade 2 or 3, {sum(n) / max(1, sum(x > 0 for x in n)):.1f} such notes each")


def topup():
    pool = json.loads((CACHE / "found.json").read_text(encoding="utf-8"))
    seen = {q: set(v) for q, v in json.loads((DATA / "judged-refs.json").read_text(encoding="utf-8")).items()}
    n = sum(len([t for t in ts if not is_core(by_title()[t]) and t not in seen.get(q, ())]) for q, ts in pool.items())
    rj, rk = ref_jobs(questions(), pool, f"j1t{n}", n, llm.OPUS, seen)
    print(n, "unjudged pairs in", len(rj), "calls")
    if rj:
        save(rj, rk, f"judge-1-topup-{llm.OPUS}", pool)


def names():
    """In long lists of people and terms the judge sometimes wrote the number of the next note in the alphabet: Gary A. Rendsburg
    for a question about Gary R. Habermas. So every person or term with a grade of 2 or 3, and its two neighbours in the list, is
    judged again, and the answer names the note by its title. These grades replace the first ones."""
    raw, _ = first_grades()
    near = defaultdict(set)
    for f in sorted(f.stem for f in OUT.glob("judge-1*.jsonl")):
        keys = json.loads((OUT / f"{f}-keys.json").read_text(encoding="utf-8"))
        for id, r in llm.load(OUT / f"{f}.jsonl").items():
            if "asked" not in r:
                continue
            k = {int(i): t for i, t in keys[id].items()}
            at = {t: i for i, t in k.items()}
            for q in r["qs"]:
                for t in [t for t, g in raw.get(q, {}).items() if g >= 2 and t in at]:
                    near[q] |= {k[i] for i in (at[t] - 1, at[t], at[t] + 1) if i in k}
    llm.check(llm.run(title_jobs(near, "names"), OUT / "names.jsonl", workers=6, parse=True))


def title_jobs(near, tag):
    """near: {question id: titles}. People and terms, six messages at a time; the judge names each note by its title."""
    qs = [q for q in questions() if near.get(q["id"])]
    random.Random(3).shuffle(qs)
    rules = RULES[:RULES.index("- Under each message")] + """- Under each message some notes are listed to CHECK, by title, in no order. Grade each of them, and no other.

Answer with JSON only: {"<message id>": {"<exact title of the note>": <grade>, ...}, ...} with every message id once and every note listed for it, grade 0 too. For CHAT the grade is a number, for DEBATE a string such as "3a", "2so", "1" or "0"."""
    jobs = []
    for b in range(0, len(qs), 6):
        part = qs[b:b + 6]
        titles = sorted({t for q in part for t in near[q["id"]]})
        text = "\n\n".join(f"## {t} ({by_title()[t]['section']})\n\n{by_title()[t]['text']}" for t in titles)
        asked = "\n\n".join(f"{show(q)}\nCHECK: {'; '.join(sorted(near[q['id']]))}" for q in part)
        jobs.append({"id": f"{tag}-{llm_id(part)}", "model": llm.OPUS, "effort": "medium", "system": rules, "prompt": f"# Notes\n\nThese are short notes on people and terms. A note on a person or a term answers a message that asks about that person or term, or needs the term explained; it seldom answers anything else.\n\n{text}\n\n# Messages\n\n{asked}\n\nJSON:",
                     "meta": {"near": {q["id"]: sorted(near[q["id"]]) for q in part}}})
    return jobs


def linked(near):
    """People and terms that only the links of a sent note brought up, for the arm of lib/answers.py that offers them. Their
    grades stay in a file of their own, so the numbers of the search table do not move. Returns {question id: {title: grade}}."""
    file = OUT / f"judge-linked-{llm.OPUS}.jsonl"
    seen = linked_grades()
    todo = {q: sorted(set(ts) - set(seen.get(q, ()))) for q, ts in near.items()}
    jobs = title_jobs({q: ts for q, ts in todo.items() if ts}, "linked")
    print(sum(map(len, todo.values())), "linked people and terms without a grade, in", len(jobs), "calls")
    llm.check(llm.run(jobs, file, workers=8, parse=True))
    return linked_grades()


def linked_grades():
    out = defaultdict(dict)
    for r in llm.load(OUT / f"judge-linked-{llm.OPUS}.jsonl").values():
        for q, marks in r["json"].items():
            for t in r["near"].get(q, []):
                if m := re.match(r"\s*([0-3])", str(marks.get(t, ""))):
                    out[q][t] = int(m[1])
    return out


def second():
    pool = json.loads((CACHE / "pool.json").read_text(encoding="utf-8"))
    rng = random.Random(7)
    qs = rng.sample([q for q in questions() if q["use"] != "chat-de"], 120)
    cj, ck = core_jobs(qs, pool, "j2", 2, llm.OPUS)  # other shards, other batches, another model
    rj, rk = ref_jobs(qs, pool, "j2", 2, llm.OPUS)
    res = save(cj + rj, {**ck, **rk}, "judge-2", pool)
    keys = {**ck, **rk}
    g2, _ = collect(res, keys)
    g1 = json.loads((DATA / "judgements.json").read_text(encoding="utf-8"))
    (DATA / "judgements-second.json").write_text(json.dumps({q["id"]: g2.get(q["id"], {}) for q in qs}, ensure_ascii=False, indent=0), encoding="utf-8")
    agree(g1, {q["id"]: g2.get(q["id"], {}) for q in qs}, pool)


def agree(g1, g2, pool):
    import numpy as np
    core = [n["title"] for n in notes() if is_core(n)]
    a, b, cov = [], [], []
    for q in g2:
        ts = set(core) | set(pool.get(q, []))
        for t in ts:
            a.append(g1[q].get(t, 0)), b.append(g2[q].get(t, 0))
        cov.append((max(g1[q].values(), default=0) >= 2, max(g2[q].values(), default=0) >= 2))
    a, b = np.array(a), np.array(b)

    def kappa(x, y):
        po = (x == y).mean()
        pe = sum((x == v).mean() * (y == v).mean() for v in set(x) | set(y))
        return (po - pe) / (1 - pe)

    print(f"{len(g2)} questions, {len(a)} pairs")
    print(f"grade 2 or 3 against less: agree {((a >= 2) == (b >= 2)).mean():.3f}, kappa {kappa(a >= 2, b >= 2):.2f}; of the pairs that either gave 2 or 3, both did {((a >= 2) & (b >= 2)).sum() / ((a >= 2) | (b >= 2)).sum():.2f}")
    print(f"grade 3 against less: kappa {kappa(a == 3, b == 3):.2f}")
    x, y = np.array(cov).T
    print(f"covered or not: agree {(x == y).mean():.3f}, kappa {kappa(x, y):.2f}")


if __name__ == "__main__":
    if "--second" in sys.argv:
        second()
    elif "--topup" in sys.argv:
        topup()
        rebuild()
    elif "--names" in sys.argv:
        names()
        rebuild()
    elif "--rebuild" in sys.argv:
        rebuild()
    else:
        first()
        rebuild()
