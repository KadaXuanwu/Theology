# Peoples, Duda & Marlowe 2016

Open source checks for `Theology/Evidence/Peoples, Duda & Marlowe 2016.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-09, source-node, Source mode, queue worker 8 on Claude Opus 5.5. The run had no way to start subagents: the session offered no delegation tool, and a headless start of a second agent from the shell was refused. Every role ran inline in the one session, and the node stayed `drafted`. A second run on 2026-12-09 (ticket 23, queue worker 8 on Claude Opus 5.5) ran the cold verifiers as subagents, three of them split by section with the first holding the whole node passes, then a fourth over every sentence the fixes changed. Their verdicts were applied and the node went to `sourced`.
Fields: cultural evolution and anthropology of religion as primary (a study: researcher-domain), and the scholarship researcher with the steelman's scope for the reception, both played by the arbiter. Named and not commissioned: phylogenetics and population genetics (carried through the paper's own methods and supplement). The librarian output was compiled by the arbiter from disk.
Sources: 7 total | academic 6 | neutral-secondary 1 | confessional 0 | counter 0 | academic share 86 percent, after Singh 2018 was added from V3. The paper and its supplement are counted apart; counted as one work the share is 80 percent. D-PLACE is counted as neutral-secondary.
Best source: main A, academic (the paper and its supplement, open access, read in full) | counter A, academic (Lightner, Bendixen and Purzycki, read in full in the submitted version; Sawada 2001, read in full)
Continental: OpenAlex lists two German and three French works citing the paper; none is a critique by its title, and none was opened. Schmidt's theory of primitive monotheism, the German school behind the Mbuti creator report, is reached only through Sawada 2001.
Newest academic source: 2023 (Lightner, Bendixen and Purzycki).
Sentences: 73 checked | 61 supported | 11 fixed | 0 cut | 1 unopened | 0 protected-flag, from the three cold verifiers over the whole node. The density pass cut 3 more: a framing sentence in Shows and two Limits sentences that repeated the Description. The one unopened sentence is the node's pointer to this file, which the verifiers were barred from opening; it stands, since V2 and V5 are open. The fourth verifier, over every sentence changed or added: 32 checked | 27 supported | 5 fixed | 0 cut | 0 unopened | 0 protected-flag. Every fix was checked by the arbiter against the page before it went in. Every source was read in full; Lightner et al. in its submitted version only, which the footnote names.
Effort: same, as the whole node verifier recounted it. The counter is the coding of the high gods trait, stated from the paper's own variable, the codebook, Lightner et al. and Sawada, and the shamanism count from Singh 2018, at the same tier and register as the main case. No published critique aimed at this paper as a whole was found: about 16 of the some 230 citing works listed by OpenAlex were opened in the first run, and the verifier searched some 256 by keyword. Nelson 2026 (V5), which cites the paper and by its abstract questions foragers as the field's referent communities, is closed access.
Rulings: not run, evidence note
Points: none in the frontmatter
Lint: 0 failures | 1 warning on the node: 4 sentences over 30 words, the longest 33. Each carries one claim around a quotation or a list of figures that a split would break, so they stand.
Failing balance rules: rule 9 in part, since the counter's authors are named in the footnotes and not in the prose; naming them needs person nodes, which the ticket's scope left out. Rule 6 flagged: Sawada 2001 is 25 years old and the newest source for the Mbuti creator report, and Peoples 2016 cites it rather than rechecking it.
People and terms: none written. Peoples, Duda and Marlowe have person nodes. No other person is named in the prose; the ethnographer and his teacher in Sawada's account are left unnamed so no person node is needed. The two reconstruction methods are described rather than named, so no glossary entry is needed.
Clear-queue: run by the arbiter as finder for the three leads V2 to V4 in the first run, and nothing new was reached. In the second run a finder subagent (Claude Sonnet 5.5) and a cold checker (Claude Opus 5.5) worked them again: V3 and V4 were read in full, V2 stays open. V5 came from the verifier.
Draft leads that did not survive the paper: "high gods" coded as "a single all-powerful creator", so that six in ten societies had "no creator concept at all" (the variable is wider, and its lowest code is "absent or not reported"); animism as the base with "every other trait layered on later" (high gods do not change with any other trait, pp. 272–274); high gods as "the worst-fitting trait" (tied with ancestor worship, p. 272); the sample "all" in contact with outside cultures (not stated; replaced by the supplement's language shifts and the Aleut contact); Braddock's chapter (only its abstract is reachable, so it was dropped; V2). The draft also left out active ancestor worship (24 percent).
Process notes: the supplement's tables were read with `pdftotext -raw` page by page after the layout extraction merged two columns of Table A1a. Lightner et al. was read in its May 2022 submitted version, under its earlier title; the node gives that copy's printed page numbers (1, 4 and 13), not the published ones. The first run had cited its PDF sheet numbers (2, 5 and 14); the cold verifiers found the first sheet unnumbered, and the second run corrected all three.
Reported by the verifiers and not applied: the Semang's active high god code cites Schebesta and Schütze 1957, the ethnographer Sawada faults for the Mbuti creator, though Sawada's case covers the Mbuti only and the Semang value comes from the Standard Cross-Cultural Sample (A, D); animism is coded present in all 33 societies, which limits the headline result, and the paper says so only in the passage Shows quotes (A, B); Lightner et al. argue the old codes undercount moralizing gods while Sawada reports an invented creator, two biases in opposite directions that the node does not name (A); the significant absence of active high gods (p. 272) is not in Results (A); the proportional likelihood of 0.99 for animism was cut, since the term has no glossary entry (A). Each would need sourcing in a later run, and the term and the people a glossary entry and person nodes outside this ticket's scope.

---

### V1. No cold verifier pass
**Status:** corrected
**Kind:** unchecked
**Node:** `Evidence/Peoples, Duda & Marlowe 2016`
**Source:** every source the node cites
**What the node says:** the whole node.
**What is open:** nothing.
**What would settle it:** `agents/verifier.md` run over the node at the Verify only standard. If it passes, the node can go to `sourced` with `sourced-with` written.
**Tried:** 2026-12-09, source-node: no delegation tool in the session; a headless second agent started from the shell was refused by the permission classifier.
2026-12-09, ticket 23 (queue worker 8): the session again offered no delegation tool. The headless routes refused on ticket 21 were not tried again; that ticket holds the owner's question on whether a queue run may start them. No verifier ran.
2026-12-09, ticket 23 (queue worker 8), second run: the session could start subagents. Three cold verifiers split the node by section, each reading every source in full from local copies of the open access files, and a fourth checked every sentence the fixes changed or added.
**Verdict:** Passed after fixes. Whole node: 73 checked | 61 supported | 11 fixed | 0 cut | 1 unopened | 0 protected-flag, and 3 density cuts; the changed sentences again: 32 checked | 27 supported | 5 fixed. The fixes that changed meaning: the Lightner pages were PDF sheet numbers, one above the printed folios (now 1, 4 and 13), and its 1920 and 95 percent figures cover the Standard Cross-Cultural Sample's 168 coded societies; the closing claim on creator deities was a conditional view the paper credits to other studies, about an "omniscient and potentially morally punishing" deity; the absence of active spirits and gods is now given as the conclusion's own words; Sawada's second cause, that the ethnographer was a Christian priest, was added; the sample now says eight more societies were dropped, seven for lack of tree data and the Shavante for farming; the paper's "may be" on lability and its siding with the 1995 study are kept.
**Checked by:** source-node cold verifiers, 2026-12-09 (pipeline, not a human)

### V2. Braddock's chapter on prehistoric nonbelief, not opened
**Status:** open
**Kind:** lead
**Node:** `Evidence/Peoples, Duda & Marlowe 2016`
**Source:** Matthew Braddock, "Natural Nonbelief in God: Prehistoric Humans, Divine Hiddenness, and Debunking", in *Evolutionary Debunking Arguments*, ed. Diego E. Machuca (Routledge, 2022), 160–184.
**What the node says:** nothing. The draft cited the chapter in Limits for the view that what prehistoric humans believed is still an open question; the rebuilt node carries that limit from the paper itself (p. 263) and drops the chapter.
**What is open:** whether the chapter body discusses this paper's sample or reconstruction, which would make it a limit on the paper itself rather than on its use. The abstract argues that "the empirical jury is still out on what prehistoric humans believed about gods" and names no study.
**What would settle it:** the chapter, any copy.
**Needs:** Braddock 2022, Natural Nonbelief in God
**Tried:** 2026-12-09, source-node: PhilArchive file answered 403; the routes tried for V5 in `Creation Alone Doesn't Point to God.md` (Crossref, OpenAlex, the publisher's page, Internet Archive full-text search) were not repeated, since they found no copy on 2026-11-01.
2026-12-09, clear-queue (arbiter as finder): an OpenAlex title search did not return the chapter at all.
2026-12-09, clear-queue (finder and cold checker, second run): Crossref confirms the citation (doi 10.4324/9781003026419-10); the Taylor & Francis page gives the abstract only, which names no study; PhilArchive and PhilPapers answered with a bot check; Internet Archive full-text search, 0 hits; Google Books search inside, 429; OpenAlex lists no open copy.
**Verdict:**
**Checked by:**

