# Hallvard Hagelia

Open source checks for `Theology/People/Hallvard Hagelia.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-09, source-node, written in the Tel Dan Stele run by the arbiter with no subagents, then verified cold in a second run (ticket 27) by a verifier subagent on Claude Opus 5.5 and a second over the rewritten text, each consulting Claude Fable 5.2 as an advisor. To sourced.
Sentences: 10 checked | 7 supported | 2 fixed | 0 cut | 1 unopened | 0 protected-flag. Recheck of the rewritten text: 3 checked | 3 supported. The fixes: "Norwegian" dropped, since the GND record carries only a country code; the unused page 148 dropped from the footnote. The unopened sentence is "None found in print." under Stated Position (V2).
Lint: 0 failures | 0 warnings beyond the link checker's 403 answers from id.loc.gov (and doi.org on George Athas), whose records the verifiers read by their JSON routes and Crossref.

---

### V1. No cold verifier pass
**Status:** confirmed
**Kind:** unchecked
**Node:** `People/Hallvard Hagelia`
**Source:** every footnote of the node.
**What the node says:** the whole body.
**What is open:** nothing
**What would settle it:** `agents/verifier.md` run over the node. If it passes, the node can go to `sourced` with `sourced-with` written.
**Tried:** 2026-12-09, source-node: the arbiter read every source the node cites.
2026-12-10, clear-queue run of ticket 27 (queue worker 8): `agents/verifier.md` run as a cold subagent over the whole node, then a second over the rewritten text.
**Verdict:** Cold verifier pass at the Verify only standard: 10 checked | 7 supported | 2 fixed | 0 cut | 1 unopened | 0 protected-flag. Every source the node cites opened at full access. The fixes are applied.
**Checked by:** clear-queue run, 2026-12-10 (pipeline, not a human)

---

### V2. Stated Position: his books for a church publisher
**Status:** open
**Kind:** lead
**Node:** `People/Hallvard Hagelia`
**Source:** Hallvard Hagelia, *Liv og vekst* (Ansgar, 1982), and, with Ingulf Diesen, *Veien videre: Det norske misjonsforbund 1884–1984* (Ansgar, 1984)
**What the node says:** the Stated Position reads "None found in print."
**What is open:** whether either book states his own position. The Library of Congress record (n83227032) cites the first and calls him a pastor; the National Library of Norway lists both. Neither was read.
**What would settle it:** either book read in full
**Needs:** Hagelia 1982, Liv og vekst
**Tried:** 2026-12-10, verifier (ticket 27): Library of Congress record and the National Library of Norway catalogue (api.nb.no), records only.
**Verdict:**
**Checked by:**
