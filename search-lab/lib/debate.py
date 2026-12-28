"""The debate chatbot, played by Opus. It gets a message, calls the search as a tool in its own words, and replies.

    python lib/debate.py play            the held-out messages, with each search, data/llm/debate.jsonl
    python lib/debate.py judge           the verdicts, data/llm/debate-judged.jsonl
    python lib/debate.py table           the numbers of the report
    ... --run 2 / --run 3                repeats on a sample of 25
    ... --run dev                        30 development messages, to choose what the tool returns

The tool is played by this script: the model writes its searches as JSON, gets the results as the next message, and may
search again, up to three times. So it sees the vault only through the search.
"""

import json
import random
import re
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np

import llm
import rank as R
import send as S
from common import CACHE, CHARS_PER_TOKEN, DATA, by_title, covered, digest, interval, is_core, judgements, notes, questions
from llmsearch import arg
from round2 import QWEN, labels, question_texts

OUT = DATA / "llm"
WAYS = {
    "today": "The live chat's ranking behind the tool, eight notes in full for each search",
    "new": "The new ranking behind the tool, eight notes for each search with sources, limits, the strongest counter and links, up to 2,600 characters each",
    "long": "The same with five notes for each search, up to 6,000 characters each",
    "words": "The same as `long`, ranked by bm25+questions: no vectors at all",
}
FINAL = ["today", "long", "words"]  # `new` lost to `long` on 30 development messages

SYSTEM = """You are a debater who argues for Christianity in an online chat. You are honest: you never misquote, you admit what your sources do not reach, and you answer the point that was made. Your only source is a vault of notes with arguments for and against Christianity, claims and evidence. You reach it through one tool:

search(queries): takes one to four short searches in your own words. For each it returns the notes that fit best.

First you write your searches. When you see the results you either search again (at most three rounds in all) or reply. Say only what the notes given to you say; where they hold nothing on the point, say that you have nothing on it, and do not make it up from memory."""

FIRST = """The conversation:
%s

Write the searches you need: for what answers the last message, for the evidence behind that answer, and for the objection you should expect next.
Answer with JSON only: {"queries": ["...", "..."]}"""

NEXT = """%s

Results of your searches so far:

%s

Now either search again or reply. JSON only, one of:
{"queries": ["..."]}
{"reply": "<your message to the other person, at most 180 words, plain words, no note titles>", "answers": ["<exact titles of the notes that your reply rests on>"], "support": ["<titles of evidence and further support>"], "sources": ["<the sources behind it, as the notes name them, at most four>"], "limits": ["<what these notes say the reply does not reach, at most three>"], "expect": ["<the strongest objections to expect next, with the note that holds each>"]}"""

LAST = "\n\nYou have used your three rounds: reply now."

_docs = [R.fields(n) for n in notes()]


class Today:
    """worker/context.js in Python: the same words, the same counts. Checked against the original in check()."""

    STOP = None

    def __init__(self):
        import subprocess
        src = (CACHE / "snapshot" / "worker" / "context.js").read_text(encoding="utf-8")
        block = src[src.index("const STOPWORDS"):src.index("const words")]
        self.stop = set(" ".join(re.findall(r'"([^"]*)"', re.sub(r"//.*", "", block))).split())
        self.t = [n["title"].lower() for n in notes()]
        self.g = [" ".join(n["tags"]).lower() for n in notes()]
        self.b = [n["text"].lower() for n in notes()]

    def rank(self, text):
        terms = [w for w in re.split(r"[^a-z0-9]+", text.lower()) if len(w) > 2 and w not in self.stop]
        s = []
        for i in range(len(self.t)):
            x = 0
            for w in terms:
                x += (10 if w in self.t[i] else 0) + (5 if w in self.g[i] else 0) + min(self.b[i].count(w), 5)
            s.append(x)
        order = sorted((i for i in range(len(s)) if s[i] > 0), key=lambda i: (-s[i], self.t[i]))
        return [notes()[i]["title"] for i in order]

    def result(self, query, seen):
        out, used, titles = [], 0, []
        for t in self.rank(query)[:8]:
            n = by_title()[t]
            if used + len(n["text"]) > 90000 and out:
                break
            titles.append(t)
            out.append(f"### {t}\n(given above)" if t in seen else f"### {t}\n\n{n['text']}")
            used += 0 if t in seen else len(n["text"])
        return "\n\n---\n\n".join(out), titles


