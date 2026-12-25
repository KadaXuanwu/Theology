# Lari Launonen

Open source checks for `Theology/People/Lari Launonen.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-25, refresh-node, Refresh mode, to sourced (ticket #206)
Sentences: 9 checked | 8 supported | 0 fixed | 0 cut | 0 unopened | 1 protected-flag. Kind became theologian, and "None found in print" was replaced by a quotation from the 2025 article.
Lint: 0 failures | 0 warnings on this node

Built: 2026-12-18, refresh-node, Refresh mode, stayed sourced-stale (ticket #153): `kind: philosopher` has no Tier A or B source and is what the node says he is
Sentences: 9 checked | 3 supported | 3 fixed | 0 cut | 1 unopened | 2 protected-flag. "Philosopher of religion" in the Description became "researcher at the Faculty of Theology", the vault-material sentence became a statement of his 2025 article, the thesis subtitle was removed, and the research portal footnote was deleted because it could not be opened.
Lint: 0 failures | 0 warnings on this node

### V1. Doctoral thesis record
**Status:** confirmed
**Kind:** metadata
**Node:** `People/Lari Launonen`
**Source:** Lari Launonen, *Natural Religion in Science and Theology*, doctoral thesis, University of Helsinki (2022), HELDA 10138/340199
**What the node says:** the title, year and university of the thesis.
**What is open:** nothing.
**What would settle it:** settled.
**Tried:** 2026-12-18, refresh-node: HELDA handle (bot check), Finna API (Cloudflare challenge), OpenAlex and Crossref searches (no record), Launonen 2025 reference list (does not cite it).
2026-12-25, refresh-node: HELDA's own data endpoint, https://helda.helsinki.fi/server/api/pid/find?id=10138/340199, read in full: title, subtitle "Philosophical and Theological Implications of Cognitive Science of Religion", Faculty of Theology, issued 8 April 2022.
**Verdict:** The repository record gives the title, the year and the university.
**Checked by:** refresh-node run, 2026-12-25 (pipeline, not a human)

### V2. Kind
**Status:** corrected
**Kind:** content
**Node:** `People/Lari Launonen`
**Source:** Lari Launonen, "Reformoitu idea luonnollisesta jumalatiedosta ja kognitiivinen uskonnontutkimus", *Teologinen Aikakauskirja* 130/4 (2025), 379–395, https://doi.org/10.62442/ta.161888
**What the node says:** `kind: theologian`; the Description calls him a doctor of theology and a postdoctoral researcher at the University of Helsinki.
**What is open:** nothing.
**Tried:** 2026-12-18, refresh-node: Helsinki research portal (Cloudflare challenge), Launonen 2025 article (affiliation only), Crossref and OpenAlex (no field).
2026-12-25, refresh-node: Crossref author search (lists his open access papers; no field); journal.fi record of the 2025 *Teologinen Aikakauskirja* article, open access PDF read in full (CC BY-NC 4.0). Its author note reads "TT Lari Launonen työskentelee tutkijatohtorina Helsingin yliopiston kasvatustieteellisessä tiedekunnassa", that is Doctor of Theology, postdoctoral researcher, Faculty of Educational Sciences, University of Helsinki, December 2025. It names no philosophy post. The European Journal for Philosophy of Religion page (JavaScript shell, no text), Brill (403) and Taylor & Francis (403) were not opened.
**Verdict:** The source gives his degree (theology) and his post (postdoctoral researcher), not philosophy. `kind` changed from `philosopher` to `theologian`, by his degree, and the Description rewritten to say what the note says. The Faculty of Theology wording was dropped, since the 2025 note places him in the Faculty of Educational Sciences; the node now names the university only.
**Checked by:** refresh-node run, 2026-12-25 (pipeline, not a human)

### V3. Birth year
**Status:** open
**Kind:** metadata
**Node:** `People/Lari Launonen`
**Source:** a source giving Launonen's birth year
**What the node says:** nothing; there is no `born` field.
**What is open:** no source opened gives a birth year.
**What would settle it:** a library authority record or the thesis biography.
**Needs:** Launonen, birth year
**Tried:** 2026-12-18, refresh-node: lobid GND, Crossref, HELDA, Helsinki portal (Cloudflare challenge).
2026-12-25, clear-queue: Finnish authority file: "Launonen, Lari, 1982-" is tied to a band and a music school, so it was not taken to be him.
**Verdict:**
**Checked by:**
