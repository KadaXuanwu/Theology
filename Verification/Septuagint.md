# Septuagint

Open source checks for `Theology/Evidence/Septuagint.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-09, source-node, Source mode, queue worker 8 on Claude Opus 5.5, in two runs. The first (ticket 7) could start no subagents: every role ran inline and the node stayed `drafted`. The second (ticket 21) ran the cold verifier at the Verify only standard as five subagents, four by section and one over the rewritten sentences, and a finder and a cold checker on V1 to V4. Each verifier and the checker consulted Claude Fable 5.2 as an advisor. To sourced.
Fields: the text researcher as primary (a text and its manuscripts) and the scholarship researcher with the steelman's scope for the reception, both played by the arbiter in the first run. Named and not commissioned: papyrology (the dates of the early fragments, carried through Tov's survey and Kraft's lists), classics (the sense of parthenos, carried through the lexicon as van der Kooij cites it).
Sources: 16 total | academic 8 | neutral-secondary 8 | confessional 0 | counter 0 | academic share 50 percent. Counted by work: the five NETS parts are one source, and each Kraft page and each CSNTM record is one. Tov's typescript counts as academic now that its published form is known (V1). Justin and Irenaeus in the New Advent translations, the Graz patristics page and Lebreton's 1910 *Catholic Encyclopedia* entry count as neutral-secondary; Lebreton is arguably confessional by venue, which would put the share under half, and it carries only the date of Justin's Dialogue.
Best source: main A, academic (Tov 2008 and 2015, van der Vorm-Croughs 2014, NETS, all read in full) | counter A, academic (van der Kooij 1977 and de Sousa 2008, read in full, on what parthenos meant to the translator; Rösel 1991 only as de Sousa reports it)
Continental: checked. German: van der Kooij 1977 read in full; Rösel 1991 reached only through de Sousa 2008 and as snippets of its 1991 printing (V4); Ziegler's *Untersuchungen* (1934) not reached. French: Dorival, Harl and Munnich 1994 seen only through van der Vorm-Croughs 2014, n. 245.
Newest academic source: 2015 (Tov, "The Septuagint in Codex Sinaiticus"). Van der Kooij's 1977 Zion reading is now set beside de Sousa's 2008 answer to it.
Sentences: 87 checked | 61 supported | 24 fixed | 2 cut | 0 unopened | 0 protected-flag. Recheck of the 34 rewritten sentences: 34 checked | 26 supported | 8 fixed | 0 cut | 0 unopened | 0 protected-flag. The fixes of the first pass were applied in the verifiers' wording, except where a fix needed new text: the 2014 study sentence, de Sousa's answer to the Zion reading, "a 2004 study" and the sentence on Göttingen numbers were the arbiter's, and the recheck covered them. The recheck's fixes were applied in its wording, except that the Göttingen number sentence was put back into Kraft's own words after it. The main changes: 1 Maccabees dropped from the books first written in Greek (NETS has it translated from Hebrew); Menken's view moved from the Description to Shows; "the early fragments show the Greek text changing" narrowed to Tov's "probably" on 4Q119 and 4Q120; the second century date of the dispute sourced; the Alexandrinus shelf mark taken from Tov 2015; the Cave 7 quotation that was about other proposals replaced; "the standard English translation" named as NETS.
Effort: less on the virgin birth reading. The Zion reading and de Sousa's open verdict are read in full; the case for a supernatural messiah (Rösel 1991) is stated in two sentences from de Sousa's report, its author unnamed, because no copy of Rösel could be read (V4).
Rulings: not run, evidence note
Points: 3 carried | 0 not carried. Point 1: Torah around 250 BC (van der Vorm-Croughs 2014, 358; Tov on Ptolemy II), Prophets and Writings by the middle of the first century BC (Tov), the Sirach prologue (NETS); Greek Isaiah "generally dated around the middle of the second century B.C.E." with the proposals from 250 to 201 BC down to 170 to 132 BC (van der Vorm-Croughs 2014, 389–390). Point 2: almah rendered by parthenos (van der Vorm-Croughs 2014, 360), the NETS wording, and Matthew 1:23 as the one fulfilment quotation close to the Septuagint, with "they will call" (Viljoen 2007, 307–308). Point 3: the most reliable complete texts are the fourth and fifth century codices (Tov), transmitted "solely by Christian sources" in the fourth century (Tov 2015); no identified Greek Isaiah from before Jesus in Tov's survey or Kraft's list, the earliest from around AD 200, none before the fourth century with chapter 7, and the two Cave 7 scraps once proposed as Isaiah.
Lint: 0 failures | 1 warning on the node: the DOI of de Sousa 2008 answers 403 to the link checker; the HAL copy beside it opens. About 1480 words of prose.
Failing balance rules: rule 3 and rule 9, both for Rösel 1991 unread (V4). Rule 1 holds at exactly 50 percent. Rule 6: Lebreton 1910 alone dates Justin's Dialogue, an undisputed date.
People and terms: Arie van der Kooij and Old Greek, written in the first run and verified cold in the second, both `sourced`. Not written, since the ticket covers these three notes only: a person node for Ptolemy II, named in the Description.
Clear-queue: run 2026-12-09 on V1 to V4 with a finder (Claude Sonnet 5.5) and a cold checker. The checker, told to read only the entries' questions, saw five lines of this run record through a heading search. V5 closed by the verifier pass.
Description items: `kind: text`, added in the first run, has no item list in the template; the note carries the date, contents, editions and translation of the work, and the holding and shelf mark of Vaticanus and Alexandrinus. Not carried: the holding and shelf mark of Sinaiticus, which its own node has, and the holdings and inventory numbers of 4Q122, 7Q1, 7Q2 and the Nahal Hever scroll.

---

### V1. Where Tov's short "Septuagint" was published
**Status:** corrected
**Kind:** metadata
**Node:** `Evidence/Septuagint`
**Source:** Emanuel Tov, "Septuagint", author's typescript, 1–4, <http://www.emanueltov.info/docs/varia/202.lxx.intro.short.varia.pdf>.
**What the node says:** the name, the Letter of Aristeas, the contents, the dates of the Torah and of the Prophets and Writings, the codices B, A and S, the Sirach dates, and the later revisions, all cited to this typescript.
**What is open:** nothing
**What would settle it:** the Tokyo article, or Tov naming the typescript's source.
**Tried:** 2026-12-09, source-node: Tov's website and bibliography read; CiNii OpenSearch gave the article record; the CiNii record page answered 202 with no content, dropped.
2026-12-09, clear-queue (arbiter as finder): the Tokyo Woman's Christian University repository search page loads its results by script and showed none.
2026-12-09, clear-queue (finder and cold checker, ticket 21): the Tokyo Woman's Christian University repository holds the article open, record 19494; CiNii Research gives the same record, vol. 69, 47–58; Tov's bibliography lists it as no. 202.
**Verdict:** The typescript is a shortened text of Tov, "The Septuagint Translation of the Hebrew Bible: Its Nature and Importance for Scholarship", *Annals of the Institute for Comparative Studies of Culture* 69 (2008), 47–58, read in full in the repository copy (<https://twcu.repo.nii.ac.jp/records/19494>). Every sentence of the typescript stands in the article, most word for word, and every point the node cites to it is there (47, 48, 49, 56, 58 n. 2). The footnote now names the article as the published form. The pages are the PDF's twelve pages counted as 47–58; no printed folio was read.
**Checked by:** clear-queue run, 2026-12-09 (pipeline, not a human)

### V2. Page range of Tov's chapter in TSAJ 121
**Status:** confirmed
**Kind:** metadata
**Node:** `Evidence/Septuagint`
**Source:** Emanuel Tov, "The Greek Biblical Texts from the Judean Desert", in *Hebrew Bible, Greek Bible, and Qumran: Collected Essays*, TSAJ 121 (Mohr Siebeck, 2008), chapter 23; first published in *The Bible as Book: The Transmission of the Greek Text*, ed. Scot McKendrick and Orlaith A. O'Sullivan (British Library and Oak Knoll Press, 2003), 97–122.
**What the node says:** the footnote cites the chapter at 339–364 in the 2008 volume, and the typescript's own pages.
**What is open:** nothing
**What would settle it:** the chapter's last page in the volume.
**Tried:** 2026-12-09, source-node: author's copy of the preliminaries read; Crossref has the book (10.1628/978-3-16-151454-8) but no chapter records; OpenAlex returned nothing for the chapter; Mohr Siebeck's book page gave no contents.
2026-12-09, clear-queue (arbiter as finder): the hbz record of the volume links a scan of its contents, <https://digitale-objekte.hbz-nrw.de/storage/2009/12/17/file_36/3400926.pdf>, read: chapter 23 at 339, chapter 24 at 365. The footnote now cites 339–364.
2026-12-09, clear-queue (finder and cold checker, ticket 21): the hbz contents scan read again, chapter 23 at 339 and chapter 24 at 365; two open access books read in full give 339–364 (*Lesepraktiken im antiken Judentum*, De Gruyter 2021; *The Dead Sea Scrolls and the Nag Hammadi Codices*, Brill 2022); Elenchus of Biblica 24 and Tov's own *Text-Critical Use* give the same range as snippets.
**Verdict:** 339–364 confirmed from the volume's contents (x) and the two citing works read in full. The volume starts chapters on even and odd pages alike, so chapter 24 at 365 puts the last page of chapter 23 at 364.
**Checked by:** clear-queue run, 2026-12-09 (pipeline, not a human)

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
2026-12-09, clear-queue (finder, ticket 21): papyri.info answered a bot check, dropped; the Trismegistos LDAB answered a security check, dropped; the Göttingen Septuaginta pages answered 404 or did not resolve; lobid gave only records of the 2004 Verzeichnis; Crossref and OpenAlex found no edition or redating of an early Isaiah fragment since 2005; Kraft's list still headed 20 April 2004; Internet Archive full-text search gave van Haelst 1976, "P. Chester Beatty VII = 293: Isaïe, début du IIIe siècle", as a snippet. Nothing found contradicts the node; the routes that would settle it were closed. No checker, since nothing was found.
**Verdict:**
**Checked by:**

### V4. What the translator meant by parthenos
**Status:** partial
**Kind:** lead
**Node:** `Evidence/Septuagint`
**Source:** Martin Rösel, "Die Jungfrauengeburt des endzeitlichen Immanuel: Jesaja 7 in der Übersetzung der Septuaginta", *Jahrbuch für Biblische Theologie* 6 (1991), 135–151; Ronald L. Troxel, "Isaiah 7,14–16 through the Eyes of the Septuagint", *Ephemerides Theologicae Lovanienses* 79/1 (2003), 1–22, doi:10.2143/etl.79.1.608; Johan Lust, "A Septuagint Christ Preceding Jesus Christ? Messianism in the Septuagint Exemplified in Isa 7,10–17", in *Messianism and the Septuagint: Collected Essays by J. Lust*, ed. Katrin Hauspie, BETL 178 (Peeters, 2004), 211–226.
**What the node says:** that a 1991 case holds the translator meant a supernatural, sinless messiah, drawing on a Hellenistic idea of a saviour's virgin birth, as Rodrigo de Sousa (2008, 213–216) reports it, and that it was read only in that report.
**What is open:** Rösel's own words and argument; the node's "supernatural, sinless messiah" and "Hellenistic idea of a saviour's virgin birth" rest on de Sousa's report alone. Troxel 2003 beyond its abstract, and all of Lust 2004. The abstract of Troxel 2003 (Peeters) argues against reading parthenos as a signal of "a unique feature of the mother". A handbook snippet, unconfirmed, puts Isaiah 7:14 on "a list by Johan Lust" of passages with a "messianic tendency in the Septuagint", which would differ from de Sousa's grouping of Lust with van der Kooij.
**What would settle it:** Rösel 1991 or its 2018 reprint read in full, then Troxel 2003.
**Needs:** Rösel 1991, Die Jungfrauengeburt des endzeitlichen Immanuel
**Tried:** 2026-12-09, source-node: Troxel 2003 has a Crossref record, and OpenAlex for its DOI lists no open copy; OpenAlex found de Sousa 2008 with an open HAL copy, read in full and now cited; OpenAlex and Crossref give the 2018 reprint of Rösel (10.2307/j.ctv64h75k.12, pp. 197–220) with no open copy; the SBL Press site search answered 403; Lust 2004 found only as citations.
2026-12-09, clear-queue (worker 8 as finder, ticket 21): OpenAlex lists the 2018 reprint volume (10.2307/j.ctv64h75k) as closed access with no repository copy.
2026-12-09, clear-queue (finder and cold checker, ticket 21): the Peeters page of Troxel 2003 gives the abstract, the article behind a purchase; the 1991 Jahrbuch volume is on the Internet Archive lending library (altestestamentun0000unse), searched only: snippets show the title, running heads on 137–141 and "Septuaginta um ca. 140 v.Chr.", nothing on what Rösel argues; OpenAlex lists no open copy of Rösel 1991, its 2018 reprint, Troxel 2003 or Lust 2004; citing works read in full (Møller 2016, Laato in the Oxford Handbook of Isaiah) cite Rösel and Troxel without summary; cyberleninka answered a browser check, dropped.
**Verdict:** Partly confirmed: Rösel 1991 stands in the 1991 printing under the cited title (snippets), and Troxel 2003 is *Ephemerides Theologicae Lovanienses* 79/1 (2003), 1–22, as cited (Peeters record). Nothing found contradicts the node.
**Checked by:** clear-queue run, 2026-12-09 (pipeline, not a human)

### V5. No cold verifier pass
**Status:** confirmed
**Kind:** unchecked
**Node:** `Evidence/Septuagint`
**Source:** every footnote of the node.
**What the node says:** the whole body.
**What is open:** nothing
**What would settle it:** `agents/verifier.md` run over the node at the Verify only standard. If it passes, the node can go to `sourced` with `sourced-with` written.
**Tried:** 2026-12-09, source-node: arbiter's own pass, 14 sentences changed.
2026-12-09, clear-queue run of ticket 21 (queue worker 8): the session offered no delegation tool. A headless child session answered a one word test, but a headless verifier with a tool allowlist, and then one with no permissions reading staged copies of the cited sources, were both refused by the host's permission check. No verifier ran.
2026-12-09, clear-queue run of ticket 21 (queue worker 8): `agents/verifier.md` run as four cold subagents over the node by section, then one more over the 34 rewritten sentences.
**Verdict:** Cold verifier pass at the Verify only standard: 87 checked | 61 supported | 24 fixed | 2 cut | 0 unopened | 0 protected-flag; the recheck of the rewritten sentences 34 checked | 26 supported | 8 fixed. Every source was opened at full access except Rösel 1991, which the node reports only through de Sousa (V4). All fixes and cuts are applied.
**Checked by:** clear-queue run, 2026-12-09 (pipeline, not a human)
