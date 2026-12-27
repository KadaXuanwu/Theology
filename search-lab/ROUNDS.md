# Working notes for the report

Not the report. Numbers from the rounds so far, all on the development questions (156 covered for the chat, 91 for the debate). The held-out questions have been pooled and judged, and no method has been measured on them. "@3" and "@8": a note that answers best is among the first 3 or 8. People and terms that only the later methods found are not judged yet, so those methods may score a little too low.

| Method | chat @3 | chat @8 | chat nDCG | debate @3 | debate @8 | debate nDCG |
| --- | --- | --- | --- | --- | --- | --- |
| Today | .647 | .737 | .458 | .637 | .791 | .417 |
| bm25, tuned | .712 | .833 | .582 | .736 | .879 | .530 |
| bm25 + written questions | .788 | .872 | .631 | .813 | .923 | .578 |
| Vectors, MiniLM | .712 | .872 | .575 | .747 | .923 | .590 |
| Vectors, bge-m3 | .801 | .891 | .642 | .802 | .934 | .578 |
| Vectors, embeddinggemma-2 | .808 | .897 | .649 | .747 | .890 | .551 |
| Vectors, Qwen3 0.6B | .840 | .929 | .690 | .901 | .945 | .668 |
| Vectors, Qwen3 4B | .865 | .949 | .734 | .901 | .989 | .717 |
| Sparse, opensearch doc-v3-distill | .763 | .891 | .613 | .736 | .857 | .543 |
| Late interaction, GTE-ModernColBERT | .821 | .910 | .678 | .780 | .912 | .606 |
| Rank fusion, bm25 + Qwen3 0.6B | .814 | .904 | .689 | .868 | .978 | .661 |
| embeddinggemma-2 + questions | .904 | .962 | .717 | .835 | .956 | .656 |
| Qwen3 0.6B + questions | .891 | .968 | .741 | .879 | .978 | .724 |
| **Qwen3 0.6B + questions + 0.4 bm25** | .917 | .974 | .756 | .945 | .989 | .745 |
| Static word vectors (potion-base-8M) + questions + bm25 | .840 | .917 | .673 | .857 | .901 | .630 |
| Label query, strict (JQL) | .737 | .788 | .587 | .692 | .802 | .538 |
| Label query, soft | .744 | .808 | .605 | .703 | .846 | .556 |
| Haiku picks from the list of 97 | .853 | .872 | .625 | .890 | .901 | .666 |
| Haiku picks from the described list | .872 | .897 | .632 | .923 | .934 | .680 |
| Haiku picks, then the bold method | .917 | .968 | .783 | .945 | 1.000 | .802 |

What the rounds showed:

- The written questions (`data/labels.json`: 15 for each main note, 4 for a person or term, plus objections and a plain description) are the largest single gain. Added to vectors they gain with every embedding model tried. Without them the bold method falls from .974 to .910 at @8 for the chat. Three questions a note already bring .949.
- Nothing after that beat the bold method by more than the noise: links between notes (neighbours and a random walk), four rerankers (bge-base, bge-v2-m3, gte-modernbert, hs-rerank-1; alone they make it worse), label match added, one vector for the whole note, message rewritten by Haiku, learned mixing with LightGBM. By the ticket's rule the rounds can stop.
- 512 dimensions in 8 bits lose nothing. 256 lose about .01 to .03 nDCG.
- Putting the main notes before people and terms makes every method worse.
- Two judges on 120 questions (Opus 5.5 and Opus 5.6): kappa .81 on grade 2 or 3, .87 on grade 3, .95 on covered or not.
- Qwen3-Reranker-0.6B did not finish in 20 minutes and is still in `methods.py`; run it with a small batch or drop it. The Linkup racine models were loaded without their authors' own tokenizer code, so their poor numbers are not a fair try and do not belong in the table.

Prices and limits read on 2026-12-27:

- [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/): 10,000 neurons a day free; qwen3-embedding-0.6b and bge-m3 1,075 neurons, embeddinggemma-2 154, bge-reranker-base 283, each for a million input tokens.
- [Workers](https://developers.cloudflare.com/workers/platform/limits/): the free plan has 10 ms of CPU time a request and 128 MB of memory.
- [Vectorize](https://developers.cloudflare.com/vectorize/platform/pricing/): the free plan has 5 million stored and 30 million queried dimensions a month.
- [Gemini](https://ai.google.dev/gemini-api/docs/pricing): gemini-3.5-flash-lite is free on the free tier, else $0.30 for a million tokens in and $2.50 out. Context caching is not available on the free tier.
