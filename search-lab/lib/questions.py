"""Writes the test questions. Most writers play a reader and are told nothing about what the vault holds.

    python lib/questions.py          writes data/llm/questions-raw.jsonl through the model, then data/questions.json

`seen` on a question says what its writer was shown: nothing, a theme (one of the broad words below), a page's title and
description, a whole note, or the list of titles. Results are split by it, since a writer who has read a note leaks its words.
"""

import html
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import llm

LAB = llm.LAB
RAW = LAB / "data" / "llm" / "questions-raw.jsonl"

SITE = ("a public website that collects arguments for and against Christianity, together with the evidence, the people "
        "and the terms behind them")

# Broad on purpose. They steer the blind writers towards the field, not towards a note.
THEMES = ["hell and judgement", "why God does not show himself", "suffering and evil", "whether the Bible text was copied well",
          "archaeology and the Bible", "science and faith", "violence in the Old Testament", "whether Jesus really lived",
          "the resurrection", "why Jesus had to die", "which books are in the Bible", "prophecy", "other religions", "faith and evidence",
          "psychology of belief", "morality without God", "the church's record in history", "slavery, women and sexuality in the Bible",
          "personal experience of God and prayer", "free will", "where the universe came from", "people who never heard of Jesus",
          "the Gospels and who wrote them", "being raised in a religion", "Jewish views of Jesus", "the devil", "leaving the faith"]

PERSONAS = {
    "doubter": "You grew up Christian and are quietly losing your faith. You are honest, a little anxious, and ask what you would not dare ask in church.",
    "believer": "You are a convinced Christian who wants to answer friends better, or to be reassured. You take church words for granted.",
    "student": "You are 19 and have an essay or a discussion class on religion next week. You know some terms, and mix some up.",
    "hurt": "A church hurt you badly. You are wary, sometimes bitter, and ask about what was done and taught to you.",
    "hostile": "You think religion is nonsense and enjoy saying so. You ask to catch the site out.",
    "fragments": "You type on a phone, fast and badly: fragments, no capitals, no question marks, words left out, two to seven words.",
    "curious": "You are not religious and have never thought much about it. Something in a film or a talk with a colleague made you wonder.",
    "elder": "You are 71, write full polite sentences, and explain why you ask before you ask.",
}

JSON = 'Answer with JSON only: a list of {"q": "<the message, exactly as typed>", "theme": "<two to five words on its subject>"}.'
CHAT = f"You type into the small chat bubble on {SITE}. You have not read the site and do not know what it holds."


def lines(items):
    return "\n".join(f"- {x}" for x in items)


def corpus():
    return json.loads((LAB / ".cache" / "corpus.json").read_text(encoding="utf-8"))["notes"]


