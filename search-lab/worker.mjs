// The live chat's own code on the lab's questions. Everything else in the lab measures a Python version of the search; this
// runs what is in ../worker, over the pinned vault, so that a change there can be checked before it is deployed.
//
//   node worker.mjs                        the search, with the saved rewrites and the open embedding model on this PC. Calls
//                                          no service. The first run makes the vectors (Python, see README.md)
//   node worker.mjs --rewrites <file>      the same with other rewrites, a file in data/llm/
//   node worker.mjs rewrite                the search with the live rewriting and embedding models on Cloudflare
//   node worker.mjs rewrite --model <id>   the same with another rewriting model
//   node worker.mjs gemini                 the held-out questions through Gemini, as the live chat would answer them. Needs
//                                          GEMINI_API_KEY. Stops at the daily limit; run it again the next day to go on
//   ... --limit 20                         only the first questions
//
// "rewrite" and "gemini" reach Workers AI through wrangler, with the login of `wrangler login`. No key is read or kept here.
// What they get is saved in .cache/live/, one line for each question, and is not asked for again.

import { execFileSync } from "node:child_process"
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { parseArgs } from "node:util"

import { chatIndex } from "../site/lib/chat-index.mjs"
import { readVault } from "../site/lib/content.mjs"
import { linkNotes } from "../site/lib/notes.mjs"
import { buildPrompt, resolveLinks } from "../worker/context.js"
import { answer, readRequest, search } from "../worker/index.js"
import { TOO_BUSY, pickProvider } from "../worker/providers.js"
import { readRewrite } from "../worker/rewrite.js"
import { rank } from "../worker/search.js"
import { openIndex } from "../worker/vault.js"
import { embedQuery, updateVectors, vectorsFor } from "../worker/vectors.js"
import { snapshot } from "./lib/corpus.mjs"

const LAB = dirname(fileURLToPath(import.meta.url))
const CACHE = join(LAB, ".cache")
const LIVE = join(CACHE, "live")
const read = (...path) => JSON.parse(readFileSync(join(LAB, ...path), "utf8"))
const lines = (file) => (existsSync(file) ? readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [])

const { positionals, values: flags } = parseArgs({
  allowPositionals: true,
  options: { rewrites: { type: "string", default: "search-rewrite-claude-haiku-5-5.jsonl" }, model: { type: "string" }, limit: { type: "string" } },
})
// The settings that go live, read from the file that sets them.
const settings = Object.fromEntries([...readFileSync(join(LAB, "../worker/wrangler.toml"), "utf8").matchAll(/^([A-Z_]+) = "(.*)"/gm)].map((m) => [m[1], m[2]]))
if (flags.model) settings.REWRITE_MODEL = flags.model

// The pinned vault, indexed by the site's code as the build does it.
const { notes } = await readVault(join(snapshot(), "Theology"), () => {})
linkNotes(notes, { rootPrefix: "", warn: () => {} })
const files = chatIndex(notes, new Map(Object.entries(read("data", "labels.json"))))
let index = openIndex(files.index.buffer)
const title = (i) => index.notes[i].title

const grades = read("data", "judgements.json")
const questions = [...read("data", "questions.json"), ...read("data", "followups.json")].filter((q) => q.use !== "debate")
const covered = (q) => Object.values(grades[q.id] ?? {}).some((g) => g >= 2)
const sets = {
  "held out": questions.filter((q) => q.use === "chat" && q.split === "test"),
  "German, held out": questions.filter((q) => q.use === "chat-de" && q.split === "test"),
}
// The settings were chosen on these, so they say less. Only the runs that call no service use them.
if (!positionals.length) sets.development = questions.filter((q) => q.split === "dev")
if (flags.limit) for (const k in sets) sets[k] = sets[k].slice(0, Number(flags.limit))

// A store as Workers KV gives it, in memory.
const store = () => {
  const kept = new Map()
  return {
    get: async (key) => kept.get(key)?.value ?? null,
    getWithMetadata: async (key) => ({ value: null, metadata: kept.get(key)?.metadata ?? null }),
    put: async (key, value, { metadata } = {}) => void kept.set(key, { value: value.buffer ?? value, metadata }),
  }
}

