// The chat endpoint.
//
// The browser sends a question and nothing else. This Worker holds the API key,
// reads the vault from the published site, finds the notes that fit, and streams
// the model's answer back as plain text.
//
// The browser deliberately does not supply the notes. If it did, anyone could
// post half a megabyte of their own text and have it billed to this key.
//
// What is left in this file is the request itself: who may call, how often,
// what a valid question looks like, in which order the steps run, and which
// status code a failure becomes. Each step lives next door.

import { buildPrompt, openPrompt, wanted } from "./context.js"
import { noAnswer, pickProvider } from "./providers.js"
import { createRateLimiter } from "./rate-limit.js"
import { messageText, rewrite } from "./rewrite.js"
import { rank } from "./search.js"
import { asksForSources, languageOf, meansSources, sourcesReply, withoutSourceReplies } from "./sources.js"
import { answerStream, watchForOpen } from "./stream.js"
import { copyIndex, createIndexReader, publishedSite } from "./vault.js"
import { embedQuery, readVectors, updateVectors, vectorState, vectorsFor } from "./vectors.js"

// Caps. A chat bubble question is a sentence, and the history only exists so
// follow-ups make sense, so both can be small without anyone noticing.
const MAX_QUESTION = 1000
const MAX_HISTORY = 8
const MAX_HISTORY_CHARS = 6000
const MAX_MESSAGE_CHARS = 2000
const MAX_LINKED_CHARS = 20_000
const MAX_PAGE_URL = 200

// Requests one address may make per window, and how long the window is.
//
// Six, down from twelve. Flash Lite's free tier allows about fifteen a minute
// and 500 a day, so this is not really protecting the per-minute limit; it is
// protecting the daily one from a single visitor.
//
// Six a minute is still 360 an hour, so one determined address could spend the
// day's 500 in under two hours. A daily counter in Workers KV is the answer if
// that ever happens; the free allowance of 1,000 writes a day covers it.
const RATE_LIMIT = 6
const RATE_WINDOW_MS = 60_000

// How long the vault and its vectors are reused before checking for newer ones.
// Notes change daily, the Worker does not, so this is what keeps the two in step
// without ever redeploying this file.
const TTL_MS = 5 * 60_000

// How long the steps before the answer may take. Each only makes the search
// better, so a slow one is left behind and the search goes on without it.
const REWRITE_MS = 6000
const EMBED_MS = 3000
const VECTORS_MS = 3000

const rateLimited = createRateLimiter({ limit: RATE_LIMIT, windowMs: RATE_WINDOW_MS })
const loadIndex = createIndexReader({ ttlMs: TTL_MS })

const cors = (origin) => ({
  "access-control-allow-origin": origin,
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
  "access-control-max-age": "86400",
  vary: "origin",
})

const reply = (body, origin) =>
  new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      ...cors(origin),
    },
  })

const fail = (status, message, origin) =>
  new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json", ...cors(origin) },
  })

// Everything the browser is allowed to say, and nothing it is not. Throws with
// a sentence the reader can act on, which becomes a 400.
export function readRequest(body) {
  const question = typeof body.question === "string" ? body.question.trim() : ""
  if (!question) throw new Error("Ask a question first.")
  if (question.length > MAX_QUESTION) throw new Error("That question is too long.")

  const history = Array.isArray(body.history) ? body.history.slice(-MAX_HISTORY) : []
  const said = history.flatMap((message) => {
    if (typeof message?.text !== "string") return []
    if (message.role !== "assistant") return [{ role: "user", text: message.text.slice(0, MAX_MESSAGE_CHARS) }]
    // The notes an answer named, taken before it is cut short: its sources are asked for by them.
    const links = [...message.text.slice(0, MAX_LINKED_CHARS).matchAll(/\]\(([a-z0-9][a-z0-9\-/]*)\)/g)].map((m) => m[1])
    return [{ role: "assistant", text: message.text.slice(0, MAX_MESSAGE_CHARS), links }]
  })
  // The newest turns are the ones a follow-up is about, so the oldest go first.
  const clean = []
  let chars = 0
  for (const message of withoutSourceReplies(said).reverse()) {
    chars += message.text.length
    if (chars > MAX_HISTORY_CHARS) break
    clean.unshift(message)
  }

  const pageUrl = typeof body.pageUrl === "string" ? body.pageUrl.slice(0, MAX_PAGE_URL) : null
  return { question, history: clean, pageUrl }
}

// Whether this request may be answered at all. Returns a Response to send back
// instead, or null to carry on.
function reject(request, allowed, echo) {
  const origin = request.headers.get("origin")

  if (request.method !== "POST") return fail(405, "POST a question.", echo)
  if (allowed !== "*" && origin && origin !== allowed) return fail(403, "Not allowed from here.", echo)

  const ip = request.headers.get("cf-connecting-ip") ?? "unknown"
  if (rateLimited(ip)) return fail(429, "Too many questions just now. Give it a minute.", echo)

  return null
}

// The outcome of a step, or null if it fails or takes too long. What went wrong
// is in the log.
async function within(ms, name, step, log) {
  let timer
  const late = new Promise((_, no) => {
    timer = setTimeout(() => no(new Error(`nothing after ${ms} ms`)), ms)
  })
  try {
    return await Promise.race([step(), late])
  } catch (error) {
    log[name] = String(error?.message ?? error).slice(0, 200)
    return null
  } finally {
    clearTimeout(timer)
  }
}

// The stored vectors with where each belongs in the index. Matching the two
// takes a moment, so it is done once for each pair.
let matched = { at: 0, index: null, vectors: null }

