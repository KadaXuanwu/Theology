// What the chat Worker searches and sends, made ahead of time so that the Worker has next to nothing to work out.
//
//   chat-index.bin      every note: title, address, links, text, sources, and the index of its words
//   chat-passages.bin   the texts that need a vector, each with the hash it is known by
//   chat-version.json   the ids of both, so that the Worker can see in one small request whether anything changed
//
// The form of the two larger files is in worker/pack.js. The ranking they are made for is in worker/search.js, and why it
// is this one is in search-lab/REPORT.md.

import { createHash } from "node:crypto"

import { pack } from "../../worker/pack.js"
import { FORM, wordKey, words } from "../../worker/search.js"
import { htmlToText } from "./markdown.mjs"

// How much a word counts by where it stands, how fast more of the same word stops counting, and how far a long text is held
// against a note. Set on the lab's development questions.
const FIELDS = { title: [4, 0.3], tags: [3, 0.3], body: [1, 0.6], questions: [1, 0.6], plain: [1, 0.3] }
const SATURATION = 2

// The embedding model reads 1,024 tokens of a text in the lab. No passage of today is near that.
const PASSAGE_CHARS = 4000

// A note as the chat sends it: without the source list at its foot and without Related, which only names other notes.
export const withoutSources = (html) =>
  html.replace(/\s*<section class="footnotes"[\s\S]*?<\/section>/, "").replace(/<h1 id="related">[\s\S]*?(?=<h1[ >]|$)/, "")

export const chatText = (note) => htmlToText(withoutSources(note.html))

const hash = (...parts) => createHash("sha256").update(parts.join("\u0000")).digest()

// What a file of written questions is checked against. The text as the chat sends it, so that a mended source or a new
// entry under Related does not ask for new questions.
export const textHash = (note) => hash(chatText(note)).toString("hex").slice(0, 16)

