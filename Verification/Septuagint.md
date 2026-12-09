# Septuagint

Open source checks for `Theology/Evidence/Septuagint.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-09, source-node, Source mode, queue worker 8 on Claude Opus 5.5. The run had no way to start subagents: the session offered no delegation tool, and a headless start of a second agent from the shell was refused. Every role ran inline in the one session. The node stays `drafted` until a cold verifier has passed it (V5).
Fields: the text researcher as primary (a text and its manuscripts) and the scholarship researcher with the steelman's scope for the reception, both played by the arbiter. Named and not commissioned: papyrology (the dates of the early fragments, carried through Tov's survey and Kraft's lists), classics (the sense of parthenos, carried through the lexicon as van der Kooij cites it).
Sources: 14 total | academic 8 | neutral-secondary 6 | confessional 0 | counter 0 | academic share 57 percent, or 50 percent with Tov's unplaced typescript (V1) counted as neutral-secondary. Counted by work: the three NETS parts are one source, and each Kraft page and each CSNTM record is one. Justin and Irenaeus in the New Advent translations count as neutral-secondary.
Best source: main A, academic (Tov 2008 and 2015, van der Vorm-Croughs 2014, NETS, all read in full) | counter A, academic (van der Kooij 1977 and de Sousa 2008, read in full, on what parthenos meant to the translator; Rösel 1991 only as de Sousa reports it)
Continental: checked. German: van der Kooij 1977 read in full; Rösel 1991 reached only through de Sousa 2008 and as records of its 2018 reprint (V4); Ziegler's *Untersuchungen* (1934) not reached. French: Dorival, Harl and Munnich 1994 seen only through van der Vorm-Croughs 2014, n. 245.
Newest academic source: 2015 (Tov, "The Septuagint in Codex Sinaiticus"). Van der Kooij 1977 is past 25 years; van der Vorm-Croughs 2014 and de Sousa 2008 still treat it as a main statement of the Zion reading.
Sentences: about 85 | no cold verifier pass | the arbiter re-read every footnoted sentence against the raw text of its source in a separate pass, then a review of the draft found five more places that went past the source; 19 changed | 0 cut | 0 unopened | 0 protected-flag. Every source was read in full.
Effort: close to same. The Zion reading (van der Kooij) and the open verdict (de Sousa) are read in full; the virgin birth reading (Rösel 1991) is stated only as de Sousa reports it, and Limits says so.
Rulings: not run, evidence note
Points: 3 carried | 0 not carried. Point 1: Torah around 250 BC (van der Vorm-Croughs 2014, 358; Tov on Ptolemy II), Prophets and Writings by the middle of the first century BC (Tov), the Sirach prologue (NETS); Greek Isaiah "generally dated around the middle of the second century B.C.E." with the proposals from 250 to 201 BC down to 170 to 132 BC (van der Vorm-Croughs 2014, 389–390). Point 2: almah rendered by parthenos (van der Vorm-Croughs 2014, 360), the NETS wording, and Matthew 1:23 as the one fulfilment quotation close to the Septuagint, with "they will call" (Viljoen 2007, 307–308). Point 3: the most reliable complete texts are the fourth and fifth century codices (Tov), copied by Christians alone by the fourth century (Tov 2015); no identified Greek Isaiah from before Jesus in Tov's survey or Kraft's list, the earliest from around AD 200, none before the fourth century with chapter 7, and the two Cave 7 scraps once proposed as Isaiah.
Lint: 0 failures | 1 warning on the node: the DOI of de Sousa 2008 answers 403 to the link checker; the HAL copy beside it opens. About 1450 words of prose.
Failing balance rules: rule 1 only if the typescript is counted as neutral-secondary (50 percent, at the line). Rule 4 not triggered (no advocacy cited).
People and terms: Arie van der Kooij written as a person node and Old Greek as a term, both `drafted` for the same reason as the node.
Clear-queue: run by the arbiter as finder for V1 to V4. Its cold checker could not run, so nothing found here is closed beyond partial.
Process notes: the stub's "the prophets later" is carried with Tov's date. Tov's short "Septuagint" typescript is cited as a typescript; where it was published is open (V1). The Göttingen online catalogue now loads its records by script and its XML behind a login, so no entry was read there.

---

### V1. Where Tov's short "Septuagint" was published
**Status:** open
**Kind:** metadata
**Node:** `Evidence/Septuagint`
**Source:** Emanuel Tov, "Septuagint", author's typescript, 1–4, <http://www.emanueltov.info/docs/varia/202.lxx.intro.short.varia.pdf>.
**What the node says:** the name, the Letter of Aristeas, the contents, the dates of the Torah and of the Prophets and Writings, the codices B, A and S, the Sirach dates, and the later revisions, all cited to this typescript.
**What is open:** the published form. The file is item 202 in the Varia list of Tov's website. Item 202 of his bibliography is "The Septuagint Translation of the Hebrew Bible: Its Nature and Importance for Scholarship", *Annals of the Institute for Comparative Studies of Culture* (Tokyo Woman's Christian University) 69 (2008), 47–58, which CiNii also records. A four page typescript headed "Septuagint" may be a short form of it, or another piece.
**What would settle it:** the Tokyo article, or Tov naming the typescript's source.
**Needs:** Tov 2008, The Septuagint Translation of the Hebrew Bible
**Tried:** 2026-12-09, source-node: Tov's website and bibliography read; CiNii OpenSearch gave the article record; the CiNii record page answered 202 with no content, dropped.
2026-12-09, clear-queue (arbiter as finder): the Tokyo Woman's Christian University repository search page loads its results by script and showed none.
**Verdict:**
**Checked by:**

### V2. Page range of Tov's chapter in TSAJ 121
**Status:** partial
**Kind:** metadata
**Node:** `Evidence/Septuagint`
**Source:** Emanuel Tov, "The Greek Biblical Texts from the Judean Desert", in *Hebrew Bible, Greek Bible, and Qumran: Collected Essays*, TSAJ 121 (Mohr Siebeck, 2008), chapter 23; first published in *The Bible as Book: The Transmission of the Greek Text*, ed. Scot McKendrick and Orlaith A. O'Sullivan (British Library and Oak Knoll Press, 2003), 97–122.
**What the node says:** the footnote cites the chapter at 339–364 in the 2008 volume, and the typescript's own pages.
**What is open:** the last page. The contents scan gives the chapter's start, 339, and the next chapter's, 365; 364 is read off that, as chapter 10 runs to 154 before chapter 11 at 155. No cold checker has seen it.
**What would settle it:** the chapter's last page in the volume.
**Needs:** Tov 2008, Hebrew Bible, Greek Bible, and Qumran
**Tried:** 2026-12-09, source-node: author's copy of the preliminaries read; Crossref has the book (10.1628/978-3-16-151454-8) but no chapter records; OpenAlex returned nothing for the chapter; Mohr Siebeck's book page gave no contents.
2026-12-09, clear-queue (arbiter as finder): the hbz record of the volume links a scan of its contents, <https://digitale-objekte.hbz-nrw.de/storage/2009/12/17/file_36/3400926.pdf>, read: chapter 23 at 339, chapter 24 at 365. The footnote now cites 339–364.
**Verdict:**
**Checked by:**

### V3. Greek Isaiah fragments catalogued since 2004
**Status:** open
**Kind:** lead
**Node:** `Evidence/Septuagint`
**Source:** Alfred Rahlfs and Detlef Fraenkel, *Verzeichnis der griechischen Handschriften des Alten Testaments*, I/1: *Die Überlieferung bis zum VIII. Jahrhundert* (Vandenhoeck & Ruprecht, 2004); the Göttingen Septuagint online catalogue.
**What the node says:** that neither Tov's survey nor Kraft's list has an identified Greek Isaiah from before Jesus, that the earliest date from around AD 200, and that none before the fourth century has chapter 7.
**What is open:** whether a Greek Isaiah fragment earlier than AD 200, or an early copy of chapter 7, has been identified or redated since Kraft's last revision in 2004.
**What would settle it:** the Isaiah entries of the 2004 Verzeichnis, or the online catalogue searched by book and date.
**Needs:** Rahlfs 2004, Verzeichnis der griechischen Handschriften
**Tried:** 2026-12-09, source-node: the Göttingen catalogue pages for Ra 943 and Ra 965 load their content by script, and the XML route asks for a login, dropped; the 2004 Verzeichnis not found in an open copy.
2026-12-09, clear-queue (worker 8 as finder, ticket 21): the Trismegistos LDAB search answered a security check, dropped.
**Verdict:**
**Checked by:**

### V4. What the translator meant by parthenos
**Status:** partial
**Kind:** lead
**Node:** `Evidence/Septuagint`
**Source:** Martin Rösel, "Die Jungfrauengeburt des endzeitlichen Immanuel: Jesaja 7 in der Übersetzung der Septuaginta", *Jahrbuch für Biblische Theologie* 6 (1991), 135–151; Ronald L. Troxel, "Isaiah 7,14–16 through the Eyes of the Septuagint", *Ephemerides Theologicae Lovanienses* 79/1 (2003), 1–22, doi:10.2143/etl.79.1.608; Johan Lust, "A Septuagint Christ Preceding Jesus Christ? Messianism in the Septuagint Exemplified in Isa 7,10–17", in *Messianism and the Septuagint: Collected Essays by J. Lust*, ed. Katrin Hauspie, BETL 178 (Peeters, 2004), 211–226.
**What the node says:** that a 1991 case holds the translator meant a supernatural, sinless messiah, drawing on a Hellenistic idea of a saviour's virgin birth, as Rodrigo de Sousa (2008, 213–216) reports it, and that it was read only in that report.
**What is open:** Rösel's own words, and what Troxel 2003 and Lust 2004 argue. De Sousa, read in full, puts Lust with van der Kooij on the Zion reading. All three are listed in van der Vorm-Croughs 2014, 360 n. 178. Rösel 1991 was reprinted in Martin Rösel, *Tradition and Innovation: English and German Studies on the Septuagint* (SBL Press, 2018), 197–220.
**What would settle it:** Rösel 1991 or its 2018 reprint read in full, then Troxel 2003.
**Needs:** Rösel 1991, Die Jungfrauengeburt des endzeitlichen Immanuel
**Tried:** 2026-12-09, source-node: Troxel 2003 has a Crossref record, and OpenAlex for its DOI lists no open copy; OpenAlex found de Sousa 2008 with an open HAL copy, read in full and now cited; OpenAlex and Crossref give the 2018 reprint of Rösel (10.2307/j.ctv64h75k.12, pp. 197–220) with no open copy; the SBL Press site search answered 403; Lust 2004 found only as citations.
2026-12-09, clear-queue (worker 8 as finder, ticket 21): OpenAlex lists the 2018 reprint volume (10.2307/j.ctv64h75k) as closed access with no repository copy.
**Verdict:**
**Checked by:**

### V5. No cold verifier pass
**Status:** open
**Kind:** unchecked
**Node:** `Evidence/Septuagint`
**Source:** every footnote of the node.
**What the node says:** the whole body.
**What is open:** the pipeline's cold verifier never ran, since the run could not start a subagent. The arbiter checked every sentence against the raw source text in a separate pass, which is not a cold check.
**What would settle it:** `agents/verifier.md` run over the node at the Verify only standard. If it passes, the node can go to `sourced` with `sourced-with` written.
**Needs:** a verifier pass
**Tried:** 2026-12-09, source-node: arbiter's own pass, 14 sentences changed.
2026-12-09, clear-queue run of ticket 21 (queue worker 8): the session offered no delegation tool. A headless child session answered a one word test, but a headless verifier with a tool allowlist, and then one with no permissions reading staged copies of the cited sources, were both refused by the host's permission check. No verifier ran.
**Verdict:**
**Checked by:**
