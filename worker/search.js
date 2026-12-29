// Finding the notes that fit a message: the search that won in search-lab/REPORT.md.
//
// A note's score is its best passage and its best written question, both by vectors, plus a little of its keyword score.
// Each part is put on its own scale first, so that none drowns the others. Without vectors the keywords rank alone.
//
// Nothing here calls a service, and the site's build uses the same words() for the index, so that a word of the message and
// a word of a note meet in the same form.

import { stem } from "./stem.js"

// Goes up when the index and the Worker have to change together, as when words() cuts words another way. A Worker that finds
// another number in the site's index goes on with the last one it can read, until it is deployed again.
export const FORM = 1

const STOP = new Set(
  ("a an the and or but if then than that this these those is are was were be been being do does did have has had i you he she it " +
    "we they what which who whom whose when where why how of in on at to for with about against between into through during before " +
    "after above below from up down out off over under again further once here there all any both each few more most other some such " +
    // From "node" on: how people ask after a note, which says nothing about the note.
    "no nor not only own same so too very can will just should now would could does me my your node nodes note notes vault page pages " +
    "talk talks mention mentions mentioned say says discuss discusses its his her their our us them him as by s t re ve ll d m don " +
    "isnt dont didnt doesnt cant im ive thats whats really actually like get got also because one").split(" "),
)

// The words of a text that a search can use, without their endings.
export const words = (text) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .split(/[^\p{L}\p{N}_]+/u)
    .filter((w) => w && !STOP.has(w))
    .map(stem)

// A word as a number, so that the index needs no list of words.
export function wordKey(word) {
  let h = 0x811c9dc5
  for (let i = 0; i < word.length; i++) h = Math.imul(h ^ word.charCodeAt(i), 0x01000193)
  return h >>> 0
}

function position(sorted, value) {
  let lo = 0
  let hi = sorted.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (sorted[mid] === value) return mid
    if (sorted[mid] < value) lo = mid + 1
    else hi = mid - 1
  }
  return -1
}

export function keywordScores(index, text) {
  const scores = new Float32Array(index.notes.length)
  for (const key of new Set(words(text).map(wordKey))) {
    const at = position(index.word, key)
    if (at < 0) continue
    for (let i = index.wordStart[at]; i < index.wordStart[at + 1]; i++) scores[index.hitNote[i]] += index.hitWeight[i]
  }
  return scores
}

// A vector as whole numbers from -127 to 127, which take a quarter of the room and multiply faster. Every stored vector is
// scaled alike, so that they stay comparable. A query may fill the whole range, since only the order of the products counts.
const STORED_SCALE = 400
export const storedBytes = (unit) => Int8Array.from(unit, (v) => Math.max(-127, Math.min(127, Math.round(v * STORED_SCALE))))
export const queryBytes = (vector) => {
  const top = vector.reduce((most, v) => Math.max(most, Math.abs(v)), 0) || 1
  return Int8Array.from(vector, (v) => Math.round((v / top) * 127))
}

// The best passage and the best written question of each note. NaN where a note has none with a vector.
export function vectorScores(index, vectors, query) {
  const { rowNote, header, notes } = index
  const { rows, vector } = vectors
  const dims = query.length
  const passage = new Float32Array(notes.length).fill(NaN)
  const question = new Float32Array(notes.length).fill(NaN)
  for (let row = 0; row < rowNote.length; row++) {
    if (rows[row] < 0) continue
    const start = rows[row] * dims
    // Written out in fours of whole numbers, which runs in half the time of a plain loop. Nearly all the CPU time of a
    // question is spent here.
    let a = 0
    let b = 0
    let c = 0
    let e = 0
    for (let d = 0; d < dims; d += 4) {
      const at = start + d
      a = (a + Math.imul(vector[at], query[d])) | 0
      b = (b + Math.imul(vector[at + 1], query[d + 1])) | 0
      c = (c + Math.imul(vector[at + 2], query[d + 2])) | 0
      e = (e + Math.imul(vector[at + 3], query[d + 3])) | 0
    }
    const sum = a + b + c + e
    const best = row < header.passages ? passage : question
    const note = rowNote[row]
    if (!(best[note] >= sum)) best[note] = sum
  }
  return { passage, question }
}

const known = (score) => score === score // NaN is the one value that is not itself

// Mean 0 and spread 1 over the notes that have a score.
function onOneScale(scores) {
  let n = 0
  let mean = 0
  for (const s of scores) if (known(s)) (mean += s), n++
  mean /= n || 1
  let spread = 0
  for (const s of scores) if (known(s)) spread += (s - mean) ** 2
  spread = Math.sqrt(spread / (n || 1)) + 1e-9
  return scores.map((s) => (s - mean) / spread)
}

function keywords(index, texts) {
  const total = new Float32Array(index.notes.length)
  for (const text of texts) onOneScale(keywordScores(index, text)).forEach((s, i) => (total[i] += s))
  return total
}

// Below this share of notes with vectors, a comparison by vectors would mostly say which notes have some. It is so for the
// first hours after the first deploy, while the Worker makes them.
const ENOUGH = 0.9

// The notes, best first, as positions in index.notes.
//
//   texts    the message with what it refers to, and after it what the rewriting model wrote, if it answered
//   query    the mean of their vectors, or null
//   vectors  the vectors of the notes, or null
export function rank(index, { texts, query = null, vectors = null }) {
  const [message, ...rewritten] = texts
  const near = query && vectors ? vectorScores(index, vectors, query) : null
  const best = (total) => Array.from(total.keys()).sort((a, b) => total[b] - total[a] || a - b)
  if (near && near.passage.filter(known).length >= ENOUGH * index.notes.length) {
    const passage = onOneScale(near.passage)
    const question = onOneScale(near.question)
    const lists = rewritten.length ? [message, rewritten.join(" ")] : [message]
    const weight = 0.4 / texts.length
    const top = passage.reduce((best, s) => (s > best ? s : best), 0)
    // A note that is so new that it has no vectors yet stands by its words, and one without written questions by its text.
    const total = keywords(index, lists).map((s, i) => {
      const text = known(passage[i]) ? passage[i] : known(question[i]) ? question[i] : Math.min(top, s / lists.length)
      return text + (known(question[i]) ? question[i] : text) + weight * s
    })
    return best(total)
  }
  // With words alone, a note that shares none with the message is no find.
  const shared = keywordScores(index, texts.join(" "))
  return best(keywords(index, texts)).filter((i) => shared[i] > 0)
}