const plain = (md) =>
  md
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]{1,3}(?=\S)|(?<=\S)[*_`]{1,3}/g, "")
    .replace(/\s+/g, " ")
    .trim()

// A note cut where its author cut it: one passage for each paragraph or bullet, with the title of the note and the heading
// it stands under in front.
export function passages(note) {
  const out = []
  let heading = ""
  let group = ""
  for (const block of note.body.replace(/^\[\^[^\]]+\]:.*$/gm, "").split(/\r?\n/)) {
    const line = block.trim()
    if (!line) continue
    const title = line.match(/^#+\s+(.*)$/)
    if (title) {
      heading = plain(title[1])
      group = ""
    } else if (/^\*\*[^*]+\*\*$/.test(line)) {
      group = plain(line)
    } else {
      const text = plain(line.replace(/^[-*]\s+|^\d+\.\s+/, ""))
      if (/^Source checks still open on this node/.test(text)) continue
      out.push(`${note.title}. ${heading}${group ? `: ${group}` : ""}. ${text}`.slice(0, PASSAGE_CHARS))
    }
  }
  return out
}

// A source as the note prints it, in the few marks that the chat's page knows: links and italics. It is made from the page's
// own html, so the chat and the page cannot differ.
export function sourceForChat(html) {
  const href = (url) => url.replace(/&amp;/g, "&").replace(/[()*<>"\s[\]]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
  return htmlToText(
    html
      // A star that belongs to the text, as in the page numbers *69 to *109 of some journals.
      .replace(/\*/g, "\\*")
      .replace(/<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_, url, label) => `[${label}](${href(url.replace(/\\\*/g, "*"))})`)
      // The marks are only marks when they touch the words.
      .replace(/<(em|i)>([\s\S]*?)<\/\1>/g, "*$2*")
      .replace(/<(strong|b)>([\s\S]*?)<\/\1>/g, "**$2**")
      .replace(/<\/?(?:sup|sub|code|span)[^>]*>/g, ""),
  )
}

const bytes = (list) => {
  const parts = list.map((t) => Buffer.from(t, "utf8"))
  const starts = new Uint32Array(parts.length + 1)
  parts.forEach((p, i) => (starts[i + 1] = starts[i] + p.length))
  return [new Uint8Array(Buffer.concat(parts)), starts]
}

// BM25 over weighted fields, worked out here to the end: what is left for the Worker is to add up the numbers of the words
// that a message holds.
function keywordIndex(docs) {
  const n = docs.length
  const weights = new Map() // word -> Map of note -> weight before saturation
  for (const [field, [weight, long]] of Object.entries(FIELDS)) {
    const counted = docs.map((d) => words(d[field]))
    const mean = counted.reduce((sum, w) => sum + w.length, 0) / n || 1
    counted.forEach((list, note) => {
      const share = weight / (1 - long + (long * list.length) / mean)
      for (const word of list) {
        const key = wordKey(word)
        if (!weights.has(key)) weights.set(key, new Map())
        weights.get(key).set(note, (weights.get(key).get(note) ?? 0) + share)
      }
    })
  }
  const word = Uint32Array.from([...weights.keys()]).sort()
  const wordStart = new Uint32Array(word.length + 1)
  const hitNote = []
  const hitWeight = []
  word.forEach((key, i) => {
    const hits = weights.get(key)
    const rare = Math.log(1 + (n - hits.size + 0.5) / (hits.size + 0.5))
    for (const [note, w] of [...hits].sort((a, b) => a[0] - b[0])) {
      hitNote.push(note)
      hitWeight.push((rare * w * (SATURATION + 1)) / (w + SATURATION))
    }
    wordStart[i + 1] = hitNote.length
  })
  return { word, wordStart, hitNote: Uint16Array.from(hitNote), hitWeight: Float32Array.from(hitWeight) }
}

// `written` maps a title to { questions, objections, plain }. A note without an entry is found by its text alone.
export function chatIndex(notes, written = new Map()) {
  const at = new Map(notes.map((n, i) => [n.title, i]))
  const asked = notes.map((n) => {
    const w = written.get(n.title)
    return w ? [...w.questions, ...w.objections, w.plain].filter(Boolean) : []
  })

  // Rows: every passage, then every written question.
  const own = notes.map(passages)
  const rows = [...own.flatMap((list, i) => list.map((t) => [i, t])), ...asked.flatMap((list, i) => list.map((t) => [i, t]))]
  const rowKey = new Uint32Array(2 * rows.length)
  rows.forEach(([, text], row) => {
    const h = hash(text)
    rowKey[2 * row] = h.readUInt32LE(0)
    rowKey[2 * row + 1] = h.readUInt32LE(4)
  })

  // Links in both directions, since a note that is linked from another belongs to it as much as one that it links.
  const near = notes.map((n) => [...new Set([...n.links, ...n.backlinks].map((l) => at.get(l.title)))].filter((i) => i !== undefined))
  const linkStart = new Uint32Array(notes.length + 1)
  near.forEach((list, i) => (linkStart[i + 1] = linkStart[i] + list.length))

  const [text, textStart] = bytes(notes.map(chatText))
  const [sources, sourcesStart] = bytes(notes.map((n) => n.footnotes.map((f) => sourceForChat(f.html)).join("\n")))
  const arrays = {
    ...keywordIndex(
      notes.map((n, i) => ({
        title: [n.title, ...[n.frontmatter.aliases ?? []].flat()].join(" "),
        tags: n.tags.join(" "),
        body: n.text,
        questions: asked[i].slice(0, -1).join(" "),
        plain: asked[i].at(-1) ?? "",
      })),
    ),
    rowKey,
    rowNote: Uint16Array.from(rows, ([i]) => i),
    link: Uint16Array.from(near.flat()),
    linkStart,
    textStart,
    text,
    sourcesStart,
    sources,
  }
  const header = {
    passages: own.flat().length,
    titles: notes.map((n) => n.title),
    urls: notes.map((n) => n.url),
    sections: notes.map((n) => n.section.label),
    statuses: notes.map((n) => n.status),
  }
  const id = (...parts) => hash(...parts).toString("hex").slice(0, 16)
  const indexId = id(JSON.stringify(header), ...Object.values(arrays).map((a) => id(Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString("latin1"))))

  // What the Worker makes vectors of. Two notes can hold the same sentence, which then stands here once.
  const texts = [...new Set(rows.map(([, t]) => t))]
  const key = Uint32Array.from(texts.flatMap((t) => [hash(t).readUInt32LE(0), hash(t).readUInt32LE(4)]))
  const [passageText, passageStart] = bytes(texts)
  const passagesId = id(Buffer.from(key.buffer).toString("latin1"))
  return {
    index: pack({ form: FORM, id: indexId, ...header }, arrays),
    passages: pack({ id: passagesId }, { key, text: passageText, textStart: passageStart }),
    version: JSON.stringify({ index: indexId, passages: passagesId }),
  }
}
