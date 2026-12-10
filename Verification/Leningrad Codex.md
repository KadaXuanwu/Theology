# Leningrad Codex

Open source checks for `Theology/Evidence/Leningrad Codex.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-09, source-node, Source mode, queue worker 8 on Claude Opus 5.5. The run had no way to start subagents: the session offered no delegation tool. A bare headless call to a second agent from the shell answered, but the call that would have started the cold verifier was refused. Every role ran inline in the one session. The node stays `drafted` until a cold verifier has passed it (V1).
Fields: the text researcher as primary (a manuscript), and the scholarship researcher with the steelman's scope for the reception, both played by the arbiter. The librarian output was compiled by the arbiter from disk. Named and not commissioned: codicology and palaeography (carried through the library's catalogue, Khan, Outhwaite and Phillips), and the history of the Aleppo Codex after 1947 (carried through the Aleppo Codex website and Khan).
Sources: 14 total | academic 10 | neutral-secondary 4 | confessional 0 | counter 0 | academic share 71 percent. Counting the three Aleppo Codex website pages as one source: 12 total, academic share 83 percent. The library's exhibition catalogue is counted as academic (holding institution); the *Neue Deutsche Biographie* and the Aleppo Codex website as neutral-secondary. The 1998 facsimile is cited from its Crossref record only.
Copies read: the three Open Book Publishers volumes (Khan 2020; the 2020 and 2022 collections with Hornkohl, Phillips, Crowther and the preface) in the Internet Archive's mirror of the OAPEN open access PDFs; Phillips 2017 in the Cambridge repository copy of the publication, since the publisher's PDF answered 403; Outhwaite 2018 in the whole volume's PDF on Uppsala's DiVA; Tov 2017 in the copy the vault already cites; Tov 2020 in the Doshisha repository; the library's catalogue and the Aleppo Codex website in Wayback captures of 2015 and 2016, both live addresses now showing other pages; the GND records through lobid.org.
Best source: main A, academic (the library's catalogue; Khan 2020 and Outhwaite 2018, read in full) | counter A, academic (Khan 2020 on the codex as a post-Masoretic copy corrected toward the Aleppo Codex and on the editions built on the Aleppo Codex; Phillips 2020 on the correction note; Tov 2017 and 2020 on the yardstick, all read in full)
Continental: checked. Russian: the library's catalogue read in full and used; Iakerson 2024 found as a record only (V5). German: Fück 1977 read in full and used. French: none found; Outhwaite cites a French edition of the colophon in Beit-Arié, Sirat and Glatzer 1997 (V3). Hebrew: Ofer 1989 and Yeivin 1968, on the Aleppo Codex, seen only as cited by the Aleppo Codex website and Khan, not opened.
Newest academic source: 2022 (the preface by Crowther, Hornkohl and Khan)
Sentences: about 60 | no cold verifier pass | the arbiter checked every quotation by script against the raw text of its source (all found; the one Russian quotation is the node's translation), checked the page of each by its printed running head, then re-read every footnoted sentence against its page; a review of the draft found the Tov pages one off and a folio 479r sentence resting on one source where another reads the note differently, both fixed; about 20 changed | 1 cut (the folio 479r sentence) | 0 unopened | 0 protected-flag. Every source behind a sentence was read in full, except the facsimile, which carries only the fact of its publication, and Stern 2017, which is quoted as Outhwaite quotes it (V6).
Effort: same. The limits (a post-Masoretic copy whose correction is read two ways; the place read three ways; Israeli editions on the Aleppo Codex; the yardstick as a reference point for consonants only; the qualifiers on "oldest complete") rest on Khan, Phillips, Outhwaite and Tov, the same register as the main facts. No published case that the codex is not what the catalogue says was found.
Rulings: not run, evidence note
Points: 3 carried | 0 not carried. Point 1: "oldest complete dated copy" in the library's catalogue, "complete text of the Bible" (Khan), "earliest complete Masoretic Bible codex" (Phillips 2017); the date as the note's Sivan 4770 from Creation and four other reckonings (Outhwaite), about 1008 or 1009 (Khan), 1008 to 1010 (catalogue), 1009 (Tov, Fück); shelf mark Evr. I B 19 A in the catalogue, I Firkovitch Evr. I B 19a in Khan. Point 2 in the form the sources carry: the base of the *Biblia Hebraica* series from the third edition on (Khan, Fück, Outhwaite, the 2022 preface, Hornkohl), and the usual yardstick for the Judean Desert scrolls (Tov 2017, 2020). Tov gives a different reason for the yardstick (most complete, closest to Ben Asher), so the node gives the two facts without the point's "so". "Standard" is qualified: the Hebrew University Bible and other Israeli editions rest on the Aleppo Codex (Khan, Tov). Point 3: about 930 (Aleppo Codex website), about 925 (Tov), 929 by the same scribe's dated Pentateuch; damaged in December 1947 (website) or 1948 (Khan); 294 of 487 or 295 of 491 leaves left (website), "about three-quarters" (Khan).
Lint: 0 failures | 0 warnings on the node beyond the link checker, whose warnings on it are all 429 answers: the library's catalogue and the three Aleppo Codex website captures on the Wayback Machine, and the doi.org links for OBP.0163, OBP.0330.11, OBP.0207.07 and OBP.0207.10; one is a 503, the Cambridge repository DOI for Phillips 2017. All of them opened during the run, the OBP ones through the mirror named above. The full `npm run check` passed.
Failing balance rules: none
People and terms: Abraham Firkovich, Aaron ben Asher and Geoffrey Khan written as person nodes, `drafted` for the same reason as the node, each with its own file here. Firkovich's birth year differs: 1786 in the Jewish Encyclopedia and the GND, 1787 in Khan; the node gives both, and gives his death as June 1874, since a secondary listing gives 17 June against the Jewish Encyclopedia's 7 June. Aaron ben Asher's dates are unknown; the Jewish Encyclopedia's 1901 remark that the Aleppo identification is "unfounded" is out of date and was not carried. No glossary entries: "colophon", "Masora" and "vocalisation" are put in plain words. The scribe, the patron, Outhwaite, Phillips and Stern are not named in the prose, so they need no nodes.
Clear-queue: run by the arbiter as finder on V2 to V5, routes in each Tried line. Its cold checker could not run, so nothing found here is closed beyond partial. V2 was read in full and the node now cites it.
Process notes: left out as Wikipedia-only leads: dimensions and layout, the decorated pages, the sale of 1134, Odessa, the order of the books, and Goshen-Gottstein's view that the codex was heavily corrected. Where Firkovich obtained the codex is in nothing the run opened (V5). Crowther 2022 reads the folio 479r note as the scribe calling himself a student of Aaron ben Asher; Phillips 2020 reads it as a third-person note on correction; the node gives Phillips's reading only, and Crowther is cited only in the Aaron ben Asher node, for the treatise. The patron is named Mevorakh ben Joseph ben Netanel, "known as Ibn Yazdād ha-Kohen", in Outhwaite's translation; the catalogue gives Mevorakh son of Yosef and Khan "Joseph ibn Yazdād"; the node names no patron.

---

### V1. No cold verifier pass
**Status:** confirmed
**Kind:** unchecked
**Node:** `Evidence/Leningrad Codex`
**Source:** every footnote in the node
**What the node says:** the whole body
**What is open:** nothing
**What would settle it:** a verifier run at the Verify only standard over the node, then `sourced` with `sourced-with`.
**Tried:** 2026-12-09, source-node: the session had no delegation tool; a bare headless call to a second agent from the shell answered, and the call starting the verifier with the node, its sources and the verifier brief was refused.
2026-12-10, clear-queue run of ticket 25 (queue worker 8): `agents/verifier.md` run as five cold subagents, four over the sections and one over the whole note for density, structure, balance and the adversarial pass, then one more over the rewritten sentences.
**Verdict:** Cold verifier pass at the Verify only standard: 83 checked | 46 supported | 31 fixed | 5 cut | 1 unopened | 0 protected-flag; the recheck of the rewritten sentences RECHECK. The one unopened source is the 1998 facsimile, read as its Crossref record, which carries only the fact of its publication; Outhwaite's bibliography (p. 339) gives its subtitle and both publishers. Every other source was opened at full access. All fixes and cuts are applied, except where a fix would have named a person with no node in the vault (see the run record).
**Checked by:** clear-queue run, 2026-12-10 (pipeline, not a human)

### V2. Outhwaite on the colophon and the patron
**Status:** confirmed
**Kind:** lead
**Node:** `Evidence/Leningrad Codex`
**Source:** Benjamin M. Outhwaite, "Beyond the Leningrad Codex: Samuel b. Jacob in the Cairo Genizah", in *Studies in Semitic Linguistics and Manuscripts: A Liber Discipulorum in Honour of Professor Geoffrey Khan*, ed. Nadia Vidro, Ronny Vollandt, Esther-Miriam Wagner and Judith Olszowy-Schlanger, Studia Semitica Upsaliensia 30 (Uppsala University Library, 2018), 320–340.
**What the node says:** at first, nothing on the patron, with Fustat (Khan) and Cairo (catalogue) for the place. Now it cites the chapter for the note on folio 1r, the place, the year 4770 from Creation and the dispute over the place.
**What is open:** nothing
**What would settle it:** the verifier pass in V1.
**Tried:** 2026-12-09, source-node: OpenAlex lists a submitted version in the Cambridge repository (doi 10.17863/cam.70702); its download answered 503 three times.
2026-12-09, clear-queue: OpenAlex lists the whole volume on Uppsala's DiVA (diva2:1192909); its PDF opened, and the chapter was read in full at pp. 320–340.
2026-12-10, clear-queue run of ticket 25 (queue worker 8): the cold verifiers read the chapter in full on DiVA and checked every sentence that cites it.
**Verdict:** Read in full. The note on folio 1r, in Outhwaite's translation (p. 323), says the codex "was written, furnished with vocalisation and masora, and carefully checked in Fusṭāṭ" and completed in Sivan 4770 from Creation, with four other reckonings; Outhwaite says readings of "Cairo" are mistaken. The patron is "Mevoraḵ ben Joseph ben Netanʾel" (p. 323), "known as Ibn Yazdād ha-Kohen" (p. 324). The cold verifiers confirmed the sentences citing the chapter, with three fixes: the folio 1r note is placed on p. 321, the translation runs pp. 323–326, and the 491 leaves are confirmed on p. 330 n. 60. The node still names no patron.
**Checked by:** clear-queue run, 2026-12-10 (pipeline, not a human)

### V3. The dated manuscripts catalogue
**Status:** open
**Kind:** lead
**Node:** `Evidence/Leningrad Codex`
**Source:** Malachi Beit-Arié, Colette Sirat and Mordechai Glatzer, *Codices hebraicis litteris exarati quo tempore scripti fuerint exhibentes*, vol. 1, *Jusqu'à 1020*, Monumenta Palaeographica Medii Aevi, Series Hebraica (Brepols, 1997).
**What the node says:** the date as Outhwaite, Khan, the catalogue and Tov give it.
**What is open:** the standard description of the dated codices before 1020, with a French edition of the colophon, which would give the reckonings one by one with their conversions.
**What would settle it:** the entry on the codex in vol. 1.
**Needs:** Beit-Arié 1997, Codices hebraicis litteris exarati 1
**Tried:** 2026-12-09, source-node: Crossref gives the volume only through two reviews, Rouse in *Speculum* (2000), 891–893, and Schmelzer in *AJS Review* (2001), 114–118.
2026-12-09, clear-queue: the Rouse review's DOI resolves to the University of Chicago Press, which answered 403; the Schmelzer review's DOI opens a Cambridge Core abstract page, with the review itself not open; no open copy of the volume found through OpenAlex.
2026-12-10, clear-queue (finder and cold checker, ticket 25): no open copy of vol. 1 and no scan on the Internet Archive; an open review of vol. 4 (journals.openedition.org/ccm/20328) describes the series format, a French edition and translation of each colophon, but not the Leningrad entry; the Cambridge Core pages for the 2001 reviews of vol. 1 give the header and a first-page preview only. No checker ruling, since nothing was found.
**Verdict:**
**Checked by:**

### V4. Friedman on the Aleppo leaves after 1947
**Status:** open
**Kind:** lead
**Node:** `Evidence/Leningrad Codex`
**Source:** Matti Friedman, *The Aleppo Codex: A True Story of Obsession, Faith, and the Pursuit of an Ancient Bible* (Algonquin Books, 2012).
**What the node says:** that accounts of the damage differ: a riot of 2 December 1947 with no signs of burning (the Aleppo Codex website) against a fire in 1948 (Khan). Khan cites Friedman among his sources for the codex's history.
**What is open:** what Friedman 2012 says on when and how the leaves were lost, and so whether point 3's "after 1947" needs qualifying. A Biblical Archaeology Society teaser for Ofer's 2015 *Biblical Archaeology Review* article gives 1957 for the codex's arrival in Israel, against the 1958 the node takes from the Aleppo Codex website; the teaser is not a source to cite.
**What would settle it:** the book's chapters on the riot and on the codex in Israel.
**Needs:** Friedman 2012, The Aleppo Codex
**Tried:** 2026-12-09, source-node: not opened.
2026-12-09, clear-queue: Internet Archive full-text search finds the book as a lending-library scan (aleppocodextrues0000frie), snippets only, which show nothing on the loss of the leaves; no open copy.
2026-12-10, clear-queue (finder and cold checker, ticket 25): the Internet Archive item is a restricted lending scan whose in-item search answers "Item not available"; the Biblical Archaeology Society teaser for Yosef Ofer, "The Mystery of the Missing Pages of the Aleppo Codex", *Biblical Archaeology Review* (July/August 2015), says Ofer discusses Friedman's findings but gives none of them, and the article is for members only; Ofer's *Textus* 26 (2016), 173–198, is closed. Checker ruling: open.
**Verdict:**
**Checked by:**

### V5. Iakerson on the codex and its provenance
**Status:** partial
**Kind:** lead
**Node:** `Evidence/Leningrad Codex`
**Source:** S. M. Iakerson, "Leningradskii kodeks. Belletrizovannoe opisanie", in *Peterburgskoe vostokovedenie: Al'manakh. Festschrift v chest' I. A. Alimova* (Peterburgskoe Vostokovedenie, 2024), 361–371, doi 10.69538/PV.2024.53.51.017.
**What the node says:** nothing on where Firkovich obtained the codex; only that it came to the library with his first collection in 1863.
**What is open:** the article's body, pp. 366–370: where Firkovich obtained the codex, and Iakerson's reading of the dates. The abstract dates the copying "between 1008 and 1013", wider than any date the node gives, but in the Russian abstract "1008—1013?" stands after the patron's name, so it may not be a date of copying.
**What would settle it:** the article, pp. 366–370.
**Needs:** Iakerson 2024, Leningradskii kodeks
**Tried:** 2026-12-09, source-node: Crossref gives the record.
2026-12-09, clear-queue: the listing on search.rads-doi.org loads by script and showed no text; no open copy found.
2026-12-10, clear-queue (finder and cold checker, ticket 25): the rads-doi.org record carries the Russian and English abstracts in its page head, read; Crossref gives pp. 361–371; CyberLeninka and eLIBRARY answered 403; no publisher site and no full text found. Checker ruling: partial.
**Verdict:** Abstract only, from the DOI record (search.rads-doi.org/project/17812/object/257938). It confirms the citation, Fustat ("old Cairo"), the scribe Samuel ben Jacob, the patron "Меворах бен Иосеф бен Нетанэль, известный как Бен Аздад", and acquisition by the library in 1863. It promises an account of how the codex was found and gives none. Nothing in the node changes on an abstract.
**Checked by:** clear-queue run, 2026-12-10 (pipeline, not a human)

### V6. Stern on the place of writing
**Status:** open
**Kind:** content
**Node:** `Evidence/Leningrad Codex`
**Source:** David Stern, *The Jewish Bible: A Material History* (University of Washington Press, 2017), 199.
**What the node says:** that a 2017 suggestion put the writing of the codex "probably in the land of Israel", quoted as Outhwaite 2018, p. 323 n. 10, quotes it.
**What is open:** Stern's own sentence and its context.
**What would settle it:** the book, p. 199.
**Needs:** Stern 2017, The Jewish Bible
**Tried:** 2026-12-09, source-node: read only as Outhwaite quotes it; the book was not searched.
2026-12-10, clear-queue (finder, ticket 25): no scan on the Internet Archive; the University of Washington Press page answers "Book not found" and the De Gruyter chapter page is dead; Crossref puts p. 199 in chapter 4, "The Jewish Bible since the Sixteenth Century", pp. 159–204. Stern's sentence not seen. No checker ruling, since nothing was found.
**Verdict:**
**Checked by:**

### V7. Volume of Tov's article in Bogoslovlje
**Status:** open
**Kind:** metadata
**Node:** `Evidence/Leningrad Codex`
**Source:** Emanuel Tov, "The Essence and History of the Masoretic Text", *Bogoslovlje* 76/1 (2017), 7–26.
**What the node says:** the footnote cites the article as vol. 76, issue 1.
**What is open:** the volume number. The copy read, a re-post of the published pages, prints "БОГОСЛОВЉЕ 1 • 2017" with no volume; the year, issue and pages are confirmed from it.
**What would settle it:** the journal's own record of the 2017 issue, or a catalogue record of the article.
**Needs:** Tov 2017, The Essence and History of the Masoretic Text
**Tried:** 2026-12-10, cold verifier (ticket 25): Crossref and OpenAlex hold no record of the article; the faculty's site gave no list of issues.
2026-12-10, clear-queue (arbiter as finder, ticket 25): Crossref has no journal record for *Bogoslovlje*; the faculty's journal page (bfspc.bg.ac.rs/bogoslovlje) lists editors and guidelines but no issues; the journal's own site (bogoslovlje.pbf.rs) answered 200 with no archive in its page. No checker ruling, since nothing was found.
**Verdict:**
**Checked by:**
