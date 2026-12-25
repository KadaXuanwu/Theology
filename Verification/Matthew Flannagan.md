# Matthew Flannagan

Open source checks for `Theology/People/Matthew Flannagan.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-25, refresh-node, Refresh mode, to sourced (ticket #206)
Sentences: 8 checked | 7 supported | 1 fixed | 0 cut | 0 unopened | 0 protected-flag. Kind became theologian, on his own site and ORCID.
Lint: 0 failures | 4 warnings on this node, each a source link that answers scripts with an error: https://orcid.org/0000-0003-1351-0299 answers 403; https://doi.org/10.5840/philo20121512 answers 403; https://doi.org/10.5840/pc201719228 answers 403; https://doi.org/10.3390/rel14030413 answers 403

Built: 2026-12-18, refresh-node, Refresh mode, stayed sourced-stale (ticket #153): `kind: philosopher` has no Tier A or B source and is what the node says he is (V3)
Sentences: 9 checked | 5 supported | 2 fixed | 0 cut | 0 unopened | 2 protected-flag. The book subtitle stays "Coming to Terms", the Crossref record footnotes became footnotes to the works, Paul Copan was linked, and "None found in print" was replaced by his own site's self-description.
Lint: 0 failures | 3 warnings on this node, each a source link that answers scripts with an error code and opens in a browser: https://doi.org/10.5840/philo20121512 answers 403; https://doi.org/10.5840/pc201719228 answers 403; https://doi.org/10.3390/rel14030413 answers 403

### V1. Book subtitle
**Status:** open
**Kind:** metadata
**Node:** `People/Matthew Flannagan`
**Source:** Paul Copan and Matthew Flannagan, *Did God Really Command Genocide? Coming to Terms with the Justice of God* (2014)
**What the node says:** The subtitle is "Coming to Terms with the Justice of God", published 2014.
**What is open:** No title page or catalogue record was opened. "Coming to Terms" is the reading of his own site, ORCID, OpenAlex and eight printed books that cite it as Baker Books, 2014 (seen as snippets). "Coming to Grips" appears only in the header of a review in *Genocide Studies International* 11/2 (2017). Publisher is given as B&H Academic by his site and ORCID and as Baker Books by the citing books.
**What would settle it:** the title page or a catalogue record of the book.
**Needs:** Copan and Flannagan 2014, Did God Really Command Genocide
**Tried:** 2026-12-18, refresh-node: Crossref 10.3138/gsi.11.2.10 (review header says "Grips"), Internet Archive full text search (citing books say "Terms"), ORCID, his site, OpenAlex, Library of Congress (403), hbz and DNB (no record), Google Books API (429).
**Verdict:**
**Checked by:**

### V2. Birth year
**Status:** open
**Kind:** metadata
**Node:** `People/Matthew Flannagan`
**Source:** a source giving Matthew Flannagan's birth year
**What the node says:** Nothing; the `born` field is empty.
**What is open:** No Tier A or B source gives a birth date.
**What would settle it:** a library authority record or a biography.
**Needs:** Flannagan, birth year
**Tried:** 2026-12-18, refresh-node: his site, ORCID (education dates only), Crossref, lobid, id.loc.gov search (no date).
**Verdict:**
**Checked by:**

### V3. Kind: philosopher or theologian
**Status:** corrected
**Kind:** metadata
**Node:** `People/Matthew Flannagan`
**Source:** a Tier A or B source giving his discipline
**What the node says:** `kind: theologian`; the Description says "a New Zealand theologian".
**What is open:** nothing.
**What would settle it:** settled.
**Tried:** 2026-12-18, refresh-node: ORCID, his site, Crossref record of the 2023 *Religions* paper.
2026-12-25, refresh-node: Crossref author search (his papers; no affiliation or bio fields on the Springer, EJPR, OUP or Philosophia Christi records); Cambridge Core pages of his two *Think* articles (open, no author note); Springer pages of his 2021 and 2026 *Sophia* papers (503); MDPI *Religions* pages (403); Bloomsbury (403); OUP chapter PDF (403); CORE download of the EJPR 2021 paper (403); PhilPapers and PhilArchive (403); EJPR site (JavaScript shell, no text); Baker and B&H publisher pages (no author page found); Library of Congress name suggest (0 hits). No faculty page or authority record naming his discipline was reached.
2026-12-25, refresh-node: Google Books feed: the contributor list of Cowan (ed.), *Problems in Value Theory* (Bloomsbury, 2020), reads "Matthew Flannagan (Ph.D., University of Otago) is a New Zealand-based theologian and ethicist. He currently teaches philosophy, theology, ethics, and religious studies" (snippet); his own site, read in full, calls him "a Christian Theologian, Philosopher and Apologist".
**Verdict:** His own site ("Dr Matthew Flannagan is a Theologian") and his ORCID biography, both read in full, name theologian, so `kind` changed from philosopher.
**Checked by:** refresh-node run, 2026-12-25 (pipeline, not a human)
