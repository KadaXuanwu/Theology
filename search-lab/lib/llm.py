"""Calls to a language model, one process for each call, with no tools and nothing but the prompt it is given.

Every subagent of the lab (question writers, judges, answerers) goes through here. `--tools ""` takes every tool
away, so an answering model cannot open a file or search: what it knows is what the prompt holds. The number of turns
and the tool calls of each answer are kept, and `check()` fails if a call used one.

Each result is appended to a .jsonl file the moment it comes in, and a job whose id is in the file is not run again.
"""

import hashlib
import json
import re
import subprocess
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

LAB = Path(__file__).resolve().parent.parent
WORK = LAB / ".cache" / "llm"  # an empty folder, so no project file is picked up
WORK.mkdir(parents=True, exist_ok=True)
_lock = threading.Lock()


def call(prompt, system="You are a careful assistant.", model="opus", effort=None, timeout=900):
    # A system prompt is cached between calls and the message is not, so what many calls share belongs in it. It goes
    # through a file because a command line on Windows holds 32,000 characters.
    f = WORK / f"system-{hashlib.sha1(system.encode()).hexdigest()[:16]}.txt"
    if not f.exists():
        f.write_text(system, encoding="utf-8")
    cmd = ["claude", "-p", "--model", model, "--tools", "", "--system-prompt-file", str(f), "--setting-sources", "",
           "--strict-mcp-config", "--no-session-persistence", "--output-format", "json"]
    if effort:
        cmd += ["--effort", effort]
    r = subprocess.run(cmd, input=prompt, capture_output=True, text=True, encoding="utf-8", cwd=WORK, timeout=timeout)
    try:
        d = json.loads(r.stdout)
    except json.JSONDecodeError:
        raise RuntimeError(f"no JSON from claude: {r.stdout[:200]} {r.stderr[:200]}")
    if d.get("is_error"):
        raise RuntimeError(f"error: {str(d.get('result'))[:300]}")
    u = d["usage"]
    return {
        "text": d["result"],
        "model": ",".join(d.get("modelUsage", {})),
        "in": u["input_tokens"] + u["cache_creation_input_tokens"] + u["cache_read_input_tokens"],
        "cached": u["cache_read_input_tokens"],
        "out": u["output_tokens"],
        "ms": d["duration_ms"],
        "turns": d["num_turns"],
        "tools": sum(u.get("server_tool_use", {}).values()),
    }


def parse_json(text):
    """The JSON object or list in an answer, with or without a code fence or words around it."""
    m = re.search(r"```(?:json)?\s*(.*?)```", text, re.S)
    if m:
        text = m.group(1)
    start = min([i for i in (text.find("{"), text.find("[")) if i >= 0])
    return json.JSONDecoder(strict=False).raw_decode(text[start:])[0]


def load(path):
    path = Path(path)
    if not path.exists():
        return {}
    return {(r := json.loads(line))["id"]: r for line in path.read_text(encoding="utf-8").splitlines() if line.strip()}


def run(jobs, out, workers=6, parse=False, tries=3, quiet=False):
    """jobs: dicts with id, prompt and optionally system, model, effort, meta. Returns every result by id."""
    out = Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    done = load(out)
    todo = [j for j in jobs if j["id"] not in done]
    t0, failed = time.time(), []

    def one(job):
        err = None
        for n in range(tries):
            try:
                r = call(job["prompt"], job.get("system", "You are a careful assistant."), job.get("model", "opus"), job.get("effort"))
                if parse:
                    r["json"] = parse_json(r["text"])
                    del r["text"]
                return {"id": job["id"], **job.get("meta", {}), **r}
            except Exception as e:  # a limit, a timeout or an answer that is no JSON: wait and ask again
                err = e
                time.sleep(20 * (n + 1))
        raise RuntimeError(f"{job['id']}: {err}")

    # One call for each long system prompt goes ahead and fills the cache for the others.
    first, warm = {}, threading.Event()
    for j in todo:
        if len(j.get("system", "")) > 20000:
            first.setdefault(j["system"], j["id"])
    ahead = [j for j in todo if j["id"] in first.values()]
    rest = [j for j in todo if j["id"] not in first.values()]
    left = [len(ahead)]

    def led(job):
        try:
            return one(job)
        finally:
            with _lock:
                left[0] -= 1
                if left[0] == 0:
                    warm.set()

    def follow(job):
        if ahead:
            warm.wait()
        return one(job)

    with ThreadPoolExecutor(max(workers, len(ahead) + 1)) as pool:
        futures = [pool.submit(led, j) for j in ahead] + [pool.submit(follow, j) for j in rest]
        for i, f in enumerate(as_completed(futures), 1):
            try:
                r = f.result()
            except Exception as e:
                failed.append(str(e)[:300])
                continue
            with _lock, out.open("a", encoding="utf-8") as fh:
                fh.write(json.dumps(r, ensure_ascii=False) + "\n")
            done[r["id"]] = r
            if not quiet and (i % 20 == 0 or i == len(todo)):
                print(f"{i}/{len(todo)} in {time.time() - t0:.0f}s, failed {len(failed)}", flush=True)
    for f in failed[:5]:
        print("FAILED", f, flush=True)
    return done


def check(results):
    bad = [r["id"] for r in results.values() if r["turns"] != 1 or r["tools"]]
    assert not bad, f"calls that took more than one turn or used a tool: {bad[:5]}"
