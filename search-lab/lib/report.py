"""Fills the generated parts of REPORT.md (tables, the ten questions) and draws its charts, from the saved results.

    python lib/report.py        after run.py --final --all, answers_first.py table, debate.py table and answers.py table
"""

import json
import re

import numpy as np

import answers as sent
import evaluate as E
import llm
from answers_first import verdicts
from common import DATA, LAB, by_url, covered, interval, judgements, questions, share
from debate import verdicts as debate_verdicts
from methods import METHODS
from send import ARMS

NAMES = {"today": "Today", "full": "Vectors, no rewrite, five notes", "full3": "Vectors, no rewrite, three notes", "keywords": "Keywords + written questions, five notes",
         "rewrite-words": "Rewrite, no vectors, five notes", "rewrite-vectors": "**Rewrite + vectors, five notes (recommended)**"}
EXAMPLES = ["c229", "c012", "c168", "c194", "c081", "c246", "c335", "c098", "c251", "f032"]
res = json.loads((DATA / "results-search.json").read_text(encoding="utf-8"))


def pc(x):
    return f"{x * 100:.0f}%"


def ci(v):
    return f"{pc(v[0])} ({v[1] * 100:.0f} to {v[2] * 100:.0f})"


def num(x):
    return f"{x:.2f}".lstrip("0") if x < 1 else "1.00"


def points(v):
    return f"{v[0] * 100:+.0f} points ({v[1] * 100:+.0f} to {v[2] * 100:+.0f})"


def table(head, rows):
    return "\n".join(["| " + " | ".join(head) + " |", "|" + " --- |" * len(head)] + ["| " + " | ".join(map(str, r)) + " |" for r in rows])


def search_table():
    head = ["Method", "Needs when asked", "Chat: in 5", "Chat: in 8", "Chat: order", "Chat: order, gain on today", "Debate: in 5", "Debate: in 8", "Debate: order", "Debate: order, gain on today", "Real people: in 5"]
    rows = []
    for n in METHODS:
        c, d, r = (res[u][n] for u in ("chat", "debate", "chat-real"))
        g = lambda x: "" if n == "today" else f"+{num(x[0])} ({x[1]:.2f} to {x[2]:.2f})"
        rows.append([f"**{n}**" if n == "rewritten, vectors" else n, METHODS[n]["asks"], pc(c["hit5"][0]), ci(c["hit"]), num(c["ndcg"][0]), g(c["gain_ndcg"]),
                     pc(d["hit5"][0]), ci(d["hit"]), num(d["ndcg"][0]), g(d["gain_ndcg"]), pc(r["hit5"][0])])
    return table(head, rows)


def ideas():
    return "\n".join(f"- `{n}`: {m['idea']}." for n, m in METHODS.items())


def german():
    keep = ["today", "bm25+questions", "qwen-0.6b+questions+bm25", "rewritten, bm25+questions", "rewritten by Qwen3-4B, vectors", "rewritten, vectors"]
    x = res["chat-de"]
    return table(["Method", "In the first 5", "In the first 8", "Order"], [[n, f"{round(x[n]['hit5'][0] * 9)} of 9", f"{round(x[n]['hit'][0] * 9)} of 9", num(x[n]["ndcg"][0])] for n in keep])


def kinds():
    out = []
    ranks = {n: METHODS[n]["run"]() for n in ("today", "qwen-0.6b+questions+bm25", "rewritten, vectors")}
    for use in ("chat", "debate"):
        rows = {n: E.measure(r, use, "test") for n, r in ranks.items()}
        for k in dict.fromkeys(r["kind"] for r in rows["today"]):
            v = [[r["hit5"] for r in x if r["kind"] == k] for x in rows.values()]
            if len(v[0]) > 5:
                out.append((use, k, len(v[0]), *[float(np.mean(x)) for x in v]))
    return out


def kind_table():
    return table(["Use", "Kind of question", "How many", "Today", "Vectors, no rewrite", "Recommended"], [[u, k, n, *map(pc, v)] for u, k, n, *v in kinds()])


