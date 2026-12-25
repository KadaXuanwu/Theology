# Thomas Allen

Open source checks for `Theology/People/Thomas Allen.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-25, refresh-node, Refresh mode, to sourced (ticket #206)
Sentences: 10 checked | 9 supported | 0 fixed | 0 cut | 0 unopened | 1 protected-flag. Stated Position quotes the pamphlet instead of a 2025 article that could not be opened; the royal post is attributed to Beckett.
Lint: 0 failures | 0 warnings on this node

### V1. Birth year
**Status:** open
**Kind:** metadata
**Node:** `People/Thomas Allen`
**Source:** William Munk, *The Roll of the Royal College of Physicians of London*, 2nd ed., vol. 1 (Royal College of Physicians, 1878), 361.
**What the node says:** Nothing. The node has no `born` field.
**What is open:** No birth year or place is given. Munk records only matriculation at Trinity College, Cambridge, in December 1648.
**What would settle it:** A record of baptism or birth, or a biographical dictionary entry that gives one.
**Needs:** a verifier pass
**Tried:** 2026-12-25, refresh-node: Munk's Roll, vol. 1, p. 361, read in full from the Internet Archive text, gives no birth year. The Wellcome Collection record (API, full) gives no dates for him. lobid GND search for Allen, Thomas, 1684 returned no records.
**Verdict:**
**Checked by:**

### V2. Place of death and the Cambridge alumni register
**Status:** open
**Kind:** metadata
**Node:** `People/Thomas Allen`
**Source:** William Munk, *The Roll of the Royal College of Physicians of London*, 2nd ed., vol. 1 (Royal College of Physicians, 1878), 361.
**What the node says:** `died: 1684`, with no place.
**What is open:** Munk gives the year and the cause, dropsy, not the place. The previous footnote said the Cambridge alumni register also lacks a birth year. That was not reopened in this run and is no longer in the node.
**What would settle it:** *Alumni Cantabrigienses* entry for Allen, Thomas, of Caius, or an Oxford register entry for 1675.
**Needs:** a verifier pass
**Tried:** 2026-12-25, refresh-node: Munk read in full, year only. No Cambridge register was opened.
**Verdict:**
**Checked by:**

### V3. Physician in ordinary to Charles II
**Status:** confirmed
**Kind:** content
**Node:** `People/Thomas Allen`
**Source:** William Beckett, *A Free and Impartial Enquiry into the Antiquity and Efficacy of Touching for the Cure of the King's Evil* (J. Peele, 1722), 58.
**What the node says:** Beckett calls him physician in ordinary to Charles II, attributed to Beckett under Work.
**What is open:** nothing.
**What would settle it:** settled.
**Tried:** 2026-12-25, refresh-node: Wellcome catalogue API returned the note in full. Munk, p. 361, does not mention the post. Beckett was not fetched.
2026-12-25, refresh-node: Beckett 1722, p. 58, read in the Internet Archive copy b30523187: it names Allen as the author and gives the title.
**Verdict:** Beckett gives the title. Munk, p. 361, does not mention it, so the node attributes it to Beckett.
**Checked by:** refresh-node run, 2026-12-25 (pipeline, not a human)

### V4. David L. Smith 2025 article
**Status:** corrected
**Kind:** content
**Node:** `People/Thomas Allen`
**Source:** David L. Smith, "The King's Evil without the King: The Royal Touch during the Interregnum", *Journal of Religious History* 49/4 (2025), 439–454.
**What the node says:** The old Stated Position rested on it.
**What is open:** Nothing in the node rests on it now. The Stated Position quotes the pamphlet itself.
**Tried:** 2026-12-25, refresh-node: Wiley page answered with a Cloudflare check, so it was not opened. Crossref and OpenAlex gave only the record.
**Verdict:** The node now quotes the pamphlet, read in full in the Internet Archive text of the EEBO copy.
**Checked by:**
