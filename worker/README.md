# Chat Worker

The small server behind the chat bubble. It holds the API key, finds the notes that fit a question, and streams the model's
answer back. The browser only ever sends the question and the conversation.

## What happens to a question

1. **Sources?** If the message asks for nothing but the sources, the Worker copies the source lists of the notes that the last
   answer named, word for word. No model is asked and nothing is searched. (`sources.js`)
2. **Rewrite.** A small model on Workers AI writes the message as a clear question, a few searches and the answer it would
   expect. It also says whether the message only asks for sources, in words that step 1 does not know. (`rewrite.js`)
3. **Vectors.** Workers AI turns the message and the three texts into one vector. (`vectors.js`)
4. **Search.** Every note gets a score from its nearest passage, its nearest written question and its words. (`search.js`)
5. **Answer.** Gemini gets the reader's own words, the five best notes without their source lists, and the titles of up to 20
   notes linked to them. It may ask for the text of two of those, which is a second request that the reader does not see.
   (`context.js`, `stream.js`, `providers.js`)

The written questions and what step 2 wrote are only searched with. The answering model never gets them.

Which search and which prompt won, against what, is in [search-lab/REPORT.md](../search-lab/REPORT.md).

## Deploying

The first time on a PC, from this folder:

```bash
npm install -g wrangler
wrangler login
wrangler secret put GEMINI_API_KEY   # only if the Worker has none yet
```

Then, for the first deploy and every one after it:

```bash
git pull
cd worker
wrangler deploy
```

The first deploy of this version makes the store for the vectors in Workers KV and writes its id into `wrangler.toml`. Commit
that line. Without it a deploy from another PC would not know the store.

The site has to be deployed first, since the Worker reads `chat-index.bin` from it.

If the Worker is new, put the URL that `wrangler deploy` prints into `CHAT_ENDPOINT` in `site/build.mjs`.

**The vectors make themselves.** Once a minute the Worker makes 32 of them. The whole vault needs about 12,900, so the first
time takes some 7 hours. Until 9 in 10 are there the chat searches by words alone, which works, only less well. After that a
changed or new note has its vectors a few minutes after the site is live, and is found by its words before that.

## Seeing that it works

- `https://theology-chat.kadaxuanwu.workers.dev/status` shows how many vectors are made: `have` of `want`.
- `wrangler tail` shows a line for each answer. `search` should read `rewritten, vectors`. `as written` means that the rewrite
  failed, `words` that there were no vectors, and the reason stands beside it. `sent` and `opened` name the notes, `requests`
  is how many of the day's Gemini requests the answer took, and `usage` is what Google counted.

## Going back

```bash
wrangler rollback
```

It puts the version before back in place within seconds. The site still publishes `chat-corpus.json`, the one file that the
Worker before this one reads, for exactly this. `wrangler deploy` goes forward again.

A rollback may leave the timer on. The old version has nothing for it to run, so it fails once a minute in the log and does no
harm.

## Testing with the real services

From `search-lab/`, set up as its README says:

```bash
node worker.mjs                       # the search on the lab's questions. Reaches no service
node worker.mjs rewrite               # with the live rewriting and embedding models
node worker.mjs rewrite --model <id>  # with another rewriting model
GEMINI_API_KEY=... node worker.mjs gemini   # the held-out questions through Gemini, as the chat answers them
```

The last one stops when the day's Gemini requests are used up and goes on where it was when it is run again. It uses the same
500 requests as the site, so the chat is out of answers for the rest of that day.

`wrangler dev` runs the Worker on this PC. It needs a `.dev.vars` file next to this one with `GEMINI_API_KEY=...`, which is
gitignored. `site/test.mjs` runs the whole Worker with stand-ins for all services, in CI too.

## Changing a model

All in `wrangler.toml`, then `wrangler deploy`:

- `PROVIDER` and `MODEL` answer. The providers live in `providers.js`, one async generator each.
- `REWRITE_MODEL` rewrites the message. Test one with `node worker.mjs rewrite --model <id>` first.
- `EMBED_MODEL` makes the vectors. Another one means that all vectors are made again, and words alone until they are.

