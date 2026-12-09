# Peoples, Duda & Marlowe 2016

Open source checks for `Theology/Evidence/Peoples, Duda & Marlowe 2016.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-09, source-node, Source mode, queue worker 8 on Claude Opus 5.5. The run had no way to start subagents: the session offered no delegation tool, and a headless start of a second agent from the shell was refused. Every role ran inline in the one session. The node stays `drafted` until a cold verifier has passed it (V1).
Fields: cultural evolution and anthropology of religion as primary (a study: researcher-domain), and the scholarship researcher with the steelman's scope for the reception, both played by the arbiter. Named and not commissioned: phylogenetics and population genetics (carried through the paper's own methods and supplement). The librarian output was compiled by the arbiter from disk.
Sources: 6 total | academic 5 | neutral-secondary 1 | confessional 0 | counter 0 | academic share 83 percent. The paper and its supplement are counted apart; counted as one work the share is 80 percent. D-PLACE is counted as neutral-secondary.
Best source: main A, academic (the paper and its supplement, open access, read in full) | counter A, academic (Lightner, Bendixen and Purzycki, read in full in the submitted version; Sawada 2001, read in full)
Continental: OpenAlex lists two German and three French works citing the paper; none is a critique by its title, and none was opened. Schmidt's theory of primitive monotheism, the German school behind the Mbuti creator report, is reached only through Sawada 2001.
Newest academic source: 2023 (Lightner, Bendixen and Purzycki).
Sentences: about 60 | no cold verifier pass | the arbiter checked every quotation by script against the raw text of its source, page by page (all found on the page cited), then re-read every footnoted sentence against its source; 10 changed | 0 cut | 0 unopened | 0 protected-flag. Every source was read in full.
Effort: same. The counter is the coding of the high gods trait, stated from the paper's own variable, the codebook, Lightner et al. and Sawada, at the same tier and register as the main case. No published critique aimed at this paper was found: about 16 of the some 230 citing works listed by OpenAlex were opened, chosen by title, and each cites it with approval or as data. Singh 2018, the most relevant by title, did not download from OSF.
Rulings: not run, evidence note
Points: none in the frontmatter
Lint: see the pull request; about 1230 words of prose.
Failing balance rules: none
People and terms: none written. Peoples, Duda and Marlowe have person nodes. No other person is named in the prose; the ethnographer and his teacher in Sawada's account are left unnamed so no person node is needed. The two reconstruction methods are described rather than named, so no glossary entry is needed.
Clear-queue: V1 needs a cold verifier, which this session cannot start, so clear-queue had nothing it could try.
Draft leads that did not survive the paper: "high gods" coded as "a single all-powerful creator", so that six in ten societies had "no creator concept at all" (the variable is wider, and its lowest code is "absent or not reported"); animism as the base with "every other trait layered on later" (high gods do not change with any other trait, pp. 272–274); high gods as "the worst-fitting trait" (tied with ancestor worship, p. 272); the sample "all" in contact with outside cultures (not stated; replaced by the supplement's language shifts and the Aleut contact); Braddock's chapter (only its abstract is reachable, see V5 in `Creation Alone Doesn't Point to God.md`, so it was dropped). The draft also left out active ancestor worship (24 percent).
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
**Verdict:**
**Checked by:**
