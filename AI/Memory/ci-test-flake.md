---
name: ci-test-flake
description: The deploy's Test step can fail on GitHub while every test passes locally; the next push passed unchanged, and the job log needs a login this PC does not have.
metadata:
  type: project
---

On 2026-11-05 the deploy for commit 200fc1e failed at the Test step (`node site/test.mjs`) on GitHub, while the same tests passed on this PC and in a clean clone with LF line endings. The next push, which changed no test and only one footnote, passed. The job log needs a GitHub login (the API answers 403 without one), and `gh` is not installed on this PC, so which check failed was never seen.

On 2026-11-07 it failed again (commit 7700e81) on a push that changed two footnotes and no links, after passing on 305f0e2 with the same notes and graph. Every layout check is seeded and so gives the same result on the same graph; the only check that reads a clock is "cheap enough to do before painting" (then `took < 120` ms around line 325 of `site/test.mjs`, 87 ms on this PC, and GitHub's runners are slower). So that is the flaky one. "It comes to rest rather than running forever" (2,942 ticks here against 4,000, see [[graph-settle-test]]) is deterministic and was not the cause.

On 2026-11-07 the author raised that limit to 250 ms.

On 2026-12-01 the same check failed on this PC for the first time, in the source run on Mesha Stele, which added eight person nodes (395 to 403 notes, 844 to 865 links). Inside `site/test.mjs` the layout took 150 ms on the clean tree and 357 to 377 ms with the new notes, at the same 288 steps. The same 403 node layout in a fresh Node process took 187 ms. So the extra time is the test process and not the layout: by the time this check runs, earlier checks have driven `stepForces` hundreds of times, and what they leave behind differs with the graph (my reading; the cause inside V8 was not found). Node objects all have one shape and no value went denormal, so neither of those is it.

On 2026-12-02 the author approved timing it in a fresh process. `node site/test.mjs --time-settle` settles the layout five times and prints the fastest, and the check runs that as a child process against the same 250 ms bound. One run alone swung between 96 and 246 ms on this PC within a few minutes, with the machine busy or not; the fastest of five stayed between 82 and 161 ms.

On 2026-12-09, in the source run on Kelemen 2004, `--time-settle` gave 314 to 317 ms on this PC three times running, and the clean tree (all of that run's changes stashed) failed the same way, so the check was already failing before the run. The run was pushed with the check failing, and the author then approved raising the bound to 400 ms.

On 2026-12-11 the check failed on this PC in every run (399 to 443 ms at 556 notes). Timing subsets of the graph gave a flat 8 to 10 ns per pair of nodes per step from 200 to 556 notes, so the time grows with the square of the notes, and any fixed bound in ms is outgrown. The worker shell runs at BelowNormal priority, which cost 10 to 20 percent. The check now bounds the time per pair per step at 25 ns, computed in `site/test.mjs` from the ms that `--time-settle` prints (ticket #52).

On 2026-12-11 (ticket #56) the settle before the first paint moved onto a Barnes Hut tree above 150 nodes; dragging stays on the exact sum. In headless Edge the overview with every category shown and Sourced off (556 notes) took about 160 ms against 265 ms before, and about 370 ms against 1030 ms at twice the notes. A second check, "the overview paints without a long wait", loads the built overview page in headless Chrome or Edge, at the vault's size and doubled, and bounds each at 750 ms (fastest of three loads). It skips when neither browser is found. From those two points the page reaches 750 ms near 2000 notes, so the doubled check starts to fail once the vault nears 1000 notes (my estimate, not measured).
 a failure of this check now means a step got slower per pair, or the runner was slow for all five runs. Run `node site/test.mjs --time-settle` a few times before reading anything into one number.

**How to apply:** when the Test step fails on GitHub and passes locally, read the public annotations (`/check-runs/<job id>/annotations`) and ask the author to look at the log or re-run the job before touching any test. Changing a test or its limit is a site change for the author to approve, see [[site-build]]. A deploy also fails at the lint step on any source URL that answers 404, including a Wayback capture the archive stops serving.
