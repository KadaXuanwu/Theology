# Jake O'Connell

Open source checks for `Theology/People/Jake O'Connell.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-25, refresh-node, Refresh mode, to sourced (ticket #206); researched in the main session, no separate person agent; checked by a cold verifier
Sentences: 7 checked | 3 supported | 2 fixed | 0 cut | 0 unopened | 2 protected-flag. Kind became theologian, location and the page range 69–105 were removed, the hallucination sentence follows the abstract, and the 2016 book was added.
Lint: 0 failures | 1 warning on this node, each a source link that answers scripts with an error: https://doi.org/10.1111/j.1468-2265.2011.00705.x answers 403

Built: 2026-12-18, refresh-node, Refresh mode, stayed sourced-stale (ticket #149): his field, the post behind `location` and the 2016 book are unconfirmed
Sentences: 8 checked | 2 supported | 1 fixed | 0 cut | 1 unopened | 4 protected-flag. "New Testament scholar" was removed from the Description because no source states his field; the hallucination sentence was corrected to match the abstract of the article.
Lint: 0 failures | 2 warnings on this node, each a source link that answers scripts with an error code: https://doi.org/10.1177/00145246091200061103 answers 403; https://doi.org/10.1111/j.1468-2265.2011.00705.x answers 403

---

### V1. His field, for `kind` and the Description
**Status:** corrected
**Kind:** metadata
**Node:** `People/Jake O'Connell`
**Source:** A faculty page, author biography or name authority that states his field
**What the node says:** `kind: theologian`.
**What is open:** nothing.
**What would settle it:** A publisher biography of his 2016 book, or a faculty page, naming his discipline.
**Tried:** 2026-12-18, refresh-node: Crossref and OpenAlex records for the three articles; LoC name authority search; GND 1038084660 (no dates, no field); assumption.edu paths (404); Google Books (quota exceeded).
2026-12-25, refresh-node: GND 1038084660, read again: occupation "Theologe".
**Verdict:** The authority record gives the occupation "Theologe" (theologian), so `kind` changed from biblical scholar.
**Checked by:** refresh-node run, 2026-12-25 (pipeline, not a human)

---

### V2. The Tyndale Bulletin article body
**Status:** partial
**Kind:** content
**Node:** `People/Jake O'Connell`
**Source:** Jake H. O'Connell, "Jesus' Resurrection and Collective Hallucinations", *Tyndale Bulletin* 60/1 (2009), 69–105
**What the node says:** that he argues modern collective visions are very likely collective hallucinations, but that these are an inadequate explanation for the resurrection appearances. It gives no page range; the old node gave 69–105.
**What is open:** the article body and its first and last pages.
**What would settle it:** The article itself, with its first and last pages.
**Needs:** O'Connell 2009, Jesus' Resurrection and Collective Hallucinations
**Tried:** 2026-12-18, refresh-node: Crossref and OpenAlex abstract and record (no page field); Smith's Qeios papers read in full; tyndalebulletin.org and doi.org answered 403.
2026-12-25, refresh-node: Crossref record, abstract read in full. It carries the sentence and the quotation under Stated Position.
2026-12-25, refresh-node: page range: Crossref, DOAJ and Semantic Scholar records (no pages); tyndalebulletin.org (403); Index Theologicus (browser check); biblicalstudies.org.uk (403); Google Books feed: O'Connell's own 2016 book and Blomberg 2019 both print 69–105 (snippets).
2026-12-25, clear-queue: no new route found.
**Verdict:** The abstract states the argument the node gives. The range 69–105 was taken out because it was seen only in snippets; nothing contradicts it.
**Checked by:** refresh-node run, 2026-12-25 (pipeline, not a human)

---

### V3. The post behind `location`
**Status:** corrected
**Kind:** metadata
**Node:** `People/Jake O'Connell`
**Source:** A source stating that he held a post at Assumption College and at the University of Chester
**What the node says:** nothing; `location` was removed. The old node gave Assumption College, Massachusetts, and the University of Chester.
**What is open:** nothing.
**What would settle it:** A faculty page or biography stating his post.
**Tried:** 2026-12-18, refresh-node: Crossref affiliations on both papers; OpenAlex raw affiliation ("Worcester, MA, US"); assumption.edu paths (404).
2026-12-25, refresh-node: GND 1038084660 (no institution); Wipf and Stock page (429). No source ties a post to either institution, so `location` was removed.
2026-12-25, clear-queue: Google Books author note of his 2016 book: "Jake H. O'Connell is an independent scholar living in MA."
**Verdict:** His own book names no post at either institution, so `location` stays out.
**Checked by:** clear-queue run, 2026-12-25 (pipeline, not a human)

---

### V4. His 2016 book, for Stated Position and Work
**Status:** partial
**Kind:** content
**Node:** `People/Jake O'Connell`
**Source:** Jake O'Connell, *Jesus' Resurrection and Apparitions: A Bayesian Analysis* (Wipf and Stock, 2016), ISBN 9781498225601
**What the node says:** the book is listed under Work. Stated Position quotes his 2009 abstract.
**What is open:** what the book argues, in his own words.
**What would settle it:** The book, or the publisher's description, to confirm the position and the publication details.
**Needs:** O'Connell 2016, Jesus' Resurrection and Apparitions
**Tried:** 2026-12-18, refresh-node: wipfandstock.com product page (429); Smith's paper read in full; Google Books (quota exceeded); Crossref bibliographic search (no record).
2026-12-25, refresh-node: Wipf and Stock product page (429, three times); Google Books feed: title, subtitle, author, 3 November 2016, ISBN and one line of the publisher's description, "Jake O'Connell argues in favor of the physical resurrection hypothesis" (snippet).
2026-12-25, refresh-node: Google Books records of ISBN 9781498225601 and 9781498225595, read in full: Wipf and Stock Publishers, 3 November 2016.
2026-12-25, clear-queue: publisher's description on Google Books ("argues in favor of the physical resurrection hypothesis", by Bayes' Theorem).
**Verdict:** Title, author, publisher and year are confirmed by the Google Books records.
**Checked by:** refresh-node run, 2026-12-25 (pipeline, not a human)

---

### V5. Birth year
**Status:** open
**Kind:** metadata
**Node:** `People/Jake O'Connell`
**Source:** A name authority or biography giving his birth year
**What the node says:** `born` is absent.
**What is open:** GND 1038084660 has only "Westfield, Mass. (2012)". LoC has no authority record.
**What would settle it:** A biography or authority record with his birth year.
**Needs:** O'Connell, birth year
**Tried:** 2026-12-18, refresh-node: lobid GND, LoC name search, Crossref.
2026-12-25, clear-queue: author note of the 2016 book (no year).
**Verdict:**
**Checked by:**
