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
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

LAB = Path(__file__).resolve().parent.parent
WORK = LAB / ".cache" / "llm"  # an empty folder, so no project file is picked up
WORK.mkdir(parents=True, exist_ok=True)
_lock = threading.Lock()

# The one place that names models: always a version in full, since a short name such as "opus" may point to an older one. The
# newest on 28 December 2026. What the first run of the lab saved is from 5.5; each saved line names its model.
OPUS = "claude-opus-5-6"
SONNET = "claude-sonnet-5-6"
HAIKU = "claude-haiku-5-5"
FULL_NAME = re.compile(r"claude-([a-z]+)-\d+(-\d+)*")


def call(prompt, system="You are a careful assistant.", model=OPUS, effort=None, timeout=900):
    if not FULL_NAME.fullmatch(model):
        raise ValueError(f"name the model with its version, not {model!r}")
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
    answered = ",".join(d.get("modelUsage", {}))
    if answered != model:
        raise RuntimeError(f"asked for {model}, answered by {answered or 'nobody knows'}")
    u = d["usage"]
    return {
        "text": d["result"],
        "model": answered,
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


def same_version(out, todo, done):
    """One file does not mix versions of a model: new answers beside saved ones of an older version need a file of their own."""
    kept = {m[1]: m[0] for r in done.values() if (m := FULL_NAME.fullmatch(r.get("model", "")))}
    for name in {j.get("model", OPUS) for j in todo}:
        m = FULL_NAME.fullmatch(name)
        if m and kept.get(m[1], name) != name:
            raise RuntimeError(f"{out.name} holds answers of {kept[m[1]]}; give those of {name} a file of their own")


def run(jobs, out, workers=6, parse=False, tries=3, quiet=False):
    """jobs: dicts with id, prompt and optionally system, model, effort, meta. Returns every result by id."""
    out = Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    done = load(out)
    todo = [j for j in jobs if j["id"] not in done]
    same_version(out, todo, done)
    t0, failed = time.time(), []

    def one(job):
        err = None
        for n in range(tries):
            try:
                r = call(job["prompt"], job.get("system", "You are a careful assistant."), job.get("model", OPUS), job.get("effort"))
                if parse:
                    r["json"] = parse_json(r["text"])
                    del r["text"]
                return {"id": job["id"], **job.get("meta", {}), **r}
            except Exception as e:  # a limit, a timeout or an answer that is no JSON: wait and ask again
                err = e
                time.sleep(20 * (n + 1))
        raise RuntimeError(f"{job['id']}: {err}")

    # One call for each long system prompt that several calls share goes ahead and fills the cache for the others.
    first, warm = {}, threading.Event()
    shared = Counter(j.get("system", "") for j in todo)
    for j in todo:
        if len(j.get("system", "")) > 20000 and shared[j["system"]] > 1:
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
