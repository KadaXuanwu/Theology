"""The rewriting step by a small open model on this PC, to see whether it needs a hosted one.

    python lib/openrewrite.py     writes data/llm/search-rewrite-open.jsonl (Qwen3-4B, 8,000 MB of graphics memory)
"""

import json

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

import llm
from common import CACHE, questions
from llmsearch import STEPS, file, shown

NAME = "Qwen/Qwen3-4B"
tok = AutoTokenizer.from_pretrained(NAME, cache_dir=CACHE / "hf", padding_side="left")
model = AutoModelForCausalLM.from_pretrained(NAME, cache_dir=CACHE / "hf", dtype=torch.float16).to("cuda")
out = file("rewrite", "open")
done = llm.load(out)
todo = sorted([q for q in questions() if q["id"] not in done], key=lambda q: len(shown(q)))
system = STEPS["rewrite"]()
bad = 0
with out.open("a", encoding="utf-8") as fh:
    for b in range(0, len(todo), 16):
        part = todo[b:b + 16]
        texts = [tok.apply_chat_template([{"role": "system", "content": system}, {"role": "user", "content": shown(q)}], tokenize=False, add_generation_prompt=True, enable_thinking=False) for q in part]
        x = tok(texts, return_tensors="pt", padding=True).to("cuda")
        with torch.no_grad():
            y = model.generate(**x, max_new_tokens=420, do_sample=False)
        for q, t in zip(part, tok.batch_decode(y[:, x["input_ids"].shape[1]:], skip_special_tokens=True)):
            try:
                j = llm.parse_json(t)
                j = {"question": str(j["question"]), "queries": [str(s) for s in j["queries"]], "answer": str(j["answer"])}
            except Exception:
                bad += 1
                continue
            fh.write(json.dumps({"id": q["id"], "model": NAME, "json": j}, ensure_ascii=False) + "\n")
print("answers that were no JSON:", bad)
