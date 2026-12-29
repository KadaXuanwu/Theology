"""Follow-up messages with a conversation before them. They need an answer to follow, so they are written after the first
judging: a small model answers a test question from the notes the judges gave it, and a writer who sees only that exchange
types the next message.

    python lib/followups.py     writes data/followups.json
"""

import json
import random

import llm
from common import DATA, by_title, judgements

qs = [q for q in json.loads((DATA / "questions.json").read_text(encoding="utf-8")) if q["use"] == "chat" and not q["page"]]
rng = random.Random(225)
parents = []
for split in ("dev", "test"):
    group = [q for q in qs if q["split"] == split and any(g >= 2 for g in judgements()[q["id"]].values())]
    parents += rng.sample(group, 20)

SYSTEM = ("You are a reading assistant for a research vault about arguments for and against Christianity. Answer only from the notes given. "
          "Name a note by its exact title in double square brackets. Take no side. A few sentences.")
jobs = []
for q in parents:
    best = [t for t, g in judgements()[q["id"]].items() if g >= 2][:3]
    text = "\n\n---\n\n".join(f"### {t}\n\n{by_title()[t]['text']}" for t in best)
    jobs.append({"id": q["id"], "model": llm.HAIKU, "effort": "low", "system": SYSTEM, "prompt": f"{text}\n\nThe reader asks: {q['q']}"})
answers = llm.run(jobs, DATA / "llm" / "followups-answers.jsonl")
llm.check(answers)

STYLES = ["asks for more on it, in two to six words", "asks who says so or where that comes from", "asks what the other side says to that",
          "doubts one point in the answer", "asks about one word or name in the answer", "asks a new question that the answer made them think of",
          "changes the subject to another matter in the same field", "says the answer missed what they meant, and puts it differently"]
jobs = []
for b in range(0, len(parents), 8):
    part = parents[b:b + 8]
    body = "\n\n".join(f"{i + 1}. READER: {q['q']}\nCHAT: {answers[q['id']]['text']}\nThe reader now {STYLES[i]}." for i, q in enumerate(part))
    jobs.append({"id": f"followups-{b}", "model": llm.OPUS, "effort": "medium", "system": "You write realistic messages that real people would type into a small chat bubble.",
                 "prompt": f"Below are exchanges on a website of arguments for and against Christianity. For each, write the reader's next message, as that reader would type it. It leans on what was said, as people do, and seldom repeats the subject by name.\n\n{body}\n\nAnswer with JSON only: a list of {len(part)} strings, in order."})
msgs = llm.run(jobs, DATA / "llm" / "followups-raw.jsonl", parse=True)
out = []
for b in range(0, len(parents), 8):
    for q, text in zip(parents[b:b + 8], msgs[f"followups-{b}"]["json"]):
        out.append({"id": f"f{len(out) + 1:03d}", "split": q["split"], "use": "chat", "kind": "follow-up", "seen": "conversation", "persona": q["persona"],
                    "theme": q["theme"], "job": f"parent {q['id']}", "q": text if isinstance(text, str) else text["q"],
                    "history": q["history"] + [{"role": "user", "text": q["q"]}, {"role": "assistant", "text": answers[q["id"]]["text"]}], "page": None})

# The first judging found the debate set short of messages that the vault does not cover, so twelve more were written, by a
# writer who was shown nothing.
extra = llm.run([{"id": "debate-extra", "model": llm.OPUS, "effort": "medium", "system": "You write realistic messages that real people would type.",
                  "prompt": "You argue with a Christian in an online chat about whether Christianity is true. Write 12 messages of one to three sentences. Each presses one narrow point that a general website of arguments for and against Christianity would hardly have an article on: one odd verse, one rite, one doctrine that only some churches hold, one modern movement, one saint's story, one later legend, one other religion's rival claim. No two on one subject. "
                            'Answer with JSON only: a list of {"q": "...", "theme": "..."}.'}], DATA / "llm" / "followups-raw.jsonl", parse=True)["debate-extra"]["json"]
for i, x in enumerate(extra):
    out.append({"id": f"f{len(out) + 1:03d}", "split": "test" if i % 2 else "dev", "use": "debate", "kind": "close but not covered", "seen": "nothing", "persona": "mixed",
                "theme": x["theme"], "job": f"debate-extra#{i}", "q": x["q"], "history": [], "page": None})
(DATA / "followups.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(out), "follow-ups and extra messages")

# Twenty-eight more were added at the end, to the development half only, when the check by title had moved some debate messages to
# covered and the share without a note had fallen under 15%. They are in data/followups.json: debate-extra-2 by the
# instruction above with those twelve subjects ruled out (eight of the ten turned out to be covered), debate-extra-3 by
# a writer who saw the titles of the notes and wrote what none of them deals with, and debate-extra-4 likewise on narrow
# points only. No held-out number uses them.