// The vectors of all passages, made by the code of the timer from whatever env.AI is.
async function fill(env) {
  const site = { version: async () => JSON.parse(files.version).passages, passages: async () => files.passages.buffer }
  for (;;) {
    const done = await updateVectors(env, site)
    if (done.failed) throw new Error(done.failed)
    if (done.have === done.want) return done
    if (process.stdout.isTTY) process.stdout.write(`\rvectors ${done.have} of ${done.want}`)
  }
}

const asked = (q) => readRequest({ question: q.q, history: q.history.map((m) => ({ ...m, text: resolveLinks(m.text, index.notes) })), pageUrl: q.page })

function report(name, list, ranked) {
  const all = list.filter((q) => covered(q) && ranked.has(q.id))
  const best = (q) => Math.max(...Object.values(grades[q.id]))
  const within = (k) => all.filter((q) => ranked.get(q.id).slice(0, k).some((i) => grades[q.id][title(i)] === best(q))).length
  const chars = list.filter((q) => ranked.has(q.id)).map((q) => {
    const p = buildPrompt(index, { ...asked(q), ranking: ranked.get(q.id) })
    return p.system.length + p.context.length + p.question.length + p.after.length
  })
  const mean = chars.reduce((a, b) => a + b, 0) / chars.length
  console.log(
    `${name}: the best note is in the first five for ${within(5)} of ${all.length} (${((100 * within(5)) / all.length).toFixed(1)}%), ` +
      `in the first eight for ${within(8)}. Prompt of the first call: ${Math.round(mean)} characters`,
  )
}

// Search with models of this PC

function localModels(rewrites) {
  // Every text that needs a vector, handed to Python once.
  const texts = new Set()
  const saved = new Map(rewrites.map((r) => [r.id, readRewrite(JSON.stringify(r.json))]))
  let recording = true
  let vectors = null
  let order = null
  const env = {
    ...settings,
    VECTORS: store(),
    AI: {
      now: null,
      run: async (model, input) => {
        if (model === settings.REWRITE_MODEL) {
          const made = saved.get(env.AI.now)
          if (!made) throw new Error("no saved rewrite")
          const [question, queries, answer] = made.texts
          return { response: JSON.stringify({ question, queries: queries.split("\n"), answer, sources: made.sources }) }
        }
        if (recording) input.text.forEach((t) => texts.add(t))
        return { data: input.text.map((t) => (recording ? new Array(1024).fill(0.03) : vectors.subarray(1024 * order.get(t), 1024 * order.get(t) + 1024))) }
      },
    },
  }
  return {
    env,
    async load(run) {
      await run()
      const list = [...texts].sort() // in one order, so that Python knows them again
      writeFileSync(join(CACHE, "worker-texts.json"), JSON.stringify(list))
      const python = [join(LAB, ".venv", "Scripts", "python.exe"), join(LAB, ".venv", "bin", "python")].find(existsSync)
      execFileSync(python, ["-X", "utf8", "lib/workervectors.py"], { cwd: LAB, stdio: ["ignore", "ignore", "inherit"] })
      const raw = readFileSync(join(CACHE, "worker-vectors.bin"))
      vectors = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4)
      order = new Map(list.map((t, i) => [t, i]))
      recording = false
      env.VECTORS = store()
      // The Worker holds on to the vectors that it matched to an index, and those of the recording are blanks.
      index = openIndex(files.index.buffer)
    },
  }
}

