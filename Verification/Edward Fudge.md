# Edward Fudge

Open source checks for `Theology/People/Edward Fudge.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-25, refresh-node, Refresh mode, to sourced (ticket #206)
Sentences: 12 checked | 7 supported | 4 fixed | 0 cut | 0 unopened | 1 protected-flag. The passage from The Fire That Consumes, seen only in snippets, was replaced by a post on his own site. A second cold check passed the birthplace Alabama.
Lint: 0 failures | 2 warnings on this node, each a source link that answers scripts with an error: https://id.loc.gov/authorities/names/n82099132.html answers 403; https://id.loc.gov/resources/instances/11902430.html answers 403

Built: 2026-12-18, refresh-node, Refresh mode, stayed sourced-stale (ticket #149): the Stated Position quotation was read only in snippets, and removing it would change what the node says he holds
Sentences: 15 checked | 6 supported | 1 fixed | 0 cut | 0 unopened | 8 protected-flag. `born` went from 13 to 14 July 1944 on LC authority n82099132 (field 046 and its note from Abilene Christian University); "made the modern case" became "made the case"; the Work items now cite the Chronicle, Fudge's book pages and the LC record of *Two Views of Hell*; the access note after the Stated Position was removed.
Lint: 0 failures | 2 warnings on this node, each a source link that answers scripts with an error code: https://id.loc.gov/authorities/names/n82099132.html answers 403; https://id.loc.gov/resources/instances/11902430.html answers 403

---

### V1. His self-description in The Fire That Consumes
**Status:** corrected
**Kind:** content
**Node:** `People/Edward Fudge`
**Source:** Edward William Fudge, *The Fire That Consumes: A Biblical and Historical Study of the Doctrine of Final Punishment*, 3rd ed. (Cascade Books, 2011); also the 1982 printing (Verdict Publications).
**What the node says:** it quotes his own site post "Bible Inerrancy" on the word inerrancy, with Packer's definition.
**What is open:** nothing
**Tried:** 2026-12-18, refresh-node: Internet Archive full text search of firethatconsumes0000fudg (1982) and firethatconsumes0003fudg (2011), snippets only, both lending restricted, and a second search inside both returned "Item not available"; Fudge's excerpt of the third edition (excerptTFTC3.pdf) does not contain the passage.
2026-12-25, refresh-node: the book passage was still not available in full (no open sample or excerpt found). Instead read in full his own post "Bible Inerrancy" (https://edwardfudge.com/2012/02/bible-inerrancy/, WordPress REST API, post text, site date 25 February 2012) and "Evangelicals" (https://edwardfudge.com/2012/03/evangelicals/). The first gives the quoted wording. The old sentence ("a theist, a Christian and an evangelical ... without error in anything it teaches") was replaced, because only its first words were ever seen.
**Verdict:** The old sentence is not confirmed and is removed. The node now quotes his own site post, read in full and checked against the raw text. It states his position on inerrancy only as he words it there.
**Checked by:** refresh-node run, 2026-12-25 (pipeline, not a human)

---

### V2. Birthplace
**Status:** partial
**Kind:** metadata
**Node:** `People/Edward Fudge`
**Source:** none found
**What the node says:** `born: 14 July 1944, Alabama`.
**What is open:** the town.
**What would settle it:** an obituary or a biography that names the place.
**Needs:** Fudge, birthplace
**Tried:** 2026-12-25, refresh-node: Library of Congress n82099132 and the *Christian Chronicle* obituary (no birthplace); his own site (grew up in Athens, Alabama).
2026-12-25, clear-queue: his own site, "A testimony to God's faithfulness": "born six weeks premature in a rural Alabama clinic in 1944".
**Verdict:** He gives the state, not the town.
**Checked by:** clear-queue run, 2026-12-25 (pipeline, not a human)
