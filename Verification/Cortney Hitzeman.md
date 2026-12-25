# Cortney Hitzeman

Open source checks for `Theology/People/Cortney Hitzeman.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-25, refresh-node, Refresh mode, to sourced (ticket #206)
Sentences: 6 checked | 5 supported | 1 fixed | 0 cut | 0 unopened | 0 protected-flag. Kind became researcher.
Lint: 0 failures | 1 warning on this node, each a source link that answers scripts with an error: https://doi.org/10.1177/10398562211065289 answers 403

Built: 2026-12-18, refresh-node, Refresh mode, stayed sourced-stale (ticket #149): `kind: psychologist` still has no Tier A or B source
Sentences: retry only, no sentence changed.
Lint: 0 failures | 1 warnings on this node, each a source link that answers scripts with an error code: https://doi.org/10.1177/10398562211065289 answers 403

Built: 2026-12-18, refresh-node, Refresh mode, stayed sourced-stale (ticket #146): `kind: psychologist` has no Tier A or B source
Sentences: 6 checked | 3 supported | 0 fixed | 0 cut | 0 unopened | 3 protected-flag, resolved. "Is a psychologist who now works in forensic mental health" became "has worked in forensic mental health", cited to the 2022 paper that gives her Justice Health affiliation; the 2017 paper could not carry it. The citation takes the issue, 17/1–2.
Lint: 0 failures | 1 warning on this node, each a link that answers scripts with 403, 429 or a timeout

---

### V1. Her trade
**Status:** partial
**Kind:** metadata
**Node:** `People/Cortney Hitzeman`
**Source:** none found
**What the node says:** `kind: researcher`.
**What is open:** whether she is a registered psychologist.
**What would settle it:** a registration record (AHPRA) or a published biography.
**Needs:** Hitzeman, profession
**Tried:** 2026-12-18, refresh-node: Crossref record of the 2017 paper; PubMed 35073775; NSW Government Justice Health page.
2026-12-18, refresh-node (ticket #149): ORCID 0000-0003-4722-4020 exists but is empty (no biography, employment or education); Crossref records of the 2017, 2020 and 2022 papers give only affiliations (Macquarie Department of Psychology; Western Sydney University School of Social Sciences and Psychology; Justice Health and Forensic Mental Health Network). The 2020 paper, on clinical psychology trainees' competencies (Clinical Psychologist 24/1, 18–29), is a lead only and does not show registration. The AHPRA practitioner register is an interactive search that a script cannot query; it needs a manual search by name. Crossref holds no thesis record for her.
2026-12-18, clear-queue: Library of Congress suggest search (0 hits); GND via lobid (no record); OpenAlex A5033439250 (Justice Health and Forensic Mental Health Network, no profession); Crossref (affiliations only); AHPRA register (interactive search, not tried).
2026-12-25, refresh-node: Europe PMC record of PMID 35073775 (authors and affiliations, Justice Health and Forensic Mental Health Network, Matraville; no profession; full text not open access); CORE API: the 2017 paper's Macquarie record (Department of Psychology; abstract of 88 students, no author note), the 2020 *Clinical Psychologist* paper's Western Sydney ResearchDirect record (lists "Hitzeman, Cortney (S33160)" as a student-style identifier, host School of Social Sciences and Psychology; abstract on postgraduate clinical psychology trainees; this suggests she was a trainee but states no profession, and full text is not given); Western Sydney ResearchDirect itself (connection failed); Macquarie figshare (empty answer) and Macquarie researcher pages (403); DataCite (no record for her); Wiley, Sage and Brill article pages (403, not opened); AHPRA register page (captcha, stopped). No source states her trade.
2026-12-25, refresh-node: Crossref affiliation on the 2017 paper (Department of Psychology, Macquarie University). `kind` changed from psychologist to researcher, which her papers carry.
2026-12-25, clear-queue: Crossref, ORCID and OpenAIRE (affiliations only).
**Verdict:** Her papers show research from a psychology department; no source gives the profession, so the node no longer claims it.
**Checked by:** refresh-node run, 2026-12-25 (pipeline, not a human)

---

### V2. Birth year
**Status:** open
**Kind:** metadata
**Node:** `People/Cortney Hitzeman`
**Source:** none found
**What the node says:** no `born` value; the template carries the key.
**What is open:** her birth year. No Tier A or B source states it.
**What would settle it:** a library authority record or a published biography that gives it.
**Needs:** Hitzeman, birth year
**Tried:** 2026-12-18, refresh-node: Crossref and PubMed records (no dates).
2026-12-18, clear-queue: Library of Congress suggest search (0 hits); GND via lobid (no record); OpenAlex (no dates).
2026-12-25, clear-queue: no new route found.
**Verdict:**
**Checked by:**