def answer_rows():
    v, ans = verdicts(), llm.load(DATA / "llm" / "answers.jsonl")
    ids = sorted({i for _, i in v})
    c, u = [i for i in ids if covered(i)], [i for i in ids if not covered(i)]
    saved = json.loads((DATA / "results-answers.json").read_text(encoding="utf-8"))
    out = {}
    for w in NAMES:
        f = lambda xs, g: share([float(g(v[w, i])) for i in xs])
        out[w] = {"tokens": saved[w]["tokens"], "sent": share([float(any(judgements()[i].get(t, 0) >= 2 for t in ans[f"{w}/{i}"]["used"])) for i in c]),
                  "right": f(c, lambda x: x["right"] == 2), "gain": interval([float(v[w, i]["right"] == 2) - float(v["today", i]["right"] == 2) for i in c]),
                  "supported": f(ids, lambda x: x["supported"] == 2), "bad": f(ids, lambda x: x["supported"] == 0), "wrong": f(ids, lambda x: x["wrong_note"]), "says": f(u, lambda x: x["right"] == 2)}
    return out


def answer_table():
    head = ["What is sent", "Tokens", "A note that answers is sent in full", "Right and useful answer", "Gain on today", "Every statement stands in the notes", "Something that matters does not", "Names a note that does not fit", "Not covered: says so"]
    return table(head, [[NAMES[w], f"{x['tokens']:,}", ci(x["sent"]), ci(x["right"]), "" if w == "today" else points(x["gain"]), ci(x["supported"]), pc(x["bad"][0]), pc(x["wrong"][0]), ci(x["says"])] for w, x in answer_rows().items()])


def debate_table():
    v, played = debate_verdicts(), llm.load(DATA / "llm" / "debate.jsonl")
    saved = json.loads((DATA / "results-debate.json").read_text(encoding="utf-8"))
    ids = sorted({i for _, i in v})
    c, u = [i for i in ids if covered(i)], [i for i in ids if not covered(i)]
    from common import hit
    rows = []
    for w, name in {"today": "Today's ranking, eight notes in full for each search", "long": "**Vectors + questions + keywords, five notes for each search (recommended)**", "words": "The same without vectors"}.items():
        x = saved[w]
        rows.append([name, f"{x['tokens_read']:,}", x["searches"], ci(share([hit(i, played[f"{w}/{i}"]["sent"]) for i in c])), pc(x["all_notes_seen"][0]), ci(share([float(v[w, i]["answers"] == 2) for i in c])),
                     "" if w == "today" else points(interval([float(v[w, i]["answers"] == 2) - float(v["today", i]["answers"] == 2) for i in c])), ci(share([float(v[w, i]["supported"] == 2) for i in ids])),
                     pc(np.mean([v[w, i]["limits"] for i in c])), pc(np.mean([v[w, i]["expect"] for i in c])), f"{sum(v[w, i]['answers'] == 2 for i in u)} of {len(u)}"])
    return table(["Search behind the tool", "Tokens read in a turn", "Searches in a turn", "Best note seen", "Share of all fitting notes seen", "Reply meets the point", "Difference to today", "Every fact stands in the notes", "Limits named rightly", "Expects fitting objections", "Not covered: says so"], rows)


def repeats():
    rows = []
    for use, get, ways, ok in (("chat", verdicts, NAMES, "right"), ("debate", debate_verdicts, {"today": "Today", "long": "**Vectors + questions + keywords (recommended)**", "words": "The same without vectors"}, "answers")):
        ids = [i for i in sorted(set.intersection(*[{i for _, i in get(r)} for r in "123"])) if covered(i)]
        for w, name in ways.items():
            rows.append([use, name, len(ids), *[pc(np.mean([get(r)[w, i][ok] == 2 for i in ids])) for r in "123"]])
    return table(["Use", "What is sent", "Covered questions", "Run 1", "Run 2", "Run 3"], rows)


def sent_rows():
    return json.loads((DATA / "results-sent.json").read_text(encoding="utf-8"))


def label(a):
    """The arms of the held-out run by letter, in their order in send.py: A is the control."""
    return "ABCDE"[sent.arms_of("1").index(a)]


def sent_table():
    x = sent_rows()
    b = lambda a, s: f"**{s}**" if a == x["winner"]["winner"] else s
    head = ["What is sent", "Tokens", "Model calls", "Seconds", "Right and useful answer", "Difference to A", "Every statement stands in the notes", "Something that matters does not", "Not covered: says so"]
    return table(head, [[b(a, f"{label(a)}. {ARMS[a]['name']}"), f"{r['tokens']:,.0f}", f"{r['calls']:.2f}", f"{r['seconds']:.1f}", ci(r["right"]), "" if a == "full5" else points(r["gain"]), ci(r["supported"]), f"{r['unsupported'][0] * 100:.1f}% ({r['unsupported'][1] * 100:.1f} to {r['unsupported'][2] * 100:.1f})", ci(r["says_so"])]
                        for a, r in x["arms"].items()])


