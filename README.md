# Theology

A research vault mapping arguments for and against Christianity, and the claims and evidence each one rests on.

The goal is not to prove one position over the other. It is to make every argument traceable, so a reader can follow the reasoning back to its sources and judge it themselves. The subject is Christianity. The evidence comes from wherever it comes from: biblical studies, archaeology, history, philosophy, psychology, medicine, the natural sciences.

Read it online at <a href="https://kadaxuanwu.github.io/Theology" target="_blank" rel="noopener">kadaxuanwu.github.io/Theology</a>.

## How it works

Every note is a node. Nodes link to each other with Obsidian style `[[Exact File Name]]` links, so a reasoning chain can be followed both ways: from an argument down to the evidence, or from a piece of evidence up to everything that leans on it.

| Folder | Holds |
| --- | --- |
| `Theology/Arguments For` | Arguments for Christianity from premises that do not assume it. Replies to objections are claims and sit in `Claims` |
| `Theology/Arguments Against` | Arguments that challenge it |
| `Theology/Claims` | Statements an argument depends on, used by both categories, including the replies an objection gets |
| `Theology/Evidence` | Artefacts, studies and texts a claim can point to |
| `Theology/People` | Anyone a node names: what they worked on, what they published, and what position they stated in their own words |

Each folder has a `_Template.md` with the section headings for that node type. Frontmatter carries `type`, `status` and `tags`, plus `kind` on evidence and people, `born`, `died` and `location` on people, and `points`, the author's own list of what the node must cover, shown folded at the foot of the note exactly as written.

Nothing gets proved twice. If two arguments need the same claim, the claim becomes its own node and both link to it.

## Status

`status` is a promise about the node.

| Status | Means | Set by |
| --- | --- | --- |
| `stub` | The author's own notes, any shape | By hand |
| `drafted` | The idea in the node's shape: the claim first, the argument laid out, links in place, every gap named. Unverified | The `draft-node` skill |
| `sourced` | Every factual sentence passed a cold verifier, 500 to 2000 words, sources balanced or the shortfall disclosed | The `source-node` skill |

A stub or a draft is inspiration for the sourcing run and nothing more. Its body may be rewritten from the evidence up. The `points` list is the one thing in it that binds: every point is carried with a source or reported back as not carried, and nothing edits the list but the author.

## Link direction

Links never run up the stack.

| A node in | May link to |
| --- | --- |
| `Arguments For`, `Arguments Against` | `Claims`, `Evidence`, `People`, and other arguments |
| `Claims` | `Claims`, `Evidence`, `People` |
| `Evidence` | `Evidence`, `People` |
| `People` | `People` |

One extra restriction: the `Description` of an argument may not link another argument. The argument gets stated on its own terms before anything is thrown at it. Every other section may link across.

Nothing points upward by hand, because the site fills that direction in. It works out who links to a note and lists them under "Linked from", which is why a claim does not name the arguments that lean on it.

## Rules for a node

- Every factual sentence carries a source someone else can open.
- Limits go in the node, not left out. A weak step in an argument is written down as a weak step. On an argument node the first bullet under Limits is the crux, the one premise the argument stands or falls on.
- A `sourced` node's body runs 500 to 2000 words, Related not counted, and most sit around 1000. A stub, a draft or a person node can be any length.
- At least half the sources are academic register. Advocacy publishing never carries a fact on its own.
- The author's `points` are carried or reported back, never dropped.

## Website

Every push to `main` that touches the vault rebuilds <https://kadaxuanwu.github.io/Theology> and publishes it to GitHub Pages.

The site is built by `site/build.mjs`, a small generator written for this vault. It reads the notes, resolves `[[wikilinks]]`, works out backlinks and the link graph, and writes a plain static site into `dist/`. Nothing is ever written back into the vault.

What the site gives a reader: the folder tree, working note links, backlinks on every note, hover previews, full text search, tag pages where any combination of tags can be picked, a light and dark theme, a choice of reading font, and an interactive graph of the whole vault, of one folder, or of one note and its neighbours.

The only dependency is [marked](https://marked.js.org/) for the markdown itself. `site/lib` reads the vault and writes the pages; `site/assets` is what runs in the browser.

```bash
npm ci
npm run build      # writes dist/
npm run serve      # preview at http://localhost:8080
npm run check      # build, then the tests and the link check CI runs
```

Note dates come from git history rather than file timestamps. `_Template.md` files and `.obsidian` never reach the site.

## Chat

The bubble on the site answers questions from the notes. It runs on a Cloudflare Worker in `worker/`, which holds the API key, searches the published vault for the notes that fit, gives the model the best five, and streams the answer back. The browser only ever sends the question. Asked for the sources, it copies them out of the notes the answer named, and no model writes any of that.

The search looks through the notes and through the questions each note answers, which are in `Questions/`, one small file for each note. `npm run questions` writes those that are missing or whose note has changed.

The Worker is deployed by hand rather than by CI, so no Cloudflare token is stored in this repo, and a change under `worker/` is not live until someone runs `wrangler deploy`. Building with `CHAT_ENDPOINT=""` leaves the bubble out of the site entirely, which is what a fork gets. See [worker/README.md](worker/README.md).

## Layout

```
Theology/                      the vault
Questions/                     the questions each note answers, for the search of the chat, never published as pages
Verification/                  open source checks waiting on a human, never published
site/                          the static site generator and its assets
worker/                        the Cloudflare Worker behind the chat bubble
.github/workflows/deploy.yml   builds and publishes the site on every push
.agents/skills/draft-node/     the skill that turns a stub into a draft
.agents/skills/source-node/    the skill that researches, debates, writes and fact checks a node
AI/Skills/README.md            notes on both skills
AI/Memory/                     what I should remember across sessions
AGENTS.md                      working instructions for the agent
```

Two skills build the nodes. `draft-node` is cheap: a librarian reads the vault so the draft links instead of repeating, and a drafter shapes the author's notes to template with the argument laid out, the crux named and every gap written in. `source-node` is the full pipeline: the librarian names the fields the node touches, researchers cover primary text, material evidence, scholarly consensus, the strongest opposing case and one field each from a roster that runs from medicine to cosmology, a skeptic and a theologian argue the node over that evidence with a philosopher ruling on the exchange, a writer builds the node to template, and a verifier reopens every source cold and rules on each factual sentence. Both follow the [Agent Skills](https://agentskills.io) standard and sit in `.agents/skills/`, where Codex, Cursor, Gemini CLI and GitHub Copilot look for them. An agent that reads a differently named instruction file gets a one line shim at the root that imports `AGENTS.md`. See [AI/Skills/README.md](AI/Skills/README.md).