### V3. Singh 2018 on the cultural evolution of shamanism, not opened
**Status:** corrected
**Kind:** lead
**Node:** `Evidence/Peoples, Duda & Marlowe 2016`
**Source:** Manvir Singh, "The cultural evolution of shamanism", *Behavioral and Brain Sciences* 41 (2018), e66.
**What the node says:** nothing. It is the most cited work that cites the paper, and its target article and commentaries are the likeliest place for a published view on the paper's shamanism coding, which does not require trance (Watts et al. 2022, p. 2).
**What is open:** nothing.
**What would settle it:** the article, any copy.
**Tried:** 2026-12-09, source-node: OpenAlex lists an OSF submitted version; its download link answered 500.
2026-12-09, clear-queue (arbiter as finder): the OSF project record (dsmqg) opens but its file store lists no file; Europe PMC lists the article as subscription only; Crossref record only.
2026-12-09, clear-queue (finder and cold checker, second run): the published PDF with its commentaries and the author's response, 62 pages, self-archived on the author's lab site (integrativeanthro.org, reached from manvir.org), read in full.
**Verdict:** The target article cites the paper four times (pp. 2, 16 and 17 n. 2); no commentary or the response cites it. Note 2 (p. 17) reads "The authors concluded that shamanism existed in 26 societies, rather than 29. However, ethnographies from the Aka, the Botocudo, and the Sandawe strongly suggest the presence of shamans"; the 26 matches the supplement's Table A1a. Singh defines shamans by trance (p. 1). The node did not carry this, so a Limits bullet now does, footnoted to the article, and it passed the fourth cold verifier.
**Checked by:** clear-queue run, 2026-12-09 (pipeline, not a human)