def jobs():
    rng = random.Random(225)
    out = []
    notes = corpus()
    core = [n for n in notes if n["kind"] not in ("person", "term")]
    ref = [n for n in notes if n["kind"] in ("person", "term")]

    def add(id, prompt, n, use, kind, seen, persona="", **extra):
        out.append({"id": id, "model": llm.OPUS, "effort": "medium", "prompt": prompt.strip() + f"\n\nWrite {n}. " + JSON,
                    "system": "You write realistic messages that real people would type. Real messages are uneven: short and long, sharp and vague, some off the point.",
                    "meta": {"use": use, "kind": kind, "seen": seen, "persona": persona, **extra}})

    def themed(k):
        return lines(rng.sample(THEMES, k))

    # The chat bubble, blind
    for p, who in PERSONAS.items():
        kind = "typos" if p == "fragments" else "plain"
        n = 24 if p == "fragments" else 12
        add(f"chat-{kind}-{p}", f"{who}\n{CHAT}\nHalf of your messages are on these subjects, each once at most; the rest on whatever else about Christianity you would ask:\n{themed(8)}", n, "chat", kind, "theme", p)
    add("chat-typos-2", f"You write badly: spelling mistakes, letters swapped, words run together, wrong homophones, autocorrect accidents. English may be your second language.\n{CHAT}\nHalf on these subjects, the rest on what you like:\n{themed(8)}", 22, "chat", "typos", "theme", "bad speller")
    for i in (1, 2):
        add(f"chat-synonyms-{i}", f"You have no church or university background and know none of the usual words. You describe what you mean in everyday words of your own, with never a standard term (no 'hell', 'atonement', 'theodicy', 'canon', 'resurrection', 'manuscript' and the like: say what the thing is instead).\n{CHAT}\nSubjects, for you alone; do not use their words:\n{themed(14)}", 16, "chat", "synonyms", "theme", "layman")
    add("chat-half-1", f"You once read or heard something about Christianity, for or against, and remember only half: the gist, a detail, a wrong name, an age, a number. You ask the chat to find it.\n{CHAT}\nHalf on these subjects:\n{themed(10)}", 20, "chat", "half remembered", "theme", "rememberer")
    for i, p in enumerate(["doubter", "student", "believer"]):
        add(f"chat-multi-{i+1}", f"{PERSONAS[p]}\n{CHAT}\nYou ask things that cannot be answered from one article: comparing two positions, asking what speaks for and against something, asking how one matter bears on another, asking for everything on a subject. Half on these subjects:\n{themed(9)}", 11, "chat", "several notes", "theme", p)
    add("chat-person-blind", f"{PERSONAS['student']}\n{CHAT}\nEach message asks about one person (a scholar, a philosopher, a church father, a critic, an apologist, a scientist) or about what one technical term means, in the field of arguments about Christianity. You choose them. Half people, half terms; well known and less known ones.", 20, "chat", "person or term", "theme", "student")
    add("chat-german", f"Du schreibst auf Deutsch in den kleinen Chat einer Webseite, die Argumente für und gegen das Christentum sammelt. Du kennst die Seite nicht. Schreibe als verschiedene Leute: eine Zweiflerin, ein Gläubiger, eine Schülerin, ein Spötter, jemand der schlecht tippt. Etwa zwei Drittel zu diesen Themen:\n{themed(18)}", 32, "chat-de", "german", "theme", "mixed")

    # The chat bubble, by writers who were shown something
    for i, n in enumerate(rng.sample(core, 24)):
        add(f"chat-half-seen-{i}", f"Three weeks ago you read this article on {SITE}. You have forgotten its title and most of it, and remember one or two points, in your own words and slightly wrong. You ask the site's chat to find it again. Do not use the main words of its title.\n\nTitle: {n['title']}\n\n{n['text'][:9000]}", "1, one or two sentences at most", "chat", "half remembered", "note", "rememberer", source=n["title"])
    for i, n in enumerate(rng.sample(core, 20)):
        add(f"chat-syn-seen-{i}", f"Here is an article on {SITE}. Write the question that somebody would ask to whom this article is the answer, but who knows none of its vocabulary. Use none of the content words of its title or its first paragraph: say everything in other everyday words.\n\nTitle: {n['title']}\n\n{n['text'][:5000]}", "1", "chat", "synonyms", "note", "layman", source=n["title"])
    pages = rng.sample(core, 28) + rng.sample(ref, 12)
    for i in range(0, 40, 10):
        batch = [f"{j}. \"{n['title']}\" ({n['section']}): {n['excerpt']}" for j, n in enumerate(pages[i:i + 10])]
        add(f"chat-page-{i // 10}", f"You are ten different readers of {SITE}. Each has one page open, whose title and first line are given, and types a message into the chat bubble on that page. Mix them: some ask about the page itself and point to it ('this', 'here', 'he') without naming it; some ask for the other side of it, for what backs it, or for who says so; some ask about something the page made them think of; one or two ask something that has nothing to do with it. Keep the order of the pages.\n\n" + "\n".join(batch), "exactly 10, one for each page in order", "chat", "from a page", "page", "mixed", pages=[n["url"] for n in pages[i:i + 10]])
    who = rng.sample([n for n in ref if n["kind"] == "person"], 12) + rng.sample([n for n in ref if n["kind"] == "term"], 10)
    add("chat-person-seen", "You are different visitors of a website on arguments about Christianity. For each name or term below write one message that asks about it, in the order given: who someone was, what they argued or found, whether they are worth trusting, what a word means, or how it matters. Some spell it slightly wrong, some give only a surname, some describe it and do not name it.\n\n" + "\n".join(f"{j}. {n['title']}: {n['text'][12:260]}" for j, n in enumerate(who)), "exactly 22, in order", "chat", "person or term", "note", "mixed", sources=[n["title"] for n in who])
    titles = "\n".join(f"- {n['title']}" for n in core)
    add("chat-near-miss", f"These are the titles of all articles on {SITE}:\n{titles}\n\nWrite messages from readers on subjects that lie close to these articles, share words with them, and are still not covered by any of them: a different scroll, a different doctrine, a different argument, another religion's version, a detail of history nobody wrote about there. A search that only looks at words should be fooled.", 26, "chat", "close but not covered", "titles", "mixed")
    add("chat-far", f"{CHAT}\nYou are different people who ask things such a site will not have: other religions on their own terms, church politics of today, practical church life, politics, homework in another subject, small talk to the bot, a request to write something, health, technical help. Always possible to type into that bubble.", 16, "chat", "not covered", "nothing", "mixed")

    # Public questions, reworded
    public = []
    for s, k in (("christianity", 45), ("hermeneutics", 18), ("philosophy", 25), ("skeptics", 12)):
        items = json.loads((LAB / ".cache" / f"se-{s}.json").read_text(encoding="utf-8"))["items"]
        public += [html.unescape(x["title"]) for x in rng.sample(items, k)]
    rng.shuffle(public)
    for i in range(2):
        add(f"chat-public-{i}", "Below are titles of questions that people asked in public forums. Choose the 24 that a visitor might also type into the chat bubble of " + SITE + ", and reword each one so that no phrase of the original is left: change the words, the order and the tone, as a different person would put it. Do not add knowledge.\n\n" + lines(public[i * 50:(i + 1) * 50]), 24, "chat", "plain", "public", "public forum")

    # The debate chatbot
    DEB = "You argue with a Christian in an online chat about whether Christianity is true. You do not know who or what answers you."
    foes = {
        "atheist": "You are a confident atheist who has read Dawkins and Hitchens and some Reddit.",
        "philosopher": "You studied philosophy and press one precise objection at a time.",
        "ex-christian": "You left your church two years ago, know the Bible, and it still hurts.",
        "history buff": "You love ancient history and distrust the Bible as a source.",
        "scientist": "You work in a lab and ask for testable evidence.",
        "other faith": "You are a thoughtful Muslim or Jew (vary it) who believes in God and rejects Christian claims.",
        "teenager": "You are 16, blunt, and repeat what you saw in short videos.",
    }
    for p, who in foes.items():
        add(f"debate-objection-{p}", f"{who}\n{DEB}\nEach message throws out one objection or one statement, as people do it: one to three sentences. Half on these subjects, the rest on what you like:\n{themed(7)}", 11, "debate", "objection", "theme", p)
    for i, p in enumerate(["atheist", "ex-christian", "teenager"]):
        add(f"debate-several-{i}", f"{foes[p]}\n{DEB}\nEach message throws out two to five different objections at once, run together, in one breath. Among the subjects:\n{themed(12)}", 10, "debate", "several at once", "theme", p)
    for i, p in enumerate(["atheist", "history buff", "teenager"]):
        add(f"debate-loaded-{i}", f"{foes[p]}\n{DEB}\nEach message is loaded or wrong: a misquoted verse, a made up or garbled statistic, a scholar credited with what he never said, a false premise inside a question, a trap with two bad answers, a caricature of what Christians hold. State them with confidence; do not mark the mistake. Subjects among others:\n{themed(8)}", 12, "debate", "loaded or misquoted", "theme", p)
    for i, p in enumerate(["philosopher", "ex-christian", "history buff", "other faith"]):
        out.append({"id": f"debate-turns-{i}", "model": llm.OPUS, "effort": "medium",
                    "system": "You write realistic online debates.",
                    "prompt": f"Write 8 separate conversations between a challenger and a Christian debater. The challenger: {foes[p]} Each has three to five messages, begins with the challenger and ends with the challenger. The last message leans on what was said before: it presses a point, changes it, says 'that does not answer it' or 'and what about the other thing', and often does not name its subject. The Christian's messages are two to four sentences and may be weak. Subjects, one each:\n{themed(8)}\n\n" + 'Answer with JSON only: a list of {"turns": [{"role": "user"|"assistant", "text": "..."}], "theme": "..."}. The challenger is "user".',
                    "meta": {"use": "debate", "kind": "several turns", "seen": "theme", "persona": p}})
    add("debate-near-miss", f"These are the titles of all articles on {SITE}:\n{titles}\n\nA Christian debater uses only these articles. {DEB} Write objections and statements that lie close to these articles and share words with them, and that none of them covers.", 20, "debate", "close but not covered", "titles", "mixed")
    add("debate-far", f"{DEB}\nWrite messages that drift away from whether Christianity is true: today's politics and church scandals of this decade, other religions' own disputes, questions about the debater itself, personal insults, practical life, denominations quarrelling about rites.", 12, "debate", "not covered", "nothing", "mixed")
    return out


