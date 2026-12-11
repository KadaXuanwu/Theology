# Francisco de Vitoria

Open source checks for `Theology/People/Francisco de Vitoria.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-11, source-node, ticket 87 (queue worker 8): a person researcher on Claude Sonnet 5.5, the node written by the arbiter on Claude Opus 5.5, then a cold verifier on Claude Opus 5.5 and a cold recheck of the rewritten text, each consulting Claude Fable 5.2 as an advisor. From drafted to sourced.
Sentences: 15 checked | 8 supported | 7 fixed | 0 cut | 0 unopened | 0 protected-flag. Recheck of the rewritten text: 9 checked | 8 supported | 1 fixed | 1 unopened (Allemann's page answered the recheck with a bot check; the first verifier had read it in full). The fixes: the birth year no longer called disputed in the node's own voice; the Stated Position frame narrowed to Indians to whom the faith had only been announced; Bullivant's footnote now gives Schätzel's p. 76; the Description's second sentence now matches the claim node's use of him.
Lint: 0 failures | 0 warnings beyond the link checker's 403 and timeout answers.

---

### V1. *On Civil Power* read in the publisher's extract only
**Status:** partial
**Kind:** content
**Node:** `People/Francisco de Vitoria`
**Source:** Francisco de Vitoria, "On Civil Power", in *Vitoria: Political Writings*, ed. Anthony Pagden and Jeremy Lawrance (Cambridge University Press, 1991), 1–44.
**What the node says:** *De Potestate Civili* was probably delivered at Christmas 1528, the earliest of his surviving *relectiones*.
**What is open:** the page. The Cambridge Core extract of the chapter carries the sentence word for word: "On Civil Power, probably delivered at Christmastide in 1528, is the earliest of Vitoria's surviving relections." Allemann 2019 agrees that the series began at Christmas 1527 and that 13 of 15 survive. Internet Archive full-text search finds the same words in the cited 1991 printing (item politicalwriting0000vito, a lending scan), followed by "The textual discrepancies", with no printed page.
**What would settle it:** the headnote's page in the printed book.
**Needs:** Pagden 1991, Vitoria: Political Writings
**Tried:** 2026-12-11, source-node: the Cambridge Core chapter page and Crossref record; the chapter itself is behind the publisher's paywall.
2026-12-11, clear-queue: Internet Archive full-text search, one hit in the cited printing (snippet, no page); Google Books API 429. A cold checker ruled partial.
**Verdict:** The headnote's sentence stands word for word in the cited 1991 printing, seen as a full-text snippet and in the publisher's extract. The page is not known.
**Checked by:** clear-queue run, 2026-12-11 (pipeline, not a human)

### V2. Burgos as his birthplace
**Status:** corrected
**Kind:** lead
**Node:** `People/Francisco de Vitoria`
**Source:** Real Academia de la Historia, *Diccionario Biográfico Español*, "Francisco de Vitoria Compludo".
**What the node says:** `born: c. 1483 to 1493, Vitoria`, on the three encyclopedias that name a birthplace.
**What is open:** nothing. The Logroño chronicle and Beltrán de Heredia's argument are known only through the entry.
**What would settle it:** the Real Academia entry, read in full.
**Tried:** 2026-11-01, clear-queue: the entry needs a browser that runs JavaScript.
2026-12-11, source-node: historia-hispanica.rah.es/biografias/9541 returned no text to curl; that id is a different person.
2026-12-11, clear-queue: the RAH's public API, https://historia-hispanica.rah.es/api/biographies/46316, the record behind dbe.rah.es/biografias/46316, read in full; a cold checker ruled the node wrong on the birthplace.
**Verdict:** Ramón Hernández Martín's entry gives Burgos, 1483, and Salamanca, 12 August 1546, and opens: "Discutido durante mucho tiempo el lugar del nacimiento de Francisco de Vitoria, V. Beltrán de Heredia encontró el argumento más fuerte hasta ahora a favor de Burgos", on Antonio de Logroño's chronicle of San Pablo of 1534. For 1483 it cites Gonzalo de Arriaga, who saw the lost profession book and gives his age at death as 63. Changed in the node: `born` now reads `c. 1483 to 1493, Burgos or Vitoria`, and footnote `nce-vitoria` reports the entry and cites it.
**Checked by:** clear-queue run, 2026-12-11 (pipeline, not a human)
