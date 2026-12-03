# James Henry Breasted

Open source checks for `Theology/People/James Henry Breasted.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-03, source-node, written for Merneptah Stele
Sentences: 10 checked | 6 supported | 4 fixed | 0 cut | 0 unopened | 0 protected-flag, applied
Lint: 0 failures | 1 warning: the National Academy of Sciences file answers 403 to the checker, unverified and not dead

---

### V1. Breasted's place of death
**Status:** corrected
**Kind:** metadata
**Node:** `People/James Henry Breasted`
**Source:** Charles Breasted, *Pioneer to the Past: The Story of James Henry Breasted, Archaeologist* (Oriental Institute, 2020), 413
**What the node says:** died: 2 December 1935, with no place.
**What is open:** nothing
**What would settle it:** John A. Wilson's memoir of Breasted for the National Academy of Sciences, or a newspaper obituary of 3 December 1935.
**Tried:** 2026-12-03, source-node: the biography read in full at p. 413; the memoir's PDF at nasonline.org answered 403.
2026-12-03, clear-queue: nasonline.org answered a plain curl request with 403 and a browser check page, which was dropped; the web fetch tool, tried once, was served the PDF of the memoir with no check in front of it, and the checker read p. 96 in its text layer and on the page image.
**Verdict:** John A. Wilson's memoir for the National Academy of Sciences, *Biographical Memoirs* 18, fifth memoir, p. 96, has "His death in New York City on December 2, 1935". The node's `died` field now reads 2 December 1935, New York City, with the memoir as footnote `wilson-1936`. The memoir was presented to the Academy in 1936; the year the volume was printed was not checked. The author decided on 2026-12-04 to keep the place on this file.
**Checked by:** clear-queue run, 2026-12-03 (pipeline, not a human)

---

### V2. The issue of the JAOS obituary
**Status:** partial
**Kind:** metadata
**Node:** `People/James Henry Breasted`
**Source:** Ludlow Bull, Ephraim A. Speiser and Albert Ten Eyck Olmstead, "James Henry Breasted 1865–1935", *Journal of the American Oriental Society* 56/2 (1936), 113–120
**What the node says:** The footnote gives the issue as 56/2.
**What is open:** A printed statement of the number. 56/2 is inferred from the scan of the bound volume and from Crossref's records, not read from a cover or a contents page.
**What would settle it:** The table of contents of volume 56, or the JSTOR record.
**Needs:** Bull 1936, James Henry Breasted
**Tried:** 2026-12-03, source-node: the web text at LacusCurtius read in full; JSTOR not opened.
2026-12-03, clear-queue: Crossref has no record of the obituary; its records for the items on either side, 10.2307/593898 in number 1 from p. 109 and 10.2307/594660 in number 2 from p. 121; the Internet Archive's own microfilm scan of volume 56, text layer; JSTOR's record was not opened.
**Verdict:** Volume 56, 1936 and pp. 113–120 hold. The obituary opens on p. 113, straight after the society notes that close a number. Kent's article at p. 208, which Crossref puts in number 2, speaks on p. 221 of "this issue of this Journal, dedicated to the memory of Professor Breasted". So 56/2 is a sound inference. The bound volume has no covers and its contents list gives no numbers.
**Checked by:** clear-queue run, 2026-12-03 (pipeline, not a human)