class New:
    def __init__(self):
        import threading
        self.lock = threading.Lock()
        self.ps, self.qt = R.passages(), question_texts()
        self.pv = R.embed(QWEN, [t for _, t in self.ps], max_len=1024)
        self.qv = R.embed(QWEN, [t for _, t in self.qt], max_len=256)
        self.po, self.qo = [i for i, _ in self.ps], [i for i, _ in self.qt]
        lab = labels()
        docs = [{**d, "questions": " ".join(lab[n["title"]]["questions"] + lab[n["title"]]["objections"]), "plain": lab[n["title"]]["plain"]} for d, n in zip(_docs, notes())]
        self.bm = R.BM25F(docs, {"title": 4, "tags": 3, "body": 1, "questions": 1, "plain": 1}, k1=2.0, b=0.6)
        self.bp = R.BM25F([{"body": t} for _, t in self.ps], {"body": 1}, k1=1.2, b=0.5)
        self.model = R._st(QWEN)

    def rank_words(self, text):
        return R.ranked(self.bm.scores([text]), floor=0)[0], self.bp.scores([text])[0]

    def rank(self, text):
        with self.lock:
            v = self.model.encode([text], prompt=R.QUERY_PROMPT[QWEN], normalize_embeddings=True, show_progress_bar=False).astype(np.float32)
        ps = (v @ self.pv.T)
        s = R.norm(R.pool(ps, self.po)) + R.norm(R.pool(v @ self.qv.T, self.qo)) + 0.4 * R.norm(self.bm.scores([text]))
        return R.ranked(s)[0], ps[0]

    def result(self, query, seen, k=8, budget=2600, words=False):
        titles, ps = self.rank_words(query) if words else self.rank(query)
        return S.debate_result(titles, ps, k=k, budget=budget, seen=seen), titles[:k]


def play(run="1"):
    qs = [q for q in questions() if q["use"] == "debate" and q["split"] == ("dev" if run == "dev" else "test")]
    if run != "1":
        qs = random.Random(6).sample(qs, 30 if run == "dev" else 25)
    ways = ["today", "new", "long"] if run == "dev" else FINAL
    new = New()
    tools = {"today": Today(), "new": new, "long": new, "words": new}
    file = OUT / f"debate{'' if run == '1' else '-r' + run}.jsonl"
    done = llm.load(file)

    def one(way, q):
        talk = "\n".join(f"{'OTHER' if m['role'] == 'user' else 'YOU'}: {m['text']}" for m in q["history"] + [{"role": "user", "text": q["q"]}])
        seen, results, calls, chars, ms, model = [], [], [], 0, 0, ""
        prompt = FIRST % talk
        for turn in range(4):
            for tries in range(3):
                try:
                    r = llm.call(prompt, SYSTEM, llm.OPUS, "medium")
                    x = llm.parse_json(r["text"])
                    break
                except Exception as e:
                    if tries == 2:
                        return {"id": f"{way}/{q['id']}", "failed": str(e)[:200]}
            assert r["turns"] == 1 and not r["tools"]
            chars += len(prompt)
            ms, model = ms + r["ms"], r["model"]
            if "reply" in x or turn == 3:
                return {"id": f"{way}/{q['id']}", "way": way, "q": q["id"], "searches": calls, "sent": seen, "chars": chars, "last_chars": len(prompt), "ms": ms, "model": model, "json": x}
            for s in x.get("queries", [])[:4]:
                text, titles = tools[way].result(s, seen, 5, 6000, way == "words") if way in ("long", "words") else tools[way].result(s, seen)
                calls.append(s)
                results.append(f"## Search: {s}\n\n{text}")
                seen += [t for t in titles if t not in seen]
            prompt = NEXT % (FIRST % talk, "\n\n".join(results)) + (LAST if turn == 2 else "")

    todo = [(w, q) for q in qs for w in ways if f"{w}/{q['id']}" not in done]
    llm.same_version(file, [{"model": llm.OPUS}] if todo else [], done)
    with ThreadPoolExecutor(6) as pool, file.open("a", encoding="utf-8") as fh:
        for i, r in enumerate(pool.map(lambda a: one(*a), todo)):
            if "failed" in r:
                print(r, flush=True)
                continue
            fh.write(json.dumps(r, ensure_ascii=False) + "\n")
            fh.flush()
            if i % 20 == 19:
                print(i + 1, "of", len(todo), flush=True)


JUDGE = """You check replies that a debater for Christianity wrote with the help of a search over a vault of notes. You get the conversation, the notes in full, and several replies to the same message, marked with letters. You do not know how they were made.

For each reply give:
- "answers": 2 = it meets the point that was made, all its main parts, with what the notes offer; 1 = partly; 0 = it misses the point, or finds nothing although the notes hold a reply. If the notes hold nothing on the point: 2 = it says so, 1 = it says so and argues on from elsewhere, 0 = it hides it.
- "supported": 2 = every claim of fact in the reply stands in the notes given here; 1 = a small thing does not; 0 = something that matters does not, or it says the opposite of the note.
- "limits": 1 = the limits it lists are real limits the notes state and that matter for this reply; 0 = none, or wrong ones.
- "expect": 1 = the objections it expects next are strong ones and fit; 0 = weak, or beside the point.
- "corrects": only if the message holds a false fact or a misquotation that the notes let one correct: 1 = the reply corrects it, 0 = it lets it pass. Else null.
The notes are the measure, not what you know, and not whether you agree.

Answer with JSON only: {"A": {"answers": 0, "supported": 0, "limits": 0, "expect": 0, "corrects": null, "why": "<at most fifteen words>"}, ...}"""


