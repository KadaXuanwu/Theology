# Tyler Paytas

Open source checks for `Theology/People/Tyler Paytas.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-25, refresh-node, Refresh mode, to sourced (ticket #206)
Sentences: 8 checked | 6 supported | 0 fixed | 0 cut | 1 unopened | 1 protected-flag. The sentence on the 2017 article, read as an abstract only, left the Description; Stated Position quotes the abstract. A second cold check passed the interview quotations and fixed the sentence that leads into the abstract.
Lint: 0 failures | 0 warnings on this node

---

### V1. Birth year
**Status:** open
**Kind:** metadata
**Node:** `People/Tyler Paytas`
**Source:** a Tier A or B record giving his birth year
**What the node says:** Nothing. `born` is left out.
**What is open:** No source read gives a birth year or a birthplace.
**What would settle it:** An authority or publisher biography that prints one.
**Needs:** a verifier pass
**Tried:** 2026-12-25, refresh-node: his own CV (tylerpaytas.com/cv.html) and home page, no birth year, only degree years from 2003; Library of Congress name authority n2020016487 via id.loc.gov JSON, label "Paytas, Tyler", no birth date or occupation.
2026-12-25, clear-queue: Library of Congress catalogue records of both books (no year).
**Verdict:**
**Checked by:**

### V2. Current post at Australian Catholic University, university page blocked
**Status:** confirmed
**Kind:** page
**Node:** `People/Tyler Paytas`
**Source:** Australian Catholic University staff page for Tyler Paytas
**What the node says:** `location: Australian Catholic University`, and that he is a philosopher there.
**What is open:** nothing.
**What would settle it:** The ACU staff page, or a dated university listing.
**Tried:** 2026-12-25, refresh-node: https://www.acu.edu.au/about-acu/our-people/staff/tyler-paytas answered 403 with a bot check, left unopened; tylerpaytas.com/cv.html and the home page opened in full, undated.
2026-12-25, clear-queue: Will Taylor, "Around Town: Will Taylor Interviews Tyler Paytas", Sydney Greek Philosophy Society, 19 February 2026 (Senior Lecturer at the Australian Catholic University).
**Verdict:** A dated third party page from February 2026 gives the post his CV gives.
**Checked by:** clear-queue run, 2026-12-25 (pipeline, not a human)

### V3. Book years from the copyright pages
**Status:** confirmed
**Kind:** metadata
**Node:** `People/Tyler Paytas`
**Source:** Tyler Paytas and Nicholas Baima, *Plato's Pragmatism* (Routledge, 2021); Tyler Paytas and Tim Henning, eds., *Kantian and Sidgwickian Ethics* (Routledge, 2020)
**What the node says:** Plato's Pragmatism is 2021 and Kantian and Sidgwickian Ethics is 2020.
**What is open:** nothing.
**What would settle it:** The copyright page or the Routledge catalogue record of each book.
**Tried:** 2026-12-25, refresh-node: Crossref records read in full; Routledge catalogue URL tried for each book, the first returned a different book's page and the second no date; Google Books API answered 429 quota exceeded.
2026-12-25, refresh-node: hbz union catalogue record 99371532161306441 (Plato's Pragmatism, dated 2021) and the record of Kantian and Sidgwickian Ethics (2020), read in full.
2026-12-25, clear-queue: Library of Congress catalogue records: *Plato's Pragmatism*, Routledge, 2021; *Kantian and Sidgwickian Ethics*, Routledge, 2020.
**Verdict:** The catalogue records give the years the node gives.
**Checked by:** clear-queue run, 2026-12-25 (pipeline, not a human)

### V4. Stated position, only two pages of his own searched
**Status:** partial
**Kind:** content
**Node:** `People/Tyler Paytas`
**Source:** his own published statements on God or hiddenness
**What the node says:** It quotes his 2017 abstract on hiddenness and a 2026 interview on Stoicism, and says no statement of his present view on whether God exists was found.
**What is open:** Only his home page and CV were read for a first person statement on his own view of God or religion, and the 2017 and 2019 articles themselves were not opened (the 2017 abstract only, through Crossref).
**What would settle it:** The introduction or conclusion of either article, or an interview.
**Needs:** Paytas 2019, Of Providence and Puppet Shows
**Tried:** 2026-12-25, refresh-node: tylerpaytas.com home and CV opened in full, no such statement; Crossref abstract of the 2017 article read, no abstract deposited for 2019.
2026-12-25, clear-queue: Will Taylor, "Around Town: Will Taylor Interviews Tyler Paytas", Sydney Greek Philosophy Society, 19 February 2026, read in full.
**Verdict:** The abstract and the interview give his position in his own words. The two articles are unread.
**Checked by:** clear-queue run, 2026-12-25 (pipeline, not a human)
