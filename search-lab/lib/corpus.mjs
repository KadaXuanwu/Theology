// Builds the lab's corpus: every note of the vault at one pinned commit, with the
// things the live chat corpus drops (links, headings, sources, passages).
//
//   node lib/corpus.mjs            the pinned commit, which the test set was judged on
//   node lib/corpus.mjs --current  the vault as it is in this checkout now
//
// Notes change daily, so a measurement against today's vault would drift. The
// pinned commit is read with `git archive`, into .cache/, which is not in git.

import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

export const PINNED = "9d4654aa29b3d7612a381655a6aeace27d7ef6f1"
const LAB = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const REPO = resolve(LAB, "..")
const CACHE = join(LAB, ".cache")

export function snapshot() {
  const dir = join(CACHE, "snapshot")
  if (!existsSync(join(dir, "Theology"))) {
    mkdirSync(dir, { recursive: true })
    const tar = join(CACHE, "snapshot.tar")
    execFileSync("git", ["-C", REPO, "archive", "--format=tar", "-o", tar, PINNED, "Theology", "site/lib", "worker"])
    execFileSync("tar", ["-xf", "snapshot.tar", "-C", "snapshot"], { cwd: CACHE })
  }
  return dir
}

// The plain text of one piece of markdown: links to their words, no footnote marks.
const plain = (md) =>
  md
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]{1,3}(?=\S)|(?<=\S)[*_`]{1,3}/g, "")
    .replace(/\s+/g, " ")
    .trim()

// A note cut where its author cut it: one passage for each paragraph or bullet,
// under the heading it stands under.
function passages(body) {
  const out = []
  let heading = ""
  let group = ""
  const main = body.replace(/^\[\^[^\]]+\]:.*$/gm, "")
  for (const block of main.split(/\r?\n/)) {
    const line = block.trim()
    if (!line) continue
    const h = line.match(/^#+\s+(.*)$/)
    if (h) {
      heading = plain(h[1])
      group = ""
      continue
    }
    if (/^\*\*[^*]+\*\*$/.test(line)) {
      group = plain(line)
      continue
    }
    const text = plain(line.replace(/^[-*]\s+|^\d+\.\s+/, ""))
    if (/^Source checks still open on this node/.test(text)) continue
    const links = [...line.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)].map((m) => m[1])
    const notes = [...line.matchAll(/\[\^([^\]]+)\]/g)].map((m) => m[1])
    out.push({ heading, group, text, links, sources: [...new Set(notes)] })
  }
  return out
}

function sources(body) {
  return Object.fromEntries([...body.matchAll(/^\[\^([^\]]+)\]:\s*(.*)$/gm)].map((m) => [m[1], m[2].trim()]))
}

// A note as the chat sends it: without the source list at its foot and without Related, which only names other notes.
export const withoutSources = (html) =>
  html.replace(/\s*<section class="footnotes"[\s\S]*?<\/section>/, "").replace(/<h1 id="related">[\s\S]*?(?=<h1[ >]|$)/, "")

export async function buildCorpus({ current = false } = {}) {
  const root = current ? REPO : snapshot()
  const lib = (f) => import(pathToFileURL(join(root, "site", "lib", f)).href)
  const { readVault } = await lib("content.mjs")
  const { linkNotes } = await lib("notes.mjs")
  const { htmlToText } = await lib("markdown.mjs")
  const { notes } = await readVault(join(root, "Theology"), () => {})
  linkNotes(notes, { rootPrefix: "", warn: () => {} })
  return notes.map((n) => ({
    // The first eight fields are what dist/chat-corpus.json carries, in its order.
    title: n.title,
    url: n.url,
    section: n.section.label,
    kind: n.section.kind,
    status: n.status,
    tags: n.tags,
    excerpt: n.shortExcerpt,
    text: n.text,
    short: htmlToText(withoutSources(n.html)),
    aliases: [n.frontmatter.aliases ?? []].flat(),
    links: n.links.map((l) => l.title),
    backlinks: n.backlinks.map((l) => l.title),
    passages: passages(n.body),
    sources: sources(n.body),
    markdown: n.body,
  }))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const current = process.argv.includes("--current")
  const notes = await buildCorpus({ current })
  mkdirSync(CACHE, { recursive: true })
  const file = join(CACHE, current ? "corpus-current.json" : "corpus.json")
  writeFileSync(file, JSON.stringify({ commit: current ? "working tree" : PINNED, notes }))
  console.log(`${notes.length} notes, ${notes.reduce((s, n) => s + n.passages.length, 0)} passages -> ${file}`)
}
