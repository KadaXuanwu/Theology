// The written questions: for each note, the questions it answers and the objections it deals with, in the words a reader would
// use. The chat's search looks through them beside the notes, so that a reader's words can meet a reader's words. They are
// never shown and never sent to a model that answers.
//
// One small file for each note, Questions/<folder>/<title>.json, outside the vault so that no node changes for them:
//
//   { "text": "<hash of the note's text>", "questions": [], "objections": [], "plain": "" }
//
// site/questions.mjs writes them.

import { readdir, readFile } from "node:fs/promises"
import { join } from "node:path"

import { textHash } from "./chat-index.mjs"

export const fileOf = (note) => join(note.section.dir, `${note.title}.json`)

const isList = (value) => Array.isArray(value) && value.every((v) => typeof v === "string" && v.trim())

// What is wrong with the content of such a file, or null.
export function faultOf(entry) {
  if (!entry || typeof entry !== "object") return "is no JSON object"
  if (!isList(entry.questions) || !entry.questions.length) return "has no list of questions"
  if (!isList(entry.objections)) return "has no list of objections"
  if (typeof entry.plain !== "string" || !entry.plain.trim()) return "has no plain description"
  return null
}

// Every file under dir by its path, with its content or what is wrong with it.
export async function readFiles(dir) {
  const files = new Map()
  const folders = await readdir(dir, { withFileTypes: true }).catch(() => [])
  for (const folder of folders.filter((e) => e.isDirectory())) {
    for (const name of (await readdir(join(dir, folder.name))).filter((f) => f.endsWith(".json"))) {
      let entry = null
      try {
        entry = JSON.parse(await readFile(join(dir, folder.name, name), "utf8"))
      } catch {
        // Left as null, which faultOf names.
      }
      files.set(join(folder.name, name), { entry, fault: faultOf(entry) })
    }
  }
  return files
}

// The questions by title, for the index. An old file still counts: most of what it asks is still answered by the note. A
// file with a fault is passed over, and the note is found by its text.
export async function readQuestions(dir, notes) {
  const files = await readFiles(dir)
  const usable = notes.map((n) => [n.title, files.get(fileOf(n))]).filter(([, file]) => file && !file.fault)
  return new Map(usable.map(([title, file]) => [title, file.entry]))
}

// Which notes need their questions written: those without a file, those whose text is not the one the file was written for,
// and those with a broken file. `left` are files whose note is gone or was renamed.
export function compare(notes, files) {
  const out = { missing: [], old: [], broken: [], left: [] }
  for (const note of notes) {
    const file = files.get(fileOf(note))
    if (!file) out.missing.push(note)
    else if (file.fault) out.broken.push(note)
    else if (file.entry.text !== textHash(note)) out.old.push(note)
  }
  const wanted = new Set(notes.map(fileOf))
  out.left = [...files.keys()].filter((path) => !wanted.has(path))
  return out
}
