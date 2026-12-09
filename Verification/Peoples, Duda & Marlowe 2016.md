# Peoples, Duda & Marlowe 2016

Open source checks for `Theology/Evidence/Peoples, Duda & Marlowe 2016.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-09, source-node, Source mode, queue worker 8 on Claude Opus 5.5. The run had no way to start subagents: the session offered no delegation tool, and a headless start of a second agent from the shell was refused. Every role ran inline in the one session. The node stays `drafted` until a cold verifier has passed it (V1).
Fields: cultural evolution and anthropology of religion as primary (a study: researcher-domain), and the scholarship researcher with the steelman's scope for the reception, both played by the arbiter. Named and not commissioned: phylogenetics and population genetics (carried through the paper's own methods and supplement). The librarian output was compiled by the arbiter from disk.
Sources: 6 total | academic 5 | neutral-secondary 1 | confessional 0 | counter 0 | academic share 83 percent. The paper and its supplement are counted apart; counted as one work the share is 80 percent. D-PLACE is counted as neutral-secondary.
Best source: main A, academic (the paper and its supplement, open access, read in full) | counter A, academic (Lightner, Bendixen and Purzycki, read in full in the submitted version; Sawada 2001, read in full)
Continental: OpenAlex lists two German and three French works citing the paper; none is a critique by its title, and none was opened. Schmidt's theory of primitive monotheism, the German school behind the Mbuti creator report, is reached only through Sawada 2001.
Newest academic source: 2023 (Lightner, Bendixen and Purzycki).
Sentences: about 60 | no cold verifier pass | the arbiter checked every quotation by script against the raw text of its source, page by page (all found on the page cited), checked the figures and table values the same way, then re-read every footnoted sentence against its source; 10 changed | 0 cut | 0 unopened | 0 protected-flag. Every source was read in full.
Effort: same. The counter is the coding of the high gods trait, stated from the paper's own variable, the codebook, Lightner et al. and Sawada, at the same tier and register as the main case. No published critique aimed at this paper was found: about 16 of the some 230 citing works listed by OpenAlex were opened, chosen by title, and each cites it with approval or as data. Singh 2018 (V3) and Keating 2023 (V4), the most relevant by title, could not be opened.
Rulings: not run, evidence note
Points: none in the frontmatter
Lint: 0 failures | 0 warnings on the node. About 1231 words of prose, counting the footnote markers.
Failing balance rules: none
People and terms: none written. Peoples, Duda and Marlowe have person nodes. No other person is named in the prose; the ethnographer and his teacher in Sawada's account are left unnamed so no person node is needed. The two reconstruction methods are described rather than named, so no glossary entry is needed.
Clear-queue: run by the arbiter as finder for the three leads V2 to V4, and nothing new was reached. Its cold checker could not run. V1 needs a cold verifier, which this session cannot start.
Draft leads that did not survive the paper: "high gods" coded as "a single all-powerful creator", so that six in ten societies had "no creator concept at all" (the variable is wider, and its lowest code is "absent or not reported"); animism as the base with "every other trait layered on later" (high gods do not change with any other trait, pp. 272–274); high gods as "the worst-fitting trait" (tied with ancestor worship, p. 272); the sample "all" in contact with outside cultures (not stated; replaced by the supplement's language shifts and the Aleut contact); Braddock's chapter (only its abstract is reachable, so it was dropped; V2). The draft also left out active ancestor worship (24 percent).
Process notes: the supplement's tables were read with `pdftotext -raw` page by page after the layout extraction merged two columns of Table A1a. Lightner et al. was read in its May 2022 submitted version, under its earlier title; the node gives that copy's pages (2, 5 and 14), not the published ones.

---

### V1. No cold verifier pass
**Status:** open
**Kind:** unchecked
**Node:** `Evidence/Peoples, Duda & Marlowe 2016`
**Source:** every source the node cites
**What the node says:** the whole node.
**What is open:** the pipeline's cold verifier never ran, since the run could not start a subagent. The arbiter checked every quotation by script against the raw page text and re-read every footnoted sentence against its source in a separate pass, which is not a cold check.
**What would settle it:** `agents/verifier.md` run over the node at the Verify only standard. If it passes, the node can go to `sourced` with `sourced-with` written.
**Needs:** a verifier pass
**Tried:** 2026-12-09, source-node: no delegation tool in the session; a headless second agent started from the shell was refused by the permission classifier.
2026-12-09, ticket 23 (queue worker 8): the session again offered no delegation tool. The headless routes refused on ticket 21 were not tried again; that ticket holds the owner's question on whether a queue run may start them. No verifier ran.
**Verdict:**
**Checked by:**

### V2. Braddock's chapter on prehistoric nonbelief, not opened
**Status:** open
**Kind:** lead
**Node:** `Evidence/Peoples, Duda & Marlowe 2016`
**Source:** Matthew Braddock, "Natural Nonbelief in God: Prehistoric Humans, Divine Hiddenness, and Debunking", in *Evolutionary Debunking Arguments*, ed. Diego E. Machuca (Routledge, 2022), 160–184.
**What the node says:** nothing. The draft cited the chapter in Limits for the view that what prehistoric humans believed is still an open question; the rebuilt node carries that limit from the paper itself (p. 263) and drops the chapter.
**What is open:** whether the chapter discusses this paper's sample or reconstruction, which would make it a limit on the paper itself rather than on its use.
**What would settle it:** the chapter, any copy.
**Needs:** Braddock 2022, Natural Nonbelief in God
**Tried:** 2026-12-09, source-node: PhilArchive file answered 403; the routes tried for V5 in `Creation Alone Doesn't Point to God.md` (Crossref, OpenAlex, the publisher's page, Internet Archive full-text search) were not repeated, since they found no copy on 2026-11-01.
2026-12-09, clear-queue (arbiter as finder): an OpenAlex title search did not return the chapter at all.
**Verdict:**
**Checked by:**