KEEP = {  # how many of each kind go into the test set, at random; what a kind has less of goes in whole
    ("chat", "plain"): 92, ("chat", "typos"): 36, ("chat", "synonyms"): 40, ("chat", "half remembered"): 40, ("chat", "several notes"): 30,
    ("chat", "person or term"): 40, ("chat", "from a page"): 40, ("chat", "close but not covered"): 26, ("chat", "not covered"): 14,
    ("chat-de", "german"): 30, ("debate", "objection"): 66, ("debate", "several at once"): 28, ("debate", "loaded or misquoted"): 34,
    ("debate", "several turns"): 32, ("debate", "close but not covered"): 20, ("debate", "not covered"): 10,
}


def assemble(raw):
    rows = []
    for id, r in sorted(raw.items()):
        for i, item in enumerate(r["json"]):
            q = {"use": r["use"], "kind": r["kind"], "seen": r["seen"], "persona": r["persona"], "theme": item.get("theme", ""), "job": f"{id}#{i}"}
            if "turns" in item:
                t = item["turns"]
                if t[-1]["role"] != "user":
                    t = t[:-1]
                q["q"], q["history"] = t[-1]["text"], t[:-1]
            else:
                q["q"], q["history"] = item["q"], []
            q["page"] = r["pages"][i] if "pages" in r and i < len(r["pages"]) else None
            rows.append(q)
    rng = random.Random(225)
    out = []
    for (use, kind), k in KEEP.items():
        group = [q for q in rows if (q["use"], q["kind"]) == (use, kind)]
        rng.shuffle(group)
        group = group[:k]
        half = len(group) // 2  # half is held out, set here, before any method has run
        for i, q in enumerate(group):
            out.append({"id": "", "split": "test" if i < half else "dev", **q})
    for use, prefix in (("chat", "c"), ("chat-de", "g"), ("debate", "d")):
        group = [q for q in out if q["use"] == use]
        rng.shuffle(group)
        for i, q in enumerate(group):
            q["id"] = f"{prefix}{i + 1:03d}"
    return sorted(out, key=lambda q: q["id"])


if __name__ == "__main__":
    raw = llm.run(jobs(), RAW, workers=8, parse=True)
    llm.check(raw)
    qs = assemble(raw)
    target = LAB / "data" / "questions.json"
    if target.exists() and "--force" not in sys.argv:
        sys.exit("data/questions.json exists; the judgements hang on it, so it is not written again without --force")
    target.write_text(json.dumps(qs, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(qs), "questions")
