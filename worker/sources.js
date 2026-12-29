// The sources of an answer, for a reader who asks for them.
//
// No model writes any of it. The answer before named the notes it rests on, each note has its source list, and the list is
// given as it stands. So nothing can be made up, nothing is searched, and it costs no request of the answering model.
//
// Whether a message is such a request is seen in two ways. The plain ones are known by their words, below: "sources?", "can
// you show me the refrences for that", "wo sind die Quellen". The rest, such as "where can I read that up", is told by the
// small model that rewrites each message anyway, see rewrite.js.

import { distance } from "./context.js"

// The words that ask for sources. A slip of one letter is forgiven, and of two in a long word.
const NOUNS = {
  en: "source sources reference references ref refs citation citations bibliography footnote footnotes link links literature".split(" "),
  de: ("quelle quellen quellenangabe quellenangaben quellenverzeichnis beleg belege nachweis nachweise einzelnachweise literaturangabe " +
    "literaturangaben literatur literaturverzeichnis literaturliste referenz referenzen fussnote fussnoten").split(" "),
}
// Every other word of a plain request is one of these. "What is the Q source" and "what is the source of morality" hold a
// word more, so they are questions like any other.
const AROUND = {
  en: new Set(
    ("a about above all also an and answer answers any are article articles as at back based be behind bit book books but can cite cited claim claims come could did do does each exact for " +
      "from full get gimme give given got had have hello here hey hi hm how i id if in is it its just last let like list listed ll look me mind more my need note notes now of ok okay on one " +
      "ones only or our page papers part please pls plz point points post previous provide quick reply response said same say saying says see send share should show so some statement " +
      "statements teh tell thank thanks that thats the their them then there these this those thx to too under up use used using wait well want wanna was were what whats where wheres which with would " +
      "write you your youre yours u ur").split(" "),
  ),
  de: new Set(
    ("aber alle allen alles als am an antwort antworten auch auf aus aussage benutzt bitte danke dann das dazu dafür dafuer davon deine deinen deiner dem den denn der die dies diese diesen " +
      "dieser doch du ein eine einen es für fuer geben genau genutzt gern gerne gib gibst gibt gibts gäbe hab habe haben habt hallo hast hätte ich ihr ihre ihrer ihren im in ist ja jetzt kann kannst können könnte könnten könntest " +
      "letzte letzten liste mal man mir mit möchte nenn nenne nennen nochmal noch notiz nun nur oben ob obige obigen oder sag schick schicken seite sie sich sind so stützt und verwendet von vorherige vorherigen was " +
      "welche welchen welcher wie will wo woher worauf zeig zeige zeigen zu zum zur").split(" "),
  ),
}
// Near one of the nouns by a letter or two, and something else.
const NO_SLIP = new Set("force forces course courses resource resources outsource sauce preference preferences difference differences inference reverence belegt belegen line lines like think life welle wellen ref".split(" "))

// Requests that hold none of the nouns and can mean nothing else. "Where does that come from" is not one of them: it may ask
// for the origin of an idea.
const PLAIN = {
  en: /^(?:(?:and|but|ok|okay|so|wait) )?(?:where did you (?:get|find|read) (?:all )?(?:it|that|this)(?: from)?|(?:please |pls )?cite (?:it|that|this)|says who)$/,
  de: /^(?:(?:aber|ok|okay|und) )?(?:woher (?:hast|weisst|haben|wissen) (?:du|sie) (?:das|es)(?: alles)?|wo hast du das (?:her|gelesen|gefunden))$/,
}