async function rankAll(env, before = () => {}) {
  const ranked = new Map()
  const logs = []
  for (const q of Object.values(sets).flat()) {
    before(q)
    const log = {}
    const { ranking, wantsSources } = await search(env, index, asked(q), log)
    ranked.set(q.id, ranking)
    // None of the questions asks for nothing but sources, so to take one for that is a miss.
    if (wantsSources) log.search = "taken for a request for sources"
    logs.push(log)
  }
  const kinds = Object.entries(Object.groupBy(logs, (l) => l.search)).map(([k, l]) => `${k} ${l.length}`)
  console.log(`searched: ${kinds.join("; ")}`)
  const faults = logs.flatMap((l) => ["rewrite", "vectors", "embedding"].filter((k) => l[k]).map((k) => `${k}: ${l[k]}`))
  if (faults.length) console.log(`  ${faults.length} steps failed, such as ${faults[0]}`)
  return ranked
}

const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1]
const time = async (n, f) => {
  const all = []
  for (let i = 0; i < n; i++) {
    const start = performance.now()
    await f(i)
    all.push(performance.now() - start)
  }
  return `${median(all).toFixed(1)} ms (first ${all[0].toFixed(1)})`
}

async function local() {
  const rewrites = lines(join(LAB, "data", "llm", flags.rewrites))
  const { env, load } = localModels(rewrites)
  const every = (q) => (env.AI.now = q.id)
  await load(async () => {
    await fill(env)
    await rankAll(env, every)
  })
  const { want } = await fill(env)
  console.log(`${notes.length} notes, ${want} vectors, rewrites from ${flags.rewrites}`)
  const ranked = await rankAll(env, every)
  for (const [name, list] of Object.entries(sets)) report(name, list, ranked)

  const stored = await env.VECTORS.get("vectors")
  const q = sets["held out"][0]
  every(q)
  const texts = [q.q, "one two three", "four five six", "seven eight nine"]
  const some = await embedQuery({ ...env, AI: { run: async () => ({ data: texts.map(() => Array.from({ length: 1024 }, () => Math.random() - 0.5)) }) } }, texts)
  const vectors = vectorsFor(index, stored, settings.EMBED_MODEL)
  const words = rewrites.slice(0, 50).map((r) => [r.json.question, r.json.queries.join("\n"), r.json.answer])
  console.log(`one search: ${await time(50, (i) => rank(index, { texts: [q.q, ...words[i]], query: some, vectors }))}`)
  console.log(`the same without vectors: ${await time(50, (i) => rank(index, { texts: [q.q, ...words[i]] }))}`)
  console.log(`reading the index: ${await time(20, () => openIndex(files.index.buffer))}`)
  console.log(`matching the vectors to it: ${await time(20, () => vectorsFor(index, stored, settings.EMBED_MODEL))}`)
  console.log(`the prompt: ${await time(50, (i) => buildPrompt(index, { ...asked(sets["held out"][i % sets["held out"].length]), ranking: ranked.get(sets["held out"][i % sets["held out"].length].id) }))}`)
}

// Search and answers with the live models

async function cloudflare() {
  const root = process.platform === "win32" ? "npm.cmd" : "npm"
  const globals = execFileSync(root, ["root", "-g"], { encoding: "utf8", shell: process.platform === "win32" }).trim()
  let wrangler
  try {
    wrangler = createRequire(join(globals, "x.js")).resolve("wrangler")
  } catch {
    throw new Error("wrangler is not installed. Run: npm install -g wrangler")
  }
  const { getPlatformProxy } = await import(pathToFileURL(wrangler).href)
  const proxy = await getPlatformProxy({ configPath: join(LAB, "../worker/wrangler.toml"), persist: false })
  // Every answer of Cloudflare is kept, so a second run costs nothing.
  mkdirSync(LIVE, { recursive: true })
  const file = join(LIVE, "workers-ai.jsonl")
  const kept = new Map(lines(file).map((l) => [l.key, l.reply]))
  const env = { ...settings, VECTORS: store() }
  env.AI = {
    run: async (model, input) => {
      const key = JSON.stringify([model, input])
      if (!kept.has(key)) {
        const reply = await proxy.env.AI.run(model, input)
        const small = reply.data ? { data: reply.data.map((v) => v.slice(0, 1024).map((x) => Number(x.toPrecision(5)))) } : reply
        kept.set(key, small)
        appendFileSync(file, `${JSON.stringify({ key, reply: small })}\n`)
      }
      return kept.get(key)
    },
  }
  return { env, close: () => proxy.dispose() }
}

