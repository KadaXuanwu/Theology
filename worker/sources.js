// The sources of an answer, for a reader who asks for them.
//
// No model is involved. The answer before named the notes it rests on, each note has its source list, and the list is given
// as it stands. So nothing can be made up, nothing is searched, and it costs no request.
//
// A message counts as such a request only if every word of it is one that such a request is made of. "Sources?", "can you
// show me the refrences for that" and "wo sind die Quellen" pass. "What is the Q source" and "what is the source of
// morality" hold a word more, so they are questions like any other.

import { distance } from "./context.js"

// The words that ask for sources. Slips of one letter are forgiven, of two in a long word.
const NOUNS = {
  en: "source sources reference references citation citations bibliography footnote footnotes",
  de: "quelle quellen quellenangabe quellenangaben quellenverzeichnis beleg belege nachweis nachweise einzelnachweise literaturangabe literaturangaben literaturverzeichnis literaturliste referenz referenzen fussnote fussnoten",
}
// Words that a request may hold around it.
const AROUND = new Set(
  ("a about above actual actually ahead all also am an and answer answers any are as ask asked at back based be been before behind but by can cite cited claim claims come could " +
    "did do does each exact exactly everything find for from full get give go got had has have hello here hey hi how i if im in info information is it its just kindly know last let like link links list listed lists " +
    "looking lot many may me mind more my need now of ok okay on one ones only or our out over page pages part please plz pls point points post previous provide put quick quote reply response rest said same say saying see send " +
    "share should show so some statement statements stuff tell text thank thanks that thats the their them then there these they thing things this those thx to too under up us use used using very wanna want was we well were what whats when where wheres " +
    "which with would write you your youre yours note notes article articles node nodes complete whole again " +
    "aber alle allen alles als am an angabe angaben antwort antworten auch auf aus bitte beruht beruhen danke dann das dass dazu davon deine deinen deiner deines dem den denn der des die dies diese diesen dieser dieses dir doch du ein eine einen einer " +
    "er es euch eure fuer für gern gerne gib gibst gibt habe haben hallo hast hat her hier hierfür hierzu ich ihr im in ist ja jetzt kann kannst konkret können könnte könntest konntest letzte letzten liste liste mal man mir mit möchte moechte nenn nenne nennen " +
    "nochmal noch notiz notizen nun nur ob oder sag sage schick seite sie sind so stammt stammen und uns verwendet verwendeten vollständige von vorherige vorherigen war waren was welche welchen welcher wie will wo woher worauf wurden würde zeig zeige zeigen zu zum zur obige obigen").split(" "),
)
// Requests that name no source at all, as a whole message.
const WHOLE = {
  en: /^(?:(?:and|so|ok|hey|but|wait) )?(?:where (?:did|do|are|have) you (?:get|got|getting|take|taking|gotten) (?:this|that|it|all this|all that|all of this|all of that|your info|your information|this info|that info|this information|that information|this from|that from|it from)|where (?:is|does|did) (?:this|that|it|all this|all that|this info|that info|this information|that information) (?:come |came |taken )?from|what (?:is|are) (?:this|that|it|these|those) based on|(?:can|could) you cite (?:this|that|it|your answer))(?: from)?(?: please)?$/,
  de: /^(?:(?:und|also|ok) )?(?:woher (?:hast|weißt|weisst|nimmst|kommt|stammt|hat) (?:du |ihr )?(?:das|dies|die info|die infos|diese info|diese infos|diese information|die information|diese informationen|die informationen)(?: her| denn)?|worauf (?:beruht|stützt sich|basiert) (?:das|dies|deine antwort|diese antwort))(?: bitte)?$/,
}
// Words that are near one of the nouns and mean something else.
const NOT_A_SLIP = new Set("force forces course courses resource resources outsource sauce sauces preference preferences difference differences inference inferences deference reverence situation situations belegt belegen belegte quelltext welle wellen quell stellen stelle".split(" "))

const plainWords = (message) =>
  message
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/['’]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)

const slips = (word) => (word.length < 5 ? 0 : word.length < 9 ? 1 : 2)

function nounIn(list) {
  for (const word of list) {
    if (NOT_A_SLIP.has(word)) continue
    for (const [language, nouns] of Object.entries(NOUNS)) {
      if (nouns.split(" ").some((noun) => noun === word || distance(noun, word, slips(word)) <= slips(word))) return { word, language }
    }
  }
  return null
}

// "en" or "de" if the message asks for sources and for nothing else, else null.
export function asksForSources(message) {
  const list = plainWords(message)
  if (!list.length || list.length > 25) return null
  for (const [language, whole] of Object.entries(WHOLE)) if (whole.test(list.join(" "))) return language
  const noun = nounIn(list)
  if (!noun) return null
  const others = list.filter((w) => w !== noun.word)
  const plain = (w) => AROUND.has(w) || nounIn([w]) || [...AROUND].some((a) => a.length > 3 && w.length > 3 && distance(a, w, 1) <= 1)
  return others.every(plain) ? noun.language : null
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
  return history.filter((m, i) => !(m.role === "assistant" ? isSources(m.text) : history[i + 1]?.role === "assistant" && isSources(history[i + 1].text)))
}

// The reply: the source lists of the notes that the last answer named, in its order. Without an answer it is the list of the
// page the reader has open. "This page" and "this note" mean that page at any time.
export function sourcesReply(index, { question, history, pageUrl, language }) {
  const say = SAY[language]
  const place = (url) => index.notes.findIndex((n) => n.url === url)
  const page = place(pageUrl)
  const answer = withoutSourceReplies(history).findLast((m) => m.role === "assistant")
  const meansPage = page >= 0 && /\b(?:this|the|open|current) (?:page|note|article|node)\b|\b(?:dieser|der|diese|die) (?:seite|notiz)\b/i.test(question)

  let notes
  if (answer && !meansPage) notes = [...new Set((answer.links ?? []).map(place))].filter((i) => i >= 0)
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