def sent_dev():
    x = sent.rows("devs")
    head = ["What is sent", "Rounds", "Tokens", "Model calls", "Right and useful answer", "Difference to `full5`", "Something that matters does not", "Not covered: says so", "Opened a note", "Opened notes that fit"]
    o = lambda r: (pc(r["opens"]["asked"] / r["opens"]["of"]), f"{r['opens']['fit']} of {r['opens']['notes']}") if "opens" in r else ("", "")
    return table(head, [[f"`{a}`: {ARMS[a]['name']}", r["n"][2], f"{r['tokens']:,.0f}", f"{r['calls']:.2f}", ci(r["right"]), "" if a == "full5" else points(r["gain"]), pc(r["unsupported"][0]), pc(r["says_so"][0]), *o(r)] for a, r in x.items()])


def sent_german():
    x = sent_rows()["german"]
    n = lambda r, k, i: f"{round(r[k][0] * r['n'][i])} of {r['n'][i]}"
    return table(["What is sent", "Right and useful answer", "Not covered: says so", "Something that matters does not"], [[f"{label(a)}", n(r, "right", 0), n(r, "says_so", 1), f"{round(r['unsupported'][0] * 30)} of 30"] for a, r in x.items()])


def quote(text):
    text = re.sub(r"\n{2,}", "\n\n", re.sub(r"^#+ *", "", text.strip(), flags=re.M))
    return "\n".join("> " + x if x else ">" for x in text.split("\n"))


def examples():
    v, ans = verdicts(), llm.load(DATA / "llm" / "answers.jsonl")
    rw = llm.load(DATA / "llm" / f"search-rewrite-{llm.HAIKU}.jsonl")
    by = {q["id"]: q for q in questions()}
    mark = {2: "right", 1: "partly right", 0: "not right"}
    out = []
    for n, id in enumerate(EXAMPLES, 1):
        q, g = by[id], judgements()[id]
        a, b = v["today", id], v["rewrite-vectors", id]
        state = "better" if b["right"] > a["right"] else "worse" if b["right"] < a["right"] else "as good"
        where = f" (asked on the page \"{by_url()[q['page']]['title']}\")" if q["page"] else ""
        before = "".join(f"- Before it, the {'reader' if m['role'] == 'user' else 'answer'}: \"{' '.join(m['text'].split())[:260]}{'...' if len(m['text']) > 260 else ''}\"\n" for m in q["history"])
        titles = lambda w: "; ".join(f"**{t}**" if g.get(t, 0) >= 2 else t for t in ans[f"{w}/{id}"]["used"])
        out.append(f"#### {n}. \"{q['q'].strip()}\"{where}\n\n`{id}`, {q['kind']}. The new one is **{state}**.\n\n{before}"
                   f"- Today sends: {titles('today')}. Then one line for each of the 778 notes.\n"
                   f"- The new one sends: {titles('rewrite-vectors')}. Then one line for each of the next twelve.\n"
                   f"- The small model searched for: {'; '.join(rw[id]['json']['queries'])}.\n"
                   f"- The judge on today's answer: {mark[a['right']]}. {a['why']}\n- The judge on the new answer: {mark[b['right']]}. {b['why']}\n\n"
                   f"<details><summary>Both answers</summary>\n\nToday:\n\n{quote(ans[f'today/{id}']['text'])}\n\nNew:\n\n{quote(ans[f'rewrite-vectors/{id}']['text'])}\n\n</details>")
    return "\n\n".join(out)