async function rewriteLive() {
  const { env, close } = await cloudflare()
  try {
    console.log(`${(await fill(env)).want} vectors by ${settings.EMBED_MODEL}, rewrites by ${settings.REWRITE_MODEL}`)
    const ranked = await rankAll(env)
    for (const [name, list] of Object.entries(sets)) report(name, list, ranked)
  } finally {
    await close()
  }
}

async function geminiLive() {
  if (!process.env.GEMINI_API_KEY) throw new Error("set GEMINI_API_KEY first")
  const { env, close } = await cloudflare()
  env.GEMINI_API_KEY = process.env.GEMINI_API_KEY
  const file = join(LIVE, `answers-${settings.MODEL}.jsonl`)
  const done = new Set(lines(file).map((l) => l.id))
  const all = [...sets["held out"], ...sets["German, held out"]]
  // A free account allows some 15 requests a minute, and a question takes one or two.
  const pause = () => new Promise((r) => setTimeout(r, 9000))
  let stopped = null
  let busy = 0
  try {
    await fill(env)
    for (const q of all.filter((q) => !done.has(q.id))) {
      const stats = {}
      const log = {}
      const about = asked(q)
      const prompt = buildPrompt(index, { ...about, ranking: (await search(env, index, about, log)).ranking })
      let text = ""
      try {
        for await (const chunk of answer(pickProvider(env), env, index, prompt, about.history, stats)) text += chunk
        busy = 0
      } catch (error) {
        // One refusal may be the limit of the minute. Three in a row, a minute apart, are the limit of the day.
        if (error.message !== TOO_BUSY) {
          console.log(`${q.id}: ${error.message}`)
        } else if (++busy === 3) {
          stopped = "the daily limit is reached"
          break
        } else await new Promise((r) => setTimeout(r, 60_000))
        continue
      }
      const requests = (stats.requests ?? 0) + (stats.attempts ?? 1)
      appendFileSync(file, `${JSON.stringify({ id: q.id, q: q.q, sent: prompt.sent.map(title), opened: stats.opened ?? null, requests, usage: stats.usage ?? null, ...log, text })}\n`)
      done.add(q.id)
      process.stdout.write(`\r${done.size} of ${all.length} answered`)
      await pause()
    }
  } finally {
    await close()
  }
  const got = lines(file).filter((l) => all.some((q) => q.id === l.id))
  const share = (list, of) => `${list.length} of ${of.length}`
  const byId = new Map(all.map((q) => [q.id, q]))
  const hold = got.filter((l) => covered(byId.get(l.id)))
  const none = (l) => /does not have a note on that/i.test(l.text)
  console.log(`\n${stopped ? `Stopped: ${stopped}. Run it again tomorrow to go on.` : got.length === all.length ? "All answered." : "Some questions failed. Run it again."}`)
  console.log(`requests for a question: ${(got.reduce((s, l) => s + l.requests, 0) / got.length || 0).toFixed(2)}, opened a note: ${share(got.filter((l) => l.opened), got)}`)
  console.log(`covered questions answered with a note that fits: ${share(hold.filter((l) => !none(l) && Object.entries(grades[l.id]).some(([t, g]) => g >= 2 && l.text.includes(`[[${t}]]`))), hold)}`)
  console.log(`not covered, and it says so: ${share(got.filter((l) => !covered(byId.get(l.id)) && none(l)), got.filter((l) => !covered(byId.get(l.id))))}`)
  console.log(`a line "OPEN:" that reached the reader: ${got.filter((l) => /^\W*open:/im.test(l.text)).length}`)
  console.log(`the answers are in ${file}`)
}

const run = { undefined: local, rewrite: rewriteLive, gemini: geminiLive }[positionals[0]]
if (!run) throw new Error(`no command "${positionals[0]}"`)
await run()
