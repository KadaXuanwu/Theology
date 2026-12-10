# Philip R. Davies

Open source checks for `Theology/People/Philip R. Davies.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-09, source-node, written in the Tel Dan Stele run by the arbiter with no subagents, then verified cold in a second run (ticket 27) by a verifier subagent on Claude Opus 5.5 and a second over the rewritten text, each consulting Claude Fable 5.2 as an advisor. To sourced.
Sentences: 10 checked | 8 supported | 2 fixed | 0 cut | 0 unopened | 0 protected-flag. Recheck of the rewritten text: 2 checked | 2 supported. The fix: "In 1994" taken out of the Description, as the template asks. The verifier also ruled `fix` on "None found in print." under Stated Position, from a snippet of his own book (V2); the line stands until the book is read.
Lint: 0 failures | 0 warnings beyond the link checker's 403 answers from id.loc.gov (and doi.org on George Athas), whose records the verifiers read by their JSON routes and Crossref.

---

### V1. No cold verifier pass
**Status:** confirmed
**Kind:** unchecked
**Node:** `People/Philip R. Davies`
**Source:** every footnote of the node.
**What the node says:** the whole body.
**What is open:** nothing
**What would settle it:** `agents/verifier.md` run over the node. If it passes, the node can go to `sourced` with `sourced-with` written.
**Tried:** 2026-12-09, source-node: the arbiter read every source the node cites.
2026-12-10, clear-queue run of ticket 27 (queue worker 8): `agents/verifier.md` run as a cold subagent over the whole node, then a second over the rewritten text.
**Verdict:** Cold verifier pass at the Verify only standard: 10 checked | 8 supported | 2 fixed | 0 cut | 0 unopened | 0 protected-flag. Every source the node cites opened at full access. The fix to the Description is applied. The verifier's `fix` on "None found in print." is not: it rests on a snippet with no page, which cannot carry a Stated Position, so the line stands and the lead is V2.
**Checked by:** clear-queue run, 2026-12-10 (pipeline, not a human)

---

### V2. Stated Position: *Whose Bible Is It Anyway?*
**Status:** open
**Kind:** lead
**Node:** `People/Philip R. Davies`
**Source:** Philip R. Davies, *Whose Bible Is It Anyway?* (1995)
**What the node says:** the Stated Position reads "None found in print."
**What is open:** a first person statement in this book, seen only as an Internet Archive full-text snippet of a lending scan with no page: "I am certainly excluded by its discourse and from its discourse, because I am not a member of a church, and I do not recognize Childs's canon as my scriptures". Whether it is a position on the question, its page and its context are unread, and the publisher of the 1995 edition is unconfirmed.
**What would settle it:** the passage read in full with its page
**Needs:** Davies 1995, Whose Bible Is It Anyway?
**Tried:** 2026-12-10, verifier (ticket 27): Internet Archive full-text search of `whosebibleisitan0000davi` (snippet only, lending scan, not borrowed); further full-text queries and the Guardian's API (401) found nothing more.
**Verdict:**
**Checked by:**
