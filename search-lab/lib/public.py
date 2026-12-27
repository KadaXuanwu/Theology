"""Questions in the words of real people: titles from Stack Exchange as they were posted, never shown to a writer or a method
before. They check that the result does not hang on one model writing both the test questions and the questions in the index.

    python lib/public.py     writes data/public.json from .cache/se-*.json

Stack Exchange content is licensed CC BY-SA 4.0; each question keeps its link.
"""

import html
import json
import random

from common import CACHE, DATA

raw = (DATA / "llm" / "questions-raw.jsonl").read_text(encoding="utf-8")
rng = random.Random(77)
out = []
for site, n in (("christianity", 40), ("hermeneutics", 12), ("philosophy", 16), ("skeptics", 12)):
    items = json.loads((CACHE / f"se-{site}.json").read_text(encoding="utf-8"))["items"]
    for x in rng.sample(items, n):
        out.append({"id": f"p{len(out) + 1:03d}", "split": "test", "use": "chat-real", "kind": "real words", "seen": "nothing", "persona": site, "theme": "", "job": x["link"],
                    "q": html.unescape(x["title"]), "history": [], "page": None})
(DATA / "public.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(out))
