// Cuts the ending off an English word, so that "miracles" finds "miracle".
//
// The Snowball English stemmer, version 3.2 (https://snowballstem.org/algorithms/english/stemmer.html), written out by hand
// so that the Worker needs no package. The site's build and the Worker both use it: the index holds stems, so a change here
// has to reach both. The search lab's ranking was measured with the same rules.

const isVowel = (c) => c !== undefined && "aeiouy".includes(c)

const WHOLE = new Map(
  Object.entries({
    skies: "sky", skis: "ski", idly: "idl", gently: "gentl", ugly: "ugli", early: "earli", only: "onli", singly: "singl",
    sky: "sky", news: "news", howe: "howe", atlas: "atlas", cosmos: "cosmos", bias: "bias", andes: "andes",
  }),
)
const FIXED_START = /^(?:gener|commun|arsen|emerg|inter|later|organ|past|univers)/

// Longest first, since the longest ending that fits is the one that counts.
const STEP2 = [
  ["ational", "ate"], ["fulness", "ful"], ["iveness", "ive"], ["ization", "ize"], ["ousness", "ous"], ["biliti", "ble"],
  ["lessli", "less"], ["tional", "tion"], ["alism", "al"], ["aliti", "al"], ["ation", "ate"], ["entli", "ent"], ["fulli", "ful"],
  ["iviti", "ive"], ["ogist", "og"], ["ousli", "ous"], ["abli", "able"], ["alli", "al"], ["anci", "ance"], ["ator", "ate"],
  ["enci", "ence"], ["izer", "ize"], ["bli", "ble"], ["ogi", "og"], ["li", ""],
]
const STEP3 = [
  ["ational", "ate"], ["tional", "tion"], ["alize", "al"], ["ative", ""], ["icate", "ic"], ["iciti", "ic"], ["ical", "ic"],
  ["ness", ""], ["ful", ""],
]
const STEP4 = [
  "ement", "able", "ance", "ence", "ible", "ment", "ant", "ate", "ent", "ion", "ism", "iti", "ive", "ize", "ous", "al", "er", "ic",
]

// The position after the first consonant that follows a vowel, from `from` on.
function region(w, from) {
  let i = from
  while (i < w.length && !isVowel(w[i])) i++
  while (i < w.length && isVowel(w[i])) i++
  return i < w.length ? i + 1 : w.length
}

// Whether w ends in a short syllable.
function short(w) {
  const n = w.length
  const [a, b, c] = [w[n - 3], w[n - 2], w[n - 1]]
  if (n >= 3 && !isVowel(a) && isVowel(b) && !isVowel(c) && !"wxY".includes(c)) return true
  return (n === 2 && isVowel(b) && !isVowel(c)) || w.endsWith("past")
}

export function stem(word) {
  if (word.length < 3) return word
  if (WHOLE.has(word)) return WHOLE.get(word)

  // A y that stands for a consonant is written Y until the end.
  let w = word.replace(/^y/, "Y").replace(/([aeiouy])y/g, "$1Y")
  const start = FIXED_START.exec(w)
  const p1 = start ? start[0].length : region(w, 0)
  const p2 = p1 < w.length ? region(w, p1) : w.length
  const drop = (n) => w.slice(0, w.length - n)

  if (w.endsWith("sses")) w = drop(2)
  else if (w.endsWith("ied") || w.endsWith("ies")) w = w.length > 4 ? drop(2) : drop(1)
  else if (w.endsWith("s") && !/[us]s$/.test(w) && /[aeiouy]/.test(w.slice(0, -2))) w = drop(1)

  const e = /(?:eedly|ingly|edly|eed|ing|ed)$/.exec(w)?.[0]
  if (e?.startsWith("eed")) {
    const before = drop(e.length)
    if (!/^(?:proc|exc|succ)$/.test(before) && before.length >= p1) w = `${before}ee`
  } else if (e === "ing" && /^[^aeiouy]ying$/.test(w)) {
    w = `${w[0]}ie`
  } else if (e && !/^(?:inn|out|cann|herr|earr|even)ing$/.test(w)) {
    const before = drop(e.length)
    if (/[aeiouy]/.test(before)) {
      w = before
      if (/(?:at|bl|iz)$/.test(w)) w += "e"
      else if (/(?:bb|dd|ff|gg|mm|nn|pp|rr|tt)$/.test(w)) w = /^[aeo]..$/.test(w) ? w : drop(1)
      else if (w.length === p1 && short(w)) w += "e"
    }
  }

  if (/[yY]$/.test(w) && w.length > 2 && !isVowel(w[w.length - 2])) w = `${drop(1)}i`

  const two = STEP2.find(([end]) => w.endsWith(end))
  if (two && w.length - two[0].length >= p1) {
    const before = w[w.length - two[0].length - 1]
    if (two[0] === "ogi" ? before === "l" : two[0] === "li" ? "cdeghkmnrt".includes(before ?? "-") : true) w = drop(two[0].length) + two[1]
  }
  const three = STEP3.find(([end]) => w.endsWith(end))
  if (three && w.length - three[0].length >= (three[0] === "ative" ? p2 : p1)) w = drop(three[0].length) + three[1]
  const four = STEP4.find((end) => w.endsWith(end))
  if (four && w.length - four.length >= p2 && (four !== "ion" || /[st]ion$/.test(w))) w = drop(four.length)

  if (w.endsWith("e")) {
    const before = drop(1)
    if (before.length >= p2 || (before.length >= p1 && !short(before))) w = before
  } else if (w.endsWith("ll") && w.length - 1 >= p2) w = drop(1)

  return w.replace(/Y/g, "y")
}