The three small models that Cloudflare serves on the free plan were run on a PC in December 2026, as compressed copies, on the
428 chat questions of the lab:

| | Best note in the first five, held out | German | Unusable | Questions with words like "source" taken for a request |
| --- | --- | --- | --- | --- |
| `@cf/google/gemma-4-26b-a4b-it`, April 2026 | 153 of 159 | 9 of 9 | 0 of 428 | 0 of 79 |
| `@cf/zai-org/glm-4.7-flash`, February 2026 | 153 of 159 | 9 of 9 | 1 | 7 |
| `@cf/daily-co/phonellm-mini-alpha-2`, October 2026 | 150 of 159 | 9 of 9 | 9 | 4 |

Gemma is the newest that finds the best note in the first five for 96% of them.

## Free tier limits, and why the model is a Flash Lite

Google does not publish these. They are on your own dashboard at
<https://aistudio.google.com/rate-limit>, read 2026-08-26:

| | Gemini 3.6 Flash | Gemini 3.1 Flash Lite |
| --- | --- | --- |
| Requests per minute | 5 | ~15 |
| Requests per **day** | **20** | **500** |
| Input tokens per minute | ~250K | ~250K |

The daily number is the one that decides it. Full Flash answers more reliably,
with none of the twenty second stalls Flash Lite has, and it is still the wrong
model here: twenty questions a day is the whole site's allowance, across every
visitor. Flash Lite gives 500.

Note that `RATE_LIMIT` allows one address 6 a minute, so a
single determined visitor could spend the day's allowance in under two hours.
If that ever happens, a daily counter in Workers KV is the answer; the free KV
allowance of 1,000 writes a day is enough for one counter per day.

Do not switch to a full Flash for reliability without re-reading the RPD column.

## What a question costs

| | |
| --- | --- |
| Gemini, tokens in | about 11,900, a second request included |
| Gemini, requests | 1.25 on average: one answer in four opens a note |
| Workers AI | about 7 of the 10,000 free neurons a day, so some 1,350 messages |
| CPU time of a search | about 5 ms on a desktop PC, of the 10 ms the free plan allows |

At 500 Gemini requests a day that is 400 questions, or about 290 when the retries of stalled requests are counted. Gemini runs
out before Workers AI does. A request for sources that is known by its words costs nothing at all.

The size of the prompt does not depend on the number of notes: a test doubles the vault and checks it. The index and the vectors
do grow with it, by about 4 KB each for a note.

If the free neurons run out, Workers AI refuses and the chat searches by words until midnight UTC.

## When something fails

| What fails | What happens |
| --- | --- |
| The rewrite, or it takes over 6 seconds | The message is searched as it is, with the answer before it |
| The vector of the message, or the store, or either takes over 3 seconds | Search by words, over the notes and their written questions |
| Vectors for under 9 in 10 notes | The same |
| A note without vectors or written questions | It is found by what there is of it |
| The site | The index that is held serves on, then the copy in the store |
| Gemini, before the first word | A second try, then a plain sentence for the reader |

## Dials you can turn

Anything under `worker/` needs `wrangler deploy` before it is live. CI goes green without it. The search and the prompt were
tuned together on a few hundred questions, so run `node worker.mjs` in `search-lab/` after a change to either.