const wordsOf = (message) =>
  message
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/['’]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)

const slips = (word) => (word.length < 5 ? 0 : word.length < 9 ? 1 : 2)

const around = (w) => Object.values(AROUND).some((set) => set.has(w) || (w.length > 4 && [...set].some((x) => distance(x, w, 1) < 2)))

// The language of a noun that a word is meant to be, or null.
function nounLanguage(word) {
  const near = (noun) => noun === word || (!NO_SLIP.has(word) && distance(noun, word, slips(word)) <= slips(word))
  return Object.keys(NOUNS).find((language) => NOUNS[language].some(near)) ?? null
}

// "de" if a message reads as German, else "en". Only the line above a source list hangs on it.
export function languageOf(message) {
  const count = (language) => wordsOf(message).filter((w) => AROUND[language].has(w) && !AROUND[language === "de" ? "en" : "de"].has(w)).length
  return count("de") > count("en") ? "de" : "en"
}

// The language of a plain request for sources and for nothing else, or null for any other message.
export function asksForSources(message) {
  const list = wordsOf(message)
  if (!list.length || list.length > 25) return null
  const plain = Object.keys(PLAIN).find((language) => PLAIN[language].test(list.join(" ")))
  if (plain) return plain
  const nouns = list.map(nounLanguage)
  if (!nouns.some(Boolean)) return null
  if (!list.every((w, i) => nouns[i] || around(w))) return null
  return nouns.includes("de") ? "de" : languageOf(message)
}

// Whether the small model may be believed when it takes a message for such a request. There has to be an answer before it, and
// the message may not name anything out of that answer or its question: "who dated the scroll" and "where does that bit from
// De Veritate come from" ask about one thing in it, and the model now and then takes them for the other.
export function meansSources(message, history) {
  if (!history.some((m) => m.role === "assistant")) return false
  const before = new Set(history.slice(-2).flatMap((m) => wordsOf(m.text)))
  return !wordsOf(message).some((w) => w.length > 3 && before.has(w) && !around(w) && !nounLanguage(w))
}

const SAY = {
  en: {
    head: "Sources of",
    none: "lists no sources.",
    unnamed: "My last answer named no note of the vault, so it has no sources to list. Ask about a subject, and then for its sources.",
    nothing: "There is no answer yet to give the sources of. Ask a question first, and then for its sources.",
  },
  de: {
    head: "Quellen von",
    none: "nennt keine Quellen.",
    unnamed: "Meine letzte Antwort nannte keine Notiz, also gibt es dazu keine Quellen. Frag nach einem Thema und dann nach seinen Quellen.",
    nothing: "Es gibt noch keine Antwort, zu der ich Quellen nennen könnte. Stell zuerst eine Frage und frag dann nach den Quellen.",
  },
}

const isSources = (text) => Object.values(SAY).some((s) => text.startsWith(`${s.head} [`) || text === s.unnamed || text === s.nothing)

// The conversation without earlier requests for sources and their replies. Those are long lists that no model needs to read,
// and "sources" after "sources" still means the answer before both.
export function withoutSourceReplies(history) {
  const list = history.map((m) => m.role === "assistant" && isSources(m.text))
  return history.filter((m, i) => !list[i] && !(m.role === "user" && list[i + 1]))
}

const MEANS_PAGE = /\b(?:this|the|open|current) (?:page|note|article|node)\b|\b(?:dieser|der|diese|die) (?:seite|notiz)\b/i

// The reply: the source lists of the notes that the last answer named, in its order. Without an answer it is the list of the
// page the reader has open, and "this page" or "this note" means that page at any time.
export function sourcesReply(index, { question, history, pageUrl, language }) {
  const say = SAY[language]
  const place = (url) => index.notes.findIndex((n) => n.url === url)
  const page = place(pageUrl)
  const answer = history.findLast((m) => m.role === "assistant")

  let notes
  if (answer && !(page >= 0 && MEANS_PAGE.test(question))) notes = [...new Set((answer.links ?? []).map(place))].filter((i) => i >= 0)
  else if (page >= 0) notes = [page]
  else return say.nothing
  if (!notes.length) return say.unnamed

  return notes
    .map((i) => {
      const link = `[${index.notes[i].title}](${index.notes[i].url})`
      const list = index.sourcesOf(i)
      return list.length ? `${say.head} ${link}:\n\n${list.map((s, at) => `${at + 1}. ${s}`).join("\n")}` : `${link} ${say.none}`
    })
    .join("\n\n")
}
