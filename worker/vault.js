// The vault as the chat reads it: one file from the published site, held for a while.
//
// This is what lets notes change daily while the Worker itself sits untouched. The site's build writes the file, so a deploy
// of the site is an update here. site/lib/chat-index.mjs says what is in it.

import { unpack } from "./pack.js"
import { FORM } from "./search.js"

const INDEX = "chat-index.bin"
const PASSAGES = "chat-passages.bin"
const VERSION = "chat-version.json"
const COPY = "index"

// How long to wait for the site or the store. A question has to be answered with what is there.
const LOAD_MS = 8000

// The index with the few things that are read out of it on demand. Only the notes that are sent are ever turned into text.
export function openIndex(buffer) {
  const index = unpack(buffer)
  const { form, titles, urls, sections, statuses } = index.header
  if (form !== FORM) throw new Error(`the index has form ${form}, this Worker reads ${FORM}`)
  const decoder = new TextDecoder()
  const slice = (bytes, starts, i) => decoder.decode(bytes.subarray(starts[i], starts[i + 1]))
  index.notes = titles.map((title, i) => ({ title, url: urls[i], section: sections[i], status: statuses[i] }))
  index.textOf = (i) => slice(index.text, index.textStart, i)
  index.sourcesOf = (i) => slice(index.sources, index.sourcesStart, i).split("\n").filter(Boolean)
  index.linksOf = (i) => index.link.subarray(index.linkStart[i], index.linkStart[i + 1])
  return index
}

async function fetchFile(env, name, cacheTtl) {
  const response = await fetch(new URL(name, env.SITE_URL), { cf: { cacheTtl }, signal: AbortSignal.timeout(LOAD_MS) })
  if (!response.ok) throw new Error(`${name} answered ${response.status}`)
  return response
}

export const publishedSite = (env) => ({
  version: async () => (await (await fetchFile(env, VERSION, 60)).json()).passages,
  passages: async () => (await fetchFile(env, PASSAGES, 60)).arrayBuffer(),
})

// Reads the index and keeps it for ttlMs. If the site does not answer, the one held before serves on, and after that the
// copy that the timer last put into the store.
export function createIndexReader({ ttlMs }) {
  let held = { at: 0, index: null }

  return async function loadIndex(env) {
    if (held.index && Date.now() - held.at < ttlMs) return held.index
    let index
    try {
      index = openIndex(await (await fetchFile(env, INDEX, Math.round(ttlMs / 1000))).arrayBuffer())
    } catch (error) {
      console.log(`index: ${error.message}`)
      if (held.index) return held.index
      const copy = await env.VECTORS?.get(COPY, { type: "arrayBuffer" })
      if (!copy) throw error
      index = openIndex(copy)
    }
    held = { at: Date.now(), index }
    return index
  }
}

// Puts a copy of the index into the store when the site has a new one. Called by the timer.
export async function copyIndex(env) {
  const { index: id } = await (await fetchFile(env, VERSION, 60)).json()
  const { value, metadata } = await env.VECTORS.getWithMetadata(COPY, { type: "stream" })
  await value?.cancel()
  if (metadata?.id === id) return false
  const buffer = await (await fetchFile(env, INDEX, 60)).arrayBuffer()
  const { header } = unpack(buffer)
  if (header.id !== id || header.form !== FORM) return false
  await env.VECTORS.put(COPY, buffer, { metadata: { id } })
  return true
}
