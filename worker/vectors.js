// The vectors: made by Workers AI, kept in Workers KV.
//
// The site's build has no key for a model, so the Worker makes the vectors itself. Once a minute it compares the list of
// passages that the site publishes with the vectors it has, and makes those that are missing, some at a time. Each vector
// is kept under a hash of its text, so a note that changed costs only its changed passages, and a note that was only moved
// about in the index costs nothing. Nobody has to start this, and no key leaves Cloudflare.

import { pack, unpack } from "./pack.js"
import { queryBytes, storedBytes } from "./search.js"

const KEY = "vectors"

// How many numbers of a vector are kept, from the front. The model is trained so that these carry most of it. With 256 of
// its 1,024 the best note is among the first five as often as with 512, on the held-out questions and on the others, for
// half the room and half the time. With 128 it is not. `node search-lab/worker.mjs` measures it.
export const DIMS = 256

// Workers AI takes at most 32 texts in a call.
const BATCH = 32

// Texts for each run of the timer. Reading a vector out of the service's JSON costs CPU time, of which a run on the free plan
// has about 10 ms. A changed note has some 50 passages and written questions, so it is done within two runs.
export const PER_RUN = 32

// What stands in front of a message, but not of a passage. The model was trained to be told its task this way.
const TASK = "Instruct: Given a reader's question about Christianity, retrieve notes that answer the question\nQuery:"

async function embed(env, texts) {
  const { data } = await env.AI.run(env.EMBED_MODEL, { text: texts })
  if (data?.length !== texts.length) throw new Error(`asked for ${texts.length} vectors, got ${data?.length}`)
  return data
}

function unit(vector, dims = vector.length) {
  let length = 0
  for (let d = 0; d < dims; d++) length += vector[d] ** 2
  length = Math.sqrt(length) || 1
  return Float32Array.from({ length: dims }, (_, d) => vector[d] / length)
}

// One vector for a message and all that was written from it: their mean. One for each did 1 point better in the lab and
// takes four times the CPU time.
export async function embedQuery(env, texts) {
  const mean = new Float32Array(DIMS)
  for (const vector of await embed(env, texts.map((t) => TASK + t))) {
    const whole = unit(vector)
    for (let d = 0; d < DIMS; d++) mean[d] += whole[d]
  }
  return queryBytes(mean)
}

// Two halves of a hash as one number that a Map can hold. 53 bits of it are kept.
const joined = (key, row) => key[2 * row] * 0x200000 + (key[2 * row + 1] >>> 11)

// Where each row of `wanted` stands in the stored vectors, or -1.
function match(wanted, stored) {
  const at = new Map()
  if (stored) for (let row = 0; row < stored.length / 2; row++) at.set(joined(stored, row), row)
  const rows = new Int32Array(wanted.length / 2)
  for (let row = 0; row < rows.length; row++) rows[row] = at.get(joined(wanted, row)) ?? -1
  return rows
}

// The stored vectors as the search wants them: which stored vector belongs to which row of the index. Null if there are none
// or if another model made them.
export function vectorsFor(index, buffer, model) {
  if (!buffer) return null
  const stored = unpack(buffer)
  if (stored.header.model !== model || stored.header.dims !== DIMS) return null
  return { rows: match(index.rowKey, stored.key), vector: stored.vector }
}

export const readVectors = (env) => env.VECTORS.get(KEY, { type: "arrayBuffer", cacheTtl: 300 })

// How far the vectors are, without reading them.
export async function vectorState(env) {
  const { value, metadata } = await env.VECTORS.getWithMetadata(KEY, { type: "stream", cacheTtl: 30 })
  await value?.cancel()
  return metadata ?? null
}

// One run of the timer. Gives what it did, for the log.
//
//   site.version()   the id of the list of passages that the site publishes now
//   site.passages()  the list itself, as a buffer
export async function updateVectors(env, site) {
  const [version, state] = await Promise.all([site.version(), vectorState(env)])
  if (state?.passages === version && state.model === env.EMBED_MODEL && state.have === state.want) return { have: state.have, want: state.want, made: 0 }

  const list = unpack(await site.passages())
  // A cache on the way can hand out the older of the two files for some minutes. The next run sees to it.
  if (list.header.id !== version) return { waiting: "the list of passages is older than its version file" }

  const buffer = await env.VECTORS.get(KEY, { type: "arrayBuffer", cacheTtl: 30 })
  let stored = buffer ? unpack(buffer) : null
  if (stored?.header.model !== env.EMBED_MODEL || stored?.header.dims !== DIMS) stored = null

  const rows = match(list.key, stored?.key)
  const missing = []
  const used = new Uint8Array(stored ? stored.key.length / 2 : 0)
  for (let row = 0; row < rows.length; row++) {
    if (rows[row] >= 0) used[rows[row]] = 1
    else missing.push(row)
  }
  const have = rows.length - missing.length

  // Begin anywhere, so that a text the service refuses cannot hold up the others for good.
  const start = Math.floor(Math.random() * missing.length)
  const next = [...missing.slice(start), ...missing.slice(0, start)].slice(0, PER_RUN)

  const decoder = new TextDecoder()
  const made = []
  let failed = null
  for (let from = 0; from < next.length; from += BATCH) {
    const part = next.slice(from, from + BATCH)
    try {
      const vectors = await embed(env, part.map((row) => decoder.decode(list.text.subarray(list.textStart[row], list.textStart[row + 1]))))
      part.forEach((row, i) => made.push([row, storedBytes(unit(vectors[i], DIMS))]))
    } catch (error) {
      // What came before is kept, and the next run goes on from there.
      failed = error.message
      break
    }
  }

  // Vectors of passages that are gone are left out, so the store does not grow with every edit. The others are copied in
  // stretches as long as they come: one by one takes a fifth of the CPU time that a run has.
  const count = have + made.length
  const key = new Uint32Array(2 * count)
  const vector = new Int8Array(DIMS * count)
  let at = 0
  for (let from = 0, to; from < used.length; from = to + 1) {
    for (to = from; used[to]; ) to++
    key.set(stored.key.subarray(2 * from, 2 * to), 2 * at)
    vector.set(stored.vector.subarray(DIMS * from, DIMS * to), DIMS * at)
    at += to - from
  }
  for (const [row, values] of made) {
    key.set(list.key.subarray(2 * row, 2 * row + 2), 2 * at)
    vector.set(values, DIMS * at++)
  }

  const metadata = { passages: version, model: env.EMBED_MODEL, have: count, want: rows.length }
  if (made.length || !failed) {
    await env.VECTORS.put(KEY, pack({ model: env.EMBED_MODEL, dims: DIMS }, { key, vector }), { metadata })
  }
  return { have: count, want: metadata.want, made: made.length, ...(failed ? { failed } : {}) }
}