async function loadVectors(env, index, log) {
  if (matched.index === index && Date.now() - matched.at < TTL_MS) return matched.vectors
  const buffer = await within(VECTORS_MS, "vectors", () => readVectors(env), log)
  let vectors = null
  try {
    vectors = vectorsFor(index, buffer, env.EMBED_MODEL)
  } catch (error) {
    log.vectors = error.message
  }
  if (vectors) matched = { at: Date.now(), index, vectors }
  return vectors
}

// The notes for a message, best first, and whether it only asks for the sources
// of the answer before. Every step here may fail, and what is left still ranks:
// without the rewrite by the message alone, without vectors by the words of the
// notes and of their written questions.
export async function search(env, index, asked, log = {}) {
  const pageTitle = index.notes.find((n) => n.url === asked.pageUrl)?.title ?? null
  const about = { question: asked.question, history: asked.history, pageTitle }
  const [rewritten, vectors] = await Promise.all([
    within(REWRITE_MS, "rewrite", () => rewrite(env, about), log),
    loadVectors(env, index, log),
  ])
  if (rewritten?.sources && meansSources(asked.question, asked.history)) return { ranking: [], wantsSources: true }
  const texts = [messageText(about), ...(rewritten?.texts ?? [])].filter(Boolean)
  const query = vectors ? await within(EMBED_MS, "embedding", () => embedQuery(env, texts), log) : null
  log.search = `${rewritten ? "rewritten" : "as written"}, ${query ? "vectors" : "words"}`
  return { ranking: rank(index, { texts, query, vectors }), wantsSources: false }
}

// The answer as it comes in, over one call of the model or two. The second is
// made when the first asks to open notes, and the reader never sees that it did.
export async function* answer(provider, env, index, prompt, history, stats) {
  const call = (p) => watchForOpen(provider.stream({ ...p, question: p.question + p.after, history }, env, stats))
  const ask = yield* call(prompt)
  if (ask === null) return

  const opened = wanted(index, prompt, ask)
  stats.opened = opened.map((i) => index.notes[i].title)
  stats.requests = stats.attempts ?? 1
  const second = openPrompt(index, prompt, opened)
  stats.secondChars = second.system.length + second.context.length
  yield* call(second)
}

export default {
  // Once a minute, see wrangler.toml. Makes the vectors of what is new on the
  // site, a few at a time.
  async scheduled(event, env) {
    const steps = {
      vectors: () => updateVectors(env, publishedSite(env)),
      copy: () => copyIndex(env),
    }
    for (const [name, step] of Object.entries(steps)) {
      try {
        const done = await step()
        if (done && (done.made !== 0 || done.failed)) console.log(JSON.stringify({ [name]: done }))
      } catch (error) {
        console.log(JSON.stringify({ [name]: { failed: error.message } }))
      }
    }
  },

  async fetch(request, env) {
    const allowed = env.ALLOWED_ORIGIN || "*"
    const echo = allowed === "*" ? "*" : allowed

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(echo) })

    // For the owner: how many of the vectors are made.
    if (request.method === "GET" && new URL(request.url).pathname === "/status") {
      return Response.json((await vectorState(env).catch(() => null)) ?? { have: 0, want: null })
    }

    const refused = reject(request, allowed, echo)
    if (refused) return refused

    let asked
    try {
      asked = readRequest(await request.json())
    } catch (error) {
      return fail(400, error.message, echo)
    }

    let index
    try {
      index = await loadIndex(env)
    } catch (error) {
      return fail(502, `Could not read the vault: ${error.message}`, echo)
    }

    // The plain requests, "sources?" and the like, are known without a model.
    const language = asksForSources(asked.question)
    if (language) return reply(sourcesReply(index, { ...asked, language }), echo)

    const log = {}
    const { ranking, wantsSources } = await search(env, index, asked, log)
    if (wantsSources) return reply(sourcesReply(index, { ...asked, language: languageOf(asked.question) }), echo)

    const prompt = buildPrompt(index, { ...asked, ranking })
    const stats = {}
    const chunks = answer(pickProvider(env), env, index, prompt, asked.history, stats)

    // Wait for the first token before replying at all. Everything that usually
    // goes wrong, a slow model, a bad key, a rejected model id, goes wrong
    // before any text exists, and holding the headers back until then means
    // those become a real status code the page can treat as a failure. Once
    // headers are sent the only way to report a problem is to write it into
    // the answer, where it reads as something the assistant said.
    let first
    try {
      first = await chunks.next()
    } catch (error) {
      return fail(502, error.message, echo)
    }

    // A valid stream carrying no text at all. Without this the reader gets an
    // empty bubble and no idea why, which looks worse than any error message.
    // A safety filter is the likeliest cause on a vault about religion.
    if (first.done) {
      console.log(`no answer, finishReason: ${stats.finishReason ?? "none given"}`)
      return fail(502, noAnswer(stats.finishReason), echo)
    }

    const body = answerStream({
      first: first.value,
      chunks,
      notes: index.notes,
      // Read with `wrangler tail`: which steps worked, what was sent, and how
      // many requests of the daily number the answer took.
      onFinish: () =>
        console.log(
          JSON.stringify({
            ...log,
            sent: prompt.sent.map((i) => index.notes[i].title),
            opened: stats.opened ?? [],
            requests: (stats.requests ?? 0) + (stats.attempts ?? 1),
            promptChars: prompt.system.length + prompt.context.length + prompt.after.length + (stats.secondChars ?? 0),
            usage: stats.usage ?? null,
          }),
        ),
    })

    return reply(body, echo)
  },
}
