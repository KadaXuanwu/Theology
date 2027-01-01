# Search lab

Which search brings back the right notes of the vault, for the chat bubble and for a future debate chatbot. The findings are in [REPORT.md](REPORT.md).

The lab stands alone. It has its own packages, the site's build and deploy never touch it, and it changes nothing outside this folder. Models, caches and downloads land in `.cache/`, which is not in git.

## Setup

Python 3.12, Node 24 and [uv](https://docs.astral.sh/uv/). A graphics card with 16 GB runs everything. All commands run from this folder.

```bash
npm install
uv venv --python 3.12 .venv
uv pip install torch==2.11.0 torchvision --index-url https://download.pytorch.org/whl/cu128
uv pip install -r requirements.txt
```

Then use the Python in `.venv`. On Windows add `-X utf8`.

## See what would be sent

```bash
python search.py "isnt the bible full of copying mistakes"
python search.py "you only believe because you were born here" --use debate
python search.py "who disagrees with this" --page claims/jesus-existed --brief
```

The first run makes the index. `--brief` prints the titles only, `--current` takes the notes of this checkout, and `--no-rewrite` leaves out the small model, which is called through the `claude` command. Without that command the search goes on with the message alone.

## Run the test again

```bash
python run.py --final --all     # the table of the report. Calls no language model: their answers are saved
python run.py --final           # only the methods that need no language model
python run.py                   # the development questions
python lib/answers.py table     # in which form the notes are sent to the chat's model, from the saved verdicts
python near.py table            # the short, filtered list of links, from the saved verdicts
python lib/answers_first.py table   # the whole answers of the chat with each search, likewise
python lib/debate.py table      # the debates, likewise
python lib/report.py            # puts all of it into REPORT.md and draws the charts
python lib/check.py             # checks what is sent on the odd cases. Calls no model
```

The first run downloads up to 35 GB of models and embeds the vault with each of them.

## Check the live chat's own code

`worker.mjs` runs the search and the prompt of `../worker` itself on the lab's questions, so a change there can be checked before it is deployed.

```bash
node worker.mjs                         # with the saved rewrites. Reaches no service
node worker.mjs --rewrites search-rewrite-gemma-4-26b-a4b-it.jsonl   # with those of the live model, as it ran on a PC
node worker.mjs rewrite                 # with the live models on Cloudflare, through your `wrangler login`
GEMINI_API_KEY=... node worker.mjs gemini   # the whole answers. Stops at the daily limit and goes on the next day
```

`lib/rewritelocal.mjs` writes the rewrites of a model that runs on this PC. Cloudflare serves open models, so a small one can be tried here before it goes live.

## Which models

Every call to a language model names its version in full, from one place, `lib/llm.py`. A short name such as "opus" is refused, since it may point to an older version, and a call fails if another model answered. On 28 December 2026 these were the newest:

| | |
| --- | --- |
| `claude-opus-5-6` | Judges answers and grades notes |
| `claude-sonnet-5-6` | The second judge of the answers |
| `claude-haiku-5-5` | Rewrites the message and answers in the chat |

What was saved before that stays as it is: the test questions, the labels, the first grades, answers and verdicts are from Opus 5.5, Sonnet 5.5 and Haiku 5.5. Each saved line names its model. One file does not mix two versions of a model, so new answers of a newer version go into a file of their own.

## Try a method of your own

Add a function to `lib/methods.py` that gives a list of titles for each question, best first, and run `python run.py`. Tune on the development questions only. If it finds people or terms that nobody has judged yet, `python run.py --found` and `python lib/judge.py --topup` have them judged. That calls Opus.

## What is where

| | |
| --- | --- |
| `data/questions.json`, `followups.json`, `public.json` | The test questions, with kind, half (`dev` or `test`) and what their writer had seen |
| `data/judgements.json` | Which notes answer each question, from 1 to 3. Not named means 0 |
| `data/judgements-second.json` | The second judge's sample |
| `data/llm/judge-linked-claude-opus-5-6.jsonl` | Grades of linked people and terms that no method had found |
| `data/roles.json` | For debate messages: whether a note answers, supports, or is an objection to expect |
| `data/labels.json`, `labels-cheap.json` | The labels and written questions of every note. The second file is written by Haiku alone |
| `data/results-*.json` | The numbers of the report |
| `data/rounds.txt` | What the scripts of the rounds print, on the development questions |
| `data/llm/` | Every answer of a language model, as it came |
| `data/llm/sent-*.jsonl` | The answers and verdicts on the form of the notes: `1` to `3` held out, `de` German, `dev` to `dev3` development, `dev4` and `dev5` the short list of `near.py` |
| `data/llm/search-rewrite-*.jsonl` | The rewrites of each small model that was tried for the live chat |
| `data/source-requests.json` | Messages that ask for sources, and messages with such words that do not |
| `worker.mjs`, `lib/workervectors.py`, `lib/rewritelocal.mjs` | The live chat's own code on these questions, see above |
| `lib/send.py` | What goes to the model: the forms of a note, the lists, and the arms that were compared |
| `near.py` | The test of a short, filtered list of links, in part 8 of the report. Its two rounds stay out of `DEV` in `lib/answers.py` |
| `lib/corpus.mjs` | Reads the vault at the pinned commit, with links, headings and sources |
| `lib/baseline.mjs` | The live chat's ranking, run from its own code at that commit |
| `lib/round1.py` to `round9.py` | The rounds, as told in part 3 of the report. Rounds 3 to 5 share a file |
| `lib/scale.py`, `lib/worker-cost.mjs` | How it holds with more notes, and what it costs in JavaScript |

`data/public.json` holds 80 question titles from [Stack Exchange](https://stackexchange.com), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Each keeps its link.
