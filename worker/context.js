// What the model gets to read, and what its answer may turn into.
//
// The form is the one that won in part 8 of search-lab/REPORT.md: the five best notes without their source lists and their
// Related, and the titles of 20 notes linked to them, of which the model may open two. Nothing else of the vault is sent, so
// a question costs the same however many notes there are. The words are those that were tested. Change them only with a test.

const SENT = 5
const LISTED = 20
const OPENED = 2

// The notes that the search ranks this high count as ordered when the linked titles are put in line. Beyond it a rank says
// little, and the number of links to the sent notes decides.
const RANKED = 50

const GIVEN =
  "You are given the text of the few notes that a search found for this message, without the source lists at their foot, and then a list of notes that these link to or are linked from. " +
  "The search always returns its nearest notes, so they may have nothing to do with the message: then rule 1 holds. " +
  "If a note in the list would answer the question, name it in brackets and say plainly that you have not read it here. " +
  // The one sentence that differs from the tested words, which sent the reader to the page of the note.
  'If the reader asks where something comes from, give the names and years that the notes give, and say that asking for "the sources" lists them in full.'

const RULES = `You are a reading assistant for a research vault about arguments for and against Christianity. The vault maps arguments, claims and evidence as linked notes, so that any statement can be traced back to what it rests on.

Rules, in order of importance:

1. Answer only from the notes given below. If they do not cover something, say so plainly: "The vault does not have a note on that yet." Never fill a gap from your own knowledge, and never guess what a note probably says. A note that mentions the subject only in passing still counts: name it and say how little it says.
2. Refer to any note by writing its exact title in double square brackets, like [[Jesus Existed]]. Copy the title exactly as it is spelled below. Do not write urls or links of your own; the brackets become links on their own.
3. ${GIVEN}
4. Do not take a side. The vault exists to lay out both cases and show what each rests on, not to settle which is right. Describe what a note argues; do not endorse it or rebut it.
5. Do not soften or tidy an argument into something the note did not say. If you are paraphrasing, stay close. If precision matters, quote a short phrase.
6. Be short. A few sentences. This is a chat bubble, not an essay.
7. If asked what you are or what you do, say in a sentence or two that you find and explain notes in this vault, and suggest a question. If asked for something unrelated to the vault, such as a recipe, say that is outside what you can help with here.
8. Notes marked stub or drafted have not been source checked. Notes marked sourced-stale were checked under an earlier version of the process and may be incomplete or out of date. Say so if you lean on one.`

// Said after the message, as the last thing the model reads. Among the rules it was all but ignored.
const OFFER = `You work in two steps. First compare the message with the notes given and with the titles in the list at the end. The notes given are open already. If a title in the list seems to deal with the message, or with a part of it that the notes given leave out or treat only in passing, open it: one or two notes from the list, by writing only this line and nothing else:
OPEN: [[exact title]] [[exact title]]
You then get their text and answer in the second step. Answer at once if the notes given cover the whole message, or if no title in the list fits it.`

const NO_MORE = "\n\nYou have opened notes from the list once, and cannot open more: answer now."

const text = (index, i) => {
  const note = index.notes[i]
  const status = note.status && note.status !== "sourced" ? `, ${note.status}` : ""
  return `### ${note.title}\n(${note.section}${status})\n\n${index.textOf(i)}`
}

const texts = (index, list) => list.map((i) => text(index, i)).join("\n\n---\n\n")

const titles = (index, list) =>
  list.length
    ? `\n\n## Notes that these link to or are linked from, by title\n\n${list.map((i) => `- ${index.notes[i].title} | ${index.notes[i].section}`).join("\n")}`
    : ""