### V3. Singh 2018 on the cultural evolution of shamanism, not opened
**Status:** open
**Kind:** lead
**Node:** `Evidence/Peoples, Duda & Marlowe 2016`
**Source:** Manvir Singh, "The cultural evolution of shamanism", *Behavioral and Brain Sciences* 41 (2018), e66.
**What the node says:** nothing. It is the most cited work that cites the paper, and its target article and commentaries are the likeliest place for a published view on the paper's shamanism coding, which does not require trance (Watts et al. 2022, p. 2).
**What is open:** what the article and its commentaries say about the paper, if anything.
**What would settle it:** the article, any copy.
**Needs:** Singh 2018, The Cultural Evolution of Shamanism
**Tried:** 2026-12-09, source-node: OpenAlex lists an OSF submitted version; its download link answered 500.
2026-12-09, clear-queue (arbiter as finder): the OSF project record (dsmqg) opens but its file store lists no file; Europe PMC lists the article as subscription only; Crossref record only.
**Verdict:**
**Checked by:**

### V4. Keating 2023 on ancestral state methods, not opened
**Status:** open
**Kind:** lead
**Node:** `Evidence/Peoples, Duda & Marlowe 2016`
**Source:** Joseph N. Keating, "What is the best method for estimating ancestral states from discrete characters?", bioRxiv preprint, 1 September 2023, doi 10.1101/2023.08.31.555762.
**What the node says:** nothing. The preprint cites the paper and tests the kind of ancestral state methods the paper uses.
**What is open:** whether it says anything about this paper's reconstruction or about the two methods the paper's high god result splits on.
**What would settle it:** the preprint, any copy.
**Needs:** Keating 2023, Estimating Ancestral States from Discrete Characters
**Tried:** 2026-12-09, source-node: bioRxiv full-text PDF answered 403.
2026-12-09, clear-queue (arbiter as finder): the bioRxiv API gives the record and abstract only; its JATS XML answered 403; Europe PMC holds the preprint record (PPR718508) without full text.
**Verdict:**
**Checked by:**
