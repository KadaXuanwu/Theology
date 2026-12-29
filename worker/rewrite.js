// Turning a reader's message into something a search can use.
//
// A small model writes the message as a clear question, a few searches in the words of a scholar, and the answer it would
// expect. All of it is only searched with and thrown away: the answering model gets the reader's own words. If this step
// fails, the search goes on with the message alone.

// The words that the lab tested, and after them one thing more: whether the reader only wants the sources of the answer
// before, which can be said in too many ways for a list of words. A change needs the test of search-lab/worker.mjs again.
const REWRITE = `A reader's message goes to a search over notes on arguments for and against Christianity. Write what the search should look for.
Answer with JSON only: {"question": "<the message as one clear question that stands on its own, with what it refers to filled in>", "queries": ["<two to four short searches in the words a scholarly note would use, one for each subject in the message>"], "answer": "<three sentences such as a note that answers it might contain>", "sources": <true if the message asks for nothing but the sources, references or links behind the answer before it, else false>}`

const TURNS = 4
const TURN_CHARS = 900
const ANSWER_CHARS = 600
const MAX_TOKENS = 600

// What the rewriting model is shown: the message, the last turns before it, and the title of the open page.
export function rewriteMessages({ question, history = [], pageTitle = null }) {
  const shown = []
  if (pageTitle) shown.push(`(The reader has this page open: "${pageTitle}")`)
  if (history.length) {
    const turns = history.slice(-TURNS).map((m) => `${m.role === "user" ? "READER" : "ANSWER"}: ${m.text.slice(0, TURN_CHARS)}`)
    shown.push(`(Before it: ${turns.join(" / ")})`)
  }
  shown.push(`Message: ${question}`)
  return [
    { role: "system", content: REWRITE },
    { role: "user", content: shown.join("\n") },
  ]
}

// The message as the search takes it without a model: with the one before it, the start of the last answer and the title of
// the open page. "Tell me more about that" holds no word to search by, and the answer before it does.
export function messageText({ question, history = [], pageTitle = null }) {
  const last = (role) => history.findLast((m) => m.role === role)?.text
  return [question, last("user"), last("assistant")?.slice(0, ANSWER_CHARS), pageTitle].filter(Boolean).join("\n")
}

// The three texts to search with and whether only sources are asked for, or null if the answer holds no such thing. Small
// models put a code fence or a word around the JSON.
export function readRewrite(answer) {
  let parsed
  try {
    parsed = JSON.parse(answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1))
  } catch {
    return null
  }
  const line = (value, most) => (typeof value === "string" ? value.trim().slice(0, most) : "")
  const queries = Array.isArray(parsed?.queries) ? parsed.queries.map((q) => line(q, 200)).filter(Boolean).slice(0, 4) : []
  const texts = [line(parsed?.question, 500), queries.join("\n"), line(parsed?.answer, 1200)]
  const sources = parsed?.sources === true
  return texts.every(Boolean) || sources ? { texts, sources } : null
}

// Workers AI answers in one of two shapes, by model.
const textOf = (reply) => reply?.choices?.[0]?.message?.content ?? reply?.response ?? ""

export async function rewrite(env, asked) {
  const reply = await env.AI.run(env.REWRITE_MODEL, {
    messages: rewriteMessages(asked),
    max_tokens: MAX_TOKENS,
    temperature: 0,
    // The models of this size think before they answer unless told not to, which takes longer than the whole search.
    chat_template_kwargs: { enable_thinking: false },
  })
  const answer = textOf(reply)
  const rewritten = readRewrite(typeof answer === "object" ? JSON.stringify(answer) : answer)
  if (!rewritten) throw new Error("the rewrite was no JSON of the asked form")
  return rewritten
}
