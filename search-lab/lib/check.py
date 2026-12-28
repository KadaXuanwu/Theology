"""Checks what lib/send.py sends on the cases that could go wrong. Calls no model.

    python lib/check.py
"""

import re
import subprocess

import llm
import send as S
from common import LAB, by_title, covered, is_core, notes, questions

qs = {q["id"]: q for q in questions()}
titles = lambda f: [n["title"] for n in notes() if f(n)]
core, small = titles(is_core), titles(lambda n: not is_core(n))
page = lambda t: by_title()[t]["url"]
ask = lambda text, **more: {"q": text, "history": [], "page": None, **more}


def cut_notes():
    for n in notes():
        assert "↩" not in n["short"], f"{n['title']} keeps its source list"
        if any(p["heading"] == "Related" for p in n["passages"]):
            first = next(p["text"] for p in n["passages"] if p["heading"] == "Related")
            assert first[:60] not in n["short"], f"{n['title']} keeps Related"
        for h in ("Limits", "Countered By", "Disputed By"):
            if any(p["heading"] == h for p in n["passages"]):
                assert f" {h} " in n["short"], f"{n['title']} lost {h}"
    # A note with no source list, and one whose Related is not its last part.
    js = """import { withoutSources as f } from "./lib/corpus.mjs"
const a = '<h1 id="description">Description</h1><p>One.</p>', b = '<h1 id="related">Related</h1><ul><li>x</li></ul>', c = '<h1 id="limits">Limits</h1><p>Two.</p>', d = '\\n<section class="footnotes" aria-label="References"><ol><li>s</li></ol></section>\\n'
if (f(a) !== a || f(a + b + c) !== a + c || f(a + c + b + d).trim() !== a + c) throw new Error("cut wrongly")"""
    subprocess.run(["node", "--input-type=module", "-e", js], cwd=LAB, check=True)


def nothing_twice():
    some = [ask("who disagrees with this", page=page(core[3])), ask("who was he", page=page(small[5])), *(q for q in qs.values() if q["use"] in ("chat", "chat-de"))]
    for i, q in enumerate(some):
        ranking = core[i % 40:] + small + core[:i % 40]
        for arm in S.ARMS:
            p = S.arm_prompt(arm, q, ranking)
            heads = re.findall(r"^### (.+)$", p["context"], re.M)
            rows = re.findall(r"^- (.+?) \| (?:Arguments|Claims|Evidence|People|Glossary)", p["context"], re.M)
            assert heads == p["used"] and rows == p["listed"] and len(set(heads + rows)) == len(heads + rows), (arm, q["q"])
            assert not q["page"] or heads[0] == next(n["title"] for n in notes() if n["url"] == q["page"])
            assert "full5" == arm or "↩" not in p["context"]


def opening():
    q = ask("how can hell be fair")
    p = S.arm_prompt("links20", q, core + small)
    a, b, c = p["listed"][:3]
    w = lambda text: S.wants(text, p["used"], p["listed"])
    assert w("The vault has [[Hell]] on that.") is None
    assert w("An open question remains in [[Hell]].") is None
    assert w(f"OPEN: [[{a}]] [[{b}]]") == [a, b]
    assert w(f"**OPEN:** [[{a.upper()}]]") == [a]
    assert w(f"OPEN: {a} | Claims") == [a]
    assert w(f"OPEN: [[{a}]] [[{a}]] [[{b}]] [[{c}]]") == [a, b]
    assert w("OPEN: [[A Note That Nobody Wrote]]") == []
    assert w(f"OPEN: [[{p['used'][0]}]]") == []
    second = S.open_prompt(p, [a, b], first=False)
    assert a not in second["listed"] and second["context"].count(f"### {a}\n") == 1 and f"- {a} |" not in second["context"]
    assert S.OPEN_IF_MISSING in p["system"] and S.OPEN_IF_MISSING not in second["system"] and second["system"].endswith(S.OPENED)
    assert "None: what you named" in S.open_prompt(p, [], first=False)["context"]


def model_names():
    for bad in ("opus", "sonnet", "haiku"):
        try:
            llm.call("x", model=bad)
        except ValueError:
            continue
        raise AssertionError(f"{bad} was accepted")
    for f in [LAB / "search.py", LAB / "run.py", *(LAB / "lib").glob("*.py"), *(LAB / "lib").glob("*.mjs")]:
        if f.name != "check.py":
            code = re.sub(r"#.*", "", f.read_text(encoding="utf-8"))
            assert not re.search(r"[\"'](opus|sonnet|haiku)[\"']", code), f"a short model name in {f.name}"


for check in (cut_notes, nothing_twice, opening, model_names):
    check()
    print("ok", check.__name__)