// The notes with a link to or from the sent ones, in the order of the search. Those it ranked low come last, the ones with
// most links to the sent notes first.
function linked(index, sent, ranking) {
  const links = new Map()
  for (const i of sent) for (const j of index.linksOf(i)) if (!sent.includes(j)) links.set(j, (links.get(j) ?? 0) + 1)
  const rank = new Map(ranking.slice(0, RANKED).map((i, at) => [i, at]))
  const place = (i) => rank.get(i) ?? RANKED
  const byTitle = (a, b) => (index.notes[a].title < index.notes[b].title ? -1 : 1)
  return [...links.keys()].sort((a, b) => place(a) - place(b) || links.get(b) - links.get(a) || byTitle(a, b)).slice(0, LISTED)
}

// The first call. `ranking` holds positions in index.notes, best first. The note the reader has open goes in front, since
// "what does this page say" is what a bubble on a page is asked most.
export function buildPrompt(index, { question, pageUrl = null, ranking }) {
  const page = index.notes.findIndex((n) => n.url === pageUrl)
  const order = page < 0 ? ranking : [page, ...ranking.filter((i) => i !== page)]
  const sent = order.slice(0, SENT)
  const listed = linked(index, sent, ranking)
  const found = `## The notes found\n\n${sent.length ? texts(index, sent) : "None. Nothing in the vault shares a word with this message."}`
  return {
    system: RULES,
    context: found + titles(index, listed),
    question: page < 0 ? question : `The reader is currently on the note "${index.notes[page].title}".\n\n${question}`,
    after: listed.length ? `\n\n---\n\n${OFFER}` : "",
    found,
    sent,
    listed,
  }
}

// The second call, once the model has asked for notes: the same prompt with their text, and without them in the list.
export function openPrompt(index, prompt, opened) {
  const listed = prompt.listed.filter((i) => !opened.includes(i))
  const more = opened.length ? texts(index, opened) : "None: what you named is not a note in the list."
  return {
    ...prompt,
    system: RULES + NO_MORE,
    context: `${prompt.found}\n\n## The notes you opened\n\n${more}${titles(index, listed)}`,
    after: "",
    listed,
    opened,
  }
}

// How many letters to add, drop or change to turn one word into another, or `most + 1` if it takes more than `most`.
export function distance(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return most + 1
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  let before = row
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      // Two letters in the wrong order are one slip.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1)
    }
    before = row
    row = next
  }
  return Math.min(row[b.length], most + 1)
}

const flat = (title) => title.split(" | ")[0].toLowerCase().replace(/[^\p{L}\p{N}_ ]+/gu, "").trim()

// The notes that an "OPEN:" line names, at most two. A title that does not exist or that was sent already is left out, and a
// slip in a listed title is forgiven.
export function wanted(index, prompt, line) {
  const names = [...line.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1])
  const out = []
  for (const name of names.length ? names : line.split(/[\n;]/)) {
    const key = flat(name)
    if (!key) continue
    let i = index.notes.findIndex((n) => flat(n.title) === key)
    if (i < 0) i = prompt.listed.find((j) => distance(flat(index.notes[j].title), key, Math.floor(key.length / 8)) <= key.length / 8) ?? -1
    if (i >= 0 && !prompt.sent.includes(i) && !out.includes(i)) out.push(i)
  }
  return out.slice(0, OPENED)
}

const byTitle = new WeakMap()

// Turns [[Title]] into a markdown link the page can render. The model is only ever given titles, so this is the single place
// a title becomes a url, and it is resolved against the vault rather than against anything the model wrote.
//
// The order matters. Any markdown link in the text is flattened to plain words first, because the model was never given a url
// and so could only have guessed one, and a guessed slug that happens to look right is a broken link the page would render
// without complaint. Only after that do bracketed titles become links. A title matching no note stays plain text rather than
// pointing somewhere that does not exist.
export function resolveLinks(answer, notes) {
  if (!byTitle.has(notes)) byTitle.set(notes, new Map(notes.map((n) => [n.title.toLowerCase(), n])))
  return answer
    .replace(/\[([^\][]+)\]\([^)]*\)/g, "$1")
    .replace(/\[\[([^\][]+)\]\]/g, (whole, title) => {
      const note = byTitle.get(notes).get(title.trim().toLowerCase())
      return note ? `[${note.title}](${note.url})` : title.trim()
    })
}
