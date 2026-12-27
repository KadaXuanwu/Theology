// Today's search, run as it is: worker/context.js of the pinned commit, with no change.
//
//   node lib/baseline.mjs           writes .cache/baseline.json for the test set
//   node lib/baseline.mjs --prompts < questions, one JSON a line   prints the prompts it would send

import { readFileSync, writeFileSync } from "node:fs"
import { join, resolve, dirname } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { snapshot } from "./corpus.mjs"

const LAB = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const { buildPrompt, selectNotes, rankingText, catalogue } = await import(pathToFileURL(join(snapshot(), "worker", "context.js")).href)
const corpus = JSON.parse(readFileSync(join(LAB, ".cache", "corpus.json"), "utf8"))
const byUrl = new Map(corpus.notes.map((n) => [n.url, n]))

if (process.argv.includes("--prompts")) {
  for (const line of readFileSync(0, "utf8").split("\n").filter(Boolean)) {
    const q = JSON.parse(line)
    console.log(JSON.stringify({ id: q.id, ...buildPrompt(corpus, { question: q.q, pageUrl: q.page, history: q.history }) }))
  }
} else {
  const questions = ["questions.json", "followups.json", "public.json"].flatMap((f) => {
    try {
      return JSON.parse(readFileSync(join(LAB, "data", f), "utf8"))
    } catch {
      return []
    }
  })
  const out = {}
  for (const q of questions) {
    const p = buildPrompt(corpus, { question: q.q, pageUrl: q.page, history: q.history })
    const deep = selectNotes(corpus.notes, rankingText(q.q, q.history), q.page, Infinity, 50)
    out[q.id] = {
      sent: p.used.map((u) => byUrl.get(u).title),
      ranked: deep.map((n) => n.title),
      chars: p.system.length + p.context.length + p.question.length + (q.history ?? []).reduce((s, m) => s + m.text.length, 0),
    }
  }
  writeFileSync(join(LAB, ".cache", "baseline.json"), JSON.stringify(out))
  const c = Object.values(out).map((o) => o.chars)
  console.log(`${c.length} questions, catalogue ${catalogue(corpus.notes).length} chars, prompt mean ${Math.round(c.reduce((a, b) => a + b) / c.length)} chars`)
}
