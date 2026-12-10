# Leningrad Codex

Open source checks for `Theology/Evidence/Leningrad Codex.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-09, source-node, Source mode, queue worker 8 on Claude Opus 5.5, in two runs. The first (ticket 9) could start no subagents: every role ran inline and the node stayed `drafted`. The second (ticket 25) ran the cold verifier at the Verify only standard as five subagents, four by section and one over the whole note for density, structure, balance and the adversarial pass, then one more over the rewritten sentences, and a finder (Claude Sonnet 5.5) and a cold checker on V3 to V6. Each verifier and the checker consulted Claude Fable 5.2 as an advisor. To sourced.
Fields: the text researcher as primary (a manuscript), and the scholarship researcher with the steelman's scope for the reception, both played by the arbiter. The librarian output was compiled by the arbiter from disk. Named and not commissioned: codicology and palaeography (carried through the library's catalogue, Khan, Outhwaite and Phillips), and the history of the Aleppo Codex after 1947 (carried through the Aleppo Codex website and Khan).
Sources: 14 total | academic 10 | neutral-secondary 4 | confessional 0 | counter 0 | academic share 71 percent, recounted by the cold verifier. Counting the three Aleppo Codex website pages as one source: 12 total, academic share 83 percent. The library's exhibition catalogue and *Tyndale Bulletin* (Phillips 2017) are counted as academic; the *Neue Deutsche Biographie* and the Aleppo Codex website as neutral-secondary. The 1998 facsimile is cited from its Crossref record and Outhwaite's bibliography.
Copies read: the three Open Book Publishers volumes in the Internet Archive's mirrors of the OAPEN PDFs, since the publisher's site and OAPEN answered every verifier with bot checks or 429; Phillips 2017 in the Cambridge repository; Outhwaite 2018 in the whole volume's PDF on DiVA; Tov 2017 in the copy the vault already cites, a re-post of the published pages; Tov 2020 in the Doshisha repository; the library's catalogue at its live address, which still carries the entry word for word (the first run's footnote said it was gone, and it now cites the live page); the Aleppo Codex website in Wayback captures of 2015 and 2016. The live addresses of those pages now show one holding page for a new digital edition, whose way in asks for a password; the old articles are gone from them, so the captures count.
Best source: main A, academic (the library's catalogue; Khan 2020 and Outhwaite 2018, read in full) | counter A, academic (Khan 2020 on the codex as a post-Masoretic copy corrected toward the Aleppo Codex and on the editions built on the Aleppo Codex; Phillips 2020 on the correction note; Tov 2017 and 2020 on the yardstick, all read in full)
Continental: checked. Russian: the library's catalogue read in full and used; Iakerson 2024 read as its abstract only (V5). German: Fück 1977 read in full and used. French: Beit-Arié, Sirat and Glatzer 1997, with a French edition of the colophon, not reached (V3); Würthwein 2014, which Outhwaite says reads Cairo, not cited. Hebrew: Ofer 1989 and Yeivin 1968, on the Aleppo Codex, seen only as cited.
Newest academic source: 2022 (the preface by Crowther, Hornkohl and Khan)
Sentences: 83 checked | 46 supported | 31 fixed | 5 cut | 1 unopened | 0 protected-flag; 73 of those are the section verifiers' and 10 the whole-note verifier's, whose rulings fall on sentences the section verifiers also checked. Recheck of the rewritten sentences and footnotes: 27 checked | 19 supported | 8 fixed | 0 cut | 0 unopened | 0 protected-flag. The unopened source is the 1998 facsimile, a Crossref record, which carries only its own publication. The fixes were applied in the verifiers' wording, except where a fix would have named a person with no node in the vault: the scribe, the patron, Jacob ben Chayyim, Mishael ben Uzziel, Ben Naftali, and the editors of two Israeli editions. Those sentences were narrowed instead ("another Masorete", "some other Israeli editions"), and "In the differences it records" is the arbiter's wording. The recheck's fixes were applied without a third pass. The main changes: the catalogue cited at its live address; the Kahle and facsimile paragraph cut from the Description, its facts carried in Shows and Source; the *Biblia Hebraica* base text limited to the third edition on; *Hebrew Bible: A Critical Edition* given in Hornkohl's words, "will have as its base text"; the Tel Aviv edition no longer joined to *Biblia Hebraica Leningradensia*, which no source read does; "rival" Masorete, "other Israeli editions", "no dated note" and a 294 against 295 count that read as a dispute over survivors all narrowed to what the sources say; three sentences that only signposted the next cut; a Translation line added to Source.
Effort: same. The limits (a post-Masoretic copy whose correction is read two ways; the place; Israeli editions on the Aleppo Codex; the yardstick for consonants only; the Aleppo Codex older but incomplete and undated; accounts of its damage) rest on Khan, Phillips, Outhwaite and Tov, the same register as the main facts. Not carried: Khan's remark (pp. 27–28) that he cites L directly where the reading in *Biblia Hebraica Stuttgartensia* is a problem.
Rulings: not run, evidence note
Points: 3 carried | 0 not carried. Point 1: "oldest complete dated copy" in the library's catalogue, "complete text of the Bible" (Khan), "earliest complete Masoretic Bible codex" (Phillips 2017); the date as the note's Sivan 4770 from Creation and four other reckonings (Outhwaite), about 1008 or 1009 (Khan), 1008 to 1010 (catalogue), 1009 (Tov, Fück); shelf mark Evr. I B 19 A in the catalogue, I Firkovitch Evr. I B 19a in Khan. Point 2 in the form the sources carry: the base of the *Biblia Hebraica* series from the third edition on (Khan, Fück, Outhwaite, the 2022 preface, Hornkohl), and the usual yardstick for the Judean Desert scrolls (Tov 2017, 2020). Tov gives a different reason for the yardstick (most complete, closest to Ben Asher), so the node gives the two facts without the point's "so". "Standard" is qualified: the Hebrew University Bible and other Israeli editions rest on the Aleppo Codex (Khan, Tov). Point 3: about 930 (Aleppo Codex website), about 925 (Tov), 929 by the same scribe's dated Pentateuch; damaged in December 1947 (website) or 1948 (Khan); 294 of 487 or 295 of 491 leaves left (website), "about three-quarters" (Khan).
Lint: 0 failures | warnings on the node are all the link checker's: 429 from doi.org and the Wayback Machine, and one 502 from the Doshisha repository for Tov 2020, which opened during the run. About 960 words of body text.
Failing balance rules: none
Description items: date, current location and catalogue number carried with sources. Find spot not found: no source read says where Firkovich obtained the codex (V5). The patron and the scribe are named in the sources but not in the node, since neither has a person node.
People and terms: Abraham Firkovich, Aaron ben Asher and Geoffrey Khan written as person nodes in the first run and verified cold in the second, all three `sourced`, each with its own file here. Firkovich's birth year differs: 1786 in the Jewish Encyclopedia and the GND, 1787 in Khan; the node gives both, and gives his death as June 1874, since a secondary listing gives 17 June against the Jewish Encyclopedia's 7 June. Aaron ben Asher's dates are unknown; the Jewish Encyclopedia's 1901 remark that the Aleppo identification is "unfounded" is out of date and was not carried. No glossary entries: "colophon", "Masora" and "vocalisation" are put in plain words. The scribe, the patron, Outhwaite, Phillips and Stern are not named in the prose, so they need no nodes.
Clear-queue: run 2026-12-09 by the arbiter as finder on V2 to V5, with no cold checker. Run again 2026-12-10 (ticket 25) on V3 to V6 with a finder and a cold checker given only locations; V2 and V1 closed by the verifier pass; V7 added for the volume of Tov 2017 and worked by the arbiter as finder.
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
**Verdict:** Cold verifier pass at the Verify only standard: 83 checked | 46 supported | 31 fixed | 5 cut | 1 unopened | 0 protected-flag; the recheck of the rewritten sentences 27 checked | 19 supported | 8 fixed. The one unopened source is the 1998 facsimile, read as its Crossref record, which carries only the fact of its publication; Outhwaite's bibliography (p. 339) gives its subtitle and both publishers. Every other source was opened at full access. All fixes and cuts are applied, except where a fix would have named a person with no node in the vault (see the run record).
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
