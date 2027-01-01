# Which search method the vault should use

Measured on 27 December 2026 on the vault as it stood at commit 9d4654a: 778 notes, of which 97 are arguments, claims and evidence ("main notes" below) and 681 are people and terms. All numbers are on questions that were held out until the end, unless a line says "development".

Contents: [1. Recommendation](#1-recommendation) · [2. Every method in one table](#2-every-method-in-one-table) · [3. Round by round](#3-round-by-round) · [4. What was not tried](#4-what-was-not-tried) · [5. Ten questions side by side](#5-ten-questions-side-by-side) · [6. How it was measured](#6-how-it-was-measured-and-what-the-numbers-cannot-show) · [7. The switch, and your choices](#7-the-switch-and-your-choices) · [8. How much of each note to send](#8-how-much-of-each-note-to-send)

## 1. Recommendation

**Chat bubble.** A small model first rewrites the reader's message as a clear question, a few searches and a short expected answer. These are searched by vectors, by keywords, and against questions that were written for each note in advance. The best five notes go to the answering model without their source list and Related, with the titles of 20 notes linked to them, of which it may open two. The catalogue of all notes goes.

The numbers in parts 1 to 7 are from the first comparison, where the five notes went in full with one line each for the next twelve. [Part 8](#8-how-much-of-each-note-to-send) compares that with four shorter or longer forms. The answers came out level, and the new form uses 6% less text and 1.25 calls for a question.

| | Today | Recommended |
| --- | --- | --- |
| Right and useful answers, 159 covered questions | 71% (64 to 78) | **92% (87 to 95)** |
| A note that answers is sent in full | 82% (75 to 87) | **98% (95 to 99)** |
| Says so when the vault has nothing, 40 questions | 82% (68 to 91) | **98% (87 to 100)** |
| Tokens for a question | 56,500 | **12,600**, and about 800 in and 390 out for the rewrite |
| Money a month at 350 questions a day, on Gemini's paid tier | $180 | **$40**, and $0 to $13 for the rewrite |

Numbers in brackets are 95% intervals. Your target was that 95% of the covered questions get an answering note, with a smaller prompt than today. It is met.

The price is one more model call before the answer starts, 2.6 seconds with the model used here, and an index that must follow the notes.

If you want less machinery, both halves work alone, and they come out level:

- **No rewrite, with vectors:** 85% right answers (79 to 90). No extra model call and no wait. It is weakest on follow-ups.
- **Rewrite, no vectors:** 84% (78 to 89). No vector index and no embedding service, only one more model call. It fails in German.

**Debate chatbot.** Give it the same index as a tool. The bot writes its own searches, so it needs no separate rewrite. Each search returns five notes of up to 6,000 characters with their sources, limits, strongest counter and links. Against today's ranking behind the same tool:

- It reads 24,300 tokens in a turn instead of 77,000.
- It saw the best note for all 80 covered messages, against 92% with today's ranking.
- **Its replies were not measurably better:** 85% met the point, against 86%. Opus searches four to five times in a turn and makes up for a bad ranking. What you gain is two thirds less to read.
- Without vectors the replies were worse: 74%, which is 12 points less than with today's ranking (4 to 22).

![Best note among the first five, by method](charts/search.png)

The dashed line is the 95% target. The debate side of the chart is a single search with the whole message, not a full turn of the bot.

### What the finalists cost

At 350 questions a day, which is 10,640 a month. Tokens at 4.24 characters each, the rate that [worker/README.md](../worker/README.md) measured on Gemini.

| | Today | Vectors, no rewrite | Rewrite, no vectors | Rewrite + vectors |
| --- | --- | --- | --- | --- |
| Tokens in the prompt | 56,511 | 12,579 | 13,327 | 12,629 |
| Tokens for the rewrite | none | none | 803 in, 387 out | 803 in, 387 out |
| Questions a minute inside 250,000 tokens | 4 | 19 | 18 | 18 |
| Gemini, free tier | $0 | $0 | $0 | $0 |
| Gemini 3.5 Flash Lite, paid, prompts only | $180 | $40 | $43 | $40 |
| The rewrite on the same Gemini model, paid | none | none | $13 | $13 |
| The rewrite on Cloudflare instead | none | none | $0, inside the free 10,000 neurons a day | the same |
| Embedding the messages | none | $0 | none | $0 |
| Time with Haiku, seconds, average | 6.1 | 5.4 | 2.7 + 6.7 | 2.7 + 6.7 |
| Search in JavaScript on this PC, milliseconds | 16 | 11 | not timed | about 40 |
| Index to load | 2.4 MB | 8.4 MB more | 1.6 MB more | 8.4 MB more |
| Time to embed the whole index, once | none | 45 s on this PC's graphics card | none | 45 s |
| Needs | Gemini key | and an embedding service | and a second model call | both |
| Prompt at 2,000 notes | 117,600 tokens, $375 a month | about the same as now | about the same as now | about the same as now |
| Index at 2,000 notes | 6 MB | 22 MB, 25 ms a search | 4 MB | 22 MB |

The answer itself costs about the same in every column and is left out of the money. Today's 16 ms include putting the prompt together. "About 40" is four searches of 11 ms, worked out and not timed. Sizes at 2,000 notes are scaled up from today's, except the vectors (18.2 MB) and the 25 ms, which were measured on a copied index.

Where the prices come from, all read on 27 December 2026:

- [Gemini](https://ai.google.dev/gemini-api/docs/pricing): Gemini 3.5 Flash Lite is free on the free tier, else $0.30 for a million tokens in and $2.50 out. Google does not publish the free tier's limits. 500 requests a day and about 250,000 tokens a minute are from [worker/README.md](../worker/README.md), which read them on 26 August 2026 for Gemini 3.1 Flash Lite. Your dashboard has the ones for 3.5.
- [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/): 10,000 neurons a day are free. Qwen3-Embedding-0.6B costs 1,075 neurons for a million tokens, so 350 messages need about 100 a day and the whole index about 550 once. A rewrite on `glm-4.7-flash` (5,500 in, 36,400 out for a million tokens) comes to about 18.5 neurons, or 6,500 a day at 350 questions. That model was not tested here.
- [Workers](https://developers.cloudflare.com/workers/platform/limits/): the free plan allows 10 ms of CPU time and 50 outside calls for a request, and 128 MB of memory. [The paid plan](https://developers.cloudflare.com/workers/platform/pricing/) starts at $5 a month.
- [Vectorize](https://developers.cloudflare.com/vectorize/platform/pricing/), Cloudflare's vector database: the free plan stores 5 million numbers. This index has 6.7 million, so it needs the paid plan, where 10 million are included.

**Writing the questions for each note** is paid once. For the whole vault it took Haiku 1.8 million tokens in and 0.5 million out, which would be about $2 at the Gemini prices above.

**The free tier has a catch.** If Gemini also does the rewrite, each question uses two of the 500 free requests a day. That is 250 questions a day at most, and about 180 with the retries that the README counts. So the rewrite should run on another model.

**When a note changes.** Today the site is built again and the Worker reads the new file within ten minutes. That can stay. What is new is that the changed passages need new vectors. A main note has 26 passages on average, which took about 5 seconds on 4 threads of this PC's processor. The written questions need a look only when the note's argument changes. [Part 7](#7-the-switch-and-your-choices) has the ways to do it.

**At 2,000 notes.** To see the trend, notes that do not answer a question were taken away at random. How often the best note is among the first five:

| | 194 notes | 389 notes | 778 notes |
| --- | --- | --- | --- |
| Chat, today | 83% | 78% | 72% |
| Chat, vectors, no rewrite | 98% | 96% | 93% |
| Chat, recommended | 100% | 100% | 98% |
| Debate, today | 82% | 77% | 68% |
| Debate, recommended | 99% | 98% | 95% |

Today's ranking loses 5 to 9 points each time the vault doubles, and the recommended one 0 to 3. 2,000 notes are not quite one and a half doublings away.

## 2. Every method in one table

How to read it:

- **In 5, in 8:** how often a note with the best grade for the question is among the first five or eight. Brackets are 95% intervals.
- **Order:** nDCG@8, a score from 0 to 1 for how high all the fitting notes stand. It tells methods apart better than the shares do.
- **Gain on today:** the difference in order, question by question, with its 95% interval.
- **Real people:** 32 titles of questions that people asked on Stack Exchange, word for word.

159 chat questions and 80 debate messages. The method names are the ones that `run.py` prints.

<!-- search -->

| Method | Needs when asked | Chat: in 5 | Chat: in 8 | Chat: order | Chat: order, gain on today | Debate: in 5 | Debate: in 8 | Debate: order | Debate: order, gain on today | Real people: in 5 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| today | nothing | 72% | 78% (71 to 84) | .46 |  | 68% | 74% (63 to 82) | .40 |  | 50% |
| bm25 | nothing | 79% | 82% (76 to 88) | .56 | +.10 (0.07 to 0.14) | 72% | 79% (69 to 86) | .50 | +.11 (0.07 to 0.14) | 44% |
| bm25+questions | nothing | 86% | 89% (83 to 93) | .63 | +.17 (0.13 to 0.20) | 74% | 78% (67 to 85) | .53 | +.13 (0.09 to 0.18) | 56% |
| vectors MiniLM | embedding | 82% | 87% (81 to 92) | .56 | +.11 (0.07 to 0.14) | 82% | 86% (77 to 92) | .56 | +.17 (0.12 to 0.21) | 59% |
| vectors bge-small | embedding | 81% | 84% (78 to 89) | .56 | +.10 (0.07 to 0.13) | 76% | 80% (70 to 87) | .51 | +.11 (0.06 to 0.16) | 66% |
| vectors bge-m3 | embedding | 85% | 88% (82 to 92) | .61 | +.15 (0.11 to 0.18) | 81% | 82% (73 to 89) | .53 | +.14 (0.10 to 0.18) | 69% |
| vectors arctic-m-v2 | embedding | 86% | 89% (84 to 93) | .61 | +.15 (0.12 to 0.19) | 80% | 82% (73 to 89) | .55 | +.16 (0.11 to 0.20) | 72% |
| vectors gemma-2 | embedding | 83% | 89% (83 to 93) | .60 | +.14 (0.10 to 0.17) | 84% | 85% (76 to 91) | .51 | +.11 (0.07 to 0.15) | 62% |
| vectors voyage-4-nano | embedding | 88% | 91% (85 to 94) | .66 | +.20 (0.17 to 0.24) | 80% | 89% (80 to 94) | .59 | +.20 (0.15 to 0.24) | 78% |
| vectors harrier-0.6b | embedding | 86% | 92% (87 to 96) | .62 | +.16 (0.12 to 0.20) | 82% | 84% (74 to 90) | .55 | +.15 (0.10 to 0.20) | 78% |
| vectors qwen-0.6b | embedding | 86% | 89% (84 to 93) | .65 | +.19 (0.16 to 0.22) | 86% | 90% (81 to 95) | .60 | +.20 (0.16 to 0.24) | 84% |
| vectors qwen-4b | embedding | 89% | 92% (87 to 96) | .70 | +.24 (0.20 to 0.28) | 90% | 90% (81 to 95) | .66 | +.26 (0.21 to 0.30) | 81% |
| vectors qwen-0.6b, whole notes | embedding | 80% | 84% (77 to 89) | .60 | +.14 (0.10 to 0.17) | 75% | 81% (71 to 88) | .51 | +.11 (0.07 to 0.16) | 41% |
| vector database, hybrid | embedding | 84% | 91% (85 to 94) | .63 | +.17 (0.14 to 0.20) | 84% | 85% (76 to 91) | .60 | +.20 (0.16 to 0.24) | 66% |
| sparse | nothing | 82% | 85% (79 to 90) | .60 | +.14 (0.10 to 0.17) | 75% | 81% (71 to 88) | .53 | +.13 (0.09 to 0.17) | 56% |
| late interaction | embedding | 88% | 91% (85 to 94) | .63 | +.17 (0.14 to 0.21) | 78% | 82% (73 to 89) | .52 | +.12 (0.08 to 0.17) | 66% |
| late interaction+questions | embedding | 89% | 95% (90 to 97) | .72 | +.26 (0.22 to 0.30) | 82% | 86% (77 to 92) | .61 | +.21 (0.17 to 0.26) | 66% |
| word vectors+questions+bm25 | nothing | 89% | 91% (86 to 95) | .67 | +.21 (0.18 to 0.25) | 81% | 81% (71 to 88) | .59 | +.20 (0.15 to 0.24) | 69% |
| fusion bm25 + vectors | embedding | 85% | 89% (83 to 93) | .64 | +.18 (0.15 to 0.21) | 84% | 86% (77 to 92) | .60 | +.20 (0.16 to 0.23) | 72% |
| bge-m3+questions | embedding | 91% | 96% (91 to 98) | .71 | +.25 (0.21 to 0.29) | 88% | 88% (78 to 93) | .63 | +.23 (0.19 to 0.28) | 81% |
| bge-m3+questions+bm25 | embedding | 94% | 95% (90 to 97) | .73 | +.27 (0.24 to 0.31) | 81% | 88% (78 to 93) | .66 | +.26 (0.22 to 0.31) | 78% |
| arctic-m-v2+questions | embedding | 94% | 96% (91 to 98) | .72 | +.26 (0.22 to 0.30) | 89% | 90% (81 to 95) | .65 | +.25 (0.21 to 0.30) | 69% |
| arctic-m-v2+questions+bm25 | embedding | 92% | 97% (93 to 99) | .73 | +.27 (0.24 to 0.31) | 88% | 90% (81 to 95) | .68 | +.28 (0.24 to 0.33) | 69% |
| gemma-2+questions | embedding | 90% | 93% (88 to 96) | .70 | +.24 (0.20 to 0.28) | 89% | 90% (81 to 95) | .63 | +.23 (0.19 to 0.27) | 72% |
| gemma-2+questions+bm25 | embedding | 91% | 94% (90 to 97) | .73 | +.27 (0.23 to 0.30) | 86% | 91% (83 to 96) | .66 | +.26 (0.22 to 0.30) | 72% |
| voyage-4-nano+questions | embedding | 92% | 94% (90 to 97) | .74 | +.28 (0.24 to 0.32) | 91% | 95% (88 to 98) | .68 | +.29 (0.24 to 0.33) | 75% |
| voyage-4-nano+questions+bm25 | embedding | 92% | 95% (90 to 97) | .75 | +.29 (0.26 to 0.33) | 86% | 95% (88 to 98) | .71 | +.31 (0.27 to 0.35) | 75% |
| qwen-0.6b+questions | embedding | 93% | 96% (92 to 98) | .73 | +.27 (0.23 to 0.31) | 89% | 90% (81 to 95) | .67 | +.27 (0.22 to 0.31) | 81% |
| qwen-0.6b+questions+bm25 | embedding | 93% | 95% (90 to 97) | .75 | +.29 (0.25 to 0.32) | 88% | 90% (81 to 95) | .69 | +.29 (0.25 to 0.33) | 75% |
| qwen-4b+questions | embedding | 94% | 95% (90 to 97) | .77 | +.32 (0.28 to 0.36) | 92% | 94% (86 to 97) | .73 | +.33 (0.28 to 0.37) | 81% |
| qwen-4b+questions+bm25 | embedding | 94% | 95% (90 to 97) | .78 | +.32 (0.28 to 0.36) | 88% | 91% (83 to 96) | .73 | +.33 (0.29 to 0.37) | 81% |
| links | embedding | 95% | 97% (93 to 99) | .75 | +.29 (0.26 to 0.33) | 89% | 90% (81 to 95) | .69 | +.29 (0.25 to 0.33) | 72% |
| reranked by bge-base | embedding and reranker | 94% | 96% (91 to 98) | .74 | +.28 (0.25 to 0.32) | 86% | 86% (77 to 92) | .68 | +.28 (0.24 to 0.33) | 75% |
| reranked by bge-v2-m3 | embedding and reranker | 96% | 96% (92 to 98) | .75 | +.29 (0.25 to 0.32) | 88% | 88% (78 to 93) | .68 | +.28 (0.24 to 0.32) | 72% |
| reranked by gte-modernbert | embedding and reranker | 93% | 95% (90 to 97) | .76 | +.30 (0.27 to 0.34) | 89% | 91% (83 to 96) | .70 | +.30 (0.26 to 0.35) | 69% |
| reranked by hs-1 | embedding and reranker | 92% | 95% (90 to 97) | .74 | +.28 (0.24 to 0.31) | 85% | 85% (76 to 91) | .68 | +.28 (0.24 to 0.33) | 75% |
| labels, strict query | language model | 90% | 92% (87 to 95) | .67 | +.21 (0.17 to 0.25) | 80% | 81% (71 to 88) | .55 | +.15 (0.09 to 0.21) | 66% |
| labels, soft query | language model | 91% | 92% (87 to 96) | .68 | +.22 (0.18 to 0.26) | 81% | 82% (73 to 89) | .56 | +.16 (0.10 to 0.21) | 72% |
| labels + vectors | embedding and language model | 95% | 96% (92 to 98) | .76 | +.30 (0.27 to 0.34) | 89% | 91% (83 to 96) | .71 | +.32 (0.27 to 0.36) | 81% |
| model picks from the list | language model | 88% | 89% (84 to 93) | .62 | +.16 (0.12 to 0.20) | 91% | 91% (83 to 96) | .64 | +.24 (0.19 to 0.29) | 69% |
| model picks from described list | language model | 89% | 89% (83 to 93) | .62 | +.16 (0.12 to 0.20) | 94% | 94% (86 to 97) | .65 | +.26 (0.21 to 0.30) | 59% |
| model picks, then vectors | embedding and language model | 97% | 99% (97 to 100) | .78 | +.32 (0.29 to 0.36) | 96% | 96% (90 to 99) | .78 | +.38 (0.34 to 0.42) | 91% |
| rewritten, bm25+questions | language model | 96% | 99% (96 to 100) | .81 | +.35 (0.31 to 0.38) | 90% | 94% (86 to 97) | .71 | +.31 (0.27 to 0.36) | 84% |
| **rewritten, vectors** | embedding and language model | 98% | 100% (98 to 100) | .83 | +.37 (0.33 to 0.41) | 95% | 99% (93 to 100) | .78 | +.38 (0.33 to 0.42) | 94% |
| rewritten by Qwen3-4B, vectors | embedding and language model | 98% | 99% (96 to 100) | .79 | +.33 (0.29 to 0.37) | 91% | 94% (86 to 97) | .73 | +.33 (0.29 to 0.38) | 84% |
| rewritten, one short vector | embedding and language model | 97% | 99% (97 to 100) | .82 | +.36 (0.33 to 0.40) | 92% | 96% (90 to 99) | .74 | +.35 (0.30 to 0.39) | 97% |
| rewritten, vectors, links | embedding and language model | 98% | 99% (97 to 100) | .83 | +.37 (0.34 to 0.41) | 94% | 98% (91 to 99) | .78 | +.38 (0.34 to 0.43) | 91% |
| rewritten, vectors, reranked | embedding, reranker and language model | 97% | 99% (97 to 100) | .83 | +.37 (0.33 to 0.41) | 95% | 95% (88 to 98) | .77 | +.37 (0.32 to 0.42) | 91% |

<!-- end of search -->

Today's row is kinder than the live chat. It counts the first eight, but the live chat stops at 90,000 characters and sent only six notes in the median.

<details><summary>What each method is</summary>

<!-- ideas -->

- `today`: The live chat: counts words, no weight for rare ones.
- `bm25`: Standard keyword ranking, tuned: rare words weigh more, word endings cut, title and tags count extra.
- `bm25+questions`: The same, with the written questions of each note in its index.
- `vectors MiniLM`: One vector for each passage, best passage counts (sentence-transformers/all-MiniLM-L6-v2).
- `vectors bge-small`: One vector for each passage, best passage counts (BAAI/bge-small-en-v1.5).
- `vectors bge-m3`: One vector for each passage, best passage counts (BAAI/bge-m3).
- `vectors arctic-m-v2`: One vector for each passage, best passage counts (Snowflake/snowflake-arctic-embed-m-v2.0).
- `vectors gemma-2`: One vector for each passage, best passage counts (google/embeddinggemma-2).
- `vectors voyage-4-nano`: One vector for each passage, best passage counts (MongoDB/voyage-4-nano).
- `vectors harrier-0.6b`: One vector for each passage, best passage counts (microsoft/harrier-oss-v1-0.6b).
- `vectors qwen-0.6b`: One vector for each passage, best passage counts (Qwen/Qwen3-Embedding-0.6B).
- `vectors qwen-4b`: One vector for each passage, best passage counts (Qwen/Qwen3-Embedding-4B).
- `vectors qwen-0.6b, whole notes`: One vector for each note.
- `vector database, hybrid`: LanceDB with its own full text search and rank fusion over the same qwen-0.6b vectors.
- `sparse`: Learned word weights (opensearch doc-v3-distill): the note is expanded at indexing, the message needs no model.
- `late interaction`: GTE-ModernColBERT: every word of the message against every word of a passage.
- `late interaction+questions`: The same with the written questions.
- `word vectors+questions+bm25`: A table of word vectors (potion-base-8M) that needs no model at question time, with questions and keywords.
- `fusion bm25 + vectors`: The usual hybrid: rank fusion of bm25 and qwen-0.6b vectors.
- `bge-m3+questions`: Best passage plus best written question.
- `bge-m3+questions+bm25`: The same plus 0.4 of the keyword score.
- `arctic-m-v2+questions`: Best passage plus best written question.
- `arctic-m-v2+questions+bm25`: The same plus 0.4 of the keyword score.
- `gemma-2+questions`: Best passage plus best written question.
- `gemma-2+questions+bm25`: The same plus 0.4 of the keyword score.
- `voyage-4-nano+questions`: Best passage plus best written question.
- `voyage-4-nano+questions+bm25`: The same plus 0.4 of the keyword score.
- `qwen-0.6b+questions`: Best passage plus best written question.
- `qwen-0.6b+questions+bm25`: The same plus 0.4 of the keyword score.
- `qwen-4b+questions`: Best passage plus best written question.
- `qwen-4b+questions+bm25`: The same plus 0.4 of the keyword score.
- `links`: qwen-0.6b+questions+bm25, then a walk over the links between notes.
- `reranked by bge-base`: The best 20 of qwen-0.6b+questions+bm25 read again by BAAI/bge-reranker-base, both scores added.
- `reranked by bge-v2-m3`: The best 20 of qwen-0.6b+questions+bm25 read again by BAAI/bge-reranker-v2-m3, both scores added.
- `reranked by gte-modernbert`: The best 20 of qwen-0.6b+questions+bm25 read again by Alibaba-NLP/gte-reranker-modernbert-base, both scores added.
- `reranked by hs-1`: The best 20 of qwen-0.6b+questions+bm25 read again by hindsight-ai/hs-rerank-1, both scores added.
- `labels, strict query`: The model writes a query on labels, as in JQL; matches ranked by its search words.
- `labels, soft query`: The same, but a note that matches some of the fields still counts.
- `labels + vectors`: qwen-0.6b+questions+bm25 plus 0.3 of the label match.
- `model picks from the list`: Haiku reads one line for each of the 97 main notes and picks up to eight.
- `model picks from described list`: The same with a plain description and the objections in each line.
- `model picks, then vectors`: The picks first, then qwen-0.6b+questions+bm25.
- `rewritten, bm25+questions`: Haiku rewrites the message as a clear question, searches and a drafted answer; all are searched by bm25+questions, with no vectors.
- `rewritten, vectors`: The same texts, each searched by qwen-0.6b+questions+bm25, scores added.
- `rewritten by Qwen3-4B, vectors`: The same, but a small open model on this PC does the rewriting.
- `rewritten, one short vector`: The mean of the four vectors, cut to 512 numbers, so one lookup in the index does.
- `rewritten, vectors, links`: rewritten, vectors, then the walk over the links between notes.
- `rewritten, vectors, reranked`: The best 20 of rewritten, vectors read again by gte-reranker-modernbert-base with the clear question.

<!-- end of ideas -->

</details>

### The whole thing: answers from what each method sends

A search can look good and still not help. So for today's method and the finalists, a small model (Haiku 5.5) answered all 199 held-out chat questions from exactly what would be sent. Opus judged the answers without knowing which method they came from.

![Right answers and tokens](charts/answers.png)

<!-- answers -->

| What is sent | Tokens | A note that answers is sent in full | Right and useful answer | Gain on today | Every statement stands in the notes | Something that matters does not | Names a note that does not fit | Not covered: says so |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Today | 56,511 | 82% (75 to 87) | 71% (64 to 78) |  | 56% (49 to 63) | 6% | 7% | 82% (68 to 91) |
| Vectors, no rewrite, five notes | 12,579 | 95% (90 to 97) | 85% (79 to 90) | +14 points (+5 to +23) | 69% (63 to 75) | 4% | 3% | 98% (87 to 100) |
| Vectors, no rewrite, three notes | 7,963 | 93% (88 to 96) | 79% (72 to 84) | +8 points (-1 to +16) | 71% (65 to 77) | 3% | 7% | 92% (80 to 97) |
| Keywords + written questions, five notes | 11,481 | 89% (84 to 93) | 72% (65 to 79) | +1 points (-8 to +10) | 69% (62 to 75) | 5% | 4% | 98% (87 to 100) |
| Rewrite, no vectors, five notes | 13,327 | 98% (95 to 99) | 84% (78 to 89) | +13 points (+4 to +22) | 69% (62 to 75) | 2% | 4% | 98% (87 to 100) |
| **Rewrite + vectors, five notes (recommended)** | 12,629 | 98% (95 to 99) | 92% (87 to 95) | +21 points (+13 to +28) | 68% (62 to 74) | 2% | 2% | 98% (87 to 100) |

<!-- end of answers -->

- Today's catalogue does help the answer to name a right note (93% do, against 97% for the recommended one). But naming a note is not answering: the text of the right note was not there.
- The gain from the rewrite on top of vectors is small and only just clear: 5.5 points over all 199 questions (0.5 to 10.6).
- In about a third of its answers the small model says something that the notes do not (44% today). Mostly it is a small thing. Better search lowered the serious cases from 6% to 2%.

### The debate chatbot, played by Opus

101 held-out messages. The bot searched up to three times in a turn, with one to four searches each time.

<!-- debate -->

| Search behind the tool | Tokens read in a turn | Searches in a turn | Best note seen | Share of all fitting notes seen | Reply meets the point | Difference to today | Every fact stands in the notes | Limits named rightly | Expects fitting objections | Not covered: says so |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Today's ranking, eight notes in full for each search | 76,958 | 4.64 | 92% (85 to 97) | 59% | 86% (77 to 92) |  | 67% (58 to 76) | 100% | 100% | 8 of 21 |
| **Vectors + questions + keywords, five notes for each search (recommended)** | 24,298 | 4.75 | 100% (95 to 100) | 70% | 85% (76 to 91) | -1 points (-10 to +8) | 68% (59 to 77) | 96% | 98% | 7 of 21 |
| The same without vectors | 26,796 | 5.2 | 99% (93 to 100) | 66% | 74% (63 to 82) | -12 points (-22 to -4) | 68% (59 to 77) | 89% | 99% | 11 of 21 |

<!-- end of debate -->

**With every search, the bot is bad at admitting that the vault has nothing.** It did so for only 7 to 11 of 21 messages. That is a matter of its instructions, not of the search.

### By kind of question

![Today and the recommended method by kind of question](charts/kinds.png)

How often the best note is among the first five. Kinds with five questions or fewer are left out. The groups are small, so read a difference of 10 points as nothing.

<!-- kinds -->

| Use | Kind of question | How many | Today | Vectors, no rewrite | Recommended |
| --- | --- | --- | --- | --- | --- |
| chat | person or term | 18 | 83% | 94% | 94% |
| chat | synonyms | 20 | 50% | 90% | 100% |
| chat | from a page | 17 | 100% | 100% | 100% |
| chat | plain | 33 | 61% | 97% | 100% |
| chat | half remembered | 18 | 89% | 100% | 100% |
| chat | several notes | 15 | 80% | 100% | 100% |
| chat | typos | 17 | 71% | 88% | 94% |
| chat | follow-up | 19 | 63% | 74% | 95% |
| debate | several turns | 16 | 75% | 81% | 94% |
| debate | loaded or misquoted | 15 | 53% | 87% | 93% |
| debate | close but not covered | 9 | 44% | 89% | 89% |
| debate | several at once | 14 | 71% | 86% | 93% |
| debate | objection | 25 | 76% | 92% | 100% |

<!-- end of kinds -->

### German

Fifteen German questions were held out, nine of them covered. That is enough to see a failure and not enough for a percentage.

<!-- german -->

| Method | In the first 5 | In the first 8 | Order |
| --- | --- | --- | --- |
| today | 1 of 9 | 2 of 9 | .15 |
| bm25+questions | 2 of 9 | 2 of 9 | .16 |
| qwen-0.6b+questions+bm25 | 7 of 9 | 8 of 9 | .56 |
| rewritten, bm25+questions | 4 of 9 | 4 of 9 | .23 |
| rewritten by Qwen3-4B, vectors | 8 of 9 | 8 of 9 | .75 |
| rewritten, vectors | 8 of 9 | 9 of 9 | .81 |

<!-- end of german -->

Everything that rests on words alone fails, since the notes are in English. Vectors work across the two languages.

### How much the steps with a language model vary

The search with a rewrite ran three times on 109 covered questions. The best note was among the first five for 96%, 96% and 95%, and 4.3 of the 5 notes were the same from run to run. Without vectors it was 93%, 92% and 92%.

The answers, and their judging, ran three times on a sample:

<!-- repeats -->

| Use | What is sent | Covered questions | Run 1 | Run 2 | Run 3 |
| --- | --- | --- | --- | --- | --- |
| chat | Today | 35 | 69% | 66% | 71% |
| chat | Vectors, no rewrite, five notes | 35 | 80% | 89% | 86% |
| chat | Vectors, no rewrite, three notes | 35 | 80% | 77% | 83% |
| chat | Keywords + written questions, five notes | 35 | 77% | 71% | 71% |
| chat | Rewrite, no vectors, five notes | 35 | 83% | 80% | 94% |
| chat | **Rewrite + vectors, five notes (recommended)** | 35 | 86% | 77% | 97% |
| debate | Today | 21 | 67% | 86% | 62% |
| debate | **Vectors + questions + keywords (recommended)** | 21 | 90% | 90% | 81% |
| debate | The same without vectors | 21 | 67% | 86% | 71% |

<!-- end of repeats -->

So a single run of 35 questions can move by 20 points. The recommended method stayed ahead of today's in each run, but its lead over the two simpler ones did not hold in each.

## 3. Round by round

These numbers are on the development questions: 156 for the chat and 113 for the debate, all covered. "Order" is nDCG@8, chat then debate. Each round was chosen by looking at what the one before still missed.

| Round | Idea | Order | Kept? |
| --- | --- | --- | --- |
| 1 | Today's ranking | .45 / .38 | The baseline |
| 1 | Tuned keyword ranking (BM25): rare words weigh more, title and tags count extra | .58 / .46 | Yes, as a part |
| 1 | Vectors, one for each passage, nine open models | .57 to .74 / .46 to .64 | Yes. Qwen3 0.6B is the best small one, .68 / .58, level with voyage-4-nano |
| 1 | Learned word weights (sparse) | .61 / .48 | No, weaker than vectors |
| 1 | Main notes always before people and terms | .56 / .55 with Qwen3 | No. Every method got worse: many questions are about a person or a term |
| 2 | **Questions written for each note in advance**, added to keywords | .64 / .52 | Yes |
| 2 | The same, added to vectors | .76 / .66 | Yes. It helped every embedding model |
| 2 | Only the written questions, without the text of the notes | .64 / .50 | No |
| 3 | Vectors, questions and a little of the keyword score | .77 / .68 | Yes |
| 3 | The usual way to mix, by rank | .75 / .65 | No |
| 4 | Links between notes: neighbours, or a walk along the links | .75 to .78 / .65 to .67 | No, no clear gain |
| 4 | Four rerankers that read the best 20 again, alone | .65 to .73 / .54 to .60 | No, all worse than no reranker |
| 4 | The same, added to the first score | .76 to .78 / .65 to .67 | No |
| 5 | Late interaction (every word against every word), with questions | .74 / .59 | No |
| 5 | Word vectors that need no model at question time, with questions and keywords | .68 / .57 | No, though it is the best method that calls nothing |
| 6 | **Labels queried like JQL**, a model writes the query | .59 / .50 | No |
| 6 | The same, half matches count too | .61 / .51 | No |
| 6 | Vectors and labels together | .78 / .69 | No, no clear gain |
| 6 | A model reads a list of the 97 main notes and picks | .61 / .59 to .61 | No |
| 6 | Its picks first, then vectors | .78 / .74 | No. Good, but 26,000 tokens for each question, and it grows with the vault |
| 7 | Learned mixing, one vector for a whole note, mean of the best three questions | .77 to .78 / .67 to .68 | No, inside the noise |
| 8 | **The message rewritten by a small model** | .84 / .74 | Yes, +.07 (.05 to .09) and +.06 (.03 to .08) on round 3 |
| 8 | The rewrite without vectors | .81 / .69 | As the simpler choice |
| 9 | After the rewrite: links, two rerankers, late interaction, a second search from the best notes, a larger embedding model | .83 to .85 / .72 to .75 | No |

**The three ideas you named:**

- **Vector database.** LanceDB with its own mix of keywords and vectors reached .63 / .60 on the held-out questions, against .46 / .40 today. A clear gain, but a database only stores vectors and finds the nearest ones quickly. With 13,000 vectors, going through all of them takes 11 ms. What matters is what is embedded and how the scores are mixed.
- **Labels like JQL.** Every note got topics from a list of 55, and its field, books, people and things. A model turned each message into a query on them. It beat today's ranking, and it fails on order: a query matches 52 notes in the median, and nothing in a label says which of them answers best.
- **A combination.** This is the recommendation. The labels that pay are not topics but whole questions, as a reader would ask them.

**What the written questions are.** Each main note has 15 questions in readers' words, about six objections it deals with and a plain description. A person or term has about four questions and three objections. Three questions and the description bring .74 of the .77. Written by Haiku instead of Opus and Sonnet they bring .75. `data/labels.json` has them all.

**What in the rewrite helps.** The clear question, the searches and the expected answer each help. The searches alone do as well as all three together (.84 / .74), so a cheaper rewrite that only writes searches should do. That was seen on development questions only.

**A small open model can do the rewrite.** Qwen3 4B, run on this PC, gave .79 / .73 on the held-out questions, against .83 / .78 with Haiku and .75 / .69 without a rewrite.

**The vectors can be small.** 512 numbers of 8 bits each lose nothing. 256 lose .02 to .03.

**Where the rounds ended.** Seven ideas after the rewrite brought nothing that held: labels, a model's picks, links, rerankers, late interaction, a second search and a larger embedding model. Two of them, the links and one reranker, gave the chat a slightly better order on the development questions (+.013 and +.016). On the held-out questions that was +.006, inside the noise, and nothing.

One result goes against what is published. [Weller and others](https://arxiv.org/abs/2309.08541) found that such expansions help weak search models and generally harm strong ones, and advise them where the target text differs much from what a model was trained on. Here they helped every model, the strong ones too. Writing questions into the index is an old idea ([Nogueira and others, 2019](https://arxiv.org/abs/1904.08375)), and so is searching with a drafted answer ([Gao and others, 2022](https://arxiv.org/abs/2212.10496); [Wang and others, 2023](https://arxiv.org/abs/2303.07678)).

## 4. What was not tried

**Needs a paid service or a key.** Prices are for a million tokens. The index has about 505,000 tokens and a month of messages about 3 million, so any of the embedding models would cost cents. All of them need an account and a key. Pages read on 27 December 2026.

| Service | Price | Limits | Nearest thing tried |
| --- | --- | --- | --- |
| [Voyage 4](https://docs.voyageai.com/docs/pricing) | large $0.12, middle $0.06, lite $0.02. The first 200 million tokens are free | [2,000 requests and 3 to 16 million tokens a minute](https://docs.voyageai.com/docs/rate-limits) on the first paid step | Its small open sister, voyage-4-nano: level with Qwen3 0.6B |
| [Gemini Embedding 2](https://ai.google.dev/gemini-api/docs/pricing) | $0.20 on the paid tier, free on the free tier | Shown only in your own dashboard | embeddinggemma-2, also from Google |
| [OpenAI text-embedding-3](https://developers.openai.com/api/docs/models/text-embedding-3-large) | large $0.13, [small $0.02](https://developers.openai.com/api/docs/models/text-embedding-3-small) | Free step: 100 requests a minute, 2,000 a day | Qwen3 4B |
| [Cohere Embed 5](https://www.eesel.ai/blog/cohere-embed-5-pricing) | Pro $0.12, Fast $0.08. From a third party, since Cohere's own page did not show the price | [2,000 texts a minute](https://docs.cohere.com/docs/rate-limits). The free trial key has 1,000 calls a month and is not for live use | Qwen3 4B |
| [Voyage rerank-3](https://docs.voyageai.com/docs/pricing) | $0.05, lite $0.02. The first 200 million tokens are free | 2,000 requests and 2 to 4 million tokens a minute | Four open rerankers, no gain |
| [Cloudflare AI Search](https://developers.cloudflare.com/ai-search/platform/limits-pricing/), a ready made search | $0.75 for 1,000 searches: about $7 a month | 1,000 searches a month are included | LanceDB with mixed search |

What is published: in [a test of 25 embedding models by AIMultiple](https://aimultiple.com/embedding-models) (October 2026, 200 questions on other subjects, chosen because keyword search failed on them), Voyage 4 Large scored .85, Cohere Embed 5 Pro .85, Gemini Embedding 2 .83, OpenAI's large model .70 and the open bge-m3 .61. [Voyage's own test](https://blog.voyageai.com/2026/01/15/voyage-4/) puts its large model 4% ahead of Gemini Embedding 001 and 14% ahead of OpenAI's. So the best paid models may well order the notes better than Qwen3 0.6B. After the rewrite there is little left to gain in the first five: the much larger Qwen3 4B added nothing there.

**Ran out of reason:**

- Training an embedding model or a reranker on this vault. There are 269 covered questions to train on, and the answers changed little once the right note was sent.
- A graph of facts drawn from the notes (GraphRAG). The vault's own links already say what rests on what, and following them did not help.
- Letting the chat's small model search in several steps, as the debate bot does. It would cost further calls and seconds for each question.

**Failed for technical reasons, so this is no verdict on them:** Qwen3-Reranker-0.6B did not finish in 20 minutes. The Linkup racine models need code from their authors that was not run, and without it their results are not fair.

**What might still change the result:**

- The live model. Nothing here ran on Gemini.
- Real questions. If you logged the messages of the chat bubble, without anything about the reader, a hundred of them would be a better test than all of mine.
- Written questions tuned on such messages.

## 5. Ten questions side by side

Picked by hand to show different kinds. Over all 199 held-out questions the new answer was better on 46, worse on 8 and as good on 145. Three of the ten here are from the 8, so this list is harder on the new method than the whole set. **Bold** notes are the ones that the judges had marked as answering the question. The answers are Haiku's, as it wrote them.

<!-- examples -->

#### 1. "Why does the bible have rules about owning people and nobody says thats wrong in it"

`c229`, synonyms. The new one is **better**.

- Today sends: Archaeology Confirms People and Places in the Bible; God Judges People for What Circumstance Decided; General Revelation Leaves People Without Excuse; A Loving God Would Not Judge or Send People to Hell; A Message for Everyone Would Not Be Given to So Few and So Unclearly. Then one line for each of the 778 notes.
- The new one sends: **The Bible's Social Teaching Is Culturally Obsolete**; **Wayne Grudem**; **Gregory of Nyssa**; **William J. Webb**; Christianity Restricts Personal and Cultural Freedom. Then one line for each of the next twelve.
- The small model searched for: biblical slavery laws Exodus 21 Leviticus 25 regulation of slaves; scholarly interpretation of Old Testament slavery and ancient Near Eastern law codes; New Testament Paul Philemon Ephesians 6 slavery Christian arguments for and against; Christian abolitionism and biblical justifications of slavery debate.
- The judge on today's answer: not right. Wrongly claims notes unread and uncovered though main note answers fully.
- The judge on the new answer: right. Good overall; misattributes the household-codes remark to the Covenant note.

<details><summary>Both answers</summary>

Today:

> The vault does not have a note that explains why the Bible permits slavery, and none of the full texts I have covers it. Some catalogued notes touch on it, but I have not read them here:
>
> - [[The Bible's Social Teaching Is Culturally Obsolete]] argues against scripture as a complete moral guide, and its summary says scripture "permits slavery and never calls for its end."
> - [[Gregory of Nyssa]] is catalogued as condemning "the owning of human beings" in his fourth homily on Ecclesiastes. That bears on your "nobody says it's wrong" point, but I have not read it.
> - [[William J. Webb]] wrote on which biblical commands were bound to their culture, using slavery as an example.
>
> Ask about any of these and I can read the full note.

New:

> The vault has a note on this exact question, [[The Bible's Social Teaching Is Culturally Obsolete]]. It argues that Scripture permits slavery and never calls for its end. Its examples include Leviticus 25:44–46, which allows Israelites to hold foreigners "for life," and Ephesians 6:5, which tells slaves to obey their masters. Webb, in [[William J. Webb]], puts the core claim this way: "show me a NT text that calls for the abolition of slavery. Sorry, it just is not there."
>
> The note also gives replies, so the premise that nobody says it's wrong is disputed:
>
> - The Bible's texts against slavery sit in the same canon. Galatians 3:28 says there is "neither slave nor free" in Christ, and Webb places abolition in Scripture's "redemptive spirit."
> - Keller argues that "The Bible unconditionally condemns kidnapping," and that ancient slavery differed from New World slavery.
> - [[Gregory of Nyssa]] condemned slavery in a fourth-century homily, though the note says this shows the church could reach that verdict, not that the slave texts do.
>
> The vault does not have a note explaining why God permitted slavery in the first place. [[The Covenant Changed with Christ]] covers the end of the Sinai law but says it does not cover the household codes. The note I drew on also says some source checks are still open.

</details>

#### 2. "what happens to someone who lived on an island 2000 years ago and nobody ever told them about jesus"

`c012`, synonyms. The new one is **better**.

- Today sends: Jesus Existed; Jesus Resurrected; **A Message for Everyone Would Not Be Given to So Few and So Unclearly**; The Gospel Writers Told Events in the Words of Scripture; The Messianic Prophecies Were Written Before Jesus. Then one line for each of the 778 notes.
- The new one sends: **Invincible Ignorance Excuses Unbelief**; **Restrictive exclusivism**; **Karl Rahner**; **A Message for Everyone Would Not Be Given to So Few and So Unclearly**; **Condemned for One Honest Mistake**. Then one line for each of the next twelve.
- The small model searched for: inclusivism salvation unevangelized islanders never heard the gospel; Romans 1:20 Romans 2:14-16 natural revelation without explicit knowledge of Christ; exclusivism extra ecclesiam nulla salus arguments against; Karl Barth Rahner anonymous Christian unevangelized salvation.
- The judge on today's answer: partly right. Accurate, but skips the main ignorance note and the restrictive view.
- The judge on the new answer: right. Accurate on the ignorance teaching and restrictive exclusivism.

<details><summary>Both answers</summary>

Today:

> The vault does not have a note that answers this directly, but [[A Message for Everyone Would Not Be Given to So Few and So Unclearly]] addresses it closely.
>
> - **The argument:** A God whose message every person needs "would probably" have brought it to everyone. Rousseau's priest says "How many men between God and me!" and notes that the day before the first missionary came, "no doubt somebody died who could not hear him."
> - **The counter:** The note cites Joseph Butler's view that God asks only what "might have been equitably expected" from a person's circumstances. It also cites Vatican II (Lumen Gentium 16), which says those ignorant of the Gospel "through no fault of their own" can be saved if they seek God and follow conscience. The note says this costs the claim that the message is one "every person needs."
> - **Aquinas:** The note reports his view that God might reveal the truth inwardly, or send "some preacher of the faith", to someone raised in the wild who follows natural reason.
>
> Three related notes bear on this, but I have not read their full text here: [[Invincible Ignorance Excuses Unbelief]], [[General Revelation Leaves People Without Excuse]] and [[Creation Alone Doesn't Point to God]]. Ask about any of them directly and I can read them.

New:

> The vault does not have a note on this exact case, a person on an island who never heard of Jesus. Two notes cover the general question.
>
> [[Invincible Ignorance Excuses Unbelief]] says that Aquinas held unbelief in "those who have heard nothing about the faith" "bears the character, not of sin, but of punishment," and that if such people are damned, it is "on account of other sins." It also cites [[Lumen Gentium]]'s line on those who "through no fault of their own do not know the Gospel" yet "sincerely seek God." The note marks this as disputed. Its objection is that freedom from the guilt of unbelief is not the same as salvation. It also notes that Aquinas pictured God sending "some preacher of the faith" to someone raised "among wild beasts," which is his example, not a case about an island.
>
> [[Restrictive exclusivism]] is the opposing view: salvation is limited to those who respond to the gospel in this life, so "those who do not hear the gospel are lost." The invincible ignorance note says the Westminster Confession and Larger Catechism hold that those who never hear cannot be saved, even if they are diligent in following the light of nature.

</details>

#### 3. "there was a page about an old bible manuscript found at some monastery in egypt, the one where mark just stops at the women being afraid and it also had the shepherd of hermas bound in with it? cant find it again"

`c168`, half remembered. The new one is **better**.

- Today sends: Jews Used Several Forms of the Hebrew Bible Text Before One Remained; The Bible Holds Together Across Many Authors and Centuries; The New Testament Has More Manuscript Support Than Other Ancient Works; **Codex Sinaiticus Treats Barnabas and the Shepherd as Scripture**; The Bible's Social Teaching Is Culturally Obsolete; A Message for Everyone Would Not Be Given to So Few and So Unclearly. Then one line for each of the 778 notes.
- The new one sends: **Codex Sinaiticus**; **Codex Sinaiticus Treats Barnabas and the Shepherd as Scripture**; Dan Batovici; Constantin von Tischendorf; Septuagint. Then one line for each of the next twelve.
- The small model searched for: Codex Sinaiticus St. Catherine's Monastery Tischendorf discovery; Codex Sinaiticus Mark 16:8 ending; Codex Sinaiticus Shepherd of Hermas Barnabas contents.
- The judge on today's answer: partly right. Had the Sinaiticus note but did not read it; misses the main match.
- The judge on the new answer: right. Correct note; 'not in Egypt' contrast is not stated in the notes.

<details><summary>Both answers</summary>

Today:

> The vault has a note on the Shepherd being bound in with the New Testament in Codex Sinaiticus: [[Codex Sinaiticus Treats Barnabas and the Shepherd as Scripture]]. It says the codex binds the Epistle of Barnabas and the Shepherd of Hermas after Revelation, on folios 334r to 347v. The note also says the codex's makers may have counted both books as scripture, though scholars disagree.
>
> I have not found anything in the notes I've read about a monastery in Egypt or about Mark's ending at 16:8. The Shepherd note doesn't mention either. The catalogue lists [[Codex Sinaiticus]], which is the evidence note for the manuscript itself. I have not read its full text, so it may cover the monastery or Mark. Ask about it directly and I can check.

New:

> That's the [[Codex Sinaiticus]] note. It says the codex's Gospel of Mark ends at Mark 16:8, with no mark of the omission of 16:9–20. It also binds the Epistle of Barnabas and the Shepherd of Hermas after Revelation, on folios 334r to 347v. The note places the monastery at Mount Sinai, not "in Egypt," and names St Catherine's Monastery as where the codex was kept until the mid-nineteenth century.
>
> For how the codex's makers treated those two books, see [[Codex Sinaiticus Treats Barnabas and the Shepherd as Scripture]]. That note sets out the case that they were counted as scripture, and also the readings that they were secondary.

</details>

#### 4. "what do jewish people think about jesus? like do they think he was a fake or just a teacher or what"

`c194`, synonyms. The new one is **better**.

- Today sends: Jesus Resurrected; **Jesus Existed**; A Loving God Would Not Judge or Send People to Hell; God Judges People for What Circumstance Decided; The Messianic Prophecies Were Written Before Jesus. Then one line for each of the 778 notes.
- The new one sends: **Joseph Klausner**; **Jesus Existed**; The Messianic Prophecies Were Written Before Jesus; David Flusser; Lawrence H. Schiffman. Then one line for each of the next twelve.
- The small model searched for: Jewish views of Jesus historical figure; Judaism rejection of Jesus as messiah arguments; Jewish perspectives Jesus teacher versus impostor; Jesus in Jewish thought Talmud and medieval polemics.
- The judge on today's answer: partly right. Omits Klausner's 'teacher, not God or Messiah' view, the main answer.
- The judge on the new answer: right. States gap plainly; Klausner's view and related notes reported accurately.

<details><summary>Both answers</summary>

Today:

> The vault has no note on how Jewish people in general see Jesus, whether as a teacher, a fraud or anything else. What it does touch on is narrower:
>
> - In [[Jesus Existed]], the Jewish historian Joseph Klausner finds "no solid foundation" for doubts that Jesus existed. He calls the Talmud passage about "Yeshu ha-Notzri" of "greater historical value" than most Talmud passages on Jesus, which he calls "vituperation and polemic".
> - In [[The Messianic Prophecies Were Written Before Jesus]], the Targum and the Talmud are said to read some messianic passages, such as Isaiah 52:13 and Zechariah 9:9, as referring to the messiah, not to Jesus. Rashi reads Isaiah 53 as referring to Israel.
>
> I have not read [[The Servant of Isaiah 53 Is Israel]] in full, so I can't say more about that reading. Several Jewish commentators are listed in the catalogue, but their summaries don't mention Jesus, so I can't say what they thought of him. Both Jesus notes say their source checks are still open.

New:

> The vault does not have a note on what Jewish people in general think of Jesus. It has one Jewish scholar's stated position. [[Joseph Klausner]], a Jewish historian, wrote that Jesus "can be neither God nor the Son of God, in the sense conveyed by belief in the Trinity," nor the Messiah, since "the kingdom of heaven (the 'Days of the Messiah') is not yet come." For the Jewish nation, he wrote, Jesus is "a great teacher of morality and an artist in parable."
>
> No note says Jewish people regard Jesus as a fabrication. [[Jesus Existed]] records Klausner finding "no solid foundation" for doubts that Jesus existed. It also says he judged the Talmud's passage on "Yeshu ha-Notzri" (Sanhedrin 43a) "of greater historical value" than most Talmud passages, which he called "vituperation and polemic." These are Klausner's judgments, not a general Jewish view.
>
> [[The Messianic Prophecies Were Written Before Jesus]] notes that the Targum and Talmud read some messianic passages as referring to the messiah, and that Rashi read Isaiah 53 as referring to Israel. That note says none of these readings applies its passage to Jesus.
>
> [[David Flusser]] and [[Lawrence H. Schiffman]] have notes with no stated position on Jesus found in print. I have only the opening lines of [[Messiah]] and have not read it, so I can't say whether it bears on this question.

</details>

#### 5. "my sister keeps telling me her church is the only correct path and everybody else is lost. but muslims and hindus seem just as certain about their own beliefs, and mostly it comes down to which family you grew up in. how can any single tradition say it's the only correct path?"

`c081`, synonyms. The new one is **better**.

- Today sends: The Bible Holds Together Across Many Authors and Centuries; The Devil Keeps People from Believing; Christian Hypocrisy and Church Injustice Discredit the Faith; Religious Experience Is Evidence for God; **A Loving God Would Not Judge or Send People to Hell**. Then one line for each of the 778 notes.
- The new one sends: **No One Religion Can Claim Exclusive Truth**; **Religious exclusivism**; **Experiential Confirmation Doesn't Distinguish Religions**; **Christian Exclusivity Grounds Humility and Care Toward Outsiders**; Religious inclusivism. Then one line for each of the next twelve.
- The small model searched for: exclusivism religious truth claims Christianity; religious disagreement and epistemic peer disagreement; religious diversity pluralism exclusivism inclusivism; genealogical argument religious belief upbringing reliability.
- The judge on today's answer: partly right. Withholds the main note it had; reader gets only side points.
- The judge on the new answer: right. Clear, accurate overview of both sides, including birthplace.

<details><summary>Both answers</summary>

Today:

> The vault has a note on this, [[No One Religion Can Claim Exclusive Truth]], but I have not read its full text here. Its catalogue summary says no religion is justified in claiming it alone has the truth, because people of other religions can claim the same kind of grounds for theirs. I can go through it if you ask.
>
> [[Religious Experience Is Evidence for God]] raises the same problem. William Alston is quoted saying that, without "some external reason" to think one practice more reliable than the others, picking the Christian one "looks arbitrary." Richard Swinburne replies that conflicting descriptions of experience challenge only "a particular detailed claim," not the existence of what is experienced.
>
> On the family point, [[Belief in God Follows Birthplace]] is catalogued as arguing that belief tracks upbringing, but I have not read it, so I can't say how it argues this.

New:

> The vault addresses this directly, with arguments on both sides.
>
> [[No One Religion Can Claim Exclusive Truth]] argues that a religion claiming to be the exception needs a reason that people of other religions could also accept. Claims resting on experience, conviction or upbringing don't meet that test. It cites John Hick's view that the same grounds establish "the rationality of Jews, Muslims, Hindus, Buddhists, etc", and J. L. Schellenberg's view that in religious conflicts no party has the needed justification.
>
> The main counter, from Alvin Plantinga, is that a belief can be "perhaps mistaken, but not arbitrary". A Christian may hold that the Holy Spirit's witness has favoured her, and if that is true, Christian belief "is not epistemically on a par" with rival beliefs. The note says Hick "owes us an argument" that such claims are false.
>
> On birthplace specifically, the note reports Hick's view that it does not show exclusive claims unjustified, though it should make us "look critically" at them. Plantinga replies that "the same goes for the pluralist." The vault has a separate note, [[Belief in God Follows Birthplace]], on this point, which I haven't read here.
>
> [[Experiential Confirmation Doesn't Distinguish Religions]] covers the experience question in more detail. The vault does not settle whether the "reason others could accept" test is the right one.

</details>

#### 6. "who ran the experiments with the kids" (asked on the page "Humans Are Primed to See Agents and Purpose")

`c246`, from a page. The new one is **better**.

- Today sends: **Humans Are Primed to See Agents and Purpose**; Bertrand Russell; Charles-François Dupuis; Francis A. Sullivan; Francis Turretin; Francisco de Vitoria; Frank J. Yurco; Frank Keil. Then one line for each of the 778 notes.
- The new one sends: **Humans Are Primed to See Agents and Purpose**; **Kelemen 2004**; Belief in God Can Be Rational Without Argument; Agency detection; **Deborah Kelemen**. Then one line for each of the next twelve.
- The small model searched for: Humans Are Primed to See Agents and Purpose experiments children; agency detection experiments with children researchers; hyperactive agency detection children study Barrett; teleological reasoning children experiments cognitive science of religion.
- The judge on today's answer: partly right. Says names not given though notes name Kelemen; thin answer.
- The judge on the new answer: right. Names Kelemen correctly; wrongly calls Kampourakis the only outside child study.

<details><summary>Both answers</summary>

Today:

> The vault has notes on the children's studies, but the names of the people who ran the experiments with the children are not given in the text I have.
>
> Here is what the note says:
>
> - The 1999 preschool study is by Deborah Kelemen, "The scope of teleological thinking in preschool children" ([[Humans Are Primed to See Agents and Purpose]] cites it in its references).
> - The main child-study source for the note is [[Kelemen 2004]], which I have not read in full here. Ask about it directly and I can go through it.
>
> The note's own text names Kelemen as the author of the 1999 study, but it does not say who ran the sessions with the children, such as research assistants or co-authors. If you want that detail, [[Kelemen 2004]] or the 1999 paper itself is the place to check.

New:

> The notes name Deborah Kelemen as the lead researcher. She wrote the 1999 child study, the 2003 British and American study, and the 2004 review of the child studies, and she ran the Boston University lab behind them ([[Deborah Kelemen]], [[Kelemen 2004]]). The 2005 purpose and design study with Cara DiYanni is also cited there. The notes don't say who physically ran the sessions or tested the children.
>
> One child study in the vault comes from outside her lab. Kampourakis et al. (2012) tested 5- to 8-year-olds, and its authors called their results "not conclusive" ([[Kelemen 2004]]). I have not read that paper's source directly.

</details>

#### 7. "why does the bible come in like fifty different versions"

`c335`, plain. The new one is **better**.

- Today sends: Jews Used Several Forms of the Hebrew Bible Text Before One Remained; The Bible Holds Together Across Many Authors and Centuries; No Outcome Counts Against It; The Bible's Social Teaching Is Culturally Obsolete; Archaeology Confirms People and Places in the Bible; Obedience Comes Before Evidence. Then one line for each of the 778 notes.
- The new one sends: The Bible Holds Together Across Many Authors and Centuries; The New Testament Has More Manuscript Support Than Other Ancient Works; Jews Used Several Forms of the Hebrew Bible Text Before One Remained; New Testament Manuscript Count; Septuagint. Then one line for each of the next twelve.
- The small model searched for: Bible translation history English versions; textual criticism New Testament manuscript variants; Bible translation philosophy formal versus dynamic equivalence; denominational differences Bible versions Catholic Protestant canon.
- The judge on today's answer: partly right. Admits the gap, then suggests ancient variation explains modern versions.
- The judge on the new answer: right. States the gap; accurate nearby notes on Hebrew forms and NT variants.

<details><summary>Both answers</summary>

Today:

> The vault does not have a note on modern English translations, so it cannot say why there are so many. It does cover older differences in the biblical text and in which books count as scripture, which may explain part of the variety.
>
> - **Several Hebrew text forms.** Before AD 70, Jewish groups used different forms of the Hebrew text. The one that became the Masoretic Text was the main one, and by the late first century it was the only Hebrew text left in Jewish use. Scholars disagree on whether this came from deliberate standardisation or chance. See [[Jews Used Several Forms of the Hebrew Bible Text Before One Remained]].
> - **Other ancient translations and text traditions.** The catalogue lists [[Septuagint]], the ancient Greek translation of the Hebrew scriptures, and [[Samaritan Pentateuch]], the Samaritan version of the five books of Moses. I have not read the full text of either, so I can say only what their catalogue entries state.
> - **Different book lists.** A [[Canon]] is the list of books a community counts as authoritative scripture, and [[Apocrypha]] are books found in the Septuagint but not in the Jewish canon of the Hebrew Bible. The edges of the canon were settled over centuries and still differ between churches, according to [[The Bible Holds Together Across Many Authors and Centuries]].
>
> If you want the translation question answered, the vault would need a note on that topic.

New:

> The vault does not have a note on modern Bible translations or why there are so many English versions. It does have notes on how the text varied in antiquity.
>
> [[Jews Used Several Forms of the Hebrew Bible Text Before One Remained]] says that before the first century AD the Hebrew text of the Torah and other books existed in more than one form, and different Jewish groups used different forms. Emanuel Tov counts "ten to twelve different textual branches" of the Torah from the third century BC on. The note also says that by the late first century one form had become the only Hebrew text left in Jewish use. That is disputed; the note records a view that one standard text held all along.
>
> [[Septuagint]] describes the ancient Greek translation of the Hebrew scriptures. It says the Greek translators worked from a Hebrew text that "differed, often greatly" from the Masoretic Text.
>
> The notes also list the surviving copies of the New Testament, which number more than 5,300 Greek manuscripts. [[New Testament Manuscript Count]] reports that the copies differ, with about 500,000 variants in the Greek manuscripts, spelling aside.
>
> I have not read [[Dead Sea Scrolls]], which may bear on the Hebrew text forms, beyond its opening line.

</details>

#### 8. "who wrote the gospels actually"

`c098`, typos. The new one is **worse**.

- Today sends: **The Gospels Are Historically Reliable Eyewitness Accounts**; The Gospel Writers Told Events in the Words of Scripture; Later Biblical Writers Drew on Earlier Ones; The New Testament Has More Manuscript Support Than Other Ancient Works; Mark Goodacre; Jesus Existed; Caiaphas Ossuary; Michael Pakaluk. Then one line for each of the 778 notes.
- The new one sends: **The Gospels Are Historically Reliable Eyewitness Accounts**; The Bible's Core Was in Use Early and Its Edges Stayed Open for Centuries; The New Testament Has More Manuscript Support Than Other Ancient Works; Later Biblical Writers Drew on Earlier Ones; **Papias**. Then one line for each of the next twelve.
- The small model searched for: authorship of the canonical Gospels Matthew Mark Luke John; traditional attribution of the Gospels Papias Irenaeus evidence; pseudepigraphy and anonymous Gospel authorship scholarly debate; Gospel authorship arguments for and against Christianity.
- The judge on today's answer: right. Accurate overall; 'notes disagree' overstates, since the notes report scholarly disagreement.
- The judge on the new answer: partly right. Wrongly says Bauckham defends traditional names; the 2018 article does.

<details><summary>Both answers</summary>

Today:

> The vault doesn't settle who wrote the Gospels, and its notes disagree on the question.
>
> - **Anonymous, by most scholars' account.** [[The Gospels Are Historically Reliable Eyewitness Accounts]] reports that a 2018 article finds "most Gospels scholars hold the books to be anonymous." It also reports that the same article defends the traditional names as original.
> - **Matthew and John.** Richard Bauckham, according to that note, says the author of Matthew "was not himself the apostle Matthew," and that an eyewitness wrote John, though not John son of Zebedee. See [[Richard Bauckham]].
> - **Mark.** Papias, quoted in [[Papias]], says Mark wrote down what he remembered from Peter. The note says this supports eyewitness origin, not eyewitness authorship.
> - **Luke.** The note says Luke names none of his sources. John 21:24 says an unnamed disciple "wrote them down."
>
> The Gospels note also says its source checks are still open, so treat its details as provisional. The vault has no note on the traditional attributions.

New:

> The vault does not give a single answer, and it does not settle who wrote the Gospels. Here is what the notes say:
>
> - **Anonymity:** Most Gospels scholars hold the books to be anonymous, according to a 2018 article cited in [[The Gospels Are Historically Reliable Eyewitness Accounts]]. The same note says Richard Bauckham defends the traditional names as original.
> - **Matthew and John:** Bauckham holds that the author of Matthew "was not himself the apostle Matthew". He argues that an eyewitness wrote John, but not John the son of Zebedee.
> - **Mark:** The closest evidence is Papias's report that Mark wrote down, "accurately, though not in order", what he remembered from Peter. That is in [[Papias]], and the Gospels note discusses it too. The note says this supports eyewitness origin, not eyewitness authorship.
> - **Luke and the unnamed disciple:** Luke names none of its sources. John 21:24 says an unnamed disciple "wrote them down".
> - **Dependence:** Matthew and Luke reworked Mark, so they are not independent of it, per [[Later Biblical Writers Drew on Earlier Ones]].
>
> The vault also has notes on [[Irenaeus]] and the [[Synoptic Problem]], but I have not read them here. The Gospels note says some of its source checks are still open.

</details>

#### 9. "My dad says evolution and Christianity can't both be true. I'm starting to think evolution is just obviously true. Where does that leave me? Do I have to pick one?"

`c251`, plain. The new one is **worse**.

- Today sends: No One Religion Can Claim Exclusive Truth; The Cross Leaves No One a Debt of Gratitude; **Modern Science Conflicts with Christian Belief**; A Message for Everyone Would Not Be Given to So Few and So Unclearly; Creation Alone Doesn't Point to God. Then one line for each of the 778 notes.
- The new one sends: **Modern Science Conflicts with Christian Belief**; Debunking argument; Erkki V. R. Kojonen; Objective Evil and Justice Point to God; Thomas Henry Huxley. Then one line for each of the next twelve.
- The small model searched for: evolution and Christianity compatibility; theistic evolution arguments; Christian views on evolution and Genesis; conflict thesis science and religion evolution.
- The judge on today's answer: right. Correct note, balanced summary, states the vault leaves choosing open.
- The judge on the new answer: partly right. Debunking note irrelevant; credits Collins with Keller's process-versus-worldview distinction.

<details><summary>Both answers</summary>

Today:

> The vault has a note on this exact disagreement: [[Modern Science Conflicts with Christian Belief]]. Its argument is that natural selection replaced design as the explanation of how living things fit their world, and that the waste and suffering in that history sit badly with a guiding providence. The note also reports that Alvin Plantinga answers that the real conflict is between science and naturalism, not between science and Christian belief. It records Timothy Keller's view that belief in evolution as a biological process "is not the same as belief in evolution as a world-view," and Francis Collins's view that common descent is "clearly true."
>
> The vault does not say whether you have to pick one. It sets out how each side reasons but does not decide which is right or whether a person must choose. The note's source checks are still open, and they are tracked in the repo under Verification/.

New:

> Your dad's claim is one the vault records as a position, and so is yours. You don't have to settle it in one step.
>
> The note [[Modern Science Conflicts with Christian Belief]] presents the case for conflict. It argues that the steady success of natural explanation counts against a God who intervenes in the world, and it cites Darwin's objection that the waste and suffering in natural selection sit badly with a guiding providence. Against that, the same note gives the strongest counter, from Alvin Plantinga, who argues that the real conflict is between science and naturalism, not between science and Christian belief. It also reports that Timothy Keller and Francis Collins separate evolution as a biological process from evolution as a worldview, and that Keller reads Genesis 1 as "exalted prose narrative" rather than literal history. Whether these views fit together is something the note leaves open.
>
> The note [[Debunking argument]] is also relevant to how you weigh the evidence. It says that uncovering a belief's origins "won't (by itself) reveal that they are false," which bears on whether the origin of a belief settles its truth.
>
> The vault does not have a note that directly tests whether evolution and Christianity can both be true as a whole. The notes I was given also don't settle whether you must pick one. The note [[Evil and Suffering Count Against a Good God]] carries the wider argument from suffering, but I have not read it here, so I can't say what it says about evolution specifically.

</details>

#### 10. "no i mean like can an atheist actually be a good person, not where morals come from"

`f032`, follow-up. The new one is **worse**.

- Before it, the reader: "Can someone be truly good without God? I always argued no objective morals without God but an atheist friend gave me a pretty good answer and now im unsure. what are the strongest arguments each way"
- Before it, the answer: "The strongest case for your view is in [[Objective Evil and Justice Point to God]]. Plantinga argues that horrifying wickedness is worse than mere suffering because of the wickedness involved, and that this would not hold in a naturalistic universe even if eve..."
- Today sends: Objective Evil and Justice Point to God; Evil and Suffering Count Against a Good God; A Loving God Would Not Judge or Send People to Hell; God Judges People for What Circumstance Decided; Creation Alone Doesn't Point to God. Then one line for each of the 778 notes.
- The new one sends: Objective Evil and Justice Point to God; Erik J. Wielenberg; Belief in God Can Be Rational Without Argument; Michael Tooley; Evil and Suffering Count Against a Good God. Then one line for each of the next twelve.
- The small model searched for: atheism and moral goodness of atheists; moral character of nonbelievers without God; good person without God, distinct from metaethical foundations of morality; Plantinga Wielenberg atheist moral agency.
- The judge on today's answer: partly right. Partial answer from Bergmann and Keller; misses conduct studies.
- The judge on the new answer: not right. Says no note; notes hold conduct studies and Bergmann/Keller.

<details><summary>Both answers</summary>

Today:

> The vault does not have a note that answers whether an atheist can be a good person. Its notes on morality mostly address where moral standards come from, which is a different question. A few notes touch on it:
>
> - [[A Loving God Would Not Judge or Send People to Hell]] reports that Keller credits the goodness of people who have turned from God, and that Michael Bergmann holds some non-Christians are morally better than many Christians. The note describes these as claims within the Christian debate, not as settled facts.
> - [[Objective Evil and Justice Point to God]] treats the atheist's position as a question about whether naturalism can ground objective morality, not about how individual atheists behave.
> - [[Christian Exclusivity Grounds Humility and Care Toward Outsiders]] is catalogued as arguing that Christian teaching gives believers reason to treat outsiders with humility and care. I have not read it here. Ask about it directly and I can.

New:

> The vault does not have a note on that yet. Its notes cover where moral facts come from and whether they require God, not whether a particular atheist can be a good person.
>
> [[Erik J. Wielenberg]] lists a 2005 book, *Value and Virtue in a Godless Universe*, but the vault has no note on its content, so I can't say what it argues.
>
> If you want to explore the grounding question instead, try asking whether objective moral facts can exist without God.

</details>

<!-- end of examples -->

In two of the three worse cases the right note was sent and the small model misread it. In the last one the search failed.

## 6. How it was measured, and what the numbers cannot show

**The questions.** 398 for the chat, 230 for the debate, 30 in German and 80 real titles from Stack Exchange. 83 of the 398 (21%) and 37 of the 230 (16%) are not covered by the vault.

- 392 of the 628 for the two uses were written by Opus 5.5 playing a reader who had not seen the vault and got at most a broad theme, such as "hell and judgement": a doubter, a believer, a student, someone hurt by a church, someone hostile, someone who types badly.
- 34 are reworded from questions that people asked in public.
- For the kinds that need it (half remembered, from a page, close but not covered), the writer saw a note, a page's title or the list of titles. The gain in order for the chat does not hang on that: .40 where the writer saw only a theme, .35 where they saw the note.
- Half of the chat questions (199) and 101 of the debate messages were held out. All but the follow-ups and a few late ones were split before the first method ran, and nothing was tuned on the held-out half.
- The last 28 debate messages were written at the end, to bring the uncovered share back over 15%. They are in the development half, and no held-out number uses them.

**What counts as right.** Judges read all 97 main notes in full for every question, and each person or term that any method found. They graded every pair from 0 to 3 and did not know which method had found what. A question is covered if a note has a 2 or a 3. A second judge, Opus 5.6, graded 120 questions apart. On whether a note fits they agreed with kappa .81, on the best grade .87, and on whether a question is covered .95, where 1 is full agreement.

**The answers.** Haiku 5.5 got what a method would send and nothing else. It had no tools, and each call was checked for that. The debate bot was Opus 5.5, which saw the vault only through the search. One judge, also Opus 5.5, read each answer beside the notes, with the methods hidden and shuffled. The answers of part 8 are newer: Haiku 5.5 again, judged by Opus 5.6.

**One correction was made after the held-out table had been seen once.** The judge had slipped by a line in long lists of people and terms, and for instance marked Gary A. Rendsburg on a question about Gary R. Habermas. All marks of 2 and 3 on people and terms, and their neighbours in the list, were judged again by title. 439 marks crossed the line between 1 and 2. The judge did not know the methods, and the order of the methods stayed the same (rank correlation above .99). Some variants of round 9 were also added to the held-out table later; the recommendation had been chosen before.

**What the numbers cannot show:**

- **Gemini.** The live chat runs on `gemini-3.5-flash-lite` and these answers are from Haiku 5.5. It is another model with other mistakes. The live chat also sends a conversation as separate turns, and here it was one text. The search results do not depend on the answering model, the shares of right answers do. Trust the differences more than the levels.
- **One family of models did most of the work.** Opus wrote the test questions, wrote the questions in the index and judged. That could flatter the written questions. In the words of real people they still helped: +.06 in order on keywords (.02 to .10), and .64 to .70 with the rewrite and vectors. On those 32 questions the recommended method put the best note in the first five for 94%, today's for 50%.
- **Small numbers.** The debate bot had 80 covered messages, German 9, and most kinds of question fewer than 20.
- **Right by the notes.** The judges measured against the notes and not against the truth.
- **Speed on Cloudflare.** All times are from this PC.
- **What readers ask.** The mix of kinds was set by hand. The live chat may get far more short, plain questions.

**Run it again.** `python run.py --final --all` prints the search table. It needs no language model: the answers of the steps that use one are saved in `data/llm/`, and without `--all` it leaves those methods out. `python lib/answers_first.py table`, `python lib/answers.py table` (part 8) and `python lib/debate.py table` work out the rest from the saved verdicts. [README.md](README.md) has the setup.

**The prototype.** `python search.py "isnt the bible full of copying mistakes"` prints what would be sent to the answering model in the form of part 8, and `--use debate` prints the result of the debate bot's tool.

## 7. The switch, and your choices

### Chat bubble

1. The site's build writes a second file beside `chat-corpus.json`: the word index, the vectors and which note each belongs to.
2. The Worker loads it as it loads the corpus now, every ten minutes.
3. For each question the Worker calls the rewriting model and an embedding model, scores the notes, and sends five without sources and Related and the titles of 20 linked notes. If the model asks to open one or two of them, the Worker calls it a second time with their text ([part 8](#8-how-much-of-each-note-to-send)).
4. `buildPrompt` in `worker/context.js` changes to that, and its rule 3 now speaks of a list of a few notes instead of all. The wording is in `lib/send.py`.
5. The Worker is deployed once. After that a changed note needs no deploy, as today.

If the rewrite or the embedding fails or stalls, the keyword ranking over the written questions still works and needs no service.

**Where the written questions live.** In one small file for each note, outside `Theology/`, so that no node changes. Each file keeps a hash of the note's text. `npm run check` compares it and names the notes that changed since. The `source-node` skill writes the file as its last step, and `refresh-node` checks it. `data/labels.json` can fill it for the 778 notes of this test.

### Debate chatbot

The search is a function that takes a text and returns five notes with sources, limits, counter and links: `debate_result` in `lib/send.py`. It can run as a small server next to the bot, or as a tool in the bot's own code. With Python, the open embedding model and no graphics card, one message takes about 0.1 seconds to embed on this PC. No Cloudflare is needed. Its instructions need a stricter rule for when the vault has nothing.

### Your choices

1. **Which version for the chat?** I recommend the rewrite with vectors. If you want one step first, take the rewrite without vectors: it needs no index of vectors, and vectors can be added later without changing anything else.
2. **Which model does the rewrite?** I recommend a small one on Workers AI, since it stays free and leaves your 500 Gemini requests for answers. `glm-4.7-flash` is there now. Only Haiku and Qwen3 4B were tested, so it needs a check with the saved questions.
3. **Who makes the vectors when a note changes?**
   - The Worker, on a timer: it sees which passages changed and embeds them. No key leaves Cloudflare. I recommend this one.
   - The site's build, with the open model on GitHub's machine: no service at all, but the build gets slower and has to install the model.
   - You, by hand before a push: simple, and easy to forget.
4. **Free plan or $5 a month?** The free plan allows 10 ms of CPU time for a request. On this PC today's Worker code already takes 16 ms and the new one would take about 40. I could not check how strictly Cloudflare counts it. The paid plan removes the doubt. One averaged vector in place of four is almost as good (97% against 98% in the first five) and brings the search back to about 11 ms.
5. **A test on Gemini before the switch?** I recommend it: the 199 held-out questions through the live model, today's prompt against the new one. It needs your key and two days of the free quota.

## 8. How much of each note to send

Measured on 28 December 2026. Parts 1 to 7 compare searches. This part keeps the recommended search, "Rewrite + vectors", as it is and compares what is sent of the notes it finds.

**The winner is D:** five notes without their source list and Related, and the titles of 20 notes linked to them, of which the model may open two. It wins by the rule set before the test, and its lead is thin. **No form gave clearly better answers than A, the one recommended so far.** What D saves is 6% of the text, and it needs a second call for every fourth question. B saves 27% with one call. It came out 3.6 points below D, and the rule allows 3.

<!-- sent -->

| What is sent | Tokens | Model calls | Seconds | Right and useful answer | Difference to A | Every statement stands in the notes | Something that matters does not | Not covered: says so |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A. Five notes in full, and the next twelve as a line each | 12,629 | 1.00 | 5.4 | 73% (68 to 78) |  | 58% (54 to 63) | 4.7% (3.0 to 6.5) | 98% (94 to 100) |
| B. Five notes without sources and Related, and the same list | 9,218 | 1.00 | 5.0 | 70% (65 to 75) | -3 points (-8 to +2) | 55% (50 to 60) | 6.2% (4.2 to 8.4) | 98% (96 to 100) |
| C. Eight notes cut the same way, and the next nine as a line each | 13,409 | 1.00 | 5.4 | 74% (69 to 79) | +0 points (-6 to +7) | 57% (52 to 61) | 5.9% (4.0 to 7.9) | 100% (100 to 100) |
| **D. Five cut notes, 20 linked titles, told after the message to look at the list first, and that the notes given are open already** | 11,890 | 1.25 | 6.6 | 74% (69 to 79) | +1 points (-5 to +6) | 55% (50 to 60) | 5.9% (3.7 to 8.4) | 96% (92 to 99) |
| E. Three cut notes and the next fourteen as a line each, of which the model may open two | 8,812 | 1.28 | 6.5 | 68% (63 to 73) | -5 points (-11 to +0) | 58% (53 to 63) | 6.2% (4.2 to 8.2) | 95% (90 to 99) |

<!-- end of sent -->

All 199 held-out questions, 159 of them covered, were answered three times with each form. A question counts once, with the mean of its three runs. Brackets are 95% intervals over the questions. "Cut" below means without the source list and Related: Limits, Countered By, Disputed By and the names and years in the text stay. Tokens and seconds are the mean for a question, with both calls where there were two, and without the rewrite before it.

**The rule.** The form with the most right and useful answers leads. Another is level with it if it is at most 3 points lower and the interval of the difference includes 0. Among the level ones the least text wins. A form that is clearly worse at saying that the vault has nothing, or that makes clearly more unsupported statements that matter, cannot win.

| Against D | Difference in right and useful answers | Level? |
| --- | --- | --- |
| C | -0.2 points (-6.1 to +5.7) | Yes, with more text |
| A | -0.6 points (-6.5 to +5.2) | Yes, with more text |
| B | -3.6 points (-8.6 to +1.5) | No, by 0.6 points |
| E | -5.9 points (-10.9 to -0.8) | No |

No form was ruled out.

**The order is not certain.** Of the five forms, D came first in run 1, third in run 2 and second in run 3. For only about 60% of the questions was the verdict the same in all three runs of a form. A difference of 3 points is well inside that noise.

### What D costs

| | A | B | D |
| --- | --- | --- | --- |
| Tokens for a question | 12,629 | 9,218 | 11,890: 8,770 if it answers at once, 21,360 if it opens a note |
| Seconds for a question, with Haiku | 5.4 | 5.0 | 6.6: 5.6 if it answers at once, 9.5 if it opens a note |
| Requests for a question | 1 | 1 | 1.25 |
| Questions a day inside 500 Gemini requests | 500 | 500 | **400** |
| The same with the retries that [worker/README.md](../worker/README.md) counts, 1.4 requests for each | 357 | 357 | 286 |
| The same if Gemini also does the rewrite, without and with retries | 250 and 179 | 250 and 179 | 222 and 159 |
| Money a month at 350 questions a day, paid tier, prompts only | $40 | $29 | $38 |

The Worker also has to hold back the first words of a reply until it is clear that they are not a request to open a note.

### Whether opening helps

D opened a note for 148 of 597 answers: 24% of the covered questions and 28% of the uncovered ones. It opened 207 notes, and 36 of them (17%) fit the question. In 13 of the 148 it named nothing that could be opened, such as a title that does not exist or a note it already had.

| Covered questions where D | Answers | D | A | B |
| --- | --- | --- | --- | --- |
| opened a note that fits | 29 | 66% | 45% | 55% |
| opened or tried to open any note | 114 | 71% | 66% | 69% |
| answered at once | 363 | 75% | 75% | 71% |

So a fitting note seems to help, but it is rare. 29 answers are too few to prove it.

E, the one form added to the four of the plan, sends three notes and lets the model open two of the next fourteen. It opened better notes (88 of 238 fit, 37%) and used the least text, but its answers were worse.

### Where they differ

The groups are small, so these are hints. B was weakest against A on questions asked from a page (59% against 71%) and on follow-ups (56% against 68%). D was strong on follow-ups (75%) and weak on questions that need several notes (42% against 60%).

**German**, one run of 30 questions, 18 of them covered:

<!-- sent in German -->

| What is sent | Right and useful answer | Not covered: says so | Something that matters does not |
| --- | --- | --- | --- |
| A | 16 of 18 | 11 of 12 | 0 of 30 |
| B | 12 of 18 | 12 of 12 | 0 of 30 |
| C | 14 of 18 | 12 of 12 | 1 of 30 |
| D | 14 of 18 | 11 of 12 | 1 of 30 |
| E | 8 of 18 | 12 of 12 | 0 of 30 |

<!-- end of sent in German -->

A did best there. With 18 questions, one answer is almost 6 points.

### Why the shares are lower than in part 2

Part 2 gives this search 92% right and useful answers, and A has 73% here with the same prompts. Most of that is the judge. Opus 5.6 judged this part and is stricter than Opus 5.5, which judged the first one. When Opus 5.6 read the saved answers of part 2 again, it gave them 70% (63 to 77). New answers read beside them got 74% (67 to 81). So compare the forms within this table, and never with part 2.

**A second judge**, Sonnet 5.6, read all five answers to 40 questions again:

| | Same verdict | Kappa |
| --- | --- | --- |
| Right and useful | 84.5% | .54 |
| Every statement stands in the notes | 81.5% | .61 |
| Something that matters does not | 96% | .73 |

Kappa is 1 for full agreement and 0 for chance. Sonnet was milder: right and useful for 84% of these answers, against 74%. Both judges put D first on these 40.

### What was tried first

D was put together on the 199 development questions, 156 of them covered, in three rounds, before any held-out question was asked. A form is compared with `full5` (A) in the rounds it was in. `short5` is B, `short8` is C, `open20` is D and `next3` is E.

<!-- sent on the development questions -->

| What is sent | Rounds | Tokens | Model calls | Right and useful answer | Difference to `full5` | Something that matters does not | Not covered: says so | Opened a note | Opened notes that fit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `full5`: Five notes in full, and the next twelve as a line each | 3 | 12,750 | 1.00 | 76% (71 to 81) |  | 3% | 96% |  |  |
| `short5`: Five notes without sources and Related, and the same list | 3 | 9,295 | 1.00 | 78% (73 to 83) | +2 points (-3 to +7) | 4% | 99% |  |  |
| `short8`: Eight notes cut the same way, and the next nine as a line each | 3 | 13,657 | 1.00 | 78% (73 to 82) | +1 points (-4 to +7) | 5% | 98% |  |  |
| `short5only`: Five cut notes, no list | 1 | 8,677 | 1.00 | 72% (65 to 79) | -4 points (-12 to +3) | 5% | 98% |  |  |
| `short4`: Four cut notes, and the next thirteen as a line each | 1 | 7,864 | 1.00 | 69% (62 to 76) | -8 points (-17 to +0) | 3% | 98% |  |  |
| `short3`: Three cut notes, and the next fourteen as a line each | 1 | 6,423 | 1.00 | 71% (64 to 78) | -6 points (-15 to +3) | 3% | 95% |  |  |
| `links20`: Five cut notes, 20 linked titles, may open two if the answer is missing | 1 | 9,411 | 1.04 | 81% (74 to 87) | +4 points (-4 to +12) | 3% | 100% | 4% | 3 of 11 |
| `links20line`: The same, each title with its first line | 1 | 9,812 | 1.01 | 83% (77 to 88) | +6 points (-3 to +14) | 4% | 98% | 1% | 0 of 1 |
| `links40`: The same with 40 titles alone | 1 | 9,319 | 1.02 | 80% (74 to 86) | +3 points (-4 to +11) | 3% | 100% | 2% | 1 of 4 |
| `ask20`: Five cut notes, 20 linked titles, told to look at the list first | 1 | 10,772 | 1.16 | 83% (78 to 89) | +6 points (-1 to +14) | 3% | 100% | 16% | 13 of 45 |
| `ask20last`: The same, told after the message | 2 | 13,874 | 1.41 | 80% (75 to 85) | +5 points (-1 to +11) | 3% | 97% | 41% | 60 of 252 |
| `ask20lastline`: The same, each title with its first line | 2 | 14,442 | 1.39 | 81% (76 to 86) | +5 points (-1 to +11) | 2% | 99% | 39% | 60 of 205 |
| `open20`: Five cut notes, 20 linked titles, told after the message to look at the list first, and that the notes given are open already | 2 | 11,743 | 1.24 | 80% (75 to 85) | +4 points (-2 to +11) | 3% | 98% | 24% | 29 of 122 |
| `open20line`: The same, each title with its first line | 1 | 12,129 | 1.20 | 81% (75 to 87) | +4 points (-4 to +13) | 3% | 98% | 20% | 13 of 46 |
| `open10line`: The same with 10 titles | 1 | 11,741 | 1.21 | 78% (71 to 84) | +1 points (-8 to +9) | 1% | 98% | 21% | 18 of 52 |
| `open40`: The same with 40 titles alone | 1 | 11,631 | 1.22 | 80% (74 to 86) | +3 points (-4 to +11) | 3% | 95% | 22% | 9 of 58 |
| `next5`: Five cut notes and the next twelve as a line each, of which the model may open two | 2 | 12,215 | 1.25 | 82% (77 to 86) | +6 points (-1 to +13) | 2% | 98% | 25% | 45 of 135 |
| `asknext5`: The same, told in the words of ask20last | 1 | 14,558 | 1.44 | 81% (74 to 87) | +6 points (-3 to +15) | 5% | 100% | 44% | 43 of 122 |
| `next3`: Three cut notes and the next fourteen as a line each, of which the model may open two | 2 | 8,646 | 1.27 | 78% (72 to 82) | +2 points (-5 to +9) | 3% | 99% | 27% | 64 of 143 |
| `open3line`: Three cut notes and 20 linked notes as a line each, of which the model may open two | 1 | 9,002 | 1.26 | 74% (67 to 81) | -3 points (-12 to +6) | 5% | 95% | 26% | 26 of 68 |

<!-- end of sent on the development questions -->

- **Which titles:** 20, in the order of the search, with people and terms. Such a list holds 85% of the linked notes that fit and were missed. Main notes alone hold 39%, and a list by number of links 72%.
- **Titles alone:** the first line of each note adds text and brought no clear gain.
- **How it is asked:** told that it may open a note "if the answer is missing", the model did so for 1 to 4% of the questions. Told after the message to look at the list first, it did for 41%, but often named notes it already had. The words used now say that the notes given are open already.
- **Fewer notes:** three or four cut notes, or five without a list, looked worse than five with a list.
- **Notes that came next in place of linked ones:** `next5` lets the model open two of the next twelve notes of the search. It did as well as D (82% and 80%), and what it opened fit more often (45 of 135 notes, against 29 of 122). Only one more form could go to the held-out questions, and that place went to `next3`, which sends less.
- **Lucky rounds:** `ask20last` had 87% in its first round and 74% in the next. That is why the held-out questions were run three times.

### A short, filtered list of links

Added on 1 January 2027. D lists 20 linked titles, and on the covered questions only 13% of them fit. This test asks whether a shorter list with better titles gives better answers. It ran on the 199 development questions, 156 of them covered, in two rounds.

**The filtered list does not beat `open20` (D): with titles alone it came out 6.1 points lower, and with first lines 3.5 points lower.** **`next5` does not look worth a held-out test: it is level with `open20` and sends 4% more text, and at a tie the rule picks the form with less text.**

**The filter:** of the next 8 notes of the search, the list keeps those that are linked to the five sent notes and that score 2.5 or more in the search. `near` lists their titles alone, `nearline` adds the first line of each. The list then holds 4.3 notes on average, and 29% of them fit. For 40 of the 199 questions nothing passes. The model then gets the five cut notes, no list and no offer to open.

| What is sent | Tokens | Model calls | Right and useful answer | Each round | Something that matters does not stand in the notes | Not covered: says so | Opened a note | Opened notes that fit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `full5` (A) | 12,750 | 1.00 | 73.4% (68 to 79) | 74%, 72% | 4.8% | 97.7% |  |  |
| `short5` (B) | 9,295 | 1.00 | 71.5% (66 to 77) | 71%, 72% | 4.5% | 100.0% |  |  |
| `open20` (D) | 11,743 | 1.24 | 78.8% (74 to 84) | 78%, 80% | 3.3% | 96.5% | 24% | 29 of 122 (24%) |
| `next5` | 12,215 | 1.25 | 79.5% (74 to 85) | 82%, 77% | 3.8% | 98.8% | 25% | 45 of 135 (33%) |
| `near`: the filtered list, titles alone | 10,838 | 1.18 | 72.8% (67 to 78) | 69%, 76% | 3.8% | 97.7% | 18% | 22 of 85 (26%) |
| `nearline`: the same, each title with its first line | 10,422 | 1.13 | 75.3% (70 to 80) | 74%, 76% | 3.3% | 96.5% | 13% | 18 of 51 (35%) |

| Difference in right and useful answers | Against `open20` | Against `short5` | Against `next5` |
| --- | --- | --- | --- |
| `near` | -6.1 points (-11.9 to -0.3) | +1.3 points (-5.1 to +7.4) | -6.7 points (-13.5 to +0.0) |
| `nearline` | -3.5 points (-9.0 to +1.9) | +3.8 points (-2.2 to +9.9) | -4.2 points (-10.3 to +1.9) |
| `next5` | +0.6 points (-4.2 to +5.4) | +8.0 points (+1.6 to +14.4) |  |

- **What the filter saves:** 8% of the text of `open20` with titles alone, and 11% with first lines, mostly because the model opens notes less often. `short5` saves 21% with one call, and neither filtered form was clearly better than it.
- **What the model opened:** the filter more than doubled the share of fitting notes in the list, from 13% to 29%. Among the opened notes it rose far less with titles alone, from 24% to 26%. With first lines it was 35%, but the model opened only 51 notes in 398 answers.
- **How the filter was chosen:** from the grades of the listed notes on these same questions. Without a least score, 25% of the linked notes among the next 8 fit. At 2.5 it is 29%, and the list keeps 48% of all linked notes that fit. At 3 it is 37%, but the list keeps only 25% of them and is empty for 98 questions.

**What this test cannot show:** the cut-off of 2.5 was chosen on the questions it was tested on, which can only favour the filter. The answers of the four older forms are the saved ones of the second and third round above, judged again beside the new ones. So they are no new evidence for `open20` and `next5`, and since both forms were kept because of these answers, their shares may be a little too high. For the same reason this table stays apart from the one above. No held-out question was asked.

`python near.py table` prints the numbers of this section, and `python near.py cut` those of the other cut-offs.

### What this part cannot show

- **Gemini.** Haiku 5.5 answered. How often Gemini would open a note, and whether it keeps to the form of the request, is not known.
- **The held-out questions were used before,** to compare the searches in part 2. No setting of this part was tuned on them.
- **Links that no search had found** were graded only here, by Opus 5.6. The other grades are older.

`python lib/answers.py table` prints these numbers from the saved verdicts without calling a model.
