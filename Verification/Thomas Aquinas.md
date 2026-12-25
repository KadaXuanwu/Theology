# Thomas Aquinas

Open source checks for `Theology/People/Thomas Aquinas.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-25, refresh-node, Refresh mode, to sourced (ticket #206); researched in the main session, no separate person agent; checked by a cold verifier
Sentences: 13 checked | 9 supported | 2 fixed | 0 cut | 0 unopened | 2 protected-flag. Born near Aquino instead of in it; Cologne became Orvieto under location; Stated Position quotes the Summa contra gentiles.
Lint: 0 failures | 0 warnings on this node

---

### V1. Birthplace
**Status:** partial
**Kind:** metadata
**Node:** `People/Thomas Aquinas`
**Source:** Robert Pasnau, "Thomas Aquinas", *Stanford Encyclopedia of Philosophy* (2022)
**What the node says:** `born: c. 1225, near Aquino`.
**What is open:** whether to name the family castle. SEP says he was born near Aquino; GND gives Roccasecca.
**What would settle it:** a critical biography on the birthplace.
**Needs:** Torrell 2022, Saint Thomas Aquinas
**Tried:** 2026-12-25, refresh-node: SEP (near Aquino, around 1225); GND 118622110 (1225, Castello Roccasecca).
**Verdict:** SEP places the birth near Aquino.
**Checked by:** refresh-node run, 2026-12-25 (pipeline, not a human)

---

### V2. Cologne in `location`
**Status:** corrected
**Kind:** metadata
**Node:** `People/Thomas Aquinas`
**Source:** Robert Pasnau, "Thomas Aquinas", *Stanford Encyclopedia of Philosophy* (2022), 1.1
**What the node says:** `location: Paris, Orvieto, Rome, Naples`. The old node had Cologne and not Orvieto.
**What is open:** nothing.
**What would settle it:** settled.
**Tried:** 2026-12-25, refresh-node: SEP 1.1, read in full.
**Verdict:** SEP has him in Cologne as Albert's student and names Orvieto among the Italian houses where he worked. `location` is where a person worked.
**Checked by:** refresh-node run, 2026-12-25 (pipeline, not a human)