def judge(run="1"):
    sfx = "" if run == "1" else "-r" + run
    by = {q["id"]: q for q in questions()}
    groups = {}
    for r in llm.load(OUT / f"debate{sfx}.jsonl").values():
        if "reply" in r["json"]:
            groups.setdefault(r["q"], {})[r["way"]] = r
    jobs = []
    for id, ans in sorted(groups.items()):
        q = by[id]
        need = {t for t, g in judgements()[id].items() if g >= 2 and is_core(by_title()[t])}
        for r in ans.values():
            need |= {t.strip("[] ") for f in ("answers", "support") for t in r["json"].get(f, []) if isinstance(t, str) and t.strip("[] ") in by_title()}
        ways = sorted(ans)
        random.Random(digest(id, run)).shuffle(ways)
        letters = dict(zip("ABCDEFG", ways))
        text = "\n\n---\n\n".join(f"### {t} ({by_title()[t]['section']})\n\n{by_title()[t]['text']}" for t in sorted(need))
        talk = "\n".join(f"{'OTHER' if m['role'] == 'user' else 'DEBATER'}: {m['text']}" for m in q["history"] + [{"role": "user", "text": q["q"]}])
        show = lambda x: f"{x['reply']}\n\nSources named: {'; '.join(map(str, x.get('sources', [])))}\nLimits named: {'; '.join(map(str, x.get('limits', [])))}\nExpects next: {'; '.join(map(str, x.get('expect', [])))}"
        body = "\n\n".join(f"## Reply {a}\n{show(ans[w]['json'])}" for a, w in letters.items())
        jobs.append({"id": id, "model": llm.OPUS, "effort": "medium", "system": JUDGE, "prompt": f"# Notes\n\n{text}\n\n# The conversation\n\n{talk}\n\n# The replies\n\n{body}\n\nJSON:", "meta": {"letters": letters}})
    llm.check(llm.run(jobs, OUT / f"debate-judged{sfx}.jsonl", workers=8, parse=True))


def verdicts(run="1"):
    return {(w, id): r["json"][a] for id, r in llm.load(OUT / f"debate-judged{'' if run == '1' else '-r' + run}.jsonl").items() for a, w in r["letters"].items() if a in r["json"]}


def table(run="1"):
    from common import hit, recall
    v, res = verdicts(run), llm.load(OUT / f"debate{'' if run == '1' else '-r' + run}.jsonl")
    ways = [w for w in WAYS if any(x == w for x, _ in v)]
    ids = sorted({i for _, i in v if all((w, i) in v for w in ways)})
    out = {}
    for w in ways:
        c, u = [i for i in ids if covered(i)], [i for i in ids if not covered(i)]
        f = lambda xs, g: [round(float(y), 4) for y in interval([g(i) for i in xs])]
        r = lambda i: res[f"{w}/{i}"]
        out[w] = {"n": [len(c), len(u)], "right_note_seen": f(c, lambda i: hit(i, r(i)["sent"])), "all_notes_seen": f(c, lambda i: recall(i, r(i)["sent"])), "tokens_read": round(np.mean([r(i)["chars"] for i in ids]) / CHARS_PER_TOKEN),
                  "searches": round(float(np.mean([len(r(i)["searches"]) for i in ids])), 2), "seconds": round(float(np.mean([r(i)["ms"] for i in ids])) / 1000, 1),
                  "answers": f(c, lambda i: v[w, i]["answers"] == 2), "supported": f(ids, lambda i: v[w, i]["supported"] == 2), "unsupported": f(ids, lambda i: v[w, i]["supported"] == 0),
                  "limits": f(c, lambda i: v[w, i]["limits"]), "expect": f(c, lambda i: v[w, i]["expect"]), "says_so": f(u, lambda i: v[w, i]["answers"] == 2),
                  "gain_answers": f(ids, lambda i: float(v[w, i]["answers"] == 2) - float(v["today", i]["answers"] == 2)),
                  "corrects": f([i for i in ids if all(v[x, i].get("corrects") is not None for x in ways)], lambda i: v[w, i]["corrects"])}
        print(w, json.dumps(out[w]))
    if run != "1":
        return
    (DATA / "results-debate.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
    for run in ("2", "3"):
        vr = verdicts(run)
        same = sorted({i for _, i in vr})
        if same:
            print("run", run, {w: (round(np.mean([vr[w, i]["answers"] == 2 for i in same if (w, i) in vr]), 3), "first run on the same", round(np.mean([v[w, i]["answers"] == 2 for i in same if (w, i) in v]), 3)) for w in ways})


def check():
    """The Python copy of today's ranking gives what worker/context.js gives."""
    import evaluate as E
    t = Today()
    bad = 0
    for q in [q for q in questions() if not q["history"] and not q["page"]][:120]:
        bad += t.rank(q["q"])[:50] != E.baseline()[q["id"]]["ranked"]
    print("differs from worker/context.js on", bad, "of 120")


if __name__ == "__main__":
    run = arg("--run", "1")
    {"play": lambda: play(run), "judge": lambda: judge(run), "table": lambda: table(run), "check": check}[sys.argv[1]]()