### V4. Keating 2023 on ancestral state methods, not opened
**Status:** confirmed
**Kind:** lead
**Node:** `Evidence/Peoples, Duda & Marlowe 2016`
**Source:** Joseph N. Keating, "What is the best method for estimating ancestral states from discrete characters?", bioRxiv preprint, 1 September 2023, doi 10.1101/2023.08.31.555762.
**What the node says:** nothing. The preprint cites the paper and tests the kind of ancestral state methods the paper uses.
**What is open:** nothing.
**What would settle it:** the preprint, any copy.
**Tried:** 2026-12-09, source-node: bioRxiv full-text PDF answered 403.
2026-12-09, clear-queue (arbiter as finder): the bioRxiv API gives the record and abstract only; its JATS XML answered 403; Europe PMC holds the preprint record (PPR718508) without full text.
2026-12-09, clear-queue (finder and cold checker, second run): the bioRxiv PDF at the /content/biorxiv/early/2023/09/02/ address answered 200 and was read in full (preprint posted 2 September 2023, not peer reviewed); Crossref and OpenAlex list no journal version.
**Verdict:** The preprint names the paper once, in its introduction (PDF p. 2), as an example of ancestral state estimation applied to religion, and nowhere discusses its tree, data or results. Its general findings (PDF p. 23: the equal rates model is the most accurate; parsimony does poorly on long branches; fewer than 128 tips is error prone) are not applied to this paper, so carrying them as a limit would be the vault's own inference. The node stands as it is.
**Checked by:** clear-queue run, 2026-12-09 (pipeline, not a human)

### V5. Nelson 2026 on foragers as referent communities, not opened
**Status:** open
**Kind:** lead
**Node:** `Evidence/Peoples, Duda & Marlowe 2016`
**Source:** Robin G. Nelson, "Adjusting the Aperture: Decolonizing Time in Studies of Human Behavior and Evolution", *American Journal of Biological Anthropology* (2026), doi 10.1002/ajpa.70187.
**What the node says:** nothing. The article cites the paper (OpenAlex reference list). Its abstract criticises treating foraging peoples as "the most appropriate referent communities" for studying human behaviour and evolution, and asks researchers to "move beyond assumptions about what has or has not changed in foraging communities". The node's first limit carries the paper's own caveat on this (p. 263).
**What is open:** whether the article says anything about this paper's sample or reconstruction.
**What would settle it:** the article, any copy.
**Needs:** Nelson 2026, Adjusting the Aperture
**Tried:** 2026-12-09, source-node (cold verifier, second run): abstract only, found in an OpenAlex search of the works citing the paper; the arbiter read the abstract through OpenAlex and confirmed the paper in its reference list.
2026-12-09, clear-queue (arbiter): OpenAlex marks it closed access with no repository copy (any_repository_has_fulltext false).
**Verdict:**
**Checked by:**
