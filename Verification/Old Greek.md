# Old Greek

Open source checks for `Theology/Glossary/Old Greek.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-09, source-node, written in the Septuagint run by the arbiter with no subagents, then verified cold in a second run (ticket 21) by a verifier subagent on Claude Opus 5.5 that consulted Claude Fable 5.2 as an advisor. To sourced.
Sentences: 4 checked | 1 supported | 3 fixed | 0 cut | 0 unopened | 0 protected-flag. The fixes narrowed the definition from "the Hebrew Bible" to each book or unit of translation in the Septuagint, as NETS has it, and quoted the editors' "more suitable term" in place of a flat definition.
Lint: 0 failures | 0 warnings.

---

### V1. No cold verifier pass
**Status:** confirmed
**Kind:** unchecked
**Node:** `Glossary/Old Greek`
**Source:** every footnote of the node.
**What the node says:** the whole body.
**What is open:** nothing
**What would settle it:** `agents/verifier.md` run over the node. If it passes, the node can go to `sourced` with `sourced-with` written.
**Tried:** 2026-12-09, source-node: the arbiter read every source the node cites.
2026-12-09, clear-queue run of ticket 21 (queue worker 8): the session offered no delegation tool. A headless child session answered a one word test, but a headless verifier with a tool allowlist, and then one with no permissions reading staged copies of the cited sources, were both refused by the host's permission check. No verifier ran.
2026-12-09, clear-queue run of ticket 21 (queue worker 8): `agents/verifier.md` run as a cold subagent over the whole note.
**Verdict:** Cold verifier pass at the Verify only standard: 4 checked | 1 supported | 3 fixed | 0 cut | 0 unopened | 0 protected-flag. Every source opened at full access, and the fixes are applied.
**Checked by:** clear-queue run, 2026-12-09 (pipeline, not a human)
