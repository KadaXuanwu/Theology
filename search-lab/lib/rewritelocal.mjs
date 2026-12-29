// The live Worker's rewriting step by an open model on this PC, to choose the model that Cloudflare runs. Start a server that
// speaks the OpenAI form first, such as llama-server of llama.cpp, then:
//
//   node lib/rewritelocal.mjs <name> [http://localhost:8080]     writes data/llm/search-rewrite-<name>.jsonl
//   node worker.mjs --rewrites search-rewrite-<name>.jsonl       what the search finds with them

import { appendFileSync, existsSync, readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { readRewrite, rewriteMessages } from "../../worker/rewrite.js"

const LAB = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const [name, server = "http://localhost:8080"] = process.argv.slice(2)
const read = (f) => JSON.parse(readFileSync(join(LAB, "data", f), "utf8"))
const out = join(LAB, "data", "llm", `search-rewrite-${name}.jsonl`)
const done = new Set(existsSync(out) ? readFileSync(out, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).id) : [])
const titles = new Map(JSON.parse(readFileSync(join(LAB, ".cache", "corpus.json"), "utf8")).notes.map((n) => [n.url, n.title]))
const todo = [...read("questions.json"), ...read("followups.json")].filter((q) => q.use !== "debate" && !done.has(q.id))

let bad = 0
const times = []
async function one(q) {
  const start = performance.now()
  const response = await fetch(`${server}/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      messages: rewriteMessages({ question: q.q, history: q.history, pageTitle: titles.get(q.page) ?? null }),
      max_tokens: 600,
      temperature: 0,
      chat_template_kwargs: { enable_thinking: false },
    }),
  })
  const reply = await response.json()
  const got = readRewrite(reply.choices?.[0]?.message?.content ?? "")
  times.push(performance.now() - start)
  if (!got) {
    bad++
    console.log(`${q.id}: no JSON of the asked form: ${JSON.stringify(reply).slice(0, 300)}`)
    return
  }
  const [question, queries, answer] = got.texts
  appendFileSync(out, `${JSON.stringify({ id: q.id, model: name, in: reply.usage?.prompt_tokens, out: reply.usage?.completion_tokens, json: { question, queries: queries.split("\n"), answer, sources: got.sources } })}\n`)
}

const next = todo.values()
await Promise.all(Array.from({ length: 4 }, async () => { for (const q of next) await one(q) }))
console.log(`${todo.length} rewritten, ${bad} unusable, ${Math.round(times.reduce((a, b) => a + b, 0) / times.length)} ms each with four at a time`)