| Setting | Where | Now | What it does |
| --- | --- | --- | --- |
| `SENT`, `LISTED`, `OPENED` | `context.js` | 5, 20, 2 | Notes sent in full, titles listed, notes the model may open. The main cost dial. |
| The weights of the score | `search.js` | 1, 1, 0.1 | Nearest passage, nearest written question, words. Without a rewrite the words count 0.4. |
| `DIMS` | `vectors.js` | 256 | How many numbers of a vector are kept. 512 found no more, 128 found less. |
| `PER_RUN` | `vectors.js` | 32 | Vectors made in a minute. A run takes 4 to 7 ms of CPU time on a desktop PC, of the 10 ms allowed. Lower it if `wrangler tail` shows runs that end in `exceededCpu`. |
| `REWRITE_MS`, `EMBED_MS`, `VECTORS_MS` | `index.js` | 6 s, 3 s, 3 s | How long each step of the search may take before it is left out. |
| `TTL_MS` | `index.js` | 5 min | How long the index and the vectors are reused before the Worker looks for newer ones. |
| `FORM` | `search.js` | 1 | The form of the index. Raise it when the build and the Worker have to change together. A Worker that meets another form serves the last copy it could read, so deploy it soon after the site. |
| `maxOutputTokens` | `providers.js` | 3000 | **Not the length of an answer.** Thinking is spent out of the same budget, see below. |
| `FIRST_TOKEN_MS`, `ATTEMPTS` | `providers.js` | 12 s, 2 | How long a stalled request waits before it is given up and tried again. Measured on the live endpoint, about a quarter of free tier requests take over twenty seconds while the rest answer in two or three, and spacing them out does not change it. Only a stall before any text is tried again. |
| `temperature` | `providers.js` | 0.2 | Low, because the job is reading supplied text accurately. |
| `THINKING_LEVEL` | `wrangler.toml` | `low` | Gemini 3.x thinks by default and this task does not need it. Set to `""` to stop sending the field, for a model that rejects it. It nests as `generationConfig.thinkingConfig.thinkingLevel`; put directly in `generationConfig` the API says "Cannot find field". Gemini 2.5 models want `thinkingBudget` here instead. |
| `RATE_LIMIT`, `RATE_WINDOW_MS` | `index.js`, counted in `rate-limit.js` | 6 per minute | Per address. In memory, so a speed bump rather than a guarantee. |
| `MAX_QUESTION` | `index.js` | 1,000 characters | Longest question accepted. |
| `MAX_HISTORY`, `MAX_HISTORY_CHARS` | `index.js` | 8 messages, 6,000 characters | How much conversation is sent back, the newest first. |
| `HOLD_LIMIT` | `stream.js` | 500 characters | How long an unclosed bracket is held before it is sent as it is. |

## Why it is set up this way

**The model never sees a url.** It writes `[[Title]]` and `resolveLinks` turns that into a link from the index, so it cannot
invent one. A link it writes anyway is flattened to plain words. The only web addresses in an answer are those of the source
lists, which no model touches.

**The vectors are made in the Worker, not in the site's build.** The build would need a key for Cloudflare in GitHub. The site
publishes the list of passages with a hash of each, and the Worker makes the ones it has no vector for. Passages that did not
change are never made again.

**One vector for the message, not four.** Four found one point more in the lab and take four times the CPU time.

**The written questions are in the repo.** They live in `Questions/`, one file for each note, with a hash of the text they were
written for. `npm run questions` writes the missing and old ones. `npm run check` lists them and does not fail, since a note
without them is still found by its text.

**The files are binary.** The index holds the words of every note already cut and counted, so the Worker opens its 3.4 MB in
less than a millisecond. Reading that much JSON would take most of the CPU time of a request.

**Thinking is paid for out of `maxOutputTokens`.** This is the one that cost the
most time to find, because it does not look like a bug in anything we wrote. The
answer simply stops mid sentence, or comes back empty, and the request is a
perfectly successful 200.

Measured on the live endpoint at a ceiling of 800: as questions got harder,
`thoughtsTokenCount` climbed 259, 522, 537, 767 while `candidatesTokenCount`
was squeezed 72, 56, 77, 29. The last two total 796 against the ceiling of 800.
The answer was being crushed out by the thinking.

`wrangler tail` is what makes this visible: the logged usage block carries both
counts. If answers ever truncate again, read those two numbers before suspecting
anything else.

**Errors reach the reader as a sentence, and the log as the truth.** A quota
rejection used to arrive in the chat bubble as raw API JSON telling a visitor
to go and check somebody else's billing details. The status and the API's own
text now go to `console.log`, which means `wrangler tail`, and the reader gets
one plain line.

Worth knowing when something breaks: a wrong model id or a misplaced field used
to announce itself in the chat, which is how the `thinking_level` mistake was
caught. It is still just as visible, only in the log now rather than on the
public site. Run `wrangler tail` before assuming a deploy went cleanly.
