# Leningrad Codex

Open source checks for `Theology/Evidence/Leningrad Codex.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-09, source-node, Source mode, queue worker 8 on Claude Opus 5.5. The run had no way to start subagents: the session offered no delegation tool, and a headless start of a cold verifier from the shell was refused. Every role ran inline in the one session. The node and its three person nodes stay `drafted` until a cold verifier has passed them (V1).
Fields: the text researcher as primary (a manuscript), and the scholarship researcher with the steelman's scope for the reception, both played by the arbiter. The librarian output was compiled by the arbiter from disk. Named and not commissioned: codicology and palaeography (carried through the library's catalogue, Khan and Crowther), and the history of the Aleppo Codex after 1947 (carried through the Aleppo Codex website and Khan).
Sources: 13 total | academic 9 | neutral-secondary 4 | confessional 0 | counter 0 | academic share 69 percent. Counting the three Aleppo Codex website pages as one source: 11 total, academic share 82 percent. The library's exhibition catalogue is counted as academic (holding institution); the *Neue Deutsche Biographie* and the Aleppo Codex website as neutral-secondary; the 1998 facsimile is cited from its Crossref record only.
Best source: main A, academic (the National Library of Russia's catalogue in a 2016 capture; Khan 2020, read in full) | counter A, academic (Khan 2020 on the codex as a post-Masoretic copy corrected toward the Aleppo Codex and on the editions built on the Aleppo Codex; Tov 2017 and 2020 on the yardstick, all read in full)
Continental: checked. Russian: the library's catalogue read in full and used; Iakerson 2024 found as a record only (V5). German: Fück 1977 read in full and used. French: none found. Hebrew: Ofer 1989 and Yeivin 1968, on the Aleppo Codex, seen only as cited by the Aleppo Codex website and Khan, not opened.
Newest academic source: 2022 (Crowther, and the preface by Crowther, Hornkohl and Khan)
Sentences: about 55 in the node and 20 in the person nodes | no cold verifier pass | the arbiter checked every quotation by script against the raw text of its source (all found, the one Russian quotation is the node's translation), then re-read every footnoted sentence against its source page; 14 changed | 0 cut | 0 unopened | 0 protected-flag. Every source behind a sentence was read in full, except the facsimile, which carries only the fact of its publication.
Effort: same. The limits (a post-Masoretic copy, corrected toward the Aleppo Codex; Israeli editions on the Aleppo Codex; the yardstick as a reference point for consonants only; the qualifiers on "oldest complete") rest on Khan and Tov, the same sources and register as the main facts. No published case that the codex is not what the catalogue says was found.
Rulings: not run, evidence note
Points: 3 carried | 0 not carried. Point 1: "oldest complete dated copy" in the library's catalogue, "complete text of the Bible" (Khan), "earliest complete Masoretic Bible codex" (Phillips 2017); the date as 1008 to 1010 (catalogue), about 1008 or 1009 from five reckonings (Khan), 1009 (Tov, Fück); shelf mark Evr. I B 19 A in the catalogue, I Firkovitch Evr. I B 19a in Khan. Point 2 in the form the sources carry: the base of the *Biblia Hebraica* series from the third edition on (Khan, Fück, the 2022 preface, Hornkohl), and the usual yardstick for the Judean Desert scrolls (Tov 2017, 2020). Tov gives a different reason for the yardstick (most complete, closest to Ben Asher), so the node gives the two facts without the point's "so". "Standard" is qualified: the Hebrew University Bible and other Israeli editions rest on the Aleppo Codex (Khan, Tov). Point 3: about 930 (Aleppo Codex website), about 925 (Tov), 929 by the same scribe's dated Pentateuch; damaged in December 1947 (website) or 1948 (Khan); 294 of 487 or 295 of 491 leaves left (website), "about three-quarters" (Khan).
Lint: 0 failures | 0 warnings on the node beyond the link checker: doi.org and the Wayback Machine answered 429 to the checker after the run's own requests, and every link opened during the run.
Failing balance rules: none
People and terms: Abraham Firkovich, Aaron ben Asher and Geoffrey Khan written as person nodes, `drafted` for the same reason as the node. Firkovich's birth year differs: 1786 in the Jewish Encyclopedia and the GND, 1787 in Khan; the node gives both. Aaron ben Asher's dates are unknown; the Jewish Encyclopedia's 1901 remark that the Aleppo identification is "unfounded" is out of date and was not carried. No glossary entries: "colophon", "Masora" and "vocalisation" are put in plain words. The scribe and the patron are not named, so they need no nodes; the two sources disagree on the patron (V2).
Clear-queue: run by the arbiter as finder for V2 to V5. Its cold checker could not run, so nothing found here is closed.
Process notes: the library's exhibition catalogue and the Aleppo Codex website were read in Wayback captures from 2015 and 2016, because both live addresses now show other pages; the footnotes give the captures. Left out as Wikipedia-only leads: dimensions and layout, the decorated pages, the sale of 1134, Odessa, the order of the books, and Goshen-Gottstein's view that the codex was heavily corrected. Where Firkovich obtained the codex is in nothing the run opened (V5). The catalogue names the place Cairo and the patron Mevorakh son of Yosef; Khan gives Fustat and Joseph ibn Yazdād. The node gives both places and no patron.

---

### V1. No cold verifier pass
**Status:** open
**Kind:** unchecked
**Node:** `Evidence/Leningrad Codex`
**Source:** every footnote in the node, and in `People/Abraham Firkovich`, `People/Aaron ben Asher` and `People/Geoffrey Khan`
**What the node says:** the whole body of the four nodes
**What is open:** a cold pass by `agents/verifier.md`. The arbiter checked every quotation against raw source text and re-read every sentence against its page, which is not a cold pass.
**What would settle it:** a verifier run at the Verify only standard over the four nodes, then `sourced` with `sourced-with` on each node that passes.
**Needs:** a verifier pass
**Tried:** 2026-12-09, source-node: a headless start of a second agent from the shell was refused in this session.
**Verdict:**
**Checked by:**

### V2. Outhwaite on the colophon and the patron
**Status:** open
**Kind:** lead
**Node:** `Evidence/Leningrad Codex`
**Source:** Ben Outhwaite, "Beyond the Leningrad Codex: Samuel b. Jacob in the Cairo Genizah", in *Studies in Semitic Linguistics and Manuscripts: A Liber Discipulorum in Honour of Professor Geoffrey Khan*, ed. Nadia Vidro, Ronny Vollandt, Esther-Miriam Wagner and Judith Olszowy-Schlanger, Studia Semitica Upsaliensia 30 (Uppsala University Library, 2018), 320–340.
**What the node says:** nothing on the patron. The library's catalogue names him Mevorakh son of Yosef; Khan, citing Outhwaite, names a Karaite merchant "known as Joseph ibn Yazdād". The node also gives Fustat (Khan) and Cairo (catalogue) for the place.
**What is open:** Outhwaite's reading of the colophon, which Khan cites for the background of the manuscript.
**What would settle it:** the chapter, read in full.
**Needs:** Outhwaite 2018, Beyond the Leningrad Codex
**Tried:** 2026-12-09, source-node: OpenAlex lists a submitted version in the Cambridge repository (doi 10.17863/cam.70702); its download answered 503 twice.
**Verdict:**
**Checked by:**

### V3. The dated manuscripts catalogue
**Status:** open
**Kind:** lead
**Node:** `Evidence/Leningrad Codex`
**Source:** Malachi Beit-Arié, Colette Sirat and Mordechai Glatzer, *Codices hebraicis litteris exarati quo tempore scripti fuerint exhibentes*, vol. 1, *Jusqu'à 1020*, Monumenta Palaeographica Medii Aevi, Series Hebraica (Brepols, 1997).
**What the node says:** the date as the catalogue, Khan and Tov give it, and the five reckonings that "do not completely coincide" (Khan).
**What is open:** the standard description of the dated codices before 1020, which would give the reckonings one by one and the reading of the place.
**What would settle it:** the entry on the codex in vol. 1.
**Needs:** Beit-Arié 1997, Codices hebraicis litteris exarati 1
**Tried:** 2026-12-09, source-node: Crossref gives two reviews (Rouse, *Speculum*, 2000, 891–893; Schmelzer, *AJS Review*, 2001, 114–118), both on JSTOR or Cambridge Core behind a paywall; no open copy of the volume found.
**Verdict:**
**Checked by:**

### V4. Friedman on the Aleppo leaves after 1947
**Status:** open
**Kind:** lead
**Node:** `Evidence/Leningrad Codex`
**Source:** Matti Friedman, *The Aleppo Codex: A True Story of Obsession, Faith, and the Pursuit of an Ancient Bible* (Algonquin Books, 2012).
**What the node says:** that accounts of the damage differ: a riot of 2 December 1947 with no signs of burning (the Aleppo Codex website) against a fire in 1948 (Khan). Khan cites Friedman among his sources for the codex's history.
**What is open:** whether Friedman's account changes when or how the leaves were lost, which bears on point 3's "after 1947".
**What would settle it:** the book's chapters on the riot and on the codex in Israel.
**Needs:** Friedman 2012, The Aleppo Codex
**Tried:** 2026-12-09, source-node: not opened; a trade book with no open copy.
**Verdict:**
**Checked by:**

### V5. Iakerson on the codex and its provenance
**Status:** open
**Kind:** lead
**Node:** `Evidence/Leningrad Codex`
**Source:** S. M. Iakerson, "Leningradskii kodeks. Belletrizovannoe opisanie", in *Peterburgskoe vostokovedenie: Al'manakh. Festschrift v chest' I. A. Alimova* (Peterburgskoe Vostokovedenie, 2024), 361–371, doi 10.69538/PV.2024.53.51.017.
**What the node says:** nothing on where Firkovich obtained the codex; only that it came to the library with his first collection in 1863.
**What is open:** the article itself, which a secondary listing cites for the shelf mark, the reading of the colophon's dates and the codex's provenance.
**What would settle it:** the article, pp. 366–370.
**Needs:** Iakerson 2024, Leningradskii kodeks
**Tried:** 2026-12-09, source-node: Crossref gives the record; the publisher's listing loads by script and showed no text.
**Verdict:**
**Checked by:**
