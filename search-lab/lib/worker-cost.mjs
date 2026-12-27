// What the search itself costs in JavaScript, as the Worker would run it: today's and the recommended one, at the size of
// the vault and at 2,000 notes. The embedding of the message is a call to a service and is not in these times.
//
//   node lib/worker-cost.mjs       after `python lib/export.py`, which writes .cache/worker-index.json and .bin

import { readFileSync, statSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { snapshot } from "./corpus.mjs"

const LAB = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const at = (f) => join(LAB, ".cache", f)
const { buildPrompt } = await import(pathToFileURL(join(snapshot(), "worker", "context.js")).href)

const median = (f, n = 40) => {
  const t = []
  for (let i = 0; i < n; i++) {
    const s = process.cpuUsage()
    const a = performance.now()
    f(i)
    t.push(performance.now() - a)
    void s
  }
  return { first: +t[0].toFixed(1), median: +t.sort((a, b) => a - b)[n >> 1].toFixed(1) }
}

const questions = JSON.parse(readFileSync(join(LAB, "data", "questions.json"), "utf8")).filter((q) => q.use === "chat").slice(0, 40)
const raw = readFileSync(at("corpus.json"), "utf8")
const full = JSON.parse(raw)
// The live corpus file carries eight fields of a note.
const live = JSON.stringify({ notes: full.notes.map(({ title, url, section, kind, status, tags, excerpt, text }) => ({ title, url, section, kind, status, tags, excerpt, text })) })

// The recommended score over an exported index
function search(ix, vec, q, words) {
  const { notes, owner, questionOwner, dims, postings } = ix
  const p = new Float32Array(notes).fill(-1e9)
  const w = new Float32Array(notes).fill(-1e9)
  const split = owner.length
  for (let i = 0, o = 0; i < split + questionOwner.length; i++) {
    let s = 0
    for (let d = 0; d < dims; d++, o++) s += vec[o] * q[d]
    if (i < split) {
      if (s > p[owner[i]]) p[owner[i]] = s
    } else if (s > w[questionOwner[i - split]]) w[questionOwner[i - split]] = s
  }
  const b = new Float32Array(notes)
  for (const t of words) for (const [n, v] of postings[t] ?? []) b[n] += v
  const z = (x) => {
    let m = 0
    for (const v of x) m += v
    m /= x.length
    let sd = 0
    for (const v of x) sd += (v - m) ** 2
    sd = Math.sqrt(sd / x.length) + 1e-9
    return x.map((v) => (v - m) / sd)
  }
  const [a, c, e] = [z(p), z(w), z(b)]
  return [...a.keys()].map((i) => [i, a[i] + c[i] + 0.4 * e[i]]).sort((x, y) => y[1] - x[1]).slice(0, 20)
}

const ixRaw = readFileSync(at("worker-index.json"), "utf8")
const ix = JSON.parse(ixRaw)
const bin = readFileSync(at("worker-index.bin"))
const vec = new Int8Array(bin.buffer, bin.byteOffset, bin.length)
const q = Int8Array.from({ length: ix.dims }, () => Math.random() * 60 - 30)
const words = Object.keys(ix.postings).filter((_, i) => i % 997 === 0).slice(0, 10)

const grow = (k) => {
  const n = ix.notes
  const reps = Math.ceil((n * k) / n)
  const cut = Math.round(n * k)
  const own = []
  const qown = []
  const parts = []
  const qparts = []
  const split = ix.owner.length
  for (let r = 0; r < reps; r++) {
    ix.owner.forEach((o, i) => o + r * n < cut && (own.push(o + r * n), parts.push(vec.subarray(i * ix.dims, (i + 1) * ix.dims))))
    ix.questionOwner.forEach((o, i) => o + r * n < cut && (qown.push(o + r * n), qparts.push(vec.subarray((split + i) * ix.dims, (split + i + 1) * ix.dims))))
  }
  const v = new Int8Array((own.length + qown.length) * ix.dims)
  ;[...parts, ...qparts].forEach((x, i) => v.set(x, i * ix.dims))
  return [{ ...ix, notes: cut, owner: own, questionOwner: qown }, v]
}

const row = (name, x) => console.log(name.padEnd(58), JSON.stringify(x))
const k = 2000 / full.notes.length
const big = { notes: Array.from({ length: 2000 }, (_, i) => ({ ...full.notes[i % full.notes.length], title: full.notes[i % full.notes.length].title + (i >= full.notes.length ? ` ${i}` : "") })) }
const ask = (c) => (i) => buildPrompt(c, { question: questions[i].q, pageUrl: questions[i].page, history: questions[i].history })
row("today: reading the corpus file (once in ten minutes), ms", median(() => JSON.parse(live), 9))
row("today: choosing and building the prompt, ms", median(ask(full)))
row("today: at 2,000 notes, ms", median(ask(big)))
row("new: reading the index without the vectors, ms", median(() => JSON.parse(ixRaw), 9))
row("new: scoring every note, ms", median(() => search(ix, vec, q, words)))
const [bx, bv] = grow(k)
row("new: at 2,000 notes, ms", median(() => search(bx, bv, q, words)))
row("corpus file today, MB (gzip)", [+(live.length / 1e6).toFixed(2), +(gzipSync(live).length / 1e6).toFixed(2)])
row("index file: words and owners, MB (gzip)", [+(ixRaw.length / 1e6).toFixed(2), +(gzipSync(ixRaw).length / 1e6).toFixed(2)])
row("index file: vectors, MB", +(statSync(at("worker-index.bin")).size / 1e6).toFixed(2))
row("index at 2,000 notes: vectors, MB", +(bv.length / 1e6).toFixed(2))
const c = questions.map((_, i) => ask(big)(i)).map((p) => p.system.length + p.context.length + p.question.length)
row("today at 2,000 notes: prompt, tokens", Math.round(c.reduce((a, b) => a + b) / c.length / 4.24))
