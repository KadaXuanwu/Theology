# Septuagint

Open source checks for `Theology/Evidence/Septuagint.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-09, source-node, Source mode, queue worker 8 on Claude Opus 5.5. The run had no way to start subagents: the session offered no delegation tool, and a headless start of a second agent from the shell was refused. Every role ran inline in the one session. The node stays `drafted` until a cold verifier has passed it (V5).
Fields: the text researcher as primary (a text and its manuscripts) and the scholarship researcher with the steelman's scope for the reception, both played by the arbiter. Named and not commissioned: papyrology (the dates of the early fragments, carried through Tov's survey and Kraft's lists), classics (the sense of parthenos, carried through the lexicon as van der Kooij cites it).
Sources: 13 total | academic 7 | neutral-secondary 6 | confessional 0 | counter 0 | academic share 54 percent, counted by the arbiter. The three NETS parts count as one source. Justin and Irenaeus in the New Advent translations count as neutral-secondary.
Best source: main A, academic (Tov 2008 and 2015, van der Vorm-Croughs 2014, NETS, all read in full) | counter A, academic (van der Kooij 1977, read in full, on what parthenos meant to the translator)
Continental: checked. German: van der Kooij 1977 read in full; Rösel 1991 reached only as a record (V4); Ziegler's *Untersuchungen* (1934) not reached. French: Dorival, Harl and Munnich 1994 seen only through van der Vorm-Croughs 2014, n. 245.
Newest academic source: 2015 (Tov, "The Septuagint in Codex Sinaiticus"). Van der Kooij 1977 is past 25 years; van der Vorm-Croughs 2014 still lists it among the main studies of the verse and his 140 BC date among the current proposals.
Sentences: 77 counted | no cold verifier pass | the arbiter re-read every footnoted sentence against the raw text of its source in a separate pass and changed 14 | 0 cut | 0 unopened | 0 protected-flag. Every source was read in full except Rahlfs 1935, cited as a record from the NETS list of abbreviations.
Effort: same, by the arbiter's own reading. The reading of parthenos as a virgin birth in the translator's own mind has no source read for it; Limits says so, and V4 holds the works that would carry it.
Rulings: not run, evidence note
Points: 3 carried | 0 not carried. Point 1: Torah around 250 BC (van der Vorm-Croughs 2014, 358; Tov on Ptolemy II), Prophets and Writings by the middle of the first century BC (Tov), the Sirach prologue (NETS); Greek Isaiah "generally dated around the middle of the second century B.C.E." with the proposals from 250 to 201 BC down to 170 to 132 BC (van der Vorm-Croughs 2014, 389–390). Point 2: almah rendered by parthenos (van der Vorm-Croughs 2014, 360), the NETS wording, and Matthew 1:23 applying this Greek text to Jesus (van der Kooij 1977, 96). The point's "quotes" is carried as "applies": the exact wording of Matthew against the Greek Isaiah was not compared from a source. Point 3: the most reliable complete texts are the fourth and fifth century codices (Tov), copied by Christians alone by the fourth century (Tov 2015); no identified Greek Isaiah from before Jesus in Tov's survey or Kraft's list, the earliest from around AD 200, none before the fourth century with chapter 7, and the two Cave 7 scraps once proposed as Isaiah.
Lint: 0 failures | 0 warnings on the node. About 1255 words of prose.
Failing balance rules: rule 4 not triggered (no advocacy cited). Rule 3 in part: no published defence of a virgin birth sense in the translator's mind was read (V4).
People and terms: Arie van der Kooij written as a person node and Old Greek as a term, both `drafted` for the same reason as the node.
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
**Verdict:**
**Checked by:**

### V2. Page range of Tov's chapter in TSAJ 121
**Status:** open
**Kind:** metadata
**Node:** `Evidence/Septuagint`
**Source:** Emanuel Tov, "The Greek Biblical Texts from the Judean Desert", in *Hebrew Bible, Greek Bible, and Qumran: Collected Essays*, TSAJ 121 (Mohr Siebeck, 2008), chapter 23; first published in *The Bible as Book: The Transmission of the Greek Text*, ed. Scot McKendrick and Orlaith A. O'Sullivan (British Library and Oak Knoll Press, 2003), 97–122.
**What the node says:** the footnote cites the chapter number, not its pages in the 2008 volume, and the typescript's own pages.
**What is open:** the 2008 page range. The volume's contents page in the author's copy prints no page numbers.
**What would settle it:** the 2008 table of contents.
**Needs:** Tov 2008, Hebrew Bible, Greek Bible, and Qumran
**Tried:** 2026-12-09, source-node: author's copy of the preliminaries read; Crossref has the book (10.1628/978-3-16-151454-8) but no chapter records; OpenAlex returned nothing for the chapter; Mohr Siebeck's book page gave no contents.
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
**Verdict:**
**Checked by:**

### V4. What the translator meant by parthenos
**Status:** open
**Kind:** lead
**Node:** `Evidence/Septuagint`
**Source:** Martin Rösel, "Die Jungfrauengeburt des endzeitlichen Immanuel: Jesaja 7 in der Übersetzung der Septuaginta", *Jahrbuch für Biblische Theologie* 6 (1991), 135–151; Ronald L. Troxel, "Isaiah 7,14–16 through the Eyes of the Septuagint", *Ephemerides Theologicae Lovanienses* 79/1 (2003), 1–22, doi:10.2143/etl.79.1.608; Johan Lust, "A Septuagint Christ Preceding Jesus Christ? Messianism in the Septuagint Exemplified in Isa 7,10–17", in *Messianism and the Septuagint: Collected Essays by J. Lust*, ed. Katrin Hauspie, BETL 178 (Peeters, 2004), 211–226.
**What the node says:** van der Kooij's reading only, and that no published defence of a virgin birth sense in the translator's own mind was read.
**What is open:** what these three argue. Rösel's title names a virgin birth of an end-time Immanuel, which may be the counter reading the node lacks. All three are listed in van der Vorm-Croughs 2014, 360 n. 178.
**What would settle it:** Rösel 1991 read in full, then Troxel 2003.
**Needs:** Rösel 1991, Die Jungfrauengeburt des endzeitlichen Immanuel
**Tried:** 2026-12-09, source-node: Troxel 2003 has a Crossref record and no open copy in OpenAlex; Rösel 1991 and Lust 2004 found only as citations.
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
**Verdict:**
**Checked by:**
