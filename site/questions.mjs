// Writes the questions that each note answers, which the chat's search looks through beside the notes. What they are for and
// what a file holds is in site/lib/questions.mjs.
//
//   node site/questions.mjs                    write every missing, old and broken file, with the `claude` command
//   node site/questions.mjs "Jesus Existed"    only the notes named
//   node site/questions.mjs --check            list what is missing or old, and change nothing. Never fails
//   node site/questions.mjs --prompt "<note>"  print the prompt for a note, to have another model write the file
//   node site/questions.mjs --stamp "<note>"   check a file that was written by hand and set the hash of the note's text
//
// A note that was only renamed keeps its file, under its new name.

import { spawn } from "node:child_process"
import { mkdir, rename, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

import { chatText, textHash } from "./lib/chat-index.mjs"
import { readVault } from "./lib/content.mjs"
import { linkNotes } from "./lib/notes.mjs"
import { compare, faultOf, fileOf, readFiles } from "./lib/questions.mjs"

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const dir = join(repoRoot, "Questions")

// Always a version in full: a short name such as "opus" can mean an older one. The arguments, claims and evidence are long
// and need the better model. The search lab wrote the first questions with the same split and nearly the same words.
const MODELS = { main: "claude-opus-5-6", small: "claude-sonnet-5-6" }
const AT_ONCE = 4

const isSmall = (note) => ["person", "term"].includes(note.section.kind)

export function promptFor(note) {
  const questions = isSmall(note)
    ? "four questions this note answers, as real people would type them, one of them without the name or the term"
    : "fifteen different questions this note answers, as real people would type them: plain, blunt, badly put, without the terms, from doubters, believers, students and scoffers; about the whole note and about single points in it"
  return `You write search questions for the notes of a website on arguments for and against Christianity, so that readers find them.

The note:

# ${note.title} (${note.section.label})

${chatText(note)}

Answer with JSON only, in this shape:
{"questions": ["<${questions}>"],
 "objections": ["<objections or statements people make that this note deals with, in the blunt words they use, at most six, or none>"],
 "plain": "<two sentences that say what the note covers in everyday words, for somebody who knows none of the terms>"}`
}

// One call with no tools and no project files, so the model knows the note and nothing else.
function ask(prompt, model) {
  return new Promise((done, failed) => {
    const args = ["-p", "--model", model, "--effort", "low", "--tools", "", "--system-prompt", "You are a careful assistant.", "--setting-sources", ""]
    const child = spawn("claude", [...args, "--strict-mcp-config", "--no-session-persistence", "--output-format", "json"], { cwd: tmpdir() })
    let out = ""
    let err = ""
    child.stdout.on("data", (d) => (out += d))
    child.stderr.on("data", (d) => (err += d))
    child.on("error", (e) => failed(e.code === "ENOENT" ? new Error("the `claude` command is not on this PC, see --prompt and --stamp") : e))
    child.on("close", () => {
      try {
        const reply = JSON.parse(out)
        if (reply.is_error) throw new Error(String(reply.result).slice(0, 200))
        const answered = Object.keys(reply.modelUsage ?? {})
        if (answered.join() !== model) throw new Error(`asked for ${model}, answered by ${answered.join() || "nobody knows"}`)
        done(reply.result)
      } catch (e) {
        failed(new Error(`${e.message} ${err.slice(0, 200)}`.trim()))
      }
    })
    child.stdin.end(prompt)
  })
}

export function readAnswer(text) {
  const { questions, objections, plain } = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1))
  const tidy = (list) => (Array.isArray(list) ? list.map((q) => String(q).replace(/\s+/g, " ").trim()).filter(Boolean) : list)
  const entry = { questions: tidy(questions), objections: tidy(objections ?? []), plain }
  const fault = faultOf(entry)
  if (fault) throw new Error(`the answer ${fault}`)
  return entry
}

async function save(note, { questions, objections, plain }) {
  const file = join(dir, fileOf(note))
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, `${JSON.stringify({ text: textHash(note), questions, objections, plain }, null, 1)}\n`)
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`

function list(state) {
  const show = (notes, what) => {
    for (const note of notes.slice(0, 20)) console.log(`  ${what}: ${note.section.dir}/${note.title}`)
    if (notes.length > 20) console.log(`  ${what}: and ${notes.length - 20} more`)
  }
  show(state.missing, "no questions yet")
  show(state.old, "the note changed since")
  show(state.broken, "the file is broken")
  for (const path of state.left) console.log(`  no such note any more: ${path}`)
}

async function main() {
  const { positionals: names, values: flags } = parseArgs({
    allowPositionals: true,
    options: { check: { type: "boolean" }, prompt: { type: "boolean" }, stamp: { type: "boolean" } },
  })
  const { notes } = await readVault(join(repoRoot, "Theology"), () => {})
  linkNotes(notes, { rootPrefix: "", warn: () => {} })
  const named = names.map((name) => {
    const note = notes.find((n) => n.title === name || `${n.section.dir}/${n.title}` === name)
    if (!note) throw new Error(`no note is called "${name}"`)
    return note
  })
  const files = await readFiles(dir)
  const state = compare(notes, files)

  if (flags.prompt) return named.forEach((note) => console.log(promptFor(note)))
  if (flags.stamp) {
    for (const note of named) {
      const file = files.get(fileOf(note))
      if (!file || file.fault) throw new Error(`Questions/${fileOf(note)} ${file ? file.fault : "does not exist"}`)
      await save(note, file.entry)
    }
    return console.log(`${plural(named.length, "file")} stamped`)
  }
  if (flags.check) {
    const due = state.missing.length + state.old.length + state.broken.length
    if (due + state.left.length === 0) return console.log(`The written questions of all ${notes.length} notes are up to date.`)
    console.log(`Notice: the written questions of ${plural(due, "note")} are missing or old. \`npm run questions\` writes them.`)
    return list(state)
  }

  // A file whose note is gone belongs to the note that now has its text. If there is none, nothing needs it.
  if (!named.length) {
    for (const path of state.left) {
      const note = state.missing.find((n) => textHash(n) === files.get(path).entry?.text)
      if (note) {
        await mkdir(dirname(join(dir, fileOf(note))), { recursive: true })
        await rename(join(dir, path), join(dir, fileOf(note)))
        state.missing.splice(state.missing.indexOf(note), 1)
        console.log(`renamed: ${path} is now ${fileOf(note)}`)
      } else {
        await rm(join(dir, path))
        console.log(`removed: ${path}, its note is gone`)
      }
    }
  }

  const todo = named.length ? named : [...state.missing, ...state.old, ...state.broken]
  const queue = todo.values()
  let written = 0
  let failed = 0
  const worker = async () => {
    for (const note of queue) {
      try {
        await save(note, readAnswer(await ask(promptFor(note), isSmall(note) ? MODELS.small : MODELS.main)))
        written++
        console.log(`written: ${fileOf(note)}`)
      } catch (error) {
        failed++
        console.log(`FAILED ${note.title}: ${error.message}`)
      }
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker))
  console.log(`${plural(written, "file")} written, ${failed} failed`)
  if (failed) process.exitCode = 1
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