def charts():
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    plt.rcParams.update({"font.size": 13, "axes.spines.top": False, "axes.spines.right": False, "figure.facecolor": "white"})
    grey, blue, light = "#7d848c", "#1a5fb4", "#8fb8e8"
    (LAB / "charts").mkdir(exist_ok=True)

    pick = [("today", "Today"), ("bm25", "Tuned keywords"), ("labels, strict query", "Labels, queried like JQL"), ("vector database, hybrid", "Vector database, hybrid"), ("bm25+questions", "Keywords + questions"),
            ("model picks from described list", "Model picks from a list"), ("qwen-0.6b+questions+bm25", "Vectors + questions + keywords"), ("labels + vectors", "The same + labels"),
            ("rewritten, bm25+questions", "Rewrite, no vectors"), ("rewritten, vectors", "Rewrite + vectors")]
    fig, ax = plt.subplots(1, 2, figsize=(10, 6), sharey=True)
    y = np.arange(len(pick))[::-1]
    for x, use, name in zip(ax, ("chat", "debate"), ("Chat bubble, 159 questions", "Debate chatbot, 80 messages")):
        v = np.array([res[use][m]["hit5"] for m, _ in pick]) * 100
        x.barh(y, v[:, 0], color=[grey] + [light] * (len(pick) - 2) + [blue], height=0.68)
        x.errorbar(v[:, 0], y, xerr=[v[:, 0] - v[:, 1], v[:, 2] - v[:, 0]], fmt="none", ecolor="#333333", capsize=3, lw=1.2)
        for a, b in zip(y, v[:, 0]):
            x.text(3, a, f"{b:.0f}%", va="center", color="white" if a in (0, len(pick) - 1) else "#10243d", fontweight="bold")
        x.axvline(95, color="#c01c28", ls="--", lw=1.2)
        x.set(xlim=(0, 102), title=name, yticks=y, yticklabels=[label for _, label in pick], xlabel="best note among the first five, %")
    fig.tight_layout()
    fig.savefig(LAB / "charts" / "search.png", dpi=110)

    r = answer_rows()
    order = ["today", "keywords", "full3", "rewrite-words", "full", "rewrite-vectors"]
    fig, ax = plt.subplots(1, 2, figsize=(10, 4.6), sharey=True)
    y = np.arange(len(order))[::-1]
    colours = [grey] + [light] * 4 + [blue]
    v = np.array([r[w]["right"] for w in order]) * 100
    ax[0].barh(y, v[:, 0], color=colours, height=0.68)
    ax[0].errorbar(v[:, 0], y, xerr=[v[:, 0] - v[:, 1], v[:, 2] - v[:, 0]], fmt="none", ecolor="#333333", capsize=3, lw=1.2)
    t = [r[w]["tokens"] / 1000 for w in order]
    ax[1].barh(y, t, color=colours, height=0.68)
    for a, b, c in zip(y, v[:, 0], t):
        ax[0].text(3, a, f"{b:.0f}%", va="center", color="white" if a in (0, len(order) - 1) else "#10243d", fontweight="bold")
        ax[1].text(c + 1, a, f"{c:.1f}", va="center")
    ax[0].set(xlim=(0, 102), title="Right and useful answers", xlabel="% of 159 questions", yticks=y, yticklabels=[NAMES[w].strip("*").replace(" (recommended)", "").replace(", five notes", "").replace("written questions", "questions") for w in order])
    ax[1].set(xlim=(0, 64), title="Tokens for a question", xlabel="thousands")
    fig.tight_layout()
    fig.savefig(LAB / "charts" / "answers.png", dpi=110)

    ks = sorted([k for k in kinds() if k[0] == "chat"], key=lambda k: k[3])
    fig, x = plt.subplots(figsize=(9, 6))
    y = np.arange(len(ks))[::-1]
    for i, off, col, label in ((3, 0.2, grey, "Today"), (5, -0.2, blue, "Rewrite + vectors")):
        x.barh(y + off, [k[i] * 100 for k in ks], height=0.36, color=col, label=label)
        for a, k in zip(y, ks):
            x.text(k[i] * 100 - 1, a + off, f"{k[i] * 100:.0f}", va="center", ha="right", color="white", fontsize=11)
    x.set(yticks=y, yticklabels=[f"{k[1]} ({k[2]})" for k in ks], xlim=(0, 100), xlabel="best note among the first five, %")
    x.legend(loc="upper center", bbox_to_anchor=(0.4, 1.12), ncol=2, frameon=False)
    fig.tight_layout()
    fig.savefig(LAB / "charts" / "kinds.png", dpi=110)


if __name__ == "__main__":
    f = LAB / "REPORT.md"
    s = f.read_text(encoding="utf-8")
    for name, make in (("search", search_table), ("ideas", ideas), ("german", german), ("kinds", kind_table), ("answers", answer_table), ("debate", debate_table), ("repeats", repeats), ("examples", examples), ("sent", sent_table), ("sent on the development questions", sent_dev), ("sent in German", sent_german)):
        a, b = f"<!-- {name} -->", f"<!-- end of {name} -->"
        assert a in s and b in s, name
        s = s[:s.index(a) + len(a)] + "\n\n" + make() + "\n\n" + s[s.index(b):]
    f.write_text(s, encoding="utf-8", newline="\n")
    charts()
